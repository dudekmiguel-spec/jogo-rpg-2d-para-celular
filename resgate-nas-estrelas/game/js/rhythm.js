'use strict';
// ===== BATALHAS DE RITMO: o cantor canta uma frase, o Téo repete. Notas caem; toque na hora certa. =====
// Cada frase tem 32 passos (semicolcheias de 2 compassos): número = grau da escala, "-" segura a nota, letra = nota dupla (A = 0, B = 1...).
// plano: a frase de cada trecho, na ordem. Minúscula = cantor, MAIÚSCULA = Téo, "+" na frente = os dois juntos.
const SONGS = {
  praca: { name: 'PRAÇA DO BEAT', bpm: 124, root: 55, scale: [0, 3, 5, 7, 10], prog: [0, 0, 3, 2], speed: 165, plano: 'a X b Y c Z a Y +d +e', f: {
    a: '0..0 ..2. 3..2 ..0. 0..0 ..2. 4--- ....', x: '0..0 ..2. 3..2 ..0. 5.4. 3.2. 0--- ....', b: '0.2. 3.2. 0.2. 5... 4.3. 2.3. 0-.. 2-..', y: '0.2. 3.2. 0.2. 5... 4.3. 2.0. 2.34 5---',
    c: '0... 3... 2.2. 0... 0... 3... 5.4. 3.2.', z: '0..3 ..0. 3..5 ..3. 5.4. 3.2. 0.2. 3---', d: '0.0. 2.2. 3.3. 5... 4.4. 3.3. 2.0. A...', e: '0.2. 0.3. 0.4. 0.5. 5.4. 3.2. 0.2. A---' } },
  docinho: { name: 'DOCINHO ESPACIAL', bpm: 140, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3], speed: 185, plano: 'a X b Y c Z a Y c Z +d +e', f: {
    a: '0.2. 4.2. 5... 4.2. 0.2. 4.5. 4--- ....', x: '0.2. 4.2. 5.5. 4.2. 0.2. 4.5. 7--- 4-..', b: '4.4. ..2. 4.4. ..5. 4.2. 0.2. 4.45 6---', y: '4.4. .42. 4.4. .45. 7.6. 5.4. 2.45 7---',
    c: '0.23 4... 3.10 2... 0.23 4.5. 7--- ....', z: '0.23 4.2. 3.10 2.4. 0.23 4.5. 7.6. 4---', d: '0.4. 2.4. 0.4. 2.5. 0.4. 2.4. 7.5. A---', e: '7.5. 4.2. 7.5. 4.2. 0.2. 4.5. 6.7. A..B' } },
  lava: { name: 'ROCK DE LAVA', bpm: 160, root: 52, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 6, 4], speed: 210, plano: 'a X b Y c Z a X b Z +d +e +d +e', f: {
    a: '0.0. 2.0. 3.0. 2... 0.0. 2.0. 5.4. 3...', x: '0.0. 2.0. 3.0. 2.3. 0.0. 2.0. 5.4. 3.23', b: '5..4 ..3. 5..4 ..2. 0.2. 3.4. 5--- 4---', y: '5.54 ..3. 5.54 ..2. 0.2. 3.4. 5.6. 7---',
    c: '0.20 2... 3.53 5... 4.64 6... 5.4. 3.2.', z: '0.20 2.0. 3.53 5.3. 4.64 6.4. 7.5. 4.2.', d: '0.2. 3.5. 4.3. 2.0. 0.2. 3.5. 7.6. 5.4.', e: '7.5. 3.0. 7.5. 3.0. 6.4. 2.0. 345. A--B' } },
  prisma: { name: 'PRISMA', bpm: 172, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6], speed: 230, plano: 'a X b Y c Z a X c Z b Y +d +e +d +e', f: {
    a: '0.2. 4.7. 4.2. 0... 1.3. 5.8. 5.3. 1...', x: '0.2. 4.7. 4.2. 0.4. 1.3. 5.8. 5.3. 7---', b: '7..5 ..4. 7..5 ..4. 2.4. 5.7. 9--- 7---', y: '7.75 ..4. 7.75 ..4. 2.45 6.7. 9... 7.54',
    c: '012. 321. 456. 765. 4.2. 0.2. 4.5. 7---', z: '012. 321. 456. 765. 012. 321. 4.5. 7---', d: '0.4. 2.6. 0.4. 2.6. 1.5. 3.7. 4.3. A---', e: '7.6. 5.4. 3.2. 1.0. 2.4. 5.7. A..B ..C.' } },
  colapso: { name: 'COLAPSO', bpm: 180, root: 50, scale: [0, 1, 3, 4, 6, 7, 9, 10], prog: [0, 1, 0, 6], speed: 255, plano: 'a X b Y c Z a Y c Z +d +e b Y a X +d +e', f: {
    a: '0.3. 1.2. 0.3. 1.2. 0.1. 2.3. 4.5. 6.7.', x: '0.3. 1.2. 0.3. 1.2. 0.1. 2.3. 456. 7.4.', b: '012. 012. 3.1. 2.0. 321. 321. 0.2. 1.3.', y: '012. 312. 3.1. 2.0. 321. 021. 0.2. 1.3.',
    c: '0..3 ..1. 2..0 ..3. 4.5. 6.7. A... B...', z: '0.03 ..1. 2.20 ..3. 4.5. 6.7. A.3. B.0.', d: '0.2. 1.3. 0.2. 1.3. 3.2. 1.0. 3.2. 1.0.', e: 'A... 012. B... 321. A... 456. B.B. A---' } },
};
for (const k in SONGS) { const g = SONGS[k]; g.key = k; g.plano = g.plano.split(' ').map(p => p[0] === '+' ? [2, p[1]] : p === p.toLowerCase() ? [0, p] : [1, p.toLowerCase()]); g.bars = g.plano.length * 2; }
const SINGERS = {
  zeca: { name: 'MC ZECA', node: 'rua', song: 'praca', spr: () => SPR.zeca, col: '#20c060', bg: ['#1a1040', '#3a1a70', '#ff6a3a'], voice: ['square', 0] },
  gloop: { name: 'DJ GLOOP', node: 'jujuba', song: 'docinho', spr: () => SPR.gloop, col: '#70e040', bg: ['#2a0a40', '#7a2aa0', '#ff70c0'], voice: ['sawtooth', 12] },
  brasa: { name: 'BRASA', node: 'magma', song: 'lava', spr: () => SPR.brasa, col: '#ff6020', bg: ['#1a0008', '#5a0a10', '#ff8020'], voice: ['sawtooth', 0] },
  lumi: { name: 'LUMI', node: 'cristal', song: 'prisma', spr: () => SPR.lumi, col: '#40e8f0', bg: ['#06041a', '#2a1870', '#40e8f0'], voice: ['triangle', 12] },
  sombra: { name: 'TÉO SOMBRIO', node: 'nave', song: 'colapso', spr: () => SPR.dark, col: '#ff2040', bg: ['#000000', '#200010', '#ff2040'], voice: ['sawtooth', -12], secret: true },
};
const REGULAR_SINGERS = ['zeca', 'gloop', 'brasa', 'lumi'];
const singerHere = nodeId => { const id = Object.keys(SINGERS).find(k => SINGERS[k].node === nodeId); if (!id) return null; if (SINGERS[id].secret && !REGULAR_SINGERS.every(k => S.rhy && S.rhy[k])) return null; return id; };
const LANE_COL = ['#c040ff', '#30c8ff', '#40e060', '#ff4060'], LANE_KEY = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
const RANK_GEMS = { S: 200, A: 120, B: 70, C: 40 };
let RH = null, SINGER_FACES = null;
function singerFaces() { if (!SINGER_FACES) SINGER_FACES = Object.fromEntries(Object.keys(SINGERS).map(k => [k, SINGERS[k].spr().face])); return SINGER_FACES; }

// setas com relevo: brilho em cima, miolo claro e contorno fino. k: 0 receptor, 1 nota, 2 acerto
function arrowSpr(col, dir, S_, k) {
  const t = new Tela(Math.round(22 * S_), Math.round(22 * S_)); t.sc(S_); t.mv(11, 11); t.rot([90, 180, 0, -90][dir]); const c = tone3(col), P_ = q => gP([[0, -9], [9, -.4], [6.4, 2.6], [3, -.4], [3, 8.4], [-3, 8.4], [-3, -.4], [-6.4, 2.6], [-9, -.4]].map(([x, y]) => [x * q, y * q + (q < 1 ? .4 : 0)])), F = P_(1);
  t.f(F, k ? c : tone3('#c4cdf0'), { sh: 0, hl: 0 }); t.f(P_(.66), k === 2 ? tone3('#ffffff') : k ? tone3(lit(col, 1.5)) : tone3('#39416e'), { nl: 1, sh: 0, hl: 0 }); t.f(P_(.36), k ? tone3('#ffffff') : tone3('#98a2d0'), { nl: 1, sh: 0, hl: 0 }); return t.img();
}
const ARROWS = { rec: [0, 1, 2, 3].map(i => arrowSpr('#8890b8', i, 1.4, 0)), note: LANE_COL.map((c, i) => arrowSpr(c, i, 1.4, 1)), hit: LANE_COL.map((c, i) => arrowSpr(c, i, 1.6, 2)), orec: [0, 1, 2, 3].map(i => arrowSpr('#8890b8', i, 1.05, 0)), onote: LANE_COL.map((c, i) => arrowSpr(c, i, 1.05, 1)), ohit: LANE_COL.map((c, i) => arrowSpr(c, i, 1.15, 2)) };

// ---------- áudio com hora marcada ----------
function rTone(t, f, dur, type, vol, out, slide) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f * (slide || 1), t); if (slide) o.frequency.exponentialRampToValueAtTime(f, t + .04);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02); return o;
}
function rNoise(t, dur, vol, type, freq, out) {
  if (!noiseBuf) noise(.01, 0); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
function rKick(t, out) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g); g.connect(out); o.start(t); o.stop(t + .22); }
// ---------- vozes: garganta (onda + ruído) passando por formantes; cada seta é uma sílaba ----------
const VOGAL = [[760, 1250, 2600], [430, 1950, 2700], [310, 2300, 3100], [470, 860, 2500]]; // a, ê, i, ô
const VOZ = {
  teo: { o: 0, g: 1.18, on: ['square', 'sawtooth'], ar: .05, cai: .72 },
  zeca: { o: -12, g: .82, on: ['sawtooth', 'triangle'], ar: .04, cai: .85 },
  gloop: { o: 0, g: 1.45, on: ['square', 'square'], ar: .02, cai: .5, bolha: 1 },
  brasa: { o: -12, g: .95, on: ['sawtooth', 'sawtooth'], ar: .09, cai: .9, rouca: 1 },
  lumi: { o: 0, g: 1.3, on: ['triangle', 'sawtooth'], ar: .14, cai: .97, coro: 1 },
  sombra: { o: -12, g: 1, on: ['square', 'sawtooth'], ar: .06, cai: .7, rouca: 1, anel: 1 },
};
function canto(t, midi, dur, quem, lane, out, vol = .1) {
  const V = VOZ[quem], f = mf(midi + V.o), v = VOGAL[lane], g = AC.createGain(), src = AC.createGain(), fim = t + dur; let entra = src; g.connect(out);
  if (V.rouca) { const ws = AC.createWaveShaper(); ws.curve = distCurve(); src.gain.value = .9; ws.connect(entra = AC.createGain()); src.connect(ws); entra.gain.value = .8; }
  const oscs = V.on.map((k, i) => { const o = AC.createOscillator(), q = AC.createGain(); o.type = k; o.detune.value = i ? 9 : -4; o.frequency.setValueAtTime(f * V.cai, t); o.frequency.exponentialRampToValueAtTime(f * 1.03, t + .035); o.frequency.exponentialRampToValueAtTime(f, t + .07); q.gain.value = i ? .55 : .8; o.connect(q); q.connect(src); o.start(t); o.stop(fim + .06); return o; });
  if (V.coro) { const o = AC.createOscillator(), q = AC.createGain(); o.type = 'sine'; o.frequency.value = f * 2; q.gain.value = .35; o.connect(q); q.connect(g); o.start(t); o.stop(fim + .06); }
  if (dur > .28 || V.bolha) { const l = AC.createOscillator(), q = AC.createGain(); l.frequency.value = V.bolha ? 13 : 6; q.gain.setValueAtTime(V.bolha ? 45 : 0, t); q.gain.linearRampToValueAtTime(V.bolha ? 45 : 28, t + Math.min(.25, dur)); l.connect(q); for (const o of oscs) q.connect(o.detune); l.start(t); l.stop(fim + .06); }
  if (V.anel) { const l = AC.createOscillator(), q = AC.createGain(); l.type = 'square'; l.frequency.value = f / 2; q.gain.value = .45; l.connect(q); q.connect(entra.gain); l.start(t); l.stop(fim + .06); }
  v.forEach((ff, i) => { const b = filt('bandpass', ff * V.g, [5, 8, 9][i]), q = AC.createGain(); b.frequency.setValueAtTime(ff * V.g * (i ? .8 : .55), t); b.frequency.exponentialRampToValueAtTime(ff * V.g, t + .05); q.gain.value = [2.6, 1.7, .8][i]; entra.connect(b); b.connect(q); q.connect(g); });
  const lp = filt('lowpass', 700, .7), corpo = AC.createGain(); corpo.gain.value = .35; entra.connect(lp); lp.connect(corpo); corpo.connect(g);
  rNoise(t, .025, vol * V.ar * 9, 'bandpass', lane === 2 ? 3400 : 1500, out); // o "b/p" do começo da sílaba
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.setTargetAtTime(vol * .7, t + .03, .05); g.gain.setTargetAtTime(0, Math.max(t + .05, fim - .03), .016);
}

// ---------- instrumentos únicos de cada música (síntese na hora: FM, pluck, formantes, acid...) ----------
let DIST = null;
function distCurve() { if (DIST) return DIST; const n = 1025, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / 512 - 1; /* ímpar: silêncio continua silêncio */ c[i] = Math.tanh(x * 4); } return DIST = c; }
function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
function osc(type, f, t, dur) { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + dur + .05); return o; }
function filt(type, f, q = 1) { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
function synth(t, f, dur, kind, vol, out) {
  const g = AC.createGain(); g.connect(out);
  if (kind === 'fm' || kind === 'bell') { // sino/vidro: FM
    const c = osc('sine', f, t, dur), m = osc('sine', f * (kind === 'bell' ? 3.51 : 2), t, dur), mg = AC.createGain();
    mg.gain.setValueAtTime(f * (kind === 'bell' ? 4 : 2.2), t); mg.gain.exponentialRampToValueAtTime(f * .05, t + dur); m.connect(mg); mg.connect(c.frequency); c.connect(g); env(g, t, .004, vol, dur);
  } else if (kind === 'pluck') { // corda dedilhada: dente-de-serra com filtro que fecha rápido
    const o = osc('sawtooth', f, t, dur), lp = filt('lowpass', 6000, 2); lp.frequency.setValueAtTime(7000, t); lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * 1.5), t + dur * .6); o.connect(lp); lp.connect(g); env(g, t, .002, vol, dur);
  } else if (kind === 'formA' || kind === 'formO') { // "voz" com formantes (vogal A ou O)
    const o = osc('sawtooth', f, t, dur), v = osc('sine', 5.5, t, dur), vg = AC.createGain(); vg.gain.value = f * .015; v.connect(vg); vg.connect(o.frequency);
    for (const [ff, q, k] of kind === 'formA' ? [[800, 6, 1], [1200, 7, .7], [2600, 8, .25]] : [[450, 6, 1], [820, 7, .6], [2400, 8, .15]]) { const b = filt('bandpass', ff, q), bg = AC.createGain(); bg.gain.value = k * 3; o.connect(b); b.connect(bg); bg.connect(g); }
    env(g, t, .02, vol, dur);
  } else if (kind === 'chip') { // bolha 8-bit: quadrada + oitava, vibrato rápido
    for (const [m, k] of [[1, 1], [2, .4]]) { const o = osc('square', f * m, t, dur), v = osc('sine', 9, t, dur), vg = AC.createGain(); vg.gain.value = f * m * .02; v.connect(vg); vg.connect(o.frequency); const og = AC.createGain(); og.gain.value = k; o.connect(og); og.connect(g); }
    env(g, t, .005, vol * .6, dur);
  } else if (kind === 'guitar' || kind === 'power') { // guitarra distorcida (power = quinta junto)
    const ws = AC.createWaveShaper(); ws.curve = distCurve(); const lp = filt('lowpass', kind === 'power' ? 2200 : 3200, 1); ws.connect(lp); lp.connect(g);
    for (const m of kind === 'power' ? [1, 1.498, 2] : [1, 1.004]) { const o = osc('sawtooth', f * m, t, dur); o.connect(ws); }
    env(g, t, .004, vol * .5, dur);
  } else if (kind === 'super' || kind === 'pad') { // vários dentes-de-serra desafinados
    const lp = filt('lowpass', kind === 'pad' ? 1400 : 3000, 1); lp.connect(g); for (const d of [-14, 0, 13]) { const o = osc('sawtooth', f * Math.pow(2, d / 1200), t, dur); o.connect(lp); }
    env(g, t, kind === 'pad' ? dur * .3 : .01, vol * .45, dur);
  } else if (kind === 'organ') { for (const [m, k] of [[1, 1], [2, .5], [3, .3]]) { const o = osc('sine', f * m, t, dur), og = AC.createGain(); og.gain.value = k; o.connect(og); og.connect(g); } env(g, t, .005, vol * .7, dur); }
  else if (kind === 'acid') { // baixo ácido: filtro ressonante varrendo
    const o = osc('sawtooth', f, t, dur), lp = filt('lowpass', 2000, 14); lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(160, t + dur); o.connect(lp); lp.connect(g); env(g, t, .003, vol, dur);
  } else if (kind === 'sub808') { const o = osc('sine', f * 2, t, dur); o.frequency.exponentialRampToValueAtTime(f, t + .05); o.connect(g); env(g, t, .003, vol * 1.6, dur * 1.6); }
  else if (kind === 'slap') { const o = osc('triangle', f, t, dur), lp = filt('lowpass', 3000, 4); lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(300, t + .12); o.connect(lp); lp.connect(g); env(g, t, .002, vol * 1.3, dur); }
  else { const o = osc(kind, f, t, dur); o.connect(g); env(g, t, .006, vol, dur); }
}
function drum(t, d, out, kit) {
  if (d === 'kick') {
    const o = AC.createOscillator(), g = AC.createGain(), long = kit === 'funk' ? .45 : .2; o.frequency.setValueAtTime(kit === 'caos' ? 220 : 160, t); o.frequency.exponentialRampToValueAtTime(kit === 'funk' ? 42 : 48, t + .1);
    g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + long);
    if (kit === 'caos' || kit === 'rock') { const ws = AC.createWaveShaper(); ws.curve = distCurve(); o.connect(ws); ws.connect(g); } else o.connect(g);
    g.connect(out); o.start(t); o.stop(t + long + .05);
  } else if (d === 'clap') { for (const k of [0, .012, .024]) rNoise(t + k, .09, .18, 'bandpass', 1500, out); }
  else if (d === 'snap') { rNoise(t, .05, .25, 'highpass', 2500, out); synth(t, 1800, .03, 'sine', .08, out); }
  else if (d === 'snare') { rNoise(t, .18, .3, 'highpass', 1200, out); synth(t, 200, .08, 'triangle', .14, out); }
  else if (d === 'crash') rNoise(t, 1.1, .12, 'highpass', 5000, out);
  else if (d === 'rim') { synth(t, 1700, .04, 'square', .05, out); synth(t, 820, .05, 'triangle', .05, out); }
  else if (d === 'glitch') { rNoise(t, .04, .25, 'bandpass', 300 + Math.random() * 4000, out); }
  else if (d === 'hat') rNoise(t, .03, .05, 'highpass', 7500, out);
  else if (d === 'ohat') rNoise(t, .14, .05, 'highpass', 6500, out);
  else if (d === 'shaker') rNoise(t, .05, .045, 'bandpass', 6000, out);
  else if (d === 'tick') synth(t, 3520, .05, 'bell', .025, out);
}
// arranjo por música: bateria, baixo, acordes, voz do cantor
// k/s/h = bumbo, caixa e chimbal por semicolcheia; b = baixo (grau acima do acorde); a = acorde; p = arpejo
const ARR = {
  praca: { kit: 'funk', bass: 'sub808', chord: 'organ', arp: 'pluck', hats: 'hat', back: 'clap', k: 'x..x..x...x..x..', s: '...x..x.x..x..x.', h: 'x.xxx.x.x.xxx.x.', b: '0..0..0...3..0..', a: '..x...x...x...x.', p: '0...2..3..4...2.' },
  docinho: { kit: 'pop', bass: 'slap', chord: 'bell', arp: 'chip', hats: 'shaker', back: 'snap', k: 'x...x...x...x.x.', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx', b: '0.70..0.7.0.4.7.', a: '..x..x..x..x..x.', p: '0.2.4.7.4.2.4.2.' },
  lava: { kit: 'rock', bass: 'guitar', chord: 'power', arp: null, hats: 'ohat', back: 'snare', k: 'x.xx..x.x.xx..x.', s: '....x.......x...', h: 'x...x...x...x...', b: '0.000.0.0.000.3.', a: 'x..x..x...x.x...', p: '' },
  prisma: { kit: 'crystal', bass: 'acid', chord: 'pad', arp: 'bell', hats: 'hat', back: 'snare', k: 'x..x..x.x.x...x.', s: '....x..x.x..x...', h: 'x.x.x.x.x.xxx.x.', b: '0.0.7.0.0.7.0.4.', a: 'x...............', p: '0247420424742042' },
  colapso: { kit: 'caos', bass: 'acid', chord: 'super', arp: 'guitar', hats: 'glitch', back: 'snare', k: 'x.x.x.x.x.x.x.xx', s: '....x..x....x.xx', h: 'x.xxx.xxx.xxx.xx', b: '0070010700700170', a: 'x..x..x..x..x...', p: '0..1..0..4..3..1' },
};

// ---------- partitura ----------
function makeChart(sg) {
  const spb = 60 / sg.bpm, notes = [], n7 = sg.scale.length;
  const pitch = (st, d) => { let c = sg.prog[Math.floor(st / 16) % sg.prog.length]; if (c > n7 / 2) c -= n7; c += d; return sg.root + 12 + sg.scale[((c % n7) + n7) % n7] + 12 * Math.floor(c / n7); };
  sg.plano.forEach(([quem, f], sec) => {
    const F = sg.f[f].replace(/ /g, '');
    for (let i = 0; i < 32; i++) {
      const c = F[i]; if (c === '.' || c === '-') continue; const dupla = c >= 'A', d = dupla ? c.charCodeAt(0) - 65 : +c, st = sec * 32 + i, beat = st / 4; let n = 1; while (F[i + n] === '-') n++;
      for (const who of quem === 2 ? [0, 1] : [quem]) for (const k of dupla ? [0, 2] : [0]) notes.push({ t: beat * spb, beat, lane: (d + k) % 4, who, midi: pitch(st, d + k + (quem === 2 && who === 1 ? 2 : 0)), hit: false, res: null, len: n > 1 ? (n - .5) / 4 * spb : 0 });
    }
  });
  return notes;
}
const secAtual = now => { const p = RH.sg.plano[Math.floor(now / (RH.spb * 8))]; return p ? p[0] : 1; }; // 0 cantor, 1 Téo, 2 os dois
const durNota = n => Math.max(n.len, Math.min(.2, RH.spb * .42));

// ---------- fluxo ----------
function startRhythm(id, from) {
  const sg = SONGS[SINGERS[id].song];
  singerFaces(); FILA.length = 0; for (const [k, i] of CANTOS) adianta([() => quadroG(CORPO[id], k, i), () => quadroG('teo', k, i)]);
  RH = { id, from, sg, si: SINGERS[id], st: 'intro', notes: makeChart(sg), spb: 60 / sg.bpm, t0: 0, sched: 0, hp: 50, score: 0, combo: 0, maxCombo: 0,
    cnt: { p: 0, o: 0, b: 0, m: 0 }, pose: [null, null], poseT: [0, 0], flash: [0, 0, 0, 0], recCol: [null, null, null, null], judge: null, judgeT: 0, fx: [], cam: 0, zoom: 1, lastBeat: -9, poseAt: [0, 0], lastSec: -1, banner: null, paused: false };
  palcoSom();
  track = null; go('rhythm');
}
function palcoSom() { if (!AC || RH.bus) return; const c = AC.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; c.attack.value = .004; c.release.value = .12; c.connect(master); RH.bus = AC.createGain(); RH.bus.gain.value = .9; RH.bus.connect(c); RH.lim = c; }
const rClock = () => AC ? AC.currentTime : performance.now() / 1000;
const rLat = () => (AC ? (AC.outputLatency || AC.baseLatency || 0) : 0) + (S.rhyOff || 0) / 1000;
const rNow = () => rClock() - RH.t0 - rLat(); // tempo da música que o jogador está OUVINDO
function rBegin() {
  initAudio(); palcoSom();
  for (const n of RH.notes) { n.hit = false; n.res = null; n.hold = false; }
  Object.assign(RH, { st: 'play', t0: rClock() + RH.spb * 4 + .2, sched: -16, hp: 50, score: 0, combo: 0, maxCombo: 0, cnt: { p: 0, o: 0, b: 0, m: 0 }, lastSec: -1, end: RH.sg.bars * 4 * RH.spb + 1.2 });
}
function rSchedule() { // a banda toca por semicolcheia, um pouco à frente
  if (!AC || !RH.bus) return;
  const sg = RH.sg, q = RH.spb / 4, out = RH.bus, A = ARR[sg.key], kit = A.kit, sc = sg.scale, deg = d => sg.root + sc[d % sc.length] + 12 * Math.floor(d / sc.length), fim = sg.bars * 16;
  while (RH.sched <= fim && RH.t0 + RH.sched * q < AC.currentTime + .2) {
    const st = RH.sched++, t = RH.t0 + st * q, i = st & 15, bar = st >> 4;
    if (st < 0) { if (st % 4 === 0) rTone(t, st === -4 ? 1320 : 880, .08, 'square', .06, out); continue; }
    if (st === fim) { drum(t, 'kick', out, kit); drum(t, 'crash', out, kit); break; }
    const c = sg.prog[bar % sg.prog.length], virada = bar % 4 === 3 && i > 11, junto = sg.plano[bar >> 1][0] === 2;
    if (A.k[i] === 'x' && !virada) drum(t, 'kick', out, kit);
    if (A.s[i] === 'x' || virada) drum(t, virada && i % 2 ? 'snare' : A.back, out, kit);
    if (A.h[i] === 'x') drum(t, A.hats, out, kit); if (junto && i % 4 === 2) drum(t, 'ohat', out, kit);
    if (i === 0 && bar % 4 === 0) drum(t, 'crash', out, kit);
    const b = A.b[i]; if (b !== '.') synth(t, mf(deg(c + +b) - 12), q * (A.bass === 'sub808' ? 3.2 : 1.7), A.bass, A.bass === 'guitar' ? .17 : .2, out);
    if (A.a[i] === 'x') { if (A.chord === 'power') synth(t, mf(deg(c)), q * 2.6, 'power', .11, out); else for (const d of [0, 2, 4]) synth(t, mf(deg(c + d) + 12), A.chord === 'pad' ? RH.spb * 3.8 : q * 1.6, A.chord, .042, out); }
    if (A.arp && A.p[i] !== '.' && (bar & 2 || junto)) synth(t, mf(deg(c + +A.p[i]) + 24), q * 1.5, A.arp, A.arp === 'guitar' ? .034 : .044, out);
    for (const n of RH.notes) if (n.who === 0 && Math.round(n.beat * 4) === st) canto(RH.t0 + n.t, n.midi, durNota(n), RH.id, n.lane, out, .135); // o cantor canta sozinho a parte dele
  }
}
function rPress(lane) {
  if (!RH || RH.st !== 'play' || RH.paused) return;
  RH.flash[lane] = .12; const now = rNow();
  let best = null, bd = .14;
  for (const n of RH.notes) { if (n.who !== 1 || n.hit || n.res) continue; const d = Math.abs(n.t - now); if (n.lane === lane && d < bd) { bd = d; best = n; } if (n.t - now > .3) break; }
  if (!best) return;
  best.hit = true; const res = bd < .05 ? 'p' : bd < .09 ? 'o' : 'b'; best.res = res; RH.cnt[res]++;
  RH.combo++; RH.maxCombo = Math.max(RH.maxCombo, RH.combo); RH.score += ({ p: 350, o: 200, b: 100 })[res] * (1 + Math.min(RH.combo, 100) / 100) | 0;
  RH.hp = Math.min(100, RH.hp + ({ p: 2.5, o: 2, b: 1 })[res]);
  RH.judge = res; RH.judgeT = .5; RH.pose[1] = lane; RH.poseT[1] = Math.max(.3, best.len); RH.poseAt[1] = 0; best.hold = best.len > 0; RH.pop = { r: res, c: RH.combo, t: 0, x: rnd(-6, 6) }; if (res !== 'b') RH.fx.push({ sp: lane, t: 0, big: res === 'p' }); RH.fx.push({ nt: lane, me: 1, t: 0, d: rnd(-1, 1) }); RH.recCol[lane] = LANE_COL[lane];
  if (AC && RH.bus) canto(AC.currentTime, best.midi, durNota(best), 'teo', lane, RH.bus, .13);
}
function rMiss(n) { n.res = 'm'; RH.cnt.m++; RH.combo = 0; RH.hp -= 7; RH.judge = 'm'; RH.judgeT = .5; RH.pose[1] = -1; RH.poseT[1] = .34; RH.poseAt[1] = 0; RH.pop = { r: 'm', c: 0, t: 0, x: 0 }; if (AC) canto(AC.currentTime, 50 + n.lane, .1, 'teo', 3, RH.bus || master, .06); if (RH.hp <= 0) { RH.hp = 0; RH.st = 'lose'; RH.bus && RH.bus.gain.setTargetAtTime(0, AC.currentTime, .05); } }
function rFinish() {
  const tot = RH.cnt.p + RH.cnt.o + RH.cnt.b + RH.cnt.m, acc = tot ? (RH.cnt.p + RH.cnt.o * .8 + RH.cnt.b * .5) / tot : 0;
  const rank = acc >= .95 ? 'S' : acc >= .85 ? 'A' : acc >= .7 ? 'B' : 'C', order = 'CBAS';
  S.rhy = S.rhy || {}; const prev = S.rhy[RH.id], better = !prev || order.indexOf(rank) > order.indexOf(prev);
  const gems = Math.round(RANK_GEMS[rank] * (better ? 1 : .25)) + Math.floor(RH.score / 1000);
  S.gems += gems; if (better) S.rhy[RH.id] = rank;
  let pet = null; if (RH.si.secret && !S.pets.eco) { S.pets.eco = 1; pet = 'eco'; }
  let sup = false; if (superUnlocked() && !S.supNotaA) { S.supNotaA = true; sup = true; } // última nota A que faltava: libera a Supernova
  save(); sfx(rank === 'S' ? 'ssr' : 'win');
  RH.st = 'result'; RH.res = { acc, rank, gems, better, pet, sup };
}
function rLeave() { if (RH.bus) { try { RH.bus.disconnect(); RH.lim.disconnect(); } catch (e) { } } const from = RH.from; RH = null; if (L && P) P.s = pstats(); if (from === 'play' && L) { go('play'); track = null; playMusic(L.th.music); } else go('map'); }
function rUpdate(dt) {
  if (!RH) return;
  if (RH.st === 'play' && !RH.paused) {
    rSchedule();
    const now = rNow();
    for (const n of RH.notes) {
      if (n.res || n.t > now + .02) continue;
      if (n.who === 0 && n.t <= now) { n.res = 'o'; RH.pose[0] = n.lane; RH.poseT[0] = Math.max(.3, n.len); RH.poseAt[0] = 0; RH.hitO = RH.hitO || [0, 0, 0, 0]; RH.hitO[n.lane] = Math.max(.14, n.len); RH.fx.push({ nt: n.lane, me: 0, t: 0, d: rnd(-1, 1) }); }
      else if (n.who === 1 && now - n.t > .14) rMiss(n);
    }
    for (const n of RH.notes) if (n.hold) { if (now > n.t + n.len) n.hold = false; else if (laneHeld(n.lane)) { RH.hp = Math.min(100, RH.hp + dt * 5); RH.score += Math.round(dt * 420); RH.recCol[n.lane] = LANE_COL[n.lane]; RH.flash[n.lane] = .05; } else { n.hold = false; RH.poseT[1] = Math.min(RH.poseT[1], .08); } } // segurar a nota longa rende pontos e vida
    const bt = Math.floor(now / RH.spb); if (bt !== RH.lastBeat) { RH.lastBeat = bt; RH.zoom = bt % 4 === 0 ? 1.05 : 1.018; }
    const sec = Math.floor(now / (RH.spb * 8));
    if (sec !== RH.lastSec && sec >= 0 && sec < RH.sg.plano.length) { const v = RH.sg.plano[sec][0], antes = sec ? RH.sg.plano[sec - 1][0] : -1; RH.lastSec = sec; if (v !== antes) RH.banner = { s: v === 2 ? 'OS DOIS!' : v ? 'SUA VEZ!' : 'VEZ ' + (RH.id === 'brasa' || RH.id === 'lumi' ? 'DA ' : 'DO ') + RH.si.name, t: 1.2, c: v ? '#ffe040' : RH.si.col }; }
    if (RH.st === 'play' && now > RH.end) rFinish();
  }
  for (let i = 0; i < 4; i++) { RH.flash[i] -= dt; if (RH.flash[i] <= 0) RH.recCol[i] = null; }
  for (const k of [0, 1]) { RH.poseT[k] -= dt; RH.poseAt[k] += dt; } RH.judgeT -= dt; if (RH.pop) { RH.pop.t += dt; if (RH.pop.t > .8) RH.pop = null; } for (const f of RH.fx) f.t += dt; RH.fx = RH.fx.filter(f => f.t < (f.nt === undefined ? .28 : .9)); if (RH.hitO) RH.hitO = RH.hitO.map(v => v - dt); RH.zoom += (1 - RH.zoom) * Math.min(1, dt * 6); const alvo = RH.st !== 'play' ? 0 : [-24, 24, 0][secAtual(rNow())]; RH.cam += (alvo - RH.cam) * Math.min(1, dt * 3.2); if (RH.banner) { RH.banner.t -= dt; if (RH.banner.t <= 0) RH.banner = null; }
}
// ---------- desenho ----------
const REC_Y = H - 42, CORPO = { zeca: 'zeca', gloop: 'gloop', brasa: 'brasa', lumi: 'lumi', sombra: 'dark' };
const laneX = i => Math.round(W * .68 + (i - 1.5) * 34), laneO = i => Math.round(W * .32 + (i - 1.5) * 25); // Téo na direita, cantor na esquerda
const laneHeld = i => touches.some(p => p.y > 46 && clamp(Math.floor(p.x / (W / 4)), 0, 3) === i) || Object.keys(LANE_KEY).some(c => LANE_KEY[c] === i && keys[c]);
const PALCO = { zeca: ['rua', 'rgba(16,6,60,.46)', ['#40ff90', '#ffe040']], gloop: ['jujuba', 'rgba(60,6,80,.38)', ['#ff70d0', '#80f0ff']], brasa: ['magma', 'rgba(40,0,10,.30)', ['#ff8020', '#ffe040']], lumi: ['cristal', 'rgba(8,6,70,.36)', ['#50f0ff', '#c070ff']], sombra: ['nave', 'rgba(30,0,14,.58)', ['#ff2040', '#8020ff']] };
// caixas de som, treliça e tablado: pintados uma vez por cantor
const palcoArt = {};
function montaPalco(id) {
  const c1 = PALCO[id][2], w = W + 120, key = id + W; if (palcoArt[key]) return palcoArt[key]; const [c, g] = mkCanvas(w, H), y0 = 160;
  for (let x = 0; x < w; x += 16) { R(g, OUT, x, 0, 16, 13); R(g, '#8088b0', x, 1, 16, 2); R(g, '#565e88', x, 10, 16, 2); g.strokeStyle = '#6870a0'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 8, 3); g.lineTo(x + 16, 10); g.stroke(); }
  R(g, OUT, 0, y0 - 1, w, H); bands(g, ['#5a4a8a', '#4c3e7a', '#3e3268', '#302656'], w, 1); const col = ['#66559c', '#58488c', '#4a3c7c', '#3c306a']; for (let k = 0; k < 4; k++) R(g, col[k], 0, y0 + k * 6, w, 6); for (let x = -80; x < w + 80; x += 30) { g.strokeStyle = 'rgba(20,10,46,.7)'; g.beginPath(); g.moveTo(w / 2 + (x - w / 2) * .92, y0); g.lineTo(w / 2 + (x - w / 2) * 1.12, y0 + 24); g.stroke(); } R(g, '#a898e0', 0, y0, w, 1);
  R(g, OUT, 0, y0 + 24, w, 16); R(g, '#1c1438', 0, y0 + 25, w, 14); for (let x = 4; x < w; x += 12) { R(g, OUT, x, y0 + 28, 8, 7); R(g, c1[(x / 12 | 0) % 2], x + 1, y0 + 29, 6, 5); R(g, '#ffffff', x + 1, y0 + 29, 2, 1); } R(g, '#0c0820', 0, y0 + 40, w, H);
  return palcoArt[key] = c;
}
function caixaSom(x, y, h, p, col) { // coluna de alto-falantes que pulsa
  for (let k = 0; k < h; k++) { const Y = y - (k + 1) * 36; R(bx, OUT, x - 17, Y - 1, 34, 38); R(bx, '#3a3458', x - 16, Y, 32, 36); R(bx, '#544c7c', x - 16, Y, 32, 1); R(bx, '#262040', x - 14, Y + 2, 28, 32); for (const [q, rr] of [[9, 5], [23, 9]]) { const r = rr + p * (rr > 6 ? 1.6 : .8); ell(bx, OUT, x, Y + q, r + 1, r + 1); ell(bx, '#5a5480', x, Y + q, r, r); ell(bx, '#1c1830', x, Y + q, r * .74, r * .74); ell(bx, col, x, Y + q, r * .3, r * .3); } }
}
function rDraw() {
  const si = RH.si, id = RH.id, t = sceneT, now = RH.st === 'play' ? rNow() : t * .5, beat = RH.st === 'play' ? now / RH.spb : t * 2, bf = ((beat % 1) + 1) % 1, pul = Math.pow(1 - bf, 3), [tema, tint, luz] = PALCO[id], cam = RH.cam, z = RH.zoom, FY = 172;
  bx.imageSmoothingEnabled = false; bx.save(); bx.translate(W / 2, H * .62); bx.scale(z, z); bx.translate(-W / 2, -H * .62);
  drawBg(themeAssets(tema).bg, 300 + cam * .8, 0, t, bx); bx.fillStyle = tint; bx.fillRect(-20, -20, W + 40, H + 40);
  for (let k = 0; k < 4; k++) { const x = W * (.12 + k * .253) - cam * .5, a = Math.sin(t * .9 + k * 1.7) * .32, on = (Math.floor(beat) + k) % 2; bx.fillStyle = luz[k % 2] + (on ? '44' : '22'); bx.beginPath(); bx.moveTo(x - 4, 12); bx.lineTo(x + 4, 12); bx.lineTo(x + 4 + Math.sin(a) * 170 + 34, 176); bx.lineTo(x - 4 + Math.sin(a) * 170 - 34, 176); bx.fill(); }
  bx.drawImage(montaPalco(id), Math.round(-60 - cam), 0); bx.globalAlpha = .35 + pul * .5; for (let x = (Math.floor(beat) % 2) * 12 - 60; x < W + 60; x += 24) R(bx, luz[Math.floor(beat) % 2], Math.round(x + 5 - cam), 189, 6, 5); bx.globalAlpha = 1;
  for (let k = 0; k < 4; k++) { const x = Math.round(W * (.12 + k * .253) - cam * .5); R(bx, OUT, x - 6, 10, 12, 9); R(bx, '#4a5280', x - 5, 11, 10, 7); R(bx, luz[k % 2], x - 4, 16, 8, 2); }
  // meio do palco: colunas de som e o robô DJ na mesa
  const mx = Math.round(W * .505 - cam), pet = PET[S.pet || 'pipo'].spr, pk = 3, up = Math.abs(Math.sin(beat * 3.1416)) * 5; caixaSom(mx - 44, 164, 2, pul, luz[0]); caixaSom(mx + 44, 164, 2, pul, luz[1]);
  bx.drawImage(pet, Math.round(mx - pet.width * pk / 2), Math.round(146 - pet.height * pk - up), pet.width * pk, pet.height * pk); R(bx, OUT, mx - 27, 139, 54, 28); R(bx, '#4a3c86', mx - 26, 140, 52, 26); R(bx, '#8a78d8', mx - 26, 140, 52, 2); for (const d of [-13, 13]) { ell(bx, OUT, mx + d, 141, 9, 3); ell(bx, '#2a2440', mx + d, 140, 8, 2.4); R(bx, luz[0], mx + d + Math.round(Math.cos(t * 9) * 5), 139, 2, 1); } for (let k = 0; k < 6; k++) { const h = 3 + Math.abs(Math.sin(beat * 2.2 + k * 1.3)) * 12; R(bx, luz[k % 2], mx - 20 + k * 7, Math.round(163 - h), 5, Math.round(h)); }
  // os cantores
  const quem = (w, corpo, x, fl) => { const p = RH.pose[w], on = RH.poseT[w] > 0 && p !== null, a = RH.poseAt[w], map = fl ? ['R', 'D', 'U', 'L'] : ['L', 'D', 'U', 'R']; let im, dy = 0;
    if (on && p < 0) im = quadroG(corpo, 'miss', a < .12 ? 0 : 1); else if (on) { im = quadroG(corpo, map[p], a < .05 ? 0 : a < .2 || RH.poseT[w] > .12 ? 1 : 2); dy = 0; } else im = quadroG(corpo, 'idle', Math.floor(bf * 6) % 6);
    bx.fillStyle = 'rgba(10,4,30,.45)'; bx.beginPath(); bx.ellipse(x, FY, 34, 5, 0, 0, 7); bx.fill(); bx.save(); bx.translate(Math.round(x), FY + dy); if (fl) bx.scale(-1, 1); const q = on && p >= 0 ? Math.max(0, .06 - a) * 1.2 : 0; bx.scale(1 + q, 1 - q); bx.drawImage(im, -95, -160); bx.restore(); };
  const x0 = Math.round(Math.max(SAFE_L + 44, W * .115) - cam * .5), x1 = Math.round(Math.min(W - SAFE_R - 40, W * .91) - cam * .5); quem(0, CORPO[id], x0, false); quem(1, 'teo', x1, true);
  for (const f of RH.fx) if (f.nt !== undefined) { const k = f.t / .9, x = f.me ? x1 - 26 - k * 30 : x0 + 26 + k * 30; txt(k % .3 < .15 ? '♪' : '♫', x + f.d * 14, 92 - k * 46 + Math.sin(f.t * 9) * 3, 16, LANE_COL[f.nt], 'center', bx); }
  bx.restore();
  // plateia na frente, com braços e bastões de luz
  for (let i = 0; i < Math.ceil(W / 17) + 1; i++) { const x = i * 17 - 4 - (cam * 1.5 % 17), b = Math.abs(Math.sin((beat + (i % 3) * .16) * 3.1416)) * 4, y = H - 9 - (i * 7 % 5) - b; bx.fillStyle = '#0a0618'; bx.beginPath(); bx.arc(x, y, 6, 0, 7); bx.fill(); bx.fillRect(x - 8, y + 5, 16, 20); if (i % 2) { const a = Math.sin(beat * 3.1416 + i) * .4; bx.strokeStyle = '#0a0618'; bx.lineWidth = 3; bx.beginPath(); bx.moveTo(x + 6, y + 8); bx.lineTo(x + 9 + a * 6, y - 9); bx.stroke(); bx.strokeStyle = luz[i % 4 > 1 ? 1 : 0]; bx.lineWidth = 2; bx.beginPath(); bx.moveTo(x + 9 + a * 6, y - 9); bx.lineTo(x + 9 + a * 14, y - 18); bx.stroke(); } }
  if (si.secret) { bx.fillStyle = `rgba(255,0,40,${.07 + pul * .08})`; bx.fillRect(0, 0, W, H); if (Math.random() < .05) { const y = Math.floor(Math.random() * H); bx.drawImage(buf, 0, y, W, 6, rnd(-8, 8), y, W, 6); } }
}
function rUi() {
  const si = RH.si, l = SAFE_L + 6, r = W - SAFE_R - 6;
  if (RH.st === 'intro') {
    // apresentação animada: raio no meio, os dois entram correndo e uma seta mostra como joga
    const t = sceneT, e = 1 - Math.pow(1 - clamp(t * 1.8, 0, 1), 3), sl = (1 - e) * W, z = t > .55 ? 1 + Math.max(0, .9 - t) * 4 : 0, tri = (c, p) => { ctx.fillStyle = c; ctx.beginPath(); p.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill(); };
    tri(shade(si.col, -70), [[-sl, 0], [W * .58 - sl, 0], [W * .42 - sl, H], [-sl, H]]); tri('#2848c0', [[W * .58 + sl, 0], [W + sl, 0], [W + sl, H], [W * .42 + sl, H]]);
    for (let k = 0; k < 9; k++) { ctx.fillStyle = 'rgba(255,255,255,.10)'; const y = (k * 31 + t * 90) % (H + 20) - 10; ctx.fillRect(-sl, y, W * .4, 5); ctx.fillRect(W * .6 + sl, H - y, W * .4, 5); }
    ctx.imageSmoothingEnabled = false; const bt = Math.floor(t * 4) % 2, qi = Math.floor(t * 9) % 6; ctx.drawImage(quadroG(CORPO[RH.id], bt ? 'idle' : 'R', bt ? qi : 1), W * .2 - 95 - sl, 8); ctx.save(); ctx.translate(W * .8 + 95 + sl, 8); ctx.scale(-1, 1); ctx.drawImage(quadroG('teo', bt ? 'idle' : 'R', bt ? qi : 1), 0, 0); ctx.restore();
    if (z) txt('VS', W / 2, 62, Math.round(32 * z), '#ffe040', 'center'); txt(si.name, W * .2 - sl, 16, 8, '#ffffff', 'center'); txt('♪ ' + RH.sg.name, W / 2, 16, 8, '#ffffff', 'center'); const best = S.rhy && S.rhy[RH.id]; if (best) txt(best, W * .8 + sl, 20, 24, '#ffe040', 'center');
    if (t > .9) { const q = (t % 1.4) / 1.1, x = W / 2, hit = q > .8 && q < 1.1; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x - 14, 84, 28, 74); ctx.drawImage(ARROWS.orec[2], x - 11, 133); if (q < .82) ctx.drawImage(ARROWS.onote[2], x - 11, 84 + q * 60); if (hit) ctx.drawImage(ARROWS.ohit[2], x - 12, 132); ell(ctx, '#ffe0b8', x + 16, 152 - (hit ? 4 : 0), 6, 6); ctx.fillStyle = '#ffe0b8'; ctx.fillRect(x + 13, 154 - (hit ? 4 : 0), 7, 14); }
    if (btn(W / 2 - 46, 174, 92, 30, '▶', '#20a050', 16) || pressedKey('Enter')) rBegin();
    if (btn(SAFE_L + 8, H - 26, 40, 18, '◀', '#404860')) rLeave();
    txt((S.rhyOff || 0) + 'ms', W - SAFE_R - 50, H - 16, 8, '#c8d0ff', 'center'); if (btn(W - SAFE_R - 98, H - 24, 18, 16, '-', '#505878')) { S.rhyOff = (S.rhyOff || 0) - 10; save(); } if (btn(W - SAFE_R - 24, H - 24, 18, 16, '+', '#505878')) { S.rhyOff = (S.rhyOff || 0) + 10; save(); }
    return;
  }
  // faixas e setas: cantor na esquerda (menor), Téo na direita
  const now = RH.st === 'play' ? rNow() : 0, sp = RH.sg.speed, C = im => im.width / 2, seta = (im, x, y) => ctx.drawImage(im, x - C(im), y - C(im)); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(6,2,24,.42)'; ctx.fillRect(laneX(0) - 19, 0, laneX(3) - laneX(0) + 38, H); ctx.fillStyle = 'rgba(6,2,24,.28)'; ctx.fillRect(laneO(0) - 14, 0, laneO(3) - laneO(0) + 28, H);
  for (let i = 0; i < 4; i++) { if (RH.recCol[i]) { ctx.fillStyle = LANE_COL[i] + '38'; ctx.fillRect(laneX(i) - 16, 0, 32, REC_Y); } const pr = RH.flash[i] > 0; if (RH.recCol[i]) seta(ARROWS.hit[i], laneX(i), REC_Y); else { ctx.save(); ctx.translate(laneX(i), REC_Y); if (pr) ctx.scale(.88, .88); ctx.drawImage(ARROWS.rec[i], -C(ARROWS.rec[i]), -C(ARROWS.rec[i])); ctx.restore(); } seta(RH.hitO && RH.hitO[i] > 0 ? ARROWS.ohit[i] : ARROWS.orec[i], laneO(i), REC_Y); }
  for (const n of RH.notes) { const me = n.who === 1, x = me ? laneX(n.lane) : laneO(n.lane), y = REC_Y - (n.t - now) * sp, ye = y - (n.len || 0) * sp; if (ye > H + 20 || y < -24) continue;
    if (n.len) { const vivo = me ? !n.res || n.hold : now < n.t + n.len, a = n.res && n.res !== 'm' ? Math.min(y, REC_Y) : y, w = me ? 10 : 7; if (vivo && a > ye) { ctx.fillStyle = '#140a2c'; ctx.fillRect(x - w / 2 - 1, ye - 1, w + 2, a - ye + 1); ctx.fillStyle = LANE_COL[n.lane]; ctx.fillRect(x - w / 2, ye, w, a - ye); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x - w / 2 + 1, ye, 2, a - ye); } else if (me && n.res && n.res !== 'm' && now < n.t + n.len) { ctx.fillStyle = 'rgba(120,120,150,.4)'; ctx.fillRect(x - w / 2, ye, w, Math.min(y, REC_Y) - ye); } }
    if (n.res && (me || n.res !== 'm')) continue; seta(me ? ARROWS.note[n.lane] : ARROWS.onote[n.lane], x, y); }
  for (const f of RH.fx) if (f.sp !== undefined) { const k = f.t / .28, x = laneX(f.sp), r0 = 12 + k * (f.big ? 20 : 12); ctx.globalAlpha = 1 - k; for (let q = 0; q < 8; q++) { const a = q * .785 + .4; ctx.fillStyle = q % 2 ? '#ffffff' : LANE_COL[f.sp]; const s_ = (1 - k) * (f.big ? 6 : 4); ctx.fillRect(x + Math.cos(a) * r0 - s_ / 2, REC_Y + Math.sin(a) * r0 - s_ / 2, s_, s_); } ctx.strokeStyle = LANE_COL[f.sp]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, REC_Y, r0 * .8, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  // zonas de toque (4 faixas da tela inteira)
  for (let i = 0; i < 4; i++) { const zx = i * W / 4; ctx.fillStyle = RH.flash[i] > 0 ? LANE_COL[i] + '66' : LANE_COL[i] + '26'; ctx.fillRect(zx + 1, H - 15, W / 4 - 2, 14); ctx.drawImage(ARROWS.onote[i], zx + W / 8 - 6, H - 14, 12, 12); }
  // vida (cabo de guerra)
  const bw = 190, bx0 = W / 2 - bw / 2, sp0 = bx0 + bw * (1 - RH.hp / 100), bk = 1 + (RH.zoom - 1) * 5, fz = 24 * bk;
  ctx.fillStyle = '#000'; ctx.fillRect(bx0 - 1, 8, bw + 2, 8); ctx.fillStyle = si.col; ctx.fillRect(bx0, 9, bw, 6); ctx.fillStyle = '#3090ff'; ctx.fillRect(sp0, 9, bx0 + bw - sp0, 6);
  ctx.imageSmoothingEnabled = false; ctx.save(); if (RH.hp > 80) ctx.globalAlpha = .7; ctx.drawImage(SINGER_FACES[RH.id], sp0 - fz + 1, 12 - fz / 2, fz, fz); ctx.restore(); ctx.save(); ctx.translate(sp0 + fz - 1, 12 - fz / 2); ctx.scale(-1, 1); ctx.drawImage(RH.hp < 22 ? cara(SPR.boy.hurt) : SPR.boy.face, 0, 0, fz, fz); ctx.restore();
  txt(RH.score + '', W / 2, 32, 8, '#ffffff', 'center');
  if (btn(r - 22, 26, 22, 16, 'II', '#404860')) rPause(true);
  if (RH.pop) { const p = RH.pop, k = p.t, y = 74 - 60 * k + 120 * k * k, z = 1 + Math.max(0, .1 - k) * 4; ctx.globalAlpha = clamp((.8 - k) * 4, 0, 1); txt({ p: 'PERFEITO!', o: 'ÓTIMO!', b: 'BOM', m: 'ERROU' }[p.r], W / 2 + p.x, y, Math.round(12 * z), { p: '#ffe040', o: '#60ff90', b: '#80c0ff', m: '#ff4060' }[p.r], 'center'); if (p.c > 2) txt(p.c + '', W / 2 + p.x, y + 18, Math.round(16 * z), '#ffffff', 'center'); ctx.globalAlpha = 1; }
  if (RH.st === 'play') { const b = -now / RH.spb; if (b > 0 && b <= 4) txt(['VAI!', '1', '2', '3'][Math.ceil(b) - 1], W / 2, 100, 24, '#ffffff', 'center'); }
  if (RH.banner) txt(RH.banner.s, W / 2, 50, 8, RH.banner.c, 'center');
  if (RH.paused) { pauseUi(() => { rPause(false); if (RH.bus) RH.bus.gain.value = 0; rLeave(); }); if (!PAUSED) rPause(false); }
  if (RH.st === 'lose') {
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(0, 0, W, H); txt('VOCÊ PERDEU!', W / 2, 80, 16, '#ff4060', 'center'); txt(si.name + ' VENCEU ESSA...', W / 2, 104, 8, '#ffffff', 'center');
    if (btn(W / 2 - 130, 140, 120, 26, 'DE NOVO', '#20a050')) { if (RH.bus) RH.bus.gain.value = .9; rBegin(); }
    if (btn(W / 2 + 10, 140, 120, 26, 'VOLTAR', '#a02838')) rLeave();
  }
  if (RH.st === 'result') {
    const q = RH.res, t = (q.t = (q.t || 0) + .0167), z = t > .5 ? 1 + Math.max(0, .75 - t) * 6 : 0, col = { S: '#ffe040', A: '#60ff90', B: '#80c0ff', C: '#ff90c0' }[q.rank]; ctx.fillStyle = `rgba(6,2,24,${Math.min(.72, t * 2)})`; ctx.fillRect(0, 0, W, H);
    for (let k = 0; k < 14; k++) { const a = t * .5 + k * .449; ctx.fillStyle = 'rgba(255,240,150,.13)'; ctx.beginPath(); ctx.moveTo(W * .28, 90); ctx.lineTo(W * .28 + Math.cos(a) * 320, 90 + Math.sin(a) * 320); ctx.lineTo(W * .28 + Math.cos(a + .2) * 320, 90 + Math.sin(a + .2) * 320); ctx.fill(); }
    ctx.imageSmoothingEnabled = false; const up = Math.floor(t * 5) % 2; drawGente(ctx, q.sup && t > 2.2 ? quadro('super', 'paira', t * 9) : quadro('teo', 'viva', t * 26), W * .72, 150, 2.2); if (z) txt(q.rank, W * .28, 88, Math.round(72 * z), col, 'center');
    const c = RH.cnt, tot = c.p + c.o + c.b + c.m || 1; let x0 = W / 2 - 110; for (const [n, cc] of [[c.p, '#ffe040'], [c.o, '#60ff90'], [c.b, '#80c0ff'], [c.m, '#ff4060']]) { const w = 220 * n / tot * clamp(t - .8, 0, 1); ctx.fillStyle = cc; ctx.fillRect(x0, 148, w, 7); x0 += w; }
    if (t > 1.3) { drawSprUi(SPR.gem, W / 2 - 58, 6, 2); txt('+' + q.gems, W / 2 - 36, 15, 16, '#80f0ff'); }
    if (t > 1.7 && q.pet) drawSprUi(PET.eco.spr, W * .5 - 20, 40 + Math.sin(t * 5) * 4, 4); if (q.sup && t > 2.2) { const k = Math.floor(t * 6) % 2; ctx.globalAlpha = .8; ctx.drawImage(AURA[Math.floor(t * 12) % 3], W * .72 - 96, -30, 192, 216); ctx.globalAlpha = 1; drawGente(ctx, quadro('super', 'explode', 3 + k), W * .72, 150, 2.2); }
    if (t > 1.6) Object.keys(SINGERS).forEach((id, i) => { const on = notaA(id), x = SAFE_L + 10 + i * 21; ctx.globalAlpha = on ? 1 : .35; ctx.drawImage(on ? SINGER_FACES[id] : dimmed(SINGER_FACES[id]), x, 172, 20, 20); ctx.globalAlpha = 1; txt(on ? '★' : 'A', x + 10, 200, 8, on ? '#ffe040' : '#8088a8', 'center'); }); // todos com ★ = Supernova
    if (btn(W / 2 - 60, 172, 84, 26, 'DE NOVO', '#3050c8', 8)) rBegin();
    if (btn(W / 2 + 34, 172, 120, 26, '▶', '#20a050', 16)) rLeave();
  }
}
function rPause(on) { if (!RH) return; RH.paused = on; PAUSED = on; if (AC) { if (on) AC.suspend(); else AC.resume(); } }
// entrada com o horário do toque (multitoque: cada dedo numa faixa)
cv.addEventListener('touchstart', e => { if (scene !== 'rhythm' || !RH || RH.st !== 'play') return; for (const t of e.changedTouches) { const p = toL(t.clientX, t.clientY); if (p.y > 46) rPress(clamp(Math.floor(p.x / (W / 4)), 0, 3)); } }, { passive: true });
cv.addEventListener('mousedown', e => { if (scene !== 'rhythm' || !RH || RH.st !== 'play') return; const p = toL(e.clientX, e.clientY); if (p.y > 46) rPress(clamp(Math.floor(p.x / (W / 4)), 0, 3)); });
addEventListener('keydown', e => { if (scene === 'rhythm' && !e.repeat && LANE_KEY[e.code] !== undefined) rPress(LANE_KEY[e.code]); });
