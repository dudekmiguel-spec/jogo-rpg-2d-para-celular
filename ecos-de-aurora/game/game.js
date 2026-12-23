'use strict';
// ================= ECOS DE AURORA =================
// Plataforma 2D + RPG + gacha, 100% offline. Tudo desenhado em código (sem assets externos).

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const H = 270, T = 16, GRAV = 980, JV = 330, Z = 1.5; // Z = zoom da câmera
let W = 480, SC = 1, DPR = 1, OX = 0, OY = 0;
const buf = document.createElement('canvas'), bx = buf.getContext('2d');

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  const ww = innerWidth, wh = innerHeight;
  W = Math.max(400, Math.min(640, Math.round(H * ww / wh)));
  SC = Math.min(ww / W, wh / H);
  OX = (ww - W * SC) / 2; OY = (wh - H * SC) / 2;
  cv.width = Math.round(ww * DPR); cv.height = Math.round(wh * DPR);
  buf.width = W; buf.height = H;
}
addEventListener('resize', resize); resize();

function mulberry(seed) {
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);

// ================= DADOS =================
const HEROES = [
  { id: 'kai', name: 'Kai', rar: 1, col: '#e8553d', hair: '#3a2a1a', hp: 60, atk: 5, def: 1, spd: 1, sk: 'dash', dj: 0, desc: 'Espadachim equilibrado.' },
  { id: 'bruma', name: 'Bruma', rar: 1, col: '#6fa8dc', hair: '#e0e0ff', hp: 50, atk: 6, def: 0, spd: 1, sk: 'bolt', dj: 0, desc: 'Maga da névoa.' },
  { id: 'tito', name: 'Tito', rar: 1, col: '#8bc34a', hair: '#5d4037', hp: 72, atk: 4, def: 2, spd: .95, sk: 'heal', dj: 0, desc: 'Curandeiro da vila.' },
  { id: 'lina', name: 'Lina', rar: 1, col: '#f4b400', hair: '#222222', hp: 66, atk: 5, def: 2, spd: 1, sk: 'shield', dj: 0, desc: 'Guardiã do portão.' },
  { id: 'ravi', name: 'Ravi', rar: 2, col: '#9c27b0', hair: '#ffffff', hp: 78, atk: 8, def: 2, spd: 1.05, sk: 'nova', dj: 0, desc: 'Monge das estrelas.' },
  { id: 'mel', name: 'Mel', rar: 2, col: '#ff80ab', hair: '#ffd54f', hp: 62, atk: 9, def: 1, spd: 1.1, sk: 'bolt', dj: 1, desc: 'Arqueira saltitante.' },
  { id: 'zuri', name: 'Zuri', rar: 2, col: '#00bfa5', hair: '#111111', hp: 82, atk: 8, def: 3, spd: 1.15, sk: 'dash', dj: 1, desc: 'Ninja do vento.' },
  { id: 'oto', name: 'Oto', rar: 2, col: '#8d6e63', hair: '#ff7043', hp: 105, atk: 7, def: 5, spd: .9, sk: 'shield', dj: 0, desc: 'Gigante gentil.' },
  { id: 'aurora', name: 'Aurora', rar: 3, col: '#fff176', hair: '#ff8a65', hp: 115, atk: 13, def: 4, spd: 1.15, sk: 'nova', dj: 1, desc: 'A última luz do céu.' },
  { id: 'draco', name: 'Draco', rar: 3, col: '#d32f2f', hair: '#212121', hp: 125, atk: 15, def: 5, spd: 1.05, sk: 'bolt', dj: 1, desc: 'Cavaleiro-dragão.' },
  { id: 'selene', name: 'Selene', rar: 3, col: '#b39ddb', hair: '#eceff1', hp: 135, atk: 11, def: 6, spd: 1.1, sk: 'heal', dj: 1, desc: 'Sacerdotisa da lua.' },
];
const HERO = Object.fromEntries(HEROES.map(h => [h.id, h]));
const SKILLS = {
  dash: 'Investida: avança cortando tudo (2x dano).',
  bolt: 'Raio: dispara um projétil (3x dano).',
  heal: 'Cura: recupera 40% da vida.',
  shield: 'Escudo: invencível por 3s, fere ao tocar.',
  nova: 'Nova: explosão em área (4x dano).',
};
const RAR_COL = ['', '#90caf9', '#ce93d8', '#ffd54f'];
const RAR_NAME = ['', 'R', 'SR', 'SSR'];

const STAGES = [
  { name: 'Floresta Sussurrante', sky: ['#16324f', '#6fb3d2'], hill: '#2e5d3a', gr: '#5fa83a', dirt: '#5b3a1e', plat: '#8d6e63', n: 8, seed: 11, m: 1 },
  { name: 'Cavernas de Cristal', sky: ['#07071a', '#261a45'], hill: '#1c1640', gr: '#7c8fe0', dirt: '#2c2c54', plat: '#7986cb', n: 10, seed: 23, m: 1.6 },
  { name: 'Ruínas Celestes', sky: ['#f28b82', '#ffe0b2'], hill: '#d7a9a0', gr: '#f5f5f5', dirt: '#9e9e9e', plat: '#bcaaa4', n: 12, seed: 37, m: 2.4 },
  { name: 'Torre Sombria', sky: ['#000000', '#3b0a45'], hill: '#1f0526', gr: '#8e44ad', dirt: '#1a0033', plat: '#6a1b9a', n: 13, seed: 41, m: 3.3 },
  { name: 'Trono da Rainha', sky: ['#120000', '#4a0010'], hill: '#2a0008', gr: '#b71c1c', dirt: '#2b0a0a', plat: '#7f1d1d', boss: true, m: 4 },
];

const NPCS = [
  { name: 'Raposa Ferida', col: '#ff9800', text: ['Uma raposa prateada está presa numa armadilha.', 'Ela te olha com olhos que parecem humanos...'],
    opts: [{ t: 'Libertar a raposa', k: 1, msg: 'A raposa lambe sua mão e some na névoa. Você sente paz.' },
           { t: 'Vender a pele (+80 gemas)', k: -1, gems: 80, msg: 'Você ganha 80 gemas. A floresta inteira silencia.' }] },
  { name: 'Mineiro Preso', col: '#ffb74d', text: ['Um mineiro está preso sob as rochas.', 'Ao lado dele, um saco cheio de ouro.'],
    opts: [{ t: 'Salvar o mineiro', k: 1, msg: '"Obrigado! A Rainha nem sempre foi má... ela perdeu alguém."' },
           { t: 'Pegar o ouro (+300 moedas)', k: -1, coins: 300, msg: 'Você some com o ouro. Os gritos ecoam pela caverna.' }] },
  { name: 'Espírito Guardião', col: '#80deea', text: ['Uma voz antiga ecoa entre as ruínas:', '"Aceite o poder das sombras e nada te deterá."'],
    opts: [{ t: 'Aceitar o poder (+5 ATQ)', k: -2, msg: 'Uma energia fria corre em suas veias. Você está mais forte... e mais vazio.' },
           { t: 'Recusar', k: 1, msg: '"Seu coração é forte. Os Cristais da Memória vão te guiar."' }] },
  { name: 'Eco da Rainha', col: '#f48fb1', text: ['Uma memória flutua: uma menina chora sobre uma aurora apagada.', 'É a Rainha, muito antes da escuridão.'],
    opts: [{ t: 'Prometer salvá-la', k: 1, msg: 'A memória sorri e se desfaz em luz.' },
           { t: 'Jurar vingança', k: -1, msg: 'A memória se quebra como vidro.' }] },
];

const ENDINGS = {
  verdadeiro: { t: 'Final Verdadeiro', s: 'A Aurora Renasce', c: '#ffd54f', txt: ['Os quatro Cristais da Memória brilham juntos.', 'A Rainha lembra quem era: Lúmen, guardiã da aurora.', 'A escuridão se desfaz e o céu volta a ter cor.', 'Pela primeira vez em cem anos, amanhece.'] },
  luz: { t: 'Final da Luz', s: 'Redenção', c: '#81d4fa', txt: ['Você estende a mão para a Rainha.', 'Ela hesita... e aceita.', 'O reino ainda carrega cicatrizes,', 'mas agora existe esperança. (Faltam Cristais da Memória...)'] },
  traicao: { t: 'Final Traído', s: 'A Coroa Partida', c: '#ef9a9a', txt: ['Você poupa a Rainha, mas suas mãos estão sujas.', 'Ela vê a escuridão em você e sorri.', '"Você é igual a mim." A torre desaba.', 'Ninguém sabe quem saiu dos escombros.'] },
  solitario: { t: 'Final Solitário', s: 'Vitória Vazia', c: '#b0bec5', txt: ['A Rainha cai e o trono fica vazio.', 'O povo comemora, mas você sente falta de algo.', 'Talvez houvesse outro caminho...', 'O céu continua cinza.'] },
  sombrio: { t: 'Final Sombrio', s: 'O Novo Tirano', c: '#ce93d8', txt: ['Você destrói a Rainha e toca a coroa.', 'As sombras finalmente encontram um novo dono.', 'O reino se ajoelha diante de você.', 'Uma nova escuridão começa.'] },
};
const END_ORDER = ['verdadeiro', 'luz', 'traicao', 'solitario', 'sombrio'];

// ================= SAVE =================
const SKEY = 'ecos_aurora_save_v1';
const DEF = { gems: 500, coins: 0, xp: 0, lvl: 1, heroes: { kai: 1 }, active: 'kai', cleared: 0, crystals: [0, 0, 0, 0], choices: [-1, -1, -1, -1], met: [0, 0, 0, 0], endings: {}, pity: 0, pulls: 0, weapon: 0, armor: 0, first: [0, 0, 0, 0, 0] };
let S;
function loadSave() {
  S = JSON.parse(JSON.stringify(DEF));
  try { Object.assign(S, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { }
}
function save() { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) { } }
loadSave();
const karma = () => S.choices.reduce((a, c, i) => a + (c >= 0 ? NPCS[i].opts[c].k : 0), 0);
const crystalCount = () => S.crystals.filter(Boolean).length;

function stats() {
  const h = HERO[S.active] || HERO.kai, st = 1 + 0.12 * ((S.heroes[h.id] || 1) - 1);
  return {
    h, mhp: Math.round((h.hp + (S.lvl - 1) * 6 + S.armor * 12) * st),
    atk: Math.round((h.atk + (S.lvl - 1) + S.weapon * 2 + (S.choices[2] === 0 ? 5 : 0)) * st),
    def: Math.round((h.def + (S.lvl - 1) * 0.4 + S.armor * 0.5) * st), spd: h.spd, sk: h.sk, dj: h.dj,
  };
}
const xpNeed = () => 15 * S.lvl + 10;

// ================= ÁUDIO (WebAudio sintetizado) =================
let AC = null, musicOn = true, musicT = 0, musicStep = 0;
function initAudio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
  if (AC && AC.state === 'suspended') AC.resume();
}
function tone(f1, f2, dur, type = 'square', vol = .08, delay = 0) {
  if (!AC) return;
  const t0 = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + .02);
}
function sfx(n) {
  switch (n) {
    case 'jump': tone(280, 560, .12, 'square', .05); break;
    case 'coin': tone(988, 1318, .09, 'square', .04); break;
    case 'gem': tone(1200, 2400, .15, 'triangle', .07); break;
    case 'hit': tone(220, 60, .1, 'sawtooth', .07); break;
    case 'hurt': tone(160, 50, .25, 'sawtooth', .09); break;
    case 'kill': tone(400, 80, .2, 'square', .06); break;
    case 'click': tone(660, 880, .05, 'square', .04); break;
    case 'skill': tone(300, 1200, .25, 'triangle', .08); break;
    case 'lvl': [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .15, 'square', .05, i * .08)); break;
    case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f, .2, 'triangle', .07, i * .1)); break;
    case 'pull': tone(200, 1600, .8, 'triangle', .07); break;
    case 'ssr': [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, f, .3, 'triangle', .08, i * .07)); break;
    case 'flag': tone(523, 1046, .3, 'triangle', .06); break;
  }
}
// trilha simples em loop (baixo + arpejo), muda de tom por fase
const SONG = [0, 0, 7, 7, 5, 5, 3, 3];
function music(dt, root) {
  if (!AC || !musicOn) return;
  musicT -= dt;
  if (musicT > 0) return;
  musicT = .22;
  const step = musicStep++ % 32, bar = SONG[(step >> 2) % 8];
  const f = root * Math.pow(2, bar / 12);
  if (step % 2 === 0) tone(f / 2, f / 2, .2, 'triangle', .035);
  const arp = [0, 4, 7, 12][step % 4];
  tone(f * Math.pow(2, arp / 12), f * Math.pow(2, arp / 12), .12, 'square', .012);
}

// ================= INPUT =================
const keys = {};
let touches = [], taps = [], mouseDown = false;
function toL(cx, cy) { return { x: (cx - OX) / SC, y: (cy - OY) / SC }; }
cv.addEventListener('touchstart', e => { e.preventDefault(); initAudio(); for (const t of e.changedTouches) taps.push(toL(t.clientX, t.clientY)); touches = [...e.touches].map(t => toL(t.clientX, t.clientY)); }, { passive: false });
for (const ev of ['touchmove', 'touchend', 'touchcancel'])
  cv.addEventListener(ev, e => { e.preventDefault(); touches = [...e.touches].map(t => toL(t.clientX, t.clientY)); }, { passive: false });
cv.addEventListener('mousedown', e => { initAudio(); mouseDown = true; const p = toL(e.clientX, e.clientY); taps.push(p); touches = [p]; });
cv.addEventListener('mousemove', e => { if (mouseDown) touches = [toL(e.clientX, e.clientY)]; });
addEventListener('mouseup', () => { mouseDown = false; touches = []; });
addEventListener('keydown', e => { initAudio(); keys[e.code] = true; if (e.code === 'Escape') onBack(); });
addEventListener('keyup', e => { keys[e.code] = false; });

// ================= HELPERS DE UI =================
function font(size, bold = true) { return (bold ? 'bold ' : '') + size + 'px "Trebuchet MS",Verdana,sans-serif'; }
function txt(s, x, y, size = 10, col = '#fff', align = 'left', g = ctx) {
  g.font = font(size); g.textAlign = align; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,.65)'; g.fillText(s, x + 1, y + 1);
  g.fillStyle = col; g.fillText(s, x, y);
}
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function panel(x, y, w, h, col = 'rgba(15,12,40,.85)', stroke = '#7e6fd8') {
  rr(ctx, x, y, w, h, 6); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = stroke; ctx.stroke();
}
const inR = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
function btn(x, y, w, h, label, col = '#4a3fb5', size = 11, enabled = true) {
  const pressed = enabled && touches.some(p => inR(p, x, y, w, h));
  rr(ctx, x, y + (pressed ? 1 : 0), w, h, 6);
  const gr = ctx.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, enabled ? col : '#444'); gr.addColorStop(1, enabled ? shade(col, -40) : '#2a2a2a');
  ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = enabled ? shade(col, 60) : '#555'; ctx.stroke();
  txt(label, x + w / 2, y + h / 2 + (pressed ? 1 : 0), size, enabled ? '#fff' : '#888', 'center');
  if (!enabled) return false;
  for (const p of taps) if (inR(p, x, y, w, h)) { taps = []; sfx('click'); return true; }
  return false;
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function wrap(s, maxW, size) {
  ctx.font = font(size); const out = []; let line = '';
  for (const w of s.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
function drawGem(g, x, y, s = 5) {
  g.fillStyle = '#4dd0e1'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.fill();
  g.fillStyle = '#e0f7fa'; g.fillRect(x - s * .3, y - s * .5, s * .4, s * .4);
}
function drawCoin(g, x, y, s = 4) {
  g.fillStyle = '#c79100'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
  g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(x - .5, y - .5, s * .75, 0, 7); g.fill();
}
function currencyBar() {
  panel(W - 170, 6, 164, 20);
  drawGem(ctx, W - 158, 16); txt('' + S.gems, W - 148, 16, 10, '#b2ebf2');
  drawCoin(ctx, W - 82, 16); txt('' + S.coins, W - 73, 16, 10, '#ffe082');
}

// ================= DESENHO DE PERSONAGENS =================
function drawHero(g, h, x, y, face, t, st) {
  g.save(); g.translate(Math.round(x + 5), Math.round(y)); g.scale(face, 1);
  const run = st === 'run' ? Math.sin(t * 16) * 2 : 0;
  if (h.rar === 3) { g.fillStyle = '#ffd54f'; g.fillRect(-6, 5, 3, 7 + Math.abs(run)); }
  if (h.rar === 2) { g.fillStyle = shade(h.col, -50); g.fillRect(-6, 5, 2, 6); }
  g.fillStyle = '#2b2b3a';
  g.fillRect(-4, 10, 3, 4 + (run > 0 ? -1 : 0)); g.fillRect(1, 10, 3, 4 + (run < 0 ? -1 : 0));
  if (st === 'jump') { g.fillRect(-4, 10, 3, 3); }
  g.fillStyle = h.col; g.fillRect(-4, 5, 8, 6);
  g.fillStyle = shade(h.col, -60); g.fillRect(-4, 9, 8, 1);
  g.fillStyle = '#f1c27d'; g.fillRect(-3, 0, 7, 6);
  g.fillStyle = h.hair; g.fillRect(-4, -1, 8, 3); g.fillRect(-4, 1, 2, 4);
  g.fillStyle = '#111'; g.fillRect(2, 2, 1, 2);
  if (st === 'atk') {
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2;
    g.beginPath(); g.arc(4, 6, 13, -1.2, 1.1); g.stroke();
    g.fillStyle = '#cfd8dc'; g.fillRect(4, 5, 12, 2);
  } else { g.fillStyle = '#cfd8dc'; g.fillRect(-5, 2, 1, 9); g.fillStyle = '#795548'; g.fillRect(-6, 9, 3, 1); }
  g.restore();
}
function heroIcon(h, cx, cy, s, t = 0, owned = true) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  if (!owned) { ctx.globalAlpha = .9; drawHero(ctx, { ...h, col: '#222', hair: '#111', rar: 0 }, -5, -7, 1, t, 'idle'); }
  else drawHero(ctx, h, -5, -7 + Math.sin(t * 3) * .5, 1, t, 'idle');
  ctx.restore();
}

// ================= FASES (blocos montados) =================
const CH = {
  start: ['............', '............', '..P.........', '############', '############'],
  exit: ['............', '.......E....', '############', '############'],
  check: ['............', '.....F......', '############', '############'],
  npc: ['............', '.....N......', '############', '############'],
  crystal: [
    '..........K.', '.........---', '............', '............', '.....---....', '............',
    '............', '..---.......', '............', '.......s....', '############', '############'],
};
const POOL = [
  ['............', '...o.o.o....', '............', '.......s....', '############', '############'],
  ['............', '....ooo.....', '............', '............', '#####...####', '#####...####'],
  ['............', '.....ooo....', '............', '....-----...', '............', '###^^^^^^###', '############'],
  ['............', '.......o....', '......===...', '....o.......', '...===......', '............', '############', '############'],
  ['............', '.....b......', '............', '..o.....o...', '............', '............', '############', '############'],
  ['............', '....ooo.....', '............', '....---.....', '............', '##.......###', '##.......###'],
  ['............', '..o......o..', '............', '....s...s...', '############', '############'],
  ['............', '.....ooo....', '............', '....####....', '....####....', '############', '############'],
  ['............', '.......C....', '......===...', '............', '...---......', '............', '############', '############'],
  ['............', '.....b......', '...o....o...', '............', '..---..---..', '............', '##^^^^^^^^##', '############'],
  ['............', '.....*......', '....===.....', '............', '......s.....', '############', '############'],
];
const LH = 17;
function normChunk(c) {
  const w = Math.max(...c.map(r => r.length));
  const rows = c.map(r => r.padEnd(w, '.'));
  while (rows.length < LH) rows.unshift('.'.repeat(w));
  return rows;
}
function bossMap() {
  const w = 36, rows = [];
  for (let y = 0; y < LH; y++) rows.push(y >= LH - 2 ? '#'.repeat(w) : '#' + '.'.repeat(w - 2) + '#');
  const set = (x, y, s) => { rows[y] = rows[y].slice(0, x) + s + rows[y].slice(x + s.length); };
  set(5, 11, '----'); set(27, 11, '----'); set(15, 8, '------'); set(3, LH - 3, 'P'); set(26, LH - 3, 'B');
  set(9, LH - 3, 'o'); set(10, LH - 3, 'o');
  return rows;
}
function buildRows(si) {
  const st = STAGES[si];
  if (st.boss) return bossMap();
  const r = mulberry(st.seed), parts = [CH.start];
  const cIdx = 2 + Math.floor(st.n * .3), nIdx = Math.floor(st.n * .65), mid = Math.floor(st.n / 2);
  for (let i = 0; i < st.n; i++) {
    if (i === cIdx) parts.push(CH.crystal);
    if (i === nIdx) parts.push(CH.npc);
    if (i === mid) parts.push(CH.check);
    let c = POOL[Math.floor(r() * POOL.length)];
    if (si > 0) c = c.map(row => row.replace(/s/g, () => r() < .25 * si ? 'k' : 's'));
    parts.push(c);
  }
  parts.push(CH.exit);
  const rows = Array(LH).fill('');
  for (const p of parts) normChunk(p).forEach((row, i) => rows[i] += row);
  return rows;
}

// ================= ESTADO DO JOGO =================
let scene = 'title', sceneT = 0, fade = 0, gt = 0;
let L = null; // fase atual
let P = null; // jogador
let DLG = null, PAUSED = false, RESULT = null, BANNER = null, END = null, GACHA = null;
let heroSel = null;

function go(s) { scene = s; sceneT = 0; fade = 1; taps = []; }

function startStage(si) {
  const rows = buildRows(si), st = STAGES[si];
  L = { si, st, w: rows[0].length, grid: [], ents: [], items: [], shots: [], parts: [], texts: [], cam: 0, camY: 999, flags: [], deaths: 0,
        gemsGot: 0, coinsGot: 0, xpGot: 0, t: 0, boss: null, crystal: false, shake: 0 };
  let px = 32, py = 0;
  for (let y = 0; y < LH; y++) {
    const row = [];
    for (let x = 0; x < rows[y].length; x++) {
      const c = rows[y][x], cx = x * T, cy = y * T;
      row.push(c === '#' ? 1 : c === '=' ? 2 : c === '-' ? 3 : c === '^' ? 4 : 0);
      if (c === 'P') { px = cx + 3; py = cy + 2; }
      else if (c === 'o') L.items.push({ k: 'coin', x: cx + 4, y: cy + 4, w: 8, h: 8 });
      else if (c === '*') L.items.push({ k: 'gem', x: cx + 3, y: cy + 3, w: 10, h: 10 });
      else if (c === 'C') L.items.push({ k: 'chest', x: cx + 1, y: cy + 4, w: 14, h: 12 });
      else if (c === 'K') { if (!S.crystals[si]) L.items.push({ k: 'crystal', x: cx + 3, y: cy + 1, w: 10, h: 14 }); }
      else if (c === 'F') L.items.push({ k: 'flag', x: cx + 4, y: cy - 16, w: 8, h: 32 });
      else if (c === 'E') L.items.push({ k: 'exit', x: cx, y: cy - 16, w: 16, h: 32 });
      else if (c === 'N') L.items.push({ k: 'npc', x: cx + 2, y: cy + 2, w: 12, h: 14, id: si });
      else if ('sbkB'.includes(c)) L.ents.push(makeEnemy(c, cx, cy, st.m));
    }
    L.grid.push(row);
  }
  const s = stats();
  P = { x: px, y: py, w: 10, h: 14, vx: 0, vy: 0, face: 1, hp: s.mhp, mp: 50, inv: 0, atkT: 0, atkCD: 0, coy: 0, jb: 0, jumps: 0,
        ground: false, safeX: px, safeY: py, dashT: 0, shieldT: 0, hitSet: new Set(), sx: px, sy: py, s, prevJ: false, prevA: false, prevK: false, dead: 0 };
  DLG = null; PAUSED = false; RESULT = null; BANNER = { t: 2.5, s: st.name, c: '#fff' };
  go('play');
}

function makeEnemy(c, x, y, m) {
  if (c === 's') return { k: 'slime', x: x + 2, y: y + 6, w: 12, h: 10, vx: -28, vy: 0, hp: 12 * m, mhp: 12 * m, atk: 6 * m, xp: 4 * m, fl: 0 };
  if (c === 'b') return { k: 'bat', x: x + 2, y: y + 4, w: 12, h: 8, vx: 0, vy: 0, hp: 8 * m, mhp: 8 * m, atk: 5 * m, xp: 5 * m, fl: 0, by: y + 4, t: Math.random() * 6 };
  if (c === 'k') return { k: 'knight', x: x + 2, y: y, w: 12, h: 16, vx: -42, vy: 0, hp: 30 * m, mhp: 30 * m, atk: 9 * m, xp: 10 * m, fl: 0 };
  return { k: 'boss', x: x - 8, y: y - 20, w: 26, h: 36, vx: 0, vy: 0, hp: 700, mhp: 700, atk: 22, xp: 200, fl: 0, st: 'idle', stT: 1.5, n: 0 };
}

// ================= FÍSICA =================
function tileAt(tx, ty) { if (tx < 0 || tx >= L.w) return 1; if (ty < 0 || ty >= LH) return 0; return L.grid[ty][tx]; }
const isSolid = t => t === 1 || t === 2;
function moveBody(o, dt, oneway = true) {
  o.wall = false;
  o.x += o.vx * dt;
  const y0 = Math.floor(o.y / T), y1 = Math.floor((o.y + o.h - .01) / T);
  if (o.vx > 0) { const tx = Math.floor((o.x + o.w) / T); for (let ty = y0; ty <= y1; ty++) if (isSolid(tileAt(tx, ty))) { o.x = tx * T - o.w - .01; o.vx = 0; o.wall = true; break; } }
  else if (o.vx < 0) { const tx = Math.floor(o.x / T); for (let ty = y0; ty <= y1; ty++) if (isSolid(tileAt(tx, ty))) { o.x = (tx + 1) * T + .01; o.vx = 0; o.wall = true; break; } }
  const prevBottom = o.y + o.h;
  o.y += o.vy * dt; o.ground = false;
  const x0 = Math.floor(o.x / T), x1 = Math.floor((o.x + o.w - .01) / T);
  if (o.vy > 0) {
    const ty = Math.floor((o.y + o.h) / T);
    for (let tx = x0; tx <= x1; tx++) {
      const t = tileAt(tx, ty);
      if (isSolid(t) || (oneway && t === 3 && prevBottom <= ty * T + .5 && !o.drop)) { o.y = ty * T - o.h; o.vy = 0; o.ground = true; break; }
    }
  } else if (o.vy < 0) {
    const ty = Math.floor(o.y / T);
    for (let tx = x0; tx <= x1; tx++) if (isSolid(tileAt(tx, ty))) { o.y = (ty + 1) * T; o.vy = 0; break; }
  }
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ================= EFEITOS =================
function burst(x, y, col, n = 10, sp = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(20, sp); L.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rnd(.3, .7), col, s: rnd(1, 3) }); } }
function ftext(x, y, s, col = '#fff') { L.texts.push({ x, y, s, col, life: .9 }); }

// ================= CONTROLES DE TOQUE =================
function ctrlLayout() {
  return { left: { x: 42, y: H - 42, r: 26 }, right: { x: 104, y: H - 42, r: 26 }, jump: { x: W - 46, y: H - 48, r: 28 },
           atk: { x: W - 112, y: H - 34, r: 23 }, skill: { x: W - 98, y: H - 98, r: 20 }, down: { x: 73, y: H - 92, r: 16 } };
}
function held(name) {
  const c = ctrlLayout()[name];
  return touches.some(p => Math.hypot(p.x - c.x, p.y - c.y) < c.r * 1.35);
}
function input() {
  return {
    l: keys.ArrowLeft || keys.KeyA || held('left'),
    r: keys.ArrowRight || keys.KeyD || held('right'),
    d: keys.ArrowDown || keys.KeyS || held('down'),
    j: keys.Space || keys.KeyZ || keys.ArrowUp || keys.KeyW || held('jump'),
    a: keys.KeyX || keys.KeyJ || held('atk'),
    k: keys.KeyC || keys.KeyK || held('skill'),
  };
}

// ================= ATUALIZAÇÃO DA FASE =================
function hurtPlayer(dmg, fromX) {
  if (P.inv > 0 || P.dead > 0) return;
  dmg = Math.max(1, Math.round(dmg - P.s.def));
  P.hp -= dmg; P.inv = 1; P.vy = -180; P.vx = (P.x < fromX ? -1 : 1) * 140;
  ftext(P.x, P.y - 4, '-' + dmg, '#ff5252'); sfx('hurt'); L.shake = .2;
  if (P.hp <= 0) killPlayer();
}
function killPlayer() {
  P.hp = 0; P.dead = 1.2; L.deaths++; burst(P.x + 5, P.y + 7, P.s.h.col, 25, 160); sfx('kill');
}
function respawn() {
  P.x = P.safeX = P.sx; P.y = P.safeY = P.sy; P.vx = P.vy = 0; P.hp = P.s.mhp; P.inv = 2; P.dead = 0; P.mp = 50;
}
function damageEnemy(e, dmg, kb = 1) {
  if (e.hp <= 0) return;
  const crit = Math.random() < .12; if (crit) dmg *= 2;
  dmg = Math.round(dmg); e.hp -= dmg; e.fl = .12;
  if (e.k !== 'boss') { e.vx = (e.x > P.x ? 1 : -1) * 90 * kb; if (e.k !== 'bat') e.vy = -100; }
  ftext(e.x + e.w / 2, e.y - 4, (crit ? 'CRÍTICO ' : '') + dmg, crit ? '#ffd740' : '#fff');
  P.mp = Math.min(100, P.mp + 6); sfx('hit');
  if (e.hp <= 0) {
    burst(e.x + e.w / 2, e.y + e.h / 2, e.k === 'slime' ? '#7cb342' : e.k === 'bat' ? '#9575cd' : '#b0bec5', 14);
    sfx('kill'); gainXp(Math.round(e.xp));
    const nc = e.k === 'knight' ? 4 : 2;
    for (let i = 0; i < nc; i++) L.items.push({ k: 'coin', x: e.x + e.w / 2, y: e.y, w: 8, h: 8, vx: rnd(-60, 60), vy: rnd(-200, -120), phys: true });
    if (Math.random() < .12) L.items.push({ k: 'gem', x: e.x + e.w / 2, y: e.y, w: 10, h: 10, vx: rnd(-40, 40), vy: -180, phys: true });
    if (Math.random() < .15) L.items.push({ k: 'heart', x: e.x + e.w / 2, y: e.y, w: 9, h: 8, vx: rnd(-40, 40), vy: -160, phys: true });
    if (e.k === 'boss') bossDefeated();
  }
}
function gainXp(n) {
  S.xp += n; L.xpGot += n;
  while (S.xp >= xpNeed()) {
    S.xp -= xpNeed(); S.lvl++; sfx('lvl');
    const old = P.s; P.s = stats(); P.hp += P.s.mhp - old.mhp;
    BANNER = { t: 2, s: 'NÍVEL ' + S.lvl + '!', c: '#ffd740' };
  }
}
function useSkill() {
  const s = P.s; if (P.mp < 50) return;
  P.mp -= 50; sfx('skill');
  if (s.sk === 'dash') { P.dashT = .25; P.hitSet.clear(); P.inv = Math.max(P.inv, .3); }
  if (s.sk === 'bolt') L.shots.push({ x: P.x + 5, y: P.y + 6, vx: P.face * 320, vy: 0, r: 5, dmg: s.atk * 3, p: 1, life: 1.2, col: s.h.col });
  if (s.sk === 'heal') { const v = Math.round(s.mhp * .4); P.hp = Math.min(s.mhp, P.hp + v); ftext(P.x, P.y - 6, '+' + v, '#69f0ae'); burst(P.x + 5, P.y + 7, '#69f0ae', 18); }
  if (s.sk === 'shield') { P.shieldT = 3; P.inv = Math.max(P.inv, 3); }
  if (s.sk === 'nova') {
    burst(P.x + 5, P.y + 7, s.h.col, 40, 220); L.shake = .25; L.parts.push({ ring: 1, x: P.x + 5, y: P.y + 7, r: 4, life: .4 });
    for (const e of L.ents) if (e.hp > 0 && Math.hypot(e.x + e.w / 2 - P.x - 5, e.y + e.h / 2 - P.y - 7) < 90) damageEnemy(e, s.atk * 4, 2);
  }
}

function updatePlay(dt) {
  L.t += dt; gt += dt;
  if (L.shake > 0) L.shake -= dt;
  const inp = input(), s = P.s;
  if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) respawn(); updateFx(dt); return; }
  // movimento
  const spd = 115 * s.spd;
  if (P.dashT > 0) {
    P.dashT -= dt; P.vx = P.face * 380; P.vy = 0;
    for (const e of L.ents) if (e.hp > 0 && !P.hitSet.has(e) && overlap(P, e)) { P.hitSet.add(e); damageEnemy(e, s.atk * 2); }
  } else {
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (dir) P.face = dir;
    const target = dir * spd, acc = P.ground ? 1100 : 700;
    if (P.vx < target) P.vx = Math.min(target, P.vx + acc * dt); else if (P.vx > target) P.vx = Math.max(target, P.vx - acc * dt);
    P.vy = Math.min(P.vy + GRAV * dt, 420);
  }
  P.coy = P.ground ? .1 : P.coy - dt;
  if (inp.j && !P.prevJ) P.jb = .12; else P.jb -= dt;
  if (P.jb > 0 && P.coy > 0) { P.vy = -JV; P.jb = 0; P.coy = 0; P.jumps = 0; sfx('jump'); }
  else if (P.jb > 0 && !P.ground && s.dj && P.jumps < 1 && P.coy <= 0) { P.vy = -JV * .9; P.jb = 0; P.jumps++; sfx('jump'); burst(P.x + 5, P.y + 14, '#fff', 6, 60); }
  if (!inp.j && P.vy < -120) P.vy = -120; // pulo variável
  P.drop = inp.d;
  moveBody(P, dt);
  if (P.ground) P.jumps = 0;
  // ataque
  P.atkCD -= dt; P.atkT -= dt;
  if (inp.a && !P.prevA && P.atkCD <= 0) { P.atkT = .15; P.atkCD = .3; P.hitSet.clear(); sfx('jump'); }
  if (P.atkT > 0) {
    const hb = { x: P.face > 0 ? P.x + P.w - 2 : P.x - 22, y: P.y - 3, w: 24, h: 20 };
    for (const e of L.ents) if (e.hp > 0 && !P.hitSet.has(e) && overlap(hb, e)) { P.hitSet.add(e); damageEnemy(e, s.atk); }
    for (const it of L.items) if (it.k === 'chest' && !it.open && overlap(hb, it)) openChest(it);
  }
  if (inp.k && !P.prevK) useSkill();
  P.prevJ = inp.j; P.prevA = inp.a; P.prevK = inp.k;
  P.inv -= dt; P.mp = Math.min(100, P.mp + 4 * dt);
  if (P.shieldT > 0) { P.shieldT -= dt; for (const e of L.ents) if (e.hp > 0 && overlap(P, e) && !(e.shCD > 0)) { e.shCD = .4; damageEnemy(e, s.atk); } }
  // espinhos e queda
  const fx0 = Math.floor((P.x + 2) / T), fx1 = Math.floor((P.x + P.w - 2) / T), fy = Math.floor((P.y + P.h - 3) / T);
  if (P.ground) { const ty = Math.floor((P.y + P.h + 1) / T), ok = t => t >= 1 && t <= 3; if (ok(tileAt(fx0, ty)) && ok(tileAt(fx1, ty))) { P.safeX = P.x; P.safeY = P.y; } }
  let fell = P.y > LH * T + 20;
  for (let tx = fx0; tx <= fx1; tx++) if (tileAt(tx, fy) === 4) fell = true;
  if (fell) { // espinho ou buraco: dano e volta ao último chão seguro
    if (P.inv <= 0) { const d = Math.round(P.s.mhp * .2); P.hp -= d; ftext(P.x, P.y - 4, '-' + d, '#ff5252'); sfx('hurt'); L.shake = .2; }
    if (P.hp <= 0) killPlayer(); else { P.x = P.safeX; P.y = P.safeY; P.vx = P.vy = 0; P.inv = 1.2; P.dashT = 0; }
  }
  updateEnemies(dt); updateItems(dt); updateFx(dt);
  // câmera
  const vw = W / Z, vh = H / Z;
  const tx = clamp(P.x + 5 - vw / 2 + P.face * 20, 0, L.w * T - vw), ty = clamp(P.y - vh * .55, 0, LH * T - vh);
  L.cam += (tx - L.cam) * Math.min(1, dt * 6); L.camY += (ty - L.camY) * Math.min(1, dt * 5);
}

function updateEnemies(dt) {
  for (const e of L.ents) {
    if (e.hp <= 0) continue;
    e.fl -= dt; if (e.shCD > 0) e.shCD -= dt;
    if (e.k === 'slime' || e.k === 'knight') {
      const base = e.k === 'slime' ? 28 : 44;
      if (Math.abs(e.vx) > base) e.vx *= .9; else if (Math.abs(e.vx) < 5) e.vx = (Math.random() < .5 ? -1 : 1) * base; else e.vx = Math.sign(e.vx) * base;
      if (e.k === 'knight' && Math.abs(P.x - e.x) < 120 && Math.abs(P.y - e.y) < 30) e.vx = Math.sign(P.x - e.x) * base * 1.4;
      e.vy = Math.min(e.vy + GRAV * dt, 420);
      moveBody(e, dt);
      if (e.wall) e.vx = -(e.vx || base);
      if (e.ground) { const ax = e.vx > 0 ? e.x + e.w + 1 : e.x - 1; if (!isSolid(tileAt(Math.floor(ax / T), Math.floor((e.y + e.h + 2) / T)))) e.vx = -e.vx; }
      if (e.y > LH * T + 40) e.hp = 0;
    } else if (e.k === 'bat') {
      e.t += dt;
      const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy);
      if (d < 130) { e.x += dx / d * 55 * dt; e.y += dy / d * 55 * dt; }
      else { e.x += Math.sin(e.t) * 20 * dt; e.y += (e.by - e.y) * dt + Math.cos(e.t * 2) * 15 * dt; }
      if (Math.abs(e.vx) > 1) { e.x += e.vx * dt; e.vx *= .9; }
    } else if (e.k === 'boss') updateBoss(e, dt);
    if (P.dead <= 0 && overlap(P, e) && !(P.dashT > 0)) hurtPlayer(e.atk, e.x + e.w / 2);
  }
  L.ents = L.ents.filter(e => e.hp > 0 || e.k === 'boss');
  // projéteis
  for (const b of L.shots) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (isSolid(tileAt(Math.floor(b.x / T), Math.floor(b.y / T)))) b.life = 0;
    const box = { x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 };
    if (b.p) { for (const e of L.ents) if (e.hp > 0 && overlap(box, e)) { damageEnemy(e, b.dmg); b.life = 0; burst(b.x, b.y, b.col, 8); break; } }
    else if (P.dead <= 0 && overlap(box, P)) { hurtPlayer(b.dmg, b.x); b.life = 0; }
  }
  L.shots = L.shots.filter(b => b.life > 0);
}

function updateBoss(e, dt) {
  const rage = e.hp < e.mhp / 2 ? 1.5 : 1;
  e.stT -= dt * rage;
  e.vy = Math.min(e.vy + GRAV * dt, 500);
  if (e.st === 'walk') e.vx = Math.sign(P.x - e.x) * 60 * rage;
  moveBody(e, dt, false);
  if (e.ground && e.st === 'jump') { e.vx = 0; L.shake = .3; sfx('hurt'); for (const d of [-1, 1]) L.shots.push({ x: e.x + e.w / 2, y: e.y + e.h - 4, vx: d * 160, vy: 0, r: 5, dmg: 14, life: 2, col: '#ff1744' }); e.st = 'idle'; e.stT = .8; }
  if (e.stT > 0) return;
  e.n++;
  const pick = ['walk', 'shoot', 'jump', 'summon', 'shoot', 'walk', 'jump'][e.n % 7];
  e.st = pick;
  if (pick === 'walk') e.stT = 1.6;
  if (pick === 'jump') { e.vy = -420; e.vx = clamp((P.x - e.x) * 1.1, -220, 220); e.stT = 99; }
  if (pick === 'shoot') {
    e.stT = 1.2; e.vx = 0; sfx('skill');
    const cx = e.x + e.w / 2, cy = e.y + 10, a0 = Math.atan2(P.y + 7 - cy, P.x + 5 - cx), n = rage > 1 ? 7 : 5;
    for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .22; L.shots.push({ x: cx, y: cy, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 4, dmg: 12, life: 3, col: '#e040fb' }); }
  }
  if (pick === 'summon') { e.stT = 1; e.vx = 0; for (let i = 0; i < (rage > 1 ? 3 : 2); i++) { const b = makeEnemy('b', e.x + rnd(-40, 40), 60, 2.5); b.xp = 3; L.ents.push(b); } }
}

function openChest(it) {
  it.open = true; sfx('gem'); const c = 40 + 20 * L.si, g = 25;
  S.coins += c; S.gems += g; L.coinsGot += c; L.gemsGot += g;
  ftext(it.x, it.y - 6, '+' + c + ' moedas +' + g + ' gemas', '#ffe082'); burst(it.x + 7, it.y + 6, '#ffd54f', 16);
}
function updateItems(dt) {
  for (const it of L.items) {
    if (it.phys) { it.vy = Math.min((it.vy || 0) + GRAV * dt, 400); moveBody(it, dt); it.vx *= it.ground ? .8 : 1; }
    if (it.got) continue;
    const near = overlap(P, it) && P.dead <= 0;
    if (!near) continue;
    if (it.k === 'coin') { it.got = 1; S.coins += 5; L.coinsGot += 5; sfx('coin'); }
    else if (it.k === 'gem') { it.got = 1; S.gems += 10; L.gemsGot += 10; sfx('gem'); ftext(it.x, it.y, '+10', '#80deea'); }
    else if (it.k === 'heart') { it.got = 1; const v = Math.round(P.s.mhp * .2); P.hp = Math.min(P.s.mhp, P.hp + v); ftext(it.x, it.y, '+' + v, '#69f0ae'); sfx('coin'); }
    else if (it.k === 'chest' && !it.open) openChest(it);
    else if (it.k === 'crystal') {
      it.got = 1; S.crystals[L.si] = 1; S.gems += 100; L.gemsGot += 100; L.crystal = true; save(); sfx('ssr');
      BANNER = { t: 3, s: 'Cristal da Memória! (' + crystalCount() + '/4)', c: '#80deea' }; burst(it.x + 5, it.y + 7, '#80deea', 30, 180);
    }
    else if (it.k === 'flag' && !it.on) { it.on = 1; P.sx = it.x - 2; P.sy = it.y + 18; sfx('flag'); ftext(it.x - 10, it.y - 6, 'Checkpoint!', '#b9f6ca'); P.hp = P.s.mhp; }
    else if (it.k === 'npc' && !it.talked) { it.talked = 1; openNpc(it.id); }
    else if (it.k === 'exit') { it.got = 1; stageClear(); }
  }
  L.items = L.items.filter(it => !it.got || it.k === 'exit');
}
function updateFx(dt) {
  for (const p of L.parts) { p.life -= dt; if (p.ring) p.r += 260 * dt; else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; } }
  L.parts = L.parts.filter(p => p.life > 0);
  for (const t of L.texts) { t.life -= dt; t.y -= 25 * dt; }
  L.texts = L.texts.filter(t => t.life > 0);
  if (BANNER) { BANNER.t -= dt; if (BANNER.t <= 0) BANNER = null; }
}

// ================= HISTÓRIA / DIÁLOGO =================
function openNpc(i) {
  const n = NPCS[i];
  DLG = { name: n.name, col: n.col, lines: n.text.slice(), page: 0, ch: 0, opts: n.opts.map(o => o.t), onPick: k => {
    const o = n.opts[k], first = !S.met[i];
    S.choices[i] = k; S.met[i] = 1;
    if (first && o.gems) { S.gems += o.gems; L.gemsGot += o.gems; }
    if (first && o.coins) { S.coins += o.coins; L.coinsGot += o.coins; }
    P.s = stats(); save();
    DLG = { name: n.name, col: n.col, lines: [o.msg, 'Carma atual: ' + (karma() >= 0 ? '+' : '') + karma()], page: 0, ch: 0 };
  } };
}
function bossDefeated() {
  L.shake = .6; sfx('win');
  setTimeout(() => {
    DLG = { name: 'Rainha Sombria', col: '#e040fb', lines: ['...Por quê? Por que você chegou tão longe?', 'Eu só queria que a aurora voltasse...', 'Acabe com isso. Ou... me mostre outro caminho.'], page: 0, ch: 0,
      opts: ['Poupar a Rainha', 'Destruir a Rainha'], onPick: k => { DLG = null; finishGame(k === 0); } };
  }, 900);
}
function finishGame(spare) {
  const k = karma(), all = crystalCount() === 4;
  let e;
  if (spare) e = k <= -2 ? 'traicao' : (all && k >= 2) ? 'verdadeiro' : 'luz';
  else e = k < 0 ? 'sombrio' : 'solitario';
  const isNew = !S.endings[e];
  S.endings[e] = 1; if (isNew) S.gems += 300;
  if (!S.first[4]) { S.first[4] = 1; S.gems += 200; }
  S.cleared = Math.max(S.cleared, 5); save();
  END = { id: e, isNew }; go('ending');
}
function stageClear() {
  const si = L.si, first = !S.first[si];
  if (first) { S.first[si] = 1; S.gems += 150; L.gemsGot += 150; }
  S.cleared = Math.max(S.cleared, si + 1); save(); sfx('win');
  RESULT = { first, deaths: L.deaths };
}

// ================= GACHA =================
function rollHero(guaranteeSR) {
  S.pity++; S.pulls++;
  let r = Math.random(), rar;
  if (S.pity >= 60 || r < .03) rar = 3; else if (r < .2 || guaranteeSR) rar = 2; else rar = 1;
  if (rar === 3) S.pity = 0;
  const pool = HEROES.filter(h => h.rar === rar), h = pool[Math.floor(Math.random() * pool.length)];
  const had = S.heroes[h.id] || 0; let note;
  if (!had) { S.heroes[h.id] = 1; note = 'NOVO!'; }
  else if (had < 6) { S.heroes[h.id] = had + 1; note = '+1 ★'; }
  else { S.gems += 20; note = '+20 gemas'; }
  return { h, note };
}
function pull(n) {
  const cost = n === 10 ? 900 : 100;
  if (S.gems < cost) return;
  S.gems -= cost;
  const res = [];
  for (let i = 0; i < n; i++) res.push(rollHero(n === 10 && i === 9 && !res.some(r => r.h.rar >= 2)));
  save();
  const best = Math.max(...res.map(r => r.h.rar));
  GACHA = { res, t: 0, best, revealed: false };
  sfx('pull'); go('summon');
}

// ================= FUNDOS =================
function menuBg(t, c1 = '#0d0628', c2 = '#2a1660') {
  const g = bx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2);
  bx.fillStyle = g; bx.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const x = hash(i) * W, y = hash(i + 99) * 160, a = .4 + .6 * Math.abs(Math.sin(t * 1.5 + i)); bx.fillStyle = `rgba(255,255,255,${a})`; bx.fillRect(x, y, 1, 1); }
  for (let k = 0; k < 3; k++) {
    bx.fillStyle = ['rgba(105,240,174,.12)', 'rgba(64,196,255,.10)', 'rgba(234,128,252,.10)'][k];
    bx.beginPath(); bx.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) bx.lineTo(x, 70 + k * 18 + Math.sin(x * .02 + t * (0.6 + k * .2) + k) * 18 + Math.sin(x * .007 - t * .3) * 20);
    bx.lineTo(W, H); bx.fill();
  }
  bx.fillStyle = '#0a0518';
  bx.beginPath(); bx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) bx.lineTo(x, 220 - Math.abs(Math.sin(x * .013) * 40) - (x % 48 === 0 ? 8 : 0));
  bx.lineTo(W, H); bx.fill();
}
function stageBg(st, cam, t) {
  const g = bx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, st.sky[0]); g.addColorStop(1, st.sky[1]);
  bx.fillStyle = g; bx.fillRect(0, 0, W, H);
  if (st.sky[0] === '#000000' || st.sky[0] === '#07071a' || st.boss) for (let i = 0; i < 50; i++) { bx.fillStyle = `rgba(255,255,255,${.3 + .5 * Math.abs(Math.sin(t + i))})`; bx.fillRect(((hash(i) * W * 3 - cam * .05) % W + W) % W, hash(i + 50) * 150, 1, 1); }
  for (let layer = 0; layer < 2; layer++) {
    const par = .2 + layer * .25, base = 170 + layer * 30;
    bx.fillStyle = layer ? st.hill : shade(st.hill, 25);
    bx.beginPath(); bx.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) { const wx = x + cam * par; bx.lineTo(x, base - Math.abs(Math.sin(wx * .011 + layer)) * 50 - Math.sin(wx * .037) * 10); }
    bx.lineTo(W, H); bx.fill();
  }
}

// ================= DESENHO DA FASE =================
function drawStage() {
  const st = L.st, cam = Math.round(L.cam + (L.shake > 0 ? rnd(-3, 3) : 0)), camY = Math.round(clamp(L.camY, 0, LH * T - H / Z));
  stageBg(st, cam, L.t);
  bx.save(); bx.scale(Z, Z); bx.translate(-cam, -camY);
  const x0 = Math.max(0, Math.floor(cam / T)), x1 = Math.min(L.w - 1, Math.ceil((cam + W / Z) / T));
  for (let y = 0; y < LH; y++) for (let x = x0; x <= x1; x++) {
    const t = L.grid[y][x]; if (!t) continue; const px = x * T, py = y * T;
    if (t === 1) {
      bx.fillStyle = st.dirt; bx.fillRect(px, py, T, T);
      bx.fillStyle = shade(st.dirt, -15); bx.fillRect(px + ((x * 7 + y * 3) % 10), py + ((x * 5 + y) % 11), 3, 2);
      if (y === 0 || !isSolid(L.grid[y - 1][x])) { bx.fillStyle = st.gr; bx.fillRect(px, py, T, 4); bx.fillStyle = shade(st.gr, 30); bx.fillRect(px, py, T, 1); bx.fillStyle = shade(st.gr, -30); bx.fillRect(px + (x % 3) * 4, py + 4, 2, 2); }
    } else if (t === 2) {
      bx.fillStyle = st.plat; bx.fillRect(px, py, T, T); bx.fillStyle = shade(st.plat, -35);
      bx.fillRect(px, py + 7, T, 1); bx.fillRect(px, py + 15, T, 1); bx.fillRect(px + 7, py, 1, 7); bx.fillRect(px + 3, py + 8, 1, 7);
      bx.fillStyle = shade(st.plat, 30); bx.fillRect(px, py, T, 1);
    } else if (t === 3) {
      bx.fillStyle = st.plat; bx.fillRect(px, py, T, 5); bx.fillStyle = shade(st.plat, -40); bx.fillRect(px, py + 4, T, 1); bx.fillRect(px + 2, py + 5, 2, 3); bx.fillRect(px + 12, py + 5, 2, 3);
    } else if (t === 4) {
      bx.fillStyle = st.dirt; bx.fillRect(px, py + 10, T, 6);
      bx.fillStyle = '#cfd8dc';
      for (let k = 0; k < 2; k++) { bx.beginPath(); bx.moveTo(px + k * 8, py + 11); bx.lineTo(px + k * 8 + 4, py + 2); bx.lineTo(px + k * 8 + 8, py + 11); bx.fill(); }
    }
  }
  // itens
  for (const it of L.items) {
    if (it.x < cam - 32 || it.x > cam + W / Z + 32) continue;
    const bob = Math.sin(L.t * 4 + it.x) * 1.5;
    if (it.k === 'coin') drawCoin(bx, it.x + 4, it.y + 4 + (it.phys ? 0 : bob), 4);
    else if (it.k === 'gem') drawGem(bx, it.x + 5, it.y + 5 + bob, 5);
    else if (it.k === 'heart') { bx.fillStyle = '#ff5252'; bx.fillRect(it.x, it.y + 1, 9, 4); bx.fillRect(it.x + 1, it.y, 3, 7); bx.fillRect(it.x + 5, it.y, 3, 7); bx.fillRect(it.x + 3, it.y + 5, 3, 3); }
    else if (it.k === 'chest') {
      bx.fillStyle = it.open ? '#5d4037' : '#8d5524'; bx.fillRect(it.x, it.y + 4, 14, 8); bx.fillStyle = '#ffca28';
      if (it.open) { bx.fillRect(it.x, it.y - 1, 14, 3); } else { bx.fillStyle = '#a0522d'; bx.fillRect(it.x, it.y, 14, 5); bx.fillStyle = '#ffca28'; bx.fillRect(it.x + 6, it.y + 3, 3, 4); }
    } else if (it.k === 'crystal') {
      const glow = .5 + .5 * Math.sin(L.t * 5);
      bx.fillStyle = `rgba(128,222,234,${.25 + glow * .25})`; bx.beginPath(); bx.arc(it.x + 5, it.y + 7, 11, 0, 7); bx.fill();
      bx.fillStyle = '#80deea'; bx.beginPath(); bx.moveTo(it.x + 5, it.y + bob); bx.lineTo(it.x + 10, it.y + 7 + bob); bx.lineTo(it.x + 5, it.y + 14 + bob); bx.lineTo(it.x, it.y + 7 + bob); bx.fill();
      bx.fillStyle = '#fff'; bx.fillRect(it.x + 4, it.y + 3 + bob, 2, 4);
    } else if (it.k === 'flag') {
      bx.fillStyle = '#9e9e9e'; bx.fillRect(it.x + 3, it.y, 2, 32);
      bx.fillStyle = it.on ? '#69f0ae' : '#ef5350'; const fy = it.on ? it.y + 1 : it.y + 18;
      bx.beginPath(); bx.moveTo(it.x + 5, fy); bx.lineTo(it.x + 15 + Math.sin(L.t * 8) * 1.5, fy + 4); bx.lineTo(it.x + 5, fy + 8); bx.fill();
    } else if (it.k === 'exit') {
      bx.fillStyle = '#3e2723'; bx.fillRect(it.x - 2, it.y - 2, 20, 34); bx.fillStyle = '#1a1a2e'; bx.fillRect(it.x, it.y, 16, 32);
      const gl = bx.createRadialGradient(it.x + 8, it.y + 16, 2, it.x + 8, it.y + 16, 16); gl.addColorStop(0, '#fff59d'); gl.addColorStop(1, 'rgba(255,193,7,0)');
      bx.fillStyle = gl; bx.fillRect(it.x, it.y, 16, 32);
      bx.fillStyle = '#fff'; bx.font = 'bold 7px sans-serif'; bx.textAlign = 'center'; bx.fillText('SAÍDA', it.x + 8, it.y - 5);
    } else if (it.k === 'npc') {
      const n = NPCS[it.id];
      bx.fillStyle = n.col; bx.fillRect(it.x + 1, it.y + 5, 10, 9); bx.fillStyle = '#f1c27d'; bx.fillRect(it.x + 2, it.y, 8, 6);
      bx.fillStyle = shade(n.col, -50); bx.fillRect(it.x + 1, it.y - 1, 10, 2); bx.fillStyle = '#111'; bx.fillRect(it.x + 3, it.y + 2, 1, 2);
      if (!it.talked) { bx.fillStyle = '#ffeb3b'; bx.fillRect(it.x + 5, it.y - 11 + bob, 2, 5); bx.fillRect(it.x + 5, it.y - 5 + bob, 2, 2); }
    }
  }
  // inimigos
  for (const e of L.ents) { if (e.hp <= 0 && e.k !== 'boss') continue; drawEnemy(e); }
  // jogador
  if (P.dead <= 0 && !(P.inv > 0 && P.shieldT <= 0 && Math.floor(L.t * 20) % 2)) {
    const stt = P.atkT > 0 ? 'atk' : !P.ground ? 'jump' : Math.abs(P.vx) > 10 ? 'run' : 'idle';
    if (P.dashT > 0) { bx.globalAlpha = .35; drawHero(bx, P.s.h, P.x - P.face * 10, P.y + 1, P.face, L.t, 'run'); bx.globalAlpha = 1; }
    drawHero(bx, P.s.h, P.x, P.y + 1, P.face, L.t, stt);
    if (P.shieldT > 0) { bx.strokeStyle = `rgba(255,235,59,${.5 + .4 * Math.sin(L.t * 15)})`; bx.lineWidth = 2; bx.beginPath(); bx.arc(P.x + 5, P.y + 7, 13, 0, 7); bx.stroke(); }
  }
  // tiros
  for (const b of L.shots) {
    bx.fillStyle = b.col; bx.beginPath(); bx.arc(b.x, b.y, b.r, 0, 7); bx.fill();
    bx.fillStyle = '#fff'; bx.beginPath(); bx.arc(b.x, b.y, b.r * .45, 0, 7); bx.fill();
  }
  // partículas e textos
  for (const p of L.parts) {
    if (p.ring) { bx.strokeStyle = `rgba(255,255,255,${p.life * 2})`; bx.lineWidth = 3; bx.beginPath(); bx.arc(p.x, p.y, p.r, 0, 7); bx.stroke(); }
    else { bx.globalAlpha = Math.min(1, p.life * 2); bx.fillStyle = p.col; bx.fillRect(p.x, p.y, p.s, p.s); }
  }
  bx.globalAlpha = 1;
  bx.font = 'bold 8px sans-serif'; bx.textAlign = 'center';
  for (const t of L.texts) { bx.globalAlpha = Math.min(1, t.life * 2); bx.fillStyle = '#000'; bx.fillText(t.s, t.x + 6, t.y + 1); bx.fillStyle = t.col; bx.fillText(t.s, t.x + 5, t.y); }
  bx.globalAlpha = 1;
  bx.restore();
}
function drawEnemy(e) {
  const fl = e.fl > 0, t = L.t;
  if (e.k === 'slime') {
    const sq = Math.sin(t * 8 + e.x) * 1;
    bx.fillStyle = fl ? '#fff' : L.si === 1 ? '#4fc3f7' : L.si === 2 ? '#ffb74d' : '#7cb342';
    rr(bx, e.x, e.y + 2 - sq, e.w, e.h - 2 + sq, 4); bx.fill();
    bx.fillStyle = '#000'; bx.fillRect(e.x + (e.vx > 0 ? 7 : 2), e.y + 4, 2, 2); bx.fillRect(e.x + (e.vx > 0 ? 10 : 5), e.y + 4, 1, 2);
  } else if (e.k === 'bat') {
    const w = Math.sin(t * 20 + e.x) * 4;
    bx.fillStyle = fl ? '#fff' : '#5e35b1';
    bx.fillRect(e.x + 4, e.y + 1, 5, 6);
    bx.beginPath(); bx.moveTo(e.x + 4, e.y + 3); bx.lineTo(e.x - 2, e.y + w); bx.lineTo(e.x + 2, e.y + 6); bx.fill();
    bx.beginPath(); bx.moveTo(e.x + 9, e.y + 3); bx.lineTo(e.x + 15, e.y + w); bx.lineTo(e.x + 11, e.y + 6); bx.fill();
    bx.fillStyle = '#ff1744'; bx.fillRect(e.x + 5, e.y + 3, 1, 1); bx.fillRect(e.x + 7, e.y + 3, 1, 1);
  } else if (e.k === 'knight') {
    const d = e.vx > 0 ? 1 : -1;
    bx.fillStyle = fl ? '#fff' : '#546e7a'; bx.fillRect(e.x + 2, e.y + 5, 8, 8); bx.fillStyle = fl ? '#fff' : '#78909c'; bx.fillRect(e.x + 2, e.y, 8, 6);
    bx.fillStyle = '#ff1744'; bx.fillRect(e.x + (d > 0 ? 7 : 3), e.y + 2, 2, 1);
    bx.fillStyle = '#37474f'; bx.fillRect(e.x + 2, e.y + 13, 3, 3); bx.fillRect(e.x + 7, e.y + 13, 3, 3);
    bx.fillStyle = '#bdbdbd'; bx.fillRect(d > 0 ? e.x + 9 : e.x - 6, e.y + 7, 9, 1);
  } else if (e.k === 'boss') {
    if (e.hp <= 0) { bx.globalAlpha = .4; }
    const cx = e.x + e.w / 2, fly = e.st === 'shoot' ? Math.sin(t * 10) * 2 : 0;
    const aura = bx.createRadialGradient(cx, e.y + 18, 4, cx, e.y + 18, 40); aura.addColorStop(0, 'rgba(224,64,251,.35)'); aura.addColorStop(1, 'rgba(224,64,251,0)');
    bx.fillStyle = aura; bx.fillRect(cx - 40, e.y - 22, 80, 80);
    bx.fillStyle = fl ? '#fff' : '#311b92'; bx.beginPath(); bx.moveTo(cx, e.y + 8 + fly); bx.lineTo(e.x + e.w + 4, e.y + e.h); bx.lineTo(e.x - 4, e.y + e.h); bx.fill();
    bx.fillStyle = fl ? '#fff' : '#d1c4e9'; bx.fillRect(cx - 6, e.y + 2 + fly, 12, 11);
    bx.fillStyle = '#1a0033'; bx.fillRect(cx - 8, e.y + fly, 16, 4); bx.fillRect(cx - 8, e.y + 2 + fly, 3, 14); bx.fillRect(cx + 5, e.y + 2 + fly, 3, 14);
    bx.fillStyle = '#ffd54f'; for (let i = 0; i < 4; i++) bx.fillRect(cx - 7 + i * 4, e.y - 5 + fly, 2, 5); bx.fillRect(cx - 7, e.y - 1 + fly, 14, 2);
    bx.fillStyle = '#ff1744'; bx.fillRect(cx - 4, e.y + 6 + fly, 2, 2); bx.fillRect(cx + 2, e.y + 6 + fly, 2, 2);
    bx.globalAlpha = 1;
  }
  if (e.k !== 'boss' && e.hp < e.mhp) { bx.fillStyle = '#000'; bx.fillRect(e.x, e.y - 5, e.w, 2); bx.fillStyle = '#ff5252'; bx.fillRect(e.x, e.y - 5, e.w * e.hp / e.mhp, 2); }
}

// ================= UI DA FASE =================
function bar(x, y, w, h, v, col, back = '#2a2a2a') {
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = back; ctx.fill();
  if (v > 0) { rr(ctx, x, y, Math.max(h, w * clamp(v, 0, 1)), h, h / 2); ctx.fillStyle = col; ctx.fill(); }
}
function playUi() {
  // HUD
  panel(6, 6, 150, 36);
  heroIcon(P.s.h, 22, 24, 1.5, gt);
  txt(P.s.h.name + '  Nv ' + S.lvl, 36, 14, 9);
  bar(36, 21, 114, 7, P.hp / P.s.mhp, '#ef5350'); txt(Math.max(0, Math.ceil(P.hp)) + '/' + P.s.mhp, 93, 24.5, 6, '#fff', 'center');
  bar(36, 31, 114, 5, P.mp / 100, P.mp >= 50 ? '#40c4ff' : '#1565c0');
  bar(6, 45, 150, 3, S.xp / xpNeed(), '#ffd740', 'rgba(0,0,0,.5)');
  currencyBar();
  if (btn(W - 30, 30, 24, 20, 'II', '#37474f', 10)) PAUSED = true;
  if (L.boss || L.st.boss) { const b = L.ents.find(e => e.k === 'boss'); if (b) { txt('RAINHA SOMBRIA', W / 2, 60, 9, '#e040fb', 'center'); bar(W / 2 - 110, 66, 220, 7, b.hp / b.mhp, '#d500f9'); } }
  if (L.si === 0 && L.t < 7 && !DLG) {
    panel(W / 2 - 130, 52, 260, 30, 'rgba(0,0,0,.55)', '#555');
    txt('◀ ▶ mover · A pular · ⚔ atacar · ★ habilidade', W / 2, 61, 8, '#fff', 'center');
    txt('▼ desce de plataformas finas', W / 2, 73, 8, '#ccc', 'center');
  }
  if (BANNER) { ctx.globalAlpha = Math.min(1, BANNER.t * 2); txt(BANNER.s, W / 2, 100, 16, BANNER.c, 'center'); ctx.globalAlpha = 1; }
  if (P.dead > 0) txt('Você caiu!', W / 2, H / 2, 18, '#ff5252', 'center');
  // controles
  if (!DLG && !PAUSED && !RESULT) {
    const c = ctrlLayout();
    const pad = (b, label, active, col = '255,255,255', sz = 12) => {
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fillStyle = `rgba(${col},${active ? .45 : .18})`; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${col},.5)`; ctx.stroke(); txt(label, b.x, b.y + 1, sz, '#fff', 'center');
    };
    const i = input();
    pad(c.left, '◀', i.l); pad(c.right, '▶', i.r); pad(c.down, '▼', i.d, '255,255,255', 9);
    pad(c.jump, 'A', i.j, '105,240,174', 14); pad(c.atk, '⚔', i.a, '255,138,128');
    pad(c.skill, '★', i.k, P.mp >= 50 ? '64,196,255' : '120,120,120', 11);
  }
  if (DLG) dialogUi();
  if (PAUSED) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
    panel(W / 2 - 90, 60, 180, 150); txt('PAUSA', W / 2, 82, 16, '#fff', 'center');
    if (btn(W / 2 - 70, 100, 140, 26, 'Continuar', '#2e7d32')) PAUSED = false;
    if (btn(W / 2 - 70, 132, 140, 26, 'Música: ' + (musicOn ? 'ligada' : 'desligada'), '#455a64')) musicOn = !musicOn;
    if (btn(W / 2 - 70, 164, 140, 26, 'Sair da fase', '#c62828')) { save(); go('hub'); }
  }
  if (RESULT) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
    panel(W / 2 - 120, 40, 240, 190, 'rgba(15,12,40,.92)', '#ffd54f');
    txt('FASE COMPLETA!', W / 2, 62, 16, '#ffd54f', 'center');
    txt(L.st.name, W / 2, 82, 10, '#ccc', 'center');
    drawGem(ctx, W / 2 - 60, 104); txt('+' + L.gemsGot + ' gemas', W / 2 - 50, 104, 10, '#b2ebf2');
    drawCoin(ctx, W / 2 - 60, 122); txt('+' + L.coinsGot + ' moedas', W / 2 - 50, 122, 10, '#ffe082');
    txt('+' + L.xpGot + ' XP   ·   quedas: ' + RESULT.deaths, W / 2, 142, 10, '#fff', 'center');
    txt(S.crystals[L.si] ? '◆ Cristal da Memória obtido' : '◇ Cristal da Memória escondido...', W / 2, 162, 9, S.crystals[L.si] ? '#80deea' : '#888', 'center');
    if (RESULT.first) txt('Bônus de primeira vez: +150 gemas', W / 2, 178, 8, '#ffd54f', 'center');
    if (btn(W / 2 - 60, 192, 120, 26, 'Continuar', '#2e7d32')) { RESULT = null; go('hub'); }
  }
}
function dialogUi() {
  const d = DLG, bx0 = 20, by = H - 98, bw = W - 40, bh = 90;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H);
  panel(bx0, by, bw, bh, 'rgba(10,8,30,.94)', d.col);
  panel(bx0 + 10, by - 14, 130, 20, d.col, '#fff'); txt(d.name, bx0 + 75, by - 4, 10, '#111', 'center');
  const full = d.lines[d.page]; d.ch = Math.min(full.length, d.ch + 1.2);
  const lines = wrap(full.slice(0, Math.floor(d.ch)), bw - 30, 11);
  lines.forEach((l, i) => txt(l, bx0 + 14, by + 22 + i * 15, 11, '#fff'));
  const last = d.page === d.lines.length - 1, done = d.ch >= full.length;
  if (last && done && d.opts) {
    d.opts.forEach((o, i) => { if (btn(bx0 + 14 + i * ((bw - 38) / 2 + 10), by + bh - 32, (bw - 38) / 2, 24, o, i ? '#8e244d' : '#1e6b52', 10)) d.onPick(i); });
  } else {
    if (done) txt('▼ toque', bx0 + bw - 40, by + bh - 12, 8, '#aaa', 'center');
    if (taps.length || keys.Enter) {
      keys.Enter = false; taps = [];
      if (!done) d.ch = full.length; else if (!last) { d.page++; d.ch = 0; } else DLG = null;
    }
  }
}

// ================= CENAS =================
const SCENES = {
  title: {
    bg(dt) { menuBg(gt); for (let i = 0; i < 3; i++) drawHero(bx, HEROES[[0, 8, 9][i]], W / 2 - 40 + i * 35, 196 + Math.sin(gt * 3 + i) * 2, 1, gt, 'idle'); },
    ui() {
      const pulse = 1 + Math.sin(gt * 2) * .03;
      ctx.save(); ctx.translate(W / 2, 78); ctx.scale(pulse, pulse);
      txt('ECOS DE AURORA', 0, 0, 34, '#ffe082', 'center'); ctx.restore();
      txt('um RPG de plataforma com 5 finais', W / 2, 112, 11, '#b39ddb', 'center');
      if (Math.floor(gt * 2) % 2) txt('Toque para começar', W / 2, 160, 13, '#fff', 'center');
      txt('v1.0 · offline', W - 8, H - 10, 7, '#666', 'right');
      if (taps.length || keys.Enter) { keys.Enter = false; taps = []; sfx('click'); go(S.pulls || S.cleared ? 'hub' : 'intro'); }
    }
  },
  intro: {
    bg() { menuBg(gt, '#000', '#1a0a2e'); },
    ui() {
      const lines = ['Há cem anos, a Rainha Sombria apagou a aurora.', 'Desde então, o céu de Lumínia nunca mais amanheceu.', 'Você, Kai, ouviu ecos de uma luz esquecida...', 'Atravesse cinco terras, faça escolhas,', 'reúna os Cristais da Memória e descubra a verdade.', '', 'Suas decisões mudarão o final.'];
      lines.forEach((l, i) => { const a = clamp(sceneT * 1.2 - i * .6, 0, 1); ctx.globalAlpha = a; txt(l, W / 2, 50 + i * 22, 11, i === 6 ? '#ffd54f' : '#e0e0e0', 'center'); });
      ctx.globalAlpha = 1;
      if (sceneT > 1 && btn(W / 2 - 60, H - 40, 120, 26, 'Começar', '#4a3fb5')) go('hub');
    }
  },
  hub: {
    bg() { menuBg(gt); },
    ui() {
      const s = stats();
      txt('ECOS DE AURORA', 14, 18, 14, '#ffe082');
      currencyBar();
      panel(14, 36, 170, 220);
      ctx.fillStyle = RAR_COL[s.h.rar] + '33'; ctx.beginPath(); ctx.arc(99, 105, 52, 0, 7); ctx.fill();
      heroIcon(s.h, 99, 105, 6, gt);
      txt(s.h.name, 99, 168, 14, RAR_COL[s.h.rar], 'center');
      txt(RAR_NAME[s.h.rar] + '  ' + '★'.repeat(S.heroes[s.h.id] || 1), 99, 184, 9, '#ffd54f', 'center');
      txt('Nível ' + S.lvl, 26, 202, 10); bar(80, 198, 94, 7, S.xp / xpNeed(), '#ffd740');
      txt('Vida ' + s.mhp + '   Ataque ' + s.atk + '   Def ' + s.def, 99, 220, 8, '#ccc', 'center');
      txt('Carma: ' + (karma() >= 0 ? '+' : '') + karma() + '    Cristais: ' + crystalCount() + '/4', 99, 238, 8, karma() >= 0 ? '#80deea' : '#f48fb1', 'center');
      const bxx = Math.max(200, W - 230), bw = W - bxx - 14;
      const items = [['⚔  Aventura', '#c62828', 'stages'], ['✦  Invocar Heróis', '#6a1b9a', 'gacha'], ['☺  Heróis', '#1565c0', 'heroes'], ['⚒  Forja', '#e65100', 'forge'], ['☾  Finais', '#37474f', 'endings']];
      items.forEach(([l, c, sc], i) => { if (btn(bxx, 40 + i * 44, bw, 36, l, c, 13)) { if (sc === 'heroes') heroSel = S.active; go(sc); } });
    }
  },
  stages: {
    bg() { menuBg(gt, '#1a0a0a', '#3a1630'); },
    ui() {
      txt('Escolha a Fase', 14, 18, 14, '#fff'); currencyBar();
      const n = STAGES.length, cw = (W - 28 - (n - 1) * 8) / n;
      STAGES.forEach((st, i) => {
        const x = 14 + i * (cw + 8), y = 44, h = 170, locked = i > S.cleared;
        const pressed = !locked && touches.some(p => inR(p, x, y, cw, h));
        rr(ctx, x, y + (pressed ? 2 : 0), cw, h, 8);
        const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, locked ? '#222' : st.sky[0]); g.addColorStop(1, locked ? '#111' : st.sky[1]);
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = locked ? '#444' : '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = locked ? '#333' : st.gr; ctx.fillRect(x + 2, y + h - 40, cw - 4, 8); ctx.fillStyle = locked ? '#222' : st.dirt; ctx.fillRect(x + 2, y + h - 32, cw - 4, 30);
        txt(i < 4 ? 'Fase ' + (i + 1) : 'FINAL', x + cw / 2, y + 18, 11, '#fff', 'center');
        wrap(st.name, cw - 10, 9).forEach((l, k) => txt(l, x + cw / 2, y + 40 + k * 12, 9, locked ? '#777' : '#fff', 'center'));
        if (locked) txt('🔒', x + cw / 2, y + 90, 20, '#fff', 'center');
        else {
          if (S.first[i]) txt('✔ completa', x + cw / 2, y + 90, 9, '#b9f6ca', 'center');
          if (i < 4) txt(S.crystals[i] ? '◆ cristal' : '◇ cristal', x + cw / 2, y + 106, 9, S.crystals[i] ? '#80deea' : '#999', 'center');
          if (i < 4 && S.met[i]) txt('escolha feita', x + cw / 2, y + 120, 8, '#ffcc80', 'center');
        }
        if (!locked) for (const p of taps) if (inR(p, x, y, cw, h)) { taps = []; sfx('click'); startStage(i); return; }
      });
      txt('Dica: rejogue fases para mudar escolhas e farmar gemas.', W / 2, 228, 8, '#aaa', 'center');
      if (btn(14, H - 30, 80, 22, '◀ Voltar', '#455a64', 10)) go('hub');
    }
  },
  gacha: {
    bg() { menuBg(gt, '#1b0030', '#4a0072'); },
    ui() {
      txt('Invocação Estelar', 14, 18, 14, '#fff'); currencyBar();
      panel(14, 36, W - 28, 150, 'rgba(30,0,50,.85)', '#ffd54f');
      txt('BANNER: Lendas da Aurora', W / 2, 52, 13, '#ffd54f', 'center');
      HEROES.filter(h => h.rar === 3).forEach((h, i) => { const x = W / 2 - 90 + i * 90; ctx.fillStyle = 'rgba(255,213,79,.15)'; ctx.beginPath(); ctx.arc(x, 110, 30, 0, 7); ctx.fill(); heroIcon(h, x, 108, 3.5, gt + i, true); txt(h.name, x, 150, 10, '#ffd54f', 'center'); });
      txt('SSR 3%  ·  SR 17%  ·  R 80%     Garantia SSR em ' + (60 - S.pity) + ' invocações', W / 2, 172, 8, '#e1bee7', 'center');
      if (btn(W / 2 - 150, 196, 140, 34, 'Invocar x1  (100◆)', '#7b1fa2', 11, S.gems >= 100)) pull(1);
      if (btn(W / 2 + 10, 196, 140, 34, 'Invocar x10  (900◆)', '#c2185b', 11, S.gems >= 900)) pull(10);
      txt('x10 garante pelo menos 1 SR', W / 2 + 80, 238, 7, '#f8bbd0', 'center');
      if (btn(14, H - 30, 80, 22, '◀ Voltar', '#455a64', 10)) go('hub');
    }
  },
  summon: {
    bg(dt) {
      const G = GACHA; G.t += dt;
      const c = RAR_COL[G.best];
      menuBg(gt, '#000', '#120024');
      if (!G.revealed) {
        const p = Math.min(1, G.t / 1.6);
        bx.fillStyle = c; bx.beginPath(); bx.arc(W / 2, -20 + p * (H / 2 + 20), 6 + p * 8, 0, 7); bx.fill();
        for (let i = 0; i < 20; i++) { bx.fillStyle = c; bx.globalAlpha = .4; bx.fillRect(W / 2 + rnd(-3, 3), -20 + p * (H / 2 + 20) - i * 6, 2, 3); }
        bx.globalAlpha = 1;
        if (G.t > 1.6) { const f = Math.min(1, (G.t - 1.6) * 3); bx.fillStyle = c; bx.globalAlpha = f; bx.fillRect(0, 0, W, H); bx.globalAlpha = 1; }
        if (G.t > 2.0) { G.revealed = true; G.t = 0; if (G.best === 3) sfx('ssr'); else sfx('gem'); }
      }
    },
    ui() {
      const G = GACHA;
      if (!G.revealed) { txt('toque para pular', W / 2, H - 14, 8, '#888', 'center'); if (taps.length) { taps = []; G.t = 2.1; } return; }
      const n = G.res.length, cols = n === 1 ? 1 : 5, cw = n === 1 ? 120 : 82, ch = n === 1 ? 160 : 98;
      const x0 = W / 2 - (cols * cw + (cols - 1) * 8) / 2, y0 = n === 1 ? 40 : 22;
      G.res.forEach((r, i) => {
        const a = clamp(G.t * 5 - i * .5, 0, 1); if (a <= 0) return;
        const x = x0 + (i % cols) * (cw + 8), y = y0 + Math.floor(i / cols) * (ch + 8);
        ctx.globalAlpha = a;
        panel(x, y + (1 - a) * 20, cw, ch, 'rgba(20,10,40,.95)', RAR_COL[r.h.rar]);
        if (r.h.rar === 3) { ctx.fillStyle = `rgba(255,213,79,${.15 + .1 * Math.sin(gt * 6)})`; rr(ctx, x, y, cw, ch, 6); ctx.fill(); }
        heroIcon(r.h, x + cw / 2, y + ch * .4, n === 1 ? 7 : 3.4, gt + i);
        txt(r.h.name, x + cw / 2, y + ch - 30, n === 1 ? 14 : 10, '#fff', 'center');
        txt(RAR_NAME[r.h.rar], x + cw / 2, y + ch - 17, 9, RAR_COL[r.h.rar], 'center');
        txt(r.note, x + cw / 2, y + 9, 8, r.note === 'NOVO!' ? '#69f0ae' : '#ffd54f', 'center');
        ctx.globalAlpha = 1;
      });
      if (G.t > .5 + n * .1) {
        if (btn(W / 2 - 130, H - 34, 120, 26, 'Invocar de novo', '#7b1fa2', 10, S.gems >= (n === 10 ? 900 : 100))) pull(n);
        else if (btn(W / 2 + 10, H - 34, 120, 26, 'OK', '#2e7d32', 11)) go('gacha');
      }
    }
  },
  heroes: {
    bg() { menuBg(gt, '#001428', '#0d3b66'); },
    ui() {
      txt('Seus Heróis', 14, 18, 14, '#fff'); currencyBar();
      const cols = 4, cw = 50, gx = 14, gy = 36;
      HEROES.forEach((h, i) => {
        const x = gx + (i % cols) * (cw + 6), y = gy + Math.floor(i / cols) * (cw + 18), own = S.heroes[h.id];
        panel(x, y, cw, cw + 12, heroSel === h.id ? 'rgba(80,60,160,.9)' : 'rgba(10,20,40,.85)', own ? RAR_COL[h.rar] : '#333');
        heroIcon(h, x + cw / 2, y + 26, 2.6, gt + i, own);
        txt(own ? h.name : '???', x + cw / 2, y + cw + 3, 8, own ? '#fff' : '#666', 'center');
        if (S.active === h.id) txt('EM USO', x + cw / 2, y + 7, 6, '#69f0ae', 'center');
        if (own) for (const p of taps) if (inR(p, x, y, cw, cw + 12)) { heroSel = h.id; taps = []; sfx('click'); }
      });
      const h = HERO[heroSel] || HERO[S.active], px = gx + cols * (cw + 6) + 6, pw = W - px - 14;
      panel(px, 36, pw, 196, 'rgba(10,20,40,.9)', RAR_COL[h.rar]);
      heroIcon(h, px + 46, 92, 6, gt);
      const stars = S.heroes[h.id] || 1, m = 1 + .12 * (stars - 1);
      txt(h.name, px + 96, 54, 16, RAR_COL[h.rar]);
      txt(RAR_NAME[h.rar] + '  ' + '★'.repeat(stars) + '☆'.repeat(6 - stars), px + 96, 72, 10, '#ffd54f');
      txt(h.desc, px + 96, 90, 9, '#ccc');
      txt('Vida ' + Math.round(h.hp * m) + ' · Atq ' + Math.round(h.atk * m) + ' · Def ' + Math.round(h.def * m), px + 96, 108, 9);
      txt('Vel x' + h.spd + (h.dj ? ' · Pulo duplo' : ''), px + 96, 124, 9, '#b3e5fc');
      wrap(SKILLS[h.sk], pw - 24, 9).forEach((l, i) => txt(l, px + 12, 156 + i * 13, 9, '#80deea'));
      txt('(status base; nível e forja somam por cima)', px + 12, 190, 7, '#888');
      if (btn(px + 12, 200, pw - 24, 24, S.active === h.id ? 'Equipado' : 'Equipar', '#2e7d32', 11, S.active !== h.id)) { S.active = h.id; save(); }
      if (btn(14, H - 30, 80, 22, '◀ Voltar', '#455a64', 10)) go('hub');
    }
  },
  forge: {
    bg() { menuBg(gt, '#1a0d00', '#4e2600'); },
    ui() {
      txt('Forja do Ferreiro', 14, 18, 14, '#fff'); currencyBar();
      const up = [['Espada', 'weapon', '+2 Ataque', '#ef5350'], ['Armadura', 'armor', '+12 Vida, +0.5 Def', '#42a5f5']];
      up.forEach(([name, key, eff, col], i) => {
        const x = W / 2 - 200 + i * 210, lvl = S[key], cost = 60 + lvl * 70;
        panel(x, 44, 190, 170, 'rgba(30,15,0,.9)', col);
        txt(name + '  Nv ' + lvl, x + 95, 64, 14, col, 'center');
        ctx.save(); ctx.translate(x + 95, 115);
        if (key === 'weapon') { ctx.rotate(-.7); ctx.fillStyle = '#cfd8dc'; ctx.fillRect(-3, -40, 6, 56); ctx.fillStyle = '#ffd54f'; ctx.fillRect(-12, 14, 24, 5); ctx.fillStyle = '#6d4c41'; ctx.fillRect(-3, 19, 6, 14); }
        else { ctx.fillStyle = '#90a4ae'; rr(ctx, -24, -28, 48, 56, 10); ctx.fill(); ctx.fillStyle = '#42a5f5'; ctx.fillRect(-4, -20, 8, 40); ctx.fillRect(-16, -4, 32, 8); }
        ctx.restore();
        txt(eff + ' por nível', x + 95, 165, 9, '#ddd', 'center');
        if (btn(x + 20, 178, 150, 28, 'Melhorar (' + cost + ' moedas)', '#e65100', 10, S.coins >= cost)) { S.coins -= cost; S[key]++; save(); sfx('lvl'); }
      });
      txt('Moedas caem de inimigos, baús e moedas pelas fases.', W / 2, 230, 8, '#ccc', 'center');
      if (btn(14, H - 30, 80, 22, '◀ Voltar', '#455a64', 10)) go('hub');
    }
  },
  endings: {
    bg() { menuBg(gt, '#000', '#202040'); },
    ui() {
      txt('Finais Descobertos  ' + Object.keys(S.endings).length + '/5', 14, 18, 14, '#fff');
      END_ORDER.forEach((id, i) => {
        const e = ENDINGS[id], got = S.endings[id], y = 38 + i * 38;
        panel(14, y, W - 28, 32, got ? 'rgba(20,20,50,.9)' : 'rgba(10,10,10,.8)', got ? e.c : '#333');
        txt(got ? e.t + ' — ' + e.s : '??? — final não descoberto', 26, y + 11, 11, got ? e.c : '#666');
        txt(got ? e.txt[0] : 'Pista: ' + ['reúna todos os cristais e tenha bom coração.', 'poupe a Rainha.', 'poupe a Rainha com o coração sujo.', 'destrua a Rainha sendo justo.', 'destrua a Rainha com o coração sujo.'][i], 26, y + 23, 8, '#aaa');
      });
      if (btn(14, H - 30, 80, 22, '◀ Voltar', '#455a64', 10)) go('hub');
      if (btn(W - 150, H - 30, 136, 22, 'Apagar progresso', '#b71c1c', 9)) { if (confirm('Apagar todo o progresso?')) { localStorage.removeItem(SKEY); loadSave(); go('title'); } }
    }
  },
  ending: {
    bg() { const e = ENDINGS[END.id]; menuBg(gt, '#000', shade(e.c, -150)); },
    ui() {
      const e = ENDINGS[END.id];
      txt(e.t, W / 2, 40, 20, e.c, 'center'); txt(e.s, W / 2, 62, 12, '#fff', 'center');
      e.txt.forEach((l, i) => { ctx.globalAlpha = clamp(sceneT - 1 - i * 1.2, 0, 1); txt(l, W / 2, 100 + i * 22, 11, '#eee', 'center'); });
      ctx.globalAlpha = 1;
      if (sceneT > 6) {
        if (END.isNew) txt('Novo final desbloqueado! +300 gemas', W / 2, 200, 10, '#ffd54f', 'center');
        txt('Finais: ' + Object.keys(S.endings).length + '/5', W / 2, 216, 9, '#ccc', 'center');
        if (btn(W / 2 - 60, H - 40, 120, 26, 'Continuar', '#4a3fb5')) go('hub');
      }
    }
  },
  play: {
    bg(dt) { if (!DLG && !PAUSED && !RESULT) updatePlay(dt); else { gt += dt; } drawStage(); },
    ui() { playUi(); }
  },
};

window.onBack = function () {
  if (scene === 'play') { if (DLG || RESULT) return true; PAUSED = !PAUSED; return true; }
  if (scene === 'title') return false;
  if (scene === 'summon' || scene === 'ending') return true;
  go(scene === 'hub' ? 'title' : 'hub'); return true;
};

// ================= LOOP =================
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (scene !== 'play') gt += dt;
  sceneT += dt;
  const sc = SCENES[scene];
  sc.bg(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf, OX * DPR, OY * DPR, W * SC * DPR, H * SC * DPR);
  ctx.setTransform(SC * DPR, 0, 0, SC * DPR, OX * DPR, OY * DPR);
  SCENES[scene].ui(dt);
  if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(0, 0, W, H); fade = Math.max(0, fade - dt * 4); }
  music(dt, scene === 'play' ? [220, 196, 247, 175, 147][L.si] : 262);
  taps = [];
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// gancho para testes automatizados
window.__G = { get S() { return S; }, get P() { return P; }, get L() { return L; }, get scene() { return scene; }, startStage, pull, buildRows, go };
