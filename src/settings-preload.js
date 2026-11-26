const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('settingsApi', {
  get: () => ipcRenderer.invoke('settings:get'),
  save: (s) => ipcRenderer.invoke('settings:save', s),
  preview: (p) => ipcRenderer.send('settings:preview', p),
  revert: () => ipcRenderer.send('settings:revert'),
  browse: (kind) => ipcRenderer.invoke('settings:browse', kind),
});
