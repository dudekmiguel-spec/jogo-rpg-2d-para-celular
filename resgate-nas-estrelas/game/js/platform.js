'use strict';
// ===== FASES DE PLATAFORMA =====
const GRAV = 900, JV = 350;
let L = null, P = null, DLG = null, PAUSED = false, RESULT = null, BANNER = null, END = null;
const CACHE = {};
const ETYPE = {
  blob: { w: 15, h: 12, hp: 10, atk: 8, xp: 4, spd: 30 },
  rat: { w: 17, h: 11, hp: 9, atk: 7, xp: 4, spd: 42 },
  spiky: { w: 16, h: 12, hp: 16, atk: 10, xp: 7, spd: 22 },
  hopper: { w: 15, h: 13, hp: 12, atk: 9, xp: 6, spd: 0 },
  drone: { w: 18, h: 12, hp: 8, atk: 7, xp: 5, spd: 45 },
  garra: { w: 40, h: 40, dx: -5, dy: -4, hp: 150, atk: 14, xp: 80 },
  imperador: { w: 40, h: 44, dx: -7, dy: -6, hp: 260, atk: 16, xp: 150 },
};

function themeAssets(key) {
  if (!CACHE[key]) { const th = THEMES[key]; CACHE[key] = { tiles: makeTiles(th, key), bg: makeBg(key, th), es: enemyArt(th.en), ds: enemyArt(th.drone) }; }
  return CACHE[key];
}
function normChunk(c) { const w = Math.max(...c.map(r => r.length)), rows = c.map(r => r.padEnd(w, '.')); while (rows.length < LH) rows.unshift('.'.repeat(w)); return rows; }
function arenaRows(final) {
  const w = 28, rows = [];
  for (let y = 0; y < LH; y++) rows.push(y >= LH - 2 ? '#'.repeat(w) : '.'.repeat(w - 1) + '#');
  const set = (x, y, s) => { rows[y] = rows[y].slice(0, x) + s + rows[y].slice(x + s.length); };
  set(5, LH - 6, '----'); set(18, LH - 6, '----'); set(11, LH - 9, '-----'); set(21, LH - 3, 'B');
  if (final) set(24, LH - 11, 'M');
  return rows;
}
function buildRows(ni) {
  const nd = NODES[ni], r = mulberry(nd.seed), parts = [CH.start];
  const sIdx = 2 + Math.floor(nd.n * .35), mid = Math.floor(nd.n / 2);
  const partAt = nd.parts ? Array.from({ length: nd.parts }, (_, i) => Math.floor(i * nd.n / nd.parts)) : [];
  for (let i = 0; i < nd.n; i++) {
    if (i === sIdx) parts.push(CH.secret);
    if (i === mid) parts.push(CH.check);
    if (i === Math.floor(nd.n * .7) && singerHere(nd.id)) parts.push(CH.palco);
    let c = POOL[Math.floor(r() * POOL.length)].slice();
    if (ni >= 4) c = c.map(row => row.replace(/s/g, () => { const v = r(); return v < .2 ? 'z' : v < .4 ? 'f' : 's'; }));
    if (partAt.includes(i)) {
      let done = false;
      c = c.map(row => { if (!done && row.includes('o')) { done = true; return row.replace('o', 'g'); } return row; });
      if (!done) c[c.length - 3] = c[c.length - 3].slice(0, 6) + 'g' + c[c.length - 3].slice(7);
    }
    if (i % 2 === 0 || hash(i * 3.7 + nd.seed) < .3) { let put = false; c = c.map(row => { if (!put && row.includes('o')) { put = true; const k = row.lastIndexOf('o'); return row.slice(0, k) + 'U' + row.slice(k + 1); } return row; }); }
    parts.push(c);
  }
  parts.push(nd.boss ? arenaRows(nd.boss === 'imperador') : CH.exit);
  const rows = Array(LH).fill('');
  let arenaX = null;
  for (const p of parts) { if (p === parts[parts.length - 1] && nd.boss) arenaX = rows[0].length; normChunk(p).forEach((row, i) => rows[i] += row); }
  rows.arenaX = arenaX;
  return rows;
}

function makeEnemy(k, cx, cy, m) {
  const t = ETYPE[k], e = { k, x: cx + (16 - t.w) / 2, y: cy + 16 - t.h, w: t.w, h: t.h, vx: -(t.spd || 0), vy: 0, hp: t.hp * m, mhp: t.hp * m, atk: t.atk * m, xp: Math.round(t.xp * m), fl: 0, t: Math.random() * 5 };
  if (k === 'drone') { e.y = cy + 4; e.by = e.y; e.vx = 0; }
  if (k === 'hopper') e.jt = 1 + Math.random();
  if (t.w >= 40) { e.boss = true; e.x = cx - 12; e.y = cy + 16 - t.h; e.hp = e.mhp = t.hp; e.atk = t.atk; e.st = 'idle'; e.stT = 1.5; e.n = 0; e.active = false; }
  return e;
}

function startPlat(ni) {
  const nd = NODES[ni], A = themeAssets(nd.theme), rows = buildRows(ni), m = nd.m;
  L = { ni, nd, th: THEMES[nd.theme], A, w: rows[0].length, grid: [], ents: [], items: [], shots: [], parts: [], texts: [], cam: 0, camY: LH * T - VH,
        t: 0, deaths: 0, gems: 0, coins: 0, xp: 0, shake: 0, arenaX: rows.arenaX, lock: false, partsGot: 0, fragGot: false, phase2: false, infinite: false, flash: 0 };
  if (!S.parts[nd.id] && nd.parts) S.parts[nd.id] = Array(nd.parts).fill(0);
  let px = 40, py = 0, partId = 0;
  for (let y = 0; y < LH; y++) {
    const row = [];
    for (let x = 0; x < rows[y].length; x++) {
      const c = rows[y][x], cx = x * T, cy = y * T;
      row.push(c === '#' ? 1 : c === '=' ? 2 : c === '-' ? 3 : c === '^' ? 4 : 0);
      if (c === 'P') { px = cx + 2; py = cy + 16 - 28; }
      else if (c === 'o') L.items.push({ k: 'coin', x: cx + 4, y: cy + 4, w: 8, h: 8 });
      else if (c === '*') L.items.push({ k: 'gem', x: cx + 4, y: cy + 4, w: 8, h: 8 });
      else if (c === 'g') { const id = partId++; if (!S.parts[nd.id][id]) L.items.push({ k: 'part', id, x: cx + 2, y: cy + 2, w: 12, h: 12 }); }
      else if (c === 'X') { if (!S.frags[nd.frag]) L.items.push({ k: 'frag', x: cx + 2, y: cy + 2, w: 12, h: 11 }); }
      else if (c === 'Q') L.items.push({ k: 'crate', x: cx + 1, y: cy + 4, w: 14, h: 12 });
      else if (c === 'U') L.items.push({ k: 'power', pw: POWER_ROLL[Math.floor(hash(x * 7.3 + y * 1.9 + ni * 13) * POWER_ROLL.length)], x: cx - 1, y: cy - 2, w: 18, h: 18 });
      else if (c === 'C') L.items.push({ k: 'check', x: cx + 6, y: cy - 8, w: 6, h: 24 });
      else if (c === 'E') L.items.push({ k: 'exit', x: cx, y: cy - 16, w: 16, h: 32 });
      else if (c === 'M') L.items.push({ k: 'cage', x: cx, y: cy, w: 40, h: 40 });
      else if (c === 'N') { const id = singerHere(nd.id); if (id) L.items.push({ k: 'singer', id, x: cx - 4, y: cy - 20, w: 24, h: 36 }); }
      else if (c === 's') L.ents.push(makeEnemy(L.th.walker, cx, cy, m));
      else if (c === 'd') L.ents.push(makeEnemy('drone', cx, cy, m));
      else if (c === 'z') L.ents.push(makeEnemy('spiky', cx, cy, m));
      else if (c === 'f') L.ents.push(makeEnemy('hopper', cx, cy, m));
      else if (c === 'B') L.ents.push(makeEnemy(nd.boss, cx, cy, m));
    }
    L.grid.push(row);
  }
  const s = pstats();
  P = { x: px, y: py, w: 12, h: 28, vx: 0, vy: 0, face: 1, hp: s.mhp, fury: 0, inv: 1, atkT: 0, atkCD: 0, coy: 0, jb: 0, jumps: 0, ground: false,
        safeX: px, safeY: py, sx: px, sy: py, s, prevJ: false, prevA: false, holdK: 0, super: false, dead: 0, anim: 0, hit: new Set(),
        shieldOn: !!s.fx.shield, shieldT: 0, turboT: 0, starT: 0, magT: 0, petX: px - 12, petY: py - 10, petT: 1 };
  DLG = null; PAUSED = false; RESULT = null; BANNER = null; L.card = 0;
  playMusic(L.th.music);
  go('play');
}

// ---------- física ----------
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
    for (let tx = x0; tx <= x1; tx++) { const t = tileAt(tx, ty); if (isSolid(t) || (oneway && t === 3 && prevBottom <= ty * T + .5 && !o.drop)) { o.y = ty * T - o.h; o.vy = 0; o.ground = true; break; } }
  } else if (o.vy < 0) {
    const ty = Math.floor(o.y / T);
    for (let tx = x0; tx <= x1; tx++) if (isSolid(tileAt(tx, ty))) { o.y = (ty + 1) * T; o.vy = 0; break; }
  }
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ---------- efeitos ----------
function burst(x, y, col, n = 10, sp = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(20, sp); L.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rnd(.3, .7), col, s: Math.random() < .5 ? 1 : 2 }); } }
function ftext(x, y, s, col = '#fff') { L.texts.push({ x, y, s, col, life: 1 }); }

// ---------- controles de toque ----------
function ctrlLayout() {
  const l = SAFE_L + 6, r = W - SAFE_R - 6;
  return { left: { x: l + 26, y: H - 34, r: 22 }, right: { x: l + 78, y: H - 34, r: 22 }, down: { x: l + 52, y: H - 76, r: 14 },
           jump: { x: r - 28, y: H - 40, r: 25 }, atk: { x: r - 84, y: H - 28, r: 20 }, star: { x: r - 74, y: H - 82, r: 18 } };
}
function held(name) { const c = ctrlLayout()[name]; return touches.some(p => Math.hypot(p.x - c.x, p.y - c.y) < c.r * 1.35); }
function input() {
  return { l: keys.ArrowLeft || keys.KeyA || held('left'), r: keys.ArrowRight || keys.KeyD || held('right'), d: keys.ArrowDown || keys.KeyS || held('down'),
           j: keys.Space || keys.KeyZ || keys.ArrowUp || keys.KeyW || held('jump'), a: keys.KeyX || keys.KeyJ || held('atk'), k: keys.KeyC || keys.KeyK || held('star') };
}

// ---------- combate ----------
function hurtPlayer(dmg, fromX) {
  if (P.inv > 0 || P.dead > 0 || P.super || P.starT > 0) return;
  if (P.shieldOn) { P.shieldOn = false; P.shieldT = P.s.fx.shield; P.inv = 1; sfx('hit'); burst(P.x + 5, P.y + 11, '#80f0ff', 14); return; }
  dmg = Math.max(1, Math.round(dmg));
  P.hp -= dmg; P.inv = 1.2; P.vy = -200; P.hurtT = .45; P.ball = false; P.vx = (P.x < fromX ? -1 : 1) * 150;
  ftext(P.x, P.y - 4, '-' + dmg, '#ff5070'); sfx('hurt'); L.shake = .25;
  if (P.hp <= 0) killPlayer();
}
function killPlayer() { P.hp = 0; P.dead = 1.4; P.super = false; L.deaths++; burst(P.x + 5, P.y + 11, '#e02838', 30, 170); sfx('boom'); }
function respawn() { P.x = P.safeX = P.sx; P.y = P.safeY = P.sy; P.vx = P.vy = 0; P.hp = P.s.mhp; P.inv = 2; P.dead = 0; if (L.infinite) { P.super = true; P.fury = 100; } }
function addFury(v) { P.fury = Math.min(100, P.fury + v * (1 + (P.s.fx.fury || 0))); }
function damageEnemy(e, dmg) {
  if (e.hp <= 0) return;
  if (e.boss && !e.active) return;
  const crit = Math.random() < .1; if (crit) dmg *= 2;
  dmg = Math.max(1, Math.round(dmg)); e.hp -= dmg; e.fl = .12;
  if (!e.boss) { e.vx = (e.x > P.x ? 1 : -1) * 100; if (e.k !== 'drone') e.vy = -120; }
  ftext(e.x + e.w / 2, e.y - 4, (crit ? 'CRIT ' : '') + dmg, crit ? '#ffe040' : '#ffffff');
  addFury(3); sfx('hit');
  if (e.hp <= 0) {
    burst(e.x + e.w / 2, e.y + e.h / 2, L.th.en[0], e.boss ? 60 : 16, e.boss ? 220 : 120); sfx(e.boss ? 'boom' : 'stomp');
    gainXp(e.xp); addFury(10);
    for (let i = 0; i < (e.boss ? 12 : 2); i++) L.items.push({ k: 'coin', x: e.x + e.w / 2, y: e.y, w: 8, h: 8, vx: rnd(-70, 70), vy: rnd(-240, -140), phys: true });
    if (Math.random() < .12) L.items.push({ k: 'gem', x: e.x + e.w / 2, y: e.y, w: 8, h: 8, vx: rnd(-40, 40), vy: -200, phys: true });
    if (Math.random() < .12) L.items.push({ k: 'heart', x: e.x + e.w / 2, y: e.y, w: 7, h: 7, vx: rnd(-40, 40), vy: -180, phys: true });
    if (e.boss) bossDefeated(e);
  }
}
function gainXp(n) {
  S.xp += n; L.xp += n;
  while (S.xp >= xpNeed()) {
    S.xp -= xpNeed(); S.lvl++; sfx('lvl');
    const old = P.s; P.s = pstats(); P.hp += P.s.mhp - old.mhp;
    BANNER = { t: 2, s: 'NÍVEL ' + S.lvl + '!', c: '#ffe040' };
  }
}
function transform() {
  P.super = true; P.fury = 100; sfx('super'); L.shake = .6; L.flash = 1; P.inv = 1;
  burst(P.x + 5, P.y + 11, '#ffe040', 60, 240); BANNER = { t: 2.5, s: 'FORMA SUPERNOVA!', c: '#fff060' };
}
function spinAttack() {
  if (P.super) { // rajada estelar
    if (P.fury < 12 && !L.infinite) return; if (!L.infinite) P.fury -= 12;
    L.shots.push({ p: 1, x: P.x + 5 + P.face * 8, y: P.y + 10, vx: P.face * 360, vy: 0, r: 7, dmg: P.s.atk * 5, life: 1, col: '#fff060', big: true }); sfx('power'); return;
  }
  if (P.fury < 30) return;
  P.fury -= 30; P.spinT = .4; sfx('spin');
  L.parts.push({ ring: 1, x: P.x + 5, y: P.y + 11, r: 6, life: .35, col: '#ffffff' });
  for (const e of L.ents) if (e.hp > 0 && Math.hypot(e.x + e.w / 2 - P.x - 5, e.y + e.h / 2 - P.y - 11) < 48) damageEnemy(e, P.s.atk * 2.5);
  for (const it of L.items) if (it.k === 'crate' && !it.open && Math.hypot(it.x - P.x, it.y - P.y) < 48) openCrate(it);
}

// ---------- atualização ----------
function updatePlat(dt) {
  L.t += dt; if (L.shake > 0) L.shake -= dt; if (L.flash > 0) L.flash -= dt * 2;
  const inp = input(), s = P.s;
  if (L.card < CARD_T) { L.card += dt; if (L.card < CARD_LOCK) { updFx(dt); return; } }
  if (L.goal) { L.goal.t += dt; P.vx *= .9; P.vy = Math.min(P.vy + GRAV * dt, 480); moveBody(P, dt); updFx(dt); if (L.goal.t > 1.6 && !RESULT) stageClear(); return; }
  if (P.dead > 0) { P.dead -= dt; if (P.dead <= 0) respawn(); updFx(dt); return; }
  const sup = P.super, maxs = 140 * s.spd * (sup ? 1.4 : 1) * (P.turboT > 0 ? 1.45 : 1), dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (dir) P.face = dir;
  const acc = P.ground ? 900 : 650, dec = P.ground ? 1300 : 350;
  if (dir) { if (P.vx * dir < 0) P.vx += dir * dec * 1.3 * dt; else P.vx = clamp(P.vx + dir * acc * dt, -maxs, maxs); }
  else { const d = dec * dt; P.vx = Math.abs(P.vx) <= d ? 0 : P.vx - Math.sign(P.vx) * d; }
  if (Math.abs(P.vx) > maxs) P.vx = Math.sign(P.vx) * maxs;
  P.vy = Math.min(P.vy + GRAV * dt, 480);
  P.coy = P.ground ? .1 : P.coy - dt;
  if (inp.j && !P.prevJ) P.jb = .12; else P.jb -= dt;
  const jv = JV * (sup ? 1.15 : 1), extra = (s.dj ? 1 : 0) + (sup ? 1 : 0);
  if (P.jb > 0 && P.coy > 0) { P.vy = -jv; P.jb = 0; P.coy = 0; P.jumps = 0; P.ball = true; sfx('jump'); }
  else if (P.jb > 0 && P.coy <= 0 && P.jumps < extra) { P.vy = -jv * .9; P.jb = 0; P.jumps++; sfx('jump'); burst(P.x + 5, P.y + 22, sup ? '#ffe040' : '#ffffff', 8, 60); }
  if (!inp.j && P.vy < -150) P.vy = -150;
  P.drop = inp.d; P.prevBottom = P.y + P.h;
  moveBody(P, dt);
  if (P.ground) { P.jumps = 0; P.ball = false; }
  P.anim += Math.abs(P.vx) * dt / 9; if (P.hurtT > 0) P.hurtT -= dt;
  // arena do chefe
  if (L.arenaX !== null) {
    const ax = L.arenaX * T;
    if (!L.lock && P.x > ax + 40) { L.lock = true; const b = L.ents.find(e => e.boss); if (b) b.active = true; playMusic('chefe'); BANNER = { t: 2.5, s: L.nd.boss === 'garra' ? 'ALIEN BATEDOR!' : 'IMPERADOR GLORX!', c: '#ff4060' }; }
    if (L.lock && P.x < ax + 2) { P.x = ax + 2; if (P.vx < 0) P.vx = 0; }
  }
  // ataque com a chave inglesa
  P.atkCD -= dt; P.atkT -= dt; if (P.spinT > 0) P.spinT -= dt;
  if (inp.a && !P.prevA && P.atkCD <= 0) {
    P.atkT = .18; P.atkCD = .28; P.hit = new Set(); sfx('shot');
    if (sup) L.shots.push({ p: 1, x: P.x + 5 + P.face * 10, y: P.y + 11, vx: P.face * 300, vy: 0, r: 4, dmg: P.s.atk * 1.5, life: .5, col: '#ffe040' });
  }
  if (P.atkT > 0) {
    const hb = { x: P.face > 0 ? P.x + P.w - 2 : P.x - 20, y: P.y + 3, w: 22, h: 18 };
    for (const e of L.ents) if (e.hp > 0 && !P.hit.has(e) && overlap(hb, e)) { P.hit.add(e); damageEnemy(e, P.s.atk * (sup ? 2 : 1)); }
    for (const it of L.items) if (it.k === 'crate' && !it.open && overlap(hb, it)) openCrate(it);
    for (const it of L.items) if (it.k === 'power' && !it.got && overlap(hb, it)) { it.got = 1; grabPower(it); }
  }
  // ★: toque = giro / rajada; segurar com fúria cheia = transformação
  if (inp.k) {
    P.holdK += dt;
    if (P.s.sup && !sup && P.fury >= 100 && P.holdK > .1) { if (Math.random() < .5) burst(P.x + 5, P.y + 22, '#ffe040', 2, 80); if (P.holdK >= .9) { transform(); P.holdK = -99; } }
  } else { if (P.holdK > 0 && P.holdK < .3) spinAttack(); P.holdK = 0; }
  if (P.super) { if (!L.infinite) P.fury -= 6 * dt * (fragCount() === 6 ? .5 : 1); if (P.fury <= 0) { P.super = false; P.fury = 0; P.inv = 1; } if (Math.random() < .6) L.parts.push({ x: P.x + rnd(-2, 12), y: P.y + rnd(0, 22), vx: 0, vy: -60, life: .4, col: Math.random() < .5 ? '#ffe040' : '#ffffff', s: 1 }); }
  P.prevJ = inp.j; P.prevA = inp.a; P.inv -= dt;
  for (const k of ['turboT', 'starT', 'magT']) if (P[k] > 0) { P[k] -= dt; if (P[k] <= 0) sfx('click'); }
  if (P.starT > 0 && Math.random() < .5) L.parts.push({ x: P.x + rnd(-4, 14), y: P.y + rnd(-4, 26), vx: 0, vy: -30, life: .35, s: 2, col: ['#ff60c0', '#ffe040', '#60f0ff', '#ffffff'][Math.floor(Math.random() * 4)] });
  if (P.turboT > 0 && Math.abs(P.vx) > 60 && Math.random() < .5) L.parts.push({ x: P.x + 6 - P.face * 8, y: P.y + 24 + rnd(0, 4), vx: -P.face * 40, vy: -10, life: .3, s: 2, col: '#ffffff' });
  // escudo do robô
  if (s.fx.shield && !P.shieldOn) { P.shieldT -= dt; if (P.shieldT <= 0) P.shieldOn = true; }
  updatePet(dt);
  // chão seguro / espinhos / buracos
  const fx0 = Math.floor((P.x + 2) / T), fx1 = Math.floor((P.x + P.w - 2) / T);
  if (P.ground) { const ty = Math.floor((P.y + P.h + 1) / T); let ok = true; for (let x = fx0 - 2; x <= fx1 + 2; x++) ok = ok && isSolid(tileAt(x, ty)); if (ok) { P.safeX = P.x; P.safeY = P.y; } } // 2 blocos de folga: renascer com espaço pra correr
  let fell = P.y > LH * T + 20;
  const fy = Math.floor((P.y + P.h - 3) / T);
  for (let tx = fx0; tx <= fx1; tx++) if (tileAt(tx, fy) === 4) fell = true;
  if (fell) {
    if (P.super && P.y < LH * T) { P.vy = -JV; }
    else {
      if (P.inv <= 0) { const d = Math.round(P.s.mhp * .2); P.hp -= d; ftext(P.x, P.y - 4, '-' + d, '#ff5070'); sfx('hurt'); L.shake = .2; }
      if (P.hp <= 0) killPlayer(); else { P.x = P.safeX; P.y = P.safeY; P.vx = P.vy = 0; P.inv = 1.2; }
    }
  }
  updEnemies(dt, inp); updItems(dt); updFx(dt);
  // câmera
  const minX = L.lock ? L.arenaX * T : 0;
  const tx = clamp(P.x + 5 - VW / 2 + P.face * 20, minX, Math.max(minX, L.w * T - VW)), ty = clamp(P.y - VH * .55, 0, LH * T - VH);
  L.cam += (tx - L.cam) * Math.min(1, dt * 7); L.camY += (ty - L.camY) * Math.min(1, dt * 5);
}
function updatePet(dt) {
  const f = P.s.fx; if (!S.pet) return;
  const tx = P.x + 5 - P.face * 16 - 4, ty = P.y - 8 + Math.sin(L.t * 4) * 3;
  P.petX += (tx - P.petX) * Math.min(1, dt * 6); P.petY += (ty - P.petY) * Math.min(1, dt * 6);
  if (f.shoot) {
    P.petT -= dt;
    if (P.petT <= 0) {
      let best = null, bd = 140;
      for (const e of L.ents) if (e.hp > 0 && (!e.boss || e.active)) { const d = Math.hypot(e.x - P.petX, e.y - P.petY); if (d < bd) { bd = d; best = e; } }
      if (best) { const a = Math.atan2(best.y + best.h / 2 - P.petY - 4, best.x + best.w / 2 - P.petX - 4); L.shots.push({ p: 1, x: P.petX + 4, y: P.petY + 4, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 2, dmg: P.s.atk * .7, life: 1, col: PET[S.pet].col }); P.petT = 1.3; }
    }
  }
}
function updEnemies(dt, inp) {
  for (const e of L.ents) {
    if (e.hp <= 0) continue;
    e.fl -= dt; e.t += dt; if (e.cd > 0) e.cd -= dt;
    const tp = ETYPE[e.k];
    if (e.k === 'blob' || e.k === 'rat' || e.k === 'spiky') {
      const base = tp.spd;
      if (Math.abs(e.vx) > base * 1.2) e.vx *= .9; else if (Math.abs(e.vx) < 3) e.vx = -base; else e.vx = Math.sign(e.vx) * base;
      e.vy = Math.min(e.vy + GRAV * dt, 450); moveBody(e, dt);
      if (e.wall) e.vx = -(e.vx || base);
      if (e.ground) { const ax = e.vx > 0 ? e.x + e.w + 1 : e.x - 1; if (!isSolid(tileAt(Math.floor(ax / T), Math.floor((e.y + e.h + 2) / T))) && tileAt(Math.floor(ax / T), Math.floor((e.y + e.h + 2) / T)) !== 3) e.vx = -e.vx; }
    } else if (e.k === 'hopper') {
      e.vy = Math.min(e.vy + GRAV * dt, 450); moveBody(e, dt);
      if (e.ground) { e.vx *= .8; e.jt -= dt; if (e.jt <= 0 && Math.abs(P.x - e.x) < 180) { e.vy = -300; e.vx = Math.sign(P.x - e.x) * 70; e.jt = 1.2 + Math.random() * .6; } }
    } else if (e.k === 'drone') {
      const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy);
      if (d < 150) { e.x += dx / d * tp.spd * dt; e.y += dy / d * tp.spd * dt; }
      else { e.x += Math.sin(e.t) * 18 * dt; e.y += (e.by - e.y) * dt + Math.cos(e.t * 2) * 12 * dt; }
      if (Math.abs(e.vx) > 1) { e.x += e.vx * dt; e.vx *= .9; }
    } else if (e.boss) updBoss(e, dt);
    if (e.y > LH * T + 40) e.hp = 0;
    // contato
    if (P.dead <= 0 && overlap(P, e)) {
      if (P.super || (P.starT > 0 && !e.boss)) { if (!(e.cd > 0)) { e.cd = e.boss ? .8 : .3; damageEnemy(e, P.s.atk * (e.boss ? 1 : 3)); } continue; } // chefe não derrete só encostando
      const stompable = e.k !== 'spiky' && (!e.boss || e.active);
      if (stompable && P.vy > 40 && P.prevBottom <= e.y + 6) {
        damageEnemy(e, P.s.atk * (e.boss ? 1.5 : 3)); P.vy = inp.j ? -JV * 1.05 : -JV * .7; P.jumps = 0; sfx('stomp'); addFury(5);
      } else if (!e.boss || e.active) hurtPlayer(e.atk, e.x + e.w / 2);
    }
  }
  L.ents = L.ents.filter(e => e.hp > 0 || e.boss);
  for (const b of L.shots) {
    if (b.g) b.vy += GRAV * .6 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (!b.ghost && isSolid(tileAt(Math.floor(b.x / T), Math.floor(b.y / T)))) { b.life = 0; if (b.p) burst(b.x, b.y, b.col, 4, 60); }
    const box = { x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 };
    if (b.p) { for (const e of L.ents) if (e.hp > 0 && overlap(box, e)) { damageEnemy(e, b.dmg); if (!b.big) { b.life = 0; burst(b.x, b.y, b.col, 6, 80); break; } } }
    else if (P.dead <= 0 && overlap(box, P)) { hurtPlayer(b.dmg, b.x); b.life = 0; }
  }
  L.shots = L.shots.filter(b => b.life > 0);
}
function updBoss(e, dt) {
  if (!e.active || e.hp <= 0) return;
  const p2 = L.phase2, rage = (e.hp < e.mhp / 2 ? 1.4 : 1) * (p2 ? 1.3 : 1);
  e.stT -= dt * rage;
  if (e.k === 'garra') {
    e.vy = Math.min(e.vy + GRAV * dt, 500);
    if (e.st === 'walk') e.vx = Math.sign(P.x - e.x) * 55 * rage;
    moveBody(e, dt, false);
    if (e.ground && e.st === 'jump') { e.vx = 0; L.shake = .35; sfx('boom'); for (const d of [-1, 1]) L.shots.push({ x: e.x + e.w / 2, y: e.y + e.h - 5, vx: d * 150, vy: 0, r: 5, dmg: 12, life: 2.2, col: '#ffb030', ghost: false }); e.st = 'idle'; e.stT = .9; }
    if (e.stT > 0) return;
    e.n++; const pick = ['walk', 'throw', 'jump', 'walk', 'throw', 'jump'][e.n % 6]; e.st = pick;
    if (pick === 'walk') e.stT = 1.5;
    if (pick === 'jump') { e.vy = -430; e.vx = clamp((P.x - e.x) * 1.1, -200, 200); e.stT = 99; }
    if (pick === 'throw') { e.vx = 0; e.stT = 1.2; sfx('shot'); for (let i = 0; i < 3; i++) L.shots.push({ x: e.x + e.w / 2, y: e.y + 6, vx: (P.x - e.x) * (.5 + i * .3), vy: -280 - i * 30, r: 4, dmg: 11, life: 3, col: '#9aa0b0', g: true }); }
  } else { // imperador
    const tx = clamp(P.x - e.w / 2, L.arenaX * T + 20, L.arenaX * T + 26 * T - e.w), ty = e.st === 'dive' ? LH * T - 32 - e.h : LH * T - 32 - e.h - 70 + Math.sin(L.t * 2) * 10;
    const sp = e.st === 'dive' ? 260 : 70 * rage;
    e.x += clamp(tx - e.x, -sp * dt, sp * dt); e.y += clamp(ty - e.y, -sp * dt * 1.5, sp * dt * 1.5);
    if (e.stT > 0) return;
    e.n++; const pick = ['hover', 'laser', 'dive', 'summon', 'laser', 'hover', 'ring'][e.n % 7]; e.st = pick;
    if (pick === 'hover') e.stT = 1.4;
    if (pick === 'dive') { e.stT = 1.3; sfx('charge'); }
    if (pick === 'laser') {
      e.stT = 1.1; sfx('shot');
      const cx = e.x + e.w / 2, cy = e.y + e.h / 2, a0 = Math.atan2(P.y + 11 - cy, P.x + 5 - cx), n = p2 ? 7 : 5;
      for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .2; L.shots.push({ x: cx, y: cy, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 4, dmg: 13, life: 3, col: '#ff40c0', ghost: true }); }
    }
    if (pick === 'ring') { e.stT = 1.2; const cx = e.x + e.w / 2, cy = e.y + e.h / 2, n = p2 ? 16 : 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283; L.shots.push({ x: cx, y: cy, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, r: 4, dmg: 12, life: 3, col: p2 ? '#ff3040' : '#60ff90', ghost: true }); } sfx('power'); }
    if (pick === 'summon') { e.stT = 1; for (let i = 0; i < (p2 ? 3 : 2); i++) { const d = makeEnemy('drone', e.x + rnd(-40, 40), e.y, L.nd.m); d.xp = 2; L.ents.push(d); } }
  }
}
function openCrate(it) { it.open = true; sfx('gem'); const c = 10, g = 5; S.coins += c; S.gems += g; L.coins += c; L.gems += g; ftext(it.x - 6, it.y - 6, '+' + c + ' +' + g + '♦', '#ffe080'); burst(it.x + 7, it.y + 6, '#f0b060', 16); }
function updItems(dt) {
  const f = P.s.fx;
  for (const it of L.items) {
    if (it.phys) { it.vy = Math.min((it.vy || 0) + GRAV * dt, 400); moveBody(it, dt); if (it.ground) it.vx *= .8; }
    if (it.got) continue;
    const mag = Math.max(f.magnet || 0, P.magT > 0 ? 130 : 0);
    if (mag && (it.k === 'coin' || it.k === 'gem')) { const dx = P.x + 5 - it.x, dy = P.y + 11 - it.y, d = Math.hypot(dx, dy); if (d < mag) { it.phys = false; it.x += dx / d * 220 * dt; it.y += dy / d * 220 * dt; } }
    if (!overlap(P, it) || P.dead > 0) continue;
    if (it.k === 'coin') { it.got = 1; const v = 1 + (Math.random() < (f.coin || 0) ? 1 : 0); S.coins += v; L.coins += v; sfx('coin'); }
    else if (it.k === 'gem') { it.got = 1; S.gems += 5; L.gems += 5; sfx('gem'); ftext(it.x, it.y, '+5♦', '#80f0ff'); }
    else if (it.k === 'heart') { it.got = 1; const v = Math.round(P.s.mhp * .25); P.hp = Math.min(P.s.mhp, P.hp + v); ftext(it.x, it.y, '+' + v, '#70ff90'); sfx('coin'); }
    else if (it.k === 'power') { it.got = 1; grabPower(it); if (P.vy > 0 && !P.ground) P.vy = -JV * .6; }
    else if (it.k === 'crate' && !it.open && P.vy > 0 && P.prevBottom <= it.y + 4) { openCrate(it); P.vy = -JV * .7; }
    else if (it.k === 'part') { it.got = 1; S.parts[L.nd.id][it.id] = 1; L.partsGot++; save(); sfx('part'); burst(it.x + 6, it.y + 6, '#e8eef8', 18); BANNER = { t: 2, s: 'PEÇA DA NAVE ' + partsCount() + '/' + PARTS_NEEDED, c: '#c8e0ff' }; }
    else if (it.k === 'frag') {
      it.got = 1; S.frags[L.nd.frag] = 1; L.fragGot = true; S.gems += 50; L.gems += 50; save(); sfx('ssr'); burst(it.x + 6, it.y + 6, '#ffe040', 40, 200);
      BANNER = { t: 3, s: 'FRAGMENTO ESTELAR ' + fragCount() + '/6', c: '#ffe040' };
      if (fragCount() === 6) openDialog('boy', 'TÉO', '#ffe040', SUPER_TXT);
    }
    else if (it.k === 'check' && !it.on) { it.on = 1; P.sx = it.x - 3; P.sy = it.y + 24 - 28; sfx('check'); ftext(it.x - 20, it.y - 6, 'CHECKPOINT!', '#a0ffb0'); P.hp = P.s.mhp; }
    else if (it.k === 'exit' && !L.goal) { L.goal = { t: 0, it }; it.spin = 0; sfx('spin'); sfx('win'); }
  }
  L.items = L.items.filter(it => !it.got || it.k === 'exit');
}
function updFx(dt) {
  for (const p of L.parts) { p.life -= dt; if (p.ring) p.r += 240 * dt; else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; } }
  L.parts = L.parts.filter(p => p.life > 0);
  for (const t of L.texts) { t.life -= dt; t.y -= 22 * dt; }
  L.texts = L.texts.filter(t => t.life > 0);
  if (BANNER) { BANNER.t -= dt; if (BANNER.t <= 0) BANNER = null; }
}

// ---------- história / fim de fase ----------
function openDialog(who, name, col, lines, opts) { DLG = { who, name, col, lines: lines.slice(), page: 0, ch: 0, opts }; }
function bossDefeated(e) {
  L.shake = .8; sfx('win');
  if (e.k === 'garra') {
    BANNER = { t: 3, s: 'ALIEN BATEDOR DERROTADO!', c: '#ffe040' };
    L.items.push({ k: 'exit', x: (L.arenaX + 23) * T, y: (LH - 3) * T - 16, w: 16, h: 32 });
    return;
  }
  setTimeout(() => {
    const opts = [{ t: 'Salvar a MAMÃE', f: () => finishGame('mae') }, { t: 'Salvar a LIA', f: () => finishGame('irma') }];
    if (goldCount() === 3) opts.push({ t: 'Dar o Hiperpropulsor', f: () => finishGame('troca') });
    if (superUnlocked()) opts.push({ t: 'RECUSAR! (Supernova)', f: startPhase2, c: '#c09000' });
    openDialog('emperor', 'IMPERADOR GLORX', '#60ff90', ['Hmpf... você é forte, terráqueo.', 'Nossa nave-mãe quebrou. Precisamos da sua mãe: a melhor engenheira da Terra.',
      'Eu deixo você levar só UMA delas. A outra fica aqui para sempre.', 'Escolha, Téo!'], opts);
  }, 1200);
}
// final verdadeiro: com a Supernova desperta, Téo recusa e persegue o Imperador no espaço
function startPhase2() {
  openDialog('boy', 'TÉO', '#ffe040', ['Eu não vou escolher! Vou levar as DUAS para casa!', 'IMPERADOR: Insolente! Então venha me pegar... NO ESPAÇO!',
    'O Imperador fugiu na nave-núcleo com os chefes reconstruídos. As jaulas se abriram!', 'TÉO: Mãe, Lia, esperem aqui. Eu vou acabar com isso!'], null);
  DLG.onEnd = () => { transform(); setTimeout(startSpace, 1200); };
}
function finishGame(id) {
  const isNew = !S.endings[id]; S.endings[id] = 1; if (isNew) S.gems += 300;
  S.cleared.nave = true; save(); END = { id, isNew }; DLG = null; go('ending');
}
function stageClear() {
  const first = !S.cleared[L.nd.id];
  if (first) { S.gems += 100; L.gems += 100; }
  L.timeBonus = L.t < 100 ? 30 : L.t < 160 ? 15 : 5; S.gems += L.timeBonus;
  S.cleared[L.nd.id] = true; save(); sfx('win');
  RESULT = { first };
}

// ---------- desenho ----------
const HB = { garra: SPR.garra, imperador: SPR.mech1 };
function drawPlat() {
  const A = L.A, cam = Math.round(L.cam + (L.shake > 0 ? rnd(-3, 3) : 0)), camY = Math.round(clamp(L.camY, 0, LH * T - VH));
  drawBg(A.bg, cam, camY, L.t, bgx); bx.clearRect(0, 0, W, H);
  bx.save(); bx.translate(-cam, -camY);
  const x0 = Math.max(0, Math.floor(cam / T)), x1 = Math.min(L.w - 1, Math.ceil((cam + VW) / T));
  for (let y = 0; y < LH; y++) for (let x = x0; x <= x1; x++) {
    const t = L.grid[y][x]; if (!t) continue; const px = x * T, py = y * T;
    if (t === 1) { const v = (x + y) & 1; bx.drawImage(y > 0 && isSolid(L.grid[y - 1][x]) ? A.tiles.fill[v] : A.tiles.top[v], px, py);
      const e = L.th.edge; if (!isSolid(tileAt(x - 1, y))) { R(bx, e, px, py, 1, 16); R(bx, 'rgba(0,0,0,.25)', px + 1, py, 2, 16); } if (!isSolid(tileAt(x + 1, y))) { R(bx, e, px + 15, py, 1, 16); R(bx, 'rgba(0,0,0,.25)', px + 13, py, 2, 16); } }
    else if (t === 2) bx.drawImage(A.tiles.block, px - 1, py - 1);
    else if (t === 3) bx.drawImage(A.tiles.plat, px - 1, py - 1);
    else if (t === 4) { bx.drawImage(A.tiles.fill[(x + y) & 1], px, py); bx.drawImage(A.tiles.spike, px - 1, py - 4); }
  }
  for (const it of L.items) {
    if (it.x < cam - 40 || it.x > cam + VW + 40) continue;
    const bob = Math.round(Math.sin(L.t * 4 + it.x) * 1.5);
    if (it.k === 'coin') { const f = [0, 1, 2, 1][Math.floor(L.t * 8 + it.x * .1) % 4]; bx.drawImage(SPR.coin[f], Math.round(it.x), Math.round(it.y) + (it.phys ? 0 : bob)); }
    else if (it.k === 'gem') bx.drawImage(SPR.gem, Math.round(it.x), Math.round(it.y) + bob);
    else if (it.k === 'heart') bx.drawImage(SPR.heart, Math.round(it.x), Math.round(it.y));
    else if (it.k === 'part') { bx.drawImage(SPR.part, it.x, it.y + bob); if (Math.floor(L.t * 6) % 3 === 0) { bx.fillStyle = '#fff'; bx.fillRect(it.x + 10, it.y + bob, 1, 1); } }
    else if (it.k === 'frag') { const gl = Math.floor(L.t * 8) % 2; bx.fillStyle = gl ? 'rgba(255,230,80,.35)' : 'rgba(255,80,200,.25)'; bx.fillRect(it.x - 3, it.y - 3 + bob, 18, 17); bx.drawImage(SPR.frag, it.x, it.y + bob); }
    else if (it.k === 'power') drawPowerBubble(bx, it.pw, it.x, it.y + bob, L.t);
    else if (it.k === 'crate') { if (!it.open) bx.drawImage(SPR.crate, it.x, it.y); else { bx.fillStyle = '#8a4a18'; bx.fillRect(it.x + 1, it.y + 9, 12, 3); } }
    else if (it.k === 'check') { R(bx, '#140c1c', it.x + 1, it.y + 4, 4, 20); R(bx, '#c0c8d8', it.x + 2, it.y + 5, 2, 19); R(bx, '#140c1c', it.x - 1, it.y - 1, 8, 7); R(bx, it.on ? '#50ff70' : '#ff4040', it.x, it.y, 6, 5); if (it.on && Math.floor(L.t * 4) % 2) R(bx, '#fff', it.x + 1, it.y + 1, 2, 1); }
    else if (it.k === 'exit') { drawGoalPost(it); continue; }
    else if (it.k === 'singer') { drawSingerNpc(it); continue; }
    else if (it.k === 'exit_old') { R(bx, '#140c1c', it.x - 3, it.y + 26, 22, 6); R(bx, '#8090b0', it.x - 2, it.y + 27, 20, 4); R(bx, '#40ff90', it.x - 1, it.y + 27, 18, 1); for (let k = 0; k < 4; k++) { const yy = it.y + 26 - ((L.t * 30 + k * 7) % 28); bx.fillStyle = 'rgba(120,255,170,.6)'; bx.fillRect(it.x + 1, Math.round(yy), 14, 1); } bx.fillStyle = 'rgba(120,255,170,.18)'; bx.fillRect(it.x + 1, it.y, 14, 26); }
    else if (it.k === 'cage') { for (const [i, sp] of [[0, SPR.mom], [1, SPR.sis]]) { const cx = it.x + i * 44 - 38, cy = it.y - 26; R(bx, '#140c1c', cx - 2, cy - 2, 44, 68); bx.drawImage(sp, cx, cy + 64 - (sp === SPR.mom ? 58 : KID_FOOT)); bx.fillStyle = 'rgba(120,230,255,.28)'; bx.fillRect(cx - 1, cy - 1, 42, 66); for (let k = 0; k < 6; k++) R(bx, 'rgba(200,240,255,.5)', cx + 2 + k * 7, cy, 1, 64); R(bx, '#a0a8c0', cx - 2, cy - 4, 44, 3); R(bx, '#a0a8c0', cx - 2, cy + 63, 44, 3); } }
  }
  for (const e of L.ents) {
    if (e.hp <= 0 && !e.boss) continue; const tp = ETYPE[e.k];
    if (e.boss) { if (e.hp <= 0) bx.globalAlpha = .35; const img = e.k === 'garra' ? SPR.garra : (L.phase2 ? SPR.mech2 : SPR.mech1); drawSpr(bx, img, e.x + tp.dx, e.y + tp.dy + (e.k === 'imperador' ? Math.round(Math.sin(L.t * 3) * 2) : 0), e.k === 'garra' && P.x > e.x); if (e.fl > 0) { bx.globalAlpha = .6; bx.fillStyle = '#fff'; bx.fillRect(e.x, e.y, e.w, e.h); } bx.globalAlpha = 1; continue; }
    const fr = e.k === 'drone' ? L.A.ds.drone : L.A.es[e.k], img = fr[Math.floor((e.t || 0) * (e.k === 'drone' ? 16 : 8) + e.x * .01) % fr.length];
    const flip = (e.k === 'rat' || e.k === 'spiky') ? e.vx > 0 : e.k !== 'drone' && P.x > e.x;
    const ex = e.x + e.w / 2 - img.width / 2, ey = e.k === 'drone' ? e.y + e.h / 2 - img.height / 2 + Math.round(Math.sin(e.t * 6)) : e.y + e.h - img.height + 2;
    drawSpr(bx, img, ex, ey, flip);
    if (e.fl > 0) { bx.globalAlpha = .7; bx.fillStyle = '#fff'; bx.fillRect(Math.round(e.x), Math.round(e.y), e.w, e.h); bx.globalAlpha = 1; }
  }
  if (S.pet) { const pt = PET[S.pet]; drawSpr(bx, pt.spr, P.petX, P.petY, P.face < 0); if (Math.floor(L.t * 10) % 2) R(bx, '#ffe040', Math.round(P.petX) + (P.face < 0 ? 7 : 0), Math.round(P.petY) + 8, 1, 2); }
  if (P.dead <= 0 && !(P.inv > 0 && !P.super && Math.floor(L.t * 20) % 2)) {
    const sx = Math.round(P.x + P.w / 2 - KID_W / 2), sy = Math.round(P.y + P.h - KID_FOOT), fl = P.face < 0;
    drawTeo(bx, P.super ? SPR.boySuper : SPR.boy, sx, sy, fl, L.t, P.super);
    if (P.spinT > 0) { bx.strokeStyle = '#ffffff'; bx.lineWidth = 2; bx.beginPath(); bx.arc(sx + 20, sy + 30, 22 + (0.4 - P.spinT) * 30, 0, 7); bx.stroke(); }
    if (P.atkT > 0) { drawSpr(bx, SPR.wrench, fl ? sx - 4 : sx + 32, sy + 28, fl); bx.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 5; k++) { const a = -1 + k * .45; bx.fillRect(Math.round(sx + 20 + (fl ? -1 : 1) * Math.cos(a) * 26), Math.round(sy + 30 + Math.sin(a) * 16), 2, 2); } }
    if (P.shieldOn) { bx.fillStyle = 'rgba(120,230,255,.18)'; bx.beginPath(); bx.ellipse(sx + 20, sy + 28, 21, 25, 0, 0, 7); bx.fill(); bx.strokeStyle = Math.floor(L.t * 6) % 2 ? '#80f0ff' : '#ffffff'; bx.lineWidth = 1; bx.stroke(); }
  }
  for (const b of L.shots) { const r = b.r; R(bx, '#140c1c', Math.round(b.x - r - 1), Math.round(b.y - r - 1), r * 2 + 2, r * 2 + 2); R(bx, b.col, Math.round(b.x - r), Math.round(b.y - r), r * 2, r * 2); R(bx, '#ffffff', Math.round(b.x - r / 2), Math.round(b.y - r / 2), Math.max(1, r), Math.max(1, r)); }
  for (const p of L.parts) {
    if (p.ring) { bx.strokeStyle = p.col; bx.lineWidth = 2; bx.beginPath(); bx.arc(p.x, p.y, p.r, 0, 7); bx.stroke(); }
    else { bx.fillStyle = p.col; bx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
  }
  bx.restore();
  if (L.flash > 0) { bx.fillStyle = `rgba(255,250,200,${clamp(L.flash, 0, 1)})`; bx.fillRect(0, 0, W, H); }
}
function platUi() {
  const s = P.s, l = SAFE_L + 4, cam = L.cam, camY = clamp(L.camY, 0, LH * T - VH);
  for (const t of L.texts) txt(t.s, Math.round((t.x - cam + 5) * W / VW), Math.round((t.y - camY) * H / VH), 8, t.col, 'center');
  drawSprUi(P.super ? SPR.boySuper.face : SPR.boy.face, l + 2, 2, .75);
  bar(l + 26, 6, 86, 7, P.hp / s.mhp, '#ff3858'); txt(Math.max(0, Math.ceil(P.hp)) + '', l + 69, 10, 8, '#fff', 'center');
  const fullF = P.fury >= 100 && s.sup && !P.super;
  bar(l + 26, 17, 86, 4, P.fury / 100, P.super ? (Math.floor(L.t * 10) % 2 ? '#fff060' : '#ffb020') : fullF ? (Math.floor(L.t * 6) % 2 ? '#ffe040' : '#ff8020') : '#ff8020');
  if (P.super || fullF) txt(P.super ? 'SUPERNOVA' : 'SEGURE ★', l + 116, 19, 8, '#fff060');
  txt('NV' + S.lvl, l + 116, 9, 8, '#80f0ff');
  const tm = Math.floor(L.t / 60) + ':' + String(Math.floor(L.t % 60)).padStart(2, '0');
  txt('TEMPO', l + 2, 32, 8, '#ffe040'); txt(tm, l + 50, 32, 8, '#ffffff');
  txt('MOEDAS', l + 2, 44, 8, '#ffe040'); txt(L.coins + '', l + 58, 44, 8, '#ffffff');
  if (L.nd.parts) { const got = S.parts[L.nd.id].filter(Boolean).length; txt('PEÇAS', l + 2, 56, 8, '#ffe040'); txt(got + '/' + L.nd.parts, l + 50, 56, 8, '#ffffff'); }
  let py_ = L.nd.parts ? 64 : 52;
  for (const [k, pw] of [['starT', 'estrela'], ['turboT', 'turbo'], ['magT', 'ima']]) if (P[k] > 0) { const blink = P[k] < 2.5 && Math.floor(L.t * 8) % 2; if (!blink) drawSprUi(POWER_ICON[pw], l + 2, py_, 1); bar(l + 16, py_ + 3, 40, 4, P[k] / POWER[pw].t, POWER[pw].col); py_ += 14; }
  const r = W - SAFE_R - 4;
  txt('♦' + S.gems, r - 30, 10, 8, '#80f0ff', 'right');
  if (btn(r - 22, 3, 22, 16, 'II', '#404860')) PAUSED = true;
  if (L.lock) { const b = L.ents.find(e => e.boss); if (b && b.hp > 0) { txt(L.nd.boss === 'garra' ? 'ALIEN BATEDOR' : (L.phase2 ? 'GLORX - FORMA FINAL' : 'IMPERADOR GLORX'), W / 2, 52, 8, '#ff6080', 'center'); bar(W / 2 - 100, 58, 200, 6, b.hp / b.mhp, '#ff2050'); } }
  // radar do robô
  if (s.fx.radar) { const fr = L.items.find(i => i.k === 'frag'); if (fr) { const dx = (fr.x - cam) * W / VW, dy = (fr.y - camY) * H / VH; if (dx < 0 || dx > W || dy < 0 || dy > H) { const a = Math.atan2(dy - H / 2, dx - W / 2), ax = W / 2 + Math.cos(a) * (W / 2 - 30), ay = H / 2 + Math.sin(a) * (H / 2 - 30); txt('✦', ax, ay, 8, Math.floor(L.t * 4) % 2 ? '#ffe040' : '#ff60c0', 'center'); } } }
  if (L.ni === 0 && L.t > 3.5 && L.t < 12 && !DLG) { panel(W / 2 - 150, 50, 300, 34, '#101848'); txt('◀▶ ANDAR  A PULAR  B CHAVE', W / 2, 61, 8, '#fff', 'center'); txt('PULE NA CABEÇA DOS INIMIGOS!', W / 2, 74, 8, '#ffe040', 'center'); }
  if (BANNER) { const a = Math.min(1, BANNER.t * 2); ctx.globalAlpha = a; txt(BANNER.s, W / 2, 100, 16, BANNER.c || '#fff', 'center'); if (BANNER.sub) txt(BANNER.sub, W / 2, 120, 8, '#fff', 'center'); ctx.globalAlpha = 1; }
  if (P.dead > 0) txt('AI! TENTE DE NOVO!', W / 2, H / 2, 16, '#ff5070', 'center');
  const sg = !DLG && !RESULT && !PAUSED && !L.goal && P.dead <= 0 && L.items.find(i => i.k === 'singer' && Math.abs(i.x + 12 - P.x - 6) < 40 && Math.abs(i.y - P.y) < 40);
  if (sg) { const si = SINGERS[sg.id]; if (btn(W / 2 - 60, 66, 120, 22, '♪ DESAFIAR', '#c030c0') || pressedKey('KeyE')) openDialog(sg.id, si.name, si.col, si.lines, [{ t: 'BORA!', f: () => startRhythm(sg.id, 'play') }, { t: 'AGORA NÃO', f: () => { } }]); }
  if (L.card < CARD_T) drawTitleCard(L.card, L.nd);
  if (!DLG && !PAUSED && !RESULT && L.card >= CARD_LOCK && !L.goal) drawPads(P.fury >= 30 || P.super, fullF, P.holdK > 0 && fullF ? P.holdK / .9 : 0);
  if (DLG) dialogUi();
  if (PAUSED) pauseUi(() => { save(); go('map'); });
  if (RESULT) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
    const k = Math.min(1, (RESULT.t = (RESULT.t || 0) + .05)), sl = (1 - k) * W;
    ctx.fillStyle = '#ffd020'; ctx.beginPath(); ctx.moveTo(-sl, 26); ctx.lineTo(W * .75 - sl, 26); ctx.lineTo(W * .7 - sl, 62); ctx.lineTo(-sl, 62); ctx.fill();
    ctx.fillStyle = '#3050e0'; ctx.fillRect(W * .25 + sl, 64, W, 6);
    txt('TÉO PASSOU', 24 + SAFE_L - sl, 38, 16, '#ffffff'); txt('DE FASE!', 40 + SAFE_L - sl, 54, 16, '#ff3050');
    const tm = Math.floor(L.t / 60) + ':' + String(Math.floor(L.t % 60)).padStart(2, '0');
    txt('TEMPO ' + tm, W / 2 - 110, 84, 8, '#ffe040'); txt('BÔNUS ♦+' + (L.timeBonus || 0), W / 2 + 110, 84, 8, '#80f0ff', 'right');
    txt('♦ +' + L.gems + '   ● +' + L.coins + '   XP +' + L.xp, W / 2, 98, 8, '#fff', 'center');
    if (L.nd.parts) txt('⚙ PEÇAS NA GARAGEM: ' + partsCount() + '/' + PARTS_NEEDED, W / 2, 114, 8, '#c8e0ff', 'center');
    txt(S.frags[L.nd.frag] ? '✦ FRAGMENTO ESTELAR OK' : '✦ FRAGMENTO ESCONDIDO...', W / 2, 130, 8, S.frags[L.nd.frag] ? '#ffe040' : '#8888a0', 'center');
    if (RESULT.first) txt('PRIMEIRA VEZ: +100♦', W / 2, 146, 8, '#80f0ff', 'center');
    if (btn(W / 2 - 60, 160, 120, 24, 'CONTINUAR', '#20a050')) { RESULT = null; go('map'); }
  }
}
function drawSprUi(img, x, y, s, sx = 0, sy = 0, sw = img.width, sh = img.height) { ctx.imageSmoothingEnabled = false; ctx.drawImage(img, sx, sy, sw, sh, x, y, sw * s, sh * s); }
function drawPads(starOn, starFull, charge) {
  const c = ctrlLayout(), i = input();
  const pad = (b, label, on, col) => {
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fillStyle = on ? `rgba(${col},.5)` : `rgba(${col},.2)`; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${col},.7)`; ctx.stroke(); txt(label, b.x, b.y + 1, 8, '#fff', 'center');
  };
  pad(c.left, '◀', i.l, '255,255,255'); pad(c.right, '▶', i.r, '255,255,255'); pad(c.down, '▼', i.d, '255,255,255');
  pad(c.jump, 'A', i.j, '80,240,140'); pad(c.atk, 'B', i.a, '255,120,120');
  pad(c.star, '★', i.k, starFull ? '255,230,60' : starOn ? '255,160,60' : '120,120,130');
  if (charge > 0) { ctx.beginPath(); ctx.arc(c.star.x, c.star.y, c.star.r + 4, -1.57, -1.57 + charge * 6.283); ctx.lineWidth = 3; ctx.strokeStyle = '#fff060'; ctx.stroke(); }
}
const PORTRAIT = () => ({ boy: P && P.super ? SPR.boySuper.face : SPR.boy.face, mom: SPR.momSet.face, sis: SPR.lia.face, emperor: SPR.emperor, glorp: SPR.glorp, ...(typeof singerFaces === 'function' ? singerFaces() : {}) });
function dialogUi() {
  const d = DLG, x = SAFE_L + 10, y = H - 92, w = W - SAFE_L - SAFE_R - 20, h = 86;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H);
  panel(x, y, w, h, '#0c1030', '#ffffff', d.col);
  const pimg = PORTRAIT()[d.who];
  if (pimg) { panel(x + 6, y + 8, 40, 40, '#202860'); const k = Math.min(2, 34 / Math.max(pimg.width, pimg.height)); drawSprUi(pimg, x + 26 - pimg.width * k / 2, y + 28 - pimg.height * k / 2, k); }
  txt(d.name, x + 54, y + 12, 8, d.col);
  const full = d.lines[d.page]; d.ch = Math.min(full.length, d.ch + 1.5);
  wrapTxt(full.slice(0, Math.floor(d.ch)), w - 66, 8).forEach((l, i) => txt(l, x + 54, y + 28 + i * 12, 8, '#fff'));
  const last = d.page === d.lines.length - 1, done = d.ch >= full.length;
  if (last && done && d.opts) {
    const n = d.opts.length, cols = n > 2 ? 2 : n, bw = (w - 66 - (cols - 1) * 6) / cols, bh = n > 2 ? 16 : 20, oy = n > 2 ? y + h - 40 : y + h - 28;
    d.opts.forEach((o, k) => { if (btn(x + 54 + (k % cols) * (bw + 6), oy + Math.floor(k / cols) * (bh + 4), bw, bh, o.t, o.c || (k % 2 ? '#a02858' : '#208868'), 8)) { DLG = null; o.f(); } });
  } else {
    if (done && Math.floor(Date.now() / 300) % 2) txt('▼', x + w - 14, y + h - 12, 8, '#fff', 'center');
    if (taps.length || pressedKey('Enter') || pressedKey('Space')) {
      taps = [];
      if (!done) d.ch = full.length; else if (!last) { d.page++; d.ch = 0; } else { const cb = d.onEnd; DLG = null; if (cb) cb(); }
    }
  }
}
function pauseUi(onQuit) {
  ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 90, 40, 180, 140); txt('PAUSA', W / 2, 60, 16, '#fff', 'center');
  if (btn(W / 2 - 70, 80, 140, 24, 'CONTINUAR', '#20a050')) PAUSED = false;
  if (btn(W / 2 - 70, 112, 140, 24, 'MÚSICA: ' + (musicOn ? 'SIM' : 'NÃO'), '#506080')) { musicOn = !musicOn; if (musicGain) musicGain.gain.value = musicOn ? .55 : 0; }
  if (btn(W / 2 - 70, 144, 140, 24, 'SAIR DA FASE', '#c02838')) { PAUSED = false; onQuit(); }
}
// escolhe o quadro do Téo (andar de 8 quadros, corrida de 12, bola no pulo, aura da Supernova)
function drawTeo(g, set, sx, sy, fl, t, sup) {
  let img = set.idleA[[0, 1, 2, 1, 0, 1, 2, 1, 0, 3][Math.floor(t * 5) % 10]];
  if (P.hurtT > 0) img = set.hurt;
  else if (P.atkT > 0) img = P.ground ? set.atk : set.jatk;
  else if (!P.ground) img = P.ball ? set.ball[Math.floor(t * 30) % 8] : set.fall;
  else if (Math.abs(P.vx) > 95) img = set.run[Math.floor(P.anim * 1.5) % 12];
  else if (Math.abs(P.vx) > 15) img = set.walk[Math.floor(P.anim * 1.2) % 8];
  if (sup) { const f = Math.floor(t * 14) % 2; g.fillStyle = f ? 'rgba(255,230,60,.35)' : 'rgba(255,255,200,.25)'; g.beginPath(); g.ellipse(sx + 20, sy + 30, 18 + f, 23 + f, 0, 0, 7); g.fill(); }
  if (P.starT > 0) { const c = ['#ff60c0', '#ffe040', '#60f0ff', '#80ff80'][Math.floor(t * 16) % 4]; g.fillStyle = c; g.globalAlpha = .35; g.beginPath(); g.ellipse(sx + 20, sy + 30, 18, 23, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  drawSpr(g, img, sx, sy, fl);
}
// cartão de título da fase (faixas coloridas que entram e saem, estilo 16-bit)
const CARD_T = 2.4, CARD_LOCK = 1.5;
function drawTitleCard(t, nd) {
  const inK = clamp(t / .35, 0, 1), outK = clamp((t - 1.5) / .6, 0, 1), e = k => 1 - (1 - k) * (1 - k);
  const sIn = (1 - e(inK)) * W, sOut = e(outK) * W * 1.2;
  if (outK < 1) { ctx.globalAlpha = 1 - outK; ctx.fillStyle = '#101030'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  const poly = (col, pts, dx) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + dx, y) : ctx.moveTo(x + dx, y)); ctx.fill(); };
  poly('#3050e0', [[W * .55, 0], [W, 0], [W, H * .5], [W * .78, H * .5]], sIn + sOut);
  poly('#20c060', [[W * .62, H], [W, H * .45], [W, H]], sIn * 1.3 + sOut);
  poly('#ffd020', [[0, H * .62], [W * .7, H * .62], [W * .62, H], [0, H]], -sIn - sOut);
  poly('#ff3050', [[0, 0], [W * .18, 0], [W * .08, H * .62], [0, H * .62]], -sIn * 1.4 - sOut);
  const bx0 = W * .2 - sIn * 1.6 + sOut * 1.4; ctx.fillStyle = '#000'; ctx.fillRect(bx0, 84, W * .72, 34);
  txt(nd.name.toUpperCase(), bx0 + 10, 102, 16, '#ffffff');
  txt('MUNDO ' + (NODES.indexOf(nd) + 1), W * .62 - sIn + sOut, 132, 16, '#ffe040');
  txt(nd.intro || '', W * .08 - sIn - sOut, H * .62 + 22, 8, '#1a0f2e');
  txt('RESGATE NAS ESTRELAS', W * .03 + sIn * -1.4 - sOut, 14, 8, '#ffffff');
}
// placa de chegada: gira mostrando o Glorp e para no rosto do Téo
function drawGoalPost(it) {
  const px = Math.round(it.x + 8), base = Math.round(it.y + 32), sp = it.spin !== undefined && L.goal ? L.goal.t : -1;
  R(bx, OUT, px - 2, base - 30, 4, 30); R(bx, '#c0c8d8', px - 1, base - 30, 2, 30); R(bx, OUT, px - 5, base - 2, 10, 3); R(bx, '#8090b0', px - 4, base - 2, 8, 2);
  const ang = sp < 0 ? 0 : sp < 1.4 ? sp * sp * 14 : Math.PI * 2 * Math.round(1.96 * 14 / 6.283), c = Math.cos(ang), w = Math.max(1, Math.round(Math.abs(c) * 12)), cy = base - 42;
  const face = sp > 1.3 ? SPR.boy.face : c > 0 ? SPR.glorp : SPR.boy.face;
  R(bx, OUT, px - w - 1, cy - 13, w * 2 + 2, 26); R(bx, Math.abs(c) < .3 ? '#ffffff' : '#3050e0', px - w, cy - 12, w * 2, 24); R(bx, '#ffd020', px - w, cy - 12, w * 2, 2); R(bx, '#ffd020', px - w, cy + 10, w * 2, 2);
  if (w > 3) bx.drawImage(face, px - w + 1, cy - 9, w * 2 - 2, 18);
  if (sp >= 0 && sp < 1.6) for (let k = 0; k < 3; k++) { const a = sp * 9 + k * 2.1; R(bx, '#ffe040', Math.round(px + Math.cos(a) * 18), Math.round(cy + Math.sin(a) * 18), 2, 2); }
}
// cantor com microfone num palquinho (só ele desafia: quem não tem microfone não canta); no mundo fica parado, só canta na batalha
function drawSingerNpc(it) {
  const si = SINGERS[it.id], set = si.spr(), x = Math.round(it.x), base = Math.round(it.y + 36), beat = Math.floor(L.t * 2.2) % 2;
  R(bx, OUT, x - 22, base - 5, 68, 6); R(bx, '#3a2a4a', x - 21, base - 4, 66, 4); R(bx, si.col, x - 21, base - 4, 66, 1);
  for (const sx of [x - 20, x + 32]) { R(bx, OUT, sx, base - 25, 14, 20); R(bx, '#2a2a3e', sx + 1, base - 24, 12, 18); bx.fillStyle = '#101018'; bx.beginPath(); bx.arc(sx + 7, base - 17, beat ? 4 : 3.5, 0, 7); bx.fill(); R(bx, si.col, sx + 6, base - 10, 2, 2); }
  const img = set.npc[beat]; drawSpr(bx, img, x + 12 - KID_W / 2, base - 6 - KID_FOOT, P.x < it.x);
  const bob = Math.round(Math.sin(L.t * 5) * 2); R(bx, OUT, x + 4, base - 70 + bob, 16, 13); R(bx, '#ffffff', x + 5, base - 69 + bob, 14, 11); R(bx, '#ffffff', x + 9, base - 58 + bob, 3, 2);
  txt(S.rhy && S.rhy[it.id] ? S.rhy[it.id] : '♪', x + 12, base - 63 + bob, 8, si.col, 'center', bx);
}

// ---------- POWER-UPS (bolhas de poder: estoura encostando, pulando ou batendo) ----------
const POWER = {
  escudo: { name: 'ESCUDO BOLHA', col: '#60e0ff', t: 0 }, turbo: { name: 'TÊNIS TURBO', col: '#ff5040', t: 12 }, estrela: { name: 'SUPER ESTRELA', col: '#ffe040', t: 10 },
  ima: { name: 'ÍMÃ DE MOEDAS', col: '#ff60c0', t: 15 }, moedas: { name: '+10 MOEDAS', col: '#ffd020', t: 0 }, vida: { name: 'VIDA EXTRA', col: '#60ff90', t: 0 }, furia: { name: 'FÚRIA +40', col: '#ff9020', t: 0 },
};
const POWER_ROLL = ['moedas', 'moedas', 'moedas', 'escudo', 'escudo', 'turbo', 'turbo', 'ima', 'ima', 'estrela', 'vida', 'furia'];
function grabPower(it) {
  const pw = it.pw, d = POWER[pw]; sfx('gem'); burst(it.x + 9, it.y + 9, d.col, 22, 160); L.parts.push({ x: it.x + 9, y: it.y + 9, r: 4, ring: true, life: .3, col: '#ffffff' });
  ftext(it.x - 10, it.y - 8, d.name, d.col);
  if (pw === 'escudo') P.shieldOn = true;
  else if (pw === 'turbo') P.turboT = d.t;
  else if (pw === 'estrela') { P.starT = d.t; sfx('power'); }
  else if (pw === 'ima') P.magT = d.t;
  else if (pw === 'moedas') { S.coins += 10; L.coins += 10; sfx('coin'); }
  else if (pw === 'vida') P.hp = Math.min(P.s.mhp, P.hp + Math.round(P.s.mhp * .4));
  else if (pw === 'furia') addFury(40);
}
// ícones 12x12 (desenho original)
const POWER_ICON = (() => {
  const mk = f => art2(12, 12, f), o = {};
  o.escudo = mk(g => { const s = SE(6, 6, 4.6, 4.6); pf3(g, '#60e0ff', s, 1.2); pf(g, '#ffffff', SE(4.5, 4.2, 1.2, 1)); });
  o.turbo = mk(g => { const s = SU(SE(6.5, 7.5, 4.6, 2.4), SR(2, 3.5, 4, 4)); pf3(g, '#ff4040', s, 1); pf(g, '#ffffff', SR(2, 7, 9, 1)); pf(g, '#ffffff', SP([[3, 4], [0, 1], [5, 2.5]])); });
  o.estrela = mk(g => { const s = SP([[6, 0.5], [7.5, 4.3], [11.5, 4.5], [8.4, 7], [9.5, 11], [6, 8.6], [2.5, 11], [3.6, 7], [.5, 4.5], [4.5, 4.3]]); pf3(g, '#ffe040', s, 1); pf(g, '#ffffff', SR(5, 4, 1, 2)); });
  o.ima = mk(g => { const s = SD(SE(6, 6, 5, 5), SU(SE(6, 6, 2.2, 2.2), SR(3.8, 6, 4.4, 6))); pf3(g, '#ff3050', s, 1); pf(g, '#e8eef8', SI(s, SR(0, 8, 12, 4))); });
  o.moedas = mk(g => { const s = SE(6, 6, 4.4, 5); pf3(g, '#ffc820', s, 1.2); pf(g, '#fff2a0', SR(5, 3, 2, 6)); });
  o.vida = mk(g => { const s = SU(SE(4, 4.6, 2.8, 2.8), SE(8, 4.6, 2.8, 2.8), SP([[1.2, 5.5], [10.8, 5.5], [6, 11]])); pf3(g, '#ff3858', s, 1); pf(g, '#ffffff', SR(3, 3, 1, 1)); });
  o.furia = mk(g => { const s = SP([[7, 0], [2, 7], [5.5, 7], [4, 12], [10, 4.5], [6.5, 4.5]]); pf3(g, '#ff9020', s, 1); pf(g, '#ffe080', SR(6, 2, 1, 2)); });
  return o;
})();
function drawPowerBubble(g, pw, x, y, t) {
  x = Math.round(x); y = Math.round(y); const pulse = Math.floor(t * 4) % 2, c = POWER[pw].col;
  g.fillStyle = 'rgba(200,240,255,.28)'; g.beginPath(); g.arc(x + 9, y + 9, 9, 0, 7); g.fill();
  g.strokeStyle = OUT; g.lineWidth = 1; g.beginPath(); g.arc(x + 9, y + 9, 9.5, 0, 7); g.stroke();
  g.strokeStyle = pulse ? c : '#ffffff'; g.beginPath(); g.arc(x + 9, y + 9, 8.5, 0, 7); g.stroke();
  g.drawImage(POWER_ICON[pw], x + 3, y + 3);
  R(g, '#ffffff', x + 4, y + 3, 2, 1); R(g, '#ffffff', x + 3, y + 4, 1, 2);
}
