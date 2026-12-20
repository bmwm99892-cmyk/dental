/* global pakLeadAPI */

const state = {
  cities: [],
  niches: [],
  leads: [],
  searchResults: [],
  selectedResultIds: new Set(),
  templates: [],
  settings: {},
  activeWaLead: null
};

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interested', label: 'Interested' },
  { value: 'followup', label: 'Follow-up' },
  { value: 'won', label: 'Won' },
  { value: 'rejected', label: 'Not Interested' }
];

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg, isError = false) {
  const container = $('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast' + (isError ? ' error' : '');
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function formatTemplate(body, lead) {
  return String(body || '')
    .replace(/\{business\}/gi, lead.name || 'your business')
    .replace(/\{city\}/gi, lead.city || 'Pakistan')
    .replace(/\{niche\}/gi, lead.niche || 'business')
    .replace(/\{sender\}/gi, state.settings.senderName || 'Web Developer')
    .replace(/\{agency\}/gi, state.settings.agencyName || 'Web Studio');
}

function switchTab(tab) {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('active', v.id === `view-${tab}`);
  });
}

function updateStats() {
  const total = state.leads.length;
  const withPhone = state.leads.filter((l) => Boolean(l.phoneDigits || l.phone)).length;
  const noWeb = state.leads.filter((l) => !l.website).length;
  const contacted = state.leads.filter((l) => ['contacted', 'followup'].includes(l.status)).length;
  const won = state.leads.filter((l) => ['interested', 'won'].includes(l.status)).length;
  const strictlyWon = state.leads.filter((l) => l.status === 'won').length;

  $('navLeadCount').textContent = total;
  $('sidebarNoWebCount').textContent = noWeb;
  $('sidebarWonCount').textContent = strictlyWon;

  $('kpiTotal').textContent = total;
  $('kpiPhone').textContent = withPhone;
  $('kpiNoWeb').textContent = noWeb;
  $('kpiContacted').textContent = contacted;
  $('kpiWon').textContent = won;

  refreshCityFilterOptions();
}

function refreshCityFilterOptions() {
  const select = $('crmFilterCity');
  const current = select.value;
  const cities = Array.from(new Set(state.leads.map((l) => l.city).filter(Boolean))).sort();
  select.innerHTML =
    '<option value="">All Cities</option>' +
    cities.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if (cities.includes(current)) select.value = current;
}

function scoreBadge(score) {
  if (score >= 85) return `<span class="badge badge-hot">${score} • Hot</span>`;
  if (score >= 60) return `<span class="badge badge-warn">${score} • Good</span>`;
  return `<span class="badge badge-muted">${score}</span>`;
}

function websiteCell(lead) {
  if (!lead.website) {
    return lead.social
      ? `<span class="badge badge-hot">No Website</span><div class="biz-addr">Social only</div>`
      : `<span class="badge badge-hot">No Website</span>`;
  }
  const safe = lead.website.startsWith('http') ? lead.website : `https://${lead.website}`;
  return `<button class="btn btn-xs btn-secondary" data-open-url="${escapeHtml(safe)}">Visit Site</button>`;
}

function mapsUrl(lead) {
  const q = encodeURIComponent(`${lead.name} ${lead.city} Pakistan`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

function renderSearchResults() {
  const tbody = $('resultsTableBody');
  const results = state.searchResults;

  $('selectedResultsCount').textContent = state.selectedResultIds.size;
  $('btnSaveSelected').disabled = state.selectedResultIds.size === 0;
  $('btnSaveAll').disabled = results.length === 0;
  $('btnExportResults').disabled = results.length === 0;
  $('selectAllResults').checked = results.length > 0 && state.selectedResultIds.size === results.length;

  if (!results.length) {
    tbody.innerHTML = `
      <tr class="empty-row">
        <td colspan="7">
          <div class="empty-state">
            <div class="empty-title">No matching businesses found</div>
            <div class="empty-desc">Try increasing the radius, choosing "All Local Businesses", or unchecking "No Website Only".</div>
          </div>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = results
    .map((lead) => {
      const checked = state.selectedResultIds.has(lead.id) ? 'checked' : '';
      const hasPhone = Boolean(lead.phoneDigits || lead.phone);
      return `
        <tr>
          <td><input type="checkbox" class="res-check" data-id="${escapeHtml(lead.id)}" ${checked} /></td>
          <td>
            <div class="biz-name">${escapeHtml(lead.name)}</div>
            <div class="biz-addr">${escapeHtml(lead.address || lead.city)}</div>
          </td>
          <td>${escapeHtml(lead.niche)}</td>
          <td class="phone-cell">
            ${hasPhone ? escapeHtml(lead.phone) : '<span class="badge badge-muted">No phone</span>'}
            ${lead.isMobile ? '<div><span class="badge badge-hot">WhatsApp Ready</span></div>' : ''}
          </td>
          <td>${websiteCell(lead)}</td>
          <td>${scoreBadge(lead.score || 0)}</td>
          <td>
            <div class="action-group">
              ${hasPhone ? `<button class="btn btn-xs btn-whatsapp" data-wa-result="${escapeHtml(lead.id)}">WhatsApp</button>` : ''}
              ${hasPhone ? `<button class="btn btn-xs btn-secondary" data-copy="${escapeHtml(lead.phone)}">Copy</button>` : ''}
              <button class="btn btn-xs btn-secondary" data-open-url="${escapeHtml(mapsUrl(lead))}">Map</button>
              <button class="btn btn-xs btn-primary" data-save-one="${escapeHtml(lead.id)}">Save</button>
            </div>
          </td>
        </tr>`;
    })
    .join('');
}

function getFilteredCrmLeads() {
  const q = $('crmSearch').value.trim().toLowerCase();
  const city = $('crmFilterCity').value;
  const status = $('crmFilterStatus').value;
  const noWeb = $('crmFilterNoWebsite').checked;

  return state.leads.filter((l) => {
    if (city && l.city !== city) return false;
    if (status && l.status !== status) return false;
    if (noWeb && l.website) return false;
    if (q) {
      const hay = `${l.name} ${l.phone} ${l.city} ${l.niche} ${l.notes} ${l.address}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderCrmTable() {
  const tbody = $('crmTableBody');
  const list = getFilteredCrmLeads();

  if (!list.length) {
    tbody.innerHTML = `
      <tr class="empty-row">
        <td colspan="7">
          <div class="empty-state">
            <div class="empty-title">No leads match your filters</div>
            <div class="empty-desc">Save businesses from Find Leads, add manually, or adjust filters above.</div>
          </div>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = list
    .map((lead) => {
      const hasPhone = Boolean(lead.phoneDigits || lead.phone);
      const statusHtml = STATUS_OPTIONS.map(
        (opt) => `<option value="${opt.value}" ${lead.status === opt.value ? 'selected' : ''}>${opt.label}</option>`
      ).join('');
      return `
        <tr>
          <td>
            <div class="biz-name">${escapeHtml(lead.name)}</div>
            <div class="biz-addr">${escapeHtml(lead.address || '')}</div>
          </td>
          <td>
            <div>${escapeHtml(lead.city || '—')}</div>
            <div class="biz-addr">${escapeHtml(lead.niche || '')}</div>
          </td>
          <td class="phone-cell">
            ${hasPhone ? escapeHtml(lead.phone) : '<span class="badge badge-muted">No phone</span>'}
            ${lead.isMobile ? '<div><span class="badge badge-hot">WA</span></div>' : ''}
          </td>
          <td>${websiteCell(lead)}</td>
          <td>
            <select class="status-select" data-status-id="${escapeHtml(lead.id)}">${statusHtml}</select>
          </td>
          <td>
            <input type="text" class="note-input" data-note-id="${escapeHtml(lead.id)}" value="${escapeHtml(lead.notes || '')}" placeholder="Add note..." />
          </td>
          <td>
            <div class="action-group">
              ${hasPhone ? `<button class="btn btn-xs btn-whatsapp" data-wa-crm="${escapeHtml(lead.id)}">WhatsApp</button>` : ''}
              ${hasPhone ? `<button class="btn btn-xs btn-secondary" data-copy="${escapeHtml(lead.phone)}">Copy</button>` : ''}
              <button class="btn btn-xs btn-danger" data-del-crm="${escapeHtml(lead.id)}">Delete</button>
            </div>
          </td>
        </tr>`;
    })
    .join('');
}

function renderTemplates() {
  const container = $('templatesList');
  container.innerHTML = state.templates
    .map(
      (tpl, idx) => `
      <div class="card template-card" data-tpl-index="${idx}">
        <div class="template-card-head">
          <input type="text" class="tpl-name" value="${escapeHtml(tpl.name)}" />
          <button class="btn btn-xs btn-danger tpl-del" data-idx="${idx}">Delete</button>
        </div>
        <textarea class="tpl-body" rows="5">${escapeHtml(tpl.body)}</textarea>
        <div class="btn-row">
          <button class="btn btn-xs btn-primary tpl-save" data-idx="${idx}">Save Template</button>
        </div>
      </div>`
    )
    .join('');
}

function openWaModal(lead) {
  state.activeWaLead = lead;
  $('waLeadName').textContent = lead.name;
  $('waLeadPhone').textContent = lead.phone || 'No number';

  const select = $('waTemplateSelect');
  select.innerHTML = state.templates
    .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`)
    .join('');

  const first = state.templates[0];
  $('waMessageText').value = first ? formatTemplate(first.body, lead) : '';
  $('waModal').classList.add('open');
}

function closeWaModal() {
  $('waModal').classList.remove('open');
  state.activeWaLead = null;
}

async function runSearch() {
  const btn = $('btnRunSearch');
  const source = $('searchSource').value;
  const cityId = $('searchCity').value;
  const nicheId = $('searchNiche').value;
  const keyword = $('searchKeyword').value.trim();
  const radiusKm = Number($('searchRadius').value) || 10;
  const onlyWithPhone = $('filterHasPhone').checked;
  const onlyNoWebsite = $('filterNoWebsite').checked;

  btn.disabled = true;
  btn.textContent = 'Searching...';
  $('searchMeta').textContent = `Fetching real businesses from ${source === 'google' ? 'Google Places' : 'OpenStreetMap'}...`;

  try {
    const result = await pakLeadAPI.searchLeads({
      source,
      cityId,
      nicheId,
      keyword,
      radiusKm,
      onlyWithPhone,
      onlyNoWebsite,
      limit: 300
    });
    state.searchResults = result.leads || [];
    state.selectedResultIds.clear();
    renderSearchResults();
    $('searchMeta').textContent = `Found ${state.searchResults.length} leads (scanned ${result.totalScanned} places in ${result.city}).`;
    showToast(`Found ${state.searchResults.length} matching leads in ${result.city}`);
  } catch (err) {
    $('searchMeta').textContent = err.message || 'Search failed.';
    showToast(err.message || 'Search failed', true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Search Businesses';
  }
}

async function saveLeadsList(list) {
  if (!list.length) return;
  const res = await pakLeadAPI.saveBatch(list);
  state.leads = res.leads;
  updateStats();
  renderCrmTable();
  showToast(`Saved ${res.added} new lead(s) (${res.skipped} duplicate skipped).`);
}

function bindEvents() {
  // Navigation
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Search
  $('btnRunSearch').addEventListener('click', runSearch);
  $('searchKeyword').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runSearch();
  });

  $('selectAllResults').addEventListener('change', (e) => {
    if (e.target.checked) {
      state.searchResults.forEach((l) => state.selectedResultIds.add(l.id));
    } else {
      state.selectedResultIds.clear();
    }
    renderSearchResults();
  });

  $('btnSaveSelected').addEventListener('click', () => {
    const picked = state.searchResults.filter((l) => state.selectedResultIds.has(l.id));
    saveLeadsList(picked);
  });

  $('btnSaveAll').addEventListener('click', () => {
    saveLeadsList(state.searchResults);
  });

  $('btnExportResults').addEventListener('click', async () => {
    const res = await pakLeadAPI.exportCsv(state.searchResults);
    if (!res.canceled) showToast(`Exported ${res.count} results to CSV.`);
  });

  // Delegated clicks on search results table
  $('resultsTableBody').addEventListener('click', async (e) => {
    const target = e.target;
    if (target.matches('.res-check')) {
      const id = target.dataset.id;
      if (target.checked) state.selectedResultIds.add(id);
      else state.selectedResultIds.delete(id);
      renderSearchResults();
      return;
    }
    if (target.dataset.copy) {
      await pakLeadAPI.copyText(target.dataset.copy);
      showToast(`Copied: ${target.dataset.copy}`);
    } else if (target.dataset.openUrl) {
      await pakLeadAPI.openExternal(target.dataset.openUrl);
    } else if (target.dataset.saveOne) {
      const lead = state.searchResults.find((l) => l.id === target.dataset.saveOne);
      if (lead) saveLeadsList([lead]);
    } else if (target.dataset.waResult) {
      const lead = state.searchResults.find((l) => l.id === target.dataset.waResult);
      if (lead) openWaModal(lead);
    }
  });

  // CRM filters
  ['crmSearch', 'crmFilterCity', 'crmFilterStatus', 'crmFilterNoWebsite'].forEach((id) => {
    $(id).addEventListener('input', renderCrmTable);
    $(id).addEventListener('change', renderCrmTable);
  });

  $('btnExportCrm').addEventListener('click', async () => {
    const filtered = getFilteredCrmLeads();
    const res = await pakLeadAPI.exportCsv(filtered);
    if (!res.canceled) showToast(`Exported ${res.count} CRM leads to CSV.`);
  });

  $('btnImportCsv').addEventListener('click', async () => {
    const res = await pakLeadAPI.importCsv();
    if (!res.canceled) {
      state.leads = res.leads;
      updateStats();
      renderCrmTable();
      showToast(`Imported ${res.added} lead(s) (${res.skipped} duplicate skipped).`);
    }
  });

  // CRM table interactions
  $('crmTableBody').addEventListener('change', async (e) => {
    const target = e.target;
    if (target.dataset.statusId) {
      const res = await pakLeadAPI.updateLead(target.dataset.statusId, { status: target.value });
      state.leads = res.leads;
      updateStats();
      showToast('Lead status updated.');
    } else if (target.dataset.noteId) {
      const res = await pakLeadAPI.updateLead(target.dataset.noteId, { notes: target.value });
      state.leads = res.leads;
      showToast('Note saved.');
    }
  });

  $('crmTableBody').addEventListener('click', async (e) => {
    const target = e.target;
    if (target.dataset.copy) {
      await pakLeadAPI.copyText(target.dataset.copy);
      showToast(`Copied: ${target.dataset.copy}`);
    } else if (target.dataset.openUrl) {
      await pakLeadAPI.openExternal(target.dataset.openUrl);
    } else if (target.dataset.waCrm) {
      const lead = state.leads.find((l) => l.id === target.dataset.waCrm);
      if (lead) openWaModal(lead);
    } else if (target.dataset.delCrm) {
      const res = await pakLeadAPI.deleteLeads([target.dataset.delCrm]);
      state.leads = res.leads;
      updateStats();
      renderCrmTable();
      showToast('Lead deleted.');
    }
  });

  // WhatsApp modal
  $('waModalClose').addEventListener('click', closeWaModal);
  $('waModal').addEventListener('click', (e) => {
    if (e.target.id === 'waModal') closeWaModal();
  });
  $('waTemplateSelect').addEventListener('change', (e) => {
    const tpl = state.templates.find((t) => t.id === e.target.value);
    if (tpl && state.activeWaLead) {
      $('waMessageText').value = formatTemplate(tpl.body, state.activeWaLead);
    }
  });
  $('waCopyMsgBtn').addEventListener('click', async () => {
    await pakLeadAPI.copyText($('waMessageText').value);
    showToast('Pitch message copied.');
  });
  $('waSendBtn').addEventListener('click', async () => {
    if (!state.activeWaLead) return;
    const msg = $('waMessageText').value;
    const res = await pakLeadAPI.openWhatsApp(state.activeWaLead.phone, msg);
    if (!res.ok) {
      showToast(res.error || 'Could not open WhatsApp', true);
      return;
    }
    showToast('Opening WhatsApp...');
    closeWaModal();
  });

  // Manual lead modal
  $('btnOpenManualAdd').addEventListener('click', () => $('manualModal').classList.add('open'));
  $('manualModalClose').addEventListener('click', () => $('manualModal').classList.remove('open'));
  $('manualCancelBtn').addEventListener('click', () => $('manualModal').classList.remove('open'));
  $('manualSaveBtn').addEventListener('click', async () => {
    const name = $('manualName').value.trim();
    const phone = $('manualPhone').value.trim();
    if (!name || !phone) {
      showToast('Business name and phone are required.', true);
      return;
    }
    const res = await pakLeadAPI.addManual({
      name,
      phone,
      city: $('manualCity').value.trim(),
      niche: $('manualNiche').value.trim() || 'General',
      website: $('manualWebsite').value.trim(),
      email: $('manualEmail').value.trim(),
      address: $('manualAddress').value.trim(),
      notes: $('manualNotes').value.trim()
    });
    state.leads = res.leads;
    updateStats();
    renderCrmTable();
    ['manualName', 'manualPhone', 'manualCity', 'manualNiche', 'manualWebsite', 'manualEmail', 'manualAddress', 'manualNotes'].forEach((id) => {
      $(id).value = '';
    });
    $('manualModal').classList.remove('open');
    showToast(res.added ? 'Manual lead added to CRM.' : 'Lead already exists (duplicate phone).');
  });

  // Templates
  $('btnAddTemplate').addEventListener('click', async () => {
    const next = [
      ...state.templates,
      {
        id: 'tpl-' + Date.now(),
        name: 'New Website Pitch',
        body: 'Assalam-o-Alaikum {business} team! Main {city} mein {niche} businesses ke liye websites banata hoon. Kya main sample bhej sakta hoon? — {sender}'
      }
    ];
    state.templates = await pakLeadAPI.saveTemplates(next);
    renderTemplates();
    showToast('New template added.');
  });

  $('templatesList').addEventListener('click', async (e) => {
    const target = e.target;
    if (target.classList.contains('tpl-save')) {
      const idx = Number(target.dataset.idx);
      const card = target.closest('.template-card');
      const next = [...state.templates];
      next[idx] = {
        ...next[idx],
        name: card.querySelector('.tpl-name').value.trim() || 'Untitled Template',
        body: card.querySelector('.tpl-body').value
      };
      state.templates = await pakLeadAPI.saveTemplates(next);
      showToast('Template saved.');
    } else if (target.classList.contains('tpl-del')) {
      if (state.templates.length <= 1) {
        showToast('Keep at least one template.', true);
        return;
      }
      const idx = Number(target.dataset.idx);
      const next = state.templates.filter((_, i) => i !== idx);
      state.templates = await pakLeadAPI.saveTemplates(next);
      renderTemplates();
      showToast('Template removed.');
    }
  });

  // Settings
  $('btnSaveProfile').addEventListener('click', async () => {
    state.settings = await pakLeadAPI.saveSettings({
      senderName: $('settingSenderName').value.trim() || 'Web Developer',
      agencyName: $('settingAgencyName').value.trim() || 'Web Studio PK'
    });
    showToast('Profile saved.');
  });

  $('btnSaveApiKey').addEventListener('click', async () => {
    state.settings = await pakLeadAPI.saveSettings({
      googleApiKey: $('settingGoogleKey').value.trim()
    });
    showToast('Google Places API key saved locally.');
  });

  $('btnOpenDataFolder').addEventListener('click', () => pakLeadAPI.openDataFolder());

  $('btnClearAllLeads').addEventListener('click', async () => {
    const res = await pakLeadAPI.clearAllLeads();
    state.leads = res.leads;
    updateStats();
    renderCrmTable();
    showToast('All saved leads cleared.');
  });
}

async function init() {
  const data = await pakLeadAPI.bootstrap();
  state.cities = data.cities;
  state.niches = data.niches;
  state.leads = data.leads;
  state.templates = data.templates;
  state.settings = data.settings;

  $('searchCity').innerHTML = state.cities
    .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(c.province)})</option>`)
    .join('');
  if (state.settings.defaultCityId) $('searchCity').value = state.settings.defaultCityId;

  $('searchNiche').innerHTML = state.niches
    .map((n) => `<option value="${escapeHtml(n.id)}">${escapeHtml(n.label)}</option>`)
    .join('');

  $('settingSenderName').value = state.settings.senderName || '';
  $('settingAgencyName').value = state.settings.agencyName || '';
  $('settingGoogleKey').value = state.settings.googleApiKey || '';
  $('dataPathBox').textContent = data.dataPath;

  updateStats();
  renderCrmTable();
  renderTemplates();
  bindEvents();
}

init();
