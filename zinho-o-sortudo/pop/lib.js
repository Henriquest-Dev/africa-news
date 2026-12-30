// Biblioteca "boneco de vinil": cabeça grande, olhos de pálpebra pesada, plástico macio. Personagens originais.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Q = new URLSearchParams(location.search), W = +(Q.get('w') || 1920), H = Math.round(W * 9 / 16);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, abs, min, max, sign } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const rnd = (i) => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); gl.setSize(W, H);
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 80);
const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const comp = new EffectComposer(gl, rt); comp.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.32, 0.55, 0.86); comp.addPass(bloom); comp.addPass(new OutputPass());
const out = document.getElementById('out'); out.width = W; out.height = H; const g2 = out.getContext('2d');
await Promise.all([document.fonts.load('900 60px Leg', 'ÁÊÃÇ!'), document.fonts.load('700 60px Mao', 'ãê')]);

// ───────── materiais: plástico macio com contraluz colorida (rim) ─────────
const RIM = { a: { value: new THREE.Color('#ff4fd0') }, b: { value: new THREE.Color('#4a6bff') }, k: { value: 0.5 } };
const mats = {};
function M(color, o = {}) {
  const key = color + JSON.stringify(o); if (mats[key]) return mats[key];
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
  if (!o.norim) m.onBeforeCompile = (s) => { s.uniforms.rA = RIM.a; s.uniforms.rB = RIM.b; s.uniforms.rK = RIM.k;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rA,rB;uniform float rK;')
      .replace('#include <opaque_fragment>', 'float rf=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);outgoingLight+=mix(rA,rB,smoothstep(-.35,.35,normal.x))*rf*rK*(.35+diffuseColor.rgb);\n#include <opaque_fragment>'); };
  delete m.norim; return mats[key] = m;
}
const glow = (c, k = 1) => mats['g' + c + k] ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: k > 1 });
const add = (p, geo, mat, x = 0, y = 0, z = 0, o = {}) => { const m = new THREE.Mesh(geo, typeof mat === 'string' ? M(mat) : mat); m.position.set(x, y, z);
  if (o.r) m.rotation.set(...o.r); if (o.s) typeof o.s === 'number' ? m.scale.setScalar(o.s) : m.scale.set(...o.s); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; p.add(m); return m; };
const sph = (r, a = 28, b = 20) => new THREE.SphereGeometry(r, a, b), box = (x, y, z, r = 0.03) => new RoundedBoxGeometry(x, y, z, 3, min(r, x / 2.01, y / 2.01, z / 2.01)), cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 18);
const tube = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, 10);
function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const txt = (g, s, x, y, size, col, al = 'center') => { g.font = `900 ${size}px Leg`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
const panel = (p, w, h, x, y, z, draw, o = {}) => { const px = o.px || 256, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.glow ? new THREE.MeshBasicMaterial({ map: ctex(w * px, h * px, draw), transparent: true, color: new THREE.Color(1, 1, 1).multiplyScalar(o.glow), depthWrite: false }) : new THREE.MeshStandardMaterial({ map: ctex(w * px, h * px, draw), roughness: 0.8, transparent: !!o.alpha }));
  m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); m.receiveShadow = !o.glow; p.add(m); return m; };

// ───────── cabeça: superelipsoide; barba, cabelo e olheiras são cascas que nascem da mesma superfície ─────────
const HA = [0.60, 0.565, 0.53], HP = 2.35;
const surf = (d, k = 0) => { const r = (abs(d.x / HA[0]) ** HP + abs(d.y / HA[1]) ** HP + abs(d.z / HA[2]) ** HP) ** (-1 / HP); return d.clone().multiplyScalar(r + k); };
function shell(off, seg = 72) {   // off(d) = altura da casca acima da pele (negativo = escondida por dentro)
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)), p = g.attributes.position, d = V();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const q = surf(d, off(d)); p.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals(); return g;
}
const faceP = (x, y, k = 0) => { let z = HA[2]; for (let i = 0; i < 8; i++) { z = HA[2] * max(0, 1 - abs(x / HA[0]) ** HP - abs(y / HA[1]) ** HP) ** (1 / HP); } return V(x, y, z + k); };
function facePatch(w, h, cy, k) { const g = new THREE.PlaneGeometry(w, h, 20, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = faceP(p.getX(i), p.getY(i) + cy, k); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; }

const EMO = { // pálpebra de cima (0 aberta, 1 fechada), de baixo, sobrancelha: altura e inclinação (+ = zangada), boca parada
  calmo: [0.44, 0.12, 0, 0.02, 0], serio: [0.48, 0.16, -0.01, 0.14, -0.15], orgulho: [0.52, 0.22, 0.03, -0.06, 0.7], desconfiado: [0.56, 0.34, 0.0, 0.2, -0.4, 0.05],
  susto: [0.02, 0, 0.085, -0.2, -0.3], panico: [-0.1, -0.05, 0.1, -0.34, -0.8], bravo: [0.34, 0.2, -0.045, 0.42, -0.8], feliz: [0.26, 0.3, 0.05, -0.1, 1], doce: [0.36, 0.3, 0.05, -0.3, 0.8],
  culpado: [0.3, 0.1, 0.05, -0.42, -0.5], triste: [0.5, 0.05, 0.03, -0.45, -0.9], canta: [0.66, 0.3, 0.07, -0.3, 0.3], fechado: [1.02, 0.42, 0.0, -0.18, -0.1], medo: [0.06, -0.02, 0.08, -0.42, -0.7], dor: [0.62, 0.36, 0.03, -0.5, -1], firme: [0.36, 0.2, -0.03, 0.24, -0.35], frio: [0.5, 0.26, -0.02, 0.16, 0.3], sorriso: [0.34, 0.34, 0.05, -0.12, 0.9] };
const POSE = { // alvo das mãos (E, D) no referencial do corpo, z para a frente
  solta: [[-0.52, 0.44, 0.2], [0.52, 0.44, 0.2]], palma: [[-0.5, 0.46, 0.24], [0.62, 0.86, 0.42]], palmas: [[-0.66, 0.88, 0.36], [0.66, 0.88, 0.36]], peito: [[-0.5, 0.46, 0.22], [0.14, 0.82, 0.44]],
  aponta: [[-0.5, 0.46, 0.22], [0.5, 1.0, 0.62]], canta: [[-0.8, 1.2, 0.2], [0.17, 1.0, 0.62]], mic: [[-0.52, 0.55, 0.26], [0.17, 0.98, 0.62]], mesa: [[-0.42, 0.66, 0.52], [0.42, 0.66, 0.52]],
  cima: [[-0.72, 1.36, 0.2], [0.72, 1.36, 0.2]], polegar: [[-0.5, 0.46, 0.22], [0.56, 0.96, 0.5]], xicara: [[-0.5, 0.48, 0.24], [0.42, 0.86, 0.52]], prancheta: [[-0.26, 0.72, 0.52], [0.3, 0.68, 0.54]], joelho: [[-0.3, 0.42, 0.55], [0.3, 0.42, 0.55]], violao: [[-0.44, 0.7, 0.4], [0.62, 0.92, 0.44]], cobre: [[-0.46, 1.55, 0.36], [0.46, 1.55, 0.36]], segura: [[-0.3, 0.52, 0.62], [0.32, 0.5, 0.62]], empurra: [[-0.3, 0.95, 0.72], [0.3, 0.95, 0.72]], algema: [[-0.14, 0.52, 0.5], [0.14, 0.52, 0.5]], bolso: [[-0.42, 0.52, 0.24], [0.42, 0.52, 0.24]], morto: [[-0.55, 0.5, 0.0], [0.3, 0.72, 0.36]], ombro: [[-0.5, 0.46, 0.22], [0.66, 1.0, 0.5]], celular: [[-0.5, 0.46, 0.22], [0.22, 0.98, 0.5]], papel: [[-0.2, 0.84, 0.52], [0.2, 0.84, 0.52]] };

const lidGeo = new THREE.SphereGeometry(1, 36, 18, 0, PI * 2, 0, PI / 2);
function character(c) {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); g.add(body); body.add(head); head.position.y = c.hy ?? 1.52;
  const skin = c.skin, C = { c, g, body, head, arms: [], eyes: [], brows: [], legs: [], sits: [], fingerFist: 0 };
  // corpo: tronco em pera + pernas curtas + ténis
  const prof = [[0, 0.36], [0.3, 0.36], [0.37, 0.42], [0.385, 0.55], [0.36, 0.75], [0.31, 0.93], [0.22, 1.03], [0.0, 1.06]].map((p) => new THREE.Vector2(p[0] * (c.fat || 1), p[1]));
  const torso = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(30), 36); add(body, torso, c.shirt, 0, 0, 0, { s: [1, 1, 0.82] });
  for (const s of [-1, 1]) { const lg = new THREE.Group(); lg.position.y = 0.48; g.add(lg); add(lg, cap(0.135, 0.2), c.pants, s * 0.18, -0.2, 0); const sh = new THREE.Group(); sh.position.y = -0.48; lg.add(sh); shoe(sh, s * 0.2, 0, c.shoe); C.legs.push(lg);
    const st = new THREE.Group(); g.add(st); add(st, cap(0.14, 0.34), c.pants, s * 0.2, 0.42, 0.24, { r: [PI / 2, 0, 0] }); add(st, cap(0.125, 0.28), c.pants, s * 0.2, 0.2, 0.46); shoe(st, s * 0.2, 0.48, c.shoe); C.sits.push(st); }
  add(body, cyl(0.17, 0.2, 0.16), skin, 0, 1.06, 0);
  // cabeça
  add(head, shell(() => 0), skin);
  for (const s of [-1, 1]) { add(head, sph(0.13), skin, s * 0.6, -0.03, -0.02, { s: [0.62, 1.05, 0.85] }); add(head, sph(0.07), c.ear || skin, s * 0.645, -0.03, 0.03, { s: [0.5, 1, 0.7] }); }
  add(head, sph(0.1), c.nose || skin, 0, -0.09, HA[2] + 0.035, { s: [1.15 * (c.nk || 1), 0.88, 0.9] });
  // olhos
  const ex = c.ex || 0.225, er = c.er || 0.178;
  add(head, shell((d) => { const q = surf(d); if (d.z < 0) return -0.03; const u = min(Math.hypot((q.x - ex) / (er * 1.28), (q.y - 0.055) / (er * 1.2)), Math.hypot((q.x + ex) / (er * 1.28), (q.y - 0.055) / (er * 1.2))); return lerp(0.014, -0.03, ss(0.8, 1.15, u)); }, 220), c.bag);
  for (const s of [-1, 1]) {
    const e = new THREE.Group(), p = faceP(s * ex, 0.06, -er * 0.42); e.position.copy(p); e.scale.set(1, 1.04, 0.82); head.add(e);
    add(e, sph(er, 36, 26), M(c.white || '#fff4ee', { roughness: 0.22, norim: 1 }), 0, 0, 0, { cast: false });
    const ir = new THREE.Group(); e.add(ir);
    const disc = (r, col, k) => { const gg = new THREE.SphereGeometry(er * k, 28, 10, 0, PI * 2, 0, Math.asin(r / er)); gg.rotateX(PI / 2); add(ir, gg, col, 0, 0, 0, { cast: false }); };
    disc(0.098, M(c.iris || '#4a2a1c', { roughness: 0.2, norim: 1 }), 1.012); disc(0.062, M('#0d0708', { roughness: 0.15, norim: 1 }), 1.022);
    const hl = add(ir, sph(0.024, 12, 10), glow('#ffffff', 1.1), 0.036, 0.042, er * 0.99, { cast: false }); add(ir, sph(0.011, 10, 8), glow('#ffffff', 1), -0.032, -0.036, er * 1.0, { cast: false });
    const lm = M(c.lid, { side: THREE.DoubleSide }), up = add(e, lidGeo, lm, 0, 0, 0, { s: er * 1.06 }), lo = add(e, lidGeo, lm, 0, 0, 0, { s: er * 1.05 });
    if (c.lash) for (let i = 0; i < 3; i++) add(up, new THREE.ConeGeometry(0.055, 0.42, 6), '#1a0f18', s * (0.62 + i * 0.16), 0.12 + i * 0.02, 0.92 - i * 0.2, { r: [0.5, 0, -s * (0.75 + i * 0.25)], cast: false });
    C.eyes.push({ e, ir, up, lo, s });
    const bw = new THREE.Group(); const bp = faceP(s * ex, 0.29, 0.02); bw.position.copy(bp); bw.rotation.y = s * 0.32; head.add(bw);
    add(bw, tube([[-0.15, -0.02, 0], [-0.05, 0.018, 0.012], [0.06, 0.02, 0.012], [0.15, -0.025, 0]], c.bt || 0.036), c.brow); C.brows.push({ g: bw, y: bp.y, s });
  }
  // boca desenhada em tela colada à curva da cara
  const mc = document.createElement('canvas'); mc.width = 256; mc.height = 180; C.mctx = mc.getContext('2d'); C.mtex = new THREE.CanvasTexture(mc); C.mtex.colorSpace = THREE.SRGBColorSpace;
  C.mouth = add(head, facePatch(0.44, 0.31, -0.3, 0.012 + (c.mk || 0)), new THREE.MeshStandardMaterial({ map: C.mtex, transparent: true, roughness: 0.5, depthWrite: false }), 0, 0, 0, { cast: false }); C.mouth.renderOrder = 3;
  // braços
  for (const s of [-1, 1]) { const a = { s, u: add(body, cap(0.105, 1), c.sleeve || c.shirt), f: add(body, cap(0.088, 1), c.fore || c.sleeve || c.shirt), el: add(body, sph(0.108), c.sleeve || c.shirt), h: new THREE.Group() }; body.add(a.h);
    add(a.h, sph(0.105), skin, 0, 0, 0, { s: [1, 0.95, 0.75] }); a.fin = []; for (let i = 0; i < 4; i++) a.fin.push(add(a.h, cap(0.03, 0.075), skin, (i - 1.5) * 0.05, 0.11, 0.012)); a.th = add(a.h, cap(0.033, 0.06), skin, -s * 0.1, 0.03, 0.03, { r: [0, 0, s * 0.8] });
    a.cur = V(...POSE.solta[s < 0 ? 0 : 1]); C.arms.push(a); }
  c.extra?.(C); return C;
}
function shoe(g, x, z, col) { add(g, box(0.25, 0.07, 0.42, 0.035), '#fff3ea', x, 0.04, z + 0.07); add(g, sph(0.15), col, x, 0.12, z + 0.12, { s: [0.8, 0.62, 1.15] }); add(g, cyl(0.1, 0.115, 0.14), col, x, 0.17, z - 0.02); for (let i = 0; i < 3; i++) add(g, box(0.12, 0.018, 0.025, 0.008), '#ffffff', x, 0.2 - i * 0.018, z + 0.08 + i * 0.055, { r: [0.35, 0, 0] }); }
const UP = V(0, 1, 0), tq = new THREE.Quaternion();
const span = (m, a, b, r) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(1, L / (1 + 2 * r), 1); };
function setArm(C, a, T, pose) {
  const sh = V(a.s * 0.33 * (C.c.fat || 1), 0.88, 0.02), h = T.clone(), d = h.clone().sub(sh), L1 = 0.36, L2 = 0.36, L = min(d.length(), L1 + L2 - 0.01); d.normalize(); h.copy(sh).addScaledVector(d, L);
  const q = Math.acos(clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1)), pole = V(a.s * 0.9, -0.8, -0.35); pole.addScaledVector(d, -pole.dot(d)).normalize();
  const el = sh.clone().addScaledVector(d, cos(q) * L1).addScaledVector(pole, sin(q) * L1); span(a.u, sh, el, 0.105); span(a.f, el, h, 0.088); a.el.position.copy(el); a.h.position.copy(h);
  const fd = h.clone().sub(el).normalize(); a.h.quaternion.setFromUnitVectors(UP, fd.lerp(pose.up ? UP : fd, pose.up || 0).normalize());
  a.fin.forEach((f, i) => { const curl = pose.fist ? 1 : pose.pt && i !== (a.s > 0 ? 1 : 2) ? 1 : pose.curl || 0; f.position.y = lerp(0.12, 0.045, curl); f.position.z = lerp(0.012, 0.085, curl); f.rotation.x = curl * 1.9; }); a.th.position.y = pose.thumb ? 0.13 : 0.03; a.th.rotation.z = pose.thumb ? 0 : a.s * 0.8;
}
const HANDS = { aponta: { pt: 1 }, canta: { fist: 1 }, mic: { fist: 1 }, polegar: { fist: 1, thumb: 1, up: 1 }, xicara: { fist: 1, up: 0.8 }, prancheta: { curl: 0.7 }, joelho: { curl: 0.6 }, mesa: { curl: 0.25 }, solta: { curl: 0.4 }, peito: { curl: 0.2 }, palma: { up: 0.5 }, palmas: { up: 0.5 }, cima: { up: 0.4 }, cobre: { curl: 0.5 }, violao: { curl: 0.7 }, algema: { fist: 1 }, bolso: { fist: 1 }, segura: { curl: 0.3 }, morto: { curl: 0.5 }, celular: { fist: 1, up: 0.8 }, papel: { curl: 0.6, up: 0.7 } };

function drawMouth(C, open, smile, wide, col) {
  const g = C.mctx; g.clearRect(0, 0, 256, 180); g.save(); g.translate(128, 92); const w = (46 + 26 * wide) * (C.c.mw || 1), h = 4 + open * 52, sm = smile * 13; g.lineCap = g.lineJoin = 'round';
  const path = () => { g.beginPath(); g.moveTo(-w, -sm); g.quadraticCurveTo(0, sm * 0.9 - h * 0.55, w, -sm); g.quadraticCurveTo(w * 0.72, h * 1.25 + sm * 0.5, 0, h * 1.25 + sm); g.quadraticCurveTo(-w * 0.72, h * 1.25 + sm * 0.5, -w, -sm); g.closePath(); };
  if (open < 0.07) { g.strokeStyle = col.line; g.lineWidth = 9; g.beginPath(); g.moveTo(-w * 0.85, -sm * 0.8); g.quadraticCurveTo(0, sm * 1.5, w * 0.85, -sm * 0.8); g.stroke(); }
  else { path(); g.fillStyle = '#3a0d1c'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ff6f86'; g.beginPath(); g.ellipse(0, h * 1.3 + sm, w * 0.62, h * 0.62, 0, 0, 7); g.fill();
    g.fillStyle = '#fffaf2'; g.beginPath(); g.roundRect(-w * 0.8, -30 + sm * 0.2 - h * 0.12, w * 1.6, 30 + min(17, h * 0.42), 7); g.fill(); if (C.c.gold) { g.fillStyle = '#ffc53a'; g.fillRect(w * 0.18, -30, 17, 30 + sm * 0.2 - h * 0.12 + min(17, h * 0.42)); } g.restore(); path(); g.strokeStyle = col.lip; g.lineWidth = 8; g.stroke(); }
  g.restore(); C.mtex.needsUpdate = true;
}

// ───────── elenco (original) ─────────
const chain = (C, r, y, col = '#ffc53a', tag) => { const n = 26; for (let i = 0; i < n; i++) { const a = -0.15 + i / (n - 1) * (PI + 0.3), x = cos(a) * r, k = sin(a), yy = y - k * 0.2, z = 0.12 + k * 0.23; add(C.body, new THREE.TorusGeometry(0.026, 0.0095, 6, 10), M(col, { metalness: 0.55, roughness: 0.28 }), x, yy, z, { r: [i % 2 ? 1.2 : 0.2, a, 0] }); }
  if (tag) { add(C.body, cyl(0.082, 0.082, 0.03), M(col, { metalness: 0.55, roughness: 0.28 }), 0, y - 0.29, 0.375, { r: [PI / 2 - 0.12, 0, 0] }); panel(C.body, 0.13, 0.13, 0, y - 0.29, 0.394, (g, w, h) => txt(g, tag, w / 2, h / 2 + 2, h * 0.78, '#8a4b00'), { alpha: 1, px: 900 }); } };
const starShape = (r, k = 0.5) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, q = i % 2 ? r * k : r; s[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q); } s.closePath(); return s; };
const star3 = (r, d = 0.03, k = 0.5) => new THREE.ExtrudeGeometry(starShape(r, k), { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
const hood = (C, col, str) => { const h = add(C.body, new THREE.TorusGeometry(0.27, 0.105, 14, 30), col, 0, 1.0, -0.03, { r: [PI / 2 + 0.22, 0, 0], s: [1.1, 1, 1] }); for (const s of [-1, 1]) { add(C.body, tube([[s * 0.1, 0.93, 0.3], [s * 0.105, 0.82, 0.335], [s * 0.1, 0.7, 0.335]], 0.012, 12), str, 0, 0, 0); add(C.body, cap(0.017, 0.04), str, s * 0.1, 0.67, 0.335); } return h; };
const jamSkin = { skin: '#a5633d', nose: '#b87049', ear: '#8d4f30', lid: '#8a4a33', bag: '#7c3f2f', brow: '#1d1016', gold: 1, bt: 0.044, nk: 1.25, fat: 1.18, mw: 1.1, mcol: { line: '#4a1d1a', lip: '#5e2622' } };
const jamFace = (C) => { // cabelo de lado rapado com topete de cachos curtos, cavanhaque em âncora, cicatriz na sobrancelha
  add(C.head, shell((d) => { const y = d.y + 0.35 * -d.z * 0.6; return lerp(-0.03, 0.022, ss(0.28, 0.4, y)) - (d.z > 0.2 ? 0.06 * ss(0.2, 0.8, d.z) * (d.y < 0.72 ? 1 : 0) : 0); }, 90), C.c.hair || '#1f1119');
  add(C.head, shell((d) => { const u = Math.hypot(d.x / 0.2, (d.y + 0.86) / 0.17); return d.z > 0 ? lerp(0.045, -0.03, ss(0.6, 1.05, u)) : -0.03; }, 100), '#1f1119');
  add(C.head, cap(0.012, 0.13), '#d79a78', 0.335, 0.27, 0.455, { r: [0, 0.4, -0.5] }); add(C.head, sph(0.042), M('#ffc53a', { metalness: 0.5, roughness: 0.25 }), -0.65, -0.15, 0.03);
};
const curls = (C, col, big = 1) => { let i = 0; for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { i++; const x = (a - 2) * 0.155 + (rnd(i) - 0.5) * 0.04, z = 0.27 - b * 0.17, y = 0.53 - abs(x) * 0.26 - abs(z) * 0.22 + rnd(i + 9) * 0.04; add(C.head, sph(0.115 * (0.9 + rnd(i + 40) * 0.3) * big, 16, 12), col, x, y + (big - 1) * 0.12, z); } };
const chefeSkin = { skin: '#e2a57e', nose: '#ea9d7b', ear: '#cf8768', lid: '#c98168', bag: '#b56f5d', brow: '#d9d4dc', bt: 0.05, nk: 1.45, ex: 0.215, er: 0.165, fat: 1.05, mw: 0.85, mk: 0.0, mcol: { line: '#7a3a30', lip: '#a4564a' } };
const chefeFace = (C, hat) => { // bigode grisalho enorme, óculos quadrados na testa/ponta do nariz, boina xadrez
  for (const s of [-1, 1]) { add(C.head, tube([[s * 0.01, -0.175, 0.56], [s * 0.1, -0.19, 0.57], [s * 0.2, -0.24, 0.53], [s * 0.27, -0.21, 0.47]], 0.055), '#e4dfe8'); add(C.head, sph(0.075), '#d9d4dc', s * 0.56, 0.08, 0.02, { s: [0.7, 2, 1.3] }); }
  if (hat) { add(C.head, shell((d) => lerp(-0.05, 0.075, ss(0.55, 0.61, d.y + d.z * 0.12)), 80), hat); add(C.head, sph(0.5, 36, 20), hat, 0, 0.49, 0.08, { s: [1.24, 0.4, 1.14] }); add(C.head, sph(0.34, 30, 16), hat, 0, 0.415, 0.47, { s: [1.18, 0.17, 0.72], r: [0.22, 0, 0] }); add(C.head, sph(0.05), hat, 0, 0.7, 0.08); }
  else add(C.head, shell((d) => lerp(-0.03, 0.03, ss(0.1, 0.2, -d.z * 0.9 + d.y * 0.25)) , 80), '#d9d4dc');
};
const mic = (p, x, y, z, r = [0, 0, 0]) => { const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.set(...r); p.add(m); add(m, cyl(0.036, 0.026, 0.26), '#231a33'); add(m, sph(0.07), M('#d9d3ea', { metalness: 0.5, roughness: 0.4 }), 0, 0.17, 0); add(m, new THREE.TorusGeometry(0.06, 0.012, 8, 24), '#ff3fa4', 0, 0.12, 0, { r: [PI / 2, 0, 0] }); return m; };
function collar(C, a) { for (const s of [-1, 1]) add(C.body, box(0.2, 0.1, 0.05, 0.02), a, s * 0.11, 0.97, 0.235, { r: [-0.5, s * 0.5, -s * 0.55] }); }
const cop = (o) => character({ skin: o.skin, nose: o.skin, lid: o.lid, bag: o.lid, brow: '#22151c', shirt: '#2a55b8', pants: '#1d2350', shoe: '#1a1530', fat: o.fat || 1.1, mcol: { line: '#4a1d1a', lip: '#7a3a34' }, extra: (C) => {
  add(C.head, shell((d) => lerp(-0.05, 0.035, ss(0.3, 0.42, d.y - d.z * 0.35)), 70), '#22151c'); add(C.head, cyl(0.62, 0.53, 0.2, 40), '#1f3f96', 0, 0.53, 0.02); add(C.head, cyl(0.66, 0.62, 0.09, 40), '#2a55b8', 0, 0.66, 0.02); add(C.head, sph(0.4, 30, 14), M('#151432', { roughness: 0.2 }), 0, 0.42, 0.42, { s: [1.05, 0.14, 0.62], r: [0.25, 0, 0] }); add(C.head, star3(0.085, 0.02), M('#ffd23a', { metalness: 0.5, roughness: 0.25 }), 0, 0.55, 0.59, { r: [-0.1, 0, 0] });
  if (o.big) for (const s of [-1, 1]) add(C.head, tube([[0, -0.17, 0.57], [s * 0.1, -0.18, 0.57], [s * 0.19, -0.21, 0.53]], 0.035), '#22151c'); add(C.body, star3(0.06, 0.015), M('#ffd23a', { metalness: 0.5, roughness: 0.25 }), -0.19, 0.8, 0.31, { r: [-0.15, -0.4, 0] }); add(C.body, cyl(0.4 * (o.fat || 1.1), 0.41 * (o.fat || 1.1), 0.075, 36), '#1a1530', 0, 0.45, 0, { s: [1, 1, 0.84] }); add(C.body, box(0.12, 0.09, 0.04), '#ffd23a', 0, 0.45, 0.36); } });
function pose(C, T, o) { // o: {pos, ry, emo, pose, prev, k, talk, look, gt}
  const { c } = C; C.g.visible = true; C.g.scale.setScalar(c.sc || 1); C.g.rotation.order = 'YXZ'; C.g.position.set(o.x, (o.y || 0) + (o.lie ? 0.36 * (c.sc || 1) : o.kneel ? -0.3 : 0), o.z || 0); C.g.rotation.set(o.lie ? -PI / 2 + (o.up || 0) : 0, o.ry || 0, 0);
  const seat = !!(o.sit || o.kneel), wk = o.walk || 0; C.legs.forEach((l, i) => { l.visible = !seat; l.rotation.x = wk ? sin(T * wk + i * PI) * 0.62 : 0; }); C.sits.forEach((l) => { l.visible = seat; }); const e = EMO[o.emo] || EMO.calmo, sd = c.shirt.length + c.skin.charCodeAt(2);
  const br = sin(T * 2.3 + sd) * 0.008, tk = o.talk; C.body.position.y = br + (o.bob || 0) + (wk ? abs(cos(T * wk)) * 0.045 : 0); C.body.rotation.z = (o.sway || 0) + (wk ? sin(T * wk) * 0.05 : 0); C.body.rotation.x = o.lean || 0;
  const emph = sin(T * 7.3 + sd) * 0.05 * tk; C.head.rotation.set((o.hx || 0) + emph + (o.emo === 'susto' ? -0.05 : 0) + br, o.hy + sin(T * 1.1 + sd) * 0.03, sin(T * 3.1 + sd) * 0.03 * (0.4 + tk * 1.6) + (o.tilt || 0)); C.head.position.y = (c.hy ?? 1.52) + tk * 0.014 + (o.emo === 'panico' ? sin(T * 45) * 0.006 : 0);
  const bl = ((T + sd * 0.7) % 3.1); const blink = bl < 0.14 ? sin(bl / 0.14 * PI) : 0, pop = 1 + 0.1 * (o.emo === 'susto' || o.emo === 'panico' ? 1 - 0.4 * clamp(o.gt * 3) : 0);
  C.eyes.forEach((y) => { const up = lerp(e[0], 1, blink), lo = lerp(e[1], 0.3, blink); y.up.rotation.x = lerp(-1.0, 0.72, clamp((up + 0.12) / 1.12)); y.up.rotation.z = -y.s * e[3] * 0.32; y.lo.rotation.x = PI - lerp(-1.05, 0.1, clamp(lo + 0.05)); y.lo.rotation.z = 0; y.ir.rotation.set(-(o.ey || 0) + (e[0] > 0.4 ? 0.1 : 0), (o.ex || 0) - y.s * 0.05, 0); y.e.scale.set(pop, 1.04 * pop, 0.82 * pop); });
  C.brows.forEach((b, i) => { b.g.position.y = b.y + e[2] + (e[5] ? b.s * e[5] : 0) + tk * 0.02 * sin(T * 5); b.g.rotation.z = b.s * e[3]; });
  drawMouth(C, clamp(tk * 1.05), e[4], o.wide ?? 0.4, c.mcol);
  const P1 = POSE[o.pose] || POSE.solta, P0 = POSE[o.prev] || POSE.solta, kk = clamp(o.gt / 0.24), k = 1 + 2.4 * (kk - 1) ** 3 + 1.4 * (kk - 1) ** 2, hs = HANDS[o.pose] || {};
  C.arms.forEach((a, i) => { const T1 = V(...P1[i]), T0 = V(...P0[i]); T0.lerp(T1, k); const mv = o.pose === 'solta' || o.pose === 'joelho' ? 0.008 : 0.028 * (0.3 + tk); T0.y += sin(T * 6.1 + i * 1.7 + sd) * mv; T0.x += cos(T * 4.7 + i + sd) * mv * 0.6; if (wk && o.pose === 'solta') T0.z += sin(T * wk + i * PI + PI) * 0.24; if (o.pose === 'mesa') T0.y += max(0, sin(min(o.gt, 0.5) * 2 * PI)) * 0.2; if (o.wave && i === 0) T0.x += sin(T * 5.4) * 0.12; setArm(C, a, T0, (i === 0 && /aponta|canta|mic|polegar|xicara|peito|palma$/.test(o.pose)) ? HANDS.solta : hs); });
  C.after?.(C, o, T);
}


export { THREE, W, H, V, sin, cos, PI, abs, min, max, sign, clamp, lerp, ss, rnd, gl, scene, cam, comp, bloom, out, g2, RIM, M, glow, add, sph, box, cyl, cap, tube, ctex, txt, panel, shell, surf, faceP, character, jamSkin, jamFace, curls, chefeSkin, chefeFace, chain, hood, mic, cop, collar, star3, pose, EMO };
