'use strict';
// ===== FASES: cada uma é uma sequência de trechos com relevo (morros, cavernas, montanhas, loops, rampas de salto...) =====
// # chão  - = plataformas  ^ espinho/lava  u v = 45 graus  h i j k = rampa suave  s z f d = inimigos (anda, espinho, pula, voa)
// o moeda  * gema  U poder  Q caixa  S mola  T impulso  O loop  C checkpoint  E chegada  N cantor  X fragmento  m n plataforma móvel  I placa da arrancada
const LH = 48;
function levelKit(nd, ni) {
  const b = { c: [], bk: [], g: 30, puts: [], up: [] }, X = () => b.c.length;
  const col = (g, top, bk) => { const a = Array(LH).fill('.'); for (let y = g; y < LH; y++) a[y] = '#'; if (top) a[g - 1] = top; b.c.push(a); b.bk.push(bk || null); };
  const put = (x, y, s) => { [...s].forEach((c, i) => c !== '.' && b.puts.push([x + i, y, c])); }, at = (x, dy, s) => put(x, b.g - dy, s);
  const K = {
    b, X, at, put,
    flat(n) { for (let i = 0; i < n; i++) col(b.g); return K; },
    up(n, st) { for (let i = 0; i < n; i++) { if (st) col(b.g, 'u'); else { col(b.g, 'h'); col(b.g, 'i'); } b.g--; } return K; },
    down(n, st) { for (let i = 0; i < n; i++) { b.g++; if (st) col(b.g, 'v'); else { col(b.g, 'j'); col(b.g, 'k'); } } return K; },
    hole(n) { for (let i = 0; i < n; i++) col(LH); return K; },
    spikes(n) { for (let i = 0; i < n; i++) col(b.g + 3, '^'); return K; },
    arc(x, dy, n, h = 2) { for (let i = 0; i < n; i++) at(x + i, dy + Math.round(Math.sin((i + .5) / n * 3.14) * h), 'o'); return K; },
    // ---- trechos ----
    run(n, foes = '') { const x = X(); K.flat(n); [...foes].forEach((c, i) => { const q = x + Math.round((i + 1) * n / (foes.length + 1)); at(q, c === 'd' ? 6 : 1, c); }); K.arc(x + (n >> 1) - 3, 2, 5, 1); return K; },
    hills(foes = 's') { const x = X(); K.up(3).flat(5); at(x + 7, 1, foes[0] || '.'); K.arc(x + 6, 3, 5, 1); K.down(3).flat(3).up(2, 1).flat(4); at(X() - 2, 2, 'o'); at(X() - 3, 2, 'o'); K.down(2, 1).flat(3); return K; },
    // loop: só completa com velocidade. s = placa ensinando a arrancada, t = placa de impulso
    loop(n = 1, o = '') { const x = X(); K.flat(o.includes('l') ? 18 : 11); if (o.includes('s')) at(x + 3, 1, 'I'); if (o.includes('t')) at(x + 4, 1, 'T'); for (let i = 0; i < n; i++) { at(X(), 1, 'O'); K.flat(i < n - 1 ? 15 : 10); } return K; },
    // ladeirão: desce ganhando velocidade até embaixo
    slide(n = 7) { const x = X(); K.flat(3); for (let i = 0; i < n; i++) at(x + 4 + i, 1 - i + 2, i % 2 ? 'o' : '.'); K.down(2).down(n - 2, 1).down(1).flat(4); return K; },
    // montanha: mola no pé do paredão, platô e descida longa
    mount(h = 9, foes = 's') { const x = X(); K.flat(7); at(x + 5, 1, 'S'); for (let k = 3; k < h; k += 2) at(x + 5, k + 1, 'o'); b.g -= h; const p = X(); K.flat(11); at(p + 5, 1, foes[0] || 's'); at(p + 8, 4, 'U'); at(p + 1, 2, 'oo'); K.down(3).down(h - 4, 1).down(1).flat(3); return K; },
    // caverna: a laje de cima continua reta; quem cai desce pro túnel, com outros prêmios e inimigos
    cave(n = 22, top = 's', low = 'zs') {
      const g = b.g, d = 8, x = X(), T_ = 2, tot = n + d * 2; for (let i = 0; i < tot; i++) { const s = i < d ? g + i + 1 : i >= tot - d ? g + tot - i : g + d, r = i < d ? 'v' : i >= tot - d ? 'u' : null, led = i >= 5 && i < tot - 5; col(s, r, led ? [g + T_, s] : null); if (led) for (let y = g; y < g + T_; y++) b.c[x + i][y] = '#'; }
      const m = x + d; [...low].forEach((c, i) => put(m + Math.round((i + 1) * n / (low.length + 1)), g + d - 1 - (c === 'd' ? 3 : 0), c)); for (let i = 0; i < n - 4; i += 3) b.up.push([m + 2 + i, g + d - 2 - (i % 2)]); put(m + (n >> 1), g + d - 1, 'Q'); put(m + (n >> 1) + 4, g + d - 3, '*'); [...top].forEach((c, i) => put(m + Math.round((i + 1) * n / (top.length + 1)), g - (c === 'd' ? 6 : 1), c)); for (let i = 0; i < 4; i++) put(m + 3 + i * 2, g - 2, 'o'); return K;
    },
    // rampa de salto: correndo, o Téo decola na ponta
    jump(w = 8, o = '') { const x = X(); K.flat(4).up(2).up(3, 1); const g = b.g, p = X(); if (o.includes('^')) { b.g += 5; K.spikes(w); } else { b.g += 7; K.hole(w); } for (let i = 0; i < w + 4; i++) b.up.push([p + 1 + i, g - 3 - Math.round(Math.sin((i + 1) / (w + 5) * 3.14) * 4)]); b.g = g + 3; K.flat(5).down(2).flat(2); return K; },
    half(foes = 'f') { const x = X(); K.flat(3).down(5, 1).flat(6); at(x + 11, 1, foes); K.arc(x + 8, 2, 6, 1); K.up(5, 1).flat(3); return K; },
    // caminho alto: mola e ilhas em cima, inimigos embaixo
    high(k = 3, foes = 's', low = 's') { const x = X(); K.flat(6 + k * 11); at(x + 3, 1, 'S'); for (let i = 0; i < k; i++) { const q = x + 6 + i * 11, h = 7 + i % 2 * 2; at(q, h, '='.repeat(8)); for (let j = 0; j < 4; j++) b.up.push([q + 1 + j * 2, b.g - h - 2]); if (foes[i]) at(q + 5, h + 1, foes[i]); if (low[i]) at(q + 4, 1, low[i]); if (i === k - 1) at(q + 6, h + 4, 'U'); } return K; },
    decks(foes = 'd') { const x = X(); K.flat(3).spikes(16); at(x + 4, 1, '----'); at(x + 10, 4, '----'); at(x + 15, 1, '----'); at(x + 11, 7, 'oo'); at(x + 5, 3, 'oo'); at(x + 16, 3, 'oo'); at(x + 9, 9, foes); K.flat(3); return K; },
    // plataformas que se mexem em cima do buraco
    ride(v) { const x = X(); K.flat(2).hole(17); at(x + 4, 1, v ? 'n' : 'm'); at(x + 11, 2, v ? 'm' : 'n'); K.arc(x + 6, 5, 8, 2); K.flat(3); return K; },
    pillars() { const x = X(); K.flat(2); for (const h of [2, 4, 3]) { K.spikes(3); b.g -= h; const p = X(); K.flat(3); at(p + 1, 2, 'o'); at(p + 1, 3, 'o'); b.g += h; } K.spikes(3).flat(3); return K; },
    steps(n = 3, foes = 's') { for (let i = 0; i < n; i++) { b.g -= 3; const p = X(); K.flat(6); if (foes[i]) at(p + 4, 1, foes[i]); at(p + 1, 2, 'oo'); } return K; },
    towers() { const x = X(); K.flat(3); b.g -= 4; K.flat(3); b.g += 4; K.flat(5); at(X() - 3, 1, 'f'); b.g -= 6; at(X() - 1, -5, 'S'); K.flat(4); at(X() - 2, 3, '*'); b.g += 6; K.flat(4); return K; },
    secret() { const x = X(); K.flat(20); [[3, 4], [8, 8], [3, 12], [8, 16], [13, 19]].forEach(([q, h], i) => at(x + q, h, i === 4 ? '---' : '--')); at(x + 14, 21, 'X'); at(x + 12, 14, 'd'); at(x + 12, 7, 'd'); return K; },
    check() { const x = X(); K.flat(9); at(x + 4, 1, 'C'); return K; },
    palco() { const x = X(); K.flat(16); at(x + 8, 1, 'N'); return K; },
    start() { const x = X(); K.flat(20); at(x + 9, 1, 'P'); return K; },
    exit() { const x = X(); K.flat(24); at(x + 10, 1, 'E'); return K; },
    arena(w = 36) { b.arenaX = X(); K.flat(w); const x = b.arenaX; at(x + 6, 5, '-----'); at(x + 24, 5, '-----'); at(x + 24, 1, 'B'); for (let i = 0; i < 4; i++) { col(b.g - 22); } return K; },
  };
  return K;
}
const STAGES = {
  rua: k => k.run(16, 's').hills('s').run(12, 'f').loop(1, 'sl').steps(2, 's').slide(6).loop(1, 't').high(3, 'sd', 's').palco().check().cave(20, 's', 'zs').mount(9, 's').loop(2, 'l').secret().jump(7).run(14, 'dz').half('f').hills('f'),
  ferro: k => k.run(10, 's').steps(3, 'sz').cave(24, 'sd', 'zfs').slide(5).loop(1, 's').ride().towers().check().mount(10, 'z').run(8, 'f').loop(1, 'l').secret().decks('d').half('s').jump(8, '^').cave(18, 'f', 'sz').run(10, 's'),
  jujuba: k => k.hills('s').half('f').run(10, 'sd').loop(1, 'st').high(4, 'fsd', 'zs').mount(11, 'f').jump(9).check().palco().half('z').half('f').secret().loop(2, 'l').ride(1).hills('f').cave(20, 'sf', 'dsz').steps(2, 'f').slide(5).run(10, 'z'),
  magma: k => k.run(12, 's').decks('d').cave(26, 'z', 'sfd').jump(8, '^').pillars().loop(1, 'sl').ride().check().palco().mount(11, 'z').loop(1, '').decks('d').secret().steps(3, 'fs').slide(8).loop(1, 't').ride(1).cave(22, 'sf', 'zdz').jump(9, '^').run(10, 'fz'),
  cristal: k => k.hills('s').cave(28, 'df', 'szf').mount(12, 'z').loop(2, 's').high(4, 'zsf', 'sd').ride().check().palco().half('z').jump(10).pillars().secret().cave(24, 'z', 'dzf').steps(3, 'fzs').slide(8).loop(2, '').decks('d').ride(1).run(12, 'zfd'),
  nave: k => k.run(14, 'sd').steps(2, 's').cave(26, 'ss', 'zdf').loop(1, 'sl').ride(1).pillars().palco().check().mount(12, 's').loop(2, '').high(4, 'szd', 'fz').decks('d').secret().jump(9, '^').ride().half('z').cave(22, 'zs', 'sdf').run(12, 's'),
};
function buildRows(ni) {
  const nd = NODES[ni], k = levelKit(nd, ni), b = k.b; k.start(); STAGES[nd.id](k); if (nd.boss) k.run(12).arena(); else k.exit();
  if (!singerHere(nd.id)) b.puts = b.puts.filter(p => p[2] !== 'N');
  const w = b.c.length, set = (x, y, c) => { if (y >= 0 && y < LH && x >= 0 && x < w && b.c[x][y] === '.') b.c[x][y] = c; };
  // peças da nave ficam nos caminhos difíceis (em cima, no túnel ou no salto)
  const n = nd.parts || 0; b.up.forEach((p, i) => { const s = Math.floor(b.up.length / n); set(p[0], p[1], n && i % s === (s >> 1) && i / s < n ? 'g' : 'o'); });
  for (const [x, y, c] of b.puts) set(x, y, c);
  const rows = Array.from({ length: LH }, (_, y) => b.c.map(c => c[y]).join('')); rows.arenaX = b.arenaX ?? null; rows.bk = b.bk; return rows;
}
