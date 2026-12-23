'use strict';
// ===== FASE DA ESMERALDA: um portal escondido em cada planeta leva pra Estrada das Estrelas =====
// Téo corre de costas numa pista em 3D atrás do disco Glorp que roubou a esmeralda. Quanto mais esmeraldas ele já tem
// (e quanto mais longe vai na pista), mais rápido o disco foge, mais curvas, minas e buracos aparecem.
let BN = null;
const ESM_COL = ['#30e070', '#30b8ff', '#ff4a6a', '#ffc828', '#c060ff', '#ff80d8'];
const ESM = ESM_COL.map(c => { const t = new Tela(34, 34); t.mv(17, 17); t.sc(1.5); const q = tone3(c), l = tone3(lit(c, 2.2)), d = tone3(drk(c, 1)), n = { nl: 1, sh: 0, hl: 0 }; t.f(gP([[-5, -8], [5, -8], [9, -3], [0, 9], [-9, -3]]), q, { sh: 1.4 }); t.f(gP([[-5, -8], [-3.4, -3], [-9, -3]]), l, n); t.f(gP([[-5, -8], [5, -8], [3.4, -3], [-3.4, -3]]), [hexN(lit(c, 1.3)), 0, 0, 0], n); t.f(gP([[5, -8], [9, -3], [3.4, -3]]), q, n); t.f(gP([[-3.4, -3], [3.4, -3], [0, 9]]), q, n); t.f(gP([[3.4, -3], [9, -3], [0, 9]]), d, n); t.f(gP([[-6, -4.6], [-4.4, -6.8], [-4, -5]]), [0xffffff, 0, 0, 0], n); return t.img(); });
SPR.frag = (() => { const [c, g] = mkCanvas(12, 12); g.drawImage(ESM[0], 2, 3, 30, 29, 0, 0, 12, 12); return c; })();
// ---- Téo de costas: 12 quadros de corrida, inclinando nas curvas ----
function costas(i, inc = 0, ar = 0, ouro = 0) {
  i = ((i | 0) % 12 + 12) % 12; const key = 'costas' + [i, inc, ar, ouro]; return guarda(key, () => {
    const L = GENTE[ouro ? 'super' : 'teo'], t = new Tela(72, 84), sk = toneSkin(L.skin), top = tone3(L.top), hr = tone3(L.hair), hr2 = tone3(drk(L.hair, .75)), lg = tone3(L.legs), sh = tone3(L.shoe), so = tone3(L.sole), n = { nl: 1, sh: 0, hl: 0 }; t.mv(36, 76); t.sc(1.3); t.rot(-inc * 9); const f = i / 12 * 6.283, b = ar ? 4 : Math.abs(Math.sin(f)) * 2.4; t.mv(0, -b);
    const perna = (s, q) => { const u = ar ? (s > 0 ? .7 : .25) : Math.max(0, Math.sin(q)), fr = ar ? 0 : Math.cos(q), kx = s * 3 + inc * .6, ky = -9 - Math.max(0, fr) * 1.6; t.f(gC(s * 2.6, -15, 2.9, kx, ky, 2.6), lg); if (u > .35) { t.f(gC(kx, ky, 1.9, kx, ky + 1.6, 1.8), sk); t.f(gE(kx, ky + 1 - u * 2.4, 2.6, 1.4 + u * 3.2), so, { sh: .8 }); t.f(gE(kx, ky + .2 - u * 2.4, 1.5, .6 + u * 1.9), sh, n); } else { t.f(gC(kx, ky, 1.9, kx, -3.4, 1.6), sk); t.f(gC(kx, -4.4, 1.8, kx, -3.4, 1.8), tone3(L.sock)); t.f(gB([[kx - 2.7, 1], [kx - 2.6, -2.6], [kx, -3.4], [kx + 2.6, -2.6], [kx + 2.7, 1]]), sh); t.f(gR(kx - 2.8, .2, 5.6, 1.3), so, n); } };
    const A = Math.sin(f); if (A > 0) { perna(1, f + 3.14); perna(-1, f); } else { perna(-1, f); perna(1, f + 3.14); }
    const braco = (s, q) => { const u = ar ? .9 : Math.sin(q), ex = s * 7.4, ey = -21 + u * 1.4, hx = s * (6.4 + (ar ? 4 : 0)), hy = ey - u * 5.4 + (ar ? -3 : 1); t.f(gC(ex, ey, 1.7, hx, hy, 1.6), sk); t.f(gE(hx, hy, 2.1, 2), tone3(L.glove)); t.f(gC(s * 4.6, -26, 2.5, ex, ey - .6, 2.3), top); }; braco(-1, f + 3.14); braco(1, f);
    t.f(gB([[-4.4, -14], [-5, -22], [-5.4, -27], [-2, -29], [2, -29], [5.4, -27], [5, -22], [4.4, -14]]), top); t.f(gR(-4.3, -16, 8.6, 1.8), tone3(L.belt), { sh: .5, hl: 0 }); t.f(gC(3.4, -15, .7, 4.6, -10.6, .8), tone3('#ff9020'), n);
    const w = ar ? -2 : Math.sin(f * 2) * .8; t.push(); t.mv(inc * .8, -35); t.f(gE(-7.6, 1.4, 1.5, 2), sk); t.f(gE(7.6, 1.4, 1.5, 2), sk);
    for (const s of [-1, 1]) for (const [x0, y0, x1, y1, r] of [[4, 3, 10.5, 8.5, 2.8], [5, 0, 13.6, 2.6, 3.2], [4, -4, 12, -7, 3.4]]) t.f(lock(s * x0, y0, s * x1 - inc * 1.4, y1 + w, r, s * -1), hr2); if (ouro) for (const [x, y] of [[-6, -19], [6, -19], [0, -23]]) t.f(lock(x * .4, -4, x - inc * 2, y - w, 4, .6), hr); else for (const [x, y] of [[-6, -13], [5, -13.5], [-.6, -15.4]]) t.f(lock(x * .5, -5, x - inc * 2, y - w, 3.2, .8), hr);
    t.f(gB([[-8, 0], [-7, -6], [0, -9.4], [7, -6], [8, 0], [5.6, 6.4], [0, 8.6], [-5.6, 6.4]]), hr); for (const [x, y, x1, y1] of [[-3.6, -2, -5.4, 8.6], [.4, -3, 0, 10.4], [3.8, -2, 5.6, 8.4]]) t.f(lock(x, y, x1 - inc, y1 + w, 2.5, .3), hr); t.pop(); return t.img();
  });
}
// ---- pista ----
const BH = 92, BC = 62, BS0 = .8, BR = 176; // horizonte, foco, escala no pé do Téo, meia largura da pista
const bnY = s => BH + (H - BH) * s, bnS = z => 1 / (z / BC + 1 / BS0);
const bnF = z => (Math.sin(z * .0042 + BN.sd) * 110 + Math.sin(z * .0017 + BN.sd * 2) * 260) * BN.cv, bnD = z => (bnF(z + 4) - bnF(z - 4)) / 8;
const bnX = (x, z) => { const s = bnS(z); return W / 2 + ((x - BN.x * .82) * BR + (bnF(BN.z + z) - bnF(BN.z) - bnD(BN.z) * z * .62)) * s; };
function startBonus(frag, volta) { // volta: função chamada no fim com true/false
  const n = fragCount(); BN = { frag, n, volta, t: 0, z: 0, x: 0, vx: 0, y: 0, vy: 0, v: 0, orbs: 0, time: 48 - n * 1.5, gap: 560 + n * 45, st: 'intro', stT: 0, sd: 1 + frag * 2.1, cv: .62 + n * .16, r: mulberry(77 + frag * 13 + n * 5), nz: 260, obj: [], parts: [], f: 0, inc: 0, hit: 0, inv: 0, sup: 0, usou: false, msg: null, pj: false };
  PAUSED = false; adianta([-1, 0, 1].flatMap(q => Array.from({ length: 12 }, (_, i) => () => costas(i, q)))); sfx('super'); playMusic('super'); go('bonus');
}
const bnHard = () => BN.n + Math.min(3, BN.z / 5200); // sobe com as esmeraldas e com a distância
function bnGera() { // põe a próxima formação lá na frente
  const r = BN.r, h = bnHard(), z = BN.nz, x = r() * 1.5 - .75, k = r(), add = (t, x_, z_) => BN.obj.push({ t, x: clamp(x_, -.86, .86), z: z_ });
  if (k < .4 - h * .02) { const cv = (r() - .5) * .3; for (let i = 0; i < 6; i++) add('orb', x + cv * i * .6, z + i * 38); BN.nz += 6 * 38; }
  else if (k < .56) { for (const q of [-.6, 0, .6]) add(q === [-.6, 0, .6][Math.floor(r() * 3)] ? 'orb' : 'mina', q, z); }
  else if (k < .7) { for (let i = 0; i < 4; i++) add('moeda', x * .7, z + i * 34); BN.nz += 4 * 34; if (h > 1.5) add('mina', x * .7 + .45, z + 50); }
  else if (k < .84 && h > .8) { BN.obj.push({ t: 'buraco', x: 0, z, z1: z + 58 + h * 7 }); for (let i = 0; i < 3; i++) add('orbar', x * .6, z + 6 + i * 26); BN.nz += 110; }
  else { const m = 1 + Math.floor(h * .7); for (let i = 0; i < m; i++) add('mina', r() * 1.6 - .8, z + i * 46); add('orb', x, z + 20); add('orb', x, z + 60); BN.nz += m * 40; }
  BN.nz += 150 - Math.min(70, h * 9);
}
function bnBurst(x, y, c, n = 10, v = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = rnd(20, v); BN.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 30, life: rnd(.3, .7), c }); } }
function updBonus(dt) {
  const b = BN; b.t += dt; b.stT += dt; for (const p of b.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } b.parts = b.parts.filter(p => p.life > 0); b.f += dt * (6 + b.v * .055);
  if (b.st === 'intro') { b.v = Math.min(200, b.v + 120 * dt); b.z += b.v * dt; if (b.stT > 2.4) { b.st = 'corre'; b.stT = 0; sfx('dash'); } while (b.nz < b.z + 1500) bnGera(); return; }
  if (b.st === 'pega' || b.st === 'perde') { b.v *= 1 - dt * 1.5; b.z += b.v * dt; if (b.st === 'pega' && Math.random() < .3) bnBurst(W / 2 + rnd(-60, 60), 60 + rnd(-20, 50), ['#ffe040', '#ffffff', ESM_COL[b.frag]][Math.floor(rnd(0, 3))], 6, 140); if (b.stT > (b.st === 'pega' ? 3.8 : 2.4)) { const ok = b.st === 'pega', v = b.volta; BN = null; v(ok); } return; }
  const j = pilot(), press = (keys.Space || keys.KeyZ || held('jump')), h = bnHard(); b.time -= dt; if (b.inv > 0) b.inv -= dt; if (b.hit > 0) b.hit -= dt;
  if (b.sup > 0) { b.sup -= dt; if (b.sup <= 0) sfx('hurt'); } const est = keys.KeyC || held('star'); if (est && !b.usou && superUnlocked() && b.orbs >= 20) { b.usou = true; b.sup = 7; sfx('super'); bnBurst(W / 2, 150, '#ffe040', 50, 240); }
  const max = b.sup > 0 ? 440 : Math.min(400, 222 + b.orbs * 3.6), chao = b.y <= 0; b.v += clamp(max - b.v, -90 * dt, 110 * dt);
  b.vx += (j.x * 1.75 - b.vx) * Math.min(1, dt * 8); b.x += (b.vx - bnD(b.z) * b.v * .0008) * dt; b.x = clamp(b.x, -.92, .92); b.inc = Math.abs(b.vx) > .55 ? Math.sign(b.vx) : 0; b.z += b.v * dt;
  if (press && !b.pj && chao) { b.vy = 235; b.y = .1; sfx('jump'); } b.pj = press; if (b.y > 0) { b.y += b.vy * dt; b.vy -= 620 * dt; if (b.y <= 0) { b.y = 0; b.vy = 0; } }
  b.gap -= (b.v - (228 + b.n * 9 + Math.min(40, b.stT * .7))) * dt; b.gap = Math.min(b.gap, 1100);
  while (b.nz < b.z + 1500) bnGera(); if (b.n > 1 && b.gap < 620 && (b.lança = (b.lança || 2.4) - dt) <= 0) { b.lança = Math.max(1.1, 3 - h * .25); b.obj.push({ t: 'mina', x: bnUfoX(), z: b.z + b.gap - 20 }); sfx('shot'); }
  const cy = 168 - b.y;
  for (const o of b.obj) { if (o.off) continue; const d = o.z - b.z;
    if (o.t === 'buraco') { if (b.z > o.z + 6 && b.z < o.z1 - 6 && b.y <= 0 && !(b.sup > 0) && !(b.inv > 0)) { b.v = 60; b.vy = 280; b.y = 1; b.time -= 2; b.inv = 1.6; b.hit = .6; sfx('hurt'); bnBurst(W / 2, 190, '#ffffff', 20, 160); } if (o.z1 < b.z - 30) o.off = 1; continue; }
    if (d < -14) { o.off = 1; continue; } if (d > 14) continue; if (Math.abs(o.x - b.x) > (o.t === 'mina' ? .17 : .25)) continue; const X = bnX(o.x, d);
    if (o.t === 'orb' || o.t === 'orbar') { if (o.t === 'orb' ? b.y < 34 : b.y > 10) { o.off = 1; b.orbs++; sfx('coin'); b.v += 7; bnBurst(X, cy - 10, '#60f0ff', 7); } } else if (o.t === 'moeda') { if (b.y < 34) { o.off = 1; b.time += 1; sfx('gem'); bnBurst(X, cy - 10, '#ffe040', 7); } }
    else if (o.t === 'mina' && b.y < 22) { o.off = 1; sfx('boom'); bnBurst(X, cy, '#ff8030', 18, 180); if (!(b.sup > 0) && !(b.inv > 0)) { b.v = Math.max(80, b.v - 170); b.orbs = Math.max(0, b.orbs - 4); b.hit = .5; b.inv = 1.2; b.time -= 1; } } }
  b.obj = b.obj.filter(o => !o.off);
  if (b.gap <= 26) { b.st = 'pega'; b.stT = 0; b.gap = 26; sfx('ssr'); bnBurst(W / 2, 110, ESM_COL[b.frag], 60, 260); } else if (b.time <= 0) { b.time = 0; b.st = 'perde'; b.stT = 0; sfx('hurt'); }
}
const bnUfoX = () => Math.sin(BN.t * .9 + BN.sd) * (.4 + BN.n * .06);
let BNSKY = null;
function bnSky() { if (BNSKY) return BNSKY; const w = 640, [c, g] = mkCanvas(w, BH + 6); bands(g, ['#0c0630', '#1a0a48', '#2c1066', '#4a1a86', '#7a2ca0', '#b848b0', '#f080b8'], w, BH + 6); for (let i = 0; i < 110; i++) { g.fillStyle = i % 5 ? '#ffffff' : '#ffe890'; g.fillRect(Math.floor(hash(i + 3) * w), Math.floor(hash(i + 90) * 66), i % 9 ? 1 : 2, i % 9 ? 1 : 2); } drawPlanet(g, 120, 40, 22, '#50e0c0', '#208a90'); drawPlanet(g, 430, 30, 14, '#ff9a50', '#b0502a'); for (let i = 0; i < 26; i++) { const x = i * 25 + hash(i) * 10, h = 8 + hash(i + 7) * 24; for (const [q, cc] of [[0, '#5a2a9a'], [.5, '#8a48c8']]) { g.fillStyle = cc; g.beginPath(); g.moveTo(x - 7 + q * 7, BH + 6); g.lineTo(x, BH + 4 - h); g.lineTo(x + 7, BH + 6); g.fill(); } } return BNSKY = c; }
function drawBonus() {
  const b = BN; if (!b) return; const t = b.t, sk = bnSky(), off = ((bnD(b.z) * 150 + b.x * 20 + b.z * .01) % 640 + 640) % 640; bx.imageSmoothingEnabled = false; for (const k of [0, 1]) bx.drawImage(sk, Math.round(-off + k * 640), 0); if (W > 640 - off + 640) bx.drawImage(sk, Math.round(-off + 1280), 0);
  const cs = [['#3a64e8', '#5a88ff', '#ffe040'], ['#e0489a', '#ff78bc', '#80f0ff'], ['#20a088', '#40d0a8', '#ffe878'], ['#e07828', '#ffa048', '#fff0a0'], ['#7a40d8', '#a068ff', '#ff90e0'], ['#d02848', '#ff5068', '#ffe040']][b.frag % 6], d0 = bnD(b.z), f0 = bnF(b.z), gaps = b.obj.filter(o => o.t === 'buraco');
  for (let y = H - 1; y > BH; y--) { const s = (y + .5 - BH) / (H - BH), z = BC * (1 / s - 1 / BS0), Z = b.z + z, cx = W / 2 + (-b.x * .82 * BR + (bnF(Z) - f0 - d0 * z * .62)) * s, hw = BR * s, q = Math.floor(Z / 30) & 1, nx = Math.floor(Z / 15) & 1;
    bx.fillStyle = q ? '#180a44' : '#1e0e54'; bx.fillRect(0, y, W, 1); if (hash(Math.floor(Z / 6) * 1.7) > .8) { bx.fillStyle = '#ffffff'; const e = hash(Math.floor(Z / 6)) * 2 - 1; bx.fillRect(Math.round(W / 2 + (e * 900 + Math.sign(e) * 260 - b.x * BR) * s), y, Math.max(1, s * 3), 1); }
    if (gaps.some(o => Z > o.z && Z < o.z1)) continue; bx.fillStyle = '#0c0428'; bx.fillRect(Math.round(cx - hw * 1.09), y, Math.round(hw * 2.18), 1); bx.fillStyle = nx ? '#ffffff' : cs[2]; bx.fillRect(Math.round(cx - hw * 1.07), y, Math.round(hw * 2.14), 1); bx.fillStyle = q ? cs[0] : cs[1]; bx.fillRect(Math.round(cx - hw), y, Math.round(hw * 2), 1);
    if (q) { bx.fillStyle = cs[1]; for (const l of [-.5, 0, .5]) bx.fillRect(Math.round(cx + l * hw * 1.3 - s * 3), y, Math.max(1, Math.round(s * 6)), 1); } else { bx.fillStyle = cs[0]; for (const l of [-.75, .75]) bx.fillRect(Math.round(cx + l * hw - s * 14), y, Math.round(s * 28), 1); } }
  // tudo que fica em cima da pista, de longe pra perto
  const L_ = b.obj.filter(o => o.t !== 'buraco' && o.z > b.z - 12).map(o => ({ o, d: o.z - b.z })); if (b.st !== 'pega') L_.push({ ufo: 1, d: Math.max(b.gap, 10) }); L_.push({ eu: 1, d: 0 }); L_.sort((p, q) => q.d - p.d);
  for (const { o, d, ufo: u, eu } of L_) { const s = bnS(d); if (d > 1500) continue;
    if (eu) { bnEu(b, t); continue; }
    if (u) { const x = bnX(bnUfoX(), d), y = bnY(s), k = clamp(s * 1.9, .16, 1.5), im = SHIPS.disco[Math.floor(t * 10) % 4](), e = ESM[b.frag], bob = Math.sin(t * 5) * 3; bx.fillStyle = 'rgba(8,2,30,.4)'; bx.beginPath(); bx.ellipse(x, y, 18 * k, 4 * k, 0, 0, 7); bx.fill(); const Y = y - (44 + bob) * k; bx.fillStyle = 'rgba(160,255,200,.35)'; bx.beginPath(); bx.moveTo(x - 7 * k, Y + 10 * k); bx.lineTo(x + 7 * k, Y + 10 * k); bx.lineTo(x + 13 * k, Y + 34 * k); bx.lineTo(x - 13 * k, Y + 34 * k); bx.fill(); bx.drawImage(e, Math.round(x - 12 * k), Math.round(Y + 10 * k), Math.round(24 * k), Math.round(24 * k)); bx.drawImage(im, Math.round(x - 30 * k), Math.round(Y - 24 * k), Math.round(60 * k), Math.round(45 * k)); if (d > 330) { const a = Math.floor(t * 6) % 2; bx.fillStyle = '#ffe040'; bx.beginPath(); bx.moveTo(x - 4, Y - 26 * k - 8 - a); bx.lineTo(x + 4, Y - 26 * k - 8 - a); bx.lineTo(x, Y - 26 * k - 3 - a); bx.fill(); } continue; }
    const x = bnX(o.x, d), y = bnY(s) - (o.t === 'orbar' ? 34 * s : 0), k = s * 1.5, im = bnArt[o.t === 'orbar' ? 'orb' : o.t][Math.floor(t * 8 + o.z) % 4], w = im.width * k, h = im.height * k; if (x < -40 || x > W + 40) continue; bx.fillStyle = 'rgba(8,2,30,.35)'; bx.beginPath(); bx.ellipse(x, bnY(s), w * .4, Math.max(.6, 4 * k), 0, 0, 7); bx.fill(); bx.drawImage(im, Math.round(x - w / 2), Math.round(y - h - 3 * k), Math.max(2, Math.round(w)), Math.max(2, Math.round(h))); }
  for (const p of b.parts) { bx.fillStyle = p.c; bx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
  if (b.v > 300) for (let k = 0; k < 10; k++) { const a = hash(k + Math.floor(t * 20) * 3) * 6.28, r0 = 110 + hash(k * 7 + Math.floor(t * 20)) * 60; bx.strokeStyle = 'rgba(255,255,255,.35)'; bx.lineWidth = 1; bx.beginPath(); bx.moveTo(W / 2 + Math.cos(a) * r0 * 1.5, BH + 20 + Math.sin(a) * r0); bx.lineTo(W / 2 + Math.cos(a) * (r0 + 40) * 1.5, BH + 20 + Math.sin(a) * (r0 + 40)); bx.stroke(); }
  if (b.st === 'intro') { const k = clamp(b.stT * 1.4, 0, 1); bx.fillStyle = `rgba(255,255,255,${1 - k})`; bx.fillRect(0, 0, W, H); } if (b.st === 'pega' && b.stT > 3.2) { bx.fillStyle = `rgba(255,255,255,${clamp((b.stT - 3.2) * 2, 0, 1)})`; bx.fillRect(0, 0, W, H); } if (b.st === 'perde' && b.stT > 1.6) { bx.fillStyle = `rgba(0,0,0,${clamp((b.stT - 1.6) * 1.4, 0, 1)})`; bx.fillRect(0, 0, W, H); }
}
function bnEu(b, t) {
  const x = bnX(b.x, 0), y = bnY(BS0), im = b.st === 'pega' ? quadro('teo', 'viva', b.stT * 26) : b.st === 'perde' ? quadro('teo', 'dor', t * 10) : costas(b.f, b.inc, b.y > 0 ? 1 : 0, b.sup > 0 ? 1 : 0); bx.fillStyle = 'rgba(8,2,30,.45)'; bx.beginPath(); bx.ellipse(x, y, 18 - b.y * .1, 4, 0, 0, 7); bx.fill();
  if (b.inv > 0 && b.st === 'corre' && Math.floor(t * 20) % 2) return; if (b.sup > 0) drawAura(bx, x, y - b.y - 26, b.inc * .2, t); bx.save(); bx.translate(Math.round(x), Math.round(y - b.y)); if (b.hit > 0) bx.rotate(Math.sin(b.hit * 30) * .15); if (b.st === 'corre' || b.st === 'intro') bx.drawImage(im, -36, -76); else drawGente(bx, im, 0, 0, 1.4); bx.restore();
  if (b.st === 'pega') { const k = ease(b.stT * 1.2), e = ESM[b.frag], z = 34 + Math.sin(t * 6) * 3, Y = 60 + (1 - k) * 60; for (let q = 0; q < 10; q++) { const a = t + q * .628; bx.fillStyle = q % 2 ? 'rgba(255,255,255,.35)' : 'rgba(255,240,120,.35)'; bx.beginPath(); bx.moveTo(x, Y); bx.lineTo(x + Math.cos(a) * 70, Y + Math.sin(a) * 70); bx.lineTo(x + Math.cos(a + .25) * 70, Y + Math.sin(a + .25) * 70); bx.fill(); } bx.drawImage(e, Math.round(x - z / 2), Math.round(Y - z / 2), z, z); }
}
const bnArt = { // orbe de energia, moeda de tempo e mina, 4 quadros cada
  orb: [0, 1, 2, 3].map(i => { const t = new Tela(24, 24); t.mv(12, 12); const q = [], r = 9 + (i % 2) * .8; for (let k = 0; k < 8; k++) { const a = k * .785 + i * .2, z = k % 2 ? r * .5 : r; q.push([Math.sin(a) * z, -Math.cos(a) * z]); } t.f(gP(q), tone3('#30c8ff'), { sh: 1 }); t.f(gE(0, 0, 3.4, 3.4), tone3('#d8ffff'), { nl: 1, sh: .6 }); return t.img(); }),
  moeda: [0, 1, 2, 3].map(i => { const t = new Tela(24, 24); t.mv(12, 12); t.sc([1, .72, .3, .72][i], 1); t.f(gE(0, 0, 9, 9), tone3('#ffc820'), { sh: 1.4 }); t.f(gE(0, 0, 6, 6), tone3('#ffe880'), { sh: .8 }); t.f(gC(0, 0, .8, 0, -4, .8), tone3('#a05010'), { sh: 0, hl: 0 }); t.f(gC(0, 0, .8, 3, 1.4, .8), tone3('#a05010'), { sh: 0, hl: 0 }); return t.img(); }),
  mina: [0, 1, 2, 3].map(i => { const t = new Tela(28, 28); t.mv(14, 14); for (let k = 0; k < 8; k++) { t.push(); t.rot(k * 45 + i * 8); t.f(gP([[-2.4, 7], [2.4, 7], [0, 12.6]]), tone3('#c8d0e8'), { sh: .8 }); t.pop(); } t.f(gE(0, 0, 8.6, 8.6), tone3('#4a3a70'), { sh: 2 }); t.f(gE(0, 0, 3.4, 3.4), tone3(i % 2 ? '#ff3050' : '#ffb0a0'), { sh: .6 }); return t.img(); }),
};
function bonusUi() {
  const b = BN; if (!b) return; const l = SAFE_L + 6, r = W - SAFE_R - 6, low = b.time < 10;
  drawSprUi(bnArt.moeda[0], l, 3, .8); txt(Math.ceil(b.time) + '', l + 24, 13, 16, low && Math.floor(b.t * 5) % 2 ? '#ff4060' : '#ffffff'); drawSprUi(bnArt.orb[Math.floor(b.t * 6) % 4], l + 66, 3, .8); txt(b.orbs + '', l + 90, 13, 16, '#80f0ff');
  // corrida até a esmeralda
  const g = 1 - clamp(b.gap / (560 + b.n * 45), 0, 1), x0 = W / 2 - 10, w = 130; ctx.fillStyle = '#000'; ctx.fillRect(x0 - 1, 10, w + 2, 6); ctx.fillStyle = '#403070'; ctx.fillRect(x0, 11, w, 4); ctx.fillStyle = '#ffe040'; ctx.fillRect(x0, 11, w * g, 4); drawSprUi(ESM[b.frag], x0 + w - 8, 4, .55); drawSprUi(SPR.boy.face, x0 + w * g - 9, 3, .62); if (btn(r - 22, 3, 22, 16, 'II', '#404860')) PAUSED = true;
  for (let i = 0; i < 6; i++) { ctx.globalAlpha = S.frags[i] || (b.st === 'pega' && i === b.frag) ? 1 : .22; drawSprUi(ESM[i], l + i * 14, 26, .42); } ctx.globalAlpha = 1;
  if (b.st === 'intro') { const k = b.stT; txt(k < .8 ? '3' : k < 1.6 ? '2' : '1', W / 2, 62, 24, '#ffffff', 'center'); const q = (b.t * 1.4) % 1; drawSprUi(ESM[b.frag], W / 2 - 70, 48 - q * 4, 1); }
  else if (b.st === 'corre' && b.stT < .7) txt('VAI!', W / 2, 62, 24, '#ffe040', 'center'); if (b.st === 'perde') txt('QUASE!', W / 2, 70, 24, '#ff6080', 'center'); if (b.st === 'pega') txt(fragCount() + (S.frags[b.frag] ? 0 : 1) + '/6', W / 2 + 70, 62, 24, '#ffe040', 'center');
  if (b.st === 'corre' && !PAUSED) { drawStick(); const c = ctrlLayout().jump, pad = (c_, lab, col, on) => { ctx.beginPath(); ctx.arc(c_.x, c_.y, c_.r, 0, 7); ctx.fillStyle = `rgba(${col},${on ? .5 : .25})`; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${col},.8)`; ctx.stroke(); txt(lab, c_.x, c_.y + 1, 8, '#ffffff', 'center'); }; pad(c, 'A', '90,230,120', held('jump')); if (superUnlocked() && !b.usou && b.orbs >= 20) pad(ctrlLayout().star, '★', '255,220,60', Math.floor(b.t * 6) % 2); }
  if (PAUSED) pauseUi(() => { const v = b.volta; BN = null; PAUSED = false; v(false, true); });
}
// ---- portal na fase a pé: anel girando, pulsando ----
const PORTAL = Array.from({ length: 8 }, (_, i) => { const t = new Tela(48, 48); t.mv(24, 24); const k = Math.cos(i / 8 * 3.1416), sx = Math.max(.16, Math.abs(k)); t.sc(sx, 1); t.f(gD(gE(0, 0, 21, 21), gE(0, 0, 14.5, 14.5)), tone3(k >= 0 ? '#ffc828' : '#f0a818'), { sh: 2, hl: 1.6 }); for (let q = 0; q < 6; q++) { const a = q * 1.047 + .3; t.f(gE(Math.sin(a) * 17.8, Math.cos(a) * 17.8, 2.2, 2.2), tone3(ESM_COL[q]), { sh: .8 }); } return t.img(); });
function drawPortal(x, y, t, a = 0) { // x, y = centro
  for (let k = 0; k < 3; k++) { const q = (t * .8 + k / 3) % 1; bx.strokeStyle = `rgba(255,240,140,${(1 - q) * .5})`; bx.lineWidth = 1; bx.beginPath(); bx.arc(x, y, 18 + q * 16 + a * 20, 0, 7); bx.stroke(); } bx.fillStyle = 'rgba(60,20,130,.75)'; bx.beginPath(); bx.ellipse(x, y, 14 * Math.max(.16, Math.abs(Math.cos(t * 2.4))), 15, 0, 0, 7); bx.fill();
  for (let k = 0; k < 7; k++) { const q = t * 3 + k * .9; R(bx, k % 2 ? '#ffffff' : '#ffe040', x + Math.cos(q) * (6 + k * 1.6), y + Math.sin(q * 1.3) * (6 + k * 1.6), 2, 2); } const im = PORTAL[Math.floor(t * 2.4 / 3.1416 * 8) % 8]; bx.drawImage(im, Math.round(x - 24), Math.round(y - 24));
}
