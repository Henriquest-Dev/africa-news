// VÍDEO LONGO 01 — "E se você nascesse com SORTE INFINITA?" (outro canal do dono; roteiro: roteiros/longo-01-sorte-infinita.md)
// Estilo cinematográfico tipo desenho 2D: modo cartoon (toon + contorno), faixas de cinema, cor dessaturada, sem legendas grandes.
// Horizontal 1920x1080. Narração NARR (voz grátis Microsoft). "Você" = a mascote branca `voce`.
// Construído por atos: ATO1 abertura no clímax… (os outros atos entram a seguir no mesmo array).

// estilo PS1 / San Andreas: humanos low poly (Quaternius) + texturas retro + imagem pixelizada; sem contorno de desenho
const CINE = { style2: true, cap: false, letterbox: true, grade: 'saturate(0.85) contrast(1.1) brightness(0.98)', voiceSpeed: 0.96 };
const S = (o) => ({ ...CINE, ...o });
const AV = (o) => S({ set: 'praca', tod: 'dusk', ...o });          // a avenida/praça da cidade, ao fim da tarde
// marcações da luta da abertura (praça): você junto à fonte, o Astro a pairar a norte
const VC = [2.6, 7.6], AS = [-0.5, 0.5];
const voce = (a = 'hold', e = 'flat', extra = {}) => ({ p: VC, r: 200, a, e, prop: 'icecream', ...extra });
const astro = (a = 'idle', e = 'angry', lift = 4, extra = {}) => ({ p: AS, r: 15, a, e, lift, ...extra });

const ATO1 = [
  AV({ who: 'NARR', text: 'O herói mais amado do Brasil vai acabar com você ao vivo.', hq: true, blocky: true, retro: true, ps1: true, min: 3.6, music: 'file:assets/music/lib/Investigations.mp3', musicGain: 0.16, duck: 0.6,
    cam: { pos: [7.5, 0.6, 12.5], look: [0.5, 4.2, 1.5], pos2: [6.6, 0.7, 11.2], look2: [0.5, 4.4, 1.5], fov: 44 },
    actors: { astro: astro('idle', 'smug', [5, 4.4]), voce: voce() } }),
  AV({ who: 'NARR', text: 'Você está chupando um picolé de limão.', min: 2.8,
    cam: { at: 'voce', d: 2.6, yaw: 20, h: 0.05, push: 0.18, fov: 36 },
    actors: { voce: voce('hold', 'flat') } }),
  AV({ who: 'NARR', text: 'Astro arranca um prédio inteiro da avenida e atira na sua direção.', min: 3.8,
    cam: { at: 'astro', d: 5.5, yaw: -30, h: -1.2, push: 0.2, fov: 46 },
    actors: { astro: astro('threat', 'angry', 4.4) },
    fx: { throw: [{ shape: 'box', size: [4, 7, 3], color: '#b9b2a6', from: [-6, 4, -10], to: [-1, 6.5, -1], at: [0.15, 0.75], arc: 2, spin: 0.2 }] }, sfx: [['whoosh', 0.5]] }),
  AV({ who: 'NARR', text: 'Trinta andares de concreto.', min: 2.4,
    cam: { pos: [9, 1.4, 14], look: [2, 2.5, 6], fov: 50 },
    actors: { voce: voce(), astro: astro('threat', 'angry', 4.4) },
    fx: { throw: [{ shape: 'box', size: [4, 7, 3], color: '#b9b2a6', from: [-1, 7, -1], to: [3.4, 1.2, 4.6], at: [0.0, 0.55], arc: 1, spin: 0.4 }], boom: [{ p: [3.6, 0, 4.4], at: 0.55, size: 1.6 }] },
    sfx: [['boom', 0.55]] }),
  AV({ who: 'NARR', text: 'Cada pedaço cai a dez centímetros de você. Nenhum a nove.', min: 3.6, shake: 0.02,
    cam: { at: 'voce', d: 3.4, yaw: -25, h: 0.4, push: 0.15, fov: 44 },
    actors: { voce: voce('hold', 'flat') },
    fx: { throw: [0, 1, 2, 3, 4, 5].map((i) => ({ shape: 'rock', size: [0.7, 0.6, 0.7], color: '#9d968c', from: [VC[0] + (i % 2 ? 1.6 : -1.6), 9, VC[1] + (i - 2.5) * 0.4],
      to: [VC[0] + (i % 2 ? 0.75 : -0.75), 0.3, VC[1] + (i - 2.5) * 0.25], at: [0.1 + i * 0.1, 0.3 + i * 0.1], arc: 0.3 })) },
    sfx: [['thud', 0.3], ['thud', 0.5], ['thud', 0.7]] }),
  AV({ who: 'NARR', text: 'Ele atira um ônibus.', min: 2.2,
    cam: { at: 'astro', d: 6, yaw: 25, h: -1, push: 0.2, fov: 46 },
    actors: { astro: astro('threat', 'angry', 4.4) },
    fx: { throw: [{ shape: 'bus', from: [-4, 5, -6], to: [-0.5, 7, 0], at: [0.1, 0.9], arc: 1, spin: 0.15 }] }, sfx: [['whoosh', 0.4]] }),
  AV({ who: 'NARR', text: 'O ônibus capota, desliza… e para com a porta aberta na sua frente.', min: 4,
    cam: { pos: [8.5, 1.2, 9.5], look: [2.6, 1.4, 6.6], pos2: [7.6, 1.1, 9.0], look2: [2.6, 1.3, 6.6], fov: 48 },
    actors: { voce: voce('hold', 'flat') },
    fx: { throw: [{ shape: 'bus', from: [-1, 8, 0], to: [2.4, 1.5, 5.4], at: [0.0, 0.55], arc: 0.5, spin: 0.6 }], boom: [{ p: [2.4, 0, 5.0], at: 0.5, size: 1.1 }] },
    sfx: [['boom', 0.5], ['bonk', 0.85]] }),
  AV({ who: 'NARR', text: 'Ele desce do céu a mil quilômetros por hora com o punho fechado.', min: 3.6, shake: 0.03,
    cam: { pos: [6.5, 0.8, 11.5], look: [1.5, 2.8, 4.5], fov: 50 },
    actors: { voce: voce(), astro: { p: [-2, -6], to: [1.6, 5.6], r: 20, a: 'slash', e: 'angry', lift: [9, 0.6], tilt: [-30, -10] } },
    sfx: [['whoosh', 0.2]] }),
  AV({ who: 'NARR', text: 'E tropeça numa casca de banana.', min: 2.6,
    cam: { pos: [4.6, 0.5, 8.2], look: [1.8, 0.8, 5.8], fov: 46 },
    actors: { voce: voce(), astro: { p: [1.6, 5.6], to: [2.0, 6.4], r: 20, a: 'trip', e: 'shock' } },
    fx: { throw: [{ shape: 'box', size: [0.35, 0.05, 0.14], color: '#f2d23c', from: [2.0, 0.05, 6.3], to: [2.0, 0.05, 6.3], at: [0, 1], arc: 0, spin: 0 }] },
    sfx: [['bonk', 0.5]] }),
  AV({ who: 'NARR', text: 'Uma casca de banana que estava ali há vinte minutos, esperando por ele.', min: 3.6,
    cam: { pos: [2.6, 0.35, 7.6], look: [2.0, 0.1, 6.3], pos2: [2.4, 0.3, 7.1], look2: [2.0, 0.1, 6.3], fov: 40 },
    actors: { astro: { p: [2.0, 6.4], r: 20, a: 'lie', e: 'shock' } },
    fx: { throw: [{ shape: 'box', size: [0.35, 0.05, 0.14], color: '#f2d23c', from: [2.0, 0.05, 6.3], to: [2.0, 0.05, 6.3], at: [0, 1], arc: 0, spin: 0 }] } }),
  AV({ who: 'NARR', text: 'As câmeras de todo o país mostram o herói de joelhos.', min: 3.4, news: 'ASTRO, DA LIGA DOURADA, DE JOELHOS NO CENTRO DA CIDADE',
    cam: { at: 'astro', d: 3.2, yaw: 35, h: 0.6, push: 0.12, fov: 44 },
    actors: { astro: { p: [2.0, 6.4], r: 200, a: 'sitfloor', e: 'shock' }, voce: voce('hold', 'flat') } }),
  AV({ who: 'NARR', text: 'E você, que ainda não acabou o picolé.', min: 2.8,
    cam: { at: 'voce', d: 2.2, yaw: -15, h: 0.05, push: 0.2, fov: 34 },
    actors: { voce: voce('hold', 'smug') } }),
  AV({ who: 'NARR', text: 'Comenta aí: se você tivesse sorte infinita, qual era a primeira coisa que fazia?', min: 4.2,
    cam: { pos: [8, 2.4, 13], look: [2.2, 1.4, 6.8], pos2: [9.5, 3.0, 15], look2: [2.2, 1.4, 6.8], fov: 46 },
    actors: { voce: voce('hold', 'flat'), astro: { p: [2.0, 6.4], r: 200, a: 'sitfloor', e: 'sad' } } }),
  S({ who: 'NARR', text: 'Mas para entender este momento, temos que voltar ao dia em que uma moeda caiu de pé.', set: 'domain', tod: 'night', min: 4.6,
    domain: { deco: 'void', top: '#05060c', bot: '#141a2e', floor: '#0c0f1a', line: '#e0b030' },
    cam: { pos: [0, 1.2, 4.2], look: [0, 1.0, 0], pos2: [0, 0.6, 2.6], look2: [0, 0.2, 0], fov: 40 },
    actors: {}, fx: { throw: [{ shape: 'coin', size: [0.6, 0.06, 0.6], from: [0, 0.4, 0], to: [0, 0.3, 0], at: [0.05, 0.75], arc: 2.2, spin: 3 }] },
    sfx: [['ding', 0.75, 0.6]] }),
];

export default [...ATO1];

export const meta = {
  kind: 'long',
  title: 'E se você nascesse com SORTE INFINITA?',
  description: 'Um mundo onde todo mundo nasce com um poder. O seu é a sorte. E os maiores heróis do país roubaram ela de você.\n\nAnimação original feita com ajuda de IA (vozes e produção).\nMúsica: Kevin MacLeod (incompetech.com), licença Creative Commons BY 4.0 (creativecommons.org/licenses/by/4.0/).',
  tags: ['e se', 'e se você', 'sorte infinita', 'super poderes', 'animação', 'história animada'],
  categoryId: '1',
};
