const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('picker', {
  onImage: (cb) => ipcRenderer.on('picker:image', (_e, data, here) => cb(data, here)),
  done: (hex) => ipcRenderer.send('picker:done', hex || null),
});
