'use strict';
// ===== DADOS: mapa, robôs, história, finais, blocos de fase =====
const NODES = [
  { id: 'rua', name: 'Rua das Acácias', type: 'plat', theme: 'rua', seed: 5, parts: 6, frag: 0, x: 40, y: 150 },
  { id: 'ferro', name: 'Ferro-Velho', type: 'plat', theme: 'ferro', seed: 9, parts: 6, frag: 1, boss: 'garra', x: 100, y: 112 },
  { id: 'garagem', name: 'Garagem de Casa', type: 'garage', x: 160, y: 150 },
  { id: 'decolagem', name: 'Decolagem', type: 'ship', seed: 3, len: 50, m: 1, gold: 0, bg: 'ceu', x: 225, y: 100 },
  { id: 'jujuba', name: 'Planeta Jujuba', type: 'plat', theme: 'jujuba', seed: 13, frag: 2, x: 290, y: 150, planet: ['#ff70c0', '#c03c8a'] },
  { id: 'asteroides', name: 'Cinturão de Asteroides', type: 'ship', seed: 7, len: 60, m: 1.5, gold: 1, bg: 'rocha', x: 350, y: 92 },
  { id: 'magma', name: 'Planeta Magma', type: 'plat', theme: 'magma', seed: 21, frag: 3, x: 410, y: 148, planet: ['#ff7030', '#a02810'] },
  { id: 'nebulosa', name: 'Nebulosa Roxa', type: 'ship', seed: 11, len: 55, m: 2, gold: 2, boss: 'cruzador', bg: 'nebula', x: 470, y: 92 },
  { id: 'cristal', name: 'Planeta Cristal', type: 'plat', theme: 'cristal', seed: 31, frag: 4, x: 530, y: 145, planet: ['#40e0e0', '#2070a0'] },
  { id: 'nave', name: 'Nave-Mãe Glorp', type: 'plat', theme: 'nave', seed: 41, frag: 5, boss: 'imperador', x: 595, y: 100 },
];
const NODE = Object.fromEntries(NODES.map((n, i) => [n.id, i]));
const PARTS_NEEDED = 10;
const unlocked = i => i === 0 || !!S.cleared[NODES[i - 1].id];

// robôs ajudantes (gacha). Efeitos: coin, shoot, magnet, hp, dj, shield, radar, spd, fury
const PETS = [
  { id: 'pipo', name: 'Pipo', rar: 1, col: '#c0c8d8', fx: { coin: .3 }, desc: '+30% moedas' },
  { id: 'bzz', name: 'Bzz', rar: 1, col: '#ffc020', fx: { shoot: 1 }, desc: 'Atira nos inimigos' },
  { id: 'tuca', name: 'Tuca', rar: 1, col: '#ff6040', fx: { magnet: 70 }, desc: 'Ímã de moedas' },
  { id: 'cubo', name: 'Cubo', rar: 1, col: '#60c060', fx: { hp: 20 }, desc: '+1 coração' },
  { id: 'faisca', name: 'Faísca', rar: 2, col: '#40c0ff', fx: { dj: 1 }, desc: 'Pulo duplo' },
  { id: 'bolha', name: 'Bolha', rar: 2, col: '#80f0ff', fx: { shield: 12 }, desc: 'Escudo a cada 12s' },
  { id: 'radar', name: 'Radar', rar: 2, col: '#a0ff60', fx: { radar: 1 }, desc: 'Mostra segredos' },
  { id: 'turbo', name: 'Turbo', rar: 2, col: '#ff40a0', fx: { spd: .12, fury: .3 }, desc: '+Velocidade +Fúria' },
  { id: 'nova', name: 'Nova', rar: 3, col: '#ffe040', fx: { dj: 1, shoot: 1 }, desc: 'Pulo duplo + tiro' },
  { id: 'tita', name: 'Titã', rar: 3, col: '#b080ff', fx: { shield: 8, hp: 40 }, desc: 'Escudo 8s + 2 corações' },
  { id: 'omega', name: 'Ômega', rar: 3, col: '#ff3030', fx: { fury: 1, magnet: 90, radar: 1 }, desc: 'Fúria x2, ímã, radar' },
  { id: 'eco', name: 'Eco', rar: 3, col: '#a020ff', fx: { fury: .6, shoot: 1, magnet: 60 }, desc: 'Prêmio do COLAPSO', noGacha: true },
];
const PET = Object.fromEntries(PETS.map(p => [p.id, p]));
PETS.forEach((p, i) => p.spr = petSprite(p.col, i));
const RAR_COL = ['#888', '#90c8ff', '#e090ff', '#ffd040'], RAR_NAME = ['', 'R', 'SR', 'SSR'];
function petFx() { const p = S.pet && PET[S.pet]; return p ? p.fx : {}; }

function pstats() {
  const f = petFx(), sup = superUnlocked();
  return { mhp: 5 + (f.hp ? Math.round(f.hp / 20) : 0), spd: 1 + (f.spd || 0), dj: !!f.dj, fx: f, sup };
}
const partsCount = () => Object.values(S.parts).reduce((a, l) => a + l.filter(Boolean).length, 0);
const fragCount = () => S.frags.filter(Boolean).length;
// a Forma Supernova vem de vencer TODO o pessoal da música com nota A ou S
const notaA = id => !!S.rhy && 'AS'.includes(S.rhy[id] || '-');
const superUnlocked = () => Object.keys(SINGERS).every(notaA);
const goldCount = () => S.gold.filter(Boolean).length;

// ---------- HISTÓRIA ----------
const ENDINGS = {
  mae: { t: 'FINAL: A MAMÃE', c: '#70f0c8', secret: false, hint: 'Escolha a mãe.' },
  irma: { t: 'FINAL: A IRMÃ', c: '#ffa0d0', secret: false, hint: 'Escolha a irmã.' },
  troca: { t: 'FINAL SECRETO: A TROCA', c: '#ffd040', secret: true, hint: 'Ache as 3 Peças Douradas do espaço.' },
  supernova: { t: 'FINAL VERDADEIRO: SUPERNOVA', c: '#fff060', secret: true, hint: 'Tire A em todas as músicas e recuse escolher.' },
};
const END_ORDER = ['mae', 'irma', 'troca', 'supernova'];

