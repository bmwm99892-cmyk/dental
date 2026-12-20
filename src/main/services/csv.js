const { normalizePakistanPhone, calculateOpportunityScore } = require('../utils/phone');

const CSV_HEADERS = [
  'Name',
  'City',
  'Niche',
  'Phone',
  'WhatsApp_Ready',
  'Website',
  'Social',
  'Email',
  'Address',
  'Rating',
  'Score',
  'Status',
  'Notes',
  'Source'
];

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function leadsToCsv(leads) {
  const rows = [CSV_HEADERS.join(',')];
  for (const l of leads) {
    rows.push(
      [
        l.name,
        l.city,
        l.niche,
        l.phone,
        l.isMobile ? 'Yes' : 'No',
        l.website,
        l.social,
        l.email,
        l.address,
        l.rating ?? '',
        l.score ?? 0,
        l.status || 'new',
        l.notes || '',
        l.source || ''
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return '\uFEFF' + rows.join('\r\n');
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function csvToLeads(content) {
  const clean = content.replace(/^\uFEFF/, '');
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const findIdx = (...names) => headers.findIndex((h) => names.some((n) => h.includes(n)));

  const idxName = findIdx('name', 'business', 'company');
  const idxCity = findIdx('city', 'location');
  const idxNiche = findIdx('niche', 'category', 'type');
  const idxPhone = findIdx('phone', 'mobile', 'whatsapp', 'number', 'contact');
  const idxWebsite = findIdx('website', 'url', 'site');
  const idxAddress = findIdx('address');
  const idxNotes = findIdx('note');
  const idxEmail = findIdx('email');

  const imported = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const name = idxName >= 0 ? cols[idxName] : cols[0];
    if (!name) continue;
    const rawPhone = idxPhone >= 0 ? cols[idxPhone] : '';
    const phoneInfo = normalizePakistanPhone(rawPhone);
    const website = idxWebsite >= 0 ? cols[idxWebsite] : '';

    const lead = {
      name,
      city: idxCity >= 0 ? cols[idxCity] : '',
      niche: idxNiche >= 0 ? cols[idxNiche] : 'Imported',
      phone: phoneInfo.display || rawPhone,
      phoneDigits: phoneInfo.digits,
      isMobile: phoneInfo.isMobile,
      website,
      address: idxAddress >= 0 ? cols[idxAddress] : '',
      email: idxEmail >= 0 ? cols[idxEmail] : '',
      notes: idxNotes >= 0 ? cols[idxNotes] : '',
      source: 'csv',
      status: 'new'
    };
    lead.score = calculateOpportunityScore(lead);
    imported.push(lead);
  }
  return imported;
}

module.exports = {
  leadsToCsv,
  csvToLeads
};
