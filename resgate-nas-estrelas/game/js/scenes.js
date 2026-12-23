'use strict';
// ===== CENAS / MENUS / LOOP =====
let scene = 'title', sceneT = 0, fade = 0, gt = 0, mapX = 0, mapSel = 0, mapDrag = null, GACHA = null, petSel = null, CUT = null, BUILD = null;
function go(s) { scene = s; sceneT = 0; fade = 1; taps = []; if (s === 'map') { playMusic('map'); centerMap(); } }
function centerMap() { mapX = clamp(NODES[mapSel].x - W / 2, 0, Math.max(0, 650 - W)); }

function spaceBg(t, c1 = '#05041a', c2 = '#1a0e40') {
  bands(bx, [c1, shade(c1, 6), shade(c2, -20), shade(c2, -10), c2], W, H);
  drawNeb(bx, c2, t * 3);
  for (let i = 0; i < 80; i++) { if (hash(i + Math.floor(t * 3 + i * 7) * .13) < .08) continue; bx.fillStyle = i % 7 ? '#ffffff' : '#ffe080'; bx.fillRect(Math.floor(hash(i) * W), Math.floor(hash(i + 50) * H), 1, 1); }
}
function ground(g, col1, col2, y) { R(g, col1, 0, y, W, H - y); R(g, col2, 0, y, W, 2); }
function drawGarage() {
  R(bx, '#4a4a5a', 0, 0, W, H); for (let y = 0; y < 150; y += 12) R(bx, '#3e3e4e', 0, y, W, 1);
  R(bx, '#6a4020', 0, 150, W, 74); R(bx, '#8a5a30', 0, 150, W, 2);
  R(bx, '#7a5030', 30, 110, 90, 8); R(bx, '#5a3820', 36, 118, 6, 32); R(bx, '#5a3820', 108, 118, 6, 32);
  for (let i = 0; i < 6; i++) R(bx, ['#c0c8d8', '#e02838', '#ffd030'][i % 3], 34 + i * 14, 40 + (i % 2) * 6, 4, 26);
  R(bx, '#e8e0c0', W - 150, 30, 110, 70); R(bx, '#3060c0', W - 146, 34, 102, 62);
  bx.strokeStyle = '#a0c8ff'; bx.strokeRect(W - 130, 50, 70, 26); 
}

const SCENES = {
  title: {
    bg(dt) {
      spaceBg(gt); drawPlanet(bx, W - 80, 150, 60, '#3a80e0', '#1a40a0');
      drawPlanet(bx, 70, 50, 16, '#ff70c0', '#c03c8a', '#ffd0f0');
      bx.drawImage(SHIPS.disco[Math.floor(gt * 10) % 4](), Math.round((gt * 50) % (W + 40)) - 40, 60 + Math.round(Math.sin(gt * 2) * 8));
      drawSpr(bx, SPR.boy.run[Math.floor(gt * 18) % 12], W / 2 - 20, 135); bx.drawImage(SHIPS.teo[0](), W / 2 + 26, 150 + Math.round(Math.sin(gt * 3) * 3));
    },
    ui() {
      const y = 62 + Math.round(Math.sin(gt * 2) * 2);
      txt('RESGATE NAS', W / 2, y, 16, '#ffffff', 'center'); txt('ESTRELAS', W / 2, y + 26, 24, '#ffd040', 'center');
      if (Math.floor(gt * 2) % 2) txt('TOQUE PARA COMEÇAR', W / 2, 140, 8, '#ffffff', 'center');
      txt('v4.0 OFFLINE', W - SAFE_R - 6, H - 8, 8, '#6870a0', 'right');
      if (taps.length || pressedKey('Enter') || pressedKey('Space')) { taps = []; sfx('click'); if (!S.intro) { CUT = () => { S.intro = true; save(); go('map'); }; go('cut'); } else go('map'); }
    }
  },
  cut: { // abertura animada; passa sozinha (▶▶ pula)
    bg(dt) { introScene(sceneT, dt); },
    ui() { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 16); ctx.fillRect(0, H - 16, W, 16); if (sceneT > INTRO_T - .5) { ctx.fillStyle = `rgba(0,0,0,${clamp((sceneT - INTRO_T + .5) * 2, 0, 1)})`; ctx.fillRect(0, 0, W, H); } if (btn(W - SAFE_R - 38, 20, 32, 18, '▶▶', '#404860') || pressedKey('Enter') || sceneT > INTRO_T) CUT(); }
  },
  map: {
    bg() {
      spaceBg(gt, '#04031a', '#1c1048');
      bx.save(); bx.translate(-Math.round(mapX), 0);
      const M = mapArt();
      drawPlanet(bx, 96, 152, 84, '#2a70d8', '#16409a'); bx.drawImage(M.belt, 288, 52);
      for (let i = 0; i < NODES.length - 1; i++) { const a = NODES[i], b = NODES[i + 1], n = 11, on = S.cleared[a.id]; for (let k = 1; k < n; k++) { const x = Math.round(a.x + (b.x - a.x) * k / n), y = Math.round(a.y + (b.y - a.y) * k / n - Math.sin(k / n * Math.PI) * 12), hot = on && Math.floor(gt * 8) % n === k; R(bx, '#140c24', x - 2, y - 2, 5, 5); R(bx, hot ? '#ffffff' : on ? '#ffd040' : '#5a5a88', x - 1, y - 1, 3, 3); } }
      NODES.forEach((nd, i) => {
        const un = unlocked(i), cl = S.cleared[nd.id], x = nd.x, y = nd.y, im = M[nd.id];
        if (i === mapSel) { bx.strokeStyle = Math.floor(gt * 4) % 2 ? '#ffffff' : '#ffe040'; bx.lineWidth = 2; bx.beginPath(); bx.ellipse(x, y + 12, im.width / 2 + 2, 7, 0, 0, 7); bx.stroke(); }
        bx.drawImage(un ? im : dimmed(im), Math.round(x - im.width / 2), Math.round(y + 16 - im.height + (nd.type === 'ship' || nd.id === 'nave' ? Math.sin(gt * 2 + i) * 2 : 0)));
        if (cl) txt('✔', x + 16, y + 8, 8, '#70ff90', 'center', bx);
        if (!un) txt('?', x + 1, y + 1, 8, '#9090a0', 'center', bx);
        if (i === mapSel) { const bob = Math.round(Math.sin(gt * 4) * 2), top = y + 14 - im.height; if (S.ship) bx.drawImage(SHIPS.teo[0](), x - 27, top - 28 + bob); else bx.drawImage(SPR.boy.idle, x - 20, top - 46 + bob); }
      });
      bx.restore();
    },
    ui() {
      const r = W - SAFE_R - 4, l = SAFE_L + 4;
      [[SPR.gem, S.gems], [SPR.part, partsCount() + '/' + PARTS_NEEDED], [SPR.frag, fragCount() + '/6'], [SPR.gold, goldCount() + '/3']].forEach(([ic, v], k) => { const x = l + 4 + k * 66; drawSprUi(ic, x, 14 - ic.height / 2, 1); txt(v + '', x + 15, 14, 8, '#ffffff'); });
      // arrastar o mapa / tocar num nó
      const t0 = touches[0];
      if (t0 && t0.y < 168) { if (mapDrag) mapX = clamp(mapX - (t0.x - mapDrag.x), 0, Math.max(0, 650 - W)); mapDrag = { x: t0.x }; } else mapDrag = null;
      for (const p of taps) if (p.y < 168) NODES.forEach((nd, i) => { if (Math.hypot(p.x + mapX - nd.x, p.y - nd.y) < 20 && unlocked(i)) { mapSel = i; sfx('click'); } });
      const nd = NODES[mapSel], pw = W - l - SAFE_R - 4 - 146;
      panel(l, 170, pw, 50);
      txt(nd.name, l + 10, 184, 8, '#ffe040');
      const ic = [...(nd.type === 'plat' ? [[SPR.frag, S.frags[nd.frag]]] : nd.type === 'ship' ? [[SPR.gold, S.gold[nd.gold]]] : []), ...(nd.parts ? (S.parts[nd.id] || Array(nd.parts).fill(0)).map(v => [SPR.part, v]) : []), ...(nd.boss ? [[nd.boss === 'imperador' ? SPR.emperor : SPR.glorp, 1]] : [])]; ic.forEach(([im, on], k) => { ctx.globalAlpha = on ? 1 : .3; drawSprUi(im, l + 10 + k * 14, 202 - im.height / 2, 1); }); ctx.globalAlpha = 1;
      if (btn(l + pw - 78, 192, 70, 22, 'JOGAR', '#20a050')) enterNode(mapSel);
      const mx = r - 142;
      if (btn(mx, 172, 68, 22, 'CÁPSULA', '#a030c0')) go('gacha');
      if (btn(mx + 72, 172, 68, 22, 'ROBÔS', '#3060d0')) { petSel = S.pet || (Object.keys(S.pets)[0] || 'pipo'); go('pets'); }
      if (btn(mx + 72, 198, 68, 22, 'FINAIS', '#505878')) go('finais');
      if (btn(mx, 198, 68, 22, '♪ PALCO', '#c03090')) go('palco');
      if (pressedKey('Enter')) enterNode(mapSel);
      if (pressedKey('ArrowRight') && unlocked(mapSel + 1) && mapSel < NODES.length - 1) { mapSel++; centerMap(); }
      if (pressedKey('ArrowLeft') && mapSel > 0) { mapSel--; centerMap(); }
    }
  },
  garage: {
    bg(dt) {
      drawGarage();
      const cx = W / 2 - 60, cy = 82, im = SHIPS.teo[1](), sh = a => { bx.globalAlpha = a; bx.drawImage(im, cx, cy, 124, 70); bx.globalAlpha = 1; };
      sh(S.ship ? 1 : .3); if (BUILD) { bx.save(); bx.beginPath(); bx.rect(cx, cy, 124 * clamp((BUILD.t - .8) / 2, 0, 1), 70); bx.clip(); sh(1); bx.restore(); } // a nave aparece conforme ele monta
      const ham = BUILD && Math.floor(gt * 8) % 2; drawSpr(bx, BUILD ? (ham ? SPR.boy.atk : SPR.boy.idle) : S.ship ? (Math.floor(gt * 4) % 2 ? SPR.boy.win : SPR.boy.idle) : SPR.boy.idleA[Math.floor(gt * 3) % 3], BUILD ? cx - 34 : 49, 104); if (ham) bx.drawImage(SPR.wrench, cx - 2, 128, 18, 9);
      if (BUILD) {
        BUILD.t += dt;
        for (let i = 0; i < 10; i++) { const p = clamp(BUILD.t * 1.5 - i * .15, 0, 1), sx = i % 2 ? W + 20 : -20, ex = cx + 14 + (i * 37) % 92, ey = cy + 14 + (i * 13) % 40; if (p < 1 && p > 0) bx.drawImage(SPR.part, Math.round(sx + (ex - sx) * p), Math.round(60 + (ey - 60) * p - Math.sin(p * 3.14) * 40)); }
        if (BUILD.t > 1) for (let i = 0; i < 4; i++) R(bx, Math.random() < .5 ? '#ffe040' : '#fff', cx + rnd(0, 124), cy + rnd(0, 70), 3, 3);
        if (BUILD.t > 1 && Math.floor(BUILD.t * 8) % 3 === 0) sfx('hit');
        if (BUILD.t > 3) { BUILD = null; S.ship = true; S.cleared.garagem = true; save(); sfx('win'); }
      }
    },
    ui() {
      const n = partsCount(), l = SAFE_L + 6;
      for (let i = 0; i < PARTS_NEEDED; i++) { const x = W / 2 - 100 + i * 20, on = i < n || S.ship; panel(x, 176, 18, 18, on ? '#20406a' : '#14141c', on ? '#80e0ff' : '#404058', '#182040'); ctx.globalAlpha = on ? 1 : .25; drawSprUi(SPR.part, x + 3, 179, 1); ctx.globalAlpha = 1; }
      if (!S.ship && !BUILD) { if (n >= PARTS_NEEDED) { if (btn(W / 2 - 60, 199, 120, 22, 'CONSTRUIR!', '#20a050')) { BUILD = { t: 0 }; sfx('power'); } } else { const M = mapArt(); [['rua', 0], ['ferro', 1]].forEach(([k, q]) => { const im = M[k]; drawSprUi(im, W - SAFE_R - 150 + q * 66, 4 + Math.sin(gt * 4 + q) * 2, .7); drawSprUi(SPR.part, W - SAFE_R - 128 + q * 66, 48, 1); }); } } // faltam peças: mostra onde procurar
      if (!BUILD && btn(l, 26, 70, 18, '◀ MAPA', '#404860')) go('map');
    }
  },
  gacha: {
    bg() { spaceBg(gt, '#1a0430', '#4a0a60'); drawMachine(W / 2 - 40, 30, 0); },
    ui() {
      const l = SAFE_L + 6, r = W - SAFE_R - 6;
      txt('MÁQUINA DE CÁPSULAS', l + 4, 14, 8, '#ffe040');
      panel(r - 66, 4, 66, 18); txt('♦' + S.gems, r - 60, 14, 8, '#80f0ff');
      txt('ROBÔS AJUDANTES SEGUEM O TÉO E DÃO PODERES!', W / 2, 150, 8, '#fff', 'center');
      txt('SSR 3%  SR 17%  R 80%   SSR GARANTIDO EM ' + (60 - S.pity), W / 2, 164, 8, '#e0b0ff', 'center');
      if (btn(W / 2 - 150, 178, 140, 26, 'x1  (100♦)', '#8030b0', 8, S.gems >= 100)) pull(1);
      if (btn(W / 2 + 10, 178, 140, 26, 'x10 (900♦)', '#c02878', 8, S.gems >= 900)) pull(10);
      txt('x10 GARANTE 1 SR', W / 2 + 80, 212, 8, '#ffa0d0', 'center');
      if (btn(l, 26, 70, 18, '◀ MAPA', '#404860')) go('map');
    }
  },
  summon: {
    bg(dt) {
      const G = GACHA; G.t += dt; spaceBg(gt, '#000', '#200838');
      if (!G.open) {
        drawMachine(W / 2 - 40, 30, G.t);
        const p = clamp((G.t - .8) / .6, 0, 1), y = 120 + p * 40 - (p === 1 ? Math.abs(Math.sin((G.t - 1.4) * 8)) * 8 * Math.max(0, 1 - (G.t - 1.4)) : 0);
        if (G.t > .8) drawCapsule(W / 2, y, RAR_COL[G.best]);
        if (G.t > 2.3) { bx.fillStyle = RAR_COL[G.best]; bx.globalAlpha = clamp((G.t - 2.3) * 3, 0, 1); bx.fillRect(0, 0, W, H); bx.globalAlpha = 1; }
        if (G.t > 2.7) { G.open = true; G.t = 0; sfx(G.best === 3 ? 'ssr' : 'gem'); }
      }
    },
    ui() {
      const G = GACHA;
      if (!G.open) { txt('TOQUE PARA PULAR', W / 2, H - 10, 8, '#888', 'center'); if (taps.length) { taps = []; G.t = 2.8; } return; }
      const n = G.res.length, cols = n === 1 ? 1 : 5, cw = n === 1 ? 120 : 80, ch = n === 1 ? 140 : 84, gap = 6;
      const x0 = W / 2 - (cols * cw + (cols - 1) * gap) / 2, y0 = n === 1 ? 30 : 16;
      G.res.forEach((r, i) => {
        if (G.t * 6 - i * .6 < 0) return;
        const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap);
        panel(x, y, cw, ch, '#140a30', RAR_COL[r.p.rar], shade(RAR_COL[r.p.rar], -60));
        drawSprUi(r.p.spr, x + cw / 2 - (n === 1 ? 32 : 16), y + (n === 1 ? 28 : 18), n === 1 ? 8 : 4);
        txt(r.p.name, x + cw / 2, y + ch - 26, 8, '#fff', 'center'); txt(RAR_NAME[r.p.rar], x + cw / 2, y + ch - 14, 8, RAR_COL[r.p.rar], 'center');
        txt(r.note, x + cw / 2, y + 10, 8, r.note === 'NOVO!' ? '#70ff90' : '#ffe040', 'center');
      });
      if (G.t > .4 + n * .1) {
        if (btn(W / 2 - 130, H - 30, 120, 22, 'DE NOVO', '#8030b0', 8, S.gems >= (n === 10 ? 900 : 100))) pull(n);
        else if (btn(W / 2 + 10, H - 30, 120, 22, 'OK', '#20a050')) go('gacha');
      }
    }
  },
  pets: {
    bg() { spaceBg(gt, '#020c20', '#0c2a50'); },
    ui() {
      const l = SAFE_L + 6;
      txt('ROBÔS AJUDANTES', l + 4, 14, 8, '#ffe040');
      const cols = 4, cw = 44;
      PETS.forEach((p, i) => {
        const x = l + (i % cols) * (cw + 4), y = 30 + Math.floor(i / cols) * (cw + 14), own = S.pets[p.id];
        panel(x, y, cw, cw + 10, petSel === p.id ? '#3a2a90' : '#0c1838', own ? RAR_COL[p.rar] : '#404050', '#202850');
        if (own) drawSprUi(p.spr, x + 6, y + 6, 4); else txt('?', x + cw / 2, y + 22, 16, '#505060', 'center');
        txt(own ? p.name.slice(0, 5) : '???', x + cw / 2, y + cw + 2, 8, own ? '#fff' : '#606070', 'center');
        if (S.pet === p.id) txt('★', x + cw - 8, y + 8, 8, '#70ff90', 'center');
        if (own && tapIn(x, y, cw, cw + 10)) { petSel = p.id; sfx('click'); }
      });
      const p = PET[petSel], px = l + cols * (cw + 4) + 6, pw = W - px - SAFE_R - 6;
      if (p && S.pets[p.id]) {
        panel(px, 30, pw, 170, '#0c1838', RAR_COL[p.rar], '#202850');
        drawSprUi(p.spr, px + 12, 44, 6);
        txt(p.name, px + 70, 50, 16, RAR_COL[p.rar]); txt(RAR_NAME[p.rar] + ' ' + '★'.repeat(S.pets[p.id]), px + 70, 70, 8, '#ffe040');
        wrapTxt(p.desc, pw - 24, 8).forEach((ln, i) => txt(ln, px + 12, 108 + i * 12, 8, '#80f0ff'));
        txt('CÓPIAS REPETIDAS DÃO ★', px + 12, 140, 8, '#8890b0');
        if (S.pet === p.id) { if (btn(px + 12, 160, pw - 24, 24, 'REMOVER', '#a02838')) { S.pet = null; save(); } }
        else if (btn(px + 12, 160, pw - 24, 24, 'EQUIPAR', '#20a050')) { S.pet = p.id; save(); }
      } else { panel(px, 30, pw, 170, '#0c1838'); wrapTxt('Você ainda não tem robôs. Use a Máquina de Cápsulas!', pw - 24, 8).forEach((ln, i) => txt(ln, px + 12, 60 + i * 14, 8)); }
      if (btn(l, H - 22, 70, 18, '◀ MAPA', '#404860')) go('map');
    }
  },
  finais: {
    bg() { spaceBg(gt, '#000008', '#181840'); },
    ui() {
      const l = SAFE_L + 6, w = W - l - SAFE_R - 6;
      txt('FINAIS ' + Object.keys(S.endings).length + '/4', l + 4, 14, 8, '#ffe040');
      txt('✦' + fragCount() + '/6  ¤' + goldCount() + '/3', W - SAFE_R - 10, 14, 8, '#fff', 'right');
      END_ORDER.forEach((id, i) => {
        const e = ENDINGS[id], got = S.endings[id], y = 28 + i * 40;
        panel(l, y, w, 36, got ? '#101848' : '#08080c', got ? e.c : '#303040', '#202850');
        txt(got ? e.t : (e.secret ? '??? FINAL SECRETO' : '??? FINAL'), l + 10, y + 12, 8, got ? e.c : '#707080');
        txt(got ? '★' : 'DICA: ' + e.hint, l + 10, y + 25, 8, '#a0a0b8');
      });
      if (btn(l, H - 22, 70, 18, '◀ MAPA', '#404860')) go('map');
      if (btn(W - SAFE_R - 150, H - 22, 144, 18, 'APAGAR PROGRESSO', '#901828')) { if (confirm('Apagar todo o progresso?')) { localStorage.removeItem(SKEY); loadSave(); mapSel = 0; go('title'); } }
    }
  },
  ending: {
    bg(dt) { endScene(END.id, sceneT, dt); },
    ui() {
      const e = ENDINGS[END.id], t = sceneT; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 14); ctx.fillRect(0, H - 14, W, 14);
      if (t > 6) { const k = ease((t - 6) * 1.6); ctx.globalAlpha = k; txt(e.t.split(': ')[1], W / 2, 188 + (1 - k) * 30, 16, e.c, 'center'); END_ORDER.forEach((id, i) => txt('★', W / 2 - 36 + i * 24, 204, 16, S.endings[id] ? ENDINGS[id].c : '#40405a', 'center')); if (END.isNew) { drawSprUi(SPR.gem, SAFE_L + 12, 188, 2); txt('+300', SAFE_L + 34, 197, 8, '#80f0ff'); } ctx.globalAlpha = 1; }
      if (t > 7.5 && (btn(W - SAFE_R - 60, H - 34, 52, 24, '▶', '#3050c8', 16) || pressedKey('Enter'))) go('map');
    }
  },
  play: { zoom: true, bg(dt) { if (!PAUSED && !RESULT) updatePlat(dt); else gt += dt; if (scene === 'play') drawPlat(); }, ui() { if (scene === 'play') platUi(); } },
  ship: { bg(dt) { if (!PAUSED && !RESULT) updateShip(dt); drawShip(); }, ui() { shipUi(); } },
  rhythm: { bg(dt) { rUpdate(dt); rDraw(); }, ui() { rUi(); } },
  space: { bg(dt) { if (!PAUSED && SPC) updateSpace(dt); drawSpace(); }, ui() { spaceUi(); } },
  palco: {
    bg() { spaceBg(gt, '#1a0830', '#401060'); },
    ui() {
      const l = SAFE_L + 8, ids = Object.keys(SINGERS), cw = (W - SAFE_L - SAFE_R - 16) / ids.length;
      txt('♪ PALCO: BATALHAS DE RITMO', W / 2, 16, 8, '#ffe040', 'center');
      ids.forEach((id, i) => {
        const si = SINGERS[id], won = S.rhy && S.rhy[id], x = l + i * cw, known = won || !si.secret || REGULAR_SINGERS.every(k => S.rhy && S.rhy[k]);
        panel(x + 2, 30, cw - 4, 160, '#101848', won ? si.col : '#606080');
        if (known) { const img = si.spr().idle; ctx.imageSmoothingEnabled = false; ctx.globalAlpha = won ? 1 : .35; ctx.drawImage(img, x + cw / 2 - 30, 40, 60, 75); ctx.globalAlpha = 1; }
        else txt('?', x + cw / 2, 76, 24, '#606080', 'center');
        txt(known ? si.name : '???', x + cw / 2, 122, known && si.name.length * 8 > cw - 8 ? 5 : 8, known ? si.col : '#808090', 'center');
        txt(known ? SONGS[si.song].name : 'SEGREDO', x + cw / 2, 136, 5, '#c8d0ff', 'center');
        txt(won ? 'NOTA ' + won : known ? NODES[NODE[si.node]].name.toUpperCase() : '', x + cw / 2, 152, won ? 8 : 5, won ? '#ffe040' : '#8890b8', 'center');
        if ((won || (si.secret && known)) && btn(x + 8, 164, cw - 16, 20, won ? 'CANTAR' : 'DESAFIAR', si.secret && !won ? '#c02040' : '#c030c0')) startRhythm(id, 'palco');
      });
            if (btn(l, H - 20, 70, 16, '◀ MAPA', '#404860')) go('map');
    }
  },
};
// miniaturas do mapa: cada parada mostra o cenário da própria fase
let MAPA = null; const DIM = new Map();
function dimmed(im) { if (!DIM.has(im)) { const [c, g] = mkCanvas(im.width, im.height); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(24,20,48,.78)'; g.fillRect(0, 0, c.width, c.height); DIM.set(im, c); } return DIM.get(im); }
function mapArt() {
  if (MAPA) return MAPA; const o = {};
  // ilhota: pedaço do chão da fase com enfeites dela em cima
  const isle = (key, n, list) => { const t = themeTiles(key), b = t.isle(n), h = 74, [c, g] = mkCanvas(Math.max(b.width, 60), h), X = (c.width - b.width) / 2 | 0; for (let [k, x, s = 1] of list) { const im = typeof k === 'number' ? t.props[k] : k; if (im !== k) s /= 2; g.drawImage(im, X + x, h - b.height + 10 - Math.round(im.height * s), Math.round(im.width * s), Math.round(im.height * s)); } g.drawImage(b, X, h - b.height); return c; };
  const casa = (w, h, x, ...a) => px(w, h, p => house(p, x, h - 2, ...a));
  o.rua = isle('rua', 3, [[1, -2, .7], [casa(56, 60, 6, 40, 30, '#f8c070', '#c84050', 0), 8, .6], [0, 36, .6]]);
  o.ferro = isle('ferro', 3, [[1, 2, .8], [5, 30, .7]]);
  o.garagem = isle('rua', 3, [[px(60, 50, p => { house(p, 6, 48, 44, 26, '#a8b8d8', '#e08020', 1); p.rect(11, 29, 24, 19, '#5a6478'); for (let k = 0; k < 5; k++) p.rect(11, 30 + k * 4, 24, 1, '#98a4bc'); }), 0, .8]]);
  o.jujuba = isle('jujuba', 3, [[0, -6, .7], [5, 14, .8], [3, 32, .8]]);
  o.magma = isle('magma', 3, [[px(60, 48, p => { const r = ramp('#703048'); p.poly([[2, 48], [22, 8], [36, 8], [58, 48]], (X, Y) => dith(r, .8 - X / 62, X, Y)); p.rect(22, 6, 14, 4, '#ff8a20'); p.rect(24, 5, 10, 2, '#ffe070'); p.line(28, 10, 24, 34, '#ff7a18', 3); p.line(32, 10, 38, 26, '#ffb030', 2); }), -2, .9]]);
  o.cristal = isle('cristal', 3, [[1, -4], [0, 12], [2, 34, .8]]);
  const badge = (c, f) => px(44, 40, p => { p.puff([[22, 24, 17, 13]], ramp(c)); f(p); });
  o.decolagem = px(50, 40, p => { p.puff([[14, 30, 10, 7], [26, 27, 12, 9], [38, 31, 10, 7]], [ '#7a90d0', '#a8bcec', '#dce8ff', '#ffffff']); p.poly([[25, 1], [33, 12], [33, 24], [17, 24], [17, 12]], (X, Y) => X < 22 ? '#ffffff' : X < 29 ? '#d8e0f0' : '#98a4c0'); p.poly([[25, 1], [31, 9], [19, 9]], '#f04048'); p.ell(25, 14, 3.5, 3.5, '#40c0f0'); p.poly([[17, 16], [11, 25], [17, 24]], '#f04048'); p.poly([[33, 16], [39, 25], [33, 24]], '#b02038'); p.rect(21, 24, 8, 4, '#ffb030'); p.rect(23, 26, 4, 5, '#ffe880'); });
  o.asteroides = px(52, 40, p => { const r = ramp('#a87850'); for (const [x, y, q] of [[18, 24, 13], [38, 15, 9], [40, 32, 6], [8, 9, 5]]) { p.puff([[x, y, q, q * .9], [x + q * .3, y + q * .2, q * .8, q * .8]], r); p.ell(x - q * .2, y + q * .1, q * .25, q * .2, r[0]); p.ell(x + q * .4, y - q * .3, q * .18, q * .16, r[0]); } });
  o.nebulosa = px(58, 40, p => { p.each(0, 0, 57, 39, (x, y) => { const dx = (x - 28) / 27, dy = (y - 20) / 17, d = Math.hypot(dx, dy); if (d > 1) return 0; const s = Math.sin(Math.atan2(dy, dx) * 2 + d * 7); return d < .2 ? '#ffffff' : s > -.1 - d * .2 ? dith(ramp(d < .5 ? '#ff80d0' : '#a050e0'), 1 - d * .8 + s * .2, x, y) : 0; }); }, null);
  o.nave = px(84, 46, p => { const r = ramp('#8a94b8'), g = ramp('#50e080'); p.puff([[42, 16, 17, 14]], g); p.each(4, 16, 80, 34, (x, y) => ((x - 42) / 38) ** 2 + ((y - 25) / 8.5) ** 2 < 1 ? dith(r, .9 - (y - 17) / 18 - (x - 42) / 200, x, y) : 0); for (let k = 0; k < 7; k++) p.rect(12 + k * 9, 25, 4, 3, k % 2 ? '#ffe040' : '#ff40c0'); p.poly([[30, 32], [54, 32], [48, 41], [36, 41]], (X) => X < 40 ? r[3] : r[1]); p.rect(38, 41, 8, 2, '#c0ffd0'); });
  o.belt = px(130, 80, p => { const r = ramp('#6a5048'); for (let i = 0; i < 26; i++) { const x = i * 5 + hash(i) * 6, y = 40 + Math.sin(i * .5) * 8 + (hash(i + 9) - .5) * 44, q = 1.5 + hash(i + 4) * 2.6; p.puff([[x, y, q]], r); } }, '#140c24');
  return MAPA = o;
}
function enterNode(i) {
  const nd = NODES[i]; if (!unlocked(i)) return;
  if (nd.type === 'plat') startPlat(i); else if (nd.type === 'ship') startShip(i); else go('garage');
}
function drawMachine(x, y, t) {
  R(bx, '#140c1c', x - 1, y - 1, 82, 112); ell(bx, '#140c1c', x + 40, y + 34, 37, 37);
  ell(bx, '#a0e8ff', x + 40, y + 34, 35, 35);
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + (t > 0 && t < .8 ? t * 10 : 0), rr = 8 + (i * 7) % 22; ell(bx, ['#ff4060', '#ffe040', '#40c0ff', '#a050ff', '#60e060'][i % 5], Math.round(x + 40 + Math.cos(a) * rr), Math.round(y + 44 + Math.sin(a) * rr * .6), 5, 5); }
  R(bx, '#ffffff', x + 20, y + 10, 6, 3);
  R(bx, '#e02838', x + 6, y + 66, 68, 44); R(bx, '#ff6070', x + 6, y + 66, 68, 3); R(bx, '#9a1428', x + 6, y + 106, 68, 4);
  R(bx, '#140c1c', x + 30, y + 86, 20, 16); R(bx, '#303040', x + 31, y + 87, 18, 14);
  R(bx, '#ffd030', x + 58, y + 74, 6, 6); R(bx, '#ffd030', x + 60 + Math.round(Math.cos(t * 8) * 5), y + 70 + Math.round(Math.sin(t * 8) * 5), 3, 3);
}
function drawCapsule(x, y, col) { x = Math.round(x); y = Math.round(y); ell(bx, '#140c1c', x, y, 11, 11); ell(bx, col, x, y, 10, 10); R(bx, '#ffffff', x - 10, y - 1, 20, 2); ell(bx, '#ffffff', x - 4, y - 5, 2, 2); }
function pull(n) {
  const cost = n === 10 ? 900 : 100; if (S.gems < cost) return;
  S.gems -= cost; const res = [];
  for (let i = 0; i < n; i++) {
    S.pity++; S.pulls++;
    const v = Math.random(); let rar = (S.pity >= 60 || v < .03) ? 3 : v < .2 ? 2 : 1;
    if (n === 10 && i === 9 && !res.some(r => r.p.rar >= 2) && rar < 2) rar = 2;
    if (rar === 3) S.pity = 0;
    const pool = PETS.filter(p => p.rar === rar && !p.noGacha), p = pool[Math.floor(Math.random() * pool.length)], had = S.pets[p.id] || 0;
    let note; if (!had) { S.pets[p.id] = 1; note = 'NOVO!'; } else if (had < 5) { S.pets[p.id]++; note = '+1★'; } else { S.gems += 20; note = '+20♦'; }
    if (!S.pet) S.pet = p.id;
    res.push({ p, note });
  }
  save(); GACHA = { res, t: 0, best: Math.max(...res.map(r => r.p.rar)), open: false }; sfx('pull'); go('summon');
}

window.onBack = function () {
  if (scene === 'play' || scene === 'ship' || scene === 'space') { if (RESULT) return true; PAUSED = !PAUSED; return true; }
  if (scene === 'rhythm') { if (RH && RH.st === 'play') rPause(!RH.paused); else if (RH && RH.st === 'intro') rLeave(); return true; }
  if (scene === 'title') return false;
  if (scene === 'summon' || scene === 'ending' || scene === 'cut') return true;
  go(scene === 'map' ? 'title' : 'map'); return true;
};

// ===== LOOP =====
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, .05); last = now; // rAF pode vir com tempo anterior ao inicial
  if (scene !== 'play') gt += dt;
  sceneT += dt;
  SCENES[scene].bg(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.imageSmoothingEnabled = false;
  const dX = Math.round(OX * DPR), dY = Math.round(OY * DPR), dW = Math.round(W * SC * DPR), dH = Math.round(H * SC * DPR);
  if (SCENES[scene].zoom) { // na transformação a câmera chega perto do Téo
    const o = P && P.trans, k = o ? 1 + .7 * clamp(o.t * 2, 0, 1) * clamp((TRANS_T - o.t) * 3, 0, 1) : 1, sw = VW / k, sh = VH / k, x = o ? clamp(P.x + 6 - L.cam - sw / 2, 0, VW - sw) : 0, y = o ? clamp(P.y + 8 - L.camY - sh / 2, 0, VH - sh) : 0;
    for (const c of [bgc, buf]) ctx.drawImage(c, x, y, sw, sh, dX, dY, dW, dH);
  }
  else ctx.drawImage(buf, dX, dY, dW, dH);
  ctx.setTransform(SC * DPR, 0, 0, SC * DPR, OX * DPR, OY * DPR);
  SCENES[scene].ui(dt);
  if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(0, 0, W, H); fade = Math.max(0, fade - dt * 4); }
  if (scene === 'title' || scene === 'cut') playMusic(scene === 'cut' ? 'fim' : 'title');
  if (scene === 'ending') playMusic('fim');
  musicTick();
  taps = [];
  requestAnimationFrame(frame);
}
Promise.race([(window.FONT_READY || Promise.resolve()).catch(() => { }), new Promise(r => setTimeout(r, 1500))]).then(() => requestAnimationFrame(frame));
window.__G = { get RH() { return RH; }, startRhythm, rPress, startSpace, get SP() { return SPC; }, get S() { return S; }, get P() { return P; }, get L() { return L; }, get SH() { return SH; }, get scene() { return scene; }, startPlat, startShip, buildRows, go, pull, enterNode };
