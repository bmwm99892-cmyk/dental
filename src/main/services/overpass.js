const { getCityById, getNicheById } = require('../data/pakistanLocations');
const { normalizePakistanPhone, calculateOpportunityScore } = require('../utils/phone');

const OVERPASS_ENDPOINTS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter'
];

function extractPhone(tags) {
  return (
    tags['contact:whatsapp'] ||
    tags['contact:mobile'] ||
    tags['mobile'] ||
    tags['phone'] ||
    tags['contact:phone'] ||
    ''
  );
}

function extractWebsite(tags) {
  return tags['website'] || tags['contact:website'] || tags['url'] || '';
}

function extractSocial(tags) {
  return (
    tags['contact:instagram'] ||
    tags['contact:facebook'] ||
    tags['facebook'] ||
    tags['instagram'] ||
    ''
  );
}

function extractAddress(tags, fallbackCity) {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || fallbackCity
  ].filter(Boolean);
  return parts.join(', ');
}

function inferCategory(tags, fallbackLabel) {
  const raw = tags.amenity || tags.shop || tags.office || tags.leisure || tags.tourism || tags.healthcare;
  if (!raw) return fallbackLabel;
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}

function buildOverpassQuery({ lat, lng, radiusMeters, osmFilters, keyword, limit, onlyWithPhone, isAllNiche }) {
  const safeLimit = Math.min(Math.max(Number(limit) || 250, 20), 400);
  const around = `(around:${Math.round(radiusMeters)},${lat},${lng})`;

  const lines = [];
  if (keyword && keyword.trim()) {
    const escaped = keyword.trim().replace(/["\\]/g, '').replace(/[.*+?^${}()|[\]]/g, '\\$&');
    lines.push(`node["name"~"${escaped}",i]${around};`);
  } else if (isAllNiche && onlyWithPhone) {
    // Fast, high-yield query for "All Local Businesses" with phone numbers
    lines.push(`node["phone"]["name"]${around};`);
    lines.push(`node["contact:phone"]["name"]${around};`);
  } else if (onlyWithPhone) {
    for (const f of osmFilters) {
      lines.push(`node${f}["phone"]${around};`);
      lines.push(`node${f}["contact:phone"]${around};`);
    }
  } else {
    for (const f of osmFilters) {
      lines.push(`node${f}${around};`);
    }
  }

  return `[out:json][timeout:18];\n(\n  ${lines.join('\n  ')}\n);\nout tags ${safeLimit};`;
}

async function fetchWithTimeout(url, options, timeoutMs = 18000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function queryOverpass(query) {
  const errors = [];

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'User-Agent': 'PakLeadFinder/1.0 (Electron Desktop Lead Tool)'
          },
          body: 'data=' + encodeURIComponent(query)
        },
        18000
      );

      if (!res.ok) {
        errors.push(`${new URL(endpoint).hostname}: HTTP ${res.status}`);
        continue;
      }

      const rawText = await res.text();
      let json;
      try {
        json = JSON.parse(rawText);
      } catch {
        errors.push(`${new URL(endpoint).hostname}: non-JSON/busy`);
        continue;
      }
      if (!json || !Array.isArray(json.elements)) {
        errors.push(`${new URL(endpoint).hostname}: invalid response`);
        continue;
      }

      // Some Overpass mirrors return HTTP 200 with a remark about timeout & 0 elements
      if (json.elements.length === 0 && json.remark && /timed out|runtime error|too busy/i.test(json.remark)) {
        errors.push(`${new URL(endpoint).hostname}: query timed out`);
        continue;
      }

      return json;
    } catch (err) {
      errors.push(`${new URL(endpoint).hostname}: ${err.name === 'AbortError' ? 'timeout' : err.message}`);
    }
  }

  throw new Error(`OpenStreetMap servers busy/unreachable (${errors.join(' | ')}). Try smaller radius (e.g. 5–8 km) or add a Google Places API key in Settings.`);
}

async function searchOpenStreetMap({ cityId, nicheId, radiusKm, keyword, onlyWithPhone, onlyNoWebsite, limit = 250 }) {
  const city = getCityById(cityId);
  const niche = getNicheById(nicheId);
  const radiusMeters = Math.min(Math.max(Number(radiusKm) || city.radiusKm || 10, 1), 35) * 1000;

  let query = buildOverpassQuery({
    lat: city.lat,
    lng: city.lng,
    radiusMeters,
    osmFilters: niche.osmFilters,
    keyword,
    limit,
    onlyWithPhone,
    isAllNiche: nicheId === 'all'
  });

  let data;
  try {
    data = await queryOverpass(query);
  } catch (firstErr) {
    // Fallback with smaller radius & simple query for huge cities / slow mirrors
    const fallbackRadius = Math.min(radiusMeters, 8000);
    if (fallbackRadius < radiusMeters) {
      query = buildOverpassQuery({
        lat: city.lat,
        lng: city.lng,
        radiusMeters: fallbackRadius,
        osmFilters: niche.osmFilters,
        keyword,
        limit: 150,
        onlyWithPhone,
        isAllNiche: nicheId === 'all'
      });
      data = await queryOverpass(query);
    } else {
      throw firstErr;
    }
  }

  const seen = new Set();
  const results = [];

  for (const el of data.elements) {
    const tags = el.tags || {};
    const name = (tags.name || tags['name:en'] || '').trim();
    if (!name) continue;

    const rawPhone = extractPhone(tags);
    const phoneInfo = normalizePakistanPhone(rawPhone);
    const website = extractWebsite(tags).trim();
    const social = extractSocial(tags).trim();

    if (onlyWithPhone && !phoneInfo.digits) continue;
    if (onlyNoWebsite && website) continue;

    const dedupeKey = phoneInfo.digits ? `p:${phoneInfo.digits}` : `n:${name.toLowerCase()}|${city.name.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const lat = el.lat ?? el.center?.lat ?? null;
    const lng = el.lon ?? el.center?.lon ?? null;

    const lead = {
      id: `osm-${el.type}-${el.id}`,
      name,
      city: city.name,
      niche: inferCategory(tags, niche.label),
      phone: phoneInfo.display,
      phoneDigits: phoneInfo.digits,
      isMobile: phoneInfo.isMobile,
      website,
      social,
      email: tags['email'] || tags['contact:email'] || '',
      address: extractAddress(tags, city.name),
      rating: null,
      reviewCount: null,
      lat,
      lng,
      source: 'osm'
    };
    lead.score = calculateOpportunityScore(lead);
    results.push(lead);
  }

  results.sort((a, b) => b.score - a.score || (b.isMobile ? 1 : 0) - (a.isMobile ? 1 : 0));

  return {
    source: 'osm',
    city: city.name,
    niche: niche.label,
    totalScanned: data.elements.length,
    leads: results
  };
}

module.exports = {
  searchOpenStreetMap,
  buildOverpassQuery
};
