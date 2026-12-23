'use strict';
// ===== FASES: o caminho sobe, desce, entra no chão, vai pro céu e se divide em rotas que se encontram de novo =====
// # chão  - = plataformas  ^ espinho/lava  u v = 45 graus  h i j k = rampa suave  s z f d = inimigos (anda, espinho, pula, voa)
// > < esteira  o moeda  * gema  U poder  Q caixa  S mola  T impulso  O loop  C checkpoint  E chegada  N cantor  X fragmento  m n plataforma móvel  I placa da arrancada
const LH = 104, G0 = 46; // altura total e linha da rua, em blocos
function levelKit(g = G0) {
  // c: colunas, bk: pedaços de parede de fundo por coluna, ex: aparelhos (vento, tubo, prensa), h: altura do teto (null = céu aberto), cap: onde começa a terra em cima do teto
  const b = { c: [], bk: [], gr: [], g, puts: [], up: [], ex: [], h: null, cap: 0, fino: 0 }, X = () => b.c.length;
  const col = (g, top, teto) => { const a = Array(LH).fill('.'), r = []; for (let y = g; y < (b.fino && g < LH ? Math.min(LH, g + b.fino) : LH); y++) a[y] = '#'; if (top) a[g - 1] = top; if (b.h) { const c = Math.max(0, teto ?? Math.min(g, b.g) - b.h); if (c > b.cap) for (let y = b.cap; y < c; y++) a[y] = '#'; r.push([c > b.cap ? c : b.cap, Math.min(LH - 1, g)]); } b.c.push(a); b.bk.push(r); b.gr.push(g); };
  const put = (x, y, s) => { [...s].forEach((c, i) => c !== '.' && b.puts.push([x + i, y, c])); }, at = (x, dy, s) => put(x, b.g - dy, s);
  const K = {
    b, X, at, put,
    flat(n, c) { for (let i = 0; i < n; i++) { col(b.g); if (c) b.c[X() - 1][b.g] = c; } return K; },
    up(n, st) { for (let i = 0; i < n; i++) { if (st) col(b.g, 'u'); else { col(b.g, 'h'); col(b.g, 'i'); } b.g--; } return K; },
    down(n, st) { for (let i = 0; i < n; i++) { b.g++; if (st) col(b.g, 'v'); else { col(b.g, 'j'); col(b.g, 'k'); } } return K; },
    hole(n) { for (let i = 0; i < n; i++) col(LH); return K; },
    spikes(n) { for (let i = 0; i < n; i++) col(b.g + 3, '^'); return K; },
    arc(x, dy, n, h = 2) { for (let i = 0; i < n; i++) at(x + i, dy + Math.round(Math.sin((i + .5) / n * 3.14) * h), 'o'); return K; },
    // ---- onde se está ----
    dentro(h = 9) { b.h = h; return K; }, fora() { b.h = null; return K; }, magro(n = 3) { b.fino = n; return K; }, grosso() { b.fino = 0; return K; },
    // ---- sobe e desce ----
    beira(n) { const f = b.fino; if (f) b.fino = f + n; K.flat(1); b.fino = f; return K.flat(3); }, // parede inteira na borda, pra ninguém escapar por baixo
    cai(n, w = 5) { const g = b.g, t = b.h ? g - b.h : null; b.g += n; const x = X(); for (let i = 0; i < w; i++) col(b.g, null, t); for (let y = g + 2; y < b.g - 1; y += 2) put(x + 1 + (y >> 1) % 3, y, 'o'); return K; }, // despenca
    poco(n, h = 10) { b.cap = b.g; b.h = h; const x = X(), g = b.g; b.g += n; for (let i = 0; i < 5; i++) col(b.g, null, -1); for (let i = 0; i < 5; i++) b.bk[x + i] = [[g, b.g]]; for (let y = g + 1; y < b.g - 1; y += 2) put(x + 1 + (y >> 1) % 3, y, 'o'); return K; }, // buraco que leva da superfície lá pra dentro
    vento(n, w = 4) { const x = X(), t = b.h ? b.g - n - b.h : null; for (let i = 0; i < w; i++) col(b.g, null, t); b.ex.push({ k: 'vento', x: x + 1, y: b.g, w: w - 1, h: n + 2 }); for (let i = 2; i < n; i += 2) at(x + 1 + (i >> 1) % (w - 1), i, 'o'); b.g -= n; return K.beira(n); }, // corrente de ar que leva lá pra cima
    sai(g1 = G0) { const n = b.g - g1, x = X(), g = b.g; for (let i = 0; i < 4; i++) { col(b.g, null, -1); b.bk[x + i] = [[Math.max(g1, b.cap), g]]; } b.ex.push({ k: 'vento', x: x + 1, y: g, w: 3, h: n + 2 }); for (let i = 2; i < n; i += 2) at(x + 1 + (i >> 1) % 3, i, 'o'); b.g = g1; b.h = null; return K; }, // volta pra superfície
    tubo(dn) { const x = X(), g = b.g; K.flat(4); b.g += dn; const h = b.h; for (let i = 0; i < 9; i++) { const a = Array(LH).fill('.'); for (let y = b.h ? b.cap : Math.min(g, b.g); y < LH; y++) a[y] = '#'; b.c.push(a); b.bk.push([]); b.gr.push(b.g); } b.ex.push({ k: 'tubo', p: [[x + 3, g - 1], [x + 8, g - 1], [x + 8, b.g - 1], [x + 14, b.g - 1]] }); b.h = h; K.flat(4); return K; }, // tubo que carrega o Téo
    torre(n, foe) { const x = X(), t = b.h ? b.g - n - b.h : null; for (let i = 0; i < 9; i++) col(b.g, null, t); for (let y = 3, k = Math.ceil(n / 3); y < n; y += 3, k++) { at(x + (k & 1 ? 1 : 5), y, '---'); if (k % 2) at(x + 2, y + 2, 'o'); } if (foe) at(x + 4, n >> 1, foe); b.g -= n; return K.beira(n); }, // sobe pulando de tábua em tábua
    // ---- fábrica ----
    esteira(n, d = '>', foes = '') { const x = X(); K.flat(n, d); [...foes].forEach((c, i) => at(x + Math.round((i + 1) * n / (foes.length + 1)), c === 'd' ? 6 : 1, c)); K.arc(x + (n >> 1) - 3, 2, 5, 1); return K; },
    prensas(k = 2, d) { const x = X(); K.flat(3 + k * 6, d); for (let i = 0; i < k; i++) { b.ex.push({ k: 'prensa', x: x + 3 + i * 6, y: b.g, h: b.h || 9, ph: i * .8 }); at(x + 4 + i * 6, 1, 'o'); } return K; },
    // ---- trechos ----
    run(n, foes = '') { const x = X(); K.flat(n); [...foes].forEach((c, i) => { const q = x + Math.round((i + 1) * n / (foes.length + 1)); at(q, c === 'd' ? 6 : 1, c); }); K.arc(x + (n >> 1) - 3, 2, 5, 1); return K; },
    hills(foes = 's') { const x = X(); K.up(3).flat(5); at(x + 7, 1, foes[0] || '.'); K.arc(x + 6, 3, 5, 1); K.down(3).flat(3).up(2, 1).flat(4); at(X() - 2, 2, 'o'); at(X() - 3, 2, 'o'); K.down(2, 1).flat(3); return K; },
    // loop: só completa com velocidade. s = placa ensinando a arrancada, t = placa de impulso
    loop(n = 1, o = '') { const x = X(), h = b.h; if (h) b.h = Math.max(h, 15); K.flat(o.includes('l') ? 18 : 11); if (o.includes('s')) at(x + 3, 1, 'I'); if (o.includes('t')) at(x + 4, 1, 'T'); for (let i = 0; i < n; i++) { at(X(), 1, 'O'); K.flat(i < n - 1 ? 15 : 10); } b.h = h; return K; },
    slide(n = 7) { const x = X(); K.flat(3); for (let i = 0; i < n; i++) at(x + 4 + i, 1 - i + 2, i % 2 ? 'o' : '.'); K.down(2).down(n - 2, 1).down(1).flat(4); return K; }, // ladeirão
    mount(h = 9, foes = 's') { const x = X(); K.flat(7); at(x + 5, 1, 'S'); for (let k = 3; k < h; k += 2) at(x + 5, k + 1, 'o'); b.g -= h; const p = X(); K.flat(11); at(p + 5, 1, foes[0] || 's'); at(p + 8, 4, 'U'); at(p + 1, 2, 'oo'); K.down(3).down(h - 4, 1).down(1).flat(3); return K; },
    jump(w = 8, o = '') { const x = X(); K.flat(4).up(2).up(3, 1); const g = b.g, p = X(); if (o.includes('^')) { b.g += 5; K.spikes(w); } else { b.g += 7; K.hole(w); } for (let i = 0; i < w + 4; i++) b.up.push([p + 1 + i, g - 3 - Math.round(Math.sin((i + 1) / (w + 5) * 3.14) * 4)]); b.g = g + 3; K.flat(5).down(2).flat(2); return K; }, // rampa de salto
    half(foes = 'f') { const x = X(); K.flat(3).down(5, 1).flat(6); at(x + 11, 1, foes); K.arc(x + 8, 2, 6, 1); K.up(5, 1).flat(3); return K; },
    high(k = 3, foes = 's', low = 's') { const x = X(); K.flat(6 + k * 11); at(x + 3, 1, 'S'); for (let i = 0; i < k; i++) { const q = x + 6 + i * 11, h = 7 + i % 2 * 2; at(q, h, '='.repeat(8)); for (let j = 0; j < 4; j++) b.up.push([q + 1 + j * 2, b.g - h - 2]); if (foes[i]) at(q + 5, h + 1, foes[i]); if (low[i]) at(q + 4, 1, low[i]); if (i === k - 1) at(q + 6, h + 4, 'U'); } return K; },
    decks(foes = 'd') { const x = X(); K.flat(3).spikes(16); at(x + 4, 1, '----'); at(x + 10, 4, '----'); at(x + 15, 1, '----'); at(x + 11, 7, 'oo'); at(x + 5, 3, 'oo'); at(x + 16, 3, 'oo'); at(x + 9, 9, foes); K.flat(3); return K; },
    ride(v) { const x = X(); K.flat(2).hole(17); at(x + 4, 1, v ? 'n' : 'm'); at(x + 11, 2, v ? 'm' : 'n'); K.arc(x + 6, 5, 8, 2); K.flat(3); return K; },
    pillars() { const x = X(); K.flat(2); for (const h of [2, 4, 3]) { K.spikes(3); b.g -= h; const p = X(); K.flat(3); at(p + 1, 2, 'o'); at(p + 1, 3, 'o'); b.g += h; } K.spikes(3).flat(3); return K; },
    steps(n = 3, foes = 's') { for (let i = 0; i < n; i++) { b.g -= 3; const p = X(); K.flat(6); if (foes[i]) at(p + 4, 1, foes[i]); at(p + 1, 2, 'oo'); } return K; },
    degraus(n = 3, foes = 's') { for (let i = 0; i < n; i++) { b.g += 3; const p = X(); K.flat(6); if (foes[i]) at(p + 3, 1, foes[i]); at(p, 5, 'oo'); } return K; }, // escadaria descendo
    ilhas(n = 3, foes = '') { for (let i = 0; i < n; i++) { K.hole(4); b.g += [-2, 1, 2, -1][i % 4]; const p = X(); K.flat(7); if (foes[i]) at(p + 4, foes[i] === 'd' ? 5 : 1, foes[i]); for (let q = 0; q < 3; q++) b.up.push([p + 2 + q, b.g - 2]); } return K; }, // pedaços soltos no ar (ou telhados)
    tesouro() { const x = X(); K.flat(10); at(x + 4, 1, 'Q'); at(x + 7, 4, 'U'); at(x + 2, 3, '*'); return K; },
    secret() { const x = X(); K.flat(20); [[3, 4], [8, 8], [3, 12], [8, 16], [13, 19]].forEach(([q, h], i) => at(x + q, h, i === 4 ? '---' : '--')); at(x + 14, 21, 'X'); at(x + 12, 14, 'd'); at(x + 12, 7, 'd'); return K; },
    check() { const x = X(); K.flat(9); at(x + 4, 1, 'C'); return K; },
    palco() { const x = X(); K.flat(16); at(x + 8, 1, 'N'); return K; },
    start() { const x = X(); K.flat(20); at(x + 9, 1, 'P'); return K; },
    exit() { const x = X(); K.flat(34); at(x + 10, 1, 'E'); return K; },
    arena(w = 36) { b.arenaX = X(); K.flat(w); const x = b.arenaX; if (w > 30) { at(x + 6, 5, '-----'); at(x + 24, 5, '-----'); } at(x + w - 10, 1, 'B'); const h = b.h; b.h = null; for (let i = 0; i < 4; i++) { col(b.g - 22); } b.h = h; return K; },
    // ---- BIFURCAÇÃO: o mesmo pedaço tem até três caminhos (por cima, pelo meio, por baixo) e todos chegam do outro lado ----
    rota({ meio, baixo, cima, prof = 12, alt = 17, hb = 8 }) {
      const x0 = X(), g = b.g; K.flat(13); meio(K); let B = null, C = null;
      if (cima) { C = levelKit(g - alt); cima(C); C = C.b; b.ex.push({ k: 'vento', x: x0 + 9, y: g, w: 3, h: alt + 2 }); for (let i = 3; i < alt; i += 2) put(x0 + 9 + (i >> 1) % 3, g - i, 'o'); }
      if (baixo) {
        K.flat(6);         const cava = p => { const q = levelKit(g + p); q.b.h = hb; q.b.cap = 0; q.flat(9); baixo(q); while (q.X() + 6 < X() - x0) q.flat(1); q.flat(5); return q.b; };
        B = cava(prof); while (X() - x0 < B.c.length + 1) K.flat(1); const chao = i => b.gr[x0 + i] >= LH ? g : b.gr[x0 + i]; // desce o túnel até sobrar 6 blocos de pé-direito embaixo do caminho de cima
        const falta = Math.max(...B.gr.map((y, i) => y >= LH || (i >= 3 && i < 7) ? -9 : chao(i) + 9 - y)); if (falta > 0) B = cava(prof + falta);
      }
      if (C) while (X() - x0 < C.c.length + 16) K.flat(1); K.flat(3);
      if (B) {
        const n = B.c.length; for (let i = 0; i < n - 1; i++) { const d = b.c[x0 + i], s = B.c[i], buraco = b.gr[x0 + i] >= LH, solo = buraco ? g : b.gr[x0 + i], r = B.bk[i][0], poco = (i >= 3 && i < 7) || (i >= n - 4 && i < n - 1), c = poco || buraco ? solo : Math.max(r[0], solo + 3); for (let y = c; y < LH; y++) d[y] = poco && y < r[0] ? '.' : s[y]; if (b.h) b.bk[x0 + i].push([c, r[1]]); else b.bk[x0 + i] = [...b.bk[x0 + i], [c, r[1]]]; }
        const y1 = B.g, x1 = x0 + n - 4, sup = b.gr[x1 - 1]; b.ex.push({ k: 'vento', x: x1, y: y1, w: 3, h: y1 - sup + 3 }); for (const p of B.puts) put(x0 + p[0], p[1], p[2]); for (const p of B.up) b.up.push([x0 + p[0], p[1]]); for (const e of B.ex) b.ex.push(move(e, x0));
      }
      if (C) { const ox = x0 + 12; C.c.forEach((s, i) => { const f = s.indexOf('#'); if (f < 0) return; for (let y = 0; y < f + 2; y++) if (s[y] !== '.' && b.c[ox + i][y] === '.') b.c[ox + i][y] = s[y]; }); for (const p of C.puts) put(ox + p[0], p[1], p[2]); for (const p of C.up) b.up.push([ox + p[0], p[1]]); for (const e of C.ex) b.ex.push(move(e, ox)); }
      return K;
    },
  };
  return K;
}
const move = (e, dx) => ({ ...e, x: e.x + dx, p: e.p && e.p.map(([x, y]) => [x + dx, y]) });
// cada fase: [como começa, o caminho]
const STAGES = {
  // RUA: calçada no meio, telhados em cima e esgoto embaixo
  rua: [k => k, k => k.run(14, 's').hills('s')
    .rota({ prof: 11, alt: 17, meio: m => m.run(12, 'f').loop(1, 'sl').steps(2, 's').slide(6).run(8, 's'), baixo: q => q.run(14, 's').steps(1).run(10, 'f').degraus(1).tesouro().run(12, 's'), cima: c => c.run(12, 'd').ilhas(4, 's.d') })
    .palco().check().mount(9, 's').loop(2, 'l').secret().jump(7)
    .rota({ prof: 13, alt: 16, meio: m => m.half('f').run(8, 'z').hills('f'), baixo: q => q.run(8, 'z').vento(4).run(8, 's').cai(4).run(10, 's'), cima: c => c.run(8, 's').ilhas(3, 'd.s').tesouro() })
    .run(8, 's')],
  // FERRO-VELHO: entra pelo buraco e vira uma fábrica maluca: esteiras, prensas, tubos, sobe e desce sem parar
  ferro: [k => k, k => k.run(12, 's').hills('s').poco(16, 10).esteira(16, '>', 's').prensas(2).vento(13).run(8, 'f').tubo(20).loop(1, 't').check()
    .rota({ prof: 13, meio: m => m.esteira(14, '<', 'z').prensas(3, '>').run(6, 'd').esteira(12, '>', 's'), baixo: q => q.run(8, 'z').ride().esteira(12, '>', 's').tesouro() })
    .torre(15, 'd').esteira(12, '>', 'fs').cai(12).prensas(2, '<').tubo(-16).run(8, 's').sai(G0).check().secret()
    .rota({ prof: 13, alt: 17, meio: m => m.mount(10, 'z').run(8, 'f'), baixo: q => q.prensas(2).esteira(14, '>', 'z').run(6), cima: c => c.run(10, 'd').ilhas(3, 's.f') }).jump(8, '^')],
  // JUJUBA: escalada pro céu, pulando de nuvem em nuvem até o topo e um escorregador gigante de volta
  jujuba: [k => k, k => k.hills('s').loop(1, 'st').palco()
    .rota({ alt: 20, meio: m => m.half('f').high(3, 'fs', 'z').hills('f'), cima: c => c.run(8, 's').ilhas(4, 'd.f').vento(6).ilhas(2, 's') })
    .check().vento(12).magro(4).run(10, 'f').ilhas(3, 's.d').vento(12).run(10, 'z').torre(9).ilhas(3, 'd.s').check().ride(1).run(8, 'f').grosso().slide(12).slide(12).loop(2, 't').secret()
    .rota({ prof: 12, alt: 17, meio: m => m.jump(9).half('z'), baixo: q => q.run(10, 'z').steps(1).run(8, 'f').degraus(1).tesouro(), cima: c => c.run(8, 'd').ilhas(3, 'f.s') }).run(8, 'z')],
  // MAGMA: começa no pico e desce, desce, desce até o fundo do vulcão; um gêiser cospe o Téo pra fora
  magma: [k => { k.b.g = 22; }, k => k.run(10, 's').slide(8).decks('d').cai(9).degraus(3, 's.z').palco().check().poco(14, 11).run(10, 'z').pillars()
    .rota({ prof: 13, meio: m => m.decks('d').run(8, 's').ride(1), baixo: q => q.run(10, 'f').degraus(1).run(8, 's').steps(1).tesouro() })
    .loop(1, 'sl').cai(14).run(10, 'sf').check().ride().torre(12, 'd').run(6, 'z').tubo(12).decks('d').run(8, 'fz').sai(G0).secret()
    .rota({ prof: 13, alt: 17, meio: m => m.jump(9, '^').pillars(), baixo: q => q.run(8, 's').vento(5).run(8, 'z').cai(5).run(6), cima: c => c.run(8, 's').ilhas(4, 'd.fs') }).run(8, 'f')],
  // CRISTAL: mina com galerias empilhadas, elevadores de vento e volta na superfície
  cristal: [k => k, k => k.hills('s').poco(12, 10).run(10, 'd')
    .rota({ prof: 13, hb: 9, meio: m => m.ride().run(8, 'z').torre(9, 'd').run(6, 's').cai(9), baixo: q => q.run(10, 's').decks('d').tesouro().run(10, 'fz') })
    .vento(14).run(8, 'f').loop(1, 's').check().tubo(18).pillars().sai(G0 - 8).palco().slide(8).loop(2, '').secret().check()
    .rota({ prof: 14, alt: 18, meio: m => m.high(3, 'zs', 'sd').jump(10), baixo: q => q.run(8, 'z').ride(1).run(8, 'd').vento(5).run(6, 's').cai(5), cima: c => c.run(8, 'f').ilhas(3, 'd.s').vento(5).ilhas(3, 'f.d').tesouro() }).steps(2, 'fz').run(10, 'zf').half('z')],
  // NAVE-MÃE: de baixo pra cima, do porão até a ponte de comando, com um passeio por fora no casco
  nave: [k => { k.b.g = 92; k.b.cap = 30; k.b.h = 10; }, k => k.run(12, 's').vento(12).run(8, 'f').esteira(12, '<', 's').palco().check().torre(15, 'd').run(8, 's').tubo(-14).loop(1, 'sl')
    .rota({ prof: 12, meio: m => m.prensas(2).run(8, 'z').ride(1), baixo: q => q.esteira(12, '>', 'z').decks('d').run(6, 's') })
    .check().vento(12).pillars().run(6, 'f').sai(30).run(8, 'd').secret()
    .rota({ prof: 12, alt: 17, meio: m => m.jump(9, '^').high(2, 'sz', 'f'), baixo: q => q.run(8, 's').prensas(2).run(8, 'z'), cima: c => c.run(8, 's').ilhas(4, 'd.zs') }).loop(2, '').check()],
};
function buildRows(ni) {
  const nd = NODES[ni], k = levelKit(), b = k.b, [ini, f] = STAGES[nd.id]; ini(k); k.start(); f(k); if (nd.boss) k.run(12).arena(nd.boss === 'garra' ? 28 : 36); else k.exit();
  if (!singerHere(nd.id)) b.puts = b.puts.filter(p => p[2] !== 'N');
  const w = b.c.length, set = (x, y, c) => { if (y >= 0 && y < LH && x >= 0 && x < w && b.c[x][y] === '.') b.c[x][y] = c; };
  // peças da nave ficam nos caminhos difíceis (em cima, lá embaixo ou no salto)
  const n = nd.parts || 0, up = b.up.filter(([x, y]) => b.c[x] && b.c[x][y] === '.').sort((a, c) => a[0] - c[0]), s = Math.floor(up.length / n); let q = 0; up.forEach((p, i) => { const g = n && q < n && i % s === (s >> 1); set(p[0], p[1], g ? 'g' : 'o'); if (g) q++; });
  for (const [x, y, c] of b.puts) set(x, y, c);
  const rows = Array.from({ length: LH }, (_, y) => b.c.map(c => c[y]).join('')); rows.arenaX = b.arenaX ?? null; rows.ex = b.ex;
  rows.bk = Array.from({ length: LH }, () => new Uint8Array(w)); b.bk.forEach((l, x) => { for (const [a, z] of l) for (let y = Math.max(0, a); y <= Math.min(LH - 1, z); y++) rows.bk[y][x] = 1; }); return rows;
}
