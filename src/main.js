// Dinamik Ada — Electron ana süreci
const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, shell, clipboard, powerSaveBlocker, desktopCapturer, dialog, powerMonitor } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const readline = require('readline');
const ical = require('node-ical');

const WIN_W = 860; // araç kutucukları tek satırda yana genişleyebilsin (16 kutucuğa kadar)
const WIN_H = 540;
const ANIMS = ['none', 'flow', 'shimmer', 'pulse'];
const SEASON_OPTS = ['auto', 'off', 'winter', 'xmas', 'spring', 'summer', 'autumn'];
const ALL_TOOLS = ['apps', 'notifs', 'games', 'timer', 'calendar', 'screenshot', 'color', 'clipboard', 'awake', 'calc', 'notes', 'mic', 'ocr', 'power', 'ram'];
const API_PORT = 47800;

let win = null;
let settingsWin = null;
let tray = null;
let helper = null;
let helperRestarts = 0;
let quitting = false;

// Chromium'un pencere örtülme takibini kapat: ada başka bir pencereyle (renk seçici, tam ekran oyun)
// tamamen örtülüp açılınca Windows'ta fare BASMA olayları kayboluyor, düğmeler tıklanmıyordu.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
// Ada küçük ve basit: GPU sürecine gerek yok (~150 MB tasarruf), yazılımla çizim yeterli
app.disableHardwareAcceleration();

// Geliştirme ve kurulu sürüm aynı ayar klasörünü kullansın (%APPDATA%\dinamik-ada)
app.setPath('userData', path.join(app.getPath('appData'), 'dinamik-ada'));
app.setAppUserModelId('com.dinamikada.app');

if (!app.requestSingleInstanceLock()) app.quit();

// ---------- Tanılama kaydı (%APPDATA%\dinamik-ada\ada.log, en fazla ~256 KB) ----------
const LOG_FILE = () => path.join(app.getPath('userData'), 'ada.log');
// Varsayılan olarak kapalı (diske yazma yok); yalnızca ADA_DEBUG ortam değişkeniyle açılır
function log(...args) {
  if (!process.env.ADA_DEBUG) return;
  const line = `${new Date().toISOString()} ${args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')}\n`;
  process.stdout.write('[log] ' + line);
  try {
    const f = LOG_FILE();
    try { if (fs.statSync(f).size > 256 * 1024) fs.renameSync(f, f + '.1'); } catch {}
    fs.appendFileSync(f, line);
  } catch {}
}

// ---------- Ayarlar ----------
const SETTINGS_FILE = () => path.join(app.getPath('userData'), 'settings.json');
const DEFAULTS = {
  city: '',            // kullanıcının yazdığı şehir
  cityLabel: '',       // bulunan konumun adı
  lat: null,
  lon: null,
  icsUrls: [],         // iCal (.ics) takvim adresleri
  reminderMin: 10,     // etkinlikten kaç dk önce hatırlat
  hideOn: 'maximized', // 'maximized' = büyütülmüş veya tam ekran pencere; 'fullscreen' = sadece tam ekran
  appearance: 'glass', // 'glass' = bulanık duvar kâğıdı; 'solid' = düz; 'gradient' = iki renkli geçiş; 'fade' = soldan solan renk
  idleAlpha: 45,       // fare uzaktayken koyuluk (%)
  hoverAlpha: 70,      // fare üzerindeyken koyuluk (%)
  accent: 'auto',      // 'auto' = duvar kâğıdından; ya da '#rrggbb'
  shape: 'island',     // 'island' = yüzen hap; 'notch' = üst kenara yapışık çentik
  tint: 30,            // adanın arka planı vurgu rengine ne kadar boyansın (%)
  grad1: '#5e5ce6',    // gradyan başlangıç rengi
  grad2: '#bf5af2',    // gradyan bitiş rengi
  customTools: [],     // [{id, name, icon, target}] kullanıcının eklediği kısayollar
  showStats: true,     // boştaki adada CPU / RAM göster
  showSeconds: true,   // saatte saniye (kapalıyken ada dakikada bir yenilenir)
  tools: ALL_TOOLS.slice(),
  glassClear: 0,       // cam saydamlığı (%): 0 = tam buzlu, yükseldikçe arkası net görünür
  iconColor: 'auto',   // simge rengi: 'auto' = vurgu rengi, ya da '#rrggbb'
  tileAlpha: 0,        // kutucuk ve yazıların arkasındaki koyu zemin (%): panel saydamken okunsun
  anim: 'none',        // panel animasyonu: none | flow | shimmer | pulse
  season: 'auto',      // dönemsel tema: auto (takvim + özel günler) | off | winter | xmas | spring | summer | autumn
  userName: '',        // karşılama ve uygulama menüsündeki ad; boşsa bilgisayar adı
  itadKey: '',         // IsThereAnyDeal API anahtarı (bedava oyunlar için, isteğe bağlı)
  pinnedApps: [],      // [{id, name, icon, exe}] uygulama menüsünde / mini görev çubuğunda sabitlenenler
};
function configPayload() {
  return {
    reminderMin: settings.reminderMin,
    appearance: settings.appearance,
    idleAlpha: settings.idleAlpha,
    hoverAlpha: settings.hoverAlpha,
    accent: settings.accent,
    tint: settings.tint,
    shape: settings.shape,
    grad1: settings.grad1,
    grad2: settings.grad2,
    customTools: settings.customTools.map(({ id, name, icon }) => ({ id, name, icon })),
    showStats: settings.showStats,
    showSeconds: settings.showSeconds !== false,
    iconColor: settings.iconColor,
    tileAlpha: settings.tileAlpha,
    anim: settings.anim,
    season: settings.season,
    tools: settings.tools,
    awake: !!awakeId,
    userName: displayName(),
    pinnedApps: settings.pinnedApps,
  };
}
let settings = { ...DEFAULTS };
const displayName = () => settings.userName || os.hostname();
let settingsBroken = false; // dosya okunamadıysa üstüne yazma (eski ayarlar kaybolmasın)
function loadSettings() {
  settingsBroken = false;
  const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  try {
    settings = { ...DEFAULTS, ...read(SETTINGS_FILE()) };
  } catch (e) {
    try {
      settings = { ...DEFAULTS, ...read(SETTINGS_FILE() + '.bak') }; // yarım yazılmışsa son sağlam kopya
      log('ayarlar yedekten yüklendi');
    } catch {
      settings = { ...DEFAULTS };
      settingsBroken = e.code !== 'ENOENT'; // hiç yoksa ilk kurulum: yazılabilir
    }
  }
  // Güncellemeyle gelen yeni araçlar mevcut kullanıcıda da açık gelsin (kapattıkları kapalı kalır)
  const known = Array.isArray(settings.knownTools) ? settings.knownTools : ALL_TOOLS.slice(0, 8);
  const added = ALL_TOOLS.filter((t) => !known.includes(t) && !settings.tools.includes(t));
  if (added.length || known.length !== ALL_TOOLS.length) {
    settings.tools = [...added.filter((t) => t === 'apps'), ...settings.tools, ...added.filter((t) => t !== 'apps')].filter((t) => ALL_TOOLS.includes(t));
    settings.knownTools = ALL_TOOLS.slice();
    try { saveSettings(); } catch {}
  }
}
function saveSettings(force = false) {
  if (settingsBroken && !force) return; // bozuk dosyayı varsayılanlarla ezme; kullanıcı Kaydet'e basınca yazılır
  const f = SETTINGS_FILE();
  fs.mkdirSync(path.dirname(f), { recursive: true });
  // Önce geçici dosyaya yaz, sonra yerine taşı: yazarken kapanırsa (güncelleme) yarım dosya kalmaz
  fs.writeFileSync(f + '.tmp', JSON.stringify(settings, null, 2));
  try { fs.copyFileSync(f, f + '.bak'); } catch {}
  fs.renameSync(f + '.tmp', f);
  settingsBroken = false;
}

// ---------- Ada penceresi ----------
function createWindow() {
  win = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    focusable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true);
  // Şeffaf alan tıklamaları alttaki pencerelere geçsin. Fare adanın üstüne gelince
  // pointerPoll() tıklamaları açar (Windows'un fare iletimine güvenmiyoruz: odak değişince duruyor).
  win.setIgnoreMouseEvents(true);
  placeOn(screen.getPrimaryDisplay());
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.on('did-finish-load', () => {
    send('config', configPayload());
    sendGeometry();
    sendWallpaper(true);
    if (lastWeather) send('weather', lastWeather);
    if (lastCalendar) send('calendar', lastCalendar);
  });
  // Pencere yalnızca açılışta bir kez gösterilir; sonrasında hiç gizlenmez (bkz. parkWindow)
  win.once('ready-to-show', () => { win.showInactive(); updatePresence(true); });

  // ---- Kendini toparlama: arayüz çökerse / donarsa yeniden yükle ----
  win.webContents.on('render-process-gone', (_e, d) => {
    log('arayüz süreci bitti', d.reason, d.exitCode);
    setTimeout(() => reloadIsland('arayüz çöktü'), 500);
  });
  let unresponsiveTimer = null;
  win.on('unresponsive', () => {
    log('arayüz yanıt vermiyor');
    clearTimeout(unresponsiveTimer);
    unresponsiveTimer = setTimeout(() => reloadIsland('5 sn yanıt yok'), 5000);
  });
  win.on('responsive', () => { clearTimeout(unresponsiveTimer); log('arayüz tekrar yanıt veriyor'); });
  // Metin girilen panellerde (not, hesap makinesi) odak alınır; dışarı tıklanınca bırakılır
  win.on('blur', () => {
    if (win.isFocusable()) {
      win.setFocusable(false);
      send('blur');
    }
    // Alt+Tab vb. sonrası her zaman en üstte kalsın ve tıklama durumu imleçle yeniden eşlensin
    win.setAlwaysOnTop(true, 'screen-saver');
    forcePointerSync = true;
  });
}

// ---------- Fare algılama (yoklama) ----------
// Arayüz, adanın (ve kabarcığın) pencere içindeki dikdörtgenlerini gönderir.
// İmleç bunların içindeyse pencere tıklanabilir olur, değilse tıklamalar alttaki uygulamalara geçer.
let hitRects = [];
let forcePointerSync = false;
ipcMain.on('hit', (_e, rects) => {
  if (Array.isArray(rects)) hitRects = rects.filter((r) => r && isFinite(r.x) && isFinite(r.y) && isFinite(r.w) && isFinite(r.h));
  updateGlass();
});

// ---------- Gerçek cam: adanın arkasında onunla birlikte boyutlanan akrilik pencere ----------
// Pencereyi yardımcı (ada-helper) Composition API ile çizer ve adanın köşe yarıçapıyla kırpar;
// Electron'un akriliği odak dışındayken düz griye düşüyor.
let lastGlass = '';
let previewAppearance = null; // Ayarlar'da kaydedilmemiş önizleme
let previewClear = null;
function updateGlass() {
  const r = hitRects[0];
  const on = (previewAppearance || settings.appearance) === 'glass' && !parked && r && win && !win.isDestroyed();
  let cmd = 'glass off';
  if (on) {
    const b = win.getBounds();
    const p = screen.dipToScreenRect(win, { x: b.x + r.x, y: b.y + r.y, width: Math.max(1, r.w), height: Math.max(1, r.h) });
    const radius = Math.round((Number(r.r) || 0) * p.width / Math.max(1, r.w)); // DIP → fiziksel piksel
    const opacity = (1 - (previewClear ?? settings.glassClear ?? 0) / 100).toFixed(2); // bulanık katmanın görünürlüğü
    cmd = `glass ${win.getNativeWindowHandle().readBigUInt64LE()} ${p.x} ${p.y} ${p.width} ${p.height} ${radius} ${r.n ? 1 : 0} ${opacity}`;
  }
  if (cmd !== lastGlass) { lastGlass = cmd; helperCommand(cmd); }
}
function pointerPoll() {
  if (!win || win.isDestroyed() || parked || !win.isVisible()) {
    if (interactive) setInteractive(false);
    return;
  }
  const p = screen.getCursorScreenPoint();
  const b = win.getBounds();
  const x = p.x - b.x, y = p.y - b.y;
  const pad = interactive ? 6 : 2; // kenarda titremesin
  const inside = hitRects.some((r) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad);
  if (inside !== interactive || forcePointerSync) {
    forcePointerSync = false;
    setInteractive(inside);
  } else if (inside && ++reapplyTick % 5 === 0) {
    // Oyun/tam ekran geçişleri Windows'ta pencerenin "tıklanamaz" ayarını sessizce geri getirebiliyor.
    // İmleç adanın üstündeyken bunu ~5 kez/sn yeniden uygula (ucuz) ki tıklamalar her zaman gelsin.
    win.setIgnoreMouseEvents(false);
  } else if (!inside && ++reapplyTick % 50 === 0) {
    win.setIgnoreMouseEvents(true); // ters yönde de takılı kalmasın (birkaç sn'de bir)
  }
  // Yakın mı? (adanın 200 px çevresi): yakınsa sık yokla ki ada gecikmeden açılsın
  const near = 200;
  return inside || hitRects.some((r) => x >= r.x - near && x <= r.x + r.w + near && y >= r.y - near && y <= r.y + r.h + near);
}
let reapplyTick = 0;
function setInteractive(on) {
  if (process.env.ADA_DEBUG) console.log('[pointer]', on ? 'adanın üstünde' : 'dışarıda');
  interactive = on;
  win.setIgnoreMouseEvents(!on);
  if (on) {
    // Başka bir "en üstte" pencere (oyun katmanı vb.) araya girdiyse adayı tekrar en üste al
    win.setAlwaysOnTop(true, 'screen-saver');
    win.moveTop();
  }
  send('pointer', on);
  if (!on) updatePresence();
}
// Arayüzü yeniden yükle (durum sıfırlanır; zamanlayıcı da sıfırlanır)
let lastReload = 0;
function reloadIsland(reason) {
  if (!win || win.isDestroyed()) return;
  if (Date.now() - lastReload < 15000) return; // döngüye girmesin
  lastReload = Date.now();
  log('ada yeniden yükleniyor', reason);
  lastAlive = Date.now();
  hitRects = [];
  interactive = false;
  win.setIgnoreMouseEvents(true);
  win.webContents.reload();
}
// Arayüzden düzenli "yaşıyorum" sinyali; gelmezse arayüz takılmış demektir
let lastAlive = Date.now();
ipcMain.on('alive', () => { lastAlive = Date.now(); });
function watchdog() {
  if (!win || win.isDestroyed()) return;
  if (Date.now() - lastAlive > 20000) reloadIsland(`${Math.round((Date.now() - lastAlive) / 1000)} sn sinyal yok`);
}

// Pencerenin tıklama/üstte kalma durumunu baştan kur (ekran değişimi, uyanma, gizle/göster sonrası)
function resyncWindow(reason) {
  if (!win || win.isDestroyed()) return;
  log('resync', reason);
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(!interactive);
  forcePointerSync = true;
  send('resync');
}

// Adanın bulunduğu ekran ve pencere konumu (cam efekti duvar kâğıdını hizalamak için)
function sendGeometry() {
  if (!win || win.isDestroyed()) return;
  const b = win.getBounds();
  const d = screen.getDisplayMatching(b).bounds;
  send('geometry', { dx: b.x - d.x, dy: b.y - d.y, dw: d.width, dh: d.height });
}

// ---------- Duvar kâğıdı (cam efekti ve vurgu rengi) ----------
let wallpaperSig = '';
function wallpaperPath() {
  const themes = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Themes');
  const candidates = [path.join(themes, 'TranscodedWallpaper'), path.join(themes, 'CachedFiles')];
  if (fs.existsSync(candidates[0])) return candidates[0];
  try {
    const f = fs.readdirSync(candidates[1]).find((n) => /\.(jpe?g|png|bmp)$/i.test(n));
    if (f) return path.join(candidates[1], f);
  } catch {}
  return null;
}
function sendWallpaper(force = false) {
  const p = wallpaperPath();
  if (!p) return send('wallpaper', null);
  let st;
  try { st = fs.statSync(p); } catch { return; }
  const sig = `${p}|${st.mtimeMs}|${st.size}`;
  if (!force && sig === wallpaperSig) return;
  wallpaperSig = sig;
  try {
    const img = nativeImage.createFromBuffer(fs.readFileSync(p));
    if (img.isEmpty()) return send('wallpaper', null);
    // Küçük kopya yeter: zaten bulanıklaştırılacak
    send('wallpaper', img.resize({ width: 480, quality: 'good' }).toDataURL());
  } catch (e) {
    console.warn('[wallpaper]', e.message);
  }
}

// ---------- Sistem bilgisi (CPU / RAM / ağ) ----------
let lastCpu = null;
let lastNet = null;
let lastStats = null;
let fps = 0; // tam ekran oyunun FPS'i (yardımcıdan), oyun yoksa 0
let gameOn = false; // tam ekran oyun açık
function cpuTimes() {
  let idle = 0, total = 0;
  for (const c of os.cpus()) {
    for (const k in c.times) total += c.times[k];
    idle += c.times.idle;
  }
  return { idle, total };
}
function sampleStats() {
  if (!win || win.isDestroyed() || parked) return;
  const now = cpuTimes();
  let cpu = null;
  if (lastCpu) {
    const dt = now.total - lastCpu.total;
    cpu = dt > 0 ? Math.max(0, Math.min(100, 100 * (1 - (now.idle - lastCpu.idle) / dt))) : 0;
  }
  lastCpu = now;
  const total = os.totalmem();
  const used = total - os.freemem();
  lastStats = { fps, cpu, memUsed: used, memTotal: total, rx: lastStats?.rx ?? null, tx: lastStats?.tx ?? null };
  send('stats', lastStats);
  helperCommand('net'); // ağ sayaçlarını iste (cevap: type=net)
}
function onNet(m) {
  const t = Date.now();
  if (lastNet && t > lastNet.t) {
    const s = (t - lastNet.t) / 1000;
    const rx = Math.max(0, (m.rx - lastNet.rx) / s);
    const tx = Math.max(0, (m.tx - lastNet.tx) / s);
    if (lastStats) { lastStats.rx = rx; lastStats.tx = tx; send('stats', lastStats); }
    onDownloadRate(rx, t);
  }
  lastNet = { t, rx: m.rx, tx: m.tx };
}

// ---------- Araçlar ----------
let awakeId = null;
function setAwake(on) {
  if (on && awakeId == null) awakeId = powerSaveBlocker.start('prevent-display-sleep');
  if (!on && awakeId != null) { powerSaveBlocker.stop(awakeId); awakeId = null; }
  send('config', configPayload());
}

// Pano geçmişi: yalnızca bellekte, yalnızca metin
const clipHistory = [];
let lastClip = '';
async function pollClipboard() {
  if (!settings.tools.includes('clipboard')) return;
  let t = '';
  // Yeni Electron sürümlerinde readText bir Promise döndürür; ikisini de destekle
  try { t = String((await clipboard.readText()) || ''); } catch { return; }
  if (!t || t === lastClip) return;
  lastClip = t;
  if (t.length > 20000) return;
  const i = clipHistory.indexOf(t);
  if (i >= 0) clipHistory.splice(i, 1);
  clipHistory.unshift(t);
  if (clipHistory.length > 30) clipHistory.pop();
  send('clipboard', clipHistory);
}

const NOTES_FILE = () => path.join(app.getPath('userData'), 'notlar.md');

ipcMain.on('tool', (_e, name, arg) => {
  switch (name) {
    case 'screenshot':
      shell.openExternal('ms-screenclip:');
      break;
    case 'awake':
      setAwake(!awakeId);
      break;
    case 'color':
      openColorPicker();
      break;
    case 'ocr':
      openColorPicker('ocr');
      break;
    case 'outs':
      helperCommand('outs');
      break;
    case 'out':
      // Cihaz kimliği yardımcının listesinden gelir: {0.0.0.00000000}.{guid}
      if (typeof arg === 'string' && /^[\w.{}-]{1,200}$/.test(arg)) helperCommand('out ' + arg);
      break;
    case 'mic':
      helperCommand('micmute');
      break;
    case 'radio':
      if (arg && (arg.kind === 'wifi' || arg.kind === 'bt')) helperCommand(`radio ${arg.kind} ${arg.on ? 'on' : 'off'}`);
      break;
    case 'ram':
      if (!ramBefore) { ramBefore = os.freemem(); helperCommand('trimall'); }
      break;
    case 'btdevs':
      helperCommand('btdevs');
      break;
    case 'btdisc':
      if (typeof arg === 'string' && /^[0-9A-F]{12}$/i.test(arg)) helperCommand('btdisc ' + arg);
      break;
    case 'wifiscan':
      helperCommand('wifi scan');
      break;
    case 'wifidisconnect':
      helperCommand('wifi disconnect');
      break;
    case 'wificonnect': {
      // SSID 1-32 bayt, WPA şifresi 8-63 karakter; stdin satırını bozmasın diye base64
      const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
      if (arg && typeof arg.ssid === 'string' && arg.ssid && Buffer.byteLength(arg.ssid) <= 32 && (arg.pass == null || (typeof arg.pass === 'string' && arg.pass.length <= 63)))
        helperCommand(`wifi connect ${b64(arg.ssid)}${arg.pass ? ' ' + b64(arg.pass) : ''}`);
      break;
    }
    case 'settings':
      if (['bluetooth', 'network-wifi', 'privacy-location'].includes(arg)) shell.openExternal('ms-settings:' + arg);
      break;
    case 'bt':
      if (arg && Number.isInteger(arg.i) && arg.i >= 0 && arg.i < 64) {
        helperCommand(`bt ${arg.i} ${arg.on ? 'on' : 'off'}`);
        // Bağlanma birkaç saniye sürer: listeyi sonra yenile
        setTimeout(() => helperCommand('btdevs'), 3000);
        setTimeout(() => helperCommand('btdevs'), 8000);
      }
      break;
    case 'power':
      clearDownloadWatch();
      if (arg && arg.download) setDownloadWatch(arg.action);
      else setPowerTimer(arg);
      break;
    case 'clip-copy':
      if (typeof arg === 'string') { lastClip = arg; clipboard.writeText(arg); }
      break;
    case 'clip-clear':
      clipHistory.length = 0;
      send('clipboard', clipHistory);
      break;
    case 'copy':
      if (typeof arg === 'string') clipboard.writeText(arg);
      break;
    case 'notes-save':
      if (typeof arg === 'string') {
        try { fs.writeFileSync(NOTES_FILE(), arg.slice(0, 200000)); } catch (e) { console.warn('[notes]', e.message); }
      }
      break;
    case 'open': {
      const t = settings.customTools.find((x) => x.id === arg);
      if (t) openTarget(t.target);
      break;
    }
    case 'apps':
      // Liste ~5 sn sürer: önbellekten hemen gönder, 10 dk'dan eskiyse arkada yenile
      if (appsCache) send('sys', appsCache);
      if (!appsCache || Date.now() - appsCache.at > 10 * 60e3) helperCommand('apps');
      break;
    case 'games':
      // Liste saatte bir yenilenir; açılışta önbellek hemen gider
      if (gamesCache) send('sys', gamesCache);
      if (!gamesCache || Date.now() - gamesCache.at > 60 * 60e3) fetchFreeGames();
      break;
    case 'game': {
      // Yalnızca kendi listemizdeki adresler açılır (renderer'dan gelen URL'ye güvenme)
      const g = gamesCache && gamesCache.list[arg];
      if (g && g.url) shell.openExternal(g.url);
      break;
    }
    case 'launch':
      if (typeof arg === 'string' && arg.length < 600 && !/["\r\n]/.test(arg)) helperCommand('launch ' + Buffer.from(arg, 'utf8').toString('base64'));
      break;
    case 'activate':
    case 'minimize':
      if (typeof arg === 'string' && /^\d{1,20}$/.test(arg)) helperCommand(`${name} ${arg}`);
      break;
    case 'pin': {
      // arg: {id, name, icon, exe} — yoksa ekle, varsa çıkar
      if (!arg || typeof arg.id !== 'string' || arg.id.length > 600) break;
      const list = settings.pinnedApps || [];
      const i = list.findIndex((p) => p.id === arg.id);
      if (i >= 0) list.splice(i, 1);
      else if (list.length < 16) {
        list.push({
          id: arg.id,
          name: String(arg.name || '').slice(0, 100),
          icon: typeof arg.icon === 'string' && arg.icon.startsWith('data:image/') && arg.icon.length < 40000 ? arg.icon : null,
          exe: typeof arg.exe === 'string' ? arg.exe.slice(0, 600) : null,
        });
      }
      settings.pinnedApps = list;
      saveSettings();
      send('config', configPayload());
      break;
    }
    case 'focus':
      // Metin girişi için pencereye geçici olarak odak ver
      if (arg) { win.setFocusable(true); win.focus(); }
      else if (win.isFocusable()) win.setFocusable(false);
      break;
  }
});
ipcMain.handle('tool:get', (_e, name) => {
  if (name === 'clipboard') return clipHistory;
  if (name === 'notes') { try { return fs.readFileSync(NOTES_FILE(), 'utf8'); } catch { return ''; } }
  if (name === 'power') return powerState();
  if (name === 'tasks') return lastTasks;
  if (['mic', 'volume', 'radios', 'devbatt'].includes(name)) return lastSys[name] || null;
  return null;
});

// ---------- Kapatma / uyku zamanlayıcısı ----------
const lastSys = {}; // mic/volume: yardımcı ada sayfası yüklenmeden göndermiş olabilir
let power = null; // { action: 'shutdown'|'sleep', at }
let powerTimers = [];
const powerState = () => (power ? { action: power.action, at: power.at } : dl ? { action: dl.action, download: dl.phase } : null);
function setPowerTimer(arg) {
  powerTimers.forEach(clearTimeout);
  powerTimers = [];
  power = null;
  const min = arg && Number(arg.min);
  if (arg && ['shutdown', 'sleep'].includes(arg.action) && min > 0 && min <= 24 * 60) {
    const ms = min * 60000;
    power = { action: arg.action, at: Date.now() + ms };
    const verb = power.action === 'shutdown' ? 'kapanacak' : 'uyuyacak';
    if (ms > 60000) {
      powerTimers.push(setTimeout(() => send('notify', { title: `Bilgisayar 1 dakika içinde ${verb}`, body: 'İptal etmek için adadaki Kapat aracını açın', icon: 'info', color: '#ff9f0a', duration: 8000 }), ms - 60000));
    }
    powerTimers.push(setTimeout(() => {
      const action = power && power.action;
      power = null;
      send('power', null);
      if (action === 'shutdown') spawn('shutdown', ['/s', '/t', '0'], { windowsHide: true });
      else if (action === 'sleep') helperCommand('sleep');
    }, ms));
  }
  send('power', powerState());
}

// ---------- İndirme bitince kapat / uyut ----------
// Ağ indirme hızına bakar: Steam, Epic, tarayıcı... hangisi olursa. Önce indirmenin başladığını (>= 1 MB/s),
// sonra 2 dk boyunca durduğunu (< 150 KB/s) görünce 10 dk'lık normal zamanlayıcıyı kurar (iptal edilebilir).
// shortcut: indirme dışı yoğun trafik (yayın izleme vb.) bitişi geciktirir; gerekirse süreç bazlı ölçüme geçilir
const DL_ACTIVE = 1024 * 1024, DL_IDLE = 150 * 1024, DL_QUIET_MS = 2 * 60000, DL_AFTER_MIN = 10;
let dl = null; // { action, phase: 'wait'|'active', quietSince, timer }
function clearDownloadWatch() {
  if (dl) clearInterval(dl.timer);
  dl = null;
}
function setDownloadWatch(action) {
  if (!['shutdown', 'sleep'].includes(action)) return;
  setPowerTimer(null); // varsa süreli zamanlayıcıyı kaldır
  dl = { action, phase: 'wait', quietSince: 0, timer: setInterval(() => helperCommand('net'), 5000) }; // ada gizliyken de ölç
  send('power', powerState());
}
function onDownloadRate(rx, now) {
  if (!dl) return;
  if (rx >= DL_ACTIVE) {
    dl.quietSince = 0;
    if (dl.phase !== 'active') { dl.phase = 'active'; send('power', powerState()); }
    return;
  }
  if (dl.phase !== 'active') return;
  if (rx >= DL_IDLE) { dl.quietSince = 0; return; }
  if (!dl.quietSince) { dl.quietSince = now; return; }
  if (now - dl.quietSince < DL_QUIET_MS) return;
  const action = dl.action;
  clearDownloadWatch();
  setPowerTimer({ action, min: DL_AFTER_MIN });
  send('notify', { title: 'İndirme bitti', body: `Bilgisayar ${DL_AFTER_MIN} dakika sonra ${action === 'shutdown' ? 'kapanacak' : 'uyuyacak'} — iptal için Kapat aracı`, icon: 'power', color: '#ff9f0a', duration: 8000 });
}

// ---------- Duvar kâğıdı koruma ----------
// Windows ekranlar uyanınca / sürücü güncellenince monitörleri ters sırayla tanıyıp duvar kâğıtlarını
// yer değiştirebiliyor. Her monitörün kâğıdını modeline (EDID: AOCB403, PHLC30C...) göre hatırlar;
// mevcut kâğıtlar kayıtlıların yer değiştirmiş hâliyse geri koyar, değilse (kullanıcı değiştirdi) yeni durumu kaydeder.
// shortcut: aynı modelden iki monitör varsa ayırt edemez, o durumda hiçbir şey yapmaz
let wpTimer = null;
function checkWallpapers() { clearTimeout(wpTimer); wpTimer = null; helperCommand('wpget'); }
function checkWallpapersSoon() { clearTimeout(wpTimer); wpTimer = setTimeout(checkWallpapers, 5000); } // monitörler otursun
function wallpaperPlan(list, saved) {
  const cur = {};
  for (const w of list) if (w.id && w.model && w.file) { if (cur[w.model]) return { dup: true }; cur[w.model] = w; }
  const key = (f) => f.toLowerCase();
  const common = Object.keys(cur).filter((m) => saved[m]);
  if (common.length >= 2) {
    const wrong = common.filter((m) => key(cur[m].file) !== key(saved[m]));
    const sameSet = common.map((m) => key(cur[m].file)).sort().join('|') === common.map((m) => key(saved[m])).sort().join('|');
    if (wrong.length && sameSet) return { restore: wrong.map((m) => ({ id: cur[m].id, file: saved[m] })) };
  }
  const next = { ...saved };
  for (const m in cur) next[m] = cur[m].file;
  return { save: next };
}
function onWallpapers(list) {
  const plan = wallpaperPlan(list, settings.wallpapers || {});
  if (plan.restore) {
    const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
    for (const r of plan.restore) if (fs.existsSync(r.file)) helperCommand(`wpset ${b64(r.id)} ${b64(r.file)}`);
    log('duvar kâğıtları geri konuldu', plan.restore.length);
  } else if (plan.save && JSON.stringify(plan.save) !== JSON.stringify(settings.wallpapers || {})) {
    settings.wallpapers = plan.save;
    try { saveSettings(); } catch {}
  }
}
setInterval(checkWallpapers, 5 * 60000); // olayı kaçırırsak (uygulama kapalıyken sürücü güncellendi vb.)

// ---------- Renk seçici ----------
let pickerWins = [];
let pickerTimeout = null;
async function openColorPicker(mode = 'color') { // 'color' | 'ocr' (alan seçip metin oku)
  if (pickerWins.length) return;
  const displays = screen.getAllDisplays();
  const maxW = Math.max(...displays.map((d) => Math.round(d.bounds.width * d.scaleFactor)));
  const maxH = Math.max(...displays.map((d) => Math.round(d.bounds.height * d.scaleFactor)));
  // Adanın kendisi görüntüye girmesin: gizlemek yerine bir anlığına saydamlaştır
  const wasVisible = !parked;
  if (wasVisible) { win.setOpacity(0); await new Promise((r) => setTimeout(r, 60)); }
  let sources = [];
  try {
    sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: maxW, height: maxH } });
  } catch (e) {
    console.warn('[picker]', e.message);
  }
  if (wasVisible) { win.setOpacity(1); win.setAlwaysOnTop(true, 'screen-saver'); }
  if (!sources.length) {
    send('notify', { title: mode === 'ocr' ? 'Metin okuma açılamadı' : 'Renk seçici açılamadı', body: 'Ekran görüntüsü alınamadı.', icon: 'info', color: '#ff453a', duration: 4000 });
    return;
  }
  const cursorDisplay = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  clearTimeout(pickerTimeout);
  pickerTimeout = setTimeout(closePickers, 30000); // unutulursa kendiliğinden kapansın
  for (const d of displays) {
    const src = sources.find((s) => String(s.display_id) === String(d.id)) || (displays.length === 1 ? sources[0] : null);
    if (!src) continue;
    const pw = new BrowserWindow({
      ...d.bounds,
      frame: false,
      resizable: false,
      movable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      fullscreenable: false,
      backgroundColor: '#000000',
      show: false,
      webPreferences: { preload: path.join(__dirname, 'picker-preload.js'), contextIsolation: true },
    });
    pw.setAlwaysOnTop(true, 'screen-saver');
    pw.setBounds(d.bounds);
    pw.loadFile(path.join(__dirname, 'renderer', 'picker.html'));
    const shot = src.thumbnail.toDataURL();
    pw.webContents.once('did-finish-load', () => {
      pw.webContents.send('picker:image', shot, d.id === cursorDisplay.id, mode);
      pw.showInactive();
      // İmlecin olduğu ekrandaki seçiciyi öne getir ki Esc tuşu çalışsın
      if (d.id === cursorDisplay.id) bringToFront(pw, true);
    });
    pw.on('closed', () => {
      pickerWins = pickerWins.filter((w) => w !== pw);
    });
    pickerWins.push(pw);
  }
}
function closePickers() {
  clearTimeout(pickerTimeout);
  for (const w of pickerWins.slice()) if (!w.isDestroyed()) w.close();
  pickerWins = [];
}
ipcMain.on('picker:done', (_e, hex) => {
  closePickers();
  // OCR: seçilen alanın PNG'si → geçici dosya → yardımcı (Windows.Media.Ocr)
  if (hex && typeof hex === 'object' && typeof hex.png === 'string' && hex.png.startsWith('data:image/png;base64,')) {
    const file = path.join(app.getPath('temp'), 'dinamik-ada-ocr.png');
    try {
      fs.writeFileSync(file, Buffer.from(hex.png.slice(22), 'base64'));
      helperCommand('ocr ' + file);
    } catch (e) { console.warn('[ocr]', e.message); }
    return;
  }
  if (typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex)) {
    clipboard.writeText(hex.toUpperCase());
    send('notify', { title: hex.toUpperCase(), body: 'Renk panoya kopyalandı', icon: 'color', color: hex, duration: 3500 });
  }
});

function send(channel, payload) {
  if (process.env.ADA_DEBUG) {
    try { structuredClone(payload); } catch (e) { console.warn('[send] kopyalanamadı:', channel, e.message, Array.isArray(payload) ? payload.map((x) => Object.prototype.toString.call(x)) : ''); }
  }
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

// ---------- Monitör seçimi ----------
// Kural: ana ekran boşsa orada; ana ekran meşgulse (tam ekran / büyütülmüş uygulama) boş olan
// diğer monitöre geç; hepsi meşgulse gizlen.
let currentDisplayId = null;
let lastMonitors = [];
let userHidden = false;
let interactive = false;
let pendingTimer = null;

function placeOn(display) {
  const { bounds } = display;
  win.setBounds({
    x: Math.round(bounds.x + (bounds.width - WIN_W) / 2),
    y: bounds.y,
    width: WIN_W,
    height: WIN_H,
  });
  currentDisplayId = display.id;
  sendGeometry();
}

// Pencereyi gizleyip göstermek yerine "park et": tamamen saydam yap ve ekran dışına taşı.
// (Odak almayan pencere win.hide() → showInactive() sonrası Windows'ta fare BASMA olaylarını
//  kaybediyordu: renk seçiciden ve tam ekran oyundan sonra düğmeler tıklanmıyordu.)
let parked = false;
function parkWindow() {
  parked = true;
  interactive = false;
  win.setIgnoreMouseEvents(true);
  win.setOpacity(0);
  win.setBounds({ x: -32000, y: -32000, width: WIN_W, height: WIN_H });
  currentDisplayId = null;
  updateGlass();
}
function unparkWindow(display) {
  parked = false;
  placeOn(display);
  win.setOpacity(1);
  win.setAlwaysOnTop(true, 'screen-saver');
}

function pickDisplay() {
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();
  const busy = new Set();
  for (const m of lastMonitors) {
    const isBusy = m.busy === 'fullscreen' || (m.busy === 'maximized' && settings.hideOn === 'maximized' && !gameOn); // oyunda FPS görünsün: büyütülmüş pencerenin üstünde dur
    if (!isBusy) continue;
    const dip = screen.screenToDipRect(null, { x: m.x, y: m.y, width: m.w, height: m.h });
    busy.add(screen.getDisplayMatching(dip).id);
  }
  if (!busy.has(primary.id)) return primary;
  return displays.find((d) => d.id !== primary.id && !busy.has(d.id)) || null;
}

function updatePresence(immediate = false) {
  if (!win || win.isDestroyed()) return;
  clearTimeout(pendingTimer);
  const apply = () => {
    if (interactive) return; // fare adanın üzerindeyken yer değiştirme
    const target = userHidden ? null : pickDisplay();
    if (process.env.ADA_DEBUG) console.log('[presence]', target ? `ekran ${target.id} (${target.bounds.x},${target.bounds.y})` : 'gizli');
    if (!target) {
      if (!parked) {
        log('gizlendi', lastMonitors.map((m) => m.busy && `${m.busy}: ${m.by}`).filter(Boolean));
        parkWindow();
        send('visible', false);
        helperCommand('hidden 1');
      }
      return;
    }
    const moved = target.id !== currentDisplayId;
    if (parked) {
      unparkWindow(target);
      helperCommand('hidden 0');
      send('visible', true);
      send('appear');
      resyncWindow('gösterildi');
      return;
    }
    if (moved) { placeOn(target); log('ekran değişti', target.id); } // görünürken doğrudan taşı
    if (moved) {
      send('appear');
      resyncWindow('taşındı');
    }
  };
  // Alt+Tab gibi çok kısa geçişleri yutmak için küçük bir bekleme (yardımcı zaten 40 ms birleştiriyor)
  if (immediate) apply();
  else pendingTimer = setTimeout(apply, 120);
}

// ---------- Derlenmiş yardımcı (medya + ses + monitörler); kaynak: helper/ada-helper.cs ----------
function startHelper() {
  const exe = path.join(__dirname, '..', 'helper', 'ada-helper.exe').replace('app.asar', 'app.asar.unpacked');
  helper = spawn(exe, ['-SelfPid', String(process.pid)], { windowsHide: true });
  lastGlass = ''; setTimeout(updateGlass, 500); // yeni yardımcı camı bilmiyor
  helper.on('error', (e) => console.warn('[helper] başlatılamadı (npm run build:helper?):', e.message));
  const rl = readline.createInterface({ input: helper.stdout });
  rl.on('line', (line) => {
    line = line.replace(/^﻿/, '').trim();
    if (!line) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return;
    }
    if (process.env.ADA_DEBUG) console.log('[sys]', JSON.stringify(msg).slice(0, 220));
    if (msg.type === 'ready') { helperRestarts = 0; setTimeout(checkWallpapers, 3000); if (parked) helperCommand('hidden 1'); }
    else if (msg.type === 'error') console.warn('[helper]', msg.where, msg.message);
    else if (msg.type === 'monitors') {
      lastMonitors = msg.list || [];
      updatePresence();
    } else if (msg.type === 'net') onNet(msg);
    else if (msg.type === 'fps') {
      fps = msg.v; // sıradaki stats ile gider
      if (gameOn !== msg.game) {
        gameOn = msg.game;
        if (lastStats) { lastStats.fps = fps; send('stats', lastStats); } // oyun kapanınca eski sayı kalmasın
        updatePresence();
      }
    }
    else if (msg.type === 'ocr') onOcr(msg);
    else if (msg.type === 'trimmed') onTrimmed();
    else if (msg.type === 'wallpapers') onWallpapers(msg.list || []);
    else if (msg.type === 'apps') onApps(msg);
    else if (msg.type === 'tasks') onTasks(msg);
    else {
      if (msg.type === 'radios' && msg.bt === 'on' && (!lastSys.radios || lastSys.radios.bt !== 'on')) setTimeout(() => helperCommand('btdevs'), 1500);
      if (['mic', 'volume', 'radios', 'devbatt'].includes(msg.type)) lastSys[msg.type] = msg;
      if (msg.type === 'devbatt') onDevBatt(msg);
      send('sys', msg);
    }
  });
  helper.stderr.on('data', (d) => console.warn('[helper:stderr]', d.toString().trim()));
  helper.on('exit', (code) => {
    helper = null;
    fps = 0; gameOn = false;
    if (quitting) return;
    const delay = Math.min(30000, 1000 * 2 ** helperRestarts++);
    console.warn(`[helper] çıktı (kod ${code}), ${delay} ms sonra yeniden başlatılıyor`);
    setTimeout(startHelper, delay);
  });
}

// ---------- Uygulama menüsü ve mini görev çubuğu ----------
let appsCache = null;
// Başlat'taki yardım/kaldırma/site kısayolları ve Windows yönetim araçları uygulama değil; listede göstermeyiz
const JUNK_NAME = /uninstall|unins|kaldır|help|yardım|readme|website|sitesi|documentation|manual|docs|release notes|tutorial|support|faq|license|hakkında|reset|unload|reporter|bug report|güncelleyici|updater|reference|samples|skinned|yedekleme|\(x86\)|\(32-bit\)|administrator|pydoc|internal\)|recovery|install manager|overlay host|başlarken|ipuçları|get started|get help|yardım al|korumalı alanda|başlangıç menüsü|tweak tool/i;
function isRealApp(a) {
  if (JUNK_NAME.test(a.name)) return false;
  const exe = (a.exe || '').toLowerCase();
  if (!exe || exe.startsWith('::') || exe.startsWith('steam://')) return true; // paketli uygulama, kabuk öğesi, oyun
  if (!exe.endsWith('.exe')) return false; // .url .chm .pdf .txt .msc klasör vb.
  // Windows klasöründeki araçlar (PowerShell, msc, rundll32…) yalnızca gerçek bir uygulama kimliği varsa kalır
  if (exe.startsWith('c:\\windows\\')) return /taskmgr\.exe$/.test(exe) || !/^(\{|microsoft\.autogenerated|microsoft\.windows\.administrativetools)/i.test(a.id);
  return true;
}
function onApps(msg) {
  const pic = typeof msg.pic === 'string' && msg.pic.startsWith('data:image/png;base64,') ? msg.pic : null;
  appsCache = { type: 'apps', at: Date.now(), pic, list: (msg.list || []).filter(isRealApp).sort((a, b) => a.name.localeCompare(b.name, 'tr')) };
  send('sys', appsCache);
}
// Açık pencerelerin simgesi: exe'den (Electron'un kabuk simgesi), exe başına bir kez
let lastTasks = null;
const exeIcons = new Map();
async function onTasks(msg) {
  for (const t of msg.list || []) {
    if (!t.exe) continue;
    if (!exeIcons.has(t.exe)) {
      exeIcons.set(t.exe, null);
      try { exeIcons.set(t.exe, (await app.getFileIcon(t.exe, { size: 'large' })).toDataURL()); } catch {}
    }
    t.icon = exeIcons.get(t.exe);
  }
  lastTasks = msg;
  send('sys', msg);
}

// ---------- Açılış karşılaması ----------
// Bilgisayar yeni açıldıysa (uygulama oturumla başladı): hoş geldin → hava → bugünün etkinlikleri
// shortcut: "yeni açıldı" = Windows 10 dk'dan kısa süredir açık; uygulama elle yeniden başlatılırsa selamlamaz
async function welcome(weatherReady, calendarReady) {
  await Promise.race([Promise.allSettled([weatherReady, calendarReady]), new Promise((r) => setTimeout(r, 12000))]);
  if (win.webContents.isLoading()) await new Promise((r) => win.webContents.once('did-finish-load', r));
  setTimeout(() => send('welcome', { name: displayName() }), 1200);
}

// ---------- RAM boşaltma ----------
let ramBefore = 0;
// ---------- Kablosuz cihaz pili: %20'ye inince bir kez uyar ----------
const lowWarned = new Set();
function onDevBatt(msg) {
  for (const d of msg.list || []) {
    if (d.charging || d.level > 20) { lowWarned.delete(d.name); continue; }
    if (lowWarned.has(d.name)) continue;
    lowWarned.add(d.name);
    send('notify', { title: 'Pil azaldı', body: `${d.name}: %${d.level}`, icon: d.kind, color: '#ff453a', duration: 6000 });
  }
}

function onTrimmed() {
  // Windows boşalan sayfaları bir anda serbest bırakır; kısa bekleyip farkı ölç
  setTimeout(() => {
    const freed = Math.max(0, os.freemem() - ramBefore);
    ramBefore = 0;
    const txt = freed >= 1073741824 ? (freed / 1073741824).toFixed(1).replace('.', ',') + ' GB' : Math.round(freed / 1048576) + ' MB';
    send('notify', { title: 'RAM boşaltıldı', body: `${txt} serbest bırakıldı`, icon: 'ram', color: '#30d158', duration: 3500 });
    sampleStats();
  }, 600);
}

function onOcr(msg) {
  try { fs.unlinkSync(path.join(app.getPath('temp'), 'dinamik-ada-ocr.png')); } catch {}
  const text = (msg.text || '').trim();
  if (text) {
    clipboard.writeText(text);
    send('notify', { title: 'Metin panoya kopyalandı', body: text.replace(/\s+/g, ' ').slice(0, 120), icon: 'ocr', duration: 4000 });
  } else {
    send('notify', { title: 'Metin bulunamadı', body: msg.error || 'Seçilen alanda okunabilir yazı yok', icon: 'info', color: '#ff9f0a', duration: 4000 });
  }
}

function helperCommand(cmd) {
  if (helper && helper.stdin.writable) helper.stdin.write(cmd + '\n');
}

ipcMain.on('media', (_e, cmd) => {
  if (['toggle', 'next', 'prev'].includes(cmd)) helperCommand(cmd);
});
ipcMain.on('volume', (_e, v) => {
  if (v === 'mute') helperCommand('mute');
  else if (typeof v === 'number' && isFinite(v)) helperCommand('vol ' + Math.max(0, Math.min(1, v)).toFixed(3));
});
// Eski arayüz sürümleriyle uyumluluk: artık fare durumu pointerPoll() ile belirleniyor
ipcMain.on('interactive', () => {});
ipcMain.on('open-settings', () => openSettings());

// ---------- Bedava oyunlar (Epic/Steam/GOG kendi listeleri, anahtar gerektirmez) ----------
let gamesCache = null;
let gamesBusy = false;
async function fetchFreeGames() {
  if (gamesBusy) return;
  gamesBusy = true;
  const list = [];
  const get = async (u) => (await fetch(u, { signal: AbortSignal.timeout(15000) })).json();
  const free = (offers) => ((offers && offers[0] && offers[0].promotionalOffers) || []).find((o) => o.discountSetting && o.discountSetting.discountPercentage === 0);
  const res = await Promise.allSettled([
    get('https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=tr&country=TR&allowCountries=TR').then((j) => {
      for (const e of j.data.Catalog.searchStore.elements) {
        const p = e.promotions || {};
        const cur = free(p.promotionalOffers);
        const up = !cur && free(p.upcomingPromotionalOffers);
        if (!cur && !up) continue;
        const img = (e.keyImages.find((k) => k.type === 'OfferImageWide') || e.keyImages[0] || {}).url;
        const worth = e.price && e.price.totalPrice && e.price.totalPrice.fmtPrice && e.price.totalPrice.fmtPrice.originalPrice;
        // Şimdi bedava olan: doğrudan Epic ödeme sayfası (yalnızca "Sipariş ver" kalır)
        list.push({ store: 'Epic', title: e.title, img, worth: worth !== '0' ? worth : '', ends: cur && cur.endDate, starts: up && up.startDate, url: cur ? `https://store.epicgames.com/purchase?offers=1-${e.namespace}-${e.id}` : null });
      }
    }),
    // Steam: 998 = oyun, 21 = DLC (DLC'ler listenin altında ayrı gösterilir)
    ...[['998', false], ['21', true]].map(([cat, dlc]) => get(`https://store.steampowered.com/search/results/?maxprice=free&specials=1&category1=${cat}&json=1&count=50&cc=tr&l=english`).then((j) => {
      for (const it of j.items || []) {
        const id = (String(it.logo).match(/\/apps\/(\d+)\//) || [])[1];
        if (id) list.push({ store: 'Steam', title: it.name, img: it.logo, url: `steam://store/${id}`, dlc });
      }
    })),
    get('https://catalog.gog.com/v1/catalog?limit=20&price=between:0,0&discounted=eq:true&productType=in:game,pack&countryCode=TR&locale=en-US&currencyCode=USD').then((j) => {
      for (const p of j.products || []) list.push({ store: 'GOG', title: p.title, img: p.coverHorizontal, worth: p.price && p.price.base, url: p.storeLink });
    }),
    // IsThereAnyDeal: birçok mağazanın bedava dağıtımları (Fanatical, IndieGala, GOG…); anahtar Ayarlar'dan
    settings.itadKey && fetch('https://api.isthereanydeal.com/giveaways/v1?limit=50', { headers: { 'ITAD-API-Key': settings.itadKey }, signal: AbortSignal.timeout(15000) })
      .then((r) => { if (!r.ok) throw new Error('itad ' + r.status); return r.json(); })
      .then((arr) => {
        for (const g of arr) {
          const game = (g.games || [])[0] || {};
          if (/mobile/i.test(g.title) || !g.url) continue; // telefon oyunları PC kütüphanesine eklenmez
          // ITAD kuralı: adres (ortaklık etiketi dahil) değiştirilmez; Steam sayfası Steam uygulamasında aynı adresle açılır
          const url = /^https:\/\/store\.steampowered\.com\//.test(g.url) ? 'steam://openurl/' + g.url : g.url;
          list.push({ store: ((g.shop && g.shop.name) || 'Mağaza').replace(/ (Game )?Store$/, ''), title: game.title || g.title, img: game.assets && game.assets.banner300, ends: g.expiry, url, dlc: game.type === 'dlc', itad: true });
        }
      }),
    // ITAD indirim listesi, %100 indirimliler (Microsoft Store vb. dağıtım listesinde olmayanlar)
    settings.itadKey && fetch('https://api.isthereanydeal.com/deals/v2?country=TR&sort=-cut&limit=50', { headers: { 'ITAD-API-Key': settings.itadKey }, signal: AbortSignal.timeout(15000) })
      .then((r) => { if (!r.ok) throw new Error('itad deals ' + r.status); return r.json(); })
      .then((j) => {
        for (const d of j.list || []) {
          if (!d.deal || d.deal.cut < 100 || !d.deal.url) continue;
          list.push({ store: ((d.deal.shop && d.deal.shop.name) || 'Mağaza').replace(/ (Game )?Store$/, ''), title: d.title, img: d.assets && d.assets.banner300, ends: d.deal.expiry, worth: d.deal.regular && `${d.deal.regular.amount} ${d.deal.regular.currency}`, url: d.deal.url, dlc: d.type === 'dlc', itad: true });
        }
      }),
  ]);
  // Aynı oyun birden çok kaynaktan gelirse mağazanın kendi kaydı kalsın (Epic'te doğrudan ödeme sayfası açar)
  const norm = (t) => String(t).toLowerCase().replace(/\s*[-–:]?\s*free on .*$/, '').replace(/[^a-z0-9]/g, '');
  // Steam numarası ya da ad eşleşirse aynı ürün (ITAD kısa bağlantılarında numara yok)
  const keysOf = (it) => { const sid = (String(it.url).match(/(?:steam:\/\/store\/|\/app\/)(\d+)/) || [])[1]; return sid ? ['s' + sid, norm(it.title)] : [norm(it.title)]; };
  const seen = new Map(), out = [];
  for (const it of list) {
    const ks = keysOf(it), i = ks.map((k) => seen.get(k)).find((x) => x !== undefined);
    if (i === undefined) { ks.forEach((k) => seen.set(k, out.length)); out.push(it); }
    else if (out[i].itad && !it.itad) { ks.forEach((k) => seen.set(k, i)); out[i] = it; }
  }
  list.length = 0; list.push(...out);
  list.sort((a, b) => (!!a.dlc - !!b.dlc) || (!!b.url - !!a.url)); // oyunlar, yakında gelenler, en altta DLC'ler
  gamesCache = { type: 'freegames', at: Date.now(), list, err: res.every((r) => r.status === 'rejected') };
  gamesBusy = false;
  send('sys', gamesCache);
}

// ---------- Hava durumu (Open-Meteo, anahtar gerektirmez) ----------
let lastWeather = null;
async function geocode(city) {
  const u = `https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=${encodeURIComponent(city)}`;
  const r = await fetch(u);
  const j = await r.json();
  const g = j.results && j.results[0];
  if (!g) throw new Error('Şehir bulunamadı');
  return { lat: g.latitude, lon: g.longitude, label: [g.name, g.admin1, g.country].filter(Boolean).join(', ') };
}
async function refreshWeather() {
  if (settings.lat == null) {
    lastWeather = null;
    send('weather', null);
    return;
  }
  try {
    const u =
      `https://api.open-meteo.com/v1/forecast?latitude=${settings.lat}&longitude=${settings.lon}` +
      `&current=temperature_2m,weather_code,is_day,apparent_temperature` +
      `&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`;
    const j = await (await fetch(u)).json();
    lastWeather = {
      temp: j.current.temperature_2m,
      feels: j.current.apparent_temperature,
      code: j.current.weather_code,
      isDay: !!j.current.is_day,
      max: j.daily?.temperature_2m_max?.[0],
      min: j.daily?.temperature_2m_min?.[0],
      city: (settings.cityLabel || settings.city).split(',')[0],
      at: Date.now(),
    };
    send('weather', lastWeather);
  } catch (e) {
    console.warn('[weather]', e.message);
  }
}

// ---------- Takvim (iCal / .ics adresleri) ----------
let lastCalendar = null;
const textOf = (v) => (v == null ? '' : typeof v === 'object' ? String(v.val ?? '') : String(v));
async function refreshCalendar() {
  const urls = (settings.icsUrls || []).filter(Boolean);
  if (!urls.length) {
    lastCalendar = { events: [], configured: false };
    send('calendar', lastCalendar);
    return lastCalendar;
  }
  // Ay görünümü için geniş aralık: önceki aydan iki ay sonrasına kadar
  const nowD = new Date();
  const from = new Date(nowD.getFullYear(), nowD.getMonth() - 1, 1);
  const to = new Date(nowD.getFullYear(), nowD.getMonth() + 3, 1);
  const events = [];
  const errors = [];
  for (const raw of urls) {
    const url = raw.trim().replace(/^webcal:\/\//i, 'https://');
    try {
      const data = await ical.async.fromURL(url);
      for (const v of Object.values(data)) {
        if (!v || v.type !== 'VEVENT') continue;
        if (v.status === 'CANCELLED') continue;
        let instances = [];
        try {
          instances = ical.expandRecurringEvent(v, { from, to, expandOngoing: true });
        } catch {
          if (v.start) instances = [{ start: v.start, end: v.end || v.start, isFullDay: v.datetype === 'date', summary: v.summary }];
        }
        for (const inst of instances) {
          const start = +new Date(inst.start);
          const end = +new Date(inst.end || inst.start);
          events.push({
            id: `${v.uid}|${start}`,
            title: textOf(inst.summary ?? v.summary) || '(Başlıksız)',
            location: textOf(v.location),
            notes: textOf(v.description).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300),
            start,
            end,
            allDay: !!inst.isFullDay,
          });
        }
      }
    } catch (e) {
      errors.push(e.message);
      console.warn('[calendar]', e.message);
    }
  }
  events.sort((a, b) => a.start - b.start);
  lastCalendar = { events: events.slice(0, 800), configured: true, errors, at: Date.now() };
  send('calendar', lastCalendar);
  return lastCalendar;
}

// ---------- Ayarlar penceresi ----------
// Ada odak almayan bir pencere olduğu için Windows, ondan açılan pencereyi bazen öne getirmez
// (odak çalma koruması) ve ayarlar diğer pencerelerin arkasında kalır. Kısa süreliğine en üste alıp öne zorla.
function bringToFront(w, keepOnTop = false) {
  if (!w || w.isDestroyed()) return;
  if (w.isMinimized()) w.restore();
  w.setAlwaysOnTop(true, 'floating');
  w.show();
  w.moveTop();
  w.focus();
  w.webContents.focus();
  if (keepOnTop) w.setAlwaysOnTop(true, 'screen-saver');
  else setTimeout(() => { if (!w.isDestroyed()) w.setAlwaysOnTop(false); }, 400);
}
// Ayarlar penceresini adanın bulunduğu ekranın ortasına koy
function centerOnIslandDisplay(w) {
  const d = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  const wa = d.workArea;
  const [ww, wh] = w.getSize();
  w.setPosition(Math.round(wa.x + (wa.width - ww) / 2), Math.round(wa.y + (wa.height - wh) / 2));
}

function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) {
    centerOnIslandDisplay(settingsWin);
    bringToFront(settingsWin);
    send('collapse');
    return;
  }
  settingsWin = new BrowserWindow({
    show: false,
    width: 760,
    height: 600,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    title: 'Dinamik Ada — Ayarlar',
    backgroundColor: '#111113',
    autoHideMenuBar: true,
    resizable: false,
    maximizable: false,
    webPreferences: { preload: path.join(__dirname, 'settings-preload.js'), contextIsolation: true },
  });
  settingsWin.loadFile(path.join(__dirname, 'renderer', 'settings.html'));
  centerOnIslandDisplay(settingsWin);
  settingsWin.once('ready-to-show', () => bringToFront(settingsWin));
  settingsWin.on('closed', () => {
    settingsWin = null;
    previewAppearance = null; previewClear = null;
    send('config', configPayload()); // kaydedilmemiş önizleme varsa geri al
    updateGlass();
  });
  send('collapse'); // genişlemiş ada ayar penceresinin üstünü kapatmasın
}

const APPEARANCES = ['glass', 'solid', 'gradient', 'fade'];
const HEX = /^#[0-9a-f]{6}$/i;
function cleanCustomTools(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 12).map((t, i) => ({
    id: String(t.id || 'c' + Date.now().toString(36) + i).replace(/[^\w-]/g, '').slice(0, 24),
    name: String(t.name || 'Kısayol').slice(0, 16),
    icon: Array.from(String(t.icon || '⭐')).slice(0, 2).join(''),
    target: String(t.target || '').trim().slice(0, 1000),
  })).filter((t) => t.target);
}
// Özel kısayolu aç: web adresi / uygulama protokolü ya da dosya, klasör, program yolu
function openTarget(target) {
  if (/^(https?|mailto|ms-[\w-]+|steam|spotify|discord):/i.test(target)) return shell.openExternal(target);
  return shell.openPath(target).then((err) => {
    if (err) send('notify', { title: 'Açılamadı', body: `${target}: ${err}`, icon: 'info', color: '#ff453a', duration: 5000 });
  });
}
ipcMain.handle('settings:browse', async (_e, kind) => {
  const r = await dialog.showOpenDialog(settingsWin || undefined, {
    title: kind === 'folder' ? 'Klasör seç' : 'Program veya dosya seç',
    properties: [kind === 'folder' ? 'openDirectory' : 'openFile'],
    filters: kind === 'folder' ? undefined : [{ name: 'Programlar ve kısayollar', extensions: ['exe', 'lnk', 'bat', 'cmd', 'url'] }, { name: 'Tüm dosyalar', extensions: ['*'] }],
  });
  return r.canceled ? null : r.filePaths[0];
});

// Ayarlar penceresinden canlı önizleme (kaydetmeden adaya uygula)
ipcMain.on('settings:preview', (_e, p) => {
  const look = {};
  if (APPEARANCES.includes(p.appearance)) look.appearance = previewAppearance = p.appearance;
  for (const k of ['grad1', 'grad2']) if (HEX.test(p[k])) look[k] = p[k];
  if (p.shape === 'island' || p.shape === 'notch') look.shape = p.shape;
  for (const k of ['idleAlpha', 'hoverAlpha', 'tint']) if (Number.isFinite(+p[k])) look[k] = +p[k];
  if (Number.isFinite(+p.glassClear)) previewClear = Math.max(0, Math.min(90, +p.glassClear));
  if (p.accent === 'auto' || /^#[0-9a-f]{6}$/i.test(p.accent)) look.accent = p.accent;
  if (p.iconColor === 'auto' || /^#[0-9a-f]{6}$/i.test(p.iconColor)) look.iconColor = p.iconColor;
  if (Number.isFinite(+p.tileAlpha)) look.tileAlpha = Math.max(0, Math.min(80, +p.tileAlpha));
  if (ANIMS.includes(p.anim)) look.anim = p.anim;
  if (SEASON_OPTS.includes(p.season)) look.season = p.season;
  send('config', { ...configPayload(), ...look });
  updateGlass();
});
// Kaydetmeden kapatılırsa kayıtlı görünüme dön
ipcMain.on('settings:revert', () => { previewAppearance = null; previewClear = null; send('config', configPayload()); updateGlass(); });
ipcMain.handle('settings:get', () => ({ ...settings, autoStart: isAutoStart(), allTools: ALL_TOOLS, version: app.getVersion(), hostname: os.hostname() }));
ipcMain.handle('settings:save', async (_e, s) => {
  const result = { ok: true };
  // Görünüm ve genel ayarlar (anında uygulanır)
  settings.appearance = APPEARANCES.includes(s.appearance) ? s.appearance : 'glass';
  if (HEX.test(s.grad1)) settings.grad1 = s.grad1;
  if (HEX.test(s.grad2)) settings.grad2 = s.grad2;
  settings.customTools = cleanCustomTools(s.customTools);
  settings.shape = s.shape === 'notch' ? 'notch' : 'island';
  settings.idleAlpha = Math.max(10, Math.min(100, Math.round(Number(s.idleAlpha) || 45)));
  settings.hoverAlpha = Math.max(10, Math.min(100, Math.round(Number(s.hoverAlpha) || 70)));
  settings.accent = /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : 'auto';
  settings.tint = Math.max(0, Math.min(80, Math.round(Number(s.tint) || 0)));
  settings.glassClear = Math.max(0, Math.min(90, Math.round(Number(s.glassClear) || 0)));
  settings.iconColor = /^#[0-9a-f]{6}$/i.test(s.iconColor) ? s.iconColor : 'auto';
  settings.tileAlpha = Math.max(0, Math.min(80, Math.round(Number(s.tileAlpha) || 0)));
  settings.anim = ANIMS.includes(s.anim) ? s.anim : 'none';
  settings.season = SEASON_OPTS.includes(s.season) ? s.season : 'auto';
  settings.showStats = !!s.showStats;
  settings.showSeconds = !!s.showSeconds;
  settings.tools = Array.isArray(s.tools) ? ALL_TOOLS.filter((t) => s.tools.includes(t)) : ALL_TOOLS.slice();
  if (typeof s.autoStart === 'boolean' && s.autoStart !== isAutoStart()) setAutoStart(s.autoStart);
  const city = String(s.city || '').trim();
  if (city !== settings.city) {
    if (!city) {
      Object.assign(settings, { city: '', cityLabel: '', lat: null, lon: null });
    } else {
      try {
        const g = await geocode(city);
        Object.assign(settings, { city, cityLabel: g.label, lat: g.lat, lon: g.lon });
      } catch (e) {
        return { ok: false, field: 'city', error: e.message };
      }
    }
  }
  settings.icsUrls = (Array.isArray(s.icsUrls) ? s.icsUrls : []).map((u) => String(u).trim()).filter((u) => /^(https?|webcal):\/\//i.test(u));
  settings.reminderMin = Math.max(0, Math.min(120, Number(s.reminderMin) || 0));
  settings.hideOn = s.hideOn === 'fullscreen' ? 'fullscreen' : 'maximized';
  settings.userName = String(s.userName || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const key = String(s.itadKey || '').trim();
  if (key !== settings.itadKey && (key === '' || /^[0-9a-f]{40}$/i.test(key))) { settings.itadKey = key; gamesCache = null; }
  saveSettings(true); // kullanıcı Kaydet'e bastı: bozuk dosya olsa da yaz
  previewAppearance = null; previewClear = null;
  send('config', configPayload());
  updateGlass();
  updatePresence(true);
  await refreshWeather();
  const cal = await refreshCalendar();
  result.cityLabel = settings.cityLabel;
  result.eventCount = cal.events.length;
  result.calendarErrors = cal.errors || [];
  return result;
});

// ---------- Yerel bildirim API'si ----------
// POST http://127.0.0.1:47800/notify  {"title":"...","body":"...","icon":"info|music|timer|bolt|wifi|bell|calendar"}
// GET  http://127.0.0.1:47800/notify?title=...&body=...
function startApi() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${API_PORT}`);
    // Yalnızca ADA_DEBUG açıkken: pencere durumu deneyleri
    if (process.env.ADA_DEBUG && url.pathname === '/debug') {
      const a = url.searchParams.get('a');
      const steps = {
        focus: () => win.focus(),
        blur: () => win.blur(),
        focusable: () => { win.setFocusable(true); win.setFocusable(false); },
        webfocus: () => win.webContents.focus(),
        showinactive: () => win.showInactive(),
        settop: () => { win.setAlwaysOnTop(false); win.setAlwaysOnTop(true, 'screen-saver'); },
        reload: () => win.webContents.reload(),
      };
      if (steps[a]) steps[a]();
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ a, focusable: win.isFocusable(), focused: win.isFocused(), visible: win.isVisible(), focusedWin: BrowserWindow.getFocusedWindow()?.getTitle() || null }));
      return;
    }
    if (url.pathname !== '/notify') {
      res.writeHead(404).end('not found');
      return;
    }
    const finish = (data) => {
      send('notify', {
        title: String(data.title || 'Bildirim').slice(0, 120),
        body: String(data.body || '').slice(0, 300),
        icon: String(data.icon || 'bell'),
        duration: Math.max(1000, Math.min(15000, Number(data.duration) || 4500)),
      });
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"ok":true}');
    };
    if (req.method === 'GET') {
      finish(Object.fromEntries(url.searchParams));
    } else if (req.method === 'POST') {
      let body = '';
      req.on('data', (c) => {
        body += c;
        if (body.length > 10000) req.destroy();
      });
      req.on('end', () => {
        try {
          finish(JSON.parse(body || '{}'));
        } catch {
          res.writeHead(400).end('invalid json');
        }
      });
    } else {
      res.writeHead(405).end();
    }
  });
  server.on('error', (e) => console.warn('[api]', e.message));
  server.listen(API_PORT, '127.0.0.1');
}

// ---------- Tepsi simgesi ----------
function makeTrayIcon() {
  // 32x32 BGRA: şeffaf zemin üzerinde beyaz hap (ada) şekli
  const S = 32;
  const buf = Buffer.alloc(S * S * 4);
  const cx1 = 10, cx2 = 22, cy = 16, r = 7;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const nx = Math.max(cx1, Math.min(cx2, x + 0.5));
      const d = Math.hypot(x + 0.5 - nx, y + 0.5 - cy);
      const a = Math.max(0, Math.min(1, r + 0.5 - d));
      const i = (y * S + x) * 4;
      buf[i] = buf[i + 1] = buf[i + 2] = 255;
      buf[i + 3] = Math.round(a * 255);
    }
  }
  return nativeImage.createFromBitmap(buf, { width: S, height: S });
}

// Otomatik başlatma: Başlangıç klasörüne kısayol.
// (Run kayıt defteri girdisi bazı sistemlerde açılışta çalışmadı ve Görev Yöneticisi'nde görünmedi;
// Başlangıç klasöründeki kısayolu Windows her zaman çalıştırır ve listede gösterir.)
const STARTUP_LNK = () => path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'Dinamik Ada.lnk');

function isAutoStart() {
  return fs.existsSync(STARTUP_LNK());
}

function setAutoStart(on) {
  const lnk = STARTUP_LNK();
  // Eski yöntemle eklenmiş Run girdisini temizle (çift başlatmayı önlemek için)
  app.setLoginItemSettings({ openAtLogin: false });
  if (!on) {
    try { fs.unlinkSync(lnk); } catch {}
    return;
  }
  const opts = app.isPackaged
    ? { target: process.execPath, cwd: path.dirname(process.execPath) }
    : { target: process.execPath, args: `"${app.getAppPath()}"`, cwd: app.getAppPath() };
  shell.writeShortcutLink(lnk, 'create', {
    ...opts,
    description: 'Dinamik Ada',
    icon: process.execPath,
    iconIndex: 0,
    appUserModelId: 'com.dinamikada.app',
  });
}

// İkinci kez açılmaya çalışılırsa (ör. kısayola tekrar tıklama) ayarları göster
app.on('second-instance', () => {
  userHidden = false;
  updatePresence(true);
  openSettings();
});

function buildTray() {
  tray = new Tray(makeTrayIcon());
  tray.setToolTip('Dinamik Ada');
  const refresh = () => {
    const startup = isAutoStart();
    tray.setContextMenu(
      Menu.buildFromTemplate([
        {
          label: 'Adayı göster',
          type: 'checkbox',
          checked: !userHidden,
          click: (i) => {
            userHidden = !i.checked;
            updatePresence(true);
          },
        },
        { label: 'Ayarlar…', click: openSettings },
        { label: 'Adayı yenile', click: () => { lastReload = 0; reloadIsland('tepsiden'); } },
        {
          label: 'Windows ile başlat',
          type: 'checkbox',
          checked: startup,
          click: (i) => setAutoStart(i.checked),
        },
        { type: 'separator' },
        {
          label: 'Test bildirimi',
          click: () => send('notify', { title: 'Merhaba 👋', body: 'Dinamik Ada çalışıyor.', icon: 'bell', duration: 4000 }),
        },
        { label: '5 dk zamanlayıcı', click: () => send('timer', 5) },
        { label: 'Karşılamayı göster', click: () => send('welcome', { name: displayName() }) },
        { type: 'separator' },
        { label: 'Çıkış', click: () => app.quit() },
      ])
    );
  };
  refresh();
  tray.on('right-click', refresh);
  tray.on('click', () => {
    userHidden = !userHidden;
    updatePresence(true);
    refresh();
  });
}

app.whenReady().then(() => {
  loadSettings();
  createWindow();
  startHelper();
  startApi();
  buildTray();
  const weatherReady = refreshWeather();
  const calendarReady = refreshCalendar();
  if (os.uptime() < 600) welcome(weatherReady, calendarReady);
  setInterval(refreshWeather, 15 * 60e3);
  setInterval(refreshCalendar, 10 * 60e3);
  setInterval(sampleStats, 2000);
  (function pollLoop() { setTimeout(pollLoop, pointerPoll() ? 40 : 120); })(); // fare yakındaysa 25/sn, uzaktaysa ~8/sn
  setInterval(watchdog, 10000);
  // Boştayken (fare adada değilken) tüm süreçlerin çalışma kümesini boşalt
  setInterval(() => {
    if (interactive) return;
    helperCommand('trim ' + app.getAppMetrics().map((m) => m.pid).join(' '));
  }, 60000);
  app.on('child-process-gone', (_e, d) => log('alt süreç bitti', d.type, d.reason, d.exitCode));
  setInterval(pollClipboard, 1200);
  setInterval(() => sendWallpaper(false), 30000); // duvar kâğıdı değişti mi?
  Promise.resolve().then(() => clipboard.readText()).then((t) => (lastClip = String(t || ''))).catch(() => {});
  const onDisplays = (e) => {
    log('ekran ayarı değişti', typeof e === 'string' ? e : '');
    currentDisplayId = null; // konumu yeniden hesapla
    checkWallpapersSoon();
    updatePresence(true);
    resyncWindow('ekran ayarı');
  };
  // Uykudan uyanma / kilit açma: durum bozulmuş olabilir
  powerMonitor.on('resume', () => { log('uyandı'); onDisplays('resume'); });
  powerMonitor.on('unlock-screen', () => { log('kilit açıldı'); resyncWindow('kilit açıldı'); });
  log('başladı', `sürüm ${app.getVersion()}`);
  screen.on('display-metrics-changed', onDisplays);
  screen.on('display-added', onDisplays);
  screen.on('display-removed', onDisplays);
  // İlk açılışta ayar yoksa ayar penceresini göster
  if (settings.lat == null && !(settings.icsUrls || []).length && !fs.existsSync(SETTINGS_FILE())) openSettings();
});

app.on('before-quit', () => {
  quitting = true;
  if (helper) {
    try {
      helper.stdin.end();
    } catch {}
    setTimeout(() => helper && helper.kill(), 500);
  }
});

// Ayarlar penceresi kapanınca uygulama kapanmasın
app.on('window-all-closed', () => {});
