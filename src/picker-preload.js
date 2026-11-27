const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('picker', {
  onImage: (cb) => ipcRenderer.on('picker:image', (_e, data, here, mode) => cb(data, here, mode)),
  done: (result) => ipcRenderer.send('picker:done', result || null), // '#rrggbb' | { png } | null
});
