/*
# InfoVagón 🤖 — Silencio inteligente + alertas reales (Rodalies RSS e incidents)

1. Tabla `public.infovagon_sent_log`
   - Registro interno de deduplicación (`dedup_key PRIMARY KEY`) con RLS activado (sin acceso público).
   - Garantiza que ninguna alerta oficial de Rodalies, ningún reporte de usuario ni ningún saludo
     de hora punta se publique duplicado aunque pasen días o se purgue el historial del chat.

2. Saludos breves de hora punta (`07:30`, `14:00`, `18:00` hora `Europe/Madrid`)
   - Fuera de esas 3 franjas, `publish_infovagon_bulletin()` guarda silencio inteligente (devuelve 0):
     NO publica mensajes de relleno tipo "Sin incidencias" cada 30 minutos.

3. Trigger instantáneo en `public.incidents`
   - Cada vez que un usuario publica un reporte real en `incidents`, `InfoVagón 🤖` avisa al instante
     en las salas afectadas y en `CAFETERIA` con una pregunta natural para los viajeros.

4. Sincronización automática con `/api/rodalies?sync=1`
   - Si `pg_net` (`net.http_get`) está disponible, programa `rodalies_rss_sync` cada 15 minutos
     para que `/api/rodalies` detecte nuevas incidencias oficiales de gencat.cat/Rodalies.
*/

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS is_system boolean NOT NULL DEFAULT false;

ALTER TABLE public.messages
  ALTER COLUMN user_id DROP NOT NULL;

CREATE TABLE IF NOT EXISTS public.infovagon_sent_log (
  dedup_key text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.infovagon_sent_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.infovagon_sent_log FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.publish_infovagon_bulletin(p_slot text DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_local timestamp := now() AT TIME ZONE 'Europe/Madrid';
  v_slot text := p_slot;
  v_hour integer := EXTRACT(HOUR FROM v_local)::integer;
  v_minute integer := EXTRACT(MINUTE FROM v_local)::integer;
  v_date_key text := to_char(v_local, 'YYYY-MM-DD');
  v_inserted integer := 0;
  v_row record;
  v_key text;
BEGIN
  IF v_slot IS NULL THEN
    IF v_hour = 7 AND v_minute BETWEEN 25 AND 35 THEN
      v_slot := '0730';
    ELSIF v_hour = 14 AND v_minute BETWEEN 0 AND 5 THEN
      v_slot := '1400';
    ELSIF v_hour = 18 AND v_minute BETWEEN 0 AND 5 THEN
      v_slot := '1800';
    ELSE
      -- Silencio inteligente fuera de las 3 franjas de saludo
      RETURN 0;
    END IF;
  END IF;

  FOR v_row IN
    SELECT * FROM (VALUES
      ('0730', 'CAFETERIA', '☕ ¡Buenos días a todo el vagón! Arranca la mañana ferroviaria. Si veis retrasos o cambios de vía, avisad por aquí para ayudar al resto 🚆'),
      ('0730', 'TGN-BCN',   '☀️ ¡Buenos días! Franja de las 07:30h rumbo a Barcelona. ¿Cómo van hoy los enlaces en Sant Vicenç de Calders y la llegada a Sants?'),
      ('0730', 'BCN-TGN',   '☀️ ¡Buenos días desde Barcelona! ¿Cómo circulan los primeros trenes de la mañana dirección Tarragona?'),
      ('0730', 'R16',       '☀️ ¡Buenos días en la R16! ¿Salen en hora esta mañana desde Tortosa, l''Aldea, Cambrils y Tarragona?'),
      ('0730', 'RT1',       '☀️ ¡Buenos días en la RT1! ¿Todo puntual hoy entre Reus, Vila-seca y Tarragona?'),
      ('0730', 'RT2',       '☀️ ¡Buenos días en la RT2! ¿Cómo circula esta mañana el tramo l''Arboç – Sant Vicenç – Salou?'),

      ('1400', 'CAFETERIA', '🕛 ¡Buenas tardes viajeros! Franja de mediodía en marcha. ¿Alguien en ruta ahora mismo que nos cuente cómo está la red?'),
      ('1400', 'TGN-BCN',   '🚆 ¡Mediodía rumbo a Barcelona! ¿Cómo van las frecuencias y andenes desde Tarragona y Torredembarra a esta hora?'),
      ('1400', 'BCN-TGN',   '🚆 ¡Mediodía de vuelta hacia Tarragona! ¿Circulan en hora los regionales desde Sants y Passeig de Gràcia?'),
      ('1400', 'R16',       '🎒 ¡Hora punta de mediodía en la R16! ¿Alguien viajando hacia Reus, Cambrils o Terres de l''Ebre ahora mismo?'),
      ('1400', 'RT1',       '🎒 ¡Mediodía en la RT1! ¿Cómo va el enlace entre Tarragona, Vila-seca y Reus a la salida de clases y turnos?'),
      ('1400', 'RT2',       '🎒 ¡Mediodía en la RT2! ¿Alguien en marcha entre Sant Vicenç, El Vendrell y Salou-PortAventura?'),

      ('1800', 'CAFETERIA', '🌆 ¡Buenas tardes! Turno de regreso a casa. Compartid aquí cualquier incidencia o retraso para avisar a los que suben ahora.'),
      ('1800', 'TGN-BCN',   '🌆 ¡Tarde hacia Barcelona! ¿Cómo están los andenes y tiempos de viaje desde Tarragona a esta hora?'),
      ('1800', 'BCN-TGN',   '🌆 ¡Hora punta de vuelta desde Sants y Passeig de Gràcia! ¿Cómo bajan los trenes hacia Tarragona esta tarde?'),
      ('1800', 'R16',       '🌆 ¡Tarde en la R16! ¿Cómo va el trayecto hacia Cambrils, l''Hospitalet, l''Aldea y Tortosa?'),
      ('1800', 'RT1',       '🌆 ¡Tarde en la RT1! ¿Todo fluido entre Tarragona y Reus para volver a casa?'),
      ('1800', 'RT2',       '🌆 ¡Tarde en la RT2! ¿Alguien volviendo hacia Altafulla, Torredembarra, Sant Vicenç o l''Arboç?')
    ) AS g(slot, room_id, body)
    WHERE g.slot = v_slot
  LOOP
    v_key := 'greeting:' || v_date_key || ':' || v_slot || ':' || v_row.room_id;

    INSERT INTO public.infovagon_sent_log (dedup_key)
    VALUES (v_key)
    ON CONFLICT (dedup_key) DO NOTHING;

    IF FOUND THEN
      INSERT INTO public.messages (room_id, zone, user_id, user_name, user_avatar, text, is_system)
      VALUES (v_row.room_id, 'Boletín Oficial', NULL, 'InfoVagón 🤖', '', v_row.body, true);
      v_inserted := v_inserted + 1;
    END IF;
  END LOOP;

  RETURN v_inserted;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.publish_infovagon_bulletin(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notify_rooms_on_incident()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rooms text[];
  v_room_id text;
  v_combined text := lower(coalesce(NEW.line_id, '') || ' ' || coalesce(NEW.zone, '') || ' ' || coalesce(NEW.description, ''));
  v_text text;
  v_key text;
BEGIN
  v_rooms := ARRAY['CAFETERIA'];

  IF NEW.line_id = 'CAFETERIA' THEN
    v_rooms := ARRAY['CAFETERIA', 'TGN-BCN', 'BCN-TGN', 'R16', 'RT1', 'RT2'];
  ELSE
    IF NEW.line_id IN ('TGN-BCN', 'BCN-TGN', 'R14', 'R15', 'R16', 'R13')
       OR v_combined ~ '(tarragona|barcelona|sants|sant vicen|vilanova|sitges|torredembarra|altafulla|r14|r15|r16)' THEN
      v_rooms := array_append(v_rooms, 'TGN-BCN');
      v_rooms := array_append(v_rooms, 'BCN-TGN');
    END IF;

    IF NEW.line_id = 'R16' OR v_combined ~ '(r16|tortosa|ulldecona|aldea|amposta|ametlla|hospitalet|vandell|cambrils)' THEN
      v_rooms := array_append(v_rooms, 'R16');
    END IF;

    IF NEW.line_id = 'RT1' OR v_combined ~ '(rt1|reus|vila-seca|picamoixons|selva|alcover)' THEN
      v_rooms := array_append(v_rooms, 'RT1');
    END IF;

    IF NEW.line_id = 'RT2' OR v_combined ~ '(rt2|salou|portaventura|arbo|vendrell|calafell|cunit)' THEN
      v_rooms := array_append(v_rooms, 'RT2');
    END IF;
  END IF;

  v_text := left(
    '⚠️ Reporte real en ' || NEW.line_id || ' (' || NEW.zone || '): ' ||
    NEW.description || ' — ¿Alguien más por ese tramo puede confirmar cómo circula ahora?',
    490
  );

  FOREACH v_room_id IN ARRAY (SELECT ARRAY(SELECT DISTINCT unnest(v_rooms)))
  LOOP
    v_key := 'incident:' || NEW.id::text || ':' || v_room_id;
    INSERT INTO public.infovagon_sent_log (dedup_key)
    VALUES (v_key)
    ON CONFLICT (dedup_key) DO NOTHING;

    IF FOUND THEN
      INSERT INTO public.messages (room_id, zone, user_id, user_name, user_avatar, text, is_system)
      VALUES (v_room_id, NEW.zone, NULL, 'InfoVagón 🤖', '', v_text, true);
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_incidents_notify_infovagon ON public.incidents;
CREATE TRIGGER trg_incidents_notify_infovagon
  AFTER INSERT ON public.incidents
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_rooms_on_incident();

CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'infovagon_daily_bulletins') THEN
    PERFORM cron.unschedule('infovagon_daily_bulletins');
  END IF;
  PERFORM cron.schedule('infovagon_daily_bulletins', '0,30 * * * *', 'SELECT public.publish_infovagon_bulletin()');

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rodalies_rss_sync') THEN
    PERFORM cron.unschedule('rodalies_rss_sync');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'net' AND p.proname = 'http_get'
  ) THEN
    PERFORM cron.schedule(
      'rodalies_rss_sync',
      '*/15 * * * *',
      $cron$SELECT net.http_get('https://vagonabierto.vercel.app/api/rodalies?sync=1');$cron$
    );
  END IF;
END $$;
