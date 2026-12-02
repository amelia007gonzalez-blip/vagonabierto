/*
# Automatización diaria oficial: InfoVagón 🤖

1. Compatibilidad de tabla `messages`
   - Asegura `is_system` (por defecto `false`) y permite `user_id IS NULL` en boletines oficiales del sistema,
     manteniendo `DEFAULT auth.uid()` para los mensajes enviados por usuarios autenticados.

2. Función `public.publish_infovagon_bulletin(p_slot text DEFAULT NULL)`
   - Evalúa la hora local en `Europe/Madrid` (gestionando automáticamente horario de invierno CET y verano CEST).
   - De lunes a viernes (ISODOW 1..5), publica 4 franjas oficiales en sus salas correspondientes:
     * 07:30h -> TGN-BCN (Tarragona → Barcelona)
     * 11:30h -> CAFETERIA (Vagón Cafetería)
     * 14:30h -> R16 (Línea R16) + aviso breve en RT1 (Línea RT1)
     * 18:00h -> BCN-TGN (Barcelona → Tarragona)
   - Es idempotente: comprueba que no exista ya ese mismo boletín en la sala en el día actual (`Europe/Madrid`).
   - Se revoca su ejecución pública (`anon` / `authenticated`); solo puede ejecutarla Postgres / `pg_cron` / `service_role`.

3. Programación con `pg_cron`
   - Se ejecuta cada media hora (`0,30 * * * *`) para disparar exactamente en 07:30, 11:30, 14:30 y 18:00 hora peninsular.
*/

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS is_system boolean NOT NULL DEFAULT false;

ALTER TABLE public.messages
  ALTER COLUMN user_id DROP NOT NULL;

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
  v_dow integer := EXTRACT(ISODOW FROM v_local)::integer;
  v_inserted integer := 0;
BEGIN
  IF v_slot IS NULL THEN
    -- Solo de lunes (1) a viernes (5)
    IF v_dow NOT BETWEEN 1 AND 5 THEN
      RETURN 0;
    END IF;

    IF v_hour = 7 AND v_minute BETWEEN 25 AND 35 THEN
      v_slot := '0730';
    ELSIF v_hour = 11 AND v_minute BETWEEN 25 AND 35 THEN
      v_slot := '1130';
    ELSIF v_hour = 14 AND v_minute BETWEEN 25 AND 35 THEN
      v_slot := '1430';
    ELSIF v_hour = 18 AND v_minute BETWEEN 0 AND 5 THEN
      v_slot := '1800';
    ELSE
      RETURN 0;
    END IF;
  END IF;

  INSERT INTO public.messages (room_id, zone, user_id, user_name, user_avatar, text, is_system)
  SELECT b.room_id,
         'Boletín Oficial',
         NULL,
         'InfoVagón 🤖',
         '',
         b.body,
         true
  FROM (VALUES
    ('0730', 'TGN-BCN',   '☕ ¡Buenos días viajeros! Arranca la hora punta hacia Barcelona. ¿Cómo van hoy los enlaces en Sant Vicenç y la R15/R16? Avisad por aquí si hay retrasos 🚆'),
    ('1130', 'CAFETERIA', '📢 Boletín de media mañana: recordad revisar los horarios antes de salir y reportar cualquier incidencia en la pestaña de avisos para ayudar a los demás.'),
    ('1430', 'R16',       '🎒 ¡Hora punta de mediodía y salida de clases! ¿Alguien viajando hacia Reus, Cambrils, Salou o Tortosa ahora mismo?'),
    ('1430', 'RT1',       '🎒 ¡Hora punta de mediodía en la RT1! ¿Cómo circula hoy el enlace entre Tarragona, Vila-seca y Reus?'),
    ('1800', 'BCN-TGN',   '🌆 ¡Turno de vuelta a casa desde Sants y Passeig de Gràcia! ¿Cómo están los andenes esta tarde? Haceos compañía en el vagón virtual.')
  ) AS b(slot, room_id, body)
  WHERE b.slot = v_slot
    AND NOT EXISTS (
      SELECT 1
      FROM public.messages m
      WHERE m.room_id = b.room_id
        AND m.is_system = true
        AND m.user_name = 'InfoVagón 🤖'
        AND m.text = b.body
        AND (m.created_at AT TIME ZONE 'Europe/Madrid')::date = v_local::date
    );

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.publish_infovagon_bulletin(text) FROM PUBLIC, anon, authenticated;

CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'infovagon_daily_bulletins') THEN
    PERFORM cron.unschedule('infovagon_daily_bulletins');
  END IF;
  PERFORM cron.schedule('infovagon_daily_bulletins', '0,30 * * * *', 'SELECT public.publish_infovagon_bulletin()');
END $$;
