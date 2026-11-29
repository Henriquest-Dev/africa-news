// Teste do modo retro (prédios, árvores, carros e adultos Quaternius). Não é para publicar.
const P = (o) => ({ style2: true, cap: false, set: 'praca', tod: 'day', ...o });
export default [
  P({ who: 'NAR', text: 'Praça inteira.', hq: true, blocky: true, retro: true, min: 2,
    cam: { pos: [0, 4.5, 16], look: [0, 2, -12], fov: 66 },
    actors: { zinho: { p: [1, 4], r: 180, a: 'idle', e: 'happy' }, mae: { p: [-2, 2], r: 160, a: 'walk', to: [-1, -2] }, juca: { p: [3, 1], r: 200, a: 'idle' } } }),
  P({ who: 'MAE', text: 'Zinho, vem cá agora!', min: 2,
    cam: { at: 'mae', d: 3.0, yaw: 15, h: 0.1, fov: 52 },
    actors: { mae: { p: [-2, 2], r: 20, a: 'angry' }, zinho: { p: [-0.6, 3.2], r: 200, a: 'shock', e: 'shock' } } }),
  P({ who: 'JUCA', text: 'Esse menino é sortudo demais.', min: 2,
    cam: { at: 'juca', d: 2.8, yaw: -15, h: 0.1, fov: 52 },
    actors: { juca: { p: [3, 1], r: 200, a: 'cheer' } } }),
  P({ who: 'NAR', text: 'As lojas.', min: 2,
    cam: { pos: [2, 1.8, -4], look: [0, 3, -17], fov: 70 },
    actors: { zinho: { p: [1.5, -8], r: 30, a: 'idle', e: 'happy' }, prof: { p: [-3.4, -12.5], r: 160, a: 'idle' } } }),
];
