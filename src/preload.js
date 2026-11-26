const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ada', {
  onSys: (cb) => ipcRenderer.on('sys', (_e, m) => cb(m)),
  onNotify: (cb) => ipcRenderer.on('notify', (_e, n) => cb(n)),
  onTimer: (cb) => ipcRenderer.on('timer', (_e, min) => cb(min)),
  onWeather: (cb) => ipcRenderer.on('weather', (_e, w) => cb(w)),
  onCalendar: (cb) => ipcRenderer.on('calendar', (_e, c) => cb(c)),
  onConfig: (cb) => ipcRenderer.on('config', (_e, c) => cb(c)),
  onAppear: (cb) => ipcRenderer.on('appear', () => cb()),
  onVisible: (cb) => ipcRenderer.on('visible', (_e, v) => cb(v)),
  openSettings: () => ipcRenderer.send('open-settings'),
  onStats: (cb) => ipcRenderer.on('stats', (_e, s) => cb(s)),
  onWallpaper: (cb) => ipcRenderer.on('wallpaper', (_e, w) => cb(w)),
  onGeometry: (cb) => ipcRenderer.on('geometry', (_e, g) => cb(g)),
  onClipboard: (cb) => ipcRenderer.on('clipboard', (_e, list) => cb(list)),
  onBlur: (cb) => ipcRenderer.on('blur', () => cb()),
  tool: (name, arg) => ipcRenderer.send('tool', name, arg),
  toolGet: (name) => ipcRenderer.invoke('tool:get', name),
  media: (cmd) => ipcRenderer.send('media', cmd),
  setVolume: (v) => ipcRenderer.send('volume', v),
  toggleMute: () => ipcRenderer.send('volume', 'mute'),
  setInteractive: (on) => ipcRenderer.send('interactive', !!on),
});
