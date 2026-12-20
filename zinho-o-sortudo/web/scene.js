// Motor de animação de "Zinho, o Sortudo" — Three.js, renderizado quadro a quadro pelo tools/render.mjs.
// Tudo é determinístico: __render(t) desenha exatamente o instante t (s) da linha do tempo.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
// modo de alta qualidade (?hq=1): mesmo low poly, mas com materiais PBR, luz ambiente, AO, bloom e sombras mais finas
const HQ = new URLSearchParams(location.search).get('hq') === '1';
// visual de bonecos de blocos (?blocky=1): corpo, braços e pernas em caixas, cabeça em bloco arredondado, sem contorno
const BLOCKY = new URLSearchParams(location.search).get('blocky') === '1';
const RETRO = new URLSearchParams(location.search).get('retro') === '1';   // texturas low-res estilo jogo antigo (assets/textures/retro)
// proporções de boneco de blocos "R6": pernas do tamanho do tronco, cabeça pequena (medidas tiradas do rig Noob)
const R6 = { legH: 0.56, hipY: 0.64, head: 0.56, headY: 0.87 };

const qs = new URLSearchParams(location.search);
const RW = +(qs.get('w') || 1280), RH = +(qs.get('h') || 720);

// ───────────────────────── utilidades ─────────────────────────
const D2R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const pulse = (u, a, b) => (u < a || u > b ? 0 : Math.sin(Math.PI * (u - a) / (b - a)));

// ───────────────────────── renderer ─────────────────────────
// PS1: imagem desenhada a 1/3 da resolução e ampliada com pixels nítidos (estilo PlayStation 1 / GTA San Andreas)
const PS1 = new URLSearchParams(location.search).get('ps1') === '1';
const renderer = new THREE.WebGLRenderer({ antialias: !PS1, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(PS1 ? Math.round(RW / 2) : RW, PS1 ? Math.round(RH / 2) : RH, false);
if (PS1) renderer.domElement.style.imageRendering = 'pixelated';
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
if (HQ) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.7; }
document.getElementById('stage').prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, RW / RH, 0.1, 600);

// ───────────────────────── materiais toon + contorno ─────────────────────────
const gradMap = (() => {
  const t = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 165, 165, 165, 255, 220, 220, 220, 255, 255, 255, 255, 255]), 4, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const matCache = new Map();
function M(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!matCache.has(key)) matCache.set(key, HQ
    ? new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.3, ...o })
    : new THREE.MeshToonMaterial({ color, gradientMap: gradMap, ...o }));
  return matCache.get(key);
}
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x16161c, side: THREE.BackSide });
function outline(m, t = 0.025) {
  if (BLOCKY) return null;
  const g = m.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  const s = V(), c = V();
  g.boundingBox.getSize(s); g.boundingBox.getCenter(c);
  const k = (size, scl) => (size < 1e-4 ? 1 : (size + 2 * t / Math.abs(scl)) / size);
  const o = new THREE.Mesh(g, OUTLINE);
  o.scale.set(k(s.x, m.scale.x), k(s.y, m.scale.y), k(s.z, m.scale.z));
  o.position.set(c.x * (1 - o.scale.x), c.y * (1 - o.scale.y), c.z * (1 - o.scale.z));
  o.castShadow = false; o.receiveShadow = false;
  m.add(o);
  return o;
}
function mk(geo, mat, { p, r, s, ol = 0.025, cast = true, recv = true, parent } = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (p) m.position.set(...p);
  if (r) m.rotation.set(...r);
  if (s !== undefined) (typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s));
  m.castShadow = cast; m.receiveShadow = recv;
  if (ol) outline(m, ol);
  if (parent) parent.add(m);
  return m;
}
const G = {
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  rbox: (x, y, z, r = 0.03) => new RoundedBoxGeometry(x, y, z, 3, Math.min(r, x / 2.2, y / 2.2, z / 2.2)),
  cyl: (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n),
  sph: (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 6, 16),
};
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { c, g };
  return t;
}
function glowTex(color) {
  return canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, color); gr.addColorStop(0.35, color.replace('1)', '0.45)')); gr.addColorStop(1, color.replace('1)', '0)'));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
}
function sprite(tex, scale, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity, fog: false }));
  s.scale.setScalar(scale);
  return s;
}

// ───────────────────────── céu, luzes ─────────────────────────
const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.5 + 0.06, 0.0, 1.0); gl_FragColor = vec4(mix(bot, top, pow(h, 0.75)), 1.0);\n#include <colorspace_fragment>\n}',
}));
sky.renderOrder = -10;
scene.add(sky);

const stars = (() => {
  const n = 900, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = hash(i) * Math.PI * 2, ph = Math.acos(hash(i + 0.37) * 0.95);
    pos.set([Math.sin(ph) * Math.cos(th) * 380, Math.cos(ph) * 380, Math.sin(ph) * Math.sin(th) * 380], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 3.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 }));
  p.renderOrder = -9; scene.add(p); return p;
})();
const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(HQ ? 4096 : 2048, HQ ? 4096 : 2048);
if (HQ) sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 90 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(hemi, sun, sun.target);
const fxLight = new THREE.PointLight(0xffaa55, 0, 80, 1.2);
const fxLight2 = new THREE.PointLight(0xff2020, 0, 14, 1.5);
// luz de preenchimento presa à câmara: mantém os rostos legíveis (sobretudo pele escura à noite)
const fill = new THREE.PointLight(0xffffff, 0.4, 0, 0);
const rim = new THREE.DirectionalLight(0xfff1d6, 0);
scene.add(fxLight, fxLight2, fill, rim, rim.target);
scene.fog = new THREE.Fog(0xffffff, 40, 160);
// alta qualidade: reflexos suaves de um ambiente neutro + composição com oclusão ambiente e brilho
let composer = null, gtao = null, bloom = null;
if (HQ) {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  composer = new EffectComposer(renderer);
  composer.setSize(RW, RH);
  composer.addPass(new RenderPass(scene, camera));
  gtao = new GTAOPass(scene, camera, RW, RH);
  gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.6, thickness: 1.5, scale: 1.1, samples: 12 });
  gtao.blendIntensity = 0.85;
  composer.addPass(gtao);
  bloom = new UnrealBloomPass(new THREE.Vector2(RW, RH), 0.14, 0.4, 0.97); composer.addPass(bloom);
  composer.addPass(new OutputPass());
}

const TOD = {
  desert: { top: '#4fa9f2', bot: '#fbe3b0', hs: '#fff3d8', hg: '#c9a46a', hi: 1.4, sc: '#fff0cf', si: 2.7, dir: [-14, 24, 10], fog: '#f3dcae', fogN: 60, fogF: 220, lamps: 0, win: 0, fill: 0.25 },
  day:   { top: '#56aef0', bot: '#f6e8ca', hs: '#e8f4ff', hg: '#a4976e', hi: 1.35, sc: '#fff2dc', si: 2.5, dir: [-12, 22, 14], fog: '#e8e6d8', fogN: 50, fogF: 190, lamps: 0, win: 0 , fill: 0.25 },
  dusk:  { top: '#4b4d96', bot: '#ffab76', hs: '#ffd9bb', hg: '#6a5869', hi: 1.05, sc: '#ffb070', si: 2.1, dir: [-26, 11, 9], fog: '#d6957f', fogN: 35, fogF: 150, lamps: 1, win: 0.6 , fill: 0.45 },
  horror: { top: '#04030a', bot: '#1c1226', hs: '#7a74b8', hg: '#16141e', hi: 1.0, sc: '#9aa6e8', si: 0.85, dir: [10, 25, 10], fog: '#0b0810', fogN: 7, fogF: 48, lamps: 1, win: 0.4, fill: 0.7 },
  night: { top: '#040a22', bot: '#1c2a55', hs: '#4a5c9c', hg: '#141420', hi: 0.5, sc: '#8fa8ff', si: 1.6, dir: [14, 22, 6], fog: '#141d3a', fogN: 14, fogF: 95, lamps: 1, win: 1 , fill: 0.35 },
  storm: { top: '#242a36', bot: '#5a616f', hs: '#9da6b8', hg: '#393940', hi: 1.0, sc: '#c9d3ea', si: 0.85, dir: [-8, 25, 12], fog: '#4b515d', fogN: 20, fogF: 110, lamps: 1, win: 0.8 , fill: 0.6 },
  indoor: { top: '#8fd0f7', bot: '#fbeacb', hs: '#fff4e2', hg: '#9c8466', hi: 1.45, sc: '#fff0d6', si: 1.7, dir: [-6, 9, 7], fog: null, lamps: 0, win: 0 , fill: 0.3 },
  fog:   { top: '#8d969f', bot: '#c9ccc8', hs: '#d6dbe0', hg: '#7d7a6e', hi: 1.25, sc: '#e6e9ee', si: 0.7, dir: [-10, 20, 12], fog: '#bfc3c2', fogN: 6, fogF: 42, lamps: 0, win: 0, fill: 0.35 },
  dawn:  { top: '#6c7fc4', bot: '#ffc490', hs: '#ffe1c4', hg: '#7a6a62', hi: 1.15, sc: '#ffc48a', si: 2.0, dir: [30, 9, -6], fog: '#f1c6a6', fogN: 40, fogF: 170, lamps: 0, win: 0, fill: 0.35 },
  preDay:  { top: '#1e9bff', bot: '#ffe0a3', hs: '#e6f6ff', hg: '#b08a4e', hi: 1.5, sc: '#fff1d0', si: 2.8, dir: [-14, 20, 12], fog: '#f6dfb0', fogN: 35, fogF: 150, lamps: 0, win: 0, fill: 0.3 },
  preDusk: { top: '#4a2fa8', bot: '#ff7a3d', hs: '#ffd0b0', hg: '#6a4a5a', hi: 1.15, sc: '#ff9a5a', si: 2.4, dir: [-25, 9, 8], fog: '#e88a6a', fogN: 30, fogF: 130, lamps: 0, win: 0, fill: 0.45 },
  cave:    { top: '#1a0f0a', bot: '#2a1a10', hs: '#7f93c8', hg: '#2a2030', hi: 0.95, sc: '#ffb070', si: 0.45, dir: [4, 8, 6], fog: null, lamps: 0, win: 0, fill: 0.55 },
  indoorNight: { top: '#0b1638', bot: '#1f2f5a', hs: '#6a7cb8', hg: '#2a2430', hi: 0.8, sc: '#8fa8ff', si: 0.8, dir: [-4, 8, 6], fog: null, lamps: 1, win: 1 , fill: 0.75 },
  dark: { top: '#05070f', bot: '#0b1022', hs: '#4a5a90', hg: '#141018', hi: 0.38, sc: '#7f96ff', si: 0.35, dir: [-4, 8, 6], fog: null, lamps: 0, win: 0, fill: 0.32 },
};

// ───────────────────────── materiais partilhados ─────────────────────────
const winMat = new THREE.MeshToonMaterial({ color: '#a9d8ef', gradientMap: gradMap, emissive: '#ffcf70', emissiveIntensity: 0 });
const lampMat = new THREE.MeshBasicMaterial({ color: '#fff3b8' });
const glassMat = new THREE.MeshToonMaterial({ color: '#bfe6f7', gradientMap: gradMap, emissive: '#bfe6f7', emissiveIntensity: 0.25 });
const lampGlowTex = glowTex('rgba(255,225,140,1)');
const lampGlows = [];

// ───────────────────────── cenário: rua ─────────────────────────
const sets = {};
function makeSign(text, w, h, bg = '#c0392b', fg = '#fff') {
  const tex = canvasTex(512, Math.round(512 * h / w), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = fg; g.font = `900 ${Math.round(H * 0.62)}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, W / 2, H / 2 + 4);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
}
function windowAt(parent, x, y, z, w = 1.2, h = 1.05) {
  mk(G.box(w + 0.22, h + 0.22, 0.1), M('#fbfbf4'), { p: [x, y, z], parent, ol: 0.02 });
  mk(G.box(w, h, 0.14), winMat, { p: [x, y, z], parent, ol: 0, cast: false });
  mk(G.box(0.07, h, 0.16), M('#fbfbf4'), { p: [x, y, z], parent, ol: 0 });
}
const HOUSES = [];   // casas de cor lisa (no modo retro são trocadas por prédios Quaternius)
function house(parent, x, z, w, h, color, o = {}) {
  const d = o.d || 5;
  const g = new THREE.Group(); HOUSES.push({ g, w, h, d, parent, o });
  g.position.set(x, 0, z); g.rotation.y = z < 0 ? 0 : Math.PI;
  parent.add(g);
  mk(G.box(w, h, d), M(color), { p: [0, h / 2, 0], parent: g, ol: 0.045 });
  const rh = 1.7, sh = new THREE.Shape();
  sh.moveTo(-d / 2 - 0.4, 0); sh.lineTo(d / 2 + 0.4, 0); sh.lineTo(0, rh); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.5, bevelEnabled: false });
  rg.translate(0, 0, -(w + 0.5) / 2); rg.rotateY(Math.PI / 2);
  mk(rg, M(o.roof || '#c8553d'), { p: [0, h, 0], parent: g, ol: 0.045 });
  const dx = o.doorX ?? -w * 0.24;
  mk(G.box(1.1, 2.0, 0.14), M(o.door || '#7a4a2a'), { p: [dx, 1.0, d / 2 + 0.04], parent: g, ol: 0.03 });
  mk(G.sph(0.06, 8, 6), M('#e8c35a'), { p: [dx + 0.35, 1.0, d / 2 + 0.14], parent: g, ol: 0 });
  windowAt(g, w * 0.22, 1.75, d / 2 + 0.03);
  if (h > 4.5) { windowAt(g, -w * 0.22, 4.1, d / 2 + 0.03); windowAt(g, w * 0.22, 4.1, d / 2 + 0.03); }
  if (o.sign) {
    const s = makeSign(o.sign, 3.6, 0.8, o.signBg, o.signFg);
    s.position.set(0, h - 0.6, d / 2 + 0.08); g.add(s); s.userData.keep = true;
  }
  if (o.awning) {
    const aw = canvasTex(256, 64, (gg) => { for (let i = 0; i < 8; i++) { gg.fillStyle = i % 2 ? '#fff' : '#e74c3c'; gg.fillRect(i * 32, 0, 32, 64); } });
    const a = mk(G.box(w * 0.8, 0.12, 1.0), new THREE.MeshToonMaterial({ map: aw, gradientMap: gradMap }), { p: [0, 2.65, d / 2 + 0.5], r: [0.25, 0, 0], parent: g, ol: 0.02 });
    a.castShadow = true;
  }
  return g;
}
function tree(parent, x, z, s = 1, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  mk(G.cyl(0.18, 0.26, 1.8, 8), M('#7b5234'), { p: [0, 0.9, 0], parent: g, ol: 0.03 });
  const greens = ['#3f9e4a', '#4cb35a', '#358a40'];
  mk(G.ico(1.35, 0), M(greens[seed % 3], { flatShading: true }), { p: [0, 2.6, 0], r: [seed, seed * 2, 0], parent: g, ol: 0.04 });
  mk(G.ico(0.95, 0), M(greens[(seed + 1) % 3], { flatShading: true }), { p: [0.6, 3.3, 0.2], r: [seed * 3, 0, seed], parent: g, ol: 0.035 });
  return g;
}
function lampPost(parent, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const side = z < 0 ? 1 : -1;
  mk(G.cyl(0.07, 0.09, 4.4, 8), M('#5b6470'), { p: [0, 2.2, 0], parent: g, ol: 0.02 });
  mk(G.box(0.08, 0.08, 1.2), M('#5b6470'), { p: [0, 4.35, side * 0.55], parent: g, ol: 0.02 });
  mk(G.box(0.45, 0.16, 0.5), M('#4a515c'), { p: [0, 4.3, side * 1.1], parent: g, ol: 0.02 });
  mk(G.box(0.34, 0.06, 0.38), lampMat, { p: [0, 4.2, side * 1.1], parent: g, ol: 0, cast: false });
  const gl = sprite(lampGlowTex, 3.2, 0.9); gl.position.set(x, 4.0, z + side * 1.1); parent.add(gl); lampGlows.push(gl);
}
function car(parent, x, z, color, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
  mk(G.box(3.6, 0.8, 1.7), M(color), { p: [0, 0.75, 0], parent: g, ol: 0.035 });
  mk(G.box(2.0, 0.65, 1.5), M(color), { p: [-0.2, 1.45, 0], parent: g, ol: 0.035 });
  mk(G.box(2.02, 0.45, 1.52), M('#2b3440'), { p: [-0.2, 1.47, 0], parent: g, ol: 0 });
  for (const [wx, wz] of [[1.15, 0.85], [-1.15, 0.85], [1.15, -0.85], [-1.15, -0.85]])
    mk(G.cyl(0.36, 0.36, 0.25, 12), M('#222'), { p: [wx, 0.36, wz], r: [Math.PI / 2, 0, 0], parent: g, ol: 0.02 });
  const lights = [];
  for (const lz of [0.55, -0.55]) {
    lights.push(mk(G.box(0.06, 0.18, 0.3), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), { p: [1.82, 0.85, lz], parent: g, ol: 0 }));
    lights.push(mk(G.box(0.06, 0.18, 0.3), new THREE.MeshBasicMaterial({ color: '#c0392b' }), { p: [-1.82, 0.85, lz], parent: g, ol: 0 }));
  }
  g.userData.lights = lights;
  return g;
}

const street = new THREE.Group(); sets.street = street; scene.add(street);
const ST = {}; // objetos da rua usados por efeitos
{
  mk(G.box(500, 0.1, 500), M('#86c96b'), { p: [0, -0.05, 0], parent: street, ol: 0, cast: false });
  mk(G.box(170, 0.06, 6), M('#8d929a'), { p: [0, 0.02, 0], parent: street, ol: 0, cast: false });
  for (const sz of [-4.1, 4.1]) {
    mk(G.box(170, 0.12, 2.2), M('#ddd5c4'), { p: [0, 0.06, sz], parent: street, ol: 0, cast: false });
    mk(G.box(170, 0.14, 0.14), M('#b9b1a2'), { p: [0, 0.07, sz > 0 ? 3.0 : -3.0], parent: street, ol: 0, cast: false });
  }
  for (let x = -84; x < 84; x += 4) mk(G.box(1.6, 0.02, 0.14), M('#f4d03f'), { p: [x, 0.06, 0], parent: street, ol: 0, cast: false });

  // casas norte (fachada para +z)
  house(street, -36, -9, 6, 3.4, '#c9b3e6');
  house(street, -27, -9, 6, 5.6, '#a8e0b5', { roof: '#b8483a' });
  house(street, -18, -9, 7, 3.8, '#f5deb3', { sign: 'PADARIA', awning: true, door: '#a0522d', doorX: 2.2 });
  house(street, -9, -9, 6, 3.4, '#f4a7a0');
  house(street, 0, -9, 7, 3.7, '#f2c14e', { door: '#2d6ff0', roof: '#b9472f' });
  house(street, 19, -9, 6, 5.6, '#9fd3e6');
  house(street, 28, -9, 6, 3.4, '#f0a35e');
  house(street, 37, -9, 6, 3.4, '#c9b3e6');
  house(street, -45, -9, 6, 5.6, '#f2c14e');
  house(street, 46, -9, 6, 5.6, '#a8e0b5');
  // casas sul (fachada para -z)
  house(street, -36, 9, 6, 3.4, '#f0a35e');
  house(street, -27, 9, 6, 5.6, '#f2c14e');
  house(street, -18, 9, 6, 3.4, '#9fd3e6');
  house(street, -9, 9, 6, 3.4, '#a8e0b5');
  house(street, 0, 9, 6, 5.6, '#f4a7a0');
  house(street, 10, 9, 5, 3.4, '#b8d98a', { door: '#6d4c41', roof: '#8e3b2e' });
  house(street, 40, 9, 6, 3.4, '#c9b3e6');
  house(street, -45, 9, 6, 3.4, '#a8e0b5');

  // terreno baldio (onde cai o meteoro)
  mk(G.box(7.5, 0.06, 5.6), M('#a87c55'), { p: [10, 0.03, -9.2], parent: street, ol: 0, cast: false });
  for (let i = 0; i < 26; i++) {
    const wx = 10 + (hash(i) - 0.5) * 7, wz = -9.2 + (hash(i + 50) - 0.5) * 5.2;
    mk(new THREE.ConeGeometry(0.12, 0.45, 5), M('#5c9c3c', { flatShading: true }), { p: [wx, 0.22, wz], parent: street, ol: 0.012 });
  }
  const sign = makeSign('TERRENO', 1.4, 0.5, '#f5f0e1', '#333'); sign.position.set(12.6, 1.3, -6.75); street.add(sign);
  mk(G.box(0.08, 1.4, 0.08), M('#7b5234'), { p: [12.6, 0.7, -6.8], parent: street, ol: 0.015 });

  // casa do Seu Juca — janela no lado leste (x = 12.5)
  ST.jucaWin = new THREE.Group(); ST.jucaWin.position.set(12.56, 1.75, 9); street.add(ST.jucaWin);
  mk(G.box(0.1, 1.3, 1.5), M('#fbfbf4'), { parent: ST.jucaWin, ol: 0.02 });
  ST.jucaGlass = mk(G.box(0.14, 1.05, 1.25), glassMat, { parent: ST.jucaWin, ol: 0, cast: false });
  ST.jucaBroken = new THREE.Group(); ST.jucaWin.add(ST.jucaBroken);
  for (let i = 0; i < 4; i++) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.45, 0); sh.lineTo(0, 0.38 + 0.1 * i); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshToonMaterial({ color: '#bfe6f7', gradientMap: gradMap, side: THREE.DoubleSide }));
    m.rotation.y = Math.PI / 2; m.position.set(0.08, i < 2 ? -0.52 : 0.52, i % 2 ? -0.62 : 0.62);
    m.rotation.z = i < 2 ? 0 : Math.PI; if (i % 2) m.scale.x = -1;
    ST.jucaBroken.add(m);
  }
  ST.jucaBoards = new THREE.Group(); ST.jucaWin.add(ST.jucaBoards);
  for (const rz of [0.6, -0.6]) mk(G.box(0.08, 0.2, 1.7), M('#a0703f'), { p: [0.1, 0, 0], r: [rz, 0, 0], parent: ST.jucaBoards, ol: 0.015 });

  // campinho
  mk(G.box(19, 0.05, 13), M('#97d679'), { p: [25, 0.025, 13], parent: street, ol: 0, cast: false });
  for (const [x, z, w, d] of [[25, 6.6, 18.4, 0.1], [25, 19.4, 18.4, 0.1], [15.8, 13, 0.1, 12.8], [34.2, 13, 0.1, 12.8], [25, 13, 0.1, 12.8]])
    mk(G.box(w, 0.02, d), M('#ffffff'), { p: [x, 0.06, z], parent: street, ol: 0, cast: false });
  const gx = 32.6;
  for (const pz of [11.2, 14.8]) mk(G.cyl(0.07, 0.07, 2.1, 10), M('#ffffff'), { p: [gx, 1.05, pz], parent: street, ol: 0.02 });
  mk(G.cyl(0.07, 0.07, 3.75, 10), M('#ffffff'), { p: [gx, 2.1, 13], r: [Math.PI / 2, 0, 0], parent: street, ol: 0.02 });
  const netTex = canvasTex(256, 256, (g) => { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 21) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } });
  const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  ST.net = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.1, 6, 4), netMat); ST.net.rotation.y = -Math.PI / 2; ST.net.position.set(gx + 1.0, 1.05, 13); street.add(ST.net);
  for (const pz of [11.2, 14.8]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.1), netMat); s.position.set(gx + 0.5, 1.05, pz); street.add(s); }

  // ponto de ônibus
  mk(G.box(3.2, 0.12, 1.3), M('#34495e'), { p: [-5, 2.5, 5.4], parent: street, ol: 0.02 });
  mk(G.box(3.2, 1.9, 0.06), new THREE.MeshToonMaterial({ color: '#9fd3e6', gradientMap: gradMap, transparent: true, opacity: 0.6 }), { p: [-5, 1.3, 6.0], parent: street, ol: 0.015 });
  for (const px of [-6.5, -3.5]) mk(G.box(0.1, 2.5, 0.1), M('#34495e'), { p: [px, 1.25, 5.9], parent: street, ol: 0.015 });
  mk(G.box(2.2, 0.1, 0.45), M('#a0703f'), { p: [-5, 0.55, 5.6], parent: street, ol: 0.015 });
  const bs = makeSign('ÔNIBUS', 1.0, 0.4, '#2d6ff0'); bs.position.set(-7.2, 2.6, 4.2); street.add(bs);
  mk(G.cyl(0.04, 0.04, 2.6, 6), M('#5b6470'), { p: [-7.2, 1.3, 4.25], parent: street, ol: 0.012 });

  // árvores, postes, carros, colinas
  for (const [x, z, s, k] of [[-31.5, -7.6, 1, 1], [-22.5, -7.8, 0.9, 2], [-4.2, -7.6, 0.85, 3], [23.5, -7.6, 1, 5], [32.5, -7.6, 0.9, 6],
    [-31.5, 7.6, 0.9, 7], [-22.5, 7.8, 1, 8], [-4.6, 7.8, 0.8, 9], [5.0, 7.6, 1, 10], [15, 21, 1.2, 11], [30, 22, 1.3, 12], [36.5, 7.6, 1, 13],
    [-40, -16, 1.4, 14], [-20, -16, 1.5, 15], [2, -17, 1.4, 16], [16, -15, 1.6, 17], [34, -16, 1.4, 18], [-30, 16, 1.5, 19], [-8, 17, 1.4, 20], [8, 17, 1.6, 21]])
    (ST.trees ||= []).push(tree(street, x, z, s, k));
  for (const [x, z] of [[-30, -3.4], [-6.3, -3.4], [16, -3.4], [32, -3.4], [-20, 3.4], [6, 3.4], [22, 3.4]]) lampPost(street, x, z);
  ST.car1 = car(street, -28, -1.8, '#e74c3c');
  ST.car2 = car(street, -38, 1.8, '#3498db', Math.PI);
  for (const [x, z, r, c] of [[-70, -70, 30, '#7fbf68'], [10, -90, 40, '#73b35f'], [80, -70, 32, '#7fbf68'], [-80, 70, 30, '#73b35f'], [60, 85, 36, '#7fbf68']])
    mk(G.ico(r, 1), M(c, { flatShading: true }), { p: [x, -r * 0.55, z], parent: street, ol: 0, cast: false });

  // escada (dia 0)
  ST.ladder = new THREE.Group(); ST.ladder.position.set(-16, 0.12, -3.5); ST.ladder.rotation.x = -0.6; street.add(ST.ladder);
  for (const lx of [-0.3, 0.3]) mk(G.box(0.08, 5.2, 0.08), M('#c9a227'), { p: [lx, 2.6, 0], parent: ST.ladder, ol: 0.015 });
  for (let y = 0.4; y < 5; y += 0.45) mk(G.box(0.6, 0.05, 0.06), M('#c9a227'), { p: [0, y, 0], parent: ST.ladder, ol: 0.01 });
}
// ───────────────────────── cenário: pré-história ─────────────────────────
// praça do bairro (cidade do Zinho, inspirada no layout do lobby: praça redonda, fonte, lojas, ponte, portal e a porta proibida)
const praca = new THREE.Group(); sets.praca = praca; scene.add(praca);
const PR = {};
{
  const P = praca, stoneTex = canvasTex(512, 512, (g) => { g.fillStyle = '#b9b3a8'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const o = (y % 2) * 16; g.fillStyle = ['#c7c1b5', '#aea79b', '#bdb6aa', '#cfc9bd'][(x * 7 + y * 3) % 4]; g.fillRect(x * 32 + o + 2, y * 32 + 2, 28, 28); } });
  stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping; stoneTex.repeat.set(5, 5);
  const stone = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9 });
  stone.userData.retro = ['PavingStones126A', 2.2, 0];
  const pathTex = stoneTex.clone(); pathTex.needsUpdate = true; pathTex.repeat.set(1.2, 8);
  mk(G.box(500, 0.1, 500), M('#86c96b'), { p: [0, -0.05, 0], parent: P, ol: 0, cast: false });
  mk(G.cyl(11, 11, 0.08, 64), stone, { p: [0, 0.04, 0], parent: P, ol: 0, cast: false });
  mk(new THREE.TorusGeometry(11, 0.18, 8, 64), M('#8f887c'), { p: [0, 0.08, 0], r: [Math.PI / 2, 0, 0], parent: P, ol: 0, cast: false });
  for (const a of [0, 1, 2, 3]) { const pm = new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.9 }); pm.userData.retro = ['PavingStones126A', 2.2, 0]; const m = mk(G.box(3.4, 0.07, 30), pm, { p: [Math.sin(a * Math.PI / 2) * 25, 0.035, Math.cos(a * Math.PI / 2) * 25], r: [0, a * Math.PI / 2, 0], parent: P, ol: 0, cast: false }); }
  // fonte
  const sm = M('#d8d2c4'), wm = new THREE.MeshStandardMaterial({ color: '#3fb6e8', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85, emissive: '#0d4f73', emissiveIntensity: 0.3 });
  PR.fount = new THREE.Group(); P.add(PR.fount);
  mk(G.cyl(3.0, 3.2, 0.7, 40), sm, { p: [0, 0.35, 0], parent: PR.fount, ol: 0 }); PR.water = mk(G.cyl(2.75, 2.75, 0.1, 40), wm, { p: [0, 0.66, 0], parent: PR.fount, ol: 0, cast: false });
  mk(G.cyl(0.45, 0.6, 1.8, 20), sm, { p: [0, 1.5, 0], parent: PR.fount, ol: 0 }); mk(G.cyl(1.4, 0.7, 0.4, 32), sm, { p: [0, 2.5, 0], parent: PR.fount, ol: 0 });
  mk(G.cyl(1.25, 1.25, 0.08, 32), wm, { p: [0, 2.68, 0], parent: PR.fount, ol: 0, cast: false }); mk(G.cyl(0.18, 0.25, 0.8, 12), sm, { p: [0, 3.0, 0], parent: PR.fount, ol: 0 });
  PR.jet = mk(G.cyl(0.08, 0.16, 1.2, 10), wm, { p: [0, 3.9, 0], parent: PR.fount, ol: 0, cast: false });
  PR.falls = [0, 1, 2, 3, 4, 5].map((i) => { const a = i / 6 * Math.PI * 2; return mk(G.cyl(0.05, 0.12, 1.8, 6), wm, { p: [Math.cos(a) * 1.3, 1.75, Math.sin(a) * 1.3], parent: PR.fount, ol: 0, cast: false }); });
  // lojas à volta
  house(P, -13, -17, 7, 4.2, '#f5deb3', { sign: 'PADARIA DA ROSA', awning: true, door: '#a0522d', doorX: 2.2 });
  house(P, -4.5, -18, 7, 5.6, '#9fd3e6', { sign: 'ESCOLA', door: '#2d6ff0', roof: '#3a5a8a' });
  house(P, 4.5, -17, 7, 4.0, '#f4a7a0', { sign: 'SORVETERIA', signBg: '#ff7ab8', awning: true });
  house(P, 13, -17, 7, 4.2, '#a8e0b5', { sign: 'MERCADINHO DO TONHO', signBg: '#1f4e79', door: '#6d4c41' });
  house(P, -13, 17, 7, 3.6, '#f2c14e', { door: '#2d6ff0', roof: '#b9472f' });
  house(P, -4.5, 18, 6, 5.6, '#c9b3e6');
  house(P, 4.5, 17, 7, 3.6, '#f0a35e', { sign: 'LAN HOUSE', signBg: '#111', signFg: '#5dff8a' });
  house(P, 13, 17, 7, 4.0, '#b8d98a', { roof: '#8e3b2e' });
  // postes, bancos, canteiros, arbustos
  PR.bulbs = [];
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, x = Math.cos(a) * 11.8, z = Math.sin(a) * 11.8;
    mk(G.cyl(0.09, 0.12, 3.6, 8), M('#2b2f3a'), { p: [x, 1.8, z], parent: P, ol: 0 }); mk(G.rbox(0.5, 0.18, 0.5, 0.05), M('#2b2f3a'), { p: [x, 3.6, z], parent: P, ol: 0 });
    PR.bulbs.push(mk(G.rbox(0.36, 0.42, 0.36, 0.08), new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffd97a', emissiveIntensity: 0.4 }), { p: [x, 3.3, z], parent: P, ol: 0, cast: false })); }
  for (let i = 0; i < 4; i++) { const a = (i + 0.25) / 4 * Math.PI * 2, x = Math.cos(a) * 8.6, z = Math.sin(a) * 8.6, b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = -a - Math.PI / 2; P.add(b);
    for (const yy of [0.5, 0.95]) mk(G.rbox(2.2, 0.1, yy > 0.6 ? 0.1 : 0.55, 0.03), M('#9a6a3a'), { p: [0, yy, yy > 0.6 ? -0.25 : 0], parent: b, ol: 0 });
    for (const sx of [-0.9, 0.9]) mk(G.rbox(0.1, 0.5, 0.5, 0.02), M('#2b2f3a'), { p: [sx, 0.25, 0], parent: b, ol: 0 }); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4;
    for (let k = 0; k < 5; k++) { const aa = a + (k - 2) * 0.09, rr = 6.2; mk(G.sph(0.55 + hash(i * 9 + k) * 0.2, 12, 8), M(['#3f9e4d', '#4caf50', '#2e7d4f'][k % 3]), { p: [Math.cos(aa) * rr, 0.45, Math.sin(aa) * rr], s: [1, 0.85, 1], parent: P, ol: 0 });
      if (k % 2 === 0) mk(G.sph(0.14, 8, 6), M(['#ff5c8a', '#ffd23f', '#ffffff'][(i + k) % 3]), { p: [Math.cos(aa) * rr, 0.95, Math.sin(aa) * rr], parent: P, ol: 0 }); } }
  // portal de entrada (oeste)
  { const g = new THREE.Group(); g.position.set(-30, 0, 0); g.rotation.y = Math.PI / 2; P.add(g);
    for (const sx of [-2.6, 2.6]) { mk(G.rbox(0.9, 5.2, 0.9, 0.1), M('#c8b89a'), { p: [sx, 2.6, 0], parent: g, ol: 0 }); mk(G.rbox(1.2, 0.4, 1.2, 0.1), M('#a8987a'), { p: [sx, 5.3, 0], parent: g, ol: 0 }); }
    mk(G.rbox(6.6, 0.6, 0.8, 0.1), M('#a8987a'), { p: [0, 5.0, 0], parent: g, ol: 0 });
    const s = makeSign('BAIRRO DO ZINHO', 4.6, 0.8, '#2d6ff0', '#fff'); s.position.set(0, 4.2, 0.46); g.add(s); }
  // riacho e ponte de madeira (leste)
  mk(G.box(4, 0.06, 200), new THREE.MeshStandardMaterial({ color: '#2fa6d8', roughness: 0.1, metalness: 0.1, emissive: '#0b3f5c', emissiveIntensity: 0.25 }), { p: [33, 0.02, 0], parent: P, ol: 0, cast: false });
  { const g = new THREE.Group(); g.position.set(33, 0, 0); P.add(g); PR.bridge = g; const wd = M('#8a5a34'), wd2 = M('#6d4528');
    for (let i = 0; i < 12; i++) mk(G.rbox(0.42, 0.12, 3.2, 0.03), i % 2 ? wd : wd2, { p: [-2.6 + i * 0.47, 0.32 + Math.sin(i / 11 * Math.PI) * 0.35, 0], parent: g, ol: 0 });
    for (const sz of [-1.55, 1.55]) { for (let i = 0; i < 5; i++) mk(G.rbox(0.14, 0.9, 0.14, 0.03), wd2, { p: [-2.6 + i * 1.3, 0.75 + Math.sin(i / 4 * Math.PI) * 0.35, sz], parent: g, ol: 0 });
      mk(G.rbox(5.6, 0.1, 0.12, 0.03), wd, { p: [0, 1.2 + 0.18, sz], parent: g, ol: 0 }); } }
  // três botões gigantes (vídeos de escolha): fx.buttons = { press: n, at, pressed: [n…] }
  PR.buttons = new THREE.Group(); PR.buttons.visible = false; P.add(PR.buttons); PR.btn = [];
  ['#e74c3c', '#2f80ed', '#27ae60'].forEach((col, i) => { const x = (i - 1) * 1.9, g = new THREE.Group(); g.position.set(x, 0, 5.2); PR.buttons.add(g);
    mk(G.rbox(0.9, 1.0, 0.9, 0.08), M('#3a3f4b'), { p: [0, 0.5, 0], parent: g, ol: 0 }); mk(G.cyl(0.42, 0.44, 0.08, 28), M('#d9dde3'), { p: [0, 1.04, 0], parent: g, ol: 0 });
    const cm = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.25 }), cap = mk(G.cyl(0.33, 0.35, 0.2, 28), cm, { p: [0, 1.17, 0], parent: g, ol: 0 });
    const light = new THREE.PointLight(col, 0, 7); light.position.set(0, 1.8, 0.6); g.add(light); PR.btn.push({ cap, cm, light }); });
  // a porta proibida (canto norte-oeste): moldura de pedra escura, porta roxa a brilhar e correntes
  { const g = new THREE.Group(); g.position.set(-22, 0, -12); g.rotation.y = 0.6; P.add(g); const dk = M('#2d2a35');
    mk(G.rbox(4.2, 0.5, 2, 0.1), dk, { p: [0, 0.25, 0], parent: g, ol: 0 }); for (const sx of [-1.6, 1.6]) mk(G.rbox(0.8, 4.4, 1.1, 0.1), dk, { p: [sx, 2.6, 0], parent: g, ol: 0 });
    mk(G.rbox(4.2, 0.9, 1.2, 0.1), dk, { p: [0, 5.1, 0], parent: g, ol: 0 });
    mk(G.box(2.4, 4.0, 0.1), new THREE.MeshBasicMaterial({ color: '#000000' }), { p: [0, 2.45, -0.5], parent: g, ol: 0, cast: false });  // o vazio do outro lado
    PR.doorHinge = new THREE.Group(); PR.doorHinge.position.set(-1.15, 0, 0); g.add(PR.doorHinge);
    PR.doorGlow = mk(G.rbox(2.3, 3.9, 0.3, 0.05), new THREE.MeshStandardMaterial({ color: '#1a0830', emissive: '#9b4dff', emissiveIntensity: 1.2 }), { p: [1.15, 2.45, 0], parent: PR.doorHinge, ol: 0, cast: false });
    PR.doorG = g; PR.doorLight = new THREE.PointLight('#a35bff', 0, 14); PR.doorLight.position.set(0, 2.4, 1.6); g.add(PR.doorLight);
    const cm = new THREE.MeshStandardMaterial({ color: '#8a8f99', metalness: 0.8, roughness: 0.3 });
    PR.chains = [[0.5, 3.4], [-0.5, 2.4], [0.0, 1.3]].map(([a, y]) => { const row = new THREE.Group(); g.add(row);
      for (let i = 0; i < 9; i++) mk(new THREE.TorusGeometry(0.13, 0.04, 6, 12), cm, { p: [-1.2 + i * 0.3, y + (i - 4) * a * 0.3, 0.25], r: [0, i % 2 ? Math.PI / 2 : 0, a], parent: row, ol: 0 });
      mk(G.rbox(0.3, 0.36, 0.14, 0.04), M('#b8860b'), { p: [0, y, 0.33], parent: row, ol: 0 }); return row; });
    const s = makeSign('NÃO ABRA', 1.8, 0.45, '#111', '#ff4d4d'); s.position.set(0, 5.1, 0.62); g.add(s); }
}
const wild = new THREE.Group(); sets.wild = wild; scene.add(wild);
const WL = {};
{
  mk(G.box(500, 0.1, 500), M('#8ccf4a'), { p: [0, -0.05, 0], parent: wild, ol: 0, cast: false });
  for (let i = 0; i < 40; i++) {
    const x = (hash(i * 1.7) - 0.5) * 120, z = -20 - hash(i * 2.3) * 60;
    mk(G.ico(4 + hash(i) * 6, 0), M(['#7a8a96', '#8c7a6a', '#6f7f8c'][i % 3], { flatShading: true }), { p: [x, 0, z], s: [1, 0.7 + hash(i + 1), 1], parent: wild, ol: 0.05, cast: false });
  }
  for (const [x, z, r, c] of [[-60, -110, 45, '#5b6fa0'], [20, -130, 55, '#6a78a8'], [90, -110, 40, '#5b6fa0']]) mk(new THREE.ConeGeometry(r, r * 1.3, 7), M(c, { flatShading: true }), { p: [x, r * 0.55, z], parent: wild, ol: 0, cast: false });
  for (let i = 0; i < 26; i++) {
    const x = (hash(i * 5.1) - 0.5) * 90, z = (hash(i * 6.7) - 0.5) * 70;
    if (Math.abs(x) < 9 && Math.abs(z) < 9) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(0.9 + hash(i) * 0.8); wild.add(g);
    mk(G.cyl(0.2, 0.3, 1.6, 7), M('#6d4c41'), { p: [0, 0.8, 0], parent: g, ol: 0.03 });
    for (let k = 0; k < 3; k++) mk(new THREE.ConeGeometry(1.4 - k * 0.35, 1.6, 7), M(['#2e8b57', '#3aa86a', '#2a7a4c'][k], { flatShading: true }), { p: [0, 2.0 + k * 0.9, 0], parent: g, ol: 0.03 });
  }
  WL.grass = [];
  for (let i = 0; i < 260; i++) {
    const x = (hash(i * 9.3) - 0.5) * 40, z = (hash(i * 4.9) - 0.5) * 40;
    const gr = mk(new THREE.ConeGeometry(0.12, 0.9 + hash(i) * 0.7, 4), M(['#6fbf3a', '#9bd84a', '#4fa83a'][i % 3], { flatShading: true }), { p: [x, 0.4, z], ol: 0, cast: false, parent: wild });
    gr.userData.h = hash(i + 3); WL.grass.push(gr);
  }
  for (let i = 0; i < 18; i++) mk(G.ico(0.4 + hash(i) * 0.6, 0), M('#9aa5ad', { flatShading: true }), { p: [(hash(i * 8.1) - 0.5) * 30, 0.15, (hash(i * 3.3) - 0.5) * 30], parent: wild, ol: 0.02 });
  // entrada da caverna ao fundo
  mk(G.ico(7, 1), M('#7d7368', { flatShading: true }), { p: [-14, 0, -18], s: [1.4, 0.9, 1], parent: wild, ol: 0.05 });
  mk(G.sph(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#1a120c'), { p: [-12.5, 0, -12.4], s: [1, 1.1, 0.4], parent: wild, ol: 0 });
}
// expansão de domínio (Shorts "seu mês…"): espaço fechado com céu, chão e decoração próprios — shot.domain = { top, bot, floor, line, cube, deco }
const domain = new THREE.Group(); sets.domain = domain; scene.add(domain);
const DM = {};
{
  DM.floorM = new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.9, metalness: 0.0, envMapIntensity: 0.1 });
  mk(G.cyl(60, 60, 0.2, 64), DM.floorM, { p: [0, -0.1, 0], parent: domain, ol: 0, cast: false });
  DM.lineM = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveIntensity: 2 });
  for (const r of [4, 9, 16, 26]) mk(new THREE.TorusGeometry(r, 0.06, 6, 96), DM.lineM, { p: [0, 0.02, 0], r: [Math.PI / 2, 0, 0], parent: domain, ol: 0, cast: false });
  DM.cubeM = new THREE.MeshStandardMaterial({ color: '#111', emissive: '#fff', emissiveIntensity: 1.2, roughness: 0.4 });
  DM.cubes = [];
  for (let i = 0; i < 46; i++) {
    const c = mk(G.rbox(1, 1, 1, 0.12), DM.cubeM, { parent: domain, ol: 0, cast: false });
    c.userData = { r: 6 + hash(i * 3.1) * 22, a: hash(i * 7.7) * Math.PI * 2, y: 1 + hash(i * 1.9) * 14, sp: 0.1 + hash(i) * 0.25, sz: 0.3 + hash(i * 5.3) * 1.3 };
    DM.cubes.push(c);
  }
  const deco = (k) => { const g = new THREE.Group(); g.visible = false; domain.add(g); DM[k] = g; return g; };
  const gb = (w, h, d, m, p, parent, r = [0, 0, 0]) => mk(G.rbox(w, h, d, Math.min(w, h, d) * 0.15), m, { p, r, parent, ol: 0 });
  // vazio: olho/galáxia gigante no céu
  { const g = deco('void'); const em = (c, i = 2) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: i });
    mk(new THREE.TorusGeometry(14, 1.2, 12, 64), em('#9fd4ff', 3), { p: [0, 16, -40], parent: g, ol: 0, cast: false });
    mk(new THREE.TorusGeometry(9, 0.6, 12, 64), em('#d79bff', 3), { p: [0, 16, -40], parent: g, ol: 0, cast: false });
    mk(G.sph(5, 32, 16), em('#ffffff', 4), { p: [0, 16, -40], parent: g, ol: 0, cast: false }); }
  // santuário: templo de blocos vermelho e escuro, com chifres
  { const g = deco('temple'); const r = M('#7a1010'), dk = M('#1a0b0b'), bn = M('#e8dcc4');
    gb(14, 1.2, 10, dk, [0, 0.6, -16], g); gb(10, 5, 7, r, [0, 3.7, -16], g); gb(15, 1, 11, dk, [0, 6.7, -16], g); gb(9, 3, 6, r, [0, 8.7, -16], g); gb(12, 0.8, 8, dk, [0, 10.6, -16], g);
    for (const sd of [-1, 1]) { gb(0.8, 6, 0.8, bn, [sd * 6.5, 13, -16], g, [0, 0, sd * -0.4]); for (let i = 0; i < 4; i++) gb(1.2, 1.2, 1.2, bn, [sd * (3 + i * 1.6), 0.6, -9 + i * 0.7], g); }
    for (let i = 0; i < 10; i++) gb(1.1, 1.1, 1.1, bn, [-5 + i * 1.1, 1.8 + (i % 2) * 0.6, -10.5], g); }
  // vulcão
  { const g = deco('volcano'); const rk = M('#3a2a24', { flatShading: true }), lv = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff5a1a', emissiveIntensity: 3 });
    for (const [x, z, r, h] of [[-12, -30, 12, 18], [14, -34, 14, 22], [0, -46, 18, 30]]) { mk(new THREE.ConeGeometry(r, h, 7), rk, { p: [x, h / 2, z], parent: g, ol: 0 }); mk(G.cyl(r * 0.18, r * 0.18, 0.4, 12), lv, { p: [x, h - 0.6, z], parent: g, ol: 0 }); }
    for (let i = 0; i < 12; i++) mk(G.rbox(2 + hash(i) * 3, 0.15, 0.6, 0.05), lv, { p: [(hash(i * 2.2) - 0.5) * 30, 0.06, -4 - hash(i * 3.3) * 20], r: [0, hash(i) * 3, 0], parent: g, ol: 0, cast: false }); }
  // mãos de pedra cinzenta (alma)
  { const g = deco('hands'); const sk = M('#8d94a8'), dk = M('#4b4f5e');
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = 10 + hash(i) * 8, h = 3 + hash(i * 4.4) * 6, hg = new THREE.Group(); hg.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr - 6); hg.rotation.z = (hash(i * 9) - 0.5) * 0.5; g.add(hg);
      gb(1.4, h, 1.4, dk, [0, h / 2, 0], hg); gb(2.2, 1.8, 1.2, sk, [0, h + 0.9, 0], hg); for (let f = 0; f < 4; f++) gb(0.4, 1.4, 0.5, sk, [-0.75 + f * 0.5, h + 2.4, 0], hg); } }
  // praia e mar
  { const g = deco('beach'); mk(G.cyl(60, 60, 0.22, 64), M('#e9cf8d'), { p: [0, -0.08, 0], parent: g, ol: 0, cast: false });
    mk(G.box(300, 0.3, 200), new THREE.MeshStandardMaterial({ color: '#1fb7c9', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.92 }), { p: [0, 0.02, -114], parent: g, ol: 0, cast: false });
    DM.fish = []; for (let i = 0; i < 18; i++) { const f = gb(1.4, 0.6, 0.4, M(['#ff6f61', '#ffd166', '#4dd0e1', '#b388ff'][i % 4]), [0, 0, 0], g); DM.fish.push(f); } }
  // sombras: chão espelhado preto e lobos de sombra
  { const g = deco('shadow'); const dk = new THREE.MeshStandardMaterial({ color: '#05050a', roughness: 0.05, metalness: 0.6 }), ey = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#7cf', emissiveIntensity: 4 });
    mk(G.cyl(60, 60, 0.22, 64), dk, { p: [0, -0.08, 0], parent: g, ol: 0, cast: false });
    for (let i = 0; i < 6; i++) { const w = new THREE.Group(); const a = -0.9 + i * 0.36, rr = 7 + (i % 2) * 3; w.position.set(Math.sin(a) * rr, 0, -Math.cos(a) * rr); w.rotation.y = -a; g.add(w);
      const bm = M('#0d0d16'); gb(0.9, 0.9, 2.2, bm, [0, 1.1, 0], w); gb(0.8, 0.8, 0.9, bm, [0, 1.6, 1.3], w); for (const sx of [-0.3, 0.3]) { gb(0.25, 0.7, 0.25, bm, [sx, 0.35, 0.8], w); gb(0.25, 0.7, 0.25, bm, [sx, 0.35, -0.8], w); gb(0.18, 0.35, 0.18, bm, [sx * 0.9, 2.15, 1.2], w); mk(G.rbox(0.16, 0.08, 0.04, 0.02), ey, { p: [sx * 0.7, 1.7, 1.76], parent: w, ol: 0, cast: false }); } } }
  // campo de espadas
  { const g = deco('swords'); const bl = new THREE.MeshStandardMaterial({ color: '#cfe8ff', metalness: 0.8, roughness: 0.2, emissive: '#5a7cff', emissiveIntensity: 0.3 }), hd = M('#2a2a3a');
    for (let i = 0; i < 70; i++) { const x = (hash(i * 1.3) - 0.5) * 50, z = -3 - hash(i * 2.9) * 40; if (Math.abs(x) < 2.5 && z > -6) continue; const sw = new THREE.Group(); sw.position.set(x, 0, z); sw.rotation.set((hash(i) - 0.5) * 0.5, hash(i * 6) * 3, (hash(i * 8) - 0.5) * 0.5); g.add(sw);
      gb(0.14, 2.4, 0.05, bl, [0, 1.1, 0], sw); gb(0.6, 0.12, 0.16, hd, [0, 2.35, 0], sw); gb(0.12, 0.7, 0.12, hd, [0, 2.75, 0], sw); } }
  // máquina de pachinko / caça-níquel
  { const g = deco('slot'); const bd = M('#e0b030'), rd = M('#c0182a'), win = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff6c8', emissiveIntensity: 2 }), ly = (c) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: 3 });
    gb(16, 18, 4, rd, [0, 9, -20], g); gb(13, 5, 0.6, bd, [0, 12, -17.8], g); for (const x of [-4, 0, 4]) gb(3.2, 3.6, 0.4, win, [x, 12, -17.4], g);
    DM.lights = []; for (let i = 0; i < 16; i++) DM.lights.push(mk(G.sph(0.45, 12, 8), ly(['#ff3b6b', '#ffe14d', '#4dffb5', '#4dc3ff'][i % 4]), { p: [-7 + (i % 8) * 2, i < 8 ? 17 : 6.5, -17.6], parent: g, ol: 0, cast: false }));
    gb(2, 7, 2, bd, [9.5, 14, -20], g); mk(G.sph(1.3, 16, 10), rd, { p: [9.5, 18.2, -20], parent: g, ol: 0 }); }
  // tribunal
  { const g = deco('court'); const wd = M('#6b4026'), wd2 = M('#8a5634'), gd = M('#d9b13b');
    gb(9, 4, 3, wd, [0, 2, -10], g); gb(10, 0.5, 3.4, wd2, [0, 4.2, -10], g); gb(2.6, 7, 0.6, wd2, [0, 5.5, -11.6], g); mk(G.sph(1.1, 16, 10), gd, { p: [0, 8.2, -11.6], parent: g, ol: 0 });
    for (const sd of [-1, 1]) { gb(3, 2.4, 2, wd, [sd * 7, 1.2, -4], g); for (let i = 0; i < 4; i++) gb(0.8, 8, 0.8, M('#d8d2c4'), [sd * (12 + i * 3), 4, -14 + i * 2], g); } }
  // lua enorme
  { const g = deco('moon'); mk(G.sph(22, 48, 24), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff2c4', emissiveIntensity: 1.6 }), { p: [0, 20, -90], parent: g, ol: 0, cast: false });
    for (let i = 0; i < 6; i++) mk(G.sph(2 + hash(i) * 3, 16, 10), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#d9c890', emissiveIntensity: 1.4 }), { p: [(hash(i * 2) - 0.5) * 26, 20 + (hash(i * 3) - 0.5) * 26, -68.5], parent: g, ol: 0, cast: false }); }
  // três portas numeradas (vídeos de escolha)
  { const g = deco('doors'); DM.doorList = [];
    const fr = M('#2a2238'), cols = ['#e74c3c', '#2f80ed', '#27ae60'];
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 3.1, z = -5, dg = new THREE.Group(); dg.position.set(x, 0, z); g.add(dg);
      gb(0.3, 3.9, 0.5, fr, [-1.15, 1.95, 0], dg); gb(0.3, 3.9, 0.5, fr, [1.15, 1.95, 0], dg); gb(2.6, 0.35, 0.5, fr, [0, 3.95, 0], dg);
      const glow = mk(G.box(2.0, 3.6, 0.05), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff4d0', emissiveIntensity: 0 }), { p: [0, 1.8, -0.15], parent: dg, ol: 0, cast: false });
      const hinge = new THREE.Group(); hinge.position.set(-1.0, 0, 0.05); dg.add(hinge);
      gb(2.0, 3.6, 0.18, M(cols[i]), [1.0, 1.8, 0], hinge);
      const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d');
      cx.fillStyle = '#ffffff'; cx.font = '900 210px Inter, Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 18; cx.strokeStyle = '#111'; cx.strokeText(String(i + 1), 128, 140); cx.fillText(String(i + 1), 128, 140);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      mk(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: tx, transparent: true }), { p: [1.0, 2.35, 0.1], parent: hinge, ol: 0, cast: false });
      mk(G.sph(0.09, 10, 8), M('#f1c40f'), { p: [1.75, 1.7, 0.15], parent: hinge, ol: 0 });
      DM.doorList.push({ hinge, glow });
    } }
  // esfera perfeita
  { const g = deco('sphere'); DM.ball = mk(G.sph(5, 48, 24), new THREE.MeshStandardMaterial({ color: '#f2f6ff', metalness: 1, roughness: 0.04 }), { p: [0, 9, -16], parent: g, ol: 0 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; gb(1, 10, 1, M('#5b2a6e'), [Math.cos(a) * 14, 5, -16 + Math.sin(a) * 8], g, [0, 0, (i % 2 ? 1 : -1) * 0.3]); } }
  // útero / cérebro: casulos pulsantes
  { const g = deco('womb'); DM.pods = []; const pm = new THREE.MeshStandardMaterial({ color: '#3a0d1e', emissive: '#ff2d6b', emissiveIntensity: 0.6, roughness: 0.3 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, rr = 10 + hash(i) * 8; DM.pods.push(mk(G.sph(1.6 + hash(i * 3) * 1.6, 20, 12), pm, { p: [Math.cos(a) * rr, 2 + hash(i * 5) * 8, Math.sin(a) * rr - 6], parent: g, ol: 0 })); }
    mk(new THREE.TorusGeometry(18, 1.8, 10, 48), M('#5a1430'), { p: [0, 0.5, -8], r: [Math.PI / 2, 0, 0], parent: g, ol: 0 }); }
}
const egypt = new THREE.Group(); sets.egypt = egypt; scene.add(egypt);
const EG = {};
{
  mk(G.box(600, 0.1, 600), M('#e9c98a'), { p: [0, -0.05, 0], parent: egypt, ol: 0, cast: false });
  // o Nilo atrás da câmara, com margem verde
  mk(G.box(600, 0.06, 14), M('#3f8fd2'), { p: [0, 0.01, 30], parent: egypt, ol: 0, cast: false });
  mk(G.box(600, 0.07, 3), M('#7fbf4a'), { p: [0, 0.02, 21.5], parent: egypt, ol: 0, cast: false });
  // pirâmides: a grande (em obra, à frente) e duas ao fundo
  const pyr = (x, z, r, c, top = 1) => mk(new THREE.ConeGeometry(r, r * 1.27 * top, 4, 1, false), M(c, { flatShading: true }), { p: [x, r * 1.27 * top / 2, z], r: [0, Math.PI / 4, 0], parent: egypt, ol: 0.05, cast: false });
  pyr(-38, -70, 22, '#e2c27f'); pyr(18, -95, 26, '#d8b673');
  // pirâmide em construção: tronco de pirâmide com degraus
  EG.build = new THREE.Group(); EG.build.position.set(0, 0, -22); egypt.add(EG.build);
  for (let i = 0; i < 6; i++) { const w = 22 - i * 3.2; mk(G.box(w, 1.6, w), M(i % 2 ? '#d9b878' : '#d2b06e', { flatShading: true }), { p: [0, 0.8 + i * 1.6, 0], parent: EG.build, ol: 0.03, cast: false }); }
  // rampa de terra
  mk(G.box(4, 0.4, 20), M('#c79a5c'), { p: [6, 4.2, -2.5], r: [-0.43, 0, 0], parent: egypt, ol: 0.03, cast: false });
  // blocos soltos e trenó
  EG.blocks = [];
  for (const [x, z] of [[-4, -6], [-5.6, -7.2], [4.6, -7], [-3, -9.5], [3.2, -5.4]]) EG.blocks.push(mk(G.box(1.3, 0.9, 1.0), M('#d6b574', { flatShading: true }), { p: [x, 0.45, z], r: [0, hash(x) * 0.6, 0], parent: egypt, ol: 0.02 }));
  EG.sled = new THREE.Group(); egypt.add(EG.sled);
  mk(G.box(1.4, 0.15, 2.2), M('#8b5a2b'), { p: [0, 0.1, 0], parent: EG.sled, ol: 0.015 });
  mk(G.box(1.3, 0.9, 1.0), M('#d6b574', { flatShading: true }), { p: [0, 0.65, 0], parent: EG.sled, ol: 0.02 });
  EG.sled.position.set(1.4, 0, -3);
  // palmeiras
  for (const [x, z] of [[-9, 4], [-11, 9], [9, 6], [12, 12], [-16, 14], [15, 3]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); egypt.add(g);
    mk(G.cyl(0.18, 0.28, 4, 7), M('#8d6e4a'), { p: [0, 2, 0], r: [0, 0, 0.08], parent: g, ol: 0.02 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; mk(G.box(0.25, 0.06, 2.2), M('#3f9d4a'), { p: [Math.cos(a) * 0.9 + 0.15, 3.9, Math.sin(a) * 0.9], r: [0, -a, 0.45], parent: g, ol: 0.01 }); }
  }
  // dunas
  for (let i = 0; i < 16; i++) mk(G.ico(5 + hash(i) * 7, 1), M('#e5c283', { flatShading: true }), { p: [(hash(i * 3.1) - 0.5) * 220, -2.5, -40 - hash(i * 7.3) * 80], s: [1.6, 0.5, 1], parent: egypt, ol: 0, cast: false });
}
const cave = new THREE.Group(); sets.cave = cave; scene.add(cave);
{
  mk(G.cyl(9, 9, 0.1, 24), M('#6b5644'), { p: [0, -0.05, 0], parent: cave, ol: 0, cast: false });
  mk(G.ico(9, 1), new THREE.MeshToonMaterial({ color: '#7a6250', gradientMap: gradMap, flatShading: true, side: THREE.BackSide }), { s: [1, 0.55, 1], parent: cave, ol: 0, cast: false });
  const paint = canvasTex(1024, 512, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(150,40,20,0.85)'; g.strokeStyle = 'rgba(150,40,20,0.85)'; g.lineWidth = 10; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const x = 80 + i * 60, y = 120 + (i % 2) * 40; g.beginPath(); g.ellipse(x, y, 18, 24, 0, 0, 7); g.fill(); for (let f = 0; f < 5; f++) { g.beginPath(); g.moveTo(x - 12 + f * 6, y - 16); g.lineTo(x - 16 + f * 8, y - 46); g.stroke(); } }
    g.fillStyle = 'rgba(40,25,15,0.85)'; g.beginPath(); g.ellipse(700, 260, 150, 90, 0, 0, 7); g.fill();
    g.fillRect(590, 300, 26, 110); g.fillRect(650, 310, 26, 100); g.fillRect(740, 310, 26, 100); g.fillRect(800, 300, 26, 110);
    g.lineWidth = 16; g.beginPath(); g.moveTo(830, 220); g.quadraticCurveTo(900, 260, 880, 380); g.stroke();
    g.lineWidth = 8; g.strokeStyle = 'rgba(240,230,210,0.9)'; g.beginPath(); g.arc(860, 300, 50, 0.2, 1.8); g.stroke();
    g.strokeStyle = 'rgba(40,25,15,0.85)'; for (let i = 0; i < 4; i++) { const x = 380 + i * 70; g.beginPath(); g.moveTo(x, 470); g.lineTo(x, 400); g.lineTo(x - 18, 430); g.moveTo(x, 400); g.lineTo(x + 18, 430); g.moveTo(x, 440); g.lineTo(x - 15, 480); g.moveTo(x, 440); g.lineTo(x + 15, 480); g.stroke(); g.beginPath(); g.arc(x, 388, 12, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x + 18, 430); g.lineTo(x + 60, 380); g.stroke(); }
  });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshBasicMaterial({ map: paint, transparent: true, depthWrite: false }));
  pm.position.set(0, 2.2, -6.6); pm.rotation.x = 0.25; cave.add(pm);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; mk(G.ico(0.4 + hash(i) * 0.5, 0), M('#5d4a3a', { flatShading: true }), { p: [Math.cos(a) * 6.5, 0.2, Math.sin(a) * 6.5], parent: cave, ol: 0.02 }); }
  for (let i = 0; i < 10; i++) mk(new THREE.ConeGeometry(0.25, 1.2 + hash(i), 5), M('#6b5644', { flatShading: true }), { p: [(hash(i * 2.1) - 0.5) * 10, 4.4, (hash(i * 3.7) - 0.5) * 8], r: [Math.PI, 0, 0], parent: cave, ol: 0.015 });
}

// ───────────────────────── METRÓPOLE (vídeo longo): cidade de arranha-céus, estilo PS1 ─────────────────────────
// Avenida principal ao longo de z (x ∈ [-10,10]) e avenida transversal ao longo de x (z ∈ [-10,10]); cruzamento em (0,0).
// Passeios de 6 m; quarteirões de arranha-céus; praça da Liga Dourada com a estátua do Astro no canto nordeste (x 14..40, z -14..-40).
const metropole = new THREE.Group(); sets.metropole = metropole; scene.add(metropole);
const MET = { lit: [], cars: [] };
{
  const P = metropole, rnd = (i) => hash(i * 7.31 + 1.7);
  const pix = (t) => { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // fachadas: 4 colunas × 8 andares de janelas por "ladrilho" (14 m × 28 m)
  const facades = [['#5b6b80', '#1d2b3f', '#9fc3e8'], ['#8d8a84', '#2a2a2e', '#c9d6e0'], ['#b9a57f', '#3a3226', '#d8e4ea'], ['#3d4250', '#151820', '#7fa6c9'], ['#7a8a96', '#202a33', '#b5d4e8']]
    .map(([wall, win, glint], fi) => {
      const draw = (lit) => canvasTex(64, 128, (g, W, H) => {
        g.fillStyle = lit ? '#000' : wall; g.fillRect(0, 0, W, H);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
          const on = rnd(fi * 100 + y * 4 + x) > 0.55;
          g.fillStyle = lit ? (on ? '#ffd88a' : '#000') : (on && rnd(x + y * 9) > 0.5 ? glint : win);
          g.fillRect(x * 16 + 3, y * 16 + 3, 10, 11);
        }
      });
      return { map: pix(draw(false)), em: pix(draw(true)) };
    });
  const tex = (n) => { const t = new THREE.TextureLoader().load(`/assets/textures/retro/${n}.png`); t.colorSpace = THREE.SRGBColorSpace; return pix(t); };
  MET.facade = facades[1];
  // chão: asfalto, passeios, faixas
  const asph = tex('Asphalt031'); asph.repeat.set(120, 120);
  mk(G.box(900, 0.1, 900), new THREE.MeshStandardMaterial({ map: asph, roughness: 1, color: '#9a9aa0' }), { p: [0, -0.05, 0], parent: P, ol: 0, cast: false });
  const side = tex('PavingStones126A'); side.repeat.set(4, 200);
  const sideM = new THREE.MeshStandardMaterial({ map: side, roughness: 1 });
  for (const sx of [-1, 1]) {
    mk(G.box(6, 0.06, 900), sideM, { p: [sx * 13, 0.03, 0], parent: P, ol: 0, cast: false });
    const s2 = sideM.clone(); s2.map = side.clone(); s2.map.needsUpdate = true; s2.map.repeat.set(200, 4);
    mk(G.box(900, 0.06, 6), s2, { p: [0, 0.03, sx * 13], parent: P, ol: 0, cast: false });
  }
  const lineM = M('#e8e4d0');
  for (let z = -440; z < 440; z += 9) if (Math.abs(z) > 16) mk(G.box(0.25, 0.02, 4), lineM, { p: [0, 0.011, z], parent: P, ol: 0, cast: false });
  for (let x = -440; x < 440; x += 9) if (Math.abs(x) > 16) mk(G.box(4, 0.02, 0.25), lineM, { p: [x, 0.011, 0], parent: P, ol: 0, cast: false });
  for (const sd of [-1, 1]) for (let i = -4; i <= 4; i++) {   // passadeiras
    mk(G.box(1.1, 0.02, 3.4), lineM, { p: [i * 2.1, 0.012, sd * 12], parent: P, ol: 0, cast: false });
    mk(G.box(3.4, 0.02, 1.1), lineM, { p: [sd * 12, 0.012, i * 2.1], parent: P, ol: 0, cast: false });
  }
  // postes de luz ao longo dos passeios
  const poleM = M('#3a3d45'), bulbM = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd27a', emissiveIntensity: 0.3 });
  MET.bulbM = bulbM;
  for (let z = -200; z <= 200; z += 24) for (const sx of [-1, 1]) if (Math.abs(z) > 14) {
    mk(G.box(0.22, 7, 0.22), poleM, { p: [sx * 10.6, 3.5, z], parent: P, ol: 0 }); mk(G.box(2.2, 0.2, 0.3), poleM, { p: [sx * 9.6, 7, z], parent: P, ol: 0 });
    mk(G.box(0.8, 0.18, 0.5), bulbM, { p: [sx * 8.8, 6.85, z], parent: P, ol: 0, cast: false });
  }
  // postes nas 4 esquinas do cruzamento + luzes reais (laranja de vapor de sódio) que iluminam a ação
  MET.lamps = [];
  for (const [lx, lz] of [[-10.6, -11.5], [10.6, -11.5], [-10.6, 11.5], [10.6, 11.5], [-10.6, 24], [10.6, 24], [-10.6, -24], [10.6, -24]]) {
    const sx = Math.sign(lx);
    if (Math.abs(lz) < 14) { mk(G.box(0.22, 7, 0.22), poleM, { p: [lx, 3.5, lz], parent: P, ol: 0 }); mk(G.box(2.2, 0.2, 0.3), poleM, { p: [lx - sx * 1, 7, lz], parent: P, ol: 0 });
      mk(G.box(0.8, 0.18, 0.5), bulbM, { p: [lx - sx * 1.8, 6.85, lz], parent: P, ol: 0, cast: false }); }
    const L = new THREE.PointLight('#ffb35c', 0, 22, 1.6); L.position.set(lx - sx * 1.8, 6.5, lz); P.add(L); MET.lamps.push(L);
  }
  // arranha-céus nos quarteirões
  let bi = 0;
  const tower = (x, z, w, d, h, kind) => {
    const f = facades[kind % facades.length], map = f.map.clone(), em = f.em.clone(); map.needsUpdate = em.needsUpdate = true;
    map.repeat.set(Math.max(1, w / 8), Math.max(1, h / 16)); em.repeat.copy(map.repeat);
    const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: '#ffffff', emissiveIntensity: 0.05, roughness: 0.75, metalness: 0.1 });
    MET.lit.push(m);
    mk(G.box(w, h, d), m, { p: [x, h / 2, z], parent: P, ol: 0 });
    if (rnd(bi * 3) > 0.5) mk(G.box(w * 0.6, h * 0.08, d * 0.6), m, { p: [x, h + h * 0.04, z], parent: P, ol: 0 });       // recuo no topo
    if (rnd(bi * 5) > 0.6) mk(G.box(0.3, h * 0.12, 0.3), poleM, { p: [x, h * 1.12, z], parent: P, ol: 0 });               // antena
    bi++;
  };
  for (const qx of [-1, 1]) for (const qz of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    const x = qx * (32 + i * 34), z = qz * (32 + j * 34);
    if (qx === 1 && qz === -1 && i === 0 && j === 0) continue;         // praça da Liga Dourada
    const n = i * 7 + j + (qx + 2) * 100 + (qz + 2) * 1000, near = i + j < 3;
    const h = (near ? 60 : 30) + rnd(n) * (near ? 110 : 90) + (i < 2 && j < 2 ? 40 : 0);
    tower(x, z, 20 + rnd(n + 1) * 8, 20 + rnd(n + 2) * 8, h, Math.floor(rnd(n + 3) * 5));
  }
  // torre icónica com cúpula dourada (o "jornal" da cidade), ao fundo da avenida
  tower(-32, -100, 26, 26, 150, 2);
  mk(G.sph(9, 16, 12), new THREE.MeshStandardMaterial({ color: '#e0b030', metalness: 0.6, roughness: 0.35, emissive: '#6b4700', emissiveIntensity: 0.3 }), { p: [-32, 158, -100], parent: P, ol: 0 });
  // praça da Liga Dourada: pedestal + estátua dourada do Astro (braço erguido) + placa
  const gold = new THREE.MeshStandardMaterial({ color: '#d9a73a', metalness: 0.7, roughness: 0.35, emissive: '#4a3000', emissiveIntensity: 0.25 });
  const plazaT = tex('Tiles139'); plazaT.repeat.set(10, 10);
  mk(G.box(30, 0.12, 30), new THREE.MeshStandardMaterial({ map: plazaT, roughness: 1 }), { p: [30, 0.06, -30], parent: P, ol: 0, cast: false });
  mk(G.box(6, 2.4, 6), M('#8c8780'), { p: [28, 1.2, -28], parent: P, ol: 0 });
  const st = new THREE.Group(); st.position.set(28, 2.4, -28); st.rotation.y = -Math.PI * 0.75; P.add(st); MET.statue = st;
  mk(G.box(1.4, 2.6, 0.8), gold, { p: [0, 3.2, 0], parent: st, ol: 0 }); mk(G.sph(0.55, 10, 8), gold, { p: [0, 4.95, 0], parent: st, ol: 0 });
  for (const sd of [-1, 1]) mk(G.box(0.55, 2.4, 0.6), gold, { p: [sd * 0.4, 1.1, 0], parent: st, ol: 0 });
  mk(G.box(0.4, 2.2, 0.4), gold, { p: [-0.95, 5.0, 0], r: [0, 0, 0.15], parent: st, ol: 0 }); mk(G.box(0.4, 1.8, 0.4), gold, { p: [0.95, 3.4, 0], parent: st, ol: 0 });
  mk(G.box(2.6, 0.2, 1.2), gold, { p: [0, 4.5, -0.5], r: [0.3, 0, 0], parent: st, ol: 0 });   // capa
  const sign = makeSign('PRAÇA DA LIGA DOURADA', 8, 1.2, '#1b2238', '#e0b030'); sign.position.set(16.2, 1.4, -24); sign.rotation.y = Math.PI / 2; P.add(sign);
  // ecrã gigante num prédio (para o telejornal ao vivo)
  const scr = makeSign('AO VIVO · ASTRO', 18, 8, '#0c1a33', '#ffffff'); scr.position.set(-21.6, 30, 32); scr.rotation.y = Math.PI / 2; P.add(scr);
}
const groundY = (set, x, z) => (set === 'street' && Math.abs(z) > 3.0 && Math.abs(z) < 5.2 ? 0.12 : 0);

// ───────────────────────── cenário: cozinha ─────────────────────────
const kitchen = new THREE.Group(); sets.kitchen = kitchen; scene.add(kitchen);
const KT = {};
{
  const tile = canvasTex(256, 256, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#e9f2ef' : '#4fb0a6'; g.fillRect(i * 64, j * 64, 64, 64); } });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(5, 4.5);
  mk(G.box(10, 0.1, 9), new THREE.MeshToonMaterial({ map: tile, gradientMap: gradMap }), { p: [0, -0.05, 0.5], parent: kitchen, ol: 0, cast: false });
  mk(G.box(10, 4.2, 0.2), M('#f3d9a4'), { p: [0, 2.1, -3.6], parent: kitchen, ol: 0, cast: false });
  mk(G.box(0.2, 4.2, 9), M('#efcf94'), { p: [-5, 2.1, 0.5], parent: kitchen, ol: 0, cast: false });
  mk(G.box(0.2, 4.2, 9), M('#efcf94'), { p: [5, 2.1, 0.5], parent: kitchen, ol: 0, cast: false });
  mk(G.box(5.2, 0.95, 0.8), M('#f1ebe0'), { p: [-2.3, 0.475, -3.1], parent: kitchen, ol: 0.025 });
  mk(G.box(5.3, 0.08, 0.86), M('#5b6b80'), { p: [-2.3, 0.99, -3.1], parent: kitchen, ol: 0.02 });
  for (let i = 0; i < 4; i++) mk(G.box(1.2, 0.8, 0.04), M('#f8f4ec'), { p: [-4.25 + i * 1.3, 0.48, -2.69], parent: kitchen, ol: 0.012 });
  mk(G.box(4.6, 0.9, 0.5), M('#f8f4ec'), { p: [-2.3, 2.7, -3.25], parent: kitchen, ol: 0.025 });
  mk(G.box(0.9, 0.04, 0.5), M('#9aa4ae'), { p: [-3.0, 1.04, -3.1], parent: kitchen, ol: 0.01 });
  mk(G.cyl(0.03, 0.03, 0.4), M('#c0c6cc'), { p: [-3.0, 1.2, -3.4], parent: kitchen, ol: 0.01 });
  for (let i = 0; i < 6; i++) mk(G.cyl(0.24, 0.2, 0.05, 16), M(i % 2 ? '#ffffff' : '#d6eaf8'), { p: [-1.8 + (i % 2) * 0.03, 1.06 + i * 0.055, -3.0], parent: kitchen, ol: 0.01 });
  for (let i = 0; i < 3; i++) mk(G.cyl(0.09, 0.07, 0.2, 10), M('#e67e22'), { p: [-1.1 + i * 0.25, 1.12, -3.15], parent: kitchen, ol: 0.01 });
  // geladeira com porta articulada
  for (const k of ['fridge', 'table']) { KT[k] = new THREE.Group(); kitchen.add(KT[k]); }
  mk(G.box(1.1, 2.1, 0.9), M('#dfe7ee'), { p: [2.6, 1.05, -3.0], parent: KT.fridge, ol: 0.03 });
  mk(G.box(0.95, 1.9, 0.05), M('#f6f2e8'), { p: [2.6, 1.05, -2.56], parent: kitchen, ol: 0, cast: false });
  for (let i = 0; i < 3; i++) mk(G.box(0.9, 0.03, 0.6), M('#c8d6e0'), { p: [2.6, 0.5 + i * 0.5, -2.8], parent: kitchen, ol: 0 });
  for (let i = 0; i < 4; i++) mk(G.cyl(0.07, 0.06, 0.14, 10), M(i % 2 ? '#ff7aa8' : '#f9e79f'), { p: [2.3 + i * 0.2, 1.1, -2.75], parent: kitchen, ol: 0.008 });
  KT.door = new THREE.Group(); KT.door.position.set(3.15, 1.05, -2.53); KT.fridge.add(KT.door);
  KT.doorMesh = mk(G.box(1.1, 2.06, 0.1), M('#e8eef3'), { p: [-0.55, 0, 0.05], parent: KT.door, ol: 0.03 });
  mk(G.box(0.06, 0.6, 0.08), M('#9aa4ae'), { p: [-0.98, 0.25, 0.13], parent: KT.door, ol: 0.01 });
  // janela, mesa, relógio
  mk(G.box(0.12, 1.3, 1.6), M('#fbfbf4'), { p: [-4.88, 2.1, -0.5], parent: kitchen, ol: 0.02 });
  mk(G.box(0.14, 1.05, 1.35), M('#9fd8f5', { emissive: '#9fd8f5', emissiveIntensity: 0.5 }), { p: [-4.86, 2.1, -0.5], parent: kitchen, ol: 0 });
  mk(G.cyl(0.9, 0.9, 0.08, 24), M('#c98b55'), { p: [-2.9, 0.8, 1.8], parent: KT.table, ol: 0.025 });
  mk(G.cyl(0.08, 0.12, 0.8, 8), M('#8d5a32'), { p: [-2.9, 0.4, 1.8], parent: KT.table, ol: 0.015 });
  for (let i = 0; i < 3; i++) mk(G.sph(0.11, 10, 8), M(['#e74c3c', '#f1c40f', '#e67e22'][i]), { p: [-3.0 + i * 0.18, 0.93, 1.75], parent: KT.table, ol: 0.01 });
  mk(G.cyl(0.38, 0.38, 0.06, 24), M('#ffffff'), { p: [0.9, 2.85, -3.47], r: [Math.PI / 2, 0, 0], parent: kitchen, ol: 0.02 });
  mk(G.box(0.03, 0.22, 0.02), M('#222'), { p: [0.9, 2.93, -3.42], parent: kitchen, ol: 0 });
  mk(G.box(0.16, 0.03, 0.02), M('#222'), { p: [0.97, 2.85, -3.42], parent: kitchen, ol: 0 });
}

// ───────────────────────── cenário: quarto ─────────────────────────
const bedroom = new THREE.Group(); sets.bedroom = bedroom; scene.add(bedroom);
const BR = {};
{
  const wood = canvasTex(256, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c99566' : '#bd895a'; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, i * 32, 256, 2); } });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(3, 3);
  mk(G.box(8, 0.1, 9), new THREE.MeshToonMaterial({ map: wood, gradientMap: gradMap }), { p: [0, -0.05, 0.5], parent: bedroom, ol: 0, cast: false });
  mk(G.box(8, 4, 0.2), M('#7da7d9'), { p: [0, 2, -3.6], parent: bedroom, ol: 0, cast: false });
  mk(G.box(0.2, 4, 9), M('#6f9bd0'), { p: [-3.9, 2, 0.5], parent: bedroom, ol: 0, cast: false });
  mk(G.box(0.2, 4, 9), M('#6f9bd0'), { p: [3.9, 2, 0.5], parent: bedroom, ol: 0, cast: false });
  for (const k of ['bed', 'alarm', 'desk', 'lamp']) { BR[k] = new THREE.Group(); bedroom.add(BR[k]); }
  mk(G.box(1.7, 0.38, 2.75), M('#8d5a32'), { p: [-2, 0.24, -2.0], parent: BR.bed, ol: 0.025 });
  mk(G.box(1.55, 0.2, 2.6), M('#f6f6f6'), { p: [-2, 0.52, -2.0], parent: BR.bed, ol: 0.02 });
  mk(G.box(1.62, 0.1, 1.6), M('#e67e22'), { p: [-2, 0.64, -1.35], parent: BR.bed, ol: 0.02 });
  mk(G.box(0.9, 0.18, 0.45), M('#ffffff'), { p: [-2, 0.7, -3.05], parent: BR.bed, ol: 0.015 });
  mk(G.box(1.75, 1.15, 0.12), M('#8d5a32'), { p: [-2, 0.75, -3.4], parent: BR.bed, ol: 0.025 });
  mk(G.box(0.6, 0.6, 0.5), M('#a8744a'), { p: [-0.75, 0.3, -3.1], parent: bedroom, ol: 0.02 });
  BR.digital = canvasTex(256, 128, () => {});
  BR.digitalMesh = mk(G.box(0.4, 0.2, 0.15), new THREE.MeshBasicMaterial({ map: BR.digital }), { p: [-0.75, 0.71, -3.0], parent: BR.alarm, ol: 0.01 });
  // relógio de parede
  BR.clock = new THREE.Group(); BR.clock.position.set(1, 2.4, -3.47); bedroom.add(BR.clock);
  mk(G.cyl(0.48, 0.48, 0.07, 32), M('#fdfdf6'), { r: [Math.PI / 2, 0, 0], parent: BR.clock, ol: 0.035 });
  for (let i = 0; i < 12; i++) mk(G.box(0.03, 0.08, 0.02), M('#333'), { p: [Math.sin(i * Math.PI / 6) * 0.39, Math.cos(i * Math.PI / 6) * 0.39, 0.045], r: [0, 0, -i * Math.PI / 6], parent: BR.clock, ol: 0 });
  BR.hourHand = new THREE.Group(); BR.minHand = new THREE.Group(); BR.hourHand.position.z = BR.minHand.position.z = 0.06;
  mk(G.box(0.045, 0.24, 0.02), M('#222'), { p: [0, 0.11, 0], parent: BR.hourHand, ol: 0 });
  mk(G.box(0.03, 0.36, 0.02), M('#c0392b'), { p: [0, 0.17, 0.01], parent: BR.minHand, ol: 0 });
  BR.clock.add(BR.hourHand, BR.minHand);
  // janela
  mk(G.box(1.5, 1.3, 0.1), M('#fbfbf4'), { p: [2.3, 2.1, -3.47], parent: bedroom, ol: 0.02 });
  BR.glass = new THREE.MeshBasicMaterial({ color: '#16264f' });
  mk(G.box(1.3, 1.1, 0.12), BR.glass, { p: [2.3, 2.1, -3.47], parent: bedroom, ol: 0 });
  BR.moon = mk(G.cyl(0.15, 0.15, 0.02, 20), new THREE.MeshBasicMaterial({ color: '#fff7d1' }), { p: [2.6, 2.35, -3.39], r: [Math.PI / 2, 0, 0], parent: bedroom, ol: 0 });
  mk(G.box(0.07, 1.1, 0.14), M('#fbfbf4'), { p: [2.3, 2.1, -3.45], parent: bedroom, ol: 0 });
  // mesa, pôster, tapete
  mk(G.box(1.5, 0.08, 0.7), M('#d4a373'), { p: [2.4, 0.8, -3.0], parent: BR.desk, ol: 0.02 });
  for (const lx of [1.75, 3.05]) mk(G.box(0.08, 0.8, 0.6), M('#b5835a'), { p: [lx, 0.4, -3.0], parent: BR.desk, ol: 0.015 });
  mk(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#ffe9a8'), { p: [3.0, 1.3, -3.1], parent: BR.lamp, ol: 0.012 });
  mk(G.cyl(0.06, 0.12, 0.45, 8), M('#2d6ff0'), { p: [3.0, 1.05, -3.1], parent: BR.lamp, ol: 0.012 });
  const poster = canvasTex(256, 360, (g, W, H) => { g.fillStyle = '#2d6ff0'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd23f'; g.font = '900 90px Inter'; g.textAlign = 'center'; g.fillText('GOL!', W / 2, 140); g.beginPath(); g.arc(W / 2, 250, 60, 0, 7); g.fillStyle = '#fff'; g.fill(); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.25), new THREE.MeshToonMaterial({ map: poster, gradientMap: gradMap }));
  p.position.set(-3.78, 2.2, 0.4); p.rotation.y = Math.PI / 2; bedroom.add(p);
  mk(G.cyl(1.2, 1.2, 0.02, 32), M('#e84a5f'), { p: [0.4, 0.01, 0.2], parent: bedroom, ol: 0, cast: false });
}

// ───────────────────────── cenário: sala de aula ─────────────────────────
const classroom = new THREE.Group(); sets.classroom = classroom; scene.add(classroom);
const CL = {};
{
  mk(G.box(14, 0.1, 13), M('#cfc6b6'), { p: [0, -0.05, 0], parent: classroom, ol: 0, cast: false });
  mk(G.box(14, 4.4, 0.2), M('#ebe1c6'), { p: [0, 2.2, -5.1], parent: classroom, ol: 0, cast: false });
  mk(G.box(0.2, 4.4, 13), M('#e3d7b8'), { p: [-6.1, 2.2, 0], parent: classroom, ol: 0, cast: false });
  mk(G.box(0.2, 4.4, 13), M('#e3d7b8'), { p: [6.1, 2.2, 0], parent: classroom, ol: 0, cast: false });
  for (const wz of [-2.5, 1.5]) {
    mk(G.box(0.12, 1.6, 2.2), M('#fbfbf4'), { p: [-6.0, 2.3, wz], parent: classroom, ol: 0.02 });
    mk(G.box(0.14, 1.35, 1.95), M('#9fd8f5', { emissive: '#9fd8f5', emissiveIntensity: 0.5 }), { p: [-5.98, 2.3, wz], parent: classroom, ol: 0 });
  }
  CL.board = canvasTex(1024, 340, () => {});
  mk(G.box(6.4, 2.3, 0.12), M('#6b4a2e'), { p: [0, 2.3, -4.97], parent: classroom, ol: 0.03 });
  CL.boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 2.05), new THREE.MeshToonMaterial({ map: CL.board, gradientMap: gradMap }));
  CL.boardMesh.position.set(0, 2.3, -4.9); classroom.add(CL.boardMesh);
  mk(G.box(1.8, 0.9, 0.8), M('#a0703f'), { p: [2.8, 0.45, -3.9], parent: classroom, ol: 0.025 });
  mk(G.sph(0.14, 10, 8), M('#e74c3c'), { p: [3.2, 1.03, -3.9], parent: classroom, ol: 0.012 });
  const desk = (x, z) => {
    mk(G.box(1.15, 0.06, 0.7), M('#d4a373'), { p: [x, 0.78, z - 0.72], parent: classroom, ol: 0.018 });
    for (const [dx, dz] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) mk(G.box(0.05, 0.76, 0.05), M('#7f8c8d'), { p: [x + dx, 0.38, z - 0.72 + dz], parent: classroom, ol: 0 });
    mk(G.box(0.62, 0.06, 0.6), M('#2980b9'), { p: [x, 0.44, z + 0.05], parent: classroom, ol: 0.015 });
    mk(G.box(0.62, 0.6, 0.06), M('#2980b9'), { p: [x, 0.78, z + 0.37], parent: classroom, ol: 0.015 });
    for (const [dx, dz] of [[-0.26, -0.2], [0.26, -0.2], [-0.26, 0.3], [0.26, 0.3]]) mk(G.box(0.04, 0.44, 0.04), M('#7f8c8d'), { p: [x + dx, 0.22, z + dz], parent: classroom, ol: 0 });
  };
  for (const [x, z] of [[0, 1.5], [-2.5, -0.8], [2.5, -0.8], [-2.5, 1.5], [2.5, 1.5], [-2.5, 3.8], [0, 3.8], [2.5, 3.8]]) desk(x, z);
  CL.paper = new THREE.Group(); classroom.add(CL.paper);
  const paperTex = canvasTex(128, 170, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#c0392b'; g.font = '900 22px Inter'; g.fillText('PROVA', 10, 28); g.fillStyle = '#9aa'; for (let y = 50; y < H; y += 16) g.fillRect(10, y, W - 20, 3); });
  mk(G.box(0.34, 0.01, 0.46), new THREE.MeshToonMaterial({ map: paperTex, gradientMap: gradMap }), { parent: CL.paper, ol: 0.008 });
}
function drawBoard(text) {
  const { g, c } = CL.board.userData;
  g.fillStyle = '#2f5d46'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 30; i++) g.fillRect(hash(i) * 1000, hash(i + 9) * 330, 120, 4);
  g.fillStyle = '#f6f6ee'; g.font = '800 78px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const txt = text || '2 + 2 = 4';
  let fs = 78; g.font = `800 ${fs}px Inter`;
  while (g.measureText(txt).width > c.width * 0.9 && fs > 30) { fs -= 4; g.font = `800 ${fs}px Inter`; }
  g.fillText(txt, c.width / 2, c.height / 2 - 20);
  g.font = '600 40px Inter'; const sub = !text ? 'x² + y² = r²' : text === 'PROVA SURPRESA' ? '(boa sorte)' : '';
  if (sub) g.fillText(sub, c.width / 2, c.height / 2 + 80);
  CL.board.needsUpdate = true;
}

// ───────────────────────── ouro ─────────────────────────
const GOLD = new THREE.MeshPhongMaterial({ color: '#f2bd2c', specular: '#fff3b0', shininess: 90, emissive: '#6b4700', emissiveIntensity: 0.55 });
const goldables = {};
function regGold(name, ...objs) {
  goldables[name] = objs;
  for (const obj of objs) obj.traverse((o) => { if (o.isMesh && o.material !== OUTLINE && o.material !== GOLD) o.userData.mat0 = o.material; });
}
function setGold(name, on) {
  for (const obj of goldables[name] || []) obj.traverse((o) => { if (o.userData.mat0) o.material = on ? GOLD : o.userData.mat0; });
}

// ───────────────────────── personagens ─────────────────────────
const CHARS = {
  zinho: { body: 'r6', skin: '#5b3a26', shirt: '#2d6ff0', jacket: '#18181c', pants: '#2c3550', shoes: '#f4f4f4', hair: 'short', hairColor: '#121212' },
  mae:   { skin: '#4a2e1f', shirt: '#f2b632', dress: '#f2b632', pants: '#4a2e1f', shoes: '#8a3b2a', hair: 'wrap', hairColor: '#d9542a', earrings: true },
  beto:  { body: 'r6', skin: '#c08a5c', shirt: '#7b4bc4', pants: '#3a3a40', shoes: '#e74c3c', hair: 'messy', hairColor: '#3b2414', glasses: '#222' },
  lia:   { skin: '#f1c9a5', shirt: '#ff7aa8', pants: '#2f4f8f', shoes: '#ffffff', hair: 'ponytail', hairColor: '#5a3420' },
  juca:  { skin: '#d8a47f', shirt: '#ece4cf', vest: '#4d6b4a', pants: '#6b5444', shoes: '#3b2a1e', hair: 'old', hairColor: '#f2f2f2', hat: '#6c6c6c', mustache: true, cane: true, hunch: 0.14, scale: 0.94 },
  prof:  { skin: '#8d5a3c', shirt: '#2aa198', dress: '#2aa198', pants: '#8d5a3c', shoes: '#34495e', hair: 'bob', hairColor: '#2b1a10', glasses: '#d23c3c' },
  // NPCs do bairro (corpo R15 + roupas próprias)
  rosa:  { skin: '#c68e62', shirt: '#ffffff', dress: '#f6d6a8', pants: '#c68e62', shoes: '#8a5a3a', hair: 'bob', hairColor: '#2b1a10', hat: '#ffffff', earrings: true },
  tonho: { skin: '#8d5a3c', shirt: '#c0392b', pants: '#3a3a40', shoes: '#2b2b2b', hair: 'old', hairColor: '#cfcfcf', hat: '#1f4e79', mustache: true, scale: 1.04 },
  dudu:  { body: 'r6', skin: '#f1c9a5', shirt: '#f39c12', pants: '#2c3e50', shoes: '#27ae60', hair: 'messy', hairColor: '#8a5a2b', scale: 0.95 },
  // o menino rico do bairro (formato Pobre vs Rico): casaco dourado, óculos escuros, corrente de ouro
  enzo:  { body: 'r6', skin: '#f1c9a5', shirt: '#ffffff', jacket: '#d4a017', pants: '#1c1c22', shoes: '#ffffff', hair: 'short', hairColor: '#e0b44a', shades: true, chain: true },
  kaka:  { skin: '#7a4e33', shirt: PS1 ? '#f2f2f2' : '#9b59b6', pants: '#34495e', shoes: '#ffffff', hair: 'afro', hairColor: '#1a1410', scale: 0.95 },
  // narradores fantasma ("nesse bairro todo mundo tem um narrador"): translúcidos, flutuam atrás da pessoa
  vozlia:  { skin: '#f1c9a5', shirt: '#ffffff', jacket: '#6a3d9a', pants: '#2b2b3a', shoes: '#1a1a1a', hair: 'bob', hairColor: '#3a2a20', ghost: '#b07cff', float: true },
  vozjuca: { skin: '#d8a47f', shirt: '#ffffff', jacket: '#3a3a40', pants: '#2b2b3a', shoes: '#1a1a1a', hair: 'old', hairColor: '#f2f2f2', mustache: true, ghost: '#5aa8ff', float: true },
  vozcao:  { skin: '#c08a5c', shirt: '#ffffff', jacket: '#7a1f2b', pants: '#2b2b3a', shoes: '#1a1a1a', hair: 'short', hairColor: '#3b2414', glasses: '#222', ghost: '#ff9a3c', float: true, scale: 0.8 },
  vozzinho: { skin: '#17161d', shirt: '#17161d', pants: '#17161d', shoes: '#17161d', hair: 'none', hairColor: '#000', monster: true, longArms: 1.2, scale: 1.15, ghost: '#9b4dff', ghostOpacity: 0.62, float: true },
  // criatura de terror (a coisa atrás da porta proibida): corpo R15 todo preto, braços compridos, olhos e sorriso brancos
  // vídeo longo "Sorte infinita" (outro canal): mascote simples branca + Liga Dourada
  voce:  { noBlush: true, skin: PS1 ? '#c68e62' : '#ffffff', shirt: '#9aa3ad', pants: '#3a3f4b', shoes: '#f4f4f4', hair: 'none', hairColor: '#000' },
  astro: { cape: '#d9a020', halo: '#ffd86a', skin: '#e8b98f', shirt: '#f4f1e8', jacket: '#f4f1e8', pants: '#f4f1e8', shoes: '#e0b030', hair: 'short', hairColor: '#e8c860', scale: 1.08 },
  cifra: { skin: '#d8a47f', shirt: PS1 ? '#f2f2f2' : '#4a6fa5', jacket: '#f2f2f2', pants: '#3a3a40', shoes: '#2b2b2b', hair: 'old', hairColor: '#cfcfcf', glasses: '#222' },
  tempestade: { cape: '#1f3a8a', skin: '#8d5a3c', shirt: '#2b2f45', jacket: '#3d4a8a', pants: '#2b2f45', shoes: '#b87333', hair: 'bob', hairColor: '#e8e8f0' },
  vocesoldado: { skin: '#c68e62', shirt: '#2d4f8a', pants: '#1f2a3d', shoes: '#111', hair: 'short', hairColor: '#111' },
  general: { skin: '#d8a47f', shirt: '#3a3f4b', pants: '#3a3f4b', shoes: '#111', hair: 'old', hairColor: '#ccc' },
  soldado1: { skin: '#c08a5c', shirt: '#4a5a3a', pants: '#4a5a3a', shoes: '#111', hair: 'short', hairColor: '#111' },
  soldado2: { skin: '#8d5a3c', shirt: '#4a5a3a', pants: '#4a5a3a', shoes: '#111', hair: 'short', hairColor: '#111' },
  soldado3: { skin: '#e8b98f', shirt: '#4a5a3a', pants: '#4a5a3a', shoes: '#111', hair: 'short', hairColor: '#111' },
  ninja1: { skin: '#c68e62', shirt: '#111', pants: '#111', shoes: '#111', hair: 'none', hairColor: '#000' },
  ninja2: { skin: '#c68e62', shirt: '#111', pants: '#111', shoes: '#111', hair: 'none', hairColor: '#000' },
  ninja3: { skin: '#c68e62', shirt: '#111', pants: '#111', shoes: '#111', hair: 'none', hairColor: '#000' },
  ninja4: { skin: '#c68e62', shirt: '#111', pants: '#111', shoes: '#111', hair: 'none', hairColor: '#000' },
  ninja5: { skin: '#c68e62', shirt: '#111', pants: '#111', shoes: '#111', hair: 'none', hairColor: '#000' },
  ninja6: { skin: '#c68e62', shirt: '#111', pants: '#111', shoes: '#111', hair: 'none', hairColor: '#000' },
  guarda: { skin: '#c08a5c', shirt: '#3a3f4b', jacket: '#2b2f38', pants: '#2b2f38', shoes: '#111111', hair: 'short', hairColor: '#1a1a1a', hat: '#2b2f38' },
  sorriso: { skin: '#17161d', shirt: '#17161d', pants: '#17161d', shoes: '#17161d', hair: 'none', hairColor: '#000', monster: true, longArms: 1.35, scale: 1.45 },
  kid1:  { skin: '#a8704a', shirt: '#f39c12', pants: '#34495e', shoes: '#ecf0f1', hair: 'afro', hairColor: '#1a1a1a', scale: 0.92 },
  kid2:  { skin: '#e8b98f', shirt: '#27ae60', pants: '#2c3e50', shoes: '#ecf0f1', hair: 'ponytail', hairColor: '#e0b44a', scale: 0.92 },
  // tribo de neandertais (Short da caçada)
  ugo:   { skin: '#b9825a', shirt: '#9a6a3a', tunic: '#9a6a3a', pants: '#b9825a', shoes: '#6d4c41', hair: 'cave', hairColor: '#3b2414', beard: '#3b2414', unibrow: true, scale: 1.08 },
  kika:  { skin: '#c68e62', shirt: '#b5793f', tunic: '#b5793f', pants: '#c68e62', shoes: '#6d4c41', hair: 'cavebun', hairColor: '#4a2c1a', scale: 0.98 },
  neo:   { skin: '#a8714c', shirt: '#7f5a36', tunic: '#7f5a36', pants: '#a8714c', shoes: '#5d4037', hair: 'cave', hairColor: '#24160d', beard: '#24160d', unibrow: true, scale: 0.94 },
  // Egito Antigo (Short do Egito)
  nefer: { skin: '#8d5a3c', shirt: '#f4efe2', tunic: '#f4efe2', pants: '#8d5a3c', shoes: '#c49a6c', hair: 'short', hairColor: '#141414', linen: true, scale: 1.0 },
  kha:   { skin: '#7a4a30', shirt: '#f4efe2', tunic: '#f4efe2', pants: '#7a4a30', shoes: '#f4c430', hair: 'nemes', hairColor: '#2a5db0', linen: true, scale: 1.05 },
};
const HEAD_R = 0.46;
function onHead(head, obj, dir, r = HEAD_R) {
  const v = V(...dir).normalize();
  obj.position.copy(v.multiplyScalar(r));
  obj.lookAt(obj.position.clone().multiplyScalar(2));
  head.add(obj);
  return obj;
}
function makeChar(name, cfg, seed) {
  const RB = R15G && cfg.body !== 'r6' ? R15G : null;   // misto: alguns bonecos R6 (Noob), outros R15
  const root = new THREE.Group(); root.name = name;
  const body = new THREE.Group(); root.add(body); body.scale.setScalar(cfg.scale || 1);
  const hipY = RB ? RB.hipY : BLOCKY ? R6.hipY : 0.5;
  const hips = new THREE.Group(); hips.position.y = hipY; body.add(hips);
  const legs = [-1, 1].map((sd) => {
    const p = new THREE.Group(); p.position.set(sd * 0.13, 0.02, 0); hips.add(p);
    if (RB) {
      p.position.set(sd * RB.legX, 0, 0);
      const [up, lo, ft] = RB['leg' + sd], pm = M(cfg.dress && !cfg.pantsUnder ? cfg.skin : cfg.pants);
      mk(up, pm, { parent: p, ol: 0 }); mk(lo, cfg.tunic || cfg.dress ? M(cfg.skin) : pm, { parent: p, ol: 0 }); mk(ft, M(cfg.shoes), { parent: p, ol: 0 });
      return p;
    }
    if (BLOCKY) {
      mk(G.rbox(0.245, R6.legH, 0.25, 0.025), M(cfg.pants), { p: [0, 0.02 - R6.legH / 2, 0], parent: p });
      mk(G.rbox(0.255, 0.1, 0.29, 0.035), M(cfg.shoes), { p: [0, -R6.hipY + 0.07, 0.02], parent: p });
      return p;
    }
    mk(G.cyl(0.095, 0.085, 0.42, 10), M(cfg.pants), { p: [0, -0.21, 0], parent: p, ol: 0.02 });
    const shoe = G.sph(1, 12, 8); shoe.scale(0.11, 0.08, 0.17);
    mk(shoe, M(cfg.shoes), { p: [0, -0.44, 0.04], parent: p, ol: 0.02 });
    return p;
  });
  const torso = new THREE.Group(); hips.add(torso);
  if (RB) {
    const top = cfg.jacket || cfg.dress || cfg.tunic || cfg.shirt;
    mk(RB.torso[0], M(top, cfg.jacket ? { roughness: 0.45, metalness: 0.04 } : {}), { parent: torso, ol: 0 });
    mk(RB.torso[1], M(cfg.dress || cfg.tunic || cfg.pants), { parent: torso, ol: 0 });
    if (cfg.jacket) { // camisa por baixo do casaco aberto + fecho
      mk(G.rbox(0.21, 0.44, 0.06, 0.02), M(cfg.shirt), { p: [0, 0.33, 0.135], parent: torso, ol: 0 });
      for (const sd of [-1, 1]) mk(G.rbox(0.05, 0.36, 0.05, 0.015), M(cfg.jacket, { roughness: 0.45, metalness: 0.04 }), { p: [sd * 0.095, 0.36, 0.15], r: [0, 0, sd * 0.12], parent: torso, ol: 0 });
    }
    if (cfg.vest) for (const sd of [-1, 1]) mk(G.rbox(0.17, 0.46, 0.07, 0.02), M(cfg.vest), { p: [sd * 0.16, 0.32, 0.13], parent: torso, ol: 0 });
    if (cfg.dress || cfg.tunic) { const sk = new THREE.CylinderGeometry(0.27, 0.34, 0.4, 20); sk.scale(1, 1, 0.72); mk(sk, M(cfg.dress || cfg.tunic), { p: [0, -0.08, 0.0], parent: torso, ol: 0 }); }
  } else if (BLOCKY) {
    const jm = cfg.jacket ? M(cfg.jacket, { roughness: 0.28, metalness: 0.15 }) : null;
    mk(G.rbox(0.5, 0.54, 0.26, 0.03), M(cfg.dress || cfg.tunic || cfg.shirt), { p: [0, 0.36, 0], parent: torso });
    mk(G.rbox(0.51, 0.07, 0.27, 0.02), M('#15171c'), { p: [0, 0.12, 0], parent: torso });
    mk(G.rbox(0.08, 0.06, 0.28, 0.01), M('#d9a520'), { p: [0, 0.12, 0.003], parent: torso });
    if (jm) {
      mk(G.rbox(0.53, 0.5, 0.16, 0.03), jm, { p: [0, 0.39, -0.07], parent: torso });
      for (const sd of [-1, 1]) { mk(G.rbox(0.17, 0.5, 0.3, 0.03), jm, { p: [sd * 0.185, 0.39, 0], parent: torso }); mk(G.rbox(0.07, 0.3, 0.03, 0.01), jm, { p: [sd * 0.09, 0.47, 0.138], r: [0, 0, sd * 0.22], parent: torso }); }
    }
    if (cfg.vest) for (const sd of [-1, 1]) mk(G.rbox(0.19, 0.5, 0.29, 0.03), M(cfg.vest), { p: [sd * 0.17, 0.38, 0], parent: torso });
    if (cfg.dress) mk(G.rbox(0.58, 0.34, 0.34, 0.04), M(cfg.dress), { p: [0, 0.02, 0], parent: torso });
  } else if (cfg.jacket) {
    mk(G.cap(0.27, 0.26), new THREE.MeshPhongMaterial({ color: cfg.jacket, shininess: 70, specular: '#555a66' }), { p: [0, 0.38, 0], parent: torso, ol: 0.025 });
    mk(new THREE.CylinderGeometry(0.274, 0.274, 0.42, 18, 1, true, -0.42, 0.84), M(cfg.shirt, { side: THREE.DoubleSide }), { p: [0, 0.4, 0], parent: torso, ol: 0 });
    mk(new THREE.TorusGeometry(0.17, 0.05, 6, 16), new THREE.MeshPhongMaterial({ color: cfg.jacket, shininess: 70 }), { p: [0, 0.68, 0], r: [Math.PI / 2, 0, 0], parent: torso, ol: 0.012 });
    for (const sx of [-0.1, 0.1]) mk(G.box(0.025, 0.4, 0.02), M('#9aa0a8'), { p: [sx * 1.15, 0.4, 0.262], parent: torso, ol: 0 });
  } else {
    mk(G.cap(0.27, 0.26), M(cfg.shirt), { p: [0, 0.38, 0], parent: torso, ol: 0.025 });
  }
  if (cfg.vest && !BLOCKY) mk(new THREE.CylinderGeometry(0.278, 0.29, 0.42, 18, 1, true, 0.5, 2 * Math.PI - 1.0), M(cfg.vest, { side: THREE.DoubleSide }), { p: [0, 0.38, 0], parent: torso, ol: 0 });
  if (cfg.dress && !BLOCKY) mk(G.cyl(0.27, 0.42, 0.5, 16), M(cfg.dress), { p: [0, 0.02, 0], parent: torso, ol: 0.025 });
  if (cfg.tunic && !BLOCKY) {
    // túnica de pele com manchas
    const fur = canvasTex(256, 256, (g) => { g.fillStyle = cfg.tunic; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(60,35,15,0.55)'; if (cfg.linen) { g.fillStyle = '#d9c9a0'; g.fillRect(0, 196, 256, 22); return; } for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(hash(i + seed) * 256, hash(i * 3 + seed) * 256, 10 + hash(i) * 10, 7 + hash(i + 2) * 6, hash(i) * 3, 0, 7); g.fill(); } });
    const fm = new THREE.MeshToonMaterial({ map: fur, gradientMap: gradMap });
    mk(G.cyl(0.29, 0.36, 0.5, 9), fm, { p: [0, 0.12, 0], parent: torso, ol: 0.022 });
    mk(G.box(0.12, 0.62, 0.08), fm, { p: [0.12, 0.5, 0.22], r: [0, 0, -0.6], parent: torso, ol: 0.012 });
  }
  const sleeve = cfg.jacket ? new THREE.MeshPhongMaterial({ color: cfg.jacket, shininess: 70, specular: '#555a66' }) : M(cfg.vest ? cfg.shirt : cfg.shirt);
  const arms = [-1, 1].map((sd) => {
    const p = new THREE.Group(); p.position.set(sd * 0.3, 0.6, 0); torso.add(p);
    if (RB) {
      p.position.set(sd * RB.armX, RB.armY, 0);
      const [up, lo, hd] = RB['arm' + sd], sm = cfg.jacket ? M(cfg.jacket, { roughness: 0.45, metalness: 0.04 }) : M(cfg.dress || cfg.tunic || cfg.shirt);
      const EY = -0.343, elbow = new THREE.Group(); elbow.position.set(sd * 0.03, EY, 0); p.add(elbow);
      mk(up, sm, { parent: p, ol: 0 });
      const lm = mk(lo, cfg.jacket ? sm : M(cfg.skin), { parent: elbow, ol: 0 }), hm2 = mk(hd, M(cfg.skin), { parent: elbow, ol: 0 });
      lm.position.set(-sd * 0.03, -EY, 0); hm2.position.set(-sd * 0.03, -EY, 0);
      if (cfg.longArms) { p.scale.y = cfg.longArms; }
      const hand = new THREE.Group(); hand.position.set(sd * 0.033, -0.6 - EY, 0); elbow.add(hand);
      return { pivot: p, hand, elbow };
    }
    if (BLOCKY) {
      // braços grandes e quadrados, do tamanho do tronco
      p.position.set(sd * 0.385, 0.6, 0);
      const smR6 = cfg.jacket ? M(cfg.jacket, { roughness: 0.28, metalness: 0.15 }) : sleeve;
      mk(G.rbox(0.25, 0.33, 0.26, 0.03), smR6, { p: [0, -0.11, 0], parent: p });
      const elbow = new THREE.Group(); elbow.position.y = -0.27; p.add(elbow);
      mk(G.rbox(0.245, 0.17, 0.255, 0.03), smR6, { p: [0, -0.05, 0], parent: elbow });
      mk(G.rbox(0.235, 0.17, 0.245, 0.04), M(cfg.skin), { p: [0, -0.17, 0], parent: elbow });
      const hand = new THREE.Group(); hand.position.y = -0.19; elbow.add(hand);
      return { pivot: p, hand, elbow };
    }
    mk(G.cyl(0.072, 0.066, 0.4, 10), sleeve, { p: [0, -0.2, 0], parent: p, ol: 0.02 });
    const hand = new THREE.Group(); hand.position.y = -0.43; p.add(hand);
    mk(G.sph(0.085, 12, 10), M(cfg.skin), { parent: hand, ol: 0.018 });
    return { pivot: p, hand };
  });
  // cabeça
  const head = new THREE.Group(); head.position.set(0, RB ? RB.headY : BLOCKY ? R6.headY : 1.05, 0); torso.add(head);
  if (BLOCKY) head.scale.setScalar(RB ? RB.headS : R6.head);
  if (RB) mk(RB.head, M(cfg.skin), { parent: head, ol: 0 });
  else if (BLOCKY) { mk(new RoundedBoxGeometry(0.86, 0.8, 0.77, 6, 0.2), M(cfg.skin), { parent: head }); mk(G.rbox(0.2, 0.1, 0.2, 0.02), M(cfg.skin), { p: [0, -0.43, 0], parent: head }); }
  else {
  mk(G.sph(HEAD_R, 28, 20), M(cfg.skin), { parent: head, ol: 0.028 });
  for (const sd of [-1, 1]) mk(G.sph(0.085, 10, 8), M(cfg.skin), { p: [sd * 0.45, -0.02, 0], s: [0.6, 1, 1], parent: head, ol: 0.015 });
  }
  const face = {};
  const eyeGeo = G.sph(1, 14, 10), hlGeo = G.sph(1, 8, 6);
  for (const [k, sd] of [['L', -1], ['R', 1]]) {
    const piv = onHead(head, new THREE.Group(), [sd * 0.33, 0.1, 0.94], HEAD_R - 0.01);
    const eye = new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ color: '#141418' })); eye.scale.set(0.072, 0.1, 0.04);
    const hl = new THREE.Mesh(hlGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.scale.set(0.022, 0.026, 0.01); hl.position.set(-0.022, 0.035, 0.035);
    piv.add(eye); piv.add(hl);
    face['eye' + k] = eye; face['hl' + k] = hl;
    const bp = onHead(head, new THREE.Group(), [sd * 0.34, 0.37, 0.87], HEAD_R + 0.005);
    const brow = new THREE.Mesh(G.box(0.15, 0.032, 0.03), new THREE.MeshBasicMaterial({ color: cfg.hair === 'old' ? '#dddddd' : '#1a1410' }));
    bp.add(brow); face['brow' + k] = brow; face['bp' + k] = bp;
  }
  const mp = onHead(head, new THREE.Group(), [0, -0.33, 0.94], HEAD_R - 0.005);
  const lineMat = new THREE.MeshBasicMaterial({ color: '#1b1214' });
  face.smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.017, 6, 18, Math.PI), lineMat); face.smile.rotation.z = Math.PI; face.smile.position.y = 0.05;
  face.frown = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.017, 6, 18, Math.PI), lineMat); face.frown.position.y = -0.04;
  face.line = new THREE.Mesh(G.box(0.14, 0.026, 0.02), lineMat);
  face.open = new THREE.Group();
  const om = new THREE.Mesh(G.sph(1, 16, 10), new THREE.MeshBasicMaterial({ color: '#3a0d12' })); om.scale.set(0.1, 0.1, 0.03); face.open.add(om);
  const tongue = new THREE.Mesh(G.sph(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#e0626e' })); tongue.scale.set(0.06, 0.035, 0.02); tongue.position.set(0, -0.05, 0.012); face.open.add(tongue);
  face.openInner = om; face.tongue = tongue;
  mp.add(face.smile, face.frown, face.line, face.open);
  face.tear = onHead(head, new THREE.Group(), [0.36, -0.08, 0.93], HEAD_R + 0.015);
  { const tm = new THREE.Mesh(G.sph(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#8fd3ff' })); tm.scale.set(0.03, 0.05, 0.02); face.tear.add(tm); }
  face.sweat = onHead(head, new THREE.Group(), [0.72, 0.42, 0.55], HEAD_R + 0.02);
  const sw = new THREE.Mesh(G.sph(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#8fd3ff' })); sw.scale.set(0.045, 0.07, 0.03); face.sweat.add(sw);
  if (cfg.beard) { const bg = G.ico(0.3, 1); bg.scale(1.05, 0.75, 0.55); mk(bg, M(cfg.beard, { flatShading: true }), { p: [0, -0.3, 0.2], parent: head, ol: 0.018 }); }
  if (cfg.unibrow) { face.browL.scale.x = 1.5; face.browR.scale.x = 1.5; face.browL.scale.y = face.browR.scale.y = 1.6; }
  // rubor nas bochechas (só nos planos com estilo 2)
  if (cfg.monster) {   // criatura: olhos brancos enormes e sorriso branco largo
    for (const k of ['L', 'R']) { face['eye' + k].material = new THREE.MeshBasicMaterial({ color: '#ffffff' }); face['eye' + k].parent.scale.set(1.25, 2.0, 1.2); face['eye' + k].rotation.z = (k === 'L' ? -1 : 1) * 0.5; face['hl' + k].material = face['eye' + k].material; face['brow' + k].visible = false; }
    lineMat.color.set('#f4f4f4'); mp.scale.set(2.4, 1.8, 1); mp.position.multiplyScalar(1.12);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.12 + 0.76 * i / 8), tt = mk(new THREE.ConeGeometry(0.03, 0.08, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }), { ol: 0, cast: false });
      tt.position.set(Math.cos(a) * 0.095, 0.06 - Math.sin(a) * 0.085, 0.02); tt.scale.set(0.45, 0.6, 1); tt.rotation.z = Math.PI; mp.add(tt); }
  }
  face.blush = [-1, 1].map((sd) => { const b = new THREE.Mesh(G.sph(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff6f7d', transparent: true, opacity: 0.45 })); b.scale.set(0.08, 0.045, 0.02); onHead(head, new THREE.Group(), [sd * 0.5, -0.16, 0.85], HEAD_R + 0.005).add(b); if (cfg.monster) b.material.opacity = 0; return b; });
  if (cfg.mustache) for (const sd of [-1, 1]) {
    const m = new THREE.Mesh(G.sph(1, 10, 8), M('#f4f4f4')); m.scale.set(0.11, 0.05, 0.05); m.rotation.z = sd * 0.25;
    onHead(head, new THREE.Group(), [sd * 0.12, -0.18, 0.97], HEAD_R + 0.01).add(m);
  }
  if (cfg.glasses) {
    const gm = new THREE.MeshBasicMaterial({ color: cfg.glasses });
    for (const sd of [-1, 1]) onHead(head, new THREE.Group(), [sd * 0.33, 0.1, 0.94], HEAD_R + 0.04).add(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 20), gm));
    onHead(head, new THREE.Group(), [0, 0.13, 0.99], HEAD_R + 0.05).add(new THREE.Mesh(G.box(0.14, 0.02, 0.02), gm));
  }
  if (cfg.shades) { // óculos escuros (rico)
    const sm2 = new THREE.MeshBasicMaterial({ color: '#0b0b0f' });
    for (const sd of [-1, 1]) onHead(head, new THREE.Group(), [sd * 0.3, 0.1, 0.95], HEAD_R + (BLOCKY ? 0.08 : 0.03)).add(new THREE.Mesh(G.box(0.3, 0.16, 0.04), sm2));
    onHead(head, new THREE.Group(), [0, 0.12, 0.99], HEAD_R + (BLOCKY ? 0.09 : 0.04)).add(new THREE.Mesh(G.box(0.2, 0.03, 0.02), sm2));
  }
  if (cfg.chain) { const cm = new THREE.MeshStandardMaterial({ color: '#ffd23f', metalness: 0.9, roughness: 0.25, emissive: '#5a3c00' });
    const ch = mk(new THREE.TorusGeometry(0.2, 0.025, 6, 20, Math.PI), cm, { p: [0, BLOCKY ? 0.62 : 0.66, 0.16], r: [0.25, 0, Math.PI], parent: torso, ol: 0 });
    mk(G.box(0.07, 0.09, 0.02), cm, { p: [0, -0.21, 0], parent: ch, ol: 0 }); }
  if (cfg.earrings) for (const sd of [-1, 1]) mk(new THREE.TorusGeometry(0.05, 0.012, 6, 12), M('#f1c40f'), { p: [sd * 0.46, -0.16, 0.02], r: [0, Math.PI / 2, 0], parent: head, ol: 0 });
  // cabelos
  const hm = M(cfg.hairColor, { flatShading: true });
  const capGeo = (r, tl, ps = 0, pl = Math.PI * 2, ts = 0) => new THREE.SphereGeometry(r, 18, 10, ps, pl, ts, tl);
  const BH = ['short', 'messy', 'ponytail', 'bob', 'afro', 'wrap', 'old'];
  if (BLOCKY && BH.includes(cfg.hair)) {
    const hb = M(cfg.hairColor, { roughness: 0.55 });
    const top = (h = 0.2, w = 0.9, d = 0.82) => mk(G.rbox(w, h, d, 0.07), hb, { p: [0, 0.4 + h / 2 - 0.07, -0.01], parent: head });
    const back = (h = 0.5) => mk(G.rbox(0.9, h, 0.3, 0.07), hb, { p: [0, 0.4 - h / 2, -0.27], parent: head });
    const spikes = (n, hgt) => { let k = 0; for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 2; iz++) { if (++k % n === n - 1 && n > 1) continue; const r = hash(k + seed), h2 = hgt * (0.7 + r * 0.6);
      mk(new THREE.ConeGeometry(0.11, h2, 4), hb, { p: [ix * 0.17 + r * 0.04, 0.5 + h2 / 2, iz * 0.17 - 0.1], r: [(iz - 0.5) * -0.26, k, ix * -0.2], parent: head }); } };
    switch (cfg.hair) {
      case 'short': top(); back(0.42); spikes(1, 0.24); break;
      case 'messy': top(0.24); back(0.5); spikes(3, 0.2); mk(G.rbox(0.8, 0.14, 0.14, 0.05), hb, { p: [0.04, 0.36, 0.36], r: [0, 0, 0.12], parent: head }); break;
      case 'ponytail': top(0.22); back(0.6); mk(G.rbox(0.82, 0.13, 0.14, 0.05), hb, { p: [0, 0.37, 0.36], parent: head });
        mk(G.rbox(0.2, 0.62, 0.2, 0.07), hb, { p: [0, 0.02, -0.52], r: [-0.3, 0, 0], parent: head }); mk(G.rbox(0.24, 0.08, 0.24, 0.03), M('#ff4d6d'), { p: [0, 0.3, -0.46], r: [-0.3, 0, 0], parent: head }); break;
      case 'bob': top(0.22); back(0.74); for (const sd of [-1, 1]) mk(G.rbox(0.14, 0.7, 0.5, 0.06), hb, { p: [sd * 0.44, 0.1, -0.08], parent: head }); mk(G.rbox(0.84, 0.14, 0.14, 0.05), hb, { p: [0, 0.37, 0.36], parent: head }); break;
      case 'afro': mk(new RoundedBoxGeometry(1.08, 0.62, 1.0, 5, 0.26), hb, { p: [0, 0.5, -0.06], parent: head }); back(0.5); break;
      case 'wrap': top(0.34, 0.94, 0.86); back(0.5); mk(G.rbox(0.34, 0.26, 0.3, 0.1), hb, { p: [0, 0.78, -0.12], parent: head }); mk(G.rbox(0.95, 0.07, 0.87, 0.03), M('#f4d03f'), { p: [0, 0.36, -0.01], parent: head }); break;
      case 'old': back(0.4); for (const sd of [-1, 1]) mk(G.rbox(0.1, 0.3, 0.5, 0.04), hb, { p: [sd * 0.43, 0.14, -0.08], parent: head });
        if (cfg.hat) { mk(G.rbox(0.9, 0.2, 0.82, 0.07), M(cfg.hat), { p: [0, 0.46, -0.01], parent: head }); mk(G.rbox(0.66, 0.05, 0.34, 0.02), M(cfg.hat), { p: [0, 0.39, 0.5], parent: head }); } break;
    }
  } else
  switch (cfg.hair) {
    case 'short':
      mk(capGeo(HEAD_R * 1.045, 1.05), hm, { r: [-0.28, 0, 0], parent: head, ol: 0.02 });
      for (let i = 0; i < 9; i++) mk(G.ico(0.09, 0), hm, { p: [Math.sin(i * 0.7) * 0.22, 0.42, Math.cos(i * 1.3) * 0.2 - 0.05], parent: head, ol: 0 });
      break;
    case 'wrap':
      mk(capGeo(HEAD_R * 1.07, 1.25), M(cfg.hairColor), { r: [-0.3, 0, 0], parent: head, ol: 0.022 });
      mk(G.sph(0.2, 12, 10), M(cfg.hairColor), { p: [0, 0.48, -0.2], parent: head, ol: 0.02 });
      mk(new THREE.TorusGeometry(HEAD_R * 1.03, 0.045, 6, 28), M('#f4d03f'), { p: [0, 0.2, -0.04], r: [Math.PI / 2 - 0.35, 0, 0], parent: head, ol: 0 });
      break;
    case 'messy':
      mk(capGeo(HEAD_R * 1.05, 1.15), hm, { r: [-0.25, 0, 0], parent: head, ol: 0.02 });
      for (let i = 0; i < 7; i++) mk(new THREE.ConeGeometry(0.1, 0.22, 5), hm, { p: [(i - 3) * 0.1, 0.46 + hash(i) * 0.04, 0.1 - hash(i + 4) * 0.25], r: [-0.4 + hash(i) * 0.3, 0, (i - 3) * 0.15], parent: head, ol: 0.012 });
      break;
    case 'ponytail':
      mk(capGeo(HEAD_R * 1.05, 1.3), hm, { r: [-0.35, 0, 0], parent: head, ol: 0.02 });
      { const pt = G.sph(1, 12, 10); pt.scale(0.15, 0.32, 0.15); mk(pt, hm, { p: [0, 0.05, -0.55], r: [-0.5, 0, 0], parent: head, ol: 0.02 }); }
      mk(new THREE.TorusGeometry(0.08, 0.03, 6, 12), M('#ff4d6d'), { p: [0, 0.27, -0.43], r: [1.0, 0, 0], parent: head, ol: 0 });
      break;
    case 'bob':
      mk(capGeo(HEAD_R * 1.07, 1.75, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9), hm, { parent: head, ol: 0.02 });
      mk(capGeo(HEAD_R * 1.06, 0.75), hm, { r: [-0.15, 0, 0], parent: head, ol: 0 });
      break;
    case 'cave': case 'cavebun':
      mk(G.ico(HEAD_R * 1.1, 1), hm, { p: [0, 0.16, -0.1], s: [1.05, 0.8, 1], parent: head, ol: 0.02 });
      for (let i = 0; i < 6; i++) mk(G.ico(0.13, 0), hm, { p: [Math.sin(i * 1.1) * 0.36, 0.38 + hash(i) * 0.1, Math.cos(i * 1.1) * 0.25 - 0.12], parent: head, ol: 0.01 });
      if (cfg.hair === 'cavebun') mk(G.ico(0.2, 1), hm, { p: [0, 0.52, -0.25], parent: head, ol: 0.015 });
      break;
    case 'nemes': {
      const nm = M('#2a5db0'), gd = M('#f4c430');
      mk(capGeo(HEAD_R * 1.08, 1.4), nm, { r: [-0.25, 0, 0], parent: head, ol: 0.022 });
      for (const sd of [-1, 1]) mk(G.box(0.3, 0.75, 0.12), nm, { p: [sd * 0.46, -0.32, 0.05], r: [0, 0, sd * 0.12], parent: head, ol: 0.015 });
      // listras douradas nas abas laterais
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) mk(G.box(0.31, 0.05, 0.13), gd, { p: [sd * 0.46, -0.1 - i * 0.2, 0.05], r: [0, 0, sd * 0.12], parent: head, ol: 0 });
      // faixa dourada na testa + uraeus (a cobra erguida da coroa)
      mk(new THREE.TorusGeometry(HEAD_R * 1.06, 0.035, 6, 32, Math.PI), gd, { p: [0, 0.12, 0.0], r: [-0.25, 0, 0], parent: head, ol: 0 });
      const ur = new THREE.Group(); ur.position.set(0, 0.36, 0.43); ur.rotation.x = 0.25; head.add(ur);
      mk(G.cyl(0.035, 0.05, 0.2, 8), gd, { p: [0, 0.02, 0], parent: ur, ol: 0.01 });
      const hood = G.sph(0.085, 12, 8); hood.scale(1, 1.2, 0.35); mk(hood, gd, { p: [0, 0.16, 0], parent: ur, ol: 0.012 });
      mk(G.sph(0.04, 10, 8), gd, { p: [0, 0.27, 0.03], parent: ur, ol: 0.01 });
      for (const sd of [-1, 1]) mk(G.sph(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: '#c0392b' }), { p: [sd * 0.018, 0.28, 0.065], parent: ur, ol: 0 });
      break;
    }
    case 'afro':
      mk(G.ico(HEAD_R * 1.12, 1), hm, { p: [0, 0.2, -0.08], s: [1, 0.85, 1], parent: head, ol: 0.02 });
      break;
    case 'old':
      mk(new THREE.SphereGeometry(HEAD_R * 1.04, 18, 6, Math.PI, Math.PI, 1.25, 0.6), M(cfg.hairColor), { parent: head, ol: 0.015 });
      if (cfg.hat) {
        mk(G.cyl(HEAD_R * 0.98, HEAD_R * 1.02, 0.22, 20), M(cfg.hat), { p: [0, 0.36, -0.02], r: [-0.12, 0, 0], parent: head, ol: 0.02 });
        mk(G.box(0.55, 0.04, 0.3), M(cfg.hat), { p: [0, 0.3, 0.42], r: [0.1, 0, 0], parent: head, ol: 0.015 });
      }
      break;
  }
  // adereços
  const props = {};
  if (cfg.cane) {
    props.cane = new THREE.Group(); arms[1].hand.add(props.cane);
    mk(G.cyl(0.03, 0.03, 0.95, 8), M('#6d4c41'), { p: [0, -0.42, 0.06], parent: props.cane, ol: 0.012 });
    mk(new THREE.TorusGeometry(0.07, 0.03, 6, 10, Math.PI), M('#6d4c41'), { p: [0, 0.04, 0.0], r: [0, Math.PI / 2, 0], parent: props.cane, ol: 0.01 });
  }
  props.bread = new THREE.Group(); arms[0].hand.add(props.bread);
  mk(G.box(0.26, 0.3, 0.16), M('#d9b07a'), { p: [0, -0.18, 0.04], parent: props.bread, ol: 0.012 });
  for (const bx of [-0.05, 0.05]) mk(G.cap(0.04, 0.22), M('#c98b3a'), { p: [bx, 0.03, 0.04], r: [0, 0, bx * 3], parent: props.bread, ol: 0.01 });
  props.notebook = new THREE.Group(); arms[1].hand.add(props.notebook);
  mk(G.box(0.36, 0.46, 0.04), M('#3498db'), { p: [-0.16, 0.05, 0.1], r: [0.3, 0, 0], parent: props.notebook, ol: 0.012 });
  props.phone = new THREE.Group(); arms[1].hand.add(props.phone);
  mk(G.box(0.1, 0.18, 0.02), M('#1d1d1d'), { p: [0, 0.06, 0.08], r: [0.4, 0, 0], parent: props.phone, ol: 0.008 });
  props.sandwich = new THREE.Group(); arms[1].hand.add(props.sandwich);
  mk(G.box(0.22, 0.09, 0.16), M('#e0a458'), { p: [0, 0.07, 0.1], parent: props.sandwich, ol: 0.01 });
  mk(G.box(0.24, 0.03, 0.18), M('#7cb342'), { p: [0, 0.07, 0.1], parent: props.sandwich, ol: 0 });
  props.cup = new THREE.Group(); arms[1].hand.add(props.cup);
  mk(G.cyl(0.07, 0.055, 0.18, 12), new THREE.MeshToonMaterial({ color: '#bfe6f7', gradientMap: gradMap, transparent: true, opacity: 0.75 }), { p: [0, 0.1, 0.08], parent: props.cup, ol: 0.008 });
  props.goldbar = new THREE.Group(); arms[1].hand.add(props.goldbar);
  mk(G.box(0.3, 0.1, 0.14), GOLD, { p: [-0.12, 0.08, 0.1], parent: props.goldbar, ol: 0.01 });
  props.spear = new THREE.Group(); arms[1].hand.add(props.spear);
  mk(G.cyl(0.025, 0.03, 1.9, 6), M('#8d6e4a'), { p: [0, 0.35, 0.04], parent: props.spear, ol: 0.01 });
  mk(new THREE.ConeGeometry(0.06, 0.22, 4), M('#7b8794', { flatShading: true }), { p: [0, 1.38, 0.04], parent: props.spear, ol: 0.01 });
  mk(G.cyl(0.035, 0.035, 0.08, 6), M('#5d4037'), { p: [0, 1.25, 0.04], parent: props.spear, ol: 0 });
  props.berries = new THREE.Group(); arms[1].hand.add(props.berries);
  for (let i = 0; i < 5; i++) mk(G.sph(0.035, 8, 6), M(i % 2 ? '#c2185b' : '#7b1fa2'), { p: [Math.sin(i * 1.3) * 0.05, 0.06 + (i % 2) * 0.03, 0.08 + Math.cos(i * 1.3) * 0.04], parent: props.berries, ol: 0.005 });
  props.radio = new THREE.Group(); arms[1].hand.add(props.radio);
  mk(G.box(0.26, 0.16, 0.1), M('#3d4a5c'), { p: [0, 0.08, 0.1], parent: props.radio, ol: 0.01 });
  mk(G.cyl(0.04, 0.04, 0.02, 12), M('#c0c6cc'), { p: [0.06, 0.08, 0.16], r: [Math.PI / 2, 0, 0], parent: props.radio, ol: 0 });
  mk(G.cyl(0.008, 0.008, 0.3, 4), M('#222'), { p: [-0.08, 0.3, 0.1], parent: props.radio, ol: 0 });
  props.icecream = new THREE.Group(); arms[1].hand.add(props.icecream);
  mk(new THREE.ConeGeometry(0.07, 0.2, 10), M('#d9a066'), { p: [0, 0.06, 0.08], r: [Math.PI, 0, 0], parent: props.icecream, ol: 0.008 });
  mk(G.sph(0.08, 12, 10), M('#ff9ad5'), { p: [0, 0.2, 0.08], parent: props.icecream, ol: 0.008 });
  mk(G.sph(0.07, 12, 10), M('#8fd3ff'), { p: [0, 0.31, 0.08], parent: props.icecream, ol: 0.008 });
  props.torch = new THREE.Group(); arms[1].hand.add(props.torch);
  mk(G.cyl(0.035, 0.03, 0.22, 10), M('#f1c40f'), { p: [0, 0.04, 0.1], r: [Math.PI / 2, 0, 0], parent: props.torch, ol: 0.008 });
  props.cake = new THREE.Group(); arms[1].hand.add(props.cake);
  mk(G.cyl(0.24, 0.24, 0.18, 18), M('#fbe3ec'), { p: [-0.18, -0.1, 0.22], parent: props.cake, ol: 0.012 });
  mk(G.cyl(0.25, 0.25, 0.05, 18), M('#e84a5f'), { p: [-0.18, -0.02, 0.22], parent: props.cake, ol: 0 });
  mk(G.cyl(0.015, 0.015, 0.12, 6), M('#5dade2'), { p: [-0.18, 0.08, 0.22], parent: props.cake, ol: 0 });
  mk(G.sph(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffcc33' }), { p: [-0.18, 0.16, 0.22], parent: props.cake, ol: 0 });
  // chinelo (a arma da mãe)
  props.chinelo = new THREE.Group(); arms[1].hand.add(props.chinelo);
  mk(G.rbox(0.16, 0.36, 0.045, 0.02), M('#2d6ff0'), { p: [0, -0.08, 0.06], parent: props.chinelo, ol: 0 });
  mk(G.rbox(0.18, 0.05, 0.07, 0.015), M('#ffffff'), { p: [0, 0.0, 0.1], parent: props.chinelo, ol: 0 });
  // espada brilhante (visual de blocos)
  props.sword = new THREE.Group(); arms[1].hand.add(props.sword); props.sword.rotation.x = Math.PI / 2;
  { const bm = new THREE.MeshStandardMaterial({ color: '#49e0ff', emissive: '#49e0ff', emissiveIntensity: 2.4, roughness: 0.2 });
    mk(G.rbox(0.06, 0.2, 0.06, 0.02), M('#3a2616'), { p: [0, 0.02, 0], parent: props.sword, ol: 0 });
    mk(G.rbox(0.26, 0.05, 0.1, 0.015), M('#d9a520'), { p: [0, 0.13, 0], parent: props.sword, ol: 0 });
    mk(G.rbox(0.1, 1.0, 0.035, 0.015), bm, { p: [0, 0.65, 0], parent: props.sword, ol: 0 });
    mk(new THREE.ConeGeometry(0.052, 0.16, 4), bm, { p: [0, 1.22, 0], r: [0, Math.PI / 4, 0], s: [1, 1, 0.35], parent: props.sword, ol: 0 });
    const pl = new THREE.PointLight('#49e0ff', 0.7, 3); pl.position.y = 0.7; props.sword.add(pl); }
  for (const k of Object.keys(props)) props[k].visible = k === 'cane';
  // sem receber sombra: rostos limpos, sem manchas de shadow-map
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.material !== OUTLINE; o.receiveShadow = false; } });
  return { name, cfg, root, body, hips, torso, legs, arms, head, face, props, seed, hipY };
}
// ── corpo R15 (modelo de boneco sem textura dado pelo dono do canal): cada personagem recebe as suas cores/roupas ──
const R15K = 0.34;                                   // escala do modelo para o tamanho dos nossos bonecos
async function loadR15() {
  try {
    const r = await fetch('/assets/models/r15.obj'); if (!r.ok) return null;
    const obj = new OBJLoader().parse(await r.text()), P = {};
    obj.traverse((m) => { if (m.isMesh) P[m.name.replace(/\D/g, '')] = m.geometry; });
    const prep = (id, tx, ty, s = R15K) => { let g = P[id].clone(); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4); g.translate(tx, ty, 0); g.scale(s, s, s); g.computeVertexNormals(); return g; };
    const out = { hipY: (3.01 - 0.74) * R15K, legX: 0.42 * R15K, armX: 1.2 * R15K, armY: (0.75 + 0.74) * R15K, headY: (1.46 + 0.74) * R15K, headS: 1.2 * R15K / 0.86 };
    for (const sd of [-1, 1]) {
      const L = sd < 0 ? ['4', '5', '6'] : ['7', '8', '9'], A = sd < 0 ? ['14', '13', '12'] : ['3', '2', '1'];
      out['leg' + sd] = L.map((id) => prep(id, -sd * 0.42, 0.74));
      out['arm' + sd] = A.map((id) => prep(id, -sd * 1.2, -0.75));
    }
    out.torso = ['11', '10'].map((id) => prep(id, 0, 0.74));
    out.head = prep('15', 0, -1.46, 0.86 / 1.2);
    return out;
  } catch (e) { console.error('r15:', e.message); return null; }
}
const R15G = BLOCKY ? await loadR15() : null;
const chars = {};
Object.entries(CHARS).forEach(([n, cfg], i) => { chars[n] = makeChar(n, cfg, i * 1.37 + 0.4); scene.add(chars[n].root);
  if (cfg.ghost) chars[n].root.traverse((m) => { if (!m.isMesh) return; const mats = [].concat(m.material).map((x) => { const c = x.clone(); c.transparent = true; c.opacity = (c.opacity ?? 1) * (cfg.ghostOpacity ?? 0.55); c.depthWrite = false;
    if (c.emissive) { c.emissive.set(cfg.ghost); c.emissiveIntensity = 0.6; } return c; }); m.material = Array.isArray(m.material) ? mats : mats[0]; m.castShadow = false; m.renderOrder = 5; }); });
const WHO = { ZINHO: 'zinho', MAE: 'mae', BETO: 'beto', LIA: 'lia', JUCA: 'juca', PROF: 'prof', UGO: 'ugo', NEFER: 'nefer', KHA: 'kha', ROSA: 'rosa', TONHO: 'tonho', DUDU: 'dudu', KAKA: 'kaka', ENZO: 'enzo', SORRISO: 'sorriso', VOCE: 'voce', VOCESOLDADO: 'vocesoldado', GENERAL: 'general', SOLDADO: 'soldado1', NINJA: 'ninja1', ASTRO: 'astro', CIFRA: 'cifra', TEMPESTADE: 'tempestade', GUARDA: 'guarda', VOZLIA: 'vozlia', VOZJUCA: 'vozjuca', VOZCAO: 'vozcao', VOZZINHO: 'vozzinho' };

const EXPR = {
  neutral: { eye: 1, lid: 1, brow: [0, 0], by: 0, mouth: 'smile', ms: 0.55 },
  happy:   { eye: 1, lid: 1, brow: [0.12, -0.12], by: 0.025, mouth: 'smile', ms: 1 },
  smug:    { eye: 1, lid: 0.62, brow: [-0.12, -0.25], by: 0, byR: 0.05, mouth: 'smirk', ms: 0.85 },
  worried: { eye: 1.05, lid: 1, brow: [0.42, -0.42], by: 0.02, mouth: 'frown', ms: 0.75, sweat: 1 },
  angry:   { eye: 0.95, lid: 0.78, brow: [-0.5, 0.5], by: -0.03, mouth: 'frown', ms: 1 },
  shock:   { eye: 1.35, lid: 1, brow: [0.15, -0.15], by: 0.07, mouth: 'O', ms: 1, sweat: 1 },
  flat:    { eye: 1, lid: 0.48, brow: [0, 0], by: -0.03, mouth: 'line', ms: 1 },
  closed:  { eye: 1, lid: 0.1, brow: [0.05, -0.05], by: -0.01, mouth: 'line', ms: 0.8 },
  tired:   { eye: 0.9, lid: 0.32, brow: [0.3, -0.3], by: -0.04, mouth: 'line', ms: 0.9 },
  sad:     { eye: 1, lid: 0.75, brow: [0.45, -0.45], by: 0.0, mouth: 'frown', ms: 0.85, tear: 1 },
};
function setFace(c, eName, amp, t, wink) {
  const e = EXPR[eName] || EXPR.neutral, f = c.face;
  const period = 3.1 + (c.seed % 1.3);
  const blink = ((t + c.seed * 1.7) % period) < 0.12 ? 0.1 : 1;
  for (const k of ['L', 'R']) {
    let lid = e.lid * blink;
    if (k === 'R' && wink) lid = 0.1;
    f['eye' + k].scale.set(0.072 * e.eye, 0.1 * e.eye * lid, 0.04);
    f['hl' + k].visible = lid > 0.4;
    f['hl' + k].scale.set(0.022 * e.eye, 0.026 * e.eye, 0.01);
  }
  f.browL.rotation.z = e.brow[0]; f.browR.rotation.z = e.brow[1];
  f.browL.position.y = e.by; f.browR.position.y = e.by + (e.byR || 0);
  f.smile.visible = f.frown.visible = f.line.visible = f.open.visible = false;
  if (amp > 0.06) {
    f.open.visible = true;
    f.openInner.scale.set(0.085 + 0.02 * amp, 0.025 + 0.085 * amp, 0.03);
    f.tongue.position.y = -0.03 - 0.03 * amp;
  } else if (e.mouth === 'O') {
    f.open.visible = true; f.openInner.scale.set(0.065, 0.085, 0.03); f.tongue.position.y = -0.055;
  } else if (e.mouth === 'smirk') {
    f.smile.visible = true; f.smile.scale.set(0.8, 0.6, 1); f.smile.rotation.z = Math.PI + 0.3; f.smile.position.x = 0.04;
  } else {
    f[e.mouth].visible = true;
    f[e.mouth].scale.set(e.ms, e.mouth === 'smile' ? e.ms : 1, 1);
    f.smile.rotation.z = Math.PI; f.smile.position.x = 0;
  }
  f.sweat.visible = !!e.sweat;
  f.tear.visible = !!e.tear;
  if (e.tear) f.tear.children[0].position.y = -((t * 0.3 + c.seed) % 1) * 0.12;
  if (e.sweat) f.sweat.children[0].position.y = -((t * 0.25 + c.seed) % 1) * 0.08;
}

// ───────────────────────── poses / ações ─────────────────────────
function pose(c, a, k) {
  const { t, lt, u, amp, talking, walkPhase, moving } = k;
  const L = c.legs, A = c.arms;
  c.root.rotation.x = 0; c.root.rotation.z = 0;
  c.body.position.y = c.cfg.float ? 0.32 + Math.sin(t * 1.6 + c.seed) * 0.07 : 0;
  c.hips.position.y = c.hipY; c.hips.rotation.set(0, 0, 0);
  c.torso.rotation.set(c.cfg.hunch || 0, 0, 0);
  L[0].rotation.set(0, 0, 0); L[1].rotation.set(0, 0, 0);
  A[0].pivot.rotation.set(0, 0, -0.13); A[1].pivot.rotation.set(0, 0, 0.13);
  // cotovelos (R15 e R6 em duas partes): x < 0 dobra o antebraço para a frente
  const el = (i, x, z = 0) => { if (A[i].elbow) A[i].elbow.rotation.set(x, 0, z); };
  const br = Math.sin(t * 1.6 + c.seed) * 0.04;
  el(0, -0.14 - br); el(1, -0.14 + br);
  A[0].pivot.rotation.x = Math.sin(t * 1.1 + c.seed) * 0.04; A[1].pivot.rotation.x = -Math.sin(t * 1.1 + c.seed) * 0.04;
  c.head.rotation.set(Math.sin(t * 0.7 + c.seed * 2) * 0.025, Math.sin(t * 0.5 + c.seed) * 0.05, Math.sin(t * 0.9 + c.seed) * 0.03);
  c.hips.position.y += Math.sin(t * 2.2 + c.seed) * 0.01;

  const fall = (dirSign, a0, a1) => {
    const f = smooth((u - a0) / (a1 - a0));
    c.root.rotation.x = dirSign * 1.45 * f;
    c.body.position.y = 0.26 * f;
    return f;
  };
  switch (a) {
    case 'walk': case 'run': break;
    case 'talk': {
      const g = 0.5 + 0.5 * Math.sin(t * 3.1 + c.seed);
      A[1].pivot.rotation.x = -0.45 - 0.45 * g * (0.4 + amp);
      A[1].pivot.rotation.z = 0.35;
      A[0].pivot.rotation.x = -0.15 - 0.2 * (0.5 + 0.5 * Math.sin(t * 2.3));
      el(1, -0.7 - 0.5 * g * (0.4 + amp)); el(0, -0.45 - 0.2 * Math.sin(t * 2.3)); c.torso.rotation.y += Math.sin(t * 1.7 + c.seed) * 0.06;
      break;
    }
    case 'wave':
      A[1].pivot.rotation.z = 2.35 + Math.sin(t * 4.5 + c.seed) * 0.08; A[1].pivot.rotation.x = -0.15;
      el(1, -0.15, Math.sin(t * 9 + c.seed) * 0.55); c.torso.rotation.z = Math.sin(t * 4.5) * 0.03;
      break;
    case 'cheer':
      A[0].pivot.rotation.z = -2.6 - Math.sin(t * 8) * 0.2; A[1].pivot.rotation.z = 2.6 + Math.sin(t * 8) * 0.2;
      c.hips.position.y += Math.abs(Math.sin(t * 6 + c.seed)) * 0.16;
      el(0, -0.35 - Math.sin(t * 8) * 0.25); el(1, -0.35 - Math.sin(t * 8 + 1) * 0.25);
      break;
    case 'shock':
      A[0].pivot.rotation.set(-0.7, 0, -1.25 + Math.sin(t * 30) * 0.04); A[1].pivot.rotation.set(-0.7, 0, 1.25 + Math.sin(t * 31) * 0.04);
      c.hips.position.y += lt < 0.45 ? Math.sin(Math.PI * lt / 0.45) * 0.22 : 0;
      c.head.rotation.x -= 0.12; el(0, -1.3); el(1, -1.3);
      break;
    case 'angry':
      A[0].pivot.rotation.set(-0.35 + Math.sin(t * 24) * 0.12, 0, -0.45); A[1].pivot.rotation.set(-0.35 + Math.sin(t * 25 + 1) * 0.12, 0, 0.45);
      c.torso.rotation.x += 0.12; el(0, -1.4 + Math.sin(t * 24) * 0.15); el(1, -1.4 + Math.sin(t * 25) * 0.15);
      c.hips.position.y += Math.max(0, Math.sin(t * 7)) * 0.06;
      break;
    case 'hold':
      A[0].pivot.rotation.set(-0.8, 0, 0.32); A[1].pivot.rotation.set(-0.8, 0, -0.32); el(0, -0.7); el(1, -0.7);
      break;
    case 'swordup': // espada erguida, firme
      A[1].pivot.rotation.set(-2.5 + Math.sin(t * 3) * 0.05, 0, 0.25); A[0].pivot.rotation.set(-0.5, 0, -0.5);
      L[0].rotation.x = 0.25; L[1].rotation.x = -0.25; c.torso.rotation.x -= 0.06; el(1, -0.25); el(0, -0.9);
      break;
    case 'slash': { // golpes de espada em sequência
      const ph = (t * 1.9 + c.seed) % 1, sw = ph < 0.25 ? smooth(ph / 0.25) : 1 - smooth((ph - 0.25) / 0.75);
      A[1].pivot.rotation.set(-2.7 + 2.3 * sw, 0, 0.5 - 1.0 * sw); A[0].pivot.rotation.set(-0.4, 0, -0.6 + 0.3 * sw);
      c.torso.rotation.y = 0.5 - 1.0 * sw; c.torso.rotation.x += 0.1 * sw; L[0].rotation.x = 0.35; L[1].rotation.x = -0.35;
      c.hips.position.y -= 0.03; el(1, -1.1 * (1 - sw)); el(0, -0.8);
      break;
    }
    case 'guard': // espada à frente, em guarda
      A[1].pivot.rotation.set(-1.25 + Math.sin(t * 4) * 0.04, 0, -0.25); A[0].pivot.rotation.set(-1.0, 0, 0.45);
      L[0].rotation.x = 0.3; L[1].rotation.x = -0.3; c.torso.rotation.x += 0.08; el(1, -0.5); el(0, -1.0);
      break;
    case 'point':
      A[1].pivot.rotation.set(-1.5 + Math.sin(t * 10) * 0.08, 0, 0.1);
      A[0].pivot.rotation.set(-0.2, 0, -0.5); c.torso.rotation.x += 0.06; el(1, -0.05); el(0, -1.2); c.torso.rotation.y += 0.15;
      break;
    case 'shrug':
      A[0].pivot.rotation.set(-0.5, 0, -0.95); A[1].pivot.rotation.set(-0.5, 0, 0.95);
      c.head.rotation.z += 0.15 * Math.sin(t * 2); el(0, -1.2); el(1, -1.2);
      break;
    case 'kick': {
      const kk = pulse(u, 0.12, 0.38);
      L[1].rotation.x = -1.4 * kk + 0.35 * pulse(u, 0.02, 0.16);
      A[0].pivot.rotation.z = -0.13 - 0.7 * kk; A[1].pivot.rotation.z = 0.13 + 0.7 * kk;
      break;
    }
    case 'kickfall': {
      const kk = pulse(u, 0.08, 0.3);
      L[1].rotation.x = -1.4 * kk;
      A[0].pivot.rotation.z = -0.13 - 0.7 * kk; A[1].pivot.rotation.z = 0.13 + 0.7 * kk;
      const f = fall(-1, 0.62, 0.72);
      if (f > 0) { A[0].pivot.rotation.z = -1.8 * f; A[1].pivot.rotation.z = 1.8 * f; L[0].rotation.x = -0.5 * f; L[1].rotation.x = -0.9 * f; }
      break;
    }
    case 'trip': {
      const f = fall(1, 0.45, 0.62);
      A[0].pivot.rotation.x = -2.7 * f; A[1].pivot.rotation.x = -2.7 * f;
      L[0].rotation.x = 0.5 * f; L[1].rotation.x = 0.3 * f;
      break;
    }
    case 'sitfloor':
      c.hips.position.y = 0.2; L[0].rotation.x = L[1].rotation.x = -1.45; L[0].rotation.z = -0.15; L[1].rotation.z = 0.15;
      c.torso.rotation.x = -0.18;
      A[0].pivot.rotation.set(0.6, 0, -0.35); A[1].pivot.rotation.set(0.6, 0, 0.35);
      break;
    case 'sit': case 'headdown':
      c.hips.position.y = 0.48; L[0].rotation.x = L[1].rotation.x = -1.45;
      A[0].pivot.rotation.set(-0.6, 0, 0.15); A[1].pivot.rotation.set(-0.6, 0, -0.15); el(0, -0.7); el(1, -0.7);
      if (a === 'headdown') { c.torso.rotation.x = 0.35; c.head.rotation.x = 0.45; A[0].pivot.rotation.x = A[1].pivot.rotation.x = -1.45; }
      break;
    case 'lie':
      c.root.rotation.x = -Math.PI / 2;
      break;
    case 'threat': // braço erguido com o chinelo, a tremer
      A[1].pivot.rotation.set(-2.5 + Math.sin(t * 7) * 0.1, 0, 0.55); A[0].pivot.rotation.set(-0.3, 0, -0.6); c.torso.rotation.x -= 0.05;
      el(1, -0.6 - 0.6 * Math.max(0, Math.sin(t * 14))); el(0, -1.3); c.hips.position.y += Math.abs(Math.sin(t * 7)) * 0.03;
      break;
    case 'sign': // mãos juntas à frente do peito (sinal de mão para abrir o domínio)
      A[0].pivot.rotation.set(-1.0, 0, 0.5); A[1].pivot.rotation.set(-1.0, 0, -0.5); c.torso.rotation.x += 0.05; el(0, -1.0); el(1, -1.0);
      break;
    case 'hug':
      A[0].pivot.rotation.set(-1.35, 0, 0.75); A[1].pivot.rotation.set(-1.35, 0, -0.75); el(0, -0.7); el(1, -0.7);
      break;
    case 'reach':
      A[1].pivot.rotation.set(-1.45, 0, 0.05); A[0].pivot.rotation.set(-0.2, 0, -0.15); el(1, -0.08); el(0, -0.3);
      c.torso.rotation.x += 0.08;
      break;
    case 'creep': { // criatura: braços compridos para a frente, cabeça torta, balanço lento
      const w = Math.sin(t * 1.3 + c.seed);
      A[0].pivot.rotation.set(-1.25 + w * 0.12, 0, 0.12); A[1].pivot.rotation.set(-1.15 - w * 0.12, 0, -0.12); el(0, -0.35 + w * 0.2); el(1, -0.25 - w * 0.2);
      c.head.rotation.z += 0.45 + w * 0.08; c.head.rotation.x += 0.15; c.torso.rotation.x += 0.12; c.torso.rotation.z = w * 0.05;
      break;
    }
    case 'sitbed':
      c.hips.position.y = 0.12; L[0].rotation.x = L[1].rotation.x = -1.5;
      A[0].pivot.rotation.set(-0.5, 0, -0.1); A[1].pivot.rotation.set(-0.5, 0, 0.1);
      break;
  }
  if (moving && (a === 'walk' || a === 'run' || a === 'trip' || a === 'cheer' || a === 'hold')) {
    const run = a === 'run';
    const s = Math.sin(walkPhase), amp2 = run ? 1.0 : 0.55;
    if (a !== 'trip' || u < 0.45) {
      L[0].rotation.x = s * amp2; L[1].rotation.x = -s * amp2;
      if (a === 'walk' || a === 'run' || a === 'trip') { A[0].pivot.rotation.x = -s * amp2 * 0.85; A[1].pivot.rotation.x = s * amp2 * 0.85;
        el(0, (run ? -1.35 : -0.35) - Math.max(0, -s) * 0.3); el(1, (run ? -1.35 : -0.35) - Math.max(0, s) * 0.3); c.torso.rotation.y += s * (run ? 0.16 : 0.09); c.head.rotation.y -= s * (run ? 0.12 : 0.07); }
      c.hips.position.y += Math.abs(Math.cos(walkPhase)) * (run ? 0.1 : 0.045);
      if (run) { c.torso.rotation.x += 0.22; A[0].pivot.rotation.z = -0.3; A[1].pivot.rotation.z = 0.3; }
    }
  }
  // estilo 2: squash & stretch e cabeça com atraso — movimento mais elástico
  c.body.scale.setScalar(c.cfg.scale || 1);
  if (k.style2) {
    let st = Math.sin(t * 2.2 + c.seed) * 0.015;
    if (moving && (a === 'walk' || a === 'run')) { st = Math.cos(walkPhase * 2) * (a === 'run' ? 0.07 : 0.035); c.head.rotation.x += -Math.sin(walkPhase * 2) * 0.06; }
    if (a === 'cheer' || a === 'shock') st = Math.cos(t * 12 + c.seed) * 0.06;
    if (talking) st += amp * 0.025;
    const sc = c.cfg.scale || 1;
    c.body.scale.set(sc / Math.sqrt(1 + st), sc * (1 + st), sc / Math.sqrt(1 + st));
  }
  if (talking) {
    c.head.rotation.x += -amp * 0.07 + Math.sin(t * 6.5) * amp * 0.05;
    c.head.rotation.y += Math.sin(t * 1.9 + c.seed) * 0.07;
  }
}

// ───────────────────────── efeitos ─────────────────────────
const FX = {};
{
  // bola
  FX.ball = mk(G.ico(0.14, 1), M('#ffffff', { flatShading: true }), { parent: street, ol: 0.015 });
  for (let i = 0; i < 6; i++) {
    const d = V(hash(i) - 0.5, hash(i + 3) - 0.5, hash(i + 7) - 0.5).normalize();
    const pp = new THREE.Mesh(G.sph(0.045, 6, 4), M('#222')); pp.position.copy(d.multiplyScalar(0.125)); FX.ball.add(pp);
  }
  // figurinha dourada
  const cardTex = canvasTex(256, 360, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#fff3a0'); gr.addColorStop(0.5, '#f1c40f'); gr.addColorStop(1, '#e67e22');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(14, 14, W - 28, H - 28);
    g.fillStyle = '#fff'; g.font = '900 150px DejaVu Sans'; g.textAlign = 'center'; g.fillText('★', W / 2, 220);
    g.font = '900 46px Inter'; g.fillStyle = '#7a3e00'; g.fillText('RARA', W / 2, 310);
  });
  FX.card = mk(G.box(0.34, 0.48, 0.01), new THREE.MeshBasicMaterial({ map: cardTex }), { ol: 0.01 });
  scene.add(FX.card);
  const starTex = canvasTex(64, 64, (g) => { g.fillStyle = '#fff'; g.translate(32, 32); g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 6 : 30; g.lineTo(Math.sin(i * Math.PI / 4) * r, Math.cos(i * Math.PI / 4) * r); } g.fill(); });
  FX.sparkles = [];
  for (let i = 0; i < 16; i++) { const s = sprite(starTex, 0.3); s.material.color.set('#fff6b0'); scene.add(s); FX.sparkles.push(s); }
  // chuva (linhas)
  const mkRain = (n) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.75 }));
    l.frustumCulled = false; scene.add(l); l.userData.n = n; return l;
  };
  FX.rainAll = mkRain(2500); FX.rainCloud = mkRain(260);
  // nuvenzinha
  FX.cloud = new THREE.Group(); scene.add(FX.cloud);
  FX.cloudMat = M('#f4f6fa', { flatShading: true });
  for (const [x, y, z, r] of [[0, 0, 0, 0.55], [0.5, -0.05, 0.1, 0.42], [-0.5, -0.05, 0, 0.44], [0.2, 0.25, -0.1, 0.4], [-0.25, 0.2, 0.15, 0.38], [0.85, -0.12, -0.05, 0.3], [-0.85, -0.1, 0.05, 0.3]])
    mk(G.ico(r, 1), FX.cloudMat, { p: [x, y, z], parent: FX.cloud, ol: 0.02 });
  FX.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#fffbe0', side: THREE.DoubleSide }));
  FX.bolt.frustumCulled = false; scene.add(FX.bolt);
  // ônibus
  FX.bus = new THREE.Group(); street.add(FX.bus);
  mk(G.box(9, 2.6, 2.5), M('#2e86de'), { p: [0, 1.6, 0], parent: FX.bus, ol: 0.04 });
  mk(G.box(9.02, 0.3, 2.52), M('#ffffff'), { p: [0, 1.0, 0], parent: FX.bus, ol: 0 });
  mk(G.box(8.2, 0.9, 2.54), M('#1f2d3d'), { p: [-0.2, 2.2, 0], parent: FX.bus, ol: 0 });
  for (const wx of [3, -3]) for (const wz of [1.2, -1.2]) mk(G.cyl(0.5, 0.5, 0.3, 12), M('#222'), { p: [wx, 0.5, wz], r: [Math.PI / 2, 0, 0], parent: FX.bus, ol: 0.02 });
  // gato preto
  FX.cat = new THREE.Group(); street.add(FX.cat);
  const catM = M('#1d1d22');
  { const b = G.sph(1, 12, 10); b.scale(0.16, 0.14, 0.3); mk(b, catM, { p: [0, 0.32, 0], parent: FX.cat, ol: 0.015 }); }
  FX.catHead = mk(G.sph(0.14, 12, 10), catM, { p: [0, 0.48, 0.3], parent: FX.cat, ol: 0.015 });
  for (const sd of [-1, 1]) {
    mk(new THREE.ConeGeometry(0.05, 0.12, 4), catM, { p: [sd * 0.07, 0.6, 0.29], parent: FX.cat, ol: 0.01 });
    mk(G.sph(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#f7dc6f' }), { p: [sd * 0.055, 0.5, 0.425], parent: FX.cat, ol: 0 });
  }
  FX.catLegs = [];
  for (const [lx, lz] of [[-0.08, 0.18], [0.08, 0.18], [-0.08, -0.18], [0.08, -0.18]]) {
    const p = new THREE.Group(); p.position.set(lx, 0.25, lz); FX.cat.add(p);
    mk(G.cyl(0.03, 0.03, 0.25, 6), catM, { p: [0, -0.12, 0], parent: p, ol: 0.008 }); FX.catLegs.push(p);
  }
  FX.catTail = new THREE.Group(); FX.catTail.position.set(0, 0.38, -0.28); FX.cat.add(FX.catTail);
  mk(G.cyl(0.025, 0.03, 0.4, 6), catM, { p: [0, 0.18, -0.05], r: [-0.4, 0, 0], parent: FX.catTail, ol: 0.008 });
  // espelho + cacos
  FX.mirror = new THREE.Group();
  mk(G.box(0.85, 1.15, 0.06), M('#8d5a32'), { parent: FX.mirror, ol: 0.02 });
  FX.mirrorGlass = mk(G.box(0.7, 1.0, 0.07), new THREE.MeshToonMaterial({ color: '#d9eef7', gradientMap: gradMap, emissive: '#d9eef7', emissiveIntensity: 0.35 }), { parent: FX.mirror, ol: 0 });
  FX.shards = [];
  for (let i = 0; i < 16; i++) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.08 + hash(i) * 0.12, 0.02); sh.lineTo(0.03, 0.1 + hash(i + 1) * 0.12); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshToonMaterial({ color: '#cfeaf7', gradientMap: gradMap, emissive: '#cfeaf7', emissiveIntensity: 0.4, side: THREE.DoubleSide }));
    street.add(m); FX.shards.push(m);
  }
  // cachorros
  FX.dogs = [0, 1, 2].map((i) => {
    const g = new THREE.Group(); street.add(g);
    const col = ['#a0522d', '#f5f5f5', '#3b3b3b'][i], m = M(col);
    { const b = G.sph(1, 12, 10); b.scale(0.22, 0.2, 0.4); mk(b, m, { p: [0, 0.5, 0], parent: g, ol: 0.018 }); }
    const head = new THREE.Group(); head.position.set(0, 0.72, 0.38); g.add(head);
    mk(G.sph(0.2, 12, 10), m, { parent: head, ol: 0.018 });
    mk(G.box(0.16, 0.13, 0.2), m, { p: [0, -0.05, 0.2], parent: head, ol: 0.012 });
    mk(G.sph(0.045, 8, 6), M('#111'), { p: [0, 0.0, 0.31], parent: head, ol: 0 });
    for (const sd of [-1, 1]) {
      mk(G.box(0.07, 0.18, 0.12), M(i === 1 ? '#8d6e63' : '#2b1d14'), { p: [sd * 0.17, 0.02, -0.02], r: [0, 0, sd * 0.3], parent: head, ol: 0.01 });
      mk(G.sph(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#111' }), { p: [sd * 0.08, 0.07, 0.17], parent: head, ol: 0 });
    }
    const legs = [];
    for (const [lx, lz] of [[-0.12, 0.25], [0.12, 0.25], [-0.12, -0.25], [0.12, -0.25]]) {
      const p = new THREE.Group(); p.position.set(lx, 0.42, lz); g.add(p);
      mk(G.cyl(0.05, 0.045, 0.4, 6), m, { p: [0, -0.2, 0], parent: p, ol: 0.01 }); legs.push(p);
    }
    const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.38); g.add(tail);
    mk(G.cyl(0.03, 0.04, 0.3, 6), m, { p: [0, 0.12, -0.05], r: [-0.6, 0, 0], parent: tail, ol: 0.01 });
    g.scale.setScalar(0.9 + i * 0.12);
    return { g, legs, head, tail };
  });
  // meteoro
  FX.meteor = new THREE.Group(); scene.add(FX.meteor);
  mk(G.ico(1.4, 1), new THREE.MeshBasicMaterial({ color: '#ffd28a', fog: false }), { parent: FX.meteor, ol: 0 });
  FX.meteorGlow = sprite(glowTex('rgba(255,150,60,1)'), 30); FX.meteor.add(FX.meteorGlow);
  FX.trail = [];
  const trailTex = glowTex('rgba(255,120,40,1)');
  for (let i = 0; i < 18; i++) { const s = sprite(trailTex, 18 - i * 0.8, 0.85 - i * 0.04); scene.add(s); FX.trail.push(s); }
  // cratera + cristal
  FX.crater = new THREE.Group(); FX.crater.position.set(10, 0, -9.5); street.add(FX.crater);
  mk(new THREE.TorusGeometry(1.7, 0.35, 8, 20), M('#5d4330', { flatShading: true }), { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.6], parent: FX.crater, ol: 0.03 });
  mk(G.cyl(1.6, 1.6, 0.05, 24), M('#2e2219'), { p: [0, 0.07, 0], parent: FX.crater, ol: 0, cast: false });
  for (let i = 0; i < 9; i++) mk(G.ico(0.18 + hash(i) * 0.2, 0), M('#6b4f3a', { flatShading: true }), { p: [Math.sin(i * 0.7) * 2.3, 0.15, Math.cos(i * 0.7) * 2.3], parent: FX.crater, ol: 0.015 });
  FX.crystal = new THREE.Group(); FX.crystal.position.y = 0.6; FX.crater.add(FX.crystal);
  const crys = new THREE.OctahedronGeometry(0.55, 0); crys.scale(1, 1.5, 1);
  mk(crys, new THREE.MeshBasicMaterial({ color: '#7ef9ff' }), { parent: FX.crystal, ol: 0.03 });
  mk(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: '#c39bff' }), { p: [0.5, -0.25, 0.2], r: [0.3, 0, 0.6], parent: FX.crystal, ol: 0.02 });
  FX.crystalGlow = sprite(glowTex('rgba(120,250,255,1)'), 5); FX.crystal.add(FX.crystalGlow);
  FX.smoke = [];
  for (let i = 0; i < 14; i++) { const s = mk(G.ico(1, 1), new THREE.MeshToonMaterial({ color: '#9a9a9a', gradientMap: gradMap, transparent: true, opacity: 0.8, flatShading: true }), { parent: street, ol: 0, cast: false }); FX.smoke.push(s); }
  FX.debris = [];
  for (let i = 0; i < 14; i++) FX.debris.push(mk(G.ico(0.15 + hash(i + 40) * 0.15, 0), M('#4a3628', { flatShading: true }), { parent: street, ol: 0.01 }));
  // moedas
  FX.coins = [];
  for (let i = 0; i < 110; i++) FX.coins.push(mk(G.cyl(0.19, 0.19, 0.035, 16), M('#f5c518', { emissive: '#7a5a00', emissiveIntensity: 0.4 }), { ol: 0.01 }));
  FX.coins.forEach((c) => scene.add(c));
  // faíscas
  FX.sparks = [];
  for (let i = 0; i < 24; i++) { const s = new THREE.Mesh(G.box(0.04, 0.04, 0.12), new THREE.MeshBasicMaterial({ color: i % 2 ? '#fff176' : '#ffb300' })); scene.add(s); FX.sparks.push(s); }
  FX.dust = [];
  for (let i = 0; i < 6; i++) { const s = mk(G.ico(0.3, 1), new THREE.MeshToonMaterial({ color: '#d8cdb8', gradientMap: gradMap, transparent: true, opacity: 0.8 }), { ol: 0, cast: false }); scene.add(s); FX.dust.push(s); }
}
// objetos que podem virar ouro
regGold('alarm', BR.alarm); regGold('desk', BR.desk); regGold('lamp', BR.lamp); regGold('clock', BR.clock); regGold('bed', BR.bed);
regGold('fridge', KT.fridge); regGold('table', KT.table); regGold('tree', ST.trees[2]); regGold('ball', FX.ball);
regGold('hands', chars.zinho.arms[0].hand.children[0], chars.zinho.arms[1].hand.children[0]);
for (const k of ['sandwich', 'cup', 'cake', 'phone']) regGold(k, chars.zinho.props[k]);
// pilha de barras de ouro
FX.pile = new THREE.Group(); scene.add(FX.pile);
{
  let i = 0;
  for (let layer = 0; layer < 4; layer++) for (let r = 0; r < 4 - layer; r++) for (let c = 0; c < 2; c++) {
    if (i >= 20) break;
    const b = mk(G.box(0.5, 0.16, 0.24), GOLD, { p: [(r - (3 - layer) / 2) * 0.52, 0.08 + layer * 0.17, (c - 0.5) * 0.27], parent: FX.pile, ol: 0.012 });
    b.userData.i = i++;
  }
}
const _box = new THREE.Box3();
FX.wave = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, depthWrite: false }));
scene.add(FX.wave);

// ── mundo abandonado: mato que cresce, fogueira, letras na rua, pratos, marcas na parede ──
FX.weeds = [];
for (let i = 0; i < 160; i++) {
  const x = (hash(i * 3.1) - 0.5) * 70, z = (hash(i * 7.7) - 0.5) * 11;
  const big = hash(i + 0.5) > 0.7;
  const w = mk(big ? G.ico(0.5, 0) : new THREE.ConeGeometry(0.16, 0.7, 5), M(['#4f8f3a', '#5ea544', '#3f7a32'][i % 3], { flatShading: true }), { p: [x, 0, z], ol: big ? 0.015 : 0.01, cast: false });
  w.userData.base = [x, z, big ? 0.35 : 0.3, hash(i + 9)];
  street.add(w); FX.weeds.push(w);
}
FX.fire = new THREE.Group(); scene.add(FX.fire);
for (let i = 0; i < 6; i++) mk(G.cyl(0.05, 0.05, 0.7, 6), M('#6d4c41'), { p: [0, 0.08, 0], r: [Math.PI / 2, i * 0.52, 0], parent: FX.fire, ol: 0.01 });
FX.flames = [0, 1, 2].map((i) => mk(new THREE.ConeGeometry(0.22 - i * 0.05, 0.7 - i * 0.12, 7), new THREE.MeshBasicMaterial({ color: ['#ff7a1a', '#ffb31a', '#fff3a0'][i] }), { p: [0, 0.35, 0], parent: FX.fire, ol: 0 }));
FX.fireGlow = sprite(glowTex('rgba(255,140,40,1)'), 3.5); FX.fireGlow.position.y = 0.5; FX.fire.add(FX.fireGlow);
FX.roadText = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
FX.roadText.rotation.x = -Math.PI / 2; FX.roadText.position.set(-1.3, 0.07, 0); street.add(FX.roadText);
let lastRoadText = null;
function drawRoadText(t) {
  const tex = canvasTex(1400, 360, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = '900 250px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, H / 2 + 10); });
  FX.roadText.material.map?.dispose(); FX.roadText.material.map = tex; FX.roadText.material.needsUpdate = true;
}
FX.plates = [];
for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; FX.plates.push(mk(G.cyl(0.17, 0.14, 0.03, 16), M('#ffffff'), { p: [-2.9 + Math.cos(a) * 0.6, 0.86, 1.8 + Math.sin(a) * 0.6], parent: kitchen, ol: 0.008 })); }
FX.tally = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ transparent: true }));
FX.tally.position.set(-3.78, 1.9, -1.6); FX.tally.rotation.y = Math.PI / 2; bedroom.add(FX.tally);
let lastTally = -1;
function drawTally(n) {
  const tex = canvasTex(480, 300, (g) => {
    g.clearRect(0, 0, 480, 300); g.strokeStyle = 'rgba(30,30,40,0.85)'; g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const grp = Math.floor(i / 5), k = i % 5, gx = 20 + (grp % 8) * 56, gy = 20 + Math.floor(grp / 8) * 70;
      g.beginPath();
      if (k < 4) { g.moveTo(gx + k * 10, gy); g.lineTo(gx + k * 10 + 2, gy + 50); } else { g.moveTo(gx - 6, gy + 40); g.lineTo(gx + 40, gy + 8); }
      g.stroke();
    }
  });
  FX.tally.material.map?.dispose(); FX.tally.material.map = tex; FX.tally.material.needsUpdate = true;
}

// mamute (desenho original, low-poly)
FX.mam = new THREE.Group(); scene.add(FX.mam);
{
  const fur = M('#8a5a34', { flatShading: true }), dark = M('#6d4428', { flatShading: true });
  const body = G.ico(1.6, 1); body.scale(1.0, 0.95, 1.45); mk(body, fur, { p: [0, 2.6, 0], parent: FX.mam, ol: 0.05 });
  const hump = G.ico(1.0, 1); hump.scale(1, 0.8, 1); mk(hump, dark, { p: [0, 3.6, 0.6], parent: FX.mam, ol: 0.04 });
  FX.mamHead = new THREE.Group(); FX.mamHead.position.set(0, 3.1, 2.1); FX.mam.add(FX.mamHead);
  mk(G.ico(0.95, 1), fur, { parent: FX.mamHead, ol: 0.04 });
  for (const sd of [-1, 1]) {
    mk(G.ico(0.5, 0), dark, { p: [sd * 0.85, 0.05, -0.15], s: [0.4, 1, 0.8], parent: FX.mamHead, ol: 0.02 });
    mk(G.sph(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: '#111' }), { p: [sd * 0.45, 0.25, 0.75], parent: FX.mamHead, ol: 0 });
    mk(G.sph(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff' }), { p: [sd * 0.45 - 0.02, 0.29, 0.83], parent: FX.mamHead, ol: 0 });
    const tusk = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 8, 16, Math.PI * 0.9), M('#f6efe0'));
    tusk.position.set(sd * 0.42, -0.65, 0.35); tusk.rotation.set(0, sd * 0.4 - Math.PI / 2, Math.PI); outline(tusk, 0.015); FX.mamHead.add(tusk);
  }
  FX.trunk = [];
  let parent = FX.mamHead, y = -0.55;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Group(); seg.position.set(0, i === 0 ? y : -0.32, i === 0 ? 0.65 : 0); parent.add(seg);
    mk(G.cyl(0.24 - i * 0.025, 0.22 - i * 0.025, 0.36, 8), fur, { p: [0, -0.16, 0], parent: seg, ol: 0.015 });
    FX.trunk.push(seg); parent = seg;
  }
  FX.mamLegs = [];
  for (const [lx, lz] of [[-0.8, 1.1], [0.8, 1.1], [-0.8, -1.2], [0.8, -1.2]]) {
    const p = new THREE.Group(); p.position.set(lx, 2.0, lz); FX.mam.add(p);
    mk(G.cyl(0.42, 0.38, 2.0, 8), fur, { p: [0, -1.0, 0], parent: p, ol: 0.03 });
    mk(G.cyl(0.42, 0.44, 0.2, 8), M('#4e342e'), { p: [0, -1.95, 0], parent: p, ol: 0.015 });
    FX.mamLegs.push(p);
  }
  FX.mamTail = new THREE.Group(); FX.mamTail.position.set(0, 2.8, -2.25); FX.mam.add(FX.mamTail);
  mk(G.cyl(0.06, 0.1, 0.8, 6), dark, { p: [0, -0.4, 0], parent: FX.mamTail, ol: 0.01 });
}

// tiranossauro (desenho original, low-poly)
FX.dino = new THREE.Group(); scene.add(FX.dino);
{
  const sk = M('#4f9a52', { flatShading: true }), belly = M('#c9d98a', { flatShading: true }), dk = M('#3b7a3f', { flatShading: true });
  const body = G.ico(1.3, 1); body.scale(0.95, 1, 1.5); mk(body, sk, { p: [0, 2.9, 0], r: [-0.25, 0, 0], parent: FX.dino, ol: 0.05 });
  const bl = G.ico(1.0, 1); bl.scale(0.8, 0.9, 1.2); mk(bl, belly, { p: [0, 2.6, 0.45], r: [-0.25, 0, 0], parent: FX.dino, ol: 0 });
  FX.dinoNeck = new THREE.Group(); FX.dinoNeck.position.set(0, 3.7, 1.4); FX.dino.add(FX.dinoNeck);
  mk(G.cyl(0.55, 0.7, 1.0, 8), sk, { p: [0, 0.3, 0.2], r: [0.6, 0, 0], parent: FX.dinoNeck, ol: 0.03 });
  FX.dinoHead = new THREE.Group(); FX.dinoHead.position.set(0, 0.9, 0.6); FX.dinoNeck.add(FX.dinoHead);
  const hd = G.box(1.1, 0.75, 1.7); mk(hd, sk, { p: [0, 0.1, 0.55], parent: FX.dinoHead, ol: 0.035 });
  FX.dinoJaw = new THREE.Group(); FX.dinoJaw.position.set(0, -0.25, -0.1); FX.dinoHead.add(FX.dinoJaw);
  mk(G.box(0.95, 0.3, 1.55), belly, { p: [0, -0.12, 0.7], parent: FX.dinoJaw, ol: 0.03 });
  for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
    mk(new THREE.ConeGeometry(0.06, 0.18, 4), M('#fffbe8'), { p: [sd * 0.45, -0.32, 0.25 + i * 0.25], r: [Math.PI, 0, 0], parent: FX.dinoHead, ol: 0 });
  }
  for (const sd of [-1, 1]) {
    mk(G.sph(0.12, 10, 8), M('#fff6c8'), { p: [sd * 0.5, 0.32, 0.45], parent: FX.dinoHead, ol: 0.01 });
    mk(G.sph(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#111' }), { p: [sd * 0.58, 0.33, 0.48], parent: FX.dinoHead, ol: 0 });
    mk(G.box(0.25, 0.08, 0.3), dk, { p: [sd * 0.45, 0.5, 0.4], r: [0, 0, sd * 0.3], parent: FX.dinoHead, ol: 0.01 });
    // bracinhos
    mk(G.cyl(0.09, 0.07, 0.6, 6), sk, { p: [sd * 0.55, 2.9, 1.5], r: [1.1, 0, 0], parent: FX.dino, ol: 0.015 });
  }
  FX.dinoLegs = [];
  for (const sd of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(sd * 0.75, 2.6, -0.2); FX.dino.add(p);
    const th = G.ico(0.6, 1); th.scale(0.8, 1.3, 1.1); mk(th, sk, { p: [0, -0.3, 0], parent: p, ol: 0.03 });
    mk(G.cyl(0.25, 0.2, 1.6, 7), sk, { p: [0, -1.5, -0.2], r: [-0.15, 0, 0], parent: p, ol: 0.025 });
    mk(G.box(0.5, 0.2, 0.8), dk, { p: [0, -2.48, 0.15], parent: p, ol: 0.015 });
    FX.dinoLegs.push(p);
  }
  FX.dinoTail = [];
  let par = FX.dino, tz = -1.6;
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Group(); seg.position.set(0, i === 0 ? 3.0 : 0, i === 0 ? tz : -0.75); par.add(seg);
    mk(G.cyl(0.55 - i * 0.1, 0.45 - i * 0.1, 0.8, 7), sk, { p: [0, 0, -0.35], r: [Math.PI / 2 + 0.12, 0, 0], parent: seg, ol: 0.02 });
    FX.dinoTail.push(seg); par = seg;
  }
}
// o gigante de pedra (histórias "Nesse bairro…"): boneco de blocos enorme, olhos acesos
FX.giant = new THREE.Group(); scene.add(FX.giant);
{
  const st = M('#444b70'), st2 = M('#31375a'), eyeM = new THREE.MeshStandardMaterial({ color: '#ff3b2f', emissive: '#ff2a1a', emissiveIntensity: 3.2 });
  FX.giantEye = eyeM;
  const gb = (w, h, d, m, p, parent, r = 0.4) => mk(G.rbox(w, h, d, r), m, { p, parent, ol: 0 });
  FX.giantBody = new THREE.Group(); FX.giant.add(FX.giantBody);
  FX.giantLegs = [-1, 1].map((sd) => { const pv = new THREE.Group(); pv.position.set(sd * 6, 16, 0); FX.giantBody.add(pv); gb(8, 16, 8, st2, [0, -8, 0], pv); return pv; });
  FX.giantTorso = new THREE.Group(); FX.giantTorso.position.y = 16; FX.giantBody.add(FX.giantTorso);
  gb(20, 20, 10, st, [0, 10, 0], FX.giantTorso, 0.6);
  FX.giantHead = new THREE.Group(); FX.giantHead.position.set(0, 20, 1); FX.giantTorso.add(FX.giantHead);
  gb(13, 11, 10, st2, [0, 6.5, 0], FX.giantHead, 1.4);
  for (const sd of [-1, 1]) mk(G.rbox(2.6, 1.5, 0.6, 0.3), eyeM, { p: [sd * 3, 7.4, 5.1], r: [0, 0, sd * -0.22], parent: FX.giantHead, ol: 0, cast: false });
  for (let i = 0; i < 7; i++) gb(1.1, 1.5, 0.5, M('#8f93b0'), [-4.2 + i * 1.4, 3.2, 5.05], FX.giantHead, 0.2);
  FX.giantArms = [-1, 1].map((sd) => { const pv = new THREE.Group(); pv.position.set(sd * 14, 19, 0); FX.giantTorso.add(pv); gb(7, 24, 7.5, st, [0, -11, 0], pv, 0.5); const h = new THREE.Group(); h.position.y = -25; pv.add(h); return { pv, h }; });
  FX.giantRock = new THREE.Group(); scene.add(FX.giantRock);
  mk(G.ico(1, 1), new THREE.MeshStandardMaterial({ color: '#ffb066', emissive: '#ff7a2a', emissiveIntensity: 4, flatShading: true }), { parent: FX.giantRock, ol: 0, cast: false });
  FX.giantLight = new THREE.PointLight('#ff3b2f', 0, 60); scene.add(FX.giantLight);
}
// a Lua (some no Short "E se a Lua sumisse?")
FX.moon = new THREE.Group(); scene.add(FX.moon);
{
  const mm = new THREE.MeshBasicMaterial({ color: '#f1f3fa', fog: false, transparent: true });
  FX.moonMat = mm;
  mk(G.sph(1, 24, 16), mm, { parent: FX.moon, ol: 0, cast: false });
  for (const [x, y, r] of [[-0.3, 0.3, 0.22], [0.35, -0.2, 0.28], [0.1, 0.45, 0.12], [-0.25, -0.4, 0.15]]) {
    const c = new THREE.Mesh(G.sph(r, 12, 8), new THREE.MeshBasicMaterial({ color: '#c3c8d6', fog: false, transparent: true })); c.position.set(x, y, 0.92); c.scale.z = 0.2; FX.moon.add(c);
  }
  const glow = new THREE.Mesh(G.sph(1.6, 20, 12), new THREE.MeshBasicMaterial({ color: '#b8c6ff', fog: false, transparent: true, opacity: 0.15, depthWrite: false })); FX.moon.add(glow);
}
// orelhão (telefone público brasileiro)
FX.ore = new THREE.Group(); scene.add(FX.ore);
{
  mk(G.cyl(0.07, 0.07, 2.3, 8), M('#5b6470'), { p: [0, 1.15, -0.35], parent: FX.ore, ol: 0.015 });
  const hood = new THREE.SphereGeometry(0.75, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62); hood.scale(1, 1.15, 1);
  mk(hood, M('#f39c12', { side: THREE.DoubleSide }), { p: [0, 1.65, 0], r: [-0.25, 0, 0], parent: FX.ore, ol: 0.03 });
  mk(G.box(0.38, 0.55, 0.2), M('#2d6ff0'), { p: [0, 1.5, -0.2], parent: FX.ore, ol: 0.015 });
  mk(G.box(0.08, 0.32, 0.1), M('#222'), { p: [0.12, 1.55, -0.05], parent: FX.ore, ol: 0 });
}
function hideFx() {
  FX.dino.visible = false; FX.moon.visible = false; FX.giant.visible = false; FX.giantRock.visible = false; FX.giantLight.intensity = 0; FX.ore.visible = false;
  FX.mam.visible = false; FX.wave.visible = false;
  FX.weeds.forEach((w) => { w.visible = false; });
  FX.fire.visible = false; FX.roadText.visible = false; FX.tally.visible = false;
  FX.plates.forEach((p) => { p.visible = false; });
  ST.car1.position.set(-28, 0, -1.8); ST.car1.rotation.set(0, 0, 0);
  FX.pile.visible = false;
  ST.car2.position.set(-38, 0, 1.8);
  FX.ball.visible = FX.card.visible = FX.cloud.visible = FX.bolt.visible = FX.bus.visible = FX.cat.visible = false;
  FX.mirror.visible = FX.meteor.visible = FX.crater.visible = false;
  FX.rainAll.visible = FX.rainCloud.visible = false;
  ST.ladder.visible = false; ST.net.position.x = 33.6;
  for (const arr of [FX.sparkles, FX.trail, FX.smoke, FX.debris, FX.coins, FX.sparks, FX.shards, FX.dust]) arr.forEach((o) => { o.visible = false; });
  FX.dogs.forEach((d) => { d.g.visible = false; if (d.g.parent === scene) { street.add(d.g); d.g.scale.setScalar(1); } });
  CL.paper.visible = false;
  KT.door.rotation.set(0, 0, 0); KT.door.position.set(3.15, 1.05, -2.53);
  fxLight.intensity = 0; fxLight2.intensity = 0;
}
function updateRain(line, center, radius, height, t, opacity, square = true) {
  const n = line.userData.n, a = line.geometry.attributes.position.array;
  for (let i = 0; i < n; i++) {
    let x, z;
    if (square) { x = center.x + (hash(i) - 0.5) * 2 * radius; z = center.z + (hash(i + 0.5) - 0.5) * 2 * radius; }
    else { const r = Math.sqrt(hash(i)) * radius, th = hash(i + 0.3) * 6.283; x = center.x + Math.cos(th) * r; z = center.z + Math.sin(th) * r; }
    const y = center.y - ((t * 9 + hash(i + 0.7) * height) % height);
    a.set([x, y, z, x - 0.03, y - 0.45, z], i * 6);
  }
  line.geometry.attributes.position.needsUpdate = true;
  line.material.opacity = opacity;
  line.visible = true;
}
function boltGeometry(from, to, seed) {
  const pts = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const p = from.clone().lerp(to, i / n);
    if (i > 0 && i < n) { p.x += (hash(seed + i) - 0.5) * 0.9; p.z += (hash(seed + i + 20) - 0.5) * 0.5; }
    pts.push(p);
  }
  const pos = [];
  const w = 0.09;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[i + 1];
    pos.push(a.x - w, a.y, a.z, a.x + w, a.y, a.z, b.x + w, b.y, b.z, a.x - w, a.y, a.z, b.x + w, b.y, b.z, b.x - w, b.y, b.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
function meteorPos(p) {
  const S = V(85, 75, -170), E = V(10, 0.6, -9.5);
  const k = Math.pow(clamp(p), 2.3);
  const m = S.clone().lerp(E, k);
  m.y += Math.sin(k * Math.PI) * 6;
  return m;
}

// ───────────────────────── overlays HTML ─────────────────────────
const $ = (id) => document.getElementById(id);
const ICON = {
  sono: '<svg viewBox="0 0 24 24"><path fill="#b9a6ff" d="M14.5 2.5A9.5 9.5 0 1 0 21.5 17 7.6 7.6 0 0 1 14.5 2.5z"/><text x="17" y="9" font-size="7" font-weight="900" fill="#fff">z</text></svg>',
  lua: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#e8ecf5"/><circle cx="9" cy="9" r="2" fill="#b9c0cf"/><circle cx="15" cy="14" r="2.6" fill="#b9c0cf"/></svg>',
  caos: '<svg viewBox="0 0 24 24"><path fill="#ff5c8a" d="M13 1 4 14h7l-2 9 11-14h-7z"/></svg>',
  fome: '<svg viewBox="0 0 24 24"><path fill="#ff9a3c" d="M15.5 2a6.5 6.5 0 0 0-6.2 8.5L3.6 16.2a2.2 2.2 0 1 0 1.9 3.8 2.2 2.2 0 1 0 3.8 1.9l5.7-5.7A6.5 6.5 0 1 0 15.5 2z"/><circle cx="15.5" cy="8.5" r="2" fill="#ffd2a6"/></svg>',
  pessoas: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4" fill="#e8e8f0"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z" fill="#e8e8f0"/></svg>',
  ouro: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffd23f" stroke="#a87400" stroke-width="2"/><text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="900" fill="#a87400" font-family="Inter">$</text></svg>',
  azar: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M3 2.5l4.5 5h9L21 2.5V13a9 9 0 0 1-18 0z"/><ellipse cx="8.7" cy="12.5" rx="1.6" ry="2" fill="#ff4d4d"/><ellipse cx="15.3" cy="12.5" rx="1.6" ry="2" fill="#ff4d4d"/><path d="M10.5 16.5h3l-1.5 1.5z" fill="#ff8a8a"/></svg>',
  sorte: '<svg viewBox="0 0 24 24"><path fill="#5dff8a" d="M12 1.8l3.1 6.6 7.1.8-5.3 4.9 1.5 7.1L12 17.6l-6.4 3.6 1.5-7.1L1.8 9.2l7.1-.8z"/></svg>',
};
const fmtMult = (n) => n.toLocaleString('pt-BR');

// ───────────────────────── linha do tempo ─────────────────────────
let TL = null;
function shotAt(T) {
  const s = TL.shots;
  let lo = 0, hi = s.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (s[mid].start <= T) lo = mid; else hi = mid - 1; }
  return lo;
}
let lastBoard = null, lastHudKey = null, lastDigital = null;

function applyTod(name, flash = 0) {
  const d = TOD[name];
  skyU.top.value.set(d.top); skyU.bot.value.set(d.bot);
  hemi.color.set(d.hs); hemi.groundColor.set(d.hg); hemi.intensity = d.hi + flash * 2.5;
  sun.color.set(d.sc); sun.intensity = d.si + flash * 2;
  fill.intensity = d.fill;
  // alta qualidade: a luz do ambiente acompanha a hora do dia (à noite quase some)
  if (HQ) scene.environmentIntensity = Math.min(1, d.hi / 1.4) ** 3;
  // alta qualidade: noite de rua mais escura (as cores ficavam com cara de dia)
  if (HQ && d.lamps) { const k = 0.7; hemi.intensity *= k; sun.intensity *= k; fill.intensity *= k; }
  if (d.fog) { scene.fog.color.set(d.fog); scene.fog.near = d.fogN; scene.fog.far = d.fogF; } else { scene.fog.near = 1000; scene.fog.far = 2000; }
  return d;
}

function render(T) {
  const idx = shotAt(T), shot = TL.shots[idx], prev = TL.shots[idx - 1];
  const lt = T - shot.start, u = clamp(lt / shot.dur);
  const fx = shot.fx || {};
  const fr = Math.floor((T - shot.vstart) * TL.fps);
  const amp = fr >= 0 && fr < shot.env.length ? shot.env[fr] : 0;
  const speaker = WHO[shot.who];

  // cenário
  for (const [k, g] of Object.entries(sets)) g.visible = k === shot.set;
  hideFx();

  let impactShakeExtra = 0;
  // relâmpagos
  let flash = 0;
  const bolts = fx.cloud?.bolts || [];
  for (const b of bolts) { const dt = lt - b * shot.dur; if (dt >= 0 && dt < 0.35) flash = Math.max(flash, (dt < 0.08 ? 1 : 0.4) * (1 - dt / 0.35)); }
  const tod = applyTod(shot.tod, flash);
  if (shot.set === 'metropole') { if (shot.traffic) MET.cars.forEach((c) => { let z = c.z0 + c.dir * c.sp * T; z = ((z + 150) % 300 + 300) % 300 - 150; c.g.position.z = z; });
    const on = tod.lamps ? 1 : 0; MET.lit.forEach((m) => { m.emissiveIntensity = on ? 0.8 : 0.04; }); MET.bulbM.emissiveIntensity = on ? 4 : 0.3;
    MET.lamps.forEach((l) => { l.intensity = on ? 60 : 0; }); }
  else MET.lamps.forEach((l) => { l.intensity = 0; });
  if (bloom) { const nt = tod.lamps || shot.tod === 'cave' || shot.tod === 'horror'; bloom.strength = nt ? 0.55 : 0.14; bloom.threshold = nt ? 0.75 : 0.97; bloom.radius = nt ? 0.6 : 0.4; }
  if (shot.set === 'bedroom') { BR.glass.color.set(tod.lamps ? '#16264f' : '#9fd8f5'); BR.moon.visible = !!tod.lamps; }
  if (shot.set === 'praca') {
    PR.water.position.y = 0.66 + Math.sin(T * 3) * 0.01; PR.jet.scale.y = 1 + Math.sin(T * 9) * 0.08; PR.falls.forEach((f, i) => { f.scale.y = 1 + Math.sin(T * 7 + i) * 0.06; });
    const off = fx.blackout !== undefined && lt > fx.blackout * shot.dur, flick = shot.tod === 'horror' && hash(Math.floor(T * 11)) < 0.18;
    PR.bulbs.forEach((b, i) => { b.material.emissiveIntensity = off ? 0 : tod.lamps ? (flick && i % 2 ? 0.4 : 3) : 0.3; });
    const dr = fx.door || {}, op = Array.isArray(dr.open) ? lerp(dr.open[0], dr.open[1], smooth(u * 1.3)) : (dr.open ?? 0);
    PR.doorHinge.rotation.y = -op * 1.7; PR.doorGlow.material.emissiveIntensity = (1.1 + Math.sin(T * 2.5) * 0.4) * (1 - op * 0.8) * (dr.knock ? 1 + 2 * Math.max(0, Math.sin(lt * 9)) : 1);
    PR.chains.forEach((r, i) => { r.visible = i < (dr.chains ?? 3); });
    PR.buttons.visible = !!fx.buttons;
    if (fx.buttons) PR.btn.forEach((b, i) => { const n = i + 1, bt = fx.buttons, on = (bt.pressed || []).includes(n), pk = bt.press === n ? clamp((u - (bt.at ?? 0.25)) / 0.12) : 0, rel = bt.press === n ? clamp((u - (bt.at ?? 0.25) - 0.2) / 0.15) : 0;
      b.cap.position.y = 1.17 - 0.12 * pk * (1 - rel); const glow = on ? 1.2 : bt.press === n ? 0.25 + 3.5 * pk * (1 - 0.6 * rel) : 0.25 + 0.15 * Math.sin(T * 3 + i);
      b.cm.emissiveIntensity = glow; b.light.intensity = (on ? 6 : 0) + (bt.press === n ? 30 * pk * (1 - 0.5 * rel) : 0); });
    if (PR.chests) { const ch = fx.chests; PR.chests.visible = !!ch;
      if (ch) PR.chestFx.forEach((f, i) => { const n = i + 1, k = (ch.opened || []).includes(n) ? 0.35 : ch.open === n ? Math.sin(Math.PI * clamp((u - (ch.at ?? 0.2)) / 0.75)) : 0;
        f.glow.scale.setScalar(0.1 + 5.5 * k); f.glow.material.opacity = k; f.light.intensity = 30 * k; f.tag.position.y = 2.0 + Math.sin(T * 3 + i) * 0.06; f.c.position.y = ch.open === n ? Math.abs(Math.sin(T * 18)) * 0.05 * k : 0; }); }
    PR.doorLight.intensity = (shot.tod === 'horror' || shot.tod === 'night') ? 26 * (1 + (dr.knock ? Math.max(0, Math.sin(lt * 9)) : 0)) : 0;
  }
  if (shot.set === 'domain') {
    const d = shot.domain || {}, ap = clamp(lt / 0.6);                 // abre o domínio no começo do plano
    skyU.top.value.set(d.top ?? '#000010'); skyU.bot.value.set(d.bot ?? '#1a1440');
    scene.fog.color.set(d.bot ?? '#1a1440'); scene.fog.near = 30; scene.fog.far = 140;
    hemi.color.set(d.light ?? '#ffffff'); hemi.groundColor.set(d.floor ?? '#222'); hemi.intensity = 1.1; sun.color.set(d.light ?? '#ffffff'); sun.intensity = 1.4; fill.intensity = 0.6;
    if (HQ) scene.environmentIntensity = 0.35;
    DM.floorM.color.set(d.floor ?? '#15121f'); DM.lineM.emissive.set(d.line ?? '#a98bff'); DM.cubeM.emissive.set(d.cube ?? d.line ?? '#a98bff');
    for (const k of ['void', 'temple', 'volcano', 'hands', 'beach', 'shadow', 'swords', 'slot', 'court', 'moon', 'sphere', 'womb', 'doors']) DM[k].visible = d.deco === k;
    DM.cubes.forEach((c) => { const q = c.userData, a = q.a + T * q.sp; c.visible = d.cubes !== false; c.position.set(Math.cos(a) * q.r, q.y * ap + Math.sin(T + q.a) * 0.4, Math.sin(a) * q.r - 4); c.rotation.set(T * q.sp * 2, T * q.sp * 3, 0); c.scale.setScalar(q.sz * ap); });
    if (d.deco === 'beach') DM.fish.forEach((f, i) => { const a = T * 0.8 + i * 0.7; f.position.set(Math.cos(a) * (6 + i % 5 * 3), 3 + Math.sin(T * 2 + i) * 1.5 + (i % 3) * 2, Math.sin(a) * (6 + i % 5 * 3) - 6); f.rotation.y = -a; });
    if (d.deco === 'slot') DM.lights.forEach((l, i) => { l.material.emissiveIntensity = (Math.floor(T * 6) + i) % 3 === 0 ? 5 : 1; });
    if (d.deco === 'womb') DM.pods.forEach((p, i) => { p.scale.setScalar(1 + Math.sin(T * 3 + i) * 0.08); });
    if (d.deco === 'sphere') DM.ball.position.y = 9 + Math.sin(T * 1.5) * 0.6;
    if (d.deco === 'doors') DM.doorList.forEach((dr, i) => { // open: n (abre neste plano a partir de 'at'), opened: [n…] já abertas
      const k = (d.opened || []).includes(i + 1) ? 1 : d.open === i + 1 ? smooth(clamp((u - (d.at ?? 0.15)) / 0.3)) : 0;
      dr.hinge.rotation.y = -k * 1.9; dr.glow.material.emissiveIntensity = k * 3.5;
    });
  }

  // luzes da rua (apagão)
  let lamps = tod.lamps;
  if (fx.blackout !== undefined) {
    const dt = lt - fx.blackout * shot.dur;
    lamps = dt < 0 ? 1 : dt < 0.5 ? (hash(Math.floor(dt * 20)) > 0.5 ? 1 : 0) : 0;
  }
  lampMat.color.set(lamps ? '#fff3b8' : '#5b6068');
  lampGlows.forEach((g) => { g.visible = !!lamps && shot.set === 'street'; });
  winMat.emissiveIntensity = tod.win * (lamps ? 1 : 0.05);

  // atores: posição
  const pos = {};
  for (const [n, c] of Object.entries(chars)) { c.root.visible = false; if (c.fbx?.cape) c.fbx.cape.visible = false; if (c.fbx?.halo) c.fbx.halo.visible = false; }
  // seq: [[u, {a, r, e, p, to, mv...}], ...] troca a ação a meio do plano (u = fração do plano);
  // mv: [u0, u1] janela da deslocação p→to. O tempo das animações recomeça em cada troca.
  const LT0 = {};
  const actors = Object.fromEntries(Object.entries(shot.actors || {}).map(([n, s0]) => {
    if (!s0.seq) { LT0[n] = 0; return [n, s0]; }
    let r = { ...s0 }, t0 = 0; for (const [uk, o] of s0.seq) if (u >= uk) { r = { ...r, ...o }; t0 = uk * shot.dur; }
    LT0[n] = t0; return [n, r]; }));
  const moveK = (spec) => {
    if (!spec.to) return 0;
    if (spec.mv) return clamp((u - spec.mv[0]) / Math.max(0.01, spec.mv[1] - spec.mv[0]));
    const end = spec.a === 'trip' ? 0.45 : 1;
    return clamp(u / end);
  };
  for (const [n, s] of Object.entries(actors)) {
    const k = moveK(s);
    pos[n] = s.to ? [lerp(s.p[0], s.to[0], k), lerp(s.p[1], s.to[1], k)] : s.p;
  }
  for (const [n, s] of Object.entries(actors)) {
    const c = chars[n]; if (!c) continue;
    c.root.visible = true;
    const k = moveK(s);
    let [x, z] = pos[n];
    let ry = 0;
    const moving = !!s.to && k > 0 && k < 1;
    const loco = /^(walk|run|carry|creep)$/.test(s.a || '');
    if (s.to && loco) ry = Math.atan2(s.to[0] - s.p[0], s.to[1] - s.p[1]);
    else if (s.r !== undefined) ry = s.r * D2R;
    else if (s.look && pos[s.look]) ry = Math.atan2(pos[s.look][0] - x, pos[s.look][1] - z);
    else if (Array.isArray(s.look)) ry = Math.atan2(s.look[0] - x, s.look[1] - z);
    else if (s.to) ry = Math.atan2(s.to[0] - s.p[0], s.to[1] - s.p[1]);
    let y = groundY(shot.set, x, z);
    if (s.a === 'lie') { y = 0.9; z += 0.6; }
    if (s.a === 'sitbed') { y = 0.6; z -= 0.9; }
    // lift: altura extra (m) — número ou [de, até] ao longo do plano; flutua com um leve balanço (gravidade zero)
    if (s.lift !== undefined) { const L = Array.isArray(s.lift) ? lerp(s.lift[0], s.lift[1], smooth(u)) : s.lift; y += L + (L > 0.05 ? Math.sin(T * 1.7 + c.seed) * 0.06 : 0); }
    c.root.position.set(x, y, z);
    c.root.rotation.set(0, ry, 0);
    const dist = s.to ? Math.hypot(s.to[0] - s.p[0], s.to[1] - s.p[1]) * k : 0;
    const talking = speaker === n;
    if (c.fbx) fbxPose(c, s.a || 'idle', lt - (LT0[n] || 0), !!s.to && k > 0 && k < 1);
    else pose(c, s.a || 'idle', { t: T, lt, u, amp: talking ? amp : 0, talking, walkPhase: dist * (s.a === 'run' ? 3.2 : 4.2), moving, style2: !!shot.style2 });
    c.root.rotation.y = ry;
    // tilt: inclinação/rodopio em graus — número ou [de, até] (ex. a girar no ar)
    if (s.tilt !== undefined) { const tl = Array.isArray(s.tilt) ? lerp(s.tilt[0], s.tilt[1], smooth(u)) : s.tilt; c.root.rotation.z = tl * D2R; } else c.root.rotation.z = 0;
    if (!c.fbx) setFace(c, s.e || 'neutral', talking ? amp : 0, T, shot.wink !== undefined && u > shot.wink && n === 'zinho');
    for (const [pk, pm] of Object.entries(c.props)) pm.visible = pk === 'cane' ? true : s.prop === pk;
  }
  scene.updateMatrixWorld();
  const headOf = (n) => chars[n].head.getWorldPosition(V());
  const handOf = (n, i = 1) => chars[n].arms[i].hand.getWorldPosition(V());

  // ─── efeitos ───
  if (fx.ladder) ST.ladder.visible = true;
  ST.jucaGlass.visible = true; ST.jucaBroken.visible = false; ST.jucaBoards.visible = false;
  const day = shot.hud ? shot.hud[1] : -1;
  if (fx.windowBroken || (shot.set === 'street' && shot.hud && shot.hud[0] === 'azar' && day >= 4 && !fx.windowBreak)) {
    ST.jucaGlass.visible = false; ST.jucaBroken.visible = true; ST.jucaBoards.visible = day >= 5;
  }
  if (fx.ball) {
    FX.ball.visible = true;
    let p;
    if (fx.ball === 'goal') {
      const a = 0.25, b = 0.45;
      if (u < a) p = V(23.35, 0.14, 12.15);
      else if (u < b) { const k = (u - a) / (b - a); p = V(lerp(23.35, 33.1, k), 0.14 + Math.sin(k * Math.PI) * 1.1 + k * 0.6, lerp(12.15, 12.7, k)); }
      else { const k = clamp((u - b) / 0.15); p = V(33.1 + 0.3 * k, lerp(0.74, 0.14, easeOut(k)), 12.7); ST.net.position.x = 33.6 + 0.25 * pulse(u, b, b + 0.2); }
      if (u > b) for (let i = 0; i < 8; i++) { const s = FX.sparkles[i]; s.visible = true; const k = (u - b) * 3 + hash(i) * 0.3; s.position.set(33 + Math.sin(i) * k, 1.2 + k * hash(i + 2), 12.7 + Math.cos(i * 2) * k); s.material.opacity = clamp(1 - k); }
    } else if (fx.ball === 'post') {
      const k1 = [0.18, 0.42], k2 = [0.42, 0.62];
      if (u < k1[0]) p = V(23.35, 0.14, 12.15);
      else if (u < k1[1]) { const k = (u - k1[0]) / (k1[1] - k1[0]); p = V(lerp(23.35, 32.45, k), 0.14 + Math.sin(k * Math.PI) * 0.9 + k * 0.8, lerp(12.15, 14.7, k)); }
      else if (u < k2[1]) { const k = (u - k2[0]) / (k2[1] - k2[0]); p = V(lerp(32.45, 23.2, k), 0.94 + Math.sin(k * Math.PI) * 1.2 + k * 0.6, lerp(14.7, 12.0, k)); }
      else { const k = clamp((u - k2[1]) / 0.3); p = V(lerp(23.2, 20.5, k), 1.54 + Math.sin(k * Math.PI) * 1.4 - k * 1.4, lerp(12, 10.5, k)); }
    } else if (fx.ball === 'stuck') {
      p = V(23.35, 0.14, 12.15);
    } else {
      const k = clamp(u / 0.55);
      p = V(lerp(21, 12.7, k), 3.5 + Math.sin(k * Math.PI) * 1.5 - k * 1.8, lerp(12, 9, k));
      if (u > 0.55) FX.ball.visible = false;
    }
    FX.ball.position.copy(p); FX.ball.rotation.set(T * 9, T * 5, 0);
  }
  if (fx.windowBreak !== undefined) {
    const dt = lt - fx.windowBreak * shot.dur;
    if (dt > 0) {
      ST.jucaGlass.visible = false; ST.jucaBroken.visible = true;
      FX.shards.forEach((s, i) => {
        s.visible = true;
        const vx = 0.5 + hash(i) * 1.5, vy = 1 + hash(i + 3) * 2, vz = (hash(i + 5) - 0.5) * 2.5;
        const tt = Math.min(dt, 1.2);
        s.position.set(12.6 + vx * tt, Math.max(0.03, 1.75 + vy * tt - 4.9 * tt * tt), 9 + vz * tt);
        s.rotation.set(tt * 8 * hash(i + 1), tt * 6, 0);
      });
    }
  }
  if (fx.card) {
    const h = handOf('zinho', 1), h2 = handOf('zinho', 0);
    FX.card.visible = true;
    FX.card.position.set((h.x + h2.x) / 2, (h.y + h2.y) / 2 + 0.25 + Math.sin(T * 2) * 0.03, (h.z + h2.z) / 2 + 0.1);
    FX.card.rotation.set(0, chars.zinho.root.rotation.y + Math.sin(T * 1.5) * 0.25, 0);
    FX.sparkles.forEach((s, i) => {
      s.visible = true; const a = T * 1.5 + i * 0.8;
      s.position.copy(FX.card.position).add(V(Math.cos(a) * 0.45, Math.sin(a * 1.3) * 0.4, Math.sin(a) * 0.2));
      const tw = 0.5 + 0.5 * Math.sin(T * 9 + i * 2); s.scale.setScalar(0.08 + 0.18 * tw); s.material.opacity = tw;
    });
  }
  if (fx.rainAll !== undefined) {
    const k = clamp((u - fx.rainAll) / 0.08);
    if (k > 0) {
      const c = camera.position.clone();
      updateRain(FX.rainAll, V(chars.zinho.root.position.x, 12, chars.zinho.root.position.z + 3), 14, 14, T, 0.7 * k);
      applyTod('day'); hemi.intensity *= 1 - 0.35 * k; sun.intensity *= 1 - 0.6 * k;
      skyU.top.value.lerp(new THREE.Color('#6d7685'), k); skyU.bot.value.lerp(new THREE.Color('#aab0ba'), k);
    }
  }
  if (fx.cloud) {
    const cl = fx.cloud, from = cl.from ?? 0;
    const k = smooth((u - from) / 0.15);
    if (k > 0) {
      FX.cloud.visible = true;
      const hp = headOf('zinho');
      const sz = cl.size * (0.4 + 0.6 * k);
      FX.cloud.scale.setScalar(sz);
      const lift = 1.25 + sz * 0.45 + (1 - k) * 3;
      FX.cloud.position.set(hp.x + Math.sin(T * 0.8) * 0.05, hp.y + lift + Math.sin(T * 1.7) * 0.06, hp.z);
      FX.cloudMat.color.set(cl.storm ? '#5d6470' : '#f4f6fa');
      if (cl.rain !== false && (cl.rain || cl.storm) && k > 0.6) updateRain(FX.rainCloud, V(hp.x, hp.y + lift - 0.2 * sz, hp.z), 0.55 * sz, hp.y + lift - 0.25, T, 0.85, false);
      for (const b of bolts) {
        const dt = lt - b * shot.dur;
        if (dt >= 0 && dt < 0.18) {
          FX.bolt.visible = true;
          const tgt = V(hp.x + (hash(b * 10) - 0.5) * 3 + 1.4, 0, hp.z + (hash(b * 20) - 0.5) * 2);
          FX.bolt.geometry.dispose(); FX.bolt.geometry = boltGeometry(V(hp.x, hp.y + lift - 0.3, hp.z), tgt, b * 100);
          fxLight.color.set('#dfe8ff'); fxLight.intensity = 40; fxLight.position.copy(tgt).add(V(0, 1.5, 0));
        }
      }
      if (cl.thunder !== undefined && u > cl.thunder) FX.cloudMat.color.set(Math.floor(T * 14) % 2 ? '#6d7480' : '#f4f6fa');
    }
  }
  if (fx.bus) {
    const k = clamp((u - 0.15) / 0.55);
    FX.bus.visible = k > 0 && k < 1;
    FX.bus.position.set(lerp(-45, 45, k), 0, -1.5);
  }
  if (fx.dust) FX.dust.forEach((d, i) => {
    const k = clamp(u * 1.6 - i * 0.08); if (k <= 0 || k >= 1) return;
    d.visible = true; d.position.set(-3.5 + i * 0.5, 0.25 + k * 0.4, 2.8 + hash(i) * 1.2); d.scale.setScalar(0.4 + k * 1.2); d.material.opacity = 0.7 * (1 - k);
  });
  if (fx.cat) {
    const [a, b] = fx.cat, k = clamp((u - 0.12) / 0.7);
    FX.cat.visible = true;
    FX.cat.position.set(lerp(a[0], b[0], k), groundY('street', 0, lerp(a[1], b[1], k)), lerp(a[1], b[1], k));
    FX.cat.rotation.y = k < 1 ? Math.atan2(b[0] - a[0], b[1] - a[1]) : Math.atan2(camera.position.x - FX.cat.position.x, camera.position.z - FX.cat.position.z);
    const moving = k > 0 && k < 1;
    FX.catLegs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(T * 12 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.5 : 0; });
    FX.catTail.rotation.z = Math.sin(T * 3) * 0.4;
  }
  if (fx.mirror !== undefined) {
    const juca = chars.juca;
    juca.root.add(FX.mirror); FX.mirror.position.set(0, 1.0, 0.5); FX.mirror.visible = true;
    const dt = lt - fx.mirror * shot.dur;
    FX.mirrorGlass.visible = dt < 0;
    if (dt >= 0) {
      scene.updateMatrixWorld();
      const c0 = FX.mirror.getWorldPosition(V());
      FX.shards.forEach((s, i) => {
        s.visible = true;
        const vx = (hash(i) - 0.5) * 2.4, vy = hash(i + 3) * 2.5, vz = (hash(i + 5) - 0.5) * 2.4;
        const tt = Math.min(dt, 1.0);
        s.position.set(c0.x + vx * tt, Math.max(0.15, c0.y + (hash(i + 9) - 0.5) * 0.8 + vy * tt - 4.9 * tt * tt), c0.z + vz * tt);
        s.rotation.set(tt * 9 * hash(i + 1), tt * 7, tt * 3);
      });
    }
  } else if (FX.mirror.parent) FX.mirror.parent.remove(FX.mirror);
  if (fx.shards) FX.shards.forEach((s, i) => {
    s.visible = true;
    s.position.set(-11.6 + (hash(i) - 0.5) * 2.4, 0.14, -5.3 + (hash(i + 5) - 0.5) * 1.6);
    s.rotation.set(-Math.PI / 2, 0, hash(i + 2) * 6);
  });
  if (fx.paper !== undefined) {
    CL.paper.visible = true;
    const k = smooth((u - (fx.paper - 0.2)) / 0.2);
    const from = handOf('prof', 1), to = V(0, 0.83, 0.85);
    CL.paper.position.copy(from.lerp(to, k)); CL.paper.position.y += Math.sin(k * Math.PI) * 0.4;
    CL.paper.rotation.set(0, (1 - k) * 4, 0);
  }
  if (fx.dog) { const d = FX.dogs[0], m = fx.dog; if (d.g.parent !== scene) scene.add(d.g); d.g.visible = true; d.g.scale.setScalar(m.s ?? 1.3); d.g.position.set(m.p[0], 0, m.p[1]); d.g.rotation.y = (m.r ?? 0) * D2R;
    d.legs.forEach((l) => { l.rotation.x = 0; }); d.head.position.y = 0.72 + Math.abs(Math.sin(T * 6)) * 0.03; d.g.rotation.z = m.wag ? Math.sin(T * 14) * 0.03 : 0; }
  if (fx.dogs) {
    const zp = chars.zinho.root.position;
    FX.dogs.forEach((d, i) => {
      d.g.visible = true;
      if (fx.dogs.idle) {
        d.g.position.set(-20.5 + i * 0.3, 0, -1.4 + i * 1.5);
        d.g.rotation.y = Math.atan2(zp.x - d.g.position.x, zp.z - d.g.position.z);
        d.legs.forEach((l) => { l.rotation.x = 0; });
        d.head.position.y = 0.72 + Math.abs(Math.sin(T * 8 + i)) * 0.04;
        d.tail.rotation.z = Math.sin(T * 10 + i) * 0.4;
      } else {
        const sp = actors.zinho; const dir = V(sp.to[0] - sp.p[0], 0, sp.to[1] - sp.p[1]).normalize();
        const back = 1.7 + i * 1.1 + Math.sin(T * 3 + i) * 0.2;
        d.g.position.set(zp.x - dir.x * back + dir.z * (i - 1) * 0.7, Math.abs(Math.sin(T * 14 + i)) * 0.12, zp.z - dir.z * back - dir.x * (i - 1) * 0.7);
        d.g.rotation.y = Math.atan2(dir.x, dir.z);
        d.legs.forEach((l, j) => { l.rotation.x = Math.sin(T * 16 + (j % 2) * Math.PI + (j > 1 ? 1.2 : 0)) * 0.9; });
        d.tail.rotation.z = Math.sin(T * 14 + i) * 0.5;
      }
    });
  }
  if (fx.alarm !== undefined && lt > fx.alarm * shot.dur) {
    const on = Math.floor(T * 4) % 2 === 0;
    ST.car2.userData.lights.forEach((l, i) => { l.material.color.set(on ? (i % 2 ? '#ff3b3b' : '#ffd36b') : '#555'); });
    fxLight2.position.set(-3, 3.2, -5.6); // alarme da casa vizinha
    fxLight2.intensity = on ? 30 : 0;
  } else ST.car2.userData.lights.forEach((l, i) => { l.material.color.set(i % 2 ? '#c0392b' : '#ffe9a8'); });
  if (fx.meteor) {
    const p = lerp(fx.meteor[0], fx.meteor[1], u);
    if (p < 0.985) {
      const m = meteorPos(p);
      FX.meteor.visible = true; FX.meteor.position.copy(m);
      FX.meteor.rotation.set(T * 2, T * 3, 0);
      FX.meteorGlow.scale.setScalar(26 + Math.sin(T * 20) * 2);
      FX.trail.forEach((s, i) => { s.visible = true; s.position.copy(meteorPos(Math.max(0, p - (i + 1) * 0.012))); });
      fxLight.color.set('#ff9a4a'); fxLight.position.copy(m); fxLight.intensity = 30 + 600 * Math.pow(p, 4); fxLight.distance = 200;
      skyU.bot.value.lerp(new THREE.Color('#ff8a50'), 0.5 * Math.pow(p, 2));
    }
  }
  if (fx.meteorGlow !== undefined) {
    const v = fx.meteorGlow + u * 0.15;
    fxLight.color.set('#ff9440'); fxLight.position.set(2, 6, -12); fxLight.distance = 60;
    fxLight.intensity = (120 + Math.sin(T * 25) * 15) * v;
    skyU.top.value.lerp(new THREE.Color('#ff7a3a'), 0.5 * v); skyU.bot.value.lerp(new THREE.Color('#ffb070'), 0.6 * v);
  }
  let impactShake = 0, flashOv = flash * 0.25;
  // ─── efeitos genéricos (vídeo longo): funcionam em qualquer cenário e posição ───
  // fx.throw = [{ shape: 'box'|'bus'|'piano'|'coin'|'rock', from: [x,y,z], to: [x,y,z], at: [t0,t1] (fração do plano), size: [w,h,d], color, arc: m, spin }]
  // fx.boom  = [{ p: [x,y,z], at, size }]   explosão com clarão, fumo e destroços
  // fx.bolt  = [{ from: [x,y,z], to: [x,y,z], at: [t0,t1] }]   raio
  // fx.lasers = { p: [x,y,z], w, h, n, color }   grelha de lasers
  // shot.news = 'TEXTO'   barra de telejornal (BREAKING NEWS)
  GX.throws.forEach((o) => { o.visible = false; }); Object.values(GX.models).forEach((m) => { m.visible = false; }); GX.booms.forEach((b) => { b.visible = false; }); GX.bolts.forEach((b) => { b.visible = false; }); GX.lasers.visible = false;
  (fx.throw || []).forEach((t, i) => {
    const o = GX.throws[i]; if (!o) return;
    const [t0, t1] = t.at || [0, 1], k = clamp((u - t0) / Math.max(0.01, t1 - t0));
    if (u < t0) return;
    if (o.userData.mat) o.material = o.userData.mat;
    o.visible = true; const sz = t.size || (t.shape === 'bus' ? [2.6, 3, 11] : t.shape === 'piano' ? [1.6, 1.3, 1.6] : t.shape === 'coin' ? [0.5, 0.06, 0.5] : [2, 2, 2]);
    o.scale.set(...sz); o.material.color.set(t.color || (t.shape === 'bus' ? '#f2b632' : t.shape === 'piano' ? '#111111' : t.shape === 'coin' ? '#e0b030' : '#9a9a9a'));
    o.material.emissive?.set(t.glow ? (t.color || '#ffffff') : t.shape === 'coin' && !t.color ? '#6b4700' : '#000000');
    const f = t.from, d = t.to, arc = t.arc ?? 3;
    o.position.set(lerp(f[0], d[0], k), lerp(f[1], d[1], k) + Math.sin(k * Math.PI) * arc, lerp(f[2], d[2], k));
    const sp = (t.spin ?? 1) * (k < 1 ? 1 : 0);
    o.rotation.set(k * 4 * sp, k * 3 * sp, k * 2 * sp);
    o.geometry = t.shape === 'coin' ? GX.cylG : t.shape === 'banana' ? GX.banG : GX.boxG;
    if (t.shape === 'banana') { o.scale.setScalar(0.16); o.material.color.set('#f2d23c'); }
    if (t.shape === 'building' && MET.facade) { if (!GX.bldM) GX.bldM = new THREE.MeshStandardMaterial({ map: MET.facade.map.clone(), roughness: 0.8 });
      GX.bldM.map.needsUpdate = true; GX.bldM.map.repeat.set(sz[0] / 8, sz[1] / 16); o.userData.mat ??= o.material; o.material = GX.bldM; }
    else if (o.userData.mat) o.material = o.userData.mat;
    const mdl = GX.models[t.shape];
    if (mdl) { o.visible = false; mdl.visible = true; mdl.position.copy(o.position); mdl.rotation.copy(o.rotation); }
  });
  (fx.boom || []).forEach((b, i) => {
    const g = GX.booms[i]; if (!g) return;
    const dt = lt - (b.at ?? 0) * shot.dur; if (dt < 0) return;
    g.visible = true; g.position.set(...b.p); const sc = b.size ?? 1;
    g.children.forEach((c, j) => {
      const kk = clamp(dt / 2.5 + hash(j) * 0.05), a = hash(j + 3) * 6.28, up = hash(j + 9);
      if (j < 8) { c.position.set(Math.cos(a) * kk * 2.2 * sc, (0.4 + kk * (1.5 + up * 3)) * sc, Math.sin(a) * kk * 2.2 * sc); c.scale.setScalar((0.5 + kk * 1.8) * sc); c.material.opacity = 0.9 * (1 - kk * 0.8); }
      else { const tt = Math.min(dt, 1.4), v = (3 + up * 5) * sc; c.position.set(Math.cos(a) * v * tt * 0.5, Math.max(0.1, (5 + up * 6) * tt - 4.9 * tt * tt) * sc, Math.sin(a) * v * tt * 0.5); c.rotation.set(tt * 5, tt * 4, 0); }
    });
    flashOv = Math.max(flashOv, clamp(1 - dt / 0.5) * 0.3); impactShake = Math.max(impactShake, clamp(1 - dt / 1.6) * 0.45 * sc);
  });
  (fx.bolt || []).forEach((b, i) => {
    const m = GX.bolts[i]; if (!m) return;
    const [t0, t1] = b.at || [0.3, 0.45]; if (u < t0 || u > t1) return;
    m.visible = true; const pts = [], n = 14, seed = Math.floor(T * 20) + i * 7;
    for (let j = 0; j <= n; j++) { const k = j / n, jit = j === 0 || j === n ? 0 : 0.6;
      pts.push(new THREE.Vector3(lerp(b.from[0], b.to[0], k) + (hash(seed + j) - 0.5) * jit, lerp(b.from[1], b.to[1], k), lerp(b.from[2], b.to[2], k) + (hash(seed + j + 50) - 0.5) * jit)); }
    m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.07, 5, false);
    flashOv = Math.max(flashOv, 0.55); fxLight.color.set('#cfe3ff'); fxLight.position.set(...b.to); fxLight.position.y += 2; fxLight.intensity = 300; fxLight.distance = 40;
  });
  if (fx.lasers) { const L = fx.lasers; GX.lasers.visible = true; GX.lasers.position.set(...L.p);
    GX.lasers.children.forEach((c, j) => { const on = j < (L.n ?? 8); c.visible = on; c.scale.x = L.w ?? 8; c.position.y = ((j + 0.5) / (L.n ?? 8)) * (L.h ?? 3) + Math.sin(T * 2 + j) * 0.15; c.material.color.set(L.color || '#ff2a2a'); }); }
  { const nb = document.getElementById('news') || (() => { const d = document.createElement('div'); d.id = 'news';
      d.style.cssText = 'position:absolute;left:0;right:0;bottom:9vh;z-index:6;display:none;font-family:Inter,DejaVu Sans,sans-serif';
      d.innerHTML = '<div style="display:inline-block;background:#c0392b;color:#fff;font:900 3.2vh Inter,sans-serif;padding:0.8vh 1.6vw;letter-spacing:.06em">BREAKING NEWS</div><div id="newsT" style="background:rgba(10,12,20,.9);color:#fff;font:700 2.8vh Inter,sans-serif;padding:1vh 1.6vw"></div>';
      document.getElementById('stage').appendChild(d); return d; })();
    nb.style.display = shot.news ? 'block' : 'none'; if (shot.news) document.getElementById('newsT').textContent = shot.news; }
  if (fx.impact !== undefined) {
    const dt = lt - fx.impact * shot.dur;
    if (dt >= 0) {
      FX.crater.visible = true;
      flashOv = Math.max(flashOv, clamp(1 - dt / 0.9));
      impactShake = clamp(1 - dt / 2.2) * 0.6;
      FX.smoke.forEach((s, i) => {
        s.visible = true; const k = clamp(dt / 4 + hash(i) * 0.1);
        const a = hash(i + 4) * 6.28;
        s.position.set(10 + Math.cos(a) * k * 4, 0.6 + k * (3 + hash(i) * 4), -9.5 + Math.sin(a) * k * 3);
        s.scale.setScalar(0.6 + k * 2.4); s.material.opacity = 0.85 * (1 - k * 0.7);
      });
      FX.debris.forEach((d, i) => {
        d.visible = true; const tt = Math.min(dt, 1.6), a = hash(i) * 6.28, v = 3 + hash(i + 1) * 5;
        d.position.set(10 + Math.cos(a) * v * tt * 0.6, Math.max(0.12, 0.5 + (6 + hash(i + 2) * 5) * tt - 4.9 * tt * tt), -9.5 + Math.sin(a) * v * tt * 0.6);
        d.rotation.set(tt * 5, tt * 4, 0);
      });
      fxLight.color.set('#ffb36b'); fxLight.position.set(10, 3, -9.5); fxLight.intensity = 400 * clamp(1 - dt / 1.5) + 40; fxLight.distance = 60;
    }
  }
  if (fx.crater) {
    FX.crater.visible = true;
    FX.crystal.rotation.y = T * 0.6; FX.crystal.position.y = 0.6 + Math.sin(T * 2) * 0.05;
    FX.crystalGlow.scale.setScalar(4.5 + Math.sin(T * 4) * 0.6);
    fxLight.color.set('#7ef9ff'); fxLight.position.set(10, 1.5, -9.5); fxLight.intensity = 5 + Math.sin(T * 4) * 1; fxLight.distance = 14;
    FX.sparkles.forEach((s, i) => {
      s.visible = true; const a = T * 0.8 + i * 0.9;
      s.position.set(10 + Math.cos(a) * (0.8 + hash(i)), 0.8 + ((T * 0.4 + hash(i)) % 1) * 2, -9.5 + Math.sin(a) * (0.8 + hash(i)));
      const tw = 0.5 + 0.5 * Math.sin(T * 7 + i * 2); s.scale.setScalar(0.1 + 0.2 * tw); s.material.opacity = tw;
    });
  }
  if (fx.smoke) FX.smoke.forEach((s, i) => {
    s.visible = true; const k = ((T * 0.08 + hash(i)) % 1);
    s.position.set(10 + Math.sin(i * 2.1) * 1.5, 0.5 + k * 5, -9.8 + Math.cos(i * 1.7) * 1.2);
    s.scale.setScalar(0.5 + k * 1.6); s.material.opacity = 0.55 * (1 - k);
  });
  if (fx.fridge !== undefined || fx.fridgeOpen) {
    const k = fx.fridgeOpen ? 1 : smooth((u - (fx.fridge - 0.12)) / 0.12);
    const fallK = fx.fridgeOpen ? 1 : smooth((u - fx.fridge) / 0.08);
    KT.door.rotation.y = -1.4 * k * (1 - fallK);
    if (fallK > 0) {
      KT.door.position.set(lerp(3.15, 3.1, fallK), lerp(1.05, 0.1, fallK), lerp(-2.53, -1.4, fallK));
      KT.door.rotation.x = -Math.PI / 2 * fallK;
    }
  }
  if (fx.sparks) for (const su of fx.sparks) {
    const dt = lt - su * shot.dur;
    if (dt >= 0 && dt < 0.5) {
      const h = handOf('zinho', 1);
      FX.sparks.forEach((s, i) => {
        s.visible = true; const v = V(hash(i) - 0.5, hash(i + 1) * 0.8, hash(i + 2) - 0.5).multiplyScalar(4);
        s.position.copy(h).addScaledVector(v, dt); s.position.y -= 3 * dt * dt; s.lookAt(s.position.clone().add(v));
      });
      fxLight.color.set('#fff2a0'); fxLight.position.copy(h); fxLight.intensity = 20 * (1 - dt / 0.5); fxLight.distance = 8;
    }
  }
  if (fx.coins) FX.coins.forEach((c, i) => {
    c.visible = true;
    const hp = chars.zinho.root.position;
    const y = 7 - ((T * 1.6 + hash(i) * 8) % 8);
    c.position.set(hp.x + (hash(i + 1) - 0.5) * 8, y, hp.z + (hash(i + 2) - 0.5) * 5 + 0.5);
    c.rotation.set(T * 3 + i, T * 2, Math.PI / 2);
  });
  if (fx.clock) {
    const h = lerp(fx.clock[0], fx.clock[1], smooth(u / 0.8));
    BR.minHand.rotation.z = -(h % 1) * Math.PI * 2;
    BR.hourHand.rotation.z = -((h % 12) / 12) * Math.PI * 2;
    const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60 + 1e-6);
    const txt = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    if (txt !== lastDigital) {
      lastDigital = txt;
      const { g, c } = BR.digital.userData;
      g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#ff3030'; g.font = '700 92px JetBrains Mono, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(txt, c.width / 2, c.height / 2 + 4); BR.digital.needsUpdate = true;
    }
  } else {
    BR.minHand.rotation.z = -Math.PI * 0.3; BR.hourHand.rotation.z = -Math.PI * 0.7;
  }
  if (shot.set === 'classroom' && shot.board !== lastBoard) { lastBoard = shot.board; drawBoard(shot.board); }

  // ─── Short: mamute, capim, estilo ───
  if (fx.dino) {
    const m = fx.dino, k = m.to ? smooth((u - (m.t0 ?? 0)) / ((m.t1 ?? 1) - (m.t0 ?? 0))) : 0;
    const x = m.to ? lerp(m.p[0], m.to[0], k) : m.p[0], z = m.to ? lerp(m.p[1], m.to[1], k) : m.p[1];
    FX.dino.visible = true; FX.dino.position.set(x, 0, z); FX.dino.scale.setScalar(m.s ?? 1);
    FX.dino.rotation.y = (m.r ?? (m.to ? Math.atan2(m.to[0] - m.p[0], m.to[1] - m.p[1]) / D2R : 0)) * D2R;
    const moving = m.to && k > 0 && k < 1, sp = m.a === 'run' ? 10 : 4.5;
    FX.dinoLegs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(T * sp + i * Math.PI) * (m.a === 'run' ? 0.7 : 0.35) : 0; });
    FX.dino.position.y = moving ? Math.abs(Math.sin(T * sp)) * (m.a === 'run' ? 0.3 : 0.1) : 0;
    const roar = m.a === 'roar' ? pulse(u, m.ru ?? 0.2, (m.ru ?? 0.2) + 0.6) : 0;
    FX.dinoNeck.rotation.x = -0.3 * roar + Math.sin(T * 1.5) * 0.05;
    FX.dinoJaw.rotation.x = 0.7 * roar + (m.a === 'chew' ? Math.abs(Math.sin(T * 6)) * 0.3 : 0.05);
    FX.dinoTail.forEach((sg, i) => { sg.rotation.y = Math.sin(T * 2 - i * 0.6) * 0.12; sg.rotation.x = 0.06; });
    if (roar > 0.3) impactShakeExtra = Math.max(impactShakeExtra, 0.1 * roar);
  }
  if (fx.giant) {
    // fx.giant = { p: [x, z], to: [x, z], r: graus, s: escala, raise: 0..1 ou [de, até] (braço direito ao céu), look: graus da cabeça, rock: fração do plano em que a pedra chega à mão, held: true (pedra já na mão) }
    const m = fx.giant, k = m.to ? smooth(u) : 0, sc = m.s ?? 0.5;
    const gx = m.to ? lerp(m.p[0], m.to[0], k) : m.p[0], gz = m.to ? lerp(m.p[1], m.to[1], k) : m.p[1];
    const step = m.to ? Math.sin(T * 2.2) : 0;
    FX.giant.visible = true; FX.giant.scale.setScalar(sc); FX.giant.position.set(gx, m.y ?? 0, gz); FX.giant.rotation.y = (m.r ?? 0) * D2R;
    FX.giantBody.position.y = Math.abs(step) * 0.8; FX.giantBody.rotation.z = step * 0.03;
    FX.giantLegs[0].rotation.x = step * 0.35; FX.giantLegs[1].rotation.x = -step * 0.35;
    FX.giantTorso.rotation.x = Math.sin(T * 0.8) * 0.015 + (m.bow ?? 0);
    const raise = Array.isArray(m.raise) ? lerp(m.raise[0], m.raise[1], smooth(u * 1.4)) : (m.raise ?? 0);
    FX.giantArms[0].pv.rotation.set(-step * 0.25 - 0.1, 0, -0.12);
    FX.giantArms[1].pv.rotation.set(step * 0.25 - 0.1 - raise * 0.5, 0, 0.12 + raise * 2.75);
    FX.giantHead.rotation.set(-(m.up ?? raise) * 0.45, (m.look ?? 0) * D2R, 0);
    FX.giantEye.emissiveIntensity = 3.0 + Math.sin(T * 5) * 0.5;
    FX.giantEye.color.set(m.eye ?? '#ff3b2f'); FX.giantEye.emissive.set(m.eye ?? '#ff2a1a'); FX.giantLight.color.set(m.eye ?? '#ff3b2f'); // eye: cor dos olhos (outros gigantes)
    FX.giantHead.getWorldPosition(FX.giantLight.position); FX.giantLight.position.y += 4 * sc; FX.giantLight.position.z += 8 * sc; FX.giantLight.intensity = 260 * sc; FX.giantLight.distance = 70;
    if (m.rock !== undefined || m.held) {
      const hp = V(); FX.giantArms[1].h.getWorldPosition(hp);
      const q = m.held ? 1 : clamp((u - m.rock + 0.3) / 0.3), from = hp.clone().add(V(34, 62, 14));
      if (q > 0) {
        FX.giantRock.visible = true; FX.giantRock.position.lerpVectors(from, hp, q * q); FX.giantRock.scale.setScalar(2.4 * sc * 2); FX.giantRock.rotation.set(T * 2, T * 3, 0);
        fxLight.color.set('#ff9a4a'); fxLight.position.copy(FX.giantRock.position); fxLight.distance = 160; fxLight.intensity = m.held ? 220 : 120 + 900 * q * q;
        if (!m.held && q >= 1) impactShakeExtra = Math.max(impactShakeExtra, 0.12 * clamp(1 - (u - m.rock) * shot.dur / 0.6));
      }
    }
    if (m.throw !== undefined) { // throw: fração do plano em que ele lança a pedra que tem na mão
      const hp = V(); FX.giantArms[1].h.getWorldPosition(hp);
      const q = clamp((u - m.throw) / 0.4), d = m.throwDir ?? [40, 45, 30];
      if (q < 1) {
        FX.giantRock.visible = true; FX.giantRock.position.copy(hp).add(V(d[0], d[1], d[2]).multiplyScalar(q * (2 - q) * sc * 2)); FX.giantRock.scale.setScalar(2.4 * sc * 2); FX.giantRock.rotation.set(T * 2, T * 3, 0);
        fxLight.color.set('#ff9a4a'); fxLight.position.copy(FX.giantRock.position); fxLight.distance = 120; fxLight.intensity = 200;
      }
    }
  }
  if (fx.moon) {
    // fx.moon = { at: [x, y, z] relativo à câmara (direção no céu), r: raio, gone: fração do plano em que some }
    const m = fx.moon, g = m.gone !== undefined ? clamp((u - m.gone) / 0.12) : 0;
    FX.moon.visible = g < 1; FX.moon.position.copy(camera.position).add(V(...m.at)); FX.moon.scale.setScalar((m.r ?? 6) * (1 - 0.3 * g));
    FX.moon.lookAt(camera.position);
    FX.moon.traverse((o) => { if (o.material) o.material.opacity = (o === FX.moon.children[FX.moon.children.length - 1] ? 0.15 : 1) * (1 - g); });
  }
  if (fx.orelhao) { FX.ore.visible = true; FX.ore.position.set(fx.orelhao[0], groundY(shot.set, fx.orelhao[0], fx.orelhao[1]), fx.orelhao[1]); FX.ore.rotation.y = (fx.orelhao[2] ?? 0) * D2R; }
  if (fx.mammoth) {
    const m = fx.mammoth, k = m.to ? smooth((u - (m.t0 ?? 0)) / ((m.t1 ?? 1) - (m.t0 ?? 0))) : 0;
    const x = m.to ? lerp(m.p[0], m.to[0], k) : m.p[0], z = m.to ? lerp(m.p[1], m.to[1], k) : m.p[1];
    FX.mam.visible = true; FX.mam.position.set(x, 0, z);
    FX.mam.rotation.y = (m.r ?? (m.to ? Math.atan2(m.to[0] - m.p[0], m.to[1] - m.p[1]) / D2R : 0)) * D2R;
    const moving = m.to && k > 0 && k < 1, sp = m.a === 'charge' ? 9 : 4;
    FX.mamLegs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(T * sp + (i === 0 || i === 3 ? 0 : Math.PI)) * (m.a === 'charge' ? 0.55 : 0.3) : 0; });
    FX.mam.position.y = moving ? Math.abs(Math.sin(T * sp)) * (m.a === 'charge' ? 0.25 : 0.08) : 0;
    const roar = m.a === 'roar' ? pulse(u, m.ru ?? 0.2, (m.ru ?? 0.2) + 0.6) : 0;
    FX.mamHead.rotation.x = -0.35 * roar + Math.sin(T * 1.3) * 0.04;
    FX.trunk.forEach((sg, i) => { sg.rotation.x = -roar * 0.45 + Math.sin(T * 2 + i * 0.6) * 0.12 * (1 - roar) + 0.08; sg.rotation.z = Math.sin(T * 1.4 + i) * 0.05; });
    FX.mamTail.rotation.z = Math.sin(T * 3) * 0.3;
    if (roar > 0.3) impactShakeExtra = Math.max(impactShakeExtra, 0.12 * roar);
  }
  if (fx.smokeHands) FX.dust.forEach((d, i) => {
    const h = handOf('zinho', i % 2), k = ((T * 0.9 + i / 6) % 1);
    d.visible = true; d.position.copy(h).add(V(Math.sin(i * 2) * 0.1, 0.1 + k * 0.9, 0.1)); d.scale.setScalar(0.12 + k * 0.35); d.material.opacity = 0.6 * (1 - k);
  });
  if (fx.mammoth && fx.mammoth.a === 'charge' && FX.mam.visible) FX.smoke.forEach((sm, i) => {
    const k = ((T * 1.2 + i / FX.smoke.length) % 1), leg = FX.mamLegs[i % 4].getWorldPosition(V());
    sm.visible = true; sm.position.set(leg.x + (hash(i) - 0.5) * 1.2, 0.3 + k * 1.4, leg.z - k * 1.5 * Math.cos(FX.mam.rotation.y));
    sm.scale.setScalar(0.4 + k * 1.2); sm.material.opacity = 0.55 * (1 - k); sm.material.color.set('#d9c29a');
  });
  if (fx.wave !== undefined && lt >= fx.wave * shot.dur) {
    const h = handOf('zinho', 1), dt = lt - fx.wave * shot.dur, k = (dt % 0.7) / 0.7;
    FX.wave.visible = true; FX.wave.position.copy(h); FX.wave.scale.setScalar(0.3 + k * 6); FX.wave.material.opacity = 0.8 * (1 - k);
    FX.wave.lookAt(camera.position);
  }
  if (shot.set === 'wild') WL.grass.forEach((g) => { g.rotation.z = Math.sin(T * 1.6 + g.userData.h * 9) * 0.12; g.rotation.x = Math.cos(T * 1.2 + g.userData.h * 7) * 0.06; });
  for (const c of Object.values(chars)) c.face.blush.forEach((b) => { b.visible = !!shot.style2 && c.root.visible && !c.cfg.noBlush && !shot.grade; });

  // ─── mundo vazio ───
  stars.visible = ((shot.set === 'street' || shot.set === 'egypt' || shot.set === 'wild' || shot.set === 'praca') && (shot.tod === 'night')) || (shot.set === 'domain' && !!shot.domain?.stars);
  if (fx.overgrow) FX.weeds.forEach((w) => {
    const [x, z, s0, h] = w.userData.base;
    const lv = clamp(fx.overgrow * 1.3 - h * 0.3);
    if (lv <= 0.02) return;
    if (Math.abs(x + 1.7) < 2.2 && z < -4.2) return;
    w.visible = true; w.scale.setScalar(s0 + lv * (0.45 + 0.55 * h)); w.position.set(x, groundY('street', x, z) + 0.15 * lv, z);
    w.rotation.z = Math.sin(T * 1.3 + h * 10) * 0.05;
  });
  if (fx.abandoned) {
    ST.car1.position.set(6.5, 0, 0.9); ST.car1.rotation.y = 0.35;
    ST.car2.position.set(-9, 0, -0.8); ST.car2.rotation.y = Math.PI - 0.5;
    FX.bus.visible = true; FX.bus.position.set(-22, 0, -1.4); FX.bus.rotation.y = 0.12;
  } else { ST.car2.rotation.y = Math.PI; FX.bus.rotation.y = 0; }
  if (fx.fire) {
    FX.fire.visible = true; FX.fire.position.set(fx.fire[0], groundY(shot.set, fx.fire[0], fx.fire[1]), fx.fire[1]);
    const ign = fx.fireIn !== undefined ? smooth((u - fx.fireIn) / 0.12) : 1;
    FX.flames.forEach((f, i) => { f.visible = ign > 0.01; f.scale.set(ign, ign * (0.8 + 0.35 * Math.abs(Math.sin(T * (7 + i * 3) + i))), ign); f.rotation.y = T * (1 + i); });
    FX.fireGlow.visible = ign > 0.01;
    if (fx.fireIn !== undefined && u > fx.fireIn && u < fx.fireIn + 0.2) FX.sparks.forEach((sp, i) => {
      const dt = (u - fx.fireIn) * shot.dur; sp.visible = true;
      const v = V(hash(i) - 0.5, 0.8 + hash(i + 1), hash(i + 2) - 0.5).multiplyScalar(2.4);
      sp.position.set(fx.fire[0] + v.x * dt, 0.3 + v.y * dt - 2 * dt * dt, fx.fire[1] + v.z * dt);
    });
    FX.fireGlow.scale.setScalar(3.2 + Math.sin(T * 11) * 0.3);
    fxLight2.color.set('#ff9a40'); fxLight2.position.set(fx.fire[0], 0.9, fx.fire[1]); fxLight2.intensity = ign * (4 + Math.sin(T * 13) * 0.8 + Math.sin(T * 7.3) * 0.6); fxLight2.distance = 9;
  }
  if (fx.roadText) { FX.roadText.visible = true; if (fx.roadText !== lastRoadText) { lastRoadText = fx.roadText; drawRoadText(fx.roadText); } FX.roadText.material.opacity = clamp(fx.roadIn !== undefined ? (u - fx.roadIn) / 0.25 : 1); }
  if (fx.plates) FX.plates.forEach((p, i) => { p.visible = i < fx.plates; });
  if (fx.tally !== undefined) { FX.tally.visible = true; const n = Array.isArray(fx.tally) ? Math.round(lerp(fx.tally[0], fx.tally[1], smooth(u / 0.8))) : fx.tally; if (n !== lastTally) { lastTally = n; drawTally(n); } }
  if (fx.catAt || fx.catFollow) {
    FX.cat.visible = true;
    const zr = chars.zinho.root;
    let px, pz, ry, moving = false;
    if (fx.catAt) { [px, pz] = fx.catAt; ry = (fx.catAt[2] ?? 0) * D2R; }
    else {
      const a = zr.rotation.y, sp = actors.zinho || {};
      px = zr.position.x + Math.sin(a + 1.9) * 0.75; pz = zr.position.z + Math.cos(a + 1.9) * 0.75; ry = a;
      moving = !!sp.to && u > 0 && u < 1;
    }
    FX.cat.position.set(px, groundY(shot.set, px, pz), pz); FX.cat.rotation.y = ry;
    FX.catLegs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(T * 12 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.5 : 0; });
    FX.catTail.rotation.z = Math.sin(T * 2.5) * 0.45;
  }
  if (fx.dogsFollow) {
    const zr = chars.zinho.root, sp = actors.zinho || {}, moving = !!sp.to && u > 0 && u < 1;
    FX.dogs.forEach((d, i) => {
      d.g.visible = true;
      const a = zr.rotation.y + Math.PI + (i - 1) * 0.6, r = 1.6 + i * 0.35;
      d.g.position.set(zr.position.x + Math.sin(a) * r, moving ? Math.abs(Math.sin(T * 10 + i)) * 0.06 : 0, zr.position.z + Math.cos(a) * r);
      d.g.rotation.y = zr.rotation.y + (moving ? 0 : (i - 1) * 0.5);
      d.legs.forEach((l, j) => { l.rotation.x = moving ? Math.sin(T * 10 + (j % 2) * Math.PI + (j > 1 ? 1.2 : 0)) * 0.6 : 0; });
      d.tail.rotation.z = Math.sin(T * 9 + i) * 0.5;
      d.head.position.y = 0.72;
    });
  }

  // ─── ouro ───
  for (const k of Object.keys(goldables)) setGold(k, false);
  if (fx.gold) {
    let si = 0;
    for (const [k, gu] of Object.entries(fx.gold)) {
      const dt = lt - gu * shot.dur;
      if (dt < 0) continue;
      setGold(k, true);
      if (gu > 0 && dt < 0.9) {
        scene.updateMatrixWorld();
        _box.setFromObject(goldables[k][0]); const ctr = _box.getCenter(V()), size = _box.getSize(V()).length();
        for (let j = 0; j < 8 && si < FX.sparkles.length; j++, si++) {
          const sp = FX.sparkles[si]; sp.visible = true;
          const a = j * 0.785 + T, r = (0.3 + dt * 1.2) * Math.max(0.5, size * 0.4);
          sp.position.set(ctr.x + Math.cos(a) * r, ctr.y + Math.sin(a * 1.7) * r * 0.6, ctr.z + Math.sin(a) * r * 0.5);
          sp.scale.setScalar(0.25 * (1 - dt / 0.9) + 0.05); sp.material.opacity = 1 - dt / 0.9;
        }
        fxLight.color.set('#ffd36b'); fxLight.position.copy(ctr).add(V(0, 0.5, 0.6)); fxLight.intensity = 6 * (1 - dt / 0.9); fxLight.distance = 4;
      }
    }
  }
  if (fx.sparkleHands) FX.sparkles.forEach((sp, i) => {
    if (i % 2) return;
    const h = handOf('zinho', (i >> 1) % 2); sp.visible = true; const a = T * 2 + i;
    sp.position.copy(h).add(V(Math.cos(a) * 0.18, Math.sin(a * 1.3) * 0.18, Math.sin(a) * 0.12));
    const tw = 0.5 + 0.5 * Math.sin(T * 8 + i); sp.scale.setScalar(0.04 + 0.1 * tw); sp.material.opacity = tw;
  });
  if (fx.star) {
    const k = (u - fx.star[0]) / (fx.star[1] - fx.star[0]);
    if (k > 0 && k < 1) {
      const A = V(160, 42, -90), B = V(160, 26, 70), at = (x) => A.clone().lerp(B, clamp(x));
      FX.meteor.visible = true; FX.meteor.position.copy(at(k)); FX.meteor.scale.setScalar(0.5);
      FX.meteorGlow.scale.setScalar(18);
      FX.trail.forEach((sp, i) => { sp.visible = true; sp.position.copy(at(k - (i + 1) * 0.012)); });
    }
  } else FX.meteor.scale.setScalar(1);
  if (fx.goldpile) {
    const [n, gx, gz, where] = fx.goldpile;
    FX.pile.visible = true; FX.pile.position.set(gx, where ? 0 : groundY(shot.set, gx, gz), gz);
    FX.pile.children.forEach((b) => { b.visible = b.userData.i < n; });
  }
  if (fx.stalker) {
    ST.car2.position.set(4.5, 0, 1.8);
    ST.car2.userData.lights.forEach((l, i) => { l.material.color.set(i % 2 ? '#c0392b' : '#fff6c8'); });
  }
  if (fx.phoneLight !== undefined && lt >= fx.phoneLight * shot.dur) {
    // tela do celular acesa: luz branca forte na mão do Zinho
    const h = handOf('zinho', 1), dt = lt - fx.phoneLight * shot.dur;
    fxLight.color.set('#e8f4ff'); fxLight.position.copy(h).add(V(0, 0.2, 0.3)); fxLight.distance = 6;
    fxLight.intensity = (dt < 0.15 ? 14 : 5) + Math.sin(T * 30) * 0.8;
    FX.sparkles.slice(0, 6).forEach((sp, i) => { sp.visible = true; const a = T * 3 + i; sp.position.copy(h).add(V(Math.cos(a) * 0.15, 0.12 + Math.sin(a * 1.5) * 0.1, 0.12)); sp.scale.setScalar(0.06 + 0.05 * Math.sin(T * 9 + i)); });
  }
  if (fx.flashAt !== undefined) { const dt = lt - fx.flashAt * shot.dur; if (dt >= 0) flashOv = Math.max(flashOv, clamp(1 - dt / 1.2)); }

  // ─── câmara ───
  const c = shot.cam;
  let cp, look;
  if (c.pos) {
    const k = smooth(u);
    cp = V(...c.pos).lerp(V(...(c.pos2 || c.pos)), k);
    look = V(...c.look).lerp(V(...(c.look2 || c.look)), k);
  } else {
    const tgt = headOf(c.at);
    const a = chars[c.at].root.rotation.y + (c.yaw || 0) * D2R;
    const d = c.d * (1 - (c.push || 0) * smooth(u));
    cp = V(tgt.x + Math.sin(a) * d, tgt.y + (c.h || 0), tgt.z + Math.cos(a) * d);
    look = tgt.clone(); look.y -= 0.22 * Math.min(1, d / 2.5);
  }
  cp.x += Math.sin(T * 0.7) * 0.025; cp.y += Math.sin(T * 0.9 + 1) * 0.02;
  let shake = (shot.shake || 0) + impactShake + impactShakeExtra;
  if (shake) { cp.x += (hash(Math.floor(T * 30)) - 0.5) * shake; cp.y += (hash(Math.floor(T * 30) + 7) - 0.5) * shake; }
  camera.position.copy(cp); camera.lookAt(look);
  camera.fov = c.fov || 42; camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  stars.position.copy(camera.position);
  for (const w of FX.weeds) if (w.visible && w.position.distanceTo(camera.position) < 1.8) w.visible = false;
  fill.position.copy(camera.position);
  // estilo 2: luz de contorno por trás do assunto + correção de cor
  if (shot.style2) {
    rim.intensity = shot.tod === 'cave' ? 1.6 : 1.3; rim.color.set(shot.tod === 'cave' ? '#ffa860' : '#fff1d6');
    rim.target.position.copy(look); rim.position.copy(look).add(look.clone().sub(camera.position).setY(0).normalize().multiplyScalar(10)).add(V(0, 6, 0));
    renderer.domElement.style.filter = shot.grade || (RETRO ? 'saturate(1.0) contrast(1.06) brightness(1.0)' : 'saturate(1.32) contrast(1.08) brightness(1.03)');
  } else { rim.intensity = 0; renderer.domElement.style.filter = 'none'; }
  // sombra segue o foco
  const dir = V(...tod.dir).normalize();
  sun.target.position.copy(look); sun.position.copy(look).addScaledVector(dir, 40);

  // ─── overlays ───
  const hud = $('hud');
  const showHud = shot.hud && (shot.hudIn === undefined || u >= shot.hudIn);
  hud.style.display = showHud ? 'flex' : 'none';
  if (showHud) {
    const [mode, d, mult] = shot.hud;
    const key = shot.hud.join('|');
    if (key !== lastHudKey) {
      lastHudKey = key;
      hud.className = 'ov ' + mode;
      hud.querySelector('.icon').innerHTML = ICON[mode] || ICON.sorte;
      hud.querySelector('.day').textContent = 'DIA ' + d;
      hud.querySelector('.val').textContent = shot.hud[3] !== undefined ? shot.hud[3] + ' ' + mult : mode === 'fome' ? 'FOME ' + mult : mode === 'pessoas' ? 'PESSOAS NO MUNDO: ' + mult : mode === 'ouro' ? 'OURO ' + mult : (mode === 'azar' ? 'AZAR x' : 'SORTE x') + fmtMult(mult);
    }
    const changed = !prev || !prev.hud || prev.hud.join('|') !== key || shot.hudIn !== undefined;
    const t0 = shot.hudIn !== undefined ? shot.hudIn * shot.dur : 0;
    const k = changed ? clamp((lt - t0) / 0.6) : 1;
    const sc = 1 + 0.35 * Math.sin(Math.PI * k) * (1 - k);
    hud.style.transform = `scale(${sc})`;
    hud.style.filter = changed && k < 0.5 && Math.floor(T * 30) % 2 ? 'hue-rotate(90deg) brightness(1.6)' : 'none';
  }
  $('lb').style.display = shot.letterbox ? 'block' : 'none';
  let fade = 0;
  if (shot.fadeIn) fade = Math.max(fade, 1 - clamp(lt / shot.fadeIn));
  if (shot.fadeOut) fade = Math.max(fade, clamp((lt - (shot.dur - shot.fadeOut)) / shot.fadeOut));
  if (shot.black) fade = 1;
  $('fade').style.opacity = fade;
  const card = $('card');
  if (shot.card) {
    card.style.display = 'flex'; card.classList.toggle('top', !!shot.card.top);
    const ck = shot.card.t + '|' + (shot.card.s || ''); if (card.dataset.k !== ck) { card.innerHTML = `<div class="ct">${shot.card.t}</div>${shot.card.s ? `<div class="cs">${shot.card.s}</div>` : ''}`; card.dataset.k = ck; }
    const a0 = shot.card.at ?? 0.08, k = (a0 === 0 ? 1 : clamp((u - a0) / 0.15)) * (1 - clamp((u - 0.88) / 0.1)); // at: 0 = já visível no 1.º quadro
    card.style.opacity = k; card.style.transform = `translateY(${(1 - k) * 2}vh) scale(${1 + 0.04 * u})`;
  } else card.style.display = 'none';
  const st = $('stamp');
  if (shot.stamp && lt < 1.8) {
    st.style.display = 'block';
    if (st.textContent !== shot.stamp) {
      // ajusta o tamanho para caber sempre na largura do ecrã (formato vertical incluído)
      st.textContent = shot.stamp; st.style.fontSize = ''; st.style.transform = 'none';
      const max = innerWidth * 0.9; let fs = parseFloat(getComputedStyle(st).fontSize);
      while (st.scrollWidth > max && fs > 12) { fs *= 0.92; st.style.fontSize = fs + 'px'; }
    }
    st.className = 'ov' + (/13|10/.test(shot.stamp) ? ' red' : '');
    const sc = lt < 0.18 ? lerp(2.6, 1, easeOut(lt / 0.18)) : 1 + 0.015 * Math.sin(lt * 8);
    st.style.opacity = lt > 1.45 ? 1 - (lt - 1.45) / 0.35 : 1;
    st.style.transform = `translate(-50%, -50%) scale(${sc}) rotate(-4deg)`;
  } else st.style.display = 'none';
  const cap = $('cap');
  if (shot.cap && !shot.endcard) {
    const words = shot.text.replace(/\.\.\./g, '…').split(/\s+/).filter(Boolean);
    const k = clamp((T - shot.vstart) / Math.max(0.3, shot.vdur));
    const cur = Math.min(words.length - 1, Math.floor(k * words.length));
    const vis = T < shot.vstart ? 0 : cur + 1;
    cap.style.display = vis ? 'block' : 'none'; cap.style.top = shot.capY ?? '';
    const st = Math.max(0, cur - (cur % 4)), chunk = words.slice(st, Math.min(words.length, st + 4));
    cap.innerHTML = chunk.map((w, i) => `<span class="${st + i === cur ? 'on' : ''}" style="opacity:${st + i <= cur ? 1 : 0.0}">${w}</span>`).join(' ');
    const pop = st + 0 === cur ? 1 + 0.12 * (1 - clamp(((T - shot.vstart) - cur / words.length * shot.vdur) / 0.12)) : 1;
    cap.style.transform = `translateX(-50%) scale(${pop})`;
  } else cap.style.display = 'none';
  const calc = $('calc');
  if (fx.calc) {
    const n = fx.calc.length, show = Math.min(n, Math.floor(u * (n + 1) * 1.05) + 1);
    calc.innerHTML = fx.calc.slice(0, show).map((s, i) => `<span style="color:${i === n - 1 && show === n ? '#ff4d4d' : '#fff'}">${s}</span>`).join('<span>→</span>');
  } else calc.innerHTML = '';
  $('flash').style.opacity = flashOv;
  const ec = $('endcard');
  if (shot.endcard) {
    ec.style.display = 'flex';
    const html = shot.endcard === 'comment'
      ? `<div class="logo">ZINHO, O <b>SORTUDO</b></div><div class="bubble">${shot.endcardText || 'Comenta “PARTE 2” ↓'}</div>`
      : '<div class="logo">ZINHO, O <b>SORTUDO</b></div><div class="sub">INSCREVA-SE<span class="bell">🔔</span></div>';
    if (ec.dataset.k !== shot.endcard) { ec.innerHTML = html; ec.dataset.k = shot.endcard; }
    const k = easeOut(lt / 0.4);
    ec.style.transform = `translateY(${(1 - k) * 30}vh) scale(${1 + 0.03 * Math.sin(T * 4)})`;
  } else ec.style.display = 'none';

  if (composer) composer.render(); else renderer.render(scene, camera);
}

window.__setup = (tl) => { TL = tl; drawBoard(null); window.__ready = true; return TL.shots.length; };
window.__render = (t) => { render(t); return true; };
// ───────── modelos externos (assets/models, fora do git): espada e Forest Pack ─────────
// pool dos efeitos genéricos (ver "efeitos genéricos" no render)
const GX = { boxG: new THREE.BoxGeometry(1, 1, 1), cylG: new THREE.CylinderGeometry(0.5, 0.5, 1, 24), banG: new THREE.TorusGeometry(1, 0.22, 6, 12, Math.PI * 0.8), models: {} };
GX.throws = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(GX.boxG, new THREE.MeshToonMaterial({ color: '#999', gradientMap: gradMap, emissive: '#000' })); m.castShadow = true; m.visible = false; scene.add(m); return m; });
GX.booms = Array.from({ length: 6 }, () => { const g = new THREE.Group(); g.visible = false; scene.add(g);
  for (let j = 0; j < 8; j++) g.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshBasicMaterial({ color: j % 3 ? '#5a5560' : '#ffb35a', transparent: true, depthWrite: false })));
  for (let j = 0; j < 10; j++) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshToonMaterial({ color: '#7a7470', gradientMap: gradMap })));
  return g; });
GX.bolts = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#e8f2ff' })); m.visible = false; scene.add(m); return m; });
GX.lasers = new THREE.Group(); GX.lasers.visible = false; scene.add(GX.lasers);
for (let j = 0; j < 12; j++) GX.lasers.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: '#ff2a2a' })));
async function loadModels() {
  const ok = (u) => fetch(u, { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
  // espada de cristal: substitui a espada de caixas em todos os personagens
  if (BLOCKY && await ok('/assets/models/sword.obj')) {
    const obj = await new OBJLoader().loadAsync('/assets/models/sword.obj');
    const tex = await new THREE.TextureLoader().loadAsync('/assets/models/sword_diffuse.png'); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#7ff6ff', emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.35 });
    let geo = null; obj.traverse((m) => { if (m.isMesh && !geo) geo = m.geometry; });
    geo.computeBoundingBox(); const bb = geo.boundingBox, h = bb.max.y - bb.min.y, k = 1.35 / h;
    geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + h * 0.1), -(bb.min.z + bb.max.z) / 2); geo.scale(k, k, k); geo.computeVertexNormals();
    for (const c of Object.values(chars)) {
      const sw = c.props.sword; sw.children.filter((o) => o.isMesh).forEach((o) => sw.remove(o));
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.rotation.y = Math.PI / 2; sw.add(m);
    }
  }
  // peças do lobby (assets/models/lobby/*.glb): postes de lanterna, baú, portal de pedra, fonte, árvore, banco, fogueira…
  if (await ok('/assets/models/lobby/lamp.glb')) {
    const LB = {}, gl = new GLTFLoader();
    const tint = { fence: '#8a5a34', bridge: '#9a6a3a', hedge: '#3f9e4d', pine: '#d8d2c4' };
    await Promise.all(['lamp', 'chest', 'portal', 'rock', 'fountain', 'tree', 'pine', 'fence', 'bridge', 'bench', 'campfire', 'hedge', 'fern', 'pebbles', 'grass'].map(async (k) => {
      const g = (await gl.loadAsync(`/assets/models/lobby/${k}.glb`)).scene; g.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(g), c = b.getCenter(V()), w = new THREE.Group(); g.position.set(-c.x, -b.min.y, -c.z); w.add(g);
      g.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (tint[k]) { m.material = m.material.clone(); m.material.color.set(tint[k]); m.material.map = null; } } });
      LB[k] = w; }));
    const put = (set, k, x, z, s = 0.3, r = 0) => { const o = LB[k].clone(); o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = r; set.add(o); return o; };
    // praça: fonte de três andares no lugar da nossa, postes de lanterna nos caminhos, portal de pedra a sul, banco, árvores, baú
    PR.fount.visible = false; put(praca, 'fountain', 0, 0, 0.36);
    for (const d of [15, 21]) for (const sd of [-1, 1]) for (let a = 0; a < 4; a++) { const ca = Math.cos(a * Math.PI / 2), sa = Math.sin(a * Math.PI / 2);
      put(praca, 'lamp', sa * d + ca * sd * 2.4, ca * d - sa * sd * 2.4, 0.3, a * Math.PI / 2 + (sd > 0 ? Math.PI : 0)); }
    put(praca, 'portal', 0, 31, 0.22, Math.PI);
    for (const [x, z, r] of [[-9, -12.6, 0], [9, -12.6, 0], [-9, 12.6, Math.PI], [9, 12.6, Math.PI]]) put(praca, 'bench', x, z, 0.3, r);
    for (const [x, z] of [[-16, -24], [16, -24], [-17, 24], [17, 25], [-26, 9], [25, -9]]) put(praca, 'tree', x, z, 0.26, hash(x) * 6);
    PR.chest = put(praca, 'chest', 6.8, -9.4, 0.3, -0.4);
    // três baús numerados para vídeos de escolha (fx.chests = { open: n, at, opened: [n…] })
    PR.chests = new THREE.Group(); PR.chests.visible = false; praca.add(PR.chests); PR.chestFx = [];
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 1.9, c = put(PR.chests, 'chest', x, 5.2, 0.3, 0);
      const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d');
      cx.fillStyle = ['#e74c3c', '#2f80ed', '#27ae60'][i]; cx.beginPath(); cx.arc(128, 128, 110, 0, 7); cx.fill(); cx.lineWidth = 14; cx.strokeStyle = '#fff'; cx.stroke();
      cx.fillStyle = '#fff'; cx.font = '900 170px Inter, Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(String(i + 1), 128, 140);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthWrite: false })); tag.scale.setScalar(0.62); tag.position.set(x, 2.0, 5.2); PR.chests.add(tag);
      const glow = sprite(glowTex('rgba(255,220,120,1)'), 0.1); glow.position.set(x, 1.0, 5.2); PR.chests.add(glow);
      const light = new THREE.PointLight('#ffd27a', 0, 8); light.position.set(x, 1.4, 6.0); PR.chests.add(light);
      PR.chestFx.push({ tag, glow, light, c }); }
    PR.bridge.visible = false; put(praca, 'bridge', 33, 0, 0.13, Math.PI / 2);
    for (let i = 0; i < 9; i++) for (const sx of [30.8, 35.2]) if (Math.abs(-26 + i * 6.5) > 4) put(praca, 'fence', sx, -26 + i * 6.5, 0.3, Math.PI / 2);
    for (let i = 0; i < 14; i++) { const a = hash(i * 4.4) * Math.PI * 2, r = 13 + hash(i * 1.9) * 10; put(praca, ['fern', 'grass', 'pebbles', 'hedge'][i % 4], Math.cos(a) * r, Math.sin(a) * r, 0.3, hash(i) * 6); }
    // rua: postes de lanterna e árvores do lobby
    for (let i = 0; i < 8; i++) put(street, 'tree', -50 + i * 14 + hash(i) * 4, (i % 2 ? 1 : -1) * (15 + hash(i * 3) * 4), 0.24, hash(i * 7) * 6);
    // campo: fogueira, rochas, fetos e erva, mais um baú escondido
    put(wild, 'campfire', -5, -7, 0.3); put(wild, 'chest', 7, -14, 0.3, 0.5);
    for (let i = 0; i < 26; i++) { const a = hash(i * 2.6) * Math.PI * 2, r = 4 + hash(i * 5.3) * 24; put(wild, ['rock', 'fern', 'grass', 'pebbles', 'hedge'][i % 5], Math.cos(a) * r, Math.sin(a) * r - 8, i % 5 === 0 ? 0.18 : 0.3, hash(i) * 6); }
    for (let i = 0; i < 6; i++) put(wild, 'tree', -30 + i * 12, -30 - hash(i) * 8, 0.26, hash(i * 9) * 6);
    window.__LB = Object.keys(LB);
  }
  // Forest Pack: árvores, rochas e penhascos low-poly, pintados por altura (o pacote veio sem a textura)
  if (!(await ok('/assets/models/trees.fbx'))) return;
  const parts = async (f) => { const o = await new FBXLoader().loadAsync('/assets/models/' + f); o.updateMatrixWorld(true); const out = [];
    o.traverse((m) => { if (!m.isMesh) return; const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox;
      g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(0.025, 0.025, 0.025); g.computeBoundingBox(); out.push(g); });
    out.sort((a, b) => a.boundingBox.min.x - b.boundingBox.min.x); return out; };
  const paint = (g, fn) => { const p = g.attributes.position, h = g.boundingBox.max.y, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { fn(p.getY(i) / h, c, i); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const vm = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
  const [trees, rocks, cliffs] = await Promise.all(['trees.fbx', 'rocks.fbx', 'cliffs.fbx'].map(parts));
  const leaf = ['#4caf50', '#66bb3a', '#3f9e4d', '#2e7d4f'];
  trees.forEach((g, i) => paint(g, (y, c) => c.set(y < 0.3 ? '#7a4b2a' : leaf[i % 4]).offsetHSL(0, 0, (y - 0.6) * 0.12)));
  [...rocks, ...cliffs].forEach((g) => paint(g, (y, c) => c.set('#8e98a3').offsetHSL(0, 0, (y - 0.5) * 0.16)));
  const put = (set, g, x, z, s = 1, r = 0) => { const m = new THREE.Mesh(g, vm); m.position.set(x, groundY(set === street ? 'street' : '', x, z), z); m.scale.setScalar(s); m.rotation.y = r; m.castShadow = m.receiveShadow = true; set.add(m); return m; };
  // rua: arvoredo atrás das casas e penhascos no horizonte
  for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8 + (hash(i * 3.3) - 0.5) * 2, side = i % 2 ? 1 : -1, z = side * (17 + hash(i * 1.7) * 9);
    put(street, trees[i % trees.length], x, z, 0.9 + hash(i * 5.1) * 0.6, hash(i) * 6); }
  for (let i = 0; i < 8; i++) put(street, cliffs[i % cliffs.length], -70 + i * 20, (i % 2 ? 1 : -1) * (55 + hash(i) * 10), 1.6 + hash(i * 2) * 0.8, hash(i * 7) * 6);
  // praça: árvores entre as lojas e à volta, penhascos ao longe
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2 + hash(i * 1.3) * 0.15, r = 24 + hash(i * 3.7) * 14; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z) < 3 || Math.abs(x) < 3 || Math.abs(x - 33) < 3.5) continue; put(praca, trees[i % trees.length], x, z, 0.9 + hash(i * 2.2) * 0.6, hash(i) * 6); }
  for (const [x, z] of [[-20, -6], [20, -7], [-20, 7], [21, 8], [-9, -12.5], [9, 12.5]]) put(praca, trees[(x + z + 99) % trees.length | 0], x, z, 1.0, hash(x) * 6);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = 70 + hash(i) * 10; put(praca, cliffs[i % cliffs.length], Math.cos(a) * r, Math.sin(a) * r, 2.4 + hash(i * 3) * 1.2, hash(i * 5) * 6); }
  // campo: floresta, pedras e penhascos à volta
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2 + hash(i) * 0.2, r = 13 + hash(i * 2.9) * 22; put(wild, trees[i % trees.length], Math.cos(a) * r, Math.sin(a) * r - 10, 0.9 + hash(i * 4.1) * 0.7, hash(i * 9) * 6); }
  for (let i = 0; i < 12; i++) { const a = hash(i * 6.6) * Math.PI * 2, r = 6 + hash(i * 3.1) * 14; put(wild, rocks[i % rocks.length], Math.cos(a) * r, Math.sin(a) * r - 6, 1.5 + hash(i) * 2, hash(i * 2) * 6); }
  for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.95 + i * 0.24, r = 48 + hash(i) * 12; put(wild, cliffs[i % cliffs.length], Math.cos(a) * r, Math.sin(a) * r, 2.2 + hash(i * 3) * 1.2, hash(i * 5) * 6); }
}
// ─── RETRO: texturas de baixa resolução (ambientCG, CC0) aplicadas aos cenários, estilo jogo antigo ───
// Cada material liso é trocado por um com textura (pixels nítidos, NearestFilter), repetida pelo tamanho real da peça.
async function applyRetro() {
  const ok = await fetch('/assets/textures/retro/Grass004.png', { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
  if (!ok) return;
  const TL = new THREE.TextureLoader(), cache = {};
  const tex = async (n) => cache[n] ??= await TL.loadAsync(`/assets/textures/retro/${n}.png`).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.anisotropy = 4; return t; });
  // cor original → [textura, metros por repetição, quanto da cor original fica (0 = textura pura)]
  const byColor = {
    '#86c96b': ['Grass004', 3, 0.35], '#cfc6b6': ['Tiles139', 1.6, 0.1], '#ebe1c6': ['Plaster001', 3, 0.5], '#e3d7b8': ['Plaster001', 3, 0.5],
    '#d8d2c4': ['Concrete034', 2, 0.2], '#c8b89a': ['Rock063', 2, 0.3], '#a8987a': ['Rock063', 2, 0.3], '#8f887c': ['Concrete034', 2, 0.2],
    '#c8553d': ['RoofingTiles013A', 2, 0.55], '#3a5a8a': ['RoofingTiles013A', 2, 0.6], '#b9472f': ['RoofingTiles013A', 2, 0.55], '#8e3b2e': ['RoofingTiles013A', 2, 0.55],
    '#9a6a3a': ['Planks037A', 1.5, 0.3], '#8a5a34': ['Planks037A', 1.5, 0.3], '#6d4528': ['Planks037A', 1.5, 0.3], '#7a4a2a': ['Planks037A', 1.2, 0.3],
    '#a0522d': ['Planks037A', 1.2, 0.3], '#6d4c41': ['Planks037A', 1.2, 0.3], '#d4a373': ['WoodFloor043', 1.2, 0.4], '#2b2f3a': ['Metal049A', 1.5, 0.6],
  };
  const walls = ['#f5deb3', '#9fd3e6', '#f4a7a0', '#a8e0b5', '#f2c14e', '#c9b3e6', '#f0a35e', '#b8d98a'];   // paredes das casas: reboco com a cor da casa
  walls.forEach((c, i) => { byColor[c] = [i % 3 === 0 ? 'Bricks105' : 'PaintedPlaster017', i % 3 === 0 ? 2.2 : 3, i % 3 === 0 ? 0.35 : 0.75]; });
  const white = new THREE.Color('#ffffff'), size = V(), box = new THREE.Box3();
  for (const set of Object.values(sets)) {
    const meshes = []; set.traverse((m) => { if (m.isMesh && m.material && !Array.isArray(m.material)) meshes.push(m); });
    for (const m of meshes) {
      const mat = m.material, hex = '#' + mat.color?.getHexString?.();
      let spec = !mat.map && !mat.transparent && byColor[hex];
      if (!spec && mat.userData?.retro) spec = mat.userData.retro;      // materiais com textura de canvas marcados à mão (calçada da praça)
      if (!spec) continue;
      const [name, tile, keep] = spec, t = (await tex(name)).clone(); t.needsUpdate = true;
      box.setFromObject(m).getSize(size);
      const flat = size.y < Math.min(size.x, size.z) * 0.2;
      t.repeat.set(Math.max(1, (flat ? size.x : Math.max(size.x, size.z)) / tile), Math.max(1, (flat ? size.z : size.y) / tile));
      const nm = mat.clone(); nm.map = t; nm.color = mat.color.clone().lerp(white, 1 - keep);
      if (nm.roughness !== undefined) nm.roughness = 0.95;
      m.material = nm;
    }
  }
}
// ─── RETRO, parte 2: prédios, árvores, carros e adultos realistas (Quaternius, CC0) ───
// Opção escolhida pelo dono (29/11): o Zinho e as crianças ficam como estão (são a marca do canal);
// o mundo e os adultos passam a ser modelos low poly mais realistas, com animações próprias.
const PK = '/assets/packs/';
// os loaders tratam as cores do Blender (já lineares) como sRGB e escurecem-nas duas vezes: desfaz e passa a MeshStandardMaterial
const fixMat = (x) => new THREE.MeshStandardMaterial({ name: x.name, color: x.color.clone().convertLinearToSRGB(), map: x.map || null, roughness: 0.85, metalness: 0, envMapIntensity: 0.3 });
const ADULTS = { mae: 'animatedwomen/FBX/Female_Dress.fbx', prof: 'animatedwomen/FBX/Female_Casual.fbx', rosa: 'animatedwomen/FBX/Female_Alternative.fbx',
  juca: 'animatedmen/FBX/Male_Suit.fbx', tonho: 'animatedmen/FBX/Male_LongSleeve.fbx', ugo: 'animatedmen/FBX/Male_Casual.fbx',
  // vídeo longo "Sorte infinita" (estilo PS1): todas as personagens humanas low poly
  ...(PS1 ? (() => { const U = 'ultimatechars/glTF/';
    // protagonista, herói, médicos e general: os humanos "San Andreas" de que o dono gostou; ninjas e soldados: pacote Ultimate
    return { voce: 'animatedmen/FBX/Male_Casual.fbx', vocesoldado: 'animatedmen/FBX/Male_LongSleeve.fbx', astro: 'animatedmen/FBX/Male_Shirt.fbx',
      cifra: 'animatedmen/FBX/Smooth_Male_LongSleeve.fbx', kaka: 'animatedwomen/FBX/Female_Casual.fbx', general: 'animatedmen/FBX/Male_Suit.fbx',
      tempestade: 'animatedwomen/FBX/Female_Alternative.fbx', guarda: U + 'Soldier_Male.gltf',
      soldado1: U + 'Soldier_Male.gltf', soldado2: U + 'Soldier_Female.gltf', soldado3: U + 'Soldier_Male.gltf',
      ninja1: U + 'Ninja_Male.gltf', ninja2: U + 'Ninja_Female.gltf', ninja3: U + 'Ninja_Sand.gltf', ninja4: U + 'Ninja_Male.gltf', ninja5: U + 'Ninja_Sand.gltf', ninja6: U + 'Ninja_Female.gltf' }; })() : {}) };
// pose do nosso motor → animação do pacote
const CLIP = { idle: 'Idle', talk: 'Idle', hold: 'Idle', sign: 'Idle', hug: 'Idle', reach: 'Idle', point: 'Idle', shrug: 'Idle', shock: 'RecieveHit|Idle',
  angry: 'Idle', threat: 'Idle', kick: 'Punch', punch: 'Punch', slash: 'SwordSlash', swordup: 'SwordSlash', guard: 'Standing|Idle', walk: 'Walk', creep: 'Walk', run: 'Run',
  cheer: 'Victory|Clapping', victory: 'Victory|Clapping', wave: 'Clapping|Victory', sit: 'SitDown|Sitting', sitfloor: 'SitDown|Sitting', sitbed: 'SitDown|Sitting', headdown: 'Defeat|Idle',
  lie: 'Death', trip: 'Death', kickfall: 'Death', jump: 'Jump|RunningJump', roll: 'Roll|RunningJump|Jump', shoot: 'Shoot_OneHanded', defeat: 'Defeat|Idle', hurt: 'RecieveHit|Idle', carry: 'Run_Carry|Run' };
const CAPE_SIDE = -1;  // os FBX Quaternius olham para +fw: a capa vai para -fw (costas)
function fbxPose(c, a, lt, moving) {
  if (!moving && /^(walk|run|carry|creep)$/.test(a)) a = 'idle';
  const cands = (moving ? (a === 'run' || a === 'carry' ? (a === 'carry' ? 'Run_Carry|Run' : 'Run') : a === 'roll' ? 'Roll' : 'Walk') : (CLIP[a] || 'Idle')).split('|');
  let name = cands.find((k) => c.fbx.actions[k]) || 'Idle';
  // os FBX não têm "levar golpe" nem "derrota": usa o início da queda (Death) como recuo, e a queda até meio como joelhos
  let capT = Infinity;
  if (name === 'Idle' && (a === 'hurt' || a === 'shock') && c.fbx.actions.Death) { name = 'Death'; capT = 0.32; }
  if (name === 'Idle' && (a === 'defeat' || a === 'headdown') && c.fbx.actions.Death) { name = 'Death'; capT = 0.55; }
  const act = c.fbx.actions[name] || c.fbx.actions.Idle;
  for (const x of Object.values(c.fbx.actions)) x.weight = x === act ? 1 : 0;
  const once = /Death|Sitting|SitDown|Defeat|Roll|Jump|RecieveHit|Victory|Punch|SwordSlash|Shoot/.test(name);
  act.time = once ? Math.min(lt, capT, act.getClip().duration - 0.01) : lt % act.getClip().duration;
  c.fbx.mixer.update(0);
  c.root.updateMatrixWorld(true);
  const vis = c.root.visible, ry = c.root.rotation.y, fw = V(Math.sin(ry), 0, Math.cos(ry));
  if (c.fbx.cape) { const cp = c.fbx.cape; cp.visible = vis;
    if (vis && c.fbx.chest) { const at = c.fbx.chest.getWorldPosition(V()); cp.position.copy(at).addScaledVector(fw, CAPE_SIDE * 0.22); cp.position.y += 0.28;
      cp.rotation.set(0, ry, 0); cp.rotateX(0.12 + (moving ? 0.55 : 0) + Math.sin(lt * 2.6) * 0.06); cp.rotateZ(c.root.rotation.z);
      const pa = cp.geometry.attributes.position, b0 = c.fbx.capeBase;      // ondular
      for (let i = 0; i < pa.count; i++) { const y = b0[i * 3 + 1], x = b0[i * 3]; pa.array[i * 3 + 2] = b0[i * 3 + 2] + Math.sin(lt * 4 + y * 3 + x * 2) * 0.05 * (-y); }
      pa.needsUpdate = true; } }
  if (c.fbx.halo) { const h = c.fbx.halo; h.visible = vis; if (vis) { const hp = c.head.getWorldPosition(V()); h.position.copy(hp).addScaledVector(fw, CAPE_SIDE * 0.18); h.position.y += 0.1; h.rotation.set(0, ry, 0); h.material.opacity = 0.7 + Math.sin(lt * 3) * 0.2; } }
}
async function retroWorld() {
  const ok = (u) => fetch(u, { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
  if (!(await ok(PK + 'buildings/OBJ/House1.obj'))) return;
  const objCache = {};
  const obj = async (rel) => objCache[rel] ??= (async () => {
    const base = PK + rel, mats = await new MTLLoader().loadAsync(base.replace('.obj', '.mtl')); mats.preload();
    const o = await new OBJLoader().setMaterials(mats).loadAsync(base);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material = Array.isArray(m.material) ? m.material.map(fixMat) : fixMat(m.material); } });
    return o; })();
  // coloca um modelo: largura (x) ou altura pedida, assente no chão, centrado
  const place = async (rel, parent, x, z, { w, h, ry = 0 } = {}) => {
    const o = (await obj(rel)).clone(true), b = new THREE.Box3().setFromObject(o), sz = b.getSize(V());
    const k = w ? w / sz.x : h / sz.y; o.scale.setScalar(k);
    const b2 = new THREE.Box3().setFromObject(o), c = b2.getCenter(V()); o.position.set(-c.x, -b2.min.y, -c.z);
    const g = new THREE.Group(); g.add(o); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); return g;
  };
  // 1) casas → prédios (mantém só as placas das lojas, à frente da fachada nova)
  const PICK = ['buildings/OBJ/Building1_Small.obj', 'buildings/OBJ/Building2_Small.obj', 'simplebuildings/OBJ/Shop.obj', 'buildings/OBJ/Building3_Small.obj',
    'simplebuildings/OBJ/House3.obj', 'buildings/OBJ/House1.obj', 'simplebuildings/OBJ/House2.obj', 'buildings/OBJ/Building4.obj'];
  let i = 0;
  for (const H of HOUSES) {
    if (H.parent !== praca) continue;
    const rel = PICK[i++ % PICK.length];
    for (const ch of H.g.children) if (!ch.userData.keep) ch.visible = false;
    const nb = await place(rel, H.g, 0, 0, { w: H.w * 1.05 });
    const bb = new THREE.Box3().setFromObject(nb.children[0]), sz = bb.getSize(V());   // em coordenadas do mundo (g já está rodado)
    nb.position.z = -0.2;                                                                // fachada fica alinhada com a placa
    for (const ch of H.g.children) if (ch.userData.keep) ch.position.y = Math.min(ch.position.y, Math.max(2.6, sz.y * 0.32));
  }
  // 2) árvores, arbustos, carros estacionados e postes na praça
  for (const [x, z, t] of [[-20, -8, 1], [20, 8, 2], [-21, 10, 3], [21, -11, 4], [-8, 22, 1], [8, -23, 2]]) await place(`simplenature/OBJ/Tree${t}.obj`, praca, x, z, { h: 5.5 + (t % 2), ry: x });
  for (const [x, z, t] of [[-16.5, -12.5, 1], [16.5, 12.5, 2], [-16.5, 12.5, 3]]) await place(`simplenature/OBJ/Bush${t}.obj`, praca, x, z, { h: 1.0 });
  await place('cars/OBJ/NormalCar1.obj', praca, -7.5, -13.2, { w: 1.9, ry: Math.PI / 2 });
  await place('cars/OBJ/Taxi.obj', praca, 9.5, 13.4, { w: 1.9, ry: -Math.PI / 2 });
  await place('publictransport/OBJ/SchoolBus.obj', praca, -10, 23, { h: 3.0, ry: Math.PI / 2 });
  // 2b) metrópole: trânsito parado, táxis, ônibus, semáforos e árvores da praça
  { const P = metropole, lanes = [-6.5, -2.5, 2.5, 6.5], cars = ['cars/OBJ/NormalCar1.obj', 'cars/OBJ/NormalCar2.obj', 'cars/OBJ/Taxi.obj', 'cars/OBJ/SUV.obj', 'cars/OBJ/Cop.obj', 'cars/OBJ/SportsCar.obj'];
    let n = 0;
    for (let z = -150; z <= 150; z += 13) for (const lx of lanes) { if (Math.abs(z) < 26 || hash(n * 3.3 + z) > 0.45) { n++; continue; }
      MET.cars.push({ g: await place(cars[n % cars.length], P, lx, z + hash(n) * 4, { w: 2.0, ry: lx < 0 ? 0 : Math.PI }), z0: z + hash(n) * 4, dir: lx < 0 ? 1 : -1, sp: 9 + hash(n) * 6 }); n++; }
    for (let x = -150; x <= 150; x += 15) for (const lz of lanes) { if (Math.abs(x) < 26 || hash(n * 5.1 + x) > 0.35) { n++; continue; }
      await place(cars[n % cars.length], P, x + hash(n) * 4, lz, { w: 2.0, ry: lz < 0 ? Math.PI / 2 : -Math.PI / 2 }); n++; }
    await place('publictransport/OBJ/Bus.obj', P, -6.5, 40, { h: 3.2 });
    { const bm = await place('publictransport/OBJ/Bus.obj', scene, 0, 0, { h: 3.2 }); bm.visible = false; GX.models.bus = bm; }   // ônibus atirável (fx.throw shape 'bus')
    for (const [x, z, r] of [[11, 11, Math.PI], [-11, 11, Math.PI / 2], [11, -11, -Math.PI / 2], [-11, -11, 0]]) await place('publictransport/OBJ/TrafficLight.obj', P, x, z, { h: 4.5, ry: r });
    for (const [x, z] of [[19, -19], [40, -19], [19, -40], [40, -40], [34, -22]]) await place('simplenature/OBJ/Tree1.obj', P, x, z, { h: 6, ry: x });
  }
  // 3) adultos: corpo novo (FBX com esqueleto e animações) dentro do mesmo "root" — câmara, posição e falas continuam iguais
  const FL = new FBXLoader(), fbxCache = {};
  for (const [n, rel] of Object.entries(ADULTS)) {
    const c = chars[n]; if (!c || !(await ok(PK + rel))) continue;
    const isG = rel.endsWith('.gltf') || rel.endsWith('.glb');
    const src = await (fbxCache[rel] ??= (isG ? new GLTFLoader().loadAsync(PK + rel).then((g) => { g.scene.animations = g.animations; return g.scene; }) : FL.loadAsync(PK + rel)));
    const o = SkeletonUtils.clone(src);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
      if (isG) { m.material = [].concat(m.material).map((x) => { const y = fixMat(x); if (/skin/i.test(x.name) && c.cfg.skin) y.color.set(c.cfg.skin); return y; });
        if (m.material.length === 1) m.material = m.material[0]; return; }
      m.material = [].concat(m.material).map((x) => { const y = fixMat(x), cf = c.cfg, nm = x.name.toLowerCase();
        // cores da personagem original (pele, cabelo, roupa) para continuar reconhecível
        const col = /skin/.test(nm) ? cf.skin : /hair/.test(nm) ? cf.hairColor : /dress/.test(nm) ? (cf.dress || cf.shirt) : /shirt|top|jacket|suit/.test(nm) ? (cf.vest || cf.shirt)
          : /pants|trouser/.test(nm) ? cf.pants : /shoe/.test(nm) ? cf.shoes : null;
        if (col) y.color.set(col); return y; });
      if (m.material.length === 1) m.material = m.material[0]; } });
    // altura igual à do boneco antigo (a cabeça fica onde a câmara espera)
    c.root.updateMatrixWorld(true);
    const oldH = new THREE.Box3().setFromObject(c.body).getSize(V()).y;
    o.updateMatrixWorld(true); const nh = new THREE.Box3().setFromObject(o).getSize(V()).y;
    o.scale.multiplyScalar((oldH * 1.02) / nh);
    // os glTF do pacote Ultimate olham para +z, como os FBX (sem rotação extra)
    c.body.visible = false; c.root.add(o);
    const mixer = new THREE.AnimationMixer(o), actions = {};
    for (const clip of src.animations) { const short = clip.name.split('|').pop().replace(/^(Man|Female)_/, '').replace(/^CharacterArmature\|/, ''); actions[short] = mixer.clipAction(clip); actions[short].play(); actions[short].weight = 0; }
    c.fbx = { o, mixer, actions };
    // capa e auréola dos heróis (distingue quem é herói de quem não é)
    { const pri = (n) => /chest/i.test(n) ? 4 : /upper.?torso|torso/i.test(n) ? 3 : /spine2|spine1/i.test(n) ? 2 : /spine|abdomen/i.test(n) ? 1 : 0; let best = 0;
      o.traverse((b) => { if (b.isBone && pri(b.name) > best) { best = pri(b.name); c.fbx.chest = b; } });
      if (!c.fbx.chest) { const names = []; o.traverse((b) => { if (b.isBone) names.push(b.name); }); console.log('ossos', n, names.slice(0, 12).join(',')); } }
    if (c.cfg.cape) { const g = new THREE.PlaneGeometry(1, 1.45, 6, 12); g.translate(0, -0.725, 0);
      { const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), k = -y / 1.45, x = pa.getX(i) * (0.42 + 0.5 * k); pa.setX(i, x); pa.setZ(i, -x * x * 0.3); } }
      const cm = new THREE.MeshStandardMaterial({ color: c.cfg.cape, side: THREE.DoubleSide, roughness: 0.8 });
      c.fbx.cape = new THREE.Mesh(g, cm); c.fbx.cape.castShadow = true; c.fbx.capeBase = g.attributes.position.array.slice(); scene.add(c.fbx.cape); }
    if (c.cfg.halo) { c.fbx.halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 32), new THREE.MeshBasicMaterial({ color: c.cfg.halo, transparent: true, opacity: 0.9 })); scene.add(c.fbx.halo); }
    // a câmara mira a cabeça do esqueleto novo (o boneco antigo fica escondido e tinha a cabeça mais baixa)
    let hb = null; o.traverse((b) => { if (!hb && b.isBone && /head/i.test(b.name)) hb = b; });
    if (hb) { const g = new THREE.Object3D(); hb.add(g); c.head = g; }
  }
}
loadModels().then(() => (RETRO ? applyRetro().then(retroWorld) : null)).catch((e) => console.error('modelos:', e.message)).finally(() => { window.__loaded = true; });
