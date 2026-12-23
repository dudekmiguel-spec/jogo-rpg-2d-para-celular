'use strict';
// ===== ARTE: tudo em pixel art gerada no código =====
function spr(rows, pal) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const [c, g] = mkCanvas(w, h);
  const at = (x, y) => (rows[y] || '')[x] || '.'; // cada ponto vira 2x2 com os cantos arredondados
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = at(x, y), b = at(x, y - 1), d = at(x - 1, y), f = at(x + 1, y), n = at(x, y + 1), q = b !== n && d !== f;
    [q && d === b ? d : e, q && b === f ? f : e, q && d === n ? d : e, q && n === f ? f : e].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') { g.fillStyle = pal[ch] || '#ff00ff'; g.fillRect(x + (i & 1) / 2, y + (i >> 1) / 2, .5, .5); } });
  }
  return c;
}
// deixa pixels 100% opacos/transparentes e põe contorno escuro (visual 16-bit)
function crisp(c, ol = '#140c1c') {
  const w = c.width * HD, h = c.height * HD, g = c.getContext('2d'), d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 110 ? 255 : 0;
  if (ol) {
    const add = []; // traço de meio pixel, no tom escuro da cor vizinha
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (p[(y * w + x) * 4 + 3]) continue;
      const nb = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && p[(yy * w + xx) * 4 + 3] === 255;
      const n = nb(x - 1, y) ? -1 : nb(x + 1, y) ? 1 : nb(x, y + 1) ? w : nb(x, y - 1) ? -w : 0; if (n) add.push([(y * w + x) * 4, (y * w + x + n) * 4]);
    }
    for (const [i, j] of add) { p[i] = p[j] * .24 + 14; p[i + 1] = p[j + 1] * .18 + 8; p[i + 2] = p[j + 2] * .24 + 26; p[i + 3] = 254; }
  }
  g.putImageData(d, 0, 0); return c;
}
function art(w, h, draw, ol) { const [c, g] = mkCanvas(w + 2, h + 2); g.translate(1, 1); draw(g); return crisp(c, ol); }
function drawSpr(g, c, x, y, flip = false) {
  x = rd(x); y = rd(y);
  if (!flip) g.drawImage(c, x, y);
  else { g.save(); g.translate(x + c.width, y); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); }
}
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function ell(g, c, x, y, rx, ry) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }

// ---------- KIT DE PIXEL ART (formas sem anti-aliasing + sombreado com troca de matiz, estilo 16-bit) ----------
function rgb2hsl(hex) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
function hsl2hex(h, s, l) { h = ((h % 360) + 360) % 360 / 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1);
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }, q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return '#' + [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); }
const towards = (h, t, f) => h + (((t - h + 540) % 360) - 180) * f;
// luz puxa pro amarelo, sombra puxa pro roxo-azulado (como nos jogos 16-bit)
function lit(c, k = 1) { const [h, s, l] = rgb2hsl(c); return hsl2hex(towards(h, 55, .18 * k), s + .04, l + .13 * k); }
function drk(c, k = 1) { const [h, s, l] = rgb2hsl(c); return hsl2hex(towards(h, 255, .2 * k), s + .1, l - .15 * k); }
// KS/KOY: escala/deslocamento aplicados na hora de criar a forma (sprites maiores sem refazer as poses)
let KS = 1, KOY = 0, KOX = 0;
const SE = (cx, cy, rx, ry) => (cx = (cx + KOX) * KS, cy = (cy + KOY) * KS, rx *= KS, ry *= KS, { bb: [cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1], f: (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 });
const SC_ = (x0, y0, x1, y1, r) => (x0 = (x0 + KOX) * KS, x1 = (x1 + KOX) * KS, y0 = (y0 + KOY) * KS, y1 = (y1 + KOY) * KS, r *= KS, { bb: [Math.min(x0, x1) - r - 1, Math.min(y0, y1) - r - 1, Math.max(x0, x1) + r + 1, Math.max(y0, y1) + r + 1],
  f: (x, y) => { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, t = clamp(((x - x0) * dx + (y - y0) * dy) / l, 0, 1); return (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2 <= r * r; } });
const SP = pts => { pts = pts.map(p => [(p[0] + KOX) * KS, (p[1] + KOY) * KS]); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { bb: [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1],
  f: (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; } }; };
const SR = (x, y, w, h) => (x = (x + KOX) * KS, y = (y + KOY) * KS, w *= KS, h *= KS, { bb: [x - 1, y - 1, x + w + 1, y + h + 1], f: (px, py) => px >= x && px < x + w && py >= y && py < y + h });
const SU = (...s) => ({ bb: [Math.min(...s.map(q => q.bb[0])), Math.min(...s.map(q => q.bb[1])), Math.max(...s.map(q => q.bb[2])), Math.max(...s.map(q => q.bb[3]))], f: (x, y) => s.some(q => q.f(x, y)) });
const SI = (a, b) => ({ bb: a.bb, f: (x, y) => a.f(x, y) && b.f(x, y) });
const SD = (a, b) => ({ bb: a.bb, f: (x, y) => a.f(x, y) && !b.f(x, y) });
const SM = (a, dx, dy) => (dx *= KS, dy *= KS, { bb: [a.bb[0] + dx, a.bb[1] + dy, a.bb[2] + dx, a.bb[3] + dy], f: (x, y) => a.f(x - dx, y - dy) });
function pf(g, col, s) { g.fillStyle = col; const [x0, y0, x1, y1] = s.bb.map(v => Math.floor(v * HD)), k = 1 / HD; for (let y = Math.max(-HD, y0); y <= y1 + 1; y++) { let a = null; for (let x = Math.max(-HD, x0); x <= x1 + 2; x++) { const i = x <= x1 + 1 && s.f((x + .5) * k, (y + .5) * k); if (i) a ??= x; else if (a !== null) { g.fillRect(a * k, y * k, (x - a) * k, k); a = null; } } } }
// cor base + brilho (cima-esquerda) + sombra (baixo-direita)
function pf3(g, col, s, sh = 1.6, hl = 1) { pf(g, col, s); pf(g, drk(col), SD(s, SM(s, -sh, -sh))); if (hl) pf(g, lit(col), SD(s, SM(s, hl, hl))); }
// contorno interno: separa uma parte da outra (braço na frente do corpo etc.)
function pline(g, s, col = OUT) {
  const w = g.canvas.width * HD, h = g.canvas.height * HD, d = g.getImageData(0, 0, w, h).data, q = 1 / HD, ring = SD(SU(SM(s, q, 0), SM(s, -q, 0), SM(s, 0, q), SM(s, 0, -q)), s);
  pf(g, col, { bb: ring.bb, f: (x, y) => { const xi = Math.floor(x * HD), yi = Math.floor(y * HD); return xi >= 0 && yi >= 0 && xi < w && yi < h && d[(yi * w + xi) * 4 + 3] > 0 && ring.f(x, y); } });
}
function art2(w, h, draw, ol = OUT) { const c = dim(document.createElement('canvas'), w, h), g = c.getContext('2d', { willReadFrequently: true }); g.scale(HD, HD); draw(g); crisp(c, ol); const [o, q] = mkCanvas(w, h); q.drawImage(c, 0, 0); return o; }
const OUT = '#1a0f2e';
function crop(c, x, y, w, h) { const [o, g] = mkCanvas(w, h); g.drawImage(c, -x, -y); return o; }

// contorno interno num tom escuro da própria peça: só onde a peça encosta em outra já desenhada (gelatina, inimigos)
function rim(g, s, col) {
  const w = g.canvas.width * HD, h = g.canvas.height * HD, d = g.getImageData(0, 0, w, h).data, k = 1 / HD, op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const [x0, y0, x1, y1] = s.bb.map(v => Math.floor(v * HD)), f = (x, y) => s.f((x + .5) * k, (y + .5) * k); g.fillStyle = col;
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) {
    if (!f(x, y)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!f(x + dx, y + dy) && op(x + dx, y + dy)) { g.fillRect(x * k, y * k, k, k); break; }
  }
}
function part(g, col, s, sh = 1.4, hl = 1, dk = drk) { pf(g, col, s); pf(g, dk(col), SD(s, SM(s, -sh, -sh))); if (hl) pf(g, lit(col), SD(s, SM(s, hl, hl))); rim(g, s, dk(col, 2.2)); }
// sombra de pele: quente e suave
function skd(c, k = 1) { const [h, s, l] = rgb2hsl(c); return hsl2hex(towards(h, 12, .12 * k), s, l - .085 * k); }

function whiten(img) { const [c, g] = mkCanvas(img.width, img.height); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fffde8'; g.fillRect(0, 0, c.width, c.height); return c; }
// alienígena DJ (corpo de gelatina, fone e microfone)
function drawGloop(g, p) {
  const bob = p.bob || 0, c = '#70e040', b = SU(SE(15, 25 + bob, 9.5, 8.5), SE(15, 17 + bob * .5, 7, 7)); pf3(g, c, b, 2);
  pf(g, lit(c, 2), SE(11, 14 + bob, 2, 1.5)); pf(g, drk(c, .6), SE(12, 30 + bob, 4, 1));
  for (const [x, l] of [[10, 0], [20, 1]]) { const a = SC_(15, 10, x, 2 + l, .7); pf(g, '#40a020', a); const t = SE(x, 2 + l, 1.6, 1.6); part(g, '#ff40c0', t, 1); }
  const e = SE(16, 17 + bob, 4.2, 3.6); part(g, '#ffffff', e, 1, 0); pf(g, '#20c8a0', SE(17 + (p.look || 0), 17.5 + bob, 2.1, 2.4)); pf(g, OUT, SE(17.3 + (p.look || 0), 17.8 + bob, 1.1, 1.4)); pf(g, '#ffffff', SE(16.2 + (p.look || 0), 16.4 + bob, .6, .6));
  if (p.mouth === 'o') part(g, '#5a1030', SE(16, 24 + bob, 2.5, 2), 1, 0); else pf(g, OUT, SC_(13.5, 23 + bob, 18, 23.6 + bob, .5));
  const hb = SC_(7, 17, 23, 17, 1); pf(g, '#30304a', SI(hb, SR(0, 0, 30, 16)));
  for (const x of [7, 23]) { const ph = SE(x, 17 + bob * .5, 2.6, 3.4); part(g, '#ff40c0', ph, 1); }
  const fh = p.fh || [24, 24]; const arm = SC_(21, 26 + bob, fh[0], fh[1], 1.6); part(g, c, arm, 1, 0);
  const m = SE(fh[0] + 1.2, fh[1] - 3.5, 1.9, 1.9); pf(g, '#30304a', SC_(fh[0], fh[1], fh[0] + 1, fh[1] - 3, 1)); part(g, '#c8d0e0', m, 1, 0);
}
function gloop(k, i = 0, S_ = 1, w = 72, h = 78, foot = 72) { // k: idle, L, D, U, R, miss
  const b = Math.abs(Math.sin(i / 6 * 3.1416)), p = { idle: { bob: b * 1.4 }, L: { mouth: 'o', look: -1.4, fh: [22, 21], sk: -2 }, D: { mouth: 'o', bob: 3, fh: [24, 28] }, U: { mouth: 'o', bob: -3, fh: [25, 17], sk: 0 }, R: { mouth: 'o', look: 1.4, fh: [28, 22], sk: 2 }, miss: { bob: 2, look: -1, x: 1, fh: [26, 30] } }[k], q = { ...p, bob: (p.bob || 0) * (k !== 'idle' && i === 2 ? .7 : 1) };
  const a = [KS, KOX, KOY]; KS = 4 / 3 * S_; KOX = w / 2 / KS - 15; KOY = foot / KS - 34.5; const c = art2(w, h, g => drawGloop(g, q)); [KS, KOX, KOY] = a; return c;
}
function buildGloop() { const o = { id: 'gloop', npc: [], idleA: [] }; for (let i = 0; i < 8; i++) { const c = gloop('idle', i * 6 / 8); o.npc.push(c); o.idleA.push(c); } o.idle = o.npc[0]; o.face = crop(o.idle, 22, 24, 30, 30); return o; }
function bands(g, cols, w, h, y0 = 0) { const bh = (h - y0) / cols.length; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, Math.round(y0 + i * bh), w, Math.ceil(bh) + 1); }); }

// ---------- ELENCO ----------
const SPR = {};
SPR.gloop = buildGloop();

// ---------- ITENS ----------
const PI = { k: '#140c1c', y: '#ffc820', Y: '#fff2a0', d: '#c07800' };
SPR.coin = [
  spr(['..kkkk..', '.kyYYyk.', 'kyYyyyyk', 'kyYyyydk', 'kyyyyydk', 'kyyyyddk', '.kyddddk', '..kkkk..'], PI),
  spr(['...kk...', '..kYyk..', '..kYyk..', '..kyyk..', '..kyyk..', '..kydk..', '..kydk..', '...kk...'], PI),
  spr(['...kk...', '..kYdk..', '..kYdk..', '..kYdk..', '..kYdk..', '..kYdk..', '..kYdk..', '...kk...'], PI),
];
const GEAR = ['....kkkk....', '..k.kggk.k..', '.kgkkGGkkgk.', '..kGGggggk..', 'kkkGgkkkgkkk', 'kgGgk..kggdk', 'kgggk..kggdk', 'kkkgkkkkgkkk', '..kggggddk..', '.kgkkddkkdk.', '..k.kddk.k..', '....kkkk....'];
SPR.part = spr(GEAR, { k: '#140c1c', g: '#9aa4b8', G: '#e8eef8', d: '#5a6278' });
SPR.gold = spr(GEAR, { k: '#140c1c', g: '#ffc020', G: '#fff4a0', d: '#c07000' });
SPR.estrela = spr(['.....kk.....', '....kYYk....', '....kYyk....', 'kkkkkYykkkkk', 'kpYYYYyyyypk', '.kpYYyyyypk.', '..kpYyyypk..', '..kpyyyyyk..', '.kpyykkyypk.', '.kppk..kppk.', '.kkk....kkk.'], { k: '#140c1c', Y: '#ffffff', y: '#ffe040', p: '#ff50c0' });
SPR.gem = spr(['...kk...', '..kCck..', '.kCwcck.', 'kCwcccck', 'kcccccdk', '.kccddk.', '..kcdk..', '...kk...'], { k: '#140c1c', c: '#40d8f0', C: '#a0f4ff', w: '#ffffff', d: '#1878b0' });
SPR.check = spr(['.......kk', '......kgk', 'kk...kgk.', 'kgk.kgk..', '.kgkgk...', '..kgk....', '...k.....'], { k: '#140c1c', g: '#50ff70' });
SPR.heart = spr(['.kk.kk.', 'kRrkrrk', 'kRrrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'], { k: '#140c1c', r: '#ff2850', R: '#ffa0b0' });
SPR.crate = spr(['kkkkkkkkkkkkkk', 'kWwwwwwwwwwwdk', 'kwkkwwwwwwkkdk', 'kwwkkwwwwkkwdk', 'kwwwkkwwkkwwdk', 'kwwwwkkkkwwwdk', 'kwwwwkkkkwwwdk', 'kwwwkkwwkkwwdk',
  'kwwkkwwwwkkwdk', 'kwkkwwwwwwkkdk', 'kddddddddddddk', 'kkkkkkkkkkkkkk'], { k: '#3a1c0c', W: '#f0b060', w: '#c88038', d: '#8a4a18' });
const PETROWS = [
  ['...kk...', '..kyk...', '.kkkkkk.', 'kaAaaaak', 'kawbwbak', 'kaaaaaak', '.kdddkk.', '..k..k..'],
  ['k......k', 'kk.kk.kk', '.kkaakk.', 'kaAawbak', 'kaawbaak', '.kaaaak.', '..kddk..', '...kk...'],
  ['..kkkk..', '.kaAAak.', 'kaAwbwbk', 'kaaaaaak', 'kkkkkkkk', 'kdkddkdk', 'kkk..kkk', '.k....k.'],
  ['...yy...', '..kkkk..', '.kaAaak.', 'kawbbwak', 'kaaaaaak', 'kkaaaakk', 'k.kddk.k', '..k..k..']];
function petSprite(col, i = 0) { return spr(PETROWS[i % PETROWS.length], { k: '#140c1c', y: '#ffe040', a: col, A: shade(col, 70), d: shade(col, -60), w: '#fff', b: '#140c1c' }); }

// alien Glorp (retrato) e imperador
SPR.glorp = art(14, 16, g => { ell(g, '#60d040', 7, 6, 6, 6); R(g, '#60d040', 4, 10, 6, 5); R(g, '#a0f070', 3, 3, 3, 2); R(g, '#fff', 3, 5, 3, 3); R(g, '#fff', 8, 5, 3, 3); R(g, '#140c1c', 4, 6, 2, 2); R(g, '#140c1c', 9, 6, 2, 2); R(g, '#8040c0', 3, 11, 8, 5); });
SPR.emperor = art(18, 20, g => { ell(g, '#60d040', 9, 9, 8, 7); R(g, '#a0f070', 4, 5, 4, 2); R(g, '#ff2020', 4, 8, 3, 2); R(g, '#ff2020', 11, 8, 3, 2); R(g, '#3a8020', 6, 13, 6, 1);
  R(g, '#ffd030', 3, 0, 12, 3); R(g, '#ffd030', 3, -2, 2, 2); R(g, '#ffd030', 8, -3, 2, 3); R(g, '#ffd030', 13, -2, 2, 2); R(g, '#ff40c0', 8, 1, 2, 1); R(g, '#7020a0', 2, 15, 14, 5); R(g, '#ffd030', 8, 15, 2, 5); });


// cenas de história
// aura de energia da Supernova (3 quadros de chama) e o tiro dela
const AURA = [0, 1, 2].map(f => { const [c, g] = mkCanvas(64, 72), h = k => 1 - Math.abs((k * .37 + f / 3) % 1 - .5) * .34;
  const tong = [[7, 48, 5, 26], [14, 52, 8, 44], [23, 54, 9, 52], [32, 54, 9, 58], [41, 54, 9, 50], [49, 52, 8, 42], [56, 48, 5, 28]];
  const inn = (x, y, k) => ((x - 31) / (23 * k)) ** 2 + ((y - 52) / (17 * k)) ** 2 < 1 || tong.some(([X, Y, w, H_], i) => { const t = (Y - y) / (H_ * h(i) * (k * .5 + .5)); return t > 0 && t < 1 && Math.abs(x - 31 - (X - 31) * k - Math.sin(t * 4 + f * 2 + i) * 1.6) < w * k * (1 - t ** 1.4); });
  for (let y = 0; y < 72; y += 2) for (let x = 0; x < 64; x += 2) { const l = inn(x, y, .56) ? 3 : inn(x, y, .74) ? 2 : inn(x, y, .88) ? 1 : inn(x, y, 1) ? 0 : -1; if (l < 0) continue; g.globalAlpha = [.8, .9, .8, .5][l]; g.fillStyle = ['#ff8a10', '#ffc820', '#ffe860', '#fffbd0'][l]; g.fillRect(x, y, 2, 2); }
  return c; });
const NOVA = [0, 1].map(f => art2(26, 14, g => { pf(g, '#ff9a20', SU(SE(18, 7, 6.5, 6), SP([[0, 7 + f * 2 - 1], [16, 1], [16, 13]]))); pf(g, '#ffe040', SU(SE(18, 7, 5, 4.5), SP([[6 - f * 3, 7], [16, 3], [16, 11]]))); pf(g, '#ffffff', SE(19, 7, 3, 2.6)); }, null));
function novaShot(g, x, y, fl, t) { drawSpr(g, NOVA[Math.floor(t * 16) % 2], x - 13, y - 7, fl); }
