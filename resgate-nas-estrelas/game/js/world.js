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
const U32 = {};
function u32(c) { return U32[c] || (U32[c] = (0xff000000 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0); }
function mix(a, b, t) { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const ramp = (c, k = 1) => [drk(c, 2 * k), drk(c, k), c, lit(c, .8 * k), lit(c, 1.7 * k)];
// passa de uma cor pra outra da rampa em degraus bem pequenos (sem xadrez)
const RAMPA = new Map();
function dith(r, v) { const k = r.length === 5 ? r[0] + r[2] + r[4] : r.join(); let t = RAMPA.get(k); if (!t) { t = []; for (let i = 0; i <= 24; i++) { const f = i / 24 * (r.length - 1), j = Math.min(r.length - 2, Math.floor(f)); t.push(mix(r[j], r[j + 1], f - j)); } RAMPA.set(k, t); } return t[Math.round(clamp(v, 0, 1) * 24)]; }
// w, h e todas as coordenadas são lógicas; por dentro cada unidade vale k pontos (k maior = desenho grande com traço igualmente fino)
class PX {
  constructor(w, h, wrap, s = 1) { this.w = w; this.h = h; this.wrap = wrap; this.s = s; this.k = HD * s; this.W = Math.round(w * this.k); this.H = Math.round(h * this.k); this.d = new Uint32Array(this.W * this.H); }
  ri(X, Y) { if (Y < 0 || Y >= this.H) return -1; if (X < 0 || X >= this.W) { if (!this.wrap) return -1; X = (X % this.W + this.W) % this.W; } return Y * this.W + X; }
  i(x, y) { return this.ri(Math.floor(x * this.k), Math.floor(y * this.k)); }
  bloco(X0, Y0, X1, Y1, c) { const v = c ? u32(c) : 0; for (let Y = Y0; Y < Y1; Y++) for (let X = X0; X < X1; X++) { const i = this.ri(X, Y); if (i >= 0) this.d[i] = v; } }
  set(x, y, c) { const X = Math.floor(x * this.k), Y = Math.floor(y * this.k); this.bloco(X, Y, X + this.k, Y + this.k, c); }
  has(x, y) { const i = this.i(x, y); return i >= 0 && this.d[i] !== 0; }
  rect(x, y, w, h, c) { const r = v => Math.round(v * this.k); this.bloco(r(x), r(y), r(x + w), r(y + h), c); }
  each(x0, y0, x1, y1, f) { const k = this.k, X1 = (Math.floor(x1) + 1) * k, Y1 = (Math.floor(y1) + 1) * k; for (let Y = Math.floor(y0) * k; Y < Y1; Y++) for (let X = Math.floor(x0) * k; X < X1; X++) { const c = f(X / k, Y / k); if (c) { const i = this.ri(X, Y); if (i >= 0) this.d[i] = u32(c); } } }
  ell(cx, cy, rx, ry, c) { const m = .5 / this.k; this.each(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x + m - cx) / rx) ** 2 + ((y + m - cy) / ry) ** 2 <= 1 ? c : 0); }
  // conjunto de bolas com luz de cima/esquerda (árvores, nuvens, pedras)
  puff(l, r, k = 0) {
    const m = .5 / this.k, x0 = Math.min(...l.map(b => b[0] - b[2])), x1 = Math.max(...l.map(b => b[0] + b[2])), y0 = Math.min(...l.map(b => b[1] - (b[3] || b[2]))), y1 = Math.max(...l.map(b => b[1] + (b[3] || b[2])));
    this.each(x0, y0, x1, y1, (x, y) => { let z = -1, v = 0; for (const [cx, cy, rx, ry = rx] of l) { const dx = (x + m - cx) / rx, dy = (y + m - cy) / ry, q = dx * dx + dy * dy; if (q > 1) continue; const n = Math.sqrt(1 - q); if (n * rx > z) { z = n * rx; v = (-dx * .4 - dy * .7 + n * .45) * .62 + .3 + k; } } return z < 0 ? 0 : dith(r, v); });
  }
  poly(pts, c) { const m = .5 / this.k, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), fn = typeof c === 'function' ? c : () => c; this.each(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => { let inn = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + m) !== (yj > y + m) && x + m < (xj - xi) * (y + m - yi) / (yj - yi) + xi) inn = !inn; } return inn ? fn(x, y) : 0; }); }
  line(x0, y0, x1, y1, c, w = 1) { const q = w === 1 ? 1 / this.k : w * .8, n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), .5) * this.k; for (let i = 0; i <= n; i++) this.rect(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, q, q, c); }
  // enche de cima (altura por coluna) até o fim
  land(f, col) { const k = this.k; for (let X = 0; X < this.W; X++) { const x = X / k, Y0 = Math.max(0, Math.round(f(x) * k)); for (let Y = Y0; Y < this.H; Y++) { const c = col(x, Y / k, (Y - Y0) / k); if (c) this.d[Y * this.W + X] = u32(c); } } }
  tint(c, a) { const n = u32(c), R1 = n & 255, G1 = n >> 8 & 255, B1 = n >> 16 & 255, d = this.d; for (let i = 0; i < d.length; i++) { const v = d[i]; if (!v) continue; const r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255; d[i] = (0xff000000 | b + (B1 - b) * a << 16 | g + (G1 - g) * a << 8 | r + (R1 - r) * a) >>> 0; } return this; }
  // contorno de um ponto só, no tom escuro da cor vizinha
  outline() { const add = [], { W, H: Hh, d } = this, at = (x, y) => x >= 0 && y >= 0 && x < W && y < Hh ? d[y * W + x] : 0; for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { if (d[y * W + x]) continue; const v = at(x - 1, y) || at(x + 1, y) || at(x, y + 1) || at(x, y - 1); if (v) add.push([y * W + x, (0xff000000 | (v >> 16 & 255) * .24 + 26 << 16 | (v >> 8 & 255) * .18 + 8 << 8 | (v & 255) * .24 + 14) >>> 0]); } for (const [i, v] of add) d[i] = v; return this; }
  put(o, ox, oy) { const X0 = Math.round(ox * this.k), Y0 = Math.round(oy * this.k); for (let y = 0; y < o.H; y++) for (let x = 0; x < o.W; x++) { const v = o.d[y * o.W + x], i = v ? this.ri(X0 + x, Y0 + y) : -1; if (i >= 0) this.d[i] = v; } }
  canvas() { const [c, g] = mkCanvas(this.w * this.s, this.h * this.s), im = g.createImageData(this.W, this.H); new Uint32Array(im.data.buffer).set(this.d); g.putImageData(im, 0, 0); return c; }
}
const px = (w, h, f, ol = OUT) => { const p = new PX(w, h); f(p); if (ol) p.outline(ol); return p.canvas(); };
function vn(x, y, per, s = 0) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, m = a => (a % per + per) % per, h = (a, b) => hash(m(a) * 57.3 + m(b) * 131.7 + s), q = t => t * t * (3 - 2 * t), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return (a + (b - a) * q(u)) * (1 - q(v)) + (c + (d - c) * q(u)) * q(v); }

// ---------- RAMPAS: altura do chão na esquerda e na direita de cada bloco ----------
const SLOPE = { 5: [0, 16], 6: [16, 0], 7: [0, 8], 8: [8, 16], 9: [16, 8], 10: [8, 0] };
const slopeH = (t, fx) => SLOPE[t][0] + (SLOPE[t][1] - SLOPE[t][0]) * clamp(fx, 0, 16) / 16;

// ---------- CHÃO: textura de terra 64x64 + cobertura (vai de 8 pixels acima da superfície até 12 abaixo) ----------
// tudo aqui é medido em pixels do jogo, mas a textura tem HD x HD pontos por pixel: os traços saem com meio pixel
function soil(key, th) {
  const p = new PX(64, 64, true), A = ramp(th.a), B = ramp(th.b), F = .5, ru = (x, y, f, s) => vn(x / f, y / f, 64 / f, s);
  if (key === 'rua') p.each(0, 0, 63, 63, (x, y) => { // muro de tijolinho gasto
    const row = Math.floor(y / 6.4), bx_ = (x + (row & 1 ? 6.4 : 0)) % 12.8, by = y % 6.4, id = Math.floor((x + (row & 1 ? 6.4 : 0)) / 12.8) % 5 + row * 7, n = ru(x, y, 2, 3) - .5; if (by < F || bx_ < F) return '#5e3440';
    return dith(hash(id) > .5 ? A : B, .5 + (hash(id * 3) - .5) * .3 + n * .26 + (by < 1.2 || bx_ < 1.2 ? .16 : 0) - (by > 5.6 || bx_ > 12 ? .2 : 0)); });
  else if (key === 'ferro') p.each(0, 0, 63, 63, (x, y) => { // chapas de aço rebitadas, com ferrugem
    const u = x % 32, v = y % 32, id = (x >> 5) + (y >> 5) * 2, ox = ru(x, y, 8, 5) * .7 + ru(x, y, 4, 8) * .3; if (u < F || v < F) return '#20222e'; if (u < 1 || v < 1) return '#9aa6bc';
    const re = [[3, 3], [29, 3], [3, 29], [29, 29], [16, 3], [16, 29]].find(([a, b]) => Math.hypot(u - a, v - b) < 1.3); if (re) return u - re[0] + v - re[1] < 0 ? '#c8d2e4' : '#3c4254';
    if (id === 1 && u > 7 && u < 25 && v > 9 && v < 23) return v % 2.5 < F ? '#262a38' : v % 2.5 < 1 ? '#8a94aa' : '#525a70'; if (ox > .7) return dith(['#7a4a34', '#a8623c', '#c07a48'], (ox - .7) * 4 + ru(x, y, 2, 2) * .3); return dith(['#4c556c', '#646e88', '#7c88a2'], .72 - v / 60 + (ru(x, y, 2, 4) - .5) * .2); });
  else if (key === 'jujuba') p.each(0, 0, 63, 63, (x, y) => { // bolo em camadas
    const v = (y + Math.sin(x / 64 * TW * 2) * 1.6 + 64) % 32, po = ru(x, y, 2, 7), P3 = (r, k) => dith(r, k + (po - .5) * .5); if (v < 3.4) return v < F ? '#f0b8d0' : P3(['#ffe6f0', '#fff6fa', '#ffffff'], .6); if (v < 15) return po > .8 && ru(x + 9, y, 4, 3) > .5 ? '#c88850' : P3(['#e8b878', '#f4cc90', '#fbe0b0'], .5 - (v - 9) / 30); if (v < 17.6) return v < 15.5 ? '#a02858' : P3(['#d84078', '#f0608c', '#ff90b0'], .6); return po > .8 && ru(x, y + 5, 4, 2) > .5 ? '#7a3428' : P3(['#8a4434', '#a05440', '#b86a50'], .55 - (v - 24) / 34); });
  else if (key === 'nave') p.each(0, 0, 63, 63, (x, y) => { const u = x % 32, v = y % 32, k = (x >> 5) + (y >> 5) & 1, r = k ? A : B; if (u < F || v < F) return '#141a32'; if (u < 1 || v < 1) return '#a4b0d4'; if ([3, 29].some(a => [3, 29].some(b => Math.hypot(u - a, v - b) < .9))) return '#d4dcf0';
    if (k && u > 7 && u < 25 && v > 10 && v < 21) return v % 2 < F ? '#1a2240' : dith(r, .4); if (!k && v > 14.4 && v < 16.6 && u > 5 && u < 27) return v < 15 ? '#d0ffe4' : th.ac; if (Math.abs(u - 16) < F / 2 && v < 8) return '#2a3458'; return dith([r[1], r[2], r[3]], .8 - v / 40 + (ru(x, y, 1, 4) - .5) * .06); });
  else { const R_ = mulberry(key.length * 31), pts = Array.from({ length: 18 }, (_, i) => [(i % 5) * 13 + R_() * 11, (i / 5 | 0) * 16 + R_() * 14, R_()]), M = key === 'magma', r1 = M ? ['#24141f', '#4a3044', '#6c4a62', '#8c6880'] : ['#1e1450', '#3c2884', '#5a3eac', '#7c5cd0'];
    p.each(0, 0, 63, 63, (x, y) => { let a = 999, b = 999, m, mx, my; for (const q of pts) { let dx = x - q[0], dy = y - q[1]; dx -= Math.round(dx / 64) * 64; dy -= Math.round(dy / 64) * 64; const d = Math.hypot(dx, dy) + (ru(x, y, 4, 9) - .5) * 1.6; if (d < a) { b = a; a = d; m = q; mx = dx; my = dy; } else if (d < b) b = d; } const e = b - a, q = m[2] > .5;
      if (e < .7) return M ? (m[2] > .4 ? '#ffa040' : '#7a2418') : '#120a38'; if (M && e < 1.7 && m[2] > .4) return '#8a3020'; if (e < 1.3 && mx + my < 0) return M ? '#a88098' : '#a48cf0'; return dith(r1, .5 - (mx + my) * .036 + (q ? .08 : -.08) + (ru(x, y, 2, 3) - .5) * .24); });
    if (!M) for (const [x, y] of [[10, 22], [41, 13], [28, 47], [55, 53]]) { p.poly([[x - 2, y], [x, y - 3.4], [x + 2, y], [x, y + 3.4]], X => X < x ? '#d0fbff' : '#58c8e8'); } }
  return p;
}
function cap(key, th) {
  const p = new PX(64, 20, true), S0 = 8, G = ramp({ rua: '#c4bed4', ferro: '#94a0b8', jujuba: '#ff86c4', magma: '#7a5870', cristal: '#80e4f6', nave: '#b4c0dc' }[key]), k = p.k, put = (x, y, c) => { p.d[p.i(x, S0 + y)] = u32(c); };
  for (let X = 0; X < p.W; X++) { const x = X / k, n = (f, s = 0) => vn(x / f, 0, 64 / f, s), col = (h, f) => { for (let y = 0; y < h; y += .5) put(x, y, f(y)); };
    if (key === 'rua') col(6, y => x % 16 < .5 ? '#6c6480' : y < .5 ? '#ffffff' : y > 5 ? '#6c6480' : y > 4 ? G[1] : dith(G, .66 - y * .06 + (vn(x, y, 64, 2) - .5) * .16));
    else if (key === 'ferro') { col(5, y => y < .5 ? '#f4f8ff' : y > 4.4 ? '#262a3a' : y > 3.4 ? '#5a647c' : (x + y * 2) % 4 < .6 || (x - y * 2 + 64) % 4 < .6 ? G[3] : G[2]); for (let y = 5; y < 7.5; y += .5) put(x, y, (x + y) % 8 < 4 ? '#ffc840' : '#2c2a38'); }
    else if (key === 'jujuba') { const d = 4 + Math.abs(Math.sin(x / 64 * TW * 3)) * 4 * n(8, 4) + n(4, 7) * 2; col(d, y => y < .5 ? '#fff0f8' : y > d - .6 ? '#d04890' : dith(G, .78 - y / d * .5)); for (const [q, h, c] of [[5, 1.5, '#50d0ff'], [17, 2.5, '#ffe860'], [29, 1.5, '#ffffff'], [40, 2.5, '#90f070'], [54, 1.5, '#ffe860']]) if (x >= q && x < q + 2) put(x, h, c); }
    else if (key === 'magma') { const d = 3.5 + n(4, 3) * 4; col(d, y => y < .5 ? '#d8b4c4' : y > d - .6 ? '#ff9a30' : dith(G, .7 - y / d * .5 + (vn(x * 2, y * 2, 128, 2) - .5) * .3)); const b = hash(Math.floor(x)) > .7 ? hash(X) * 2.5 : 0; for (let y = .5; y < b; y += .5) put(x, -y, G[3]); }
    else if (key === 'cristal') { const d = 3 + n(4, 3) * 4 + (x % 8 < 4 ? x % 8 : 8 - x % 8) * .5; col(d, y => y < .5 ? '#ffffff' : y > d - .6 ? '#2c6cb0' : dith(['#48a8d8', '#80e4f6', '#e0fcff'], .9 - y / d * .8)); const q = x % 7, b = [2, 4.5, 3][Math.floor(x / 7) % 3] * (1 - Math.abs(q - 1.5) / 1.5); if (hash(Math.floor(x / 7)) > .35) for (let y = .5; y < b; y += .5) put(x, -y, q < 1.5 ? '#e8ffff' : '#70c8ec'); }
    else col(7, y => y < .5 ? '#ffffff' : y < 3.6 ? (x % 16 < .5 ? '#5c688c' : dith(G, .8 - y * .08)) : y < 4.2 ? '#2a3458' : y < 5.6 ? (x % 16 < 13 ? y < 4.8 ? '#d8ffe8' : th.ac : '#20283e') : '#141a30');
  }
  return p;
}
function makeTiles(th, key) {
  const so = soil(key, th), ca = cap(key, th), memo = {}, E = u32(th.edge), K = HD;
  const t = {}; { const [c, g] = mkCanvas(18, 14); for (let k = 0; k < 3; k++) { const x = 1 + k * 5.4, q = { jujuba: '#ff5a8c', cristal: '#b478ff', magma: '#ff9a30' }[key] || '#c0cce4'; fp(g, [[x, 14], [x + 2.6, 1 + (k & 1) * 2], [x + 5.4, 14]], gr(g, x, 0, x + 5.4, 0, lit(q, 1.4), q, drk(q, 1.3))); ln(g, x + 2.4, 3 + (k & 1) * 2, x + 1.2, 12, 'rgba(255,255,255,.7)'); } t.spike = c; }
  // pinta uma coluna de chão (X, Y em pontos): surf = altura da superfície (null = terra por dentro)
  const colr = (o, X, Y, wx, wy, dy) => { let v = 0; if (dy >= -8 && dy < 12) v = ca.d[Math.floor((dy + 8) * K) * ca.W + (wx % ca.W)]; if (!v && dy >= 0) v = so.d[(wy % so.H + so.H) % so.H * so.W + wx % so.W]; if (v) { const i = o.ri(X, Y); if (i >= 0) o.d[i] = v; } };
  t.get = (tp, up, x, y) => {
    const k = tp * 1000 + (SLOPE[up] ? up : up ? 1 : 0) * 50 + (x & 3) * 4 + (y & 3); if (memo[k]) return memo[k]; const o = new PX(16, 24);
    for (let X = 0; X < 16 * K; X++) { const fx = (X + .5) / K, s = SLOPE[tp] ? 16 - slopeH(tp, fx) : SLOPE[up] ? -slopeH(up, fx) : up ? null : 0; for (let Y = SLOPE[up] || up ? 0 : -8 * K; Y < 16 * K; Y++) colr(o, X, Y + 8 * K, (x & 3) * 16 * K + X, (y & 3) * 16 * K + Y, s === null ? 99 : Y / K - s); }
    return memo[k] = o.canvas();
  };
  // ilha flutuante: pedaço de chão com a parte de baixo arredondada
  t.isle = n => {
    const k = 'i' + n; if (memo[k]) return memo[k]; const w = n * 16, o = new PX(w + 4, 44);
    for (let X = 0; X < w * K; X++) { const x = X / K, e = Math.min(x, w - x), bot = 16 + Math.sqrt(Math.max(0, 1 - ((x - w / 2) / (w / 2)) ** 2)) * Math.min(12, 4 + n * 2) + (vn(x / 5, 0, 99, n) - .5) * 5 - Math.max(0, 3 - e) * 2; for (let Y = -8 * K; Y < bot * K; Y++) { if (Y < 0 && e < 2) continue; const i = o.ri(X + 2 * K, Y + 9 * K); colr(o, X + 2 * K, Y + 9 * K, X, Y + 64 * K, Y / K); if (Y > (bot - 4) * K && Y > 11 * K) o.d[i] = u32(mix('#' + [0, 8, 16].map(s => (o.d[i] >> s & 255).toString(16).padStart(2, '0')).join(''), '#140a24', .2 + (Y / K - bot + 4) * .13)); } }
    return memo[k] = o.outline().canvas();
  };
  t.deck = n => memo['d' + n] || (memo['d' + n] = deck(key, th, n));
  t.post = post(key); t.loop = loopArt(so, ca, th); t.props = props(key); t.edge = E;
  return t;
}
// ---------- LOOP: anel da pista; o herói corre por dentro ----------
const LOOP_R = 88;
function loopArt(so, ca, th) {
  const S_ = 216, c = S_ / 2, p = new PX(S_, S_), K = HD;
  for (let Y = 0; Y < p.H; Y++) for (let X = 0; X < p.W; X++) { const dx = (X + .5) / K - c, dy = (Y + .5) / K - c, d = Math.hypot(dx, dy) - LOOP_R; if (d < -8 || d > 17) continue; const u = Math.floor((Math.atan2(dy, dx) + Math.PI) / TW * 512 * K), i = p.ri(X, Y); let v = d < 12 ? ca.d[Math.floor((d + 8) * K) * ca.W + u % ca.W] : 0; if (!v && d >= 0) v = so.d[Math.floor(d * K) % so.H * so.W + u % so.W]; if (v && d > 13) v = u32(mix('#' + [0, 8, 16].map(s => (v >> s & 255).toString(16).padStart(2, '0')).join(''), '#140a24', (d - 13) * .16)); if (v) p.d[i] = v; }
  p.outline();
  const all = p.canvas(), half = l => { const [o, g] = mkCanvas(S_, S_); g.drawImage(all, l ? 0 : c, 0, c, S_, l ? 0 : c, 0, c, S_); return o; };
  return { all, left: half(true), right: half(false), c };
}
// ---------- MOLA E PLACA DE IMPULSO ----------
const springArt = [18, 34].map(h => { const [c, g] = mkCanvas(22, h), t = h - 5, n = 4; fr(g, 2, t, 18, 4.6, gr(g, 0, t, 0, h, '#8c9ac0', '#3c4668')); for (let k = 0; k < n; k++) { const y = 7 + (t - 7) * k / n, q = (t - 7) / n; curva(g, [[6, y], [16, y + q * .4], [6, y + q]], '#4c5878', 1.6); curva(g, [[6, y], [16, y + q * .4], [6, y + q]], '#e4ecff', .8); } fr(g, 1, 3, 20, 4, gr(g, 0, 3, 0, 7, '#ff8a90', '#f03850', '#a8182c')); fr(g, 8, 4, 6, 1.8, '#ffe060', 0); return c; });
const boostArt = [0, 1, 2].map(f => { const [c, g] = mkCanvas(34, 10); fp(g, [[1, 9], [4, 3], [30, 3], [33, 9]], gr(g, 0, 3, 0, 9, '#6c7cb8', '#28305a')); for (let k = 0; k < 3; k++) curva(g, [[6 + k * 8.4, 4], [10 + k * 8.4, 6], [6 + k * 8.4, 8]], k === f ? '#ffffff' : '#ff9c30', 1.2); return c; });

// ---------- céu e nuvens ----------
function skyTile(cols) { const [c, g] = mkCanvas(4, H); g.fillStyle = gr(g, 0, 0, 0, 200, ...cols); g.fillRect(0, 0, 4, H); return c; }
function clouds(c, seed, n = 7, y0 = 26, sc = 1) { const p = new PX(512, 224, true), r = mulberry(seed), rp = [mix(c, '#6a5ab0', .45), mix(c, '#8a7ad0', .22), c, lit(c, .6), '#ffffff']; for (let i = 0; i < n; i++) { const x = i * 512 / n + r() * 30, y = y0 + r() * 56, m = 4 + Math.floor(r() * 4), l = []; for (let k = 0; k < m; k++) l.push([x + (k - m / 2) * 10 * sc, y - Math.sin((k + .5) / m * 3.14) * 9 * sc, (7 + r() * 6) * sc, (6 + r() * 4) * sc]); const q = new PX(512, 224, true); q.puff(l, rp); q.each(x - m * 7 * sc, y + 2 * sc, x + m * 6 * sc, y + 4 * sc, (X, Y) => q.has(X, Y) ? rp[1] : 0); q.rect(x - m * 9 * sc, y + 5 * sc, m * 20 * sc, 24 * sc, null); p.put(q, 0, 0); } return p; }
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
  const im = NEBS[c] || (NEBS[c] = (() => { const p = new PX(512, 224, true), r = [drk(c, 2.6), drk(c, 1.9), drk(c, 1.2), c]; p.each(0, 0, 511, 223, (x, y) => { const n = vn(x / 64, y / 64, 8, c.charCodeAt(3)) * .55 + vn(x / 32, y / 32, 16, 5) * .3 + vn(x / 12.8, y / 12.8, 40, 9) * .15, v = (n - .47) * 3.4; if (v < .12) return 0; return dith(r, v * .8); }); return p.canvas(); })());
  for (let x = -(((Math.round(off) % 512) + 512) % 512); x < W; x += 512) g.drawImage(im, x, 0);
}
const skyClouds = () => CLD || (CLD = clouds('#f4faff', 21, 6, 20, 1.3).canvas());
