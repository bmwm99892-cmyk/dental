const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_TEMPLATES = [
  {
    id: 'roman-urdu-friendly',
    name: 'Roman Urdu — Friendly Intro',
    body: 'Assalam-o-Alaikum! Maine Google Maps / online search par {business} ({city}) dekha. Aapka kaam bohat acha hai, lekin maine note kiya ke aapki website abhi nahi bani hui. Main professional, mobile-friendly websites banata hoon jo {niche} businesses ko zyada customers aur WhatsApp inquiries laati hain. Kya main aapko 1-minute sample demo bhej sakta hoon? — {sender}'
  },
  {
    id: 'english-direct',
    name: 'English — Direct Website Pitch',
    body: 'Hi {business} team! I found your {niche} business in {city} and noticed you don\'t have a website yet. A clean, fast website with WhatsApp booking helps local customers trust you and contact you directly. I\'d love to share a quick demo tailored for {business}. Interested? — {sender}'
  },
  {
    id: 'follow-up-short',
    name: 'Follow-Up (Short)',
    body: 'Assalam-o-Alaikum! {business} ke liye website demo share karne ka poocha tha. Agar abhi busy hain to jab free hon bata dijiyega, main simple sample link bhej doon ga. Shukriya! — {sender}'
  }
];

const DEFAULT_SETTINGS = {
  senderName: 'Your Name',
  agencyName: 'Web Studio PK',
  googleApiKey: '',
  defaultCityId: 'lahore',
  defaultRadiusKm: 10
};

function createStore(dataDir) {
  const filePath = path.join(dataDir, 'paklead-store.json');

  function ensureDir() {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  function defaultData() {
    return {
      leads: [],
      templates: DEFAULT_TEMPLATES,
      settings: { ...DEFAULT_SETTINGS },
      history: []
    };
  }

  function load() {
    ensureDir();
    if (!fs.existsSync(filePath)) {
      const initial = defaultData();
      save(initial);
      return initial;
    }
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        leads: Array.isArray(parsed.leads) ? parsed.leads : [],
        templates: Array.isArray(parsed.templates) && parsed.templates.length ? parsed.templates : DEFAULT_TEMPLATES,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        history: Array.isArray(parsed.history) ? parsed.history : []
      };
    } catch {
      return defaultData();
    }
  }

  function save(data) {
    ensureDir();
    const tmpPath = filePath + '.tmp';
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, filePath);
  }

  function leadKey(lead) {
    if (lead.phoneDigits) return `p:${lead.phoneDigits}`;
    return `n:${(lead.name || '').toLowerCase().trim()}|c:${(lead.city || '').toLowerCase().trim()}`;
  }

  function upsertLeads(incoming) {
    const data = load();
    const indexByKey = new Map();
    data.leads.forEach((l, idx) => indexByKey.set(leadKey(l), idx));

    let added = 0;
    let skipped = 0;
    const now = new Date().toISOString();

    for (const item of incoming) {
      const key = leadKey(item);
      if (indexByKey.has(key)) {
        skipped++;
        continue;
      }
      const record = {
        id: item.id || crypto.randomUUID(),
        name: (item.name || '').trim(),
        city: (item.city || '').trim(),
        niche: (item.niche || '').trim(),
        phone: item.phone || '',
        phoneDigits: item.phoneDigits || '',
        isMobile: Boolean(item.isMobile),
        website: item.website || '',
        social: item.social || '',
        address: item.address || '',
        email: item.email || '',
        rating: item.rating ?? null,
        reviewCount: item.reviewCount ?? null,
        lat: item.lat ?? null,
        lng: item.lng ?? null,
        source: item.source || 'osm',
        score: item.score ?? 0,
        status: item.status || 'new',
        notes: item.notes || '',
        createdAt: now,
        updatedAt: now
      };
      data.leads.unshift(record);
      indexByKey.set(key, 0);
      added++;
    }

    save(data);
    return { added, skipped, total: data.leads.length };
  }

  function updateLead(id, patch) {
    const data = load();
    const idx = data.leads.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    const allowed = ['status', 'notes', 'phone', 'phoneDigits', 'isMobile', 'website', 'email', 'address', 'name', 'city', 'niche'];
    const updated = { ...data.leads[idx] };
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) {
        updated[key] = patch[key];
      }
    }
    updated.updatedAt = new Date().toISOString();
    data.leads[idx] = updated;
    save(data);
    return updated;
  }

  function deleteLeads(ids) {
    const idSet = new Set(ids);
    const data = load();
    const before = data.leads.length;
    data.leads = data.leads.filter((l) => !idSet.has(l.id));
    save(data);
    return { removed: before - data.leads.length, total: data.leads.length };
  }

  function clearAllLeads() {
    const data = load();
    data.leads = [];
    save(data);
    return { total: 0 };
  }

  function saveTemplates(templates) {
    const data = load();
    data.templates = templates;
    save(data);
    return data.templates;
  }

  function saveSettings(partial) {
    const data = load();
    data.settings = { ...data.settings, ...partial };
    save(data);
    return data.settings;
  }

  function addHistory(entry) {
    const data = load();
    data.history.unshift({ ...entry, timestamp: new Date().toISOString() });
    data.history = data.history.slice(0, 25);
    save(data);
    return data.history;
  }

  return {
    filePath,
    load,
    upsertLeads,
    updateLead,
    deleteLeads,
    clearAllLeads,
    saveTemplates,
    saveSettings,
    addHistory
  };
}

module.exports = {
  createStore,
  DEFAULT_TEMPLATES,
  DEFAULT_SETTINGS
};
