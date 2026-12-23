'use strict';
// ===== FASES DE NAVE (entre planetas) =====
let SH = null;
const ROCK = [art(20, 20, g => { ell(g, '#8a6a50', 10, 10, 10, 9); ell(g, '#b08a68', 8, 7, 5, 4); ell(g, '#5a4030', 13, 13, 3, 2); ell(g, '#5a4030', 5, 13, 2, 2); }),
              art(11, 11, g => { ell(g, '#8a6a50', 5.5, 5.5, 5.5, 5); ell(g, '#b08a68', 4, 4, 2, 2); ell(g, '#5a4030', 7, 7, 1.5, 1.5); })];
const SHIP_EN = enemySprites(['#ff4060', '#ffa0b0', '#a01838', '#ffe040']);
const SHIP_EN2 = enemySprites(['#40c0ff', '#a0e8ff', '#1860a0', '#ff40c0']);
const STARS = Array.from({ length: 90 }, (_, i) => ({ x: hash(i) * 500, y: hash(i + 300) * H, l: i % 3 }));
const NEB = art(160, 90, g => { for (let i = 0; i < 14; i++) { g.fillStyle = ['rgba(200,60,220,.5)', 'rgba(90,60,220,.5)', 'rgba(255,90,170,.45)'][i % 3]; g.beginPath(); g.ellipse(20 + hash(i) * 120, 15 + hash(i + 9) * 60, 18 + hash(i + 3) * 25, 10 + hash(i + 5) * 15, 0, 0, 7); g.fill(); } }, null);

function shipStats() { const f = petFx(); return { mhp: 4 + Math.floor(S.armor / 2) + (f.hp ? 1 : 0), dmg: 1 + S.cannon * .5 + (S.lvl - 1) * .15, fx: f }; }
function startShip(ni) {
  const nd = NODES[ni], st = shipStats();
  SH = { ni, nd, t: 0, len: nd.len, st, ship: { x: 50, y: H / 2, w: 18, h: 10, hp: st.mhp, inv: 2, shotT: 0, lvl: 1, petT: 1 }, shots: [], eshots: [], ens: [], items: [], parts: [], texts: [],
         spawnT: 2, r: mulberry(nd.seed), bossOut: false, done: false, dead: 0, bombs: 2, gems: 0, coins: 0, xp: 0, goldOut: false, drag: null, flash: 0, shake: 0 };
  RESULT = null; PAUSED = false; BANNER = { t: 3.5, s: nd.name, sub: 'ARRASTE O DEDO PARA PILOTAR' };
  playMusic(nd.boss ? 'chefe' : 'espaco'); go('ship');
}
function shBurst(x, y, col, n = 12, sp = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(20, sp); SH.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .7), col }); } }
const bombBtn = () => ({ x: W - SAFE_R - 36, y: H - 36, r: 22 });

function spawnWave() {
  const r = SH.r, m = SH.nd.m, kind = r(), rocky = SH.nd.bg === 'rocha';
  if (kind < (rocky ? .45 : .2)) { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) SH.ens.push(mkSE('rock', W + 20 + i * 30, 20 + r() * (H - 40), m)); }
  else if (kind < .55) { const y = 30 + r() * (H - 60); for (let i = 0; i < 5; i++) SH.ens.push(mkSE('drone', W + 10 + i * 22, y, m, i * .6)); }
  else if (kind < .75) { for (let i = 0; i < 2; i++) SH.ens.push(mkSE('diver', W + 10, 30 + r() * (H - 60), m)); }
  else { SH.ens.push(mkSE('turret', W + 10, 40 + r() * (H - 80), m)); }
}
function mkSE(k, x, y, m, ph = 0) {
  const base = { rock: [5, 18, 18, 3], drone: [2, 14, 9, 2], diver: [3, 14, 10, 3], turret: [7, 14, 9, 6] }[k];
  return { k, x, y, by: y, w: base[1], h: base[2], hp: base[0] * m, mhp: base[0] * m, xp: Math.round(base[3] * m), t: ph, vx: k === 'rock' ? -40 - Math.random() * 40 : -70, vy: k === 'rock' ? rnd(-15, 15) : 0, fl: 0, shotT: 1.2 };
}
function hitShip() {
  const s = SH.ship; if (s.inv > 0 || SH.dead > 0) return;
  s.hp--; s.inv = 1.6; sfx('hurt'); SH.shake = .3; shBurst(s.x + 10, s.y + 5, '#ff8040', 14);
  if (s.hp <= 0) { SH.dead = 1.5; sfx('boom'); shBurst(s.x + 10, s.y + 5, '#ffe040', 40, 200); }
}
function killSE(e) {
  shBurst(e.x + e.w / 2, e.y + e.h / 2, e.k === 'rock' ? '#b08a68' : '#ff6080', e.boss ? 60 : 14, e.boss ? 220 : 120); sfx(e.boss ? 'boom' : 'stomp');
  S.xp += e.xp; SH.xp += e.xp; while (S.xp >= xpNeed()) { S.xp -= xpNeed(); S.lvl++; sfx('lvl'); BANNER = { t: 2, s: 'NÍVEL ' + S.lvl + '!', c: '#ffe040' }; }
  if (e.k === 'rock' && e.w > 12) for (const d of [-1, 1]) { const s = mkSE('rock', e.x, e.y + d * 6, SH.nd.m); s.w = s.h = 10; s.hp = s.mhp = 2 * SH.nd.m; s.vy = d * 40; s.small = true; SH.ens.push(s); }
  const v = Math.random();
  if (v < .1) SH.items.push({ k: 'pow', x: e.x, y: e.y, w: 10, h: 10 });
  else if (v < .16) SH.items.push({ k: 'heart', x: e.x, y: e.y, w: 8, h: 8 });
  else if (v < .3) SH.items.push({ k: 'gem', x: e.x, y: e.y, w: 8, h: 8 });
  else if (v < .7) SH.items.push({ k: 'coin', x: e.x, y: e.y, w: 8, h: 8 });
  if (e.boss) { SH.done = true; setTimeout(shipClear, 1500); }
}
function shipClear() { if (!SH || scene !== 'ship') return; const first = !S.cleared[SH.nd.id]; if (first) { S.gems += 100; SH.gems += 100; } S.cleared[SH.nd.id] = true; save(); sfx('win'); RESULT = { first }; }

function updateShip(dt) {
  SH.t += dt; if (SH.shake > 0) SH.shake -= dt; if (SH.flash > 0) SH.flash -= dt * 2;
  const s = SH.ship, st = SH.st;
  for (const p of SH.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } SH.parts = SH.parts.filter(p => p.life > 0);
  for (const t of SH.texts) { t.life -= dt; t.y -= 20 * dt; } SH.texts = SH.texts.filter(t => t.life > 0);
  if (BANNER) { BANNER.t -= dt; if (BANNER.t <= 0) BANNER = null; }
  if (SH.dead > 0) { SH.dead -= dt; if (SH.dead <= 0) RESULT = { dead: true }; return; }
  // pilotagem: teclado ou arrastar o dedo (movimento relativo)
  const k = 170 * dt;
  if (keys.ArrowLeft || keys.KeyA) s.x -= k; if (keys.ArrowRight || keys.KeyD) s.x += k;
  if (keys.ArrowUp || keys.KeyW) s.y -= k; if (keys.ArrowDown || keys.KeyS) s.y += k;
  const bb = bombBtn();
  const t0 = touches.find(p => Math.hypot(p.x - bb.x, p.y - bb.y) > bb.r * 1.4 && !(p.x > W - SAFE_R - 30 && p.y < 48));
  if (t0) { if (SH.drag && SH.drag.id === t0.id) { s.x += (t0.x - SH.drag.x) * 1.5; s.y += (t0.y - SH.drag.y) * 1.5; } SH.drag = { id: t0.id, x: t0.x, y: t0.y }; } else SH.drag = null;
  s.x = clamp(s.x, 8 + SAFE_L, W - 60); s.y = clamp(s.y, 16, H - 14);
  // tiro automático
  s.shotT -= dt; s.inv -= dt;
  if (s.shotT <= 0) {
    s.shotT = .16; const y = s.y + 6, x = s.x + 22;
    SH.shots.push({ x, y, vx: 320, vy: 0, dmg: st.dmg });
    if (s.lvl >= 2) { SH.shots.push({ x, y: y - 5, vx: 320, vy: 0, dmg: st.dmg * .7 }); SH.shots.push({ x, y: y + 5, vx: 320, vy: 0, dmg: st.dmg * .7 }); }
    if (s.lvl >= 3) { SH.shots.push({ x, y, vx: 300, vy: -90, dmg: st.dmg * .6 }); SH.shots.push({ x, y, vx: 300, vy: 90, dmg: st.dmg * .6 }); }
  }
  if (st.fx.shoot) { s.petT -= dt; if (s.petT <= 0 && SH.ens.length) { s.petT = .9; const e = SH.ens[0]; SH.shots.push({ x: s.x, y: s.y - 6, home: e, vx: 200, vy: 0, dmg: st.dmg * 1.5, col: PET[S.pet].col }); } }
  if ((tapIn(bb.x - bb.r, bb.y - bb.r, bb.r * 2, bb.r * 2) || pressedKey('KeyC')) && SH.bombs > 0) {
    SH.bombs--; SH.eshots = []; SH.flash = 1; sfx('boom'); for (const e of SH.ens) { e.hp -= e.boss ? 20 : 999; if (e.hp <= 0 && !e.dead) { e.dead = 1; killSE(e); } }
  }
  // ondas
  if (SH.t < SH.len) { SH.spawnT -= dt; if (SH.spawnT <= 0) { spawnWave(); SH.spawnT = rnd(1.5, 2.5) / (.8 + SH.nd.m * .2); } }
  else if (SH.nd.boss && !SH.bossOut) { SH.bossOut = true; SH.ens.push({ k: 'boss', boss: true, x: W + 20, y: H / 2 - 22, w: 64, h: 40, hp: 160 * SH.nd.m, mhp: 160 * SH.nd.m, xp: 120, t: 0, fl: 0, shotT: 2, n: 0 }); BANNER = { t: 3, s: 'CRUZADOR GLORP!', c: '#ff4060' }; }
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
      e.x += (W - 90 - e.x) * dt; e.y = H / 2 - 22 + Math.sin(e.t * .9) * 60; e.shotT -= dt;
      if (e.shotT <= 0) {
        e.n++; const p = e.n % 3, cx = e.x + 4, cy = e.y + 24;
        if (p === 0) { const a0 = Math.atan2(s.y - cy, s.x - cx); for (let i = -2; i <= 2; i++) SH.eshots.push({ x: cx, y: cy, vx: Math.cos(a0 + i * .2) * 130, vy: Math.sin(a0 + i * .2) * 130 }); }
        if (p === 1) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; SH.eshots.push({ x: cx + 30, y: cy, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90 }); }
        if (p === 2) for (let i = 0; i < 2; i++) SH.ens.push(mkSE('diver', e.x, e.y + 10 + i * 20, SH.nd.m));
        e.shotT = e.hp < e.mhp / 2 ? 1 : 1.5; sfx('shot');
      }
    }
    if (overlap(e, s) && !e.dead) { hitShip(); if (!e.boss) { e.hp = 0; e.dead = 1; killSE(e); } }
  }
  SH.ens = SH.ens.filter(e => !e.dead && e.x > -60 && e.y > -60 && e.y < H + 60);
  for (const b of SH.shots) {
    if (b.home && !b.home.dead) { const a = Math.atan2(b.home.y + b.home.h / 2 - b.y, b.home.x + b.home.w / 2 - b.x); b.vx += Math.cos(a) * 900 * dt; b.vy += Math.sin(a) * 900 * dt; const sp = Math.hypot(b.vx, b.vy); b.vx = b.vx / sp * 220; b.vy = b.vy / sp * 220; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const e of SH.ens) if (!e.dead && b.x > e.x && b.x < e.x + e.w && b.y > e.y && b.y < e.y + e.h) { e.hp -= b.dmg; e.fl = .08; b.x = 9999; if (e.hp <= 0) { e.dead = 1; killSE(e); } break; }
  }
  SH.shots = SH.shots.filter(b => b.x < W + 10 && b.x > -10 && b.y > -10 && b.y < H + 10);
  for (const b of SH.eshots) { b.x += b.vx * dt; b.y += b.vy * dt; if (Math.abs(b.x - s.x - 10) < 9 && Math.abs(b.y - s.y - 6) < 5) { hitShip(); b.x = -99; } }
  SH.eshots = SH.eshots.filter(b => b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < H + 10);
  for (const it of SH.items) {
    it.x += (it.vx || -50) * dt;
    const d = Math.hypot(it.x - s.x - 10, it.y - s.y - 6);
    if (st.fx.magnet && it.k !== 'gold' && d < st.fx.magnet) { it.x += (s.x - it.x) * dt * 4; it.y += (s.y - it.y) * dt * 4; }
    if (d < 14) {
      it.got = 1;
      if (it.k === 'coin') { S.coins += 2; SH.coins += 2; sfx('coin'); }
      if (it.k === 'gem') { S.gems += 5; SH.gems += 5; sfx('gem'); }
      if (it.k === 'heart') { s.hp = Math.min(st.mhp, s.hp + 1); sfx('coin'); }
      if (it.k === 'pow') { s.lvl = Math.min(3, s.lvl + 1); sfx('power'); SH.texts.push({ x: s.x, y: s.y - 6, s: 'TIRO NV' + s.lvl, life: 1, col: '#80ff90' }); }
      if (it.k === 'gold') { S.gold[gi] = 1; save(); sfx('ssr'); BANNER = { t: 3, s: 'PEÇA DOURADA ' + goldCount() + '/3', c: '#ffd040', sub: goldCount() === 3 ? 'HIPERPROPULSOR COMPLETO!' : '' }; shBurst(it.x, it.y, '#ffe040', 30, 180); }
    }
  }
  SH.items = SH.items.filter(it => !it.got && it.x > -20);
}
function drawShip() {
  const nd = SH.nd, t = SH.t, sx = SH.shake > 0 ? Math.round(rnd(-2, 2)) : 0;
  const p = nd.bg === 'ceu' ? clamp(t / (SH.len * .35), 0, 1) : 1;
  bx.fillStyle = nd.bg === 'nebula' ? '#120626' : nd.bg === 'rocha' ? '#0a0610' : '#04040e'; bx.fillRect(0, 0, W, H);
  if (p < 1) { bx.globalAlpha = 1 - p; bands(bx, ['#3070d0', '#4a88e0', '#64a0ea', '#80b8f0', '#a0d0f8', '#c0e4ff'], W, H); for (let i = 0; i < 5; i++) { const x = Math.round(((i * 120 - t * 90) % (W + 80) + W + 80) % (W + 80)) - 40; R(bx, '#fff', x, 30 + i * 35, 40, 8); R(bx, '#fff', x + 8, 25 + i * 35, 22, 5); } bx.globalAlpha = 1; }
  if (nd.bg === 'nebula') bx.drawImage(NEB, Math.round(W - ((t * 8) % (W + 200))), 40);
  for (const s of STARS) { const sp = [15, 35, 70][s.l]; bx.fillStyle = s.l === 2 ? '#ffffff' : s.l ? '#a0a8d0' : '#606890'; bx.globalAlpha = p; bx.fillRect(Math.round(((s.x - t * sp) % W + W) % W), Math.round(s.y), s.l === 2 ? 2 : 1, 1); }
  bx.globalAlpha = 1;
  if (nd.bg === 'rocha') for (let i = 0; i < 4; i++) bx.drawImage(ROCK[i % 2], Math.round(((i * 150 - t * 10) % (W + 40) + W + 40) % (W + 40)) - 20, 30 + i * 45);
  const nxt = NODES[SH.ni + 1]; if (nxt && nxt.planet) drawPlanet(bx, W + 60 - clamp(t / SH.len, 0, 1) * 120, H / 2, 50, nxt.planet[0], nxt.planet[1]);
  bx.save(); bx.translate(sx, 0);
  for (const it of SH.items) { const img = { coin: SPR.coin[Math.floor(t * 8) % 3], gem: SPR.gem, heart: SPR.heart, gold: SPR.gold }[it.k]; if (img) bx.drawImage(img, Math.round(it.x), Math.round(it.y)); else { R(bx, '#140c1c', Math.round(it.x) - 1, Math.round(it.y) - 1, 12, 12); R(bx, '#40e060', Math.round(it.x), Math.round(it.y), 10, 10); R(bx, '#fff', Math.round(it.x) + 3, Math.round(it.y) + 2, 4, 6); } if (it.k === 'gold' && Math.floor(t * 8) % 2) R(bx, '#fff', Math.round(it.x) - 2, Math.round(it.y) - 2, 2, 2); }
  for (const e of SH.ens) {
    const x = Math.round(e.x), y = Math.round(e.y);
    if (e.k === 'rock') bx.drawImage(e.small || e.w <= 12 ? ROCK[1] : ROCK[0], x - 1, y - 1);
    else if (e.k === 'drone') bx.drawImage(SHIP_EN.drone, x - 1, y);
    else if (e.k === 'diver') drawSpr(bx, SHIP_EN2.diver, x - 1, y - 1, true);
    else if (e.k === 'turret') bx.drawImage(SHIP_EN2.drone, x - 1, y);
    else if (e.boss) { bx.drawImage(SPR.cruzador, x - 4, y - 2); }
    if (e.fl > 0) { bx.globalAlpha = .7; bx.fillStyle = '#fff'; bx.fillRect(x, y, e.w, e.h); bx.globalAlpha = 1; }
  }
  const s = SH.ship;
  if (SH.dead <= 0 && !(s.inv > 0 && Math.floor(t * 20) % 2)) {
    const fl = Math.floor(t * 20) % 2; R(bx, '#ff8000', Math.round(s.x) - 6 - fl * 2, Math.round(s.y) + 5, 6 + fl * 2, 4); R(bx, '#ffe040', Math.round(s.x) - 3, Math.round(s.y) + 6, 3, 2);
    bx.drawImage(SPR.ship, Math.round(s.x) - 2, Math.round(s.y) - 2);
    if (S.pet) drawSpr(bx, PET[S.pet].spr, s.x - 4, s.y - 12 + Math.sin(t * 4) * 2);
  }
  for (const b of SH.shots) { R(bx, b.col || '#80ffff', Math.round(b.x) - 3, Math.round(b.y) - 1, 6, 2); R(bx, '#fff', Math.round(b.x), Math.round(b.y) - 1, 2, 2); }
  for (const b of SH.eshots) { R(bx, '#140c1c', Math.round(b.x) - 3, Math.round(b.y) - 3, 6, 6); R(bx, '#ff40a0', Math.round(b.x) - 2, Math.round(b.y) - 2, 4, 4); R(bx, '#fff', Math.round(b.x) - 1, Math.round(b.y) - 1, 1, 1); }
  for (const p of SH.parts) { bx.fillStyle = p.col; bx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
  bx.restore();
  if (SH.flash > 0) { bx.fillStyle = `rgba(255,255,255,${clamp(SH.flash, 0, 1)})`; bx.fillRect(0, 0, W, H); }
}
function shipUi() {
  const s = SH.ship, l = SAFE_L + 4, r = W - SAFE_R - 4;
  for (const t of SH.texts) txt(t.s, Math.round(t.x), Math.round(t.y), 8, t.col, 'center');
  panel(l, 4, 18 + SH.st.mhp * 11, 18); for (let i = 0; i < SH.st.mhp; i++) { if (i < s.hp) drawSprUi(SPR.heart, l + 6 + i * 11, 9, 1); else { ctx.fillStyle = '#402030'; ctx.fillRect(l + 7 + i * 11, 10, 6, 5); } }
  const prog = clamp(SH.t / SH.len, 0, 1); bar(W / 2 - 70, 8, 140, 4, prog, '#60c0ff'); drawSprUi(SPR.ship, W / 2 - 76 + prog * 140, 4, .5);
  panel(r - 120, 4, 120, 18); txt('♦' + S.gems, r - 114, 14, 8, '#80f0ff'); txt('●' + S.coins, r - 56, 14, 8, '#ffd040');
  if (btn(r - 22, 26, 22, 18, 'II', '#404860')) PAUSED = true;
  if (!S.gold[SH.nd.gold]) txt('¤ PEÇA DOURADA ESCONDIDA', W / 2, 22, 8, '#c09030', 'center');
  const b = SH.ens.find(e => e.boss); if (b) bar(W / 2 - 90, 30, 180, 5, b.hp / b.mhp, '#ff2050');
  if (BANNER) { ctx.globalAlpha = Math.min(1, BANNER.t * 2); txt(BANNER.s, W / 2, 96, 16, BANNER.c || '#fff', 'center'); if (BANNER.sub) txt(BANNER.sub, W / 2, 116, 8, '#fff', 'center'); ctx.globalAlpha = 1; }
  if (!RESULT && !PAUSED) { const bb = bombBtn(); ctx.beginPath(); ctx.arc(bb.x, bb.y, bb.r, 0, 7); ctx.fillStyle = SH.bombs ? 'rgba(255,90,90,.35)' : 'rgba(120,120,120,.2)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.stroke(); txt('B×' + SH.bombs, bb.x, bb.y + 1, 8, '#fff', 'center'); }
  if (PAUSED) pauseUi(() => go('map'));
  if (RESULT) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
    if (RESULT.dead) {
      panel(W / 2 - 110, 50, 220, 120, '#300818', '#ff5070', '#a02040'); txt('NAVE DESTRUÍDA!', W / 2, 74, 16, '#ff5070', 'center');
      if (btn(W / 2 - 90, 100, 180, 24, 'TENTAR DE NOVO', '#20a050')) startShip(SH.ni);
      if (btn(W / 2 - 90, 132, 180, 24, 'VOLTAR AO MAPA', '#506080')) go('map');
    } else {
      panel(W / 2 - 130, 40, 260, 140, '#101848', '#ffe040', '#c08000'); txt('DESTINO ALCANÇADO!', W / 2, 60, 16, '#ffe040', 'center');
      txt('♦ +' + SH.gems + '   ● +' + SH.coins + '   XP +' + SH.xp, W / 2, 86, 8, '#fff', 'center');
      txt(S.gold[SH.nd.gold] ? '¤ PEÇA DOURADA OK (' + goldCount() + '/3)' : '¤ A PEÇA DOURADA ESCAPOU...', W / 2, 106, 8, S.gold[SH.nd.gold] ? '#ffd040' : '#8888a0', 'center');
      if (RESULT.first) txt('PRIMEIRA VEZ: +100♦', W / 2, 124, 8, '#80f0ff', 'center');
      if (btn(W / 2 - 60, 144, 120, 24, 'CONTINUAR', '#20a050')) { RESULT = null; go('map'); }
    }
  }
}
