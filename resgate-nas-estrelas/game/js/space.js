'use strict';
// ===== FASE SECRETA: Téo Supernova voando no espaço contra os chefes (só no caminho do final verdadeiro) =====
let SPC = null;
const SP_BOSSES = [
  { name: 'GARRA MK-II', img: () => SPR.garra, sc: 1.5, hp: 150, col: '#ffb030' },
  { name: 'CRUZADOR GLORP', img: () => SPR.cruzador, sc: 1.3, hp: 190, col: '#c070ff' },
  { name: 'GLORX TITÃ', img: () => SPR.mech2, sc: 2, hp: 320, col: '#ff3040' },
];
function startSpace() {
  SPC = { t: 0, me: { x: -30, y: H / 2, vx: 0, vy: 0, inv: 2, dash: 0, dashCD: 0, shotCD: 0, dx: 1, dy: 0, face: 1, aim: 0 }, fury: 100, intro: 1.4, stars: 0, bi: 0, boss: null, shots: [], eshots: [], items: [], parts: [], trail: [], trT: 0,
    banner: { s: 'PERSIGA O IMPERADOR!', t: 3, c: '#fff060' }, next: 2.5, fail: false, win: 0, flash: 1, shake: 0, starT: 0 };
  PAUSED = false; sfx('super'); playMusic('super'); go('space');
}
const SPACE_V = 165; // velocidade máxima no joystick (a investida é que é rápida)
function spBoss(i) {
  const d = SP_BOSSES[i], img = d.img();
  SPC.boss = { i, d, x: W + 40, y: H / 2, w: img.width * d.sc * .8, h: img.height * d.sc * .8, hp: d.hp, mhp: d.hp, t: 0, st: 'enter', stT: 2, n: 0, fl: 0, hitBy: -1, laser: null };
  SPC.banner = { s: d.name + '!', t: 2.5, c: d.col };
}
const spBtn = () => ({ dash: { x: W - SAFE_R - 40, y: H - 46, r: 26 }, blast: { x: W - SAFE_R - 96, y: H - 30, r: 20 } });
function spHurt() { const m = SPC.me; if (m.inv > 0 || m.dash > 0) return; SPC.fury -= 15; m.inv = 1.2; SPC.shake = .3; sfx('hurt'); spBurst(m.x, m.y, '#ffe040', 16); }
function spBurst(x, y, col, n = 12, sp = 140) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(20, sp); SPC.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .8), col }); } }
function spHitBoss(dmg, x, y) {
  const b = SPC.boss; if (!b || b.hp <= 0 || b.st === 'enter') return;
  b.hp -= dmg; b.fl = .1; sfx('hit'); spBurst(x, y, '#ffffff', 6, 90);
  if (b.hp <= 0) {
    sfx('boom'); SPC.shake = 1; spBurst(b.x, b.y, b.d.col, 70, 260); SPC.flash = .8;
    for (let k = 0; k < 8; k++) SPC.items.push({ x: b.x + rnd(-30, 30), y: b.y + rnd(-30, 30), vx: rnd(-60, 20), vy: rnd(-60, 60) });
    if (b.i === SP_BOSSES.length - 1) { SPC.win = .01; SPC.boss = null; } else { SPC.boss = null; SPC.next = 3; SPC.fury = Math.min(100, SPC.fury + 30); SPC.banner = { s: 'PRÓXIMO: ' + SP_BOSSES[b.i + 1].name, t: 2.5, c: '#ffffff' }; }
  }
}
function updateSpace(dt) {
  const m = SPC.me, bt = spBtn();
  SPC.t += dt; if (SPC.shake > 0) SPC.shake -= dt; if (SPC.flash > 0) SPC.flash -= dt;
  if (SPC.banner) { SPC.banner.t -= dt; if (SPC.banner.t <= 0) SPC.banner = null; }
  if (SPC.win) { SPC.win += dt; if (Math.random() < .5) spBurst(W * .7 + rnd(-60, 60), H / 2 + rnd(-60, 60), ['#ffe040', '#ff4060', '#ffffff'][Math.floor(rnd(0, 3))], 8, 200); if (SPC.win > 3.2) { SPC = null; finishGame('supernova'); } return; }
  if (SPC.fail) return;
  if (SPC.intro > 0) { SPC.intro -= dt; m.x += (Math.max(90, SAFE_L + 90) - m.x) * dt * 3.5; m.vx = SPC.intro > .5 ? 200 : 0; updTrail(dt); return; } // entra voando
  const j = pilot(), k = Math.min(1, dt * 9), mv = Math.hypot(j.x, j.y);
  m.vx += (j.x * SPACE_V - m.vx) * k; m.vy += (j.y * SPACE_V - m.vy) * k;
  // olha sempre pra onde está indo; atirando, olha pro chefe
  const bs = SPC.boss && SPC.boss.st !== 'enter' ? (SPC.boss.x >= m.x ? 1 : -1) : m.face;
  if (mv > .3) { m.dx = j.x / mv; m.dy = j.y / mv; if (Math.abs(j.x) > .25) m.face = Math.sign(j.x); } else if (m.dash <= 0) { m.face = bs; m.dx = m.face; m.dy = 0; }
  const wantDash = held2(bt.dash) || keys.Space || keys.KeyZ, wantBlast = held2(bt.blast) || keys.KeyX || keys.KeyJ;
  m.dashCD -= dt; m.shotCD -= dt; m.inv -= dt; m.aim -= dt;
  if (wantDash && m.dashCD <= 0) { m.dash = .32; m.dashCD = .65; m.hitDash = false; sfx('dash'); }
  if (m.dash > 0) { m.dash -= dt; if (Math.abs(m.dx) > .2) m.face = Math.sign(m.dx); m.x += m.dx * 430 * dt; m.y += m.dy * 430 * dt; if (Math.random() < .8) SPC.parts.push({ x: m.x - m.dx * 10, y: m.y + rnd(-6, 6), vx: -m.dx * 60, vy: 0, life: .3, col: '#fff8a0' }); }
  else { m.x += m.vx * dt; m.y += m.vy * dt; }
  if (wantBlast && m.shotCD <= 0 && m.dash <= 0 && SPC.fury > 6) { m.shotCD = .22; m.aim = .26; m.face = bs; SPC.fury -= 3; SPC.shots.push({ x: m.x + bs * 22, y: m.y - 4, vx: bs * 380, vy: 0, life: 1.4 }); sfx('shot'); }
  updTrail(dt);
  m.x = clamp(m.x, 14 + SAFE_L, W - 20); m.y = clamp(m.y, 16, H - 16);
  // a Fúria vai acabando (como os anéis nos jogos clássicos): pegue estrelas!
  SPC.fury -= 1.7 * dt;
  SPC.starT -= dt; if (SPC.starT <= 0) { SPC.starT = rnd(.5, 1.1); SPC.items.push({ x: W + 10, y: rnd(20, H - 20), vx: -rnd(70, 120), vy: 0 }); }
  for (const it of SPC.items) { it.x += it.vx * dt; it.y += it.vy * dt; it.vy *= .98; if (Math.hypot(it.x - m.x, it.y - m.y) < 40) { it.x += (m.x - it.x) * dt * 4; it.y += (m.y - it.y) * dt * 4; } if (Math.hypot(it.x - m.x, it.y - m.y) < 12) { it.got = 1; SPC.fury = Math.min(100, SPC.fury + 7); SPC.stars++; sfx('coin'); } }
  SPC.items = SPC.items.filter(it => !it.got && it.x > -20);
  if (SPC.fury <= 0) { SPC.fury = 0; SPC.fail = true; sfx('boom'); spBurst(m.x, m.y, '#ffe040', 40, 200); return; }
  // chefes
  if (!SPC.boss && SPC.next > 0) { SPC.next -= dt; if (SPC.next <= 0) spBoss(SPC.bi++); }
  const b = SPC.boss;
  if (b) {
    b.t += dt; b.fl -= dt; b.stT -= dt;
    const homeX = W - 70 - (b.i === 2 ? 30 : 0);
    if (b.st === 'enter') { b.x += (homeX - b.x) * dt * 2; if (b.stT <= 0) { b.st = 'idle'; b.stT = 1; } }
    else {
      if (b.st !== 'charge') { b.x += (homeX - b.x) * dt * 2; b.y += ((H / 2 + Math.sin(b.t * (b.i === 1 ? 1.3 : .9)) * 60) - b.y) * dt * 2; }
      else { b.x += b.cvx * dt; b.y += b.cvy * dt; if (b.stT <= 0) { b.st = 'idle'; b.stT = .8; } }
      if (b.laser) { b.laser.t -= dt; b.laser.a += b.laser.va * dt; if (b.laser.t <= 0) b.laser = null; else if (b.laser.t < b.laser.fire) { const a = b.laser.a, dx = m.x - b.x, dy = m.y - b.y, along = dx * Math.cos(a) + dy * Math.sin(a), perp = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (along > 0 && perp < 9) spHurt(); } }
      if (b.stT <= 0 && b.st !== 'charge') spBossAttack(b);
    }
    if (Math.abs(m.x - b.x) < b.w / 2 + 6 && Math.abs(m.y - b.y) < b.h / 2 + 6) { if (m.dash > 0 && !m.hitDash) { m.hitDash = true; spHitBoss(16, m.x + 8, m.y); m.dash = 0; m.vx = -m.dx * 260; m.vy = -m.dy * 260; m.inv = Math.max(m.inv, .35); } else if (m.dash <= 0) spHurt(); }
  }
  for (const s of SPC.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (SPC.boss && Math.abs(s.x - SPC.boss.x) < SPC.boss.w / 2 && Math.abs(s.y - SPC.boss.y) < SPC.boss.h / 2) { s.life = 0; spHitBoss(5, s.x, s.y); } }
  for (const s of SPC.eshots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.home) { const a = Math.atan2(m.y - s.y, m.x - s.x), v = Math.hypot(s.vx, s.vy); s.vx += (Math.cos(a) * v - s.vx) * dt * 1.5; s.vy += (Math.sin(a) * v - s.vy) * dt * 1.5; } if (Math.hypot(s.x - m.x, s.y - m.y) < s.r + 6) { if (m.dash > 0) { s.life = 0; spBurst(s.x, s.y, '#fff', 4); } else { s.life = 0; spHurt(); } } }
  SPC.shots = SPC.shots.filter(s => s.life > 0 && s.x < W + 20 && s.x > -20); SPC.eshots = SPC.eshots.filter(s => s.life > 0 && s.x > -20 && s.x < W + 20 && s.y > -20 && s.y < H + 20);
  for (const p of SPC.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } SPC.parts = SPC.parts.filter(p => p.life > 0);
}
function updTrail(dt) { const m = SPC.me; SPC.trT -= dt; if (SPC.trT <= 0 && (m.dash > 0 || SPC.intro > 0)) { SPC.trT = .03; SPC.trail.push({ x: m.x, y: m.y, life: .2, im: spFrame(m, SPC.t), f: m.face }); } for (const q of SPC.trail) q.life -= dt; SPC.trail = SPC.trail.filter(q => q.life > 0); }
// quadro certo pra cada ação: investida, tiro, planar, subir, descer ou parado
function spFrame(m, t) { const S_ = SPR.boySuper, f = Math.floor(t * 10) % 2; return m.dash > 0 || SPC.intro > .4 ? S_.dash[f] : m.aim > 0 ? S_.shoot[m.aim > .14 ? 0 : 1] : Math.abs(m.vx) > 45 ? S_.glide[f] : m.vy < -50 ? S_.up[f] : m.vy > 50 ? S_.fall : S_.hover[f]; }
function held2(c) { return touches.some(p => Math.hypot(p.x - c.x, p.y - c.y) < c.r * 1.35); }
function spBossAttack(b) {
  const m = SPC.me, shoot = (a, v, r = 4, col = b.d.col, home = false) => SPC.eshots.push({ x: b.x - b.w * .3, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, col, life: 5, home }), aim = Math.atan2(m.y - b.y, m.x - b.x + b.w * .3);
  b.n++; const rage = b.hp < b.mhp / 2 ? 1.35 : 1;
  if (b.i === 0) { // garra: espalha tiros e avança
    const k = b.n % 3;
    if (k === 0) { for (let i = -2; i <= 2; i++) shoot(aim + i * .22, 150 * rage); b.stT = 1.2; sfx('shot'); }
    else if (k === 1) { b.st = 'charge'; const a = Math.atan2(m.y - b.y, m.x - b.x); b.cvx = Math.cos(a) * 320; b.cvy = Math.sin(a) * 320; b.stT = .9; sfx('charge'); }
    else { for (let i = 0; i < 3; i++) setTimeout(() => SPC && SPC.boss === b && shoot(Math.atan2(SPC.me.y - b.y, SPC.me.x - b.x), 200), i * 180); b.stT = 1.1; }
  } else if (b.i === 1) { // cruzador: paredes de tiros com um buraco + minas que perseguem
    const k = b.n % 3;
    if (k === 0 || k === 2) { const gap = Math.floor(rnd(1, 6)); for (let i = 0; i < 8; i++) if (i !== gap && i !== gap + 1) SPC.eshots.push({ x: W + 10, y: 14 + i * (H - 28) / 7, vx: -150 * rage, vy: 0, r: 5, col: b.d.col, life: 6 }); b.stT = 1.4; sfx('shot'); }
    else { for (let i = 0; i < 3; i++) shoot(3.14 + (i - 1) * .7, 90, 5, '#ff40c0', true); b.stT = 1.6; }
  } else { // titã: laser que varre, anel de tiros, chuva de asteroides
    const k = b.n % 4;
    if (k === 0 || k === 2) { b.laser = { a: Math.atan2(m.y - b.y, m.x - b.x) - .5, va: .5 * rage, t: 2.4, fire: 1.6 }; b.stT = 2.6; sfx('charge'); }
    else if (k === 1) { const n = 14; for (let i = 0; i < n; i++) shoot(i / n * 6.283 + b.t, 120 * rage, 4, '#ff3040'); b.stT = 1.2; sfx('power'); }
    else { for (let i = 0; i < 6; i++) SPC.eshots.push({ x: rnd(40, W - 40), y: -10 - i * 30, vx: -30, vy: 130 * rage, r: 7, col: '#b08a68', life: 6, rock: true }); b.stT = 1.5; }
  }
}
function drawSpace() {
  const sh = SPC && SPC.shake > 0 ? rnd(-3, 3) : 0, t = SPC ? SPC.t : gt;
  bands(bx, ['#02020c', '#060418', '#0e0828', '#1a0c3a', '#24104a'], W, H);
  drawNeb(bx, '#8038b8', t * 14);
  drawPlanet(bx, ((W * .3 - t * 3) % (W + 120) + W + 120) % (W + 120) - 60, 170, 46, '#2a70d8', '#16409a');
  for (const [n, sp, c, len] of [[60, 40, '#6070a0', 1], [40, 120, '#c0c8ff', 3], [18, 320, '#ffffff', 10]]) for (let i = 0; i < n; i++) { const x = ((hash(i * 7 + sp) * 2000 - t * sp) % W + W) % W, y = Math.floor(hash(i * 13 + sp) * H); bx.fillStyle = c; bx.fillRect(Math.floor(x), y, len, 1); }
  if (!SPC) return;
  bx.save(); bx.translate(Math.round(sh), 0);
  for (const it of SPC.items) { const f = Math.floor(t * 8 + it.y) % 2; bx.drawImage(SPR.frag, Math.round(it.x - 6), Math.round(it.y - 6)); if (f) R(bx, '#ffffff', Math.round(it.x), Math.round(it.y - 8), 1, 2); }
  const b = SPC.boss;
  if (b) {
    if (b.laser) { const L_ = b.laser, on = L_.t < L_.fire; bx.strokeStyle = on ? '#ffffff' : 'rgba(255,60,80,.6)'; bx.lineWidth = on ? 9 : 1; bx.beginPath(); bx.moveTo(b.x, b.y); bx.lineTo(b.x + Math.cos(L_.a) * 600, b.y + Math.sin(L_.a) * 600); bx.stroke(); if (on) { bx.strokeStyle = '#ff3050'; bx.lineWidth = 4; bx.stroke(); } }
    const img = b.d.img(), w = img.width * b.d.sc, h = img.height * b.d.sc; bx.imageSmoothingEnabled = false;
    bx.save(); bx.translate(Math.round(b.x + w / 2), Math.round(b.y - h / 2 + Math.sin(b.t * 3) * 2)); bx.scale(-1, 1); bx.drawImage(img, 0, 0, w, h); bx.restore();
    if (b.fl > 0) { bx.globalAlpha = .5; bx.fillStyle = '#fff'; bx.fillRect(b.x - w / 2, b.y - h / 2, w, h); bx.globalAlpha = 1; }
  }
  for (const s of SPC.eshots) { R(bx, OUT, Math.round(s.x - s.r - 1), Math.round(s.y - s.r - 1), s.r * 2 + 2, s.r * 2 + 2); R(bx, s.col, Math.round(s.x - s.r), Math.round(s.y - s.r), s.r * 2, s.r * 2); R(bx, s.rock ? '#806048' : '#ffffff', Math.round(s.x - s.r / 2), Math.round(s.y - s.r / 2), Math.max(1, s.r / 2), Math.max(1, s.r / 2)); }
  for (const s of SPC.shots) novaShot(bx, s.x, s.y, s.vx < 0, t);
  const m = SPC.me;
  if (!SPC.fail && !(m.inv > 0 && Math.floor(t * 20) % 2)) {
    for (const q of SPC.trail) { bx.globalAlpha = q.life * 2.2; drawSpr(bx, q.im, q.x - 20, q.y - 30, q.f < 0); } bx.globalAlpha = 1;
    bx.save(); bx.translate(Math.round(m.x), Math.round(m.y)); bx.rotate(m.dash > 0 ? Math.atan2(m.dy, Math.abs(m.dx)) * m.face : clamp(m.vy / SPACE_V, -1, 1) * .3 * m.face * (Math.abs(m.vx) > 45 ? 1 : 0));
    bx.globalAlpha = .75; bx.drawImage(AURA[Math.floor(t * 12) % 3], -32, -44); bx.globalAlpha = 1; drawSpr(bx, spFrame(m, t), -20, -30, m.face < 0); bx.restore();
    if (Math.random() < .7) SPC.parts.push({ x: m.x - m.face * 14, y: m.y + rnd(-4, 8), vx: -m.face * 120, vy: rnd(-10, 10), life: .25, col: Math.random() < .5 ? '#ffe040' : '#ffffff' });
  }
  for (const p of SPC.parts) { bx.fillStyle = p.col; bx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
  bx.restore();
  if (SPC.flash > 0) { bx.fillStyle = `rgba(255,255,230,${clamp(SPC.flash, 0, 1)})`; bx.fillRect(0, 0, W, H); }
  if (SPC.win > 1.5) { bx.fillStyle = `rgba(255,255,255,${clamp((SPC.win - 1.5) / 1.5, 0, 1)})`; bx.fillRect(0, 0, W, H); }
}
function spaceUi() {
  if (!SPC) return;
  const l = SAFE_L + 6, r = W - SAFE_R - 6, low = SPC.fury < 25;
  drawSprUi(SPR.boySuper.face, l, 2, .75);
  txt('FÚRIA', l + 24, 10, 8, low && Math.floor(SPC.t * 6) % 2 ? '#ff4060' : '#ffe040');
  bar(l + 70, 6, 110, 7, SPC.fury / 100, low ? '#ff4060' : (Math.floor(SPC.t * 10) % 2 ? '#fff060' : '#ffb020'));
  txt('✦ ' + SPC.stars, l + 24, 24, 8, '#ffffff');
  if (btn(r - 22, 3, 22, 16, 'II', '#404860')) PAUSED = true;
  const b = SPC.boss; if (b && b.st !== 'enter') { txt(b.d.name, W / 2, 34, 8, b.d.col, 'center'); bar(W / 2 - 90, 40, 180, 5, b.hp / b.mhp, b.d.col); }
  if (SPC.banner && !SPC.fail) txt(SPC.banner.s, W / 2, 90, 16, SPC.banner.c, 'center');
  if (SPC.t < 6 && !SPC.fail) txt('JOYSTICK = VOAR · A = INVESTIDA · B = TIRO · PEGUE ✦', W / 2, 62, 8, '#ffffff', 'center');
  if (!SPC.fail && !SPC.win && !PAUSED) drawStick();
  const bt = spBtn(), pad = (c, label, on, col) => { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fillStyle = `rgba(${col},${on ? .5 : .22})`; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(${col},.75)`; ctx.stroke(); txt(label, c.x, c.y + 1, 8, '#fff', 'center'); };
  pad(bt.dash, 'A', held2(bt.dash), '255,230,60'); pad(bt.blast, 'B', held2(bt.blast), '255,120,120');
  if (SPC.fail) {
    ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(0, 0, W, H); txt('A SUPERNOVA SE APAGOU...', W / 2, 80, 16, '#ff6080', 'center'); txt('PEGUE ESTRELAS ✦ PARA MANTER A FÚRIA!', W / 2, 104, 8, '#ffffff', 'center');
    if (btn(W / 2 - 70, 130, 140, 26, 'TENTAR DE NOVO', '#20a050')) { const bi = Math.max(0, SPC.bi - 1); startSpace(); SPC.bi = bi; SPC.next = 1.5; SPC.banner = null; }
  }
  if (PAUSED) pauseUi(() => { SPC = null; go('map'); });
}
