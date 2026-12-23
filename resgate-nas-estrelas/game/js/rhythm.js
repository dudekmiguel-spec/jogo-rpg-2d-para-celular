'use strict';
// ===== BATALHAS DE RITMO: o cantor canta uma frase, o Téo repete. Notas caem; toque na hora certa. =====
const SONGS = {
  praca: { name: 'PRAÇA DO BEAT', bpm: 96, root: 55, scale: [0, 2, 4, 7, 9], prog: [0, 3, 4, 3], bars: 16, dens: .42, sub: 2, speed: 120, style: 'funk' },
  docinho: { name: 'DOCINHO ESPACIAL', bpm: 116, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 5, 3, 4], bars: 16, dens: .52, sub: 2, speed: 140, style: 'pop' },
  lava: { name: 'ROCK DE LAVA', bpm: 136, root: 52, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 6, 4], bars: 20, dens: .58, sub: 2, speed: 160, style: 'rock' },
  prisma: { name: 'PRISMA', bpm: 148, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 3, 4, 6], bars: 20, dens: .5, sub: 4, speed: 180, style: 'pop' },
  colapso: { name: 'COLAPSO', bpm: 174, root: 50, scale: [0, 1, 3, 4, 6, 7, 9, 10], prog: [0, 1, 0, 6], bars: 24, dens: .66, sub: 4, speed: 220, style: 'caos' },
};
for (const k in SONGS) SONGS[k].key = k;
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

// setas (pra cima, giradas)
function arrowSpr(col, dir) {
  const rot = [-Math.PI / 2, Math.PI, 0, Math.PI / 2][dir], pts = [[9, 1.5], [16.5, 9], [12, 9], [12, 16.5], [6, 16.5], [6, 9], [1.5, 9]].map(([x, y]) => { const dx = x - 9, dy = y - 9; return [10 + dx * Math.cos(rot) - dy * Math.sin(rot), 10 + dx * Math.sin(rot) + dy * Math.cos(rot)]; });
  return art2(20, 20, g => pf3(g, col, SP(pts), 1.6));
}
const ARROWS = { note: LANE_COL.map((c, i) => arrowSpr(c, i)), rec: [0, 1, 2, 3].map(i => arrowSpr('#7880a8', i)), opp: LANE_COL.map((c, i) => arrowSpr(drk(c, 1.2), i)) };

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
function voice(t, midi, dur, kind, out, vol = .07) { synth(t, mf(midi + (kind[1] || 0)), dur, kind[0], vol, out); }

// ---------- instrumentos únicos de cada música (síntese na hora: FM, pluck, formantes, acid...) ----------
let DIST = null;
function distCurve() { if (DIST) return DIST; const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / n * 2 - 1; c[i] = Math.tanh(x * 4); } return DIST = c; }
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
const ARR = {
  praca: { kit: 'funk', bass: 'sub808', chord: 'organ', lead: 'formA', oct: 0, hats: 'hat', back: 'clap' },
  docinho: { kit: 'pop', bass: 'slap', chord: 'bell', lead: 'chip', oct: 12, hats: 'shaker', back: 'snap' },
  lava: { kit: 'rock', bass: 'guitar', chord: 'power', lead: 'guitar', oct: 0, hats: 'ohat', back: 'snare' },
  prisma: { kit: 'crystal', bass: 'sub808', chord: 'pad', lead: 'fm', oct: 12, hats: 'tick', back: 'rim' },
  colapso: { kit: 'caos', bass: 'acid', chord: 'super', lead: 'formO', oct: -12, hats: 'glitch', back: 'snare' },
};
const TEO_LEAD = 'pluck'; // a voz do Téo é sempre a mesma: dá pra reconhecer quem está cantando

// ---------- partitura gerada (sempre igual pra mesma música) ----------
function makeChart(sg) {
  const r = mulberry(sg.bpm * 13 + sg.bars), spb = 60 / sg.bpm, notes = [], secBeats = 8, nSec = sg.bars / 2;
  const pitchOf = (beat, lane) => { const deg = sg.prog[Math.floor(beat / 4) % sg.prog.length] + [0, 2, 4, 7][lane], sc = sg.scale; return sg.root + 12 + sc[deg % sc.length] + 12 * Math.floor(deg / sc.length); };
  let phrase = null;
  for (let sec = 0; sec < nSec; sec++) {
    const who = sec % 2, b0 = sec * secBeats;
    if (who === 0) { // frase nova do cantor
      phrase = []; let lane = Math.floor(r() * 4), run = 0;
      for (let st = 0; st < secBeats * sg.sub - sg.sub; st++) {
        const pos = st % sg.sub, w = pos === 0 ? 1.25 : pos === sg.sub / 2 ? .8 : .45, last = phrase[phrase.length - 1];
        if (r() > sg.dens * w) continue;
        if (last && pos !== 0 && st - last.st === 1 && sg.style !== 'caos' && r() < .6) continue; // poucas semicolcheias seguidas
        const jump = sg.style === 'caos' ? .55 : .3; let nl = r() < jump ? Math.floor(r() * 4) : clamp(lane + (r() < .5 ? -1 : 1), 0, 3);
        if (nl === lane && ++run > 2) { nl = (lane + 1 + Math.floor(r() * 3)) % 4; run = 0; } else if (nl !== lane) run = 0;
        lane = nl; phrase.push({ st, lane });
      }
      if (!phrase.length) phrase.push({ st: 0, lane: 0 });
    }
    const src = who === 0 ? phrase : phrase.map(n => r() < (sg.style === 'caos' ? .35 : .18) ? { st: n.st, lane: (n.lane + 1 + Math.floor(r() * 3)) % 4 } : n);
    for (const n of src) { const beat = b0 + n.st / sg.sub; notes.push({ t: beat * spb, beat, lane: n.lane, who, midi: pitchOf(beat, n.lane), hit: false, res: null }); }
  }
  return notes;
}

// ---------- fluxo ----------
function startRhythm(id, from) {
  const sg = SONGS[SINGERS[id].song];
  singerFaces();
  RH = { id, from, sg, si: SINGERS[id], st: 'intro', notes: makeChart(sg), spb: 60 / sg.bpm, t0: 0, sched: 0, hp: 50, score: 0, combo: 0, maxCombo: 0,
    cnt: { p: 0, o: 0, b: 0, m: 0 }, pose: [null, null], poseT: [0, 0], flash: [0, 0, 0, 0], recCol: [null, null, null, null], judge: null, judgeT: 0, lastSec: -1, banner: null, paused: false };
  if (AC) { RH.bus = AC.createGain(); RH.bus.gain.value = .9; RH.bus.connect(master); }
  track = null; go('rhythm');
}
const rClock = () => AC ? AC.currentTime : performance.now() / 1000;
const rLat = () => (AC ? (AC.outputLatency || AC.baseLatency || 0) : 0) + (S.rhyOff || 0) / 1000;
const rNow = () => rClock() - RH.t0 - rLat(); // tempo da música que o jogador está OUVINDO
function rBegin() {
  initAudio(); if (AC && !RH.bus) { RH.bus = AC.createGain(); RH.bus.gain.value = .9; RH.bus.connect(master); }
  for (const n of RH.notes) { n.hit = false; n.res = null; }
  Object.assign(RH, { st: 'play', t0: rClock() + RH.spb * 4 + .2, sched: -4, hp: 50, score: 0, combo: 0, maxCombo: 0, cnt: { p: 0, o: 0, b: 0, m: 0 }, lastSec: -1, end: RH.notes[RH.notes.length - 1].t + RH.spb * 4 });
}
function rSchedule() { // bateria/baixo/acordes por colcheia, um pouco à frente
  if (!AC || !RH.bus) return;
  const sg = RH.sg, half = RH.spb / 2, out = RH.bus, totalSteps = sg.bars * 8 + 8;
  while (RH.sched < totalSteps && RH.t0 + RH.sched * half < AC.currentTime + .2) {
    const st = RH.sched, t = RH.t0 + st * half;
    if (st < 0) { if (st % 2 === 0) rTone(t, st === -2 ? 1320 : 880, .08, 'square', .06, out); RH.sched++; continue; }
    const beat = st / 2, bar = Math.floor(beat / 4), b4 = beat % 4, chord = sg.prog[bar % sg.prog.length], sc = sg.scale, deg = d => sg.root + sc[d % sc.length] + 12 * Math.floor(d / sc.length);
    const A = ARR[RH.sg.key] || ARR.praca, kit = A.kit;
    const kick = kit === 'funk' ? [0, 1.5, 2.5].includes(b4) : kit === 'caos' ? Number.isInteger(beat) || b4 === 3.5 : kit === 'crystal' ? b4 === 0 || b4 === 2.5 : b4 === 0 || b4 === 2 || (kit === 'rock' && b4 === 2.5);
    if (kick) drum(t, 'kick', out, kit);
    if (b4 === 1 || b4 === 3) drum(t, A.back, out, kit);
    if (kit === 'rock' && b4 === 0 && bar % 4 === 0) drum(t, 'crash', out, kit);
    if (kit === 'caos' && Math.random() < .25) drum(t + half / 2, 'glitch', out, kit);
    drum(t, A.hats, out, kit); if (sg.sub === 4 && A.hats !== 'ohat') drum(t + half / 2, A.hats === 'tick' ? 'hat' : A.hats, out, kit);
    const bn = deg(chord) - 12 + (st % 4 === 3 ? 12 : 0);
    if (A.bass === 'sub808') { if (kick || st % 4 === 0) synth(t, mf(bn), half * 1.6, 'sub808', .16, out); }
    else synth(t, mf(bn), half * .9, A.bass, A.bass === 'guitar' ? .1 : .14, out);
    if (A.chord === 'power') { if (b4 % 1 === 0) synth(t, mf(deg(chord)), half * 1.8, 'power', .06, out); }
    else if (A.chord === 'pad') { if (b4 === 0) for (const d of [0, 2, 4]) synth(t, mf(deg(chord + d) + 12), RH.spb * 3.8, 'pad', .03, out); synth(t, mf(deg(chord + [0, 2, 4, 7][st % 4]) + 24), half * .8, 'bell', .03, out); }
    else if (A.chord === 'super') { if (st % 3 === 0) for (const d of [0, 1, 4]) synth(t, mf(deg(chord + d) + 12), half * .5, 'super', .035, out); }
    else if (b4 % 1 === .5) for (const d of [0, 2, 4]) synth(t, mf(deg(chord + d) + 12), half * .7, A.chord, A.chord === 'bell' ? .03 : .025, out);
    // o cantor canta sozinho a parte dele
    for (const n of RH.notes) if (n.who === 0 && n.t >= st * half - 1e-6 && n.t < (st + 1) * half - 1e-6) voice(RH.t0 + n.t, n.midi, Math.min(.3, RH.spb * .45), [(ARR[RH.sg.key] || ARR.praca).lead, (ARR[RH.sg.key] || ARR.praca).oct], out, .09);
    RH.sched++;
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
  RH.judge = res; RH.judgeT = .5; RH.pose[1] = lane; RH.poseT[1] = .28; RH.recCol[lane] = LANE_COL[lane];
  if (AC && RH.bus) voice(AC.currentTime, best.midi, Math.min(.3, RH.spb * .45), [TEO_LEAD, 0], RH.bus, .085);
}
function rMiss(n) { n.res = 'm'; RH.cnt.m++; RH.combo = 0; RH.hp -= 7; RH.judge = 'm'; RH.judgeT = .5; RH.pose[1] = -1; RH.poseT[1] = .3; sfx('hurt'); if (RH.hp <= 0) { RH.hp = 0; RH.st = 'lose'; RH.bus && RH.bus.gain.setTargetAtTime(0, AC.currentTime, .05); } }
function rFinish() {
  const tot = RH.cnt.p + RH.cnt.o + RH.cnt.b + RH.cnt.m, acc = tot ? (RH.cnt.p + RH.cnt.o * .8 + RH.cnt.b * .5) / tot : 0;
  const rank = acc >= .95 ? 'S' : acc >= .85 ? 'A' : acc >= .7 ? 'B' : 'C', order = 'CBAS';
  S.rhy = S.rhy || {}; const prev = S.rhy[RH.id], better = !prev || order.indexOf(rank) > order.indexOf(prev);
  const gems = Math.round(RANK_GEMS[rank] * (better ? 1 : .25)) + Math.floor(RH.score / 1000);
  S.gems += gems; if (better) S.rhy[RH.id] = rank;
  let pet = null; if (RH.si.secret && !S.pets.eco) { S.pets.eco = 1; pet = 'eco'; }
  let sup = false; if (RH.si.secret && !S.superSeen) { S.superSeen = true; sup = true; }
  save(); sfx(rank === 'S' ? 'ssr' : 'win');
  RH.st = 'result'; RH.res = { acc, rank, gems, better, pet, sup };
}
function rLeave() { if (RH.bus) { try { RH.bus.disconnect(); } catch (e) { } } const from = RH.from; RH = null; if (L && P) P.s = pstats(); if (from === 'play' && L) { go('play'); track = null; playMusic(L.th.music); } else go('map'); }
function rUpdate(dt) {
  if (!RH) return;
  if (RH.st === 'play' && !RH.paused) {
    rSchedule();
    const now = rNow();
    for (const n of RH.notes) {
      if (n.res || n.t > now + .02) continue;
      if (n.who === 0 && n.t <= now) { n.res = 'o'; RH.pose[0] = n.lane; RH.poseT[0] = .28; RH.recCol[n.lane] = drk(LANE_COL[n.lane]); RH.flash[n.lane] = .1; }
      else if (n.who === 1 && now - n.t > .14) rMiss(n);
    }
    const sec = Math.floor(now / (RH.spb * 8));
    if (sec !== RH.lastSec && sec >= 0 && sec < RH.sg.bars / 2) { RH.lastSec = sec; RH.banner = { s: sec % 2 ? 'SUA VEZ!' : 'VEZ ' + (RH.id === 'brasa' || RH.id === 'lumi' ? 'DA ' : 'DO ') + RH.si.name, t: 1.2, c: sec % 2 ? '#ffe040' : RH.si.col }; }
    if (RH.st === 'play' && now > RH.end) rFinish();
  }
  for (let i = 0; i < 4; i++) { RH.flash[i] -= dt; if (RH.flash[i] <= 0) RH.recCol[i] = null; }
  for (const k of [0, 1]) RH.poseT[k] -= dt; RH.judgeT -= dt; if (RH.banner) { RH.banner.t -= dt; if (RH.banner.t <= 0) RH.banner = null; }
}
// ---------- desenho ----------
const laneX = i => Math.round(W / 2 + (i - 1.5) * 42);
const REC_Y = H - 44;
function rDraw() {
  const si = RH.si, [c1, c2, c3] = si.bg, t = sceneT, beat = RH.st === 'play' ? rNow() / RH.spb : t * 2;
  bands(bx, [c1, c1, shade(c2, -20), c2, c2], W, H);
  for (let k = 0; k < 3; k++) { const x = W * (.2 + k * .3) + Math.sin(t * .8 + k * 2) * 40; bx.fillStyle = 'rgba(255,255,220,.07)'; bx.beginPath(); bx.moveTo(x - 6, 0); bx.lineTo(x + 6, 0); bx.lineTo(x + 50, 160); bx.lineTo(x - 50, 160); bx.fill(); }
  R(bx, OUT, 0, 158, W, H - 158); R(bx, shade(c3, -60), 0, 159, W, 4); R(bx, shade(c2, -10), 0, 163, W, H - 163); for (let x = (Math.floor(-t * 8) % 24); x < W; x += 24) R(bx, shade(c2, 12), x, 163, 12, H - 163);
  const pulse = beat % 1 < .15;
  for (const sx of [6, W - 34]) { R(bx, OUT, sx, 104, 28, 54); R(bx, '#2a2a3e', sx + 1, 105, 26, 52); for (const [cy, r] of [[120, pulse ? 9 : 8], [145, 6]]) { bx.fillStyle = '#101018'; bx.beginPath(); bx.arc(sx + 14, cy, r, 0, 7); bx.fill(); bx.fillStyle = c3; bx.fillRect(sx + 13, cy - 1, 2, 2); } }
  for (let i = 0; i < 26; i++) { const x = i * 18 - 6, b = Math.floor(beat + i * .5) % 2; R(bx, '#08060e', x, H - 14 - (b ? 2 : 0) - (i % 3) * 2, 14, 30); bx.fillStyle = '#08060e'; bx.beginPath(); bx.arc(x + 7, H - 18 - (b ? 2 : 0) - (i % 3) * 2, 6, 0, 7); bx.fill(); }
  // personagens (escala 2, pixel perfeito)
  const set = si.spr(), dirs = ['L', 'D', 'U', 'R'];
  const oppImg = RH.poseT[0] > 0 && RH.pose[0] !== null ? set.sing[dirs[RH.pose[0]]] : set.sing[Math.floor(beat) % 2 ? 'idle1' : 'idle0'];
  const me = SPR.boy.sing, meImg = RH.poseT[1] > 0 && RH.pose[1] !== null ? (RH.pose[1] < 0 ? SPR.boy.hurt : me[dirs[RH.pose[1]]]) : me[Math.floor(beat) % 2 ? 'idle1' : 'idle0'];
  bx.imageSmoothingEnabled = false;
  bx.drawImage(oppImg, Math.round(W * .17 - KID_W), 160 - KID_FOOT * 2, KID_W * 2, KID_H * 2);
  bx.save(); bx.translate(Math.round(W * .83 + KID_W), 160 - KID_FOOT * 2); bx.scale(-1, 1); bx.drawImage(meImg, 0, 0, KID_W * 2, KID_H * 2); bx.restore();
  if (si.secret) { bx.fillStyle = `rgba(255,0,40,${.08 + Math.sin(t * 9) * .05})`; bx.fillRect(0, 0, W, H); if (Math.random() < .04) { const y = Math.floor(Math.random() * H); bx.drawImage(buf, 0, y, W, 6, rnd(-8, 8), y, W, 6); } }
}
function rUi() {
  const si = RH.si, l = SAFE_L + 6, r = W - SAFE_R - 6;
  if (RH.st === 'intro') {
    // apresentação animada: raio no meio, os dois entram correndo e uma seta mostra como joga
    const t = sceneT, e = 1 - Math.pow(1 - clamp(t * 1.8, 0, 1), 3), sl = (1 - e) * W, z = t > .55 ? 1 + Math.max(0, .9 - t) * 4 : 0, tri = (c, p) => { ctx.fillStyle = c; ctx.beginPath(); p.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill(); };
    tri(shade(si.col, -70), [[-sl, 0], [W * .58 - sl, 0], [W * .42 - sl, H], [-sl, H]]); tri('#2848c0', [[W * .58 + sl, 0], [W + sl, 0], [W + sl, H], [W * .42 + sl, H]]);
    for (let k = 0; k < 9; k++) { ctx.fillStyle = 'rgba(255,255,255,.10)'; const y = (k * 31 + t * 90) % (H + 20) - 10; ctx.fillRect(-sl, y, W * .4, 5); ctx.fillRect(W * .6 + sl, H - y, W * .4, 5); }
    ctx.imageSmoothingEnabled = false; const bt = Math.floor(t * 4) % 2, op = si.spr().sing[bt ? 'idle1' : 'idle0']; ctx.drawImage(op, W * .2 - 70 - sl, 14, 140, 175); ctx.save(); ctx.translate(W * .8 + 70 + sl, 14); ctx.scale(-1, 1); ctx.drawImage(SPR.boy.sing[bt ? 'idle1' : 'idle0'], 0, 0, 140, 175); ctx.restore();
    if (z) txt('VS', W / 2, 62, Math.round(32 * z), '#ffe040', 'center'); txt(si.name, W * .2 - sl, 16, 8, '#ffffff', 'center'); txt('♪ ' + RH.sg.name, W / 2, 16, 8, '#ffffff', 'center'); const best = S.rhy && S.rhy[RH.id]; if (best) txt(best, W * .8 + sl, 20, 24, '#ffe040', 'center');
    if (t > .9) { const q = (t % 1.4) / 1.1, x = W / 2, hit = q > .8 && q < 1.1; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x - 14, 84, 28, 74); ctx.drawImage(ARROWS.rec[2], x - 10, 134, 20, 20); if (q < .82) ctx.drawImage(ARROWS.note[2], x - 10, 84 + q * 61, 20, 20); if (hit) { ctx.globalAlpha = .8; ctx.drawImage(ARROWS.note[2], x - 14, 130, 28, 28); ctx.globalAlpha = 1; } ell(ctx, '#ffe0b8', x + 16, 152 - (hit ? 4 : 0), 6, 6); ctx.fillStyle = '#ffe0b8'; ctx.fillRect(x + 13, 154 - (hit ? 4 : 0), 7, 14); }
    if (btn(W / 2 - 46, 174, 92, 30, '▶', '#20a050', 16) || pressedKey('Enter')) rBegin();
    if (btn(SAFE_L + 8, H - 26, 40, 18, '◀', '#404860')) rLeave();
    txt((S.rhyOff || 0) + 'ms', W - SAFE_R - 50, H - 16, 8, '#c8d0ff', 'center'); if (btn(W - SAFE_R - 98, H - 24, 18, 16, '-', '#505878')) { S.rhyOff = (S.rhyOff || 0) - 10; save(); } if (btn(W - SAFE_R - 24, H - 24, 18, 16, '+', '#505878')) { S.rhyOff = (S.rhyOff || 0) + 10; save(); }
    return;
  }
  // faixas e setas
  const now = RH.st === 'play' ? rNow() : 0, sp = RH.sg.speed;
  for (let i = 0; i < 4; i++) { const x = laneX(i); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - 13, 0, 26, H); ctx.drawImage(ARROWS.rec[i], x - 10, REC_Y - 10); if (RH.recCol[i]) { ctx.globalAlpha = .9; ctx.drawImage(ARROWS.note[i], x - 11, REC_Y - 11, 22, 22); ctx.globalAlpha = 1; } }
  for (const n of RH.notes) {
    if (n.res && (n.who === 1 || n.res !== 'm')) continue;
    const y = REC_Y - (n.t - now) * sp; if (y < -20 || y > H + 20) continue;
    ctx.globalAlpha = n.who === 0 ? .55 : 1; ctx.drawImage(n.who === 0 ? ARROWS.opp[n.lane] : ARROWS.note[n.lane], laneX(n.lane) - 10, Math.round(y) - 10); ctx.globalAlpha = 1;
  }
  // zonas de toque (4 faixas da tela inteira)
  for (let i = 0; i < 4; i++) { const zx = i * W / 4; ctx.fillStyle = RH.flash[i] > 0 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.03)'; ctx.fillRect(zx + 1, H - 18, W / 4 - 2, 16); txt(['←', '↓', '↑', '→'][i], zx + W / 8, H - 10, 8, LANE_COL[i], 'center'); }
  // vida (cabo de guerra)
  const bw = 180, bx0 = W / 2 - bw / 2, sp0 = bx0 + bw * (1 - RH.hp / 100);
  ctx.fillStyle = '#000'; ctx.fillRect(bx0 - 1, 8, bw + 2, 8); ctx.fillStyle = si.col; ctx.fillRect(bx0, 9, bw, 6); ctx.fillStyle = '#3090ff'; ctx.fillRect(sp0, 9, bx0 + bw - sp0, 6);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(SINGER_FACES[RH.id], sp0 - 22, 2, 20, 20); ctx.drawImage(SPR.boy.face, sp0 + 2, 2, 20, 20);
  txt('PONTOS ' + RH.score, l, 30, 8, '#ffe040'); txt('COMBO ' + RH.combo, l, 42, 8, '#ffffff');
  if (btn(r - 22, 26, 22, 16, 'II', '#404860')) rPause(true);
  if (RH.judgeT > 0 && RH.judge) txt(({ p: 'PERFEITO!', o: 'ÓTIMO', b: 'BOM', m: 'ERROU' })[RH.judge], W / 2, 72 - (.5 - RH.judgeT) * 16, 16, ({ p: '#ffe040', o: '#60ff90', b: '#80c0ff', m: '#ff4060' })[RH.judge], 'center');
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
    ctx.imageSmoothingEnabled = false; const up = Math.floor(t * 5) % 2; ctx.drawImage(up ? SPR.boy.win : SPR.boy.idle1, W * .72 - 60, 14 - up * 8, 120, 150); if (z) txt(q.rank, W * .28, 88, Math.round(72 * z), col, 'center');
    const c = RH.cnt, tot = c.p + c.o + c.b + c.m || 1; let x0 = W / 2 - 110; for (const [n, cc] of [[c.p, '#ffe040'], [c.o, '#60ff90'], [c.b, '#80c0ff'], [c.m, '#ff4060']]) { const w = 220 * n / tot * clamp(t - .8, 0, 1); ctx.fillStyle = cc; ctx.fillRect(x0, 148, w, 7); x0 += w; }
    if (t > 1.3) { drawSprUi(SPR.gem, W / 2 - 58, 6, 2); txt('+' + q.gems, W / 2 - 36, 15, 16, '#80f0ff'); }
    if (t > 1.7 && q.pet) drawSprUi(PET.eco.spr, W * .5 - 20, 40 + Math.sin(t * 5) * 4, 4); if (q.sup && t > 2.2) { const k = Math.floor(t * 6) % 2; ctx.globalAlpha = .8; ctx.drawImage(AURA[Math.floor(t * 12) % 3], W * .72 - 96, -30, 192, 216); ctx.globalAlpha = 1; ctx.drawImage(SPR.boySuper.burst[k], W * .72 - 60, 14, 120, 150); }
    if (btn(W / 2 - 130, 170, 90, 28, 'DE NOVO', '#3050c8', 8)) rBegin();
    if (btn(W / 2 - 20, 170, 150, 28, '▶', '#20a050', 16)) rLeave();
  }
}
function rPause(on) { if (!RH) return; RH.paused = on; PAUSED = on; if (AC) { if (on) AC.suspend(); else AC.resume(); } }
// entrada com o horário do toque (multitoque: cada dedo numa faixa)
cv.addEventListener('touchstart', e => { if (scene !== 'rhythm' || !RH || RH.st !== 'play') return; for (const t of e.changedTouches) { const p = toL(t.clientX, t.clientY); if (p.y > 46) rPress(clamp(Math.floor(p.x / (W / 4)), 0, 3)); } }, { passive: true });
cv.addEventListener('mousedown', e => { if (scene !== 'rhythm' || !RH || RH.st !== 'play') return; const p = toL(e.clientX, e.clientY); if (p.y > 46) rPress(clamp(Math.floor(p.x / (W / 4)), 0, 3)); });
addEventListener('keydown', e => { if (scene === 'rhythm' && !e.repeat && LANE_KEY[e.code] !== undefined) rPress(LANE_KEY[e.code]); });
