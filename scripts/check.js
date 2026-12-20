const assert = require('assert');
const { normalizePakistanPhone, buildWhatsAppUrl, calculateOpportunityScore } = require('../src/main/utils/phone');
const { buildOverpassQuery } = require('../src/main/services/overpass');
const { leadsToCsv, csvToLeads } = require('../src/main/services/csv');
const { PAKISTAN_CITIES, NICHES } = require('../src/main/data/pakistanLocations');

// Phone normalization checks
const p1 = normalizePakistanPhone('0300-1234567');
assert.strictEqual(p1.digits, '923001234567');
assert.strictEqual(p1.isMobile, true);
assert.strictEqual(p1.display, '+92 300 1234567');

const p2 = normalizePakistanPhone('+92 321 9876543');
assert.strictEqual(p2.digits, '923219876543');
assert.strictEqual(p2.isMobile, true);

const p3 = normalizePakistanPhone('0092 333 1112223');
assert.strictEqual(p3.digits, '923331112223');
assert.strictEqual(p3.isMobile, true);

const p4 = normalizePakistanPhone('042-35761234');
assert.strictEqual(p4.digits, '924235761234');
assert.strictEqual(p4.isMobile, false);

const wa = buildWhatsAppUrl('0300-1234567', 'Hello');
assert.strictEqual(wa, 'https://wa.me/923001234567?text=Hello');

// Score checks
const hotScore = calculateOpportunityScore({ phoneDigits: '923001234567', isMobile: true, website: '', address: 'Lahore' });
const withWebScore = calculateOpportunityScore({ phoneDigits: '923001234567', isMobile: true, website: 'https://example.pk', address: 'Lahore' });
assert.ok(hotScore > withWebScore, 'No-website lead must score higher than lead with website');

// Overpass query check
const q = buildOverpassQuery({
  lat: 31.5204,
  lng: 74.3587,
  radiusMeters: 10000,
  osmFilters: ['["amenity"="dentist"]'],
  keyword: '',
  limit: 100
});
assert.ok(q.includes('around:10000,31.5204,74.3587'));

// CSV round-trip check
const sample = [
  {
    name: 'Smile Dental, Gulberg',
    city: 'Lahore',
    niche: 'Dentist',
    phone: '+92 300 1234567',
    phoneDigits: '923001234567',
    isMobile: true,
    website: '',
    social: '',
    email: '',
    address: 'Main Blvd, Gulberg',
    rating: null,
    score: 95,
    status: 'new',
    notes: 'Call at 4pm',
    source: 'osm'
  }
];
const csv = leadsToCsv(sample);
const parsed = csvToLeads(csv);
assert.strictEqual(parsed.length, 1);
assert.strictEqual(parsed[0].name, 'Smile Dental, Gulberg');
assert.strictEqual(parsed[0].phoneDigits, '923001234567');

console.log(`ALL CHECKS PASSED (${PAKISTAN_CITIES.length} cities, ${NICHES.length} niches ready)`);
