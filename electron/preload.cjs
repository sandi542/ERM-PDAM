const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  savePdf: (options) => ipcRenderer.invoke('save-pdf', options),
  loadData: () => ipcRenderer.sendSync('data-load'),
  saveData: (json) => ipcRenderer.invoke('data-save', json),
  saveDataSync: (json) => ipcRenderer.sendSync('data-save-sync', json),
});