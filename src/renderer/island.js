// Dinamik Ada — arayüz mantığı
'use strict';

const $ = (id) => document.getElementById(id);

// ---------- Simgeler ----------
const P = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const ICON = {
  play: P('M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z'),
  pause: P('M7 5h3.5v14H7zM13.5 5H17v14h-3.5z'),
  next: P('M4 6.2v11.6a.8.8 0 0 0 1.2.7L13 13.6v4.2a.8.8 0 0 0 1.2.7l8.4-5.8a.8.8 0 0 0 0-1.4l-8.4-5.8a.8.8 0 0 0-1.2.7v4.2L5.2 5.5a.8.8 0 0 0-1.2.7z'),
  prev: P('M20 6.2v11.6a.8.8 0 0 1-1.2.7L11 13.6v4.2a.8.8 0 0 1-1.2.7l-8.4-5.8a.8.8 0 0 1 0-1.4l8.4-5.8a.8.8 0 0 1 1.2.7v4.2l7.8-4.7a.8.8 0 0 1 1.2.7z'),
  timer: P('M9 1h6v2H9zm10.03 6.39 1.42-1.42-1.41-1.41-1.42 1.42A8.96 8.96 0 0 0 12 4a9 9 0 1 0 9 9 8.96 8.96 0 0 0-1.97-5.61zM13 14h-2V8h2z'),
  reset: P('M18.3 5.7a1 1 0 0 0-1.4 0L12 10.6 7.1 5.7a1 1 0 1 0-1.4 1.4l4.9 4.9-4.9 4.9a1 1 0 1 0 1.4 1.4l4.9-4.9 4.9 4.9a1 1 0 0 0 1.4-1.4L13.4 12l4.9-4.9a1 1 0 0 0 0-1.4z'),
  vol: P('M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.47 4.47 0 0 0 2.5-4zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z'),
  volLow: P('M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.47 4.47 0 0 0 2.5-4z'),
  mute: P('M16.5 12A4.5 4.5 0 0 0 14 8v2.18l2.45 2.45c.03-.2.05-.41.05-.63zM19 12c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12a9 9 0 0 0-7-8.77v2.06A7 7 0 0 1 19 12zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a9 9 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z'),
  wifi: P('M12 18.5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5zM2.1 8.9l1.6 1.6a11.8 11.8 0 0 1 16.6 0l1.6-1.6a14 14 0 0 0-19.8 0zm3.6 3.6 1.6 1.6a6.7 6.7 0 0 1 9.4 0l1.6-1.6a9 9 0 0 0-12.6 0z'),
  wifiOff: P('M2.3 3.7 3.7 2.3l18 18-1.4 1.4-6.2-6.2a3.9 3.9 0 0 0-4.5.6L8 14.5a6.7 6.7 0 0 1 3.3-1.8L8.6 10A9.3 9.3 0 0 0 5.7 12.5L4.1 11a11.6 11.6 0 0 1 2.8-2.7L5.1 6.5c-1.1.6-2.1 1.4-3 2.4L.5 7.3a14 14 0 0 1 3.1-2.5zM12 18.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zm0-14.5a14 14 0 0 1 11.5 3.3l-1.6 1.6A11.8 11.8 0 0 0 11 6.3z'),
  bolt: P('M11 21h-1l1-7H7.5c-.88 0-.33-.75-.31-.78C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51C12.96 17.5 11 21 11 21z'),
  bell: P('M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6V11c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z'),
  music: P('M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z'),
  calendar: P('M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7zM5 9h14v11H5V9zm2 2v3h3v-3H7z'),
  info: P('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z'),
  back: P('M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z'),
  screenshot: P('M4 4h5V2H4a2 2 0 0 0-2 2v5h2V4zm16-2h-5v2h5v5h2V4a2 2 0 0 0-2-2zM4 15H2v5a2 2 0 0 0 2 2h5v-2H4v-5zm16 5h-5v2h5a2 2 0 0 0 2-2v-5h-2v5zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'),
  color: P('M20.7 5.6 18.4 3.3a1 1 0 0 0-1.4 0l-3.1 3.1-1.9-1.9-1.4 1.4 1.4 1.4L3 16.3V21h4.7l9-9 1.4 1.4 1.4-1.4-1.9-1.9 3.1-3.1a1 1 0 0 0 0-1.4zM6.9 19H5v-1.9l8-8 1.9 1.9-8 8z'),
  clipboard: P('M19 3h-4.2A3 3 0 0 0 12 1a3 3 0 0 0-2.8 2H5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm7 17H5V5h2v3h10V5h2v15zM7 11h10v2H7zm0 4h7v2H7z'),
  awake: P('M18.5 3H6a2 2 0 0 0-2 2v8a6 6 0 0 0 6 6h4a6 6 0 0 0 6-6v-1h.5A2.5 2.5 0 0 0 23 9.5v-4A2.5 2.5 0 0 0 20.5 3h-2zM18 13a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V5h12v8zm3-3.5a.5.5 0 0 1-.5.5H20V5h.5a.5.5 0 0 1 .5.5v4zM2 21h18v2H2z'),
  calc: P('M17 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm0 18H7V4h10v16zM8 5h8v4H8zm0 6h2v2H8zm3 0h2v2h-2zm3 0h2v2h-2zm-6 3h2v2H8zm3 0h2v2h-2zm3 0h2v5h-2zm-6 3h2v2H8zm3 0h2v2h-2z'),
  notes: P('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 12h8v2H8zm0 4h8v2H8zm0-8h3v2H8z'),
  speaker: P('M17 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-5 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 16a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'),
  mic: P('M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5.3-3a5.3 5.3 0 0 1-10.6 0H5a7 7 0 0 0 6 6.9V21h2v-3.1a7 7 0 0 0 6-6.9h-1.7z'),
  micOff: P('M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23A6.9 6.9 0 0 0 19 11zm-4.02.17L9 5.18V5a3 3 0 0 1 6 0v6l-.02.17zM4.27 3 3 4.27l6.01 6.01V11a3 3 0 0 0 3 3c.23 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52a5.3 5.3 0 0 1-5.3-5.1H5a7 7 0 0 0 6 6.9V21h2v-3.1a6.9 6.9 0 0 0 2.54-.9L19.73 21 21 19.73 4.27 3z'),
  power: P('M13 3h-2v10h2V3zm4.83 2.17-1.42 1.42A6.92 6.92 0 0 1 19 12a7 7 0 1 1-11.42-5.42L6.17 5.17A8.93 8.93 0 0 0 3 12a9 9 0 0 0 18 0c0-2.74-1.23-5.18-3.17-6.83z'),
  ocr: P('M4 4h5V2H4a2 2 0 0 0-2 2v5h2V4zm16-2h-5v2h5v5h2V4a2 2 0 0 0-2-2zM4 15H2v5a2 2 0 0 0 2 2h5v-2H4v-5zm16 5h-5v2h5a2 2 0 0 0 2-2v-5h-2v5zM7 7h10v2.5h-2V9h-2v6h1.5v2h-5v-2H11V9H9v.5H7z'),
  bt: P('M17.7 7.7 12 2h-1v7.6L6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l4.6-4.6V22h1l5.7-5.7-4.3-4.3 4.3-4.3zM13 5.8l1.9 1.9L13 9.6V5.8zm1.9 10.5L13 18.2v-3.8l1.9 1.9z'),
  btOff: P('M13 5.8l1.9 1.9-1.6 1.6 1.4 1.4 3-3L12 2h-1v5l2 2V5.8zM5.4 4 4 5.4l6.6 6.6L5 17.6 6.4 19l4.6-4.6V22h1l4.3-4.3 2.3 2.3 1.4-1.4L5.4 4zm7.6 14.2v-3.8l1.9 1.9L13 18.2z'),
  ram: P('M4 7h16a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-1v2h-2v-2h-2v2h-2v-2h-2v2H9v-2H7v2H5v-2H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm1 2v6h14V9H5zm2 1h2v4H7zm4 0h2v4h-2zm4 0h2v4h-2z'),
  mouse: P('M13 1.07V9h7c0-4.08-3.05-7.44-7-7.93zM4 15c0 4.42 3.58 8 8 8s8-3.58 8-8v-4H4v4zm7-13.93C7.05 1.56 4 4.92 4 9h7V1.07z'),
  headset: P('M12 1a9 9 0 0 0-9 9v7a3 3 0 0 0 3 3h3v-8H5v-2a7 7 0 0 1 14 0v2h-4v8h3a3 3 0 0 0 3-3v-7a9 9 0 0 0-9-9z'),
  gamepad: P('M7.5 6h9a5.5 5.5 0 0 1 5.4 6.5l-.9 4.9a2.4 2.4 0 0 1-4.2 1.1L14.6 16H9.4l-2.2 2.5a2.4 2.4 0 0 1-4.2-1.1l-.9-4.9A5.5 5.5 0 0 1 7.5 6zM7 9v2H5v2h2v2h2v-2h2v-2H9V9H7zm8.5 1a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zm2.5 2.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z'),
  keyboard: P('M20 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zM5 11h2v2H5v-2zm0-3h2v2H5V8zm11 8H8v-2h8v2zm0-3h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z'),
  lock: P('M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zm-7-2a2 2 0 1 1 4 0v2h-4V7z'),
  check: P('M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z'),
  gift: P('M20 7h-2.18A3 3 0 0 0 12 3.4 3 3 0 0 0 6.18 7H4a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8h1a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1zM15 5a1 1 0 1 1 0 2h-2V6a1 1 0 0 1 2-1zM9 5a1 1 0 0 1 2 1v1H9a1 1 0 1 1 0-2zm2 15H7v-8h4zm0-10H5V9h6zm6 10h-4v-8h4zm2-10h-6V9h6z'),
  apps: P('M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 10h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 16h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4z'),
  gear: P('M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6a.5.5 0 0 0 .1-.6l-2-3.5a.5.5 0 0 0-.6-.2l-2.5 1a7.3 7.3 0 0 0-1.7-1L14.4 2.4a.5.5 0 0 0-.5-.4h-4a.5.5 0 0 0-.5.4L9 5.1a7.3 7.3 0 0 0-1.7 1l-2.5-1a.5.5 0 0 0-.6.2l-2 3.5a.5.5 0 0 0 .1.6L4.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6a.5.5 0 0 0-.1.6l2 3.5c.1.2.4.3.6.2l2.5-1c.5.4 1.1.7 1.7 1l.4 2.7c0 .2.3.4.5.4h4c.2 0 .5-.2.5-.4l.4-2.7c.6-.3 1.2-.6 1.7-1l2.5 1c.2.1.5 0 .6-.2l2-3.5a.5.5 0 0 0-.1-.6L19.4 13zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z'),
};
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = ICON[el.dataset.icon] || ''));
document.querySelectorAll('[data-back]').forEach((el) => { el.innerHTML = ICON.back; el.title = 'Geri'; el.onclick = () => showPage('home'); });

const battSvg = (level, charging) => {
  const w = Math.max(1.5, 13 * level);
  const col = charging ? '#30d158' : level <= 0.2 ? '#ff453a' : 'currentColor';
  return `<svg viewBox="0 0 24 24"><rect x="2.5" y="7.5" width="17" height="9" rx="2.5" fill="none" stroke="currentColor" stroke-opacity=".5"/><rect x="21" y="10.5" width="1.5" height="3" rx=".75" fill="currentColor" fill-opacity=".5"/><rect x="4.5" y="9.5" width="${w}" height="5" rx="1.2" fill="${col}"/></svg>`;
};

// ---------- Köprü (Electron dışında demo modu) ----------
const bridge = window.ada || makeDemoBridge();
window.bridge = bridge;

// ---------- Durum ----------
const S = {
  media: null, receivedAt: 0, art: null, artKey: null,
  hovered: false, pinned: false, page: 'home',
  notif: null, queue: [], hud: null,
  volume: null, muted: false, draggingVol: false,
  battery: null, online: navigator.onLine,
  timer: { total: 0, endAt: 0, remaining: 0, running: false },
  visible: true, weather: null, calendar: null, fired: new Set(),
  stats: null, clips: [], outputs: [], mic: null, power: null, radios: null, btdevs: [],
  apps: null, tasks: null, log: [],
  cfg: { reminderMin: 10, appearance: 'glass', idleAlpha: 45, hoverAlpha: 70, accent: 'auto', tint: 30, grad1: '#5e5ce6', grad2: '#bf5af2', customTools: [], showStats: true, tools: ['timer', 'calendar', 'screenshot', 'color', 'clipboard', 'awake', 'calc', 'notes'], awake: false, pinnedApps: [], userName: '' },
  geo: { dx: 0, dy: 0, dw: 1920, dh: 1080 },
  wallAccent: null,
};

const SIZES = {
  idle: [0, 32, 16],       // genişlik içerikten ölçülür
  compact: [400, 36, 18],
  ctimer: [200, 36, 18],
  hud: [290, 36, 18],
  notif: [380, 76, 30],
  expanded: [0, 0, 34],    // sayfaya göre
};
const VIEW_IDS = { idle: 'v-idle', compact: 'v-compact', ctimer: 'v-ctimer', hud: 'v-hud', notif: 'v-notif', expanded: 'v-expanded' };

const island = $('island');
const bubble = $('bubble');

// ---------- Yardımcılar ----------
const pad = (n) => String(n).padStart(2, '0');
const fmtClock = (sec) => {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};
const fmtTimer = (ms) => {
  const sec = Math.ceil(ms / 1000);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};
const prettyApp = (id = '') => {
  const n = id.split('!').pop().replace(/\.exe$/i, '');
  const map = { msedge: 'Microsoft Edge', chrome: 'Chrome', spotify: 'Spotify', firefox: 'Firefox', vlc: 'VLC', 'microsoft.zunemusic_8wekyb3d8bbwe': 'Medya Oynatıcı' };
  return map[n.toLowerCase()] || n.replace(/^(\w+\.)+/, '').replace(/_\w+$/, '') || 'Medya';
};
const fmtBytes = (b) => {
  if (b == null) return '–';
  if (b < 1024) return `${Math.round(b)} B/s`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(b < 10240 ? 1 : 0)} KB/s`;
  return `${(b / 1048576).toFixed(1)} MB/s`;
};
const fmtGB = (b) => (b / 1073741824).toFixed(1).replace('.', ',');

const isPlaying = () => S.media && S.media.active && S.media.status === 'Playing';
const timerActive = () => S.timer.total > 0;
const timerLeft = () => (S.timer.running ? Math.max(0, S.timer.endAt - Date.now()) : S.timer.remaining);

function mediaPosition() {
  const m = S.media;
  if (!m || !m.duration) return 0;
  let pos = m.position;
  if (m.status === 'Playing') {
    const since = m.updatedAt > 0 ? Date.now() - m.updatedAt : Date.now() - S.receivedAt;
    pos += Math.max(0, since) / 1000;
  }
  return Math.min(pos, m.duration);
}

// ---------- Durum makinesi ----------
function computeState() {
  if (S.notif) return 'notif';
  if (S.hovered || S.pinned) return 'expanded';
  if (S.hud && S.hud.until > Date.now()) return 'hud';
  if (isPlaying()) return 'compact';
  if (timerActive()) return 'ctimer';
  return 'idle';
}

// Dalga çubukları JS ile 4 kare/sn: CSS animasyonu 60 kare/sn saydam pencereyi baştan çizdiriyordu (~%17 CPU)
let barsTimer = 0;
function syncBars(on) {
  if (on === !!barsTimer) return;
  if (!on) { clearInterval(barsTimer); barsTimer = 0; return; }
  barsTimer = setInterval(() => {
    for (const box of document.querySelectorAll('.bars:not(.paused)')) {
      if (!box.offsetParent) continue;
      for (const i of box.children) i.style.transform = `scaleY(${(0.25 + Math.random() * 0.75).toFixed(2)})`;
    }
  }, 250);
}
let current = null;
let pageLock = null; // {w,h}: alt sekme açılırken adanın boyutu
function render() {
  const st = computeState();
  // Görünümü ölçmeden önce aç: gizli görünümün genişliği 0 ölçülür (ada/cam/tıklama alanı dar kalırdı)
  if (st !== current) {
    for (const [k, id] of Object.entries(VIEW_IDS)) $(id).classList.toggle('active', k === st);
    current = st;
  }
  let [w, h, r] = SIZES[st];
  if (st === 'idle') w = Math.max(160, $('v-idle').offsetWidth);
  const hero = st === 'notif' && !!S.notif.big;
  $('v-notif').classList.toggle('hero', hero);
  if (hero) { // karşılama: ekran genişliğine göre büyür (1920 → 1x, 2560 → 1.33x, en çok 1.5x)
    const k = Math.min(1.5, Math.max(1, screen.width / 1920));
    $('v-notif').style.setProperty('--k', k);
    w = Math.round(470 * k); h = Math.round(100 * k); r = Math.round(40 * k);
  }
  if (st === 'expanded') {
    const pg = $('p-' + S.page);
    const lock = S.page !== 'home' && pageLock;
    const pw = +pg.dataset.w;
    pg.style.width = pw + 'px';
    pg.style.zoom = 1;
    // Büyük adada küçük sekme orantılı büyüsün (en çok 1,5x); ada sekmeden küçükse büyütme yok
    const z = lock ? Math.min(1.5, Math.max(1, Math.min(lock.w / pw, lock.h / pg.offsetHeight))) : 1;
    pg.style.zoom = z;
    w = Math.max(Math.round(pw * z), lock ? lock.w : 0);
    $('v-expanded').style.width = w + 'px';
    h = Math.max(Math.round(pg.offsetHeight * z), lock ? lock.h : 0); // offsetHeight animasyon dönüşümünden etkilenmez
  }

  const showBubble = st === 'compact' && timerActive();
  const gap = 8, bw = 36;
  const shift = showBubble ? -(bw + gap) / 2 : 0;

  island.style.width = w + 'px';
  island.style.height = h + 'px';
  island.style.borderRadius = r + 'px';
  island.style.transform = `translateX(calc(-50% + ${shift}px))`;
  island.classList.toggle('big', st === 'expanded' || st === 'notif');
  syncFx(st, h);
  syncBars(S.visible && isPlaying() && (st === 'compact' || (st === 'expanded' && S.page === 'home')));

  bubble.classList.toggle('show', showBubble);
  bubble.style.left = `calc(50% + ${shift + w / 2 + gap}px)`;

  followGlass();
}

// ---------- Görünüm ----------
// Gerçek cam (akrilik) ana süreçte ayrı bir pencereyle çizilir; burada yalnızca tıklama alanını
// ve dolayısıyla cam penceresinin boyutunu boyut animasyonu süresince her karede bildiriyoruz.
let followUntil = 0, followRaf = 0;
function followGlass() {
  followUntil = performance.now() + 700;
  if (followRaf) return;
  const step = () => {
    sendHits();
    followRaf = performance.now() < followUntil ? requestAnimationFrame(step) : 0;
  };
  followRaf = requestAnimationFrame(step);
}
function onGeometry(g) { S.geo = g; followGlass(); }
// Duvar kâğıdı yalnızca otomatik vurgu rengi için kullanılır
function onWallpaper(dataUrl) {
  if (!dataUrl) { S.wallAccent = null; applyLook(); return; }
  const img = new Image();
  img.onload = () => { S.wallAccent = vividColor(img); applyLook(); };
  img.src = dataUrl;
}
function applyLook() {
  const c = S.cfg;
  const root = document.documentElement.style;
  root.setProperty('--idle-alpha', (c.idleAlpha / 100).toFixed(2));
  root.setProperty('--hover-alpha', (c.hoverAlpha / 100).toFixed(2));
  root.setProperty('--tint', ((c.tint ?? 30) / 100).toFixed(2));
  document.body.classList.toggle('real-glass', c.appearance === 'glass');
  for (const st of ['gradient', 'fade']) document.body.classList.toggle('style-' + st, c.appearance === st);
  document.body.classList.toggle('shape-notch', c.shape === 'notch');
  root.setProperty('--g1', c.grad1 || '#5e5ce6');
  root.setProperty('--g2', c.grad2 || '#bf5af2');
  // Otomatik vurgu: gradyan temasında gradyanın ilk rengi, değilse duvar kâğıdından
  const ui = c.accent !== 'auto' ? c.accent : c.appearance === 'gradient' ? (c.grad1 || '#5e5ce6') : S.wallAccent ? `rgb(${S.wallAccent.join(',')})` : '#0a84ff';
  root.setProperty('--ui', ui);
  root.setProperty('--icon', c.iconColor && c.iconColor !== 'auto' ? c.iconColor : 'var(--ui-soft)');
  root.setProperty('--back', ((c.tileAlpha || 0) / 100).toFixed(2));
  document.body.classList.toggle('backed', (c.tileAlpha || 0) > 0);
  for (const a of ['flow', 'shimmer', 'pulse']) document.body.classList.toggle('anim-' + a, c.anim === a);
  render();
}

// Görseldeki en canlı renk (duvar kâğıdı / kapak) — çok koyu veya renksizse null
function vividColor(img, size = 32) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, size, size);
  const d = x.getImageData(0, 0, size, size).data;
  let r = 0, g = 0, b = 0, n = 0, best = null, bestScore = -1;
  for (let i = 0; i < d.length; i += 4) {
    const R = d[i], G = d[i + 1], B = d[i + 2];
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    const sat = mx ? (mx - mn) / mx : 0;
    const score = sat * 0.7 + (mx / 255) * 0.3;
    if (mx > 60 && sat > 0.35) { r += R; g += G; b += B; n++; }
    if (score > bestScore) { bestScore = score; best = [R, G, B]; }
  }
  let rgb = n > size * size * 0.02 ? [r / n, g / n, b / n] : bestScore > 0.45 ? best : null;
  if (!rgb) return null;
  const mx = Math.max(...rgb);
  if (mx < 170) rgb = rgb.map((v) => v * (170 / Math.max(mx, 1)));
  return rgb.map((v) => Math.round(Math.min(255, v)));
}

// ---------- Fare etkileşimi ----------
let hoverTimer = null;
function setHover(on) {
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => {
    if (S.hovered === on) return;
    S.hovered = on;
    if (on) updateExpanded();
    else if (!S.pinned) showPage('home', true);
    render();
  }, on ? 140 : 420);
}
// Fare algılama: Electron'da ana süreç imleci yoklar ve "pointer" olayı gönderir
// (Alt+Tab sonrası bile güvenilir). Tarayıcı demosunda fare hareketleri kullanılır.
let pointerInside = false;
function onPointer(inside) {
  if (inside === pointerInside) return;
  pointerInside = inside;
  document.body.classList.toggle('hot', inside || S.pinned);
  setHover(inside);
}
// Adanın ve kabarcığın pencere içindeki dikdörtgenleri (ana süreç bunlara göre tıklamayı açar)
let lastHits = '';
function sendHits() {
  if (!bridge.setHitRects) return;
  const rects = [island, bubble]
    .filter((el) => el === island || el.classList.contains('show'))
    .map((el) => {
      const b = el.getBoundingClientRect(), cs = getComputedStyle(el);
      // Köşe yarıçapı ve çentik (üst köşeler düz) bilgisi cam penceresinin kırpması için
      const r = Math.min(parseFloat(cs.borderBottomLeftRadius) || 0, b.height / 2, b.width / 2);
      return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(r), n: (parseFloat(cs.borderTopLeftRadius) || 0) < 1 ? 1 : 0 };
    });
  const key = JSON.stringify(rects);
  if (key !== lastHits) { lastHits = key; bridge.setHitRects(rects); }
}
// Ana süreç pencere durumunu sıfırladığında tıklama alanlarını yeniden gönder
bridge.onResync && bridge.onResync(() => { lastHits = ''; sendHits(); render(); });
// Takılma bekçisi için düzenli sinyal (5 sn)
if (bridge.alive) { bridge.alive(); setInterval(() => { bridge.alive(); sendHits(); }, 5000); }
if (bridge.onPointer) {
  bridge.onPointer(onPointer);
} else {
  document.addEventListener('mousemove', (e) => {
    onPointer([island, bubble].some((el) => {
      if (el === bubble && !el.classList.contains('show')) return false;
      const b = el.getBoundingClientRect();
      return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
    }));
  });
  document.addEventListener('mouseleave', () => onPointer(false));
}
island.addEventListener('click', (e) => {
  if (current === 'notif') { dismissNotif(); e.stopPropagation(); }
});
bubble.addEventListener('click', () => { S.hovered = true; showPage('timer'); });

// ---------- Sayfalar ----------
const INPUT_PAGES = { calc: 'calc-pad', notes: 'notes-in', apps: 'app-search' };
function showPage(name, silent = false) {
  const prev = S.page;
  S.page = name;
  document.querySelectorAll('#v-expanded .page').forEach((p) => p.classList.toggle('on', p.id === 'p-' + name));
  // Ana sayfadan açılan sekme, ada o anki boyutundan küçülmesin: fare tıkladığı yerde adanın üstünde kalır
  if (name === 'home') pageLock = null;
  else if (prev === 'home' && current === 'expanded') pageLock = { w: parseFloat(island.style.width) || 0, h: parseFloat(island.style.height) || 0 };
  // Metin girilen sayfalarda pencereye odak ver ve ada kapanmasın
  if (INPUT_PAGES[name]) {
    S.pinned = true;
    bridge.tool('focus', true);
    setTimeout(() => $(INPUT_PAGES[name]).focus(), 60);
  } else if (INPUT_PAGES[prev] || (prev === 'wifi' && S.pinned)) {
    S.pinned = false;
    bridge.tool('focus', false);
  }
  if (name === 'calendar') { calCursor = startOfMonth(new Date()); calSel = startOfDay(new Date()); renderCalendar(); }
  if (name === 'clipboard') renderClips();
  if (name === 'timer') timerUI();
  if (name === 'notes') loadNotes();
  if (name === 'audio') renderOutputs();
  if (name === 'power') powerUI();
  if (name === 'apps') { $('app-search').value = ''; renderApps(); bridge.tool('apps'); }
  if (name === 'notifs') renderNotifs();
  if (name === 'games') { renderGames(); bridge.tool('games'); }
  if (name === 'wifi') { $('wifi-pw').hidden = true; renderWifi(); if (S.radios && S.radios.wifi === 'on') { S.wifiBusy = 'scan'; bridge.tool('wifiscan'); } }
  if (name === 'bt') { renderBt(); if (S.radios && S.radios.bt === 'on') bridge.tool('btdevs'); }
  document.body.classList.toggle('hot', pointerInside || S.pinned);
  if (!silent) render();
}
bridge.onBlur && bridge.onBlur(() => {
  // Başka yere tıklandı: odağı bırak ve kapan
  S.pinned = false;
  S.hovered = pointerInside;
  showPage('home', true);
  document.body.classList.toggle('hot', pointerInside);
  render();
});
// Ayarlar açılınca ada küçülsün; fare yeniden gelene kadar genişlemesin
bridge.onCollapse && bridge.onCollapse(() => {
  clearTimeout(hoverTimer);
  S.pinned = false;
  S.hovered = false;
  // pointerInside olduğu gibi kalır: fare ayrılıp yeniden gelene kadar tekrar genişlemez
  showPage('home', true);
  render();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    S.pinned = false;
    bridge.tool('focus', false);
    S.hovered = pointerInside;
    showPage('home');
  }
});

// ---------- Araç kutucukları ----------
const TOOLS = {
  apps: { label: 'Uygulama', icon: 'apps', title: 'Uygulamalar (ara, sabitle, aç)', run: () => showPage('apps') },
  games: { label: 'Oyunlar', icon: 'gift', title: 'Bedava oyunlar (Epic, Steam, GOG)', run: () => showPage('games') },
  notifs: { label: 'Bildirim', icon: 'bell', title: 'Bildirim geçmişi', run: () => showPage('notifs') },
  timer: { label: 'Sayaç', icon: 'timer', title: 'Zamanlayıcı', run: () => showPage('timer') },
  calendar: { label: 'Takvim', icon: 'calendar', title: 'Takvim', run: () => showPage('calendar') },
  screenshot: { label: 'Ekran', icon: 'screenshot', title: 'Ekran görüntüsü (Windows Ekran Alıntısı)', run: () => { S.hovered = false; render(); bridge.tool('screenshot'); } },
  color: { label: 'Renk', icon: 'color', title: 'Ekrandan renk seç', run: () => { S.hovered = false; render(); bridge.tool('color'); } },
  clipboard: { label: 'Pano', icon: 'clipboard', title: 'Pano geçmişi', run: () => showPage('clipboard') },
  awake: { label: 'Uyanık', icon: 'awake', title: 'Ekranı uyanık tut (aç/kapat)', run: () => bridge.tool('awake') },
  calc: { label: 'Hesap', icon: 'calc', title: 'Hesap makinesi', run: () => showPage('calc') },
  notes: { label: 'Not', icon: 'notes', title: 'Notlar', run: () => showPage('notes') },
  mic: { label: 'Mikrofon', icon: 'mic', title: 'Mikrofonu sustur / aç (tüm uygulamalar)', run: () => bridge.tool('mic') },
  ocr: { label: 'Metin', icon: 'ocr', title: 'Ekrandan metin kopyala (alan seç)', run: () => { S.hovered = false; render(); bridge.tool('ocr'); } },
  ram: { label: 'RAM', icon: 'ram', title: 'RAM boşalt (tüm uygulamaların kullanılmayan belleği)', run: freeRam },
  power: { label: 'Kapat', icon: 'power', title: 'Kapatma / uyku zamanlayıcısı', run: () => showPage('power') },
};
function renderTools() {
  const box = $('x-tools');
  box.innerHTML = '';
  const custom = (S.cfg.customTools || []).map((c) => ({ key: 'c:' + c.id, label: c.name, emoji: c.icon, title: c.name, run: () => bridge.tool('open', c.id) }));
  const keys = [...S.cfg.tools, ...custom.map((c) => c.key), 'settings'];
  // Alt alta birikmesin: ada kutucuk sayısına göre yana genişler (kutucuk başına 50 px, pencere 16 kutucuğa kadar sığdırır)
  const cols = Math.min(16, Math.max(5, keys.length));
  box.style.setProperty('--cols', cols);
  $('p-home').dataset.w = Math.max(440, cols * 50 + 36);
  for (const key of keys) {
    const t = key === 'settings'
      ? { label: 'Ayarlar', icon: 'gear', title: 'Ayarlar', run: () => bridge.openSettings() }
      : key.startsWith('c:') ? custom.find((c) => c.key === key) : TOOLS[key];
    if (!t) continue;
    const b = document.createElement('button');
    b.className = 'tile';
    b.dataset.tool = key;
    b.title = t.title;
    b.innerHTML = t.emoji ? '<span class="t-ic emoji"></span><span class="t-lb"></span>' : `<span class="t-ic">${ICON[t.icon]}</span><span class="t-lb"></span>`;
    if (t.emoji) b.querySelector('.t-ic').textContent = t.emoji;
    b.querySelector('.t-lb').textContent = t.label;
    b.onclick = t.run;
    box.appendChild(b);
  }
  updateTiles();
}
function updateTiles() {
  const tile = (k) => document.querySelector(`.tile[data-tool="${k}"]`);
  const aw = tile('awake');
  if (aw) aw.classList.toggle('on', !!S.cfg.awake);
  const mc = tile('mic');
  if (mc) {
    const off = !!(S.mic && S.mic.muted);
    mc.classList.toggle('alert', off);
    mc.querySelector('.t-ic').innerHTML = off ? ICON.micOff : ICON.mic;
    mc.querySelector('.t-lb').textContent = off ? 'Kapalı' : 'Mikrofon';
  }
  const pw = tile('power');
  if (pw) {
    pw.classList.toggle('busy', !!S.power);
    pw.querySelector('.t-lb').textContent = !S.power ? 'Kapat' : S.power.download ? '⬇' : fmtTimer(S.power.at - Date.now());
  }
  const tm = tile('timer');
  if (tm) {
    tm.classList.toggle('busy', timerActive());
    tm.querySelector('.t-lb').textContent = timerActive() ? fmtTimer(timerLeft()) : 'Sayaç';
  }
  const cal = tile('calendar');
  if (cal) {
    const has = eventsOn(startOfDay(new Date())).some((e) => e.end > Date.now());
    let dot = cal.querySelector('.dot');
    if (has && !dot) { dot = document.createElement('span'); dot.className = 'dot'; cal.appendChild(dot); }
    if (!has && dot) dot.remove();
  }
}

// ---------- Bildirimler ----------
let notifTimer = null;
function notify(n) {
  if (!n.noLog && n.icon !== 'music') { // şarkı değişimi geçmişi doldurmasın
    S.log.unshift({ ...n, at: Date.now() });
    if (S.log.length > 50) S.log.length = 50;
    if (S.page === 'notifs') renderNotifs();
  }
  S.queue.push(n);
  if (!S.notif) nextNotif();
}
function nextNotif() {
  clearTimeout(notifTimer);
  S.notif = S.queue.shift() || null;
  if (S.notif) {
    const n = S.notif;
    const icon = $('n-icon');
    if (n.image) icon.innerHTML = `<img src="${n.image}" alt="">`;
    else if (n.emoji) icon.textContent = n.emoji;
    else icon.innerHTML = ICON[n.icon] || ICON.bell;
    icon.classList.toggle('emoji', !!n.emoji && !n.image);
    icon.style.color = n.color || '';
    icon.style.background = n.image === TR_FLAG ? 'transparent' : n.image ? '#000' : n.icon === 'color' && n.color ? n.color : '';
    if (n.icon === 'color') icon.innerHTML = '';
    $('n-title').textContent = n.title || '';
    $('n-body').textContent = n.body || '';
    notifTimer = setTimeout(nextNotif, n.duration || 4500);
  }
  render();
}
function dismissNotif() { nextNotif(); }

// ---------- Bildirim geçmişi ----------
// shortcut: yalnızca bellekte (son 50); ada yeniden yüklenince sıfırlanır — kalıcı istenirse ana sürece taşınmalı
function renderNotifs() {
  const box = $('notifs-list');
  box.innerHTML = '';
  if (!S.log.length) { box.innerHTML = '<div class="cal-empty">Henüz bildirim yok</div>'; return; }
  const today = startOfDay(new Date());
  for (const n of S.log) {
    const el = document.createElement('div');
    el.className = 'nl';
    el.innerHTML = '<div class="nl-ic"></div><div class="nl-main"><div class="nl-t"></div><div class="nl-b"></div></div><span class="nl-at"></span>';
    const ic = el.querySelector('.nl-ic');
    if (n.image) ic.innerHTML = `<img src="${n.image}" alt="">`;
    else if (n.emoji) ic.textContent = n.emoji;
    else if (n.icon === 'color' && n.color) ic.style.background = n.color;
    else ic.innerHTML = ICON[n.icon] || ICON.bell;
    if (n.color && n.icon !== 'color') ic.style.color = n.color;
    el.querySelector('.nl-t').textContent = n.title || '';
    const b = el.querySelector('.nl-b');
    if (n.body) b.textContent = n.body; else b.remove();
    const d = new Date(n.at);
    el.querySelector('.nl-at').textContent = (d < today ? `${d.getDate()} ${MONTHS[d.getMonth()]} ` : '') + hm(n.at);
    el.title = [n.title, n.body].filter(Boolean).join('\n');
    box.appendChild(el);
  }
}
// ---------- Bedava oyunlar ----------
function renderGames() {
  const box = $('games-list');
  const g = S.games;
  $('games-state').textContent = g ? (g.err ? 'bağlanılamadı' : `${g.list.filter((x) => !x.dlc && x.url).length} oyun`) : 'yükleniyor…';
  box.innerHTML = '';
  if (!g) return;
  if (!g.list.some((x) => !x.dlc)) box.innerHTML = `<div class="cal-empty">${g.err ? 'Mağazalara ulaşılamadı' : 'Şu an bedava oyun yok'}</div>`;
  const day = (iso) => { const d = new Date(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
  g.list.forEach((it, i) => {
    if (it.dlc && !(g.list[i - 1] || {}).dlc) box.insertAdjacentHTML('beforeend', '<div class="apps-sec">DLC <span class="apps-hint">· ana oyun sende olmalı</span></div>');
    const el = document.createElement('div');
    el.className = 'nl game' + (it.url ? '' : ' soon');
    el.innerHTML = '<div class="gm-img"></div><div class="nl-main"><div class="nl-t"></div><div class="nl-b"></div></div><span class="gm-go"></span>';
    if (it.img) { const im = document.createElement('img'); im.src = it.img; im.alt = ''; el.querySelector('.gm-img').appendChild(im); }
    el.querySelector('.nl-t').textContent = it.title;
    const when = it.ends ? `son gün ${day(it.ends)}` : it.starts ? `${day(it.starts)} başlıyor` : '';
    el.querySelector('.nl-b').textContent = [it.store, it.worth && `${it.worth} yerine bedava`, when].filter(Boolean).join(' · ');
    el.querySelector('.gm-go').textContent = it.url ? 'Al' : 'Yakında';
    if (it.url) { el.title = `${it.store} sayfasını aç`; el.onclick = () => bridge.tool('game', i); }
    box.appendChild(el);
  });
}

$('notifs-clear').onclick = () => { S.log = []; renderNotifs(); render(); };

// ---------- Uygulamalar ve mini görev çubuğu ----------
const baseName = (p) => (p || '').split('\\').pop().toLowerCase();
// Sabitlenmiş uygulamanın açık pencereleri: masaüstü uygulaması exe adıyla, paketli uygulama paket adıyla eşleşir
function winsOf(pin, tasks) {
  const byAumid = tasks.filter((t) => t.aumid && t.aumid === pin.id); // küçültülmüş UWP: exe ApplicationFrameHost olur
  if (byAumid.length) return byAumid;
  if (pin.exe && /\.exe$/i.test(pin.exe)) { const b = baseName(pin.exe); return tasks.filter((t) => baseName(t.exe) === b); }
  const m = /^(.+)_([a-z0-9]{13})!/i.exec(pin.id); // Ad_YayıncıKimliği!Uygulama
  if (!m) return [];
  const name = '\\windowsapps\\' + m[1].toLowerCase() + '_', pub = '__' + m[2].toLowerCase();
  return tasks.filter((t) => { const e = (t.exe || '').toLowerCase(); return e.includes(name) && e.includes(pub); });
}
function dockItems() {
  const tasks = (S.tasks && S.tasks.list) || [];
  const used = new Set(), items = [];
  for (const p of S.cfg.pinnedApps || []) {
    const wins = winsOf(p, tasks).filter((t) => !used.has(t.h));
    wins.forEach((t) => used.add(t.h));
    items.push({ key: 'p:' + p.id, name: p.name, icon: p.icon, wins, pin: p });
  }
  const groups = new Map(); // sabitlenmemiş açık uygulamalar: exe başına bir simge
  for (const t of tasks) {
    if (used.has(t.h)) continue;
    const k = t.aumid || baseName(t.exe) || t.h;
    if (!groups.has(k)) groups.set(k, { key: 'x:' + k, name: t.title, icon: t.icon, wins: [] });
    groups.get(k).wins.push(t);
  }
  return items.concat([...groups.values()]);
}
let lastDock = '';
function renderDock() {
  const items = dockItems();
  const fg = S.tasks && S.tasks.fg;
  const key = JSON.stringify([fg, items.map((i) => [i.key, i.icon ? i.icon.length : 0, i.wins.map((w) => w.h + w.title)])]);
  if (key === lastDock) return;
  lastDock = key;
  for (const [id, max] of [['x-dock', 24]]) {
    const box = $(id);
    box.innerHTML = '';
    for (const it of items.slice(0, max)) {
      const b = document.createElement('button');
      const isFg = it.wins.some((w) => w.h === fg);
      b.className = 'dk' + (it.wins.length ? ' run' : '') + (isFg ? ' fg' : '');
      b.title = (it.wins[0] ? it.wins[0].title : it.name) + (it.pin ? '\nSağ tık: sabitlemeyi kaldır' : '');
      if (it.icon) { const img = document.createElement('img'); img.src = it.icon; img.alt = ''; b.appendChild(img); }
      else { const l = document.createElement('span'); l.className = 'dk-l'; l.textContent = (it.name || '?').trim()[0] || '?'; b.appendChild(l); }
      b.onclick = (e) => { e.stopPropagation(); dockClick(it); };
      if (it.pin) b.oncontextmenu = (e) => { e.preventDefault(); bridge.tool('pin', it.pin); };
      box.appendChild(b);
    }
  }
  if (current === 'idle' || (current === 'expanded' && S.page === 'home')) render();
}
function dockClick(it) {
  const fg = S.tasks && S.tasks.fg;
  if (!it.wins.length) { if (it.pin) bridge.tool('launch', it.pin.id); return; }
  const cur = it.wins.findIndex((w) => w.h === fg);
  if (cur >= 0 && it.wins.length === 1) { bridge.tool('minimize', fg); return; } // görev çubuğu gibi: öndeyse küçült
  bridge.tool('activate', it.wins[(cur + 1) % it.wins.length].h); // birden çok pencere: sırayla geç
}
function onTasks(m) { S.tasks = m; renderDock(); }

function renderApps() {
  const pic = $('me-pic');
  const name = S.cfg.userName || '';
  $('me-name').textContent = name;
  if (S.apps && S.apps.pic) { if (!pic.firstChild || pic.firstChild.tagName !== 'IMG') { pic.innerHTML = '<img alt="">'; } pic.firstChild.src = S.apps.pic; }
  else pic.textContent = (name.trim()[0] || '?').toLocaleUpperCase('tr');
  const q = $('app-search').value.trim().toLocaleLowerCase('tr');
  const hit = (x) => !q || x.name.toLocaleLowerCase('tr').includes(q);
  const pins = (S.cfg.pinnedApps || []).filter(hit);
  const pinIds = new Set((S.cfg.pinnedApps || []).map((p) => p.id));
  const fill = (box, list, empty) => {
    box.innerHTML = '';
    if (!list.length) { box.innerHTML = `<div class="apps-empty">${empty}</div>`; return; }
    for (const x of list) {
      const b = document.createElement('button');
      b.className = 'app' + (pinIds.has(x.id) ? ' pinned' : '');
      b.title = x.name;
      b.innerHTML = '<img alt=""><span></span>';
      if (x.icon) b.firstChild.src = x.icon; else b.firstChild.style.visibility = 'hidden';
      b.lastChild.textContent = x.name;
      b.onclick = () => launchApp(x);
      b.oncontextmenu = (e) => { e.preventDefault(); bridge.tool('pin', { id: x.id, name: x.name, icon: x.icon, exe: x.exe }); };
      box.appendChild(b);
    }
  };
  $('apps-pinned-h').hidden = q && !pins.length;
  fill($('apps-pinned'), pins, q ? '' : 'Bir uygulamaya sağ tıklayıp sabitleyin');
  if (q && !pins.length) $('apps-pinned').innerHTML = '';
  const all = S.apps ? S.apps.list.filter(hit) : [];
  fill($('apps-all'), all, S.apps ? 'Eşleşen uygulama yok' : 'Uygulamalar yükleniyor…');
  if (S.page === 'apps') render();
}
function launchApp(x) {
  bridge.tool('launch', x.id);
  S.pinned = false;
  bridge.tool('focus', false);
  showPage('home');
}
$('app-search').addEventListener('input', renderApps);
$('app-search').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const first = document.querySelector('#apps-pinned .app, #apps-all .app');
  if (first) first.click();
});

// ---------- Açılış karşılaması: hoş geldin → hava → bugünün etkinlikleri ----------
// ---------- Dönemsel tema ve özel günler ----------
const TR_FLAG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><rect width="1200" height="800" fill="#e30a17"/><circle cx="425" cy="400" r="200" fill="#fff"/><circle cx="475" cy="400" r="160" fill="#e30a17"/><polygon fill="#fff" points="583.334,400 764.235,458.779 652.431,304.894 652.431,495.106 764.235,341.221"/></svg>');
const SEASONS = {
  winter: { emoji: '❄️', fx: 'snow' }, xmas: { emoji: '🎄', fx: 'snow' }, spring: { emoji: '🌸', fx: 'petals' },
  summer: { emoji: '☀️', fx: 'sun' }, autumn: { emoji: '🍂', fx: 'leaves' },
};
function seasonOf(now) {
  const m = now.getMonth() + 1, d = now.getDate();
  if ((m === 12 && d >= 20) || (m === 1 && d <= 6)) return 'xmas';
  return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
}
// Hicri takvim (Ümmü'l-Kurâ): Diyanet'le nadiren bir gün kayabilir
function hijri(now) {
  const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' }).formatToParts(now);
  return { m: +p.find((x) => x.type === 'month').value, d: +p.find((x) => x.type === 'day').value };
}
const nthSunday = (y, mo, n) => { const f = new Date(y, mo, 1).getDay(); return 1 + ((7 - f) % 7) + 7 * (n - 1); };
function specialDay(now = new Date()) {
  const m = now.getMonth() + 1, d = now.getDate(), y = now.getFullYear(), hj = hijri(now);
  const F = { image: TR_FLAG }, mk = (title, body, ic, fx, extra) => ({ title, body, ...(typeof ic === 'string' ? { emoji: ic } : ic), fx, ...extra });
  if (hj.m === 10 && hj.d <= 3) return mk('Ramazan Bayramınız mübarek olsun', 'Nice huzurlu, sağlıklı bayramlara', '🌙', 'stars');
  if (hj.m === 12 && hj.d >= 10 && hj.d <= 13) return mk('Kurban Bayramınız mübarek olsun', 'Sevdiklerinle güzel bir bayram dileriz', '🌙', 'stars');
  if (m === 5 && d === nthSunday(y, 4, 2)) return mk('Anneler Günü', 'Annenin gününü kutlamayı unutma', '💐', 'petals');
  if (m === 6 && d === nthSunday(y, 5, 3)) return mk('Babalar Günü', 'Babanın gününü kutlamayı unutma', '👔', 'confetti');
  const T = {
    '1-1': mk('Mutlu yıllar!', `${y} sana iyi gelsin`, '🎆', 'confetti'),
    '2-14': mk('Sevgililer Günü', 'Sevdiklerine bir mesaj at', '❤️', 'hearts'),
    '3-8': mk('Dünya Kadınlar Günü', 'Tüm kadınların günü kutlu olsun', '💐', 'petals'),
    '3-18': mk('18 Mart Çanakkale Zaferi', 'Şehitlerimizi saygı ve rahmetle anıyoruz', F, 'none', { solemn: true }),
    '4-23': mk('23 Nisan Ulusal Egemenlik ve Çocuk Bayramı', 'Bayramımız kutlu olsun!', F, 'flag'),
    '5-1': mk('1 Mayıs Emek ve Dayanışma Günü', 'Emeğin günü kutlu olsun', '✊', 'none'),
    '5-19': mk("19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı", 'Bayramımız kutlu olsun!', F, 'flag'),
    '7-15': mk('15 Temmuz Demokrasi ve Millî Birlik Günü', 'Şehitlerimizi rahmetle anıyoruz', F, 'none', { solemn: true }),
    '8-30': mk('30 Ağustos Zafer Bayramı', 'Bayramımız kutlu olsun!', F, 'flag'),
    '10-29': mk('29 Ekim Cumhuriyet Bayramı', `Cumhuriyetimizin ${y - 1923}. yılı kutlu olsun!`, F, 'flag'),
    '10-31': mk('Cadılar Bayramı', 'Şeker mi, şaka mı?', '🎃', 'bats'),
    '11-10': mk('10 Kasım', "Gazi Mustafa Kemal Atatürk'ü saygı ve özlemle anıyoruz", '🖤', 'none', { solemn: true }),
    '11-24': mk('Öğretmenler Günü', 'Tüm öğretmenlerimizin günü kutlu olsun', '🍎', 'confetti'),
    '12-25': mk('Mutlu Noeller', 'Sıcacık bir gün dileriz', '🎄', 'snow'),
    '12-31': mk('Yılbaşı gecesi', 'Yeni yıla az kaldı!', '🎉', 'confetti'),
  };
  return T[`${m}-${d}`] || null;
}
// Bugünün teması: özel gün > ayardaki mevsim ('auto' = takvime göre, 'off' = kapalı)
function themeNow(now = new Date()) {
  const pick = S.cfg.season || 'auto';
  if (pick === 'off') return null;
  const sp = pick === 'auto' ? specialDay(now) : null;
  const se = SEASONS[pick] || SEASONS[seasonOf(now)];
  return sp ? { ...sp, fx: sp.fx === 'none' ? null : sp.fx } : { emoji: se.emoji, fx: se.fx };
}
function applySeason() {
  const t = themeNow(), el = $('season-ic');
  el.innerHTML = '';
  if (t && t.image) { const im = document.createElement('img'); im.src = t.image; im.alt = ''; el.appendChild(im); }
  else if (t) el.textContent = t.emoji;
  el.title = t && t.title ? t.title : '';
  render();
}
const FX_KIND = {
  snow: { ch: ['❄', '❅', '❆'], n: 14 }, petals: { ch: ['🌸', '🌼'], n: 9 }, leaves: { ch: ['🍂', '🍁'], n: 9 },
  hearts: { ch: ['❤️', '💕'], n: 10 }, stars: { ch: ['✨', '⭐'], n: 10 }, bats: { ch: ['🦇', '🎃'], n: 8 }, sun: { ch: ['✨'], n: 6 },
  confetti: { c: ['#ff453a', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2'], n: 26 }, flag: { c: ['#e30a17', '#ffffff'], n: 26 },
};
let fxKind = null;
function startFx(kind) {
  const box = $('fx'), k = FX_KIND[kind];
  box.innerHTML = '';
  fxKind = kind;
  if (!k || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < k.n; i++) {
    const p = document.createElement('i');
    const R = (a, b) => a + Math.random() * (b - a);
    p.style.cssText = `--x:${R(0, 100)}%;--t:${-R(0, 8)}s;--d:${R(4, 8)}s;--dx:${R(-30, 30)}px;--r:${R(-200, 200)}deg;--s:${R(9, 15)}px`;
    if (k.c) { p.className = 'c'; p.style.setProperty('--c', k.c[i % k.c.length]); } else p.textContent = k.ch[i % k.ch.length];
    box.appendChild(p);
  }
}
// Parçacıklar yalnızca genişlemiş adada (mevsim) ya da özel gün bildiriminde döner; boştayken DOM boş kalır (işlemci)
function syncFx(st, h) {
  $('fx').style.setProperty('--h', h + 'px');
  const n = st === 'notif' && S.notif && S.notif.fx;
  const t = st === 'expanded' ? themeNow() : null;
  const want = n || (t && t.fx) || null;
  if (want !== fxKind) want ? startFx(want) : ($('fx').innerHTML = '', fxKind = null);
}
let specialShown = '';
function showSpecial(force) {
  if ((S.cfg.season || 'auto') !== 'auto') return;
  const sp = specialDay(), key = new Date().toDateString();
  if (!sp || (!force && specialShown === key)) return;
  specialShown = key;
  notify({ title: sp.title, body: sp.body, emoji: sp.emoji, image: sp.image, fx: sp.fx === 'none' ? null : sp.fx, duration: 7000, big: true, noLog: true });
}
// Gece yarısı geçince tema ve özel gün bildirimi kendiliğinden gelsin
let seasonDay = new Date().toDateString();
setInterval(() => { const k = new Date().toDateString(); if (k !== seasonDay) { seasonDay = k; applySeason(); showSpecial(false); } }, 60e3);

function onWelcome(w) {
  const d = new Date(), h = d.getHours();
  const greet = h < 5 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : h < 22 ? 'İyi akşamlar' : 'İyi geceler';
  notify({ title: `Hoş geldin, ${w.name}`, body: `${greet} · ${d.getDate()} ${MONTHS_FULL[d.getMonth()]} ${DAYS_FULL[d.getDay()]}`, emoji: '👋', duration: 3500, noLog: true, big: true });
  showSpecial(true);
  const x = S.weather;
  if (x) {
    const body = [x.max != null ? `En yüksek ${Math.round(x.max)}° · en düşük ${Math.round(x.min)}°` : '', x.feels != null ? `hissedilen ${Math.round(x.feels)}°` : ''].filter(Boolean).join(' · ');
    notify({ title: `${x.city} · ${Math.round(x.temp)}° ${WX_TEXT[x.code] || ''}`, body, emoji: wxIcon(x.code, x.isDay), duration: 4500, noLog: true, big: true });
  }
  if (S.calendar && S.calendar.configured) {
    const evs = eventsOn(startOfDay(d)).filter((e) => e.end > Date.now());
    notify(evs.length
      ? { title: `Bugün ${evs.length} etkinlik`, body: evs.slice(0, 2).map((e) => `${e.allDay ? 'Tüm gün' : hm(e.start)} ${e.title}`).join(' · ') + (evs.length > 2 ? ` · +${evs.length - 2}` : ''), icon: 'calendar', color: '#ff453a', duration: 6000, noLog: true, big: true }
      : { title: 'Bugün takvimin boş', body: 'Planlanmış bir etkinlik yok', icon: 'calendar', color: '#ff453a', duration: 3500, noLog: true, big: true });
  }
}

// ---------- HUD (ses) ----------
let hudTimer = null;
function showVolumeHud() {
  const lvl = Math.round((S.volume || 0) * 100);
  $('hud-icon').innerHTML = S.muted || lvl === 0 ? ICON.mute : lvl < 50 ? ICON.volLow : ICON.vol;
  $('hud-fill').style.width = (S.muted ? 0 : lvl) + '%';
  $('hud-val').textContent = S.muted ? '—' : lvl;
  if (S.hovered || S.pinned) return;
  S.hud = { until: Date.now() + 1600 };
  clearTimeout(hudTimer);
  hudTimer = setTimeout(render, 1650);
  render();
}

// ---------- Medya ----------
function onMedia(m) {
  const prev = S.media;
  S.media = m;
  S.receivedAt = Date.now();
  if (m.active && m.status === 'Playing' && prev && prev.active && prev.title !== m.title && m.title) {
    setTimeout(() => notify({ title: m.title, body: m.artist || prettyApp(m.app), icon: 'music', image: S.art, duration: 3000 }), 250);
  }
  updateMediaUI();
  render();
}
function onArt(a) {
  S.artKey = a.key;
  S.art = a.data || null;
  for (const img of [$('c-art'), $('x-art')]) {
    if (S.art) { img.src = S.art; img.style.visibility = 'visible'; }
    else { img.removeAttribute('src'); img.style.visibility = 'hidden'; }
  }
  const root = document.documentElement.style;
  if (!S.art) { root.removeProperty('--accent'); return; }
  const img = new Image();
  img.onload = () => {
    const rgb = vividColor(img, 24);
    if (rgb) root.setProperty('--accent', `rgb(${rgb.join(',')})`);
    else root.removeProperty('--accent');
  };
  img.src = S.art;
}
function updateMediaUI() {
  const m = S.media;
  const has = !!(m && m.active);
  $('x-media').hidden = !has;
  const playing = isPlaying();
  $('c-bars').classList.toggle('paused', !playing);
  $('x-bars').classList.toggle('paused', !playing);
  if (!has) return;
  $('x-app').textContent = prettyApp(m.app);
  $('x-title').textContent = m.title || 'Bilinmeyen';
  $('x-artist').textContent = m.artist || '';
  $('b-play').innerHTML = playing ? ICON.pause : ICON.play;
  $('b-next').disabled = !m.canNext;
  $('b-prev').disabled = !m.canPrev;
  $('x-art').style.visibility = S.art ? 'visible' : 'hidden';
  updateProgress();
}
function updateProgress() {
  const m = S.media;
  const show = m && m.active && m.duration > 0;
  document.querySelector('.m-progress').style.display = show ? '' : 'none';
  if (!show) return;
  const pos = mediaPosition();
  $('x-pos').textContent = fmtClock(pos);
  $('x-rem').textContent = '-' + fmtClock(m.duration - pos);
  $('x-fill').style.width = (100 * pos) / m.duration + '%';
}
$('b-prev').innerHTML = ICON.prev;
$('b-next').innerHTML = ICON.next;
$('b-play').innerHTML = ICON.play;
$('b-prev').onclick = () => bridge.media('prev');
$('b-next').onclick = () => bridge.media('next');
$('b-play').onclick = () => {
  bridge.media('toggle');
  if (S.media) { S.media.status = isPlaying() ? 'Paused' : 'Playing'; S.media.updatedAt = 0; S.receivedAt = Date.now(); updateMediaUI(); }
};

// ---------- Zamanlayıcı ----------
const T = S.timer;
function timerStart(min) {
  T.total = min * 60000; T.endAt = Date.now() + T.total; T.remaining = T.total; T.running = true;
  timerUI(); render();
}
function timerToggle() {
  if (T.running) { T.remaining = Math.max(0, T.endAt - Date.now()); T.running = false; }
  else { T.endAt = Date.now() + T.remaining; T.running = true; }
  timerUI();
}
function timerAdd() {
  T.total += 60000;
  if (T.running) T.endAt += 60000; else T.remaining += 60000;
  timerUI();
}
function timerReset() {
  T.total = 0; T.remaining = 0; T.running = false;
  timerUI(); render();
}
function timerDone() {
  timerReset();
  chime();
  island.classList.remove('pulse'); void island.offsetWidth; island.classList.add('pulse');
  notify({ title: 'Süre doldu', body: 'Zamanlayıcı tamamlandı.', icon: 'timer', color: '#ff9f0a', duration: 6000 });
}
function timerUI() {
  const active = timerActive();
  const left = timerLeft();
  const txt = active ? fmtTimer(left) : '00:00';
  $('xt-time').textContent = txt;
  $('ct-time').textContent = txt;
  $('p-timer').classList.toggle('active', active);
  $('xt-presets').style.display = active ? 'none' : '';
  $('xt-ctrl').style.display = active ? '' : 'none';
  $('t-pause').innerHTML = T.running ? ICON.pause : ICON.play;
  $('ring').style.strokeDashoffset = active ? (81.68 * (1 - left / T.total)).toFixed(2) : 0;
  updateTiles();
}
document.querySelectorAll('#xt-presets .chip').forEach((b) => (b.onclick = () => timerStart(+b.dataset.min)));
$('t-pause').onclick = timerToggle;
$('t-add').onclick = timerAdd;
$('t-reset').innerHTML = ICON.reset;
$('t-reset').onclick = timerReset;

let audioCtx = null;
function chime() {
  try {
    audioCtx = audioCtx || new AudioContext();
    const t0 = audioCtx.currentTime;
    [0, 0.18, 0.36, 0.9, 1.08, 1.26].forEach((dt, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = i % 3 === 2 ? 1318.5 : 1046.5;
      g.gain.setValueAtTime(0, t0 + dt);
      g.gain.linearRampToValueAtTime(0.18, t0 + dt + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.25);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0 + dt); o.stop(t0 + dt + 0.3);
    });
  } catch { /* ses yoksa sessiz geç */ }
}

// ---------- Ses / ağ / pil ----------
function onVolume(v) {
  const first = S.volume === null;
  const changed = !first && (Math.abs(v.level - S.volume) > 0.004 || v.muted !== S.muted);
  S.volume = v.level; S.muted = v.muted;
  if (!S.draggingVol) $('s-vol').value = Math.round(v.level * 100);
  $('s-vol').style.setProperty('--v', $('s-vol').value + '%');
  $('s-mute').innerHTML = v.muted || v.level === 0 ? ICON.mute : v.level < 0.5 ? ICON.volLow : ICON.vol;
  if (!S.draggingVol) $('s-volv').textContent = '%' + (v.muted ? 0 : Math.round(v.level * 100));
  if (changed && !S.draggingVol && S.visible && Date.now() - shownAt > 1500) showVolumeHud();
}
const vol = $('s-vol');
vol.addEventListener('pointerdown', () => (S.draggingVol = true));
vol.addEventListener('pointerup', () => setTimeout(() => (S.draggingVol = false), 400));
vol.addEventListener('input', () => { vol.style.setProperty('--v', vol.value + '%'); $('s-volv').textContent = '%' + vol.value; bridge.setVolume(vol.value / 100); });
$('s-mute').onclick = () => bridge.toggleMute();
$('s-out').innerHTML = ICON.speaker;
$('s-out').onclick = () => { bridge.tool('outs'); showPage('audio'); };

function updateNet() {
  const n = $('s-net');
  const wifi = S.radios ? S.radios.wifi : 'none';
  n.innerHTML = S.online && wifi !== 'off' ? ICON.wifi : ICON.wifiOff;
  n.classList.toggle('off', !S.online);
  n.classList.toggle('dim', wifi === 'off');
  n.title = (S.online ? 'Çevrimiçi' : 'Çevrimdışı') + (wifi === 'none' ? '' : wifi === 'on' ? ' · Wi-Fi açık — kapatmak için tıkla' : ' · Wi-Fi kapalı — açmak için tıkla');
}
window.addEventListener('online', () => { S.online = true; updateNet(); notify({ title: 'Bağlandı', body: 'İnternet bağlantısı geri geldi.', icon: 'wifi', color: '#30d158', duration: 3000 }); });
window.addEventListener('offline', () => { S.online = false; updateNet(); notify({ title: 'Bağlantı yok', body: 'İnternet bağlantısı kesildi.', icon: 'wifiOff', color: '#ff453a', duration: 4000 }); });

function updateBattery() {
  const b = S.battery;
  // Masaüstü PC'lerde pil yoktur (her zaman %100 + şarjda); o durumda gizle
  const noBattery = !b || (b.level === 1 && b.charging && b.chargingTime === 0 && b.dischargingTime === Infinity && !S.sawBatteryChange);
  if (noBattery) { $('idle-batt').innerHTML = ''; $('s-batt').innerHTML = ''; return; }
  const pct = Math.round(b.level * 100);
  $('idle-batt').innerHTML = (b.charging ? `<span style="color:#30d158;width:9px;display:inline-flex">${ICON.bolt}</span>` : '') + battSvg(b.level, b.charging);
  $('idle-batt').title = pct + '%';
  $('s-batt').innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px"><span style="width:20px;display:inline-flex">${battSvg(b.level, b.charging)}</span>${pct}%</span>`;
  render();
}
if (navigator.getBattery) {
  navigator.getBattery().then((b) => {
    S.battery = b;
    let warned = false;
    updateBattery();
    b.addEventListener('chargingchange', () => {
      S.sawBatteryChange = true;
      updateBattery();
      const pct = Math.round(b.level * 100);
      notify(b.charging
        ? { title: 'Şarj ediliyor', body: `Pil %${pct}`, icon: 'bolt', color: '#30d158', duration: 3000 }
        : { title: 'Şarj kesildi', body: `Pil %${pct}`, icon: 'bolt', color: '#8e8e93', duration: 3000 });
    });
    b.addEventListener('levelchange', () => {
      S.sawBatteryChange = true;
      updateBattery();
      if (!b.charging && b.level <= 0.2 && !warned) {
        warned = true;
        notify({ title: 'Pil zayıf', body: `Kalan %${Math.round(b.level * 100)}. Şarj cihazını takın.`, icon: 'bolt', color: '#ff453a', duration: 6000 });
      }
      if (b.level > 0.25) warned = false;
    });
  });
}

// ---------- Sistem bilgisi ----------
function onStats(s) {
  S.stats = s;
  if (!S.visible) return;
  const ramPct = s.memTotal ? (100 * s.memUsed) / s.memTotal : 0;
  const level = (el, v) => { el.style.width = v.toFixed(0) + '%'; el.classList.toggle('hi', v >= 70 && v < 90); el.classList.toggle('crit', v >= 90); };
  if (s.cpu != null) { $('st-cpu').textContent = `%${Math.round(s.cpu)}`; level($('st-cpu-bar'), s.cpu); }
  $('st-ram').textContent = `${fmtGB(s.memUsed)}/${fmtGB(s.memTotal)} GB`;
  level($('st-ram-bar'), ramPct);
  $('st-fps-box').hidden = !s.fps;
  if (s.fps) $('st-fps').textContent = s.fps;
  $('st-down').textContent = '↓ ' + fmtBytes(s.rx);
  $('st-up').textContent = '↑ ' + fmtBytes(s.tx);
  $('st-cpu-bar').parentElement.parentElement.title = 'İşlemci kullanımı';
  // Boştaki adada kısa özet
  const mini = $('idle-stats');
  const txt = S.cfg.showStats && s.cpu != null ? `CPU <b>%${Math.round(s.cpu)}</b> RAM <b>%${Math.round(ramPct)}</b>${s.fps ? ` FPS <b>${s.fps}</b>` : ''}` : '';
  const f = S.cfg.showStats && s.fps ? `FPS <b>${s.fps}</b>` : '';
  for (const el of document.querySelectorAll('[data-fps]')) if (el.innerHTML !== f) el.innerHTML = f;
  if (mini.innerHTML !== txt) { mini.innerHTML = txt; if (current === 'idle') render(); }
}

// ---------- Saat ----------
const DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const DAYS_FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const MONTHS_FULL = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
function updateClock() {
  checkReminders(); // gizliyken de hatırlatmalar çalışsın
  if (!S.visible) return;
  const d = new Date();
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}` + (S.cfg.showSeconds === false ? '' : `:${pad(d.getSeconds())}`);
  const txt = `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}  ${time}`;
  // Yalnızca değişince yaz: aynı metni yazmak da saydam pencereyi yeniden çizdirir
  document.querySelectorAll('[data-clock]').forEach((el) => { if (el.textContent !== txt) el.textContent = txt; });
  const ds = `${d.getDate()} ${MONTHS[d.getMonth()]} ${DAYS[d.getDay()]}`;
  if ($('s-date').textContent !== ds) $('s-date').textContent = ds;
  if (d.getSeconds() === 0) updateTiles();
}

// ---------- Hava durumu ----------
function wxIcon(code, isDay) {
  if (code === 0) return isDay ? '☀️' : '🌙';
  if (code <= 2) return isDay ? '⛅' : '☁️';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 57) return '🌦️';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return '🌧️';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '❄️';
  if (code >= 95) return '⛈️';
  return '🌡️';
}
const WX_TEXT = { 0: 'Açık', 1: 'Az bulutlu', 2: 'Parçalı bulutlu', 3: 'Kapalı', 45: 'Sisli', 48: 'Kırağılı sis', 51: 'Hafif çisenti', 53: 'Çisenti', 55: 'Yoğun çisenti', 56: 'Dondurucu çisenti', 57: 'Dondurucu çisenti', 61: 'Hafif yağmur', 63: 'Yağmur', 65: 'Şiddetli yağmur', 66: 'Dondurucu yağmur', 67: 'Dondurucu yağmur', 71: 'Hafif kar', 73: 'Kar', 75: 'Yoğun kar', 77: 'Kar taneleri', 80: 'Sağanak', 81: 'Sağanak', 82: 'Şiddetli sağanak', 85: 'Kar sağanağı', 86: 'Kar sağanağı', 95: 'Gök gürültülü', 96: 'Dolu', 99: 'Dolu' };
function onWeather(w) {
  S.weather = w;
  const short = w ? `<span class="wx-ic">${wxIcon(w.code, w.isDay)}</span>${Math.round(w.temp)}°` : '';
  document.querySelectorAll('[data-wx]').forEach((el) => {
    el.innerHTML = short;
    el.title = w ? `${w.city}: ${WX_TEXT[w.code] || ''}` : '';
  });
  $('s-wx').innerHTML = w
    ? `${wxIcon(w.code, w.isDay)} ${Math.round(w.temp)}° ${WX_TEXT[w.code] || ''}` + (w.max != null ? ` · <span class="muted">${Math.round(w.max)}°/${Math.round(w.min)}°</span>` : '')
    : '';
  $('s-wx').title = w ? `${w.city} · hissedilen ${Math.round(w.feels)}°` : '';
  render();
}

// ---------- Takvim (ay görünümü) ----------
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const hm = (ts) => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
}
function eventsOn(day) {
  const a = +day, b = +addDays(day, 1);
  return ((S.calendar && S.calendar.events) || []).filter((e) => e.start < b && (e.end > a || (e.end === e.start && e.start >= a)));
}
let calCursor = startOfMonth(new Date());
let calSel = startOfDay(new Date());
function renderCalendar() {
  $('cal-month').textContent = `${MONTHS_FULL[calCursor.getMonth()]} ${calCursor.getFullYear()}`;
  const grid = $('cal-grid');
  grid.innerHTML = '';
  ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].forEach((w, i) => {
    const el = document.createElement('div');
    el.className = 'wd' + (i >= 5 ? ' wk' : '');
    el.textContent = w;
    grid.appendChild(el);
  });
  const first = calCursor;
  const lead = (first.getDay() + 6) % 7; // Pazartesi ilk gün
  const start = addDays(first, -lead);
  const today = startOfDay(new Date());
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i >= 35 && d.getMonth() !== first.getMonth()) break; // 6. satır gereksizse çizme
    const cell = document.createElement('button');
    cell.className = 'day' + (d.getMonth() !== first.getMonth() ? ' out' : '') + (sameDay(d, today) ? ' today' : '') + (sameDay(d, calSel) ? ' sel' : '');
    cell.innerHTML = `<span class="n">${d.getDate()}</span>`;
    if (eventsOn(d).length) cell.insertAdjacentHTML('beforeend', '<span class="ev-dot"></span>');
    cell.onclick = () => { calSel = d; if (d.getMonth() !== calCursor.getMonth()) calCursor = startOfMonth(d); renderCalendar(); };
    grid.appendChild(cell);
  }
  renderDay();
  if (S.page === 'calendar') render();
}
function renderDay() {
  const d = calSel;
  const today = startOfDay(new Date());
  const diff = Math.round((d - today) / 86400000);
  const rel = diff === 0 ? 'Bugün' : diff === 1 ? 'Yarın' : diff === -1 ? 'Dün' : DAYS_FULL[d.getDay()];
  $('cal-dow').textContent = DAYS_FULL[d.getDay()];
  $('cal-day').textContent = `${d.getDate()} ${MONTHS_FULL[d.getMonth()]}`;
  $('cal-sub').textContent = `${rel} · ${isoWeek(d)}. hafta`;
  const box = $('cal-events');
  box.innerHTML = '';
  const cal = S.calendar;
  if (!cal || !cal.configured) {
    box.innerHTML = '<div class="cal-empty">Takvim bağlı değil.<br><button class="link small" id="cal-link">Ayarlar\'dan bağla</button></div>';
    $('cal-link').onclick = () => bridge.openSettings();
    return;
  }
  const evs = eventsOn(d);
  if (!evs.length) {
    box.innerHTML = '<div class="cal-empty">Planlanmış bir şey yok</div>';
    return;
  }
  const now = Date.now();
  for (const e of evs) {
    const live = !e.allDay && e.start <= now && e.end > now;
    const el = document.createElement('div');
    el.className = 'cev' + (live ? ' now' : '');
    el.innerHTML = '<div class="cev-bar"></div><div class="cev-main"><div class="cev-title"></div><div class="cev-time"></div><div class="cev-notes"></div></div>';
    el.querySelector('.cev-title').textContent = e.title;
    el.querySelector('.cev-time').textContent = (e.allDay ? 'Tüm gün' : `${hm(e.start)} – ${hm(e.end)}`) + (e.location ? ` · ${e.location}` : '');
    const notes = el.querySelector('.cev-notes');
    if (e.notes) notes.textContent = e.notes; else notes.remove();
    box.appendChild(el);
  }
}
$('cal-prev').onclick = () => { calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1); renderCalendar(); };
$('cal-next').onclick = () => { calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1); renderCalendar(); };
function onCalendar(c) {
  S.calendar = c;
  if (S.page === 'calendar') renderCalendar();
  updateTiles();
}
function relTime(ms) {
  const m = Math.round(ms / 60000);
  if (m < 1) return 'şimdi';
  if (m < 60) return `${m} dk sonra`;
  const h = Math.floor(m / 60), r = m % 60;
  return r && h < 5 ? `${h} sa ${r} dk sonra` : `${h} sa sonra`;
}
function checkReminders() {
  const now = Date.now();
  for (const e of (S.calendar && S.calendar.events) || []) {
    if (e.allDay || e.end < now) continue;
    const lead = S.cfg.reminderMin * 60000;
    if (lead > 0 && e.start - now <= lead && e.start - now > 60000 && !S.fired.has(e.id + '|pre')) {
      S.fired.add(e.id + '|pre');
      notify({ title: e.title, body: `${relTime(e.start - now)} · ${hm(e.start)}${e.location ? ' · ' + e.location : ''}`, icon: 'calendar', color: '#ff453a', duration: 7000 });
    }
    if (e.start <= now && now - e.start < 60000 && !S.fired.has(e.id + '|start')) {
      S.fired.add(e.id + '|start');
      chime();
      notify({ title: e.title, body: `Şimdi başlıyor${e.location ? ' · ' + e.location : ''}`, icon: 'calendar', color: '#ff453a', duration: 8000 });
    }
  }
}

// ---------- Pano geçmişi ----------
function renderClips() {
  const box = $('clip-list');
  box.innerHTML = '';
  if (!S.clips.length) {
    box.innerHTML = '<div class="cal-empty">Henüz bir şey kopyalanmadı. Kopyaladığınız metinler burada görünür (yalnızca bu oturumda, bellekte).</div>';
  }
  for (const t of S.clips.slice(0, 20)) {
    const b = document.createElement('button');
    b.className = 'clip';
    b.textContent = t;
    b.title = 'Tıkla: tekrar kopyala';
    b.onclick = () => { bridge.tool('clip-copy', t); b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 700); };
    box.appendChild(b);
  }
  if (S.page === 'clipboard') render();
}
$('clip-clear').onclick = () => bridge.tool('clip-clear');

// ---------- Hesap makinesi (güvenli ayrıştırıcı, eval yok) ----------
function calcEval(src) {
  const s = src.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  let i = 0;
  const FN = { sqrt: Math.sqrt, karekok: Math.sqrt, sin: (x) => Math.sin(x * Math.PI / 180), cos: (x) => Math.cos(x * Math.PI / 180), tan: (x) => Math.tan(x * Math.PI / 180), log: Math.log10, ln: Math.log, abs: Math.abs, round: Math.round };
  const CONST = { pi: Math.PI, e: Math.E };
  const peek = () => s[i];
  const fail = () => { throw new Error('Geçersiz ifade'); };
  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = term(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  function term() {
    let v = power();
    while (peek() === '*' || peek() === '/') { const op = s[i++]; const r = power(); v = op === '*' ? v * r : v / r; }
    return v;
  }
  function power() {
    const b = unary();
    if (peek() === '^') { i++; return Math.pow(b, power()); }
    return b;
  }
  function unary() {
    if (peek() === '-') { i++; return -unary(); }
    if (peek() === '+') { i++; return unary(); }
    let v = primary();
    while (peek() === '%') { i++; v /= 100; }
    return v;
  }
  function primary() {
    if (peek() === '(') { i++; const v = expr(); if (s[i++] !== ')') fail(); return v; }
    const num = /^\d*\.?\d+(e[+-]?\d+)?/i.exec(s.slice(i));
    if (num) { i += num[0].length; return parseFloat(num[0]); }
    const id = /^[a-zçğıöşü]+/i.exec(s.slice(i));
    if (id) {
      const name = id[0].toLowerCase();
      i += id[0].length;
      if (FN[name]) { if (s[i++] !== '(') fail(); const v = expr(); if (s[i++] !== ')') fail(); return FN[name](v); }
      if (name in CONST) return CONST[name];
    }
    return fail();
  }
  if (!s) return null;
  const v = expr();
  if (i !== s.length || !isFinite(v)) fail();
  return v;
}
const fmtNum = (v) => {
  const r = Math.round(v * 1e10) / 1e10;
  return r.toLocaleString('tr-TR', { maximumFractionDigits: 10 });
};
// iOS tarzı hesap makinesi: işlem önceliği (2 + 3 × 4 = 14), AC/C, ±, %, tekrar eden "="
const OP_SYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const C = { cur: '0', tokens: [], fresh: false, done: false, last: null, error: false };
const calcNum = (s) => parseFloat(s) || 0;
function calcFormat(str) {
  // Yazılırken: binlik ayraçlı tam kısım + olduğu gibi ondalık kısım (iOS gibi)
  if (C.error) return 'Hata';
  const neg = str.startsWith('-');
  const [i, d] = (neg ? str.slice(1) : str).split('.');
  const int = Number(i || '0').toLocaleString('tr-TR', { maximumFractionDigits: 0 });
  return (neg ? '−' : '') + int + (d !== undefined ? ',' + d : '');
}
function calcResult(v) {
  if (!isFinite(v)) { C.error = true; return '0'; }
  if (Math.abs(v) >= 1e15 || (Math.abs(v) < 1e-9 && v !== 0)) return v.toExponential(6).replace(/\.?0+e/, 'e');
  return String(Math.round(v * 1e10) / 1e10);
}
function calcShow() {
  const disp = $('calc-disp');
  const txt = C.error ? 'Hata' : C.cur.includes('e') ? C.cur.replace('.', ',') : calcFormat(C.cur);
  disp.textContent = txt;
  // Uzun sayılarda yazıyı küçült (iOS gibi)
  const len = txt.length;
  disp.style.fontSize = (len <= 7 ? 56 : len <= 9 ? 46 : len <= 11 ? 38 : len <= 14 ? 30 : 24) + 'px';
  const expr = C.tokens.map((t, k) => (k % 2 ? ` ${OP_SYM[t]} ` : calcFormat(t))).join('');
  // Kutu sağdan taşar (uzun ifadede baş kısım "…" olur), metnin kendisi soldan sağa kalır
  const ex = $('calc-expr');
  if (!ex.firstChild || ex.firstChild.nodeName !== 'BDI') ex.innerHTML = '<bdi dir="ltr"></bdi>';
  ex.firstChild.textContent = C.done && C.last ? C.lastExpr : expr;
  // Seçili işlem tuşu beyaz; giriş varsa AC yerine C
  const pending = C.fresh && C.tokens.length ? C.tokens[C.tokens.length - 1] : null;
  document.querySelectorAll('.k.op').forEach((b) => b.classList.toggle('sel', b.dataset.k === pending));
  $('k-clear').textContent = C.cur !== '0' || C.error ? 'C' : 'AC';
}
function calcPress(k) {
  if (C.error && k !== 'clear') { C.error = false; C.cur = '0'; C.tokens = []; }
  if (/^[0-9]$/.test(k) || k === '.') {
    if (C.fresh || C.done) { C.cur = '0'; C.fresh = false; if (C.done) { C.tokens = []; C.done = false; } }
    if (k === '.') { if (!C.cur.includes('.')) C.cur += '.'; }
    else if (C.cur.replace(/[-.]/g, '').length < 15) C.cur = C.cur === '0' ? k : C.cur === '-0' ? '-' + k : C.cur + k;
  } else if (OP_SYM[k]) {
    if (C.fresh && C.tokens.length) C.tokens[C.tokens.length - 1] = k; // işlemi değiştir
    else { C.tokens.push(C.cur, k); }
    C.fresh = true; C.done = false;
  } else if (k === '=') {
    let expr;
    if (C.done && C.last) { expr = `${C.cur}${C.last[0]}${C.last[1]}`; C.lastExpr = `${calcFormat(C.cur)} ${OP_SYM[C.last[0]]} ${calcFormat(C.last[1])} =`; }
    else if (C.tokens.length) {
      const toks = C.fresh ? C.tokens.slice(0, -1) : [...C.tokens, C.cur];
      if (!C.fresh) C.last = [C.tokens[C.tokens.length - 1], C.cur];
      expr = toks.join('');
      C.lastExpr = toks.map((t, i) => (i % 2 ? ` ${OP_SYM[t]} ` : calcFormat(t))).join('') + ' =';
    } else return calcShow();
    try { C.cur = calcResult(calcEval(expr.replace(/--/g, '+'))); } catch { C.error = true; C.cur = '0'; }
    C.tokens = []; C.fresh = false; C.done = true;
  } else if (k === 'clear') {
    if (C.cur !== '0' && !C.error && !C.done) C.cur = '0';            // C: sadece girişi sil
    else { C.cur = '0'; C.tokens = []; C.done = false; C.fresh = false; C.last = null; C.error = false; } // AC
  } else if (k === 'neg') {
    if (C.fresh) { C.cur = '0'; C.fresh = false; }
    C.cur = C.cur.startsWith('-') ? C.cur.slice(1) : '-' + C.cur;
  } else if (k === 'pct') {
    // iOS: "125 + 20%" → 20, 125'in %20'si olur (25); × ve ÷ ile sadece /100
    const op = C.tokens.length && !C.fresh ? C.tokens[C.tokens.length - 1] : null;
    let v = calcNum(C.cur) / 100;
    if (op === '+' || op === '-') {
      try { v *= calcEval(C.tokens.slice(0, -1).join('').replace(/--/g, '+')); } catch { /* yoksay */ }
    }
    C.cur = calcResult(v); C.fresh = false;
  } else if (k === 'back') {
    if (!C.fresh && !C.done) C.cur = C.cur.length > 1 && C.cur !== '-0' ? C.cur.slice(0, -1).replace(/^-$/, '0') : '0';
  }
  calcShow();
}
document.querySelectorAll('.calc-keys .k').forEach((b) => (b.onclick = () => { calcPress(b.dataset.k); $('calc-pad').focus(); }));
$('calc-pad').addEventListener('keydown', (e) => {
  const map = { Enter: '=', '=': '=', Escape: null, Backspace: 'back', Delete: 'clear', ',': '.', '.': '.', '%': 'pct', x: '*', X: '*' };
  let k = e.key in map ? map[e.key] : e.key;
  if (k === null) return; // Esc: genel kapatma işleyicisine bırak
  if (/^[0-9]$/.test(k) || OP_SYM[k] || ['=', 'back', 'clear', '.', 'pct'].includes(k)) { e.preventDefault(); calcPress(k); }
});
$('calc-disp').onclick = () => {
  if (C.error) return;
  bridge.tool('copy', C.cur.replace('.', ','));
  const tip = $('calc-tip');
  tip.textContent = '✓ Kopyalandı';
  clearTimeout(tip._t);
  tip._t = setTimeout(() => (tip.textContent = ''), 1400);
};
calcShow();

// ---------- Notlar ----------
let notesTimer = null;
async function loadNotes() {
  const t = (await bridge.toolGet('notes')) || '';
  if (document.activeElement !== $('notes-in')) $('notes-in').value = t;
  $('notes-state').textContent = '';
}
$('notes-in').addEventListener('input', () => {
  $('notes-state').textContent = 'Kaydediliyor…';
  clearTimeout(notesTimer);
  notesTimer = setTimeout(() => {
    bridge.tool('notes-save', $('notes-in').value);
    $('notes-state').textContent = 'Kaydedildi';
  }, 500);
});

function updateExpanded() {
  if (S.radios && S.radios.bt === 'on') bridge.tool('btdevs'); // açılınca bağlantı durumlarını tazele
  updateMediaUI();
  timerUI();
  updateClock();
  updateTiles();
  if (S.stats) onStats(S.stats);
}

// ---------- Ses çıkışı ----------
function renderOutputs() {
  const box = $('out-list');
  box.innerHTML = '';
  if (!S.outputs.length) { box.innerHTML = '<div class="muted small">Cihazlar yükleniyor…</div>'; return; }
  for (const o of S.outputs) {
    const b = document.createElement('button');
    b.className = 'clip out' + (o.def ? ' sel' : '');
    b.innerHTML = `<span class="ic">${o.def ? ICON.check : ICON.speaker}</span><span class="ellipsis"></span>`;
    b.lastChild.textContent = o.name;
    b.onclick = () => { if (!o.def) bridge.tool('out', o.id); };
    box.appendChild(b);
  }
  if (S.page === 'audio') render();
}

// ---------- Wi-Fi / Bluetooth ----------
// ---------- Kablosuz cihaz pilleri (fare / kulaklık) ----------
function onDevBatt(m) {
  const items = (m.list || []).map((d) => {
    const lvl = Math.max(0, Math.min(100, d.level | 0));
    const s = document.createElement('span');
    s.className = 'dev';
    s.title = `${d.name} · %${lvl}${d.charging ? ' · şarj oluyor' : ''}`;
    s.style.color = d.charging ? '#30d158' : lvl <= 20 ? '#ff453a' : '';
    s.innerHTML = `<span class="ic">${ICON[d.kind] || ICON.bolt}</span>` + (d.charging ? `<span class="ic bolt">${ICON.bolt}</span>` : '');
    s.append('%' + lvl);
    return s;
  });
  $('s-dev').replaceChildren(...items);
  $('idle-dev').replaceChildren(...items.map((n) => n.cloneNode(true)));
  render();
}

function onRadios(r) {
  S.radios = r;
  const bt = $('s-bt');
  bt.hidden = r.bt === 'none';
  bt.innerHTML = r.bt === 'on' ? ICON.bt : ICON.btOff;
  bt.classList.toggle('on', r.bt === 'on');
  bt.title = r.bt === 'on' ? 'Bluetooth açık — kapatmak için tıkla' : 'Bluetooth kapalı — açmak için tıkla';
  const wasWifi = S.wifiOn;
  S.wifiOn = r.wifi === 'on';
  if (S.page === 'wifi' && S.wifiOn && !wasWifi) setTimeout(() => { S.wifiBusy = 'scan'; bridge.tool('wifiscan'); }, 2500); // açıldı: ağları bul
  updateNet();
  renderBt();
  renderWifi();
}
function renderBt() {
  renderBtPage();
  const box = $('x-bt');
  const on = S.radios && S.radios.bt === 'on';
  box.hidden = !on || !S.btdevs.length;
  box.innerHTML = '';
  if (box.hidden) { render(); return; }
  for (const d of S.btdevs) {
    const b = document.createElement('button');
    b.className = 'chip bt' + (d.on ? ' on' : '');
    b.title = d.on ? 'Bağlı — bağlantıyı kesmek için tıkla' : 'Bağlanmak için tıkla';
    b.innerHTML = `<span class="ic">${ICON.bt}</span><span class="ellipsis"></span>`;
    b.lastChild.textContent = d.name;
    b.onclick = () => { b.classList.add('wait'); bridge.tool('bt', { i: d.i, on: !d.on }); };
    box.appendChild(b);
  }
  render();
}
// Bluetooth sayfası açıkken cihaz durumlarını tazele (biri açılıp kapanırsa görünsün)
setInterval(() => { if (S.page === 'bt' && document.body.classList.contains('hot') && S.radios && S.radios.bt === 'on') bridge.tool('btdevs'); }, 3000);
function devKind(name) {
  const n = name.toLowerCase();
  if (/controller|gamepad|xbox|dualsense|dualshock|joy-con|8bitdo/.test(n)) return 'gamepad';
  if (/mouse|fare/.test(n)) return 'mouse';
  if (/keyboard|klavye/.test(n)) return 'keyboard';
  return 'headset';
}
function setSwitch(el, on) { el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); }
function renderBtPage() {
  const on = !!(S.radios && S.radios.bt === 'on');
  setSwitch($('bt-sw'), on);
  const box = $('bt-list');
  box.innerHTML = '';
  if (!on) { box.innerHTML = '<div class="muted small center">Bluetooth kapalı</div>'; return; }
  const audioNames = new Set(S.btdevs.map((d) => d.name.toLowerCase()));
  const others = (S.btpaired || []).filter((d) => !audioNames.has(d.name.toLowerCase()));
  if (!S.btdevs.length && !others.length) { box.innerHTML = '<div class="muted small center">Eşleşmiş cihaz yok</div>'; return; }
  for (const d of others) {
    // Windows uygulamaların cihaz bağlamasına izin vermiyor: bağlıysa kes, değilse Bluetooth ayarlarına yönlendir
    const b = document.createElement('button');
    b.className = 'clip out' + (d.on ? ' sel' : '');
    b.title = d.on ? 'Bağlı — bağlantıyı kesmek için tıkla' : 'Bağlanmak için cihazı açın ya da Bluetooth ayarlarından Bağlan';
    b.onclick = () => {
      if (d.on && d.addr) { b.classList.add('wait'); b.lastChild.textContent = 'Kesiliyor…'; bridge.tool('btdisc', d.addr); return; }
      const pad = devKind(d.name) === 'gamepad';
      notify({ title: d.name, body: pad ? 'Bağlamak için kumandanın PS / Home tuşuna basın' : 'Windows Bluetooth ayarlarında "Bağlan"a basın', icon: 'bt', duration: 4500 });
      if (!pad) bridge.tool('settings', 'bluetooth');
    };
    b.innerHTML = `<span class="ic">${ICON[devKind(d.name)] || ICON.bt}</span><span class="ellipsis"></span><span class="spacer"></span><span class="small">${d.on ? 'Bağlı' : 'Bağlı değil'}</span>`;
    b.children[1].textContent = d.name;
    box.appendChild(b);
  }
  for (const d of S.btdevs) {
    const b = document.createElement('button');
    b.className = 'clip out' + (d.on ? ' sel' : '');
    b.title = d.on ? 'Bağlı — bağlantıyı kesmek için tıkla' : 'Bağlanmak için tıkla';
    b.innerHTML = `<span class="ic">${d.on ? ICON.check : ICON.headset}</span><span class="ellipsis"></span><span class="spacer"></span><span class="muted small">${d.on ? 'Bağlı' : ''}</span>`;
    b.children[1].textContent = d.name;
    b.onclick = () => { b.classList.add('wait'); b.lastChild.textContent = d.on ? 'Kesiliyor…' : 'Bağlanıyor…'; bridge.tool('bt', { i: d.i, on: !d.on }); };
    box.appendChild(b);
  }
}

// ---------- Wi-Fi sayfası ----------
S.wifi = null; S.wifiBusy = null; S.wifiPending = null;
function renderWifi() {
  const on = !!(S.radios && S.radios.wifi === 'on');
  setSwitch($('wifi-sw'), on);
  $('wifi-state').textContent = S.wifiBusy === 'scan' ? 'Aranıyor…' : S.wifiBusy ? 'Bağlanıyor…' : '';
  const box = $('wifi-list');
  box.innerHTML = '';
  if (!on) { box.innerHTML = '<div class="muted small center">Wi-Fi kapalı</div>'; if (S.page === 'wifi') render(); return; }
  const w = S.wifi;
  if (w && w.error === 'location') {
    // Windows, masaüstü uygulamalarının ağ taramasını "Konum" iznine bağlıyor
    box.innerHTML = '<div class="muted small center">Ağları listelemek için Windows "Masaüstü uygulamalarının konumunuza erişmesine izin ver" iznini istiyor.</div><div class="chips center"><button class="chip" data-loc>Konum ayarını aç</button></div>';
    box.querySelector('[data-loc]').onclick = () => bridge.tool('settings', 'privacy-location');
  } else if (w && w.error) { const e = document.createElement('div'); e.className = 'muted small center'; e.textContent = w.error; box.appendChild(e); }
  else if (!w || !w.list.length) box.innerHTML = `<div class="muted small center">${S.wifiBusy ? 'Ağlar aranıyor…' : 'Ağ bulunamadı'}</div>`;
  else for (const n of w.list) {
    const b = document.createElement('button');
    b.className = 'clip out wifi' + (n.on ? ' sel' : '') + (S.wifiPending === n.ssid ? ' wait' : '');
    b.title = n.on ? 'Bağlı — bağlantıyı kesmek için tıkla' : 'Bağlanmak için tıkla';
    b.innerHTML = `<span class="ic bars b${n.bars}">${n.on ? ICON.check : ICON.wifi}</span><span class="ellipsis"></span><span class="spacer"></span>${n.secure ? `<span class="ic lock">${ICON.lock}</span>` : ''}`;
    b.children[1].textContent = n.ssid;
    b.onclick = () => {
      if (n.on) { S.wifiBusy = 'scan'; bridge.tool('wifidisconnect'); renderWifi(); return; }
      wifiConnect(n.ssid, null);
    };
    box.appendChild(b);
  }
  if (S.page === 'wifi') render();
}
function wifiConnect(ssid, pass) {
  S.wifiPending = ssid; S.wifiBusy = 'conn';
  bridge.tool('wificonnect', { ssid, pass });
  renderWifi();
}
function askWifiPass(ssid, wrong) {
  S.wifiAsk = ssid;
  $('wifi-pw').hidden = false;
  $('wifi-pass').value = '';
  $('wifi-pass').placeholder = (wrong ? 'Şifre yanlış — ' : '') + ssid + ' şifresi';
  S.pinned = true; bridge.tool('focus', true); // yazabilmek için odak al, ada kapanmasın
  setTimeout(() => $('wifi-pass').focus(), 60);
  render();
}
$('wifi-go').onclick = () => { const p = $('wifi-pass').value; if (p.length >= 8 && S.wifiAsk) { $('wifi-pw').hidden = true; wifiConnect(S.wifiAsk, p); } else $('wifi-pass').placeholder = 'En az 8 karakter'; };
$('wifi-pass').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('wifi-go').click(); if (e.key === 'Escape') { $('wifi-pw').hidden = true; render(); } });
function onWifiConn(m) {
  S.wifiPending = null; S.wifiBusy = 'scan'; // yardımcı ardından listeyi yeniden gönderir
  const st = String(m.status || '');
  if (st === 'Success') notify({ title: 'Bağlandı', body: m.ssid, icon: 'wifi', color: '#30d158', duration: 2500 });
  else if (st === 'InvalidCredential') askWifiPass(m.ssid, !!S.wifiAsk && S.wifiAsk === m.ssid && $('wifi-pass').value !== '');
  else notify({ title: 'Bağlanamadı', body: `${m.ssid}: ${st}`, icon: 'wifiOff', color: '#ff453a', duration: 4000 });
  renderWifi();
}
function onWifi(m) { S.wifi = m; S.wifiBusy = null; renderWifi(); }

$('wifi-sw').onclick = () => S.radios && S.radios.wifi !== 'none' && bridge.tool('radio', { kind: 'wifi', on: S.radios.wifi !== 'on' });
$('bt-sw').onclick = () => S.radios && bridge.tool('radio', { kind: 'bt', on: S.radios.bt !== 'on' });
document.querySelectorAll('[data-settings]').forEach((el) => (el.onclick = () => bridge.tool('settings', el.dataset.settings)));
$('s-bt').onclick = () => showPage('bt');
$('s-net').onclick = () => S.radios && S.radios.wifi !== 'none' && showPage('wifi');

// ---------- RAM boşaltma ----------
function freeRam() {
  const t = document.querySelector('.tile[data-tool="ram"]');
  if (t) { t.classList.add('busy'); t.querySelector('.t-lb').textContent = '…'; setTimeout(() => { t.classList.remove('busy'); t.querySelector('.t-lb').textContent = 'RAM'; }, 2500); }
  bridge.tool('ram');
}
document.querySelector('#x-stats .stat:nth-child(2)').onclick = freeRam;
document.querySelector('#x-stats .stat:nth-child(2)').title = 'Tıkla: RAM boşalt';

// ---------- Mikrofon ----------
function onMic(m) {
  const prev = S.mic;
  S.mic = m;
  const off = !!(m.has && m.muted);
  document.querySelectorAll('[data-mic]').forEach((el) => { el.innerHTML = off ? ICON.micOff : ''; el.hidden = !off; });
  updateTiles();
  if (prev && prev.has && m.has && prev.muted !== m.muted) {
    notify({ title: m.muted ? 'Mikrofon kapalı' : 'Mikrofon açık', body: 'Tüm uygulamalar için', icon: m.muted ? 'micOff' : 'mic', color: m.muted ? '#ff453a' : '#30d158', duration: 1800 });
  }
  if (current === 'idle') render();
}

// ---------- Kapatma / uyku zamanlayıcısı ----------
let powerAction = 'shutdown';
function powerUI() {
  const p = S.power;
  if (p) powerAction = p.action;
  const verb = p && p.action === 'shutdown' ? 'kapanacak' : 'uyuyacak';
  if (p && p.download) {
    $('pw-time').textContent = p.download === 'active' ? 'İndiriliyor…' : 'İndirme bekleniyor';
    $('pw-sub').textContent = `İndirme bitince 10 dk sonra ${verb}`;
  } else {
    $('pw-time').textContent = p ? fmtTimer(p.at - Date.now()) : '—';
    $('pw-sub').textContent = p ? `sonra ${verb}` : 'Süre seçin';
  }
  $('pw-dl').classList.toggle('on', !!(p && p.download));
  $('pw-time').style.fontSize = p && p.download ? '26px' : '';
  document.querySelectorAll('#pw-actions .chip').forEach((c) => c.classList.toggle('on', c.dataset.act === powerAction));
  $('pw-cancel').hidden = !p;
}
document.querySelectorAll('#pw-actions .chip').forEach((c) => (c.onclick = () => {
  powerAction = c.dataset.act;
  // Çalışan zamanlayıcının türü değişirse kalan süreyle yeniden kur
  if (S.power && S.power.download) bridge.tool('power', { action: powerAction, download: true });
  else if (S.power) bridge.tool('power', { action: powerAction, min: Math.max(1 / 60, (S.power.at - Date.now()) / 60000) });
  powerUI();
}));
document.querySelectorAll('#pw-presets .chip').forEach((c) => (c.onclick = () => bridge.tool('power', { action: powerAction, min: +c.dataset.min })));
$('pw-cancel').onclick = () => bridge.tool('power', null);
$('pw-dl').onclick = () => bridge.tool('power', { action: powerAction, download: true });

// ---------- Döngü ----------
setInterval(() => {
  if (T.running) {
    if (T.endAt - Date.now() <= 0) timerDone();
    else if (S.visible) timerUI();
  }
  if ((S.hovered || S.pinned) && S.visible && S.page === 'home') updateProgress();
}, 250);
(function tickClock() {
  updateClock();
  if (S.power && !S.power.download) { updateTiles(); if (S.page === 'power') powerUI(); }
  setTimeout(tickClock, 1000 - (Date.now() % 1000) + 5);
})();

// ---------- Bağlantılar ----------
bridge.onSys((m) => {
  if (m.type === 'media') onMedia(m);
  else if (m.type === 'art') { onArt(m); updateMediaUI(); }
  else if (m.type === 'volume') onVolume(m);
  else if (m.type === 'outputs') { S.outputs = m.list || []; renderOutputs(); }
  else if (m.type === 'mic') onMic(m);
  else if (m.type === 'radios') onRadios(m);
  else if (m.type === 'devbatt') onDevBatt(m);
  else if (m.type === 'btdevs') { S.btdevs = m.list || []; renderBt(); }
  else if (m.type === 'btdisc') { if (!m.ok) notify({ title: 'Bağlantı kesilemedi', body: 'Windows isteği reddetti', icon: 'bt', color: '#ff453a', duration: 3500 }); }
  else if (m.type === 'btpaired') { S.btpaired = m.list || []; renderBtPage(); if (S.page === 'bt') render(); }
  else if (m.type === 'wifi') onWifi(m);
  else if (m.type === 'wificonn') onWifiConn(m);
  else if (m.type === 'tasks') onTasks(m);
  else if (m.type === 'freegames') { S.games = m; if (S.page === 'games') { renderGames(); render(); } }
  else if (m.type === 'apps') { S.apps = m; if (S.page === 'apps') renderApps(); }
});
bridge.toolGet('tasks').then((t) => { if (t && !S.tasks) onTasks(t); });
bridge.onWelcome && bridge.onWelcome(onWelcome);
bridge.toolGet('radios').then((r) => { if (r && !S.radios) onRadios(r); });
bridge.toolGet('devbatt').then((r) => { if (r) onDevBatt(r); });
bridge.onPower && bridge.onPower((p) => { S.power = p; powerUI(); updateTiles(); });
bridge.toolGet('power').then((p) => { S.power = p || null; powerUI(); updateTiles(); });
bridge.toolGet('mic').then((m) => { if (m && !S.mic) onMic(m); });
bridge.toolGet('volume').then((v) => { if (v && S.volume === null) onVolume(v); });
bridge.onNotify(notify);
bridge.onTimer((min) => timerStart(min));
bridge.onWeather(onWeather);
bridge.onCalendar(onCalendar);
bridge.onConfig((c) => {
  const toolsChanged = JSON.stringify([c.tools, c.customTools]) !== JSON.stringify([S.cfg.tools, S.cfg.customTools]);
  const pinsChanged = JSON.stringify(c.pinnedApps) !== JSON.stringify(S.cfg.pinnedApps);
  const seasonChanged = c.season !== S.cfg.season;
  S.cfg = { ...S.cfg, ...c };
  if (seasonChanged) applySeason();
  updateClock();
  if (pinsChanged) { renderDock(); if (S.page === 'apps') renderApps(); }
  if (toolsChanged) renderTools(); else updateTiles();
  $('x-stats').hidden = false;
  if (S.stats) onStats(S.stats);
  applyLook();
});
bridge.onStats(onStats);
bridge.onWallpaper(onWallpaper);
bridge.onGeometry(onGeometry);
bridge.onClipboard((list) => { S.clips = list || []; if (S.page === 'clipboard') renderClips(); });
let shownAt = 0;
bridge.onVisible((v) => {
  S.visible = v;
  if (v) shownAt = Date.now();
  document.body.classList.toggle('offscreen', !v);
  if (v) { updateClock(); timerUI(); updateMediaUI(); if (S.stats) onStats(S.stats); render(); }
});
bridge.onAppear(() => {
  document.body.classList.remove('appear'); void document.body.offsetWidth; document.body.classList.add('appear');
  followGlass();
});
bridge.toolGet('clipboard').then((l) => { S.clips = l || []; });

renderTools();
showPage('home', true);
updateNet();
updateMediaUI();
timerUI();
applyLook();

// ---------- Demo köprüsü: dosyayı tarayıcıda açınca sahte veriyle çalışır ----------
function makeDemoBridge() {
  const h = {};
  const on = (k) => (f) => (h[k] = h[k] || []).push(f);
  const emit = (k, v) => (h[k] || []).forEach((f) => f(v));
  let media = { type: 'media', active: true, app: 'Spotify.exe', title: 'Gece Yolculuğu', artist: 'Demo Sanatçı', status: 'Playing', canNext: true, canPrev: true, position: 42, duration: 214, updatedAt: Date.now() };
  let level = 0.45, muted = false, awake = false, notes = 'Alışveriş: süt, ekmek\nPazartesi sunum';
  const clips = ['https://example.com/belge', 'Toplantı notları — 3. madde', '#0A84FF'];
  setTimeout(() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 64, 64);
    g.addColorStop(0, '#ff5e9c'); g.addColorStop(1, '#5b3cff'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    emit('sys', { type: 'art', key: 'demo', data: c.toDataURL() });
    emit('sys', media);
    emit('sys', { type: 'volume', level, muted });
    emit('weather', { temp: 12.4, feels: 10.1, code: 2, isDay: true, max: 15, min: 7, city: 'İstanbul' });
    const now = new Date();
    const at = (dd, hh, mm) => +new Date(now.getFullYear(), now.getMonth(), now.getDate() + dd, hh, mm);
    emit('calendar', { configured: true, events: [
      { id: 'a', title: 'Ekip toplantısı', location: 'Meet', notes: 'Sprint planlaması ve demo hazırlığı', start: at(0, now.getHours() + 1, 0), end: at(0, now.getHours() + 2, 0), allDay: false },
      { id: 'b', title: 'Spor salonu', location: '', notes: '', start: at(2, 19, 0), end: at(2, 20, 30), allDay: false },
      { id: 'c', title: 'Annemin doğum günü', location: '', notes: 'Pasta siparişi ver', start: at(5, 0, 0), end: at(6, 0, 0), allDay: true },
    ] });
    // Demo duvar kâğıdı
    const w = document.createElement('canvas'); w.width = 480; w.height = 270;
    const wx = w.getContext('2d'); const wg = wx.createLinearGradient(0, 0, 480, 270);
    wg.addColorStop(0, '#1d3b72'); wg.addColorStop(0.5, '#7a3fa0'); wg.addColorStop(1, '#e0703a');
    wx.fillStyle = wg; wx.fillRect(0, 0, 480, 270);
    emit('geometry', { dx: 960 - innerWidth / 2, dy: 0, dw: 1920, dh: 1080 });
    emit('wallpaper', w.toDataURL());
    let cpu = 12;
    setInterval(() => {
      cpu = Math.max(2, Math.min(98, cpu + (Math.random() - 0.5) * 12));
      emit('stats', { cpu, memUsed: 9.3e9, memTotal: 17.1e9, rx: 120000 + Math.random() * 900000, tx: 20000 + Math.random() * 60000 });
    }, 2000);
  }, 300);
  document.body.style.background = 'linear-gradient(120deg, #1d3b72, #7a3fa0 50%, #e0703a)';
  return {
    onSys: on('sys'), onNotify: on('notify'), onTimer: on('timer'), onWeather: on('weather'), onCalendar: on('calendar'),
    onConfig: on('config'), onAppear: on('appear'), onVisible: on('visible'), onStats: on('stats'), onWallpaper: on('wallpaper'),
    onGeometry: on('geometry'), onClipboard: on('clipboard'), onBlur: on('blur'),
    openSettings: () => {},
    media: (cmd) => {
      if (cmd === 'toggle') media = { ...media, status: media.status === 'Playing' ? 'Paused' : 'Playing', position: mediaPosition(), updatedAt: Date.now() };
      else media = { ...media, title: cmd === 'next' ? 'Sonraki Parça' : 'Önceki Parça', position: 0, updatedAt: Date.now() };
      emit('sys', media);
    },
    setVolume: (v) => { level = v; emit('sys', { type: 'volume', level, muted }); },
    toggleMute: () => { muted = !muted; emit('sys', { type: 'volume', level, muted }); },
    setInteractive: () => {},
    tool: (name, arg) => {
      if (name === 'awake') { awake = !awake; emit('config', { awake }); }
      if (name === 'notes-save') notes = arg;
      if (name === 'clip-clear') { clips.length = 0; emit('clipboard', clips); }
    },
    toolGet: async (name) => (name === 'notes' ? notes : name === 'clipboard' ? clips : null),
    _emit: emit,
  };
}
