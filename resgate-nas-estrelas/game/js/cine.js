'use strict';
// ===== HISTÓRIA EM ANIMAÇÃO: abertura e finais sem caixa de texto. Tudo é desenhado pelo tempo t =====
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const INTRO_T = 21, GY = 176; // altura do chão na cena
let CINE = null; // cenário montado uma vez: rua da casa, com a casa do Téo grande
function cineSet() {
  if (CINE) return CINE; const T_ = themeTiles('rua'), p = new PX(92, 84); house(p, 4, 83, 80, 46, '#f8c070', '#c84050', 0); p.outline(THEMES.rua.edge); return CINE = { t: T_, bg: themeAssets('rua').bg, casa: up2(p).canvas() };
}
function cineBg(t, cam, dark = 0) {
  const c = cineSet(); bx.imageSmoothingEnabled = false; drawBg(c.bg, cam, 329, t, bx, 553); bx.save(); bx.translate(-Math.round(cam), 0);
  bx.drawImage(c.casa, 60, GY - c.casa.height + 2); bx.drawImage(c.t.props[1], 270, GY - c.t.props[1].height + 1); bx.drawImage(c.t.props[0], 30, GY - c.t.props[0].height + 1); bx.drawImage(c.t.props[0], 470, GY - c.t.props[0].height + 1); bx.drawImage(c.t.props[1], 560, GY - c.t.props[1].height + 1);
  for (let x = Math.floor(cam / 16) - 1; x < (cam + W) / 16 + 1; x++) for (let y = 0; y < 4; y++) bx.drawImage(c.t.get(1, y ? 1 : 0, x, y), x * 16, GY + y * 16 - 8);
  if (dark) { bx.fillStyle = `rgba(6,2,30,${dark})`; bx.fillRect(cam - 2, 0, W + 4, H); }
}
const who = (im, x, y = GY, fl = false, a = 0) => { if (a) { bx.save(); bx.translate(Math.round(x), Math.round(y - 24)); bx.rotate(a); if (fl) bx.scale(-1, 1); bx.drawImage(im, -im.width / 2, 24 - im.height + 2); bx.restore(); } else drawSpr(bx, im, x - im.width / 2, y - im.height + 2, fl); };
const walkOf = (set, t) => set.walk[Math.floor(t * 12) % 8], runOf = t => SPR.boy.run[Math.floor(t * 20) % 12], idleOf = (set, t) => set.idleA ? set.idleA[Math.floor(t * 3) % 2 * 2] : set.idle;
const heartsUp = (x, y, t, n = 3) => { for (let i = 0; i < n; i++) { const k = (t * .7 + i / n) % 1; bx.globalAlpha = 1 - k; bx.drawImage(SPR.heart, Math.round(x + Math.sin(k * 6 + i * 2) * 8), Math.round(y - k * 34), 9, 9); } bx.globalAlpha = 1; };
function beam(x, y, k, col = '120,255,160') { for (const [w, a] of [[1, .22], [.62, .28], [.3, .3]]) { bx.fillStyle = `rgba(${col},${a * k})`; bx.beginPath(); bx.moveTo(x - 14 * w, y); bx.lineTo(x + 14 * w, y); bx.lineTo(x + 74 * w, GY + 2); bx.lineTo(x - 74 * w, GY + 2); bx.fill(); } }
const ufo = (x, y, s = 1, a = 0) => { const im = HERO_UFO(); bx.save(); bx.translate(Math.round(x), Math.round(y)); bx.rotate(a); bx.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); bx.restore(); };
// balão de pensamento: f desenha dentro de um quadro de 84 x 46
function think(x, y, k, f) { if (k <= 0) return; const s = ease(k); for (const [dx, dy, r] of [[-30, 46, 3], [-36, 36, 5]]) { ell(bx, OUT, x + dx, y + dy, r + 1, r + 1); ell(bx, '#ffffff', x + dx, y + dy, r, r); } bx.save(); bx.translate(x, y); bx.scale(s, s); for (const [e, c] of [[1.5, OUT], [0, '#ffffff']]) for (const [a, b, rx, ry] of [[0, 0, 42, 24], [-28, 6, 24, 18], [28, 6, 24, 18], [-14, -12, 24, 16], [18, -10, 24, 16]]) ell(bx, c, a, b, rx + e, ry + e); f(); bx.restore(); }

// toca um som uma vez quando a cena passa daquele instante
function at(t, dt, s, f) { if (t >= s && t - dt < s) f(); }
function introScene(t, dt) {
  const cam = t < 13 ? 60 + ease(seg(t, 5, 8)) * 60 : 120 - ease(seg(t, 13, 14.5)) * 90, sh = t > 5.2 && t < 13 ? rnd(-1.5, 1.5) * (t < 12 ? 1 : 2) : 0, ux = 330, uy = t < 11.6 ? -70 + ease(seg(t, 5, 7.6)) * 134 + Math.sin(t * 2) * 3 : 64 - ease(seg(t, 11.9, 13)) * 160;
  at(t, dt, 5, () => sfx('charge')); at(t, dt, 7.8, () => sfx('power')); at(t, dt, 12, () => sfx('dash')); at(t, dt, 9.6, () => sfx('jump')); at(t, dt, 10.6, () => sfx('hurt')); at(t, dt, 16.4, () => sfx('gem')); at(t, dt, 19, () => sfx('win'));
  cineBg(t, cam + sh, seg(t, 4.6, 6) * .42);
  const on = t > 7.8 && t < 12 ? 1 : 0; if (on) beam(ux, uy + 30, .7 + Math.sin(t * 20) * .3);
  // a família brincando na calçada
  const lift = ease(seg(t, 8.3, 11.6)), lx = 352, mx = 308;
  if (t < 12) { const spin = lift * 5; if (lift < .98) { who(t > 5.4 && t < 8.3 ? SPR.lia.idle : t < 5 ? walkOf(SPR.lia, t) : SPR.lia.idle, t < 5 ? lx + Math.sin(t * 1.6) * 34 : lx + (ux - lx) * lift, GY - lift * 92, t < 5 ? Math.cos(t * 1.6) < 0 : true, lift ? -spin : 0); who(idleOf(SPR.momSet, t), mx + (ux - mx) * lift, GY - lift * 86, false, lift ? spin * .8 : 0); } }
  if (t < 5) { heartsUp(330, GY - 54, t); }
  if (t > 5.4 && t < 7.4) for (const x of [mx, lx]) txt('!', x, GY - 62 - Math.abs(Math.sin(t * 9)) * 4, 16, '#ffe040', 'center', bx);
  // Téo: chega correndo, pula pra alcançar e cai
  let x = 250, y = GY, im = idleOf(SPR.boy, t), fl = false;
  if (t > 5.4 && t < 8.6) im = SPR.boy.lookUp; else if (t >= 8.6 && t < 9.6) { x = 250 - 40 * (1 - seg(t, 8.6, 9)) + seg(t, 9, 9.6) * 50; im = runOf(t); }
  else if (t >= 9.6 && t < 10.6) { const k = t - 9.6; x = 300 + k * 24; y = GY - Math.sin(k * 3.1416) * 50; im = k < .5 ? SPR.boy.up?.[0] || SPR.boy.jump : SPR.boy.fall; }
  else if (t >= 10.6 && t < 13.2) { x = 324; im = SPR.boy.hurt; y = GY; } else if (t >= 13.2) { x = 324; im = SPR.boy.lookUp; }
  if (t > 14 && t < 15.6) { x = 324 - (t - 14) * 94; im = runOf(t); fl = true; } else if (t >= 15.6) { x = 174; fl = false; im = t > 18.6 ? (Math.floor(t * 5) % 2 ? SPR.boy.win : SPR.boy.idle) : t > 16 ? SPR.boy.lookUp : idleOf(SPR.boy, t); }
  who(im, x, y, fl, t >= 10.6 && t < 12.6 ? 1.35 * (1 - ease(seg(t, 12.1, 12.6))) : 0);
  if (t > 5 && t < 13.2) ufo(ux + seg(t, 12, 13) * 260, uy, 1 - seg(t, 12.2, 13) * .7, Math.sin(t * 1.4) * .04 - seg(t, 12, 13) * .4);
  if (t > 13 && t < 13.7) { const k = (t - 13) * 1.45; for (let q = 0; q < 8; q++) { const a = q * .785; R(bx, '#ffffff', 540 + Math.cos(a) * k * 14, 20 + Math.sin(a) * k * 14, 2, 2); } }
  // ideia: peças + martelo = foguete
  if (t > 16.3) think(x + 62, GY - 104, seg(t, 16.3, 16.8), () => { const k = seg(t, 17, 18.4), s = SHIPS.teo[0](); bx.save(); bx.beginPath(); bx.rect(-30, -22, 60 * k, 44); bx.clip(); bx.drawImage(s, -29, -17, 58, 34); bx.restore(); bx.globalAlpha = .3; bx.drawImage(s, -29, -17, 58, 34); bx.globalAlpha = 1; for (let i = 0; i < 5; i++) { const q = clamp(k * 5 - i, 0, 1); if (q < 1) bx.drawImage(SPR.part, -36 + i * 15 + (1 - q) * 0, -20 - (1 - q) * 6 + q * 18, 11, 11); } });
  bx.restore();
  if (t > 11.9 && t < 12.3) { bx.fillStyle = `rgba(220,255,230,${1 - (t - 11.9) / .4})`; bx.fillRect(0, 0, W, H); }
}
function endScene(id, t, dt) {
  const cam = 100, both = id === 'troca' || id === 'supernova', set = id === 'mae' ? SPR.momSet : SPR.lia, k = ease(seg(t, 0, 2.6)), night = both ? 0 : .4; cineBg(t, cam, night);
  const tx = 330, down = both ? ease(seg(t, .2, 2.4)) : 1; at(t, dt, 3, () => sfx(both ? 'win' : 'check'));
  if (id === 'troca') { const uy = 36 + Math.sin(t * 2) * 3 - ease(seg(t, 4.2, 6)) * 130, ux = tx + ease(seg(t, 4.4, 6.4)) * 200; if (t < 3) beam(tx, uy + 30, 1 - seg(t, 2.4, 3)); ufo(ux, uy, 1, Math.sin(t * 6) * .06); if (t > 2.6) heartsUp(ux, uy - 20, t, 4); if (t > 3) { bx.save(); bx.translate(ux, uy + 44); bx.rotate(t * 3); bx.drawImage(SPR.gold, -8, -8, 16, 16); bx.restore(); } }
  if (id === 'supernova') { const y = GY - (1 - down) * 170; for (let i = 0; i < 6; i++) { const q = (t * .8 + i / 6) % 1, fx = cam + 40 + hash(i + Math.floor(t * .8 + i / 6) * 7) * (W - 80), fy = 24 + hash(i * 3 + Math.floor(t * .8 + i / 6)) * 60; if (t > 2) for (let n = 0; n < 14; n++) { const a = n * .449; R(bx, ['#ffe040', '#ff60c0', '#60f0ff', '#80ff80'][(i + n) % 4], fx + Math.cos(a) * q * 34, fy + Math.sin(a) * q * 34 + q * q * 12, q < .7 ? 3 : 2, q < .7 ? 3 : 2); } } if (down < 1) { bx.globalAlpha = .7; bx.drawImage(AURA[Math.floor(t * 12) % 3], tx - 48, y - 92, 96, 108); bx.globalAlpha = 1; } }
  if (both) { // os três juntos: descem, se abraçam e pulam
    const jump = i => t > 3 ? Math.abs(Math.sin(t * 5 + i)) * 12 : 0, y = GY - (1 - down) * (id === 'troca' ? 110 : 160), sup = id === 'supernova' && t < 3; who(idleOf(SPR.momSet, t), tx - 34, y - jump(1), false); who(idleOf(SPR.lia, t), tx + 34, y - jump(2), true); who(down < 1 && sup ? SPR.boySuper.hover[Math.floor(t * 8) % 2] : t > 3 ? (Math.floor(t * 5) % 2 ? SPR.boy.win : SPR.boy.idle) : sup ? SPR.boySuper.idle : SPR.boy.idle, tx, y - jump(0)); if (t > 2.6) heartsUp(tx, GY - 56, t, 5);
  } else { // só uma voltou: andam até a casa, olham pro céu e pensam em quem ficou
    const x = 470 - k * 190, stop = t > 2.6; who(stop ? (t > 3.4 ? SPR.boy.lookUp : idleOf(SPR.boy, t)) : walkOf(SPR.boy, t), x, GY, !stop || t < 3.4); who(stop ? idleOf(set, t) : walkOf(set, t), x + 40, GY, true); if (stop && t < 4) heartsUp(x + 20, GY - 52, t, 2);
    const sx = cam + W - 70, sy = 34, tw = Math.floor(t * 4) % 3; ell(bx, 'rgba(160,255,200,.25)', sx, sy, 8 + tw * 2, 8 + tw * 2); R(bx, '#ffffff', sx - 1, sy - 6 - tw, 2, 12 + tw * 2); R(bx, '#ffffff', sx - 6 - tw, sy - 1, 12 + tw * 2, 2);
    if (t > 4) think(x + 52, GY - 102, seg(t, 4, 4.5), () => { const o = id === 'mae' ? SPR.lia : SPR.momSet; bx.save(); bx.beginPath(); bx.ellipse(0, -2, 38, 22, 0, 0, 7); bx.clip(); const im = idleOf(o, t); bx.drawImage(im, -20, -24); bx.restore(); if (t > 5.4) bx.drawImage(SHIPS.teo[0](), -64 + seg(t, 5.4, 7) * 40, 2, 27, 16); if (Math.floor(t * 2) % 2) bx.drawImage(SPR.heart, 18, -12, 9, 9); });
  }
  bx.restore();
}
