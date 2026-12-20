const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pakLeadAPI', {
  bootstrap: () => ipcRenderer.invoke('app:bootstrap'),
  searchLeads: (params) => ipcRenderer.invoke('leads:search', params),
  saveBatch: (leads) => ipcRenderer.invoke('leads:saveBatch', leads),
  addManual: (payload) => ipcRenderer.invoke('leads:addManual', payload),
  updateLead: (id, patch) => ipcRenderer.invoke('leads:update', { id, patch }),
  deleteLeads: (ids) => ipcRenderer.invoke('leads:delete', ids),
  clearAllLeads: () => ipcRenderer.invoke('leads:clearAll'),
  exportCsv: (leads) => ipcRenderer.invoke('leads:exportCsv', leads),
  importCsv: () => ipcRenderer.invoke('leads:importCsv'),
  saveTemplates: (templates) => ipcRenderer.invoke('templates:save', templates),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  openWhatsApp: (phone, message) => ipcRenderer.invoke('system:openWhatsApp', { phone, message }),
  openExternal: (url) => ipcRenderer.invoke('system:openExternal', url),
  copyText: (text) => ipcRenderer.invoke('system:copyText', text),
  openDataFolder: () => ipcRenderer.invoke('system:openDataFolder')
});
