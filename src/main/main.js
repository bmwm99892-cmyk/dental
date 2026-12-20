const { app, BrowserWindow, ipcMain, dialog, shell, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');

const { PAKISTAN_CITIES, NICHES } = require('./data/pakistanLocations');
const { createStore } = require('./services/storage');
const { searchOpenStreetMap } = require('./services/overpass');
const { searchGooglePlaces } = require('./services/googlePlaces');
const { leadsToCsv, csvToLeads } = require('./services/csv');
const { buildWhatsAppUrl, normalizePakistanPhone, calculateOpportunityScore } = require('./utils/phone');

let mainWindow = null;
let store = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1020,
    minHeight: 680,
    backgroundColor: '#0b1120',
    title: 'PakLead Finder — Pakistan Business Lead CRM',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
}

function registerIpc() {
  ipcMain.handle('app:bootstrap', () => {
    const data = store.load();
    return {
      cities: PAKISTAN_CITIES,
      niches: NICHES,
      leads: data.leads,
      templates: data.templates,
      settings: data.settings,
      history: data.history,
      dataPath: store.filePath
    };
  });

  ipcMain.handle('leads:search', async (_event, params) => {
    const { source, cityId, nicheId, radiusKm, keyword, onlyWithPhone, onlyNoWebsite, limit } = params || {};
    let result;

    if (source === 'google') {
      const { settings } = store.load();
      result = await searchGooglePlaces({
        apiKey: settings.googleApiKey,
        cityId,
        nicheId,
        keyword,
        onlyWithPhone,
        onlyNoWebsite
      });
    } else {
      result = await searchOpenStreetMap({
        cityId,
        nicheId,
        radiusKm,
        keyword,
        onlyWithPhone,
        onlyNoWebsite,
        limit
      });
    }

    store.addHistory({
      source: result.source,
      city: result.city,
      niche: result.niche,
      keyword: keyword || '',
      found: result.leads.length
    });

    return result;
  });

  ipcMain.handle('leads:saveBatch', (_event, leads) => {
    if (!Array.isArray(leads)) return { added: 0, skipped: 0, total: 0 };
    const result = store.upsertLeads(leads);
    return { ...result, leads: store.load().leads };
  });

  ipcMain.handle('leads:addManual', (_event, payload) => {
    const phoneInfo = normalizePakistanPhone(payload?.phone || '');
    const lead = {
      name: (payload?.name || '').trim(),
      city: (payload?.city || '').trim(),
      niche: (payload?.niche || 'General').trim(),
      phone: phoneInfo.display || (payload?.phone || '').trim(),
      phoneDigits: phoneInfo.digits,
      isMobile: phoneInfo.isMobile,
      website: (payload?.website || '').trim(),
      email: (payload?.email || '').trim(),
      address: (payload?.address || '').trim(),
      notes: (payload?.notes || '').trim(),
      source: 'manual',
      status: 'new'
    };
    lead.score = calculateOpportunityScore(lead);
    const result = store.upsertLeads([lead]);
    return { ...result, leads: store.load().leads };
  });

  ipcMain.handle('leads:update', (_event, { id, patch }) => {
    const updated = store.updateLead(id, patch || {});
    return { updated, leads: store.load().leads };
  });

  ipcMain.handle('leads:delete', (_event, ids) => {
    const result = store.deleteLeads(Array.isArray(ids) ? ids : [ids]);
    return { ...result, leads: store.load().leads };
  });

  ipcMain.handle('leads:clearAll', () => {
    store.clearAllLeads();
    return { leads: [] };
  });

  ipcMain.handle('leads:exportCsv', async (_event, leadsToExport) => {
    const list = Array.isArray(leadsToExport) ? leadsToExport : store.load().leads;
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Leads to CSV',
      defaultPath: `pakistan-leads-${new Date().toISOString().slice(0, 10)}.csv`,
      filters: [{ name: 'CSV Files', extensions: ['csv'] }]
    });
    if (canceled || !filePath) return { canceled: true };
    fs.writeFileSync(filePath, leadsToCsv(list), 'utf-8');
    return { canceled: false, filePath, count: list.length };
  });

  ipcMain.handle('leads:importCsv', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Leads from CSV',
      filters: [{ name: 'CSV Files', extensions: ['csv'] }],
      properties: ['openFile']
    });
    if (canceled || !filePaths?.length) return { canceled: true };
    const content = fs.readFileSync(filePaths[0], 'utf-8');
    const parsed = csvToLeads(content);
    const result = store.upsertLeads(parsed);
    return { canceled: false, ...result, leads: store.load().leads };
  });

  ipcMain.handle('templates:save', (_event, templates) => {
    if (!Array.isArray(templates)) return store.load().templates;
    return store.saveTemplates(templates);
  });

  ipcMain.handle('settings:save', (_event, partial) => {
    return store.saveSettings(partial || {});
  });

  ipcMain.handle('system:openWhatsApp', async (_event, { phone, message }) => {
    const url = buildWhatsAppUrl(phone, message);
    if (!url) return { ok: false, error: 'Invalid phone number' };
    await shell.openExternal(url);
    return { ok: true, url };
  });

  ipcMain.handle('system:openExternal', async (_event, url) => {
    if (typeof url !== 'string' || (!url.startsWith('https://') && !url.startsWith('http://'))) {
      return { ok: false };
    }
    await shell.openExternal(url);
    return { ok: true };
  });

  ipcMain.handle('system:copyText', (_event, text) => {
    clipboard.writeText(String(text || ''));
    return { ok: true };
  });

  ipcMain.handle('system:openDataFolder', async () => {
    await shell.showItemInFolder(store.filePath);
    return { ok: true };
  });
}

app.whenReady().then(() => {
  store = createStore(app.getPath('userData'));
  registerIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
