// VÍDEO LONGO 02 — "E se você fosse treinado para ser um SUPER SOLDADO?" (outro canal do dono)
// História ORIGINAL (sem nomes nem personagens de editoras). Estilo PS1 / San Andreas: humanos low poly (Quaternius),
// metrópole de arranha-céus, imagem pixelizada, faixas de cinema. Narração NARR (voz grátis Microsoft).
// Elenco: voce (recruta) → vocesoldado (depois do soro), astro (herói de capa = vilão), general, cifra, kaka (médica),
// soldado1..3, ninja1..6 (os Sombras).
// REGRA: cada plano mostra exatamente o que a frase diz. r = 0 olha para +z (para a câmara quando ela está em +z).
// seq: [[u, {...}]] troca a ação a meio do plano; mv: [u0, u1] janela da deslocação p→to.

const CINE = { style2: true, cap: false, letterbox: true, grade: 'saturate(0.9) contrast(1.12) brightness(1.0)', voiceSpeed: 0.97 };
const S = (o) => ({ ...CINE, ...o });
const CITY = (o) => S({ set: 'metropole', tod: 'night', ...o });
const CAMP = (o) => S({ set: 'wild', tod: 'day', ...o });
const LAB = (o) => S({ set: 'cave', tod: 'cave', ...o });
const VOID = (o) => S({ set: 'domain', tod: 'night', domain: { deco: 'void', top: '#05060c', bot: '#141a2e', floor: '#0c0f1a', line: '#5aa8ff' }, ...o });
const card = (t, s = '', at = 0.25) => ({ t, s, at, top: true });
const N = (i) => `ninja${i}`;
// anel de ninjas à volta de um ponto, todos virados para o centro
const ring = (cx, cz, r, a = 'idle', n = 6, extra = {}, from = 1) => Object.fromEntries(Array.from({ length: n }, (_, i) => {
  const ang = (i / n) * Math.PI * 2 + 0.3, x = cx + Math.cos(ang) * r, z = cz + Math.sin(ang) * r;
  return [N(i + from), { p: [x, z], r: Math.atan2(cx - x, cz - z) * 180 / Math.PI, a, e: 'angry', ...extra }];
}));
const HERO = [0, 4];
const vs = (a = 'idle', extra = {}) => ({ p: HERO, r: 0, a, e: 'flat', ...extra });
// ninja que corre até ao herói, leva o golpe e cai: chega em t1, cai em t1+0.12
const attacker = (from, to, t0, t1) => ({ p: from, to, mv: [t0, t1], a: 'run', e: 'angry',
  seq: [[t1, { a: 'punch', r: Math.atan2(HERO[0] - to[0], HERO[1] - to[1]) * 180 / Math.PI }], [t1 + 0.08, { a: 'hurt' }], [t1 + 0.16, { a: 'lie' }]] });
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / Math.PI;
// prédio onde o Astro está, na esquina da praça
const ROOF = [-16, -22], ROOF_H = 24;
const roof = { throw: [{ shape: 'building', size: [10, ROOF_H, 10], from: [ROOF[0], ROOF_H / 2, ROOF[1]], to: [ROOF[0], ROOF_H / 2, ROOF[1]], at: [0, 1], arc: 0, spin: 0 }] };
const EDGE = [ROOF[0] + 2.5, ROOF[1] + 4.1];   // beira do telhado virada para a avenida
const astroRoof = (extra = {}) => ({ p: EDGE, r: faceTo(EDGE, HERO), a: 'idle', e: 'smug', lift: ROOF_H, ...extra });

// ── ATO 1: ABERTURA NO CLÍMAX ──
const ATO1 = [
  CITY({ who: 'NARR', text: 'Seis ninjas cercam você no meio da avenida.', hq: true, blocky: true, retro: true, ps1: true, min: 3.4,
    music: 'file:assets/music/lib/Investigations.mp3', musicGain: 0.15, duck: 0.6,
    cam: { pos: [0, 14, 18], look: [0, 0, 4], pos2: [4, 6, 13], look2: [0, 0.8, 4], fov: 46 },
    actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 3.2) } }),
  CITY({ who: 'NARR', text: 'Você está sozinho. Sem arma. Sem armadura. Só com o que te ensinaram.', min: 4.4,
    cam: { at: 'vocesoldado', d: 2.6, yaw: 20, h: 0.1, push: 0.25, fov: 40 }, actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 3.2) } }),
  CITY({ who: 'NARR', text: 'O primeiro ataca pelas costas. Você já sabia.', min: 3.6,
    cam: { pos: [5.6, 1.6, 4.6], look: [0, 1.1, 3], fov: 42 },
    actors: { vocesoldado: vs('idle', { seq: [[0.55, { r: 180, a: 'punch' }]] }),
      ninja1: { p: [0, -1], to: [0, 3.1], mv: [0, 0.52], a: 'run', e: 'angry', seq: [[0.52, { a: 'punch', r: 0 }], [0.62, { a: 'hurt' }], [0.72, { a: 'lie' }]] } },
    sfx: [['whoosh', 0.45], ['bonk', 0.6]] }),
  CITY({ who: 'NARR', text: 'O segundo, o terceiro, o quarto. Você nem precisa olhar.', min: 4.2, shake: 0.015,
    cam: { pos: [2.5, 5.5, 12.5], look: [0, 0.8, 3.6], pos2: [2, 4.8, 11.6], look2: [0, 0.8, 3.6], fov: 44 },
    actors: { vocesoldado: vs('idle', { seq: [[0.17, { r: 90, a: 'punch' }], [0.47, { r: -90, a: 'punch' }], [0.75, { r: 180, a: 'punch' }]] }),
      ninja1: { p: [0.2, 2.9], r: 0, a: 'lie' },
      ninja2: attacker([5, 4], [1.1, 4], 0, 0.17), ninja3: attacker([-5, 4.4], [-1.1, 4], 0.25, 0.47), ninja4: attacker([-1.2, -1.5], [-0.3, 2.9], 0.52, 0.75) },
    sfx: [['bonk', 0.2], ['bonk', 0.5], ['bonk', 0.78]] }),
  CITY({ who: 'NARR', text: 'Lá no alto de um prédio, alguém assiste, com uma capa dourada balançando no vento.', min: 4.8, fx: roof,
    cam: { pos: [-6, 5, 1], look: [EDGE[0], ROOF_H, EDGE[1]], pos2: [-9, 25.4, -12], look2: [EDGE[0], ROOF_H + 1.3, EDGE[1]], fov: 42 },
    actors: { astro: astroRoof() } }),
  CITY({ who: 'NARR', text: 'Astro. O herói mais famoso do país. Foi ele quem mandou os ninjas.', min: 4.4, fx: roof,
    cam: { at: 'astro', d: 3.2, yaw: 25, h: 0.3, push: 0.2, fov: 40 }, actors: { astro: astroRoof() } }),
  CITY({ who: 'NARR', text: 'Comenta aí: se você virasse um super soldado, qual era a primeira missão que você aceitava?', min: 5,
    cam: { pos: [7, 3, 10], look: [0, 1, 4], pos2: [9, 5, 14], look2: [0, 1, 4], fov: 46 }, actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 2.6, 'lie') } }),
  VOID({ who: 'NARR', text: 'Mas há um ano, você não conseguia fazer nem uma flexão.', min: 4,
    cam: { at: 'voce', d: 3, yaw: 10, h: 0.2, push: 0.3, fov: 40 }, actors: { voce: { p: [0, 0], r: 0, a: 'defeat', e: 'sad' } }, card: card('1 ANO ANTES', '', 0.4) }),
];

// ── ATO 2: QUEM VOCÊ ERA ──
const ATO2 = [
  CAMP({ who: 'NARR', text: 'Você era o recruta mais fraco do quartel.', min: 3.6,
    cam: { pos: [4, 1.6, 10.5], look: [0, 1.1, 4], pos2: [3.6, 1.6, 9], look2: [0, 1.1, 2], fov: 46 },
    actors: { soldado1: { p: [-2, 6], to: [-2, -8], a: 'run' }, soldado2: { p: [0, 7], to: [0, -7], a: 'run' }, soldado3: { p: [2, 6], to: [2, -8], a: 'run' }, voce: { p: [0, 9], to: [0, 5], a: 'walk', e: 'tired' } } }),
  CAMP({ who: 'NARR', text: 'Cinquenta quilos. Asma. Reprovado três vezes no teste físico.', min: 4.2,
    cam: { at: 'voce', d: 2.6, yaw: 20, h: 0.1, push: 0.2, fov: 40 }, actors: { voce: { p: [0, 2], r: 0, a: 'defeat', e: 'tired' } }, card: card('REPROVADO', '3 vezes', 0.5) }),
  CAMP({ who: 'NARR', text: 'Mas você tinha uma coisa que ninguém mais tinha: você nunca desistia.', min: 4.6,
    cam: { pos: [-2.5, 1.0, 5], look: [0, 1.2, 1], pos2: [-2, 1.0, 4.4], look2: [0, 1.2, 1.5], fov: 42 }, actors: { voce: { p: [0, -3], to: [0, 1.5], a: 'walk', e: 'angry' } } }),
  CAMP({ who: 'NARR', text: 'Numa noite, um homem de terno aparece no campo de treino. O General Brandão.', tod: 'night', min: 4.6,
    cam: { pos: [1.7, 1.7, 2.6], look: [0, 1.4, -2], fov: 42 },
    actors: { general: { p: [-0.4, -6], to: [0, -1.4], mv: [0, 0.7], a: 'walk', e: 'smug', seq: [[0.7, { a: 'idle', r: 0 }]] }, voce: { p: [0.3, 0.2], r: 180, a: 'idle', e: 'worried' } } }),
  CAMP({ who: 'NARR', text: 'Ele oferece uma vaga num programa secreto: o Projeto Titã.', tod: 'night', min: 4,
    cam: { pos: [4.4, 1.6, -0.6], look: [0.15, 1.45, -0.6], fov: 44 }, actors: { general: { p: [0, -1.4], r: 0, a: 'idle', e: 'smug' }, voce: { p: [0.3, 0.2], r: 180, a: 'idle', e: 'worried' } }, card: card('PROJETO TITÃ', 'ultra-secreto', 0.4) }),
  CAMP({ who: 'NARR', text: 'Ninguém sabe o que acontece lá dentro. Só sabem que nenhum voluntário voltou igual.', tod: 'night', min: 5,
    cam: { at: 'voce', d: 2.4, yaw: 70, h: 0.05, push: 0.25, fov: 38 }, actors: { voce: { p: [0.3, 0.2], r: 180, a: 'idle', e: 'worried' }, general: { p: [0, -1.4], r: 0, a: 'idle' } } }),
  CAMP({ who: 'NARR', text: 'Você assina na hora.', tod: 'night', min: 2.6,
    cam: { at: 'voce', d: 1.9, yaw: -10, h: 0.05, push: 0.2, fov: 36 }, actors: { voce: { p: [0.3, 0.2], r: 180, a: 'idle', e: 'angry' } }, card: card('ASSINADO', 'Projeto Titã', 0.35), sfx: [['ding', 0.5, 0.5]] }),
];

// ── ATO 3: O SORO ──
const ATO3 = [
  LAB({ who: 'NARR', text: 'O laboratório fica debaixo da cidade.', min: 3,
    cam: { pos: [2.6, 1.6, 4], look: [0, 1.2, -1.5], pos2: [2, 1.5, 3], look2: [0, 1.2, -1.5], fov: 46 },
    actors: { cifra: { p: [-0.8, -2], look: 'voce', a: 'idle', e: 'smug' }, kaka: { p: [0.9, -2], look: 'voce', a: 'idle', e: 'worried' }, voce: { p: [0, 2], to: [0, -0.4], a: 'walk', e: 'worried' } } }),
  LAB({ who: 'NARR', text: 'O Doutor Cifra mostra uma seringa com um líquido azul que brilha no escuro.', min: 4.6,
    cam: { pos: [0.5, 1.9, 0.5], look: [-0.7, 1.8, -1.8], pos2: [0.3, 1.9, 0], look2: [-0.7, 1.8, -1.8], fov: 42 }, actors: { cifra: { p: [-0.8, -2], r: 20, a: 'idle', e: 'smug' } },
    fx: { throw: [{ shape: 'box', size: [0.06, 0.06, 0.3], color: '#3ec8ff', glow: true, from: [-0.45, 1.85, -1.5], to: [-0.45, 1.85, -1.5], at: [0, 1], arc: 0, spin: 0 }] } }),
  LAB({ who: 'NARR', text: 'O soro reescreve os seus músculos, os seus ossos e o seu sistema nervoso.', min: 4.6,
    cam: { at: 'voce', d: 2.4, yaw: 25, h: 0.1, push: 0.25, fov: 40 }, actors: { voce: { p: [0, -0.4], r: 0, a: 'idle', e: 'worried' }, kaka: { p: [0.7, -0.6], look: 'voce', a: 'idle' } },
    card: card('SORO TITÃ', 'músculos · ossos · nervos', 0.35) }),
  LAB({ who: 'KAKA', text: 'Vai doer. Muito.', min: 2.2,
    cam: { pos: [-0.7, 1.95, 0.4], look: [0.7, 1.8, -0.6], fov: 40 }, actors: { kaka: { p: [0.7, -0.6], r: -60, a: 'idle', e: 'worried' } } }),
  LAB({ who: 'NARR', text: 'E dói.', min: 2, shake: 0.06,
    cam: { at: 'voce', d: 2.2, yaw: 0, h: 0.2, push: 0.3, fov: 38 }, actors: { voce: { p: [0, -0.4], r: 0, a: 'hurt', e: 'shock' } }, sfx: [['boom', 0.15]] }),
  LAB({ who: 'NARR', text: 'Durante três dias, o seu corpo queima por dentro.', min: 3.6, tod: 'horror',
    cam: { pos: [2.6, 3.6, 2.2], look: [0, 0.3, -2.2], pos2: [2.2, 3.2, 1.8], look2: [0, 0.3, -2.2], fov: 50 }, actors: { voce: { p: [0, -0.6], r: 0, a: 'lie', e: 'closed' } }, card: card('3 DIAS', '', 0.3) }),
  LAB({ who: 'NARR', text: 'No quarto dia, você acorda… e o mundo está lento.', min: 4,
    cam: { at: 'vocesoldado', d: 2.6, yaw: 25, h: 0.1, push: 0.25, fov: 40 }, actors: { vocesoldado: { p: [0, -0.6], r: 0, a: 'idle', e: 'flat' } }, card: card('DIA 4', '', 0.2) }),
  VOID({ who: 'NARR', text: 'Um ser humano normal reage ao que vê em cerca de um quarto de segundo.', min: 4.4,
    cam: { pos: [3, 1.5, 4], look: [0, 1.2, 0], pos2: [-3, 1.5, 4], look2: [0, 1.2, 0], fov: 44 }, actors: { voce: { p: [0, 0], r: 20, a: 'idle', e: 'flat' } }, card: card('0,25 s', 'reação humana') }),
  VOID({ who: 'NARR', text: 'Você reage em dois centésimos.', min: 3,
    cam: { at: 'vocesoldado', d: 2.4, yaw: 0, h: 0.1, push: 0.3, fov: 38 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'idle', e: 'flat' } }, card: card('0,02 s', 'você') }),
  VOID({ who: 'NARR', text: 'Uma bala de fuzil voa a quase mil metros por segundo. Para você, parece uma bolinha de papel.', min: 5.4,
    cam: { pos: [1.8, 1.6, -2.2], look: [0, 1.45, -0.6], fov: 44 }, actors: { vocesoldado: { p: [0, 0], r: 180, a: 'idle', e: 'flat', seq: [[0.86, { a: 'punch' }]] } },
    fx: { throw: [{ shape: 'box', size: [0.07, 0.07, 0.2], color: '#ffd27a', glow: true, from: [0.15, 1.5, -6], to: [0.15, 1.5, -0.45], at: [0.1, 0.9], arc: 0, spin: 0 }] } }),
  VOID({ who: 'NARR', text: 'Os seus músculos ficam três vezes mais densos. E o seu coração bate só quarenta vezes por minuto, mesmo em combate.', min: 6,
    cam: { at: 'vocesoldado', d: 3, yaw: 30, h: 0.2, push: 0.2, fov: 42 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'idle', e: 'flat' } }, card: card('40 BPM', 'mesmo em combate', 0.55) }),
];

// ── ATO 4: O TREINO ──
const ATO4 = [
  CAMP({ who: 'NARR', text: 'Começa o treino.', min: 2.2,
    cam: { pos: [0, 4, 9], look: [0, 1, 1], fov: 48 }, actors: { vocesoldado: { p: [0, 2], r: 0, a: 'idle' }, soldado1: { p: [-2, 1.5], r: 0, a: 'idle' }, soldado2: { p: [2, 1.5], r: 0, a: 'idle' } } }),
  CAMP({ who: 'NARR', text: 'Corrida de vinte quilômetros com cem quilos nas costas. Você termina primeiro.', min: 5,
    cam: { pos: [7, 1.6, 3], look: [0, 1.1, -1], pos2: [6, 1.5, -5], look2: [0, 1.1, -8], fov: 46 },
    actors: { vocesoldado: { p: [0, 6], to: [0, -12], a: 'carry', e: 'flat' }, soldado1: { p: [-2, 8], to: [-2, -3], a: 'run', e: 'tired' }, soldado2: { p: [2, 9], to: [2, -1], a: 'run', e: 'tired' } },
    fx: { throw: [{ shape: 'box', size: [0.45, 0.55, 0.25], color: '#4d5a32', from: [0, 1.4, 6.18], to: [0, 1.4, -11.82], at: [0, 1], arc: 0, spin: 0 }] },
    card: card('20 km', 'com 100 kg nas costas', 0.3) }),
  VOID({ who: 'NARR', text: 'Na vida real, a semana mais dura do treino das forças especiais dura cinco dias e meio, com umas quatro horas de sono no total.', min: 6.5,
    cam: { pos: [0, 1.5, 4.5], look: [0, 1.2, 0], pos2: [0, 1.3, 3.4], look2: [0, 1.2, 0], fov: 42 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'idle', e: 'tired' } }, card: card('5,5 DIAS', '≈ 4 horas de sono no total') }),
  CAMP({ who: 'NARR', text: 'Você faz isso todas as semanas. Durante seis meses.', min: 3.6,
    cam: { pos: [0, 1.2, 6], look: [0, 1, 0], pos2: [1, 1.2, 6], look2: [1, 1, 0], fov: 46 }, actors: { vocesoldado: { p: [-6, 0], to: [6, 0], a: 'run', e: 'flat' } }, card: card('6 MESES', '', 0.3) }),
  CAMP({ who: 'NARR', text: 'Os outros soldados param de rir de você.', min: 3.4,
    cam: { pos: [0, 1.5, 6], look: [0, 1.2, 0], fov: 44 },
    actors: { vocesoldado: { p: [-4, 1.2], to: [4, 1.2], a: 'walk' }, soldado1: { p: [-1.8, -0.8], r: 0, a: 'victory', e: 'happy' }, soldado2: { p: [0, -1.2], r: 0, a: 'victory', e: 'happy' }, soldado3: { p: [1.8, -0.8], r: 0, a: 'victory', e: 'happy' } } }),
  CAMP({ who: 'NARR', text: 'E então chegam eles. Os Sombras.', tod: 'night', min: 3.4,
    cam: { pos: [0, 1.2, 7], look: [0, 1.4, 0], pos2: [0, 1.0, 5.5], look2: [0, 1.4, 0], fov: 46 },
    actors: Object.fromEntries([-3, -1.8, -0.6, 0.6, 1.8, 3].map((x, i) => [N(i + 1), { p: [x, -4 + Math.abs(x) * 0.3], to: [x, -1.6 + Math.abs(x) * 0.3], mv: [0, 0.6], a: 'walk', seq: [[0.6, { a: 'idle', r: 0 }]] }])), sfx: [['whoosh', 0.3]] }),
  CAMP({ who: 'NARR', text: 'Seis ninjas, a unidade de elite do Projeto Titã. O trabalho deles é testar você. Todas as noites.', tod: 'night', min: 6,
    cam: { pos: [0.4, 1.4, 3.4], look: [0, 1.2, -1.2], pos2: [0.3, 1.4, 2.8], look2: [0, 1.2, -1.2], fov: 44 }, actors: { ninja3: { p: [-0.6, -1.4], r: 0, a: 'idle' }, ninja4: { p: [0.6, -1.4], r: 0, a: 'idle' }, ninja2: { p: [-1.8, -1.06], r: 0, a: 'idle' }, ninja5: { p: [1.8, -1.06], r: 0, a: 'idle' } } }),
  CAMP({ who: 'NARR', text: 'Na primeira noite, eles quase matam você.', tod: 'night', min: 3.6, shake: 0.03,
    cam: { pos: [3, 1.4, 3.4], look: [0, 0.7, 0], fov: 44 },
    actors: { vocesoldado: { p: [0, 0], r: 0, a: 'hurt', seq: [[0.4, { a: 'lie' }]] }, ...ring(0, 0, 1.5, 'punch', 3) }, sfx: [['bonk', 0.15], ['bonk', 0.35]] }),
  CAMP({ who: 'NARR', text: 'Na trigésima, você vence dois.', tod: 'night', min: 3.2,
    cam: { pos: [0.8, 2.4, 4.4], look: [0, 1, -0.6], fov: 46 },
    actors: { vocesoldado: { p: [0, 0], r: 180, a: 'punch' }, ninja1: { p: [2, -0.4], r: 0, a: 'lie' }, ninja2: { p: [-2, -0.2], r: 90, a: 'lie' }, ninja3: { p: [0, -1.2], r: 0, a: 'hurt' } }, card: card('NOITE 30', '', 0.15), sfx: [['bonk', 0.1]] }),
  CAMP({ who: 'NARR', text: 'Na centésima, você vence os seis… de olhos vendados.', tod: 'night', min: 4.4,
    cam: { pos: [1.4, 3.2, 5.2], look: [0, 1, 0], pos2: [0.5, 2.15, 1.6], look2: [0, 2.0, 0], fov: 40 },
    actors: { vocesoldado: { p: [0, 0], r: 0, a: 'idle', e: 'closed' }, ...Object.fromEntries([[-2.2, -0.6], [-1.5, -2], [0, -2.6], [1.5, -2], [2.3, -0.8], [-2.6, 0.8]].map((q, i) => [N(i + 1), { p: q, r: i * 60, a: 'lie' }])) },
    fx: { throw: [{ shape: 'box', size: [0.28, 0.07, 0.27], color: '#151515', from: [0, 2.1, 0.06], to: [0, 2.1, 0.06], at: [0, 1], arc: 0, spin: 0 }] }, card: card('NOITE 100', 'olhos vendados', 0.15) }),
];

// ── ATO 5: A VERDADE ──
const ATO5 = [
  CAMP({ who: 'NARR', text: 'No fim do treino, o General traz uma visita.', min: 3.4,
    cam: { pos: [4, 1.6, 6], look: [0, 2, -1], fov: 46 },
    actors: { general: { p: [-1.4, -5], to: [-1.2, -1], mv: [0, 0.6], a: 'walk', seq: [[0.6, { a: 'idle', r: 0 }]] }, astro: { p: [0.6, -1], r: 0, a: 'idle', e: 'smug', lift: [7, 0] }, vocesoldado: { p: [0.4, 2.4], r: 180, a: 'idle' } } }),
  CAMP({ who: 'NARR', text: 'Astro. O primeiro super soldado do Projeto Titã. Hoje, o herói mais amado do país.', min: 5.2,
    cam: { at: 'astro', d: 3, yaw: 30, h: 0.2, push: 0.2, fov: 40 }, actors: { astro: { p: [0.6, -1], r: 0, a: 'idle', e: 'smug' }, general: { p: [-1.2, -1], r: 0, a: 'idle' } } }),
  CAMP({ who: 'ASTRO', text: 'Então esse é o novo modelo. Bonitinho.', min: 2.8,
    cam: { pos: [0.1, 1.6, 2.2], look: [0.6, 1.5, -1], fov: 40 }, actors: { astro: { p: [0.6, -1], r: 0, a: 'idle', e: 'smug' }, vocesoldado: { p: [0.4, 2.4], r: 180, a: 'idle' } } }),
  LAB({ who: 'NARR', text: 'Naquela noite, a Doutora Kaká te mostra os arquivos.', min: 3.4,
    cam: { pos: [-1.6, 1.5, 1.9], look: [0.05, 1.25, -0.65], fov: 42 },
    actors: { kaka: { p: [-0.5, -1], look: 'vocesoldado', a: 'idle', e: 'worried' }, vocesoldado: { p: [0.6, -0.3], look: 'kaka', a: 'idle', e: 'flat' } },
    fx: { throw: [{ shape: 'box', size: [0.32, 0.02, 0.24], color: '#e8e2cc', from: [-0.1, 1.15, -0.65], to: [-0.1, 1.15, -0.65], at: [0, 1], arc: 0, spin: 0 }] } }),
  LAB({ who: 'NARR', text: 'O Projeto Titã nunca foi para proteger o país. Era para vender super soldados a quem pagasse mais.', min: 6,
    cam: { at: 'kaka', d: 2.4, yaw: 60, h: 0.1, push: 0.2, fov: 38 }, actors: { kaka: { p: [-0.5, -1], look: 'vocesoldado', a: 'idle', e: 'worried' }, vocesoldado: { p: [0.6, -0.3], look: 'kaka', a: 'idle' } },
    card: card('CONFIDENCIAL', 'Projeto Titã · lista de compradores', 0.35) }),
  LAB({ who: 'NARR', text: 'E o Astro tinha uma condição para assinar o contrato: ninguém pode ser mais forte que ele.', min: 5.4,
    cam: { at: 'vocesoldado', d: 2.4, yaw: -60, h: 0.05, push: 0.2, fov: 38 }, actors: { vocesoldado: { p: [0.6, -0.3], look: 'kaka', a: 'idle', e: 'angry' }, kaka: { p: [-0.5, -1], look: 'vocesoldado', a: 'idle' } } }),
  LAB({ who: 'NARR', text: 'Você não é o novo herói. Você é um problema a ser eliminado.', min: 4,
    cam: { at: 'vocesoldado', d: 1.8, yaw: 0, h: 0.05, push: 0.2, fov: 34 }, actors: { vocesoldado: { p: [0.6, -0.3], look: 'kaka', a: 'idle', e: 'angry' } } }),
];

// ── ATO 6: A FUGA ──
const ATO6 = [
  LAB({ who: 'NARR', text: 'Às três da manhã, os alarmes disparam.', tod: 'horror', min: 3,
    cam: { at: 'vocesoldado', d: 3, yaw: 30, h: 0.2, push: 0.2, fov: 42 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'idle', e: 'flat', seq: [[0.4, { r: 180 }]] } }, fx: { alarm: true }, card: card('03:00', '', 0.15), sfx: [['thud', 0.2]] }),
  LAB({ who: 'NARR', text: 'Vinte soldados invadem o corredor. Você conhece todos pelo nome.', tod: 'horror', min: 4.6,
    cam: { pos: [0.6, 1.6, 3.4], look: [0, 1.2, -3], fov: 46 },
    actors: { vocesoldado: { p: [0, 1.4], r: 180, a: 'idle' }, soldado1: { p: [-1, -7], to: [-1, -1.8], a: 'run' }, soldado2: { p: [0, -8], to: [0, -2.4], a: 'run' }, soldado3: { p: [1, -7], to: [1, -1.8], a: 'run' } } }),
  LAB({ who: 'NARR', text: 'Você não luta contra eles. Desvia. Desarma. Deita cada um no chão, com cuidado.', tod: 'horror', min: 5.6,
    cam: { pos: [4.4, 1.8, 3.2], look: [0, 1, -0.8], pos2: [3.6, 1.8, 3.8], look2: [0, 1, -0.8], fov: 46 },
    actors: { vocesoldado: { p: [0, 0], r: 180, a: 'idle', seq: [[0.12, { a: 'roll' }], [0.32, { a: 'idle' }], [0.4, { r: 220, a: 'punch' }], [0.68, { r: 140, a: 'punch' }]] },
      soldado1: { p: [-0.6, -3], to: [-0.4, -0.8], mv: [0, 0.4], a: 'run', seq: [[0.4, { a: 'hurt', r: 0 }], [0.5, { a: 'lie' }]] },
      soldado2: { p: [0.8, -4], to: [0.6, -0.9], mv: [0.3, 0.68], a: 'run', seq: [[0.68, { a: 'hurt', r: -30 }], [0.78, { a: 'lie' }]] },
      soldado3: { p: [0, -5], to: [0, -2.6], mv: [0.5, 0.8], a: 'run', seq: [[0.8, { a: 'idle', r: 0 }]] } } }),
  VOID({ who: 'NARR', text: 'Se você está curtindo, se inscreve no canal. Um super soldado sempre precisa de reforços.', min: 5,
    cam: { at: 'vocesoldado', d: 2.6, yaw: 15, h: 0.1, push: 0.2, fov: 40 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'idle', e: 'happy' } }, card: card('INSCREVA-SE', '', 0.3) }),
  CITY({ who: 'NARR', text: 'Você sai pela tampa de um bueiro, no meio da avenida principal.', min: 4.2,
    cam: { pos: [2.4, 0.9, 7.2], look: [0.3, 0.8, 4.2], fov: 46 }, actors: { vocesoldado: vs('idle', { lift: [-1.8, 0] }) },
    fx: { throw: [{ shape: 'coin', size: [1.3, 0.05, 1.3], color: '#2a2a2e', from: [1.1, 0.03, 4.6], to: [1.1, 0.03, 4.6], at: [0, 1], arc: 0, spin: 0 }] } }),
  CITY({ who: 'NARR', text: 'Em todos os telões da cidade, aparece o Astro.', min: 3.4, news: 'PROJETO MILITAR ATACADO · SOLDADO PERIGOSO À SOLTA', fx: roof,
    cam: { pos: [-8, 25.2, -11], look: [EDGE[0], ROOF_H + 1.2, EDGE[1]], pos2: [-9, 25.4, -12.5], look2: [EDGE[0], ROOF_H + 1.3, EDGE[1]], fov: 42 }, actors: { astro: astroRoof() } }),
  CITY({ who: 'ASTRO', text: 'Eu mesmo vou capturar esse traidor.', min: 3, news: 'AO VIVO: ASTRO PROMETE CAPTURAR O FUGITIVO', fx: roof,
    cam: { at: 'astro', d: 2.6, yaw: 10, h: 0.2, push: 0.15, fov: 38 }, actors: { astro: astroRoof() } }),
];

// ── ATO 7: OS NINJAS (volta à abertura) ──
const ATO7 = [
  CITY({ who: 'NARR', text: 'E voltamos ao início. Seis ninjas, no meio da avenida.', min: 4,
    cam: { pos: [0, 14, 18], look: [0, 0, 4], pos2: [-4, 6, 13], look2: [0, 0.8, 4], fov: 46 }, actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 3.2) } }),
  CITY({ who: 'NARR', text: 'Só que agora você sabe uma coisa que eles não sabem.', min: 3.6,
    cam: { at: 'vocesoldado', d: 2.2, yaw: -20, h: 0.05, push: 0.2, fov: 36 }, actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 3.2) } }),
  CITY({ who: 'NARR', text: 'Você treinou com os Sombras durante cem noites. Conhece cada golpe. Cada respiração.', min: 5.6, shake: 0.012,
    cam: { pos: [5, 6.5, 12.5], look: [0, 0.6, 4], pos2: [-5, 6.5, 12.5], look2: [0, 0.6, 4], fov: 46 },
    actors: { vocesoldado: vs('idle', { seq: [[0.2, { r: 90, a: 'punch' }], [0.45, { r: -90, a: 'punch' }], [0.7, { r: 180, a: 'punch' }]] }),
      ninja1: attacker([5, 4.4], [1.1, 4], 0.02, 0.2), ninja2: attacker([-5, 3.6], [-1.1, 4], 0.27, 0.45), ninja3: attacker([0.6, -1.5], [0.1, 2.9], 0.5, 0.7),
      ninja4: { p: [3, 7], look: 'vocesoldado', a: 'idle' }, ninja5: { p: [-3, 7.2], look: 'vocesoldado', a: 'idle' }, ninja6: { p: [3.4, 0.6], look: 'vocesoldado', a: 'idle' } },
    sfx: [['bonk', 0.22], ['bonk', 0.47], ['bonk', 0.72]] }),
  CITY({ who: 'NARR', text: 'Cada ninja que cai, cai do jeito que você escolheu: sem sangue, sem morte.', min: 4.8, shake: 0.012,
    cam: { pos: [-5, 2.2, 9.6], look: [0, 0.8, 4], fov: 46 },
    actors: { vocesoldado: vs('idle', { seq: [[0.2, { r: 0, a: 'punch' }], [0.5, { r: 60, a: 'punch' }], [0.78, { r: 135, a: 'punch' }]] }),
      ninja4: attacker([0.5, 9], [0, 5.1], 0, 0.2), ninja5: attacker([5, 7], [0.9, 4.6], 0.25, 0.5), ninja6: attacker([4.5, 0], [0.8, 3.2], 0.55, 0.78),
      ninja1: { p: [1.4, 3.8], r: 90, a: 'lie' }, ninja2: { p: [-1.4, 3.8], r: -90, a: 'lie' }, ninja3: { p: [0.1, 2.3], r: 0, a: 'lie' } },
    sfx: [['bonk', 0.22], ['bonk', 0.52], ['bonk', 0.8]] }),
  CITY({ who: 'NARR', text: 'Quando o último cai, a avenida inteira fica em silêncio.', min: 4,
    cam: { pos: [0, 9, 14], look: [0, 0, 4], pos2: [0, 12, 18], look2: [0, 0, 4], fov: 46 }, actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 2.4, 'lie') } }),
];

// ── ATO 8: ASTRO ──
const AST = [0, -0.5];   // onde o Astro aterra (à frente do herói)
const ATO8 = [
  CITY({ who: 'NARR', text: 'Então ele desce do céu. A capa dourada aberta como uma bandeira.', min: 4.6,
    cam: { pos: [3.6, 1.3, 8], look: [0, 14, -0.5], pos2: [3.4, 1.4, 7.6], look2: [0, 1.6, -0.5], fov: 50 },
    actors: { astro: { p: AST, r: 0, a: 'idle', e: 'smug', lift: [15, 0] }, vocesoldado: vs('idle', { r: 180 }) } }),
  CITY({ who: 'ASTRO', text: 'Você podia ter sido meu parceiro.', min: 2.8,
    cam: { pos: [0.5, 1.7, 3.2], look: [0, 1.6, -0.5], fov: 36 }, actors: { astro: { p: AST, r: 0, a: 'idle', e: 'smug' }, vocesoldado: vs('idle', { r: 180 }) } }),
  CITY({ who: 'VOCE', text: 'Eu não sou de ninguém.', min: 2.4,
    cam: { pos: [-0.5, 1.7, 0.4], look: [0, 1.6, 4], fov: 36 }, actors: { astro: { p: AST, r: 0, a: 'idle' }, vocesoldado: vs('idle', { r: 180, e: 'angry' }) } }),
  CITY({ who: 'NARR', text: 'Ele é mais forte que você. Recebeu o primeiro soro, a dose mais alta.', min: 4.6,
    cam: { pos: [5, 1.5, 2], look: [0, 1.3, 1.8], fov: 44 }, actors: { astro: { p: AST, r: 0, a: 'idle', e: 'smug' }, vocesoldado: vs('idle', { r: 180 }) } }),
  CITY({ who: 'NARR', text: 'O primeiro soco joga você longe, contra um ônibus estacionado.', min: 4.6, shake: 0.03,
    cam: { pos: [9, 2, 2], look: [2.5, 1.2, 4.5], fov: 48 },
    actors: { astro: { p: [0, 2.2], r: 0, a: 'idle', e: 'angry', seq: [[0.15, { a: 'punch' }]] },
      vocesoldado: { p: [0, 3.4], to: [5.4, 7.6], mv: [0.25, 0.5], r: 180, a: 'idle', lift: [0, 0], seq: [[0.22, { a: 'hurt' }], [0.52, { a: 'lie' }]] } },
    fx: { throw: [{ shape: 'bus', from: [7.2, 0, 8.4], to: [7.2, 0, 8.4], at: [0, 1], arc: 0, spin: 0 }], boom: [{ p: [6, 1.2, 8], at: 0.5, size: 0.4 }] }, sfx: [['bonk', 0.22], ['boom', 0.5]] }),
  CITY({ who: 'NARR', text: 'O segundo, contra um poste.', min: 3, shake: 0.03,
    cam: { pos: [-3.6, 1.6, 16], look: [-8, 1.5, 10.5], fov: 46 },
    actors: { astro: { p: [-5.4, 8], look: [-9.6, 11], a: 'idle', e: 'angry', seq: [[0.12, { a: 'punch' }]] },
      vocesoldado: { p: [-6.4, 8.8], to: [-9.8, 11.1], mv: [0.2, 0.45], r: faceTo([-6.4, 8.8], [-5.4, 8]), a: 'hurt', seq: [[0.46, { a: 'lie' }]] } },
    sfx: [['clang', 0.45]] }),
  CITY({ who: 'NARR', text: 'Mas o Astro tem um problema: nunca treinou. Nunca precisou.', min: 4.4,
    cam: { at: 'astro', d: 3, yaw: 30, h: 0.2, push: 0.15, fov: 42 }, actors: { astro: { p: [-5.4, 8], look: [-9.6, 11], a: 'idle', e: 'smug' } } }),
  CITY({ who: 'NARR', text: 'Ele luta como quem nunca perdeu. Você luta como quem perdeu cem noites seguidas.', min: 5.6,
    cam: { pos: [4, 1.5, 7.4], look: [-1, 1.2, 4], pos2: [3, 1.6, 8], look2: [-1, 1.2, 4], fov: 44 },
    actors: { astro: { p: [0.2, 4], r: -90, a: 'punch', e: 'angry', seq: [[0.3, { a: 'idle' }], [0.36, { a: 'slash' }], [0.7, { a: 'idle' }], [0.74, { a: 'punch' }]] },
      vocesoldado: { p: [-1.6, 4], r: 90, a: 'roll', seq: [[0.3, { a: 'idle' }], [0.38, { a: 'roll' }], [0.7, { a: 'idle' }], [0.76, { a: 'roll' }]] } } }),
  CITY({ who: 'NARR', text: 'Você espera. Desvia. Espera mais.', min: 3.6,
    cam: { pos: [-0.8, 1.6, 8.6], look: [-0.7, 1.35, 4], fov: 40 },
    actors: { astro: { p: [0.2, 4], r: -90, a: 'idle', e: 'angry', seq: [[0.35, { a: 'punch' }], [0.6, { a: 'idle' }]] },
      vocesoldado: { p: [-1.6, 4], r: 90, a: 'idle', e: 'flat', seq: [[0.38, { a: 'roll' }], [0.62, { a: 'idle' }]] } } }),
  CITY({ who: 'NARR', text: 'E quando ele abre a guarda para o golpe final, você entra.', min: 4,
    cam: { pos: [-0.6, 1.6, 8.4], look: [-0.6, 1.35, 4], fov: 42 },
    actors: { astro: { p: [0.2, 4], r: -90, a: 'idle', e: 'angry', seq: [[0.2, { a: 'swordup' }]] },
      vocesoldado: { p: [-1.6, 4], to: [-0.5, 4], mv: [0.6, 0.8], r: 90, a: 'idle', seq: [[0.6, { a: 'run' }], [0.8, { a: 'punch' }]] } }, sfx: [['whoosh', 0.62]] }),
  CITY({ who: 'NARR', text: 'Um golpe só. No ponto exato que os Sombras te ensinaram.', min: 3.6, shake: 0.05,
    cam: { pos: [-0.1, 1.6, 7.6], look: [-0.05, 1.35, 4], pos2: [-0.1, 1.6, 6.9], look2: [-0.05, 1.35, 4], fov: 40 },
    actors: { astro: { p: [0.4, 4], r: -90, a: 'hurt', e: 'shock' }, vocesoldado: { p: [-0.5, 4], r: 90, a: 'punch' } }, sfx: [['boom', 0.12]] }),
  CITY({ who: 'NARR', text: 'O herói mais amado do país cai de joelhos, ao vivo, em todos os telões da cidade.', min: 5, news: 'AO VIVO: ASTRO DERROTADO NO CENTRO DA CIDADE',
    cam: { pos: [0, 1.5, 7.4], look: [0.1, 1.1, 4], pos2: [0, 1.6, 7.9], look2: [0.1, 1.1, 4], fov: 42 }, actors: { astro: { p: [0.4, 4], r: -90, a: 'defeat', e: 'sad' }, vocesoldado: { p: [-1, 4], r: 90, a: 'idle' } } }),
];

// ── ATO 9: O PAYOFF ──
const ATO9 = [
  CITY({ who: 'NARR', text: 'Nesse momento, a Doutora Kaká publica os arquivos do Projeto Titã.', min: 4.4, news: 'ARQUIVOS SECRETOS: PROJETO TITÃ VENDIA SUPER SOLDADOS',
    cam: { pos: [3, 1.6, 6.8], look: [5, 1.5, 9], pos2: [3.3, 1.6, 7.1], look2: [5, 1.5, 9], fov: 40 }, actors: { kaka: { p: [5, 9], r: faceTo([5, 9], [3, 6.8]), a: 'idle', e: 'happy' } } }),
  CITY({ who: 'NARR', text: 'O General Brandão é preso antes do amanhecer.', tod: 'dawn', min: 3.8,
    cam: { pos: [8.5, 2.2, 13.5], look: [3, 1.1, 8.5], fov: 42 },
    actors: { general: { p: [3, 6], to: [3, 10], a: 'walk', e: 'sad' }, soldado1: { p: [3.8, 6], to: [3.8, 10], a: 'walk' }, soldado2: { p: [2.2, 6], to: [2.2, 10], a: 'walk' } } }),
  CITY({ who: 'NARR', text: 'E os soldados que caçaram você nos corredores… comemoram quando você passa.', tod: 'dawn', min: 5,
    cam: { pos: [0, 1.6, 12], look: [0, 1.2, 4], pos2: [0, 1.4, 9], look2: [0, 1.2, 4], fov: 46 },
    actors: { vocesoldado: { p: [0, 2], to: [0, 6], a: 'walk' }, soldado1: { p: [-2, 4], r: 90, a: 'victory' }, soldado2: { p: [2, 4.5], r: -90, a: 'victory' }, soldado3: { p: [-2.2, 6], r: 90, a: 'victory' } } }),
  CITY({ who: 'NARR', text: 'Um ano atrás, você não conseguia fazer uma flexão.', tod: 'dawn', min: 3.4,
    cam: { at: 'vocesoldado', d: 2.4, yaw: 20, h: 0.05, push: 0.15, fov: 38 }, actors: { vocesoldado: { p: [0, 6], r: 0, a: 'idle', e: 'flat' } } }),
  CITY({ who: 'NARR', text: 'Hoje, você descobriu que a sua força nunca foi o soro.', tod: 'dawn', min: 3.8,
    cam: { at: 'vocesoldado', d: 2, yaw: -15, h: 0.05, push: 0.15, fov: 36 }, actors: { vocesoldado: { p: [0, 6], r: 0, a: 'idle', e: 'happy' } } }),
  CITY({ who: 'NARR', text: 'Foi aquilo que você sempre teve: você nunca desiste.', tod: 'dawn', min: 3.8,
    cam: { pos: [0, 4, 12], look: [0, 1.2, 6], pos2: [0, 30, 40], look2: [0, 0, 0], fov: 46 }, actors: { vocesoldado: { p: [0, 6], r: 0, a: 'idle' } } }),
  CITY({ who: 'NARR', text: 'E aí? Se você fosse um super soldado, ia trabalhar para o governo… ou sozinho? Comenta.', tod: 'dawn', min: 5, tail: 0.6,
    cam: { at: 'vocesoldado', d: 3, yaw: 25, h: 0.1, push: 0.1, fov: 40 }, actors: { vocesoldado: { p: [0, 6], r: 0, a: 'idle', e: 'happy' } }, card: card('COMENTA', 'governo ou sozinho?', 0.5) }),
];

export default [...ATO1, ...ATO2, ...ATO3, ...ATO4, ...ATO5, ...ATO6, ...ATO7, ...ATO8, ...ATO9];

export const meta = {
  kind: 'long',
  title: 'E se você fosse treinado para ser um SUPER SOLDADO?',
  description: 'Você era o recruta mais fraco do quartel. Até entrar no Projeto Titã. Mas o herói mais famoso do país não aceita ninguém mais forte que ele.\n\nAnimação original feita com ajuda de IA (vozes e produção).\nMúsica: "Investigations" — Kevin MacLeod (incompetech.com), licença Creative Commons BY 4.0 (creativecommons.org/licenses/by/4.0/).',
  tags: ['e se', 'super soldado', 'e se você', 'história animada', 'animação 3d', 'super herói'],
  categoryId: '1',
};
