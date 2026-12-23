'use strict';
// ===== ARTE: tudo em pixel art gerada no código =====
function spr(rows, pal) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const [c, g] = mkCanvas(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < rows[y].length; x++) {
    const ch = rows[y][x]; if (ch === '.' || ch === ' ') continue;
    g.fillStyle = pal[ch] || '#ff00ff'; g.fillRect(x, y, 1, 1);
  }
  return c;
}
// deixa pixels 100% opacos/transparentes e põe contorno escuro (visual 16-bit)
function crisp(c, ol = '#140c1c') {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), p = d.data, w = c.width, h = c.height;
  for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 110 ? 255 : 0;
  if (ol) {
    const n = parseInt(ol.slice(1), 16), add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (p[(y * w + x) * 4 + 3]) continue;
      const nb = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && p[(yy * w + xx) * 4 + 3] === 255;
      if (nb(x - 1, y) || nb(x + 1, y) || nb(x, y - 1) || nb(x, y + 1)) add.push(y * w + x);
    }
    for (const i of add) { p[i * 4] = n >> 16; p[i * 4 + 1] = n >> 8 & 255; p[i * 4 + 2] = n & 255; p[i * 4 + 3] = 254; }
  }
  g.putImageData(d, 0, 0); return c;
}
function art(w, h, draw, ol) { const [c, g] = mkCanvas(w + 2, h + 2); g.translate(1, 1); draw(g); return crisp(c, ol); }
function drawSpr(g, c, x, y, flip = false) {
  x = Math.round(x); y = Math.round(y);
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
let KS = 1, KOY = 0;
const SE = (cx, cy, rx, ry) => (cx *= KS, cy = (cy + KOY) * KS, rx *= KS, ry *= KS, { bb: [cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1], f: (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 });
const SC_ = (x0, y0, x1, y1, r) => (x0 *= KS, x1 *= KS, y0 = (y0 + KOY) * KS, y1 = (y1 + KOY) * KS, r *= KS, { bb: [Math.min(x0, x1) - r - 1, Math.min(y0, y1) - r - 1, Math.max(x0, x1) + r + 1, Math.max(y0, y1) + r + 1],
  f: (x, y) => { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, t = clamp(((x - x0) * dx + (y - y0) * dy) / l, 0, 1); return (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2 <= r * r; } });
const SP = pts => { pts = pts.map(p => [p[0] * KS, (p[1] + KOY) * KS]); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { bb: [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1],
  f: (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; } }; };
const SR = (x, y, w, h) => (x *= KS, y = (y + KOY) * KS, w *= KS, h *= KS, { bb: [x - 1, y - 1, x + w + 1, y + h + 1], f: (px, py) => px >= x && px < x + w && py >= y && py < y + h });
const SU = (...s) => ({ bb: [Math.min(...s.map(q => q.bb[0])), Math.min(...s.map(q => q.bb[1])), Math.max(...s.map(q => q.bb[2])), Math.max(...s.map(q => q.bb[3]))], f: (x, y) => s.some(q => q.f(x, y)) });
const SI = (a, b) => ({ bb: a.bb, f: (x, y) => a.f(x, y) && b.f(x, y) });
const SD = (a, b) => ({ bb: a.bb, f: (x, y) => a.f(x, y) && !b.f(x, y) });
const SM = (a, dx, dy) => (dx *= KS, dy *= KS, { bb: [a.bb[0] + dx, a.bb[1] + dy, a.bb[2] + dx, a.bb[3] + dy], f: (x, y) => a.f(x - dx, y - dy) });
function pf(g, col, s) { g.fillStyle = col; const [x0, y0, x1, y1] = s.bb.map(Math.floor); for (let y = Math.max(-1, y0); y <= y1; y++) for (let x = Math.max(-1, x0); x <= x1; x++) if (s.f(x + .5, y + .5)) g.fillRect(x, y, 1, 1); }
// cor base + brilho (cima-esquerda) + sombra (baixo-direita)
function pf3(g, col, s, sh = 1.6, hl = 1) { pf(g, col, s); pf(g, drk(col), SD(s, SM(s, -sh, -sh))); if (hl) pf(g, lit(col), SD(s, SM(s, hl, hl))); }
// contorno interno: separa uma parte da outra (braço na frente do corpo etc.)
function pline(g, s, col = OUT) {
  const w = g.canvas.width, h = g.canvas.height, d = g.getImageData(0, 0, w, h).data, ring = SD(SU(SM(s, 1, 0), SM(s, -1, 0), SM(s, 0, 1), SM(s, 0, -1)), s);
  pf(g, col, { bb: ring.bb, f: (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); return xi >= 0 && yi >= 0 && xi < w && yi < h && d[(yi * w + xi) * 4 + 3] > 0 && ring.f(x, y); } });
}
function art2(w, h, draw, ol = OUT) { const [c, g] = mkCanvas(w, h); draw(g); return crisp(c, ol); }
const OUT = '#1a0f2e';
function crop(c, x, y, w, h) { const [o, g] = mkCanvas(w, h); g.drawImage(c, -x, -y); return o; }

// ---------- PERSONAGENS HUMANOS: todos na MESMA base de pixel art ----------
// Grade de 20x25 pixels (adulto: 20x30) desenhada em 2x, pixel grosso e contorno de 1 pixel, olhando pra direita.
// Só mudam a cabeça (cabelo/boné), as cores e a roupa; o corpo, as poses e os quadros são os mesmos pra todo mundo.
const KID_K = 4 / 3, KID_OY = 1.5, KID_W = 40, KID_H = 50, KID_FOOT = 48; // pé encosta no y 48 do sprite
function withK(k, oy, fn) { const a = KS, b = KOY; KS = k; KOY = oy; try { return fn(); } finally { KS = a; KOY = b; } }
// contorno interno num tom escuro da própria peça: só onde a peça encosta em outra já desenhada (gelatina, inimigos)
function rim(g, s, col) {
  const w = g.canvas.width, h = g.canvas.height, d = g.getImageData(0, 0, w, h).data, op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const [x0, y0, x1, y1] = s.bb.map(Math.floor); g.fillStyle = col;
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) {
    if (!s.f(x + .5, y + .5)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!s.f(x + dx + .5, y + dy + .5) && op(x + dx, y + dy)) { g.fillRect(x, y, 1, 1); break; }
  }
}
function part(g, col, s, sh = 1.4, hl = 1, dk = drk) { pf(g, col, s); pf(g, dk(col), SD(s, SM(s, -sh, -sh))); if (hl) pf(g, lit(col), SD(s, SM(s, hl, hl))); rim(g, s, dk(col, 2.2)); }
// sombra de pele: quente e suave
function skd(c, k = 1) { const [h, s, l] = rgb2hsl(c); return hsl2hex(towards(h, 12, .12 * k), s, l - .085 * k); }
const kidFace = img => crop(img, 6, 2, 28, 28);

// cabeça base (12x11): s = pele, S = sombra da pele. Os cabelos vão por cima (h/H/d = cabelo normal/claro/escuro,
// c/C/b = boné, p = laço, x = apaga). '.' mantém o que está embaixo. ox = colunas à esquerda da cabeça (rabo de cavalo).
const HB_SKULL = ['...ssssss...', '.ssssssssss.', 'ssssssssssss', 'ssssssssssss', 'ssssssssssss', 'ssssssssssss',
  'ssssssssssss', 'ssssssssssssS', '.sssssssssss', '..Sssssssss.', '...SSssssss.'];
const HAIR = {
  teo: { ox: 2, rows: ['......h...h...', '.....hhh.hhh..', '...hhhHHhhhhh.', '.hhhhHHhhhhhhh', 'hhhhhhhhhhhhhh', '..hhhhhhhhh.h.', '.dhhhh........', 'ddhhh.........', '..dhh.........', '...d..........'] },
  super: { ox: 2, top: 1, rows: ['...h...h...h..', '..hH..hH..hh..', '..hHh.hHhhhh..', '..hHHhhHhhhhh.', 'hhhhHHhhhhhhhh', '.hhhhhhhhhhhhh', 'hhhhhhhhhhh.h.', '.dhhhh........', 'ddhhh.........', '..dhh.........', '..dd..........'] },
  lia: { ox: 2, rows: ['......hhhh....', '....hhHHhhhh..', '.pp.hhHhhhhhh.', 'hpphhhhhhhhhhh', 'hhhhhhhhhhhhhh', 'hhhhhhhhh.h.hh', '.hhhhhh.......', '.hhhhh........', '.hhhh.........', '..h...........'] },
  mom: { ox: 1, rows: ['.....hhhh....', '...hhHHhhhh..', '..hhHhhhhhhh.', '.hhhhhhhhhhhh', 'hhhhhhhhhhhhh', 'hhhhhhhhhhhhh', 'hhhhhhh......', 'hhhhh........', 'hhhhh........', 'hhhh.........', 'hhhh.........', 'dhh..........', 'dd...........'] },
  zeca: { rows: ['....cccc....', '..ccCCcccc..', '.ccCcccccccc', '.cccccccccccbb', 'hhhhhhhhhh..', 'dhhhhh.h....', 'dhhh........', 'dhh.........', '.d..........'] },
  brasa: { top: 1, rows: ['...hHh......', '..hHHhhh....', '.hHHhhhhh...', '.hhhhhhhhhh.', 'ddddhhhhhhh.', 'ddddddd.hh..', 'ddddd.......', 'dddd........', 'ddd.........', '.d..........'] },
  lumi: { ox: 2, top: 1, rows: ['...H....H.....', '..hh..hhh.....', '..hhhhhhhhh...', '.hhhHHhhhhhh..', 'hhhHHhhhhhhhh.', '.hhhhhhhhhhhhh', 'hhhhhhhhhh.h.h', '.hhhhhh.......', 'hhhhh.........', '.hhhh.........', 'hhh...........', '.h............'] },
};
const HB_OUT = '#140c1c';
// pose padrão (coordenadas da grade): mãos (fh/bh), tornozelos (ff/bf), cabeça (hx/hy), corpo abaixado (b)
const hbPose = o => Object.assign({ fh: [11, 16], bh: [8, 16], ff: [10, 20], bf: [7, 20], hx: 0, hy: 0, b: 0, eyes: 'n', mouth: 'n', mic: false }, o);
function hbDraw(pal, look, p, H = 25) {
  const W = 20, tall = H - 25, col = new Array(W * H).fill(null), lay = new Int8Array(W * H).fill(-1); let L = 0;
  const put = (x, y, c) => { if (!c || x < 0 || y < 0 || x >= W || y >= H) return; col[y * W + x] = c; lay[y * W + x] = L; };
  const blk = (x, y, c) => { put(x, y, c); put(x + 1, y, c); put(x, y + 1, c); put(x + 1, y + 1, c); };
  const limb = (x0, y0, x1, y1, cf) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); blk(x, y, cf(i / n, y)); } };
  const b = p.b, skin = pal.skin, dk = (c, back) => back ? drk(c, .55) : c;
  const arm = (sx, sy, [hx, hy], back) => { hy++; limb(sx, sy, hx, hy + b, t => dk(t < .4 ? pal.top : skin, back)); blk(hx, hy + b, dk(pal.glove || skin, back)); };
  const leg = ([fx, fy], hipx, back) => {
    fy += tall; const legc = pal.legs || skin;
    limb(hipx, 18, fx, fy, (t, y) => dk(!look.dress && (y <= 18 || pal.legs) ? (pal.shorts || legc) : legc, back));
    const s = dk(pal.shoe, back), w = dk(pal.shoeW || pal.shoe, back);
    put(fx, fy + 1, s); put(fx + 1, fy + 1, w); put(fx + 2, fy + 1, s);
    for (let x = 0; x < 4; x++) put(fx + x, fy + 2, x === 3 ? lit(s, .8) : pal.sole ? dk(pal.sole, back) : drk(s, .5));
  };
  // 0: braço de trás, 1: perna de trás, 2: perna da frente, 3: tronco, 4: cabeça, 5: braço da frente
  L = 0; arm(8, 14 + b, p.bh, true);
  L = 1; leg(p.bf, 8, true);
  L = 2; leg(p.ff, 10, false);
  L = 3;
  for (let y = 13 + b; y <= 17; y++) for (let x = 7; x <= 12; x++) put(x, y, x === 7 ? drk(pal.top, .5) : y === 17 && !look.dress ? (pal.shorts || pal.top) : pal.top);
  if (pal.star && !look.dress) { put(9, 15, pal.star); put(10, 15, pal.star); put(9, 16, drk(pal.star, .5)); put(10, 16, pal.star); }
  if (look.dress) { const bot = 19 + (look.long ? tall - 2 : 0); for (let y = 16; y <= bot; y++) { const g = Math.min(2, (y - 15) >> 1); for (let x = 7 - g; x <= 12 + g; x++) put(x, y, y === bot ? lit(pal.top, .9) : x <= 7 - g ? drk(pal.top, .5) : pal.top); } }
  L = 4;
  const hd = HAIR[look.hair], ox = hd.ox || 0, top = hd.top || 0, hx0 = 4 + p.hx, hy0 = 2 + p.hy + b;
  const cm = { h: pal.hair, H: lit(pal.hair, 1.3), d: drk(pal.hair, .9), s: skin, S: skd(skin, 1.3), c: pal.cap, C: pal.cap && lit(pal.cap, 1.2), b: pal.cap && drk(pal.cap, 1), p: '#ff4a98' };
  HB_SKULL.forEach((r, y) => [...r].forEach((ch, x) => put(hx0 + x, hy0 + y, cm[ch])));
  hd.rows.forEach((r, y) => [...r].forEach((ch, x) => { const X = hx0 + x - ox, Y = hy0 + y - top; if (ch === 'x') { col[Y * W + X] = null; lay[Y * W + X] = -1; } else if (ch !== '.') put(X, Y, cm[ch]); }));
  if (!look.noEar) { put(hx0 + 4, hy0 + 6, skd(skin, 1.3)); put(hx0 + 5, hy0 + 6, skin); put(hx0 + 4, hy0 + 7, skin); put(hx0 + 5, hy0 + 7, skd(skin, 1.3)); }
  const F = (x, y, c) => put(hx0 + x, hy0 + y, c), K = '#1e1030';
  if (p.eyes === 'n') { F(8, 5, '#ffffff'); F(8, 6, '#ffffff'); F(9, 5, K); F(9, 6, pal.eye); }
  else if (p.eyes === 'b') { F(8, 6, K); F(9, 6, K); }
  else if (p.eyes === 'c') { F(8, 6, K); F(9, 5, K); F(10, 6, K); }
  else if (p.eyes === 'x') { F(8, 5, K); F(9, 6, K); F(8, 7, K); }
  if (pal.blush) F(7, 8, pal.blush);
  if (p.mouth === 'n') F(10, 9, K);
  else if (p.mouth === 'o') { F(9, 9, K); F(10, 9, K); F(10, 8, K); }
  else if (p.mouth === 'g') { F(9, 9, K); F(10, 9, '#ffffff'); F(11, 9, K); }
  L = 5; arm(11, 14 + b, p.fh, false);
  if (p.mic) { const mx = p.fh[0], my = p.fh[1] + 1; put(mx + 1, my + b - 1, '#30304a'); blk(mx + 1, my + b - 3, '#c8d0e0'); put(mx + 2, my + b - 3, '#ffffff'); }
  // contorno interno: braço da frente, cabeça e perna da frente ganham contorno em cima do que estava atrás
  const OL = { 2: [0, 1], 4: [0, 1, 2, 3], 5: [0, 1, 2, 3, 4] }, mark = [];
  for (let i = 0; i < W * H; i++) { const ls = OL[lay[i]]; if (!ls) continue; const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (ls.includes(lay[j])) mark.push(j); } }
  for (const j of mark) col[j] = HB_OUT;
  return hbCanvas(col, W, H);
}
// grade -> canvas 2x com contorno de fora
function hbCanvas(col, W, H) {
  const [c, g] = mkCanvas(W, H); col.forEach((v, i) => { if (v) { g.fillStyle = v; g.fillRect(i % W, (i / W) | 0, 1, 1); } }); crisp(c, HB_OUT);
  const [o, g2] = mkCanvas(W * 2, H * 2); g2.imageSmoothingEnabled = false; g2.drawImage(c, 0, 0, W * 2, H * 2); return o;
}
// bola giratória do pulo, na mesma grade
function hbBall(pal, a) {
  const W = 20, H = 25, col = new Array(W * H).fill(null), cx = 9.5, cy = 15.5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); if (r > 6.2) continue;
    const q = ((Math.atan2(dy, dx) - a) % 6.283 + 6.283) % 6.283, sec = Math.floor(q / 1.047);
    let c = sec % 2 ? pal.hair : lit(pal.hair, 1.2); if (r > 5.2 && dx + dy > 0) c = drk(pal.hair, .9);
    const fx = cx + Math.cos(a + .5) * 3.2, fy = cy + Math.sin(a + .5) * 3.2; if (Math.hypot(x - fx, y - fy) < 1.9) c = pal.skin;
    const sx = cx + Math.cos(a + 3.6) * 3.6, sy = cy + Math.sin(a + 3.6) * 3.6; if (Math.hypot(x - sx, y - sy) < 1.5) c = pal.shoe;
    col[y * W + x] = c;
  }
  col[11 * W + 7] = '#ffffff'; col[11 * W + 8] = '#ffffff';
  return hbCanvas(col, W, H);
}
// ciclos: andar (8 quadros) e correr (12 quadros, passada maior e braço dobrado)
function walkPose(i, n = 8) {
  const ph = i / n * 6.283, s = Math.sin(ph), c = Math.cos(ph), up = v => v > .35 ? 1 : 0;
  return hbPose({ ff: [9 + Math.round(2.6 * s), 20 - up(c)], bf: [8 - Math.round(2.6 * s), 20 - up(-c)], fh: [11 - Math.round(2 * s), 16], bh: [8 + Math.round(2 * s), 16], b: Math.abs(s) > .7 ? 1 : 0 });
}
function runPose(i, n = 12) {
  const ph = i / n * 6.283, s = Math.sin(ph), c = Math.cos(ph), up = v => Math.round(Math.max(0, v) * 2);
  return hbPose({ hx: 1, ff: [9 + Math.round(3.6 * s), 20 - up(c)], bf: [8 - Math.round(3.6 * s), 20 - up(-c)], fh: [12 - Math.round(3 * s), 15 - Math.round(Math.max(0, -s))], bh: [8 + Math.round(3 * s), 15 - Math.round(Math.max(0, s))], b: Math.abs(s) > .6 ? 1 : 0 });
}
// poses de canto (batalha de ritmo): parado, ←, ↓, ↑, →
function singPoses() {
  const m = { mic: true };
  return {
    idle0: hbPose({ ...m, fh: [12, 14] }), idle1: hbPose({ ...m, fh: [12, 14], b: 1 }),
    L: hbPose({ ...m, mouth: 'o', hx: -1, fh: [12, 13], bh: [3, 13] }),
    D: hbPose({ ...m, mouth: 'o', b: 2, fh: [12, 14], bh: [6, 16], ff: [12, 20], bf: [5, 20] }),
    U: hbPose({ ...m, mouth: 'o', eyes: 'c', fh: [12, 13], bh: [6, 8] }),
    R: hbPose({ ...m, mouth: 'o', hx: 1, fh: [16, 12], ff: [12, 20] }),
  };
}
const hbFace = img => crop(img, 6, 2, 28, 28);
// monta o conjunto de quadros de um personagem; what: 'all' (herói), 'sing' (cantor), 'walk' (só parado e andando)
function buildKid(pal, look, what = 'all', H = 25) {
  const mk = p => hbDraw(pal, look, p, H), o = {};
  o.idleA = [mk(hbPose()), mk(hbPose({ fh: [11, 17], bh: [8, 17] })), mk(hbPose({ b: 1 })), mk(hbPose({ eyes: 'b' }))];
  o.idle = o.idleA[0]; o.idle1 = o.idleA[2]; o.face = hbFace(o.idle);
  o.walk = []; for (let i = 0; i < 8; i++) o.walk.push(mk(walkPose(i)));
  if (what === 'walk') return o;
  const sp = singPoses(); o.sing = {}; for (const k in sp) o.sing[k] = mk(sp[k]);
  o.npc = [mk(hbPose({ mic: true, fh: [12, 15] })), mk(hbPose({ mic: true, fh: [12, 15], b: 1 }))]; // parado no mundo, segurando o microfone sem cantar
  if (what === 'sing') return o;
  o.run = []; for (let i = 0; i < 12; i++) o.run.push(mk(runPose(i)));
  o.ball = []; for (let i = 0; i < 8; i++) o.ball.push(hbBall(pal, i * .785));
  o.fall = mk(hbPose({ fh: [13, 9], bh: [5, 10], ff: [11, 19], bf: [7, 20], mouth: 'o' }));
  o.atk = mk(hbPose({ hx: 1, fh: [16, 14], bh: [6, 15], ff: [12, 20], bf: [6, 20], mouth: 'g' }));
  o.jatk = mk(hbPose({ hx: 1, fh: [16, 13], bh: [6, 14], ff: [12, 19], bf: [6, 19], mouth: 'g' }));
  o.hurt = mk(hbPose({ hx: -1, fh: [14, 9], bh: [4, 10], ff: [11, 19], eyes: 'x', mouth: 'o' }));
  o.fly = mk(hbPose({ hx: 1, fh: [17, 9], bh: [12, 11], ff: [5, 20], bf: [3, 19], mouth: 'g' }));
  o.win = mk(hbPose({ fh: [13, 7], eyes: 'c', mouth: 'g' }));
  o.r1 = o.run[1]; o.r2 = o.run[4]; o.r3 = o.run[7]; o.jump = o.ball[0];
  return o;
}
// mamãe: mesma base, só com pernas mais compridas (grade 20x30, pé no y 58)
function buildMom() {
  const pal = { hair: '#b8401e', skin: '#ffc890', eye: '#20a060', top: '#18b090', shoe: '#7a2a9a', shoeW: '#7a2a9a', blush: '#ff9a9a' }, look = { hair: 'mom', dress: true, long: true };
  const o = buildKid(pal, look, 'walk', 30); o.wave = hbDraw(pal, look, hbPose({ fh: [13, 7], mouth: 'g', eyes: 'c' }), 30); return o;
}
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
function buildGloop() {
  const mk = p => art2(KID_W, KID_H, g => withK(KID_K, KID_OY, () => drawGloop(g, p)));
  const o = { idleA: [mk({}), mk({ bob: .5 }), mk({ bob: 1 }), mk({ bob: .5, look: 1 })], sing: { idle0: mk({}), idle1: mk({ bob: 1 }), L: mk({ mouth: 'o', look: -1, fh: [22, 22] }), D: mk({ mouth: 'o', bob: 2, fh: [24, 27] }), U: mk({ mouth: 'o', bob: -2, fh: [25, 20] }), R: mk({ mouth: 'o', look: 1, fh: [26, 23] }) } };
  o.idle = o.idleA[0]; o.idle1 = o.idleA[2]; o.npc = [o.idleA[0], o.idleA[2]]; o.face = kidFace(o.idle); return o;
}
// ---------- INIMIGOS (cores do mundo; sombreado colorido; 4 quadros cada) ----------
const EN_K = 1.25;
function enemyArt(col) {
  const [a, , , y] = col, o = {}, eye = (g, x, yy, r = 2.2, lk = 0) => { const e = SE(x, yy, r, r + .4); part(g, '#ffffff', e, .6, 0); pf(g, OUT, SE(x + .6 + lk, yy + .4, r * .45, r * .6)); pf(g, '#ffffff', SE(x - .4, yy - .7, .5, .5)); };
  const frames = (w, h, fn) => [0, 1, 2, 3].map(i => art2(Math.ceil(w * EN_K), Math.ceil(h * EN_K), g => withK(EN_K, 0, () => fn(g, i))));
  o.blob = frames(22, 18, (g, i) => { const q = [0, .8, 0, -.8][i]; const b = SU(SE(11, 11 + q * .4, 9.5 + q, 6 - q * .6), SE(11, 7.5 + q, 6.5 + q * .5, 5 - q * .4)); pf3(g, a, b, 2); pf(g, lit(a, 2.2), SE(7 - q * .5, 5.5 + q, 2, 1.2)); pf(g, lit(a, 2.2), SR(5 - q, 8 + q * .5, 1, 2));
    eye(g, 9, 9 + q * .6); eye(g, 14.5, 9 + q * .6); pf(g, OUT, SC_(10, 13 + q * .3, 13.5, 13 + q * .3, .5)); pf(g, drk(a, 1.6), SR(3 - q, 16.4, 16 + q * 2, .8)); });
  o.rat = frames(24, 16, (g, i) => { const bob = i % 2 ? -.5 : 0, ang = i * .785;
    pf(g, '#30304a', SC_(3, 9 + bob, 0, 5 + [0, -1, 0, 1][i], .8));
    const body = SU(SE(11, 9.5 + bob, 8, 4.5), SP([[17, 6 + bob], [22, 9.5 + bob], [17, 12 + bob]])); pf3(g, a, body, 1.8);
    const ear = SE(12, 4.5 + bob, 2.4, 2.4); part(g, a, ear, 1); pf(g, '#ff8ab0', SE(12, 4.8 + bob, 1.1, 1.1)); eye(g, 16, 8.5 + bob, 1.8); pf(g, OUT, SR(21, 9 + bob, 2, 1));
    for (const x of [7, 15]) { const wh = SE(x, 13, 2.6, 2.6); part(g, '#40405a', wh, .6, 0); pf(g, '#a0a0c0', SC_(x - Math.cos(ang) * 1.8, 13 - Math.sin(ang) * 1.8, x + Math.cos(ang) * 1.8, 13 + Math.sin(ang) * 1.8, .45)); pf(g, '#e0e0f0', SE(x, 13, .6, .6)); }
    pf(g, y, SR(9, 8 + bob, 3, 1)); });
  o.drone = frames(24, 18, (g, i) => { const rw = [9, 5, 1.5, 5][i];
    pf(g, '#30304a', SR(11.5, 0, 1, 3)); pf(g, '#c0c8d8', SC_(12 - rw, .8, 12 + rw, .8, .6));
    const d = SE(12, 7, 5, 4.5); part(g, '#70e8ff', d, 1.4); pf(g, '#ffffff', SE(10.5, 5.5, 1.3, 1)); const b = SE(12, 10.5, 10.5, 3.6); part(g, a, b, 1.6);
    for (let k = 0; k < 4; k++) pf(g, (k + i) % 2 ? y : '#ffffff', SR(5 + k * 4, 10, 2, 2)); pf(g, '#30304a', SR(7, 14, 1, 3)); pf(g, '#30304a', SR(16, 14, 1, 3)); pf(g, y, SR(6, 16, 3, 1)); pf(g, y, SR(15, 16, 3, 1)); });
  o.spiky = frames(22, 18, (g, i) => { const bob = i % 2 ? -.6 : 0, st = [[-1, 1], [0, 0], [1, -1], [0, 0]][i];
    for (const [x, d] of [[6, st[0]], [14, st[1]]]) { const f = SE(x + d * 1.5, 16 - (d > 0 ? .6 : 0), 2.5, 1.4); part(g, '#40405a', f, .6, 0); }
    const sp = SU(...[3, 7, 11, 15, 19].map((x, k) => SP([[x - 3, 10 + bob], [x, 1 + (k % 2) * 2 + bob], [x + 3, 10 + bob]]))); pf3(g, '#e8eef8', sp, 1.2); const s = SE(11, 11 + bob, 9, 5.5); part(g, a, s, 1.8);
    pf(g, drk(a), SR(4, 12 + bob, 14, 1)); eye(g, 14, 11 + bob, 1.7); pf(g, OUT, SR(15, 14 + bob, 3, 1)); });
  o.hopper = frames(22, 18, (g, i) => { const c = [0, 1.2, 2, 1.2][i];
    for (const x of [5, 16]) { const h = 4 - c * .8; pf(g, '#c0c8d8', SR(x, 16 - h, 2, h)); for (let k = 0; k < 2; k++) pf(g, '#808aa0', SR(x, 16 - h + k * h / 2 + h / 4, 2, .7)); const f = SE(x + 1, 16.5, 3, 1.2); part(g, '#40405a', f, .6, 0); }
    const b = SE(11, 8.5 + c, 9 + c * .3, 5.5 - c * .25); pf3(g, a, b, 1.8); eye(g, 7, 4 + c, 2.6); eye(g, 15, 4 + c, 2.6); pf(g, OUT, SR(8, 10 + c, 6, 1)); pf(g, '#ff8ab0', SR(9, 11 + c, 4, 1)); pf(g, lit(a, 2), SR(4, 7 + c, 2, 1)); });
  const dv = enemySprites(col).diver; o.diver = [dv, dv, dv, dv];
  return o;
}

// ---------- MUNDOS (estilo 16-bit vibrante: xadrez com relevo, várias camadas de fundo) ----------
const THEMES = {
  rua: { sky: ['#3a1a78', '#6a2a9a', '#b03c98', '#f0608a', '#ff9a6a', '#ffd070'], en: ['#a08ab8', '#d8c8f0', '#605070', '#ffe040'], drone: ['#50e060', '#b0ff90', '#287028', '#ff40c0'], walker: 'rat', music: 'rua',
    top: '#d8d8ea', topEdge: '#ffe040', fillA: '#e05840', fillB: '#c84434', mortar: '#7a2838', block: '#3a90f0', plat: '#ffb030', edge: '#2a1030' },
  ferro: { sky: ['#1a50b0', '#2a78e0', '#50a8ff', '#90d0ff', '#d0f0ff', '#fff0c0'], en: ['#c08a50', '#f0c890', '#6a4020', '#ffe040'], drone: ['#50e060', '#b0ff90', '#287028', '#ff40c0'], walker: 'rat', music: 'rua',
    top: '#58c838', topEdge: '#a0f060', fillA: '#c87838', fillB: '#a85a28', mortar: '#6a3418', block: '#a0aac0', plat: '#e06030', edge: '#2a1408' },
  jujuba: { sky: ['#30a8ff', '#50c0ff', '#78d8ff', '#a0e8ff', '#c8f4ff', '#f0fcff'], en: ['#90f040', '#d0ff90', '#409020', '#ff40c0'], drone: ['#ff9020', '#ffd070', '#b04a00', '#40e0ff'], walker: 'blob', music: 'planeta',
    top: '#ff5ab0', topEdge: '#ffd0f0', fillA: '#ffffff', fillB: '#ff7ac0', mortar: '#d03c90', block: '#9a50ff', plat: '#ffc040', edge: '#5a1040', water: ['#ff9ad8', '#ff70c0', '#e050a8', '#c03890'] },
  magma: { sky: ['#1a0010', '#3a0618', '#600c1a', '#901a18', '#c03a14', '#f07020'], en: ['#ff8030', '#ffc870', '#a03010', '#ffff60'], drone: ['#c8c8e0', '#ffffff', '#606070', '#ff3030'], walker: 'blob', music: 'planeta',
    top: '#5a3a5a', topEdge: '#ff9020', fillA: '#3a2440', fillB: '#2c1a32', mortar: '#ff5a10', block: '#7a5a70', plat: '#9a6a80', edge: '#100410', water: ['#ffe040', '#ffa020', '#ff6010', '#d83010'] },
  cristal: { sky: ['#08061e', '#120c3a', '#1e1456', '#2e1c72', '#44248e', '#5c30a8'], en: ['#40f0f0', '#c0ffff', '#1a8090', '#ff60ff'], drone: ['#ff60c8', '#ffb0e0', '#a02070', '#60ffff'], walker: 'blob', music: 'planeta',
    top: '#40e8f0', topEdge: '#e0ffff', fillA: '#3a2470', fillB: '#2c1a58', mortar: '#a060ff', block: '#9050f0', plat: '#40c8e0', edge: '#0a0420' },
  nave: { sky: ['#04050e', '#080c1c', '#0e1428', '#141c36', '#1a2444', '#202c52'], en: ['#60e040', '#b0ff90', '#2a7020', '#ff40c0'], drone: ['#b0b8d0', '#ffffff', '#505870', '#60ff90'], walker: 'blob', music: 'chefe',
    top: '#b0b8d0', topEdge: '#40ff90', fillA: '#5a6480', fillB: '#4a5270', mortar: '#2a3048', block: '#8a50e0', plat: '#40ff90', edge: '#080a18' },
};
function makeTiles(th, key) {
  const t = {}, P = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const fill = (g, base, v) => {
    P(g, base, 0, 0, 16, 16);
    if (key === 'rua') { // tijolos
      for (let y = 0; y < 16; y += 4) { P(g, th.mortar, 0, y + 3, 16, 1); const off = (y / 4 + v) % 2 ? 4 : 0; for (let x = off; x < 16; x += 8) P(g, th.mortar, x + 7, y, 1, 3); P(g, lit(base), 0, y, 16, 1); }
    } else if (key === 'ferro') { P(g, lit(base), 0, 0, 16, 1); P(g, lit(base), 0, 0, 1, 16); P(g, drk(base), 15, 0, 1, 16); P(g, drk(base), 0, 15, 16, 1); P(g, drk(base, 1.5), 3, 3, 2, 2); P(g, lit(base, 1.5), 11, 10, 2, 1); P(g, '#a0a8b8', 6 + v * 4, 8, 2, 2); }
    else if (key === 'jujuba') { P(g, lit(base, .6), 0, 0, 16, 2); P(g, lit(base, .6), 0, 0, 2, 16); P(g, drk(base, .6), 14, 0, 2, 16); P(g, drk(base, .6), 0, 14, 16, 2); if (v) P(g, '#ffffff', 4, 4, 2, 2); }
    else if (key === 'magma') { P(g, lit(base), 0, 0, 16, 1); P(g, drk(base), 0, 15, 16, 1); for (let x = 0; x < 16; x++) { const y = Math.round(8 + Math.sin((x + v * 8) * .7) * 3); P(g, th.mortar, x, y); if (x % 3 === 0) P(g, '#ffd040', x, y); } }
    else if (key === 'cristal') { P(g, lit(base), 0, 0, 16, 1); P(g, drk(base), 0, 15, 16, 1); g.fillStyle = v ? '#60e8ff' : '#b080ff'; g.beginPath(); g.moveTo(4, 13); g.lineTo(7, 4); g.lineTo(10, 13); g.fill(); P(g, '#ffffff', 6, 7, 1, 4); }
    else if (key === 'nave') { P(g, lit(base), 0, 0, 16, 1); P(g, lit(base), 0, 0, 1, 16); P(g, drk(base), 15, 0, 1, 16); P(g, drk(base), 0, 15, 16, 1); for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) P(g, '#c8d0e8', x, y); if (v) P(g, '#40ff90', 5, 7, 6, 2); }
  };
  t.fill = [0, 1].map(v => { const [c, g] = mkCanvas(16, 16); fill(g, v ? th.fillB : th.fillA, v); return c; });
  t.top = [0, 1].map(v => {
    const [c, g] = mkCanvas(16, 16); fill(g, v ? th.fillB : th.fillA, v); const T0 = th.top;
    if (key === 'rua') { P(g, T0, 0, 0, 16, 6); P(g, '#ffffff', 0, 0, 16, 1); P(g, drk(T0), 0, 5, 16, 1); P(g, drk(T0), 7, 1, 1, 4); P(g, th.topEdge, 0, 6, 16, 1); P(g, drk(th.topEdge), 0, 7, 16, 1); }
    else if (key === 'ferro' || key === 'jujuba') { // grama/cobertura que escorre
      for (let x = 0; x < 16; x++) { const d = 4 + Math.round(Math.abs(Math.sin((x + v * 16) * .55)) * 3); P(g, T0, x, 0, 1, d); P(g, drk(T0), x, d, 1, 1); P(g, th.edge, x, d + 1, 1, 1); }
      P(g, th.topEdge, 0, 0, 16, 1); P(g, lit(T0), 0, 1, 16, 1);
      if (key === 'ferro') for (const x of [2, 7, 12]) P(g, th.topEdge, x, -0, 1, 1), P(g, lit(T0), x + 1, 2, 1, 1); else ['#40e0ff', '#ffe040', '#80ff60', '#ffffff'].forEach((cc, i) => P(g, cc, 2 + i * 4 + v, 2 + (i % 2), 2, 1));
    }
    else if (key === 'magma') { P(g, T0, 0, 0, 16, 5); P(g, lit(T0), 0, 0, 16, 1); P(g, th.topEdge, 0, 5, 16, 1); P(g, '#ffe060', 2 + v * 6, 5, 4, 1); P(g, drk(T0, 1.5), 0, 6, 16, 1); }
    else if (key === 'cristal') { for (let x = 0; x < 16; x++) { const h = 3 + Math.round(Math.abs(Math.sin((x + v * 5) * 1.3)) * 3); P(g, T0, x, 0, 1, h); P(g, th.topEdge, x, 0, 1, 1); P(g, drk(T0), x, h, 1, 1); } }
    else if (key === 'nave') { P(g, T0, 0, 0, 16, 4); P(g, '#ffffff', 0, 0, 16, 1); P(g, th.topEdge, 0, 4, 16, 2); P(g, lit(th.topEdge), 0, 4, 16, 1); P(g, drk(T0), 0, 6, 16, 1); }
    return c;
  });
  t.block = art(14, 14, g => { const b = th.block; R(g, b, 0, 0, 14, 14); R(g, lit(b, 1.4), 0, 0, 14, 2); R(g, lit(b, 1.4), 0, 0, 2, 14); R(g, drk(b, 1.3), 12, 0, 2, 14); R(g, drk(b, 1.3), 0, 12, 14, 2); R(g, lit(b, 2.2), 1, 1, 2, 1); R(g, drk(b), 4, 4, 6, 6); R(g, b, 5, 5, 4, 4); });
  t.plat = art(16, 6, g => { const b = th.plat; R(g, b, 0, 0, 16, 6); R(g, lit(b, 1.5), 0, 0, 16, 1); R(g, lit(b), 0, 1, 16, 1); R(g, drk(b), 0, 4, 16, 1); R(g, drk(b, 1.8), 0, 5, 16, 1); R(g, drk(b), 7, 1, 1, 3); R(g, lit(b, 2), 2, 2, 2, 1); }, null);
  t.spike = art(16, 11, g => { for (let k = 0; k < 2; k++) { const x = k * 8; g.fillStyle = '#e8eefa'; g.beginPath(); g.moveTo(x, 11); g.lineTo(x + 4, 0); g.lineTo(x + 8, 11); g.fill(); g.fillStyle = '#9aa4c0'; g.beginPath(); g.moveTo(x + 4, 0); g.lineTo(x + 8, 11); g.lineTo(x + 5, 11); g.fill(); R(g, '#ffffff', x + 3, 3, 1, 6); } });
  return t;
}
// céu com degradê "pontilhado" (transições de faixa com xadrez de pixels)
function skyTile(cols) {
  const [c, g] = mkCanvas(4, H), bh = H / cols.length;
  for (let y = 0; y < H; y++) { const f = y / bh, i = Math.floor(f), fr = f - i; for (let x = 0; x < 4; x++) { const nxt = cols[Math.min(cols.length - 1, i + 1)], dith = fr > .75 ? ((x + y) % 2 === 0) : fr > .88 ? true : false; g.fillStyle = dith ? nxt : cols[i]; g.fillRect(x, y, 1, 1); } }
  return c;
}
function cloudLayer(c1, seed, y0 = 30) {
  const [c, g] = mkCanvas(512, 120), r = mulberry(seed);
  for (let i = 0; i < 7; i++) {
    const cx = i * 74 + r() * 30, cy = y0 + r() * 40, n = 4 + Math.floor(r() * 3), puffs = [];
    for (let k = 0; k < n; k++) puffs.push(SE(cx + (k - n / 2) * 9 + r() * 4, cy - Math.sin(k / (n - 1) * 3.14) * 7, 8 + r() * 5, 6 + r() * 3));
    const s = SU(...puffs, SR(cx - n * 5, cy - 2, n * 10, 6)); const wrap = dx => SM(s, dx, 0);
    for (const dx of [0, -512, 512]) { pf(g, drk(c1, .6), SM(wrap(dx), 1, 2)); pf(g, c1, wrap(dx)); pf(g, '#ffffff', SD(wrap(dx), SM(wrap(dx), 0, 2))); pf(g, drk(c1, .5), SI(wrap(dx), SR(-600, cy + 2, 1700, 3))); }
  }
  return c;
}
function makeBg(key, th) {
  const L_ = [], r = mulberry(key.length * 99 + 7), mk = () => mkCanvas(512, H), wrap = (fn) => { fn(0); fn(-512); fn(512); };
  const hills = (g, base, amp, col, n, n2, stripes) => { for (let x = 0; x < 512; x++) { const y = Math.round(base - Math.abs(Math.sin(x / 512 * Math.PI * n)) * amp - Math.sin(x / 512 * Math.PI * 2 * n2) * amp * .18); g.fillStyle = col; g.fillRect(x, y, 1, H - y); g.fillStyle = lit(col, 1.2); g.fillRect(x, y, 1, 2); if (stripes) for (let yy = y + 6; yy < H; yy += 8) { g.fillStyle = drk(col, .5); g.fillRect(x, yy + ((x >> 3) % 2), 1, 2); } } };
  const sky = skyTile(th.sky); let deco = {}, water = null;
  if (key === 'rua') {
    deco = { sun: ['#ffe890', '#ff9a50', 90, 118, 30, true] };
    L_.push([cloudLayer('#ffb8c8', 3, 26), .06, 0, 'drift']);
    const [f, fg] = mk(); for (let i = 0; i < 20; i++) { const x = Math.floor(r() * 512), w = 18 + Math.floor(r() * 24), h = 46 + Math.floor(r() * 70); wrap(dx => { R(fg, '#3a1a5a', x + dx, H - 40 - h, w, h + 40); R(fg, '#4e2a78', x + dx, H - 40 - h, 2, h + 40); for (let wy = H - 36 - h; wy < H - 48; wy += 7) for (let wx = x + dx + 4; wx < x + dx + w - 3; wx += 5) if (hash(wx * 3 + wy) > .5) R(fg, hash(wx + wy) > .7 ? '#ffe880' : '#ff9a60', wx, wy, 2, 3); }); }
    L_.push([f, .15, 0]);
    const [m, mg] = mk(); for (let i = 0; i < 7; i++) { const x = i * 73 + 10, c = ['#ff6a6a', '#5ac0ff', '#ffd040', '#70e070', '#ff8ad0'][i % 5]; wrap(dx => { const X = x + dx;
      R(mg, OUT, X - 1, H - 95, 48, 45); R(mg, c, X, H - 94, 46, 44); R(mg, lit(c), X, H - 94, 46, 2); R(mg, drk(c), X + 40, H - 94, 6, 44);
      mg.fillStyle = OUT; mg.beginPath(); mg.moveTo(X - 6, H - 93); mg.lineTo(X + 23, H - 116); mg.lineTo(X + 52, H - 93); mg.fill(); mg.fillStyle = '#c02848'; mg.beginPath(); mg.moveTo(X - 3, H - 94); mg.lineTo(X + 23, H - 113); mg.lineTo(X + 49, H - 94); mg.fill();
      R(mg, '#fff8c0', X + 7, H - 84, 10, 10); R(mg, '#fff8c0', X + 28, H - 84, 10, 10); R(mg, OUT, X + 12, H - 84, 1, 10); R(mg, '#7a3a1a', X + 19, H - 70, 8, 20); R(mg, '#505070', X + 60, H - 126, 2, 76); R(mg, '#fff090', X + 56, H - 130, 10, 4); }); }
    L_.push([m, .4, 0]);
  } else if (key === 'ferro') {
    deco = { sun: ['#fffbe0', '#ffe080', 400, 40, 16] };
    L_.push([cloudLayer('#ffffff', 5, 20), .05, 0, 'drift']);
    const [f, fg] = mk(); hills(fg, H - 66, 46, '#5a70c0', 3, 7, true); L_.push([f, .12, 0]);
    const [m, mg] = mk(); hills(mg, H - 56, 26, '#8a5a3a', 5, 11);
    for (let i = 0; i < 10; i++) { const x = i * 52, c = ['#ff4a4a', '#30c8c0', '#ffd030', '#6a7aff', '#ff8020'][i % 5], yy = H - 74 - (i % 3) * 12; wrap(dx => { const X = x + dx; R(mg, OUT, X - 1, yy - 11, 42, 26); R(mg, c, X, yy, 40, 14); R(mg, lit(c), X, yy, 40, 2); R(mg, drk(c), X + 6, yy - 10, 26, 10); R(mg, '#a0e8ff', X + 9, yy - 8, 8, 6); R(mg, OUT, X + 5, yy + 12, 8, 7); R(mg, OUT, X + 27, yy + 12, 8, 7); }); }
    for (let i = 0; i < 2; i++) { const x = 90 + i * 256; wrap(dx => { R(mg, '#ffb020', x + dx, H - 190, 4, 130); R(mg, '#ffb020', x + dx, H - 190, 70, 4); R(mg, OUT, x + dx + 66, H - 186, 1, 34); R(mg, '#808aa0', x + dx + 58, H - 152, 17, 7); }); }
    L_.push([m, .35, 0]);
  } else if (key === 'jujuba') {
    deco = {};
    L_.push([cloudLayer('#ffffff', 9, 24), .05, 0, 'drift']);
    const [f, fg] = mk(); hills(fg, H - 76, 64, '#b080ff', 2, 4, true); hills(fg, H - 58, 40, '#ff8ad8', 3, 6, true); L_.push([f, .12, 0]);
    const [m, mg] = mk(); for (let i = 0; i < 9; i++) { const x = i * 57 + 20, c = ['#ff4040', '#ffd020', '#40d0ff', '#a050ff'][i % 4]; wrap(dx => { const X = x + dx; R(mg, OUT, X + 8, H - 92, 5, 52); R(mg, '#fff0f8', X + 9, H - 92, 3, 52);
      pf(mg, OUT, SE(X + 10, H - 100, 13, 13)); pf(mg, c, SE(X + 10, H - 100, 12, 12)); pf(mg, '#ffffff', SE(X + 10, H - 100, 8, 8)); pf(mg, c, SE(X + 10, H - 100, 4.5, 4.5)); pf(mg, '#ffffff', SE(X + 6, H - 106, 2, 1.5)); }); }
    L_.push([m, .32, 0]); water = { y: H - 46, cols: th.water };
  } else if (key === 'magma') {
    deco = { sun: ['#ffe070', '#ff8030', 270, 46, 16], embers: true };
    const [f, fg] = mk(); for (let i = 0; i < 4; i++) { const x = i * 128 + 30; wrap(dx => { const X = x + dx; fg.fillStyle = '#4a1430'; fg.beginPath(); fg.moveTo(X - 74, H - 40); fg.lineTo(X - 12, H - 156); fg.lineTo(X + 12, H - 156); fg.lineTo(X + 74, H - 40); fg.fill(); fg.fillStyle = '#5e1c3c'; fg.beginPath(); fg.moveTo(X - 12, H - 156); fg.lineTo(X - 40, H - 40); fg.lineTo(X - 74, H - 40); fg.fill(); R(fg, '#ff6010', X - 10, H - 158, 20, 4); R(fg, '#ffd040', X - 6, H - 160, 12, 2); R(fg, '#ff6010', X - 2, H - 156, 4, 60); R(fg, '#ffb030', X - 1, H - 156, 1, 50); }); }
    L_.push([f, .12, 0]);
    const [m, mg] = mk(); hills(mg, H - 50, 30, '#2a0e22', 4, 9); for (let i = 0; i < 6; i++) { const x = i * 85 + 40; wrap(dx => { R(mg, '#ff5010', x + dx, H - 108, 8, 70); R(mg, '#ffc030', x + dx + 2, H - 108, 3, 70); }); }
    L_.push([m, .3, 0]); water = { y: H - 40, cols: th.water };
  } else if (key === 'cristal') {
    deco = { stars: true, planet: ['#ff90c8', '#c04088', 96, 52, 24, '#ffd0f0'], aurora: true };
    const [f, fg] = mk(); for (let i = 0; i < 8; i++) { const x = i * 64 + 10, h = 60 + (i * 37) % 70; wrap(dx => { const X = x + dx; fg.fillStyle = '#3a2078'; fg.beginPath(); fg.moveTo(X, H - 40); fg.lineTo(X + 12, H - 40 - h); fg.lineTo(X + 24, H - 40); fg.fill(); fg.fillStyle = '#5a38b0'; fg.beginPath(); fg.moveTo(X + 12, H - 40 - h); fg.lineTo(X, H - 40); fg.lineTo(X + 8, H - 40); fg.fill(); }); }
    L_.push([f, .12, 0]);
    const [m, mg] = mk(); for (let i = 0; i < 7; i++) { const x = i * 73 + 30, h = 40 + (i * 53) % 50, c = i % 2 ? '#60f0ff' : '#c070ff'; wrap(dx => { const X = x + dx; mg.fillStyle = OUT; mg.beginPath(); mg.moveTo(X - 1, H - 39); mg.lineTo(X + 8, H - 42 - h); mg.lineTo(X + 17, H - 39); mg.fill(); mg.fillStyle = c; mg.beginPath(); mg.moveTo(X, H - 40); mg.lineTo(X + 8, H - 40 - h); mg.lineTo(X + 16, H - 40); mg.fill(); mg.fillStyle = drk(c); mg.beginPath(); mg.moveTo(X + 8, H - 40 - h); mg.lineTo(X + 16, H - 40); mg.lineTo(X + 10, H - 40); mg.fill(); R(mg, '#ffffff', X + 6, H - 30 - h, 1, h - 16); }); }
    L_.push([m, .3, 0]);
  } else if (key === 'nave') {
    deco = { stars: true };
    const [f, fg] = mk(); for (let i = 0; i < 8; i++) { const x = i * 64; wrap(dx => { const X = x + dx; R(fg, '#1a2444', X, 0, 60, H); R(fg, '#283458', X, 0, 2, H); R(fg, '#000010', X + 10, 40, 40, 50); R(fg, '#3a4a70', X + 8, 38, 44, 2); R(fg, '#40ff90', X + 2, 120, 56, 2); R(fg, '#26304e', X + 28, 100, 4, H); }); }
    L_.push([f, .15, 0]);
    const [m, mg] = mk(); for (let i = 0; i < 8; i++) { const x = i * 64 + 20; wrap(dx => { const X = x + dx; R(mg, OUT, X - 1, H - 111, 26, 72); R(mg, '#34406a', X, H - 110, 24, 70); R(mg, '#4a5888', X, H - 110, 24, 2); R(mg, (i % 2 ? '#ff40c0' : '#40ff90'), X + 4, H - 104, 4, 4); R(mg, '#60c0ff', X + 12, H - 104, 8, 2); R(mg, '#20284a', X + 18, H - 108, 6, 68); }); }
    L_.push([m, .32, 0]);
  }
  for (const l of L_) crisp(l[0], null);
  // textura da água/lava (linhas com brilho que tremem)
  if (water) { const [wc, wg] = mkCanvas(512, H - water.y); for (let y = 0; y < H - water.y; y++) { const c = water.cols[Math.min(water.cols.length - 1, Math.floor(y / (H - water.y) * water.cols.length))]; R(wg, c, 0, y, 512, 1); for (let x = 0; x < 512; x += 1) if (hash(x * 7 + y * 131) > .93) R(wg, y < 3 ? '#ffffff' : lit(c, 1.5), x, y, 3 + (y >> 2), 1); } water.tex = wc; }
  return { sky, layers: L_, deco, water };
}
function drawBg(B, cam, camY, t, g = g) {
  for (let x = 0; x < W; x += 4) g.drawImage(B.sky, x, 0);
  const d = B.deco || {};
  if (d.stars) for (let i = 0; i < 80; i++) { if (hash(i * 3.1 + Math.floor(t * 2 + i)) < .1) continue; g.fillStyle = i % 9 ? '#ffffff' : '#ffe080'; g.fillRect(Math.floor(((hash(i) * 1000 - cam * .04) % W + W) % W), Math.floor(hash(i + 7) * 150), i % 13 ? 1 : 2, 1); }
  if (d.aurora) for (let k = 0; k < 3; k++) { g.fillStyle = ['rgba(80,255,200,.13)', 'rgba(160,100,255,.13)', 'rgba(80,200,255,.1)'][k]; for (let x = 0; x < W; x += 2) { const y = 30 + k * 14 + Math.sin(x * .02 + t * .6 + k) * 10; g.fillRect(x, y, 2, 10 + Math.sin(x * .05 + k) * 4); } }
  if (d.sun) { const [c, c2, x, y, r, cut] = d.sun; for (let k = -r; k <= r; k++) { if (cut && k > 4 && (k % 6) < Math.min(4, (k - 4) / 4 + 1)) continue; const w = Math.round(Math.sqrt(r * r - k * k)); g.fillStyle = k > r * .2 ? c2 : c; g.fillRect(Math.round(x - cam * .02) - w, y + k, w * 2, 1); } }
  if (d.planet) { const [c1, c2, x, y, r, ring] = d.planet; drawPlanet(g, x - cam * .02, y, r, c1, c2, ring); }
  const oy = Math.round(camY * .25);
  for (const [img, par, dy, mode] of B.layers) {
    const x0 = -Math.round((((cam * par) + (mode === 'drift' ? t * 6 : 0)) % 512 + 512) % 512), yy = mode === 'drift' ? Math.round(-oy * .2) : Math.round(-oy * par * 2 + 8);
    for (let x = x0; x < W; x += 512) g.drawImage(img, x, yy);
  }
  if (B.water) { const w = B.water, hgt = H - w.y, ty = Math.round(w.y + 8 - oy * .6); // paralaxe por linha (efeito clássico 16-bit)
    for (let y = 0; y < hgt; y++) { const par = .3 + y / hgt * .5, off = Math.round(((cam * par + Math.sin(t * 2 + y * .7) * 2) % 512 + 512) % 512); for (let x = -off; x < W; x += 512) g.drawImage(w.tex, 0, y, 512, 1, x, ty + y, 512, 1); } }
  if (d.embers) for (let i = 0; i < 24; i++) { const x = ((hash(i) * 600 - cam * .5 + Math.sin(t + i) * 10) % W + W) % W, y = H - ((t * (20 + hash(i + 3) * 30) + hash(i + 9) * H) % H); g.fillStyle = i % 3 ? '#ffb030' : '#ffe080'; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
}

function bands(g, cols, w, h, y0 = 0) { const bh = (h - y0) / cols.length; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, Math.round(y0 + i * bh), w, Math.ceil(bh) + 1); }); }

// ---------- ELENCO ----------
const SPR = {};
const PAL_TEO = { hair: '#8a4a22', skin: '#ffc890', eye: '#2a6cff', top: '#ee3040', star: '#ffd83a', shorts: '#3058e0', shoe: '#ff3040', shoeW: '#ffffff', sole: '#9090b0', blush: '#ff9a9a', collar: '#ffffff' };
const PAL_SUPER = { ...PAL_TEO, hair: '#ffd21e', eye: '#10c8a8' };
const PAL_DARK = { ...PAL_TEO, hair: '#3a1a5a', skin: '#a8a0c8', eye: '#ff2040', top: '#2a2238', star: '#ff2040', shorts: '#1a1428', shoe: '#801830', collar: '#ff2040', blush: null };
SPR.boy = buildKid(PAL_TEO, { hair: 'teo' });
SPR.boySuper = buildKid(PAL_SUPER, { hair: 'super' });
SPR.dark = buildKid(PAL_DARK, { hair: 'super' });
SPR.momSet = buildMom(); SPR.mom = SPR.momSet.idle;
SPR.lia = buildKid({ hair: '#f0b030', skin: '#ffd0a0', eye: '#2a6cff', top: '#ff4a98', shoe: '#ffffff', shoeW: '#ff4a98', blush: '#ff8aa8' }, { hair: 'lia', dress: true }, 'walk');
SPR.sis = SPR.lia.idle;
SPR.zeca = buildKid({ hair: '#2a1a10', skin: '#a8643a', eye: '#3a2010', top: '#20b060', shorts: '#4a4a60', shoe: '#ffffff', shoeW: '#30304a', sole: '#ffe040', cap: '#ff9020' }, { hair: 'zeca' }, 'sing');
SPR.brasa = buildKid({ hair: '#ff4a10', skin: '#ffd0a8', eye: '#ff8020', top: '#30283a', star: '#ff6020', shorts: '#1a1424', shoe: '#40384a', shoeW: '#7a7088', sole: '#ff6020' }, { hair: 'brasa' }, 'sing');
SPR.lumi = buildKid({ hair: '#40e8f0', skin: '#f0d8ff', eye: '#a040ff', top: '#9a40f0', shoe: '#40e8f0', shoeW: '#ffffff', blush: '#ff9ad8' }, { hair: 'lumi', dress: true }, 'sing');
SPR.gloop = buildGloop();
SPR.wrench = spr(['........kkkk', 'kkkkkkkkgGgk', 'kGGGGGGGgk..', 'kggggggggk..', 'kkkkkkkkgGgk', '........kkkk'], { k: '#140c1c', g: '#8a92a8', G: '#e4eaf4' });

// ---------- INIMIGOS DA NAVE (sprites de texto) ----------
const EN_ROWS = {
  blob: ['................', '................', '................', '......kkkk......', '....kkaaaakk....', '...kaAAaaaaak...', '..kaAwwaawwaak..', '..kaAwkaawkaak..',
    '.kaaawkaawkaaak.', '.kaaaaaaaaaaaak.', '.kaaaakkkkaaaak.', '.kaaaaaaaaaaaak.', '.kdaaaaaaaaaadk.', '..kddaaaaaaddk..', '...kkkkkkkkkk...', '................'],
  rat: ['................', '................', '................', '................', '................', '..........kk....', '.........kaak...', '...kkkkkkaaawk..',
    '..kaAAaaaaaabkk.', '.kaAaaaaaaaaaaak', 'kkaaaaaaaaaakkk.', 'k.kaaaaaaaaak...', 'k..kdk..kdk.....', '.k.kk....kk.....', '................', '................'],
  drone: ['......kkkk......', '.....kcCCck.....', '....kcCwwCck....', '..kkkkkkkkkkkk..', '.kaAAaaaaaaaaak.', 'kaAaayyaayyaaaak', 'kaaaayyaayyaaaak', '.kdaaaaaaaaaadk.', '..kkkkkkkkkkkk..', '....k.k..k.k....'],
  spiky: ['..k...k...k.....', '.kwk.kwk.kwk....', '.kwwkkwwkkwwk...', 'kaaaaaaaaaaaak..', 'kaAAaaaaaaaaaak.', 'kaAaaaaaaaaaaak.', 'kaaaaaaaaaawkak.', 'kaaaaaaaaaakkak.',
    'kdaaaaaaaaaaaak.', '.kddddddddddk...', '..kfk..kfk......', '..kkk..kkk......'],
  hopper: ['...kk....kk.....', '..kwbk..kwbk....', '..kwwkkkkwwk....', '.kaaaaaaaaaak...', 'kaAAaaaaaaaaak..', 'kaAaakkkkkaaak..', 'kaaaaaaaaaaaak..', '.kaaaaaaaaaak...', 'kfkdaaaaaadkfk..', 'kfkkkkkkkkkkfk..'],
  diver: ['kk..............', 'kakk............', '.kaakkk.........', '.kaAAaakkkk.....', '..kaAaaaaacckk..', '..kaaaaaaaccwwk.', '..kaaaaaaaccwwk.', '..kdaaaaaacckk..', '.kddddddkkkk....', '.kddkkk.........', 'kdkk............', 'kk..............'],
};
function enemySprites(col) {
  const pal = { k: '#140c1c', a: col[0], A: col[1], d: col[2], w: '#ffffff', b: '#140c1c', c: '#70e8ff', C: '#c8f8ff', y: col[3] || '#ffe040', f: '#3a2a40' };
  const o = {}; for (const k in EN_ROWS) o[k] = spr(EN_ROWS[k], pal); return o;
}

// ---------- ITENS ----------
const PI = { k: '#140c1c', y: '#ffc820', Y: '#fff2a0', d: '#c07800' };
SPR.coin = [
  spr(['..kkkk..', '.kyYYyk.', 'kyYyyyyk', 'kyYyyydk', 'kyyyyydk', 'kyyyyddk', '.kyddddk', '..kkkk..'], PI),
  spr(['...kk...', '..kYyk..', '..kYyk..', '..kyyk..', '..kyyk..', '..kydk..', '..kydk..', '...kk...'], PI),
  spr(['...kk...', '...kk...', '...kk...', '...kk...', '...kk...', '...kk...', '...kk...', '...kk...'], PI),
];
const GEAR = ['....kkkk....', '..k.kggk.k..', '.kgkkGGkkgk.', '..kGGggggk..', 'kkkGgkkkgkkk', 'kgGgk..kggdk', 'kgggk..kggdk', 'kkkgkkkkgkkk', '..kggggddk..', '.kgkkddkkdk.', '..k.kddk.k..', '....kkkk....'];
SPR.part = spr(GEAR, { k: '#140c1c', g: '#9aa4b8', G: '#e8eef8', d: '#5a6278' });
SPR.gold = spr(GEAR, { k: '#140c1c', g: '#ffc020', G: '#fff4a0', d: '#c07000' });
SPR.frag = spr(['.....kk.....', '....kYYk....', '....kYyk....', 'kkkkkYykkkkk', 'kpYYYYyyyypk', '.kpYYyyyypk.', '..kpYyyypk..', '..kpyyyyyk..', '.kpyykkyypk.', '.kppk..kppk.', '.kkk....kkk.'], { k: '#140c1c', Y: '#ffffff', y: '#ffe040', p: '#ff50c0' });
SPR.gem = spr(['...kk...', '..kCck..', '.kCwcck.', 'kCwcccck', 'kcccccdk', '.kccddk.', '..kcdk..', '...kk...'], { k: '#140c1c', c: '#40d8f0', C: '#a0f4ff', w: '#ffffff', d: '#1878b0' });
SPR.check = spr(['.......kk', '......kgk', 'kk...kgk.', 'kgk.kgk..', '.kgkgk...', '..kgk....', '...k.....'], { k: '#140c1c', g: '#50ff70' });
SPR.heart = spr(['.kk.kk.', 'kRrkrrk', 'kRrrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'], { k: '#140c1c', r: '#ff2850', R: '#ffa0b0' });
SPR.crate = spr(['kkkkkkkkkkkkkk', 'kWwwwwwwwwwwdk', 'kwkkwwwwwwkkdk', 'kwwkkwwwwkkwdk', 'kwwwkkwwkkwwdk', 'kwwwwkkkkwwwdk', 'kwwwwkkkkwwwdk', 'kwwwkkwwkkwwdk',
  'kwwkkwwwwkkwdk', 'kwkkwwwwwwkkdk', 'kddddddddddddk', 'kkkkkkkkkkkkkk'], { k: '#3a1c0c', W: '#f0b060', w: '#c88038', d: '#8a4a18' });
SPR.ship = spr([
  '......kkkk..............', '.....kgGGgk.............', '..kkkkgggggkkkkk........', '.krrRRrrrrrrrrrrkk......', 'krRRrrrrcCCcrrrrrrkk....', 'krrrrrrrcwwcrrrrrrrrkk..',
  'kyyrrrrrcCCcrrrrrrrrrrk.', 'kOyrrrrrrrrrrrrrrrrrrrrk', 'kyyrrrrrrrrrrrrrrrrdddk.', 'krrrrrrrrrrrrrrrdddkk...', '.kdddddddddddddkkk......', '..kkkkgggggkkkk.........', '.....kgGGgk.............', '......kkkk..............'],
  { k: '#140c1c', r: '#e83838', R: '#ff8070', d: '#9a1c28', g: '#8a92a8', G: '#e4eaf4', c: '#40c8f0', C: '#a0ecff', w: '#ffffff', y: '#ffd030', O: '#ff8000' });
SPR.ufo = spr(['......kkkk......', '.....kcCCck.....', '....kcCwwCck....', '..kkkkkkkkkkkk..', '.kmMMmmmmmmmmmk.', 'kmMmmyymmyymmmmk', 'kmmmmyymmyymmmmk', '.kdmmmmmmmmmmdk.', '..kkkkkkkkkkkk..'],
  { k: '#140c1c', c: '#60ff90', C: '#c0ffd0', w: '#fff', m: '#a0a8c0', M: '#e8eef8', d: '#5a6078', y: '#ff40c0' });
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

// ---------- CHEFES ----------
SPR.garra = art(48, 44, g => {
  R(g, '#3a3a48', 2, 34, 44, 10); for (let i = 0; i < 5; i++) { ell(g, '#6a6a80', 7 + i * 8.5, 39, 3.5, 3.5); R(g, '#222', 6 + i * 8.5, 38, 2, 2); }
  R(g, '#7a8698', 9, 12, 30, 23); for (let y = 15; y < 35; y += 6) R(g, '#5a6478', 9, y, 30, 2); R(g, '#c0cad8', 12, 12, 4, 23);
  ell(g, '#80e8ff', 24, 12, 11, 10); ell(g, '#60d040', 24, 13, 6, 6); R(g, '#fff', 20, 11, 3, 3); R(g, '#fff', 26, 11, 3, 3); R(g, '#140c1c', 21, 12, 2, 2); R(g, '#140c1c', 27, 12, 2, 2); R(g, '#c8f8ff', 17, 5, 4, 2);
  R(g, '#5a6478', 38, 18, 8, 5); R(g, '#e0a020', 44, 14, 4, 6); R(g, '#e0a020', 44, 22, 4, 6);
  R(g, '#5a6478', 2, 18, 8, 5); R(g, '#e0a020', 0, 15, 3, 12);
  R(g, '#ff3030', 13, 26, 3, 3); R(g, '#ffd030', 30, 26, 3, 3);
});
SPR.cruzador = art(72, 44, g => {
  ell(g, '#5a2a90', 38, 26, 34, 12); ell(g, '#8040c0', 38, 23, 32, 10); ell(g, '#b070f0', 38, 20, 24, 6);
  ell(g, '#60ff90', 40, 14, 10, 9); R(g, '#c0ffd0', 35, 8, 4, 3);
  for (let i = 0; i < 6; i++) R(g, i % 2 ? '#ffd030' : '#ff40c0', 12 + i * 10, 28, 4, 3);
  R(g, '#40404a', 0, 22, 12, 5); R(g, '#40404a', 4, 32, 12, 4); R(g, '#ff3030', 0, 23, 3, 3);
});
function mech(c1, c2) {
  return art(52, 52, g => {
    R(g, '#40404e', 12, 38, 8, 14); R(g, '#40404e', 32, 38, 8, 14); R(g, c2, 10, 48, 12, 4); R(g, c2, 30, 48, 12, 4);
    R(g, c1, 8, 20, 36, 22); R(g, shade(c1, 50), 8, 20, 36, 3); R(g, c2, 8, 30, 36, 3); R(g, '#ff3060', 23, 33, 6, 6);
    ell(g, '#80e8ff', 26, 16, 12, 11); ell(g, '#60d040', 26, 17, 7, 6); R(g, '#ff2020', 22, 15, 3, 2); R(g, '#ff2020', 28, 15, 3, 2);
    R(g, '#ffd030', 20, 6, 12, 3); R(g, '#ffd030', 20, 3, 2, 3); R(g, '#ffd030', 25, 2, 2, 4); R(g, '#ffd030', 30, 3, 2, 3);
    R(g, '#40404e', 0, 22, 9, 8); R(g, '#40404e', 43, 22, 9, 8); R(g, c2, 0, 30, 6, 6); R(g, c2, 46, 30, 6, 6);
  });
}
SPR.mech1 = mech('#7030b0', '#ffc020');
SPR.mech2 = mech('#c01838', '#ffe060');

// planeta redondo com sombreado em faixas (para mapa e espaço)
function drawPlanet(g, x, y, r, c1, c2, ring) {
  x = Math.round(x); y = Math.round(y);
  for (let k = -r; k <= r; k++) { const w = Math.round(Math.sqrt(r * r - k * k)); g.fillStyle = '#140c1c'; g.fillRect(x - w - 1, y + k, w * 2 + 2, 1); }
  for (let k = -r + 1; k < r; k++) { const w = Math.round(Math.sqrt(r * r - k * k)) - 1; g.fillStyle = c1; g.fillRect(x - w, y + k, w * 2, 1); g.fillStyle = c2; g.fillRect(x + Math.round(w * .3), y + k, Math.round(w * .7), 1); if (k < -r * .4) { g.fillStyle = shade(c1, 50); g.fillRect(x - Math.round(w * .6), y + k, Math.round(w * .5), 1); } }
  if (ring) { g.fillStyle = ring; g.fillRect(x - r - 8, y, r * 2 + 16, 2); g.fillRect(x - r - 4, y - 1, r * 2 + 8, 1); }
}
// cenas de história
function drawHouse(g, x, y, night) {
  R(g, '#140c1c', x - 1, y - 1, 92, 62);
  R(g, night ? '#6a5a8a' : '#f0d090', x, y, 90, 60); R(g, night ? '#4a3a6a' : '#c8a060', x, y + 56, 90, 4);
  g.fillStyle = '#140c1c'; g.beginPath(); g.moveTo(x - 8, y + 1); g.lineTo(x + 45, y - 34); g.lineTo(x + 98, y + 1); g.fill();
  g.fillStyle = night ? '#902030' : '#d83838'; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 45, y - 31); g.lineTo(x + 95, y); g.fill();
  R(g, '#140c1c', x + 8, y + 12, 18, 16); R(g, night ? '#ffe070' : '#a0e0ff', x + 9, y + 13, 16, 14); R(g, '#140c1c', x + 16, y + 13, 1, 14);
  R(g, '#140c1c', x + 33, y + 28, 16, 32); R(g, '#8a4a20', x + 34, y + 29, 14, 31); R(g, '#ffd030', x + 44, y + 44, 2, 2);
  R(g, '#140c1c', x + 56, y + 20, 30, 40); R(g, '#9aa0b0', x + 57, y + 21, 28, 39); for (let i = 0; i < 6; i++) R(g, '#6a7080', x + 57, y + 25 + i * 6, 28, 1);
}
function drawUfoBig(g, x, y, t, beam) {
  if (beam) { g.fillStyle = 'rgba(120,255,150,.35)'; g.beginPath(); g.moveTo(x - 10, y + 8); g.lineTo(x + 10, y + 8); g.lineTo(x + 40, H); g.lineTo(x - 40, H); g.fill(); }
  R(g, '#140c1c', x - 33, y - 2, 66, 14); ell(g, '#a0a8c0', x, y + 4, 32, 7); ell(g, '#e8eef8', x, y + 2, 26, 4);
  ell(g, '#60ff90', x, y - 4, 12, 8); R(g, '#c0ffd0', x - 6, y - 9, 4, 2);
  for (let i = 0; i < 6; i++) R(g, (Math.floor(t * 6) + i) % 2 ? '#ff40c0' : '#ffe040', x - 25 + i * 10, y + 6, 3, 2);
}
