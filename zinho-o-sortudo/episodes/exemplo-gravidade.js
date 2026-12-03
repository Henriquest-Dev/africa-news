// EXEMPLO HIPOTÉTICO do formato novo "E se você…?" (estudo do Toddyn, 29/11/2026) — storyboard para o dono aprovar.
// Frase-resumo: "Você está na praça a comprar sorvete quando a gravidade desliga por dez segundos; você sobe cada vez
// mais alto, a contagem chega ao fim e você vai cair de oito metros… mas cai dentro da fonte, com o sorvete na mão."
// Estrutura: GANCHO (≤3 s) → CONTEXTO → PROGRESSÃO (recompensa a cada ~6 s) → ESCALA (contagem, altura) → PAYOFF.
// Só narrador, 2.ª pessoa ("você"); o Zinho é "você" no ecrã. ~70 s, vertical.

const P = (o) => ({ style2: true, cap: true, pad: -0.15, set: 'praca', tod: 'day', capY: '37%', ...o });
const Z = [3.2, -6.0];                 // onde o Zinho está a comprar sorvete (entre a fonte e as lojas a norte)
const zf = (lift, extra = {}) => ({ p: Z, r: 200, a: 'idle', e: 'shock', lift, ...extra });
const COUNT = (n) => ({ t: `${n}`, s: 'segundos sem gravidade', at: 0, top: true });

export default [
  // ── GANCHO (0–3 s): a pergunta + a imagem mais estranha do vídeo ──
  P({ who: 'NAR', text: 'E se a gravidade desligasse por dez segundos?', hq: true, blocky: true, retro: true, min: 2.8,
    music: 'file:assets/music/lib/Monkeys_Spinning_Monkeys.mp3', musicGain: 0.2, duck: 0.6, voiceSpeed: 0.95, lead: 0.0, tail: 0.15,
    cam: { at: 'zinho', d: 3.4, yaw: 15, h: -0.6, push: 0.3, fov: 60 },
    actors: { zinho: zf([2.2, 2.6], { a: 'cheer', e: 'happy', tilt: [-15, 15] }) },
    card: { t: 'E SE A GRAVIDADE DESLIGASSE?', s: 'por 10 segundos', at: 0, top: true }, sfx: [['whoosh', 0.05]] }),

  // ── CONTEXTUALIZAÇÃO ──
  P({ who: 'NAR', text: 'Imagina que você tá na praça, num dia normal, comprando sorvete.', min: 3.4,
    cam: { pos: [2.4, 1.8, -9.6], look: [3.2, 1.2, -6.0], pos2: [2.6, 1.7, -9.0], look2: [3.2, 1.2, -6.0], fov: 58 },
    actors: { zinho: zf(0, { a: 'hold', e: 'happy', prop: 'icecream' }) } }),
  P({ who: 'NAR', text: 'Aí o relógio da escola bate meio-dia… e o seu pé sai do chão.', min: 3.4, shake: 0.02,
    cam: { at: 'zinho', d: 2.4, yaw: -20, h: -0.4, push: 0.35, fov: 54 },
    actors: { zinho: zf([0, 0.45], { a: 'hold', prop: 'icecream' }) }, sfx: [['ding', 0.1, 0.6], ['powerdown', 0.6]] }),

  // ── PROGRESSÃO: uma pequena recompensa por plano ──
  P({ who: 'NAR', text: 'Primeiro, só uns centímetros. Parece divertido.', min: 2.6, card: COUNT(9),
    cam: { at: 'zinho', d: 3.0, yaw: 25, h: 0.0, push: 0.3, fov: 56 },
    actors: { zinho: zf([0.45, 0.6], { a: 'cheer', e: 'happy', prop: 'icecream' }) } }),
  P({ who: 'NAR', text: 'Você dá um pulinho… e sobe três metros de uma vez.', min: 2.8, card: COUNT(8),
    cam: { pos: [7.0, 1.4, -2.0], look: [3.2, 2.6, -6.0], pos2: [7.4, 1.2, -1.6], look2: [3.2, 3.6, -6.0], fov: 62 },
    actors: { zinho: zf([0.6, 3.2], { a: 'cheer', e: 'shock', prop: 'icecream', tilt: [0, 20] }) }, sfx: [['whoosh', 0.2]] }),
  P({ who: 'NAR', text: 'O Beto passa flutuando do seu lado. De cabeça pra baixo.', min: 2.8, card: COUNT(7),
    cam: { pos: [1.2, 4.0, -2.8], look: [2.6, 3.4, -6.0], pos2: [1.0, 4.2, -3.4], look2: [2.6, 3.6, -6.0], fov: 58 },
    actors: { zinho: zf(3.3, { a: 'shrug', e: 'happy', prop: 'icecream', tilt: 20 }),
      beto: { p: [1.6, -5.4], r: 160, a: 'shock', e: 'shock', lift: [2.4, 3.0], tilt: [170, 200] } } }),
  P({ who: 'NAR', text: 'A praça inteira tá subindo. Até o Seu Juca, de bengala e tudo.', min: 3, card: COUNT(6),
    cam: { pos: [3.0, 6.5, 4.5], look: [0.5, 2.2, -4.0], pos2: [2.6, 6.8, 4.0], look2: [0.5, 2.6, -4.0], fov: 70 },
    actors: { zinho: zf([3.3, 3.8], { a: 'cheer', e: 'happy', prop: 'icecream', tilt: 20 }),
      beto: { p: [1.6, -5.4], r: 160, a: 'shock', e: 'shock', lift: 3.0, tilt: 200 },
      lia: { p: [-2.6, -4.0], r: 170, a: 'cheer', e: 'happy', lift: [1.0, 2.2], tilt: [-10, 10] },
      juca: { p: [-4.4, -1.6], r: 150, a: 'shock', e: 'shock', lift: [0.6, 1.6], tilt: [5, -15] },
      dudu: { p: [4.8, -2.4], r: 200, a: 'cheer', e: 'happy', lift: [1.6, 2.6], tilt: [-30, -60] } }, sfx: [['sparkle', 0.3]] }),

  P({ who: 'NAR', text: 'A sua mãe sai da padaria e grita o seu nome… de cabeça pra baixo.', min: 3.2,
    cam: { pos: [-7.2, 2.0, -7.6], look: [-10.0, 2.0, -12.0], pos2: [-7.6, 2.1, -8.2], look2: [-10.0, 2.2, -12.0], fov: 58 },
    actors: { mae: { p: [-10.0, -12.0], r: 30, a: 'cheer', lift: [2.3, 2.9], tilt: [160, 190] } }, sfx: [['bonk', 0.5]] }),
  P({ who: 'NAR', text: 'Você tenta nadar no ar pra descer. Não funciona.', min: 2.8,
    cam: { at: 'zinho', d: 3.2, yaw: -40, h: 0.2, push: 0.3, fov: 58 },
    actors: { zinho: zf(3.8, { a: 'run', e: 'worried', prop: 'icecream', tilt: [-30, 30] }) }, sfx: [['whoosh', 0.3]] }),
  // ── ESCALA: o obstáculo — quanto mais alto, pior a queda ──
  P({ who: 'NAR', text: 'Só que tem um problema. Você não para de subir.', min: 2.6, card: COUNT(5),
    cam: { at: 'zinho', d: 2.6, yaw: 0, h: 0.1, push: 0.3, fov: 52 },
    actors: { zinho: zf([3.8, 5.0], { a: 'idle', e: 'worried', prop: 'icecream', tilt: 10 }) }, sfx: [['thud', 0.4]] }),
  P({ who: 'NAR', text: 'Você já tá mais alto que o telhado da padaria.', min: 2.6, card: COUNT(4),
    cam: { pos: [4.6, 9.4, -1.4], look: [3.2, 5.0, -6.0], pos2: [5.0, 10.2, -0.8], look2: [3.2, 5.6, -6.0], fov: 62 },
    actors: { zinho: zf([5.0, 6.4], { a: 'shock', e: 'shock', prop: 'icecream', tilt: [10, -10] }) } }),
  P({ who: 'NAR', text: 'Lá de cima, a praça inteira parece um brinquedo.', min: 2.6,
    cam: { pos: [3.4, 11.8, -9.6], look: [1.0, 0, 1.0], pos2: [3.4, 12.4, -10.2], look2: [1.0, 0, 1.0], fov: 66 },
    actors: { zinho: zf(6.5, { a: 'shock', e: 'shock', prop: 'icecream', tilt: 10 }) } }),
  P({ who: 'NAR', text: 'E daqui a três segundos… a gravidade volta.', min: 2.6, card: COUNT(3), shake: 0.03,
    cam: { at: 'zinho', d: 2.0, yaw: -15, h: 0.0, push: 0.4, fov: 50 },
    actors: { zinho: zf(6.6, { a: 'shock', e: 'shock', prop: 'icecream', tilt: -10 }) }, sfx: [['thud', 0.2]] }),
  P({ who: 'NAR', text: 'Dois.', min: 1.2, card: COUNT(2), shake: 0.04,
    cam: { pos: [3.2, 0.6, -2.4], look: [3.2, 7.0, -6.0], fov: 64 },
    actors: { zinho: zf(6.8, { a: 'shock', e: 'shock', prop: 'icecream', tilt: -10 }) }, sfx: [['thud', 0.1]] }),
  P({ who: 'NAR', text: 'Um.', min: 1.2, card: COUNT(1), shake: 0.05,
    cam: { at: 'zinho', d: 1.6, yaw: 10, h: 0.0, push: 0.2, fov: 48 },
    actors: { zinho: zf(6.9, { a: 'idle', e: 'closed', prop: 'icecream', tilt: -5 }) }, sfx: [['thud', 0.1]] }),

  // ── PAYOFF: a promessa entregue + a sorte do Zinho ──
  P({ who: 'NAR', text: 'E você cai… oito metros…', min: 1.8,
    cam: { pos: [6.4, 3.0, 3.6], look: [1.6, 3.0, -2.0], pos2: [6.4, 2.0, 3.6], look2: [1.6, 1.0, -1.0], fov: 66 },
    actors: { zinho: { p: [3.2, -6.0], to: [1.4, -0.8], r: 200, a: 'shock', e: 'shock', prop: 'icecream', lift: [6.9, 0.6], tilt: [0, 40] } },
    sfx: [['whoosh', 0.05]] }),
  P({ who: 'NAR', text: 'Bem dentro da fonte.', min: 2, shake: 0.06,
    cam: { pos: [4.4, 2.0, -3.6], look: [1.3, 1.0, -0.8], pos2: [4.0, 1.9, -3.2], look2: [1.3, 1.0, -0.8], fov: 58 },
    actors: { zinho: { p: [1.4, -0.8], r: 140, a: 'sitfloor', e: 'shock', prop: 'icecream' } }, fx: { impact: 0.05 }, sfx: [['boom', 0.05]] }),
  P({ who: 'NAR', text: 'Molhado, inteiro… e com o sorvete ainda na mão.', min: 2.8,
    cam: { at: 'zinho', d: 2.2, yaw: 10, h: 0.1, push: 0.3, fov: 50 },
    actors: { zinho: { p: [1.4, -0.8], r: 140, a: 'sitfloor', e: 'happy', prop: 'icecream' } }, sfx: [['sparkle', 0.3]] }),
  P({ who: 'NAR', text: 'Às vezes a sorte é só cair no lugar certo.', min: 2.6,
    cam: { pos: [6.0, 3.2, -4.4], look: [1.3, 1.0, -0.8], pos2: [7.0, 4.4, -5.4], look2: [1.3, 1.0, -0.8], fov: 58 },
    actors: { zinho: { p: [1.4, -0.8], r: 140, a: 'sitfloor', e: 'smug', prop: 'icecream' } } }),

  // ── PERGUNTA FINAL (comentário) ──
  P({ who: 'NAR', text: 'E você? O que faria com dez segundos sem gravidade? Comenta.', min: 3.2, tail: 0.05,
    cam: { at: 'zinho', d: 3.4, yaw: 15, h: -0.6, push: 0.3, fov: 60 },
    actors: { zinho: zf([2.2, 2.6], { a: 'cheer', e: 'happy', tilt: [-15, 15] }) },
    card: { t: 'O QUE VOCÊ FARIA?', s: 'comenta', at: 0.2, top: true } }),
];

export const meta = {
  kind: 'short',
  title: 'E se a gravidade desligasse por 10 segundos? 🌍⬆️',
  description: 'Você tá na praça comprando sorvete e, de repente, a gravidade desliga por dez segundos. O que acontece quando ela volta? 👇\n\n#ese #curiosidades #animação #zinhoosortudo #shorts\n\nAnimação original feita com ajuda de IA (vozes e produção).\nMúsica: "Monkeys Spinning Monkeys" — Kevin MacLeod (incompetech.com), licença Creative Commons BY 4.0 (creativecommons.org/licenses/by/4.0/).',
  tags: ['e se', 'e se a gravidade desligasse', 'sem gravidade', 'curiosidades', 'animação 3d', 'animação estilo roblox', 'animação de blocos', 'zinho o sortudo', 'shorts'],
  categoryId: '1',
};
