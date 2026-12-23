'use strict';
// ===== MUNDO: cores, chão, plataformas, enfeites e fundos de cada fase (tudo desenhado aqui, pixel por pixel) =====
const THEMES = {
  rua: { sky: ['#2c1a6a', '#5a2a94', '#9c3a9c', '#e05a8c', '#ff8f6a', '#ffc87a', '#ffe6a8'], en: ['#a08ab8', '#d8c8f0', '#605070', '#ffe040'], drone: ['#50e060', '#b0ff90', '#287028', '#ff40c0'], walker: 'rat', music: 'rua', edge: '#2a1030', haze: '#d8648c', a: '#d8604a', b: '#b8483c', ac: '#ffd040' },
  ferro: { sky: ['#1c58c0', '#2f7fe4', '#54a8f8', '#8accff', '#c0e8ff', '#eef8f0'], en: ['#c08a50', '#f0c890', '#6a4020', '#ffe040'], drone: ['#50e060', '#b0ff90', '#287028', '#ff40c0'], walker: 'rat', music: 'rua', edge: '#2a1408', haze: '#a8d4f8', a: '#cf8440', b: '#9c5a2c', ac: '#ff8020' },
  jujuba: { sky: ['#3aa0f8', '#62bcff', '#8ed6ff', '#b8e8ff', '#ffe0f4', '#ffc8ea'], en: ['#90f040', '#d0ff90', '#409020', '#ff40c0'], drone: ['#ff9020', '#ffd070', '#b04a00', '#40e0ff'], walker: 'blob', music: 'planeta', edge: '#6a1848', haze: '#e8d0ff', a: '#ffe2b8', b: '#f08cb8', ac: '#40d0ff', water: ['#fff0fa', '#ffb0e0', '#ff88cc', '#e868b4', '#c84c9c'] },
  magma: { sky: ['#14040e', '#300816', '#58101c', '#8c1c1c', '#c84018', '#f88828'], en: ['#ff8030', '#ffc870', '#a03010', '#ffff60'], drone: ['#c8c8e0', '#ffffff', '#606070', '#ff3030'], walker: 'blob', music: 'planeta', edge: '#0c0310', haze: '#a02c20', a: '#5a3e5c', b: '#402a46', ac: '#ff8a20', water: ['#fff6a0', '#ffd040', '#ff9a20', '#f86010', '#c83008'] },
  cristal: { sky: ['#070520', '#100a3c', '#1c1258', '#2c1c74', '#442a92', '#6a40b4'], en: ['#40f0f0', '#c0ffff', '#1a8090', '#ff60ff'], drone: ['#ff60c8', '#ffb0e0', '#a02070', '#60ffff'], walker: 'blob', music: 'planeta', edge: '#0a0428', haze: '#5a3ab0', a: '#5a3ca0', b: '#40287c', ac: '#60f0ff' },
  nave: { sky: ['#03040c', '#050816', '#080c20', '#0c122c', '#121a3a', '#182248'], en: ['#60e040', '#b0ff90', '#2a7020', '#ff40c0'], drone: ['#b0b8d0', '#ffffff', '#505870', '#60ff90'], walker: 'blob', music: 'chefe', edge: '#060814', haze: '#1c2850', a: '#66729a', b: '#4c567c', ac: '#40ff90' },
};

// ---------- TELA DE PIXELS (dá a volta na horizontal quando wrap, pra emendar o fundo) ----------
const U32 = {}, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
function u32(c) { return U32[c] || (U32[c] = (0xff000000 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0); }
function mix(a, b, t) { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const ramp = (c, k = 1) => [drk(c, 2 * k), drk(c, k), c, lit(c, .8 * k), lit(c, 1.7 * k)];
function dith(r, v, x, y) { const f = clamp(v, 0, 1) * (r.length - 1), i = Math.floor(f); return r[Math.min(r.length - 1, i + ((f - i - .5) * 2.4 + .5 > BAY[(y & 3) * 4 + (x & 3)] ? 1 : 0))]; }
class PX {
  constructor(w, h, wrap) { this.w = w; this.h = h; this.wrap = wrap; this.d = new Uint32Array(w * h); }
  i(x, y) { x = Math.floor(x); y = Math.floor(y); if (y < 0 || y >= this.h) return -1; if (x < 0 || x >= this.w) { if (!this.wrap) return -1; x = (x % this.w + this.w) % this.w; } return y * this.w + x; }
  set(x, y, c) { const i = this.i(x, y); if (i >= 0) this.d[i] = c ? u32(c) : 0; }
  has(x, y) { const i = this.i(x, y); return i >= 0 && this.d[i] !== 0; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) this.set(x + k, y + j, c); }
  each(x0, y0, x1, y1, f) { for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) { const c = f(x, y); if (c) this.set(x, y, c); } }
  ell(cx, cy, rx, ry, c) { this.each(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1 ? c : 0); }
  // conjunto de bolas com luz de cima/esquerda (árvores, nuvens, pedras)
  puff(l, r, k = 0) {
    const x0 = Math.min(...l.map(b => b[0] - b[2])), x1 = Math.max(...l.map(b => b[0] + b[2])), y0 = Math.min(...l.map(b => b[1] - (b[3] || b[2]))), y1 = Math.max(...l.map(b => b[1] + (b[3] || b[2])));
    this.each(x0, y0, x1, y1, (x, y) => { let z = -1, v = 0; for (const [cx, cy, rx, ry = rx] of l) { const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, q = dx * dx + dy * dy; if (q > 1) continue; const n = Math.sqrt(1 - q); if (n * rx > z) { z = n * rx; v = (-dx * .4 - dy * .7 + n * .45) * .62 + .3 + k; } } return z < 0 ? 0 : dith(r, v, x, y); });
  }
  poly(pts, c) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), fn = typeof c === 'function' ? c : () => c; this.each(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => { let inn = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + .5) !== (yj > y + .5) && x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi) inn = !inn; } return inn ? fn(x, y) : 0; }); }
  line(x0, y0, x1, y1, c, w = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, c); }
  // enche de cima (altura por coluna) até o fim
  land(f, col) { for (let x = 0; x < this.w; x++) { const y0 = Math.round(f(x)); for (let y = y0; y < this.h; y++) { const c = col(x, y, y - y0); if (c) this.set(x, y, c); } } }
  tint(c, a) { const n = u32(c), R1 = n & 255, G1 = n >> 8 & 255, B1 = n >> 16 & 255, d = this.d; for (let i = 0; i < d.length; i++) { const v = d[i]; if (!v) continue; const r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255; d[i] = (0xff000000 | b + (B1 - b) * a << 16 | g + (G1 - g) * a << 8 | r + (R1 - r) * a) >>> 0; } return this; }
  outline(c = OUT) { const add = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.d[y * this.w + x] && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1))) add.push(y * this.w + x); for (const i of add) this.d[i] = u32(c); return this; }
  put(o, ox, oy) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const v = o.d[y * o.w + x], i = v ? this.i(ox + x, oy + y) : -1; if (i >= 0) this.d[i] = v; } }
  canvas() { const [c, g] = mkCanvas(this.w, this.h), im = g.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); g.putImageData(im, 0, 0); return c; }
}
const px = (w, h, f, ol = OUT) => { const p = new PX(w, h); f(p); if (ol) p.outline(ol); return p.canvas(); };
function vn(x, y, per, s = 0) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, m = a => (a % per + per) % per, h = (a, b) => hash(m(a) * 57.3 + m(b) * 131.7 + s), q = t => t * t * (3 - 2 * t), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return (a + (b - a) * q(u)) * (1 - q(v)) + (c + (d - c) * q(u)) * q(v); }

// ---------- RAMPAS: altura do chão na esquerda e na direita de cada bloco ----------
const SLOPE = { 5: [0, 16], 6: [16, 0], 7: [0, 8], 8: [8, 16], 9: [16, 8], 10: [8, 0] };
const slopeH = (t, fx) => SLOPE[t][0] + (SLOPE[t][1] - SLOPE[t][0]) * clamp(fx, 0, 16) / 16;

// ---------- CHÃO: textura de terra 64x64 + cobertura (vai de 8 pixels acima da superfície até 12 abaixo) ----------
function soil(key, th) {
  const p = new PX(64, 64, true), A = ramp(th.a), B = ramp(th.b);
  const chk = (x, y) => (x >> 4) + (y >> 4) & 1;
  if (key === 'rua') p.each(0, 0, 63, 63, (x, y) => { const r = chk(x, y) ? A : B, row = y >> 2, bx_ = x + (row & 1 ? 4 : 0) & 7, by = y & 3; return by === 3 || bx_ === 7 ? r[0] : by === 0 || bx_ === 0 ? r[3] : hash((x + (row & 1 ? 4 : 0) >> 3) * 7 + row * 13) > .78 ? r[1] : r[2]; });
  else if (key === 'ferro' || key === 'jujuba') p.each(0, 0, 63, 63, (x, y) => { // xadrez em relevo
    const r = chk(x, y) ? A : B, u = x & 15, v = y & 15; if (u === 15 || v === 15) return r[0]; if (u === 0 || v === 0) return r[4];
    const e = Math.min(u, v, 15 - u, 15 - v); if (e < 3) return u + v < 15 ? r[3] : r[1];
    if (key === 'jujuba') return (u - 7) ** 2 + (v - 7) ** 2 < 6 ? r[u + v < 14 ? 4 : 3] : r[2]; return u + v < 15 ? r[2] : dith([r[1], r[2]], .5, x, y); });
  else if (key === 'nave') p.each(0, 0, 63, 63, (x, y) => { const u = x & 31, v = y & 31, r = (x >> 5) + (y >> 5) & 1 ? A : B; if (u === 0 || v === 0) return r[4]; if (u === 31 || v === 31) return r[0]; if ((u === 3 || u === 28) && (v === 3 || v === 28)) return r[4]; if ((u === 4 || u === 29) && (v === 4 || v === 29)) return r[0];
    if (r === A && u > 7 && u < 24 && v > 9 && v < 22) return (v & 3) === 0 ? r[0] : (v & 3) === 1 ? r[1] : r[2]; if (r === B && v > 13 && v < 18 && u > 5 && u < 26) return v === 14 ? '#c0ffd8' : v === 17 ? '#18804c' : th.ac; return dith([r[1], r[2], r[3]], 1 - v / 34, x, y); });
  else { // pedras irregulares: rachaduras de lava ou facetas de cristal
    const R_ = mulberry(key.length * 31), pts = Array.from({ length: 15 }, (_, i) => [(i % 4) * 16 + R_() * 14, (i >> 2) * 16 + R_() * 14, R_()]);
    p.each(0, 0, 63, 63, (x, y) => { let a = 999, b = 999, m = null, mx = 0, my = 0; for (const q of pts) { let dx = x - q[0], dy = y - q[1]; dx -= Math.round(dx / 64) * 64; dy -= Math.round(dy / 64) * 64; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; m = q; mx = dx; my = dy; } else if (d < b) b = d; }
      const e = b - a, r = m[2] > .5 ? A : B;
      if (key === 'magma') return e < 1.1 ? (m[2] > .35 ? '#ff7a18' : '#c03410') : e < 2.1 ? (m[2] > .35 ? '#8a2418' : r[0]) : dith(r, .5 - (mx + my) * .035, x, y);
      return e < 1 ? r[0] : dith(r, .45 - (mx * .8 + my) * .05 + (mx > 0 ? -.12 : .1), x, y); });
    if (key === 'cristal') for (const [x, y] of [[9, 20], [40, 12], [28, 46], [55, 52]]) { p.line(x, y - 3, x, y + 3, '#b0f8ff'); p.line(x - 2, y, x + 2, y, '#b0f8ff'); p.set(x, y, '#ffffff'); }
  }
  if (key === 'ferro') for (const [x, y] of [[8, 40], [44, 24]]) { for (let k = 0; k < 8; k++) p.rect(Math.round(x + Math.cos(k * .785) * 6) - 1, Math.round(y + Math.sin(k * .785) * 6) - 1, 3, 3, '#5a4a50'); p.ell(x, y, 5.5, 5.5, '#8a8088'); p.ell(x - .5, y - .5, 4, 4, '#a8a0a8'); p.ell(x, y, 2, 2, '#4a3028'); }
  return p;
}
function cap(key, th) {
  const p = new PX(64, 20, true), S0 = 8, G = ramp({ rua: '#c8c4dc', ferro: '#3cb830', jujuba: '#ff78c0', magma: '#6a4a68', cristal: '#58dcf0', nave: '#a8b4d4' }[key]);
  for (let x = 0; x < 64; x++) {
    if (key === 'rua') { for (let y = 0; y < 6; y++) p.set(x, S0 + y, x % 16 === 15 ? G[0] : y === 0 ? '#ffffff' : y === 5 ? G[0] : y > 3 ? G[1] : x % 16 === 0 ? G[4] : G[y < 2 ? 3 : 2]); p.set(x, S0 + 6, (x >> 2) % 3 ? '#ffd040' : '#8a4a20'); p.set(x, S0 + 7, '#4a1c28'); }
    else if (key === 'ferro' || key === 'jujuba') { // grama ou cobertura que escorre em pontas arredondadas
      const u = (x % 16) - 7.5, w = (x + 8) % 32 - 15.5, d = Math.round(key === 'ferro' ? 4 + Math.sqrt(Math.max(0, 1 - (u / 8) ** 2)) * 5 : 4 + Math.sqrt(Math.max(0, 1 - ((x % 11 - 5) / 5.6) ** 2)) * (3 + (Math.floor(x / 11) * 5 % 4) * 1.5));
      for (let y = 0; y <= d; y++) p.set(x, S0 + y, y === d ? G[0] : y >= d - 1 ? G[1] : y === 0 ? G[4] : y < 3 ? G[3] : key === 'ferro' && (x + y * 2) % 7 === 0 ? G[1] : G[2]); p.set(x, S0 + d + 1, th.edge);
      if (key === 'ferro') { const b = [0, 2, 4, 1, 0, 3, 1, 0, 0, 1, 5, 2, 0, 1, 3, 0][(x * 5 + (x >> 4) * 3) % 16]; for (let y = 1; y <= b; y++) p.set(x, S0 - y, y === b ? G[4] : G[y > 1 ? 3 : 2]); }
      else if (x % 9 === 4) { p.rect(x, S0 + 2 + (x % 2), 2, 1, ['#40e0ff', '#ffe040', '#90ff60', '#ffffff'][(x / 9 | 0) % 4]); }
    } else if (key === 'magma') { const d = 5 + Math.round(vn(x / 5, 0, 13, 3) * 3); for (let y = 0; y <= d; y++) p.set(x, S0 + y, y === 0 ? G[4] : y < 2 ? G[3] : y === d ? '#ffd040' : y === d - 1 ? '#ff7a18' : hash(x * 3 + y * 7) > .85 ? G[1] : G[2]); p.set(x, S0 + d + 1, '#a02810'); const b = hash(x >> 1) > .72 ? 1 + (x & 1) : 0; for (let y = 1; y <= b; y++) p.set(x, S0 - y, G[3]); }
    else if (key === 'cristal') { const u = Math.abs(x % 8 - 3.5) / 4, d = Math.round(4 + (1 - u) * (4 + (x >> 3) * 5 % 4)); for (let y = 0; y <= d; y++) p.set(x, S0 + y, y === 0 ? '#ffffff' : y === d ? G[0] : x % 8 < 4 ? G[y < 3 ? 4 : 3] : G[y < 3 ? 3 : 1]); const b = [0, 0, 1, 3, 5, 2, 0, 0][(x + (x >> 4) * 3) % 8] * (hash(x >> 3) > .5 ? 1 : .4); for (let y = 1; y <= b; y++) p.set(x, S0 - y, y >= b - 1 ? '#ffffff' : G[x & 1 ? 2 : 4]); }
    else { for (let y = 0; y < 5; y++) p.set(x, S0 + y, y === 0 ? '#ffffff' : y === 4 ? G[0] : (x + y & 15) < 1 ? G[1] : G[3 - (y > 2)]); for (let y = 5; y < 8; y++) p.set(x, S0 + y, x % 16 < 12 ? [lit(th.ac), th.ac, drk(th.ac, 1.4)][y - 5] : '#20263c'); p.set(x, S0 + 8, '#141828'); }
  }
  return p;
}
function makeTiles(th, key) {
  const so = soil(key, th), ca = cap(key, th), memo = {}, E = u32(th.edge);
  const t = { spike: px(18, 14, p => { for (let k = 0; k < 2; k++) { const x = 1 + k * 8, c = key === 'jujuba' ? '#ff5a8c' : key === 'cristal' ? '#b070ff' : key === 'magma' ? '#ff9a30' : '#c8d2ea', r = ramp(c); p.poly([[x, 13], [x + 4, 1], [x + 8, 13]], (X, Y) => X < x + 3 ? r[4] : X < x + 5 ? r[2] : r[0]); } }) };
  // pinta uma coluna de chão: surf = onde começa a superfície (null = terra por dentro)
  const colr = (o, ox, oy, X, y, wx, wy, surf) => { const dy = surf === null ? 99 : y - surf; let v = 0; if (dy >= -8 && dy < 12) v = ca.d[(dy + 8) * 64 + (wx & 63)]; if (!v && dy >= 0) v = so.d[(wy & 63) * 64 + (wx & 63)]; if (v) { const i = o.i(ox + X, oy + y); if (i >= 0) o.d[i] = v; } };
  // bloco de chão: tp = tipo, up = tipo do bloco de cima
  t.get = (tp, up, x, y) => {
    const k = tp * 1000 + (SLOPE[up] ? up : up ? 1 : 0) * 50 + (x & 3) * 4 + (y & 3); if (memo[k]) return memo[k];
    const o = new PX(16, 24);
    for (let X = 0; X < 16; X++) { const s = SLOPE[tp] ? 16 - Math.round(slopeH(tp, X + .5)) : SLOPE[up] ? -Math.round(slopeH(up, X + .5)) : up ? null : 0; for (let Y = SLOPE[up] || up ? 0 : -8; Y < 16; Y++) colr(o, 0, 8, X, Y, (x & 3) * 16 + X, (y & 3) * 16 + Y, s); }
    return memo[k] = o.canvas();
  };
  // ilha flutuante (bloco '='): pedaço de chão com a parte de baixo arredondada
  t.isle = n => {
    const k = 'i' + n; if (memo[k]) return memo[k]; const w = n * 16, o = new PX(w + 4, 44);
    for (let X = 0; X < w; X++) { const e = Math.min(X, w - 1 - X), bot = 16 + Math.round(Math.sqrt(Math.max(0, 1 - ((X - w / 2 + .5) / (w / 2)) ** 2)) * Math.min(12, 4 + n * 2) + (vn(X / 5, 0, 99, n) - .5) * 4) - (e < 2 ? 5 - e * 2 : 0); for (let Y = -8; Y < bot; Y++) { if (Y < 0 && e < 2) continue; if (e === 0 && Y < 1) continue; colr(o, 2, 9, X, Y, X, Y, 0); if (Y > bot - 5 && Y > 11) { const i = o.i(2 + X, 9 + Y); o.d[i] = u32(drk(th.b, Y > bot - 3 ? 2 : 1.3)); } } }
    return memo[k] = o.outline(th.edge).canvas();
  };
  t.deck = n => memo['d' + n] || (memo['d' + n] = deck(key, th, n));
  t.post = post(key, th); t.loop = loopArt(so, ca, th); t.props = props(key, th); t.edge = E;
  return t;
}
// ---------- PLATAFORMAS ALTAS: cada fase tem a sua (dá pra atravessar por baixo). Superfície em y=9 ----------
function deck(key, th, n) {
  const w = n * 16;
  return px(w + 8, 40, p => {
    const X0 = 4, Y0 = 9, W_ = ramp({ rua: '#b06a3a', ferro: '#ffb020', jujuba: '#e8a860', magma: '#54385a', cristal: '#7a50d0', nave: '#8c98bc' }[key]);
    if (key === 'rua') { // marquise de madeira com toldo listrado
      p.rect(X0 - 2, Y0, w + 4, 6, W_[2]); p.rect(X0 - 2, Y0, w + 4, 1, W_[4]); p.rect(X0 - 2, Y0 + 5, w + 4, 1, W_[0]); for (let x = 0; x < w; x += 8) { p.rect(X0 + x + 7, Y0 + 1, 1, 4, W_[0]); p.set(X0 + x + 2, Y0 + 2, W_[4]); p.set(X0 + x + 5, Y0 + 3, W_[1]); }
      for (let x = 0; x < w; x++) { const s = (x >> 3) & 1, u = (x & 7) - 3.5, d = 7 + Math.round(Math.sqrt(1 - (u / 4) ** 2) * 3); for (let y = 0; y < d; y++) p.set(X0 + x, Y0 + 6 + y, s ? (y < 2 ? '#c8b8c8' : '#fff4e8') : (y < 2 ? '#a01c38' : y > d - 3 ? '#ff6a70' : '#e83850')); }
    } else if (key === 'ferro') { // viga de aço com faixa de aviso
      for (let x = -2; x < w + 2; x++) for (let y = 0; y < 13; y++) { const web = y > 3 && y < 9; p.set(X0 + x, Y0 + y, y === 0 ? '#ffffff' : web ? ((x + y + 40 >> 2) & 1 ? '#2a2430' : W_[y > 6 ? 1 : 2]) : y < 4 ? ['', '#c8d0e0', '#98a2b8', '#5a6278'][y] : ['#c8d0e0', '#98a2b8', '#7a849c', '#4a5066'][y - 9]); }
      for (let x = 3; x < w; x += 16) { p.rect(X0 + x, Y0 + 1, 2, 2, '#4a5066'); p.rect(X0 + x, Y0 + 10, 2, 2, '#3a4056'); }
    } else if (key === 'jujuba') { // biscoito recheado com cobertura
      const F = ramp('#ff70b8'); for (let x = -2; x < w + 2; x++) { const e = Math.min(x + 2, w + 1 - x), r = e < 4 ? 4 - e : 0; for (let y = r; y < 16 - r; y++) p.set(X0 + x, Y0 + y, y > 7 && y < 10 ? (y === 8 ? '#ffffff' : '#ffd8f0') : y < 8 ? W_[y < 6 ? 3 : 1] : W_[y > 13 ? 0 : 2]); const d = 4 + Math.round(Math.abs(Math.sin((x + 3) * .33)) * 4); for (let y = r; y < d; y++) p.set(X0 + x, Y0 + y, y === r ? F[4] : y === d - 1 ? F[0] : F[y < 2 ? 3 : 2]); if (x % 7 === 3) p.rect(X0 + x, Y0 + 2, 2, 1, ['#40e0ff', '#ffe040', '#ffffff'][(x / 7 | 0) % 3 + 0] || '#ffe040'); }
    } else if (key === 'nave') { // plataforma voadora com turbinas
      for (let x = -2; x < w + 2; x++) { const e = Math.min(x + 2, w + 1 - x), b = 9 + (e > 4 ? 2 : 0) - (e < 2 ? 3 : 0); for (let y = 0; y < b; y++) p.set(X0 + x, Y0 + y, y === 0 ? '#ffffff' : y < 3 ? W_[4 - (y > 1)] : y < 5 ? (x % 8 < 6 ? th.ac : '#186040') : W_[y > 7 ? 0 : 1]); }
      for (let x = 8; x < w; x += 16) { p.rect(X0 + x - 4, Y0 + 11, 8, 3, '#3a4460'); p.rect(X0 + x - 3, Y0 + 14, 6, 1, '#c0ffe0'); p.rect(X0 + x - 2, Y0 + 15, 4, 2, th.ac); p.rect(X0 + x - 1, Y0 + 17, 2, 3, '#188050'); }
    } else { // lasca de pedra flutuante: lava por baixo ou cristais pendurados
      for (let x = -1; x < w + 1; x++) { const d = 6 + Math.round(Math.sqrt(Math.max(0, 1 - ((x - w / 2) / (w / 2 + 2)) ** 2)) * 7 + vn(x / 4, 1, 99, n) * 4); for (let y = 0; y < d; y++) p.set(X0 + x, Y0 + y, y === 0 ? (key === 'magma' ? '#d8a8b8' : '#ffffff') : y < 3 ? (key === 'magma' ? W_[4 - (y > 1)] : ['', '#b0f8ff', '#58dcf0'][y]) : key === 'magma' && y > d - 3 ? (y === d - 1 ? '#ffb030' : '#e04810') : dith(W_, .75 - y / 18 + (hash((x >> 2) * 5 + (y >> 2) * 3) - .5) * .4, x, y)); }
      if (key === 'cristal') for (let x = 6; x < w; x += 10) { const h = 7 + hash(x + n) * 9, r = ramp(x % 20 < 10 ? '#60e8ff' : '#e080ff'); p.poly([[X0 + x - 3, Y0 + 8], [X0 + x + 4, Y0 + 8], [X0 + x + .5, Y0 + 12 + h]], X => X < X0 + x ? r[4] : X < X0 + x + 2 ? r[2] : r[1]); }
    }
  }, th.edge);
}
// apoio até o chão (na rua e no ferro-velho as plataformas ficam de pé em postes)
function post(key, th) {
  if (key === 'rua') return px(8, 18, p => { p.rect(2, 0, 4, 18, '#6a4a80'); p.rect(2, 0, 1, 18, '#a888c0'); p.rect(5, 0, 1, 18, '#3a2450'); }, null);
  if (key === 'ferro') return px(16, 16, p => { for (const x of [1, 12]) { p.rect(x, 0, 3, 16, '#c06a20'); p.rect(x, 0, 1, 16, '#ffb050'); p.rect(x + 2, 0, 1, 16, '#5a2c10'); } p.line(4, 0, 11, 15, '#a05818'); p.line(11, 0, 4, 15, '#7a3c10'); }, null);
  return null;
}
// ---------- LOOP: anel da pista; o herói corre por dentro ----------
const LOOP_R = 88;
function loopArt(so, ca, th) {
  const S_ = 216, c = S_ / 2, p = new PX(S_, S_);
  p.each(0, 0, S_ - 1, S_ - 1, (x, y) => { const dx = x + .5 - c, dy = y + .5 - c, r = Math.hypot(dx, dy), d = r - LOOP_R; if (d < -1 || d > 17) return 0; if (d > 16) return th.edge; const u = Math.floor((Math.atan2(dy, dx) + Math.PI) / 6.2832 * 512); let v = d < 12 ? ca.d[(Math.floor(d) + 8) * 64 + (u & 63)] : 0; if (!v) v = so.d[(Math.floor(d) & 63) * 64 + (u & 63)]; const i = p.i(x, y); p.d[i] = v; if (d > 13) p.d[i] = u32(drk(th.b, 1.5)); return 0; });
  const all = p.canvas(), half = l => { const [o, g] = mkCanvas(S_, S_); g.drawImage(all, l ? 0 : c, 0, c, S_, l ? 0 : c, 0, c, S_); return o; };
  return { all, left: half(true), right: half(false), c };
}
// ---------- MOLA E PLACA DE IMPULSO ----------
const springArt = [px(22, 18, p => { p.rect(2, 12, 18, 5, '#3a4468'); p.rect(2, 12, 18, 1, '#8898c8'); for (let y = 7; y < 12; y++) p.rect(6 + (y & 1), y, 10, 1, y & 1 ? '#e8ecff' : '#7080a8'); p.rect(1, 3, 20, 4, '#ff3048'); p.rect(1, 3, 20, 1, '#ffa0a0'); p.rect(1, 6, 20, 1, '#a01030'); p.rect(8, 4, 6, 2, '#ffe040'); }),
  px(22, 34, p => { p.rect(2, 28, 18, 5, '#3a4468'); p.rect(2, 28, 18, 1, '#8898c8'); for (let y = 7; y < 28; y++) p.rect(6 + (y >> 1 & 1), y, 10, 1, y & 2 ? '#e8ecff' : '#7080a8'); p.rect(1, 3, 20, 4, '#ff3048'); p.rect(1, 3, 20, 1, '#ffa0a0'); p.rect(8, 4, 6, 2, '#ffe040'); })];
const boostArt = [0, 1, 2].map(f => px(34, 10, p => { p.rect(1, 3, 32, 6, '#283058'); p.rect(1, 3, 32, 1, '#90a0e0'); for (let k = 0; k < 3; k++) for (let j = 0; j < 5; j++) p.rect(4 + k * 9 + (j < 3 ? j : 4 - j) * 2, 4 + j, 4, 1, k === f ? '#ffffff' : '#ff9020'); }));

// ---------- PEÇAS DE CENÁRIO (servem no fundo e na frente) ----------
// dobra o tamanho sem borrar (Scale2x): casas, carros e cercas do fundo na escala do Téo
function up2(p) { const o = new PX(p.w * 2, p.h * 2, p.wrap), at = (x, y) => { const i = p.i(x, y); return i < 0 ? 0 : p.d[i]; }; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const e = at(x, y), b = at(x, y - 1), d = at(x - 1, y), f = at(x + 1, y), h = at(x, y + 1), k = (y * 2) * o.w + x * 2, q = b !== h && d !== f; o.d[k] = q && d === b ? d : e; o.d[k + 1] = q && b === f ? f : e; o.d[k + o.w] = q && d === h ? d : e; o.d[k + o.w + 1] = q && h === f ? f : e; } return o; }
function bigTree(p, x, y, h, c, tr = '#7a4a2a') { const T_ = ramp(tr), r = h * .2, w = Math.round(h * .04); for (let j = 0; j < h * .6; j++) { const q = w + (j < 6 ? (6 - j) * .9 : 0) | 0; for (let k = -q; k <= q; k++) p.set(x + k, y - 1 - j, k < -q * .3 ? T_[3] : k > q * .4 ? T_[1] : ((j * 3 + k * 5) % 11 === 0 ? T_[0] : T_[2])); }
  for (const d of [-1, 1]) p.line(x, y - h * .42, x + d * h * .2, y - h * .58, T_[1], 3); const l = [[-.3, .5, .8], [.3, .5, .8], [0, .54, .95], [-.38, .64, .7], [.38, .65, .7], [-.16, .7, .95], [.18, .72, .95], [-.24, .85, .66], [.24, .86, .62], [0, .9, .72]]; const R_ = ramp(c); for (const [a, b, q] of l) p.puff([[x + a * h, y - b * h, r * q]], R_, -.06 + (b - .5) * .3); for (let k = 0; k < 26; k++) { const a = hash(k + h) * 6.28, q = hash(k * 3 + h) * .36, X = x + Math.cos(a) * q * h, Y = y - .68 * h + Math.sin(a) * q * h * .7; if (p.has(X, Y)) p.ell(X, Y, 3, 1.6, hash(k * 7) > .5 ? R_[4] : R_[1]); } }
function lolly(p, x, y, r, c, h) { p.rect(x - 1, y, 3, h, '#fff4fa'); p.rect(x + 1, y, 1, h, '#e0b0d0'); const A = ramp(c), B = ramp('#fff0f8', .5); p.each(x - r, y - r, x + r, y + r, (X, Y) => { const dx = X - x, dy = Y - y, d = Math.hypot(dx, dy); if (d > r) return 0; const s = Math.floor((Math.atan2(dy, dx) + 3.15 + d * .28) / 1.0472) & 1, v = .55 - (dx + dy) / r * .32; return dith(s ? A : B, v, X, Y); }); }
function cane(p, x, y, h, c) { const st = (X, Y) => (X + Y + 400 >> 2) & 1 ? c : '#ffffff'; for (let j = 0; j < h; j++) for (let k = 0; k < 4; k++) p.set(x + k, y - j, k === 3 ? drk(st(x + k, y - j)) : st(x + k, y - j)); p.each(x, y - h - 8, x + 16, y - h, (X, Y) => { const d = Math.hypot(X - x - 7.5, Y - (y - h)); return d < 8 && d > 3.6 ? st(X, Y) : 0; }); p.rect(x + 12, y - h, 4, 4, c); }
function crys(p, x, y, w, h, c, ln = 0) { const r = ramp(c), k = Math.min(h * .4, w * 1.2), T0 = [x + ln, y - h]; p.poly([[x - w / 2, y], [x - w / 2 + ln * .7, y - h + k], T0, [x - w * .1 + ln * .7, y - h + k * 1.2], [x - w * .1, y]], (X, Y) => dith([r[2], r[3], r[4]], .3 + (y - Y) / h * .7, X, Y)); p.poly([[x - w * .1, y], [x - w * .1 + ln * .7, y - h + k * 1.2], T0, [x + w / 2 + ln * .7, y - h + k], [x + w / 2, y]], (X, Y) => dith([r[0], r[1], r[2]], (y - Y) / h, X, Y)); p.line(x - w * .3, y - 2, x - w * .3 + ln * .5, y - h + k + 2, '#ffffff'); }
function tree(p, x, y, h, c, tr = '#7a4a2a') { const T_ = ramp(tr), r = h * .3; for (let j = 0; j < h * .6; j++) { const w = j < 3 ? 4 : 3; for (let k = -w >> 1; k < w / 2; k++) p.set(x + k, y - 1 - j, k < 0 ? T_[3] : T_[1]); } p.puff([[x, y - h * .72, r], [x - r * .9, y - h * .55, r * .75], [x + r * .9, y - h * .55, r * .75], [x - r * .5, y - h * .88, r * .65], [x + r * .5, y - h * .86, r * .6]], ramp(c)); }
function bush(p, x, y, r, c) { p.puff([[x, y - r * .7, r, r * .9], [x - r, y - r * .45, r * .7, r * .6], [x + r, y - r * .45, r * .7, r * .6]], ramp(c)); p.rect(x - r * 2, y, r * 4, 6, null); }
function lamp(p, x, y, h) { p.rect(x - 2, y - 4, 5, 4, '#3a3458'); p.rect(x - 1, y - h, 3, h, '#4a4470'); p.rect(x - 1, y - h, 1, h, '#8a84b8'); p.rect(x - 4, y - h - 2, 9, 2, '#3a3458'); p.rect(x - 3, y - h - 9, 7, 7, '#fff0a0'); p.rect(x - 2, y - h - 8, 3, 4, '#ffffff'); p.rect(x - 4, y - h - 11, 9, 2, '#3a3458'); p.rect(x - 1, y - h - 13, 3, 2, '#3a3458'); }
function house(p, x, y, w, h, wall, roof, kind) {
  const A = ramp(wall), B = ramp(roof), win = (X, Y, a, b) => { p.rect(X - 1, Y - 1, a + 2, b + 2, '#fff4e0'); p.rect(X, Y, a, b, '#ffd870'); p.rect(X, Y, a, 2, '#fff2b0'); p.rect(X + (a >> 1), Y, 1, b, '#a85a30'); p.rect(X, Y + (b >> 1), a, 1, '#a85a30'); p.rect(X - 2, Y + b + 1, a + 4, 2, A[0]); };
  p.each(x, y - h, x + w - 1, y - 1, (X, Y) => X === x ? A[4] : X > x + w - 5 ? A[1] : (y - Y) % 5 === 0 ? A[1] : A[2]); p.rect(x, y - 4, w, 4, A[0]);
  if (kind === 0) { const rh = Math.round(w * .42), m = x + w / 2; p.rect(x + w - 14, y - h - rh + 2, 7, rh, '#8a4450'); p.rect(x + w - 15, y - h - rh, 9, 3, '#c07078'); p.poly([[x - 6, y - h + 2], [m, y - h - rh], [x + w + 6, y - h + 2]], (X, Y) => (y - Y) % 5 === 0 ? B[0] : ((X + ((y - Y) / 5 | 0) * 4) & 7) === 0 ? B[1] : X < m ? B[3] : B[2]); p.rect(x - 6, y - h + 1, w + 12, 2, '#fff4e0'); p.ell(m, y - h - rh * .38, 4, 4, '#fff4e0'); p.ell(m, y - h - rh * .38, 3, 3, '#ffd870'); win(x + 6, y - h + 9, 11, 12); win(x + w - 19, y - h + 9, 11, 12); }
  else { p.rect(x - 2, y - h - 4, w + 4, 5, B[2]); p.rect(x - 2, y - h - 4, w + 4, 1, B[4]); p.rect(x - 2, y - h, w + 4, 1, B[0]); for (let r = 0; r < Math.floor((h - 30) / 20) + 0; r++) for (let k = 0; k < Math.floor(w / 17); k++) win(x + 6 + k * 17, y - h + 8 + r * 20, 9, 11);
    if (kind === 2) { for (let k = 0; k < w - 4; k++) { const s = (k >> 2) & 1; for (let j = 0; j < 9; j++) p.set(x + 2 + k, y - 31 + j, s ? (j > 6 ? '#e8d0c0' : '#fff8f0') : j > 6 ? drk(roof) : roof); } p.rect(x + 6, y - 21, w - 28, 14, '#a8f0ff'); p.rect(x + 6, y - 21, w - 28, 3, '#e0ffff'); p.line(x + 10, y - 9, x + 20, y - 19, '#e0ffff'); } else win(x + 7, y - 22, 12, 12); }
  const dx = kind === 0 ? x + (w >> 1) - 5 : x + w - 18; p.rect(dx - 1, y - 21, 12, 21, '#fff4e0'); p.rect(dx, y - 20, 10, 20, '#7a3a28'); p.rect(dx + 1, y - 18, 8, 7, '#a85a3c'); p.rect(dx + 7, y - 9, 2, 2, '#ffe060');
}
function carcass(p, x, y, c, s = 1) { const r = ramp(c); p.rect(x + 1, y - 13, 42, 8, r[2]); p.rect(x + 1, y - 13, 42, 1, r[4]); p.rect(x + 1, y - 7, 42, 2, r[1]); p.poly([[x + 8, y - 13], [x + 13, y - 22], [x + 29, y - 22], [x + 35, y - 13]], (X, Y) => Y < y - 20 ? r[3] : r[2]); p.poly([[x + 11, y - 13], [x + 15, y - 20], [x + 20, y - 20], [x + 20, y - 13]], '#345068'); p.poly([[x + 22, y - 13], [x + 22, y - 20], [x + 27, y - 20], [x + 32, y - 13]], '#28405a'); p.line(x + 13, y - 15, x + 17, y - 19, '#90c0d8'); for (const k of [10, 34]) { p.ell(x + k, y - 5, 5, 5, '#1c1824'); p.ell(x + k, y - 5, 2, 2, '#9098a8'); } p.rect(x + 40, y - 11, 3, 2, '#ffe890'); for (let k = 0; k < 5; k++) p.rect(x + 4 + hash(k + x) * 34, y - 12 + hash(k * 3 + x) * 5, 3, 1, '#8a4a28'); }
function tank(p, x, y, w, h, c) { const r = ramp(c), m = ramp('#5a6690'); p.rect(x - 2, y - 6, w + 4, 6, m[1]); p.rect(x - 2, y - 6, w + 4, 1, m[4]); p.rect(x - 2, y - h, w + 4, 6, m[2]); p.rect(x - 2, y - h, w + 4, 1, m[4]); p.each(x, y - h + 6, x + w - 1, y - 7, (X, Y) => { const u = (X - x) / w; return u < .14 ? r[4] : u < .25 ? '#ffffff' : dith(r, .75 - u * .7 + (Y - y + h) / h * .1, X, Y); }); for (let k = 0; k < 6; k++) p.ell(x + 4 + hash(k + x) * (w - 8), y - 12 - hash(k * 3 + x) * (h - 24), 1.6, 1.6, r[4]); }

// ---------- ENFEITES DO CHÃO: [imagem, afundar] ----------
function props(key, th) {
  const o = [], add = (w, h, f, ol = th.edge) => o.push(px(w, h, p => f(p, w / 2 | 0, h - 1), ol)), add2 = (w, h, f) => { const p = new PX(w, h); f(p, w / 2 | 0, h - 1); p.outline(th.edge); o.push(up2(p).canvas()); }, M = ramp('#7a86a8');
  if (key === 'rua') {
    add2(20, 72, (p, x, y) => lamp(p, x, y, 56)); add(130, 140, (p, x, y) => bigTree(p, x, y, 128, '#58b04a')); add2(34, 18, (p, x, y) => { bush(p, x, y, 8, '#48a048'); for (const [a, b] of [[8, 9], [15, 5], [22, 10], [27, 7]]) p.rect(a, b, 2, 2, '#ff90c0'); });
    add(14, 20, (p, x, y) => { const r = ramp('#f04038'); p.rect(4, 6, 6, 13, r[2]); p.rect(4, 6, 2, 13, r[4]); p.rect(9, 6, 1, 13, r[0]); p.rect(2, 9, 10, 4, r[2]); p.rect(2, 9, 10, 1, r[4]); p.rect(3, 17, 8, 2, r[1]); p.ell(7, 5, 4, 3.5, r[3]); p.rect(6, 1, 2, 2, r[1]); });
    add2(38, 22, (p, x, y) => { const r = ramp('#c07840'); for (const Y of [4, 8, 13]) { p.rect(3, Y, 32, 3, r[2]); p.rect(3, Y, 32, 1, r[4]); } for (const X of [6, 29]) { p.rect(X, 3, 3, 18, '#4a4470'); p.rect(X, 3, 1, 18, '#8a84b8'); } });
    add2(16, 26, (p) => { p.rect(6, 13, 3, 12, '#6a5a78'); const r = ramp('#3a78e8'); p.rect(2, 3, 12, 11, r[2]); p.rect(3, 2, 10, 1, r[3]); p.rect(2, 3, 2, 11, r[4]); p.rect(4, 6, 8, 2, r[0]); p.rect(13, 4, 2, 5, '#ff4048'); });
  } else if (key === 'ferro') {
    add2(50, 26, (p, x, y) => carcass(p, 3, y, '#e05038')); add2(50, 46, (p, x, y) => { carcass(p, 2, y, '#3a90d8'); carcass(p, 4, y - 19, '#f0b830'); });
    add2(24, 28, (p, x, y) => { for (let k = 0; k < 4; k++) { const Y = y - 6 - k * 6, X = 2 + (k % 2); p.rect(X + 1, Y, 18, 6, '#2a2634'); p.rect(X, Y + 1, 20, 4, '#2a2634'); p.rect(X + 1, Y + 1, 17, 1, '#5a566a'); for (let j = 2; j < 18; j += 3) p.rect(X + j, Y + 3, 1, 2, '#14121c'); } });
    add2(18, 26, (p, x, y) => { const r = ramp('#38b878'); p.each(2, 3, 15, y - 1, (X, Y) => (Y - 3) % 8 === 0 ? r[4] : (Y - 3) % 8 === 7 ? r[0] : X < 5 ? r[3] : X > 11 ? r[1] : r[2]); p.ell(9, 13, 4, 4, '#ffe040'); p.rect(8, 10, 2, 4, '#201828'); p.rect(8, 15, 2, 1, '#201828'); });
    add(120, 132, (p, x, y) => bigTree(p, x, y, 118, '#48b038')); add2(30, 50, (p, x, y) => { p.rect(14, 14, 3, 35, '#8a5a30'); p.rect(14, 14, 1, 35, '#c08a50'); const r = ramp('#f0c040'); p.poly([[2, 6], [22, 6], [28, 13], [22, 20], [2, 20]], (X, Y) => Y < 8 ? r[4] : Y > 18 ? r[0] : r[2]); p.rect(6, 11, 12, 3, '#3a2010'); p.poly([[17, 8], [23, 12.5], [17, 17]], '#3a2010'); });
    add(20, 12, (p, x, y) => { for (const [a, c] of [[4, '#ffffff'], [10, '#ffe040'], [16, '#ff80b0']]) { p.rect(a, 5, 1, 7, '#2a8a28'); p.ell(a + .5, 4, 2.6, 2.6, c); p.set(a, 3, '#ff9020'); } });
  } else if (key === 'jujuba') {
    ['#ff4868', '#40c0ff', '#a060ff'].forEach((c, i) => add(74, 136 - i * 22, (p, x, y) => { p.rect(x - 2, 40, 5, y - 40, '#fff4fa'); lolly(p, x, 36, 34 - i * 4, c, y - 36); }));
    add2(26, 50, (p, x, y) => cane(p, 4, y, 34, '#ff4060')); add2(30, 18, (p, x, y) => { for (const [a, c, r] of [[7, '#ff5a70', 6], [16, '#60d840', 7], [24, '#ffb030', 5]]) { p.puff([[a, y - r + 1, r, r * 1.1]], ramp(c)); p.set(a - 2, y - r - 2, '#ffffff'); } });
    add2(34, 40, (p, x, y) => { const r = ramp('#e0a050'); p.poly([[8, 20], [26, 20], [17, 40]], (X, Y) => (X + Y) % 6 === 0 || (X - Y + 60) % 6 === 0 ? r[0] : r[2]); p.puff([[17, 13, 10]], ramp('#fff0f8', .6)); p.puff([[17, 6, 6]], ramp('#ff80b8')); p.ell(17, 2, 2, 2, '#ff2040'); });
  } else if (key === 'magma') {
    add2(34, 40, (p, x, y) => { const r = ramp('#584060'); for (const [a, w, h] of [[9, 12, 24], [25, 12, 18], [17, 14, 37]]) crys(p, a, y, w, h, '#50385a'); p.line(16, y - 24, 14, y - 6, '#ff7a18'); p.line(17, y - 14, 20, y - 3, '#ff7a18'); });
    add2(42, 22, (p, x, y) => { p.puff([[12, y - 6, 9, 8], [28, y - 7, 11, 9], [20, y - 12, 8, 7]], ramp('#4a3250')); p.line(15, y - 16, 19, y - 8, '#ff8a20'); p.line(19, y - 8, 27, y - 3, '#ffb040'); });
    add2(46, 58, (p, x, y) => { const b = '#2c1826', h = '#5a3448'; p.line(22, y, 22, 24, b, 4); p.line(22, y, 22, 24, h); p.line(23, 34, 34, 16, b, 3); p.line(34, 16, 40, 12, b, 2); p.line(34, 18, 36, 6, b, 2); p.line(22, 28, 10, 14, b, 3); p.line(10, 14, 5, 12, b, 2); p.line(12, 16, 13, 5, b, 2); p.rect(37, 5, 2, 2, '#ff9030'); p.rect(4, 11, 2, 2, '#ff9030'); p.rect(13, 3, 2, 2, '#ffd050'); });
    add2(28, 22, (p, x, y) => { p.poly([[2, y + 1], [9, 6], [19, 6], [26, y + 1]], (X, Y) => dith(ramp('#5a3e5c'), .8 - (X - 4) / 26, X, Y)); p.rect(9, 5, 10, 3, '#ff8a20'); p.rect(11, 4, 6, 2, '#ffe060'); p.line(12, 7, 11, 16, '#ff7a18', 2); });
  } else if (key === 'cristal') {
    add(84, 122, (p, x, y) => { crys(p, 20, y, 22, 62, '#60d8ff', -9); crys(p, 66, y, 20, 50, '#e070ff', 9); crys(p, 42, y, 30, 118, '#50e8f8'); }); add(74, 80, (p, x, y) => { crys(p, 18, y, 18, 44, '#ff70c8', -7); crys(p, 57, y, 18, 38, '#8070ff', 8); crys(p, 37, y, 24, 76, '#c070ff'); });
    add2(30, 30, (p, x, y) => { for (const [a, h, r, c] of [[9, 12, 7, '#ff60c0'], [20, 20, 9, '#40e8d8']]) { p.rect(a - 1, y - h, 4, h + 1, '#e8e0ff'); p.rect(a + 2, y - h, 1, h + 1, '#a090d0'); p.each(a - r + 1, y - h - r, a + r + 1, y - h, (X, Y) => { const dx = (X - a - .5) / r, dy = (Y - (y - h)) / r; return dx * dx + dy * dy < 1 ? dith(ramp(c), .6 - dx * .3 - dy * .3, X, Y) : 0; }); p.ell(a - 2, y - h - r * .5, 1.5, 1.2, '#ffffff'); p.ell(a + 4, y - h - r * .35, 1.2, 1, '#ffffff'); } });
    add2(24, 20, (p, x, y) => { for (const [a, h] of [[5, 10], [12, 15], [19, 9]]) { p.line(12, y, a, y - h, '#38a0c0'); p.ell(a + .5, y - h, 2.6, 2.6, '#ffffff'); p.set(a, y - h, '#ffe060'); } });
  } else {
    add(46, 128, (p, x, y) => tank(p, 5, y, 36, 122, '#40e080')); add2(44, 40, (p, x, y) => { p.rect(4, 4, 34, 22, M[1]); p.rect(4, 4, 34, 1, M[4]); p.rect(7, 7, 28, 16, '#04241c'); for (let k = 0; k < 28; k++) p.set(7 + k, 15 + Math.round(Math.sin(k * .7) * 5 * Math.sin(k * .11)), '#60ffa0'); p.rect(16, 26, 10, 6, M[0]); p.poly([[3, y + 1], [8, 31], [36, 31], [41, y + 1]], (X, Y) => Y < 33 ? M[4] : M[2]); for (let k = 0; k < 5; k++) p.rect(11 + k * 5, 35, 3, 2, ['#ff5060', '#ffe040', '#40ff90', '#60c0ff', '#ff60e0'][k]); });
    add2(22, 26, (p, x, y) => { p.rect(2, 4, 18, 21, M[2]); p.rect(2, 4, 18, 1, M[4]); p.rect(2, 4, 1, 21, M[4]); p.rect(18, 5, 2, 20, M[0]); p.rect(2, 13, 18, 2, M[0]); p.rect(6, 7, 10, 3, '#ffb020'); p.rect(8, 18, 6, 3, th.ac); });
    add2(26, 50, (p, x, y) => { const r = ramp('#8890b0'); p.rect(4, 0, 7, 50, r[2]); p.rect(4, 0, 2, 50, r[4]); p.rect(9, 0, 2, 50, r[0]); p.rect(15, 0, 5, 50, r[1]); p.rect(15, 0, 1, 50, r[3]); for (const Y of [8, 30]) { p.rect(3, Y, 9, 4, r[1]); p.rect(3, Y, 9, 1, r[4]); p.rect(14, Y + 6, 7, 3, r[0]); } });
  }
  return o;
}
// ---------- FUNDOS: céu + 3 camadas que se encaixam no chão ----------
function skyTile(cols) { const p = new PX(4, H); for (let y = 0; y < H; y++) for (let x = 0; x < 4; x++) p.set(x, y, dith(cols, y / 196, x, y)); return p.canvas(); }
function clouds(c, seed, n = 7, y0 = 26, sc = 1) { const p = new PX(512, 224, true), r = mulberry(seed), rp = [mix(c, '#6a5ab0', .45), mix(c, '#8a7ad0', .22), c, lit(c, .6), '#ffffff']; for (let i = 0; i < n; i++) { const x = i * 512 / n + r() * 30, y = y0 + r() * 56, m = 4 + Math.floor(r() * 4), l = []; for (let k = 0; k < m; k++) l.push([x + (k - m / 2) * 10 * sc, y - Math.sin((k + .5) / m * 3.14) * 9 * sc, (7 + r() * 6) * sc, (6 + r() * 4) * sc]); const q = new PX(512, 224, true); q.puff(l, rp); q.each(x - m * 7 * sc, y + 2 * sc, x + m * 6 * sc, y + 4 * sc, (X, Y) => q.has(X, Y) ? rp[1] : 0); q.rect(x - m * 9 * sc, y + 5 * sc, m * 20 * sc, 24 * sc, null); p.put(q, 0, 0); } return p; }
function makeBg(key, th) {
  const N = () => new PX(512, 224, true), hz = th.haze, L_ = [], R_ = mulberry(key.length * 99 + 7), wv = (a, n, q = 0) => x => Math.sin(x / 512 * 6.2832 * n + q) * a;
  const mound = (rp, k = 34) => (x, y, d) => d < 1 ? rp[4] : dith(rp, .82 - d / k * .55 + (vn(x / 6, y / 5, 85, 5) - .5) * .28, x, y);
  let deco = {}, water = null;
  if (key === 'rua') {
    deco = { sun: ['#fff6c0', '#ffb060', 210, 116, 34] }; L_.push([clouds('#ffb0b8', 3, 7, 24), .05, 'drift']);
    const f = N(); for (let i = 0; i < 26; i++) { const x = i * 20 + R_() * 8, w = 16 + R_() * 16 | 0, h = 44 + R_() * 74 | 0, c = ['#5a3488', '#4c2c7c', '#68409a'][i % 3]; f.each(x, 200 - h, x + w, 223, (X, Y) => X < x + 2 ? lit(c) : ((X - x | 0) % 5 > 1 && (Y - h) % 7 > 2 && (Y - h) % 7 < 6 && X < x + w - 2 && hash((X - x | 0) / 5 * 0 + Math.floor((X - x) / 5) * 7 + Math.floor((Y - h) / 7) * 13 + i) > .55) ? '#ffd880' : c); if (i % 4 === 0) f.rect(x + w / 2, 190 - h, 1, 10, c); } f.tint(hz, .42); L_.push([f, .1]);
    const m = N(); m.land(() => 188, (x, y, d) => d < 2 ? '#c8b8d8' : d < 6 ? '#8a7aa8' : '#5a4a78'); for (let x = 0; x < 512; x += 24) bush(m, x + 6, 190, 9, '#3a7a4a'); m.rect(0, 189, 512, 40, '#8a7aa8');
    [[4, 52, 40, '#f8c070', '#c84050', 0], [78, 58, 66, '#f08078', '#8a5ac0', 1], [150, 62, 48, '#70c8d0', '#e86030', 2], [226, 52, 42, '#f0e0b0', '#4a78d0', 0], [300, 60, 48, '#e890b8', '#30a878', 2], [374, 50, 40, '#90d080', '#b84068', 0], [440, 58, 62, '#d8b0f0', '#d06838', 1]].forEach(a => { house(m, a[0], 190, a[1], a[2], a[3], a[4], a[5]); }); for (const x of [68, 142, 218, 291, 366, 432, 504]) tree(m, x, 191, 40 + (x % 5) * 3, '#4c9a50'); m.tint(hz, .2); L_.push([m, .28]);
    const n = N(); for (let x = 0; x < 512; x += 64) { for (let k = 0; k < 64; k += 8) { n.rect(x + k + 1, 180, 5, 44, '#6a4a8a'); n.rect(x + k + 1, 180, 1, 44, '#a07ac0'); n.rect(x + k + 2, 178, 3, 2, '#8a64aa'); } } n.rect(0, 185, 512, 3, '#7a589a'); n.rect(0, 185, 512, 1, '#b090d0'); n.land(() => 196, () => '#4a3468'); n.tint('#7a3a78', .25); L_.push([n, .5]);
  } else if (key === 'ferro') {
    deco = { sun: ['#ffffff', '#fff4b0', 250, 34, 15] }; L_.push([clouds('#f0f8ff', 5, 6, 22), .05, 'drift']);
    const f = N(), a = wv(16, 3), b = wv(8, 7, 1); f.land(x => 128 + a(x) + b(x), mound(ramp('#5a8ad8'), 60)); const a2 = wv(12, 4, 2), b2 = wv(5, 9); f.land(x => 158 + a2(x) + b2(x), mound(ramp('#58b070'), 40)); for (let i = 0; i < 30; i++) { const x = i * 17 + R_() * 9; f.puff([[x, 156 + a2(x) + b2(x), 6 + R_() * 4]], ramp('#3c9858')); } f.tint(hz, .4); L_.push([f, .1]);
    const m = N(); m.land(x => 176 + wv(6, 3)(x), mound(ramp('#a86a38'), 40)); const cs = ['#e04a40', '#30a8b0', '#f0b830', '#5a70e0', '#f07830', '#70b848'];
    for (let i = 0; i < 4; i++) { const x = i * 128 + 8, hh = 2 + (i * 3 + 1) % 3; for (let r = 0; r < hh; r++) for (let k = 0; k < 2 - (r > 1); k++) carcass(m, x + k * 46 + r * 9, 182 - r * 19, cs[(i * 5 + r * 2 + k) % 6]); }
    for (const x of [112, 368]) { const Y = 60; for (let y = Y; y < 182; y += 12) { m.rect(x, y, 3, 12, '#f0a020'); m.rect(x + 11, y, 3, 12, '#c87810'); m.line(x + 2, y, x + 11, y + 11, '#d89018'); m.line(x + 11, y, x + 2, y + 11, '#a86008'); } m.rect(x - 24, Y - 4, 96, 4, '#f0a020'); m.rect(x - 24, Y, 96, 2, '#a86008'); for (let k = 0; k < 96; k += 8) m.line(x - 24 + k, Y - 4, x - 20 + k, Y - 12, '#d89018'); m.rect(x - 24, Y - 13, 96, 2, '#f0a020'); m.rect(x + 3, Y - 22, 12, 12, '#e05038'); m.rect(x + 5, Y - 20, 6, 5, '#b0f0ff'); m.rect(x + 60, Y, 1, 44, '#3a3448'); m.rect(x + 54, Y + 44, 13, 5, '#5a6478'); m.rect(x + 52, Y + 49, 17, 3, '#c04038'); m.rect(x - 22, Y, 14, 10, '#7a849c'); }
    m.tint(hz, .24); L_.push([m, .28]);
    const n = N(); for (let x = 0; x < 512; x++) { const u = x & 7, top = 180 + ((x >> 5) % 3 === 0 ? 1 : 0); for (let y = top; y < 224; y++) n.set(x, y, y === top ? '#e8d0b0' : u < 2 ? '#c89868' : u < 5 ? '#a87848' : '#7a5230'); if (hash(x >> 4) > .7) for (let y = 184; y < 190; y++) n.set(x, y, (x & 15) > 3 && (x & 15) < 12 ? '#8a3c20' : 0 || '#a87848'); } n.tint(hz, .12); L_.push([n, .5]);
  } else if (key === 'jujuba') {
    L_.push([clouds('#fff0fa', 9, 7, 22), .05, 'drift']);
    const f = N(); [[30, 60, '#c0a0ff'], [120, 78, '#ffa8d8'], [215, 58, '#a8e0ff'], [300, 84, '#ffc8a0'], [400, 64, '#d0a8ff'], [480, 70, '#ffb0e0']].forEach(([x, h, c]) => { f.puff([[x, 206 - h * .62, 40, h], [x - 34, 206, 30, h * .5], [x + 34, 206, 32, h * .55]], ramp(c, .8)); for (let k = -26; k < 27; k++) { const top = 206 - h * .62 - h * Math.sqrt(1 - (k / 40) ** 2), d = 9 + Math.abs(Math.sin(k * .28)) * 11; for (let y = 0; y < d; y++) f.set(x + k, top + y, y < 2 ? '#ffffff' : y > d - 2 ? '#f0c8e4' : '#fff4fc'); } f.ell(x, 206 - h * 1.62 - 3, 5, 5, '#ff4060'); f.ell(x - 1.5, 206 - h * 1.62 - 5, 1.5, 1.5, '#ffffff'); }); f.tint(hz, .38); L_.push([f, .1]);
    const m = N(); m.land(x => 180 + wv(5, 5)(x), mound(ramp('#b878f0'), 30)); [[24, 122, 15, '#ff5070'], [74, 142, 11, '#ffc030'], [128, 116, 17, '#40b8ff'], [190, 138, 12, '#ff70c8'], [246, 120, 16, '#60d850'], [306, 140, 12, '#ff9030'], [358, 118, 16, '#a060ff'], [418, 138, 12, '#ff5070'], [470, 124, 15, '#30c8c8']].forEach(([x, y, r, c]) => lolly(m, x, y, r, c, 186 - y)); for (const x of [50, 164, 276, 392, 492]) cane(m, x - 4, 184, 26, '#ff4068'); m.tint(hz, .2); L_.push([m, .3]); water = 150;
  } else if (key === 'magma') {
    deco = { embers: true, sun: ['#fff0a0', '#ff9038', 250, 40, 14] }; L_.push([clouds('#7a2a38', 4, 7, 16).tint('#38101c', .35), .04, 'drift']);
    const f = N(); [[70, 118, 92], [240, 92, 74], [400, 128, 96]].forEach(([x, h, w]) => { const r = ramp('#642440'), top = 200 - h; f.poly([[x - w, 201], [x - 34, top + h * .45], [x - 12, top], [x + 12, top], [x + 36, top + h * .5], [x + w, 201]], (X, Y) => dith(r, .72 - (X - x + w) / w * .33 + (vn(X / 7, Y / 11, 73, 2) - .5) * .45, X, Y)); f.rect(x - 11, top - 2, 22, 4, '#ff8a20'); f.rect(x - 8, top - 3, 16, 2, '#ffe070'); for (const [q, l, d] of [[-5, .8, -.22], [3, .95, .1], [8, .5, .34]]) for (let k = 0; k < h * l; k++) { const X = x + q + d * k + Math.sin(k * .12) * 3; f.rect(X, top + k, k < h * l * .6 ? 4 : 2, 1, '#ff7010'); f.rect(X + 1, top + k, 1, 1, '#ffd050'); } }); f.tint(hz, .3); L_.push([f, .1]);
    const m = N(); for (let i = 0; i < 43; i++) { const x = i * 12, h = 22 + Math.round(vn(i / 3, 0, 14.33, 8) * 46) + (i % 3) * 5, r = ramp(i % 2 ? '#4a2440' : '#3c1c36'); m.each(x, 192 - h, x + 11, 223, (X, Y) => { const u = X - x; return Y < 192 - h + 3 ? r[4] : u < 3 ? r[3] : u < 8 ? r[2] : u < 11 ? r[1] : r[0]; }); if (i % 7 === 3) { m.rect(x + 2, 192 - h, 8, h + 30, '#ff6a10'); m.rect(x + 4, 192 - h, 3, h + 30, '#ffc040'); m.rect(x + 1, 192 - h, 1, h + 30, '#b83010'); } } m.tint(hz, .16); L_.push([m, .28]); water = 176;
  } else if (key === 'cristal') {
    deco = { stars: true, planet: ['#ff90c8', '#c04088', 70, 48, 24, '#ffd0f0'], aurora: true };
    const f = N(); for (let i = 0; i < 16; i++) { const x = i * 33, h = 40 + (i * 37) % 76; crys(f, x, 206, 30 + (i % 3) * 8, h, i % 2 ? '#6a48c8' : '#4a6ad0', (i % 5 - 2) * 4); } f.tint(hz, .5); L_.push([f, .1]);
    const m = N(); m.land(x => 180 + wv(6, 4)(x) + wv(3, 9)(x), mound(ramp('#4a3090'), 34)); const cc = ['#50e0f0', '#d070ff', '#7080ff', '#ff78c8']; for (let i = 0; i < 9; i++) { const x = i * 57 + 16, h = 46 + (i * 29) % 34; crys(m, x - 13, 186, 13, h * .55, cc[(i + 1) % 4], -7); crys(m, x + 14, 186, 12, h * .45, cc[(i + 2) % 4], 8); crys(m, x, 188, 18, h, cc[i % 4], i % 2 ? 3 : -3); } m.tint(hz, .36); L_.push([m, .28]);
    const n = N(); for (let i = 0; i < 24; i++) crys(n, i * 21.4 + 5, 206, 13, 14 + (i * 17) % 18, '#3a2480', (i % 3 - 1) * 4); n.land(() => 196, () => '#1c1048'); L_.push([n, .5]);
  } else {
    deco = { stars: true, planet: ['#2a70d8', '#16409a', 150, 84, 40] };
    const f = N(), M = ramp('#36446e'); f.each(0, 0, 511, 223, (x, y) => { const u = x % 128; if (y > 34 && y < 132 && u > 12 && u < 116) { const e = Math.min(u - 12, 116 - u) + Math.min(y - 34, 132 - y); if (e > 12) return 0; if (e > 9) return M[4]; return M[0]; } return u < 2 ? M[4] : u > 125 ? M[0] : y % 24 === 0 ? M[0] : y % 24 === 1 ? M[3] : dith([M[1], M[2]], .6 + (vn(x / 9, y / 9, 57, 4) - .5) * .6, x, y); }); for (let k = 0; k < 4; k++) { f.rect(k * 128 + 62, 34, 4, 98, M[1]); f.rect(k * 128 + 62, 34, 1, 98, M[4]); f.rect(k * 128 + 14, 138, 100, 3, '#40ff90'); f.rect(k * 128 + 14, 141, 100, 1, '#188050'); for (const q of [6, 119]) { f.rect(k * 128 + q, 60, 3, 40, '#60c0ff'); f.rect(k * 128 + q, 60, 1, 40, '#d0f0ff'); } } f.tint(hz, .22); L_.push([f, .12]);
    const m = N(), P_ = ramp('#5a6aa0'); for (const [y, w] of [[150, 7], [162, 5]]) for (let j = 0; j < w; j++) m.rect(0, y + j, 512, 1, P_[j === 0 ? 4 : j < 2 ? 3 : j < w - 2 ? 2 : 0]); for (let x = 20; x < 512; x += 64) { m.rect(x, 148, 6, 22, P_[1]); m.rect(x, 148, 1, 22, P_[4]); } [[36, '#40e080'], [168, '#ff60c0'], [292, '#40b0ff'], [424, '#40e080']].forEach(([x, c]) => { tank(m, x, 200, 26, 104, c); m.ell(x + 13, 146, 6, 9, drk(c, 1.6)); m.ell(x + 11, 142, 2, 2, '#ffffff'); }); for (const x of [94, 226, 352, 482]) { m.rect(x, 168, 44, 40, P_[1]); m.rect(x, 168, 44, 1, P_[4]); m.rect(x + 4, 172, 22, 13, '#04241c'); for (let k = 0; k < 20; k++) m.set(x + 5 + k, 178 + Math.round(Math.sin(k * .8 + x) * 3), '#60ffa0'); for (let k = 0; k < 6; k++) m.rect(x + 30 + (k % 3) * 4, 173 + (k >> 1) * 4, 2, 2, ['#ff5060', '#ffe040', '#40ff90'][k % 3]); } m.tint(hz, .45); L_.push([m, .3]);
  }
  let tex = null; if (water) { const c = th.water, p = new PX(512, 224 - water, true), hh = p.h; p.each(0, 0, 511, hh - 1, (x, y) => hash(Math.floor(x / (4 + y * .25)) * 7 + y * 131) > .9 ? c[0] : dith(c, .12 + y / hh * 1.1, x, y)); tex = p.canvas(); }
  const near = L_.length > 2 ? 2 : 1; return { sky: skyTile(th.sky), layers: L_.map((l, i) => { const big = i >= near, p = big ? up2(l[0]) : l[0], v = p.d[(p.h - 1) * p.w + 5]; return [p.canvas(), l[1], l[2], big ? 200 : 0, v ? '#' + [v & 255, v >> 8 & 255, v >> 16 & 255].map(q => q.toString(16).padStart(2, '0')).join('') : null]; }), deco, water: tex && { y: water, tex, h: 224 - water } };
}
const BG_Y = -34; // o horizonte do fundo fica na altura do chão da fase
function drawBg(B, cam, camY, t, g, deep = 0) {
  const up = Math.max(0, deep - VH - camY), base = BG_Y; // up = quanto a câmera subiu: as camadas descem um pouco menos
  for (let x = 0; x < VW; x += 4) g.drawImage(B.sky, x, 0);
  const d = B.deco;
  if (d.stars) for (let i = 0; i < 90; i++) { if (hash(i * 3.1 + Math.floor(t * 2 + i)) < .1) continue; g.fillStyle = i % 9 ? '#ffffff' : '#ffe080'; g.fillRect(Math.floor(((hash(i) * 1000 - cam * .03) % VW + VW) % VW), Math.floor(hash(i + 7) * 130), i % 13 ? 1 : 2, 1); }
  if (d.aurora) for (let k = 0; k < 3; k++) { g.fillStyle = ['rgba(80,255,200,.10)', 'rgba(180,100,255,.12)', 'rgba(80,200,255,.09)'][k]; for (let x = 0; x < VW; x += 2) { const y = 14 + k * 16 + Math.sin(x * .02 + t * .5 + k) * 10; g.fillRect(x, y, 2, 22 + Math.sin(x * .05 + k) * 8); g.fillRect(x, y + 8, 2, 8); } }
  if (d.sun) { const [c, c2, x, y, r] = d.sun, X = Math.round(x - cam * .015), Y = Math.round(y + base + up * .03); for (const [q, al] of [[2, .1], [1.55, .16], [1.22, .3]]) { g.globalAlpha = al; g.fillStyle = c2; for (let k = -Math.round(r * q); k <= r * q; k++) { const w = Math.round(Math.sqrt(Math.max(0, r * r * q * q - k * k))); g.fillRect(X - w, Y + k, w * 2, 1); } } g.globalAlpha = 1; for (let k = -r; k <= r; k++) { const w = Math.round(Math.sqrt(r * r - k * k)); g.fillStyle = k > r * .3 ? c2 : c; g.fillRect(X - w, Y + k, w * 2, 1); } }
  if (d.planet) { const [c1, c2, x, y, r, ring] = d.planet; drawPlanet(g, x + VW * .4 - cam * .015, y, r, c1, c2, ring); }
  B.layers.forEach(([img, par, mode, off, fill], i) => {
    if (i === B.layers.length - 1 && B.water) { const w = B.water, ty = Math.round(w.y + base + up * .07); for (let y = 0; y < w.h; y++) { const off = Math.round(((cam * (.14 + y / w.h * .3) + Math.sin(t * 2 + y * .7) * 1.5) % 512 + 512) % 512); for (let x = -off; x < VW; x += 512) g.drawImage(w.tex, 0, y, 512, 1, x, ty + y, 512, 1); } g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, ty, VW, 1); g.drawImage(w.tex, 0, w.h - 1, 4, 1, 0, ty + w.h, VW, VH); }
    const wd = img.width, x0 = -Math.round(((cam * par + (mode ? t * 5 : 0)) % wd + wd) % wd), yy = Math.round(base - off + up * par * .3);
    for (let x = x0; x < VW; x += wd) g.drawImage(img, x, yy); if (fill && yy + img.height < VH) R(g, fill, 0, yy + img.height, VW, VH - yy - img.height);
  });
  if (d.embers) for (let i = 0; i < 26; i++) { const x = ((hash(i) * 600 - cam * .5 + Math.sin(t + i) * 10) % VW + VW) % VW, y = VH - ((t * (20 + hash(i + 3) * 30) + hash(i + 9) * VH) % VH); g.fillStyle = i % 3 ? '#ffb030' : '#ffe080'; g.fillRect(Math.round(x), Math.round(y), 1 + (i % 5 === 0), 1); }
}
// ---------- PLANETAS (mapa, naves, título): esfera sombreada com relevo; a Terra tem continentes ----------
const PLAN = {};
function planetArt(r, c1, c2) {
  const earth = c1 === '#2a70d8' || c1 === '#3a80e0', A = [drk(c2, 1.6), c2, mix(c1, c2, .4), c1, lit(c1, 1.2)], G = ramp('#48a848'), cl = ['#a8b8e0', '#d8e4ff', '#ffffff'], seed = c1.charCodeAt(2) + c1.charCodeAt(4) * 3;
  return px(r * 2 + 4, r * 2 + 4, p => p.each(0, 0, r * 2 + 3, r * 2 + 3, (x, y) => {
    const dx = (x + .5 - r - 2) / r, dy = (y + .5 - r - 2) / r, q = dx * dx + dy * dy; if (q > 1) return 0; const z = Math.sqrt(1 - q), l = (-dx * .5 - dy * .55 + z * .6) * .72 + .28;
    const u = Math.asin(clamp(dx / Math.sqrt(1 - dy * dy + .001), -1, 1)) * 1.3, v = Math.asin(dy) * 1.3, n = vn(u * 2.2 + 20, v * 2.2 + 20, 99, seed) * .65 + vn(u * 5 + 40, v * 5 + 40, 199, seed) * .35;
    if (earth) { if (vn(u * 2.4 + 9, v * 6 + 50, 99, 77) > .72) return dith(cl, l, x, y); return n > .52 ? dith(G, l, x, y) : dith(A, l * .95, x, y); }
    return dith(A, l + (n - .5) * .5 + (Math.abs(n - .5) < .025 ? -.18 : 0), x, y);
  }), '#140c24');
}
function drawPlanet(g, x, y, r, c1, c2, ring) {
  x = Math.round(x); y = Math.round(y); const k = r + c1 + c2, im = PLAN[k] || (PLAN[k] = planetArt(r, c1, c2)), rg = f => { if (!ring) return; g.save(); g.beginPath(); g.rect(x - r * 2, f ? y : y - r, r * 4, r); g.clip(); for (const [w, c] of [[r * 1.62, '#140c24'], [r * 1.56, ring], [r * 1.38, shade(ring, -50)]]) { g.strokeStyle = c; g.lineWidth = w === r * 1.62 ? 4 : 2; g.beginPath(); g.ellipse(x, y, w, w * .24, -.22, 0, 7); g.stroke(); } g.restore(); };
  rg(false); g.drawImage(im, x - r - 2, y - r - 2); rg(true);
}
// ---------- NEBULOSA E NUVENS que emendam (naves, espaço, mapa, menus) ----------
const NEBS = {}; let CLD = null;
function drawNeb(g, c, off) {
  const im = NEBS[c] || (NEBS[c] = (() => { const p = new PX(512, 224, true), r = [drk(c, 2.6), drk(c, 1.9), drk(c, 1.2), c]; p.each(0, 0, 511, 223, (x, y) => { const n = vn(x / 64, y / 64, 8, c.charCodeAt(3)) * .55 + vn(x / 32, y / 32, 16, 5) * .3 + vn(x / 12.8, y / 12.8, 40, 9) * .15, v = (n - .47) * 3.4; if (v < BAY[(y & 3) * 4 + (x & 3)] * .5) return 0; return dith(r, v * .8, x, y); }); return p.canvas(); })());
  for (let x = -(((Math.round(off) % 512) + 512) % 512); x < W; x += 512) g.drawImage(im, x, 0);
}
const skyClouds = () => CLD || (CLD = clouds('#f4faff', 21, 6, 20, 1.3).canvas());
