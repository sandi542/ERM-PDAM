const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  savePdf: (options) => ipcRenderer.invoke('save-pdf', options),
  loadData: () => ipcRenderer.sendSync('data-load'),
  saveData: (json) => ipcRenderer.invoke('data-save', json),
  saveDataSync: (json) => ipcRenderer.sendSync('data-save-sync', json),
  getSecondaryBackupConfig: () => ipcRenderer.invoke('secondary-backup-get'),
  chooseSecondaryBackupFolder: () => ipcRenderer.invoke('secondary-backup-choose'),
  setSecondaryBackupPath: (folderPath) => ipcRenderer.invoke('secondary-backup-set', folderPath),
  runSecondaryBackupNow: () => ipcRenderer.invoke('secondary-backup-now'),
});