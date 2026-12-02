import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const OFFICIAL_BOT_NAME = 'InfoVagón 🤖';
const OFFICIAL_ZONE = 'Boletín Oficial';
const RODALIES_RSS_URL = 'https://www.gencat.cat/rodalies/incidencies_rodalies_rss_es_ES.xml';
const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=41.1189&longitude=1.2445&current=temperature_2m,wind_speed_10m&timezone=Europe%2FMadrid';

const ROOMS = [
  { id: 'CAFETERIA', label: 'Vagón Cafetería', direction: null, lineFilter: null },
  { id: 'TGN-BCN', label: 'Tarragona → Barcelona', direction: 'tgn-bcn', lineFilter: 'R14' },
  { id: 'BCN-TGN', label: 'Barcelona → Tarragona', direction: 'bcn-tgn', lineFilter: 'R14' },
  { id: 'R16', label: 'Línea R16', direction: null, lineFilter: 'R16' },
  { id: 'RT1', label: 'Línea RT1', direction: null, lineFilter: 'RT1' },
  { id: 'RT2', label: 'Línea RT2', direction: null, lineFilter: 'RT2' },
];

function getMadridSlot(date = new Date()) {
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
  const hour = Number(parts.hour);
  const minuteBucket = Number(parts.minute) >= 30 ? '30' : '00';
  const slotKey = `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${minuteBucket}`;
  const isWeekend = parts.weekday === 'Sat' || parts.weekday === 'Sun';
  return {
    slotKey,
    timeLabel: `${parts.hour}:${minuteBucket}`,
    dayLabel: isWeekend ? 'Fin de semana' : 'Laborable',
    timeStr: `${parts.hour}:${parts.minute}:00`,
    slotIdx: hour * 2 + (minuteBucket === '30' ? 1 : 0),
  };
}

function parseRssAlerts(xml) {
  const matches = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) || [];
  return matches
    .map((block) => {
      const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const raw = titleMatch ? titleMatch[1] : '';
      return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    })
    .filter(Boolean);
}

async function fetchExternalContext() {
  const [rssRes, weatherRes] = await Promise.allSettled([
    fetch(RODALIES_RSS_URL, { signal: AbortSignal.timeout(5000) }),
    fetch(WEATHER_URL, { signal: AbortSignal.timeout(5000) }),
  ]);

  let rodaliesAlerts = [];
  if (rssRes.status === 'fulfilled' && rssRes.value.ok) {
    rodaliesAlerts = parseRssAlerts(await rssRes.value.text());
  }

  let temp = null;
  if (weatherRes.status === 'fulfilled' && weatherRes.value.ok) {
    const json = await weatherRes.value.json();
    if (json?.current?.temperature_2m != null) temp = json.current.temperature_2m;
  }

  return { rodaliesAlerts, temp };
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

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const slot = getMadridSlot();
  const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const [ext, incidentsRes, schedulesRes, stationsRes] = await Promise.all([
    fetchExternalContext(),
    supabase
      .from('incidents')
      .select('line_id, zone, description, created_at')
      .gte('created_at', twentyFourHoursAgo)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('train_schedules')
      .select('direction, departs, arrives, from_station, to_station, train_type')
      .eq('active', true)
      .order('departs', { ascending: true }),
    supabase
      .from('stations')
      .select('name, lines, services, sort_order')
      .eq('active', true)
      .order('sort_order', { ascending: true }),
  ]);

  const allIncidents = incidentsRes.data || [];
  const allSchedules = schedulesRes.data || [];
  const allStations = stationsRes.data || [];
  const published = [];

  for (const room of ROOMS) {
    const { data: recentBot } = await supabase
      .from('messages')
      .select('created_at')
      .eq('room_id', room.id)
      .eq('is_system', true)
      .eq('user_name', OFFICIAL_BOT_NAME)
      .gte('created_at', oneHourAgo)
      .limit(5);

    if ((recentBot || []).some((m) => getMadridSlot(new Date(m.created_at)).slotKey === slot.slotKey)) {
      continue;
    }

    const parts = [`🕒 ${slot.timeLabel} (${slot.dayLabel}) · ${room.label}.`];
    if (ext.temp != null) parts.push(`🌤️ ${ext.temp} °C en Tarragona.`);

    if (room.direction) {
      const dirTrains = allSchedules.filter((s) => s.direction === room.direction);
      const upcoming = dirTrains.find((s) => s.departs >= slot.timeStr);
      const nextTrain = upcoming || dirTrains[0];
      if (nextTrain) {
        parts.push(
          `${upcoming ? '🚆 Próximo tren:' : '🚆 Primer servicio registrado:'} ${nextTrain.departs.slice(0, 5)} → ${nextTrain.arrives.slice(0, 5)} (${nextTrain.train_type}).`,
        );
      }
    }

    const roomInc = allIncidents.find((inc) => {
      if (inc.created_at < twelveHoursAgo) return false;
      if (room.id === 'CAFETERIA') return true;
      if (inc.line_id === room.id) return true;
      return (room.id === 'TGN-BCN' || room.id === 'BCN-TGN') && ['R14', 'R15', 'R16'].includes(inc.line_id);
    });

    if (roomInc) {
      parts.push(`⚠️ Aviso en ${roomInc.line_id} (${roomInc.zone}): ${roomInc.description.slice(0, 130)}.`);
    } else if (ext.rodaliesAlerts.length > 0) {
      parts.push(`📢 Rodalies: ${ext.rodaliesAlerts[0].slice(0, 140)}.`);
    } else {
      parts.push('✅ Sin incidencias recientes reportadas en las últimas 12h.');
    }

    const roomStations = room.lineFilter
      ? allStations.filter((st) => Array.isArray(st.lines) && st.lines.includes(room.lineFilter))
      : allStations;
    if (roomStations.length > 0) {
      const st = roomStations[slot.slotIdx % roomStations.length];
      parts.push(`📍 Estación ${st.name} (${st.lines.join('/')}).`);
    }

    const { error } = await supabase.from('messages').insert([{
      room_id: room.id,
      zone: OFFICIAL_ZONE,
      user_id: null,
      user_name: OFFICIAL_BOT_NAME,
      user_avatar: '',
      text: parts.join(' ').slice(0, 490),
      is_system: true,
    }]);

    if (error) {
      return Response.json({ error: error.message, room_id: room.id }, { status: 500 });
    }
    published.push(room.id);
  }

  return Response.json({ ok: true, slot: slot.slotKey, published });
});
