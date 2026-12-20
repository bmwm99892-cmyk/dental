const { getCityById, getNicheById } = require('../data/pakistanLocations');
const { normalizePakistanPhone, calculateOpportunityScore } = require('../utils/phone');

/**
 * Optional Google Places API (New v1) Text Search using the user's own API key.
 */
async function searchGooglePlaces({ apiKey, cityId, nicheId, keyword, onlyWithPhone, onlyNoWebsite }) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Google Places API key is missing. Add it in Settings or switch to Free OpenStreetMap.');
  }

  const city = getCityById(cityId);
  const niche = getNicheById(nicheId);
  const term = keyword && keyword.trim() ? keyword.trim() : niche.googleQuery;
  const textQuery = `${term} in ${city.name}, Pakistan`;

  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey.trim(),
      'X-Goog-FieldMask': [
        'places.id',
        'places.displayName',
        'places.formattedAddress',
        'places.nationalPhoneNumber',
        'places.internationalPhoneNumber',
        'places.websiteUri',
        'places.rating',
        'places.userRatingCount',
        'places.location',
        'places.primaryTypeDisplayName'
      ].join(',')
    },
    body: JSON.stringify({
      textQuery,
      pageSize: 20,
      languageCode: 'en',
      regionCode: 'PK'
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Places API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const json = await response.json();
  const places = Array.isArray(json.places) ? json.places : [];
  const results = [];

  for (const p of places) {
    const name = p.displayName?.text?.trim() || '';
    if (!name) continue;

    const rawPhone = p.internationalPhoneNumber || p.nationalPhoneNumber || '';
    const phoneInfo = normalizePakistanPhone(rawPhone);
    const website = (p.websiteUri || '').trim();

    if (onlyWithPhone && !phoneInfo.digits) continue;
    if (onlyNoWebsite && website) continue;

    const lead = {
      id: `gp-${p.id}`,
      name,
      city: city.name,
      niche: p.primaryTypeDisplayName?.text || niche.label,
      phone: phoneInfo.display,
      phoneDigits: phoneInfo.digits,
      isMobile: phoneInfo.isMobile,
      website,
      social: '',
      email: '',
      address: p.formattedAddress || city.name,
      rating: typeof p.rating === 'number' ? p.rating : null,
      reviewCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
      lat: p.location?.latitude ?? null,
      lng: p.location?.longitude ?? null,
      source: 'google'
    };
    lead.score = calculateOpportunityScore(lead);
    results.push(lead);
  }

  results.sort((a, b) => b.score - a.score);

  return {
    source: 'google',
    city: city.name,
    niche: niche.label,
    totalScanned: places.length,
    leads: results
  };
}

module.exports = {
  searchGooglePlaces
};
