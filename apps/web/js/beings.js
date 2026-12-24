// The peoples a traveller can belong to, and the pieces that make each one different.
// Every one of them exists in a feminine, a masculine and a non-binary version.
import { CylinderGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry } from '../vendor/three.min.js';

export const GROUPS = ['sutra', 'thai', 'tibet', 'fantasy'];
const all = (h) => ({ f: h, m: h, n: h });
/** start: skin and hair colours, hair and beard for each version. All of it can be changed afterwards. */
export const BEINGS = {
  human: { group: 'sutra', skin: 1, hairColor: 0, hair: { f: 'long', m: 'short', n: 'bob' } },
  apsara: { group: 'sutra', skin: 0, hairColor: 0, hair: { f: 'topknot', m: 'topknot', n: 'bun' }, parts: ['tiara', 'ribbon'] },
  gandharva: { group: 'sutra', skin: 2, hairColor: 12, hair: { f: 'waves', m: 'curly', n: 'topknot' }, parts: ['halo', 'garland'] },
  asura: { group: 'sutra', skin: 9, hairColor: 13, hair: { f: 'topknot', m: 'mohawk', n: 'pony' }, beard: { m: 'moustache' }, parts: ['faces', 'arms', 'tusks'], face: 'fierce' },
  yaksha: { group: 'sutra', skin: 6, hairColor: 0, hair: { f: 'long', m: 'short', n: 'bob' }, beard: { m: 'moustache' }, parts: ['spire', 'tusks'], face: 'fierce' },
  garuda: { group: 'sutra', skin: 8, hairColor: 5, hair: all('mohawk'), parts: ['beak', 'wings', 'birdTail'], face: 'beast' },
  naga: { group: 'sutra', skin: 7, hairColor: 8, hair: { f: 'long', m: 'topknot', n: 'braids' }, parts: ['hood', 'snakeTail'] },
  kinnari: { group: 'thai', skin: 1, hairColor: 0, hair: { f: 'bun', m: 'short', n: 'bob' }, parts: ['spire', 'wings', 'birdTail'] },
  singha: { group: 'thai', skin: 8, hairColor: 13, hair: all('shaved'), parts: ['mane', 'roundEars', 'snout', 'tuftTail'], face: 'beast' },
  vanara: { group: 'thai', patch: '#e6a98c', skin: 11, hairColor: 7, hair: all('shaved'), parts: ['tiara', 'monkey', 'snout', 'longTail'], face: 'beast' },
  hatsadiling: { group: 'thai', skin: 13, hairColor: 8, hair: all('shaved'), parts: ['tiara', 'bigEars', 'trunk', 'wings', 'birdTail'], face: 'beast' },
  nariphon: { group: 'thai', skin: 2, hairColor: 11, hair: { f: 'waves', m: 'short', n: 'curly' }, parts: ['leaves'] },
  phitakhon: { group: 'thai', skin: 1, hairColor: 0, hair: all('shaved'), parts: ['spiritMask'] },
  snowlion: { group: 'tibet', skin: 11, hairColor: 8, hair: all('shaved'), parts: ['mane', 'roundEars', 'snout', 'tuftTail'], face: 'beast' },
  windhorse: { group: 'tibet', skin: 11, hairColor: 13, hair: all('mohawk'), parts: ['tallEars', 'muzzle', 'jewel', 'hairTail'], face: 'beast' },
  druk: { group: 'tibet', skin: 7, hairColor: 13, hair: all('mohawk'), parts: ['longHorns', 'muzzle', 'whiskers', 'snakeTail'], face: 'fierceBeast' },
  migo: { group: 'tibet', patch: '#8d9dba', skin: 11, hairColor: 6, hair: all('shaved'), parts: ['fur'], face: 'beast' },
  tsen: { group: 'tibet', skin: 9, hairColor: 0, hair: { f: 'braids', m: 'long', n: 'pony' }, beard: { m: 'moustache' }, parts: ['warHelmet'], face: 'fierce' },
  skeleton: { group: 'tibet', skin: 11, hairColor: 7, hair: all('shaved'), parts: ['skullCrown'], face: 'skull' },
  stag: { group: 'tibet', skin: 3, hairColor: 2, hair: { f: 'shaved', m: 'shaved', n: 'mohawk' }, parts: ['leafEars', 'antlers', 'muzzle', 'stubTail'], face: 'beast' },
  elf: { group: 'fantasy', skin: 0, hairColor: 4, hair: { f: 'waves', m: 'long', n: 'pony' }, parts: ['pointedEars'] },
  dwarf: { group: 'fantasy', skin: 1, hairColor: 5, hair: { f: 'braids', m: 'long', n: 'buns' }, beard: { m: 'braided', n: 'short' }, tall: 0, build: 2 },
  halfling: { group: 'fantasy', skin: 1, hairColor: 2, hair: all('curly'), parts: ['tipEars'], tall: 0 },
  gnome: { group: 'fantasy', skin: 0, hairColor: 7, hair: { f: 'buns', m: 'short', n: 'bob' }, beard: { m: 'long' }, parts: ['tipEars', 'cone'], tall: 0 },
  orc: { group: 'fantasy', skin: 6, hairColor: 0, hair: { f: 'pony', m: 'topknot', n: 'mohawk' }, parts: ['tusks', 'tipEars'], build: 2, tall: 2 },
  goblin: { group: 'fantasy', skin: 6, hairColor: 3, hair: { f: 'buns', m: 'mohawk', n: 'short' }, parts: ['pointedEars'], face: 'fierce', tall: 0, build: 0 },
  faun: { group: 'fantasy', skin: 2, hairColor: 2, hair: { f: 'waves', m: 'curly', n: 'curly' }, beard: { m: 'goatee' }, parts: ['leafEars', 'horns', 'stubTail'] },
};

/** The look a being starts from, in one of its three versions. */
export function startOf(being, form) {
  const b = BEINGS[being];
  return { being, form, skin: b.skin, hairColor: b.hairColor, hair: b.hair[form], beard: b.beard?.[form] || 'none', tall: b.tall ?? 1, build: b.build ?? 1 };
}

const GOLD = '#e8b742', LIT = '#f2cd63', BONE = '#fff8e0', DARK = '#2b1a24';
const both = (f) => { f(-1); f(1); };
const cone = (k, at, r, len, turn, color, more) => k.add(new CylinderGeometry(0.003, r, len, 9), { at, turn, color, ...more });
const chain = (k, pts, r0, r1, color, more) => { for (let i = 1; i < pts.length; i++) { const a = r0 + ((r1 - r0) * (i - 1)) / (pts.length - 1), b = r0 + ((r1 - r0) * i) / (pts.length - 1); k.limb(pts[i - 1], pts[i], a, b, color, more); k.ball(pts[i], b * 1.02, color, more); } };

// Pieces of the head. k: clay, c: { skin, hair, R, bare } with bare = nothing worn on the head.
const HEAD_PARTS = {
  tiara(k, { R, bare }) {
    if (!bare) return;
    k.add(new TorusGeometry(R * 1.09, 0.017, 8, 30), { at: [0, 0.1, 0], turn: [Math.PI / 2 - 0.12, 0, 0], color: GOLD });
    for (let i = -2; i <= 2; i++) { const a = i * 0.3, h = 0.15 - Math.abs(i) * 0.035; cone(k, [Math.sin(a) * R * 1.09, 0.11 + h / 2, Math.cos(a) * R * 1.09], 0.036, h, [0.06, a, 0], LIT, { size: [1, 1, 0.45] }); }
    k.ball([0, 0.15, R * 1.13], [0.02, 0.028, 0.014], '#d0453f');
  },
  spire(k, { R, bare }) {
    if (!bare) return;
    k.turned([[R * 1.1, 0.08], [R * 1.15, 0.1], [R * 1.1, 0.15], [0.17, 0.18], [0.185, 0.2], [0.125, 0.25], [0.135, 0.27], [0.08, 0.32], [0.09, 0.34], [0.035, 0.42], [0.012, 0.58], [0, 0.6]], GOLD);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.ball([Math.sin(a) * R * 1.16, 0.115, Math.cos(a) * R * 1.13], 0.019, i % 2 ? '#d0453f' : '#3f8a5c'); }
    both((s) => cone(k, [s * 0.27, 0.12, 0.02], 0.04, 0.2, [0, 0, -s * 0.35], LIT, { size: [0.5, 1, 1] }));
  },
  halo(k) { k.add(new TorusGeometry(0.33, 0.014, 8, 40), { at: [0, 0.06, -0.17], color: LIT }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; k.ball([Math.sin(a) * 0.36, 0.06 + Math.cos(a) * 0.36, -0.17], 0.017, GOLD); } },
  faces(k, { skin }) {
    both((s) => {
      k.ball([s * 0.175, -0.015, -0.055], [0.15, 0.175, 0.165], skin);
      const at = (u, y) => [s * (0.175 + Math.cos(u) * 0.152), y, -0.055 + Math.sin(u) * 0.166];
      for (const u of [0.05, 0.75]) { k.ball(at(u, 0.01), [0.02, 0.028, 0.02], '#fffaf2'); k.ball(at(u, 0.008).map((v, i) => v + (i === 0 ? s * 0.012 : 0)), [0.012, 0.018, 0.013], DARK); }
      k.limb(at(0.15, -0.075), at(0.62, -0.075), 0.007, 0.007, '#8b3f3a');
    });
  },
  tusks(k) { both((s) => cone(k, [s * 0.05, -0.095, 0.216], 0.011, 0.042, [0.15, 0, -s * 0.12], BONE)); },
  beak(k) { cone(k, [0, -0.05, 0.3], 0.074, 0.21, [Math.PI / 2 + 0.42, 0, 0], '#e58a2a', { size: [1, 1, 0.85] }); k.ball([0, -0.028, 0.23], [0.06, 0.04, 0.045], '#e58a2a'); },
  hood(k, { skin, hair }) {
    k.ball([0, 0.13, -0.21], [0.31, 0.33, 0.035], skin, { shade: (v) => 0.6 + v * 0.35 });
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.43, r = 0.4 - Math.abs(i) * 0.018, x = Math.sin(a) * r, y = 0.12 + Math.cos(a) * r;
      chain(k, [[Math.sin(a) * 0.12, 0.05, -0.23], [Math.sin(a) * 0.3, 0.12 + Math.cos(a) * 0.3, -0.21], [x, y, -0.15]], 0.045, 0.04, skin);
      k.ball([x, y + 0.004, -0.115], [0.05, 0.042, 0.07], skin);
      both((s) => k.ball([x + s * 0.026, y + 0.026, -0.075], 0.011, '#ffe08a'));
      cone(k, [x, y + 0.055, -0.14], 0.018, 0.05, [0, 0, 0], hair);
    }
  },
  mane(k, { hair, R }) {
    for (const [n, r, z, b] of [[15, 0.262, 0.02, 0.07], [13, 0.262, -0.1, 0.092], [9, 0.18, -0.2, 0.1]]) for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      k.ball([Math.sin(a) * r, Math.cos(a) * r, z], [b, b, b * 0.85], hair, { shade: (v) => 0.78 + v * 0.3 });
    }
    for (let i = 0; i < 3; i++) cone(k, [0, 0.27 - i * 0.02, 0.06 - i * 0.11], 0.05, 0.13, [-0.5 - i * 0.3, 0, 0], hair);
  },
  roundEars(k, { skin }) { both((s) => { k.ball([s * 0.19, 0.225, 0.02], [0.068, 0.072, 0.034], skin); k.ball([s * 0.19, 0.222, 0.046], [0.04, 0.044, 0.015], '#e79aa8'); }); },
  tallEars(k, { skin }) { both((s) => { cone(k, [s * 0.12, 0.31, 0], 0.05, 0.2, [0, 0, -s * 0.2], skin, { size: [1, 1, 0.6] }); cone(k, [s * 0.12, 0.3, 0.02], 0.028, 0.13, [0, 0, -s * 0.2], '#e79aa8', { size: [1, 1, 0.6] }); }); },
  leafEars(k, { skin }) { both((s) => { k.ball([s * 0.295, 0.04, -0.01], [0.09, 0.042, 0.028], skin, { turn: [0, 0, s * 0.25] }); k.ball([s * 0.3, 0.04, 0.012], [0.058, 0.024, 0.016], '#e79aa8', { turn: [0, 0, s * 0.25] }); }); },
  bigEars(k, { skin }) { both((s) => { k.ball([s * 0.33, 0.01, -0.03], [0.155, 0.19, 0.03], skin); k.ball([s * 0.325, 0, 0], [0.11, 0.14, 0.015], '#e7a8b0'); }); },
  monkey(k, { skin }) { both((s) => { k.ball([s * 0.262, 0.01, 0], [0.062, 0.078, 0.032], skin); k.ball([s * 0.268, 0.008, 0.024], [0.038, 0.05, 0.014], '#e7a8b0'); }); },
  pointedEars(k, { skin }) { both((s) => { k.limb([s * 0.215, -0.02, 0.01], [s * 0.41, 0.085, -0.05], 0.045, 0.004, skin); k.limb([s * 0.235, -0.008, 0.032], [s * 0.35, 0.058, -0.012], 0.02, 0.003, '#d98a86'); }); },
  tipEars(k, { skin }) { both((s) => k.limb([s * 0.215, -0.02, 0.01], [s * 0.305, 0.06, -0.02], 0.045, 0.006, skin)); },
  snout(k, { skin }) {
    k.ball([0, -0.085, 0.205], [0.088, 0.062, 0.075], skin, { shade: (v) => 0.95 + v * 0.12 });
    k.ball([0, -0.05, 0.277], [0.032, 0.022, 0.018], '#6b3a3a'); k.limb([0, -0.07, 0.281], [0, -0.095, 0.277], 0.005, 0.005, DARK);
    both((s) => k.limb([0, -0.095, 0.278], [s * 0.042, -0.108, 0.262], 0.005, 0.005, DARK));
  },
  muzzle(k, { skin }) {
    k.ball([0, -0.085, 0.25], [0.084, 0.072, 0.16], skin, { shade: (v) => 0.84 + v * 0.2 });
    both((s) => k.ball([s * 0.034, -0.06, 0.39], [0.013, 0.016, 0.012], DARK));
    both((s) => k.limb([0, -0.115, 0.392], [s * 0.056, -0.106, 0.345], 0.005, 0.005, DARK));
  },
  trunk(k, { skin }) { chain(k, [[0, -0.05, 0.2], [0, -0.1, 0.29], [0, -0.2, 0.33], [0, -0.29, 0.34], [0, -0.34, 0.39], [0, -0.32, 0.44]], 0.07, 0.03, skin); both((s) => k.limb([s * 0.075, -0.1, 0.2], [s * 0.1, -0.13, 0.33], 0.02, 0.004, BONE)); },
  jewel(k) { k.turned([[0.05, 0.3], [0.065, 0.32], [0.05, 0.34]], GOLD); k.add(new OctahedronGeometry(1), { at: [0, 0.42, 0], size: [0.05, 0.075, 0.05], color: '#7fd4e0', shade: (v) => 0.9 + v * 0.3 }); both((s) => k.ball([s * 0.055, 0.36, 0], 0.026, '#d0453f')); },
  longHorns(k) { both((s) => { chain(k, [[s * 0.09, 0.2, 0.04], [s * 0.14, 0.32, -0.03], [s * 0.17, 0.4, -0.13], [s * 0.21, 0.5, -0.17]], 0.032, 0.008, BONE); k.limb([s * 0.14, 0.32, -0.03], [s * 0.21, 0.38, 0.02], 0.018, 0.004, BONE); }); },
  horns(k) { both((s) => chain(k, [[s * 0.09, 0.2, 0.09], [s * 0.115, 0.285, 0.075], [s * 0.115, 0.35, 0.02]], 0.03, 0.008, '#d9c7a0')); },
  antlers(k) {
    both((s) => {
      chain(k, [[s * 0.08, 0.2, 0.02], [s * 0.15, 0.33, -0.02], [s * 0.24, 0.43, -0.02], [s * 0.26, 0.55, 0.01]], 0.022, 0.009, '#b98a5a');
      k.limb([s * 0.15, 0.33, -0.02], [s * 0.12, 0.45, 0.04], 0.014, 0.005, '#b98a5a'); k.limb([s * 0.24, 0.43, -0.02], [s * 0.34, 0.5, 0.01], 0.013, 0.005, '#b98a5a');
      k.ball([s * 0.15, 0.33, -0.02], [0.024, 0.02, 0.024], '#d0453f');
    });
  },
  whiskers(k, { hair }) {
    both((s) => { chain(k, [[s * 0.06, -0.07, 0.33], [s * 0.18, -0.05, 0.37], [s * 0.26, -0.12, 0.35], [s * 0.33, -0.1, 0.32]], 0.011, 0.004, LIT); for (let i = 0; i < 4; i++) cone(k, [s * (0.225 + (i % 2) * 0.02), 0.09 - i * 0.075, -0.05], 0.045, 0.15, [0, 0, -s * (1.3 + i * 0.22)], hair); });
    for (let i = 0; i < 3; i++) cone(k, [(i - 1) * 0.045, -0.16, 0.2], 0.022, 0.1, [Math.PI - 0.3, 0, 0], hair);
  },
  leaves(k) {
    k.limb([0, 0.23, -0.02], [0.02, 0.38, -0.03], 0.016, 0.011, '#6d4a2c');
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; k.ball([Math.sin(a) * 0.15, 0.275 - (i % 2) * 0.03, Math.cos(a) * 0.14], [0.062, 0.016, 0.1], i % 2 ? '#5f9a3f' : '#7fb84f', { turn: [0.5, a, 0] }); }
    both((s) => k.ball([s * 0.05 + 0.02, 0.4, -0.03], [0.055, 0.014, 0.03], '#7fb84f', { turn: [0, 0, s * 0.5] }));
  },
  spiritMask(k, { R, bare }) {
    k.add(new SphereGeometry(R * 1.1, 26, 14, 0.2, Math.PI - 0.4, Math.PI * 0.2, Math.PI * 0.62), { size: [1, 1.08, 1], color: '#f6ecd2' });
    both((s) => { k.ball([s * 0.095, 0.035, 0.232], [0.05, 0.056, 0.02], '#d0453f'); k.ball([s * 0.095, 0.035, 0.244], [0.036, 0.041, 0.018], '#fffaf2'); k.ball([s * 0.09, 0.032, 0.256], [0.017, 0.021, 0.014], DARK); chain(k, [[s * 0.05, 0.12, 0.235], [s * 0.1, 0.145, 0.222], [s * 0.15, 0.11, 0.195]], 0.012, 0.007, '#2f8f8c'); chain(k, [[s * 0.18, -0.02, 0.19], [s * 0.2, -0.08, 0.15], [s * 0.17, -0.12, 0.17]], 0.012, 0.008, '#3b5db0'); cone(k, [s * 0.235, 0.03, 0.1], 0.05, 0.16, [0, 0, -s * 1.1], '#f7d469'); });
    chain(k, [[0, 0, 0.24], [0, 0.0, 0.34], [0, 0.04, 0.43], [0, 0.12, 0.47]], 0.036, 0.012, '#d0453f');
    k.ball([0, -0.115, 0.215], [0.098, 0.045, 0.04], '#7a1f2a'); for (let i = -3; i <= 3; i++) k.ball([i * 0.024, -0.1, 0.25 - Math.abs(i) * 0.005], [0.011, 0.016, 0.009], '#fffaf2');
    if (bare) { k.turned([[0.18, 0.17], [0.13, 0.26], [0.17, 0.36], [0.26, 0.45], [0.25, 0.46], [0.12, 0.34], [0, 0.32]], '#c9a05a'); for (const [y, r, q] of [[0.2, 0.168, '#d0453f'], [0.27, 0.136, '#3b5db0'], [0.37, 0.182, '#3f8a5c']]) k.add(new TorusGeometry(r, 0.013, 6, 28), { at: [0, y, 0], turn: [Math.PI / 2, 0, 0], color: q }); }
  },
  fur(k, { skin, hair }) {
    for (let i = 0; i < 34; i++) { const a = i * 2.4, y = 0.24 - (i / 34) * 0.42, r = Math.sqrt(Math.max(0, 0.062 - y * y)) + 0.012, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 0.1 && y < 0.13) continue; k.ball([x, y, z], [0.07, 0.075, 0.07], i % 4 ? skin : hair, { shade: (v) => 0.76 + v * 0.3 }); }
    for (let i = -3; i <= 3; i++) k.ball([i * 0.058, -0.185 - (i % 2 ? 0 : 0.02), 0.14 - Math.abs(i) * 0.018], [0.05, 0.062, 0.05], skin, { shade: (v) => 0.76 + v * 0.3 });
    k.ball([0, -0.045, 0.232], [0.028, 0.02, 0.02], '#4a5686');
  },
  warHelmet(k, { R, bare }) {
    if (!bare) return;
    k.turned([[0.29, 0.07], [0.285, 0.12], [0.24, 0.22], [0.11, 0.31], [0.03, 0.35], [0.02, 0.42], [0, 0.43]], '#7a2440');
    k.add(new TorusGeometry(0.287, 0.018, 8, 30), { at: [0, 0.095, 0], turn: [Math.PI / 2, 0, 0], color: GOLD });
    for (let i = -1; i <= 1; i++) { k.limb([i * 0.07, 0.26, -0.08], [i * 0.16, 0.6, -0.12], 0.009, 0.007, '#7a4e30'); k.ball([i * 0.16 + 0.055, 0.54, -0.12], [0.06, 0.05, 0.008], ['#f7d469', '#d0453f', '#f7d469'][i + 1]); }
  },
  skullCrown(k, { bare }) {
    if (!bare) return;
    k.add(new TorusGeometry(0.252, 0.02, 8, 30), { at: [0, 0.11, 0], turn: [Math.PI / 2 - 0.1, 0, 0], color: GOLD });
    for (let i = -2; i <= 2; i++) { const a = i * 0.5, x = Math.sin(a) * 0.262, z = Math.cos(a) * 0.262; k.ball([x, 0.18, z], [0.04, 0.044, 0.036], '#fffaf2'); both((s) => k.ball([Math.sin(a + s * 0.06) * 0.295, 0.182, Math.cos(a + s * 0.06) * 0.295], 0.01, DARK)); cone(k, [x, 0.27, z], 0.022, 0.09, [0, 0, 0], ['#3b5db0', '#f7d469', '#d0453f', '#f7d469', '#3f8a5c'][i + 2]); }
    both((s) => k.ball([s * 0.27, -0.02, 0], [0.03, 0.12, 0.09], ['#d0453f', '#f7d469'][s > 0 ? 1 : 0]));
  },
  cone(k, { bare, trim }) { if (!bare) return; k.turned([[0.285, 0.07], [0.29, 0.1], [0.2, 0.26], [0.1, 0.45], [0.03, 0.62], [0, 0.64]], trim, { turn: [-0.12, 0, 0] }); k.add(new TorusGeometry(0.275, 0.026, 8, 30), { at: [0, 0.085, 0], turn: [Math.PI / 2 - 0.1, 0, 0], color: '#f4f0ea' }); },
};
/** Beings with ears of their own do not get human ones. */
export const OWN_EARS = ['roundEars', 'tallEars', 'leafEars', 'bigEars', 'monkey', 'pointedEars', 'tipEars', 'fur', 'faces', 'spiritMask'];

export function headParts(being, clay, about) { for (const p of BEINGS[being].parts || []) HEAD_PARTS[p]?.(clay, about); }

/** Pieces of the body: put(name, clay, pivot) adds a part that can move on its own. */
export function bodyParts(being, make, put, { skin, hair, main, trim }) {
  const has = (p) => (BEINGS[being].parts || []).includes(p);
  if (has('wings')) both((s) => {
    const w = make(), top = being === 'garuda' ? '#f0c04a' : being === 'hatsadiling' ? '#7fb8c4' : '#f2cd63', tip = being === 'garuda' ? '#c0472f' : being === 'hatsadiling' ? '#3b5db0' : '#4fae8c';
    chain(w, [[0, 0, 0], [s * 0.16, 0.12, -0.05], [s * 0.34, 0.1, -0.09]], 0.035, 0.024, top);
    for (let i = 0; i < 7; i++) { const f = i / 6, a = 0.15 + f * 1.05, len = 0.2 + f * 0.13, x = 0.04 + f * 0.27; w.ball([s * (x + Math.sin(a) * len * 0.45), 0.09 - Math.cos(a) * len * 0.75 + f * 0.04, -0.06 - f * 0.03], [0.044, len * 0.78, 0.014], i % 2 ? tip : top, { turn: [0, 0, s * a] }); }
    put(s < 0 ? 'wingR' : 'wingL', w, [s * 0.05, 0.62, -0.13]);
  });
  const t = make();
  if (has('birdTail')) for (let i = -2; i <= 2; i++) { t.ball([i * 0.07, 0.03 + (2 - Math.abs(i)) * 0.03, -0.2], [0.045, 0.02, 0.2], ['#c0472f', '#f2cd63', '#4fae8c', '#f2cd63', '#c0472f'][i + 2], { turn: [0.5, i * -0.32, 0] }); }
  if (has('snakeTail')) { chain(t, [[0, 0, 0], [0.02, -0.16, -0.16], [0.12, -0.25, -0.33], [0.3, -0.27, -0.36], [0.4, -0.27, -0.22], [0.47, -0.22, -0.12]], 0.095, 0.02, skin, { shade: (v) => 0.8 + v * 0.2 }); if (being === 'druk') for (const [x, y, z] of [[0.02, -0.06, -0.2], [0.09, -0.15, -0.36], [0.24, -0.18, -0.4]]) cone(t, [x, y, z], 0.035, 0.09, [-0.4, 0, 0], hair); }
  if (has('longTail')) chain(t, [[0, 0, 0], [0, -0.12, -0.18], [0.03, -0.08, -0.36], [0.05, 0.12, -0.44], [0.05, 0.3, -0.38], [0.05, 0.36, -0.28], [0.05, 0.3, -0.24]], 0.03, 0.022, skin);
  if (has('tuftTail')) { chain(t, [[0, 0, 0], [0, -0.06, -0.17], [0.03, 0.06, -0.3], [0.05, 0.22, -0.33]], 0.028, 0.022, skin); for (const [x, y, z] of [[0.05, 0.3, -0.33], [0.01, 0.34, -0.3], [0.1, 0.35, -0.31], [0.05, 0.4, -0.36]]) t.ball([x, y, z], 0.065, hair); }
  if (has('hairTail')) { chain(t, [[0, 0, 0], [0, 0.03, -0.14], [0, -0.1, -0.25], [0, -0.26, -0.28]], 0.06, 0.02, hair, { shade: (v, a) => 0.8 + Math.cos(a * 5) * 0.14 }); }
  if (has('stubTail')) { t.ball([0, 0.02, -0.05], [0.05, 0.075, 0.05], being === 'stag' ? '#fff4e2' : hair); }
  if (t.p.length) put('tail', t, [0, 0.36, -0.13]);
  const x = make();
  if (has('arms')) both((s) => { for (const [ex, ey, hx, hy] of [[0.33, 0.8, 0.36, 1.02], [0.36, 0.62, 0.5, 0.74]]) { x.limb([s * 0.14, 0.7, -0.06], [s * ex, ey, -0.07], 0.045, 0.036, skin); x.limb([s * ex, ey, -0.07], [s * hx, hy, -0.03], 0.036, 0.032, skin); x.ball([s * hx, hy + 0.03, -0.03], 0.042, skin); x.add(new TorusGeometry(0.038, 0.01, 6, 14), { at: [s * hx, hy - 0.03, -0.035], turn: [Math.PI / 2, 0, 0], color: GOLD }); } });
  if (has('garland')) for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; x.ball([Math.sin(a) * 0.165, 0.69 - Math.cos(a) * 0.085 - 0.02, 0.02 + Math.cos(a) * 0.15], 0.032, ['#f7a03c', '#fff6e0', '#f2a3c0'][i % 3]); }
  if (has('ribbon')) ribbon(x, '#bfe3f2');
  if (x.p.length) put('extra', x, [0, 0, 0]);
}

/** A scarf of cloud that floats behind the shoulders. */
export function ribbon(k, color) {
  let pts = [[-0.42, 0.2, 0.05], [-0.47, 0.42, 0.02], [-0.33, 0.62, -0.08], [-0.27, 0.9, -0.2], [-0.14, 1.12, -0.32], [0, 1.18, -0.36], [0.14, 1.12, -0.32], [0.27, 0.9, -0.2], [0.33, 0.62, -0.08], [0.47, 0.42, 0.02], [0.42, 0.2, 0.05]];
  for (let n = 0; n < 2; n++) pts = pts.flatMap((p, i) => (i ? [0.25, 0.75].map((f) => p.map((v, j) => pts[i - 1][j] + (v - pts[i - 1][j]) * f)) : [])); // round the corners
  for (let i = 1; i < pts.length; i++) k.limb(pts[i - 1], pts[i], 0.022, 0.022, color, { shade: () => 1.02 }).ball(pts[i], 0.022, color, { shade: () => 1.02 });
}
