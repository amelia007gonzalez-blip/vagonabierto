import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const RODALIES_RSS_URL = 'https://www.gencat.cat/rodalies/incidencies_rodalies_rss_es_ES.xml';
const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=41.1189&longitude=1.2445&current=temperature_2m,weather_code,wind_speed_10m&timezone=Europe%2FMadrid';

const OFFICIAL_BOT_NAME = 'InfoVagón 🤖';
const OFFICIAL_ZONE = 'Rodalies · Oficial';

const DIRECT_LINES_PATTERN = /\b(R13|R14|R15|R16|R17|RT1|RT2)\b/i;
const R2_CORRIDOR_PATTERN = /\bR2(?:\s*Sud)?\b/i;
const CORRIDOR_STATIONS_PATTERN =
  /\b(Tarragona|Sant Vicenç de Calders|Sant Vicenç|Reus|Tortosa|Ulldecona|L'Aldea|Amposta|L'Ametlla|L'Hospitalet de l'Infant|Vandellòs|Cambrils|Salou|PortAventura|Vila-seca|Altafulla|Torredembarra|El Vendrell|L'Arboç|Calafell|Cunit|Segur de Calafell|Vilanova i la Geltrú|Vilanova|Sitges|Garraf|Castelldefels|Gavà|Picamoixons|Montblanc|Móra la Nova|Falset)\b/i;

function decodeXmlEntities(text) {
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
  return match ? decodeXmlEntities(match[1]) : '';
}

function isCorridorAlert(combined) {
  if (DIRECT_LINES_PATTERN.test(combined)) return true;
  if (CORRIDOR_STATIONS_PATTERN.test(combined)) return true;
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

function parseRssItems(xml) {
  const items = [];
  const itemMatches = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) || [];
  for (const block of itemMatches) {
    const title = extractTag(block, 'title');
    const description = extractTag(block, 'description');
    const pubDate = extractTag(block, 'pubDate');
    if (!title && !description) continue;
    const combined = `${title} ${description}`;
    items.push({
      title,
      description,
      pubDate,
      corridor: isCorridorAlert(combined),
      rooms: detectAffectedRooms(combined),
    });
  }
  items.sort((a, b) => Number(b.corridor) - Number(a.corridor));
  return items.slice(0, 10);
}

function formatAlertMessage(item) {
  const linePrefixMatch = item.title.match(/^(Línea\s+[A-Z0-9,\s]+)\./i);
  const lineTag = linePrefixMatch ? linePrefixMatch[1].trim() : 'Rodalies';
  const body = (item.description || item.title).replace(/\s+/g, ' ').trim();
  const suffix = ' ¿Cómo está afectando ahora mismo a vuestro tren o andén?';
  const maxBodyLen = 490 - `🚨 Aviso oficial ${lineTag}: `.length - suffix.length;
  const trimmedBody = body.length > maxBodyLen ? `${body.slice(0, maxBodyLen - 1)}…` : body;
  return `🚨 Aviso oficial ${lineTag}: ${trimmedBody}${suffix}`;
}

async function syncCorridorAlertsToRooms(items) {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return { synced: 0, configured: false };

  const corridorItems = items.filter((item) => item.corridor && item.rooms.length > 0);
  if (corridorItems.length === 0) return { synced: 0, configured: true };

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let synced = 0;

  for (const item of corridorItems) {
    const hash = crypto
      .createHash('sha256')
      .update(`${item.title}|${item.description}`)
      .digest('hex')
      .slice(0, 16);
    const text = formatAlertMessage(item);

    for (const roomId of item.rooms) {
      const dedupKey = `rodalies:${hash}:${roomId}`;
      const { error: logError } = await supabase
        .from('infovagon_sent_log')
        .insert({ dedup_key: dedupKey });

      if (logError) continue;

      const { error: msgError } = await supabase.from('messages').insert([{
        room_id: roomId,
        zone: OFFICIAL_ZONE,
        user_id: null,
        user_name: OFFICIAL_BOT_NAME,
        user_avatar: '',
        text,
        is_system: true,
      }]);

      if (!msgError) synced += 1;
    }
  }

  return { synced, configured: true };
}

export default async function handler(req, res) {
  const isSyncCall = req.query?.sync === '1';
  res.setHeader(
    'Cache-Control',
    isSyncCall ? 'no-store' : 's-maxage=300, stale-while-revalidate=60',
  );

  try {
    const [rssResult, weatherResult] = await Promise.allSettled([
      fetch(RODALIES_RSS_URL, { signal: AbortSignal.timeout(5000) }),
      fetch(WEATHER_URL, { signal: AbortSignal.timeout(5000) }),
    ]);

    let items = [];
    if (rssResult.status === 'fulfilled' && rssResult.value.ok) {
      const xml = await rssResult.value.text();
      items = parseRssItems(xml);
    }

    const syncStatus = await syncCorridorAlertsToRooms(items);

    let weather = null;
    if (weatherResult.status === 'fulfilled' && weatherResult.value.ok) {
      const json = await weatherResult.value.json();
      if (json?.current) {
        weather = {
          temperature: json.current.temperature_2m,
          windSpeed: json.current.wind_speed_10m,
          weatherCode: json.current.weather_code,
        };
      }
    }

    return res.status(200).json({
      updatedAt: new Date().toISOString(),
      items: items.slice(0, 8).map(({ title, description, pubDate, corridor }) => ({
        title,
        description,
        pubDate,
        corridor,
      })),
      weather,
      sync: syncStatus,
    });
  } catch {
    return res.status(200).json({
      updatedAt: new Date().toISOString(),
      items: [],
      weather: null,
      sync: { synced: 0, configured: false },
    });
  }
}
