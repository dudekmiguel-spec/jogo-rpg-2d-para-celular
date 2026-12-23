'use strict';
// ===== DADOS: mapa, robôs, história, finais, blocos de fase =====
const NODES = [
  { id: 'rua', name: 'Rua das Acácias', type: 'plat', theme: 'rua', n: 12, seed: 5, m: 1, parts: 6, frag: 0, x: 40, y: 150, intro: 'Ache peças de sucata para a nave!' },
  { id: 'ferro', name: 'Ferro-Velho', type: 'plat', theme: 'ferro', n: 12, seed: 9, m: 1.3, parts: 6, frag: 1, boss: 'garra', x: 100, y: 112, intro: 'Um alien batedor está no ferro-velho...' },
  { id: 'garagem', name: 'Garagem de Casa', type: 'garage', x: 160, y: 150 },
  { id: 'decolagem', name: 'Decolagem', type: 'ship', seed: 3, len: 50, m: 1, gold: 0, bg: 'ceu', x: 225, y: 100 },
  { id: 'jujuba', name: 'Planeta Jujuba', type: 'plat', theme: 'jujuba', n: 14, seed: 13, m: 1.7, frag: 2, x: 290, y: 150, planet: ['#ff70c0', '#c03c8a'], intro: 'Um planeta feito de doce!' },
  { id: 'asteroides', name: 'Cinturão de Asteroides', type: 'ship', seed: 7, len: 60, m: 1.5, gold: 1, bg: 'rocha', x: 350, y: 92 },
  { id: 'magma', name: 'Planeta Magma', type: 'plat', theme: 'magma', n: 15, seed: 21, m: 2.3, frag: 3, x: 410, y: 148, planet: ['#ff7030', '#a02810'], intro: 'Cuidado com o chão quente!' },
  { id: 'nebulosa', name: 'Nebulosa Roxa', type: 'ship', seed: 11, len: 55, m: 2, gold: 2, boss: 'cruzador', bg: 'nebula', x: 470, y: 92 },
  { id: 'cristal', name: 'Planeta Cristal', type: 'plat', theme: 'cristal', n: 16, seed: 31, m: 3, frag: 4, x: 530, y: 145, planet: ['#40e0e0', '#2070a0'], intro: 'O sinal da mamãe vem daqui perto...' },
  { id: 'nave', name: 'Nave-Mãe Glorp', type: 'plat', theme: 'nave', n: 13, seed: 41, m: 3.6, frag: 5, boss: 'imperador', x: 595, y: 100, intro: 'Mamãe e Lia estão aqui dentro!' },
];
const NODE = Object.fromEntries(NODES.map((n, i) => [n.id, i]));
const PARTS_NEEDED = 10;
const unlocked = i => i === 0 || !!S.cleared[NODES[i - 1].id];

// robôs ajudantes (gacha). Efeitos: coin, shoot, magnet, hp, dj, shield, radar, spd, fury
const PETS = [
  { id: 'pipo', name: 'Pipo', rar: 1, col: '#c0c8d8', fx: { coin: .3 }, desc: '+30% moedas' },
  { id: 'bzz', name: 'Bzz', rar: 1, col: '#ffc020', fx: { shoot: 1 }, desc: 'Atira nos inimigos' },
  { id: 'tuca', name: 'Tuca', rar: 1, col: '#ff6040', fx: { magnet: 70 }, desc: 'Ímã de moedas' },
  { id: 'cubo', name: 'Cubo', rar: 1, col: '#60c060', fx: { hp: 20 }, desc: '+20 de vida' },
  { id: 'faisca', name: 'Faísca', rar: 2, col: '#40c0ff', fx: { dj: 1 }, desc: 'Pulo duplo' },
  { id: 'bolha', name: 'Bolha', rar: 2, col: '#80f0ff', fx: { shield: 12 }, desc: 'Escudo a cada 12s' },
  { id: 'radar', name: 'Radar', rar: 2, col: '#a0ff60', fx: { radar: 1 }, desc: 'Mostra segredos' },
  { id: 'turbo', name: 'Turbo', rar: 2, col: '#ff40a0', fx: { spd: .12, fury: .3 }, desc: '+Velocidade +Fúria' },
  { id: 'nova', name: 'Nova', rar: 3, col: '#ffe040', fx: { dj: 1, shoot: 1 }, desc: 'Pulo duplo + tiro' },
  { id: 'tita', name: 'Titã', rar: 3, col: '#b080ff', fx: { shield: 8, hp: 40 }, desc: 'Escudo 8s + 40 vida' },
  { id: 'omega', name: 'Ômega', rar: 3, col: '#ff3030', fx: { fury: 1, magnet: 90, radar: 1 }, desc: 'Fúria x2, ímã, radar' },
  { id: 'eco', name: 'Eco', rar: 3, col: '#a020ff', fx: { fury: .6, shoot: 1, magnet: 60 }, desc: 'Prêmio do COLAPSO', noGacha: true },
];
const PET = Object.fromEntries(PETS.map(p => [p.id, p]));
PETS.forEach((p, i) => p.spr = petSprite(p.col, i));
const RAR_COL = ['#888', '#90c8ff', '#e090ff', '#ffd040'], RAR_NAME = ['', 'R', 'SR', 'SSR'];
function petFx() { const p = S.pet && PET[S.pet]; if (!p) return {}; const st = S.pets[p.id] || 1, f = { ...p.fx }; if (f.hp) f.hp += (st - 1) * 5; if (f.coin) f.coin += (st - 1) * .05; f.stars = st; return f; }

function pstats() {
  const f = petFx(), sup = superUnlocked();
  return { mhp: 50 + (S.lvl - 1) * 8 + S.armor * 15 + (f.hp || 0), atk: 4 + (S.lvl - 1) + S.wrench * 2, spd: 1 + (f.spd || 0), dj: !!f.dj, fx: f, sup };
}
const xpNeed = () => 20 * S.lvl + 10;
const partsCount = () => Object.values(S.parts).reduce((a, l) => a + l.filter(Boolean).length, 0);
const fragCount = () => S.frags.filter(Boolean).length;
// a Forma Supernova vem de vencer o TÉO SOMBRIO (o cantor secreto, que só aparece depois dos outros 4)
const superUnlocked = () => !!(S.rhy && S.rhy.sombra);
const goldCount = () => S.gold.filter(Boolean).length;

// ---------- HISTÓRIA ----------
const INTRO = [
  { scene: 'noite', lines: ['Rua das Acácias, 22h.', 'Téo, sua irmã Lia e a mamãe tinham acabado de jantar.'] },
  { scene: 'ufo', lines: ['De repente, uma luz verde cortou o céu!', 'Um disco voador parou bem em cima da casa...'] },
  { scene: 'rapto', lines: ['MÃE! LIA!', 'O raio puxou as duas para dentro da nave. Ela sumiu no céu.'] },
  { scene: 'garagem', lines: ['Na garagem, Téo encontrou os projetos antigos da mamãe:', '"FOGUETE CASEIRO". Faltavam só as peças...', 'TÉO: Eu vou construir essa nave e trazer vocês de volta!'] },
];
const SUPER_TXT = ['Os 6 Fragmentos Estelares brilham juntos...', 'A FORMA SUPERNOVA ficou ESTÁVEL: a fúria acaba na metade da velocidade!'];

const ENDINGS = {
  mae: { t: 'FINAL: A MAMÃE', c: '#70f0c8', secret: false, scene: 'casa_noite', who: ['boy', 'mom'], hint: 'Escolha a mãe.',
    txt: ['Téo escolheu a mamãe.', 'Os dois voltaram para casa em silêncio.', 'Toda noite, ele olha para as estrelas...', '...e conserta a nave. "Aguenta firme, Lia."'] },
  irma: { t: 'FINAL: A IRMÃ', c: '#ffa0d0', secret: false, scene: 'casa_noite', who: ['boy', 'sis'], hint: 'Escolha a irmã.',
    txt: ['Téo escolheu a Lia.', 'A mamãe ficou para consertar a nave dos Glorps.', 'Toda noite, uma luzinha pisca no céu:', 'é o sinal dela dizendo "estou bem".'] },
  troca: { t: 'FINAL SECRETO: A TROCA', c: '#ffd040', secret: true, scene: 'casa_dia', who: ['boy', 'mom', 'sis'], hint: 'Ache as 3 Peças Douradas do espaço.',
    txt: ['Téo ofereceu o Hiperpropulsor Dourado.', 'Os Glorps só queriam voltar para casa!', 'Eles libertaram as duas e partiram felizes.', 'Às vezes, ser gentil é o maior poder.'] },
  supernova: { t: 'FINAL VERDADEIRO: SUPERNOVA', c: '#fff060', secret: true, scene: 'casa_dia', who: ['boy', 'mom', 'sis'], hint: 'Vença o TÉO SOMBRIO no ritmo e recuse escolher.',
    txt: ['Téo se recusou a escolher.', 'Voando como uma estrela, venceu o Imperador no espaço!', 'Mamãe, Lia e todos os prisioneiros foram libertados.', 'A família está junta de novo. FIM.'] },
};
const END_ORDER = ['mae', 'irma', 'troca', 'supernova'];

// ---------- BLOCOS DAS FASES (alinhados por baixo; 2 últimas linhas = chão) ----------
const LH = 20;
const CH = {
  start: ['............', '..P.........', '############', '############'],
  exit: ['............', '......E.....', '############', '############'],
  palco: ['..............', '..............', '......N.......', '##############', '##############'],
  check: ['............', '.....C......', '############', '############'],
  // segredo difícil (opcional): torre de plataformas de 1 bloco; cair volta pro chão
  secret: ['..............', '..........X...', '.........---..', '..........d...', '..............', '.....--.......', '..............', '..............', '.......--.....', '..............',
    '..............', '..--..........', '..............', '..............', '##############', '##############'],
};
const POOL = [
  ['..............', '...o.o.o.o....', '..............', '.........s....', '##############', '##############'],
  ['............', '....ooo.....', '............', '............', '............', '#####...####', '#####...####'],
  ['..............', '.....oooo.....', '..............', '....------....', '..............', '..............', '###^^^^^^^^###', '##############'],
  ['..............', '..........o...', '.........===..', '..............', '.....o........', '....===.......', '..............', '..............', '##############', '##############'],
  ['..............', '......d.......', '..............', '..o.......o...', '..............', '..............', '..............', '##############', '##############'],
  ['..............', '.....ooo......', '..............', '.....---......', '..............', '..............', '##........####', '##........####'],
  ['..............', '..o.......o...', '..............', '....s....s....', '##############', '##############'],
  ['..............', '.....oooo.....', '..............', '.....####.....', '.....####.....', '##############', '##############'],
  ['..............', '........Q.....', '.......---....', '..............', '..............', '...---........', '..............', '..............', '##############', '##############'],
  ['..............', '......d.......', '...o......o...', '..............', '..----------..', '..............', '..............', '##^^^^^^^^^^##', '##############'],
  ['..............', '......*.......', '.....===......', '..............', '.......s......', '##############', '##############'],
  ['..............', '..o..o..o.....', '..............', '..............', '........f.....', '##############', '##############'],
  ['..............', '....oooo......', '..............', '..............', '.......z......', '##############', '##############'],
  ['..............', '......o.......', '..............', '..............', '.....##.......', '.....##.......', '###..##...####', '###..##...####'],
];
// morros (h i = subida suave, j k = descida suave, u v = 45 graus), T = placa de impulso, S = mola, O = loop
const HILLS = [
  ['.......o.oo.o.........', '......................', '......hi######jk......', '..hi##############jk..', '######################', '######################'],
  ['......oooo......', '................', '.....u####v.....', '....u######v....', '...u########v...', '################', '################'],
  ['............o..o..o.......', '..........................', '..........hi######v.......', '......hi###########v......', '..hi################v.....', '##########################', '##########################'],
  ['....o..........o....', '....................', '..hi##jk....hi##jk..', '####################', '####################'],
  ['......*...........', '..............f...', '....u##v..........', '...u####v.hi##jk..', '##################', '##################'],
  ['.....................', '..........o.o........', '.....................', '......hi##...........', '..hi######.....###jk.', '##########.....######', '##########.....######'],
];
const LOOPS = [
  ['............................', '..T............O............', '############################', '############################'],
  ['.....oo.....................', '............................', '...u##v.....................', '..u####v..T.......O.......s.', '############################', '############################'],
  ['....................................', '..T..........O...........O..........', '####################################', '####################################'],
];
const SPRINGS = [
  ['.......o.oo.o...', '................', '......======....', '................', '................', '..........*.....', '...........---..', '................', '..S.......s.....', '################', '################'],
  ['.........U..........', '........oooo........', '....................', '.......------.......', '....................', '..............o.o...', '....................', '..............====..', '....................', '...S......s.........', '####################', '####################'],
  ['..........o.o.o.......', '......................', '.........=======......', '......................', '......................', '....o............o....', '...---..........---...', '......................', '.......S....z.........', '######################', '######################'],
  ['...........Q......', '..........---.....', '..................', '......---.........', '.............o.o..', '............----..', '...---............', '..................', '.........s........', '##################', '##################'],
];
