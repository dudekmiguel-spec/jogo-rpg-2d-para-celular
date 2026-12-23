'use strict';
// ===== GENTE: todos os humanos são montados por um esqueleto (juntas com ângulo) e pintados com traço fino de 1 pixel =====
// A mesma pessoa sai pequena (fases) ou grande (batalha de ritmo): muda só a escala, então o detalhe acompanha.
const KID_W = 72, KID_H = 78, KID_FOOT = 72; // o pé encosta no y 72 do quadro; o meio do corpo fica em KID_W / 2
const D2R = Math.PI / 180, hexN = c => parseInt(c.slice(1), 16);
const shadeM = new Map(), tone3 = c => { let t = shadeM.get(c); if (!t) shadeM.set(c, t = [hexN(c), hexN(drk(c, .95)), hexN(lit(c, .95)), hexN(drk(c, 2.1))]); return t; };
const skinM = new Map(), toneSkin = c => { let t = skinM.get(c); if (!t) skinM.set(c, t = [hexN(c), hexN(skd(c, 1.25)), hexN(lit(c, .55)), hexN(skd(c, 3.6))]); return t; };
// ---- tela de pixels com transformações (giro da cabeça, do tronco, dos braços...) ----
function Tela(w, h, k = HD) { this.k = k; this.w = Math.round(w * k); this.h = Math.round(h * k); this.p = new Int32Array(this.w * this.h).fill(-1); this.m = [k, 0, 0, k, 0, 0]; this.st = []; }
Tela.prototype = {
  push() { this.st.push(this.m); }, pop() { this.m = this.st.pop(); },
  mul(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; },
  mv(x, y) { this.mul(1, 0, 0, 1, x, y); }, rot(d) { const c = Math.cos(d * D2R), s = Math.sin(d * D2R); this.mul(c, -s, s, c, 0, 0); }, // positivo = pra frente (direita)
  sc(x, y = x) { this.mul(x, 0, 0, y, 0, 0); },
  at(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },
  // pinta uma forma: cor, sombra embaixo-direita, luz em cima-esquerda e traço fino onde ela passa na frente de outra peça
  f(s, t, o = {}) {
    const [a, b, c, d, e, f] = this.m, det = a * d - b * c, ia = d / det, ib = -b / det, ic = -c / det, id = a / det, k = Math.sqrt(Math.abs(det)), P = this.p, W = this.w;
    const cs = [[s.b[0], s.b[1]], [s.b[2], s.b[1]], [s.b[0], s.b[3]], [s.b[2], s.b[3]]].map(q => this.at(q[0], q[1])), x0 = Math.max(0, Math.floor(Math.min(...cs.map(q => q[0]))) - 1), x1 = Math.min(W - 1, Math.ceil(Math.max(...cs.map(q => q[0]))) + 1), y0 = Math.max(0, Math.floor(Math.min(...cs.map(q => q[1]))) - 1), y1 = Math.min(this.h - 1, Math.ceil(Math.max(...cs.map(q => q[1]))) + 1);
    if (x1 < x0 || y1 < y0) return; const bw = x1 - x0 + 3, bh = y1 - y0 + 3, In = new Uint8Array(bw * bh);
    if (s.pts) { // polígono: acha os cruzamentos de cada linha e preenche de uma vez
      const q = s.pts, n = q.length, X = new Float64Array(n), Y = new Float64Array(n); for (let i = 0; i < n; i++) { X[i] = a * q[i][0] + c * q[i][1] + e; Y[i] = b * q[i][0] + d * q[i][1] + f; }
      for (let y = y0; y <= y1; y++) { const cy = y + .5, cr = []; for (let i = 0, j = n - 1; i < n; j = i++) if ((Y[i] > cy) !== (Y[j] > cy)) cr.push(X[i] + (cy - Y[i]) * (X[j] - X[i]) / (Y[j] - Y[i])); cr.sort((u, v) => u - v); for (let k_ = 0; k_ + 1 < cr.length; k_ += 2) { const A = Math.max(x0, Math.ceil(cr[k_] - .5)), B = Math.min(x1, Math.ceil(cr[k_ + 1] - .5) - 1), o_ = (y - y0 + 1) * bw - x0 + 1; for (let x = A; x <= B; x++) In[o_ + x] = 1; } }
    } else for (let y = y0; y <= y1; y++) { const py = y + .5 - f, o_ = (y - y0 + 1) * bw - x0 + 1; let u = ia * (x0 + .5 - e) + ic * py, v = ib * (x0 + .5 - e) + id * py; for (let x = x0; x <= x1; x++, u += ia, v += ib) if (s.t(u, v)) In[o_ + x] = 1; }
    const sh = o.sh === undefined ? Math.max(1, Math.round(1.25 * k)) : Math.round(o.sh * k), hl = o.hl === undefined ? Math.max(1, Math.round(.6 * k)) : Math.round(o.hl * k), I = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && In[(y - y0 + 1) * bw + x - x0 + 1];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y - y0 + 1) * bw + x - x0 + 1; if (!In[i]) continue;
      let v = t[0]; if (hl && !I(x - hl, y - hl)) v = t[2]; if (sh && (!I(x + sh, y + sh) || !I(x, y + sh))) v = t[1];
      if (!o.nl && ((!In[i + 1] && P[y * W + x + 1] >= 0 && x < W - 1) || (!In[i - 1] && x > 0 && P[y * W + x - 1] >= 0) || (!In[i - bw] && y > 0 && P[(y - 1) * W + x] >= 0) || (!In[i + bw] && y < this.h - 1 && P[(y + 1) * W + x] >= 0))) v = t[3];
      P[y * W + x] = v; }
  },
  // contorno de fora: tom bem escuro da cor vizinha (não preto puro), igual ao traço do cenário
  img(ol = 1) {
    const { w, h, p } = this, [c, g] = mkCanvas(w / this.k, h / this.k), d = g.createImageData(w, h), q = d.data, set = (i, v) => { q[i * 4] = v >> 16 & 255; q[i * 4 + 1] = v >> 8 & 255; q[i * 4 + 2] = v & 255; q[i * 4 + 3] = 255; };
    for (let i = 0; i < p.length; i++) { if (p[i] >= 0) { set(i, p[i]); continue; } if (!ol) continue; const x = i % w, y = (i / w) | 0; let n = -1; if (x && p[i - 1] >= 0) n = p[i - 1]; else if (x < w - 1 && p[i + 1] >= 0) n = p[i + 1]; else if (y < h - 1 && p[i + w] >= 0) n = p[i + w]; else if (y && p[i - w] >= 0) n = p[i - w]; if (n >= 0) set(i, ((n >> 16 & 255) * .22 + 18) << 16 | ((n >> 8 & 255) * .16 + 8) << 8 | ((n & 255) * .22 + 30)); }
    g.putImageData(d, 0, 0); return c;
  }
};
// ---- formas (coordenadas locais) ----
const gE = (x, y, rx, ry) => ({ b: [x - rx, y - ry, x + rx, y + ry], t: (a, b) => ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1 });
const gC = (x0, y0, r0, x1, y1, r1 = r0) => { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, R_ = Math.max(r0, r1); return { b: [Math.min(x0, x1) - R_, Math.min(y0, y1) - R_, Math.max(x0, x1) + R_, Math.max(y0, y1) + R_], t: (a, b) => { const k = clamp(((a - x0) * dx + (b - y0) * dy) / l, 0, 1), r = r0 + (r1 - r0) * k; return (a - x0 - k * dx) ** 2 + (b - y0 - k * dy) ** 2 <= r * r; } }; };
const gP = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { pts, b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], t: (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; } }; };
// curva fechada e macia passando pelos pontos
const gB = pts => { const o = [], n = pts.length; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n]; for (let k = 0; k < 6; k++) { const t = k / 6, u = t * t, v = u * t; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v))); } } return gP(o); };
const gU = (...s) => ({ b: [Math.min(...s.map(q => q.b[0])), Math.min(...s.map(q => q.b[1])), Math.max(...s.map(q => q.b[2])), Math.max(...s.map(q => q.b[3]))], t: (x, y) => s.some(q => q.t(x, y)) });
const gI = (a, b) => ({ b: a.b, t: (x, y) => a.t(x, y) && b.t(x, y) }), gD = (a, b) => ({ b: a.b, t: (x, y) => a.t(x, y) && !b.t(x, y) });
const gR = (x, y, w, h) => ({ b: [x, y, x + w, y + h], t: (a, b) => a >= x && a < x + w && b >= y && b < y + h });
// mecha de cabelo: base larga, ponta fina e curvada; w = vento (empurra a ponta)
const lock = (bx_, by, tx, ty, w, cv = 0, wx = 0, wy = 0) => { tx += wx; ty += wy; const dx = tx - bx_, dy = ty - by, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = bx_ + dx * .55 + nx * cv, my = by + dy * .55 + ny * cv; return gP([[bx_ + nx * w, by + ny * w], [mx + nx * w * .68, my + ny * w * .68], [bx_ + dx * .82 + nx * (w * .3 + cv * .6), by + dy * .82 + ny * (w * .3 + cv * .6)], [tx, ty], [bx_ + dx * .8 - nx * (w * .3 - cv * .6), by + dy * .8 - ny * (w * .3 - cv * .6)], [mx - nx * w * .68, my - ny * w * .68], [bx_ - nx * w, by - ny * w]]); };

// ---- poses: ângulos em graus a partir de "pendurado pra baixo"; positivo = pra frente ----
// af/ab braço perto/longe [ombro, cotovelo], lf/lb perna perto/longe [coxa, joelho, pé], lean tronco, hd cabeça, y sobe/desce, w vento no cabelo
const POSE0 = { est: 1, af: [-6, 14], ab: [10, 14], lf: [-3, 2, 0], lb: [5, 3, 0], lean: 0, hd: 0, x: 0, y: 0, w: 0, sq: 0, tw: 0, eye: 'n', mouth: 'n', hand: 0, handb: 0, air: 0, mic: 0, tool: null, look: 0 };
const pose = (...o) => Object.assign({}, POSE0, ...o);
const mixN = (a, b, k) => a + (b - a) * k;
function mixP(a, b, k) { const o = {}; for (const q in a) { const x = a[q], y = b[q]; o[q] = Array.isArray(x) ? x.map((v, i) => mixN(v, y[i], k)) : typeof x === 'number' && typeof y === 'number' ? mixN(x, y, k) : k < .5 ? x : y; } return o; }
// passa por várias poses-chave e devolve n quadros no caminho (com aceleração suave em cada trecho)
function tween(keys, n, loop = false) { const o = [], m = keys.length - (loop ? 0 : 1); for (let i = 0; i < n; i++) { const t = (loop ? i / n : (i + 1) / n) * m, j = Math.min(Math.floor(t), m - 1), k = t - j; o.push(mixP(keys[j % keys.length], keys[(j + 1) % keys.length], k * k * (3 - 2 * k))); } return o; }

// ---- cabelo de cada um (coordenadas da cabeça; centro em 0,0 e raio 8). back = atrás da cabeça, top = na frente ----
const CAB = {
  teo: { back: (t, c, w) => { for (const [a, b, x, y, q, v] of [[-4, 3, -12.5, 7.5, 3, 1], [-5, 0, -14.5, 2.5, 3.4, 1], [-4, -4, -13.5, -4.5, 3.6, 1.2]]) t.f(lock(a, b, x, y, q, v, w * -1.2, w * -.8), c); },
    top: (t, c, w) => { t.f(gB([[-7.8, 1.5], [-8.2, -4], [-4.5, -9], [1.5, -9.9], [6.6, -7.6], [7.6, -3.6], [5.6, -4.4], [2, -4], [-1.2, -2.6], [-2.6, .4], [-3.6, 3.4], [-6, 4]]), c); for (const [a, b, x, y, q, v] of [[-4, -6.4, -10.5, -11, 3, 1.4], [-1, -8, -5, -14.5, 3, 1.4], [2.4, -8, 1.6, -13.6, 2.7, 1], [-1.4, -4.6, .4, .4, 2, -.8], [1.8, -5.6, 4, -.8, 2.1, -.7], [5, -6.2, 8.4, -2, 2, -.8]]) t.f(lock(a, b, x, y, q, v, b < -6 ? w * -1.6 : w * -.4, b < -6 ? w * .8 : 0), c); } },
  super: { back: (t, c, w, k) => { for (const [a, b, x, y, q, v] of [[-4, 3, -13, 6, 3, 1.8], [-5, 1, -16.5, .5, 3.4, 2.2], [-5, -2, -18, -6.5, 3.8, 2.6]]) t.f(lock(a, b, x + k, y - k, q, v, w * -1.4, w * 2), c); },
    top: (t, c, w, k) => { for (const [a, b, x, y, q, v] of [[-4, -4, -15, -13, 3.8, 2.8], [-1.6, -6, -9.6, -18, 3.8, 2.6], [1.6, -6.4, -2.4, -19.6, 3.4, 2]]) t.f(lock(a, b, x - k, y - k * 1.5, q, v, w * -3, w * 3), c); t.f(gB([[-7.8, 1.5], [-8.2, -4], [-4.5, -8.8], [1.5, -9.6], [6.6, -7.6], [7.6, -4], [5.6, -4.8], [2, -4.4], [-1.2, -2.8], [-2.6, .4], [-3.6, 3.4], [-6, 4]]), c, { nl: 1 }); t.f(lock(4, -7, 6.4, -13.6 - k, 2.2, 1.4), c); for (const [a, b, x, y, q, v] of [[-1.4, -4.6, -.6, 1.4, 2.1, -.9], [2, -5.6, 3.6, -1.4, 1.7, -.6], [5, -6.2, 9, -3, 2, -1]]) t.f(lock(a, b, x, y - k * .4, q, v), c); } },
  lia: { back: (t, c, w) => { t.f(lock(-6, -5, -15.5, 5.5, 3.8, 3, w * -2, w * -3), c); t.f(lock(-6, -5, -12.5, 8, 3, 2.4, w * -2, w * -3), c); t.f(gB([[-7.6, -4], [-8, 3], [-6, 8.4], [-2.4, 7.6], [-1, 0], [-2, -6]]), c); },
    top: (t, c, w) => { t.f(gB([[-7.9, 1], [-8.2, -4], [-4.5, -8.9], [1.5, -9.7], [6.8, -7.4], [8, -2], [7.4, 1], [6.4, -3], [3, -3.4], [.2, -2.6], [-2, .2], [-2.4, 5.6], [-4.8, 7], [-6.6, 5]]), c); t.f(lock(1, -7, 3.8, -.8, 2.4, -1.2), c); t.f(lock(-1.4, -6, -1.6, 2, 2.2, -1), c); const p = tone3('#ff4a98'); t.f(gB([[-6.6, -7], [-11, -10.6], [-11.6, -5.4]]), p); t.f(gB([[-6, -7.4], [-3.4, -12], [-1.6, -8.4]]), p); t.f(gE(-6, -7, 1.7, 1.7), tone3('#ff86bc')); } },
  mae: { back: (t, c, w) => { t.f(gB([[-7.6, -4], [-9.4, 4], [-10 - w, 13], [-6.4 - w, 17.4], [-1.4, 14], [0, 4], [-2, -6]]), c); t.f(lock(-6, 6, -10.5, 18, 2.6, 1.4, w * -1.5, 0), c); },
    top: (t, c, w) => { t.f(gB([[-7.9, 2], [-8.3, -4], [-4.5, -9.2], [1.5, -10.2], [6.8, -7.8], [8.2, -2.4], [7.6, 1.6], [6.4, -2.4], [4, -5.4], [.6, -4], [-1.8, -.6], [-2.6, 5], [-3.6, 9], [-6.4, 8]]), c); t.f(lock(2.6, -8, -2.4, 3, 2.8, 2), c); t.f(lock(3.6, -8, 8, .6, 1.8, -1.6), c); t.f(gE(-2.6, 4.6, .9, .9), tone3('#ffe070')); } },
  zeca: { back: (t, c) => { t.f(gB([[-7.4, -4], [-8, 1], [-6.6, 5], [-3, 4], [-2, -5]]), c); },
    top: (t, c) => { t.f(gB([[-7.8, -2], [-7.6, 2], [-5.6, 4.8], [-3.8, 3.6], [-2.8, .4], [0, -2.6], [6, -3.2], [6, -5]]), c); const b = tone3('#ff8c1e'), b2 = tone3('#e02828'); t.f(gB([[-8.6, -2.4], [-8.2, -7], [-3.4, -11], [2.6, -10.8], [7, -7.4], [7.6, -3.4], [2, -4.4], [-4, -3.4]]), b); t.f(gB([[3, -4.6], [8, -5.4], [13.4, -3.6], [13.6, -2.2], [8, -2.8], [3.4, -3]]), b2); t.f(gE(-.6, -10.8, 1.2, .8), b2); t.f(gE(2.6, -7.2, 1.8, 1.9), tone3('#ffffff'), { sh: .5 }); } },
  brasa: { back: (t, c, w, k) => { for (const [a, b, x, y, q, v] of [[-4, 2, -11, 6, 3, 1.6], [-5, -2, -14, -3, 3.4, 1.8]]) t.f(lock(a, b, x - k, y, q, v), c); },
    top: (t, c, w, k) => { for (const [a, b, x, y, q, v] of [[-4, -5, -11, -12.5, 3.4, 1.8], [3, -6, 7.6, -14.5, 3, -1.4], [-.5, -6, -2.8, -17, 3.8, 1.2]]) t.f(lock(a, b, x, y - k, q, v), c); const y = tone3('#ffb020'); t.f(lock(-1, -6, -2.6, -13.4 - k, 1.7, .8), y, { nl: 1 }); t.f(lock(-4.4, -5, -8.6, -9.8, 1.4, .8), y, { nl: 1 }); t.f(lock(3, -6, 5.6, -11.4 - k, 1.4, -.8), y, { nl: 1 }); t.f(gB([[-7.8, 1.5], [-8.2, -4], [-4.5, -8.4], [1.5, -9], [6.6, -7.4], [7.6, -4], [4, -4.6], [0, -3.4], [-2.6, .4], [-3.6, 3.4], [-6, 4]]), c, { nl: 1 }); t.f(lock(1, -5.6, 3.6, -.4, 2.2, -.9), c); t.f(lock(5, -6.4, 9, -2.6, 1.8, -.9), c); } },
  lumi: { back: (t, c, w) => { t.f(lock(-5, 0, -13, 13, 3.8, 3, w * -2, 0), c); t.f(lock(-4, 2, -8, 16, 3.2, 2, w * -2, 0), c); },
    top: (t, c, w) => { t.f(gB([[-7.9, 2], [-8.3, -4], [-4.5, -9.2], [1.5, -10], [6.8, -7.8], [8.2, -2.4], [7.2, 0], [4, -2.6], [-.6, -2.4], [-2, 0], [-2.6, 6], [-4.6, 9], [-6.6, 6]]), c); t.f(lock(-1, -7, -7.5, -15, 2.4, 1.4), c); t.f(lock(3, -8, 6.5, -14.5, 2, -1), c); t.f(lock(.6, -6.6, 1.4, 1, 2.3, -.8), c); t.f(lock(4, -7, 6, -.6, 2, -.6), c); const y = tone3('#ffe860'); t.f(gP([[-4, -8.4], [-3, -6.2], [-.8, -6], [-2.6, -4.4], [-2, -2.2], [-4, -3.4], [-6, -2.2], [-5.4, -4.4], [-7.2, -6], [-5, -6.2]]), y); } },
};

// moradores: corte curto, coque e capacete de obra
CAB.curto = { back: (t, c) => t.f(gB([[-7.4, -4], [-8, 1], [-6.6, 5], [-3, 4], [-2, -5]]), c), top: (t, c, w) => { t.f(gB([[-7.8, 1.5], [-8.2, -4], [-4.5, -9], [1.5, -10], [6.8, -8], [7.8, -3.4], [4, -5], [0, -4.4], [-3, -2.2], [-3.4, 1.6], [-5.6, 3.6]]), c); t.f(lock(-1, -7.4, 5.6, -11.4, 2.2, -1, w * -.4, 0), c); } };
CAB.coque = { back: (t, c) => { t.f(gE(-7.6, -7.6, 3.8, 3.6), c); t.f(gB([[-7.4, -4], [-8, 2], [-6, 6.4], [-2.6, 5], [-2, -5]]), c); }, top: (t, c) => { t.f(gB([[-7.9, 1], [-8.2, -4], [-4.5, -9], [1.5, -9.8], [6.8, -7.6], [8, -2], [5.6, -4.6], [1.6, -5], [-2, -1.4], [-3, 3], [-5.4, 4.4]]), c); t.f(gE(-5.8, -6, 1, 1), tone3('#ff6a90')); } };
CAB.obra = { back: CAB.curto.back, top: (t, c) => { t.f(gB([[-7.8, -2], [-7.6, 2], [-5.6, 4.4], [-3.6, 2.6], [-2.6, -2.6]]), c); const y = tone3('#ffd030'); t.f(gB([[-8.8, -2.6], [-8.4, -7.4], [-3.6, -11.8], [2.8, -11.6], [7.2, -8], [7.8, -3.6], [0, -3.8]]), y); t.f(gC(-8.4, -3, .9, 11, -3.6, .9), y); t.f(gC(-1.4, -11.4, 1, 1, -4.6, .8), tone3('#fff0a0'), { nl: 1 }); } };
// ---- quem é quem ----
const TEO_ = { cab: 'teo', hair: '#8a4a22', skin: '#ffc890', eye: '#2a6cff', top: '#ee3040', top2: '#fff4e4', star: '#ffd83a', sleeve: .62, bot: 'shorts', legs: '#3458c8', shoe: '#e8303c', sole: '#f4f4ff', sock: '#ffffff', glove: '#4a3a34', belt: '#6a3c20' };
const GENTE = {
  teo: TEO_, super: { ...TEO_, cab: 'super', hair: '#ffd21e', eye: '#10c8a8', brow: '#d89a10', top: '#ff5038', legs: '#4a78f0' },
  dark: { ...TEO_, cab: 'super', hair: '#4a2478', skin: '#b4a8d8', eye: '#ff2040', brow: '#2a1050', top: '#2e2640', top2: '#ff2848', star: '#ff2848', legs: '#1e1a30', shoe: '#ff2848', sock: '#3a3050', glove: '#1a1428', belt: '#ff2848', evil: 1 },
  lia: { cab: 'lia', hair: '#f4b838', skin: '#ffd0a0', eye: '#2a86ff', brow: '#c07818', top: '#ff5aa4', top2: '#ffffff', sleeve: .45, bot: 'dress', len: 7, hem: '#ffffff', shoe: '#e83c84', sole: '#ffffff', sock: '#ffffff', k: .86, girl: 1 },
  mae: { cab: 'mae', hair: '#b84420', skin: '#ffc890', eye: '#1fa060', brow: '#8a2c10', top: '#19b090', top2: '#ffe9b0', sleeve: .7, bot: 'dress', len: 11, hem: '#ffe9b0', shoe: '#7a2a9a', sole: '#4a1666', k: 1.12, girl: 1, lips: '#e05068', belt: '#ffd070', slim: 1 },
  zeca: { cab: 'zeca', hair: '#2a1a14', skin: '#a8663c', eye: '#5a3010', brow: '#1a0e08', top: '#1fae5c', top2: '#ffe040', sleeve: 1, bot: 'pants', legs: '#3c4468', shoe: '#ffffff', sole: '#ff8c1e', chain: '#ffd23a', big: 1 },
  brasa: { cab: 'brasa', hair: '#ff4a14', skin: '#ffd0a8', eye: '#ff7a10', brow: '#a02008', top: '#2e2634', top2: '#ff6a20', sleeve: 1, bot: 'pants', legs: '#3a2030', shoe: '#1e1824', sole: '#c83018', spikes: 1, glove: '#ff6a20', jacket: 1 },
  lumi: { cab: 'lumi', hair: '#3fe0f0', skin: '#f4dcff', eye: '#9a3cf4', brow: '#1a90b0', top: '#8a3cf0', top2: '#8ff8ff', sleeve: .5, bot: 'dress', len: 5.5, hem: '#8ff8ff', legs: '#5a28b0', shoe: '#3fe0f0', sole: '#ffffff', glove: '#8ff8ff', girl: 1, lips: '#ff60b0', tights: 1 },
  // moradores
  vizinha: { cab: 'coque', hair: '#8a5a9a', skin: '#e8b088', eye: '#5a3a20', brow: '#5a3a68', top: '#f0a040', top2: '#fff4e0', sleeve: .6, bot: 'dress', len: 10, hem: '#fff4e0', shoe: '#a04050', sole: '#6a2030', k: 1.06, girl: 1, lips: '#d05060', belt: '#d05060', slim: 1 },
  moco: { cab: 'curto', hair: '#3a2a20', skin: '#b87a50', eye: '#4a2a10', brow: '#241810', top: '#4a90c8', top2: '#ffffff', sleeve: .5, bot: 'pants', legs: '#5a5a70', shoe: '#e8e8f0', sole: '#8a8a9a', k: 1.1 },
  garoto: { cab: 'curto', hair: '#e0a040', skin: '#ffd8b0', eye: '#2a8a50', brow: '#a06a20', top: '#60b850', top2: '#ffffff', sleeve: .5, bot: 'shorts', legs: '#a06a40', shoe: '#3a60c0', sole: '#ffffff', sock: '#ffffff', k: .86 },
  obreiro: { cab: 'obra', hair: '#4a3020', skin: '#d09468', eye: '#3a2a20', brow: '#33201a', top: '#ff8030', top2: '#e8ff60', sleeve: .6, bot: 'pants', legs: '#3a4a70', shoe: '#6a4a30', sole: '#3a2a20', glove: '#e8c060', k: 1.1, big: 1 },
  obreira: { cab: 'obra', hair: '#a03c28', skin: '#f0c09a', eye: '#2a7a60', brow: '#6a2414', top: '#ff8030', top2: '#e8ff60', sleeve: .6, bot: 'pants', legs: '#5a4a78', shoe: '#6a4a30', sole: '#3a2a20', glove: '#e8c060', k: 1.02, girl: 1 },
};
const SNEAK = gB([[-2.7, 1.2], [-2.8, -1.4], [-1.2, -2.7], [1.2, -2.4], [3.2, -.9], [5.4, 0], [5.6, 1.4]]), SOLA = gB([[-3, .9], [5.7, .9], [5.8, 2.1], [-2.8, 2.2]]);
const LEG = [7.6, 7.4], ARM = [5.9, 5.6];
// posição do tornozelo com a perna dobrada (serve pra encostar o pé no chão sozinho)
const ankle = l => { const a = l[0] * D2R, b = (l[0] - l[1]) * D2R; return [Math.sin(a) * LEG[0] + Math.sin(b) * LEG[1], Math.cos(a) * LEG[0] + Math.cos(b) * LEG[1]]; };
function gente(id, p, S = 1, fr = 0, w = KID_W, h = KID_H, foot = KID_FOOT, ol = 1) { const t = new Tela(w, h); t.mv(w / 2, foot); t.sc(S); desenhaGente(t, id, p, S, fr); return t.img(ol); }
function desenhaGente(t, id, p, S = 1, fr = 0) { // t já posicionado no pé e na escala certa
  const L = GENTE[id], sk = toneSkin(L.skin), skb = toneSkin(skd(L.skin, .45)), hr = tone3(L.hair), hrb = tone3(drk(L.hair, .75)), top = tone3(L.top), topb = tone3(drk(L.top, .7)), k0 = (L.k || 1), wv = p.w;
  t.sc(k0 * (1 + p.sq * .5), k0 * (1 - p.sq)); const low = Math.max(ankle(p.lf)[1] + Math.abs(p.lf[2]) * .03, ankle(p.lb)[1] + Math.abs(p.lb[2]) * .03);
  if (p.spin) { t.mv(0, -22); t.rot(-p.spin); t.mv(0, 22); } if (p.bw) t.sc(p.bw, 1);
  t.mv(p.x, -(p.air ? LEG[0] + LEG[1] : low) - 2.1 - p.y);
  const perna = (l, hx, back) => {
    const pn = L.legs && L.bot !== 'dress' ? tone3(back ? drk(L.legs, .6) : L.legs) : L.tights ? tone3(back ? drk(L.legs, .6) : L.legs) : back ? skb : sk, s = back ? skb : sk, sd = tone3(back ? drk(L.shoe, .55) : L.shoe); t.push(); t.mv(hx, 0); t.rot(l[0]);
    const pants = L.bot === 'pants' || L.tights; if (L.bot === 'shorts') { t.push(); t.mv(0, LEG[0]); t.rot(-l[1]); t.f(gC(0, 0, 1.9, 0, LEG[1] - .4, 1.5), s); t.f(gC(0, LEG[1] - 2.6, 1.75, 0, LEG[1] - .6, 1.7), tone3(back ? drk(L.sock, .5) : L.sock)); t.pop(); t.f(gC(0, .4, 2.9, 0, LEG[0] - .6, 2.7), pn); if (S > 1.4) t.f(gI(gC(0, .4, 2.9, 0, LEG[0] - .6, 2.7), gR(-4, LEG[0] + .6, 8, 1)), tone3(lit(L.legs, .6)), { nl: 1, sh: 0, hl: 0 }); }
    else { t.f(gC(0, .4, pants && !L.tights ? 2.8 : 2.3, 0, LEG[0], pants && !L.tights ? 2.4 : 1.9), pn); }
    t.mv(0, LEG[0]); t.rot(-l[1]); if (L.bot !== 'shorts') { t.f(gC(0, 0, pants && !L.tights ? 2.4 : 1.9, 0, LEG[1] - (pants && !L.tights ? .8 : .2), pants && !L.tights ? 2.6 : 1.4), pn, { nl: 1 }); if (L.sock) t.f(gC(0, LEG[1] - 2.2, 1.7, 0, LEG[1] - .6, 1.7), tone3(L.sock)); }
    t.mv(0, LEG[1]); t.rot(l[1] - l[0] + l[2]); t.f(SNEAK, sd, { sh: .8 }); t.f(SOLA, tone3(back ? drk(L.sole, .5) : L.sole), { sh: 0, hl: 0 }); if (!L.girl) t.f(gC(.8, -1.6, .5, 2.4, .2, .5), tone3(back ? drk(L.sole, .5) : L.sole), { nl: 1, sh: 0, hl: 0 }); t.pop();
  };
  const braco = (a, sx, sy, back, hand) => {
    const s = back ? skb : sk, c = back ? topb : top, gl = L.glove ? tone3(back ? drk(L.glove, .5) : L.glove) : s; t.push(); t.mv(sx, sy); t.rot(a[0]); if (!back) t.sc(1, p.est);
    const lg = L.big ? 2.7 : 2.3, sl = L.sleeve; if (sl < 1) t.f(gC(0, 0, 1.6, 0, ARM[0], 1.5), s); t.push(); t.mv(0, ARM[0]); t.rot(a[1]); t.f(gC(0, 0, 1.55, 0, ARM[1], 1.35), s, { nl: sl < 1 }); if (sl >= 1) { t.f(gC(0, 0, lg * .9, 0, ARM[1] - 1.2, lg * .95), c, { nl: 1 }); t.f(gC(-1, ARM[1] - .8, 1, 1, ARM[1] - .8, 1), tone3(back ? drk(L.top2, .6) : L.top2)); }
    if (L.glove) t.f(gC(0, ARM[1] - .5, 1.6, 0, ARM[1] + .6, 1.7), gl); t.mv(0, ARM[1] + 1.2);
    if (p.tool && !back) { t.push(); t.rot(p.toolA || 0); t.mv(0, 1); drawTool(t, p.tool); t.pop(); } if (p.mic && !back) { t.push(); t.rot(p.micA === undefined ? 90 : p.micA); t.f(gC(0, -3.4, .8, 0, 4.4, 1), tone3('#2c2c44'), { sh: .5 }); t.f(gE(0, 6, 2, 2.2), tone3('#8890ac'), { sh: .8 }); t.f(gR(-2, 4, 4, .9), tone3('#ffd040'), { nl: 1, sh: 0, hl: 0 }); t.pop(); }
    if (hand === 1) { for (const q of [-38, -12, 14]) { t.push(); t.rot(q); t.f(gC(0, 0, .75, 0, 3.1, .6), s, { sh: 0, hl: 0 }); t.pop(); } t.push(); t.rot(68); t.f(gC(0, 0, .7, 0, 2.4, .6), s, { sh: 0, hl: 0 }); t.pop(); t.f(gE(0, 0, 1.9, 1.8), s, { nl: 1 }); } else { t.f(gB([[-1.9, -1], [0, -1.7], [1.9, -.8], [1.8, 1.2], [0, 1.9], [-1.8, 1]]), s); if (S > 1.4) t.f(gC(.4, .3, .35, 1.5, .5, .35), toneSkin(skd(L.skin, 1.6)), { nl: 1, sh: 0, hl: 0 }); }
    t.pop(); t.f(gC(0, 0, lg, 0, ARM[0] * Math.min(1, sl), lg * .95), c, { nl: 0 }); if (sl < 1) { t.push(); t.mv(0, ARM[0] * sl); t.f(gI(gC(0, -1, lg, 0, .2, lg), gR(-4, .4, 8, 1.5)), tone3(back ? drk(L.top2, .6) : L.top2), { sh: 0, hl: 0 }); t.pop(); } if (L.spikes && !back) for (const q of [-1.6, .4]) t.f(gP([[-2, q - 1], [-4, q], [-2, q + 1]]), tone3('#d8dcec')); t.pop();
  };
  const tw = p.tw * .06, sx = 2.7 - tw * 20;
  // ordem: braço longe, perna longe, perna perto, tronco, cabeça, braço perto
  t.push(); t.rot(-p.lean); braco([p.ab[0] + p.lean, p.ab[1]], sx, -9.2, true, p.handb); t.pop();
  perna(p.lb, 1.5, true);
  perna(p.lf, -1.3, false);
  if (L.bot === 'dress') { const a = Math.sin(Math.max(p.lf[0], p.lb[0]) * D2R) * L.len, b = Math.sin(Math.min(p.lf[0], p.lb[0]) * D2R) * L.len, y = L.len, v = wv * -1.4; const skirt = gB([[-3.4, -2], [3.4, -2], [4.4 + Math.max(0, a) * .7, y * .5], [4.6 + Math.max(0, a), y], [0, y + .9], [-4.8 + Math.min(0, b) + v, y], [-4.4 + Math.min(0, b) * .7 + v * .4, y * .5]]); t.f(skirt, top); t.f(gI(skirt, gR(-20, y - 1.2, 40, 4)), tone3(L.hem), { nl: 1, sh: .5, hl: 0 }); for (const q of [-1.8, 1.4]) t.f(gC(q * .8, 0, .3, q * 1.4 + v * .3, y - 1.8, .35), [top[1], top[1], top[1], top[1]], { nl: 1, sh: 0, hl: 0 }); }
  t.push(); t.rot(-p.lean); const sl = L.slim ? .86 : L.big ? 1.12 : 1;
  const tor = gB([[-3.5 * sl, .8], [-3.5 * sl, -4], [-4.5 * sl, -9], [-2, -11.6], [2.4, -11.4], [4.7 * sl, -8.8], [3.8 * sl, -4], [3.5 * sl, .8]]); t.f(gC(.6, -10, 1.7, .8, -13.4, 1.8), skb);
  if (L.jacket) { t.f(tor, tone3('#e8e0e8')); t.f(gI(tor, gU(gR(-9, -14, 8.4, 20), gR(3, -14, 9, 20))), top); t.f(gC(-.6, -10.6, .5, -.6, .4, .5), tone3(L.top2), { sh: 0, hl: 0, nl: 1 }); t.f(gC(3.2, -10.6, .45, 3.2, .4, .45), tone3(L.top2), { sh: 0, hl: 0, nl: 1 }); t.f(gE(1.2, -5.6, 1.5, 2), tone3('#ff5a20'), { nl: 1 }); }
  else { t.f(tor, top); if (L.bot !== 'dress') t.f(gI(tor, gR(-8, -.8, 16, 3)), tone3(L.belt || L.legs), { sh: .6, hl: 0 }); if (L.belt && L.bot !== 'dress') t.f(gR(.4, -.8, 2, 1.6), tone3('#ffd040'), { sh: 0, nl: 1 }); if (L.belt && L.bot === 'dress') t.f(gI(tor, gR(-8, -3.2, 16, 1.6)), tone3(L.belt), { sh: 0, hl: 0 });
    t.f(gI(tor, gB([[-2.4, -12], [.8, -8.9], [4, -12]])), tone3(L.top2), { sh: .5 }); if (L.star) { const cx = 1, cy = -5.2, r = 2.5, q = []; for (let i = 0; i < 10; i++) { const a = i * 36 * D2R, z = i % 2 ? r * .46 : r; q.push([cx + Math.sin(a) * z, cy - Math.cos(a) * z]); } t.f(gP(q), tone3(L.star), { sh: .5, hl: 0 }); }
    if (L.chain) { t.f(gD(gE(.8, -8.6, 3.4, 3.4), gU(gE(.8, -9.2, 2.7, 2.9), gR(-6, -14, 14, 4.4))), tone3(L.chain), { sh: 0 }); t.f(gE(1.2, -4.6, 1.4, 1.5), tone3(L.chain)); t.f(gC(-3.6, -8, .4, -3.6, 0, .4), tone3(L.top2), { sh: 0, hl: 0, nl: 1 }); } }
  // cabeça
  t.mv(.7, -13.2); t.rot(-p.hd + p.lean * .55); t.mv(.7, -6.4); const hk = L.slim ? .94 : L.k < 1 ? 1.16 : 1.06; t.sc(hk);
  CAB[L.cab].back(t, hrb, wv, fr);
  t.f(gB([[-7.2, -1], [-6.4, -6], [-1, -8.2], [5, -6.9], [7.2, -2.2], [7.1, .3], [8.3, 1.9], [7, 3], [6.5, 5.2], [3.8, 7.5], [.4, 7.6], [-3.6, 5.8], [-6.4, 3]]), sk, { sh: 1.3, hl: 0 });
  t.f(gE(-2.6, 2, 1.7, 2.1), sk, { sh: .7 }); t.f(gE(-2.3, 2.3, .7, 1.1), [sk[1], sk[1], sk[1], sk[1]], { nl: 1, sh: 0, hl: 0 });
  rosto(t, L, p, S, sk); CAB[L.cab].top(t, hr, wv, fr); t.pop();
  t.push(); t.rot(-p.lean); braco([p.af[0] + p.lean, p.af[1]], -2.5 + tw * 10, -9.3, false, p.hand); t.pop();
}
function rosto(t, L, p, S, sk) {
  const flat = c => { const n = hexN(c); return [n, n, n, n]; }, N = { nl: 1, sh: 0, hl: 0 }, K = flat(L.dark || '#241230'), W_ = flat('#ffffff'), e = p.eye, br = flat(L.brow || drk(L.hair, 1.2)), lx = p.look * .7, big = S > 1.4;
  t.f(gE(2.6, 4.2, 1.5, .8), flat(L.skin === '#a8663c' ? '#c8744c' : L.evil ? '#a080d0' : '#ffa488'), N);
  if (e === 'n' || e === 'u' || e === 'o' || e === 'r') {
    const up = e === 'u' ? -1.2 : 0, ry = e === 'o' ? 3.2 : e === 'r' ? 1.9 : 2.7;
    for (const [x, rx] of [[2, 1.75], [5.9, 1.15]]) { const sh = gE(x, .5, rx, ry); t.f(gE(x - .1, .2, rx + .45, ry + .45), K, N); t.f(sh, W_, N); t.f(gI(sh, gE(x + .45 + lx, .9 + up, rx * .92, ry * .9)), flat(L.eye), N); t.f(gI(sh, gE(x + .5 + lx, .7 + up, rx * .42, ry * .5)), K, N); t.f(gE(x + .1 + lx, -.5 + up, big ? .5 : .6, big ? .7 : .6), W_, N); }
    if (L.girl) t.f(gC(.2, -1.4, .4, -1, -2.2, .3), K, N);
  } else if (e === 'c') { for (const x of [2, 5.9]) { t.f(gC(x - 1.4, 1, .45, x, -.2, .45), K, N); t.f(gC(x, -.2, .45, x + 1.3, 1, .45), K, N); } }
  else if (e === 'b') { for (const x of [2, 5.9]) t.f(gC(x - 1.4, .9, .45, x + 1.2, 1.1, .45), K, N); }
  else if (e === 'x') { for (const x of [2, 5.8]) { t.f(gC(x - 1.2, -.8, .45, x + 1, 1.4, .45), K, N); t.f(gC(x - 1.2, 1.4, .45, x + 1, -.8, .45), K, N); } }
  const f = p.brow === undefined ? (L.evil || e === 'r' ? 1 : 0) : p.brow; t.f(gC(.4, -3.3 - f * .4, .5, 3.4, -3.5 + f * 1.1, .5), br, N); t.f(gC(5.2, -3.4 + f * .9, .45, 7, -3.1 - f * .3, .4), br, N);
  const m = p.mouth, R1 = flat(L.lips || '#7a2030'), D = flat('#5a1428');
  if (m === 'n') t.f(gC(3.8, 5, .4, 5.6, 4.9, .4), R1, N); else if (m === 'g') { t.f(gB([[2.8, 4.3], [6.4, 4.1], [5.8, 6], [4, 6.2]]), D, N); t.f(gR(3.4, 4.3, 2.9, .9), W_, N); }
  else if (m === 'o') { t.f(gE(4.8, 5.2, 1.7, 1.5), D, N); t.f(gE(4.9, 6, 1.1, .7), flat('#ff7088'), N); } else if (m === 'O') { t.f(gE(4.8, 4.9, 2.1, 2.3), D, N); t.f(gE(4.8, 6.2, 1.4, .9), flat('#ff7088'), N); t.f(gR(3.6, 2.9, 2.4, .7), W_, N); } else if (m === 'e') { t.f(gB([[2.6, 4.2], [6.8, 4], [6.6, 5.6], [2.9, 5.8]]), W_, N); t.f(gC(2.8, 5, .25, 6.6, 4.8, .25), D, N); } else if (m === 's') t.f(gB([[3.4, 5.6], [4.6, 4.7], [5.8, 5.4]]), D, N);
}
// ferramentas na mão (e a chave de fenda que ele arremessa)
function drawTool(t, k) {
  if (k === 'fenda') { t.f(gC(0, 1.6, .75, 0, 10, .6), tone3('#c4cde0'), { sh: .5 }); t.f(gP([[-1.1, 9], [1.1, 9], [.8, 11.6], [-.8, 11.6]]), tone3('#eef2fc'), { sh: 0 }); t.f(gB([[-1.6, -3.4], [1.6, -3.4], [1.9, 0], [1.3, 2.2], [-1.3, 2.2], [-1.9, 0]]), tone3('#ff9020')); t.f(gR(-.4, -3, .8, 4.6), tone3('#ffd860'), { nl: 1, sh: 0, hl: 0 }); }
  else if (k === 'martelo') { t.f(gC(0, -3, .9, 0, 8, .9), tone3('#a86a34')); t.f(gR(-3.4, 7, 6.8, 3.6), tone3('#9aa6c0')); }
  else if (k === 'chave') { t.f(gC(0, -3, 1.1, 0, 7, 1.1), tone3('#aab6cc')); t.f(gD(gE(0, 9, 2.9, 2.9), gR(-1.1, 9, 2.2, 5)), tone3('#c8d2e4')); }
  else if (k === 'solda') { t.f(gC(0, -2, 1.3, 0, 4, 1.3), tone3('#4a5470')); t.f(gC(0, 4, .7, 2, 9, .6), tone3('#ffc040')); }
}

// ===== ANIMAÇÕES =====
// passada: [momento, coxa, joelho, pé]. Andar, correr e disparar são a mesma passada em intensidades diferentes, então uma vira a outra sem pulo.
const PASSO = [
  [[0, 24, 4, 14], [.12, 15, 16, 0], [.3, 0, 5, 0], [.5, -22, 10, -14], [.62, -14, 46, -40], [.76, 12, 56, -12], [.9, 27, 24, 10]],
  [[0, 34, 14, 10], [.13, 16, 36, 0], [.28, -8, 26, 0], [.42, -38, 16, -34], [.56, -34, 78, -70], [.7, 6, 112, -50], [.84, 48, 84, -10], [.94, 50, 34, 10]],
  [[0, 44, 22, 10], [.13, 18, 44, 0], [.26, -16, 28, -6], [.4, -54, 14, -44], [.54, -48, 88, -84], [.68, 8, 126, -50], [.82, 66, 94, -10], [.93, 64, 40, 12]]];
function naPassada(tb, f) { f = (f % 1 + 1) % 1; let j = tb.length - 1; while (tb[j][0] > f) j--; const a = tb[j], b = tb[(j + 1) % tb.length], k = (f - a[0]) / ((j + 1 < tb.length ? b[0] : 1) - a[0]), e = k * k * (3 - 2 * k); return [1, 2, 3].map(q => mixN(a[q], b[q], e)); }
function gait(f, b, o) { // b: 0 andar, 1 correr, 2 disparar
  const j = Math.min(1, Math.floor(b)), k = b - j, leg = q => { const A = naPassada(PASSO[j], q), B = naPassada(PASSO[j + 1], q); return A.map((v, i) => mixN(v, B[i], k)); }, c = Math.cos(f * 6.283), A = [30, 62, 78], E = [20, 84, 98], v = t => t[j] + (t[j + 1] - t[j]) * k;
  return pose({ lf: leg(f), lb: leg(f + .5), af: [-c * v(A) + v([0, -6, -10]), v(E) + c * -14], ab: [c * v(A) + v([4, 0, -4]), v(E) + c * 14], lean: v([2, 13, 25]), hd: v([0, -4, -12]), y: v([0, 2.2, 2.8]) * Math.max(0, Math.cos((f - .47) * 12.566)), w: v([.1, 1, 1.9]) + Math.sin(f * 12.566) * .3, tw: c * v([3, 6, 7]), mouth: b > 1.4 ? 'e' : 'n', brow: b > 1 ? 1 : 0 }, o);
}
const P_ = { // poses-chave
  idle: pose({ af: [-10, 24], ab: [16, 26], lf: [-7, 4, 0], lb: [9, 5, 0] }),
  prep: pose({ af: [-44, 50], ab: [-20, 40], lf: [16, 44, 0], lb: [30, 58, 0], lean: 16, hd: -4, sq: .03 }),
  empurra: pose({ af: [52, 70], ab: [-58, 60], lf: [-44, 12, -34], lb: [46, 66, 0], lean: 26, hd: -10, w: .6, brow: 1 }),
  freia: pose({ af: [64, 30], ab: [-66, 34], lf: [50, 8, 24], lb: [2, 62, -10], lean: -28, hd: 16, w: -1.6, mouth: 'e', eye: 'o', hand: 1, handb: 1 }),
  freia2: pose({ af: [84, 20], ab: [-46, 46], lf: [54, 14, 20], lb: [6, 74, -12], lean: -14, hd: 8, w: -1, mouth: 'e', eye: 'o', hand: 1, handb: 1 }),
  tomba: pose({ af: [30, 26], ab: [-50, 20], lf: [22, 26, 0], lb: [-14, 26, -20], lean: 16, hd: 4, w: .9, eye: 'c' }),
  volta: pose({ af: [-20, 30], ab: [22, 30], lf: [4, 8, 0], lb: [2, 10, 0], lean: -5, hd: -3, w: -.3 }),
  agacha: pose({ af: [-26, 52], ab: [34, 48], lf: [52, 104, 0], lb: [66, 112, 0], lean: 18, hd: -2, sq: .02 }),
  salta: pose({ air: 1, y: -2, af: [150, 14], ab: [-34, 30], lf: [-8, 6, -44], lb: [34, 62, -20], lean: 4, hd: -8, w: -1.2, mouth: 'g', hand: 1 }),
  sobe: pose({ air: 1, af: [118, 30], ab: [-52, 40], lf: [8, 34, -36], lb: [48, 84, -20], lean: 4, hd: -4, w: -1, mouth: 'g', hand: 1 }),
  topo: pose({ air: 1, af: [74, 44], ab: [-64, 34], lf: [36, 66, -20], lb: [52, 80, -20], lean: 8, hd: 0, w: .2 }),
  cai: pose({ air: 1, af: [128, -16], ab: [-112, 16], lf: [22, 40, -10], lb: [-18, 34, -30], lean: 6, hd: 6, w: 2, mouth: 'o', eye: 'o', hand: 1, handb: 1 }),
  bola: pose({ air: 1, y: -6, af: [70, 90], ab: [60, 96], lf: [98, 128, 0], lb: [84, 120, 0], lean: 44, hd: 26, eye: 'c' }),
  olha: pose({ af: [-16, 12], ab: [22, 12], lf: [-7, 2, 0], lb: [9, 3, 0], lean: -7, hd: -24, w: -.4, eye: 'u' }),
  dor: pose({ air: 1, y: -1, af: [112, 20], ab: [-86, 24], lf: [44, 30, 14], lb: [10, 60, -10], lean: -26, hd: -12, w: 1.6, eye: 'x', mouth: 'o', hand: 1, handb: 1 }),
  viva: pose({ air: 1, y: 5, af: [168, 10], ab: [-26, 96], lf: [-10, 24, -30], lb: [40, 84, -10], lean: -4, hd: -10, w: 1.4, eye: 'c', mouth: 'g' }),
  viva0: pose({ af: [-20, 96], ab: [20, 90], lf: [24, 54, 0], lb: [34, 66, 0], lean: 10, hd: 4, eye: 'c', mouth: 'g' }),
  // Supernova: corpo deitado no ar, punho na frente, pernas pra trás
  paira: pose({ air: 1, y: 3, af: [-26, 40], ab: [30, 34], lf: [4, 22, -34], lb: [26, 52, -34], lean: 2, brow: 1, w: .3 }),
  voa: pose({ air: 1, spin: 66, af: [132, 6], ab: [-14, 22], lf: [-8, 10, -60], lb: [4, 34, -60], lean: 2, hd: -44, w: 2, brow: 1 }),
  voaA: pose({ air: 1, spin: 22, af: [138, 4], ab: [-10, 16], lf: [-6, 8, -66], lb: [6, 40, -60], hd: -18, w: 1.8, brow: 1 }),
  voaB: pose({ air: 1, spin: 100, af: [130, 8], ab: [-20, 20], lf: [-10, 14, -60], lb: [6, 30, -60], hd: -46, w: 2, brow: 1 }),
  investe: pose({ air: 1, spin: 78, af: [136, 2], ab: [146, 6], lf: [-6, 4, -70], lb: [0, 8, -70], hd: -50, w: 2.6, brow: 1, mouth: 'e' }),
  breca: pose({ air: 1, spin: -24, af: [82, 24], ab: [-60, 40], lf: [58, 34, 20], lb: [24, 66, 0], hd: 12, w: -1.8, brow: 1, mouth: 'e', hand: 1, handb: 1 }),
  mira: pose({ air: 1, y: 2, af: [92, 0], ab: [-30, 66], lf: [-14, 14, -30], lb: [30, 56, -30], lean: 10, brow: 1, mouth: 'O', hand: 1, w: .8 }),
  mira2: pose({ air: 1, y: 2, af: [80, 34], ab: [-20, 70], lf: [-6, 20, -30], lb: [34, 60, -30], lean: -10, brow: 1, mouth: 'e', hand: 1, w: 1.4 }),
  junta: pose({ af: [-34, 74], ab: [40, 70], lf: [-18, 34, 0], lb: [40, 52, 0], lean: 14, hd: 14, w: -.6, eye: 'c', mouth: 'e', brow: 1 }),
  junta2: pose({ af: [-30, 88], ab: [44, 84], lf: [-22, 44, 0], lb: [46, 64, 0], lean: 22, hd: 20, w: -1.6, eye: 'c', mouth: 'e', brow: 1 }),
  explode: pose({ air: 1, y: 8, af: [118, -8], ab: [-118, 8], lf: [-22, 10, -40], lb: [34, 20, -40], lean: -10, hd: -22, w: -2.4, mouth: 'O', eye: 'r', brow: 1, hand: 1, handb: 1 }),
  arma: pose({ af: [-148, -40], ab: [70, 40], lf: [-16, 12, 0], lb: [30, 22, 0], lean: -14, hd: 6, tool: 'fenda', toolA: 150, brow: 1, mouth: 'e' }),
  solta: pose({ af: [112, 6], ab: [-40, 40], lf: [-34, 16, -26], lb: [40, 34, 0], lean: 22, hd: -6, hand: 1, w: .9, brow: 1, mouth: 'O' }),
  segue: pose({ af: [34, 30], ab: [-34, 46], lf: [-26, 14, -16], lb: [32, 30, 0], lean: 20, hd: -4, hand: 1, w: .5 }),
};
const comP = (a, o) => Object.assign({}, a, o), onda = (i, n, k = 1) => Math.sin(i / n * 6.283 * k);
const memoA = {}; const lazyA = (k, f) => memoA[k] || (memoA[k] = f());
// cada animação: [quantos quadros, i => pose]. As de "passagem" ligam uma ação na outra.
const AN = {
  parado: [16, i => comP(P_.idle, { sq: .012 + onda(i, 16) * .014, af: [-10 + onda(i, 16) * 3, 24], ab: [16 - onda(i, 16) * 3, 26], hd: onda(i, 16) * 1.2, eye: i === 12 || i === 13 ? 'b' : 'n' })],
  tedio: [28, i => lazyA('tedio', () => { const m = comP(P_.idle, { af: [44, 84], tool: 'fenda', toolA: 180, look: .6 }); return [...tween([P_.idle, comP(P_.idle, { af: [-30, 40], tool: 'fenda', toolA: 150 }), m], 7), ...Array.from({ length: 14 }, (_, k) => comP(m, { af: [44 + Math.max(0, onda(k, 14, 2)) * 26, 84], toolA: 180 + k / 14 * 720, mouth: 'g', hd: onda(k, 14, 2) * 3 })), ...tween([m, comP(P_.idle, { af: [-30, 40], tool: 'fenda', toolA: 150 }), P_.idle], 7)]; })[i]],
  // ---- passagens no chão ----
  sai: [16, i => lazyA('sai', () => tween([P_.idle, P_.prep, P_.empurra, gait(.06, .1)], 16))[i]],
  paraAnda: [14, i => lazyA('paraAnda', () => tween([gait(.1, 0), P_.volta, comP(P_.idle, { lean: 2, sq: .02 }), P_.idle], 14))[i]],
  paraCorre: [26, i => lazyA('paraCorre', () => [...tween([gait(.02, 1), P_.freia], 5), ...tween([P_.freia, P_.freia2, comP(P_.freia, { lean: -16 })], 7), ...tween([P_.freia, P_.tomba, P_.volta, P_.idle], 14)])[i]],
  derrapa: [12, i => lazyA('derrapa', () => [...tween([gait(.02, 1), P_.freia], 5), ...tween([P_.freia, P_.freia2, comP(P_.freia2, { lean: -9, w: -.7 })], 7)])[i]],
  vira: [16, i => lazyA('vira', () => { const a = comP(P_.freia2, { lean: 10 }), bw = [-1, -.97, -.9, -.8, -.66, .62, .72, .82, .9, .96]; return tween([a, comP(P_.agacha, { lean: 4 }), P_.empurra, gait(.06, .4)], 16).map((p, k) => comP(p, { bw: bw[k] || 1, eye: k < 8 ? 'n' : p.eye })); })[i]],
  olhaCima: [10, i => lazyA('olhaCima', () => tween([P_.idle, P_.olha], 10))[i]], baixaOlho: [9, i => lazyA('baixaOlho', () => tween([P_.olha, P_.idle], 9))[i]],
  abaixa: [10, i => lazyA('abaixa', () => tween([P_.idle, comP(P_.agacha, { sq: .05, w: .8 }), P_.agacha], 10))[i]], levanta: [10, i => lazyA('levanta', () => tween([P_.agacha, comP(P_.idle, { sq: -.03, w: -.6 }), P_.idle], 10))[i]],
  carrega: [8, i => lazyA('carrega', () => tween([P_.olha, P_.prep, comP(P_.empurra, { lean: 18 })], 8))[i]],
  // ---- passagens no ar ----
  decola: [8, i => lazyA('decola', () => tween([P_.agacha, comP(P_.salta, { sq: -.06 }), P_.salta], 8))[i]], sobe: [8, i => comP(P_.sobe, { w: -1 + onda(i, 8) * .5, af: [118 + onda(i, 8) * 5, 30], lb: [48 + onda(i, 8) * 4, 84, -20] })],
  topo: [12, i => lazyA('topo', () => tween([P_.sobe, P_.topo, P_.cai], 12))[i]], cai: [8, i => comP(P_.cai, { w: 2 + onda(i, 8) * .7, af: [128 + onda(i, 8) * 14, -16], ab: [-112 - onda(i, 8) * 14, 16], lf: [22 + onda(i, 8) * 6, 40, -10], lb: [-18 - onda(i, 8) * 6, 34, -30] })],
  pousa: [14, i => lazyA('pousa', () => tween([comP(P_.agacha, { sq: .1, w: -1.6 }), comP(P_.agacha, { sq: .04 }), P_.volta, P_.idle], 14))[i]],
  gira: [16, i => comP(P_.bola, { spin: i * 22.5 })],
  // ---- ações ----
  joga: [14, i => lazyA('joga', () => [...tween([P_.idle, P_.arma], 3), ...tween([P_.arma, P_.solta], 3), ...tween([P_.solta, P_.segue, P_.idle], 8)])[i]],
  dor: [8, i => comP(P_.dor, { hd: -12 + onda(i, 8) * 8, w: 1.6 + onda(i, 8), af: [112 + onda(i, 8) * 12, 20], lb: [10 - onda(i, 8) * 9, 60, -10] })],
  viva: [20, i => lazyA('viva', () => tween([P_.idle, P_.viva0, P_.viva, comP(P_.viva, { y: 7, af: [176, 4] }), P_.viva0, P_.idle], 20))[i]],
  acena: [8, i => comP(P_.idle, { af: [124 + onda(i, 8) * 16, 12 + onda(i, 8) * 22], hand: 1, eye: 'c', mouth: 'g' })],
  // ---- situações do cenário e da história ----
  beirada: [14, i => { const s = onda(i, 14), c = onda(i + 3.5, 14); return comP(P_.freia2, { af: [96 + s * 34, 10], ab: [-92 + s * 34, 12], lf: [-6 + s * 3, 6, 0], lb: [30 + c * 10, 46, -16], lean: -4 + c * 9, hd: 6 + s * 5, w: s * 1.2 }); }],
  empurraP: [16, i => { const l = gait(i / 16, 0); return comP(l, { af: [84, 10 + onda(i, 16, 2) * 5], ab: [76, 14 - onda(i, 16, 2) * 5], lean: 24, hd: -8, hand: 1, handb: 1, mouth: 'e', brow: 1, w: .3 }); }],
  flutua: [12, i => comP(P_.cai, { af: [136 + onda(i, 12) * 10, -10], ab: [-136 - onda(i + 3, 12) * 10, 10], lf: [26 + onda(i, 12) * 8, 24, -30], lb: [-30 - onda(i + 3, 12) * 8, 24, -40], lean: -4 + onda(i, 12) * 5, hd: -14, w: -1.6 + onda(i, 12, 2) * .8, mouth: 'g', eye: 'u' })],
  estica: [12, i => lazyA('estica', () => tween([P_.salta, comP(P_.sobe, { est: 1.55, hand: 1, af: [148, 0], ab: [-30, 20], lf: [-4, 6, -60], lb: [14, 40, -50], lean: -6, hd: -26, eye: 'u', mouth: 'O', sq: -.05 }), comP(P_.sobe, { est: 1.35, hand: 1, af: [138, 14], ab: [-60, 40], lf: [10, 30, -40], lb: [30, 60, -30], hd: -24, eye: 'u', mouth: 'e' }), P_.cai], 12))[i]],
  joelhos: [16, i => lazyA('joelhos', () => { const j = comP(P_.agacha, { lf: [84, 150, 40], lb: [70, 146, 40], af: [14, 16], ab: [26, 20], lean: 22, hd: 26, eye: 'c', mouth: 's', brow: -.8, w: .4, y: -1 }); return [...tween([P_.cai, comP(P_.agacha, { sq: .06 }), j], 8), ...Array.from({ length: 8 }, (_, k) => comP(j, { hd: 26 + onda(k, 8) * 3, sq: .01 + onda(k, 8) * .015 }))]; })[i]],
  decide: [14, i => lazyA('decide', () => tween([comP(P_.agacha, { lean: 22, hd: 20, eye: 'c', mouth: 's' }), comP(P_.volta, { hd: -6, brow: 1, mouth: 'n' }), comP(P_.idle, { af: [118, 112], ab: [24, 40], hd: -16, eye: 'u', brow: 1, mouth: 'e', w: 1 }), comP(P_.idle, { af: [104, 120], ab: [20, 34], hd: -12, eye: 'u', brow: 1, mouth: 'g', w: .8 })], 14))[i]],
  grita: [8, i => comP(P_.idle, { est: 1.25, af: [122 + onda(i, 8) * 8, 18], ab: [96, 60], lean: -8, hd: -24 + onda(i, 8) * 4, eye: 'u', mouth: 'O', hand: 1, handb: 1, w: .8 + onda(i, 8) * .5 })],
  // ---- Supernova: transformação e voo, com passagem em cada mudança de direção ----
  junta: [16, i => lazyA('junta', () => [...tween([P_.idle, P_.junta], 6), ...Array.from({ length: 10 }, (_, k) => comP(mixP(P_.junta, P_.junta2, k / 9), { x: k % 2 ? .6 : -.6, w: -.6 - k * .2 }))])[i]],
  explode: [12, i => lazyA('explode', () => [...tween([P_.junta2, P_.explode], 3), ...Array.from({ length: 5 }, (_, k) => comP(P_.explode, { y: 8 + k, w: -2.4 + (k % 2) * .9 })), ...tween([comP(P_.explode, { y: 12 }), P_.paira], 4)])[i]],
  paira: [8, i => comP(P_.paira, { y: 3 + onda(i, 8) * 1.2, w: .3 + onda(i, 8) * .5, af: [-26 + onda(i, 8) * 4, 40] })],
  voa: [6, i => comP(P_.voa, { w: 2 + onda(i, 6) * .8, lf: [-8 + onda(i, 6) * 5, 10, -60], lb: [4 - onda(i, 6) * 5, 34, -60] })],
  voaCima: [6, i => comP(P_.voaA, { w: 1.8 + onda(i, 6) * .8, lb: [6 + onda(i, 6) * 6, 40, -60] })], voaBaixo: [6, i => comP(P_.voaB, { w: 2 + onda(i, 6) * .8, lb: [6 + onda(i, 6) * 6, 30, -60] })],
  partVoo: [7, i => lazyA('partVoo', () => tween([P_.paira, comP(P_.breca, { spin: -8, lean: -4 }), P_.voa], 7))[i]], paraVoo: [9, i => lazyA('paraVoo', () => tween([P_.voa, P_.breca, P_.paira], 9))[i]],
  viraVoo: [10, i => lazyA('viraVoo', () => { const bw = [-1, -1, -.88, -.7, .66, .82, 1, 1, 1, 1]; return tween([comP(P_.voa, { spin: 40 }), P_.breca, P_.bola, P_.voa], 10).map((p, k) => comP(p, { bw: bw[k], spin: p.spin * (bw[k] < 0 ? -1 : 1), eye: 'n' })); })[i]],
  investe: [4, i => comP(P_.investe, { w: 2.6 + (i % 2) * .8 })], atira: [6, i => lazyA('atira', () => tween([P_.mira2, P_.mira, P_.mira, P_.mira2], 6))[i]],
  // ---- família ----
  anda: [16, i => comP(gait(i / 16, 0), { mouth: 'n' })],
  abraca: [8, i => comP(P_.idle, { af: [74, 44], ab: [66, 40], lean: 8 + onda(i, 8), hd: 8, eye: 'c', mouth: 'g' })],
  triste: [8, i => comP(P_.idle, { af: [86 + onda(i, 8) * 3, 30], ab: [92, 24], lean: 6, hd: 2 + onda(i, 8) * 2, hand: 1, handb: 1, mouth: 's', brow: -.8 })],
  micro: [8, i => comP(P_.idle, { af: [44, 62], mic: 1, micA: 74, sq: .012 + onda(i, 8) * .016, hd: onda(i, 8) * 2 })],
  // ---- montando a nave ----
  parafusa: [8, i => comP(P_.idle, { af: [84, 20 + onda(i, 8) * 8], ab: [70, 40], tool: 'fenda', toolA: 0, lean: 8 + onda(i, 8) * 2, mouth: 'e', brow: 1 })],
  martela: [8, i => lazyA('martela', () => tween([comP(P_.idle, { af: [150, 30], ab: [64, 40], tool: 'martelo', lean: -6, brow: 1, mouth: 'e' }), comP(P_.idle, { af: [66, 10], ab: [64, 40], tool: 'martelo', lean: 16, brow: 1, mouth: 'e' })], 8, true))[i]],
  solda: [6, i => comP(P_.agacha, { af: [80 + onda(i, 6) * 5, 10], ab: [96, 60], tool: 'solda', hd: 6, eye: 'b' })],
  carrega2: [12, i => comP(gait(i / 12, 0), { af: [88, 34], ab: [92, 30], lean: -6, hand: 1, handb: 1 })],
};
// passada contínua: 9 intensidades x 16 quadros
const NIV = 9, GQ = 16; for (let n = 0; n < NIV; n++) AN['g' + n] = [GQ, i => gait(i / GQ, n / (NIV - 1) * 2)];
// arremesso correndo: pernas da passada + braço do arremesso
for (const n of [1, 4, 8]) AN['gj' + n] = [GQ * 4, i => { const a = gait((i % GQ) / GQ, n / 4), b = AN.joga[1](3 + ((i / GQ) | 0) * 2); return comP(a, { af: b.af, tool: b.tool, toolA: b.toolA, hand: b.hand, mouth: b.mouth, brow: 1 }); }];
AN.jogaAr = [10, i => comP(P_.topo, { af: AN.joga[1](i + 2).af, tool: AN.joga[1](i + 2).tool, toolA: 150, hand: 1, brow: 1, mouth: 'O' })];
// poses de canto: um golpe rápido na direção da nota e uma acomodada. Cada cantor tem o seu jeito.
const JEITO = { teo: {}, zeca: { ab: [20, 40], lean: 2, handb: 1, wide: 8 }, brasa: { lean: 6, hd: 8, wide: 10, ab: [-10, 30] }, lumi: { ab: [-20, -10], handb: 1, wide: -4 }, dark: { lean: 6, hd: 10, wide: 8, brow: 1 } };
const canta = (o, k) => { const q = comP(P_.idle, Object.assign({ mic: 1, micA: 74, mouth: 'O', handb: 1 }, o, k)); return segura(q); };
const segura = q => { q.af = [44 - q.lean, 62]; return q; }; // a mão do microfone acompanha o tronco e fica sempre na frente da boca
const CANTO = {
  L: canta({ ab: [-78, -10], lean: -20, hd: -10, lf: [26, 20, 0], lb: [-26, 6, -10], w: 1.2, look: -1 }),
  D: canta({ ab: [44, 62], lean: 24, hd: 12, lf: [58, 96, 0], lb: [-14, 70, -30], w: -1.6, sq: .03 }),
  U: canta({ ab: [128, -8], lean: -12, hd: -26, lf: [-8, 2, -12], lb: [12, 4, -12], w: 1.4, sq: -.05, eye: 'c' }),
  R: canta({ ab: [98, 4], lean: 22, hd: -6, lf: [-34, 10, -18], lb: [46, 34, 0], w: 1.4 }),
};
function cantoPose(id, k, i) {
  const j = JEITO[id] || {}, A = p => segura(comP(p, { lean: p.lean + (j.lean || 0), hd: p.hd + (j.hd || 0) * .6, lf: [p.lf[0] - (j.wide || 0), p.lf[1], p.lf[2]], lb: [p.lb[0] + (j.wide || 0), p.lb[1], p.lb[2]], brow: j.brow || p.brow }));
  if (k === 'idle') { const f = i / 6, b = Math.abs(Math.sin(f * 3.1416)), s = Math.sin(f * 6.283); return A(canta({ mouth: 'n', ab: j.ab ? [j.ab[0] + s * 12, j.ab[1] + b * 20] : [-14 + s * 14, 40 + b * 18], lf: [-10 + b * 12, 6 + b * 22, 0], lb: [14 + b * 10, 8 + b * 20, 0], lean: s * 3 + b * 3, hd: b * 8 - 3, w: b * .8 - .3, handb: j.handb || 0 })); }
  if (k === 'miss') return A(canta({ mouth: 'e', eye: 'x', ab: [120, 40], lean: -14 + i * 6, hd: 14, w: -1 }));
  const p = CANTO[k], id0 = cantoPose(id, 'idle', 0); if (i === 0) return A(mixP(comP(id0, { mouth: 'O' }), comP(p, { lean: p.lean * 1.25 }), .9)); return A(i === 1 ? p : comP(mixP(p, id0, .22), { mouth: 'o', eye: p.eye }));
}
// ---- fábrica de quadros: desenha só quando precisa e guarda; o resto vai sendo adiantado nos momentos calmos ----
const QUADROS = new Map(), FILA = [];
function guarda(k, f) { let v = QUADROS.get(k); if (!v) QUADROS.set(k, v = f()); return v; }
const quadro = (id, a, i = 0) => { const d = AN[a]; i = ((i | 0) % d[0] + d[0]) % d[0]; return guarda(id + a + i, () => gente(id, d[1](i), 1, i % 2 ? .8 : 0)); };
const quadroG = (id, k, i = 0) => id === 'gloop' ? guarda('G' + k + i, () => gloop(k, i, 2.25, 190, 170, 160)) : guarda('B' + id + k + i, () => gente(id, cantoPose(id, k, i), 2.25, i % 2 ? .8 : 0, 190, 170, 160)); // versão grande da batalha
const CANTOS = [...[0, 1, 2, 3, 4, 5].map(i => ['idle', i]), ...['L', 'D', 'U', 'R'].flatMap(k => [0, 1, 2].map(i => [k, i])), ['miss', 0], ['miss', 1]];
function adianta(fs) { FILA.push(...fs); } // põe na fila
function trabalha(ms) { const t0 = performance.now(); while (FILA.length && performance.now() - t0 < ms) FILA.shift()(); return FILA.length; }
const prepara = (id, ...as) => adianta(as.flatMap(a => Array.from({ length: AN[a][0] }, (_, i) => () => quadro(id, a, i))));
const rosto2 = new Map(); const cara = im => { if (!rosto2.has(im)) rosto2.set(im, crop(im, KID_W / 2 - 15, KID_FOOT - 53, 30, 30)); return rosto2.get(im); };
// jogo de quadros com os nomes que o resto do jogo usa
function elenco(id) {
  const o = { id, q: (a, i) => quadro(id, a, i) }, g = (n, f) => Object.defineProperty(o, n, { get: f }), arr = (n, a) => { const L = []; for (let i = 0; i < AN[a][0]; i++) Object.defineProperty(L, i, { get: () => quadro(id, a, i) }); L.length = AN[a][0]; o[n] = L; };
  g('idle', () => quadro(id, 'parado', 0)); g('idle1', () => quadro(id, 'parado', 4)); g('face', () => cara(quadro(id, 'parado', 0))); g('win', () => quadro(id, 'viva', 9)); g('hurt', () => quadro(id, 'dor', 0)); g('lookUp', () => quadro(id, 'olhaCima', 9)); g('jump', () => quadro(id, 'sobe', 0)); g('fall', () => quadro(id, 'cai', 0)); g('white', () => guarda(id + 'W', () => whiten(quadro(id, 'explode', 3))));
  arr('idleA', 'parado'); arr('walk', 'anda'); arr('run', 'g4'); arr('npc', 'micro'); return o;
}
// pernas girando rápido demais pra ver: borrão em volta do corpo inclinado
AN.pernas = [6, i => comP(P_.empurra, { lf: [30, 60, 0], lb: [-30, 60, 0], lean: 24, af: [-58 + onda(i, 6) * 6, 20], ab: [-70 - onda(i, 6) * 6, 16], w: 2 + onda(i, 6) * .6, mouth: 'e' })];
function pernas(id, i) { i = ((i | 0) % 6 + 6) % 6; return guarda(id + 'pernas' + i, () => { const im = quadro(id, 'pernas', i), L = GENTE[id], [c, g] = mkCanvas(KID_W, KID_H); g.drawImage(im, 0, 0, KID_W, KID_FOOT - 14, 0, 0, KID_W, KID_FOOT - 14); const cs = [L.shoe, L.sole, drk(L.shoe), L.shoe, L.legs, drk(L.shoe, 1.6)], cx = KID_W / 2 - 1, cy = KID_FOOT - 7.5; for (let y = 0; y < 17; y += .5) for (let x = 0; x < 34; x += .5) { const u = (x - 16.5) / 16, v = (y - 8) / 7.6, d = u * u + v * v; if (d > 1) continue; const a = Math.atan2(v, u) / 6.283 + i / 6, s = Math.floor(((a + Math.sqrt(d) * .45) * 6 % 6 + 6) % 6); g.fillStyle = d > .93 ? OUT : d < .1 ? L.sock : cs[s]; g.fillRect(rd(cx - 17 + x), rd(cy - 8 + y), .5, .5); } return c; }); }
Object.assign(SPR, { boy: elenco('teo'), boySuper: elenco('super'), dark: elenco('dark'), momSet: elenco('mae'), lia: elenco('lia'), zeca: elenco('zeca'), brasa: elenco('brasa'), lumi: elenco('lumi') });
// a chave de fenda voando
SPR.fenda = (() => { const t = new Tela(16, 20); t.mv(8, 6); drawTool(t, 'fenda'); return t.img(); })();

// desenha alguém com o pé em (x, y), em qualquer escala
const drawGente = (g, im, x, y, k = 1, fl = false) => { g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(fl ? -k : k, k); g.drawImage(im, -KID_W / 2, -KID_FOOT); g.restore(); };
// ===== ANIMADOR: decide o quadro e encaixa a passagem certa entre uma ação e outra =====
const novoAn = () => ({ s: 'parado', t: 0, f: 0, niv: 0, um: null, face: 1, air: false, fall: 0, idle: 0, ang: 0 });
function toca(A, a, fps, hold = false) { if (!(hold && A.um && A.um.a === a)) A.um = { a, t: 0, fps, hold }; }
function andaUm(A, dt) { if (!A.um) return; A.um.t += dt; if (!A.um.hold && A.um.t * A.um.fps >= AN[A.um.a][0]) A.um = null; }
const quadroUm = (id, A) => quadro(id, A.um.a, Math.min(Math.floor(A.um.t * A.um.fps), AN[A.um.a][0] - 1));
// voo da Supernova (fases a pé, fases de nave e espaço usam o mesmo). o: vx, vy, face, dash, aim (0..1 do tiro ou -1), brake
function animVoo(A, o, dt) {
  const v = Math.abs(o.vx), id = 'super'; A.t += dt; andaUm(A, dt);
  if (o.face !== A.face) { A.face = o.face; if (o.dash <= 0) toca(A, 'viraVoo', 30); A.s = 'voa'; }
  if (A.s !== 'voa' && v > 70) { A.s = 'voa'; toca(A, 'partVoo', 26); } else if (A.s === 'voa' && v < 40 && !(A.um && A.um.a === 'viraVoo')) { A.s = 'paira'; toca(A, 'paraVoo', 24); }
  const alvo = o.dash > 0 ? 1.3 : A.s === 'voa' && !A.um ? 1.1 : 0; A.ang += (alvo - A.ang) * Math.min(1, dt * 9);
  if (o.dash > 0) { A.um = null; A.s = 'voa'; return quadro(id, 'investe', A.t * 16); }
  if (o.aim >= 0) return quadro(id, 'atira', Math.min(5, Math.floor(o.aim * 6)));
  if (A.um) return quadroUm(id, A);
  const a = A.s !== 'voa' ? (o.vy < -90 ? 'voaCima' : 'paira') : o.vy < -v * .55 ? 'voaCima' : o.vy > v * .55 ? 'voaBaixo' : 'voa'; return quadro(id, a, A.t * (a === 'paira' ? 9 : 15));
}
// parado com metade do pé pra fora: se equilibra
const naBeira = () => { if (P.mover || P.loop || P.sl || !L.grid) return false; const y = Math.floor((P.y + P.h + 2) / T), x = P.x + 6 + P.face * 2, oco = q => { const t = tileAt(Math.floor(q / T), y); return !isSolid(t) && t !== 3 && !SLOPE[t]; }; return oco(x) && oco(x + P.face * 12); };
const niveis = v => v < 60 ? 0 : v < 145 ? (v - 60) / 21 : Math.min(8, 4 + (v - 145) / 24);
function animTeo(A, dt) {
  const v = Math.abs(P.vx), sup = P.super, id = sup ? 'super' : 'teo', dir = P.dir || 0, chao = P.ground || P.loop;
  if (P.trans) { const k = P.trans.t; A.um = null; A.s = 'paira'; A.ang = 0; A.t += dt; return k < TRANS_HIT ? quadro(k > .4 && Math.floor(k * k * 22) % 2 ? 'super' : 'teo', 'junta', Math.min(15, k / TRANS_HIT * 16)) : quadro('super', 'explode', Math.min(11, (k - TRANS_HIT) / (TRANS_T - TRANS_HIT) * 12)); }
  if (P.dead > 0 || P.hurtT > 0) { A.t += dt; A.um = null; A.s = 'parado'; A.air = true; return quadro(id, 'dor', A.t * 14); }
  if (L.pick || (L.goal && !L.goal.nave && L.goal.t > 1.5)) { A.t += dt; return quadro(id, 'viva', A.t * 28); }
  if (sup) return animVoo(A, { vx: P.vx, vy: P.ground ? 0 : P.vy, face: P.face, dash: P.dashT, aim: P.shootT > 0 ? 1 - P.shootT / .24 : -1 }, dt);
  A.t += dt; andaUm(A, dt);
  if (P.rev) { A.um = null; A.s = 'anda'; A.f += dt * (12 + P.rev * 34); return P.rev < .2 ? quadro(id, 'carrega', Math.min(7, P.rev * 40)) : pernas(id, A.f); }
  // passada: o quadro avança pela distância andada e a intensidade muda aos poucos
  A.niv += clamp(niveis(v) - A.niv, -dt * 11, dt * 11); A.f += v * dt / (34 + A.niv * 6) * GQ; const n = Math.round(A.niv), jog = P.atkT > 0 ? 1 - P.atkT / ATK_T : -1;
  if (!chao) {
    if (!A.air) { A.air = true; A.fall = 0; if (P.vy < -60) toca(A, 'decola', 54); else A.um = null; A.s = 'anda'; } A.fall = Math.max(A.fall, P.vy);
    if (jog >= 0) return quadro(id, 'jogaAr', Math.min(9, jog * 10)); if (P.flipT > 0) return quadro(id, 'gira', (.36 - P.flipT) / .36 * 16); if (A.um && A.um.a === 'decola') return quadroUm(id, A); if (P.vento) return quadro(id, 'flutua', A.t * 14);
    return P.vy < -110 ? quadro(id, 'sobe', A.t * 16) : P.vy < 130 ? quadro(id, 'topo', Math.min(11, (P.vy + 110) / 240 * 12)) : quadro(id, 'cai', A.t * 18);
  }
  if (A.air) { A.air = false; A.um = null; if (v < 70 && A.fall > 120) { toca(A, 'pousa', 46); A.s = 'parado'; } }
  if (jog >= 0) return v < 25 ? quadro(id, 'joga', Math.min(13, 3 + jog * 11)) : quadro(id, 'gj' + (n < 3 ? 1 : n < 7 ? 4 : 8), Math.floor(A.f) % GQ + GQ * Math.min(3, Math.floor(jog * 4)));
  if (P.loop) { A.um = null; A.s = 'anda'; return v > 330 ? pernas(id, A.f) : quadro(id, 'g' + n, A.f); }
  if (P.s.sup && P.holdK > .1 && P.fury >= 100 && v < 15) { A.um = null; return quadro(id, 'junta', Math.min(15, P.holdK / .9 * 16)); }
  if (P.skid) { if (A.s !== 'freia') toca(A, 'derrapa', 40, true); A.s = 'freia'; A.face = P.face; return quadroUm(id, A); }
  if (P.up && A.s !== 'cima') { A.s = 'cima'; toca(A, 'olhaCima', 42, true); } else if (!P.up && A.s === 'cima') { A.s = 'parado'; toca(A, 'baixaOlho', 44); }
  if (P.drop && v < 12 && A.s !== 'baixo') { A.s = 'baixo'; toca(A, 'abaixa', 58, true); } else if (A.s === 'baixo' && !(P.drop && v < 12)) { A.s = 'parado'; toca(A, 'levanta', 58); }
  if (dir && P.wall && v < 12) { A.um = null; A.s = 'parado'; A.idle = 0; A.face = P.face; return quadro(id, 'empurraP', A.t * 18); }
  if (dir) {
    if (A.s === 'freia' || (P.face !== A.face && v < 70)) { A.um = null; toca(A, 'vira', 50); A.s = 'anda'; }
    else if (A.s === 'parado' && v < 90) { toca(A, 'sai', 50); A.s = 'anda'; } else if (A.s === 'para' || A.s === 'parado') { A.um = null; A.s = 'anda'; }
    if (A.um && v > 170) A.um = null;
  } else if (A.s === 'anda' || A.s === 'freia') {
    if (v > 125 && !P.sl) { A.s = 'para'; toca(A, 'paraCorre', 36); } else if (v < 50) { A.s = 'para'; toca(A, 'paraAnda', 42); }
  } else if (A.s === 'para' && !A.um) A.s = v > 60 ? 'anda' : 'parado';
  A.face = P.face; if (A.um) { A.idle = 0; return quadroUm(id, A); }
  if (v > 12) { A.idle = 0; return v > 330 ? pernas(id, A.f) : quadro(id, 'g' + n, A.f); }
  A.idle += dt; if (naBeira()) return quadro(id, 'beirada', A.idle * 20); const e = A.idle % 9; return e > 5 && e < 7.8 ? quadro(id, 'tedio', (e - 5) * 10) : quadro(id, 'parado', A.idle * 9);
}
