const RODALIES_RSS_URL = 'https://www.gencat.cat/rodalies/incidencies_rodalies_rss_es_ES.xml';
const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=41.1189&longitude=1.2445&current=temperature_2m,weather_code,wind_speed_10m&timezone=Europe%2FMadrid';

const CORRIDOR_LINE_PATTERN = /\b(R13|R14|R15|R16|R17|RT1|RT2|R2)\b/i;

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
      corridor: CORRIDOR_LINE_PATTERN.test(combined),
    });
  }
  items.sort((a, b) => Number(b.corridor) - Number(a.corridor));
  return items.slice(0, 8);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=60');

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
      items,
      weather,
    });
  } catch {
    return res.status(200).json({
      updatedAt: new Date().toISOString(),
      items: [],
      weather: null,
    });
  }
}
