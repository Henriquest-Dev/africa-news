// Teste de estilo para o vídeo longo "Sorte infinita" (modo cartoon: toon + contorno, horizontal). Não publicar.
const S = (o) => ({ style2: true, cap: false, letterbox: true, grade: 'saturate(0.82) contrast(1.12) brightness(0.98)', ...o });
export default [
  S({ who: 'NARR', text: 'O herói mais amado do Brasil vai acabar com você ao vivo.', set: 'praca', tod: 'dusk', min: 3,
    cam: { at: 'voce', d: 3.4, yaw: 20, h: 0.2, push: 0.2, fov: 40 },
    actors: { voce: { p: [2, 6], r: 200, a: 'hold', e: 'flat', prop: 'icecream' }, astro: { p: [-1, 2], r: 20, a: 'threat', e: 'angry', lift: 2.5 } } }),
  S({ who: 'NARR', text: 'Você está chupando um picolé de limão.', set: 'praca', tod: 'dusk', min: 3,
    cam: { pos: [6, 1.6, 10], look: [0, 2.2, 3], fov: 45 },
    actors: { voce: { p: [2, 6], r: 200, a: 'hold', e: 'flat', prop: 'icecream' }, astro: { p: [-1, 2], r: 20, a: 'threat', e: 'angry', lift: 2.5 } } }),
  S({ who: 'NARR', text: 'Levam você para um bunker debaixo da cidade.', set: 'cave', tod: 'cave', min: 3,
    cam: { at: 'cifra', d: 3.2, yaw: -20, h: 0.1, push: 0.2, fov: 42 },
    actors: { cifra: { p: [0, -2], r: 10, a: 'point', e: 'smug' }, voce: { p: [1.4, 0], r: 200, a: 'sitfloor', e: 'sad' } } }),
  S({ who: 'NARR', text: 'A Tempestade encontra você primeiro.', set: 'street', tod: 'horror', min: 3,
    cam: { at: 'tempestade', d: 3.0, yaw: 15, h: 0.1, push: 0.2, fov: 42 },
    actors: { tempestade: { p: [0, -4], r: 0, a: 'swordup', e: 'angry' }, voce: { p: [1.4, -2], r: 200, a: 'idle', e: 'flat' } } }),
];
