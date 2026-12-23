'use strict';
// ===== HISTÓRIA EM ANIMAÇÃO: abertura e finais sem caixa de texto. Tudo é desenhado pelo tempo t =====
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const INTRO_T = 18.4, GY = 176; // altura do chão na cena
let CINE = null; // cenário montado uma vez: rua da casa, com a casa do Téo grande
// a casa do Téo no tamanho dele: porta de 58, janelas na altura dos olhos, varanda e canteiro
function casaTeo(g) {
  const x = 14, y = 168, w = 168, h = 92, par = '#f8c888', m = x + w / 2; fr(g, 140, 6, 12, 44, gr(g, 140, 0, 152, 0, '#c87a68', '#8a4440')); for (let j = 10; j < 46; j += 4) ln(g, 140, j, 152, j, 'rgba(50,16,20,.35)'); fr(g, 138, 3, 16, 4, '#e0a090');
  fr(g, x, y - h, w, h, gr(g, 0, y - h, 0, y, lit(par, .5), par, drk(par, .3))); for (let j = 4; j < h; j += 4) ln(g, x, y - j, x + w, y - j, 'rgba(120,60,50,.22)'); fr(g, x - 1, y - 12, w + 2, 12, gr(g, 0, y - 12, 0, y, '#c0b0b8', '#8a7a90')); for (let r = 0; r < 3; r++) for (let j = r % 2 * 6; j < w; j += 12) { ln(g, x + j, y - 12 + r * 4, x + j, y - 8 + r * 4, 'rgba(50,30,60,.35)'); if (r) ln(g, x, y - 12 + r * 4, x + w, y - 12 + r * 4, 'rgba(50,30,60,.25)'); }
  for (const X of [x, x + w - 4]) fr(g, X, y - h, 4, h - 12, gr(g, X, 0, X + 4, 0, '#fff6e6', '#e0c8b8')); telhado(g, [[x - 11, y - h + 3], [m - 34, 26], [m + 34, 26], [x + w + 11, y - h + 3]], '#c84050', 26, y - h + 3); fr(g, x - 12, y - h + 1, w + 24, 4, gr(g, 0, y - h + 1, 0, y - h + 5, '#fff8ea', '#d8c0b0')); fr(g, x, y - h + 5, w, 3, 'rgba(70,20,50,.28)', 0);
  fp(g, [[m - 21, 62], [m, 38], [m + 21, 62]], gr(g, 0, 38, 0, 62, '#ffe0b0', '#f0b878')); ln(g, m - 24, 63, m, 36, '#fff6e6', 1.6); ln(g, m + 24, 63, m, 36, '#fff6e6', 1.6); janela(g, m - 6, 48, 12, 12, 1); // sótão
  for (const [X, k] of [[x + 14, 2], [x + w - 48, 0]]) { fr(g, X - 3, y - 71, 40, 38, '#fff6e6'); janela(g, X, y - 68, 34, 30, k); fr(g, X - 5, y - 34, 44, 3, gr(g, 0, y - 34, 0, y - 31, '#ffffff', '#d0c0c0')); fr(g, X - 2, y - 32, 38, 6, gr(g, 0, y - 32, 0, y - 26, '#a86848', '#744028')); for (let q = 0; q < 9; q++) { fe(g, X + 1 + q * 4, y - 33 - (q % 2) * 2, 2.6, 2, '#4a9a50', 'rgba(20,50,30,.4)'); fe(g, X + 1 + q * 4, y - 35 - (q % 2) * 2, 1.4, 1.4, ['#ff6a8a', '#ffe060', '#ffffff'][q % 3], 'rgba(60,20,40,.4)'); } }
  fr(g, m - 17, y - 63, 34, 63, '#fff6e6'); fr(g, m - 14, y - 60, 28, 58, gr(g, m - 14, 0, m + 14, 0, '#3f8ac0', '#24608e')); for (const [a, b, c, d] of [[-10, -30, 9, 24], [1, -30, 9, 24]]) fr(g, m + a, y + b, c, d, 'rgba(255,255,255,.12)', 'rgba(8,30,60,.5)'); fr(g, m - 9, y - 55, 18, 20, gr(g, 0, y - 55, 0, y - 35, '#ffe9a0', '#ffb85c')); ln(g, m, y - 55, m, y - 35, '#dff0ff', .8); ln(g, m - 9, y - 45, m + 9, y - 45, '#dff0ff', .8); fe(g, m + 10.4, y - 29, 1.3, 1.3, '#ffe080', 'rgba(80,50,0,.7)'); fr(g, m - 22, y - 3, 44, 3, gr(g, 0, y - 3, 0, y, '#e8dce0', '#a898a8')); fr(g, m - 12, y - 4.4, 24, 1.6, '#8a5a40');
  fp(g, [[m - 24, y - 66], [m + 24, y - 66], [m + 20, y - 72], [m - 20, y - 72]], gr(g, 0, y - 72, 0, y - 66, '#e86070', '#a83048')); luz(g, m + 23, y - 47, 13, 'rgba(255,226,140,.7)'); fr(g, m + 21.4, y - 51, 3.4, 5.4, '#fff4c0'); fr(g, m + 20.8, y - 52.4, 4.6, 1.6, '#4c4a68');
}
function cineSet() {
  if (CINE) return CINE; const [im, g] = mkCanvas(200, 170); casaTeo(g); return CINE = { t: themeTiles('rua'), bg: themeAssets('rua').bg, casa: im };
}
function cineBg(t, cam, dark = 0, up = 0) {
  const c = cineSet(); bx.imageSmoothingEnabled = false; drawBg(c.bg, cam, up, t, bx); bx.save(); bx.translate(-rd(cam), rd(up));
  bx.drawImage(c.casa, 52, GY - 168); for (const [k, x] of [[1, 262], [0, 22], [2, 236], [0, 470], [1, 560], [7, 392], [5, 444], [2, 640]]) { const im = c.t.props[k]; bx.drawImage(im, x, GY - im.height + 2); }
  for (let x = Math.floor(cam / 16) - 1; x < (cam + W) / 16 + 1; x++) for (let y = 0; y < 4; y++) bx.drawImage(c.t.get(1, y ? 1 : 0, x, y), x * 16, GY + y * 16 - 8);
  if (dark) { bx.fillStyle = `rgba(6,2,30,${dark})`; bx.fillRect(cam - 2, -up - 2, W + 4, H + 4); }
}
const who = (im, x, y = GY, fl = false, a = 0) => { if (a) { bx.save(); bx.translate(rd(x), rd(y - 24)); bx.rotate(a); if (fl) bx.scale(-1, 1); bx.drawImage(im, -KID_W / 2, 24 - KID_FOOT); bx.restore(); } else drawSpr(bx, im, x - KID_W / 2, y - KID_FOOT, fl); };
const walkOf = (set, t) => set.q('anda', t * 19), runOf = t => SPR.boy.q('g5', t * 37), idleOf = (set, t) => set.q('parado', t * 9), voaOf = (set, t) => set.q('viva', t * 26);
const heartsUp = (x, y, t, n = 3) => { for (let i = 0; i < n; i++) { const k = (t * .7 + i / n) % 1; bx.globalAlpha = 1 - k; bx.drawImage(SPR.heart, Math.round(x + Math.sin(k * 6 + i * 2) * 8), Math.round(y - k * 34), 9, 9); } bx.globalAlpha = 1; };
function beam(x, y, k, col = '120,255,160') { for (const [w, a] of [[1, .22], [.62, .28], [.3, .3]]) { bx.fillStyle = `rgba(${col},${a * k})`; bx.beginPath(); bx.moveTo(x - 14 * w, y); bx.lineTo(x + 14 * w, y); bx.lineTo(x + 74 * w, GY + 2); bx.lineTo(x - 74 * w, GY + 2); bx.fill(); } }
const ufo = (x, y, s = 1, a = 0) => { const im = HERO_UFO(); bx.save(); bx.translate(rd(x), rd(y)); bx.rotate(a); bx.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); bx.scale(s, s); bx.beginPath(); bx.ellipse(0, 2, 45, 36, 0, Math.PI, 0); bx.closePath(); bx.fillStyle = 'rgba(160,240,255,.22)'; bx.fill(); bx.strokeStyle = 'rgba(220,250,255,.8)'; bx.lineWidth = 1; bx.stroke(); curva(bx, [[-36, -10], [-28, -22], [-15, -29]], 'rgba(255,255,255,.75)', 1.6); bx.restore(); };
// balão de pensamento: f desenha dentro de um quadro de 84 x 46
function think(x, y, k, f) { if (k <= 0) return; const s = ease(k); for (const [dx, dy, r] of [[-30, 46, 3], [-36, 36, 5]]) { ell(bx, OUT, x + dx, y + dy, r + 1, r + 1); ell(bx, '#ffffff', x + dx, y + dy, r, r); } bx.save(); bx.translate(x, y); bx.scale(s, s); for (const [e, c] of [[1.5, OUT], [0, '#ffffff']]) for (const [a, b, rx, ry] of [[0, 0, 42, 24], [-28, 6, 24, 18], [28, 6, 24, 18], [-14, -12, 24, 16], [18, -10, 24, 16]]) ell(bx, c, a, b, rx + e, ry + e); f(); bx.restore(); }

// toca um som uma vez quando a cena passa daquele instante
function at(t, dt, s, f) { if (t >= s && t - dt < s) f(); }
// pulo de t0 a t1 até a altura h: quanto subiu e em que ponto está
const pulo = (t, t0, t1, h) => { const k = seg(t, t0, t1); return [Math.sin(k * 3.1416) * h, k]; };
const PULOS = [[6.2, 6.95, 40, 330, 344], [7.2, 8, 52, 344, 352], [8.75, 9.65, 64, 340, 378]]; // início, fim, altura, x de onde sai, x onde cai
function bola(x, y, a) { fe(bx, x, y, 5, 5, gr(bx, x - 4, y - 4, x + 4, y + 4, '#ffffff', '#ff6a5a', '#c02838')); for (const k of [0, 2.09, 4.19]) ln(bx, x, y, x + Math.cos(a + k) * 4.6, y + Math.sin(a + k) * 4.6, 'rgba(255,255,255,.85)', .8); }
function introScene(t, dt) {
  const foge = ease(seg(t, 10, 10.9)), up = ease(seg(t, 5.8, 7)) * 40 * (1 - ease(seg(t, 10.7, 12))), cam = 60 + ease(seg(t, 3, 4.6)) * 58 - ease(seg(t, 13.2, 14.4)) * 88, sh = t > 3.3 && t < 5.6 ? rnd(-1.2, 1.2) : 0;
  const ux = 336 + ease(seg(t, 5.8, 9.6)) * 22, uy = -100 + ease(seg(t, 3, 4.2)) * 158 - ease(seg(t, 5.7, 7)) * 46 - ease(seg(t, 7.2, 8.2)) * 14 - ease(seg(t, 8.8, 9.7)) * 16 + Math.sin(t * 2.4) * 2.5;
  for (const [a, k] of [[1, 'jump'], [2, 'jump'], [3, 'charge'], [4.3, 'power'], [6.2, 'jump'], [7.2, 'jump'], [8.75, 'jump'], [9.65, 'hurt'], [10, 'dash'], [12.6, 'check'], [14.9, 'gem'], [16.9, 'win']]) at(t, dt, a, () => sfx(k));
  cineBg(t, cam + sh, seg(t, 2.8, 4) * .42 * (1 - seg(t, 12, 14) * .4), up);
  const luzB = seg(t, 4.2, 4.5) * (1 - seg(t, 9.5, 9.9)); if (luzB) { beam(ux, uy + 28, luzB * (.75 + Math.sin(t * 20) * .25)); for (let i = 0; i < 16; i++) { const k = (t * .8 + hash(i)) % 1, y = GY - k * (GY - uy - 30); fr(bx, ux + (hash(i * 7) - .5) * 110 * (1 - k * .8), y, 1.4, 1.4, 'rgba(220,255,230,.85)', 0); } }
  // vento de quando a nave chega
  if (t > 3 && t < 6) for (let i = 0; i < 12; i++) { const k = (t * 1.5 + hash(i * 3)) % 1, d = i % 2 ? 1 : -1, x = 336 + d * (30 + k * 190), y = GY - 4 - hash(i) * 40; ln(bx, x, y, x + d * 16, y - 1, `rgba(255,255,255,${.5 * (1 - k)})`, .8); }
  // brincadeira: a bola vai e volta entre o Téo e a Lia, e a mãe torce
  const L1 = 360, M1 = 306, b = t % 2, vai = b < 1, kb = t % 1; let bx_ = vai ? 262 + kb * 88 : 350 - kb * 88, by = GY - 34 - Math.sin(kb * 3.1416) * 52;
  if (t >= 3 && t < 4.6) { const k = seg(t, 3, 3.7); bx_ = 262 - k * 104; by = GY - 5 - Math.abs(Math.sin(k * 7)) * 24 * (1 - k); } else if (t >= 4.6) { bx_ = 158 - ease(seg(t, 4.6, 6)) * 20; by = GY - 5; }
  // mãe e Lia: susto, e o raio puxa as duas com os braços abertos
  const sobe = (t0, t1) => { const k = seg(t, t0, t1); return k * k * (3 - 2 * k); };
  for (const [set, x, a, z, fl, fase] of [[SPR.lia, L1, 4.4, 5.9, true, 0], [SPR.momSet, M1, 4.6, 6.8, false, 2]]) {
    const k = sobe(a, z); if (k >= 1) continue; const X = x + (ux - x) * Math.min(1, k * 1.4), Y = GY - k * (GY - uy - 66), T_ = t * 14 + fase;
    let im, dy = 0; if (k > 0) im = set.q(set === SPR.momSet && t > 6 ? 'estica' : 'flutua', set === SPR.momSet && t > 6 ? 5 : T_); else if (t > 3.2) im = t < 3.7 ? set.q('olhaCima', (t - 3.2) * 24 < 9 ? (t - 3.2) * 24 : 9) : set.lookUp; else if (set === SPR.lia) { const p = clamp((b - .75) / .5, 0, 1); dy = b > .75 && b < 1.25 ? Math.sin(p * 3.1416) * 16 : 0; im = dy ? set.q(p < .5 ? 'sobe' : 'cai', T_) : set.q('parado', t * 14); } else im = set.q(t < 1.6 ? 'acena' : 'viva', t * (t < 1.6 ? 12 : 24));
    bx.save(); if (k > .82) bx.globalAlpha = 1 - (k - .82) / .18; who(im, X, Y - dy, fl, k ? Math.sin(t * 5 + fase) * .22 * Math.min(1, k * 5) : 0); bx.restore(); if (t > 3.3 && t < 4.4) txt('!', x, GY - 64 - Math.abs(Math.sin(t * 9)) * 4, 16, '#ffe040', 'center', bx);
  }
  if (t < 3) heartsUp(M1 + 6, GY - 58, t);
  bola(bx_, by, t < 4.6 ? bx_ * .12 : bx_ * .2);
  // Téo: vai buscar a bola, vê a nave, larga tudo e corre; pula três vezes e não alcança
  let x = 250, y = GY, im, fl = false; const Q = (a, k) => SPR.boy.q(a, Math.min(AN[a][0] - 1, Math.max(0, k)));
  if (t < 3) { const p = clamp((((b + .25) % 2)) / .5, 0, 1); y -= b > 1.75 || b < .25 ? Math.sin(p * 3.1416) * 14 : 0; im = y < GY ? SPR.boy.q(p < .5 ? 'sobe' : 'cai', t * 14) : SPR.boy.q('parado', t * 14); }
  else if (t < 3.8) { x = 250 - seg(t, 3, 3.8) * 78; fl = true; im = SPR.boy.q('g3', t * 32); } else if (t < 4.1) { x = 172; im = Q('vira', (t - 3.8) * 54); } else if (t < 4.7) { x = 172; im = Q('olhaCima', (t - 4.1) * 30); }
  else if (t < 6.2) { x = 172 + ease(seg(t, 4.6, 6.2)) * 158; im = t < 4.9 ? Q('sai', (t - 4.7) * 80) : runOf(t); }
  else if (t < 9.65) {
    const n = t < 7.2 ? 0 : t < 8.75 ? 1 : 2, [a, z, h, x0, x1] = PULOS[n], [alt, k] = pulo(t, a, z, h); x = x0 + (x1 - x0) * k; y = GY - alt; im = k < 1 ? Q('estica', k * 12) : Q('pousa', (t - z) * 54);
    if (n === 1 && t > 8) { x = t < 8.3 ? x1 - ease(seg(t, 8, 8.3)) * 40 : 312 + ease(seg(t, 8.3, 8.75)) * 28; fl = t < 8.3; im = runOf(t); } // toma distância e corre de novo
  } else if (t < 10.1) { x = 378; im = Q('pousa', (t - 9.65) * 40); } else if (t < 11) { x = 378; im = SPR.boy.q('grita', t * 12); }
  else if (t < 12.6) { x = 378; const k = (t - 11) * 16; im = SPR.boy.q('joelhos', k < 8 ? k : 8 + ((t - 11.5) * 7) % 8); } else if (t < 13.4) { x = 378; im = Q('decide', (t - 12.6) * 18); }
  else if (t < 14.7) { x = 378 - ease(seg(t, 13.4, 14.7)) * 204; fl = true; im = runOf(t); } else { x = 174; im = t < 15 ? Q('vira', (t - 14.7) * 54) : t > 16.9 ? voaOf(SPR.boy, t) : SPR.boy.lookUp; }
  if (t > 6 && t < 9.7) for (const [a, z, , , x1] of PULOS) if (t > z && t < z + .3) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const k = (t - z) / .3; fe(bx, x1 + d * (6 + k * (10 + i * 7)), GY - 1 - k * (3 + i * 3), 2.6 * (1 - k), 2 * (1 - k), 'rgba(235,225,240,.8)', 0); }
  who(im, x, y, fl); if (t > 11.3 && t < 12.6) for (const k of [0, .5]) { const q = (t * 1.2 + k) % 1; fe(bx, x + 9 + q * 3, GY - 22 + q * 20, .9, 1.4, '#9ae4ff', 0); }
  if (t > 2.9 && t < 11) ufo(ux + foge * 330, uy - foge * 60, 1 - foge * .75, Math.sin(t * 1.4) * .04 - seg(t, 10, 10.4) * .35 * (1 - foge));
  if (t > 10.85 && t < 11.5) { const k = (t - 10.85) * 1.5; for (let q = 0; q < 8; q++) { const a = q * .785; ln(bx, 560 + Math.cos(a) * k * 6, 4 + Math.sin(a) * k * 6, 560 + Math.cos(a) * k * 14, 4 + Math.sin(a) * k * 14, `rgba(255,255,255,${1 - k})`, 1); } }
  // ideia: peças + martelo = foguete
  if (t > 15) think(x + 62, GY - 104, seg(t, 15, 15.4), () => { const k = seg(t, 15.5, 16.8), s = nave(0); bx.save(); bx.beginPath(); bx.rect(-30, -22, 60 * k, 44); bx.clip(); bx.drawImage(s, -33, -23, 68, 45); bx.restore(); bx.globalAlpha = .3; bx.drawImage(s, -33, -23, 68, 45); bx.globalAlpha = 1; for (let i = 0; i < 5; i++) { const q = clamp(k * 5 - i, 0, 1); if (q < 1) bx.drawImage(SPR.part, -36 + i * 15, -20 - (1 - q) * 6 + q * 18, 11, 11); } });
  bx.restore();
  if (t > 4.2 && t < 4.5) { bx.fillStyle = `rgba(220,255,230,${(1 - (t - 4.2) / .3) * .7})`; bx.fillRect(0, 0, W, H); }
}
function endScene(id, t, dt) {
  const cam = 100, both = id === 'troca' || id === 'supernova', set = id === 'mae' ? SPR.momSet : SPR.lia, k = ease(seg(t, 0, 2.6)), night = both ? 0 : .4; cineBg(t, cam, night);
  const tx = 330, down = both ? ease(seg(t, .2, 2.4)) : 1; at(t, dt, 3, () => sfx(both ? 'win' : 'check'));
  if (id === 'troca') { const uy = 36 + Math.sin(t * 2) * 3 - ease(seg(t, 4.2, 6)) * 130, ux = tx + ease(seg(t, 4.4, 6.4)) * 200; if (t < 3) beam(tx, uy + 30, 1 - seg(t, 2.4, 3)); ufo(ux, uy, 1, Math.sin(t * 6) * .06); if (t > 2.6) heartsUp(ux, uy - 20, t, 4); if (t > 3) { bx.save(); bx.translate(ux, uy + 44); bx.rotate(t * 3); bx.drawImage(SPR.gold, -8, -8, 16, 16); bx.restore(); } }
  if (id === 'supernova') { const y = GY - (1 - down) * 170; for (let i = 0; i < 6; i++) { const q = (t * .8 + i / 6) % 1, fx = cam + 40 + hash(i + Math.floor(t * .8 + i / 6) * 7) * (W - 80), fy = 24 + hash(i * 3 + Math.floor(t * .8 + i / 6)) * 60; if (t > 2) for (let n = 0; n < 14; n++) { const a = n * .449; R(bx, ['#ffe040', '#ff60c0', '#60f0ff', '#80ff80'][(i + n) % 4], fx + Math.cos(a) * q * 34, fy + Math.sin(a) * q * 34 + q * q * 12, q < .7 ? 3 : 2, q < .7 ? 3 : 2); } } if (down < 1) { bx.globalAlpha = .7; bx.drawImage(AURA[Math.floor(t * 12) % 3], tx - 48, y - 92, 96, 108); bx.globalAlpha = 1; } }
  if (both) { // os três juntos: descem, se abraçam e pulam
    const jump = i => t > 3 ? Math.abs(Math.sin(t * 5 + i)) * 12 : 0, y = GY - (1 - down) * (id === 'troca' ? 110 : 160), sup = id === 'supernova' && t < 3; who(idleOf(SPR.momSet, t), tx - 34, y - jump(1), false); who(idleOf(SPR.lia, t), tx + 34, y - jump(2), true); who(down < 1 && sup ? SPR.boySuper.q('paira', t * 9) : t > 3 ? voaOf(SPR.boy, t) : sup ? SPR.boySuper.idle : SPR.boy.idle, tx, y - jump(0)); if (t > 2.6) heartsUp(tx, GY - 56, t, 5);
  } else { // só uma voltou: andam até a casa, olham pro céu e pensam em quem ficou
    const x = 470 - k * 190, stop = t > 2.6; who(stop ? (t > 3.4 ? SPR.boy.lookUp : idleOf(SPR.boy, t)) : walkOf(SPR.boy, t), x, GY, !stop || t < 3.4); who(stop ? idleOf(set, t) : walkOf(set, t), x + 40, GY, true); if (stop && t < 4) heartsUp(x + 20, GY - 52, t, 2);
    const sx = cam + W - 70, sy = 34, tw = Math.floor(t * 4) % 3; ell(bx, 'rgba(160,255,200,.25)', sx, sy, 8 + tw * 2, 8 + tw * 2); R(bx, '#ffffff', sx - 1, sy - 6 - tw, 2, 12 + tw * 2); R(bx, '#ffffff', sx - 6 - tw, sy - 1, 12 + tw * 2, 2);
    if (t > 4) think(x + 52, GY - 102, seg(t, 4, 4.5), () => { const o = id === 'mae' ? SPR.lia : SPR.momSet; bx.save(); bx.beginPath(); bx.ellipse(0, -2, 38, 22, 0, 0, 7); bx.clip(); const im = idleOf(o, t); drawGente(bx, im, 0, 26, 1); bx.restore(); if (t > 5.4) bx.drawImage(nave(nivelNave()), -70 + seg(t, 5.4, 7) * 40, -4, 38, 25); if (Math.floor(t * 2) % 2) bx.drawImage(SPR.heart, 18, -12, 9, 9); });
  }
  bx.restore();
}
