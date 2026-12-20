// Teste: heróis com capa e auréola, trânsito a andar, dia e noite (estilo PS1, metrópole). Não publicar.
const S = (o) => ({ style2: true, cap: false, letterbox: true, grade: 'saturate(0.85) contrast(1.1)', set: 'metropole', traffic: true, ...o });
export default [
  S({ who: 'NARR', text: 'A Liga Dourada.', hq: true, blocky: true, retro: true, ps1: true, tod: 'day', min: 3,
    cam: { pos: [6, 2.2, 14], look: [0, 2, 4], fov: 44 },
    actors: { astro: { p: [0, 5], r: 160, a: 'idle', e: 'smug', lift: 1.5 }, tempestade: { p: [-2.2, 5.5], r: 160, a: 'idle', e: 'flat' }, cifra: { p: [2.2, 5.5], r: 200, a: 'idle', e: 'smug' }, voce: { p: [5, 9], r: 220, a: 'idle', e: 'flat' } } }),
  S({ who: 'NARR', text: 'O herói voa.', tod: 'day', min: 3,
    cam: { at: 'astro', d: 3.6, yaw: 150, h: 0.3, push: 0.2, fov: 44 },
    actors: { astro: { p: [0, 5], to: [0, -8], r: 180, a: 'run', e: 'smug', lift: [1.5, 6] } } }),
  S({ who: 'NARR', text: 'À noite, a cidade acende.', tod: 'night', min: 3,
    cam: { pos: [8, 3, 20], look: [0, 6, -10], fov: 50 },
    actors: { astro: { p: [0, 5], r: 160, a: 'idle', e: 'smug', lift: 3 } } }),
  S({ who: 'NARR', text: 'Close.', tod: 'dusk', min: 3,
    cam: { at: 'astro', d: 2.2, yaw: 20, h: 0.1, push: 0.15, fov: 40 },
    actors: { astro: { p: [0, 5], r: 160, a: 'idle', e: 'smug' } } }),
];
