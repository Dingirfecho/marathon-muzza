// People and animals: small 3D figures put together from a handful of choices.
import {
  BackSide, CanvasTexture, Color, CylinderGeometry, GreaterDepth, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, OctahedronGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry,
} from '../vendor/three.min.js';
import { canvas, rng } from './textures.js';
import { Clay } from './clay.js';
import { BEINGS, bodyParts, headParts, OWN_EARS, ribbon, startOf } from './beings.js';
import { arm, clothes, leg, SHORT } from './wardrobe.js';

// New colours go at the end of each list, so that saved characters keep theirs.
export const SKINS = ['#f6d3b3', '#e9b88f', '#d29a6c', '#b0764b', '#835233', '#593622', '#8fb56a', '#48a39b', '#e3b23c', '#b8423b', '#46589c', '#dfe3ea', '#b3a3d2', '#9396a3', '#e79aa8'];
export const HAIRS = ['#1d1720', '#3b2419', '#6d4224', '#a8692f', '#d9ab57', '#a6412c', '#8d8a96', '#eeeaf0', '#2fa39b', '#3f62b8', '#d86a9a', '#4f8f4a', '#7d56b0', '#e0572c'];
export const EYES = ['#7a4630', '#c08a2e', '#3f8a5c', '#3b78c0', '#7d56b0', '#b03a36', '#7c8492'];
export const CLOTHS = ['#f1ece2', '#a83a3a', '#7a2440', '#d9992b', '#3f8a5c', '#2f8f8c', '#3b5db0', '#5d4790', '#d47a9c', '#2c2a3d', '#e3c25a', '#e8876a', '#7fc4cf', '#6f7d3c', '#8a5a34', '#c3bfd2'];
export const STONES = ['#dff4ff', '#f7b9d4', '#b89cf0', '#8fe0c8', '#ffd982'];
export const BEADS = ['#6b3a22', '#a83a3a', '#e9e2d4', '#2f8f8c', '#22202c'];
export const FORMS = ['f', 'm', 'n'];
export const HAIR_STYLES = ['shaved', 'short', 'bob', 'long', 'topknot', 'bun', 'braids', 'curly', 'waves', 'pony', 'buns', 'afro', 'mohawk', 'locs', 'side', 'veil'];
export const BEARDS = ['none', 'short', 'long', 'moustache', 'goatee', 'braided'];
export const ROBES = ['chuba', 'tunic', 'dress', 'monk', 'yogi', 'apron', 'thai', 'sari', 'kurta', 'coat', 'overalls'];
export const COUTURE = ['cocoon', 'puffer', 'shoulders', 'sculpt', 'ruff', 'bow'];
export const PATTERNS = ['plain', 'stripes', 'bands', 'dots'];
export const LEGS = ['fitted', 'wide', 'balloon', 'shorts', 'skirt'];
export const SHOES = ['boots', 'sandals', 'bare', 'curled', 'platform', 'tall'];
export const HATS = ['none', 'flowers', 'felt', 'hood', 'mask', 'fur', 'turban', 'straw', 'wool', 'circlet', 'ears', 'wide', 'chef'];
export const HOLDS = ['none', 'slice'];
export const FACES = ['none', 'glasses', 'visor', 'earrings', 'paint', 'dot'];
export const NECKS = ['none', 'khata', 'scarf', 'pearls', 'coral', 'gau'];
export const BACKS = ['none', 'cape', 'ribbon', 'pack', 'parasol'];
export { SHORT };

export const DEFAULT = {
  name: '', being: 'human', form: 'n', skin: 1, eyes: 0, hair: 'short', hairColor: 0, beard: 'none', robe: 'chuba', color: 6, trim: 3, pattern: 'plain', legs: 'fitted', low: 9, shoes: 'boots', shoe: 14,
  hat: 'none', face: 'none', neck: 'none', back: 'none', stone: 0, beads: 0, build: 1, tall: 1,
};

/** A look at random. { being: false } keeps to human faces and everyday clothes. */
export function randomLook(rand = Math.random, { being = true } = {}) {
  const n = (k) => Math.floor(rand() * k), pick = (a) => a[n(a.length)], some = (chance, a) => (rand() < chance ? pick(a) : 'none');
  const color = n(CLOTHS.length), form = pick(FORMS), who = being ? pick(Object.keys(BEINGS)) : 'human', start = startOf(who, form), human = who === 'human';
  return {
    ...start, eyes: n(EYES.length - 2), ...(human && { skin: n(6), hair: pick(HAIR_STYLES), hairColor: n(being ? HAIRS.length : 8), build: n(3), tall: n(3) }),
    beard: human && form !== 'f' && rand() < 0.35 ? pick(BEARDS) : start.beard, robe: being && rand() < 0.35 ? pick(COUTURE) : pick(being ? ROBES : ROBES.slice(0, 9)), color,
    trim: (color + 1 + n(CLOTHS.length - 1)) % CLOTHS.length, pattern: rand() < 0.4 ? pick(PATTERNS) : 'plain', legs: pick(LEGS), low: n(CLOTHS.length), shoes: pick(being ? SHOES : SHOES.slice(0, 4)), shoe: n(CLOTHS.length),
    hat: human ? some(0.4, HATS.filter((h) => h !== 'mask' && h !== 'none')) : 'none', face: some(0.25, FACES), neck: some(0.45, NECKS), back: some(being ? 0.3 : 0.1, BACKS), stone: n(STONES.length), beads: n(BEADS.length),
  };
}

const skinMat = new MeshLambertMaterial({ vertexColors: true });
const faceMats = {};
const inflate = (px) => (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${px.toFixed(4)};`);
};
const lineMat = new MeshBasicMaterial({ color: '#2b1a24', side: BackSide });
lineMat.onBeforeCompile = inflate(0.011);
const heroLine = new MeshBasicMaterial({ color: '#2b1a24', side: BackSide, transparent: true });
heroLine.onBeforeCompile = inflate(0.011);
// Shown only where something stands in front, so the walker is never lost behind a wall.
const ghostMat = new MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.55, depthFunc: GreaterDepth, depthWrite: false });
const heroMat = new MeshLambertMaterial({ vertexColors: true, transparent: true });

// Large dark eyes, brows and a small mouth; no nose, as in the tactics games of the time.
function face(cfg) {
  const skin = SKINS[cfg.skin], brow = cfg.browTone || HAIRS[cfg.hairColor], kind = BEINGS[cfg.being].face, eye = EYES[cfg.eyes];
  const beast = kind === 'beast' || kind === 'fierceBeast', fierce = kind === 'fierce' || kind === 'fierceBeast', id = [BEINGS[cfg.being].patch, skin, brow, eye, cfg.form, cfg.lady, cfg.closed, cfg.stubble, kind, cfg.face === 'paint', cfg.beard === 'short', cfg.beardTone, cfg.hairTone].join();
  if (faceMats[id]) return faceMats[id];
  const c = canvas(512, 256), g = c.getContext('2d');
  g.fillStyle = skin; g.fillRect(0, 0, 512, 256);
  const shade = g.createLinearGradient(0, 60, 0, 256);
  shade.addColorStop(0, '#00000000'); shade.addColorStop(1, '#5a201833');
  g.fillStyle = shade; g.fillRect(0, 0, 512, 256);
  if (cfg.stubble) { g.fillStyle = `${brow}77`; g.beginPath(); g.ellipse(256, 0, 512, 92, 0, 0, 7); g.fill(); }
  const X = 384, Y = 140; // front of the sphere
  if (BEINGS[cfg.being].patch) { g.fillStyle = BEINGS[cfg.being].patch; for (const [x, y, w, h] of [[X - 30, Y - 4, 40, 44], [X + 30, Y - 4, 40, 44], [X, Y + 34, 44, 36]]) { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); } }
  if (cfg.face === 'paint') { g.fillStyle = '#c0392f'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.fillRect(X + s * 62 - 13, Y + 14 + i * 11, 26, 5); g.fillStyle = '#f2cd63'; g.beginPath(); g.ellipse(X, Y - 50, 5, 11, 0, 0, 7); g.fill(); }
  if (kind === 'skull') skull(g, X, Y, cfg.closed);
  else {
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const x = X + s * 32;
    const blush = g.createRadialGradient(x + s * 10, Y + 27, 0, x + s * 10, Y + 27, 18);
    blush.addColorStop(0, beast ? '#e0605000' : '#e0605066'); blush.addColorStop(1, '#e0605000');
    g.fillStyle = blush; g.fillRect(x - 30, Y + 6, 70, 46);
    g.strokeStyle = '#2b1a24';
    if (cfg.closed) {
      g.lineWidth = 5; g.beginPath(); g.arc(x, Y - 4, 13, 0.35, Math.PI - 0.35); g.stroke();
    } else {
      g.save();
      g.beginPath(); g.ellipse(x, Y, 14, 18, 0, 0, 7); g.clip();
      g.fillStyle = fierce ? '#fff1b8' : '#fffaf2'; g.fillRect(x - 20, Y - 24, 40, 48);
      const iris = g.createLinearGradient(0, Y - 16, 0, Y + 18);
      iris.addColorStop(0, '#1d1118'); iris.addColorStop(0.5, eye); iris.addColorStop(1, new Color(eye).lerp(new Color('#ffffff'), 0.35).getStyle());
      g.fillStyle = iris; g.beginPath(); g.ellipse(x - s * 2, Y + 1, 11, 16.5, 0, 0, 7); g.fill();
      g.fillStyle = '#160c12'; g.beginPath(); g.ellipse(x - s * 2, Y, 5, 8, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - s * 2 + 4, Y - 7, 4, 0, 7); g.fill();
      g.globalAlpha = 0.7; g.beginPath(); g.arc(x - s * 2 - 4, Y + 8, 2.2, 0, 7); g.fill();
      g.restore();
      g.lineWidth = 5.5; g.beginPath(); g.moveTo(x - 14, Y - 10); g.quadraticCurveTo(x, Y - 25, x + 14, Y - 10); g.stroke();
      if (cfg.lady || cfg.form === 'f') { g.lineWidth = 4; g.beginPath(); g.moveTo(x + s * 14, Y - 11); g.lineTo(x + s * 20, Y - 17); g.stroke(); }
    }
    const tilt = fierce ? -9 * s : s * 1.5, heavy = cfg.form === 'm' ? 7.5 : cfg.form === 'n' ? 5.5 : 4.2;
    g.strokeStyle = beast ? '#2b1a2466' : brow; g.lineWidth = heavy; g.beginPath(); g.moveTo(x - 12, Y - 32 - tilt * 0.6); g.lineTo(x + 12, Y - 32 + tilt * 0.6); g.stroke();
  }
  if (!beast) {
  if (cfg.beard === 'short') {
    const tone = cfg.beardTone || HAIRS[cfg.hairColor], edge = new Path2D();
    edge.moveTo(X - 100, Y - 16); edge.lineTo(X - 76, Y - 16); edge.quadraticCurveTo(X - 72, Y + 14, X - 46, Y + 26); edge.quadraticCurveTo(X - 28, Y + 34, X - 20, Y + 28); edge.quadraticCurveTo(X - 10, Y + 22, X, Y + 25);
    edge.quadraticCurveTo(X + 10, Y + 22, X + 20, Y + 28); edge.quadraticCurveTo(X + 28, Y + 34, X + 46, Y + 26); edge.quadraticCurveTo(X + 72, Y + 14, X + 76, Y - 16); edge.lineTo(X + 100, Y - 16); edge.lineTo(X + 100, 256); edge.lineTo(X - 100, 256); edge.closePath();
    g.fillStyle = tone; g.fill(edge); g.save(); g.clip(edge);
    const r = rng(7); g.lineWidth = 1.6;
    for (let i = 0; i < 520; i++) { const x = X + (r() - 0.5) * 200, y = Y - 16 + r() * 130; g.strokeStyle = r() < 0.5 ? '#2b1a2440' : '#ffffff55'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - X) * 0.05, y + 7 + r() * 5); g.stroke(); }
    g.restore();
    g.fillStyle = '#a8564c'; g.beginPath(); g.ellipse(X, Y + 37.5, 11, 3.6, 0, 0, 7); g.fill();
  }
  g.strokeStyle = '#7a4a3a55'; g.lineWidth = 3; g.beginPath(); g.moveTo(X - 2, Y + 19); g.lineTo(X + 3, Y + 21); g.stroke();
  g.strokeStyle = '#8b3f3a'; g.lineWidth = 3.8; g.beginPath(); g.moveTo(X - 9, Y + 36); g.quadraticCurveTo(X, Y + (fierce ? 34 : 42), X + 9, Y + 36); g.stroke();
  }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return (faceMats[id] = [new MeshLambertMaterial({ map: t }), new MeshLambertMaterial({ map: t, transparent: true })]);
}

function skull(g, X, Y, closed) {
  g.fillStyle = '#1d1420';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X + s * 32, Y, 19, 23, s * 0.15, 0, 7); g.fill(); if (!closed) { g.fillStyle = '#ffd96b'; g.beginPath(); g.arc(X + s * 31, Y + 2, 5.5, 0, 7); g.fill(); g.fillStyle = '#1d1420'; } }
  g.beginPath(); g.moveTo(X, Y + 16); g.lineTo(X - 7, Y + 30); g.lineTo(X + 7, Y + 30); g.fill();
  g.strokeStyle = '#1d1420'; g.lineWidth = 3; g.beginPath(); g.moveTo(X - 34, Y + 45); g.quadraticCurveTo(X, Y + 52, X + 34, Y + 45);
  for (let i = -4; i <= 4; i++) { g.moveTo(X + i * 7, Y + 40); g.lineTo(X + i * 7, Y + 55); }
  g.stroke();
}

const HEAD = 0.235; // radius
function hairAndHat(k, cfg, gems) {
  const col = cfg.hairTone || HAIRS[cfg.hairColor], R = HEAD, hat = cfg.hat, h = cfg.hair;
  const strand = (v, a) => 0.72 + v * 0.36 + Math.sin(a * 13) * 0.07;
  const o = { shade: strand };
  if (h === 'mohawk') { if (!['felt', 'hood', 'helmet', 'fur', 'turban', 'straw', 'wool', 'wide', 'chef'].includes(hat)) for (let i = 0; i < 8; i++) { const a = 0.75 - i * 0.36; k.add(new CylinderGeometry(0.006, 0.062, 0.2, 7), { at: [0, Math.cos(a) * 0.29, Math.sin(a) * 0.29], turn: [a - 0.25, 0, 0], size: [0.62, 1, 1.25], color: col, ...o }); } }
  else if (h === 'veil') {
    k.add(new SphereGeometry(R * 1.13, 26, 14, -0.6, Math.PI + 1.2, 0, Math.PI * 0.86), { color: CLOTHS[cfg.trim], turn: [0, Math.PI, 0], size: [1, 1, 1.02] });
    k.add(new SphereGeometry(R * 1.13, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.32), { color: CLOTHS[cfg.trim], turn: [-0.1, 0, 0] });
    k.turned([[0.23, -0.32], [0.25, -0.24], [0.2, -0.17]], CLOTHS[cfg.trim], { size: [1, 1, 0.9], shade: (v, a) => 0.82 + Math.cos(a * 9) * 0.12 });
  } else if (h !== 'shaved') {
    // cap: open at the face
    k.add(new SphereGeometry(R * 1.1, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.36), { size: [1, 1, 1.02], color: col, turn: [-0.24, 0, 0], ...o });
    k.add(new SphereGeometry(R * 1.1, 26, 14, 0.18, Math.PI - 0.36, 0, Math.PI * (h === 'short' || h === 'topknot' ? 0.68 : 0.76)), { color: col, turn: [0, Math.PI, 0], ...o });
    // fringe
    if (cfg.tousled) for (let i = 0; i < 80; i++) { // wavy locks swept up and to one side, clear of the forehead
      const a = i * 2.4, out = 0.265 * Math.sqrt(i / 80), x = Math.sin(a) * out, z = Math.cos(a) * out * 0.92 - 0.02, y = Math.sqrt(Math.max(0.004, R * R * 1.13 - x * x - z * z)), w = 0.03 + Math.sin(i * 1.9) * 0.03, h = 0.028 + (i % 5) * 0.004;
      k.ball([x * 1.04 + w * 0.3, y + h * 0.4, z * 1.03 + 0.008], [0.026, 0.062, 0.036], i % 4 ? col : '#a09ea2', { turn: [0.75 + Math.cos(i) * 0.25, 0, -x * 4 - 0.35 - Math.sin(i * 1.9) * 0.45], shade: (v) => 0.66 + v * 0.46 });
    } else if (!['felt', 'helmet', 'fur', 'turban', 'wool', 'chef'].includes(hat) && !(hat === 'none' && ['spire', 'warHelmet', 'cone'].some((q) => BEINGS[cfg.being].parts?.includes(q)))) for (const [x, len, tip] of [[-0.14, 0.13, -0.05], [-0.07, 0.115, -0.03], [0.01, 0.1, 0.02], [0.085, 0.12, 0.04], [0.15, 0.14, 0.05]]) {
      const y = 0.17 - Math.abs(x) * 0.25;
      k.add(new CylinderGeometry(0.052, 0.006, len, 8), { at: [x + tip * 0.3, y - len * 0.28, Math.sqrt(Math.max(0, R * R * 1.12 - x * x - y * y * 0.8)) + 0.005], turn: [0.42, 0, tip * 3], size: [1.15, 1, 0.55], color: col, ...o });
    }
    const low = h === 'short' || h === 'topknot' ? -0.03 : -0.13;
    for (const s of [-1, 1]) for (const [z, w] of [[0.1, 0.03], [0.055, 0.036]]) k.limb([s * R * 0.99, low, z], [s * R * 0.86, 0.15, z - 0.005], 0.006, w, col);
  }
  const covered = ['felt', 'hood', 'helmet', 'crown', 'fur', 'turban', 'straw', 'wool', 'wide', 'chef'].includes(hat) || (hat === 'none' && ['tiara', 'spire', 'warHelmet', 'skullCrown', 'cone'].some((q) => BEINGS[cfg.being].parts?.includes(q)));
  if (h === 'short' && !covered && !cfg.tousled) for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    k.add(new CylinderGeometry(0.004, 0.06, 0.13, 7), { at: [Math.sin(a) * 0.13, 0.2, Math.cos(a) * 0.13 - 0.03], turn: [Math.cos(a) * 0.9 - 0.2, 0, -Math.sin(a) * 0.9], color: col, ...o });
  }
  if (h === 'bob') k.turned([[0.235, -0.2], [0.265, -0.12], [0.262, 0.02], [0.2, 0.12]], col, { open: 0.8, at: [0, 0, -0.045], size: [1, 1, 0.86], ...o });
  if (h === 'long') {
    k.turned([[0.05, -0.62], [0.17, -0.5], [0.21, -0.25], [0.25, -0.05], [0.2, 0.1]], col, { at: [0, 0, -0.1], size: [1, 1, 0.55], ...o });
    for (const s of [-1, 1]) k.limb([s * 0.2, -0.3, 0.09], [s * 0.225, 0.03, 0.08], 0.018, 0.05, col);
  }
  if (h === 'topknot' && (!covered || hat === 'crown' || (hat === 'none' && BEINGS[cfg.being].parts?.includes('tiara')))) { k.ball([0, 0.32, -0.04], [0.085, 0.1, 0.085], col, o); k.add(new TorusGeometry(0.062, 0.018, 8, 16), { at: [0, 0.25, -0.03], turn: [Math.PI / 2, 0, 0], color: '#e0ab3e' }); }
  if (h === 'bun') { k.ball([0, 0.03, -0.27], [0.11, 0.1, 0.09], col, o); k.limb([-0.14, 0.09, -0.29], [0.14, 0.03, -0.3], 0.01, 0.014, '#e0ab3e'); }
  if (h === 'braids') for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) k.ball([s * (0.22 + i * 0.004), -0.07 - i * 0.065, 0.07 + i * 0.012], [0.046 - i * 0.003, 0.045, 0.043], col);
    k.ball([s * 0.247, -0.5, 0.15], [0.036, 0.024, 0.036], '#d0453f');
  }
  if (h === 'curly') {
    const r = rng(5);
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.28, t = r() * 1.75, y = Math.cos(t), z = Math.cos(a) * Math.sin(t);
      if (z > 0.45 && y < 0.62) continue;
      k.ball([Math.sin(a) * Math.sin(t) * 0.255, y * 0.25 + 0.02, z * 0.25 - 0.02], 0.064 + r() * 0.02, col);
    }
  }
  if (h === 'waves') {
    for (let i = 0; i < 13; i++) { const a = 1.75 + (i / 12) * 2.78, x = Math.sin(a), z = Math.cos(a); for (let j = 0; j < 7; j++) k.ball([x * (0.235 + Math.sin(j * 1.5 + i) * 0.014), 0.03 - j * 0.092, z * 0.2 - 0.02], [0.066 - j * 0.003, 0.066, 0.06 - j * 0.003], col, o); }
  }
  if (h === 'pony' || h === 'side') {
    const s = h === 'side' ? 1 : 0, pts = s ? [[0.2, 0.05, -0.12], [0.29, -0.06, -0.02], [0.27, -0.24, 0.08], [0.24, -0.4, 0.13]] : [[0, 0.17, -0.24], [0, 0.17, -0.36], [0, 0.0, -0.41], [0.02, -0.2, -0.37], [0.03, -0.38, -0.32]];
    for (let i = 1; i < pts.length; i++) { k.limb(pts[i - 1], pts[i], 0.075 - i * 0.008, 0.066 - i * 0.012, col, o); k.ball(pts[i], 0.067 - i * 0.011, col, o); }
    k.ball(pts[0], [0.06, 0.06, 0.05], '#d0453f');
  }
  if (h === 'buns') for (const s of [-1, 1]) { k.ball([s * 0.17, 0.235, -0.05], [0.085, 0.085, 0.08], col, o); k.ball([s * 0.145, 0.185, -0.04], [0.06, 0.03, 0.06], '#e0ab3e'); }
  if (h === 'afro') { const r = rng(9); for (let i = 0; i < 70; i++) { const a = r() * 6.28, q = r() * 1.85, y = Math.cos(q), z = Math.cos(a) * Math.sin(q); if (z > 0.42 && y < 0.6) continue; k.ball([Math.sin(a) * Math.sin(q) * 0.31, y * 0.29 + 0.06, z * 0.3 - 0.05], 0.085, col, { shade: (v) => 0.76 + v * 0.28 }); } }
  if (h === 'locs') for (let i = 0; i < 19; i++) { const a = 1.45 + (i / 18) * 3.38, x = Math.sin(a), z = Math.cos(a), len = 0.36 + (i % 3) * 0.05; k.limb([x * 0.27, 0.08 - len, z * 0.24 - 0.02], [x * 0.235, 0.1, z * 0.21 - 0.02], 0.02, 0.03, col); if (i % 4 === 1) k.ball([x * 0.267, -0.17, z * 0.235 - 0.02], 0.03, '#e0ab3e'); }
  if (cfg.beard === 'moustache' || cfg.beard === 'braided') for (const s of [-1, 1]) { k.limb([s * 0.008, -0.075, 0.232], [s * 0.075, -0.09, 0.215], 0.02, 0.014, col); k.limb([s * 0.075, -0.09, 0.215], [s * 0.105, -0.068, 0.2], 0.013, 0.004, col); }
  if (cfg.beard === 'goatee') k.add(new CylinderGeometry(0.055, 0.006, 0.15, 10), { at: [0, -0.22, 0.17], turn: [-0.1, 0, 0], size: [1, 1, 0.7], color: col, ...o });
  if (cfg.beard === 'braided') { k.add(new SphereGeometry(R * 1.06, 18, 8, 0, Math.PI, Math.PI * 0.62, Math.PI * 0.3), { color: col, ...o }); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) k.ball([s * 0.06, -0.24 - i * 0.055, 0.17], [0.045 - i * 0.005, 0.036, 0.036], col); k.ball([s * 0.06, -0.44, 0.17], [0.03, 0.022, 0.03], '#e0ab3e'); } }
  if (cfg.beard === 'short') { // cheeks, chin and moustache, with the mouth in view
    const c = cfg.beardTone || col; // the cheeks are painted on the face; this gives the chin its weight
    k.add(new SphereGeometry(R * 1.07, 30, 8, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.755, Math.PI * 0.17), { color: c, shade: (v, a) => 0.9 + v * 0.1 + Math.sin(a * 29) * 0.05 });
  }
  if (cfg.beard === 'long') k.add(new CylinderGeometry(0.13, 0.012, 0.32, 12), { at: [0, -0.26, 0.15], turn: [-0.12, 0, 0], size: [1, 1, 0.5], color: col, ...o });

  const trim = CLOTHS[cfg.trim];
  if (hat === 'flowers') for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283, c = ['#ffffff', '#f2a3c0', '#f7d469'][i % 3];
    k.ball([Math.sin(a) * 0.262, 0.115 + Math.cos(a) * 0.02, Math.cos(a) * 0.262], 0.042, c);
    gems.ball([Math.sin(a) * 0.3, 0.12 + Math.cos(a) * 0.02, Math.cos(a) * 0.3], 0.016, '#e0ab3e');
  }
  if (hat === 'felt') { k.turned([[0.4, 0.1], [0.41, 0.115], [0.26, 0.15], [0.22, 0.3], [0.12, 0.37], [0, 0.38]], '#8f6a44'); k.turned([[0.262, 0.15], [0.262, 0.19], [0.245, 0.2]], trim); }
  if (hat === 'hood') {
    k.add(new SphereGeometry(R * 1.24, 26, 14, 0.1, Math.PI - 0.2, 0, Math.PI * 0.85), { color: trim, turn: [0, Math.PI, 0] });
    k.add(new SphereGeometry(R * 1.24, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.3), { color: trim, turn: [-0.2, 0, 0] });
  }
  if (hat === 'mask' || cfg.masked) maskOn(k, trim);
  if (hat === 'crown') {
    k.turned([[0.255, 0.1], [0.27, 0.11], [0.27, 0.17], [0.25, 0.18]], '#e8b742');
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.52;
      k.add(new CylinderGeometry(0.004, 0.065, 0.19, 5), { at: [Math.sin(a) * 0.262, 0.25, Math.cos(a) * 0.262], turn: [0.1, a, 0], size: [1, 1, 0.4], color: '#f2cd63' });
      gems.ball([Math.sin(a) * 0.287, 0.2, Math.cos(a) * 0.287], 0.027, ['#3b5db0', '#f4f0ea', '#d0453f', '#3f8a5c', '#d9992b'][i]);
    }
  }
  if (hat === 'fur') { k.turned([[0.24, 0.12], [0.25, 0.26], [0.17, 0.35], [0, 0.38]], trim); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; k.ball([Math.sin(a) * 0.262, 0.125, Math.cos(a) * 0.262], [0.062, 0.066, 0.062], '#a9764a', { shade: (v) => 0.78 + v * 0.32 }); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.ball([s * 0.262, 0.03 - i * 0.08, 0.0], [0.045, 0.055, 0.065], '#a9764a'); }
  if (hat === 'turban') { for (let i = 0; i < 4; i++) k.add(new TorusGeometry(0.235 - i * 0.034, 0.064, 10, 28), { at: [0, 0.135 + i * 0.058, -0.02], turn: [Math.PI / 2 + (i % 2 ? 0.16 : -0.16), (i % 2 ? 0.14 : -0.14), 0], color: trim, shade: (v, a) => 0.86 + Math.cos(a * 6) * 0.1 }); k.ball([0, 0.34, -0.02], [0.13, 0.05, 0.13], trim); gems.ball([0, 0.2, 0.275], [0.03, 0.038, 0.016], '#2fa39b'); }
  if (hat === 'chef') { // the tall white hat of the pizza oven, with a coloured band
    k.turned([[0.262, 0.06], [0.275, 0.075], [0.272, 0.2], [0.255, 0.215]], '#f6f1e6'); k.turned([[0.276, 0.075], [0.281, 0.085], [0.28, 0.115], [0.275, 0.12]], trim);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; k.ball([Math.sin(a) * 0.17, 0.27, Math.cos(a) * 0.17], [0.13, 0.105, 0.13], '#fbf7ee'); }
    k.ball([0, 0.32, 0], [0.19, 0.1, 0.19], '#ffffff');
  }
  if (hat === 'straw') { k.turned([[0.43, 0.09], [0.435, 0.105], [0.25, 0.22], [0.02, 0.4], [0, 0.41]], '#d8b46a', { shade: (v, a) => 0.86 + Math.cos(a * 24) * 0.08 + v * 0.1 }); for (const s of [-1, 1]) k.limb([s * 0.06, -0.25, 0.14], [s * 0.25, 0.12, 0.03], 0.009, 0.009, trim); }
  if (hat === 'wool') { k.add(new SphereGeometry(R * 1.17, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.4), { color: trim, turn: [-0.12, 0, 0], shade: (v, a) => 0.88 + Math.cos(a * 20) * 0.08 }); k.add(new TorusGeometry(0.255, 0.034, 8, 30), { at: [0, 0.085, -0.01], turn: [Math.PI / 2 - 0.12, 0, 0], color: '#f4f0ea' }); k.ball([0, 0.33, -0.05], 0.066, '#f4f0ea'); }
  if (hat === 'circlet') { k.add(new TorusGeometry(R * 1.1, 0.013, 8, 32), { at: [0, 0.09, 0], turn: [Math.PI / 2 - 0.1, 0, 0], color: '#e8b742' }); gems.ball([0, 0.115, R * 1.13], [0.026, 0.036, 0.018], STONES[cfg.stone]); for (const s of [-1, 1]) gems.ball([s * 0.09, 0.1, R * 1.05], 0.014, '#fbf6ec'); }
  if (hat === 'ears') { k.add(new TorusGeometry(R * 1.12, 0.015, 8, 26, Math.PI), { at: [0, 0.03, -0.02], color: trim }); for (const s of [-1, 1]) { k.add(new CylinderGeometry(0.004, 0.066, 0.13, 4), { at: [s * 0.15, 0.3, -0.02], turn: [0, 0.78, 0], size: [1, 1, 1], color: trim }); k.add(new CylinderGeometry(0.003, 0.036, 0.08, 4), { at: [s * 0.15, 0.29, 0.022], turn: [0, 0.78, 0], color: '#e79aa8' }); } }
  if (hat === 'wide') { k.turned([[0.56, 0.06], [0.57, 0.08], [0.4, 0.17], [0.25, 0.16], [0.23, 0.29], [0.16, 0.34], [0, 0.35]], trim, { turn: [-0.08, 0, 0.1], shade: (v, a) => 0.88 + v * 0.12 + Math.cos(a * 2) * 0.05 }); k.turned([[0.258, 0.16], [0.25, 0.21]], CLOTHS[cfg.color], { turn: [-0.08, 0, 0.1] }); }
  if (cfg.face === 'glasses') for (const s of [-1, 1]) { k.add(new TorusGeometry(0.056, 0.0085, 8, 22), { at: [s * 0.075, -0.01, 0.238], turn: [0, s * 0.3, 0], color: '#3a2a30' }); k.limb([s * 0.125, 0, 0.215], [s * 0.235, 0.01, 0.03], 0.006, 0.006, '#3a2a30'); if (s > 0) k.limb([-0.02, 0, 0.252], [0.02, 0, 0.252], 0.007, 0.007, '#3a2a30'); }
  if (cfg.face === 'visor') k.add(new SphereGeometry(R * 1.12, 26, 6, 0.12, Math.PI - 0.24, Math.PI * 0.42, Math.PI * 0.14), { color: '#2c2a3d', turn: [0, 0, 0], shade: (v) => 0.75 + v * 0.9 });
  if (cfg.face === 'earrings') for (const s of [-1, 1]) { gems.add(new TorusGeometry(0.03, 0.009, 6, 16), { at: [s * R * 1.05, -0.1, 0.01], color: '#e8b742' }); gems.ball([s * R * 1.05, -0.15, 0.01], [0.021, 0.027, 0.021], '#2fa39b'); }
  if (cfg.face === 'dot') gems.ball([0, 0.065, 0.231], [0.014, 0.016, 0.008], '#c0392f');
  if (hat === 'helmet') { k.turned([[0.29, 0.06], [0.285, 0.12], [0.24, 0.24], [0.1, 0.33], [0.03, 0.38], [0, 0.46]], '#d6a83a'); k.ball([0, 0.48, 0], [0.04, 0.07, 0.04], '#c0392f'); }
}
function maskOn(k, color) {
  k.add(new SphereGeometry(HEAD * 1.09, 26, 8, 0, Math.PI, Math.PI * 0.4, Math.PI * 0.2), { color });
  k.add(new SphereGeometry(HEAD * 1.13, 26, 4, 0, Math.PI * 2, Math.PI * 0.47, Math.PI * 0.05), { color: '#2c2a3d' });
}

/** Builds a figure. cfg is a look; extra keys (armor, spear, crown, closed...) are for the people of the map. */
export function person(cfg, { hero = false } = {}) {
  const c = { ...DEFAULT, ...cfg };
  if (cfg.lady && !cfg.form) c.form = 'f';
  if (!BEINGS[c.being]) c.being = 'human';
  const main = CLOTHS[c.color], trim = CLOTHS[c.trim], low = CLOTHS[c.low], shoe = CLOTHS[c.shoe], skin = SKINS[c.skin], hair = c.hairTone || HAIRS[c.hairColor], wide = [0.9, 1, 1.12][c.build];
  c.stubble = c.hair === 'shaved' && !BEINGS[c.being].face && c.being !== 'phitakhon';
  const parts = {}, root = new Group(), body = new Group();
  root.add(body);
  const mat = hero ? heroMat : skinMat;
  const put = (name, clay, pivot, parent = body, outlined = true) => {
    const j = new Group();
    j.position.set(...pivot);
    const geo = clay.geometry(), m = new Mesh(geo, mat);
    m.castShadow = true;
    j.add(m);
    if (outlined) { const l = new Mesh(geo, hero ? heroLine : lineMat); l.renderOrder = hero ? 3 : 0; j.add(l); }
    if (hero) {
      m.renderOrder = 3;
      const g = new Mesh(geo, ghostMat);
      g.renderOrder = 2;
      j.add(g);
    }
    parent.add(j);
    parts[name] = j;
    return j;
  };

  const t = new Clay(), fine = new Clay(); // fine: details too small for an outline
  const tones = { main, trim, low, shoe, skin, wide, form: c.form };
  clothes(c, t, fine, tones);
  if (c.armor) {
    t.turned([[0.176, 0.55], [0.185, 0.62], [0.176, 0.7], [0.12, 0.77]], '#d6a83a', { size: [wide, 1, wide * 0.86], shade: (v, a) => 0.7 + 0.3 * Math.abs(Math.sin(v * 9)) + Math.cos(a * 14) * 0.08 });
    for (const s of [-1, 1]) t.ball([s * 0.19 * wide, 0.73, 0], [0.085, 0.06, 0.085], '#d6a83a');
  }
  put('torso', t, [0, 0, 0]);
  if (fine.p.length) put('fine', fine, [0, 0, 0], parts.torso, false);

  for (const s of [-1, 1]) {
    const l = new Clay();
    leg(l, c, tones);
    put(s < 0 ? 'legR' : 'legL', l, [s * 0.075 * wide, 0.245, 0]);
    // left hand holds the mala, right hand the crystal
    const a = new Clay();
    arm(a, s, c, tones);
    if (s > 0 && c.mala !== false) {
      const col = BEADS[c.beads];
      for (let i = 0; i < 16; i++) { const q = (i / 16) * 6.283; a.ball([0.045 + Math.sin(q) * 0.02, -0.33 + Math.cos(q) * 0.085, 0.03 + Math.sin(q) * 0.045], 0.0165, col); }
      a.ball([0.045, -0.43, 0.03], [0.014, 0.03, 0.014], '#e0ab3e');
    }
    if (s < 0 && c.mala !== false && !c.spear) a.add(new OctahedronGeometry(1), { at: [-0.043, -0.29, 0.045], size: [0.034, 0.066, 0.034], color: STONES[c.stone], shade: (v) => 0.85 + v * 0.35 });
    if (s < 0 && c.spear) { a.limb([-0.05, -0.62, 0.05], [-0.05, 0.62, 0.05], 0.014, 0.014, '#7a4e30'); a.add(new CylinderGeometry(0.002, 0.04, 0.17, 6), { at: [-0.05, 0.7, 0.05], size: [1, 1, 0.4], color: '#dfe5ee' }); a.ball([-0.05, 0.6, 0.05], [0.03, 0.025, 0.03], '#c0392f'); }
    if (c.holds && c.holds !== 'none' && s < 0) held(a, c.holds);
    put(s < 0 ? 'armR' : 'armL', a, [s * (c.form === 'm' ? 0.176 : 0.165) * wide, 0.715, 0]);
  }
  bodyParts(c.being, () => new Clay(), put, { skin, hair, main, trim });
  if (c.back === 'ribbon') { const r = new Clay(); ribbon(r, trim); put('ribbon', r, [0, 0, 0]); }

  const head = new Group();
  head.position.set(0, 1.035, 0.012);
  body.add(head);
  parts.head = head;
  const skull = new SphereGeometry(HEAD, 32, 24);
  skull.rotateY(Math.PI); // the painted face looks along +z
  const f = new Mesh(skull, face(c)[hero ? 1 : 0]);
  f.scale.set(1, 1.02, 0.97);
  f.castShadow = true;
  if (hero) { f.renderOrder = 3; const g = new Mesh(skull, ghostMat); g.renderOrder = 2; head.add(g); }
  const fl = new Mesh(skull, hero ? heroLine : lineMat);
  fl.renderOrder = hero ? 3 : 0;
  head.add(f, fl);
  const k = new Clay();
  const own = OWN_EARS.some((q) => BEINGS[c.being].parts?.includes(q)) || c.being === 'skeleton' || c.hair === 'veil';
  for (const s of [-1, 1]) { if (!own) k.ball([s * HEAD * 0.99, -0.02, 0.005], [0.028, 0.045, 0.034], skin); if (c.lady) k.ball([s * HEAD * 1.04, -0.075, 0.01], 0.016, '#2f8f8c'); }
  const gems = new Clay();
  hairAndHat(k, c, gems);
  headParts(c.being, k, { skin, hair, trim, R: HEAD, bare: c.hat === 'none' });
  put('hair', k, [0, 0, 0], head);
  if (gems.p.length) put('gems', gems, [0, 0, 0], head, false);

  // folded legs, only shown when seated
  const sit = new Clay(), lap = c.robe === 'monk' ? CLOTHS[2] : c.robe === 'yogi' ? CLOTHS[0] : SHORT.includes(c.robe) ? low : main;
  for (const s of [-1, 1]) sit.limb([s * 0.29, 0.07, 0.02], [-s * 0.05, 0.075, 0.21], 0.075, 0.07, lap);
  sit.ball([0, 0.08, 0], [0.27, 0.085, 0.2], lap);
  put('sit', sit, [0, 0, 0]).visible = false;

  body.scale.setScalar([0.84, 1, 1.12][c.tall]);
  root.userData = { parts, body, cfg: c };
  return root;
}

function held(a, what) {
  const at = [-0.05, -0.3, 0.1];
  if (what === 'slice') { // a slice of muzza with two olives, held by the crust
    const q = { turn: [0.5, Math.PI, 0] }, y = -0.27;
    a.add(new CylinderGeometry(0.125, 0.125, 0.022, 3), { at: [-0.04, y, 0.17], ...q, color: '#f4c84f' }); a.add(new CylinderGeometry(0.128, 0.122, 0.016, 3), { at: [-0.04, y - 0.014, 0.165], ...q, color: '#c98b3a' });
    a.limb([-0.155, y + 0.035, 0.115], [0.075, y + 0.035, 0.115], 0.024, 0.024, '#b9742f');
    for (const [x, z] of [[-0.07, 0.15], [-0.015, 0.175]]) a.ball([x, y + 0.045 - (z - 0.12) * 0.5, z], [0.02, 0.013, 0.02], '#5f7a34');
  }
  if (what === 'staff') { a.limb([-0.05, -0.6, 0.06], [-0.05, 0.42, 0.06], 0.016, 0.014, '#7a4e30'); a.ball([-0.05, 0.44, 0.06], 0.035, '#e0ab3e'); }
  if (what === 'lute') { a.ball([0.05, -0.2, 0.19], [0.1, 0.12, 0.05], '#a5633a'); a.limb([0.08, -0.12, 0.2], [0.27, 0.22, 0.2], 0.022, 0.016, '#6d3b2a'); }
  if (what === 'book') a.add(new CylinderGeometry(0.1, 0.1, 0.05, 4), { at: [0.03, -0.24, 0.16], turn: [0.5, 0.78, 0], size: [1.4, 1, 0.8], color: '#d9992b' });
  if (what === 'basket') { a.turned([[0.05, 0], [0.1, 0.09], [0.105, 0.1]], '#b98a4e', { at }); for (let i = 0; i < 5; i++) a.ball([at[0] + Math.cos(i) * 0.05, at[1] + 0.11, at[2] + Math.sin(i) * 0.05], 0.034, ['#d0453f', '#f2a3c0', '#f7d469'][i % 3]); }
}

/** Poses. time in seconds, speed 0..1 of walking. */
export function animate(p, pose, time) {
  const { parts: q, body } = p.userData;
  if (!q.head) { animal(p, pose, time); return; }
  const s = Math.sin, sitting = pose === 'sit' || pose === 'throne' || pose === 'lie';
  body.rotation.set(0, 0, 0);
  body.position.set(0, 0, 0);
  q.sit.visible = pose === 'sit';
  q.legL.visible = q.legR.visible = pose !== 'sit';
  q.torso.scale.set(1, 1, 1);
  q.torso.position.y = 0;
  q.head.rotation.set(0, 0, 0);
  q.head.position.y = 1.035;
  q.legL.rotation.x = q.legR.rotation.x = 0;
  const breath = s(time * 1.7), size = body.scale.y, lying = pose === 'lie';
  if (q.tail) { q.tail.visible = !lying; q.tail.rotation.y = s(time * (pose === 'walk' ? 6 : 1.6)) * 0.16; q.tail.position.y = pose === 'sit' ? 0.5 : 0.36; }
  if (q.wingL) { const f = 0.1 + s(time * (pose === 'walk' || pose === 'dance' ? 7 : 1.7)) * (pose === 'walk' || pose === 'dance' ? 0.2 : 0.07); q.wingL.visible = q.wingR.visible = !lying; q.wingL.rotation.y = f; q.wingR.rotation.y = -f; }
  if (q.ribbon) q.ribbon.position.y = s(time * 1.3) * 0.012;
  if (pose === 'walk') {
    const w = time * 9.5;
    q.legL.rotation.x = s(w) * 0.75; q.legR.rotation.x = -s(w) * 0.75;
    q.armL.rotation.set(-s(w) * 0.6, 0, 0.12); q.armR.rotation.set(s(w) * 0.6, 0, -0.12);
    body.position.y = Math.abs(s(w)) * 0.045;
    body.rotation.x = 0.06; body.rotation.z = s(w) * 0.03;
  } else if (pose === 'dance') {
    const w = time * 3.2;
    q.armL.rotation.set(-1.2 - s(w) * 0.5, 0, 1.5 + s(w) * 0.6); q.armR.rotation.set(-1.2 + s(w) * 0.5, 0, -1.5 + s(w) * 0.6);
    q.legL.rotation.x = Math.max(0, s(w)) * -0.8; q.legR.rotation.x = Math.max(0, -s(w)) * -0.8;
    body.rotation.y = s(w * 0.5) * 0.7; body.rotation.z = s(w) * 0.1;
    body.position.y = Math.abs(s(w)) * 0.05;
    q.head.rotation.z = -s(w) * 0.16;
  } else if (sitting) {
    q.armL.rotation.set(-0.72, 0, -0.16); q.armR.rotation.set(-0.72, 0, 0.16);
    q.head.rotation.x = 0.08 + breath * 0.015;
    if (pose === 'sit') { body.position.y = -0.34 * size; q.sit.position.y = 0.34; q.torso.scale.set(0.96, 1 + breath * 0.008, 0.96); } else q.sit.position.y = 0;
    if (pose === 'lie') { q.armL.rotation.set(-0.1, 0, 0.28); q.armR.rotation.set(-0.1, 0, -0.28); body.rotation.x = -Math.PI / 2; body.position.set(0, 0.2, 0.55); }
  } else {
    q.armL.rotation.set(0, 0, 0.1 + breath * 0.02); q.armR.rotation.set(0, 0, -0.1 - breath * 0.02);
    q.torso.scale.y = 1 + breath * 0.006;
    q.head.position.y = 1.035 + breath * 0.005;
    if (pose === 'talk') { q.head.rotation.x = s(time * 5) * 0.05; q.armR.rotation.x = -0.5 + s(time * 3) * 0.25; }
  }
}

function beast(legs, build) {
  const root = new Group(), body = new Group(), parts = {};
  root.add(body);
  const put = (name, clay, at) => {
    const j = new Group(), g = clay.geometry(), m = new Mesh(g, skinMat);
    m.castShadow = true;
    j.position.set(...at);
    j.add(m, new Mesh(g, lineMat));
    body.add(j);
    parts[name] = j;
  };
  const b = new Clay();
  build(b);
  put('trunk', b, [0, 0, 0]);
  legs.at.forEach((at, i) => { const l = new Clay(); l.limb([0, -legs.len, 0], [0, 0.03, 0], legs.r * 0.8, legs.r * 1.15, legs.color); l.ball([0, -legs.len, 0.01], [legs.r * 0.95, legs.r * 0.5, legs.r], legs.hoof); put(`l${i}`, l, at); });
  root.userData = { parts, body, legs: legs.at.length };
  return root;
}
export const deer = () => beast({ at: [[-0.08, 0.4, 0.2], [0.08, 0.4, 0.2], [-0.08, 0.4, -0.2], [0.08, 0.4, -0.2]], len: 0.36, r: 0.032, color: '#a96a35', hoof: '#3a2418' }, (b) => {
  b.ball([0, 0.48, 0], [0.135, 0.14, 0.29], '#bd7b42', { shade: (v) => (v < 0.3 ? 1.5 : 0.95) });
  b.limb([0, 0.5, 0.22], [0, 0.8, 0.34], 0.08, 0.05, '#bd7b42');
  b.ball([0, 0.85, 0.4], [0.066, 0.066, 0.11], '#c98a50'); b.ball([0, 0.835, 0.5], 0.024, '#2b1a24');
  for (const s of [-1, 1]) {
    b.ball([s * 0.058, 0.87, 0.42], 0.015, '#1d1118'); b.ball([s * 0.1, 0.9, 0.34], [0.05, 0.026, 0.02], '#e3b98c');
    b.limb([s * 0.03, 0.9, 0.36], [s * 0.1, 1.08, 0.3], 0.013, 0.009, '#6d4a2c'); b.limb([s * 0.075, 1.0, 0.325], [s * 0.05, 1.12, 0.38], 0.01, 0.006, '#6d4a2c');
    for (let i = 0; i < 5; i++) b.ball([s * 0.122, 0.52 + (i % 2) * 0.05, -0.18 + i * 0.09], [0.012, 0.018, 0.018], '#f6e3c8');
  }
  b.ball([0, 0.55, -0.29], [0.035, 0.05, 0.035], '#fff4e2');
});
export const elephant = () => beast({ at: [[-0.2, 0.5, 0.3], [0.2, 0.5, 0.3], [-0.2, 0.5, -0.32], [0.2, 0.5, -0.32]], len: 0.46, r: 0.12, color: '#d4cedd', hoof: '#a8a0b4' }, (b) => {
  const w = '#e6e1ec';
  b.ball([0, 0.82, 0], [0.4, 0.4, 0.6], w); b.ball([0, 1.1, 0.62], [0.27, 0.29, 0.26], w);
  b.limb([0, 0.62, 0.92], [0, 1.02, 0.82], 0.06, 0.11, w); b.limb([0, 0.36, 0.98], [0, 0.64, 0.92], 0.045, 0.062, w); b.ball([0, 0.36, 1.0], 0.046, w);
  for (const s of [-1, 1]) {
    b.ball([s * 0.33, 1.1, 0.52], [0.06, 0.27, 0.2], '#d4cedd'); b.ball([s * 0.17, 1.17, 0.82], 0.026, '#1d1118');
    b.limb([s * 0.13, 0.92, 0.82], [s * 0.17, 0.84, 1.06], 0.032, 0.012, '#fff8e0');
  }
  b.add(new CylinderGeometry(0.42, 0.42, 0.62, 24, 1, true, -1.7, 3.4), { at: [0, 0.83, 0], turn: [Math.PI / 2, 0, Math.PI], size: [1, 1, 1], color: '#a83a3a' });
  b.add(new CylinderGeometry(0.428, 0.428, 0.06, 24, 1, true, -1.7, 3.4), { at: [0, 0.83, 0.3], turn: [Math.PI / 2, 0, Math.PI], color: '#f0c95a' });
  b.turned([[0.2, 1.2], [0.22, 1.24], [0.2, 1.3]], '#e8b742'); b.turned([[0.26, 1.72], [0.16, 1.82], [0.03, 1.95], [0, 2.02]], '#a83a3a');
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.limb([x * 0.15, 1.25, z * 0.15], [x * 0.17, 1.74, z * 0.17], 0.018, 0.018, '#e8b742');
  b.turned([[0.12, 1.36], [0.15, 1.38], [0.02, 1.42]], '#f0c95a', { at: [0, 0, 0.66], size: [1, 1, 1] });
});
function animal(p, pose, time) {
  const { parts, body, legs } = p.userData, w = time * 6;
  for (let i = 0; i < legs; i++) parts[`l${i}`].rotation.x = pose === 'walk' ? Math.sin(w + (i === 1 || i === 2 ? Math.PI : 0)) * 0.45 : 0;
  body.position.y = pose === 'walk' ? Math.abs(Math.sin(w)) * 0.02 : 0;
}

export function boat() {
  const root = new Group(), k = new Clay();
  const hull = (v, a) => 0.7 + v * 0.35 + Math.cos(a * 14) * 0.05;
  k.turned([[0.02, 0], [0.34, 0.05], [0.47, 0.22], [0.5, 0.3], [0.44, 0.3], [0.4, 0.22], [0, 0.2]], '#8f3036', { size: [0.62, 1, 1.85], shade: hull });
  k.turned([[0.5, 0.29], [0.525, 0.31], [0.5, 0.345], [0.46, 0.33]], '#e8b742', { size: [0.62, 1, 1.85] });
  for (const s of [-1, 1]) { k.limb([0, 0.28, s * 0.88], [0, 0.74, s * 1.12], 0.07, 0.04, '#e8b742'); k.ball([0, 0.78, s * 1.14], [0.06, 0.075, 0.08], ['#4fb9a9', '#e88fb4'][s > 0 ? 1 : 0]); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.limb([x * 0.2, 0.28, z * 0.32], [x * 0.2, 1.42, z * 0.32], 0.02, 0.018, '#a5633a');
  k.add(new CylinderGeometry(0.1, 0.44, 0.24, 4), { at: [0, 1.52, 0], turn: [0, Math.PI / 4, 0], size: [0.95, 1, 1.35], color: '#a83a3a' });
  k.add(new CylinderGeometry(0.455, 0.455, 0.04, 4), { at: [0, 1.4, 0], turn: [0, Math.PI / 4, 0], size: [0.95, 1, 1.35], color: '#e8b742' });
  k.ball([0, 1.7, 0], [0.04, 0.08, 0.04], '#e8b742');
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.ball([s * 0.62 * 0.49 * Math.cos((i - 4) * 0.27), 0.2, (i - 4) * 0.2], 0.022, ['#4fb9a9', '#f7d469', '#e88fb4'][i % 3]);
  const g = k.geometry(), m = new Mesh(g, skinMat);
  m.castShadow = true;
  root.add(m, new Mesh(g, lineMat));
  return root;
}
