/*
# Boletines automáticos cada 30 minutos en todas las salas (L-D) con datos reales

1. Frecuencia y cobertura
   - Se ejecuta cada 30 minutos (`0,30 * * * *`), los 7 días de la semana (incluidos sábados y domingos).
   - Publica como usuario oficial `InfoVagón 🤖` (`is_system = true`, `user_id = NULL`) en las 6 salas:
     `CAFETERIA`, `TGN-BCN`, `BCN-TGN`, `R16`, `RT1`, `RT2`.

2. Información real desde la base de datos
   - `public.train_schedules`: próximo tren registrado en la dirección `tgn-bcn` o `bcn-tgn` según la hora actual en `Europe/Madrid`.
   - `public.incidents`: último reporte real de viajeros de las últimas 12 horas en la línea/red y total de avisos en 24h.
   - `public.stations`: estación activa de la línea con sus enlaces y servicios disponibles (rotando en cada franja).
   - `public.messages`: actividad real de viajeros en la sala en las últimas 24h.

3. Idempotencia
   - Evita duplicados en la misma franja de 30 minutos (`Europe/Madrid`) por sala.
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
  v_slot_ts timestamp := date_trunc('hour', v_local)
    + CASE WHEN EXTRACT(MINUTE FROM v_local) >= 30 THEN interval '30 minutes' ELSE interval '0 minutes' END;
  v_time_label text := to_char(v_slot_ts, 'HH24:MI');
  v_dow integer := EXTRACT(ISODOW FROM v_local)::integer;
  v_is_weekend boolean := v_dow IN (6, 7);
  v_day_label text := CASE WHEN v_is_weekend THEN 'Fin de semana' ELSE 'Laborable' END;
  v_slot_idx integer := (EXTRACT(HOUR FROM v_slot_ts)::integer * 2)
    + CASE WHEN EXTRACT(MINUTE FROM v_slot_ts) >= 30 THEN 1 ELSE 0 END;
  v_inc_24h integer := 0;
  v_inserted integer := 0;
  v_room record;
  v_train record;
  v_train_next boolean;
  v_inc record;
  v_station record;
  v_station_cnt integer;
  v_chat_24h integer;
  v_age_min integer;
  v_age_txt text;
  v_body text;
BEGIN
  SELECT COUNT(*) INTO v_inc_24h
  FROM public.incidents
  WHERE created_at >= now() - interval '24 hours';

  FOR v_room IN
    SELECT * FROM (VALUES
      ('CAFETERIA', 'Vagón Cafetería',       NULL::text, NULL::text),
      ('TGN-BCN',   'Tarragona → Barcelona', 'tgn-bcn',  'R14'),
      ('BCN-TGN',   'Barcelona → Tarragona', 'bcn-tgn',  'R14'),
      ('R16',       'Línea R16',             NULL::text, 'R16'),
      ('RT1',       'Línea RT1',             NULL::text, 'RT1'),
      ('RT2',       'Línea RT2',             NULL::text, 'RT2')
    ) AS r(room_id, room_label, schedule_dir, line_filter)
  LOOP
    -- Evitar más de un boletín oficial en la misma sala dentro de la misma franja de 30 min
    IF EXISTS (
      SELECT 1
      FROM public.messages m
      WHERE m.room_id = v_room.room_id
        AND m.is_system = true
        AND m.user_name = 'InfoVagón 🤖'
        AND (
          date_trunc('hour', m.created_at AT TIME ZONE 'Europe/Madrid')
          + CASE WHEN EXTRACT(MINUTE FROM m.created_at AT TIME ZONE 'Europe/Madrid') >= 30
                 THEN interval '30 minutes' ELSE interval '0 minutes' END
        ) = v_slot_ts
    ) THEN
      CONTINUE;
    END IF;

    v_body := '🕒 ' || v_time_label || ' (' || v_day_label || ') · ' || v_room.room_label || '. ';

    -- 1) Próximo tren real de train_schedules para rutas TGN <-> BCN
    IF v_room.schedule_dir IS NOT NULL THEN
      v_train_next := true;
      SELECT departs, arrives, from_station, to_station, train_type
      INTO v_train
      FROM public.train_schedules
      WHERE active = true
        AND direction = v_room.schedule_dir
        AND departs >= v_local::time
      ORDER BY departs ASC
      LIMIT 1;

      IF NOT FOUND THEN
        v_train_next := false;
        SELECT departs, arrives, from_station, to_station, train_type
        INTO v_train
        FROM public.train_schedules
        WHERE active = true
          AND direction = v_room.schedule_dir
        ORDER BY departs ASC
        LIMIT 1;
      END IF;

      IF FOUND THEN
        v_body := v_body ||
          CASE WHEN v_train_next THEN '🚆 Próximo tren: ' ELSE '🚆 Primer servicio registrado: ' END ||
          to_char(v_train.departs, 'HH24:MI') || ' → ' || to_char(v_train.arrives, 'HH24:MI') ||
          ' (' || v_train.train_type || ', ' || v_train.from_station || '–' || v_train.to_station || '). ';
      END IF;
    END IF;

    -- 2) Última incidencia real reportada (últimas 12h en esa línea o en la red)
    SELECT line_id, zone, severity, description, created_at
    INTO v_inc
    FROM public.incidents
    WHERE created_at >= now() - interval '12 hours'
      AND (
        v_room.room_id = 'CAFETERIA'
        OR line_id = v_room.room_id
        OR (v_room.room_id IN ('TGN-BCN', 'BCN-TGN') AND line_id IN ('TGN-BCN', 'BCN-TGN', 'R14', 'R15', 'R16'))
      )
    ORDER BY created_at DESC
    LIMIT 1;

    IF FOUND THEN
      v_age_min := GREATEST(1, FLOOR(EXTRACT(EPOCH FROM (now() - v_inc.created_at)) / 60)::integer);
      v_age_txt := CASE
        WHEN v_age_min < 60 THEN 'hace ' || v_age_min || ' min'
        ELSE 'hace ' || FLOOR(v_age_min / 60)::integer || ' h'
      END;
      v_body := v_body || '⚠️ Aviso en ' || v_inc.line_id || ' (' || v_inc.zone || ', ' || v_age_txt || '): ' ||
        left(v_inc.description, 140) || '. ';
    ELSE
      IF v_inc_24h > 0 THEN
        v_body := v_body || '📊 ' || v_inc_24h || ' aviso(s) en la red en las últimas 24h; sin alertas recientes en esta sala. ';
      ELSE
        v_body := v_body || '✅ Sin incidencias recientes reportadas en las últimas 12h. ';
      END IF;
    END IF;

    -- 3) Dato real de estación en esa línea / red
    SELECT COUNT(*) INTO v_station_cnt
    FROM public.stations
    WHERE active = true
      AND (v_room.line_filter IS NULL OR v_room.line_filter = ANY(lines));

    IF v_station_cnt > 0 THEN
      SELECT name, lines, services
      INTO v_station
      FROM public.stations
      WHERE active = true
        AND (v_room.line_filter IS NULL OR v_room.line_filter = ANY(lines))
      ORDER BY sort_order ASC
      OFFSET (v_slot_idx % v_station_cnt)
      LIMIT 1;

      IF FOUND THEN
        v_body := v_body || '📍 Estación ' || v_station.name ||
          ' (' || array_to_string(v_station.lines, '/') ||
          CASE WHEN array_length(v_station.services, 1) > 0
               THEN ' · ' || array_to_string(v_station.services, ', ')
               ELSE ''
          END || '). ';
      END IF;
    END IF;

    -- 4) Actividad real de viajeros en las últimas 24h + invitación
    SELECT COUNT(*) INTO v_chat_24h
    FROM public.messages
    WHERE room_id = v_room.room_id
      AND is_system = false
      AND created_at >= now() - interval '24 hours';

    IF v_chat_24h > 0 THEN
      v_body := v_body || '💬 ' || v_chat_24h || ' mensaje(s) de viajeros hoy. ¡Comparte cómo va tu tren!';
    ELSE
      v_body := v_body || '¿Vas en ruta ahora? Cuéntanos vía y puntualidad.';
    END IF;

    INSERT INTO public.messages (room_id, zone, user_id, user_name, user_avatar, text, is_system)
    VALUES (
      v_room.room_id,
      'Boletín Oficial',
      NULL,
      'InfoVagón 🤖',
      '',
      left(v_body, 490),
      true
    );

    v_inserted := v_inserted + 1;
  END LOOP;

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
