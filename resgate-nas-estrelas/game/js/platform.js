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
// modo 'escudo': nada entra até ele cansar. modo 'campo': ataca sem parar e um campo devolve a chave; só dá pra pisar em cima
const BOSSES = { garra: { forms: ['garra', 'garra2'], modo: ['escudo', 'campo'], hp: [12, 10], hb: [[88, 72], [80, 48]] }, imperador: { forms: ['trono', 'colosso'], modo: ['escudo', 'campo'], hp: [12, 12], hb: [[80, 76], [70, 108]] } };
function makeEnemy(k, cx, cy, wd) {
  if (BOSSES[k]) { const b = BOSSES[k], e = { boss: true, k, fi: 0, x: cx, y: 0, vx: 0, vy: 0, t: 0, a: 0, st: 'idle', stT: 1.4, n: 0, fl: 0, inv: 0, face: -1, floor: cy + 16, spd: 1 + wd * .05 }; setForm(e, 0); e.y = e.floor - e.h - (k === 'imperador' ? 70 : HOVER); return e; }
  const t = FOE[k], hp = t.hp + (wd >= 3 && k !== 'd' ? 1 : 0), e = { k, x: cx + 8 - t.w / 2, y: cy + 16 - t.h, w: t.w, h: t.h, vx: -t.spd, vy: 0, hp, fl: 0, t: hash(cx) * 5, spd: t.spd * (1 + wd * .08), wd };
  if (k === 'd') { e.y = e.by = cy; e.vx = 0; e.sh = 2; } if (k === 'h') e.jt = 1 + hash(cx + 3); return e;
}
const naParede = (e, x, y) => [1, e.w / 2, e.w - 1].some(a => [1, e.h / 2, e.h - 1].some(b => { const t = tileAt(Math.floor((x + a) / T), Math.floor((y + b) / T)); return isSolid(t) || SLOPE[t]; }));
function setForm(e, i) { const b = BOSSES[e.k], c = e.x + e.w / 2, bot = e.y + e.h; e.fi = i; e.form = b.forms[i]; const nw = b.hb[i][0], nh = b.hb[i][1]; if (e.w) { e.x = c - nw / 2; e.y = Math.min(bot, e.floor) - nh; } e.w = nw; e.h = nh; e.hp = e.mhp = b.hp[i]; e.st = 'idle'; e.stT = 1; e.n = 0; e.a = 0; e.fist = 0; e.modo = b.modo[i]; e.esc = e.modo === 'escudo'; e.campo = e.modo === 'campo'; e.rep = 0; }

const TILE_CH = { '#': 1, '=': 2, '-': 3, '^': 4, u: 5, v: 6, h: 7, i: 8, j: 9, k: 10, '>': 11, '<': 12 }, BLOCO = 13; // 11 e 12 = esteiras, 13 = sucata prensada do chefe
function startPlat(ni) {
  const nd = NODES[ni], A = themeAssets(nd.theme), rows = buildRows(ni), wd = worldOf(nd);
  L = { ni, nd, wd, th: THEMES[nd.theme], A, w: rows[0].length, grid: [], ents: [], items: [], shots: [], parts: [], movers: [], falls: [], cam: 0, camY: 0, bk: rows.bk, g0: (nd.id === 'nave' ? 92 : G0) * T, look: 0,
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
      else if (c === 'E') { it('exit', cx, cy - 16, 16, 32); const pr = NODES[ni + 1]; if (S.ship && pr && (pr.type === 'ship' || nd.id === 'cristal')) { const X = cx + 200, base = cy + 16; L.nave = { x: X, x0: X, y: base - naveBase(nivelNave()), base, ang: 0, fogo: 0, who: 0 }; } }
      else if (c === 'N') { const id = singerHere(nd.id); if (id) it('singer', cx - 4, cy - 20, 24, 36, { id }); }
      else if (FOE[{ s: 'w', z: 's', f: 'h', d: 'd' }[c]]) L.ents.push(makeEnemy({ s: 'w', z: 's', f: 'h', d: 'd' }[c], cx, cy, wd));
      else if (c === 'B') L.ents.push(makeEnemy(nd.boss, cx, cy, wd));
    }
    L.grid.push(row);
  }
  for (const e of L.ents) if (e.k === 'd') busca: for (let n = 0; n < 14; n++) for (const d of [0, 6, -6]) if (!naParede(e, e.x + d, e.by - n * 8)) { e.x += d; e.y = e.by -= n * 8; break busca; } // voador nasce em espaço livre
  L.ventos = []; L.tubos = []; L.prensas = [];
  for (const e of rows.ex) { if (e.k === 'vento') L.ventos.push({ x: e.x * T, y: (e.y - e.h) * T, w: e.w * T, h: e.h * T }); else if (e.k === 'tubo') { const pts = e.p.map(([x, y]) => [x * T + 8, y * T + 2]); let len = 0; const d = pts.slice(1).map((q, i) => { const l = Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]); len += l; return l; }); L.tubos.push({ pts, d, len }); } else L.prensas.push({ x: e.x * T, y0: (e.y - e.h) * T, y1: e.y * T, w: 48, ph: e.ph, y: (e.y - e.h) * T + 20 }); }
  dress(); L.cam = 0; L.camY = clamp(py - VH * .55, 0, LH * T - VH);
  const s = pstats();
  P = { x: px, y: py, w: 12, h: 28, vx: 0, vy: 0, face: 1, hp: s.mhp, fury: 0, inv: 1, atkT: 0, atkCD: 0, coy: 0, jb: 0, jumps: 0, ground: false, rev: 0,
        safeX: px, safeY: py, sx: px, sy: py, ox: px, oy: py, graca: 0, tubo: null, s, prevJ: false, prevA: false, holdK: 0, super: false, dead: 0, anim: 0, hit: new Set(),
        shieldOn: !!s.fx.shield, shieldT: 0, turboT: 0, starT: 0, magT: 0, dashT: 0, shootT: 0, flipT: 0, loop: null, trans: null, trail: [], an: novoAn(), petX: px - 12, petY: py - 10, petT: 1 };
  PAUSED = false; RESULT = null; BANNER = null; L.card = 0;
  playMusic(L.th.music);
  go('play');
}

// ---------- física ----------
function tileAt(tx, ty) { if (tx < 0 || tx >= L.w) return 1; if (ty < 0 || ty >= LH) return 0; return L.grid[ty][tx]; }
const isSolid = t => t === 1 || t === 2 || t > 10;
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
  if (P.inv > 0 || P.dead > 0 || P.super || P.starT > 0 || P.tubo || P.graca > 0 || L.morph || L.choice) return;
  if (P.shieldOn) { P.shieldOn = false; P.shieldT = P.s.fx.shield; P.inv = 1; sfx('hit'); burst(P.x + 5, P.y + 11, '#80f0ff', 14); return; }
  P.hp--; P.inv = 1.6; P.vy = -210; P.hurtT = .45; P.loop = null; P.rev = 0; P.vx = (P.x < fromX ? -1 : 1) * 150; sfx('hurt'); L.shake = .25;
  for (let i = 0; i < 6; i++) L.parts.push({ im: SPR.heart, x: P.x + 6, y: P.y, vx: rnd(-90, 90), vy: rnd(-170, -60), life: .5, s: .7 });
  if (P.hp <= 0) killPlayer();
}
function killPlayer() { P.hp = 0; P.dead = 1.6; P.vy = -330; P.super = false; P.loop = null; L.deaths++; sfx('boom'); L.shake = .4; }
function respawn() { P.x = P.safeX = P.sx; P.y = P.safeY = P.sy; P.vx = P.vy = 0; P.hp = P.s.mhp; P.inv = 2; P.dead = 0; for (const it of L.items) if (it.k === 'loop') it.right = P.x < it.x + LOOP_R; const b = L.ents.find(e => e.boss); if (b && L.lock && P.x < L.arenaX * T) { L.lock = false; b.active = false; b.hp = b.mhp; setForm(b, 0); L.shots = []; tiraBlocos(); playMusic(L.th.music); } }
function addFury(v) { P.fury = Math.min(100, P.fury + v * (1 + (P.s.fx.fury || 0))); }
// o que bate no escudo ou no campo volta com um clarão
function repele(e) { if (!(e.rep > .1)) { sfx('click'); tone(1400, 500, .14, 'triangle', .06); } e.rep = .35; }
function damageEnemy(e, dmg, como) {
  if (e.hp <= 0 || (e.boss && (!e.active || e.inv > 0 || L.morph))) return false;
  if (e.boss && (e.esc || (e.campo && !como))) { repele(e); return false; }
  e.hp -= dmg; e.fl = .14; addFury(4); sfx('hit'); const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  if (e.boss) { if (e.campo && Math.ceil(e.hp) % 4 === 0) solta(e); e.inv = e.campo ? 1.1 : .7; burst(P.x + 6 + P.face * 16, P.y + 10, '#ffffff', 8, 130); if (e.hp <= 0) formDown(e); return true; }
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
  L.shots = []; tiraBlocos(1); e.hp = 0; e.vx = e.vy = 0; const nx = BOSSES[e.k].forms[e.fi + 1]; P.rev = 0;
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
  P.prevBottom = P.y + P.h; P.ox = P.x; P.oy = P.y; if (P.graca > 0) P.graca -= dt;
  L.t += dt; if (L.shake > 0) L.shake -= dt; if (L.flash > 0) L.flash -= dt * 2;
  const inp = input(), s = P.s;
  if (L.card < CARD_T) { L.card += dt; if (L.card < CARD_LOCK) { updFx(dt); return; } }
  if (L.goal && L.goal.nave) { updEmbarque(dt); return; }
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
  else if (P.tubo) updTubo(dt);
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
    P.drop = inp.d; const ve = L.ventos.find(v => P.x + 6 > v.x && P.x + 6 < v.x + v.w && P.y + P.h > v.y && P.y < v.y + v.h); P.vento = !!ve; if (ve && !inp.d) { P.vy = Math.max(P.vy - 2900 * dt, -340); P.sprung = true; P.jumps = 0; }
    const was = P.ground, vx0 = P.vx; if (tan) { P.rampK = tan; P.rampT = .1; } else P.rampT -= dt; // a inclinação vale mais um instante, até o pé sair da ponta
    moveBody(P, dt / 2); moveBody(P, dt / 2); ride(dt); if (P.ground) esteira(P, dt); entraTubo();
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
  if (P.dashT > 0) { const hb = { x: P.x - 8, y: P.y - 4, w: P.w + 16, h: P.h + 6 }; P.inv = Math.max(P.inv, .15); for (const e of L.ents) if (e.hp > 0 && !P.hit.has(e) && overlap(hb, e)) { P.hit.add(e); damageEnemy(e, 2.5, 'super'); } smash(hb); }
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
  if (P.ground && !P.mover && !P.loop && !P.tubo) { const ty = Math.floor((P.y + P.h + 1) / T); let ok = true; for (let x = fx0 - 2; x <= fx1 + 2; x++) ok = ok && isSolid(tileAt(x, ty)); if (ok) { P.safeX = P.x; P.safeY = P.y; } } // 2 blocos de folga: renascer com espaço pra correr
  let fell = P.y > LH * T + 10; const fy = Math.floor((P.y + P.h - 3) / T);
  for (let tx = fx0; tx <= fx1; tx++) if (tileAt(tx, fy) === 4) fell = true;
  if (fell) {
    if (P.super && P.y < LH * T) P.vy = -JV;
    else { P.hp--; sfx('hurt'); L.shake = .25; burst(P.x + 6, P.y + 20, '#ffffff', 16, 150); if (P.hp <= 0) killPlayer(); else { P.x = P.safeX; P.y = P.safeY; P.vx = P.vy = 0; P.inv = 1.4; ring(P.x + 6, P.y + 14, 40, '#80f0ff', .3); } }
  }
  if (L.choice) updChoice(dt, inp);
  updEnemies(dt, inp, peel); updPrensas(dt); updItems(dt); updFigs(dt); updFx(dt); camTo(dt, inp);
}
function camTo(dt, inp, fx, fy) {
  const minX = L.lock ? L.arenaX * T : 0, maxX = L.w * T - VW; L.look += ((inp && P.up && !P.rev ? -34 : inp && inp.d && P.ground && Math.abs(P.vx) < 10 ? 40 : 0) - L.look) * Math.min(1, dt * 4);
  const tx = clamp(fx ?? P.x + 5 - VW / 2 + P.face * 20 + P.vx * .16, minX, Math.max(minX, maxX)), ar = L.lock && !L.choice && L.ents.find(e => e.boss), ty = clamp((fy ?? (ar ? ar.floor - VH + 34 : P.y - VH * .55)) + (ar ? 0 : L.look), 0, LH * T - VH);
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
// esteira: carrega quem está em cima
function esteira(o, dt) { const y = Math.floor((o.y + o.h + 2) / T), t = [2, o.w - 2].map(d => tileAt(Math.floor((o.x + d) / T), y)).find(v => v === 11 || v === 12); if (!t) return; const dx = (t === 11 ? 58 : -58) * dt, nx = Math.floor((dx > 0 ? o.x + o.w + dx : o.x + dx) / T); if (![2, 14, o.h - 3].some(q => isSolid(tileAt(nx, Math.floor((o.y + q) / T))))) o.x += dx; }
// tubo: engole o Téo e cospe do outro lado
function entraTubo() { if (P.vx < 0) return; for (const q of L.tubos) { const [x, y] = q.pts[0]; if (Math.abs(P.x + 6 - x) < 12 && Math.abs(P.y + 14 - y) < 22) { P.tubo = { q, s: 0 }; P.mover = null; sfx('spin'); burst(x, y, '#b0f4ff', 12, 120); return; } } }
function updTubo(dt) {
  const o = P.tubo, q = o.q, was = o.s; o.s = Math.min(q.len, o.s + (330 + Math.min(o.s, 260)) * dt); let s = o.s, i = 0; while (i < q.d.length - 1 && s > q.d[i]) s -= q.d[i++]; const a = q.pts[i], b = q.pts[i + 1], k = s / q.d[i];
  P.x = a[0] + (b[0] - a[0]) * k - 6; P.y = a[1] + (b[1] - a[1]) * k - 14; P.vx = (b[0] - a[0]) / q.d[i] * 300; P.vy = 0; P.ground = false; P.jumps = 0; if (Math.floor(was / 60) !== Math.floor(o.s / 60)) tone(300 + o.s * .6, 420 + o.s * .7, .07, 'triangle', .04);
  if (o.s >= q.len) { P.tubo = null; P.vx = 290; P.vy = -40; P.face = 1; P.prevBottom = P.y + P.h; sfx('dash'); burst(P.x + 14, P.y + 14, '#b0f4ff', 16, 160); }
}
// prensas: avisam tremendo, descem de uma vez e sobem devagar
function updPrensas(dt) {
  for (const m of L.prensas) {
    const q = (L.t + m.ph) % 2.8, was = m.q || 0, topo = m.y0 + 20; m.q = q; m.y = q < 1.3 ? topo : q < 1.65 ? topo + rnd(0, 1.5) : q < 1.77 ? topo + (m.y1 - topo) * (q - 1.65) / .12 : q < 2.25 ? m.y1 : m.y1 + (topo - m.y1) * (q - 2.25) / .55; const perto = Math.abs(m.x + 24 - P.x) < VW * .6 && Math.abs(m.y1 - P.y) < 200;
    if (was < 1.77 && q >= 1.77 && perto) { sfx('hit'); L.shake = Math.max(L.shake, .12); for (const d of [2, 46]) burst(m.x + d, m.y1 - 2, '#e0d0c0', 5, 90); }
    if (q > 1.6 && q < 2.4 && P.dead <= 0 && !P.tubo && P.x + P.w > m.x + 3 && P.x < m.x + m.w - 3 && P.y < m.y - 2 && P.y + P.h > m.y0) { const d = P.x + 6 < m.x + 24 ? -1 : 1; hurtPlayer(m.x + 24); P.x = d < 0 ? m.x - P.w - .1 : m.x + m.w + .1; P.vx = d * 120; }
  }
}
// EMBARQUE: a nave espera no fim da fase; ele corre, pula pra dentro da cabine e decola
const naveBase = lv => NAVES[lv].alt * .5 + 21 + lv * 3;
function updEmbarque(dt) {
  const o = L.goal, n = o.nave, lv = nivelNave(), N = NAVES[lv], cx = n.x + N.len * .22 - 4, cy = n.y - N.alt * .82 + 10; o.t += dt; o.ft += dt; const vai = f => { o.f = f; o.ft = 0; };
  if (o.f === 'corre') { P.face = 1; P.vx += clamp(165 - P.vx, -400 * dt, 400 * dt); P.dir = 1; P.vy = Math.min(P.vy + GRAV * dt, 480); moveBody(P, dt); if (P.ground && P.x > n.x - N.len - 26) { o.x0 = P.x + 6; o.y0 = P.y + P.h; sfx('jump'); vai('pula'); P.ground = false; } }
  else if (o.f === 'pula') { const k = Math.min(1, o.ft / .62); P.x = o.x0 + (cx - o.x0) * k - 6; P.y = o.y0 + (cy - o.y0) * k - Math.sin(k * Math.PI) * 46 - P.h; P.vy = -Math.cos(k * Math.PI) * 330; P.vx = 120; if (k >= 1) { P.hid = 1; n.who = 1; sfx('part'); burst(cx, cy - 12, '#ffffff', 12, 110); ring(cx, cy - 8, 4); vai('liga'); } }
  else if (o.f === 'liga') { n.fogo = clamp(o.ft * 1.4 - .3, 0, 1); if (o.ft > .35) { L.shake = Math.max(L.shake, .1); if (o.ft - dt <= .35) sfx('charge'); L.parts.push({ x: n.x - N.len + rnd(-20, 10), y: n.base - 2, vx: rnd(-160, -30), vy: rnd(-40, 0), life: .5, s: 2, col: '#ffffff', nog: 1 }); } if (o.ft > 1) { sfx('dash'); vai('voa'); } }
  else { const k = o.ft; n.v = 40 + k * k * 420; n.ang = -Math.min(.5, k * .5); n.x += Math.cos(n.ang) * n.v * dt; n.y += Math.sin(n.ang) * n.v * dt - 30 * dt; n.fogo = 1.5; if (Math.random() < .8) L.parts.push({ x: n.x - N.len * Math.cos(n.ang) - 8, y: n.y - N.len * Math.sin(n.ang), vx: -120, vy: rnd(10, 60), life: .5, s: 2, col: Math.random() < .5 ? '#ffe080' : '#ff9030', nog: 1 }); if (k > 1.7 && !RESULT) stageClear(); }
  updFx(dt); camTo(dt, null, clamp((o.f === 'corre' || o.f === 'pula' ? P.x + 40 : n.x) - VW / 2, 0, n.x0 - VW * .3), P.hid ? Math.min(n.y - VH * .5, n.base - VH * .62) : undefined);
}
// enfeites do chão e apoios das plataformas: calculados uma vez por fase
function dress() {
  const A = L.A.tiles, pr = A.props; L.props = []; L.runs = [];
  for (let y = 0; y < LH; y++) for (let x = 0; x < L.w; x++) { const t = L.grid[y][x]; if (t !== 2 && t !== 3) continue; let n = 1; while (L.grid[y][x + n] === t) n++; let d = 0; if (A.post && n > 1) { d = 1; while (y + d < LH && !isSolid(L.grid[y + d][x]) && !SLOPE[L.grid[y + d][x]]) d++; } L.runs.push({ t, x, y, n, d }); x += n - 1; }
  const busy = L.items.filter(i => ['spring', 'boost', 'check', 'exit', 'singer', 'loop', 'crate', 'cage', 'sign'].includes(i.k)).concat(L.ventos.map(v => ({ x: v.x, y: v.y + v.h - 20, w: v.w, h: 20 })), L.prensas.map(m => ({ x: m.x, y: m.y1 - 20, w: 48, h: 20 })), L.tubos.flatMap(q => [q.pts[0], q.pts[q.pts.length - 1]].map(([x, y]) => ({ x: x - 24, y: y - 10, w: 48, h: 20 })))), [fora, sub] = LUGAR[L.nd.theme]; L.figs = [];
  for (let y = 4; y < LH - 1; y++) { let free = 0, last = -1, nf = 0; for (let x = 3; x < L.w - 1; x++) {
    if (L.grid[y][x] !== 1 || L.grid[y - 1][x] || x * T < free || (L.arenaX !== null && L.nd.boss === 'garra' && x > L.arenaX)) continue; const dentro_ = L.bk[y - 1][x], h0 = hash(x * 3.7 + y * 1.3 + L.nd.seed); let livre = 1; while (livre < 9 && !L.grid[y - livre][x]) livre++; if (h0 > .72) continue; const chao = w => { for (let q = -w; q <= w; q++) if (tileAt(x + q, y) !== 1 || tileAt(x + q, y - 1) || tileAt(x + q, y - 2)) return false; return true; };
    if (h0 > .62 || (h0 > .36 && x - nf > 24)) { if (L.arenaX !== null && x > L.arenaX) continue; const l = MORA[L.nd.theme][dentro_ ? 1 : 0]; if (chao(2) && !busy.some(i => Math.abs(i.x + i.w / 2 - x * T - 8) < 34 + (i.k === 'loop' ? 60 : 0) && Math.abs(i.y + i.h - y * T) < 40)) { const k = l[Math.floor(hash(x * 5.1 + y) * l.length)]; let a = x, b = x; while (x - a < 6 && tileAt(a - 1, y) === 1 && !tileAt(a - 1, y - 1)) a--; while (b - x < 6 && tileAt(b + 1, y) === 1 && !tileAt(b + 1, y - 1)) b++; L.figs.push({ k, x: x * T + 8, y: y * T, a: a * T + 10, b: b * T + 6, d: hash(x) > .5 ? 1 : -1, t: hash(x + y) * 9, st: 0 }); free = x * T + 60; nf = x; } continue; }
    const l = dentro_ ? sub : fora; let k = l[Math.floor(hash(x * 9.1 + y + L.nd.seed) * l.length)]; if (k === last) k = l[(l.indexOf(k) + 1) % l.length]; const im = pr[k], X = x * T + 8 - im.width / 2, w = Math.max(0, Math.ceil(im.width / 2 / T) - 1); if (im.height / T > livre + .6 && livre < 9) continue; if (!chao(w) || busy.some(i => Math.abs(i.x + i.w / 2 - X - im.width / 2) < im.width / 2 + (i.k === 'loop' ? 70 : 26) && Math.abs(i.y + i.h - y * T) < 90)) continue;
    L.props.push({ im, x: Math.round(X), y: y * T - im.height + 2 }); last = k; free = X + im.width + 8;
  } }
}
// quais enfeites combinam com o lado de fora e com o lado de dentro de cada mundo
const LUGAR = { rua: [[0, 1, 2, 3, 4, 5, 6, 7, 8], [8]], ferro: [[0, 1, 2, 3, 6], [2, 3, 4, 5, 6]], jujuba: [[0, 1, 2, 3, 4, 5, 6, 7], [4, 5]], magma: [[0, 1, 2, 3, 4], [0, 1, 3, 4]], cristal: [[0, 1, 2, 3], [1, 2, 4, 5]], nave: [[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5]] };
// figurantes: passeiam, param, e acenam quando o Téo chega perto
function updFigs(dt) { for (const f of L.figs) { if (Math.abs(f.x - P.x) > VW) continue; f.t += dt; f.st -= dt; const d = P.x + 6 - f.x; f.oi = Math.abs(d) < 74 && Math.abs(f.y - P.y - 28) < 40; if (f.oi) { f.d = d > 0 ? 1 : -1; continue; } if (f.st <= 0) { f.anda = !f.anda; f.st = f.anda ? rnd(1.6, 4) : rnd(1, 3); if (f.anda && Math.random() < .5) f.d = -f.d; } if (f.anda) { f.x += f.d * 20 * dt; if (f.x < f.a || f.x > f.b) { f.x = clamp(f.x, f.a, f.b); f.d = -f.d; } } } }
function drawFigs(cam, camY) { for (const f of L.figs) { if (f.x < cam - 40 || f.x > cam + VW + 40 || f.y < camY - 10 || f.y > camY + VH + 70) continue; if (FIG[f.k]) { const im = figura(f.k, f.anda || f.oi ? f.t * (f.oi ? 1.6 : 1) : 0); drawSpr(bx, im, f.x - im.width / 2, f.y - im.height + 1 - (f.oi ? Math.abs(Math.sin(f.t * 8)) * 3 : 0), f.d < 0); } else drawGente(bx, f.oi ? quadro(f.k, 'acena', f.t * 14) : f.anda ? quadro(f.k, 'anda', f.t * 15) : quadro(f.k, f.k[0] === 'o' ? 'martela' : 'parado', f.t * 9), f.x, f.y, 1, f.d < 0); } }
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
    e.fl -= dt; e.t += dt; e.py = e.y; if (e.rep > 0) e.rep -= dt; if (e.cd > 0) e.cd -= dt; if (e.inv > 0) e.inv -= dt;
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
      let mx = e.vx, my = Math.cos(e.t * 4) * 14; if (d < 170) { mx += dx / d * e.spd; my += dy / d * e.spd; } else { mx += Math.sin(e.t) * 18; my += e.by - e.y; } if (Math.abs(e.vx) > 1) e.vx *= .9;
      const bate = (x, y) => naParede(e, x, y); if (!bate(e.x + mx * dt, e.y)) e.x += mx * dt; else e.vx = 0; if (!bate(e.x, e.y + my * dt)) e.y += my * dt; // parede é parede
      if (e.wd >= 2 && d < 190 && (e.sh -= dt) <= 0) { e.sh = 2.6; sfx('shot'); L.shots.push({ x: e.x + e.w / 2, y: e.y + e.h, vx: dx / d * 100, vy: dy / d * 100, r: 4, life: 3, col: '#ff60c0' }); }
    } else if (e.boss) updBoss(e, dt);
    if (e.y > LH * T + 40) e.hp = 0;
    if (P.dead > 0 || P.tubo || (e.boss && !e.active) || L.morph || L.boom) continue;
    // pisão: caindo e com o pé na metade de cima do bicho (a caixa de pisar é mais larga que a de machucar)
    const pe = P.y + P.h, em_cima = e.k !== 's' && P.vy > -30 && P.vy >= e.vy - 60 && P.x + P.w + 7 > e.x && P.x - 7 < e.x + e.w && pe > e.y - 3 && P.y < e.y + e.h && (pe - e.y < Math.max(15, e.boss ? 26 : e.h * .62) || P.prevBottom <= (e.py ?? e.y) + 8);
    if (P.super || P.starT > 0) { if (overlap(P, e) && !(e.cd > 0)) { e.cd = e.boss ? .8 : .3; damageEnemy(e, e.boss ? 1 : 3, 'super'); } continue; }
    if (em_cima && !P.ground) { if (e.cd > 0) continue; e.cd = .18; damageEnemy(e, 2, 'pisa'); P.graca = .28; P.y = Math.min(P.y, e.y - P.h + 2); P.vy = inp.j ? -JV * 1.05 : -JV * .75; P.jumps = 0; P.sprung = false; sfx('stomp'); ring(P.x + 6, e.y, 3, '#ffffff', .2); if (e.boss) P.vx = Math.sign(P.x + 6 - e.x - e.w / 2 || 1) * 150; continue; }
    if (P.x + P.w < e.x + 3 || P.x > e.x + e.w - 3 || P.y + P.h < e.y + 3 || P.y > e.y + e.h - 2) continue; // de raspão não machuca
    if (peel && !e.boss && e.k !== 's') { damageEnemy(e, 3); L.shake = .1; }
    else if (!(e.boss && e.st === 'cansa')) hurtPlayer(e.x + e.w / 2);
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
  for (const e of L.ents) if (e.hp > 0 && (!e.boss || e.active) && overlap(e.boss && (e.esc || e.campo) ? { x: b.x - 22, y: b.y - 22, w: 44, h: 44 } : box, e)) { if (!damageEnemy(e, e.boss ? 1.5 : b.dmg) && e.boss && (e.esc || e.campo)) { b.off = 1; b.life = .7; b.vx = -b.d * 340; b.vy = -190; b.d = -b.d; burst(b.x, b.y, e.esc ? '#80f0ff' : '#ff80e0', 12, 170); return; } b.off = 1; b.life = .5; b.vx *= -.35; b.vy = -210; b.d = -b.d; burst(b.x, b.y, '#ffffff', 8, 130); ring(b.x, b.y, 3, '#ffe040', .2); return; }
  for (const q of L.shots) if (!q.p && !q.back && !q.wave && q.life > 0 && Math.hypot(q.x - b.x, q.y - b.y) < q.r + 9) { q.p = 1; q.dmg = 1; q.vx = b.d * 260; q.vy = -40; q.g = 0; q.ghost = true; q.life = 1; sfx('stomp'); } // acertou um tiro: devolve
}
// ---------- chefes ----------
// garra: escudo ligado, joga carros prensados que viram parede; esquenta, cai e cansa. garra2: não para nunca, só dá pisando
// trono: escudo até mergulhar e cansar. colosso: não para nunca, só dá de cima (pelas plataformas)
const ROTEIRO = { garra: ['peca', 'peca', 'peca', 'throw', 'peca', 'peca', 'peca', 'throw', 'peca', 'cansa'], garra2: ['leap', 'spit', 'leap', 'rush', 'leap', 'leap', 'rush', 'spit'], trono: ['fan', 'dive', 'ring', 'fan', 'dive', 'ring', 'dive', 'cansa'], colosso: ['walk', 'punch', 'core', 'walk', 'core', 'leap', 'punch'] }, CANSA_T = 2.7, HOVER = 92;
function updBoss(e, dt) {
  if (!e.active || e.hp <= 0 || L.enter > 0) return;
  const k = e.spd * (e.hp < e.mhp / 2 ? 1.25 : 1), ax = L.arenaX * T + 6, bx_ = L.w * T - 70 - e.w, cx = e.x + e.w / 2, px = P.x + 6, go_ = (st, t) => { e.st = st; e.stT = t; }, nxt = l => l[e.n++ % l.length], fly = e.form === 'trono' || e.form === 'garra', sem = e.campo; // sem = sem descanso
  const wave = () => { L.shake = .4; sfx('boom'); burst(cx, e.floor - 4, '#ffd080', 20, 170); for (const d of [-1, 1]) L.shots.push({ wave: 1, x: cx + d * e.w * .4, y: e.floor - 9, vx: d * 150 * k, vy: 0, r: 7, life: 2.4, col: '#ffb030' }); };
  const fan = (n, y, v, sp = .2, col = '#ff40c0') => { const a0 = Math.atan2(P.y + 14 - y, px - cx); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * sp; L.shots.push({ x: cx, y, vx: Math.cos(a) * v * k, vy: Math.sin(a) * v * k, r: 4, life: 3.4, col, ghost: true }); } sfx('shot'); };
  e.stT -= dt * k; e.move = false; e.a = Math.max(0, e.a - dt * 3); updPecas(e, dt, k);
  if (!fly) { e.vy = Math.min(e.vy + GRAV * dt, 520); if (e.st !== 'rush' && e.st !== 'leap' && e.st !== 'walk') e.vx = 0; const was = e.ground; e.x = clamp(e.x + e.vx * dt, ax, bx_); e.y += e.vy * dt; e.ground = e.y >= e.floor - e.h; if (e.ground) { e.y = e.floor - e.h; e.vy = 0; } e.move = Math.abs(e.vx) > 5 && e.ground; if (e.ground && !was && e.st === 'leap') { wave(); go_('idle', .28); } }
  const st = e.st;
  if (st === 'idle') { e.face = px > cx ? 1 : -1; if (e.stT <= 0) { const m = nxt(ROTEIRO[e.form]); if (m === 'cansa') { cansa(e); return; } e.next = m; go_(m === 'walk' ? 'walk' : 'tell', m === 'walk' ? 1.4 : m === 'peca' ? .22 : m === 'rush' ? .5 : sem ? .36 : .5); if (m !== 'walk' && m !== 'peca') sfx('charge'); } }
  else if (st === 'walk') { e.vx = Math.sign(px - cx) * 78 * k; e.face = px > cx ? 1 : -1; if (e.stT <= 0 || Math.abs(px - cx) < 34) { e.vx = 0; e.next = 'slam'; go_('tell', .42); sfx('charge'); } }
  else if (st === 'tell') { e.a = Math.min(1, e.a + dt * 6); e.jig = e.next !== 'peca'; if (e.stT <= 0) { const m = e.next; e.a = 0; e.jig = 0;
    if (m === 'rush') { e.dir = px > cx ? 1 : -1; e.vx = e.dir * 250 * k; e.face = e.dir; go_('rush', 4); sfx('dash'); }
    else if (m === 'leap') { e.vy = -460; e.ground = false; e.vx = clamp((px - cx) * 1.05, -240, 240); go_('leap', 9); sfx('jump'); }
    else if (m === 'dive') { e.tx = clamp(px - e.w / 2, ax, bx_); go_('dive', 1.7); }
    else { if (m === 'peca') novaPeca(e);
      if (m === 'throw') for (let i = 0; i < 3; i++) L.shots.push({ gear: 1, x: cx, y: e.y + e.h - 6, vx: (px - cx) * (.5 + i * .35) + (i - 1) * 30, vy: -120 - i * 30, r: 6, life: 3, col: '#c0c8d8', g: 1 });
      if (m === 'slam') wave(); if (m === 'spit') for (let i = 0; i < 5; i++) L.shots.push({ x: cx, y: e.y + 20, vx: (px - cx) * .6 + (i - 2) * 55, vy: -330 + Math.abs(i - 2) * 25, r: 5, life: 3, col: '#ff8020', g: 1 });
      if (m === 'fan') fan(5, e.y + 40, 140); if (m === 'core') fan(6, e.y + 44, 140, .16, '#ff3080'); if (m === 'ring') { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; L.shots.push({ x: cx, y: e.y + 40, vx: Math.cos(a) * 110 * k, vy: Math.sin(a) * 110 * k, r: 4, life: 3, col: '#60ff90', ghost: true }); } sfx('power'); }
      if (m === 'punch') { e.fist = px > cx ? 1 : -1; L.shots.push({ back: 1, t: 0, d: e.fist, x: cx + e.fist * 50, y: e.floor - 16, vx: e.fist * 340, vy: 0, r: 13, life: 3, ghost: true }); sfx('dash'); go_('punch', 1.5); return; }
      go_('idle', m === 'peca' ? .5 : sem ? .3 : .7); if (m !== 'slam' && m !== 'peca') sfx('shot'); } } }
  else if (st === 'rush') { if (Math.random() < .6) L.parts.push({ x: cx - e.dir * e.w / 2, y: e.floor - 4, vx: -e.dir * 60, vy: -40, life: .4, s: 2, col: '#c8b0a0' }); if (e.x <= ax || e.x >= bx_) { e.vx = 0; L.shake = .5; sfx('boom'); burst(e.dir > 0 ? e.x + e.w : e.x, e.y + 30, '#ffe080', 24, 200); go_('idle', .45); } }
  else if (st === 'dive') { e.x += clamp(e.tx - e.x, -300 * dt, 300 * dt); e.y = Math.min(e.y + 350 * k * dt, e.floor - e.h); if (e.y >= e.floor - e.h && !e.hitF) { e.hitF = 1; wave(); e.stT = .35; } if (e.hitF && e.stT <= 0) { e.hitF = 0; if (ROTEIRO.trono[e.n % 8] === 'cansa') { e.n++; cansa(e); } else go_('idle', .5); } }
  else if (st === 'punch') { if (e.stT <= 0) { e.fist = 0; sfx('hit'); go_('idle', .25); } }
  else if (st === 'cansa') { // sem escudo, no chão, ofegando
    e.y = Math.min(e.y + 420 * dt, pisoBlocos(e) - e.h); if (Math.random() < .22) L.parts.push({ x: cx + rnd(-e.w * .4, e.w * .4), y: e.y + rnd(0, 12), vx: rnd(-14, 14), vy: -46, life: .7, s: 1.5, nog: 1, col: 'rgba(255,255,255,.75)' }); if (Math.random() < .12) L.parts.push({ x: cx + rnd(-30, 30), y: e.y + 8, vx: rnd(-50, 50), vy: -70, life: .5, s: 1.5, col: '#80d8ff' });
    if (e.stT <= 0) { e.esc = true; tiraBlocos(1); sfx('power'); ring(cx, e.y + e.h / 2, 20, '#80f0ff', .4); go_('idle', .7); if (Math.abs(px - cx) < e.w * .5 + 30) { P.vx = Math.sign(px - cx || 1) * 230; P.vy = Math.min(P.vy, -160); } } }
  if (fly && st !== 'dive' && st !== 'cansa') { const g1 = e.form === 'garra', tx = clamp(px - e.w / 2 + Math.sin(e.t * (g1 ? 1.7 : 1)) * (g1 ? 90 : 60), ax, bx_), ty = e.floor - e.h - (g1 ? HOVER : 74) + Math.sin(e.t * 2) * (g1 ? 3 : 10), v = g1 ? 150 : 80; e.x += clamp(tx - e.x, -v * k * dt, v * k * dt); e.y += clamp(ty - e.y, -150 * dt, 150 * dt); }
}
const solta = e => L.items.push({ k: 'heart', x: e.x + e.w / 2, y: e.y, w: 9, h: 9, vx: rnd(-90, 90), vy: -200, phys: true }); // coração pra aguentar a luta
function cansa(e) { solta(e); e.st = 'cansa'; e.stT = CANSA_T * e.spd; e.esc = false; e.a = 0; e.jig = 0; e.inv = 0; sfx('hurt'); L.shake = .3; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; L.parts.push({ x: e.x + e.w / 2 + Math.cos(a) * e.w * .6, y: e.y + e.h / 2 + Math.sin(a) * e.h * .6, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: .6, s: 2, col: i % 2 ? '#80f0ff' : '#ffffff' }); } } // o escudo estilhaça
// SUCATA PRENSADA: blocos de 2 x 2 que caem de onde a mira aparece, empilham e somem quando fecham uma fileira inteira
const PECAS = [[[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0]]], CARC = ['#d8553c', '#4a94d0', '#e0b040', '#70a860', '#a878d0'];
const nCol = () => Math.floor((L.w - 4 - L.arenaX) / 2), altura = c => (L.blocos || []).reduce((h, b) => b.c === c ? Math.max(h, b.r + 1) : h, 0), pisoBlocos = e => { let h = 0; if (L.blocos) for (let c = Math.floor((e.x - L.arenaX * T) / 32); c <= Math.floor((e.x + e.w - 1 - L.arenaX * T) / 32); c++) h = Math.max(h, altura(c)); return e.floor - h * 32; };
function poeBloco(b, fl, v) { const x = L.arenaX + b.c * 2, y = fl / T - 2 - b.r * 2; for (const i of [0, 1]) for (const j of [0, 1]) L.grid[y + j][x + i] = v; }
function tiraBlocos(boom) { if (!L.blocos) return; const fl = L.bossFl; for (const b of L.blocos) { poeBloco(b, fl, 0); if (boom) burst(L.arenaX * T + b.c * 32 + 16, fl - b.r * 32 - 16, CARC[b.cor], 8, 150); } if (boom && L.blocos.length) sfx('boom'); L.blocos = []; L.pecas = []; }
function novaPeca(e) {
  L.blocos ??= []; L.pecas ??= []; L.bossFl = e.floor; const n = nCol(), alvo = Math.floor((P.x + 6 - L.arenaX * T) / 32); let best = null;
  for (let q = 0; q < 14; q++) { const cel = PECAS[Math.floor(Math.random() * PECAS.length)], w = Math.max(...cel.map(c => c[0])) + 1, c = clamp(e.n % 2 ? alvo - (w >> 1) : Math.floor(Math.random() * n), 0, n - w), r = Math.max(...cel.map(([dx, dy]) => altura(c + dx) - dy)), topo = Math.max(...cel.map(([, dy]) => r + dy)); if (topo > 1) continue; if (!best || r < best.r) best = { cel, c, r }; }
  if (!best) return; L.pecas.push({ ...best, y: -190, vy: 0, t: .62, cor: Math.floor(Math.random() * CARC.length) }); sfx('spin');
}
function updPecas(e, dt, k) {
  if (!L.pecas || !L.pecas.length) return; const X0 = L.arenaX * T, fl = e.floor;
  for (const p of L.pecas) {
    if (p.t > 0) { p.t -= dt * k; continue; } p.vy = Math.min(p.vy + 900 * dt, 400); p.y += p.vy * dt; const fim = -p.r * 32; // y = base da peça em relação ao chão
    const pega = ([dx, dy]) => { const x = X0 + (p.c + dx) * 32, y = fl + p.y - (dy + 1) * 32; return P.x + P.w > x + 2 && P.x < x + 30 && P.y + P.h > y + 4 && P.y < y + 32; };
    if (P.dead <= 0 && p.cel.some(pega)) { hurtPlayer(P.x + (P.x + 6 > X0 + (p.c + .5) * 32 ? -9 : 9)); const w = Math.max(...p.cel.map(c => c[0])) + 1, l = X0 + p.c * 32 - P.w - 1, d = X0 + (p.c + w) * 32 + 1; P.x = (P.x + 6 - l < d - P.x || d > X0 + nCol() * 32 - 14) && l > X0 + 2 ? l : d; }
    if (p.y < fim) continue; p.fim = 1; L.shake = Math.max(L.shake, .22); sfx('hit'); for (const [dx, dy] of p.cel) { const b = { c: p.c + dx, r: p.r + dy, cor: p.cor }; L.blocos.push(b); poeBloco(b, fl, BLOCO); burst(X0 + b.c * 32 + 16, fl - b.r * 32, '#e0c8b0', 5, 90); } if (tileAt(Math.floor((P.x + 6) / T), Math.floor((P.y + 14) / T)) === BLOCO) P.y = fl - altura(Math.floor((P.x + 6 - X0) / 32)) * 32 - P.h;
    for (let r = 0; r < 2; r++) if (L.blocos.filter(b => b.r === r).length >= nCol()) { L.blocos.forEach(b => poeBloco(b, fl, 0)); for (const b of L.blocos) if (b.r === r) burst(X0 + b.c * 32 + 16, fl - r * 32 - 16, '#ffffff', 10, 180); L.blocos = L.blocos.filter(b => b.r !== r); L.blocos.forEach(b => { if (b.r > r) b.r--; poeBloco(b, fl, BLOCO); }); L.flash = .5; sfx('super'); r--; } // fechou a fileira: prensa tudo
  }
  L.pecas = L.pecas.filter(p => !p.fim);
}
const CUBO = {}, cubo = i => CUBO[i] || (CUBO[i] = (() => { const [c, g] = mkCanvas(32, 32), k = CARC[i]; fr(g, .5, .5, 31, 31, gr(g, 0, 0, 32, 32, lit(k, .7), k, drk(k, 1))); for (let q = 0; q < 7; q++) { const y = 3 + q * 4.4; curva(g, [[1, y], [8 + hash(q + i) * 6, y - 1.6], [18, y + 1.4], [31, y - .6]], 'rgba(20,10,30,.45)'); curva(g, [[1, y + .7], [8 + hash(q + i) * 6, y - .9], [18, y + 2.1], [31, y + .1]], 'rgba(255,255,255,.3)'); } fc(g, [[4, 6], [14, 5], [15, 10], [5, 11]], gr(g, 0, 5, 0, 11, '#c8e8f8', '#4a6a88')); fe(g, 24, 23, 4.6, 3.8, '#26242e'); fe(g, 24, 23, 2.4, 2, '#aab4c8'); fe(g, 7, 25, 2, 1.6, '#fff4c0'); fr(g, 17, 14, 9, 2, '#c8ccd8'); for (let q = 0; q < 9; q++) fe(g, 2 + hash(q * 3 + i) * 28, 2 + hash(q * 5 + i) * 28, 1 + hash(q), .7, 'rgba(140,74,40,.55)', 0); fr(g, .5, .5, 31, 31, 0, 'rgba(20,10,30,.8)'); return c; })());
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
const PEGA = new Set(['coin', 'gem', 'heart', 'part', 'power']);
function updItems(dt) {
  const f = P.s.fx, mag = Math.max(f.magnet || 0, P.magT > 0 ? 130 : 0), got = [], pulo = Math.abs(P.x - P.ox) > 40 || Math.abs(P.y - P.oy) > 40, ox = pulo ? P.x : P.ox, oy = pulo ? P.y : P.oy;
  // a caixa de pegar é do tamanho do boneco (com cabelo) e cobre todo o caminho andado neste quadro
  const mao = P.loop || P.tubo ? { x: P.x - 14, y: P.y - 6, w: 40, h: 40 } : { x: Math.min(P.x, ox) - 9, y: Math.min(P.y, oy) - 18, w: Math.abs(P.x - ox) + 30, h: Math.abs(P.y - oy) + 48 };
  for (const it of L.items) {
    if (it.t > 0) it.t -= dt; if (it.got) continue;
    if (it.phys) { it.vy = Math.min((it.vy || 0) + GRAV * dt, 400); moveBody(it, dt); if (it.ground) it.vx *= .8; }
    if (mag && (it.k === 'coin' || it.k === 'gem')) { const dx = P.x + 5 - it.x, dy = P.y + 11 - it.y, d = Math.hypot(dx, dy); if (d < mag) { it.phys = false; it.x += dx / d * 260 * dt; it.y += dy / d * 260 * dt; } }
    if (it.k === 'loop' || P.dead > 0 || !overlap(PEGA.has(it.k) ? mao : P, it)) continue;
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
    else if (it.k === 'exit' && !L.goal && !P.loop) { L.goal = { t: 0, it, nave: L.nave, f: 'corre', ft: 0 }; it.spin = 0; P.super = false; P.inv = 0; P.rev = 0; sfx('spin'); sfx('win'); }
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
  const b = BOSS[e.form], x = e.x + e.w / 2 + (e.jig ? rnd(-2, 2) : 0), bot = e.y + e.h + (e.form === 'garra2' ? 6 : 0), can = e.st === 'cansa', r = can ? Math.sin(e.t * 9) : 0, cy = e.y + e.h / 2, z = Math.max(e.w, e.h) * .5 + 15;
  if (e.form === 'garra' && !can) { for (const d of [-9, 9]) { ln(g, x + d, e.y + 6, x + d, L.camY - 10, '#2c2838', 1.6); ln(g, x + d, e.y + 6, x + d, L.camY - 10, '#9098b0', .6); } } // pendurado nos cabos do guindaste
  g.save(); g.translate(x, bot); if (can) { g.rotate(Math.sin(e.t * 4.5) * .025); g.scale(1.05 - r * .02, .9 + r * .035); } // cansado: arriado, a barriga sobe e desce
  drawForm(g, e.form, 0, -b.h / 2, { t: can ? e.t * .3 : e.t, a: e.a, v: e.move, fist: e.fist }, e.fl > 0 ? 1 : e.st === 'tell' && e.next !== 'peca' && Math.floor(e.t * 16) % 3 === 0 ? 2 : 0, e.form === 'garra' && e.face < 0); g.restore();
  if (can) { const k = clamp(e.stT / CANSA_T, 0, 1); for (let q = 0; q < 3; q++) { const u = (e.t * 1.1 + q / 3) % 1, X = x + (q - 1) * 24, Y = e.y + 4 + u * 16; fc(g, [[X, Y - 4], [X + 2.2, Y], [X, Y + 2.4], [X - 2.2, Y]], `rgba(130,215,255,${1 - u})`, `rgba(255,255,255,${1 - u})`); } g.strokeStyle = '#ffe060'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, e.y - 14, 7, -1.57, -1.57 + k * 6.283); g.stroke(); } // suor e o tempo que falta
  else if (e.active && !L.boom && e.esc) { const q = e.rep > 0 ? 1 : .8 + Math.sin(e.t * 5) * .1; g.globalAlpha = q; const lz = g.createRadialGradient(x, cy, z * .55, x, cy, z); lz.addColorStop(0, 'rgba(90,220,255,.04)'); lz.addColorStop(1, 'rgba(70,200,255,.5)'); fe(g, x, cy, z, z, lz, 0); g.strokeStyle = '#d8fcff'; g.lineWidth = 1; g.stroke(); fe(g, x, cy, z - 3, z - 3, 0, 'rgba(255,255,255,.5)'); for (let i = 0; i < 6; i++) { const a = e.t * .8 + i * 1.047, X = x + Math.cos(a) * z * .62, Y = cy + Math.sin(a) * z * .62; fp(g, Array.from({ length: 6 }, (_, j) => [X + Math.cos(j * 1.047) * 11, Y + Math.sin(j * 1.047) * 11]), e.rep > 0 ? 'rgba(200,250,255,.4)' : 'rgba(150,235,255,.1)', 'rgba(200,250,255,.75)'); } g.globalAlpha = 1; }
  else if (e.active && !L.boom && e.campo) { const q = e.rep > 0 ? 1 : .85; g.globalAlpha = q; const lz = g.createRadialGradient(x, cy, z * .5, x, cy, z + 4); lz.addColorStop(0, 'rgba(255,120,230,0)'); lz.addColorStop(1, 'rgba(255,90,220,.34)'); fe(g, x, cy, z + 3, e.h * .5 + 16, lz, 0); for (let i = 0; i < 3; i++) { g.strokeStyle = ['#ff80e0', '#ffffff', '#c080ff'][i]; g.lineWidth = e.rep > 0 ? 1.6 : 1; for (const s of [0, Math.PI]) { g.beginPath(); g.ellipse(x, cy, z + i * 3, (e.h * .5 + 13) + i * 3, 0, e.t * (3 + i) * (i % 2 ? -1 : 1) + s, e.t * (3 + i) * (i % 2 ? -1 : 1) + s + 1.7); g.stroke(); } } g.globalAlpha = 1; const Y = e.y - 12 + Math.sin(e.t * 6) * 2; fp(g, [[x - 5, Y - 6], [x + 5, Y - 6], [x, Y]], e.inv > 0 ? '#888' : '#ffe040'); } // setinha: só por cima
}
function drawBolt(g, b) {
  const x = rd(b.x), y = rd(b.y), r = b.r, f = Math.floor(L.t * 16) % 2;
  if (b.fenda) { g.save(); g.translate(x, y); g.rotate(b.a); if (b.life < .3) g.globalAlpha = b.life / .3; g.drawImage(SPR.fenda, -8, -10); g.restore(); if (!b.off && b.bo < 2) for (let k = 1; k < 4; k++) R(g, '#ffffff', x - b.vx * .012 * k - 1, y - b.vy * .012 * k, 3 - k * .7, 1); return; }
  if (b.nova) return novaShot(g, x, y, b.vx < 0, L.t);
  if (b.back) { drawSpr(g, GR.fist(), x - 19, y - 18, false); for (let k = 1; k < 4; k++) R(g, '#ffffff', x - Math.sign(b.vx) * (18 + k * 7), y - 6 + k * 4, 5, 1); return; }
  if (b.gear) { g.save(); g.translate(x, y); g.rotate(b.a); g.drawImage(SPR.part, -8, -8, 16, 16); g.restore(); return; }
  if (b.wave) { const d = Math.sign(b.vx); luz(g, x, y, 20, 'rgba(255,140,40,.5)'); for (let k = 3; k >= 0; k--) { const h = [20, 14, 9, 5][k] + Math.sin(L.t * 26 + k * 2) * 2.4, X = x - d * k * 8, b0 = y + 9; for (const [w, u, c] of [[8, 1, '#ff5a18'], [5.4, .74, '#ffa428'], [2.8, .46, '#fff2a0']]) fc(g, [[X - d * w, b0], [X - d * w * .7, b0 - h * u * .4], [X + d * 4 * u, b0 - h * u * 1.15], [X + d * w * .8, b0 - h * u * .3], [X + d * w, b0]], c, k || w < 8 ? 0 : 'rgba(150,30,0,.6)'); } return; }
  luz(g, x, y, r * 2.6, 'rgba(255,255,255,.35)'); fe(g, x, y, r + .6, r + .6, b.col, drk(b.col, 1.6)); fe(g, x, y, r * .62 + f * .5, r * .62 + f * .5, lit(b.col, 2), 0); fe(g, x - r * .25, y - r * .25, r * .3, r * .3, '#ffffff', 0);
}
function drawPlat() {
  const A_ = L.A.tiles, cam = rd(L.cam + (L.shake > 0 ? rnd(-3, 3) : 0)), camY = rd(clamp(L.camY + (L.shake > .3 ? rnd(-2, 2) : 0), 0, LH * T - VH));
  drawBg(L.A.bg, cam, L.g0 - VH + 73 - camY, L.t, bgx); bx.clearRect(0, 0, W, H); bx.save(); bx.translate(-cam, -camY);
  const x0 = Math.max(0, Math.floor(cam / T)), x1 = Math.min(L.w - 1, Math.ceil((cam + VW) / T)), y0 = Math.max(0, Math.floor(camY / T)), y1 = Math.min(LH - 1, Math.ceil((camY + VH) / T) + 1), seen = (x, w = 64) => x > cam - w && x < cam + VW + w;
  const sub = subFundo(L.nd.theme), dx_ = Math.round(cam * .45), dy_ = Math.round(camY * .45); // por dentro da terra: parede do fundo, andando mais devagar
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!L.bk[y][x] || isSolid(L.grid[y][x])) continue; let n = 1; while (x + n <= x1 && L.bk[y][x + n] && !isSolid(L.grid[y][x + n])) n++; let X = x * T, w = n * T; const sy = ((y * T - dy_) % 256 + 256) % 256; while (w > 0) { const sx = ((X - dx_) % 256 + 256) % 256, q = Math.min(w, 256 - sx); bx.drawImage(sub, sx, sy, q, 16, X, y * T, q, 16); X += q; w -= q; } x += n - 1; }
  for (const v of L.ventos) if (v.x < cam + VW && v.x + v.w > cam) drawVento(v);
  for (const m of L.prensas) if (seen(m.x)) drawPrensa(m);
  for (const q of L.props) if (q.x < cam + VW && q.x + q.im.width > cam) bx.drawImage(q.im, q.x, q.y);
  drawFigs(cam, camY);
  for (const it of L.items) if (it.k === 'loop' && seen(it.x, 120)) bx.drawImage(A_.loop.all, it.x - A_.loop.c, it.y - A_.loop.c);
  for (const q of L.runs) { const X = q.x * T, w = q.n * T; if (q.d && X < cam + VW && X + w > cam) { const im = A_.post, h = im.height; for (const px_ of [X + 2, X + w - im.width - 2]) for (let y = q.y * T + 8; y < (q.y + q.d) * T; y += h) bx.drawImage(im, 0, 0, im.width, Math.min(h, (q.y + q.d) * T - y), px_, y, im.width, Math.min(h, (q.y + q.d) * T - y)); } }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const t = L.grid[y][x]; if (!t || t === 2 || t === 3 || t === BLOCO) continue; const px = x * T, py = y * T, up = y ? L.grid[y - 1][x] : 0;
    if (t === 4) { bx.drawImage(A_.spike, px - 1, py + 3); continue; }
    bx.drawImage(A_.get(t > 10 ? 1 : t, up === 1 || up > 10 ? 1 : SLOPE[up] ? up : 0, x, y), px, py - 8); if (t > 10) drawEsteira(px, py, t === 11 ? 1 : -1, tileAt(x - 1, y) !== t, tileAt(x + 1, y) !== t);
    if (t === 1) for (const d of [-1, 1]) { const q = tileAt(x + d, y); if (isSolid(q) || SLOPE[q]) continue; const o = up ? 0 : 1, X = d < 0 ? px : px + 15; R(bx, L.th.edge, d < 0 ? px : px + 15.5, py + o, .5, 16 - o); R(bx, 'rgba(0,0,0,.14)', d < 0 ? px + .5 : px + 13.5, py + o + 5, 2, 11 - o); R(bx, 'rgba(0,0,0,.14)', d < 0 ? px + .5 : px + 14.5, py + o + 5, 1, 11 - o); }
    if (t !== 4 && y < LH - 1 && !L.grid[y + 1][x]) { R(bx, 'rgba(0,0,0,.16)', px, py + 11, 16, 5); R(bx, 'rgba(0,0,0,.2)', px, py + 13.5, 16, 2.5); R(bx, L.th.edge, px, py + 15.5, 16, .5); if (L.bk[y + 1][x]) { R(bx, 'rgba(0,0,0,.2)', px, py + 16, 16, 3); R(bx, 'rgba(0,0,0,.14)', px, py + 19, 16, 4); } } // borda de baixo do teto
  }
  for (const q of L.runs) { const X = q.x * T; if (X < cam + VW && X + q.n * T > cam) bx.drawImage(q.t === 3 ? A_.deck(q.n) : A_.isle(q.n), X - (q.t === 3 ? 4 : 2), q.y * T - 9); }
  if (L.blocos) for (const b of L.blocos) bx.drawImage(cubo(b.cor), L.arenaX * T + b.c * 32, L.bossFl - (b.r + 1) * 32);
  if (L.pecas) for (const q of L.pecas) { const X = L.arenaX * T + q.c * 32, w = (Math.max(...q.cel.map(c => c[0])) + 1) * 32, y = L.bossFl - q.r * 32; if (q.t > 0) { bx.fillStyle = Math.floor(L.t * 14) % 2 ? 'rgba(255,60,60,.24)' : 'rgba(255,200,60,.16)'; bx.fillRect(X, y - 190, w, 190); for (const d of [X, X + w]) ln(bx, d, y - 190, d, y, '#ff6050', .8); fp(bx, [[X + w / 2 - 6, y - 16], [X + w / 2 + 6, y - 16], [X + w / 2, y - 7]], '#ffe040'); } for (const [a, b] of q.cel) bx.drawImage(cubo(q.cor), X + a * 32, L.bossFl + q.y - (b + 1) * 32); }
  if (L.nave) drawNaveParada(L.nave);
  for (const m of L.movers) if (seen(m.x)) { const im = A_.deck(4), X = rd(m.x), Y = rd(m.y); bx.drawImage(im, X - 4, Y - 9); const f = Math.floor(L.t * 12) % 2; for (const q of [12, 52]) { fr(bx, X + q - 3, Y + 11, 6, 4, metal(bx, X + q - 3, 6, '#7c88a8')); fc(bx, [[X + q - 2.4, Y + 15], [X + q, Y + 21 + f * 3], [X + q + 2.4, Y + 15]], '#ffb040', 0); fc(bx, [[X + q - 1.2, Y + 15], [X + q, Y + 18 + f * 2], [X + q + 1.2, Y + 15]], '#fff4b0', 0); } }
  const bob0 = L.t * 4;
  for (const it of L.items) {
    if (!seen(it.x)) continue; const bob = rd(Math.sin(bob0 + it.x) * 1.5), X = rd(it.x), Y = rd(it.y);
    if (it.k === 'coin') bx.drawImage(SPR.coin[[0, 1, 2, 1][Math.floor(L.t * 8 + it.x * .1) % 4]], X, Y + (it.phys ? 0 : bob));
    else if (it.k === 'gem') bx.drawImage(SPR.gem, X, Y + bob);
    else if (it.k === 'heart') bx.drawImage(SPR.heart, X, Y, 11, 11);
    else if (it.k === 'portal') { if (!(it.t > 0)) drawPortal(it.x + 20, it.y + 20, L.t, L.portal ? L.portal.t : 0); }
    else if (it.k === 'part') { const im = SPR[it.k], a = L.t * 2; bx.globalAlpha = .35; for (let k = 0; k < 6; k++) { const q = a + k * 1.047; bx.fillStyle = k % 2 ? '#ffffff' : '#80e0ff'; bx.beginPath(); bx.moveTo(X + 6, Y + 6 + bob); bx.lineTo(X + 6 + Math.cos(q) * 17, Y + 6 + bob + Math.sin(q) * 17); bx.lineTo(X + 6 + Math.cos(q + .35) * 17, Y + 6 + bob + Math.sin(q + .35) * 17); bx.fill(); } bx.globalAlpha = 1; bx.drawImage(im, X - 3, Y - 3 + bob, im.width * 1.5, im.height * 1.5); }
    else if (it.k === 'power') drawPowerBubble(bx, it.pw, it.x, it.y + bob, L.t);
    else if (it.k === 'crate') { if (!it.open) bx.drawImage(SPR.crate, X, Y, 28, 28); }
    else if (it.k === 'check') { const on = it.on, c = on ? '#40ff88' : '#ff4860', x = X + 4, a = it.t > 0 ? Math.cos(it.t * 16) : 1; luz(bx, x, Y - 5, 20, on ? 'rgba(80,255,150,.5)' : 'rgba(255,80,100,.35)'); fr(bx, x - 4, Y + 41, 8, 3, metal(bx, x - 4, 8, '#8c98b8')); fr(bx, x - 1.1, Y + 4, 2.2, 37, metal(bx, x - 1, 2, '#b8c4dc')); for (const q of [12, 26]) fr(bx, x - 1.8, Y + q, 3.6, 1.4, metal(bx, x - 2, 4, '#7c88a8')); fe(bx, x, Y - 5, 9.4, 9.4, gr(bx, x - 8, 0, x + 8, 0, '#f0f6ff', '#8c98b8', '#4c5878')); bx.save(); bx.translate(x, Y - 5); bx.scale(Math.abs(a) < .1 ? .1 : a, 1); fe(bx, 0, 0, 7.4, 7.4, gr(bx, -6, -6, 6, 6, lit(c, 1.4), c, drk(c, 1))); bx.drawImage(on ? SPR.check : SPR.heart, on ? -4.5 : -4, on ? -3.5 : -3.6, on ? 9 : 8, on ? 7 : 8); bx.restore(); fe(bx, x - 2.6, Y - 8.6, 2.4, 1.2, 'rgba(255,255,255,.6)', 0, -.5); if (on) for (let k = 0; k < 5; k++) { const q = L.t * 2 + k * 1.257; fe(bx, x + Math.cos(q) * 13, Y - 5 + Math.sin(q) * 13, .7, .7, '#ffffff', 0); } }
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
    const im = foeFrame(e), img = e.fl > 0 ? white(im) : im; drawSpr(bx, img, rd(e.x + e.w / 2 - img.width / 2), rd(e.k === 'd' ? e.y + e.h / 2 - img.height / 2 : e.y + e.h - img.height + 1), e.k === 'd' ? e.dir < 0 : e.k === 'h' ? P.x < e.x : e.vx < 0);
  }
  if (L.morph) drawMorph(bx, L.morph.a, L.morph.b, L.morph.t, L.morph.cx, L.morph.cy);
  if (L.choice) { const c = L.choice, X = Math.round(c.x), Y = Math.round(c.y); flame(bx, X, Y + 42, 9, L.t, ['#7040ff', '#c0a0ff', '#ffffff']); bx.drawImage(GR.pod(), X - 40, Y - 39); }
  for (const q of L.falls) { bx.save(); bx.translate(Math.round(q.x), Math.round(q.y)); bx.rotate(q.a); bx.drawImage(q.im, -q.im.width / 2, -q.im.height / 2); bx.restore(); }
  if (S.pet && !P.hid) { const pt = PET[S.pet]; drawSpr(bx, pt.spr, P.petX, P.petY, P.face < 0); }
  if (P.trans) { bx.fillStyle = `rgba(8,4,40,${clamp(P.trans.t * 2, 0, .6) * clamp((TRANS_T - P.trans.t) * 3, 0, 1)})`; bx.fillRect(cam - 4, camY - 4, VW + 8, VH + 8); }
  if (!P.hid && !(P.inv > 0 && P.dead <= 0 && !P.super && !P.trans && !P.loop && !L.morph && !L.pick && Math.floor(L.t * 20) % 2)) {
    const sx = rd(P.x + P.w / 2 - KID_W / 2), fl = P.face < 0, float = P.super && P.ground && !P.loop ? -3 + rd(Math.sin(L.t * 5) * 1.5) : 0, sy = rd(P.y + P.h - KID_FOOT) + float;
    for (const q of P.trail) { bx.globalAlpha = q.life * 2; drawSpr(bx, q.im, Math.round(q.x + P.w / 2 - KID_W / 2), Math.round(q.y + P.h - KID_FOOT) + float, q.f < 0); } bx.globalAlpha = 1;
    const tilt = P.loop ? -P.loop.a : P.dead > 0 ? (1.6 - P.dead) * 6 : P.ground && P.sl && !P.rev ? Math.atan(slopeTan(P)) * .6 : 0;
    if (tilt) { const oy = P.loop ? 0 : P.h / 2; bx.save(); bx.translate(Math.round(P.x + P.w / 2), Math.round(P.y + P.h / 2 + oy)); bx.rotate(tilt); drawTeo(bx, -KID_W / 2, 14 - oy - KID_FOOT, fl); bx.restore(); }
    else drawTeo(bx, sx, sy, fl);
    const mx = sx + KID_W / 2, my = sy + KID_FOOT - 20;
    if (P.spinT > 0) { bx.strokeStyle = '#ffffff'; bx.lineWidth = 1; bx.beginPath(); bx.arc(mx, my, 22 + (0.4 - P.spinT) * 30, 0, 7); bx.stroke(); }
    if (P.shieldOn) { bx.fillStyle = 'rgba(120,230,255,.18)'; bx.beginPath(); bx.ellipse(mx, my - 5, 23, 28, 0, 0, 7); bx.fill(); bx.strokeStyle = Math.floor(L.t * 6) % 2 ? '#80f0ff' : '#ffffff'; bx.lineWidth = 1; bx.stroke(); }
    if (L.choice && P.s.sup && !P.super && !P.trans && !L.pick && L.choice.t > 1.3) { const y = my - 50 + Math.round(Math.sin(L.t * 6) * 2); ell(bx, OUT, mx, y, 11, 11); ell(bx, Math.floor(L.t * 8) % 2 ? '#ffe040' : '#ff9020', mx, y, 9.5, 9.5); bx.drawImage(POWER_ICON.estrela, mx - 6, y - 6); }
    if (P.rev > .3 && !P.super) for (let k = 0; k < 3; k++) R(bx, P.rev > .95 ? '#ffe040' : '#ffffff', mx - P.face * (18 + rnd(0, 10)), my - 10 + k * 8 + rnd(-2, 2), 6, 1);
  }
  for (const it of L.items) if (it.k === 'cage' && it.free) { const set = it.who === 'mom' ? SPR.momSet : SPR.lia, im = it.run && L.pick.t > .5 ? set.walk[Math.floor(L.t * 14) % 8] : set.idleA ? set.idleA[Math.floor(L.t * 4) % 2 * 2] || set.idle : set.idle; drawSpr(bx, im, it.px - KID_W / 2, it.py - KID_FOOT, it.dir < 0); }
  if (!P.loop) for (const it of L.items) if (it.k === 'loop' && seen(it.x, 120)) { const l = A_.loop; bx.drawImage(l.right, 0, 0, l.c * 2, l.c + LOOP_R, it.x - l.c, it.y - l.c, l.c * 2, l.c + LOOP_R); }
  for (const q of L.tubos) drawTubo(q, cam);
  for (const b of L.shots) drawBolt(bx, b);
  for (const p of L.parts) {
    if (p.ring) { bx.strokeStyle = p.col; bx.lineWidth = 1; bx.beginPath(); bx.arc(p.x, p.y, p.r, 0, 7); bx.stroke(); }
    else if (p.im) { bx.globalAlpha = Math.min(1, p.life * 3); const w = p.im.width * p.s, h = p.im.height * p.s; bx.drawImage(p.im, Math.round(p.x - w / 2), Math.round(p.y - h / 2), w, h); bx.globalAlpha = 1; }
    else { bx.fillStyle = p.col; bx.fillRect(rd(p.x), rd(p.y), p.s * .75, p.s * .75); }
  }
  bx.restore();
  if (L.flash > 0) { bx.fillStyle = `rgba(255,250,200,${clamp(L.flash, 0, 1)})`; bx.fillRect(0, 0, W, H); }
}
function drawEsteira(x, y, d, ini, fim) { const o = (L.t * 58 * d % 8 + 8) % 8; fr(bx, x, y, 16, 6, gr(bx, 0, y, 0, y + 6, '#5a5868', '#2a2834'), 0); R(bx, '#a8a6bc', x, y, 16, .5); R(bx, '#14121c', x, y + 5.5, 16, .5); for (let k = -8; k < 16; k += 8) { const X = x + k + o; if (X >= x && X < x + 13) curva(bx, d > 0 ? [[X, y + 1.4], [X + 2.4, y + 3], [X, y + 4.6]] : [[X + 2.4, y + 1.4], [X, y + 3], [X + 2.4, y + 4.6]], '#ffc83c', .9); } for (const X of [ini && x + 3, fim && x + 13]) if (X) { fe(bx, X, y + 3, 3, 3, '#8a94aa'); ln(bx, X - Math.cos(L.t * 7 * d) * 2.4, y + 3 - Math.sin(L.t * 7 * d) * 2.4, X + Math.cos(L.t * 7 * d) * 2.4, y + 3 + Math.sin(L.t * 7 * d) * 2.4); } }
function drawPrensa(m) { const x = m.x, y = m.y; fr(bx, x + 18, m.y0 - 4, 12, y - m.y0 - 14, gr(bx, x + 18, 0, x + 30, 0, '#4a546e', '#dfe8f8', '#8c98b8', '#3a4460')); for (let q = m.y0 + 2; q < y - 20; q += 7) ln(bx, x + 18, q, x + 30, q, 'rgba(20,20,40,.35)'); fr(bx, x + 8, m.y0 - 2, 32, 6, gr(bx, 0, m.y0 - 2, 0, m.y0 + 4, '#8c98b8', '#4a546e')); fr(bx, x + 2, y - 20, 44, 14, gr(bx, 0, y - 20, 0, y - 6, '#a8b4d0', '#6a7694', '#465070')); for (const q of [7, 24, 41]) fe(bx, x + q, y - 13, 1.2, 1.2, '#dfe8f8'); dentro(bx, () => { bx.beginPath(); bx.rect(x, y - 6, 48, 6); }, () => { R(bx, '#ffc83c', x, y - 6, 48, 6); for (let q = -6; q < 48; q += 8) fp(bx, [[x + q, y], [x + q + 4, y - 6], [x + q + 8, y - 6], [x + q + 4, y]], '#2c2a38', 0); }); fr(bx, x, y - 6, 48, 6, 0, 'rgba(20,10,30,.8)'); if (m.q > 1.3 && m.q < 1.77 || m.q > .9 && Math.floor(L.t * 12) % 2) { luz(bx, x + 24, y - 24, 12, 'rgba(255,60,50,.6)'); } fe(bx, x + 24, y - 22, 2, 2, m.q > .9 && m.q < 1.8 ? '#ff5040' : '#50e080'); }
function drawVento(v) { const b = v.y + v.h; bx.fillStyle = gr(bx, 0, b, 0, v.y, 'rgba(200,245,255,.28)', 'rgba(200,245,255,.10)', 'rgba(200,245,255,0)'); bx.fillRect(v.x, v.y, v.w, v.h); for (let k = 0; k < v.w / 3; k++) { const X = v.x + 2 + k * 3 + Math.sin(L.t * 3 + k * 2) * 1.4, u = (L.t * (1.1 + hash(k) * .7) + hash(k * 7)) % 1, Y = b - u * v.h, l = 14 + hash(k * 3) * 20; ln(bx, X, Y, X, Math.min(b, Y + l), `rgba(255,255,255,${.7 * (1 - u)})`, .6); } const cx = v.x + v.w / 2; fr(bx, v.x - 2, b - 3, v.w + 4, 3, gr(bx, 0, b - 3, 0, b, '#a8b4d0', '#465070')); for (let k = 0; k < 4; k++) { const a = Math.cos(L.t * 22 + k * 1.57) * (v.w / 2 - 2); ln(bx, cx, b - 4.4, cx + a, b - 5 - (k & 1), '#e8f4ff', 1.2); } for (let q = v.x; q < v.x + v.w; q += 4) ln(bx, q, b - 3, q, b, 'rgba(20,20,40,.5)'); }
function drawTubo(q, cam) { const xs = q.pts.map(p => p[0]); if (Math.min(...xs) > cam + VW + 40 || Math.max(...xs) < cam - 40) return; const way = () => { bx.beginPath(); q.pts.forEach(([x, y], i) => { if (!i || i === q.pts.length - 1) i ? bx.lineTo(x, y) : bx.moveTo(x, y); else bx.arcTo(x, y, ...q.pts[i + 1], 20); }); }; bx.lineJoin = 'round'; for (const [c, w] of [['rgba(30,50,90,.85)', 37], ['rgba(190,235,255,.5)', 36], ['rgba(60,130,190,.5)', 34.5]]) { bx.strokeStyle = c; bx.lineWidth = w; way(); bx.stroke(); } if (P.tubo && P.tubo.q === q) drawGente(bx, quadro(P.super ? 'super' : 'teo', 'gira', L.t * 26), P.x + 6, P.y + 28, 1, P.face < 0); bx.save(); bx.translate(-7, -8); bx.strokeStyle = 'rgba(255,255,255,.5)'; bx.lineWidth = 2; way(); bx.stroke(); bx.restore(); bx.setLineDash([1.4, 22]); bx.strokeStyle = 'rgba(150,170,205,.9)'; bx.lineWidth = 38; way(); bx.stroke(); bx.setLineDash([]); bx.lineJoin = 'miter'; for (const [i, d] of [[0, -1], [q.pts.length - 1, 1]]) { const [x, y] = q.pts[i]; fr(bx, x + d * 3 - 3, y - 20, 6, 40, gr(bx, 0, y - 20, 0, y + 20, '#c8d4ec', '#8490b0', '#46506e')); for (let k = -14; k < 20; k += 7) fe(bx, x + d * 3, y + k, .8, .8, '#f0f6ff', 0); } const [x, y] = q.pts[0], s = Math.floor(L.t * 6) % 3; for (let k = 0; k < 3; k++) curva(bx, [[x - 26 + k * 6, y - 4], [x - 22 + k * 6, y], [x - 26 + k * 6, y + 4]], k === s ? '#ffffff' : 'rgba(255,220,90,.7)', 1.4); }
// a nave estacionada numa plataforma de pouso, esperando o Téo
function drawNaveParada(n) { const N = NAVES[nivelNave()], b = n.base, x = n.x0, l = N.len + 14; fr(bx, x - l, b - 4, l * 2, 4, gr(bx, 0, b - 4, 0, b, '#a8b4d0', '#56627e')); for (let q = 0; q < l * 2; q += 10) R(bx, Math.floor(L.t * 4 + q / 10) % 4 ? '#5a4a20' : '#ffe060', x - l + q + 3, b - 3, 3, 1); if (n.y > b - 60 && !(n.ang < 0)) for (const d of [-.45, .35]) { ln(bx, n.x + N.len * d, n.y + 4, n.x + N.len * d + Math.sign(d) * 4, b - 4, '#56627e', 1.8); fe(bx, n.x + N.len * d + Math.sign(d) * 4, b - 4.6, 4, 1.2, '#8c98b8'); } drawNave(bx, n.x, n.y + (n.fogo ? 0 : Math.sin(L.t * 2) * .5), 1, nivelNave(), L.t, n.ang, !!n.who, n.fogo); }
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
  const f = Math.floor(t * 6) % 2, im = dead ? SPR.boy.hurt : quadro('teo', 'viva', t * 26); ctx.imageSmoothingEnabled = false; if (f && !dead) for (let k = 0; k < 8; k++) { const a = t * 2 + k * .785; ctx.fillStyle = 'rgba(255,240,140,.5)'; ctx.fillRect(W * .2 + Math.cos(a) * 60, 104 + Math.sin(a) * 60, 4, 4); } drawGente(ctx, im, W * .2 - sl, 170, 2);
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
  fr(bx, px - 1.2, base - 30, 2.4, 29, metal(bx, px - 1.2, 2.4, '#b8c4dc')); fr(bx, px - 6, base - 2, 12, 2, metal(bx, px - 6, 12, '#7c88a8'));
  const ang = sp < 0 ? 0 : sp < 1.4 ? sp * sp * 14 : Math.PI * 2 * Math.round(1.96 * 14 / 6.283), c = Math.cos(ang), w = Math.max(1, Math.round(Math.abs(c) * 12)), cy = base - 42;
  const face = sp > 1.3 ? SPR.boy.face : c > 0 ? SPR.glorp : SPR.boy.face;
  fr(bx, px - w, cy - 13, w * 2, 26, Math.abs(c) < .3 ? '#ffffff' : gr(bx, 0, cy - 13, 0, cy + 13, '#5a80ff', '#2844c8')); for (const y of [-13, 10.6]) fr(bx, px - w, cy + y, w * 2, 2.4, gr(bx, px - w, 0, px + w, 0, '#fff0a0', '#ffc020'), 'rgba(80,40,0,.6)'); if (w > 4) fr(bx, px - w + 1.4, cy - 9.6, w * 2 - 2.8, 19.2, 0, 'rgba(255,255,255,.5)');
  if (w > 3) bx.drawImage(face, px - w + 1, cy - 9, w * 2 - 2, 18);
  if (sp >= 0 && sp < 1.6) for (let k = 0; k < 3; k++) { const a = sp * 9 + k * 2.1; R(bx, '#ffe040', Math.round(px + Math.cos(a) * 18), Math.round(cy + Math.sin(a) * 18), 2, 2); }
}
// cantor com microfone num palquinho (só ele desafia: quem não tem microfone não canta); no mundo fica parado, só canta na batalha
function drawSingerNpc(it) {
  const si = SINGERS[it.id], set = si.spr(), x = Math.round(it.x), base = Math.round(it.y + 36), beat = Math.floor(L.t * 2.2) % 2;
  fr(bx, x - 22, base - 5, 68, 5, gr(bx, 0, base - 5, 0, base, '#6a5488', '#2a1c3c')); R(bx, si.col, x - 21, base - 4.5, 66, .5); for (let q = 0; q < 9; q++) fe(bx, x - 18 + q * 7.6, base - 2.2, .8, .8, (q + beat) % 2 ? '#fff4b0' : si.col, 0);
  for (const sx of [x - 20, x + 32]) { fr(bx, sx, base - 26, 14, 21, gr(bx, sx, 0, sx + 14, 0, '#4a4a62', '#2c2c40', '#1c1c2a')); for (const [y, r] of [[-20, 3], [-11.4, 4.6]]) { fe(bx, sx + 7, base + y, r + (beat ? .4 : 0), r + (beat ? .4 : 0), gr(bx, 0, base + y - r, 0, base + y + r, '#15151f', '#50506a'), 'rgba(190,190,220,.5)'); fe(bx, sx + 7, base + y, r * .35, r * .35, si.col); } }
  const img = set.npc[Math.floor(L.t * 9) % set.npc.length]; drawSpr(bx, img, x + 12 - KID_W / 2, base - 6 - KID_FOOT, P.x < it.x);
  const bob = Math.round(Math.sin(L.t * 5) * 2); fc(bx, [[x + 3, base - 71 + bob], [x + 21, base - 71 + bob], [x + 21, base - 57 + bob], [x + 13, base - 57 + bob], [x + 11, base - 53 + bob], [x + 9, base - 57 + bob], [x + 3, base - 57 + bob]], '#ffffff');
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
