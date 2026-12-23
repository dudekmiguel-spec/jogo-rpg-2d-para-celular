'use strict';
// ===== FASES A PÉ =====
const GRAV = 900, JV = 350, ATK_T = .27;
let L = null, P = null, PAUSED = false, RESULT = null, BANNER = null, END = null;
const CACHE = {}, TILES = {}, themeTiles = key => TILES[key] || (TILES[key] = makeTiles(THEMES[key], key));
function themeAssets(key) { return CACHE[key] || (CACHE[key] = { tiles: themeTiles(key), bg: makeBg(key, THEMES[key]), foes: foes(key) }); }
const WH = new Map(), white = im => { if (!WH.has(im)) WH.set(im, whiten(im)); return WH.get(im); };
// dificuldade proporcional: o que muda é o mundo (0 a 5), nunca um "nível" do Téo
const PLATS = NODES.filter(n => n.type === 'plat').map(n => n.id), worldOf = nd => PLATS.indexOf(nd.id);
const FOE = { w: { w: 24, h: 28, hp: 1, spd: 34 }, s: { w: 26, h: 24, hp: 2, spd: 24 }, h: { w: 22, h: 28, hp: 1, spd: 0 }, d: { w: 26, h: 20, hp: 1, spd: 46 } };
// chefes: formas em ordem, vida de cada forma e o corpo que machuca/apanha
const BOSSES = { garra: { forms: ['garra', 'garra2'], hp: [7, 8], hb: [[88, 72], [84, 64]] }, imperador: { forms: ['trono', 'colosso'], hp: [8, 11], hb: [[80, 76], [70, 112]] } };
function makeEnemy(k, cx, cy, wd) {
  if (BOSSES[k]) { const b = BOSSES[k], e = { boss: true, k, fi: 0, x: cx, y: 0, vx: 0, vy: 0, t: 0, a: 0, st: 'idle', stT: 1.4, n: 0, fl: 0, inv: 0, face: -1, floor: cy + 16, spd: 1 + wd * .05 }; setForm(e, 0); e.y = e.floor - e.h - (k === 'imperador' ? 70 : 0); return e; }
  const t = FOE[k], hp = t.hp + (wd >= 3 && k !== 'd' ? 1 : 0), e = { k, x: cx + 8 - t.w / 2, y: cy + 16 - t.h, w: t.w, h: t.h, vx: -t.spd, vy: 0, hp, fl: 0, t: hash(cx) * 5, spd: t.spd * (1 + wd * .08), wd };
  if (k === 'd') { e.y = e.by = cy; e.vx = 0; e.sh = 2; } if (k === 'h') e.jt = 1 + hash(cx + 3); return e;
}
function setForm(e, i) { const b = BOSSES[e.k], c = e.x + e.w / 2, bot = e.y + e.h; e.fi = i; e.form = b.forms[i]; const nw = b.hb[i][0], nh = b.hb[i][1]; if (e.w) { e.x = c - nw / 2; e.y = Math.min(bot, e.floor) - nh; } e.w = nw; e.h = nh; e.hp = e.mhp = b.hp[i]; e.st = 'idle'; e.stT = 1; e.n = 0; e.a = 0; e.fist = 0; }

const TILE_CH = { '#': 1, '=': 2, '-': 3, '^': 4, u: 5, v: 6, h: 7, i: 8, j: 9, k: 10 };
function startPlat(ni) {
  const nd = NODES[ni], A = themeAssets(nd.theme), rows = buildRows(ni), wd = worldOf(nd);
  L = { ni, nd, wd, th: THEMES[nd.theme], A, w: rows[0].length, grid: [], ents: [], items: [], shots: [], parts: [], movers: [], falls: [], cam: 0, camY: LH * T - VH, bk: rows.bk, look: 0,
        t: 0, deaths: 0, gems: 0, coins: 0, shake: 0, arenaX: rows.arenaX, lock: false, partsGot: 0, fragGot: false, flash: 0 };
  if (!S.parts[nd.id] && nd.parts) S.parts[nd.id] = Array(nd.parts).fill(0);
  let px = 40, py = 0, partId = 0; const it = (k, x, y, w, h, o) => L.items.push({ k, x, y, w, h, ...o });
  for (let y = 0; y < LH; y++) {
    const row = [];
    for (let x = 0; x < L.w; x++) {
      const c = rows[y][x], cx = x * T, cy = y * T; row.push(TILE_CH[c] || 0);
      if (c === 'P') { px = cx + 2; py = cy + 16 - 28; }
      else if (c === 'o') it('coin', cx + 4, cy + 4, 8, 8);
      else if (c === '*') it('gem', cx + 4, cy + 4, 8, 8);
      else if (c === 'g') { const id = partId++; if (!S.parts[nd.id][id]) it('part', cx + 2, cy + 2, 12, 12, { id }); }
      else if (c === 'X') { if (!S.frags[nd.frag]) it('portal', cx - 12, cy - 16, 40, 40); }
      else if (c === 'Q') it('crate', cx - 6, cy - 12, 28, 28);
      else if (c === 'U') it('power', cx - 1, cy - 2, 18, 18, { pw: POWER_ROLL[Math.floor(hash(x * 7.3 + y * 1.9 + ni * 13) * POWER_ROLL.length)] });
      else if (c === 'S') it('spring', cx - 2, cy + 4, 20, 12, { t: 0 });
      else if (c === 'T') it('boost', cx - 8, cy + 8, 32, 8, { t: 0 });
      else if (c === 'I') it('sign', cx - 14, cy - 36, 44, 52);
      else if (c === 'm' || c === 'n') L.movers.push({ x0: cx, y0: cy, x: cx, y: cy, v: c === 'n', w: 64, ph: x });
      else if (c === 'O') { const l = { k: 'loop', x: cx + 8, y: cy + 16 - LOOP_R, w: 0, h: 0, base: cy + 16, right: true }; L.items.push(l); for (let q = 2; q < 15; q++) it('coin', l.x + Math.sin(q * .3927) * (LOOP_R - 16) - 4, l.y + Math.cos(q * .3927) * (LOOP_R - 16) - 4, 8, 8); }
      else if (c === 'C') it('check', cx + 4, cy - 28, 8, 44);
      else if (c === 'E') it('exit', cx, cy - 16, 16, 32);
      else if (c === 'N') { const id = singerHere(nd.id); if (id) it('singer', cx - 4, cy - 20, 24, 36, { id }); }
      else if (FOE[{ s: 'w', z: 's', f: 'h', d: 'd' }[c]]) L.ents.push(makeEnemy({ s: 'w', z: 's', f: 'h', d: 'd' }[c], cx, cy, wd));
      else if (c === 'B') L.ents.push(makeEnemy(nd.boss, cx, cy, wd));
    }
    L.grid.push(row);
  }
  dress(); L.cam = 0; L.camY = clamp(py - VH * .55, 0, LH * T - VH);
  const s = pstats();
  P = { x: px, y: py, w: 12, h: 28, vx: 0, vy: 0, face: 1, hp: s.mhp, fury: 0, inv: 1, atkT: 0, atkCD: 0, coy: 0, jb: 0, jumps: 0, ground: false, rev: 0,
        safeX: px, safeY: py, sx: px, sy: py, s, prevJ: false, prevA: false, holdK: 0, super: false, dead: 0, anim: 0, hit: new Set(),
        shieldOn: !!s.fx.shield, shieldT: 0, turboT: 0, starT: 0, magT: 0, dashT: 0, shootT: 0, flipT: 0, loop: null, trans: null, trail: [], an: novoAn(), petX: px - 12, petY: py - 10, petT: 1 };
  PAUSED = false; RESULT = null; BANNER = null; L.card = 0;
  playMusic(L.th.music);
  go('play');
}

// ---------- física ----------
function tileAt(tx, ty) { if (tx < 0 || tx >= L.w) return 1; if (ty < 0 || ty >= LH) return 0; return L.grid[ty][tx]; }
const isSolid = t => t === 1 || t === 2;
// altura do chão inclinado no centro do corpo (null = não tem rampa aqui)
function slopeAt(cx, feet) {
  const tx = Math.floor(cx / T); let best = null;
  for (let r = Math.floor((feet - 1) / T) - 1, k = 0; k < 3; k++, r++) { const t = tileAt(tx, r); if (!SLOPE[t]) continue; const y = r * T + 16 - slopeH(t, cx - tx * T); if (best === null || Math.abs(y - feet) < Math.abs(best - feet)) best = y; }
  return best;
}
function moveBody(o, dt, oneway = true) {
  o.wall = false; const was = o.ground, wsl = o.sl;
  o.x += o.vx * dt;
  const y0 = Math.floor(o.y / T), y1 = Math.floor((o.y + o.h - .01) / T), side = tx => { for (let ty = y0; ty <= y1; ty++) if (isSolid(tileAt(tx, ty)) && !(wsl && ty === y1)) return true; };
  if (o.vx > 0) { const tx = Math.floor((o.x + o.w) / T); if (side(tx)) { o.x = tx * T - o.w - .01; o.vx = 0; o.wall = true; } }
  else if (o.vx < 0) { const tx = Math.floor(o.x / T); if (side(tx)) { o.x = (tx + 1) * T + .01; o.vx = 0; o.wall = true; } }
  const prevBottom = o.y + o.h, land = y => { o.y = y - o.h; o.vy = 0; o.ground = true; };
  o.y += o.vy * dt; o.ground = false; o.sl = 0;
  const x0 = Math.floor(o.x / T), x1 = Math.floor((o.x + o.w - .01) / T);
  if (o.vy >= 0) {
    const s = slopeAt(o.x + o.w / 2, o.y + o.h);
    if (s !== null && (o.y + o.h >= s - .5 || (was && o.y + o.h >= s - 9)) && o.y + o.h < s + 26) { land(s); o.sl = 1; return; }
    const reach = was && wsl ? 5 : 0, ty = Math.floor((o.y + o.h + reach) / T);
    for (let tx = x0; tx <= x1; tx++) { const t = tileAt(tx, ty); if (isSolid(t) || (oneway && t === 3 && prevBottom <= ty * T + .5 && !o.drop)) { land(ty * T); break; } }
  } else {
    const ty = Math.floor(o.y / T);
    for (let tx = x0; tx <= x1; tx++) if (isSolid(tileAt(tx, ty))) { o.y = (ty + 1) * T; o.vy = 0; break; }
  }
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ---------- efeitos ----------
function burst(x, y, col, n = 10, sp = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(20, sp); L.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rnd(.3, .7), col, s: Math.random() < .5 ? 1 : 2 }); } }
const ring = (x, y, r, col = '#ffffff', life = .35) => L.parts.push({ ring: 1, x, y, r, life, col });
const pop = (im, x, y, s = 1) => L.parts.push({ im, x, y, vx: 0, vy: -46, life: .9, nog: 1, s }); // figurinha que sobe (no lugar de texto)
const bang = (x, y) => { sfx('boom'); burst(x, y, '#ffb030', 14, 170); burst(x, y, '#ffffff', 6, 90); for (const [r, c] of [[4, '#ffffff'], [12, '#ff8020']]) ring(x, y, r, c, .3); L.shake = Math.max(L.shake, .2); };

// ---------- controles: joystick na esquerda, botões na direita ----------
function ctrlLayout() { const r = W - SAFE_R - 6; return { jump: { x: r - 28, y: H - 40, r: 25 }, atk: { x: r - 84, y: H - 28, r: 20 }, star: { x: r - 74, y: H - 82, r: 18 } }; }
function held(name) { const c = ctrlLayout()[name]; return touches.some(p => Math.hypot(p.x - c.x, p.y - c.y) < c.r * 1.35); }
function input() {
  const s = pilot();
  return { l: s.x < -.3, r: s.x > .3, d: s.y > .6, u: s.y < -.55 && Math.abs(s.x) < .7, j: keys.Space || keys.KeyZ || held('jump'), a: keys.KeyX || keys.KeyJ || held('atk'), k: keys.KeyC || keys.KeyK || held('star') };
}

// ---------- combate: tudo em corações ----------
function hurtPlayer(fromX) {
  if (P.inv > 0 || P.dead > 0 || P.super || P.starT > 0 || L.morph || L.choice) return;
  if (P.shieldOn) { P.shieldOn = false; P.shieldT = P.s.fx.shield; P.inv = 1; sfx('hit'); burst(P.x + 5, P.y + 11, '#80f0ff', 14); return; }
  P.hp--; P.inv = 1.6; P.vy = -210; P.hurtT = .45; P.loop = null; P.rev = 0; P.vx = (P.x < fromX ? -1 : 1) * 150; sfx('hurt'); L.shake = .25;
  for (let i = 0; i < 6; i++) L.parts.push({ im: SPR.heart, x: P.x + 6, y: P.y, vx: rnd(-90, 90), vy: rnd(-170, -60), life: .5, s: .7 });
  if (P.hp <= 0) killPlayer();
}
function killPlayer() { P.hp = 0; P.dead = 1.6; P.vy = -330; P.super = false; P.loop = null; L.deaths++; sfx('boom'); L.shake = .4; }
function respawn() { P.x = P.safeX = P.sx; P.y = P.safeY = P.sy; P.vx = P.vy = 0; P.hp = P.s.mhp; P.inv = 2; P.dead = 0; for (const it of L.items) if (it.k === 'loop') it.right = P.x < it.x + LOOP_R; const b = L.ents.find(e => e.boss); if (b && L.lock && P.x < L.arenaX * T) { L.lock = false; b.active = false; b.hp = b.mhp; b.st = 'idle'; b.stT = 1; L.shots = []; playMusic(L.th.music); } }
function addFury(v) { P.fury = Math.min(100, P.fury + v * (1 + (P.s.fx.fury || 0))); }
function damageEnemy(e, dmg) {
  if (e.hp <= 0 || (e.boss && (!e.active || e.inv > 0 || L.morph))) return false;
  e.hp -= dmg; e.fl = .14; addFury(4); sfx('hit'); const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  if (e.boss) { e.inv = .3; burst(P.x + 6 + P.face * 16, P.y + 10, '#ffffff', 8, 130); if (e.hp <= 0) formDown(e); return true; }
  e.vx = (e.x > P.x ? 1 : -1) * 110; if (e.k !== 'd') e.vy = -120;
  if (e.hp <= 0) { // sai voando de cabeça pra baixo
    sfx('stomp'); addFury(8); burst(cx, cy, '#ffffff', 10, 120); ring(cx, cy, 5); L.falls.push({ im: foeFrame(e), x: cx, y: cy, vx: (cx > P.x ? 1 : -1) * 90, vy: -230, a: 0, t: 0 });
    L.items.push({ k: 'coin', x: cx, y: e.y, w: 8, h: 8, vx: rnd(-50, 50), vy: -200, phys: true });
    if (Math.random() < .1) L.items.push({ k: 'heart', x: cx, y: e.y, w: 9, h: 9, vx: 0, vy: -180, phys: true });
  }
  return true;
}
// forma vencida: se tem outra, começa a morfose; se era a última, explode
function formDown(e) {
  L.shots = []; e.hp = 0; e.vx = e.vy = 0; const nx = BOSSES[e.k].forms[e.fi + 1]; P.rev = 0;
  if (nx) { L.morph = { t: 0, e, a: e.form, b: nx }; sfx('charge'); } else { L.boom = { t: 0, e, n: 0 }; }
  L.shake = .6; bang(e.x + e.w / 2, e.y + e.h / 2); L.ents = L.ents.filter(q => q === e);
}
// o portal puxa o Téo, ele gira pra dentro e cai na Estrada das Estrelas
const PORTAL_T = 1;
function updPortal(dt) {
  const o = L.portal, it = o.it, cx = it.x + 20, cy = it.y + 20; o.t += dt; const k = Math.min(1, dt * 7); P.x += (cx - 6 - P.x) * k; P.y += (cy - 12 - P.y) * k; P.vx = P.vy = 0; P.flipT = .36 - (o.t * 2.4 % 1) * .35; P.ground = false; L.shake = o.t * .12;
  if (Math.random() < .8) { const a = Math.random() * 6.28; L.parts.push({ x: cx + Math.cos(a) * 60, y: cy + Math.sin(a) * 60, vx: -Math.cos(a) * 150, vy: -Math.sin(a) * 150, life: .4, col: ESM_COL[Math.floor(Math.random() * 6)], s: 2, nog: 1 }); }
  if (o.t < PORTAL_T) return; L.portal = null; it.t = 3; P.flipT = 0; P.vy = -240; P.vx = -P.face * 60; P.inv = 2;
  startBonus(L.nd.frag, (ok, saiu) => {
    go('play'); track = null; playMusic(L.th.music); if (saiu || !ok) return; const first = !S.frags[L.nd.frag];
    S.frags[L.nd.frag] = 1; L.fragGot = true; L.items = L.items.filter(q => q !== it); if (first) { S.gems += 100; L.gems += 100; } save(); sfx('ssr'); addFury(100); burst(cx, cy, ESM_COL[L.nd.frag], 40, 200); for (const r of [4, 20]) ring(cx, cy, r, '#ffe040', .6); BANNER = { t: 3, im: SPR.frag, s: fragCount() + '/6', c: '#ffe040' };
  });
}
// transformação: junta energia, explode em luz e sai flutuando (o mundo espera enquanto isso)
const TRANS_T = 2, TRANS_HIT = 1.05;
function transform() { P.trans = { t: 0 }; L.shots = L.shots.filter(b => b.p); P.vx = P.vy = 0; P.dashT = P.shootT = P.atkT = 0; P.loop = null; P.rev = 0; P.inv = TRANS_T + 1; sfx('charge'); }
function updTrans(dt) {
  const o = P.trans, was = o.t, cx = P.x + 6, cy = P.y + 12; o.t += dt;
  if (o.t < TRANS_HIT) { L.shake = .1; if (Math.random() < .9) { const a = Math.random() * 6.28, r = rnd(50, 90), v = 2.6; L.parts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: -Math.cos(a) * r * v, vy: -Math.sin(a) * r * v, life: 1 / v, col: Math.random() < .5 ? '#ffe040' : '#ffffff', s: 2, nog: 1 }); } if (Math.floor(was * 3) !== Math.floor(o.t * 3)) L.parts.push({ ring: 1, x: cx, y: cy + 14, r: 10, life: .3, col: '#ffe040' }); }
  if (was < TRANS_HIT && o.t >= TRANS_HIT) { P.super = true; P.fury = 100; sfx('super'); L.shake = .5; L.flash = .8; burst(cx, cy, '#ffe040', 70, 280); burst(cx, cy, '#ffffff', 30, 200); for (const r of [4, 14, 26]) L.parts.push({ ring: 1, x: cx, y: cy, r, life: .6, col: r === 14 ? '#ffffff' : '#ffe040' }); if (L.refuse) { for (const it of L.items) if (it.k === 'cage') { bang(it.x + 24, it.y + 40); it.free = 1; it.px = it.x + 24; it.py = it.y + it.h - 4; it.dir = 1; } } }
  if (L.refuse && o.t > TRANS_HIT) L.choice.y -= (o.t - TRANS_HIT) * 420 * dt;
  if (o.t >= TRANS_T) { P.trans = null; P.inv = 1; P.holdK = -99; if (L.refuse) startSpace(); }
}
function endSuper() { P.super = false; P.fury = 0; P.inv = 1; P.dashT = 0; sfx('hurt'); burst(P.x + 6, P.y + 12, '#ffe040', 24, 120); }
function spinAttack() {
  if (P.super) { // investida: atravessa os inimigos
    if (P.dashT > 0 || P.fury < 8) return; P.fury -= 6;
    P.dashT = .3; P.hit = new Set(); sfx('spin'); ring(P.x + 6 - P.face * 8, P.y + 14, 4, '#ffffff', .3); return;
  }
  if (P.fury < 30) return;
  P.fury -= 30; P.spinT = .4; sfx('spin'); ring(P.x + 5, P.y + 11, 6);
  for (const e of L.ents) if (e.hp > 0 && Math.hypot(e.x + e.w / 2 - P.x - 5, e.y + e.h / 2 - P.y - 11) < 52 + (e.boss ? 30 : 0)) damageEnemy(e, 2);
  for (const it of L.items) if (it.k === 'crate' && !it.open && Math.hypot(it.x - P.x, it.y - P.y) < 52) openCrate(it);
}

// ---------- atualização ----------
const slopeTan = o => { const f = o.y + o.h, a = slopeAt(o.x + o.w / 2 - 2, f), b = slopeAt(o.x + o.w / 2 + 2, f); return a === null || b === null ? 0 : (b - a) / 4; }; // positivo = desce pra direita
function updatePlat(dt) { stepPlat(dt); if (L && P) P.im = animTeo(P.an, dt); }
function stepPlat(dt) {
  L.t += dt; if (L.shake > 0) L.shake -= dt; if (L.flash > 0) L.flash -= dt * 2;
  const inp = input(), s = P.s;
  if (L.card < CARD_T) { L.card += dt; if (L.card < CARD_LOCK) { updFx(dt); return; } }
  if (L.goal) { L.goal.t += dt; if (L.goal.t > .9) P.vx *= .85; P.vy = Math.min(P.vy + GRAV * dt, 480); if (P.ground && L.goal.t > 1.5) { P.vy = -190; P.ground = false; } moveBody(P, dt); P.anim += Math.abs(P.vx) * dt / 9; updFx(dt); if (L.goal.t > 1.9 && !RESULT) stageClear(); return; }
  if (P.dead > 0) { P.dead -= dt; P.vy += 700 * dt; P.y += P.vy * dt; if (P.dead <= 0) respawn(); updFx(dt); return; }
  if (P.trans) { updTrans(dt); updFx(dt); return; }
  if (L.portal) { updPortal(dt); updFx(dt); return; }
  if (L.morph) { updMorph(dt); return; }
  if (L.boom) { updBoom(dt); return; }
  if (L.pick) { updPick(dt); return; }
  const sup = P.super, dir = P.rev ? 0 : (inp.r ? 1 : 0) - (inp.l ? 1 : 0), jv = JV * (sup ? 1.15 : 1);
  for (const k of ['dashT', 'shootT', 'flipT']) if (P[k] > 0) P[k] -= dt;
  // embalo: correndo sem parar ele vai ganhando velocidade
  if (dir && P.vx * dir > 125 && P.ground) P.mom = Math.min(1, (P.mom || 0) + dt / 1.6); else if (!dir || P.vx * dir < 60) P.mom = 0;
  const maxs = 145 * s.spd * (sup ? 1.6 : 1) * (P.turboT > 0 ? 1.45 : 1) * (1 + P.mom * .3), maxAll = Math.max(maxs, 440);
  P.skid = P.ground && dir && P.vx * dir < -30 && !P.loop; // freando ele continua olhando pra onde vai
  P.dir = dir; if (dir && !P.skid && P.dashT <= 0 && !P.loop) P.face = dir;
  if (P.skid && Math.random() < .5) L.parts.push({ x: P.x + 6 + P.face * 6, y: P.y + 26, vx: P.face * 30, vy: -20, life: .3, s: 2, col: '#ffffff' });
  P.up = P.ground && inp.u && Math.abs(P.vx) < 20 && !P.loop; const press = inp.j && !P.prevJ;
  if (P.rev) updRev(dt, inp, press);
  else if (P.up && press) { P.rev = .01; P.revT = 0; P.vx = 0; }
  else if (P.loop) updLoop(dt, dir, inp, press);
  else if (P.dashT > 0) { P.vx = P.face * 420; P.vy = 0; moveBody(P, dt / 2); moveBody(P, dt / 2); if (P.dashT < .03) P.vx = P.face * maxs; }
  else {
    const acc = P.ground ? 440 : 480, dec = (P.ground ? (dir ? 900 : 640) : 300) * (sup ? 2 : 1), tan = P.ground && P.sl ? slopeTan(P) : 0, fast = Math.abs(P.vx) > maxs;
    if (dir) { if (P.vx * dir < 0) P.vx += dir * dec * 1.3 * dt; else if (P.vx * dir < maxs) P.vx = Math.min(P.vx * dir + acc * dt, maxs) * dir; }
    else if (!tan || Math.abs(P.vx) < 90) { const d = dec * dt * (Math.abs(P.vx) > 200 ? .35 : 1); P.vx = Math.abs(P.vx) <= d ? 0 : P.vx - Math.sign(P.vx) * d; }
    if (fast && dir) P.vx -= Math.sign(P.vx) * Math.min(Math.abs(P.vx) - maxs, 70 * dt); // velocidade extra acaba devagar
    if (tan && Math.abs(P.vx) > 20) P.vx = clamp(P.vx + tan * (tan * P.vx > 0 ? 330 : 150) * dt, -maxAll, maxAll); // ladeira empurra
    P.vy = Math.min(P.vy + GRAV * dt, 480);
    P.coy = P.ground ? .1 : P.coy - dt; if (press) P.jb = .12; else P.jb -= dt;
    const extra = (s.dj ? 1 : 0) + (sup ? 1 : 0);
    if (P.jb > 0 && P.coy > 0) { P.vy = -jv + Math.min(0, tan * P.vx * .5); P.jb = 0; P.coy = 0; P.jumps = 0; P.sprung = false; P.mover = null; sfx('jump'); }
    else if (P.jb > 0 && P.coy <= 0 && P.jumps < extra) { P.vy = -jv * .9; P.jb = 0; P.jumps++; P.flipT = .36; P.sprung = false; sfx('jump'); burst(P.x + 5, P.y + 22, sup ? '#ffe040' : '#ffffff', 8, 60); }
    if (!inp.j && P.vy < -150 && !P.sprung) P.vy = -150;
    P.drop = inp.d; P.prevBottom = P.y + P.h; const was = P.ground, vx0 = P.vx; if (tan) { P.rampK = tan; P.rampT = .1; } else P.rampT -= dt; // a inclinação vale mais um instante, até o pé sair da ponta
    moveBody(P, dt / 2); moveBody(P, dt / 2); ride(dt);
    if (was && !P.ground && P.vy >= 0 && P.rampT > 0 && P.rampK * vx0 < -60) { P.vy = -Math.min(470, Math.abs(P.rampK * vx0) * 1.3 + 130); P.rampT = 0; P.sprung = true; sfx('spring'); } // ponta da rampa: decola
    if (P.ground) { P.jumps = 0; P.sprung = false; P.flipT = 0; }
    loopSides();
  }
  P.anim += Math.abs(P.vx) * dt / 9; if (P.hurtT > 0) P.hurtT -= dt;
  if (L.arenaX !== null) { // arena do chefe
    const ax = L.arenaX * T, b = L.ents.find(e => e.boss);
    if (!L.lock && P.x > ax + 60 && b) { L.lock = true; b.active = true; playMusic('chefe'); L.enter = 1.4; sfx('charge'); L.shake = .5; }
    if (L.lock && P.x < ax + 2) { P.x = ax + 2; if (P.vx < 0) P.vx = 0; } if (L.enter > 0) L.enter -= dt;
  }
  P.atkCD -= dt; P.atkT -= dt; if (P.spinT > 0) P.spinT -= dt;
  if (inp.a && !P.prevA && P.atkCD <= 0 && !P.rev) {
    sfx('shot');
    if (sup) { P.shootT = .24; P.atkCD = .24; L.shots.push({ p: 1, x: P.x + 6 + P.face * 18, y: P.y + 9, vx: P.face * 380, vy: 0, r: 5, dmg: 1.5, life: .8, col: '#ffe040', nova: true }); burst(P.x + 6 + P.face * 20, P.y + 9, '#fff8a0', 5, 70); }
    else { P.atkT = ATK_T; P.atkCD = .32; L.shots.push({ p: 1, fenda: 1, g: 1, r: 6, dmg: 2, life: 3, col: '#ffd860', bo: 0, a: 0, d: P.face, x: P.x + 6 + P.face * 10, y: P.y + (inp.u ? -2 : 6), vx: P.face * (inp.u ? 90 : 265) + P.vx * .6, vy: (inp.u ? -400 : -90) + Math.min(0, P.vy * .3) }); } // joga a chave: sai quase reta na altura dos bichos, cai e quica; mirando pra cima vai alto
  }
  const smash = hb => { for (const it of L.items) { if (it.k === 'crate' && !it.open && overlap(hb, it)) openCrate(it); if (it.k === 'power' && !it.got && overlap(hb, it)) { it.got = 1; grabPower(it); } if (it.k === 'cage' && L.choice && L.choice.t > 1.3 && overlap(hb, it)) pickEnd(it.who === 'mom' ? 'mae' : 'irma'); } };
  if (P.dashT > 0) { const hb = { x: P.x - 8, y: P.y - 4, w: P.w + 16, h: P.h + 6 }; P.inv = Math.max(P.inv, .15); for (const e of L.ents) if (e.hp > 0 && !P.hit.has(e) && overlap(hb, e)) { P.hit.add(e); damageEnemy(e, 2.5); } smash(hb); }
  const peel = Math.abs(P.vx) > 235 && !P.skid; // embalado de verdade: derruba bicho pequeno no caminho
  if (sup || peel) { P.trT = (P.trT || 0) - dt; if (P.trT <= 0 && Math.abs(P.vx) > 150 && !P.loop) { P.trT = .035; P.trail.push({ x: P.x, y: P.y, f: P.face, life: .2, im: P.im || SPR.boy.idle }); } }
  for (const q of P.trail) q.life -= dt; P.trail = P.trail.filter(q => q.life > 0);
  for (const b of L.shots) if (b.fenda && !b.off) smash({ x: b.x - 7, y: b.y - 7, w: 14, h: 14 });
  // ★: toque = giro / investida; segurar com fúria cheia = transformação
  if (inp.k) {
    P.holdK += dt;
    if (P.s.sup && !sup && P.fury >= 100 && P.holdK > .1) { if (Math.random() < .5) burst(P.x + 5, P.y + 22, '#ffe040', 2, 80); if (P.holdK >= .9) { if (L.choice) L.refuse = true; transform(); P.holdK = -99; } }
  } else { if (P.holdK > 0 && P.holdK < .3) spinAttack(); P.holdK = 0; }
  if (P.super) { P.fury -= 6 * dt * (1 - fragCount() * .1); if (P.fury <= 0) endSuper(); if (Math.random() < .6) L.parts.push({ x: P.x + rnd(-2, 12), y: P.y + rnd(0, 22), vx: 0, vy: -60, life: .4, col: Math.random() < .5 ? '#ffe040' : '#ffffff', s: 1 }); }
  P.prevJ = inp.j; P.prevA = inp.a; P.inv -= dt;
  for (const k of ['turboT', 'starT', 'magT']) if (P[k] > 0) { P[k] -= dt; if (P[k] <= 0) sfx('click'); }
  if (P.starT > 0 && Math.random() < .5) L.parts.push({ x: P.x + rnd(-4, 14), y: P.y + rnd(-4, 26), vx: 0, vy: -30, life: .35, s: 2, col: ['#ff60c0', '#ffe040', '#60f0ff', '#ffffff'][Math.floor(Math.random() * 4)] });
  if ((P.turboT > 0 || peel) && P.ground && Math.abs(P.vx) > 60 && Math.random() < .5) L.parts.push({ x: P.x + 6 - P.face * 8, y: P.y + 24 + rnd(0, 4), vx: -P.face * 40, vy: -10, life: .3, s: 2, col: '#ffffff' });
  if (s.fx.shield && !P.shieldOn) { P.shieldT -= dt; if (P.shieldT <= 0) P.shieldOn = true; }
  updatePet(dt);
  // chão seguro / espinhos / buracos
  const fx0 = Math.floor((P.x + 2) / T), fx1 = Math.floor((P.x + P.w - 2) / T);
  if (P.ground && !P.mover && !P.loop) { const ty = Math.floor((P.y + P.h + 1) / T); let ok = true; for (let x = fx0 - 2; x <= fx1 + 2; x++) ok = ok && isSolid(tileAt(x, ty)); if (ok) { P.safeX = P.x; P.safeY = P.y; } } // 2 blocos de folga: renascer com espaço pra correr
  let fell = P.y > LH * T + 10; const fy = Math.floor((P.y + P.h - 3) / T);
  for (let tx = fx0; tx <= fx1; tx++) if (tileAt(tx, fy) === 4) fell = true;
  if (fell) {
    if (P.super && P.y < LH * T) P.vy = -JV;
    else { P.hp--; sfx('hurt'); L.shake = .25; burst(P.x + 6, P.y + 20, '#ffffff', 16, 150); if (P.hp <= 0) killPlayer(); else { P.x = P.safeX; P.y = P.safeY; P.vx = P.vy = 0; P.inv = 1.4; ring(P.x + 6, P.y + 14, 40, '#80f0ff', .3); } }
  }
  if (L.choice) updChoice(dt, inp);
  updEnemies(dt, inp, peel); updItems(dt); updFx(dt); camTo(dt, inp);
}
function camTo(dt, inp, fx, fy) {
  const minX = L.lock ? L.arenaX * T : 0, maxX = L.w * T - VW; L.look += ((inp && P.up && !P.rev ? -34 : inp && inp.d && P.ground && Math.abs(P.vx) < 10 ? 40 : 0) - L.look) * Math.min(1, dt * 4);
  const tx = clamp(fx ?? P.x + 5 - VW / 2 + P.face * 20 + P.vx * .16, minX, Math.max(minX, maxX)), ty = clamp((fy ?? P.y - VH * .55) + L.look, 0, LH * T - VH);
  L.cam += (tx - L.cam) * Math.min(1, dt * (Math.abs(P.vx) > 250 ? 10 : 7)); L.camY += (ty - L.camY) * Math.min(1, dt * (P.vy > 300 ? 9 : 5));
}
// ARRANCADA: parado, olhando pra cima, aperta A. As pernas giram no lugar ("bim, bim, bim") e, ao soltar o direcional, ele dispara
function updRev(dt, inp, press) {
  P.vx = 0; P.vy = 0; if (inp.r) P.face = 1; if (inp.l) P.face = -1;
  P.rev = Math.min(1, P.rev + dt * 1.15 + (press ? .14 : 0)); P.revT -= dt;
  if (P.revT <= 0 || press) { P.revT = .15 - P.rev * .06; tone(300 + P.rev * 620, 420 + P.rev * 900, .09, 'square', .05); ring(P.x + 6 - P.face * 6, P.y + 24, 3 + P.rev * 5, P.rev > .95 ? '#ffe040' : '#ffffff', .12); }
  if (Math.random() < .8) L.parts.push({ x: P.x + 6 - P.face * 10, y: P.y + 24 + rnd(-3, 4), vx: -P.face * rnd(60, 190), vy: rnd(-50, -5), life: .35, s: 2, col: '#ffffff' });
  if (inp.u) return;
  if (P.rev > .28) { P.vx = P.face * (250 + 180 * P.rev); sfx('dash'); L.shake = .15; burst(P.x + 6, P.y + 26, '#ffffff', 16, 150); ring(P.x + 6, P.y + 16, 8, '#ffe040', .3); }
  P.rev = 0;
}
// LOOP: um lado do anel fica sólido até a volta terminar. Sem embalo a gravidade ganha e ele escorrega de volta
const LOOP_G = 170;
function loopSides() {
  const cx = P.x + P.w / 2, cy = P.y + P.h / 2, r = LOOP_R - 14;
  for (const it of L.items) if (it.k === 'loop') {
    const dx = cx - it.x, dy = cy - it.y; if (Math.abs(dx) > LOOP_R + 6) { if (Math.abs(dx) < LOOP_R + 90) it.right = dx < 0; continue; }
    if (dy < -LOOP_R - 20 || dy > LOOP_R || (dx > 0) !== it.right) continue; const d = Math.hypot(dx, dy);
    if (d >= r - .5 && d < r + 16 && P.vx * dx + P.vy * dy >= 0 && Math.abs(P.vx) + Math.abs(P.vy) > 1) { const a = Math.atan2(dx, dy); P.loop = { it, a, v: P.vx * Math.cos(a) - P.vy * Math.sin(a) }; P.mover = null; return; }
  }
}
function updLoop(dt, dir, inp, press) {
  const o = P.loop, c = o.it, r = LOOP_R - 14, sg = c.right ? 1 : -1; o.v -= LOOP_G * Math.sin(o.a) * dt; if (dir && Math.abs(o.v) < 170) o.v += dir * 80 * dt * (Math.cos(o.a) > .3 ? 1 : 0); o.a += o.v / LOOP_R * dt;
  P.vy = 0; P.ground = true; P.vx = o.v; if (Math.abs(o.v) > 20) P.face = Math.sign(o.v); P.x = c.x + Math.sin(o.a) * r - P.w / 2; P.y = c.y + Math.cos(o.a) * r - P.h / 2;
  if (o.a * sg >= 6.283) { P.loop = null; c.right = !c.right; P.x = c.x + sg * 2 - P.w / 2; P.y = c.base - P.h; P.sl = 0; ring(c.x, c.base - 10, 6, '#ffe040', .4); return; }
  if (o.a * sg <= 0) { P.loop = null; P.x = c.x - sg * 1 - P.w / 2; P.y = c.base - P.h; return; }
  const cs = Math.cos(o.a);
  if (press && cs > .2) { P.loop = null; P.vx = o.v * cs - Math.sin(o.a) * 120; P.vy = -JV * .9 - Math.max(0, o.v * Math.sin(o.a)) * .3; P.ground = false; P.coy = 0; P.x -= Math.sin(o.a) * 3; sfx('jump'); return; }
  if (cs < -.15 && Math.abs(o.v) < 55) { P.loop = null; P.vx = 0; P.vy = 0; P.ground = false; P.coy = 0; P.hurtT = .3; P.x -= Math.sign(Math.sin(o.a)) * 4; } // sem força lá em cima: despenca
}
// plataformas que se mexem levam quem está em cima
function ride(dt) {
  P.mover = null;
  for (const m of L.movers) { const a = L.t * .9 + m.ph; const nx = m.x0 + (m.v ? 0 : Math.sin(a) * 44), ny = m.y0 + (m.v ? Math.sin(a) * 40 : 0), dx = nx - m.x, dy = ny - m.y; m.x = nx; m.y = ny; const f = P.y + P.h; if (P.vy >= 0 && P.x + P.w > m.x && P.x < m.x + m.w && P.prevBottom <= m.y - Math.min(dy, 0) + 5 && f >= m.y - 3 && !P.drop) { P.y = m.y - P.h; P.x += dx; P.vy = 0; P.ground = true; P.mover = m; } }
}
// enfeites do chão e apoios das plataformas: calculados uma vez por fase
function dress() {
  const A = L.A.tiles, pr = A.props; L.props = []; L.runs = [];
  for (let y = 0; y < LH; y++) for (let x = 0; x < L.w; x++) { const t = L.grid[y][x]; if (t !== 2 && t !== 3) continue; let n = 1; while (L.grid[y][x + n] === t) n++; let d = 0; if (A.post && n > 1) { d = 1; while (y + d < LH && !isSolid(L.grid[y + d][x]) && !SLOPE[L.grid[y + d][x]]) d++; } L.runs.push({ t, x, y, n, d }); x += n - 1; }
  const busy = L.items.filter(i => ['spring', 'boost', 'check', 'exit', 'singer', 'loop', 'crate', 'cage'].includes(i.k)); let last = -1, free = 0;
  for (let x = 3; x < L.w - 1; x++) {
    const y = L.grid.findIndex((r, i) => i > 3 && r[x] === 1); if (y < 0 || x * T < free || hash(x * 3.7 + L.nd.seed) > .5) continue;
    let k = Math.floor(hash(x * 9.1 + L.nd.seed) * pr.length); if (k === last) k = (k + 1) % pr.length; const im = pr[k], X = x * T + 8 - im.width / 2, w = Math.ceil(im.width / 2 / T) - (im.width < 24 ? 1 : 0);
    let ok = true; for (let q = -w; q <= w; q++) ok = ok && tileAt(x + q, y) === 1 && !tileAt(x + q, y - 1) && !(tileAt(x + q, y - 2) && im.height > 24); if (!ok || busy.some(i => Math.abs(i.x + i.w / 2 - X - im.width / 2) < im.width / 2 + (i.k === 'loop' ? 60 : 26))) continue;
    L.props.push({ im, x: Math.round(X), y: y * T - im.height + 1 }); last = k; free = X + im.width + 6;
  }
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
      if (best) { const a = Math.atan2(best.y + best.h / 2 - P.petY - 4, best.x + best.w / 2 - P.petX - 4); L.shots.push({ p: 1, x: P.petX + 4, y: P.petY + 4, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 2, dmg: .5, life: 1, col: PET[S.pet].col }); P.petT = 1.3; }
    }
  }
}
function foeFrame(e) { const f = L.A.foes[e.k]; if (e.k === 'h') return f[!e.ground ? 0 : e.jt < .3 ? 2 : Math.floor(e.t * 4) % 2]; return f[Math.floor(e.t * (e.k === 'd' ? 12 : 8)) % 4]; }
function updEnemies(dt, inp, peel) {
  for (const e of L.ents) {
    if (e.hp <= 0) continue;
    e.fl -= dt; e.t += dt; if (e.cd > 0) e.cd -= dt; if (e.inv > 0) e.inv -= dt;
    if (!e.boss && Math.abs(e.x - P.x) > VW * .9) continue; // longe da tela, dorme
    if (e.k === 'w' || e.k === 's') {
      if (Math.abs(e.vx) > e.spd * 1.2) e.vx *= .9; else e.vx = (Math.abs(e.vx) < 3 ? -1 : Math.sign(e.vx)) * e.spd;
      e.vy = Math.min(e.vy + GRAV * dt, 450); moveBody(e, dt); if (e.wall) e.vx = -(e.wv || e.spd); e.wv = e.vx;
      if (e.ground) { const ax = Math.floor((e.vx > 0 ? e.x + e.w + 1 : e.x - 1) / T); if (![-6, 2, 14].some(q => { const t = tileAt(ax, Math.floor((e.y + e.h + q) / T)); return isSolid(t) || t === 3 || SLOPE[t]; })) e.vx = -e.vx; }
    } else if (e.k === 'h') {
      e.vy = Math.min(e.vy + GRAV * dt, 450); moveBody(e, dt);
      if (e.ground) { e.vx *= .8; e.jt -= dt; if (e.jt <= 0 && Math.abs(P.x - e.x) < 190) { e.vy = -320; e.vx = Math.sign(P.x - e.x) * 74; e.ground = false; e.jt = 1.3 + Math.random() * .5; } }
    } else if (e.k === 'd') {
      const dx = P.x - e.x, dy = P.y - 6 - e.y, d = Math.hypot(dx, dy); e.dir = Math.sign(dx);
      if (d < 170) { e.x += dx / d * e.spd * dt; e.y += dy / d * e.spd * dt; } else { e.x += Math.sin(e.t) * 18 * dt; e.y += (e.by - e.y) * dt; }
      e.y += Math.cos(e.t * 4) * 14 * dt; if (Math.abs(e.vx) > 1) { e.x += e.vx * dt; e.vx *= .9; }
      if (e.wd >= 2 && d < 190 && (e.sh -= dt) <= 0) { e.sh = 2.6; sfx('shot'); L.shots.push({ x: e.x + e.w / 2, y: e.y + e.h, vx: dx / d * 100, vy: dy / d * 100, r: 4, life: 3, col: '#ff60c0', ghost: true }); }
    } else if (e.boss) updBoss(e, dt);
    if (e.y > LH * T + 40) e.hp = 0;
    if (P.dead > 0 || !overlap(P, e) || (e.boss && !e.active) || L.morph || L.boom) continue; // contato
    if (P.super || P.starT > 0) { if (!(e.cd > 0)) { e.cd = e.boss ? .8 : .3; damageEnemy(e, e.boss ? 1 : 3); } continue; }
    if (e.k !== 's' && P.vy > 40 && P.prevBottom <= e.y + 10) { damageEnemy(e, 2); P.vy = inp.j ? -JV * 1.05 : -JV * .75; P.jumps = 0; P.sprung = false; sfx('stomp'); if (e.boss) P.vx = Math.sign(P.x + 6 - e.x - e.w / 2 || 1) * 140; }
    else if (peel && !e.boss && e.k !== 's') { damageEnemy(e, 3); L.shake = .1; }
    else hurtPlayer(e.x + e.w / 2);
  }
  L.ents = L.ents.filter(e => e.hp > 0 || e.boss);
  for (const b of L.shots) {
    if (b.fenda) { updFenda(b, dt); continue; }
    if (b.g) b.vy += GRAV * .6 * dt; if (b.back) { b.t += dt; if (b.t > .75) b.vx -= b.d * 900 * dt; if (b.t > 1.6) b.life = 0; }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.a = (b.a || 0) + dt * 9;
    if (!b.ghost && isSolid(tileAt(Math.floor(b.x / T), Math.floor(b.y / T)))) { b.life = 0; burst(b.x, b.y, b.col, 5, 70); }
    const box = { x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 };
    if (b.p) { for (const e of L.ents) if (e.hp > 0 && overlap(box, e)) { damageEnemy(e, b.dmg); b.life = 0; burst(b.x, b.y, b.col, 6, 80); break; } }
    else if (P.dead <= 0 && overlap(box, P)) { if (P.atkT > 0 && !b.back && !b.wave) { b.p = 1; b.dmg = 1; b.vx = P.face * 260; b.vy = -40; b.g = 0; b.ghost = true; b.life = 1; sfx('stomp'); } else { hurtPlayer(b.x); if (!b.back) b.life = 0; } } // chave na hora certa devolve o tiro
  }
  L.shots = L.shots.filter(b => b.life > 0);
}
// CHAVE DE FENDA arremessada: gira no ar, cai com a gravidade, quica no chão e ricocheteia no que acertar
function updFenda(b, dt) {
  b.vy += GRAV * .62 * dt; b.life -= dt; b.a += b.d * dt * (b.bo > 1 ? 4 : 22); const solid = (x, y) => { const t = tileAt(Math.floor(x / T), Math.floor(y / T)); return isSolid(t) || (b.vy > 0 && t === 3 && y % T < 9) || (SLOPE[t] && y > (slopeAt(x, y) ?? 1e9)); };
  const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, cai = () => { b.bo++; sfx('click'); burst(b.x, b.y, '#ffffff', 3, 60); if (b.bo > 2) { b.off = 1; b.life = Math.min(b.life, .3); } };
  if (solid(nx, b.y - 2)) { b.vx *= -.45; b.d = -b.d; cai(); } else b.x = nx;
  if (solid(b.x, ny + (b.vy > 0 ? 4 : -4))) { b.vy *= -.5; b.vx *= .7; if (Math.abs(b.vy) < 40) { b.vy = 0; b.vx *= .8; } cai(); } else b.y = ny;
  if (b.off) return; const box = { x: b.x - 8, y: b.y - 8, w: 16, h: 16 };
  for (const e of L.ents) if (e.hp > 0 && (!e.boss || e.active) && overlap(box, e)) { damageEnemy(e, e.boss ? 1.5 : b.dmg); b.off = 1; b.life = .5; b.vx *= -.35; b.vy = -210; b.d = -b.d; burst(b.x, b.y, '#ffffff', 8, 130); ring(b.x, b.y, 3, '#ffe040', .2); return; }
  for (const q of L.shots) if (!q.p && !q.back && !q.wave && q.life > 0 && Math.hypot(q.x - b.x, q.y - b.y) < q.r + 9) { q.p = 1; q.dmg = 1; q.vx = b.d * 260; q.vy = -40; q.g = 0; q.ghost = true; q.life = 1; sfx('stomp'); } // acertou um tiro: devolve
}
// ---------- chefes: todo ataque avisa antes (e.a sobe), acerta e deixa uma brecha ----------
function updBoss(e, dt) {
  if (!e.active || e.hp <= 0 || L.enter > 0) return;
  const k = e.spd * (e.hp < e.mhp / 2 ? 1.25 : 1), ax = L.arenaX * T + 6, bx_ = L.w * T - 70 - e.w, cx = e.x + e.w / 2, px = P.x + 6, go_ = (st, t) => { e.st = st; e.stT = t; }, nxt = l => l[e.n++ % l.length], fly = e.form === 'trono';
  const wave = () => { L.shake = .4; sfx('boom'); burst(cx, e.floor - 4, '#ffd080', 20, 170); for (const d of [-1, 1]) L.shots.push({ wave: 1, x: cx + d * e.w * .4, y: e.floor - 9, vx: d * 150 * k, vy: 0, r: 7, life: 2.4, col: '#ffb030' }); };
  const fan = (n, y, v, sp = .2, col = '#ff40c0') => { const a0 = Math.atan2(P.y + 14 - y, px - cx); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * sp; L.shots.push({ x: cx, y, vx: Math.cos(a) * v * k, vy: Math.sin(a) * v * k, r: 4, life: 3.4, col, ghost: true }); } sfx('shot'); };
  e.stT -= dt * k; e.move = false; e.a = Math.max(0, e.a - dt * 3);
  if (!fly) { e.vy = Math.min(e.vy + GRAV * dt, 520); if (e.st !== 'rush' && e.st !== 'leap' && e.st !== 'walk') e.vx = 0; const was = e.ground; e.x = clamp(e.x + e.vx * dt, ax, bx_); e.y += e.vy * dt; e.ground = e.y >= e.floor - e.h; if (e.ground) { e.y = e.floor - e.h; e.vy = 0; } e.move = Math.abs(e.vx) > 5 && e.ground; if (e.ground && !was && e.st === 'leap') { wave(); go_('stun', .9); } }
  const st = e.st;
  if (st === 'idle') { e.face = px > cx ? 1 : -1; if (e.stT <= 0) { const m = nxt({ garra: ['walk', 'throw', 'rush'], garra2: ['leap', 'spit', 'leap', 'rush'], trono: ['fan', 'dive', 'ring'], colosso: ['walk', 'punch', 'core', 'walk'] }[e.form]); e.next = m; go_(m === 'walk' ? 'walk' : 'tell', m === 'walk' ? 1.6 : m === 'rush' ? .75 : .6); if (m !== 'walk') sfx('charge'); } }
  else if (st === 'walk') { e.vx = Math.sign(px - cx) * 62 * k; e.face = px > cx ? 1 : -1; if (e.stT <= 0 || Math.abs(px - cx) < 34) { e.vx = 0; e.next = 'slam'; go_('tell', .65); sfx('charge'); } }
  else if (st === 'tell') { e.a = Math.min(1, e.a + dt * 5); e.jig = 1; if (e.stT <= 0) { const m = e.next; e.a = 0; e.jig = 0;
    if (m === 'rush') { e.dir = px > cx ? 1 : -1; e.vx = e.dir * 235 * k; e.face = e.dir; go_('rush', 4); sfx('dash'); }
    else if (m === 'leap') { e.vy = -450; e.ground = false; e.vx = clamp((px - cx) * 1.05, -240, 240); go_('leap', 9); sfx('jump'); }
    else if (m === 'dive') { e.tx = clamp(px - e.w / 2, ax, bx_); go_('dive', 1.7); }
    else { if (m === 'throw') for (let i = 0; i < 3; i++) L.shots.push({ gear: 1, x: cx + e.face * 40, y: e.y + 6, vx: (px - cx) * (.45 + i * .3), vy: -300 - i * 30, r: 6, life: 3, col: '#c0c8d8', g: 1 });
      if (m === 'slam') wave(); if (m === 'spit') for (let i = 0; i < 5; i++) L.shots.push({ x: cx, y: e.y + 34, vx: (px - cx) * .6 + (i - 2) * 55, vy: -330 + Math.abs(i - 2) * 25, r: 5, life: 3, col: '#ff8020', g: 1 });
      if (m === 'fan') fan(5, e.y + 40, 140); if (m === 'core') fan(6, e.y + 44, 140, .16, '#ff3080'); if (m === 'ring') { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; L.shots.push({ x: cx, y: e.y + 40, vx: Math.cos(a) * 110 * k, vy: Math.sin(a) * 110 * k, r: 4, life: 3, col: '#60ff90', ghost: true }); } sfx('power'); }
      if (m === 'punch') { e.fist = px > cx ? 1 : -1; L.shots.push({ back: 1, t: 0, d: e.fist, x: cx + e.fist * 50, y: e.floor - 16, vx: e.fist * 340, vy: 0, r: 13, life: 3, ghost: true }); sfx('dash'); go_('punch', 1.7); return; }
      go_(m === 'slam' ? 'stun' : 'idle', m === 'slam' ? 1 : .9); if (m !== 'slam') sfx('shot'); } } }
  else if (st === 'rush') { if (Math.random() < .6) L.parts.push({ x: cx - e.dir * e.w / 2, y: e.floor - 4, vx: -e.dir * 60, vy: -40, life: .4, s: 3, col: '#c8b0a0' }); if (e.x <= ax || e.x >= bx_) { e.vx = 0; L.shake = .5; sfx('boom'); burst(e.dir > 0 ? e.x + e.w : e.x, e.y + 30, '#ffe080', 24, 200); go_('stun', 1.5); } }
  else if (st === 'dive') { e.x += clamp(e.tx - e.x, -300 * dt, 300 * dt); e.y = Math.min(e.y + 330 * k * dt, e.floor - e.h); if (e.y >= e.floor - e.h && !e.hitF) { e.hitF = 1; wave(); go_('stun', 1.5); } }
  else if (st === 'punch') { if (e.stT <= 0) { e.fist = 0; sfx('hit'); go_('idle', .5); } }
  else if (st === 'stun') { if (Math.random() < .15) L.parts.push({ x: cx + rnd(-30, 30), y: e.y - 4, vx: rnd(-20, 20), vy: -30, life: .5, s: 2, nog: 1, col: '#ffe040' }); if (e.stT <= 0) { e.hitF = 0; go_('idle', .7); } }
  if (fly && st !== 'dive' && st !== 'stun') { const tx = clamp(px - e.w / 2 + Math.sin(e.t) * 60, ax, bx_), ty = e.floor - e.h - 74 + Math.sin(e.t * 2) * 10; e.x += clamp(tx - e.x, -80 * k * dt, 80 * k * dt); e.y += clamp(ty - e.y, -120 * dt, 120 * dt); }
}
// a morfose: a luta para, a câmera olha pro chefe e a forma velha vira a nova na frente do jogador
function updMorph(dt) {
  const m = L.morph, e = m.e, was = m.t; m.t += dt; P.vx *= .85; P.vy = Math.min(P.vy + GRAV * dt, 480); moveBody(P, dt); P.anim += Math.abs(P.vx) * dt / 9; if (P.y > e.floor) { P.x = P.safeX; P.y = P.safeY; }
  m.cx ??= e.x + e.w / 2; m.cy ??= Math.min(e.y + e.h / 2, e.floor - BOSS[m.b].h / 2 - 2); m.cx += (clamp(m.cx, L.arenaX * T + 90, L.w * T - 160) - m.cx) * dt * 2; const by = e.floor - BOSS[m.b].h / 2; if (m.t > 1) m.cy += (by - m.cy) * dt * 3;
  if (Math.floor(was * 5) !== Math.floor(m.t * 5)) { if (m.t < 1) sfx('hit'); else if (m.t < 2.6) tone(120 + m.t * 160, 300 + m.t * 260, .16, 'sawtooth', .05); }
  if (m.t > 1 && m.t < 2.7) { L.shake = Math.max(L.shake, .08); const a = Math.random() * 6.28, r = 110; L.parts.push({ x: m.cx + Math.cos(a) * r, y: m.cy + Math.sin(a) * r, vx: -Math.cos(a) * 260, vy: -Math.sin(a) * 260, life: .4, s: 2, nog: 1, col: ['#ff50c0', '#ffe060', '#ffffff'][Math.floor(rnd(0, 3))] }); }
  if (m.t >= MORPH_T) { e.x = m.cx - e.w / 2; setForm(e, e.fi + 1); e.y = e.floor - e.h; L.morph = null; L.shake = .7; L.flash = .7; sfx('super'); burst(m.cx, m.cy, '#ffffff', 40, 260); for (const r of [6, 24]) ring(m.cx, m.cy, r, '#ff60c0', .5); P.inv = 1.4; }
  camTo(dt, null, m.cx - VW / 2, m.cy - VH * .5); updFx(dt);
}
function updBoom(dt) {
  const b = L.boom, e = b.e, cx = e.x + e.w / 2, cy = e.y + e.h / 2; b.t += dt; e.t += dt; P.vx *= .85; P.vy = Math.min(P.vy + GRAV * dt, 480); moveBody(P, dt);
  if (b.t < 2.2 && b.t > b.n * .16) { b.n++; bang(cx + rnd(-e.w / 2, e.w / 2), cy + rnd(-e.h / 2, e.h / 2)); }
  if (b.t >= 2.2 && !b.end) { b.end = 1; e.gone = 1; L.flash = 1; L.shake = .9; burst(cx, cy, '#ffe040', 60, 320); burst(cx, cy, '#ff6020', 40, 220); for (const r of [6, 26, 50]) ring(cx, cy, r, '#ffffff', .6); sfx('win'); for (let i = 0; i < 16; i++) L.items.push({ k: 'coin', x: cx, y: cy, w: 8, h: 8, vx: rnd(-150, 150), vy: rnd(-330, -160), phys: true }); }
  if (b.t > 3) { L.boom = null; L.ents = []; if (e.k === 'garra') L.items.push({ k: 'exit', x: (L.arenaX + 18) * T, y: e.floor - 32, w: 16, h: 32 }); else startChoice(e.floor); }
  camTo(dt, null, cx - VW / 2, cy - VH * .5); updFx(dt);
}
// ---------- A ESCOLHA: sem menu. As duas cápsulas descem e o jogador anda até quem quer salvar ----------
function startChoice(fl) {
  const x = q => (L.arenaX + q) * T; L.choice = { t: 0, fl, x: x(17.5), y: fl - 230 }; L.lock = true; playMusic('map');
  for (const [who, q] of [['mom', 7], ['sis', 26]]) L.items.push({ k: 'cage', who, x: x(q), y: fl - 260, ty: fl - 78, w: 48, h: 78 });
  if (goldCount() === 3) L.items.push({ k: 'hyper', x: x(16.7), y: fl - 200, ty: fl - 30, w: 28, h: 30 });
  if (P.s.sup) P.fury = 100;
}
function updChoice(dt) {
  const c = L.choice; c.t += dt; c.y += (c.fl - 150 + Math.sin(c.t * 2) * 6 - c.y) * dt * 2;
  for (const it of L.items) if (it.ty) { it.y += (it.ty - it.y) * Math.min(1, dt * 4); if (it.k === 'hyper' && c.t > 1.3 && overlap(P, it)) pickEnd('troca'); }
}
function pickEnd(id) { if (L.pick) return; L.pick = { id, t: 0 }; P.face = 1; P.rev = 0; sfx('part'); for (const it of L.items) if (it.k === 'cage') { it.free = id === 'troca' || (id === 'mae') === (it.who === 'mom'); if (it.free) { bang(it.x + 24, it.y + 30); burst(it.x + 24, it.y + 40, '#c0f4ff', 40, 200); it.px = it.x + 24; it.py = it.y + it.h - 4; } } }
function updPick(dt) {
  const k = L.pick; k.t += dt; P.vx *= .8; P.vy = Math.min(P.vy + GRAV * dt, 480); moveBody(P, dt); let n = 0;
  for (const it of L.items) if (it.k === 'cage') {
    if (it.free) { const side = n++ ? 1 : -1, tx = P.x + 6 + side * 24, d = tx - it.px; it.run = Math.abs(d) > 3; it.dir = Math.sign(d); if (it.run && k.t > .5) it.px += clamp(d, -130 * dt, 130 * dt); else if (!it.run) { it.dir = -side; if (Math.random() < .06) L.parts.push({ im: SPR.heart, x: P.x + 6 + side * 12, y: P.y - 8, vx: rnd(-10, 10), vy: -34, life: 1, nog: 1, s: 1 }); } }
    else if (k.t > 1.2) { it.ty = 0; it.y -= (k.t - 1.2) * 90 * dt; it.x += (L.choice.x - 24 - it.x) * dt * 1.4; }
  }
  if (k.t > 1.4) L.choice.y -= (k.t - 1.4) * 80 * dt; if (k.id === 'troca') { const h = L.items.find(i => i.k === 'hyper'); if (h) { h.ty = 0; h.x += (L.choice.x - 14 - h.x) * dt * 4; h.y += (L.choice.y + 20 - h.y) * dt * 4; } }
  camTo(dt, null, L.choice.x - VW / 2, L.choice.fl - VH * .72); updFx(dt); if (k.t > 4.6) finishGame(k.id);
}
function openCrate(it) { it.open = true; sfx('gem'); S.gems += 5; L.gems += 5; pop(SPR.gem, it.x + 14, it.y); burst(it.x + 14, it.y + 12, '#f0b060', 26, 160); for (let i = 0; i < 8; i++) L.items.push({ k: 'coin', x: it.x + 10, y: it.y, w: 8, h: 8, vx: rnd(-100, 100), vy: rnd(-280, -150), phys: true }); }
function heal(n) { P.hp = Math.min(P.s.mhp, P.hp + n); P.healT = .6; for (let i = 0; i < n * 2 + 1; i++) L.parts.push({ im: SPR.heart, x: P.x + rnd(-8, 20), y: P.y + rnd(0, 24), vx: 0, vy: -50, life: .8, nog: 1, s: 1 }); }
function getCoin(n) { addFury(1.5); const a = Math.floor(L.coins / 50); L.coins += n; if (Math.floor(L.coins / 50) > a) { sfx('lvl'); if (P.hp < P.s.mhp) heal(1); else { S.gems += 10; L.gems += 10; pop(SPR.gem, P.x + 6, P.y - 6, 1.5); } } } // 50 moedas = 1 coração
function updItems(dt) {
  const f = P.s.fx, mag = Math.max(f.magnet || 0, P.magT > 0 ? 130 : 0), got = [];
  for (const it of L.items) {
    if (it.t > 0) it.t -= dt; if (it.got) continue;
    if (it.phys) { it.vy = Math.min((it.vy || 0) + GRAV * dt, 400); moveBody(it, dt); if (it.ground) it.vx *= .8; }
    if (mag && (it.k === 'coin' || it.k === 'gem')) { const dx = P.x + 5 - it.x, dy = P.y + 11 - it.y, d = Math.hypot(dx, dy); if (d < mag) { it.phys = false; it.x += dx / d * 260 * dt; it.y += dy / d * 260 * dt; } }
    if (it.k === 'loop' || !overlap(P, it) || P.dead > 0) continue;
    if (it.k === 'spring') { if (!P.loop && (P.vy >= 0 && P.prevBottom <= it.y + 8 || P.ground)) { P.vy = -630; P.y = it.y - P.h; P.ground = false; P.jumps = 0; P.coy = 0; P.rev = 0; P.sprung = true; P.dashT = 0; it.t = .25; sfx('spring'); burst(it.x + 10, it.y, '#ffffff', 8, 80); } }
    else if (it.k === 'boost') { if (P.ground && !(it.t > 0) && !P.rev) { P.vx = P.face * Math.max(330, Math.abs(P.vx)); it.t = .5; sfx('dash'); burst(P.x + 6, P.y + 26, '#ffb030', 12, 100); } }
    else if (it.k === 'coin') { it.got = 1; getCoin(1 + (Math.random() < (f.coin || 0) ? 1 : 0)); sfx('coin'); ring(it.x + 4, it.y + 4, 2, '#ffe080', .12); }
    else if (it.k === 'gem') { it.got = 1; S.gems += 5; L.gems += 5; sfx('gem'); pop(SPR.gem, it.x + 4, it.y); }
    else if (it.k === 'heart') { it.got = 1; heal(1); sfx('coin'); }
    else if (it.k === 'power') { it.got = 1; grabPower(it); if (P.vy > 0 && !P.ground) P.vy = -JV * .6; }
    else if (it.k === 'crate' && !it.open && P.vy > 0 && P.prevBottom <= it.y + 8) { got.push(it); P.vy = -JV * .7; }
    else if (it.k === 'part') { it.got = 1; S.parts[L.nd.id][it.id] = 1; L.partsGot++; save(); sfx('part'); burst(it.x + 6, it.y + 6, '#e8eef8', 18); BANNER = { t: 2, im: SPR.part, s: partsCount() + '/' + PARTS_NEEDED, c: '#c8e0ff' }; }
    else if (it.k === 'portal' && !(it.t > 0) && !P.trans && !P.loop) { L.portal = { t: 0, it }; P.rev = 0; P.dashT = 0; sfx('charge'); }
    else if (it.k === 'check' && !it.on) { it.on = 1; it.t = .8; P.sx = it.x - 2; P.sy = it.y + 44 - 28; sfx('check'); heal(P.s.mhp); burst(it.x + 4, it.y, '#70ff90', 20, 130); }
    else if (it.k === 'exit' && !L.goal && !P.loop) { L.goal = { t: 0, it }; it.spin = 0; P.super = false; P.rev = 0; sfx('spin'); sfx('win'); }
  }
  got.forEach(openCrate); L.items = L.items.filter(it => !it.got);
}
function updFx(dt) {
  for (const p of L.parts) { p.life -= dt; if (p.ring) p.r += 240 * dt; else { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.nog) p.vy += 300 * dt; } }
  L.parts = L.parts.filter(p => p.life > 0);
  for (const q of L.falls) { q.t += dt; q.vy += 800 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += dt * 9; } L.falls = L.falls.filter(q => q.t < 1.6);
  if (P.healT > 0) P.healT -= dt; if (BANNER) { BANNER.t -= dt; if (BANNER.t <= 0) BANNER = null; }
}

// ---------- fim de fase ----------
function finishGame(id) { const isNew = !S.endings[id]; S.endings[id] = 1; if (isNew) S.gems += 300; S.cleared.nave = true; save(); END = { id, isNew }; go('ending'); }
function stageClear() {
  const first = !S.cleared[L.nd.id], bonus = Math.min(60, Math.floor(L.coins / 5)) + (L.t < 150 ? 30 : L.t < 240 ? 15 : 5) + (first ? 100 : 0);
  S.gems += bonus; L.gems += bonus; S.cleared[L.nd.id] = true; save(); sfx('win');
  RESULT = { t: 0, rows: [[SPR.coin[0], L.coins], [SPR.gem, '+' + L.gems], ...(L.nd.parts ? [[SPR.part, partsCount() + '/' + PARTS_NEEDED]] : []), [S.frags[L.nd.frag] ? SPR.frag : dimmed(SPR.frag), fragCount() + '/6']] };
}

// ---------- desenho ----------
function drawBoss(g, e) {
  const b = BOSS[e.form], x = e.x + e.w / 2 + (e.jig ? rnd(-2, 2) : 0), y = e.y + e.h - b.h / 2 + (e.form === 'garra2' ? 6 : 0);
  drawForm(g, e.form, x, y, { t: e.t, a: e.a, v: e.move, fist: e.fist }, e.fl > 0 ? 1 : e.st === 'tell' && Math.floor(e.t * 16) % 3 === 0 ? 2 : 0, e.form === 'garra' && e.face < 0);
  if (e.st === 'stun' && e.active) for (let k = 0; k < 3; k++) { const a = e.t * 5 + k * 2.1; drawSpr(g, POWER_ICON.estrela, x - 6 + Math.cos(a) * 34, y - b.h / 2 - 8 + Math.sin(a) * 7); }
}
function drawBolt(g, b) {
  const x = Math.round(b.x), y = Math.round(b.y), r = b.r, f = Math.floor(L.t * 16) % 2;
  if (b.fenda) { g.save(); g.translate(x, y); g.rotate(b.a); if (b.life < .3) g.globalAlpha = b.life / .3; g.drawImage(SPR.fenda, -8, -10); g.restore(); if (!b.off && b.bo < 2) for (let k = 1; k < 4; k++) R(g, '#ffffff', x - b.vx * .012 * k - 1, y - b.vy * .012 * k, 3 - k * .7, 1); return; }
  if (b.nova) return novaShot(g, x, y, b.vx < 0, L.t);
  if (b.back) { drawSpr(g, GR.fist(), x - 19, y - 18, false); for (let k = 1; k < 4; k++) R(g, '#ffffff', x - Math.sign(b.vx) * (18 + k * 7), y - 6 + k * 4, 5, 1); return; }
  if (b.gear) { g.save(); g.translate(x, y); g.rotate(b.a); g.drawImage(SPR.part, -8, -8, 16, 16); g.restore(); return; }
  if (b.wave) { for (let k = 0; k < 3; k++) { const h = [18, 12, 7][k] + (f ? 3 : 0), X = x - Math.sign(b.vx) * k * 9; g.fillStyle = OUT; g.beginPath(); g.moveTo(X - 7, y + 9); g.lineTo(X + Math.sign(b.vx) * 3, y + 7 - h); g.lineTo(X + 7, y + 9); g.fill(); g.fillStyle = k ? '#ff8020' : '#ffd040'; g.beginPath(); g.moveTo(X - 5, y + 9); g.lineTo(X + Math.sign(b.vx) * 2, y + 10 - h); g.lineTo(X + 5, y + 9); g.fill(); } return; }
  ell(g, OUT, x, y, r + 1.5, r + 1.5); ell(g, b.col, x, y, r + (f ? .6 : 0), r + (f ? .6 : 0)); ell(g, '#ffffff', x - r * .25, y - r * .25, r * .5, r * .5);
}
function drawPlat() {
  const A_ = L.A.tiles, cam = Math.round(L.cam + (L.shake > 0 ? rnd(-3, 3) : 0)), camY = Math.round(clamp(L.camY + (L.shake > .3 ? rnd(-2, 2) : 0), 0, LH * T - VH));
  drawBg(L.A.bg, cam, camY, L.t, bgx, 553); bx.clearRect(0, 0, W, H); bx.save(); bx.translate(-cam, -camY);
  const x0 = Math.max(0, Math.floor(cam / T)), x1 = Math.min(L.w - 1, Math.ceil((cam + VW) / T)), y0 = Math.max(0, Math.floor(camY / T)), y1 = Math.min(LH - 1, Math.ceil((camY + VH) / T) + 1), seen = (x, w = 64) => x > cam - w && x < cam + VW + w;
  for (let x = x0; x <= x1; x++) if (L.bk[x]) { const [a, b] = L.bk[x]; for (let y = Math.max(a, y0); y <= Math.min(b, y1); y++) bx.drawImage(A_.get(1, 1, x, y), x * T, y * T - 8); bx.fillStyle = 'rgba(10,4,30,.66)'; bx.fillRect(x * T, a * T, 16, (b - a + 1) * T); } // parede do fundo da caverna
  for (const q of L.props) if (q.x < cam + VW && q.x + q.im.width > cam) bx.drawImage(q.im, q.x, q.y);
  for (const it of L.items) if (it.k === 'loop' && seen(it.x, 120)) bx.drawImage(A_.loop.all, it.x - A_.loop.c, it.y - A_.loop.c);
  for (const q of L.runs) { const X = q.x * T, w = q.n * T; if (q.d && X < cam + VW && X + w > cam) { const im = A_.post, h = im.height; for (const px_ of [X + 2, X + w - im.width - 2]) for (let y = q.y * T + 8; y < (q.y + q.d) * T; y += h) bx.drawImage(im, 0, 0, im.width, Math.min(h, (q.y + q.d) * T - y), px_, y, im.width, Math.min(h, (q.y + q.d) * T - y)); } }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const t = L.grid[y][x]; if (!t || t === 2 || t === 3) continue; const px = x * T, py = y * T, up = y ? L.grid[y - 1][x] : 0;
    if (t === 4) { bx.drawImage(A_.spike, px - 1, py + 3); continue; }
    bx.drawImage(A_.get(t, up === 1 || SLOPE[up] ? up : 0, x, y), px, py - 8);
    if (t === 1) for (const d of [-1, 1]) { const q = tileAt(x + d, y); if (isSolid(q) || SLOPE[q]) continue; const o = up ? 0 : 1, X = d < 0 ? px : px + 15; R(bx, L.th.edge, X, py + o, 1, 16 - o); R(bx, 'rgba(0,0,0,.28)', d < 0 ? px + 1 : px + 13, py + o + 5, 2, 11 - o); }
  }
  for (const q of L.runs) { const X = q.x * T; if (X < cam + VW && X + q.n * T > cam) bx.drawImage(q.t === 3 ? A_.deck(q.n) : A_.isle(q.n), X - (q.t === 3 ? 4 : 2), q.y * T - 9); }
  for (const m of L.movers) if (seen(m.x)) { const im = A_.deck(4), X = Math.round(m.x), Y = Math.round(m.y); bx.drawImage(im, X - 4, Y - 9); const f = Math.floor(L.t * 12) % 2; for (const q of [10, 50]) { R(bx, OUT, X + q - 1, Y + 14, 6, 4); R(bx, f ? '#ffe080' : '#ff9030', X + q, Y + 17, 4, 3 + f * 2); } }
  const bob0 = L.t * 4;
  for (const it of L.items) {
    if (!seen(it.x)) continue; const bob = Math.round(Math.sin(bob0 + it.x) * 1.5), X = Math.round(it.x), Y = Math.round(it.y);
    if (it.k === 'coin') bx.drawImage(SPR.coin[[0, 1, 2, 1][Math.floor(L.t * 8 + it.x * .1) % 4]], X, Y + (it.phys ? 0 : bob));
    else if (it.k === 'gem') bx.drawImage(SPR.gem, X, Y + bob);
    else if (it.k === 'heart') bx.drawImage(SPR.heart, X, Y, 11, 11);
    else if (it.k === 'portal') { if (!(it.t > 0)) drawPortal(it.x + 20, it.y + 20, L.t, L.portal ? L.portal.t : 0); }
    else if (it.k === 'part') { const im = SPR[it.k], a = L.t * 2; bx.globalAlpha = .35; for (let k = 0; k < 6; k++) { const q = a + k * 1.047; bx.fillStyle = k % 2 ? '#ffffff' : '#80e0ff'; bx.beginPath(); bx.moveTo(X + 6, Y + 6 + bob); bx.lineTo(X + 6 + Math.cos(q) * 17, Y + 6 + bob + Math.sin(q) * 17); bx.lineTo(X + 6 + Math.cos(q + .35) * 17, Y + 6 + bob + Math.sin(q + .35) * 17); bx.fill(); } bx.globalAlpha = 1; bx.drawImage(im, X - 3, Y - 3 + bob, im.width * 1.5, im.height * 1.5); }
    else if (it.k === 'power') drawPowerBubble(bx, it.pw, it.x, it.y + bob, L.t);
    else if (it.k === 'crate') { if (!it.open) bx.drawImage(SPR.crate, X, Y, 28, 28); }
    else if (it.k === 'check') { const s = it.on ? 1 : .2, a = it.t > 0 ? it.t * 14 : 0; R(bx, OUT, X + 2, Y, 5, 44); R(bx, '#c0c8d8', X + 3, Y + 1, 3, 43); ell(bx, OUT, X + 4, Y - 6, 10, 10); ell(bx, it.on ? '#40ff80' : '#e03850', X + 4, Y - 6, 8.5, 8.5); bx.save(); bx.translate(X + 4, Y - 6); bx.rotate(a); drawSpr(bx, it.on ? SPR.check : SPR.heart, -4, -4); bx.restore(); if (it.on) for (let k = 0; k < 4; k++) { const q = L.t * 3 + k * 1.57; R(bx, '#ffffff', X + 4 + Math.cos(q) * 13, Y - 6 + Math.sin(q) * 13, 2, 2); } }
    else if (it.k === 'spring') { const im = springArt[it.t > 0 ? 1 : 0]; bx.drawImage(im, X - 1, Y + 13 - im.height); }
    else if (it.k === 'boost') bx.drawImage(boostArt[Math.floor(L.t * 10) % 3], X - 1, Y - 1);
    else if (it.k === 'sign') drawSign(X, Y);
    else if (it.k === 'exit') drawGoalPost(it);
    else if (it.k === 'singer') drawSingerNpc(it);
    else if (it.k === 'cage' && !it.free) drawCage(it);
    else if (it.k === 'hyper') { ell(bx, 'rgba(255,230,80,.3)', X + 14, Y + 15, 20 + bob, 20 + bob); bx.save(); bx.translate(X + 14, Y + 15); bx.rotate(L.t * 2); bx.drawImage(SPR.gold, -14, -14, 28, 28); bx.restore(); if (!L.pick && L.choice.t > 1.3) hint(X + 14, Y - 14, ''); }
  }
  for (const e of L.ents) {
    if (!seen(e.x, 160) || e.gone || (L.morph && e.boss)) continue; if (e.boss) { drawBoss(bx, e); continue; }
    const im = foeFrame(e), img = e.fl > 0 ? white(im) : im; drawSpr(bx, img, Math.round(e.x + e.w / 2 - img.width / 2), Math.round(e.k === 'd' ? e.y + e.h / 2 - img.height / 2 : e.y + e.h - img.height + 1), e.k === 'd' ? e.dir < 0 : e.k === 'h' ? P.x < e.x : e.vx < 0);
  }
  if (L.morph) drawMorph(bx, L.morph.a, L.morph.b, L.morph.t, L.morph.cx, L.morph.cy);
  if (L.choice) { const c = L.choice, X = Math.round(c.x), Y = Math.round(c.y); flame(bx, X, Y + 42, 9, L.t, ['#7040ff', '#c0a0ff', '#ffffff']); bx.drawImage(GR.pod(), X - 40, Y - 39); }
  for (const q of L.falls) { bx.save(); bx.translate(Math.round(q.x), Math.round(q.y)); bx.rotate(q.a); bx.drawImage(q.im, -q.im.width / 2, -q.im.height / 2); bx.restore(); }
  if (S.pet) { const pt = PET[S.pet]; drawSpr(bx, pt.spr, P.petX, P.petY, P.face < 0); }
  if (P.trans) { bx.fillStyle = `rgba(8,4,40,${clamp(P.trans.t * 2, 0, .6) * clamp((TRANS_T - P.trans.t) * 3, 0, 1)})`; bx.fillRect(cam - 4, camY - 4, VW + 8, VH + 8); }
  if (!(P.inv > 0 && P.dead <= 0 && !P.super && !P.trans && !P.loop && !L.morph && !L.pick && Math.floor(L.t * 20) % 2)) {
    const sx = Math.round(P.x + P.w / 2 - KID_W / 2), fl = P.face < 0, float = P.super && P.ground && !P.loop ? -3 + Math.round(Math.sin(L.t * 5) * 1.5) : 0, sy = Math.round(P.y + P.h - KID_FOOT) + float;
    for (const q of P.trail) { bx.globalAlpha = q.life * 2; drawSpr(bx, q.im, Math.round(q.x + P.w / 2 - KID_W / 2), Math.round(q.y + P.h - KID_FOOT) + float, q.f < 0); } bx.globalAlpha = 1;
    const tilt = P.loop ? -P.loop.a : P.dead > 0 ? (1.6 - P.dead) * 6 : P.ground && P.sl && !P.rev ? Math.atan(slopeTan(P)) * .6 : 0;
    if (tilt) { const oy = P.loop ? 0 : P.h / 2; bx.save(); bx.translate(Math.round(P.x + P.w / 2), Math.round(P.y + P.h / 2 + oy)); bx.rotate(tilt); drawTeo(bx, -KID_W / 2, 14 - oy - KID_FOOT, fl); bx.restore(); }
    else drawTeo(bx, sx, sy, fl);
    const mx = sx + KID_W / 2, my = sy + KID_FOOT - 20;
    if (P.spinT > 0) { bx.strokeStyle = '#ffffff'; bx.lineWidth = 2; bx.beginPath(); bx.arc(mx, my, 22 + (0.4 - P.spinT) * 30, 0, 7); bx.stroke(); }
    if (P.shieldOn) { bx.fillStyle = 'rgba(120,230,255,.18)'; bx.beginPath(); bx.ellipse(mx, my - 5, 23, 28, 0, 0, 7); bx.fill(); bx.strokeStyle = Math.floor(L.t * 6) % 2 ? '#80f0ff' : '#ffffff'; bx.lineWidth = 1; bx.stroke(); }
    if (L.choice && P.s.sup && !P.super && !P.trans && !L.pick && L.choice.t > 1.3) { const y = my - 50 + Math.round(Math.sin(L.t * 6) * 2); ell(bx, OUT, mx, y, 11, 11); ell(bx, Math.floor(L.t * 8) % 2 ? '#ffe040' : '#ff9020', mx, y, 9.5, 9.5); bx.drawImage(POWER_ICON.estrela, mx - 6, y - 6); }
    if (P.rev > .3 && !P.super) for (let k = 0; k < 3; k++) R(bx, P.rev > .95 ? '#ffe040' : '#ffffff', mx - P.face * (18 + rnd(0, 10)), my - 10 + k * 8 + rnd(-2, 2), 6, 1);
  }
  for (const it of L.items) if (it.k === 'cage' && it.free) { const set = it.who === 'mom' ? SPR.momSet : SPR.lia, im = it.run && L.pick.t > .5 ? set.walk[Math.floor(L.t * 14) % 8] : set.idleA ? set.idleA[Math.floor(L.t * 4) % 2 * 2] || set.idle : set.idle; drawSpr(bx, im, it.px - KID_W / 2, it.py - KID_FOOT, it.dir < 0); }
  if (!P.loop) for (const it of L.items) if (it.k === 'loop' && seen(it.x, 120)) { const l = A_.loop; bx.drawImage(l.right, 0, 0, l.c * 2, l.c + LOOP_R, it.x - l.c, it.y - l.c, l.c * 2, l.c + LOOP_R); }
  for (const b of L.shots) drawBolt(bx, b);
  for (const p of L.parts) {
    if (p.ring) { bx.strokeStyle = p.col; bx.lineWidth = 2; bx.beginPath(); bx.arc(p.x, p.y, p.r, 0, 7); bx.stroke(); }
    else if (p.im) { bx.globalAlpha = Math.min(1, p.life * 3); const w = p.im.width * p.s, h = p.im.height * p.s; bx.drawImage(p.im, Math.round(p.x - w / 2), Math.round(p.y - h / 2), w, h); bx.globalAlpha = 1; }
    else { bx.fillStyle = p.col; bx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
  }
  bx.restore();
  if (L.flash > 0) { bx.fillStyle = `rgba(255,250,200,${clamp(L.flash, 0, 1)})`; bx.fillRect(0, 0, W, H); }
}
// seta pulando + botão B: "bate aqui"
function hint(x, y, lab = 'B') { const b = Math.round(Math.sin(L.t * 7) * 3); if (lab) { ell(bx, OUT, x, y - 12 + b, 9, 9); ell(bx, '#f04858', x, y - 12 + b, 7.5, 7.5); } txt(lab, x, y - 11 + b, 8, '#ffffff', 'center', bx); bx.fillStyle = '#ffffff'; bx.beginPath(); bx.moveTo(x - 5, y + b); bx.lineTo(x + 5, y + b); bx.lineTo(x, y + 6 + b); bx.fill(); }
function drawCage(it) {
  const x = Math.round(it.x), y = Math.round(it.y), set = it.who === 'mom' ? SPR.momSet : SPR.lia, im = set.idle, sad = Math.round(Math.sin(L.t * 3 + x) * 1.5);
  bx.fillStyle = 'rgba(160,255,220,.16)'; bx.beginPath(); bx.moveTo(x + 18, y - 200); bx.lineTo(x + 30, y - 200); bx.lineTo(x + 50, y); bx.lineTo(x - 2, y); bx.fill();
  R(bx, OUT, x - 2, y - 2, 52, 8); R(bx, '#8494b8', x - 1, y - 1, 50, 6); R(bx, '#60ff90', x + 4, y + 1, 40, 2); R(bx, OUT, x - 4, y + 70, 56, 9); R(bx, '#8494b8', x - 3, y + 71, 54, 7); R(bx, '#ffd040', x + 2, y + 74, 44, 2);
  bx.fillStyle = 'rgba(20,40,80,.55)'; bx.fillRect(x + 1, y + 6, 46, 64); drawSpr(bx, im, x + 24 - KID_W / 2 + sad, y + 69 - KID_FOOT, it.who === 'mom' ? false : true); bx.fillStyle = 'rgba(140,240,255,.25)'; bx.fillRect(x + 1, y + 6, 46, 64); R(bx, 'rgba(255,255,255,.7)', x + 6, y + 10, 2, 40); R(bx, 'rgba(255,255,255,.4)', x + 10, y + 10, 1, 28); R(bx, OUT, x, y + 6, 1, 64); R(bx, OUT, x + 47, y + 6, 1, 64);
  if (L.choice.t > 1.3 && !L.pick) hint(x + 24, y - 10);
}
// placa que ensina a arrancada só com desenho: direcional pra cima + A, e o Téo girando as pernas
function drawSign(x, y) {
  const t = L.t % 2.4, up = t < 1.7, A = t > .5 && t < 1.7;
  R(bx, OUT, x + 19, y + 36, 6, 17); R(bx, '#a06a3a', x + 20, y + 36, 4, 16); R(bx, OUT, x - 6, y - 14, 58, 52); R(bx, '#ffd040', x - 5, y - 13, 56, 50); R(bx, '#283878', x - 3, y - 11, 52, 46);
  ell(bx, '#5a70c0', x + 7, y + 25, 8, 8); ell(bx, '#ffffff', x + 7, y + 25 - (up ? 6 : 0), 4.5, 4.5); ell(bx, A ? '#ffffff' : '#20a050', x + 39, y + 25, 7, 7); txt('A', x + 39, y + 26, 8, A ? '#20a050' : '#ffffff', 'center', bx);
  const im = t < .5 ? SPR.boy.lookUp : pernas('teo', L.t * 20), X = t > 1.7 ? x + 22 + (t - 1.7) * 60 : x + 22; bx.save(); bx.beginPath(); bx.rect(x - 3, y - 11, 52, 46); bx.clip(); drawGente(bx, im, X, y + 22, .66); bx.restore();
}
function heartsUi(x, y, hp, mhp, beat) { for (let i = 0; i < mhp; i++) { const k = i < hp ? (hp === 1 && Math.floor(beat * 4) % 2 ? 1.7 : 1.45) : 1.45; ctx.globalAlpha = i < hp ? 1 : .28; drawSprUi(SPR.heart, x + i * 12 - (k - 1.45) * 3, y - (k - 1.45) * 3, k); } ctx.globalAlpha = 1; }
function platUi() {
  const s = P.s, l = SAFE_L + 4, cam = L.cam, camY = clamp(L.camY, 0, LH * T - VH), free = !L.morph && !L.boom && !L.pick && !P.trans && !L.goal;
  if (!free && !RESULT && !L.goal) { const k = L.morph ? clamp(L.morph.t * 4, 0, 1) * clamp((MORPH_T - L.morph.t) * 4, 0, 1) : 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 20 * k); ctx.fillRect(0, H - 20 * k, W, 20 * k); } // faixas de cinema
  else if (!RESULT) {
    drawSprUi(P.super ? SPR.boySuper.face : SPR.boy.face, l + 2, 2, .75); heartsUi(l + 26, 4, P.hp, s.mhp, L.t);
    drawSprUi(SPR.coin[Math.floor(L.t * 6) % 3], l + 26, 17, 1); txt(L.coins % 50 + '/50', l + 38, 22, 8, L.coins % 50 > 40 ? '#ffe040' : '#ffffff');
    if (L.nd.parts) { const got = S.parts[L.nd.id]; got.forEach((g, i) => { ctx.globalAlpha = g ? 1 : .3; drawSprUi(SPR.part, l + 3 + i * 13, 30, 1); }); ctx.globalAlpha = 1; }
    let py_ = L.nd.parts ? 46 : 30; for (const [k, pw] of [['starT', 'estrela'], ['turboT', 'turbo'], ['magT', 'ima']]) if (P[k] > 0) { if (!(P[k] < 2.5 && Math.floor(L.t * 8) % 2)) drawSprUi(POWER_ICON[pw], l + 2, py_, 1); bar(l + 16, py_ + 3, 40, 4, P[k] / POWER[pw].t, POWER[pw].col); py_ += 14; }
    if (btn(W - SAFE_R - 26, 3, 22, 16, 'II', '#404860')) PAUSED = true;
    const b = L.lock && L.ents.find(e => e.boss); if (b && b.hp > 0) { const n = b.mhp, w = Math.min(16, 200 / n); for (let i = 0; i < n; i++) { const x = W / 2 - n * w / 2 + i * w; ctx.fillStyle = '#000'; ctx.fillRect(x, 24, w - 1, 9); ctx.fillStyle = i < b.hp ? '#ff2050' : '#401828'; ctx.fillRect(x + 1, 25, w - 3, 7); if (i < b.hp) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(x + 1, 25, w - 3, 2); } } drawSprUi(L.nd.boss === 'garra' ? SPR.glorp : SPR.emperor, W / 2 - n * w / 2 - 20, 18, 1); }
    if (s.fx.radar) { const fr = L.items.find(i => i.k === 'portal'); if (fr && !(fr.t > 0)) { const dx = fr.x - cam, dy = fr.y - camY; if (dx < 0 || dx > W || dy < 0 || dy > H) { const a = Math.atan2(dy - H / 2, dx - W / 2); drawSprUi(SPR.frag, W / 2 + Math.cos(a) * (W / 2 - 34) - 6, H / 2 + Math.sin(a) * (H / 2 - 34) - 6, 1 + (Math.floor(L.t * 4) % 2) * .2); } } }
  }
  if (BANNER) { const k = 1 - Math.pow(1 - clamp((BANNER.t0 = BANNER.t0 ?? BANNER.t, (BANNER.t0 - BANNER.t) * 4), 0, 1), 3), a = Math.min(1, BANNER.t * 3); ctx.globalAlpha = a; if (BANNER.im) { drawSprUi(BANNER.im, W / 2 - 40 - (1 - k) * 200, 66, 3); txt(BANNER.s, W / 2 + 4 + (1 - k) * 200, 84, 16, BANNER.c); } else txt(BANNER.s, W / 2, 84, 16, BANNER.c || '#fff', 'center'); ctx.globalAlpha = 1; }
  const sg = free && !RESULT && !PAUSED && P.dead <= 0 && L.items.find(i => i.k === 'singer' && Math.abs(i.x + 12 - P.x - 6) < 40 && Math.abs(i.y - P.y) < 40);
  if (sg) { if (btn(W / 2 - 34, 62, 68, 26, '♪ VS ♪', '#c030c0', 8) || pressedKey('KeyE')) startRhythm(sg.id, 'play'); }
  if (L.card < CARD_T) drawTitleCard(L.card, L.nd);
  if (!PAUSED && !RESULT && L.card >= CARD_LOCK && free) { drawPads(); if (L.ni === 0 && !S.cleared.rua && L.t > 2 && L.t < 9) ghostHand(L.t - 2); }
  if (PAUSED) pauseUi(() => { save(); go('map'); });
  if (RESULT) resultUi(RESULT, () => { RESULT = null; go('map'); });
}
// mãozinha que mostra como joga: empurra o direcional e aperta A
function ghostHand(t) {
  const h = stickHome(), c = ctrlLayout().jump, q = t % 3.5, stick = q < 2, k = stick ? clamp(q * 1.6, 0, 1) : 0, x = stick ? h.x + k * 22 : c.x, y = stick ? h.y : c.y - (Math.floor(q * 5) % 2 ? 0 : 6);
  if (STICK.id !== null && stick) return; ctx.globalAlpha = .9; ell(ctx, '#ffe0b8', x, y, 9, 9); ell(ctx, '#fff6e8', x - 2, y - 3, 4, 3); ctx.fillStyle = '#ffe0b8'; ctx.fillRect(x - 5, y + 4, 11, 22); ctx.fillStyle = '#ee3040'; ctx.fillRect(x - 7, y + 22, 15, 10); ctx.globalAlpha = 1;
}
// resultado animado: faixas entram, o Téo comemora e os prêmios caem um por um. Passa sozinho (ou com um toque)
function resultUi(q, done, dead) {
  const was = q.t; q.t += .0167; const t = q.t, e = 1 - Math.pow(1 - clamp(t * 2.2, 0, 1), 3), sl = (1 - e) * W;
  ctx.fillStyle = `rgba(8,4,30,${e * .55})`; ctx.fillRect(0, 0, W, H); const band = (c, y, h, d) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(d * sl, y); ctx.lineTo(W + d * sl, y - 26); ctx.lineTo(W + d * sl, y + h - 26); ctx.lineTo(d * sl, y + h); ctx.fill(); };
  band(dead ? '#a01838' : '#3050e0', 60, 118, -1); band(dead ? '#ff5070' : '#ffd020', 54, 8, 1); band(dead ? '#601028' : '#ff3050', 176, 8, -1);
  const f = Math.floor(t * 6) % 2, im = dead ? SPR.boy.hurt : quadro('teo', 'viva', t * 18); ctx.imageSmoothingEnabled = false; if (f && !dead) for (let k = 0; k < 8; k++) { const a = t * 2 + k * .785; ctx.fillStyle = 'rgba(255,240,140,.5)'; ctx.fillRect(W * .2 + Math.cos(a) * 60, 104 + Math.sin(a) * 60, 4, 4); } drawGente(ctx, im, W * .2 - sl, 170, 2);
  (q.rows || []).forEach(([ic, n], i) => { const k = t - .6 - i * .35; if (k < 0) return; if (was - .6 - i * .35 < 0) sfx(i ? 'gem' : 'coin'); const z = 1 + Math.max(0, .35 - k) * 3, x = W * .43 + (i % 2) * 104, y = 84 + Math.floor(i / 2) * 44 - (i % 2) * 6, s = 24 / ic.width * z; drawSprUi(ic, x + 12 - ic.width * s / 2, y + 8 - ic.height * s / 2, s); txt(n + '', x + 30, y + 9, 16, '#ffffff'); });
  if (dead) { if (btn(W * .45, 92, 90, 34, 'DE NOVO', '#20a050', 8)) dead(true); if (btn(W * .45 + 100, 92, 54, 34, 'MAPA', '#506080', 8)) dead(false); return; }
  if (t > 5 || (t > .8 && (taps.length || pressedKey('Enter') || pressedKey('Space')))) { taps = []; done(); }
}
function drawSprUi(img, x, y, s, sx = 0, sy = 0, sw = img.width, sh = img.height) { ctx.imageSmoothingEnabled = false; ctx.drawImage(img, sx, sy, sw, sh, x, y, sw * s, sh * s); }
function drawPads() {
  const c = ctrlLayout(), i = input(), full = P.fury >= 100 && P.s.sup && !P.super; drawStick();
  const pad = (b, label, on, col) => { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fillStyle = on ? `rgba(${col},.5)` : `rgba(${col},.2)`; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${col},.7)`; ctx.stroke(); txt(label, b.x, b.y + 1, 8, '#fff', 'center'); };
  pad(c.jump, 'A', i.j, '80,240,140'); pad(c.atk, 'B', i.a, '255,120,120'); pad(c.star, '★', i.k, full ? '255,230,60' : P.fury >= 30 || P.super ? '255,160,60' : '120,120,130');
  const arc = (r, k, col, w) => { ctx.beginPath(); ctx.arc(c.star.x, c.star.y, r, -1.57, -1.57 + k * 6.283); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); };
  arc(c.star.r + 4, P.fury / 100, P.super || full ? (Math.floor(L.t * 8) % 2 ? '#fff060' : '#ff9020') : '#ff9020', 3); // a fúria enche em volta da ★
  if (full) { if (P.holdK > 0) arc(c.star.r + 9, clamp(P.holdK / .9, 0, 1), '#ffffff', 4); else { const q = L.t * 1.4 % 1; ctx.globalAlpha = 1 - q; arc(c.star.r + 4 + q * 14, 1, '#fff060', 2); ctx.globalAlpha = 1; } }
  if (P.rev) { ctx.beginPath(); ctx.arc(c.jump.x, c.jump.y, c.jump.r + 5, -1.57, -1.57 + P.rev * 6.283); ctx.lineWidth = 4; ctx.strokeStyle = P.rev > .95 ? '#ffe040' : '#ffffff'; ctx.stroke(); }
}
function pauseUi(onQuit) {
  ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 90, 40, 180, 140); txt('PAUSA', W / 2, 60, 16, '#fff', 'center');
  if (btn(W / 2 - 70, 80, 140, 24, 'CONTINUAR', '#20a050')) PAUSED = false;
  if (btn(W / 2 - 70, 112, 140, 24, 'MÚSICA: ' + (musicOn ? 'SIM' : 'NÃO'), '#506080')) { musicOn = !musicOn; if (musicGain) musicGain.gain.value = musicOn ? .55 : 0; }
  if (btn(W / 2 - 70, 144, 140, 24, 'SAIR DA FASE', '#c02838')) { PAUSED = false; onQuit(); }
}
function drawTeo(g, sx, sy, fl) {
  const t = L.t, sup = P.super, cx = sx + KID_W / 2, cy = sy + KID_FOOT - 22;
  if (sup || (P.trans && P.trans.t > .3)) { const k = P.trans && !sup ? (P.trans.t - .3) / .75 : 1; drawAura(g, cx, cy, P.an.ang * (fl ? -1 : 1), t, k); }
  if (P.starT > 0) { const c = ['#ff60c0', '#ffe040', '#60f0ff', '#80ff80'][Math.floor(t * 16) % 4]; g.fillStyle = c; g.globalAlpha = .35; g.beginPath(); g.ellipse(cx, cy - 3, 20, 26, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  drawSpr(g, P.im || SPR.boy.idle, sx, sy, fl);
  if (P.trans && Math.abs(P.trans.t - TRANS_HIT) < .14) drawSpr(g, SPR.boySuper.white, sx, sy, fl);
}
// a aura deita junto com o corpo quando ele voa
function drawAura(g, cx, cy, ang, t, k = 1) { g.save(); g.translate(Math.round(cx), Math.round(cy)); g.rotate(ang); g.globalAlpha = .7 * k; g.drawImage(AURA[Math.floor(t * 12) % 3], -32, -46); g.restore(); }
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
  pop(POWER_ICON[pw], it.x + 9, it.y, 1.6);
  if (pw === 'escudo') P.shieldOn = true;
  else if (pw === 'turbo') P.turboT = d.t;
  else if (pw === 'estrela') { P.starT = d.t; sfx('power'); }
  else if (pw === 'ima') P.magT = d.t;
  else if (pw === 'moedas') { getCoin(10); sfx('coin'); }
  else if (pw === 'vida') heal(2);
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
