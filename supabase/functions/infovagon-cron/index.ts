import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const OFFICIAL_BOT_NAME = 'InfoVagón 🤖';
const OFFICIAL_ZONE = 'Rodalies · Oficial';
const RODALIES_RSS_URL = 'https://www.gencat.cat/rodalies/incidencies_rodalies_rss_es_ES.xml';

const DIRECT_LINES_PATTERN = /\b(R13|R14|R15|R16|R17|RT1|RT2)\b/i;
const R2_CORRIDOR_PATTERN = /\bR2(?:\s*Sud)?\b/i;
const CORRIDOR_STATIONS_PATTERN =
  /\b(Tarragona|Sant Vicenç de Calders|Sant Vicenç|Reus|Tortosa|Ulldecona|L'Aldea|Amposta|L'Ametlla|L'Hospitalet de l'Infant|Vandellòs|Cambrils|Salou|PortAventura|Vila-seca|Altafulla|Torredembarra|El Vendrell|L'Arboç|Calafell|Cunit|Segur de Calafell|Vilanova i la Geltrú|Vilanova|Sitges|Garraf|Castelldefels|Gavà|Picamoixons|Montblanc|Móra la Nova|Falset)\b/i;

function decodeXml(text) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tag) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? decodeXml(match[1]) : '';
}

function isCorridorAlert(combined) {
  if (DIRECT_LINES_PATTERN.test(combined) || CORRIDOR_STATIONS_PATTERN.test(combined)) return true;
  return R2_CORRIDOR_PATTERN.test(combined) && /\b(Sants|Barcelona|Passeig de Gràcia|Estació de França)\b/i.test(combined);
}

function detectAffectedRooms(combined) {
  if (!isCorridorAlert(combined)) return [];
  const rooms = new Set(['CAFETERIA']);
  if (
    /\b(R13|R14|R15|R16|R17|R2)\b/i.test(combined) ||
    /\b(Tarragona|Sant Vicenç|Vilanova|Sitges|Castelldefels|Gavà|Altafulla|Torredembarra|Barcelona|Sants|Passeig de Gràcia|Estació de França|Cunit|Calafell|Segur)\b/i.test(combined)
  ) {
    rooms.add('TGN-BCN');
    rooms.add('BCN-TGN');
  }
  if (
    /\b(R16|R2)\b/i.test(combined) ||
    /\b(Tortosa|Ulldecona|L'Aldea|Amposta|L'Ametlla|L'Hospitalet|Vandellòs|Cambrils|Tarragona|Sant Vicenç|Castelldefels|Gavà|Vilanova|Sitges)\b/i.test(combined)
  ) {
    rooms.add('R16');
  }
  if (/\bRT1\b/i.test(combined) || /\b(Reus|Vila-seca|Picamoixons|Selva del Camp|Alcover|Tarragona)\b/i.test(combined)) {
    rooms.add('RT1');
  }
  if (/\bRT2\b/i.test(combined) || /\b(Salou|PortAventura|L'Arboç|El Vendrell|Calafell|Cunit|Sant Vicenç|Torredembarra|Altafulla|Tarragona)\b/i.test(combined)) {
    rooms.add('RT2');
  }
  return Array.from(rooms);
}

async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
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

  const rssRes = await fetch(RODALIES_RSS_URL, { signal: AbortSignal.timeout(5000) });
  if (!rssRes.ok) {
    return Response.json({ ok: false, error: 'Failed to fetch Rodalies RSS' }, { status: 502 });
  }

  const xml = await rssRes.text();
  const blocks = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) || [];
  let publishedCount = 0;

  for (const block of blocks) {
    const title = extractTag(block, 'title');
    const description = extractTag(block, 'description');
    const combined = `${title} ${description}`;
    const rooms = detectAffectedRooms(combined);
    if (rooms.length === 0) continue;

    const hash = await sha256Hex(`${title}|${description}`);
    const lineTag = (title.match(/^(Línea\s+[A-Z0-9,\s]+)\./i)?.[1] || 'Rodalies').trim();
    const body = (description || title).replace(/\s+/g, ' ').trim();
    const suffix = ' ¿Cómo está afectando ahora mismo a vuestro tren o andén?';
    const maxLen = 490 - `🚨 Aviso oficial ${lineTag}: `.length - suffix.length;
    const text = `🚨 Aviso oficial ${lineTag}: ${body.length > maxLen ? `${body.slice(0, maxLen - 1)}…` : body}${suffix}`;

    for (const roomId of rooms) {
      const { error: logErr } = await supabase
        .from('infovagon_sent_log')
        .insert({ dedup_key: `rodalies:${hash}:${roomId}` });
      if (logErr) continue;

      const { error: msgErr } = await supabase.from('messages').insert([{
        room_id: roomId,
        zone: OFFICIAL_ZONE,
        user_id: null,
        user_name: OFFICIAL_BOT_NAME,
        user_avatar: '',
        text,
        is_system: true,
      }]);
      if (!msgErr) publishedCount += 1;
    }
  }

  return Response.json({ ok: true, publishedCount });
});
