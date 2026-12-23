'use strict';
// ===== MOTOR: tela em pixels reais, entrada, áudio, UI, save =====
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const H = 224, T = 16;
let W = 400, SC = 1, DPR = 1, OX = 0, OY = 0, SAFE_L = 0, SAFE_R = 0;
// zoom das fases de plataforma: o mundo é desenhado numa janela menor (VW x VH) e ampliado na tela
const ZOOM = 1, VH = Math.round(H / ZOOM); let VW = 320;
// ALTA DEFINIÇÃO: tudo é desenhado com HD x HD pontos por pixel do jogo, então o traço mais fino tem meio pixel.
// O canvas guarda o tamanho lógico em width/height (o resto do código nem percebe) e o drawImage converte.
const HD = 2, rd = v => Math.round(v * HD) / HD;
function dim(c, w, h, k = HD) { delete c.width; delete c.height; w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); c.width = w * k; c.height = h * k; c.hd = k; for (const [k, v] of [['width', w], ['height', h]]) Object.defineProperty(c, k, { value: v, configurable: true }); return c; }
{ const D = CanvasRenderingContext2D.prototype, di = D.drawImage; D.drawImage = function (im, ...a) { const k = im.hd, s = k > HD && !this.imageSmoothingEnabled; if (s) { this.imageSmoothingEnabled = true; this.imageSmoothingQuality = 'high'; this.drawImage(im, ...a); this.imageSmoothingEnabled = false; return; } return !k ? di.call(this, im, ...a) : a.length === 2 ? di.call(this, im, a[0], a[1], im.width, im.height) : a.length === 8 ? di.call(this, im, a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], a[5], a[6], a[7]) : di.call(this, im, ...a); }; }
const bgc = document.createElement('canvas'), bgx = bgc.getContext('2d');
const buf = document.createElement('canvas'), bx = buf.getContext('2d');
const FONT = 'PS2P, "Courier New", monospace';

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  const ww = innerWidth, wh = innerHeight;
  W = Math.max(320, Math.min(480, Math.round(H * ww / wh)));
  SC = Math.min(ww / W, wh / H);
  OX = (ww - W * SC) / 2; OY = (wh - H * SC) / 2;
  cv.width = Math.round(ww * DPR); cv.height = Math.round(wh * DPR);
  VW = Math.round(W * VH / H); for (const [c, g] of [[buf, bx], [bgc, bgx]]) { dim(c, W, H); g.scale(HD, HD); g.imageSmoothingEnabled = false; }
  // área segura do iPhone (notch) em pixels do jogo
  const cs = getComputedStyle(document.documentElement);
  SAFE_L = Math.max(0, (parseFloat(cs.getPropertyValue('--sal')) || 0) - OX) / SC;
  SAFE_R = Math.max(0, (parseFloat(cs.getPropertyValue('--sar')) || 0) - OX) / SC;
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);
const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function mulberry(seed) {
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function mkCanvas(w, h) { const c = dim(document.createElement('canvas'), w, h), g = c.getContext('2d'); g.scale(HD, HD); g.imageSmoothingEnabled = false; return [c, g]; }

// ===== ENTRADA =====
const keys = {};
let touches = [], taps = [], mouseDown = false;
function toL(cx, cy) { return { x: (cx - OX) / SC, y: (cy - OY) / SC }; }
const listT = e => [...e.touches].map(t => ({ id: t.identifier, ...toL(t.clientX, t.clientY) }));
cv.addEventListener('touchstart', e => { e.preventDefault(); initAudio(); for (const t of e.changedTouches) taps.push(toL(t.clientX, t.clientY)); touches = listT(e); }, { passive: false });
for (const ev of ['touchmove', 'touchend', 'touchcancel']) cv.addEventListener(ev, e => { e.preventDefault(); touches = listT(e); }, { passive: false });
cv.addEventListener('mousedown', e => { initAudio(); mouseDown = true; const p = toL(e.clientX, e.clientY); taps.push(p); touches = [{ id: 'm', ...p }]; });
cv.addEventListener('mousemove', e => { if (mouseDown) touches = [{ id: 'm', ...toL(e.clientX, e.clientY) }]; });
addEventListener('mouseup', () => { mouseDown = false; touches = []; });
addEventListener('keydown', e => { initAudio(); if (!keys[e.code]) keys['_' + e.code] = true; keys[e.code] = true; if (e.code === 'Escape') window.onBack && onBack(); });
addEventListener('keyup', e => { keys[e.code] = false; });
const pressedKey = c => { const v = keys['_' + c]; keys['_' + c] = false; return v; };

// ===== JOYSTICK (a pé e voando): encoste no lado esquerdo da tela; o direcional nasce embaixo do dedo =====
const STICK = { id: null, bx: 0, by: 0, x: 0, y: 0, r: 26 };
const stickHome = () => ({ x: SAFE_L + 50, y: H - 48 });
// devolve a direção com força de 0 a 1 (joystick ou teclado): quem usa decide a velocidade, então ninguém atravessa a tela num arrasto
function pilot() {
  let t = touches.find(p => p.id === STICK.id); const h = stickHome();
  if (!t) { STICK.id = null; t = touches.find(p => p.x < W * .45 && p.y > 40); if (t) { const near = Math.hypot(t.x - h.x, t.y - h.y) < 44; STICK.id = t.id; STICK.bx = near ? h.x : clamp(t.x, SAFE_L + 34, W * .45); STICK.by = near ? h.y : clamp(t.y, 60, H - 34); } }
  STICK.x = STICK.y = 0;
  if (t) { const dx = t.x - STICK.bx, dy = t.y - STICK.by, d = Math.hypot(dx, dy), m = clamp((d / STICK.r - .16) / .84, 0, 1); if (m > 0) { STICK.x = dx / d * m; STICK.y = dy / d * m; } }
  const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), ky = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if (kx || ky) { const l = Math.hypot(kx, ky); return { x: kx / l, y: ky / l }; } return { x: STICK.x, y: STICK.y };
}
function drawStick() {
  const h = stickHome(), on = STICK.id !== null, x = on ? STICK.bx : h.x, y = on ? STICK.by : h.y;
  ctx.fillStyle = 'rgba(20,24,60,.35)'; ctx.beginPath(); ctx.arc(x, y, STICK.r + 6, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,255,255,${on ? .8 : .45})`; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 4; k++) { const a = k * 1.5708; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 29, y + Math.sin(a) * 29); ctx.lineTo(x + Math.cos(a + .2) * 23, y + Math.sin(a + .2) * 23); ctx.lineTo(x + Math.cos(a - .2) * 23, y + Math.sin(a - .2) * 23); ctx.fill(); }
  ctx.fillStyle = on ? 'rgba(255,220,80,.9)' : 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(x + STICK.x * STICK.r, y + STICK.y * STICK.r, 13, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(20,12,40,.7)'; ctx.stroke();
}

// ===== ÁUDIO: efeitos + música chiptune com agendador =====
let AC = null, master = null, musicGain = null, musicOn = true;
function initAudio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination);
      musicGain = AC.createGain(); musicGain.gain.value = .55; musicGain.connect(master);
    } catch (e) { }
  }
  if (AC && AC.state === 'suspended') AC.resume();
}
function tone(f1, f2, dur, type = 'square', vol = .08, delay = 0, out) {
  if (!AC) return;
  const t0 = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t0); if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(out || master); o.start(t0); o.stop(t0 + dur + .02);
}
let noiseBuf = null;
function noise(dur, vol = .15, freq = 1200) {
  if (!AC) return;
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(); s.stop(AC.currentTime + dur);
}
function sfx(n) {
  switch (n) {
    case 'jump': tone(300, 700, .12, 'square', .05); break;
    case 'coin': tone(1046, 1046, .05, 'square', .04); tone(1568, 1568, .1, 'square', .04, .05); break;
    case 'gem': tone(1200, 2400, .15, 'triangle', .07); break;
    case 'part': [784, 988, 1318].forEach((f, i) => tone(f, f, .1, 'square', .05, i * .06)); break;
    case 'stomp': tone(500, 150, .12, 'square', .07); break;
    case 'hit': tone(220, 70, .1, 'sawtooth', .07); noise(.08, .08, 3000); break;
    case 'hurt': tone(180, 50, .3, 'sawtooth', .09); break;
    case 'boom': noise(.5, .25, 800); tone(120, 30, .4, 'square', .08); break;
    case 'shot': tone(900, 400, .06, 'square', .025); break;
    case 'click': tone(660, 990, .05, 'square', .04); break;
    case 'spring': tone(260, 1100, .22, 'square', .05); tone(520, 1500, .18, 'triangle', .05, .04); break;
    case 'dash': noise(.25, .12, 2400); tone(200, 800, .2, 'sawtooth', .04); break;
    case 'spin': tone(200, 900, .2, 'triangle', .07); break;
    case 'power': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f, .18, 'square', .05, i * .06)); break;
    case 'lvl': [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .15, 'square', .05, i * .08)); break;
    case 'win': [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, f, .2, 'triangle', .08, i * .11)); break;
    case 'pull': tone(150, 1800, .9, 'triangle', .07); break;
    case 'ssr': [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => tone(f, f, .3, 'square', .05, i * .07)); break;
    case 'check': tone(523, 1046, .25, 'triangle', .07); break;
    case 'super': noise(1.2, .2, 600); [196, 262, 330, 392, 523, 659, 784, 1046].forEach((f, i) => tone(f, f * 1.01, .25, 'sawtooth', .05, i * .1)); break;
    case 'charge': tone(100, 600, .5, 'sawtooth', .04); break;
  }
}
// trilhas originais: [bpm, raiz(MIDI), baixo(por colcheia), melodia(por colcheia)], -1 = pausa
const TRACKS = {
  title: [112, 57, [0, -1, 0, 12, 5, -1, 5, 17, 7, -1, 7, 19, 3, -1, 5, 7], [12, -1, 16, 19, 24, -1, 19, -1, 21, -1, 19, 17, 16, -1, 14, -1, 12, -1, 16, 19, 24, -1, 26, 28, 26, -1, 24, -1, 19, -1, -1, -1]],
  map: [96, 60, [0, -1, 7, -1, 5, -1, 7, -1, 9, -1, 7, -1, 5, -1, 4, -1], [12, -1, 14, 16, -1, 19, -1, 16, 14, -1, 12, -1, 9, -1, -1, -1, 12, -1, 14, 16, -1, 21, -1, 19, 16, -1, 14, -1, 12, -1, -1, -1]],
  rua: [140, 55, [0, 0, 12, 0, 5, 5, 17, 5, 7, 7, 19, 7, 5, 5, 7, 7], [12, -1, 12, 14, 16, -1, 14, 12, 9, -1, 9, 12, 14, -1, -1, -1, 12, -1, 12, 14, 16, -1, 19, 16, 14, -1, 12, -1, 16, -1, -1, -1]],
  planeta: [132, 53, [0, 7, 12, 7, 3, 10, 15, 10, 5, 12, 17, 12, 7, 14, 19, 14], [19, -1, 22, -1, 24, 22, 19, -1, 15, -1, 17, 19, -1, -1, 17, -1, 19, -1, 22, -1, 24, 27, 26, -1, 24, -1, 22, -1, 19, -1, -1, -1]],
  espaco: [120, 50, [0, -1, -1, 0, 7, -1, -1, 7, 8, -1, -1, 8, 7, -1, 5, -1], [24, 19, 15, 19, 24, 19, 15, 19, 22, 17, 14, 17, 22, 17, 14, 17, 20, 15, 12, 15, 20, 15, 12, 15, 19, 14, 11, 14, 19, 22, 26, 31]],
  chefe: [160, 52, [0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 3, 3, 1, 1], [12, 13, 12, -1, 15, -1, 12, -1, 18, 17, 15, -1, 13, -1, 12, -1, 12, 13, 12, -1, 15, -1, 19, -1, 18, -1, 17, 15, 13, -1, -1, -1]],
  super: [168, 57, [0, 0, 12, 0, 0, 0, 12, 0, 5, 5, 17, 5, 7, 7, 19, 7], [24, -1, 24, 26, 28, -1, 31, -1, 29, 28, 26, -1, 24, -1, 19, 21, 24, -1, 24, 26, 28, -1, 33, -1, 31, -1, 29, 31, 33, -1, 36, -1]],
  fim: [80, 60, [0, -1, 7, -1, 9, -1, 5, -1, 0, -1, 7, -1, 5, -1, 7, -1], [16, -1, -1, 14, 12, -1, 14, -1, 16, -1, 19, -1, 17, -1, 16, -1, 14, -1, -1, 12, 9, -1, 12, -1, 14, -1, 16, -1, 12, -1, -1, -1]],
};
// timbre próprio de cada trilha: [baixo, melodia]
const TRACK_INST = { title: ['slap', 'chip'], map: ['organ', 'bell'], rua: ['sub808', 'pluck'], planeta: ['slap', 'fm'], espaco: ['acid', 'pad'], chefe: ['guitar', 'super'], super: ['acid', 'guitar'], fim: ['organ', 'fm'] };
let track = null, trackStep = 0, nextNote = 0;
function playMusic(name) { if (track === name) return; track = name; trackStep = 0; nextNote = AC ? AC.currentTime + .05 : 0; }
const mf = n => 440 * Math.pow(2, (n - 69) / 12);
function musicTick() {
  if (!AC || !track || !musicOn) return;
  const [bpm, root, bass, lead] = TRACKS[track], step = 60 / bpm / 2;
  if (nextNote < AC.currentTime - .5) nextNote = AC.currentTime;
  while (nextNote < AC.currentTime + .12) {
    const b = bass[trackStep % bass.length], l = lead[trackStep % lead.length];
    const I = TRACK_INST[track], syn = typeof synth === 'function' && I;
    if (b >= 0) { if (syn) synth(nextNote, mf(root - 12 + b), step * .9, I[0], .1, musicGain); else tone(mf(root - 12 + b), mf(root - 12 + b), step * .9, 'triangle', .12, nextNote - AC.currentTime, musicGain); }
    if (l >= 0) { if (syn) synth(nextNote, mf(root + l), step * .8, I[1], .055, musicGain); else tone(mf(root + l), mf(root + l), step * .8, 'square', .035, nextNote - AC.currentTime, musicGain); }
    if (trackStep % 4 === 2 && track !== 'fim') tone(mf(root + 36), mf(root + 30), .03, 'square', .012, nextNote - AC.currentTime, musicGain);
    trackStep++; nextNote += step;
  }
}

// ===== SAVE =====
const SKEY = 'resgate_estrelas_v1';
const DEF = { gems: 500, pets: {}, pet: null, parts: {}, ship: false, nave: 0, cleared: {}, frags: [0, 0, 0, 0, 0, 0], gold: [0, 0, 0], endings: {}, pity: 0, pulls: 0, intro: false, supNotaA: false, rhy: {}, rhyOff: 0 };
let S;
function loadSave() { S = JSON.parse(JSON.stringify(DEF)); try { Object.assign(S, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { } if (S.coins) { S.gems += Math.ceil(S.coins / 5); } for (const k of ['coins', 'xp', 'lvl', 'wrench', 'armor', 'cannon']) delete S[k]; } // saves antigos: moedas guardadas viram gemas
function save() { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) { } }
loadSave();

// ===== UI em estilo 16-bit =====
const ICON_RE = /[●⚙¤✦✔♦]/;
function txt(s, x, y, size = 8, col = '#fff', align = 'left', g = ctx) {
  g.font = size + 'px ' + FONT; g.textBaseline = 'middle';
  const o = Math.max(1, size / 8);
  if (!ICON_RE.test(s)) { g.textAlign = align; g.fillStyle = '#000'; g.fillText(s, x + o, y + o); g.fillStyle = col; g.fillText(s, x, y); return; }
  // fonte monoespaçada: cada caractere ocupa 'cw'; ícones viram sprites
  const ic = { '●': SPR.coin[0], '⚙': SPR.part, '¤': SPR.gold, '✦': SPR.frag, '✔': SPR.check, '♦': SPR.gem };
  const cw = g.measureText('M').width || size, chars = [...s];
  let cx = align === 'center' ? x - chars.length * cw / 2 : align === 'right' ? x - chars.length * cw : x;
  g.textAlign = 'left'; g.imageSmoothingEnabled = false;
  for (const ch of chars) {
    const im = ic[ch];
    if (im) { const k = size / Math.max(im.width, im.height) * 1.15; g.drawImage(im, cx + (cw - im.width * k) / 2, y - im.height * k / 2, im.width * k, im.height * k); }
    else { g.fillStyle = '#000'; g.fillText(ch, cx + o, y + o); g.fillStyle = col; g.fillText(ch, cx, y); }
    cx += cw;
  }
}
function panel(x, y, w, h, fill = '#101848', edge = '#ffffff', inner = '#4060d0') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = edge; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = inner; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = fill; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
}
const inR = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function btn(x, y, w, h, label, col = '#3050c8', size = 8, enabled = true) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  size = Math.max(5, Math.min(size, Math.floor((w - 6) / label.length)));
  const pr = enabled && touches.some(p => inR(p, x, y, w, h));
  const c = enabled ? col : '#505060';
  ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = pr ? shade(c, -50) : shade(c, 70); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = pr ? shade(c, 40) : shade(c, -60); ctx.fillRect(x + 2, y + 2, w - 2, h - 2);
  ctx.fillStyle = pr ? shade(c, -20) : c; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  txt(label, x + w / 2 + (pr ? 1 : 0), y + h / 2 + 1 + (pr ? 1 : 0), size, enabled ? '#fff' : '#9898a8', 'center');
  if (!enabled) return false;
  for (const p of taps) if (inR(p, x, y, w, h)) { taps = []; sfx('click'); return true; }
  return false;
}
function tapIn(x, y, w, h) { for (const p of taps) if (inR(p, x, y, w, h)) { taps = []; return true; } return false; }
function wrapTxt(s, maxW, size = 8) {
  const max = Math.floor(maxW / size), out = []; let line = '';
  for (const w of s.split(' ')) { const t = line ? line + ' ' + w : w; if (t.length > max && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
function bar(x, y, w, h, v, col, back = '#200818') {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = back; ctx.fillRect(x, y, w, h);
  const fw = Math.round(w * clamp(v, 0, 1));
  ctx.fillStyle = col; ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y, fw, 1);
}
