import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const OFFICIAL_BOT_NAME = 'InfoVagón 🤖';
const OFFICIAL_ZONE = 'Boletín Oficial';

const BULLETINS = {
  '0730': [
    {
      room_id: 'TGN-BCN',
      text: '☕ ¡Buenos días viajeros! Arranca la hora punta hacia Barcelona. ¿Cómo van hoy los enlaces en Sant Vicenç y la R15/R16? Avisad por aquí si hay retrasos 🚆',
    },
  ],
  '1130': [
    {
      room_id: 'CAFETERIA',
      text: '📢 Boletín de media mañana: recordad revisar los horarios antes de salir y reportar cualquier incidencia en la pestaña de avisos para ayudar a los demás.',
    },
  ],
  '1430': [
    {
      room_id: 'R16',
      text: '🎒 ¡Hora punta de mediodía y salida de clases! ¿Alguien viajando hacia Reus, Cambrils, Salou o Tortosa ahora mismo?',
    },
    {
      room_id: 'RT1',
      text: '🎒 ¡Hora punta de mediodía en la RT1! ¿Cómo circula hoy el enlace entre Tarragona, Vila-seca y Reus?',
    },
  ],
  '1800': [
    {
      room_id: 'BCN-TGN',
      text: '🌆 ¡Turno de vuelta a casa desde Sants y Passeig de Gràcia! ¿Cómo están los andenes esta tarde? Haceos compañía en el vagón virtual.',
    },
  ],
};

function getMadridParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: parts.weekday,
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

function detectSlot({ weekday, hour, minute }) {
  if (weekday === 'Sat' || weekday === 'Sun') return null;
  if (hour === 7 && minute >= 25 && minute <= 35) return '0730';
  if (hour === 11 && minute >= 25 && minute <= 35) return '1130';
  if (hour === 14 && minute >= 25 && minute <= 35) return '1430';
  if (hour === 18 && minute >= 0 && minute <= 5) return '1800';
  return null;
}

Deno.serve(async (req) => {
  const cronSecret = Deno.env.get('CRON_SECRET');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');

  if (!supabaseUrl || !serviceKey) {
    return Response.json({ error: 'Missing Supabase server configuration' }, { status: 500 });
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const validSecrets = [cronSecret, serviceKey].filter(Boolean);
  if (!token || !validSecrets.includes(token)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(req.url);
  const requestedSlot = url.searchParams.get('slot');
  const madridNow = getMadridParts();
  const slot = requestedSlot || detectSlot(madridNow);

  if (!slot || !BULLETINS[slot]) {
    return Response.json({ ok: true, skipped: true, reason: 'Outside scheduled weekday slots', madridNow });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const dayStartIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const published = [];

  for (const item of BULLETINS[slot]) {
    const { data: recent } = await supabase
      .from('messages')
      .select('id, created_at')
      .eq('room_id', item.room_id)
      .eq('is_system', true)
      .eq('user_name', OFFICIAL_BOT_NAME)
      .eq('text', item.text)
      .gte('created_at', dayStartIso)
      .limit(5);

    const alreadySentToday = (recent || []).some(
      (row) => getMadridParts(new Date(row.created_at)).dateKey === madridNow.dateKey,
    );

    if (alreadySentToday) continue;

    const { error } = await supabase.from('messages').insert([{
      room_id: item.room_id,
      zone: OFFICIAL_ZONE,
      user_id: null,
      user_name: OFFICIAL_BOT_NAME,
      user_avatar: '',
      text: item.text,
      is_system: true,
    }]);

    if (error) {
      return Response.json({ error: error.message, room_id: item.room_id }, { status: 500 });
    }
    published.push(item.room_id);
  }

  return Response.json({ ok: true, slot, published });
});
