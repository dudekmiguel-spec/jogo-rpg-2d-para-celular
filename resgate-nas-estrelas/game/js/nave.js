'use strict';
// ===== NAVE DO TÉO: 4 níveis. Cada melhoria muda o desenho, o tamanho e a quantidade de tiros =====
// Desenhada peça por peça (0 armação, 1 casco, 2 motor, 3 asas, 4 cabine, 5 acabamento), então dá pra ver ela sendo montada.
const NAVES = [
  { nome: 'SUCATA I', c: '#f0e6d0', c2: '#e84038', c3: '#3f9ad0', luz: '#ffd040', len: 34, alt: 12, hp: 0, custo: 0 },
  { nome: 'COMETA II', c: '#e4ecfa', c2: '#2f7ce8', c3: '#ff9a20', luz: '#60f0ff', len: 39, alt: 13, hp: 1, custo: 300 },
  { nome: 'FALCÃO III', c: '#fff4e0', c2: '#e02850', c3: '#ffc020', luz: '#ffe860', len: 45, alt: 14, hp: 2, custo: 700 },
  { nome: 'ESTRELA IV', c: '#d8d0ff', c2: '#6a35e0', c3: '#ffcc30', luz: '#ff70e0', len: 51, alt: 15, hp: 3, custo: 1200 },
];
const NW = 128, NH = 84, NCX = 60, NCY = 46; // quadro da nave em escala 1 e o centro do casco
const NAVEQ = new Map();
const nivelNave = () => clamp(S.nave || 0, 0, NAVES.length - 1);
// o = { p: peças prontas (0..6), S: escala, who: tem piloto?, f: quadro da chama/luz }
function nave(lv, o = {}) {
  const p = o.p === undefined ? 6 : o.p, S_ = o.S || 1, who = o.who !== false, f = o.f || 0, key = [lv, p, S_, who, f].join(); if (NAVEQ.has(key)) return NAVEQ.get(key);
  const N = NAVES[lv], w = Math.round(NW * S_), h = Math.round(NH * S_), L_ = N.len, A = N.alt, C = tone3(N.c), C2 = tone3(N.c2), C3 = tone3(N.c3), F = tone3('#4a5270'), M = tone3('#8e9ab8'), flat = c => { const n = hexN(c); return [n, n, n, n]; }, no = { nl: 1, sh: 0, hl: 0 };
  const t = new Tela(w, h); t.sc(S_); t.mv(NCX, NCY); const hull = gB([[-L_, 1], [-L_ + 4, -A * .72], [-L_ * .45, -A], [L_ * .3, -A * .92], [L_ * .72, -A * .55], [L_, A * .12], [L_ * .74, A * .72], [L_ * .2, A * 1.02], [-L_ * .5, A], [-L_ + 3, A * .66]]);
  const cx = L_ * .22, cy = -A * .82, rx = 15 + lv, ry = 15.5 + lv * .6; // cabine
  if (p >= 3) { // asa e leme de trás
    t.f(gB([[-L_ * .55, -A * .6], [-L_ * .98, -A - 11 - lv * 2], [-L_ * .72, -A - 12 - lv * 2.5], [-L_ * .1, -A * .7]]), tone3(drk(N.c2, .5))); if (lv > 1) t.f(gP([[-L_ * .3, A * .3], [-L_ * .62, A + 11], [-L_ * .3, A + 10], [L_ * .1, A * .4]]), tone3(drk(N.c2, .9)));
  }
  if (p >= 2) { // motores
    for (const y of lv > 1 ? [-A * .42, A * .42] : [0]) { const r = lv > 1 ? 5.6 : 7.4; t.f(gB([[-L_ + 8, y - r], [-L_ - 6, y - r * .82], [-L_ - 8, y], [-L_ - 6, y + r * .82], [-L_ + 8, y + r]]), F); t.f(gE(-L_ - 6.5, y, 2.1, r * .72), flat('#1c1830'), no); t.f(gE(-L_ - 6.5, y, 1.3, r * .5), flat(f % 2 ? '#ffb040' : '#ff7a20'), no); t.f(gR(-L_ + 1, y - r, 1.6, r * 2), M, { nl: 1, sh: 0 }); }
  }
  if (p < 1) { // só a armação: costelas e longarinas
    for (let x = -L_ + 5; x < L_ - 6; x += 8) t.f(gD(gI(hull, gR(x, -30, 2, 60)), gE(0, 0, 0, 0)), M, { sh: .5 }); for (const y of [-A * .72, 0, A * .72]) t.f(gI(hull, gR(-L_, y - .7, L_ * 2, 1.5)), F, { sh: .5 });
  } else {
    t.f(hull, C, { sh: 2.6, hl: 1 }); t.f(gI(hull, gR(-L_, A * .34, L_ * 2, A)), C2, { nl: 1, sh: 2, hl: 0 }); t.f(gI(hull, gR(-L_, A * .2, L_ * 2, 1.2)), C3, no);
    for (const x of [-L_ * .62, -L_ * .06, L_ * .5]) t.f(gI(hull, gR(x, -A, .6, A * 2.1)), [C[1], C[1], C[1], C[1]], no); for (const [x, y] of [[-.56, -.5], [-.56, .1], [-.12, -.72], [.56, -.36], [.56, .02]]) t.f(gE(L_ * x, A * y, .6, .6), [C[3], C[3], C[3], C[3]], no);
    // janela lateral: dá pra ver o quartinho dele lá dentro
    const jx = -L_ * .43, jy = -A * .28, jw = 7.4 + lv * 1.1, jh = 5.2 + lv * .3, jan = gE(jx, jy, jw, jh); t.f(gE(jx, jy, jw + 1.7, jh + 1.7), C3, { sh: .8 }); const I_ = (s, c) => t.f(gI(s, jan), flat(c), no);
    I_(jan, '#ffcf7a'); I_(gR(jx - jw, jy + jh * .35, jw * 2, 5), '#b06a38'); I_(gR(jx - jw * .8, jy, jw * .8, 2.6), '#4a90e0'); I_(gE(jx - jw * .66, jy - .3, 1.6, 1.1), '#ffffff'); I_(gR(jx + jw * .3, jy - jh * .8, 3.6, 3), '#e84868'); I_(gR(jx + jw * .3 + 1.2, jy - jh * .5, 1.2, 1.4), '#ffe860'); I_(gC(jx, jy - jh, .4, jx, jy - jh * .4, .4), '#6a3a20'); I_(gE(jx, jy - jh * .3, 1.2, .9), '#fffbe0');
  }
  if (p >= 4) { // cabine por dentro: parede, banco, painel aceso e o Téo com as mãos no manche
    const cav = gB([[cx - rx, cy + 3], [cx - rx * .8, cy - ry * .66], [cx, cy - ry], [cx + rx * .82, cy - ry * .6], [cx + rx * 1.12, cy + 3], [cx + rx, cy + 9], [cx - rx * .9, cy + 9]]); t.f(cav, tone3('#27356e'), { sh: 0, hl: 0 }); const I_ = (s, c, o_) => t.f(gI(s, cav), Array.isArray(c) ? c : flat(c), o_ || no);
    I_(gR(cx - rx, cy - 3, rx * 2.2, .8), '#3d509a'); for (let k = 0; k < 3; k++) I_(gR(cx - rx * .8 + k * 3, cy - 7, 1.6, 1.6), k % 2 ? '#ff6080' : '#60ff90'); I_(gB([[cx - rx * .74, cy - 6], [cx - rx * .5, cy - 7], [cx - rx * .38, cy + 9], [cx - rx * .84, cy + 9]]), tone3('#b04838'), { sh: 1 }); I_(gB([[cx - rx * .6, cy + 4], [cx + rx * .1, cy + 4.4], [cx + rx * .1, cy + 9], [cx - rx * .7, cy + 9]]), tone3('#b04838'));
    if (who) { const q = pose({ af: [62, 44], ab: [70, 40], lf: [88, 6, 0], lb: [84, 6, 0], lean: -4, air: 1, w: .4 }); t.push(); t.mv(cx - 4, cy + 14.5); t.sc(.6); desenhaGente(t, 'teo', q, S_ * .6); t.pop(); }
    I_(gP([[cx + rx * .42, cy + 9], [cx + rx * .5, cy + .6], [cx + rx * 1.1, cy - .6], [cx + rx * 1.1, cy + 9]]), tone3('#56618e'), { sh: 0 }); for (let k = 0; k < 4; k++) I_(gR(cx + rx * .56 + (k % 2) * 2.6, cy + 1.6 + (k >> 1) * 2.4, 1.5, 1.4), ['#ffe040', '#60f0ff', '#ff5070', '#80ff90'][(k + f) % 4]);
    t.f(gI(hull, gR(cx - rx - 3, cy + 7.6, rx * 2.4 + 4, 4)), C, { nl: 1, sh: 0, hl: 1 }); t.f(gB([[cx - rx - 2, cy + 4.4], [cx, cy + 6], [cx + rx * 1.2, cy + 4], [cx + rx * 1.14, cy + 7.6], [cx, cy + 9.4], [cx - rx - 1, cy + 8]]), C3, { sh: 1 });
  }
  if (p >= 3) { // asa da frente, canhões
    const wy = A * .5; t.f(gB([[L_ * .22, wy - 2], [-L_ * .5, wy - 1], [-L_ * .92 - lv * 2, wy + 13 + lv * 2.6], [-L_ * .56, wy + 14 + lv * 2.8], [L_ * .1, wy + 5]]), C2, { sh: 1.6 }); t.f(gC(-L_ * .3, wy + 3.4, .7, -L_ * .74, wy + 11 + lv * 2, .7), C3, no);
    const gun = (x, y, s = 1) => { t.f(gC(x - 7 * s, y, 2.2 * s, x + 3 * s, y, 2.2 * s), F, { sh: .8 }); t.f(gC(x + 3 * s, y, 1.3 * s, x + 9 * s, y, 1.3 * s), M, { sh: .5 }); t.f(gR(x + 8 * s, y - 1.8 * s, 2 * s, 3.6 * s), flat(N.luz), no); };
    gun(L_ * .18, wy + 5.6); if (lv > 0) gun(-L_ * .28, wy + 10 + lv * 1.6, .9); if (lv > 1) gun(-L_ * .5, -A - 8 - lv, .9); if (lv > 2) { gun(L_ * .5, -A * .92, .8); t.f(gP([[-L_ * .1, -A - 1], [-L_ * .5, -A - 17], [-L_ * .34, -A - 17], [L_ * .06, -A]]), C3); }
  }
  if (p >= 5) { // acabamento: bico, faixa, remendos (só na primeira), luzes
    t.f(gI(hull, gE(L_ * 1.02, A * .1, L_ * .26, A)), C2, { nl: 0, sh: 1.6 }); t.f(gC(L_ - 1, A * .12, .8, L_ + 5 + lv, A * .16, .5), M, { sh: 0 }); t.f(gE(L_ + 5.6 + lv, A * .16, 1.1, 1.1), flat(f % 2 ? '#ffffff' : N.luz), no);
    if (!lv) { t.f(gI(hull, gP([[-26, -10], [-16, -11.4], [-15, -8.6], [-25, -7]])), C3, { sh: .6 }); t.f(gP([[4, 1], [13, 0], [14, 6], [5, 7]]), tone3('#c8a878'), { sh: .8 }); for (const [x, y] of [[5.4, 2], [12, 1.4], [12.6, 5], [6, 6]]) t.f(gE(x, y, .6, .6), flat('#5a4630'), no); t.f(gC(-22, -13, .5, -25, -22, .4), M, no); t.f(gE(-25, -22.6, 1.2, 1.2), flat(f % 2 ? '#ff4060' : '#ffa0a8'), no); }
    else { const s = 3.6 + lv * .5, q = []; for (let i = 0; i < 10; i++) { const a = i * 36 * D2R, r = i % 2 ? s * .44 : s; q.push([L_ * .52 + Math.sin(a) * r, A * .58 - Math.cos(a) * r]); } t.f(gP(q), C3, { sh: .6 }); for (let k = 0; k < 2 + lv; k++) t.f(gE(-L_ * .7 + k * 6, A * .74, 1, 1), flat((k + f) % 2 ? N.luz : '#ffffff'), no); }
  }
  const c = t.img(), g = c.getContext('2d');
  if (p >= 5) { g.save(); g.scale(S_, S_); g.translate(NCX, NCY); const dom = () => { g.beginPath(); g.ellipse(cx + rx * .1, cy + 4, rx * 1.12, ry * 1.18, 0, Math.PI * 1.02, -.02); g.closePath(); }; g.fillStyle = 'rgba(150,225,255,.20)'; dom(); g.fill(); g.strokeStyle = '#e8fbff'; g.lineWidth = 1 / S_ * Math.max(1, Math.round(S_)); g.stroke(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(cx + rx * .1, cy + 4, rx * .92, ry * .98, 0, Math.PI * 1.16, Math.PI * 1.36); g.stroke(); g.restore(); }
  NAVEQ.set(key, c); return c;
}
// desenha a nave com o centro do casco em (x, y): chama, inclinação e luzes
function drawNave(g, x, y, k = 1, lv = nivelNave(), t = gt, ang = 0, who = true, fogo = 1) {
  const N = NAVES[lv], im = nave(lv, { f: Math.floor(t * 5) % 2, who }), q = Math.floor(t * 22) % 3; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(ang); g.scale(k, k);
  if (fogo) for (const fy of lv > 1 ? [-N.alt * .42, N.alt * .42] : [0]) { const l = (13 + lv * 4 + q * 4) * fogo, r = lv > 1 ? 4 : 5; for (const [c, s] of [[N.c2, 1], ['#ffb030', .74], ['#fff6c0', .42]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-N.len - 6, fy - r * s); g.lineTo(-N.len - 6 - l * s, fy); g.lineTo(-N.len - 6, fy + r * s); g.fill(); } }
  g.drawImage(im, -NCX, -NCY); g.restore();
}
// tiros por nível: [desvio y, velocidade y, força]
const TIROS = [[[-3, 0, .7], [3, 0, .7]], [[-6, 0, .8], [0, 0, .9], [6, 0, .8]], [[-9, -26, .7], [-4, 0, .9], [4, 0, .9], [9, 26, .7]], [[-13, -44, .7], [-7, -14, .8], [0, 0, 1.2], [7, 14, .8], [13, 44, .7]]];

// ===== MONTAGEM: ele dá a volta na nave, com uma ferramenta em cada canto, e cada peça aparece onde ele trabalha =====
const OBRA_S = 1.6; let OBRA = null;
function novaObra(lv) { // lista de trechos: anda, pula, trabalha
  const cx = W / 2 + 6, ch = 170, segs = [], N = NAVES[lv], l = N.len * OBRA_S; let x = cx - l - 60, y = ch;
  const anda = (nx, tr = 0) => { segs.push({ k: 'anda', x, y, nx, ny: y, tr, d: Math.max(.25, Math.abs(nx - x) / 120) }); x = nx; }, pula = (nx, ny, tr = 0) => { segs.push({ k: 'pula', x, y, nx, ny, tr, d: .5 }); x = nx; y = ny; }, faz = (a, face, peca, d = 1.15, ox = 0, oy = 0) => segs.push({ k: 'faz', x, y, nx: x, ny: y, a, face, peca, d, ox, oy });
  const topo = 118 - (N.alt - 12) * OBRA_S;
  anda(cx - l - 24); faz('parafusa', 1, 2, 1.2, 18, -20); // atrás: aperta o motor com a chave de fenda
  pula(cx - l * .42, topo); faz('martela', 1, 3, 1.2, 18, -18); // em cima: martela o leme
  pula(cx + l * .62, topo + 14); faz('parafusa', -1, 4, 1.2, -18, -22); // no bico, virado pra trás: monta a cabine
  pula(cx + l + 26, ch); faz('parafusa', -1, 5, 1.1, -18, -22); // na frente
  anda(cx + l * .3, 1); faz('solda', -1, 0, .9, -20, -14); anda(cx - l * .5, 1); faz('solda', 1, 0, .9, 20, -14); // passa por trás dela, soldando por baixo
  anda(cx - l - 34); faz('viva', 1, 6, 1.5);
  return { lv, t: 0, i: 0, st: 0, segs, cx, cy: ch - 34 - (N.alt - 12) * .8, p: 1, sp: [], fim: 0, de: lv ? lv - 1 : -1 };
}
function updObra(dt) {
  const o = OBRA; o.t += dt; o.st += dt; for (const q of o.sp) { q.life -= dt; q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } o.sp = o.sp.filter(q => q.life > 0);
  const s = o.segs[o.i]; if (!s) return true; const n = 14;
  if (s.k === 'faz' && s.a !== 'viva') { const bate = s.a === 'martela' ? 4 : s.a === 'solda' ? 14 : 6; if (Math.floor(o.st * bate) !== Math.floor((o.st - dt) * bate)) { if (s.a === 'solda') { if (Math.random() < .3) sfx('click'); } else sfx(s.a === 'martela' ? 'hit' : 'click'); for (let k = 0; k < (s.a === 'solda' ? 4 : 7); k++) o.sp.push({ x: s.x + s.ox, y: s.y + s.oy, vx: rnd(-90, 90), vy: rnd(-150, -20), life: rnd(.2, .5), c: ['#ffe040', '#ffffff', '#ff9020'][k % 3] }); } if (s.peca && o.st > s.d * .55 && o.p < s.peca) { o.p = s.peca; sfx('part'); o.brilho = .35; } }
  if (s.k === 'faz' && s.a === 'viva' && o.p < 6) { o.p = 6; o.brilho = .8; sfx('ssr'); for (let k = 0; k < 40; k++) o.sp.push({ x: o.cx + rnd(-80, 80), y: o.cy + rnd(-30, 20), vx: rnd(-120, 120), vy: rnd(-220, -40), life: rnd(.4, 1), c: ['#ffe040', '#ff60c0', '#60f0ff', '#80ff80'][k % 4] }); }
  if (o.brilho > 0) o.brilho -= dt; if (o.st >= s.d) { o.st = 0; o.i++; if (o.segs[o.i] && o.segs[o.i].k === 'pula') sfx('jump'); } return !o.segs[o.i];
}
function drawObra() {
  const o = OBRA, s = o.segs[Math.min(o.i, o.segs.length - 1)], k = clamp(o.st / s.d, 0, 1), x = s.x + (s.nx - s.x) * k, y = s.k === 'pula' ? s.y + (s.ny - s.y) * k - Math.sin(k * 3.1416) * 34 : s.y, face = s.k === 'faz' ? s.face : s.nx >= s.x ? 1 : -1;
  const im = s.k === 'anda' ? quadro('teo', 'g2', o.t * 29) : s.k === 'pula' ? (k < .5 ? quadro('teo', 'sobe', o.t * 12) : quadro('teo', 'cai', o.t * 12)) : quadro('teo', s.a, o.st * (s.a === 'viva' ? 26 : s.a === 'martela' ? 16 : 12));
  const gente_ = () => drawGente(bx, im, x, y, 1, face < 0), nv = nave(o.lv, { S: OBRA_S, p: o.p, who: false, f: Math.floor(o.t * 4) % 2 }); if (s.tr) gente_();
  bx.drawImage(nv, Math.round(o.cx - NCX * OBRA_S), Math.round(o.cy - NCY * OBRA_S)); if (o.brilho > 0) { bx.globalAlpha = clamp(o.brilho * 2, 0, .85); bx.drawImage(white(nv), Math.round(o.cx - NCX * OBRA_S), Math.round(o.cy - NCY * OBRA_S)); bx.globalAlpha = 1; }
  if (!s.tr) gente_(); for (const q of o.sp) R(bx, q.c, Math.round(q.x), Math.round(q.y), 2, 2);
}
