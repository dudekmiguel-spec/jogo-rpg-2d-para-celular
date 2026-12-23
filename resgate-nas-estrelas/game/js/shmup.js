'use strict';
// ===== FASES DE NAVE (entre planetas): joystick com velocidade e aceleração limitadas =====
const SHIP_V = 135;
let SH = null;
const ROCK = [art(20, 20, g => { ell(g, '#8a6a50', 10, 10, 10, 9); ell(g, '#b08a68', 8, 7, 5, 4); ell(g, '#5a4030', 13, 13, 3, 2); ell(g, '#5a4030', 5, 13, 2, 2); }),
              art(11, 11, g => { ell(g, '#8a6a50', 5.5, 5.5, 5.5, 5); ell(g, '#b08a68', 4, 4, 2, 2); ell(g, '#5a4030', 7, 7, 1.5, 1.5); })];
const STARS = Array.from({ length: 90 }, (_, i) => ({ x: hash(i) * 500, y: hash(i + 300) * H, l: i % 3 }));

function shipStats() { const f = petFx(), lv = nivelNave(); return { mhp: 5 + NAVES[lv].hp + (f.hp ? Math.round(f.hp / 20) : 0), dmg: 1.3, fx: f, lv, sup: superUnlocked() }; }
function startShip(ni) {
  const nd = NODES[ni], st = shipStats();
  SH = { ni, nd, t: 0, len: nd.len, st, ship: { x: 90, y: H / 2, vx: 0, vy: 0, w: 30, h: 14, hp: st.mhp, inv: 2, shotT: 0, lvl: 1, petT: 1 }, shots: [], eshots: [], ens: [], items: [], parts: [],
         spawnT: 2, r: mulberry(nd.seed), bossOut: false, done: false, dead: 0, bombs: 2, gems: 0, coins: 0, goldOut: false, flash: 0, shake: 0, fury: 0, sup: 0, tr: null, an: novoAn(), im: null };
  RESULT = null; PAUSED = false; BANNER = { t: 2, s: nd.name };
  playMusic(nd.boss ? 'chefe' : 'espaco'); go('ship');
}
function shBurst(x, y, col, n = 12, sp = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(20, sp); SH.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .7), col }); } }
const shFury = v => { SH.fury = Math.min(100, SH.fury + v * (1 + (SH.st.fx.fury || 0)) * (SH.sup ? .15 : 1)); }, estBtn = () => ({ x: W - SAFE_R - 88, y: H - 26, r: 18 });
const bombBtn = () => ({ x: W - SAFE_R - 36, y: H - 36, r: 22 });

function spawnWave() {
  const r = SH.r, m = SH.nd.m, kind = r(), rocky = SH.nd.bg === 'rocha';
  if (kind < (rocky ? .45 : .2)) { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) SH.ens.push(mkSE('rock', W + 20 + i * 30, 20 + r() * (H - 40), m)); }
  else if (kind < .55) { const y = 30 + r() * (H - 60); for (let i = 0; i < 4; i++) SH.ens.push(mkSE('drone', W + 10 + i * 40, y, m, i * .6)); }
  else if (kind < .75) { for (let i = 0; i < 2; i++) SH.ens.push(mkSE('diver', W + 10, 30 + r() * (H - 60), m)); }
  else { SH.ens.push(mkSE('turret', W + 10, 40 + r() * (H - 80), m)); }
}
function mkSE(k, x, y, m, ph = 0) {
  const base = { rock: [5, 26, 26], drone: [2, 30, 18], diver: [3, 34, 16], turret: [7, 30, 24] }[k];
  return { k, x, y, by: y, w: base[1], h: base[2], hp: base[0] * m, mhp: base[0] * m, t: ph, vx: k === 'rock' ? -40 - Math.random() * 40 : -70, vy: k === 'rock' ? rnd(-15, 15) : 0, fl: 0, shotT: 1.2 };
}
function hitShip() {
  const s = SH.ship; if (s.inv > 0 || SH.dead > 0 || SH.sup || SH.tr) return;
  s.hp--; s.inv = 1.6; sfx('hurt'); SH.shake = .3; shBurst(s.x + 10, s.y + 5, '#ff8040', 14);
  if (s.hp <= 0) { SH.dead = 1.5; sfx('boom'); shBurst(s.x + 10, s.y + 5, '#ffe040', 40, 200); }
}
function killSE(e) { shFury(7);
  shBurst(e.x + e.w / 2, e.y + e.h / 2, e.k === 'rock' ? '#b08a68' : '#ff6080', e.boss ? 60 : 14, e.boss ? 220 : 120); sfx(e.boss ? 'boom' : 'stomp');
  if (e.k === 'rock' && !e.small) for (const d of [-1, 1]) { const s = mkSE('rock', e.x, e.y + d * 6, SH.nd.m); s.w = s.h = 13; s.hp = s.mhp = 2 * SH.nd.m; s.vy = d * 40; s.small = true; SH.ens.push(s); }
  const v = Math.random();
  if (v < .1) SH.items.push({ k: 'pow', x: e.x, y: e.y, w: 10, h: 10 });
  else if (v < .16) SH.items.push({ k: 'heart', x: e.x, y: e.y, w: 8, h: 8 });
  else if (v < .3) SH.items.push({ k: 'gem', x: e.x, y: e.y, w: 8, h: 8 });
  else if (v < .7) SH.items.push({ k: 'coin', x: e.x, y: e.y, w: 8, h: 8 });
  if (e.boss) { SH.boom = 1.6; SH.bx = e.x + e.w / 2; SH.by = e.y + e.h / 2; SH.done = true; setTimeout(shipClear, 2200); }
}
// um tiro acerta: o cruzador tem duas formas, então a primeira derrota vira morfose
function hitSE(e, d) { if (e.dead || (e.boss && SH.morph)) return; e.hp -= d; e.fl = .08; if (e.boss) shFury(.5); if (e.hp > 0) return; if (e.boss && e.form === 'cruzador') { e.hp = 1; SH.eshots = []; SH.ens = SH.ens.filter(q => q === e); SH.morph = { t: 0, e }; sfx('boom'); sfx('charge'); return; } e.dead = 1; killSE(e); }
function shipClear() { if (!SH || scene !== 'ship') return; const first = !S.cleared[SH.nd.id], b = SH.coins + (first ? 100 : 0); S.gems += b; SH.gems += b; S.cleared[SH.nd.id] = true; save(); sfx('win'); RESULT = { t: 0, rows: [[SPR.coin[0], SH.coins], [SPR.gem, '+' + SH.gems], [S.gold[SH.nd.gold] ? SPR.gold : dimmed(SPR.gold), goldCount() + '/3']] }; }

function updateShip(dt) {
  SH.t += dt; if (SH.shake > 0) SH.shake -= dt; if (SH.flash > 0) SH.flash -= dt * 2;
  const s = SH.ship, st = SH.st;
  for (const p of SH.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } SH.parts = SH.parts.filter(p => p.life > 0);
  if (BANNER) { BANNER.t -= dt; if (BANNER.t <= 0) BANNER = null; }
  if (SH.dead > 0) { SH.dead -= dt; if (SH.dead <= 0) RESULT = { t: 0, dead: true }; return; }
  if (SH.boom > 0) { SH.boom -= dt; if (Math.random() < .3) { shBurst(SH.bx + rnd(-50, 50), SH.by + rnd(-30, 30), Math.random() < .5 ? '#ffe040' : '#ff6020', 14, 160); sfx('boom'); SH.shake = .2; } if (SH.boom <= 0) SH.flash = 1; }
  if (SH.morph) { const m = SH.morph; m.t += dt; SH.shake = m.t > 1 ? .1 : 0; if (Math.floor(m.t * 5) !== Math.floor((m.t - dt) * 5)) tone(120 + m.t * 160, 300 + m.t * 260, .16, 'sawtooth', .05); if (m.t >= MORPH_T) { const e = m.e; e.form = 'cruzador2'; e.hp = e.mhp = 150; e.x += e.w / 2 - 50; e.y += e.h / 2 - 38; e.w = 100; e.h = 76; e.shotT = 1; SH.morph = null; SH.flash = .8; sfx('super'); } }
  if (SH.tr) { updShTrans(dt); return; }
  const j = pilot(), k = Math.min(1, dt * 9), bb = bombBtn(), eb = estBtn(), V = SHIP_V * (SH.sup ? 1.45 : 1);
  if (st.sup && !SH.sup && SH.fury >= 100 && !SH.done && !SH.morph && (tapIn(eb.x - eb.r, eb.y - eb.r, eb.r * 2, eb.r * 2) || pressedKey('KeyV'))) { SH.tr = { t: 0 }; SH.eshots = []; sfx('charge'); return; }
  s.vx += (j.x * V - s.vx) * k; s.vy += (j.y * V - s.vy) * k; s.x += s.vx * dt; s.y += s.vy * dt;
  s.x = clamp(s.x, 14 + SAFE_L, W - 70); s.y = clamp(s.y, 20, H - 24);
  // tiro automático
  s.shotT -= dt; s.inv -= dt; s.aim = (s.aim || 0) - dt;
  if (SH.sup) { // a Supernova voa sozinha na frente e a nave segue no piloto automático
    SH.fury -= 7 * dt * (1 - fragCount() * .1); SH.im = animVoo(SH.an, { vx: 80 + s.vx, vy: s.vy, face: 1, dash: 0, aim: -1 }, dt); if (Math.random() < .7) SH.parts.push({ x: s.x + rnd(-6, 6), y: s.y + 7 + rnd(-8, 8), vx: -130, vy: rnd(-10, 10), life: .3, col: Math.random() < .5 ? '#ffe040' : '#ffffff' });
    if (s.shotT <= 0) { s.shotT = .15; s.aim = .2; for (const v of [-50, 0, 50]) SH.shots.push({ x: s.x + 34, y: s.y + 4, vx: 400, vy: v, dmg: 3.2, nova: 1 }); }
    if (SH.fury <= 0) { SH.fury = 0; SH.sup = 0; s.inv = 2; sfx('hurt'); shBurst(s.x + 15, s.y + 7, '#ffe040', 30, 160); }
  } else if (s.shotT <= 0) {
    s.shotT = .16; const y = s.y + 7, x = s.x + 24 + NAVES[st.lv].len;
    for (const [dy, vy, f] of TIROS[st.lv]) SH.shots.push({ x: x - Math.abs(dy) * 1.2, y: y + dy, vx: 330, vy, dmg: st.dmg * f, col: NAVES[st.lv].luz });
    if (st.lv > 1 && (s.mis = (s.mis || 0) - .16) <= 0) { const e = SH.ens.find(q => !q.dead && q.x < W); if (e) { s.mis = st.lv > 2 ? .6 : 1.1; for (const v of st.lv > 2 ? [-120, 120] : [-120]) SH.shots.push({ x: s.x, y, home: e, vx: 160, vy: v, dmg: st.dmg * 2, col: '#ffb040', mis: 1 }); } } // mísseis que perseguem
    if (s.lvl >= 2) { SH.shots.push({ x, y: y - 14 - st.lv * 2, vx: 320, vy: 0, dmg: st.dmg * .7 }); SH.shots.push({ x, y: y + 14 + st.lv * 2, vx: 320, vy: 0, dmg: st.dmg * .7 }); }
    if (s.lvl >= 3) { SH.shots.push({ x, y, vx: 300, vy: -90, dmg: st.dmg * .6 }); SH.shots.push({ x, y, vx: 300, vy: 90, dmg: st.dmg * .6 }); }
  }
  if (st.fx.shoot) { s.petT -= dt; if (s.petT <= 0 && SH.ens.length) { s.petT = .9; const e = SH.ens[0]; SH.shots.push({ x: s.x, y: s.y - 6, home: e, vx: 200, vy: 0, dmg: st.dmg * 1.5, col: PET[S.pet].col }); } }
  if ((tapIn(bb.x - bb.r, bb.y - bb.r, bb.r * 2, bb.r * 2) || pressedKey('KeyC')) && SH.bombs > 0) {
    SH.bombs--; SH.eshots = []; SH.flash = 1; sfx('boom'); for (const e of SH.ens) hitSE(e, e.boss ? 20 : 999);
  }
  // ondas
  if (SH.t < SH.len) { SH.spawnT -= dt; if (SH.spawnT <= 0) { spawnWave(); SH.spawnT = rnd(1.5, 2.5) / (.8 + SH.nd.m * .2); } }
  else if (SH.nd.boss && !SH.bossOut) { SH.bossOut = true; SH.ens.push({ k: 'boss', boss: true, form: 'cruzador', x: W + 20, y: H / 2 - 26, w: 110, h: 52, hp: 120, mhp: 120, t: 0, fl: 0, shotT: 2, n: 0, a: 0 }); sfx('charge'); SH.shake = .6; }
  else if (!SH.nd.boss && !SH.done && SH.ens.length === 0) { SH.done = true; setTimeout(shipClear, 800); }
  // peça dourada (segredo): passa rápido perto da borda, no meio de asteroides
  const gi = SH.nd.gold;
  if (!S.gold[gi] && !SH.goldOut && SH.t > SH.len * .55) {
    SH.goldOut = true; const top = SH.r() < .5, y = top ? 22 : H - 26;
    SH.items.push({ k: 'gold', x: W + 10, y, w: 12, h: 12, vx: -110 });
    for (let i = 0; i < 4; i++) SH.ens.push(mkSE('rock', W + 30 + i * 18, y + (top ? 22 : -22) + rnd(-6, 6), SH.nd.m));
  }
  // inimigos
  for (const e of SH.ens) {
    e.t += dt; e.fl -= dt;
    if (e.k === 'rock') { e.x += e.vx * dt; e.y += e.vy * dt; }
    else if (e.k === 'drone') { e.x += e.vx * dt; e.y = e.by + Math.sin(e.t * 3) * 24; }
    else if (e.k === 'diver') { if (e.x > W - 90) e.x -= 90 * dt; else { if (!e.aim) { const a = Math.atan2(s.y - e.y, s.x - e.x); e.aim = [Math.cos(a) * 150, Math.sin(a) * 150]; } e.x += e.aim[0] * dt; e.y += e.aim[1] * dt; } }
    else if (e.k === 'turret') { if (e.t < 3.5) e.x += (W - 80 - e.x) * dt * 2; else e.x -= 90 * dt; e.shotT -= dt; if (e.shotT <= 0 && e.t < 3.5) { e.shotT = 1; const a = Math.atan2(s.y - e.y, s.x - e.x); SH.eshots.push({ x: e.x, y: e.y + 4, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110 }); } }
    else if (e.boss) {
      if (SH.morph) continue; e.x += (W - 128 - e.x) * dt * 1.4; e.y += (H / 2 - e.h / 2 + Math.sin(e.t * .9) * 56 - e.y) * dt * 3; e.shotT -= dt; e.a = clamp(1 - e.shotT / .6, 0, 1);
      if (e.shotT <= 0) {
        e.n++; const p = e.n % 3, big = e.form === 'cruzador2', cx = e.x + (big ? 30 : 2), cy = e.y + e.h / 2;
        if (p === 0) { const a0 = Math.atan2(s.y - cy, s.x - cx); for (let i = -2; i <= 2; i++) SH.eshots.push({ x: cx, y: cy, vx: Math.cos(a0 + i * .2) * 130, vy: Math.sin(a0 + i * .2) * 130 }); }
        if (p === 1) for (let i = 0; i < (big ? 16 : 12); i++) { const a = i / (big ? 16 : 12) * 6.283; SH.eshots.push({ x: cx + 30, y: cy, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90 }); }
        if (p === 2) for (let i = 0; i < 2; i++) SH.ens.push(mkSE('diver', e.x, e.y + 4 + i * 30, SH.nd.m));
        e.shotT = e.hp < e.mhp / 2 || big ? 1.1 : 1.5; sfx('shot');
      }
    }
    if (!e.dead && !SH.morph && overlap(e, s)) { if (SH.sup && e.boss) { if (!(e.cd > SH.t)) { e.cd = SH.t + .5; hitSE(e, 8); } continue; } hitShip(); if (!e.boss) { e.hp = 0; e.dead = 1; killSE(e); } }
  }
  SH.ens = SH.ens.filter(e => !e.dead && e.x > -60 && e.y > -60 && e.y < H + 60);
  for (const b of SH.shots) {
    if (b.home && !b.home.dead) { const a = Math.atan2(b.home.y + b.home.h / 2 - b.y, b.home.x + b.home.w / 2 - b.x); b.vx += Math.cos(a) * 900 * dt; b.vy += Math.sin(a) * 900 * dt; const sp = Math.hypot(b.vx, b.vy); b.vx = b.vx / sp * 220; b.vy = b.vy / sp * 220; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const e of SH.ens) if (!e.dead && b.x > e.x && b.x < e.x + e.w && b.y > e.y && b.y < e.y + e.h) { hitSE(e, b.dmg); shBurst(b.x, b.y, '#a0ffff', 2, 60); b.x = 9999; break; }
  }
  SH.shots = SH.shots.filter(b => b.x < W + 10 && b.x > -10 && b.y > -10 && b.y < H + 10);
  for (const b of SH.eshots) { b.x += b.vx * dt; b.y += b.vy * dt; if (Math.abs(b.x - s.x - 15) < 13 && Math.abs(b.y - s.y - 7) < 7) { hitShip(); b.x = -99; } }
  SH.eshots = SH.eshots.filter(b => b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < H + 10);
  for (const it of SH.items) {
    it.x += (it.vx || -50) * dt;
    const d = Math.hypot(it.x - s.x - 14, it.y - s.y - 6);
    if (st.fx.magnet && it.k !== 'gold' && d < st.fx.magnet) { it.x += (s.x - it.x) * dt * 4; it.y += (s.y - it.y) * dt * 4; }
    if (d < 20) {
      it.got = 1;
      if (it.k === 'coin') { SH.coins++; shFury(2); sfx('coin'); }
      if (it.k === 'gem') { S.gems += 5; SH.gems += 5; sfx('gem'); }
      if (it.k === 'heart') { s.hp = Math.min(st.mhp, s.hp + 1); sfx('coin'); }
      if (it.k === 'pow') { s.lvl = Math.min(3, s.lvl + 1); sfx('power'); shBurst(s.x + 16, s.y + 6, '#60ff90', 24, 160); }
      if (it.k === 'gold') { S.gold[gi] = 1; save(); sfx('ssr'); BANNER = { t: 3, im: SPR.gold, s: goldCount() + '/3', c: '#ffd040' }; shBurst(it.x, it.y, '#ffe040', 30, 180); }
    }
  }
  SH.items = SH.items.filter(it => !it.got && it.x > -20);
}
// Téo salta da nave, junta energia e explode em luz (o mundo espera)
function updShTrans(dt) {
  const o = SH.tr, s = SH.ship, was = o.t; o.t += dt; const cx = s.x + 15, cy = s.y - 6; if (o.t < TRANS_HIT) { SH.shake = .1; if (Math.random() < .9) { const a = Math.random() * 6.28; SH.parts.push({ x: cx + Math.cos(a) * 70, y: cy + Math.sin(a) * 70, vx: -Math.cos(a) * 180, vy: -Math.sin(a) * 180, life: .38, col: Math.random() < .5 ? '#ffe040' : '#ffffff' }); } }
  if (was < TRANS_HIT && o.t >= TRANS_HIT) { SH.sup = 1; SH.fury = 100; SH.flash = .9; SH.shake = .5; sfx('super'); shBurst(cx, cy, '#ffe040', 70, 280); for (const e of SH.ens) if (!e.boss) hitSE(e, 999); }
  SH.im = o.t < TRANS_HIT ? quadro(o.t > .4 && Math.floor(o.t * o.t * 22) % 2 ? 'super' : 'teo', 'junta', Math.min(15, o.t / TRANS_HIT * 16)) : quadro('super', 'explode', Math.min(11, (o.t - TRANS_HIT) / (TRANS_T - TRANS_HIT) * 12)); if (o.t >= TRANS_T) { SH.tr = null; SH.an = novoAn(); }
}
function drawShip() {
  const nd = SH.nd, t = SH.t, sx = SH.shake > 0 ? Math.round(rnd(-2, 2)) : 0;
  const p = nd.bg === 'ceu' ? clamp(t / (SH.len * .35), 0, 1) : 1;
  bx.fillStyle = nd.bg === 'nebula' ? '#120626' : nd.bg === 'rocha' ? '#0a0610' : '#04040e'; bx.fillRect(0, 0, W, H);
  drawNeb(bx, { nebula: '#b040c8', rocha: '#a05838', ceu: '#3858c0' }[nd.bg], t * 9);
  if (p < 1) { bx.globalAlpha = 1 - p; bands(bx, ['#3070d0', '#4a88e0', '#64a0ea', '#80b8f0', '#a0d0f8', '#c0e4ff'], W, H); const cl = skyClouds(); for (const [v, y] of [[40, 20], [110, 96]]) for (let x = -(t * v % 512); x < W; x += 512) bx.drawImage(cl, x, y); bx.globalAlpha = 1; }
  for (const s of STARS) { const sp = [15, 35, 70][s.l]; bx.fillStyle = s.l === 2 ? '#ffffff' : s.l ? '#a0a8d0' : '#606890'; bx.globalAlpha = p; bx.fillRect(Math.round(((s.x - t * sp) % W + W) % W), Math.round(s.y), s.l === 2 ? 2 : 1, 1); }
  bx.globalAlpha = 1;
  if (nd.bg === 'rocha') for (let i = 0; i < 4; i++) bx.drawImage(ROCK[i % 2], Math.round(((i * 150 - t * 10) % (W + 40) + W + 40) % (W + 40)) - 20, 30 + i * 45);
  const nxt = NODES[SH.ni + 1]; if (nxt && nxt.planet) drawPlanet(bx, W + 60 - clamp(t / SH.len, 0, 1) * 120, H / 2, 50, nxt.planet[0], nxt.planet[1]);
  bx.save(); bx.translate(sx, 0);
  for (const it of SH.items) { const img = { coin: SPR.coin[Math.floor(t * 8) % 3], gem: SPR.gem, heart: SPR.heart, gold: SPR.gold }[it.k]; if (img) bx.drawImage(img, Math.round(it.x), Math.round(it.y)); else { R(bx, '#140c1c', Math.round(it.x) - 1, Math.round(it.y) - 1, 12, 12); R(bx, '#40e060', Math.round(it.x), Math.round(it.y), 10, 10); R(bx, '#fff', Math.round(it.x) + 3, Math.round(it.y) + 2, 4, 6); } if (it.k === 'gold' && Math.floor(t * 8) % 2) R(bx, '#fff', Math.round(it.x) - 2, Math.round(it.y) - 2, 2, 2); }
  for (const e of SH.ens) {
    const x = Math.round(e.x), y = Math.round(e.y);
    if (e.boss) { if (!SH.morph) drawForm(bx, e.form, e.x + e.w / 2, e.y + e.h / 2, { t: e.t, a: e.a }, e.fl > 0 ? 1 : 0); continue; }
    const f2 = Math.floor(e.t * 10), img = e.k === 'rock' ? ROCK[e.small ? 1 : 0] : e.k === 'drone' ? SHIPS.disco[f2 % 4]() : e.k === 'diver' ? SHIPS.dardo[f2 % 2]() : SHIPS.canhao[f2 % 2](), im2 = e.fl > 0 ? white(img) : img;
    if (e.k === 'rock') { bx.save(); bx.translate(x + e.w / 2, y + e.h / 2); bx.rotate(e.t * (e.vy > 0 ? 1 : -1)); bx.drawImage(im2, -e.w / 2 - 2, -e.h / 2 - 2, e.w + 4, e.h + 4); bx.restore(); }
    else { const a = e.k === 'diver' && e.aim ? Math.atan2(e.aim[1], e.aim[0]) + 3.1416 : 0; bx.save(); bx.translate(Math.round(x + e.w / 2), Math.round(y + e.h / 2)); if (a) bx.rotate(a); bx.drawImage(im2, -im2.width / 2, -im2.height / 2); bx.restore(); }
  }
  if (SH.morph) { const e = SH.morph.e; drawMorph(bx, 'cruzador', 'cruzador2', SH.morph.t, e.x + e.w / 2, e.y + e.h / 2); }
  const s = SH.ship;
  if (SH.dead <= 0 && !(s.inv > 0 && Math.floor(t * 20) % 2)) {
    const fora = SH.sup || SH.tr, k = SH.tr ? Math.min(1, SH.tr.t * 3) : 1;
    if (!fora) drawNave(bx, s.x + 15, s.y + 7, 1, SH.st.lv, t, s.vy / SHIP_V * .2); else { bx.globalAlpha = .55; drawNave(bx, s.x + 15 - 62 * (SH.tr ? 0 : 1), s.y + 7 + (SH.tr ? 14 * k : 26 + Math.sin(t * 2) * 5), SH.tr ? 1 : .6, SH.st.lv, t, 0, false); bx.globalAlpha = 1; const X = s.x + 15, Y = s.y + 24 - (SH.tr ? 14 * k : 0); if (SH.sup || SH.tr.t > .3) drawAura(bx, X, Y - 22, SH.an.ang, t, SH.sup ? 1 : (SH.tr.t - .3) / .75); drawGente(bx, SH.im || SPR.boy.idle, X, Y); if (SH.tr && Math.abs(SH.tr.t - TRANS_HIT) < .14) drawGente(bx, SPR.boySuper.white, X, Y); }
    if (S.pet && !fora) drawSpr(bx, PET[S.pet].spr, s.x - 30, s.y - 34 + Math.sin(t * 4) * 2);
  }
  for (const b of SH.shots) { if (b.nova) { novaShot(bx, b.x, b.y, false, t); continue; } if (b.mis) { bx.save(); bx.translate(Math.round(b.x), Math.round(b.y)); bx.rotate(Math.atan2(b.vy, b.vx)); R(bx, OUT, -6, -3, 12, 6); R(bx, '#e8ecf8', -5, -2, 8, 4); R(bx, '#ff4050', 3, -2, 3, 4); R(bx, Math.floor(t * 20) % 2 ? '#ffe040' : '#ff8020', -9, -1, 4, 2); bx.restore(); continue; } const X = Math.round(b.x), Y = Math.round(b.y); R(bx, OUT, X - 6, Y - 2, 12, 5); R(bx, b.col || '#80ffff', X - 5, Y - 1, 10, 3); R(bx, '#ffffff', X - 1, Y, 6, 1); }
  for (const b of SH.eshots) { R(bx, '#140c1c', Math.round(b.x) - 3, Math.round(b.y) - 3, 6, 6); R(bx, '#ff40a0', Math.round(b.x) - 2, Math.round(b.y) - 2, 4, 4); R(bx, '#fff', Math.round(b.x) - 1, Math.round(b.y) - 1, 1, 1); }
  for (const p of SH.parts) { bx.fillStyle = p.col; bx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
  bx.restore();
  if (SH.flash > 0) { bx.fillStyle = `rgba(255,255,255,${clamp(SH.flash, 0, 1)})`; bx.fillRect(0, 0, W, H); }
}
function shipUi() {
  const s = SH.ship, l = SAFE_L + 4;
  drawSprUi((SH.sup ? SPR.boySuper : SPR.boy).face, l + 2, 2, .75); heartsUi(l + 26, 4, s.hp, SH.st.mhp, SH.t); drawSprUi(SPR.coin[Math.floor(SH.t * 6) % 3], l + 26, 17, 1); txt(SH.coins + '', l + 38, 22, 8, '#ffffff');
  const prog = clamp(SH.t / SH.len, 0, 1), b = SH.ens.find(e => e.boss); if (!b) { bar(W / 2 - 40, 10, 120, 4, prog, '#60c0ff'); drawSprUi(nave(SH.st.lv), W / 2 - 60 + prog * 120, 0, .3); } else if (!SH.morph) bar(W / 2 - 60, 10, 160, 6, b.hp / b.mhp, '#ff2050');
  if (btn(W - SAFE_R - 26, 3, 22, 16, 'II', '#404860')) PAUSED = true;
  ctx.globalAlpha = S.gold[SH.nd.gold] ? 1 : .3; drawSprUi(SPR.gold, W - SAFE_R - 44, 5, 1); ctx.globalAlpha = 1;
  if (BANNER) { ctx.globalAlpha = Math.min(1, BANNER.t * 2); if (BANNER.im) { drawSprUi(BANNER.im, W / 2 - 40, 66, 3); txt(BANNER.s, W / 2 + 4, 84, 16, BANNER.c); } else txt(BANNER.s, W / 2, 84, 16, BANNER.c || '#fff', 'center'); ctx.globalAlpha = 1; }
  if (!RESULT && !PAUSED) { drawStick(); if (SH.st.sup) { const e = estBtn(), on = SH.fury >= 100 || SH.sup, pl = on && Math.floor(SH.t * 6) % 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 7); ctx.fillStyle = `rgba(255,220,60,${pl ? .7 : on ? .45 : .15})`; ctx.fill(); ctx.strokeStyle = '#ffe040'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, -1.57, -1.57 + SH.fury / 100 * 6.283); ctx.stroke(); drawSprUi(POWER_ICON.estrela, e.x - 7, e.y - 7, 1.1); } const bb = bombBtn(); ctx.beginPath(); ctx.arc(bb.x, bb.y, bb.r, 0, 7); ctx.fillStyle = SH.bombs ? 'rgba(255,90,90,.35)' : 'rgba(120,120,120,.2)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.stroke(); txt('B', bb.x, bb.y + 1, 8, '#fff', 'center'); for (let k = 0; k < SH.bombs; k++) ell(ctx, '#ff6070', bb.x - 6 + k * 12, bb.y - bb.r - 7, 4, 4); }
  if (PAUSED) pauseUi(() => go('map'));
  if (RESULT) resultUi(RESULT, () => { RESULT = null; go('map'); }, RESULT.dead && (again => { RESULT = null; again ? startShip(SH.ni) : go('map'); }));
}
