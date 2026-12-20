// VÍDEO LONGO 02 — "E se você fosse treinado para ser um SUPER SOLDADO?" (outro canal do dono)
// História ORIGINAL (sem nomes nem personagens de editoras). Estilo PS1 / San Andreas: humanos low poly (Quaternius),
// metrópole de arranha-céus, imagem pixelizada, faixas de cinema. Narração NARR (voz grátis Microsoft). ≈8 min.
// Elenco: voce (recruta) → vocesoldado (depois do soro), astro (herói de capa = vilão), general, cifra, kaka (médica),
// soldado1..3, ninja1..6 (os Sombras).

const CINE = { style2: true, cap: false, letterbox: true, grade: 'saturate(0.85) contrast(1.1) brightness(0.98)', voiceSpeed: 0.97 };
const S = (o) => ({ ...CINE, ...o });
const CITY = (o) => S({ set: 'metropole', tod: 'night', ...o });
const CAMP = (o) => S({ set: 'wild', tod: 'day', ...o });
const LAB = (o) => S({ set: 'cave', tod: 'cave', ...o });
const VOID = (o) => S({ set: 'domain', tod: 'night', domain: { deco: 'void', top: '#05060c', bot: '#141a2e', floor: '#0c0f1a', line: '#5aa8ff' }, ...o });
const card = (t, s = '', at = 0.25) => ({ t, s, at, top: true });
const N = (i) => `ninja${i}`;
// anel de ninjas à volta de um ponto
const ring = (cx, cz, r, a = 'idle', n = 6, extra = {}) => Object.fromEntries(Array.from({ length: n }, (_, i) => {
  const ang = (i / n) * Math.PI * 2, x = cx + Math.cos(ang) * r, z = cz + Math.sin(ang) * r;
  return [N(i + 1), { p: [x, z], r: Math.atan2(cx - x, cz - z) * 180 / Math.PI + 180, a, e: 'angry', ...extra }];
}));
const HERO = [0, 4];
const vs = (a = 'idle', extra = {}) => ({ p: HERO, r: 180, a, e: 'flat', ...extra });

// ── ATO 1: ABERTURA NO CLÍMAX ──
const ATO1 = [
  CITY({ who: 'NARR', text: 'Trinta ninjas cercam você no meio da avenida.', hq: true, blocky: true, retro: true, ps1: true, min: 3.4,
    music: 'file:assets/music/lib/Investigations.mp3', musicGain: 0.15, duck: 0.6,
    cam: { pos: [0, 14, 18], look: [0, 0, 4], pos2: [3, 10, 14], look2: [0, 0.5, 4], fov: 46 },
    actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 3.2) } }),
  CITY({ who: 'NARR', text: 'Você está sozinho. Sem arma. Sem armadura. Só com o que te ensinaram.', min: 4.4,
    cam: { at: 'vocesoldado', d: 2.6, yaw: 25, h: 0.1, push: 0.2, fov: 40 }, actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 3.2) } }),
  CITY({ who: 'NARR', text: 'O primeiro ataca pelas costas. Você já sabia.', min: 3.2,
    cam: { pos: [4, 1.4, 8], look: [0, 1.2, 4], fov: 44 },
    actors: { vocesoldado: vs('punch', { r: 0 }), ninja1: { p: [0, 7], to: [0, 5.2], r: 180, a: 'run', e: 'angry' } }, sfx: [['bonk', 0.55]] }),
  CITY({ who: 'NARR', text: 'O segundo, o terceiro, o quarto. Você nem precisa olhar.', min: 3.6, shake: 0.02,
    cam: { pos: [-5, 1.6, 7], look: [0, 1.1, 4], pos2: [-3.5, 1.5, 8], look2: [0, 1.1, 4], fov: 46 },
    actors: { vocesoldado: vs('punch', { r: 120 }), ninja1: { p: [0, 5.4], r: 0, a: 'lie' }, ninja2: { p: [2.8, 5.6], r: 230, a: 'lie' }, ninja3: { p: [-2.6, 2.6], r: 40, a: 'hurt' }, ninja4: { p: [-2.4, 5.6], r: 130, a: 'run' } },
    sfx: [['bonk', 0.3], ['bonk', 0.55], ['bonk', 0.8]] }),
  CITY({ who: 'NARR', text: 'Lá no alto de um prédio, alguém assiste, com uma capa dourada balançando no vento.', min: 4.6,
    cam: { pos: [6, 2, 10], look: [-14, 22, -20], pos2: [5, 2, 9], look2: [-14, 24, -20], fov: 40 },
    actors: { astro: { p: [-14, -20], r: 30, a: 'idle', e: 'smug', lift: 24 } } }),
  CITY({ who: 'NARR', text: 'Astro. O herói mais famoso do país. Foi ele quem mandou os ninjas.', min: 4.2,
    cam: { at: 'astro', d: 3.4, yaw: 20, h: 0.2, push: 0.2, fov: 40 }, actors: { astro: { p: [-14, -20], r: 30, a: 'idle', e: 'smug', lift: 24 } } }),
  CITY({ who: 'NARR', text: 'Comenta aí: se você virasse um super soldado, qual era a primeira missão que você aceitava?', min: 5,
    cam: { pos: [9, 4, 13], look: [0, 1, 4], pos2: [11, 6, 16], look2: [0, 1, 4], fov: 46 }, actors: { vocesoldado: vs('victory'), ...ring(HERO[0], HERO[1], 3.6, 'lie') } }),
  VOID({ who: 'NARR', text: 'Mas há um ano, você não conseguia fazer nem uma flexão.', min: 4,
    cam: { at: 'voce', d: 3, yaw: 0, h: 0.2, push: 0.3, fov: 40 }, actors: { voce: { p: [0, 0], r: 0, a: 'defeat', e: 'sad' } }, card: card('1 ANO ANTES', '', 0.4) }),
];

// ── ATO 2: QUEM VOCÊ ERA ──
const ATO2 = [
  CAMP({ who: 'NARR', text: 'Você era o recruta mais fraco do quartel.', min: 3.4,
    cam: { pos: [6, 1.6, 6], look: [0, 1, -2], pos2: [5, 1.5, 4], look2: [-2, 1, -4], fov: 46 },
    actors: { soldado1: { p: [-2, 2], to: [-2, -8], a: 'run' }, soldado2: { p: [0, 3], to: [0, -7], a: 'run' }, soldado3: { p: [2, 2], to: [2, -8], a: 'run' }, voce: { p: [0, 6], to: [0, 2], a: 'walk', e: 'tired' } } }),
  CAMP({ who: 'NARR', text: 'Cinquenta quilos. Asma. Reprovado três vezes no teste físico.', min: 4.2,
    cam: { at: 'voce', d: 2.6, yaw: 20, h: 0.1, push: 0.2, fov: 40 }, actors: { voce: { p: [0, 2], r: 0, a: 'defeat', e: 'tired' } }, card: card('REPROVADO', '3 vezes', 0.5) }),
  CAMP({ who: 'NARR', text: 'Mas você tinha uma coisa que ninguém mais tinha: você nunca desistia.', min: 4.6,
    cam: { pos: [-4, 0.8, 5], look: [0, 1.2, 1], pos2: [-3, 0.9, 4], look2: [0, 1.2, 1], fov: 42 }, actors: { voce: { p: [0, 1], to: [0, -3], a: 'walk', e: 'angry' } } }),
  CAMP({ who: 'NARR', text: 'Numa noite, um homem de terno aparece no alojamento. O General Brandão.', tod: 'night', min: 4.6,
    cam: { at: 'general', d: 3, yaw: -20, h: 0.1, push: 0.2, fov: 42 }, actors: { general: { p: [0, -2], r: 0, a: 'idle', e: 'smug' }, voce: { p: [0.6, 0], r: 180, a: 'idle', e: 'worried' } } }),
  CAMP({ who: 'NARR', text: 'Ele oferece uma vaga num programa secreto: o Projeto Titã.', tod: 'night', min: 4,
    cam: { pos: [3, 1.6, 2], look: [0, 1.4, -1], fov: 44 }, actors: { general: { p: [0, -2], r: 0, a: 'idle', e: 'smug' }, voce: { p: [0.6, 0], r: 180, a: 'idle', e: 'worried' } }, card: card('PROJETO TITÃ', 'ultra-secreto', 0.4) }),
  CAMP({ who: 'NARR', text: 'Ninguém sabe o que acontece lá dentro. Só sabem que nenhum voluntário voltou igual.', tod: 'night', min: 5,
    cam: { at: 'voce', d: 2.4, yaw: 15, h: 0.05, push: 0.25, fov: 38 }, actors: { voce: { p: [0.6, 0], r: 180, a: 'idle', e: 'worried' } } }),
  CAMP({ who: 'NARR', text: 'Você assina na hora.', tod: 'night', min: 2.4,
    cam: { at: 'voce', d: 1.9, yaw: -10, h: 0.05, push: 0.2, fov: 36 }, actors: { voce: { p: [0.6, 0], r: 180, a: 'idle', e: 'angry' } }, sfx: [['ding', 0.5, 0.5]] }),
];

// ── ATO 3: O SORO ──
const ATO3 = [
  LAB({ who: 'NARR', text: 'O laboratório fica debaixo da cidade.', min: 3,
    cam: { pos: [3, 1.6, 4], look: [0, 1.2, -2], pos2: [2, 1.5, 2.6], look2: [0, 1.2, -2], fov: 46 },
    actors: { cifra: { p: [-0.8, -2], r: 20, a: 'idle', e: 'smug' }, kaka: { p: [0.9, -2], r: -20, a: 'idle', e: 'worried' }, voce: { p: [0, 0.5], r: 180, a: 'walk', e: 'worried', to: [0, -0.6] } } }),
  LAB({ who: 'NARR', text: 'O Doutor Cifra mostra uma seringa com um líquido azul que brilha no escuro.', min: 4.6,
    cam: { pos: [0.7, 1.9, 0.8], look: [-0.8, 1.65, -2], pos2: [0.4, 1.85, 0.3], look2: [-0.8, 1.65, -2], fov: 44 }, actors: { cifra: { p: [-0.8, -2], r: 20, a: 'idle', e: 'smug' } },
    fx: { throw: [{ shape: 'box', size: [0.05, 0.05, 0.25], color: '#5ad0ff', from: [-0.5, 1.4, -1.7], to: [-0.5, 1.4, -1.7], at: [0, 1], arc: 0, spin: 0 }] } }),
  LAB({ who: 'NARR', text: 'O soro reescreve os seus músculos, os seus ossos e o seu sistema nervoso.', min: 4.6,
    cam: { pos: [2, 1.2, 2], look: [0, 1, -0.6], pos2: [1.4, 1.3, 1.6], look2: [0, 1, -0.6], fov: 42 }, actors: { voce: { p: [0, -0.6], r: 0, a: 'sit', e: 'worried' } } }),
  LAB({ who: 'KAKA', text: 'Vai doer. Muito.', min: 2.2,
    cam: { at: 'kaka', d: 2.2, yaw: 20, h: 0.05, push: 0.2, fov: 38 }, actors: { kaka: { p: [0.9, -1.4], r: -60, a: 'idle', e: 'worried' } } }),
  LAB({ who: 'NARR', text: 'E dói.', min: 2, shake: 0.06,
    cam: { at: 'voce', d: 2, yaw: 0, h: 0.2, push: 0.3, fov: 38 }, actors: { voce: { p: [0, -0.6], r: 0, a: 'hurt', e: 'shock' } }, sfx: [['boom', 0.2]] }),
  LAB({ who: 'NARR', text: 'Durante três dias, o seu corpo queima por dentro.', min: 3.6, tod: 'horror',
    cam: { pos: [0, 3.2, 1.4], look: [0, 0.4, -0.6], pos2: [0, 2.6, 1.0], look2: [0, 0.4, -0.6], fov: 44 }, actors: { voce: { p: [0, -0.6], r: 0, a: 'lie', e: 'closed' } } }),
  LAB({ who: 'NARR', text: 'No quarto dia, você acorda… e o mundo está lento.', min: 4,
    cam: { at: 'vocesoldado', d: 2.6, yaw: 25, h: 0.1, push: 0.25, fov: 40 }, actors: { vocesoldado: { p: [0, -0.6], r: 0, a: 'idle', e: 'flat' } } }),
  VOID({ who: 'NARR', text: 'Um ser humano normal reage ao que vê em cerca de um quarto de segundo.', min: 4.4,
    cam: { pos: [3, 1.5, 4], look: [0, 1.2, 0], pos2: [-3, 1.5, 4], look2: [0, 1.2, 0], fov: 44 }, actors: { voce: { p: [-0.8, 0], r: 20, a: 'idle', e: 'flat' } }, card: card('0,25 s', 'reação humana') }),
  VOID({ who: 'NARR', text: 'Você reage em dois centésimos.', min: 3,
    cam: { at: 'vocesoldado', d: 2.4, yaw: 0, h: 0.1, push: 0.3, fov: 38 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'idle', e: 'flat' } }, card: card('0,02 s', 'você') }),
  VOID({ who: 'NARR', text: 'Uma bala de fuzil voa a quase mil metros por segundo. Para você, parece uma bolinha de papel.', min: 5.4,
    cam: { pos: [3, 1.5, 2], look: [0, 1.5, -1], fov: 42 }, actors: { vocesoldado: { p: [0, 0], r: 180, a: 'idle', e: 'flat' } },
    fx: { throw: [{ shape: 'box', size: [0.03, 0.03, 0.09], color: '#c9a45a', from: [0.1, 1.5, -6], to: [0.1, 1.5, -0.4], at: [0.1, 0.95], arc: 0, spin: 0 }] } }),
  VOID({ who: 'NARR', text: 'Os seus músculos ficam três vezes mais densos. E o seu coração bate só quarenta vezes por minuto, mesmo em combate.', min: 6,
    cam: { at: 'vocesoldado', d: 3, yaw: 30, h: 0.2, push: 0.2, fov: 42 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'victory', e: 'flat' } }, card: card('40 BPM', 'mesmo em combate', 0.55) }),
];

// ── ATO 4: O TREINO ──
const ATO4 = [
  CAMP({ who: 'NARR', text: 'Começa o treino.', min: 2,
    cam: { pos: [0, 6, 10], look: [0, 0, 0], fov: 50 }, actors: { vocesoldado: { p: [0, 2], r: 180, a: 'idle' }, soldado1: { p: [-2, 2.5], r: 180, a: 'idle' }, soldado2: { p: [2, 2.5], r: 180, a: 'idle' } } }),
  CAMP({ who: 'NARR', text: 'Corrida de vinte quilômetros com cem quilos nas costas. Você termina primeiro.', min: 5,
    cam: { at: 'vocesoldado', d: 4, yaw: 40, h: 0.3, push: 0.1, fov: 46 }, actors: { vocesoldado: { p: [0, 6], to: [0, -10], r: 180, a: 'carry', e: 'flat' }, soldado1: { p: [-2, 8], to: [-2, -4], a: 'run', e: 'tired' } } }),
  VOID({ who: 'NARR', text: 'Na vida real, a semana mais dura do treino das forças especiais dura cinco dias e meio, com umas quatro horas de sono no total.', min: 6.5,
    cam: { pos: [0, 1.5, 4.5], look: [0, 1.2, 0], pos2: [0, 1.3, 3.4], look2: [0, 1.2, 0], fov: 42 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'idle', e: 'tired' } }, card: card('5,5 DIAS', '≈ 4 horas de sono no total') }),
  CAMP({ who: 'NARR', text: 'Você faz isso todas as semanas. Durante seis meses.', min: 3.6,
    cam: { pos: [5, 1, 4], look: [0, 1, 0], pos2: [-5, 1, 4], look2: [0, 1, 0], fov: 46 }, actors: { vocesoldado: { p: [-3, 0], to: [3, 0], a: 'run', e: 'flat' } } }),
  CAMP({ who: 'NARR', text: 'Os outros soldados param de rir de você.', min: 3.2,
    cam: { pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 44 }, actors: { soldado1: { p: [-1.5, 0], r: 0, a: 'victory', e: 'happy' }, soldado2: { p: [0, -0.5], r: 0, a: 'victory', e: 'happy' }, soldado3: { p: [1.5, 0], r: 0, a: 'victory', e: 'happy' } } }),
  CAMP({ who: 'NARR', text: 'E então chegam eles. Os Sombras.', tod: 'night', min: 3.4,
    cam: { pos: [0, 1.2, 7], look: [0, 1.4, 0], pos2: [0, 1.0, 5.5], look2: [0, 1.4, 0], fov: 46 },
    actors: { ninja1: { p: [-3, -1], r: 0, a: 'idle' }, ninja2: { p: [-1.8, -1.6], r: 0, a: 'idle' }, ninja3: { p: [-0.6, -2], r: 0, a: 'idle' }, ninja4: { p: [0.6, -2], r: 0, a: 'idle' }, ninja5: { p: [1.8, -1.6], r: 0, a: 'idle' }, ninja6: { p: [3, -1], r: 0, a: 'idle' } }, sfx: [['whoosh', 0.3]] }),
  CAMP({ who: 'NARR', text: 'Seis ninjas, a unidade de elite do Projeto Titã. O trabalho deles é testar você. Todas as noites.', tod: 'night', min: 6,
    cam: { at: 'ninja3', d: 3, yaw: 20, h: 0.1, push: 0.2, fov: 42 }, actors: { ninja3: { p: [-0.6, -2], r: 0, a: 'idle' }, ninja4: { p: [0.6, -2], r: 0, a: 'idle' } } }),
  CAMP({ who: 'NARR', text: 'Na primeira noite, eles quase matam você.', tod: 'night', min: 3.4, shake: 0.03,
    cam: { pos: [3, 1.2, 3], look: [0, 0.6, 0], fov: 44 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'lie' }, ...ring(0, 0, 1.6, 'punch', 3) }, sfx: [['bonk', 0.2], ['bonk', 0.5]] }),
  CAMP({ who: 'NARR', text: 'Na trigésima, você vence dois.', tod: 'night', min: 3,
    cam: { pos: [-3, 1.4, 3], look: [0, 1, 0], fov: 44 }, actors: { vocesoldado: { p: [0, 0], r: 90, a: 'punch' }, ninja1: { p: [1.4, 0], r: 0, a: 'lie' }, ninja2: { p: [-1.4, 0.4], r: 90, a: 'lie' }, ninja3: { p: [0, -1.6], r: 0, a: 'idle' } }, sfx: [['bonk', 0.4]] }),
  CAMP({ who: 'NARR', text: 'Na centésima, você vence os seis… de olhos vendados.', tod: 'night', min: 4.2,
    cam: { pos: [0, 5, 5], look: [0, 0, 0], pos2: [2, 4, 4], look2: [0, 0, 0], fov: 46 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'victory', e: 'closed' }, ...ring(0, 0, 2, 'lie') }, card: card('NOITE 100', '', 0.15) }),
];

// ── ATO 5: A VERDADE ──
const ATO5 = [
  CAMP({ who: 'NARR', text: 'No fim do treino, o General traz uma visita.', min: 3.2,
    cam: { pos: [5, 1.6, 6], look: [0, 1.5, 0], fov: 46 }, actors: { general: { p: [-1, -1], r: 30, a: 'walk', to: [-0.8, 0] }, astro: { p: [0.6, -14], to: [0.6, -1], r: 0, a: 'idle', lift: [6, 0] }, vocesoldado: { p: [0.6, 2], r: 180, a: 'idle' } } }),
  CAMP({ who: 'NARR', text: 'Astro. O primeiro super soldado do Projeto Titã. Hoje, o herói mais amado do país.', min: 5.2,
    cam: { at: 'astro', d: 3, yaw: 30, h: 0.2, push: 0.2, fov: 40 }, actors: { astro: { p: [0.6, -1], r: 0, a: 'idle', e: 'smug' } } }),
  CAMP({ who: 'ASTRO', text: 'Então esse é o novo modelo. Bonitinho.', min: 2.8,
    cam: { at: 'astro', d: 2.2, yaw: -15, h: 0.05, push: 0.2, fov: 36 }, actors: { astro: { p: [0.6, -1], r: 0, a: 'idle', e: 'smug' } } }),
  LAB({ who: 'NARR', text: 'Naquela noite, a Doutora Kaká te mostra os arquivos.', min: 3.4,
    cam: { pos: [2, 1.4, 2], look: [0, 1.2, -1], fov: 42 }, actors: { kaka: { p: [-0.5, -1], r: 30, a: 'idle', e: 'worried' }, vocesoldado: { p: [0.6, -0.4], r: 220, a: 'idle', e: 'flat' } } }),
  LAB({ who: 'NARR', text: 'O Projeto Titã nunca foi para proteger o país. Era para vender super soldados a quem pagasse mais.', min: 6,
    cam: { at: 'kaka', d: 2.4, yaw: 20, h: 0.1, push: 0.2, fov: 38 }, actors: { kaka: { p: [-0.5, -1], r: 30, a: 'idle', e: 'worried' } }, card: card('CONFIDENCIAL', 'Projeto Titã · lista de compradores', 0.4) }),
  LAB({ who: 'NARR', text: 'E o Astro tinha uma condição para assinar o contrato: ninguém pode ser mais forte que ele.', min: 5.4,
    cam: { at: 'vocesoldado', d: 2.4, yaw: -20, h: 0.05, push: 0.2, fov: 38 }, actors: { vocesoldado: { p: [0.6, -0.4], r: 220, a: 'idle', e: 'angry' } } }),
  LAB({ who: 'NARR', text: 'Você não é o novo herói. Você é um problema a ser eliminado.', min: 4,
    cam: { at: 'vocesoldado', d: 1.8, yaw: 0, h: 0.05, push: 0.2, fov: 34 }, actors: { vocesoldado: { p: [0.6, -0.4], r: 220, a: 'idle', e: 'angry' } } }),
];

// ── ATO 6: A FUGA ──
const ATO6 = [
  LAB({ who: 'NARR', text: 'Às três da manhã, os alarmes disparam.', tod: 'horror', min: 3,
    cam: { at: 'vocesoldado', d: 3, yaw: 30, h: 0.2, push: 0.2, fov: 42 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'idle', e: 'flat' } }, fx: { alarm: true }, sfx: [['thud', 0.2]] }),
  LAB({ who: 'NARR', text: 'Vinte soldados descem as escadas. Você conhece todos pelo nome.', tod: 'horror', min: 4.6,
    cam: { pos: [0, 1.6, 4], look: [0, 1.2, -3], fov: 46 }, actors: { soldado1: { p: [-1, -4], to: [-1, -1.5], a: 'run' }, soldado2: { p: [0, -5], to: [0, -2], a: 'run' }, soldado3: { p: [1, -4], to: [1, -1.5], a: 'run' } } }),
  LAB({ who: 'NARR', text: 'Você não luta contra eles. Desvia. Desarma. Deita cada um no chão, com cuidado.', tod: 'horror', min: 5.4,
    cam: { pos: [3, 1.4, 2], look: [0, 0.8, -1.5], pos2: [-3, 1.4, 2], look2: [0, 0.8, -1.5], fov: 46 },
    actors: { vocesoldado: { p: [0, -1], r: 0, a: 'roll' }, soldado1: { p: [-1, -1.5], r: 90, a: 'lie' }, soldado2: { p: [0.2, -2.4], r: 0, a: 'lie' }, soldado3: { p: [1.2, -1.4], r: 270, a: 'hurt' } } }),
  VOID({ who: 'NARR', text: 'Se você está curtindo, se inscreve no canal. Um super soldado sempre precisa de reforços.', min: 5,
    cam: { at: 'vocesoldado', d: 2.6, yaw: 15, h: 0.1, push: 0.2, fov: 40 }, actors: { vocesoldado: { p: [0, 0], r: 0, a: 'victory', e: 'happy' } }, card: card('INSCREVA-SE', '', 0.3) }),
  CITY({ who: 'NARR', text: 'Você sai pela tampa de um bueiro, no meio da avenida principal.', min: 4.2,
    cam: { pos: [4, 0.6, 9], look: [0, 1, 4], fov: 46 }, actors: { vocesoldado: vs('jump', { lift: [-1.2, 0] }) } }),
  CITY({ who: 'NARR', text: 'No telão da praça, o Astro sorri: eu mesmo vou capturar esse traidor.', min: 4.8, news: 'PROJETO MILITAR ATACADO · SOLDADO PERIGOSO À SOLTA',
    cam: { pos: [-14, 26, 26], look: [-21.6, 30, 32], pos2: [-13, 27, 27], look2: [-21.6, 30, 32], fov: 40 }, actors: {} }),
];

// ── ATO 7: OS NINJAS (volta à abertura) ──
const ATO7 = [
  CITY({ who: 'NARR', text: 'E voltamos ao início. Trinta ninjas, no meio da avenida.', min: 4,
    cam: { pos: [0, 14, 18], look: [0, 0, 4], pos2: [-3, 10, 14], look2: [0, 0.5, 4], fov: 46 }, actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 3.2) } }),
  CITY({ who: 'NARR', text: 'Só que agora você sabe uma coisa que eles não sabem.', min: 3.6,
    cam: { at: 'vocesoldado', d: 2.2, yaw: -20, h: 0.05, push: 0.2, fov: 36 }, actors: { vocesoldado: vs() } }),
  CITY({ who: 'NARR', text: 'Você treinou com os Sombras durante cem noites. Conhece cada golpe. Cada respiração.', min: 5.4,
    cam: { pos: [5, 1.4, 8], look: [0, 1.1, 4], pos2: [-5, 1.4, 8], look2: [0, 1.1, 4], fov: 46 }, actors: { vocesoldado: vs('punch', { r: 60 }), ...ring(HERO[0], HERO[1], 2.2, 'punch', 4) }, sfx: [['bonk', 0.3], ['bonk', 0.6]] }),
  CITY({ who: 'NARR', text: 'Cada ninja que cai, cai do jeito que você escolheu: sem sangue, sem morte.', min: 4.8, shake: 0.02,
    cam: { pos: [-4, 2.2, 9], look: [0, 0.6, 4], fov: 46 }, actors: { vocesoldado: vs('roll'), ...ring(HERO[0], HERO[1], 2.8, 'lie') }, sfx: [['bonk', 0.2], ['bonk', 0.45], ['bonk', 0.7]] }),
  CITY({ who: 'NARR', text: 'Quando o último cai, a avenida inteira fica em silêncio.', min: 4,
    cam: { pos: [0, 9, 14], look: [0, 0, 4], pos2: [0, 12, 18], look2: [0, 0, 4], fov: 46 }, actors: { vocesoldado: vs(), ...ring(HERO[0], HERO[1], 3.4, 'lie') } }),
];

// ── ATO 8: ASTRO ──
const ATO8 = [
  CITY({ who: 'NARR', text: 'Então ele desce do céu. A capa dourada aberta como uma bandeira.', min: 4.4,
    cam: { pos: [6, 1, 12], look: [0, 6, 0], pos2: [5, 1.2, 11], look2: [0, 2, 0], fov: 46 }, actors: { astro: { p: [0, 0], r: 0, a: 'idle', e: 'smug', lift: [14, 0] }, vocesoldado: vs() } }),
  CITY({ who: 'ASTRO', text: 'Você podia ter sido meu parceiro.', min: 2.8,
    cam: { at: 'astro', d: 2.4, yaw: 20, h: 0.05, push: 0.15, fov: 38 }, actors: { astro: { p: [0, 0], r: 0, a: 'idle', e: 'smug' } } }),
  CITY({ who: 'VOCE', text: 'Eu não sou de ninguém.', min: 2.4,
    cam: { at: 'vocesoldado', d: 2.4, yaw: -20, h: 0.05, push: 0.15, fov: 38 }, actors: { vocesoldado: vs() } }),
  CITY({ who: 'NARR', text: 'Ele é mais forte que você. Recebeu o primeiro soro, a dose mais alta.', min: 4.6,
    cam: { pos: [4, 1.4, 6], look: [0, 1.2, 2], fov: 44 }, actors: { astro: { p: [0, 0], r: 0, a: 'idle', e: 'smug' }, vocesoldado: vs() } }),
  CITY({ who: 'NARR', text: 'O primeiro soco joga você contra um carro. O carro dobra ao meio.', min: 4.4, shake: 0.05,
    cam: { pos: [8, 1.6, 8], look: [3, 1, 6], fov: 46 }, actors: { astro: { p: [0, 2.6], r: 60, a: 'punch', e: 'angry' }, vocesoldado: { p: [0.8, 3.2], to: [5.2, 6.4], r: 240, a: 'hurt', lift: [0.6, 0] } },
    fx: { boom: [{ p: [5.4, 0, 6.6], at: 0.5, size: 0.6 }] }, sfx: [['boom', 0.5]] }),
  CITY({ who: 'NARR', text: 'O segundo, contra um poste.', min: 2.6, shake: 0.04,
    cam: { pos: [-6, 1.4, 6], look: [-2, 1.2, 4], fov: 46 }, actors: { vocesoldado: { p: [-1, 4], to: [-4, 2.6], r: 120, a: 'hurt' } }, sfx: [['clang', 0.4]] }),
  CITY({ who: 'NARR', text: 'Mas o Astro tem um problema: nunca treinou. Nunca precisou.', min: 4.4,
    cam: { at: 'astro', d: 3, yaw: 40, h: 0.2, push: 0.15, fov: 42 }, actors: { astro: { p: [0, 2], r: 300, a: 'idle', e: 'smug' } } }),
  CITY({ who: 'NARR', text: 'Ele luta como quem nunca perdeu. Você luta como quem perdeu cem noites seguidas.', min: 5.4,
    cam: { pos: [4, 1.2, 6], look: [-1.5, 1.2, 3], pos2: [2, 1.4, 7], look2: [-1.5, 1.2, 3], fov: 44 }, actors: { astro: { p: [-0.5, 2], r: 280, a: 'punch', e: 'angry' }, vocesoldado: { p: [-3, 3], r: 100, a: 'roll' } } }),
  CITY({ who: 'NARR', text: 'Você espera. Desvia. Espera mais.', min: 3.4,
    cam: { at: 'vocesoldado', d: 2.6, yaw: 30, h: 0.05, push: 0.15, fov: 38 }, actors: { vocesoldado: { p: [-3, 3], r: 100, a: 'idle', e: 'flat' } } }),
  CITY({ who: 'NARR', text: 'E quando ele abre a guarda para o golpe final, você entra.', min: 3.8,
    cam: { pos: [-1, 1, 6], look: [-1.5, 1.2, 2.8], fov: 44 }, actors: { astro: { p: [-0.6, 2.4], r: 270, a: 'swordup', e: 'angry' }, vocesoldado: { p: [-3, 3], to: [-1.4, 2.6], r: 100, a: 'punch' } }, sfx: [['whoosh', 0.6]] }),
  CITY({ who: 'NARR', text: 'Um golpe só. No ponto exato que os Sombras te ensinaram.', min: 3.6, shake: 0.06,
    cam: { at: 'astro', d: 2.6, yaw: -40, h: 0.1, push: 0.3, fov: 40 }, actors: { astro: { p: [-0.6, 2.4], r: 270, a: 'hurt', e: 'shock' } }, fx: { boom: [{ p: [-0.6, 1, 2.4], at: 0.2, size: 0.5 }] }, sfx: [['boom', 0.2]] }),
  CITY({ who: 'NARR', text: 'O herói mais amado do país cai de joelhos, ao vivo, em todos os telões da cidade.', min: 5, news: 'AO VIVO: ASTRO DERROTADO NO CENTRO DA CIDADE',
    cam: { at: 'astro', d: 3.4, yaw: 20, h: 0.4, push: 0.15, fov: 44 }, actors: { astro: { p: [-0.6, 2.4], r: 270, a: 'defeat', e: 'sad' }, vocesoldado: { p: [-2.4, 2.6], r: 90, a: 'idle' } } }),
];

// ── ATO 9: O PAYOFF ──
const ATO9 = [
  CITY({ who: 'NARR', text: 'Nesse momento, a Doutora Kaká publica os arquivos do Projeto Titã.', min: 4.4, news: 'ARQUIVOS SECRETOS: PROJETO TITÃ VENDIA SUPER SOLDADOS',
    cam: { at: 'kaka', d: 3, yaw: 20, h: 0.1, push: 0.15, fov: 40 }, actors: { kaka: { p: [5, 8], r: 200, a: 'idle', e: 'happy' } } }),
  CITY({ who: 'NARR', text: 'O General Brandão é preso antes do amanhecer.', tod: 'dawn', min: 3.6,
    cam: { at: 'general', d: 3, yaw: -20, h: 0.1, push: 0.15, fov: 40 }, actors: { general: { p: [3, 6], r: 200, a: 'defeat', e: 'sad' }, soldado1: { p: [3.8, 5.6], r: 250, a: 'idle' } } }),
  CITY({ who: 'NARR', text: 'E os soldados que caçaram você nos corredores… comemoram quando você passa.', tod: 'dawn', min: 5,
    cam: { pos: [0, 1.6, 12], look: [0, 1.2, 4], pos2: [0, 1.4, 9], look2: [0, 1.2, 4], fov: 46 },
    actors: { vocesoldado: { p: [0, 2], to: [0, 6], r: 0, a: 'walk' }, soldado1: { p: [-2, 4], r: 90, a: 'victory' }, soldado2: { p: [2, 4.5], r: 270, a: 'victory' }, soldado3: { p: [-2.2, 6], r: 90, a: 'victory' } } }),
  CITY({ who: 'NARR', text: 'Um ano atrás, você não conseguia fazer uma flexão.', tod: 'dawn', min: 3.4,
    cam: { at: 'vocesoldado', d: 2.4, yaw: 20, h: 0.05, push: 0.15, fov: 38 }, actors: { vocesoldado: { p: [0, 6], r: 0, a: 'idle', e: 'flat' } } }),
  CITY({ who: 'NARR', text: 'Hoje, você descobriu que a sua força nunca foi o soro.', tod: 'dawn', min: 3.8,
    cam: { at: 'vocesoldado', d: 2, yaw: -15, h: 0.05, push: 0.15, fov: 36 }, actors: { vocesoldado: { p: [0, 6], r: 0, a: 'idle', e: 'happy' } } }),
  CITY({ who: 'NARR', text: 'Foi aquilo que você sempre teve: você nunca desiste.', tod: 'dawn', min: 3.8,
    cam: { pos: [0, 30, 40], look: [0, 0, 0], pos2: [0, 50, 70], look2: [0, 0, -20], fov: 50 }, actors: { vocesoldado: { p: [0, 6], r: 0, a: 'idle' } } }),
  CITY({ who: 'NARR', text: 'E aí? Se você fosse um super soldado, ia trabalhar para o governo… ou sozinho? Comenta.', tod: 'dawn', min: 5, tail: 0.6,
    cam: { at: 'vocesoldado', d: 3, yaw: 25, h: 0.1, push: 0.1, fov: 40 }, actors: { vocesoldado: { p: [0, 6], r: 0, a: 'victory', e: 'happy' } }, card: card('COMENTA', 'governo ou sozinho?', 0.5) }),
];

export default [...ATO1, ...ATO2, ...ATO3, ...ATO4, ...ATO5, ...ATO6, ...ATO7, ...ATO8, ...ATO9];

export const meta = {
  kind: 'long',
  title: 'E se você fosse treinado para ser um SUPER SOLDADO?',
  description: 'Você era o recruta mais fraco do quartel. Até entrar no Projeto Titã. Mas o herói mais famoso do país não aceita ninguém mais forte que ele.\n\nAnimação original feita com ajuda de IA (vozes e produção).\nMúsica: "Investigations" — Kevin MacLeod (incompetech.com), licença Creative Commons BY 4.0 (creativecommons.org/licenses/by/4.0/).',
  tags: ['e se', 'super soldado', 'e se você', 'história animada', 'animação 3d', 'super herói'],
  categoryId: '1',
};
