const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  savePdf: (options) => ipcRenderer.invoke('save-pdf', options),
});