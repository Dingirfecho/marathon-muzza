// Everything a figure can wear below the head. The couture pieces are designs of our own.
import { CylinderGeometry, SphereGeometry, TorusGeometry } from '../vendor/three.min.js';

export const SHORT = ['tunic', 'kurta', 'overalls', 'puffer', 'shoulders', 'tee', 'blazer']; // robes that leave the legs in view
const GOLD = '#e0ab3e', MAROON = '#7a2440', SAFFRON = '#d9992b', WHITE = '#f1ece2', RED = '#a83a3a';
const BUST = {
  f: [[0.14, 0.48], [0.172, 0.6], [0.162, 0.7], [0.097, 0.775], [0.055, 0.8]],
  m: [[0.158, 0.48], [0.181, 0.6], [0.179, 0.7], [0.112, 0.775], [0.055, 0.8]],
  n: [[0.15, 0.48], [0.172, 0.6], [0.165, 0.7], [0.1, 0.775], [0.055, 0.8]],
};
/** Radius of a [[radius, height]] profile at height y. */
const radius = (p, y) => { let i = p.findIndex((q) => q[1] >= y); if (i < 1) i = i === 0 ? 1 : p.length - 1; const [r0, y0] = p[i - 1], [r1, y1] = p[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); };
const folds = (n, d) => (v, a) => 0.8 + v * 0.2 + Math.cos(a * n) * d * (1.1 - v);
const flat = { shade: () => 1 };

function print(pattern, base) {
  if (pattern === 'stripes') return (v, a) => base(v, a) * (Math.sin(a * 14) > 0 ? 1.05 : 0.66);
  if (pattern === 'bands') return (v, a) => base(v, a) * (Math.sin(v * 26) > 0 ? 1.05 : 0.68);
  return base;
}

/** t: clay with an outline, fine: small details without one. */
export function clothes(c, t, fine, { main, trim, low, skin, wide, form }) {
  const r = c.robe, bust = BUST[form], size = [wide, 1, wide * 0.86], deep = [wide, 1, wide * 0.82], p = c.pattern;
  const on = (prof, x, y, out = 0.004, d = 0.82) => { const R = radius(prof, y); return [x * wide, y, Math.sqrt(Math.max(0, R * R - x * x)) * wide * d + out]; };
  const band = (pts, w, col, prof = bust) => { for (let i = 1; i < pts.length; i++) fine.limb(on(prof, ...pts[i - 1]), on(prof, ...pts[i]), w, w, col, flat); };
  const chest = (col, shade = folds(4, 0.04)) => t.turned(bust, col, { size: deep, shade: print(p, shade) });
  const neck = () => t.turned([[0.055, 0.78], [0.06, 0.86]], skin);
  const sash = (col, tail = true) => { t.turned([[0.158, 0.46], [0.17, 0.475], [0.168, 0.53], [0.155, 0.54]], col, { size }); if (tail) t.limb([0.07 * wide, 0.25, 0.185 * wide], [0.05 * wide, 0.49, 0.135 * wide], 0.026, 0.02, col); };
  const skirt = (hem, flare, col, edge, n = 7, d = 0.09) => {
    const prof = [[flare * 0.985, hem + 0.04], [flare * 0.86, hem + (0.5 - hem) * 0.5], [0.15, 0.5]];
    t.turned([[flare * 0.96, hem - 0.004], [flare, hem], [flare * 0.985, hem + 0.045]], edge, { size });
    t.turned(prof, col, { size, shade: print(p, folds(n, d)) });
    if (p === 'dots') dots(prof, hem + 0.09, 0.44, 0.086);
    return prof;
  };
  const dots = (prof, from, to, gap, d = 0.86) => {
    let k = 0;
    for (let y = from; y < to; y += gap, k++) for (let i = 0; i < 10; i++) { const a = ((i + (k % 2) / 2) / 10) * 6.283, R = radius(prof, y); fine.add(new SphereGeometry(1, 6, 5), { at: [Math.sin(a) * R * wide, y, Math.cos(a) * R * wide * d], size: 0.016, color: trim, ...flat }); }
  };
  const lapels = (light = trim) => { band([[0.05, 0.6], [0.01, 0.66], [-0.045, 0.73], [-0.062, 0.79]], 0.017, light); band([[-0.085, 0.53], [-0.05, 0.59], [-0.01, 0.65], [0.035, 0.72], [0.058, 0.79]], 0.02, trim); };
  const buttons = (prof, ys, col = GOLD, x = 0) => { for (const y of ys) fine.ball(on(prof, x, y, 0.006, 0.86), 0.014, col); };
  const under = () => { // what covers the legs when the robe is short
    if (c.legs === 'skirt') { t.turned([[0.225, 0.14], [0.235, 0.15], [0.23, 0.18], [0.19, 0.32], [0.145, 0.5]], low, { size, shade: folds(14, 0.12) }); return; }
    if (c.legs === 'balloon') { t.turned([[0.1, 0.1], [0.2, 0.13], [0.255, 0.23], [0.24, 0.34], [0.15, 0.5]], low, { size, shade: folds(11, 0.12) }); return; }
    t.turned([[0.07, 0.24], [0.15, 0.27], [0.172, 0.36], [0.15, 0.5]], low, { size });
  };
  const shoulder = (col) => { t.add(new TorusGeometry(0.17, 0.052, 10, 26), { at: [0, 0.63, 0], turn: [1.15, 0.72, 0], size: [wide, 1.12, 1], color: col, shade: (v, a) => 0.85 + Math.cos(a * 9) * 0.1 }); t.limb([0.125 * wide, 0.34, 0.135], [0.13 * wide, 0.68, 0.085], 0.042, 0.048, col); t.ball([0.125 * wide, 0.34, 0.135], [0.042, 0.03, 0.042], col); };

  neck();
  if (r === 'chuba' || r === 'dress') {
    skirt(0.07, r === 'dress' ? 0.29 : 0.235, main, trim, r === 'dress' ? 16 : 7, r === 'dress' ? 0.13 : 0.09); chest(main); sash(trim); lapels(r === 'dress' ? '#f4f0ea' : trim);
  } else if (r === 'tunic') { under(); skirt(0.24, 0.235, main, trim); chest(main); sash(trim); lapels();
  } else if (r === 'tee') { // a football shirt
    under(); const prof = [[0.188, 0.335], [0.192, 0.35], [0.176, 0.48], ...bust.slice(1)];
    t.turned(prof, main, { size: deep, shade: print(p, folds(5, 0.03)) }); if (p === 'dots') dots(prof, 0.38, 0.72, 0.086, 0.82);
    t.turned([[0.189, 0.33], [0.196, 0.336], [0.195, 0.356]], trim, { size: deep }); t.add(new TorusGeometry(0.072, 0.015, 8, 24), { at: [0, 0.79, 0.006], turn: [Math.PI / 2 - 0.15, 0, 0], color: trim });
  } else if (r === 'blazer') { // a jacket open over a white shirt without a tie
    under(); chest('#f7f4ee', () => 1); t.turned([[0.176, 0.4], [0.165, 0.5]], '#f7f4ee', { size: deep });
    const jacket = [[0.212, 0.3], [0.216, 0.315], [0.19, 0.48], [0.197, 0.6], [0.19, 0.7], [0.118, 0.785]];
    t.turned(jacket, main, { size: deep, open: 0.3, shade: print(p, folds(3, 0.03)) });
    for (const s of [-1, 1]) {
      t.limb(on(jacket, s * 0.045, 0.5, 0.004), on(jacket, s * 0.092, 0.66, 0.006), 0.012, 0.036, main, { shade: () => 1.35 }); t.limb(on(jacket, s * 0.092, 0.66, 0.006), [s * 0.075 * wide, 0.795, 0.045], 0.034, 0.02, main, { shade: () => 1.35 });
      t.limb([s * 0.012, 0.74, 0.112], [s * 0.066, 0.825, 0.055], 0.012, 0.026, '#ffffff', flat);
    }
    t.ball([0, 0.735, 0.085], [0.034, 0.045, 0.03], skin); buttons(bust, [0.56, 0.62], '#d9d4ca');
  } else if (r === 'monk') { skirt(0.07, 0.235, MAROON, trim === main ? SAFFRON : MAROON); chest('#c98a2a'); sash(SAFFRON, false); shoulder(MAROON);
  } else if (r === 'yogi') { skirt(0.07, 0.235, WHITE, RED); chest(skin); sash(trim); shoulder(WHITE); t.add(new TorusGeometry(0.172, 0.022, 8, 26), { at: [0, 0.645, 0.01], turn: [1.15, 0.72, 0], size: [wide * 1.09, 1.22, 1], color: RED });
  } else if (r === 'apron') { // long sleeveless dress over a blouse, with a striped woven apron
    const prof = skirt(0.07, 0.24, main, main); chest(trim); sash('#e9e2d4', false);
    t.turned([[0.165, 0.53], [0.184, 0.6], [0.165, 0.68]], main, { size: deep });
    const cols = ['#b8423b', '#e3c25a', '#2f8f8c', '#d47a9c', '#3b5db0', '#e8876a', '#3f8a5c', '#f1ece2'];
    for (let i = 0; i < 9; i++) { const y = 0.11 + i * 0.041, w = 0.125; for (let j = 0; j < 6; j++) { const x0 = -w + (j * w) / 3, x1 = x0 + w / 3; fine.limb(on(prof, x0, y, 0.004, 0.86), on(prof, x1, y, 0.004, 0.86), 0.021, 0.021, cols[(i * 3) % 8], flat); } }
    lapels('#f4f0ea');
  } else if (r === 'thai') { // cloth wrapped into trousers, and a sash across one shoulder
    t.turned([[0.11, 0.12], [0.19, 0.15], [0.225, 0.26], [0.205, 0.38], [0.15, 0.5]], main, { size, shade: print(p, folds(9, 0.13)) });
    t.limb([0, 0.13, 0.1], [0, 0.47, 0.13], 0.05, 0.03, main, { shade: (v) => 0.72 + v * 0.25 });
    if (form === 'm') chest(skin); else { chest(skin); t.turned([[0.156, 0.5], [0.178, 0.6], [0.171, 0.68]], trim, { size: deep, shade: folds(12, 0.07) }); }
    sash(GOLD, false); t.add(new TorusGeometry(0.175, 0.03, 8, 26), { at: [0, 0.64, 0.005], turn: [1.15, 0.72, 0], size: [wide * 1.05, 1.15, 1], color: trim }); t.limb([0.13 * wide, 0.34, -0.12], [0.12 * wide, 0.76, -0.05], 0.035, 0.03, trim);
    fine.add(new TorusGeometry(0.092, 0.017, 8, 24), { at: [0, 0.765, 0.01], turn: [Math.PI / 2 - 0.2, 0, 0], color: GOLD });
  } else if (r === 'sari') {
    skirt(0.06, 0.245, main, trim, 12, 0.12); chest(trim); t.turned([[0.145, 0.5], [0.156, 0.525], [0.158, 0.55]], skin, { size: deep });
    t.add(new TorusGeometry(0.17, 0.045, 10, 26), { at: [0, 0.63, 0], turn: [1.15, 0.72, 0], size: [wide * 1.03, 1.14, 1], color: main, shade: (v, a) => 0.86 + Math.cos(a * 11) * 0.12 });
    t.turned([[0.21, 0.16], [0.19, 0.45], [0.13, 0.77]], main, { open: 2.1, at: [0.05, 0, -0.03], size: [1, 1, 0.75], shade: folds(9, 0.12) });
    for (let i = -2; i <= 2; i++) t.limb([i * 0.028, 0.09, 0.2 * wide], [i * 0.012, 0.47, 0.14 * wide], 0.024, 0.012, main, { shade: (v) => 0.75 + v * 0.3 });
  } else if (r === 'kurta') {
    under(); skirt(0.17, 0.215, main, trim, 5, 0.06); chest(main);
    band([[0, 0.55], [0, 0.62], [0, 0.7], [0, 0.785]], 0.024, trim); buttons(bust, [0.6, 0.66, 0.72], '#f4f0ea'); t.turned([[0.068, 0.785], [0.07, 0.83]], trim);
  } else if (r === 'coat') {
    t.turned([[0.13, 0.13], [0.15, 0.4], [0.14, 0.5]], low, { size, shade: folds(6, 0.06) });
    const prof = [[0.262, 0.1], [0.256, 0.13], [0.21, 0.36], [0.17, 0.5]];
    t.turned(prof, main, { size, open: 0.22, shade: print(p, folds(6, 0.08)) }); chest(main); if (p === 'dots') dots(prof, 0.18, 0.46, 0.09);
    band([[0.0, 0.5], [0.012, 0.6], [0.045, 0.7], [0.07, 0.79]], 0.024, trim); band([[0.0, 0.5], [-0.012, 0.6], [-0.045, 0.7], [-0.07, 0.79]], 0.024, trim); band([[0, 0.62], [0, 0.7], [0, 0.78]], 0.03, '#f4f0ea');
    sash(trim, false); buttons([[0.18, 0.4], [0.176, 0.6]], [0.5], GOLD); t.turned([[0.085, 0.77], [0.115, 0.8], [0.12, 0.86], [0.11, 0.86], [0.08, 0.79]], trim, { size: deep, open: 0.45 });
  } else if (r === 'overalls') {
    under(); chest(trim); t.turned([[0.17, 0.4], [0.176, 0.5], [0.162, 0.56]], low, { size }); 
    band([[-0.075, 0.55], [-0.075, 0.6], [-0.075, 0.66]], 0.03, low); band([[0, 0.55], [0, 0.6], [0, 0.66]], 0.046, low); band([[0.075, 0.55], [0.075, 0.6], [0.075, 0.66]], 0.03, low);
    for (const s of [-1, 1]) { band([[s * 0.075, 0.66], [s * 0.078, 0.72], [s * 0.07, 0.775]], 0.018, low); fine.ball(on(bust, s * 0.075, 0.67, 0.03), 0.018, GOLD); }
  } else if (r === 'cocoon') { // one great egg of cloth, with a collar the face sinks into
    t.turned([[0.13, 0.07], [0.15, 0.3]], low, { size });
    t.turned([[0.16, 0.13], [0.24, 0.15], [0.325, 0.3], [0.345, 0.47], [0.3, 0.64], [0.19, 0.77], [0.12, 0.8]], main, { size: [wide, 1, wide * 0.9], shade: print(p, (v, a) => 0.78 + v * 0.25 + Math.cos(a * 5 + v * 7) * 0.06) });
    if (p === 'dots') dots([[0.24, 0.15], [0.325, 0.3], [0.345, 0.47], [0.3, 0.64]], 0.22, 0.64, 0.1, 0.9);
    t.turned([[0.13, 0.74], [0.21, 0.78], [0.25, 0.87], [0.23, 0.885], [0.13, 0.8]], trim, { size: [wide, 1, wide * 0.95], at: [0, 0, -0.02], shade: (v, a) => 0.86 + Math.cos(a * 3) * 0.1 });
    for (const [x, y] of [[0.05, 0.62], [0.06, 0.46], [0.05, 0.3]]) fine.ball([x, y, radius([[0.24, 0.15], [0.325, 0.3], [0.345, 0.47], [0.3, 0.64]], y) * wide * 0.9], [0.032, 0.032, 0.014], trim);
  } else if (r === 'puffer') { // stacked rolls of air
    under();
    for (const [y, R, w] of [[0.37, 0.185, 0.068], [0.47, 0.2, 0.074], [0.575, 0.2, 0.076], [0.68, 0.178, 0.074]]) t.add(new TorusGeometry(R * 0.86, w, 12, 30), { at: [0, y, 0], turn: [Math.PI / 2, 0, 0], size: [wide, wide * 0.88, 1], color: main, shade: print(p, (v, a) => 0.92 + Math.cos(a * 4) * 0.06) });
    chest(main); t.add(new TorusGeometry(0.115, 0.058, 12, 26), { at: [0, 0.8, 0], turn: [Math.PI / 2, 0, 0], color: trim });
    for (let i = 0; i < 7; i++) fine.ball([0, 0.36 + i * 0.058, (i % 2 ? 0.232 : 0.247) * wide], [0.012, 0.026, 0.01], GOLD);
  } else if (r === 'shoulders') { // a jacket much wider than the person inside
    under(); t.turned([[0.2, 0.27], [0.205, 0.3], [0.175, 0.5], [0.19, 0.62], [0.2, 0.72], [0.12, 0.78], [0.06, 0.8]], main, { size, shade: print(p, folds(4, 0.04)) });
    for (const s of [-1, 1]) { t.ball([s * 0.2 * wide, 0.725, 0], [0.165, 0.062, 0.125], main, { shade: (v) => 0.8 + v * 0.28 }); t.limb([s * 0.33 * wide, 0.66, 0], [s * 0.335 * wide, 0.725, 0], 0.03, 0.05, main); }
    const jacket = [[0.205, 0.3], [0.175, 0.5], [0.19, 0.62], [0.2, 0.72]];
    band([[0.0, 0.46], [0.03, 0.58], [0.07, 0.7]], 0.026, trim, jacket); band([[0.0, 0.46], [-0.03, 0.58], [-0.07, 0.7]], 0.026, trim, jacket); band([[0, 0.56], [0, 0.63], [0, 0.72]], 0.034, '#f4f0ea', jacket);
    fine.ball(on(jacket, 0, 0.43, 0.012), 0.02, GOLD);
  } else if (r === 'sculpt') { // folded planes that rise past the shoulders
    skirt(0.07, 0.2, main, trim, 4, 0.05); chest(main); sash(trim, false);
    for (let i = 0; i < 6; i++) { const a = -1.25 + i * 0.5, h = 0.36 + (i % 2) * 0.14 + i * 0.02; t.add(new CylinderGeometry(0.2, 0.035, h, 3), { at: [Math.sin(a) * 0.19, 0.68 + h * 0.2, -Math.cos(a) * 0.15], turn: [-Math.cos(a) * 0.55, -a, -Math.sin(a) * 0.75], size: [0.62, 1, 0.2], color: i % 2 ? trim : main, shade: (v) => 0.72 + v * 0.36 }); }
    t.turned([[0.36, 0.12], [0.3, 0.4], [0.2, 0.66], [0.12, 0.78]], main, { open: 1.2, at: [0, 0, -0.04], size: [1, 1, 0.75], shade: print(p, (v, a) => 0.78 + v * 0.2 + (Math.sin(a * 11) > 0 ? 0.12 : -0.06)) });
  } else if (r === 'ruff') { // a wheel of pleats around the neck
    skirt(0.06, 0.31, main, trim, 13, 0.14); chest(main); sash(trim, false); buttons(bust, [0.58, 0.64, 0.7]);
    for (const [R, y, w] of [[0.25, 0.8, 0.05], [0.18, 0.825, 0.045]]) for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; t.add(new SphereGeometry(1, 7, 6), { at: [Math.sin(a) * R, y + (i % 2) * 0.022, Math.cos(a) * R], size: [0.026, 0.032, w * 1.5], turn: [0, a, 0], color: i % 2 ? '#fffaf2' : '#dcd6e2', ...flat }); }
  } else if (r === 'bow') { // a dress tied up as a present
    skirt(0.06, 0.3, main, main, 9, 0.12); chest(main); sash(trim, false);
    for (const s of [-1, 1]) { t.ball([s * 0.2, 0.62, 0.2], [0.17, 0.115, 0.055], trim, { turn: [0, -s * 0.3, s * 0.32], shade: (v, a) => 0.82 + v * 0.22 + Math.cos(a * 8) * 0.06 }); t.limb([s * 0.13, 0.2, 0.27], [s * 0.02, 0.55, 0.2], 0.055, 0.028, trim, { size: [1, 1, 0.4] }); }
    t.ball([0, 0.57, 0.235], [0.058, 0.064, 0.05], trim, { shade: (v) => 0.72 + v * 0.3 });
  }

  // around the neck
  const n = c.neck;
  if (n === 'khata' || n === 'scarf') {
    const col = n === 'khata' ? '#fbf8ef' : trim === main ? '#d9992b' : c.robe === 'overalls' ? low : trim, w = n === 'khata' ? 0.024 : 0.042;
    t.add(new TorusGeometry(0.098, w, 10, 24), { at: [0, 0.8, 0.012], turn: [Math.PI / 2 - 0.25, 0, 0], color: col });
    if (n === 'khata') for (const s of [-1, 1]) { t.limb([s * 0.075, 0.38, 0.19 * wide], [s * 0.075, 0.62, 0.165 * wide], 0.024, 0.024, col); t.limb([s * 0.075, 0.62, 0.165 * wide], [s * 0.072, 0.79, 0.07], 0.024, 0.024, col); } else { t.limb([0.09, 0.5, 0.2 * wide], [0.06, 0.78, 0.1], 0.045, 0.034, col); }
  }
  if (n === 'pearls' || n === 'coral') for (const [R, count, dy] of n === 'pearls' ? [[0.115, 20, 0], [0.145, 24, -0.045]] : [[0.13, 18, -0.01]]) for (let i = 0; i < count; i++) {
    const a = (i / count) * 6.283, col = n === 'pearls' ? '#fbf6ec' : i % 3 === 0 ? '#2fa39b' : '#c8402f';
    fine.ball([Math.sin(a) * R, 0.765 + dy - Math.cos(a) * 0.05, 0.02 + Math.cos(a) * R * 0.98 + (dy ? 0.012 : 0)], n === 'pearls' ? 0.017 : 0.022, col);
  }
  if (n === 'gau') { for (const s of [-1, 1]) fine.limb([s * 0.02, 0.62, 0.185 * wide], [s * 0.07, 0.79, 0.05], 0.009, 0.009, '#7a2440'); fine.ball([0, 0.59, 0.185 * wide], [0.052, 0.056, 0.024], '#c9ced8'); fine.ball([0, 0.59, 0.206 * wide], [0.024, 0.026, 0.014], '#2fa39b'); }

  // on the back
  const b = c.back;
  if (b === 'cape' || c.cape) t.turned([[0.35, 0.05], [0.29, 0.35], [0.21, 0.65], [0.13, 0.79]], c.cape || trim, { open: 1.05, at: [0, 0, -0.03], size: [1, 1, 0.75], shade: (v, a) => 0.85 + Math.cos(a * 9) * 0.1 });
  if (b === 'pack') { t.ball([0, 0.6, -0.22], [0.14, 0.17, 0.1], '#8a5a34'); t.ball([0, 0.57, -0.31], [0.08, 0.08, 0.04], '#6d4224'); t.limb([-0.17, 0.79, -0.2], [0.17, 0.79, -0.2], 0.052, 0.052, trim); for (const s of [-1, 1]) t.limb([s * 0.1, 0.5, 0.13], [s * 0.1, 0.76, 0.06], 0.017, 0.017, '#6d4224'); }
  if (b === 'parasol') { t.limb([0.17, 0.35, -0.2], [0.17, 1.42, -0.2], 0.014, 0.012, '#7a4e30'); t.turned([[0.4, 1.28], [0.41, 1.3], [0.24, 1.4], [0.02, 1.47], [0, 1.5]], trim, { at: [0.17, 0, -0.2], shade: (v, a) => (Math.sin(a * 8) > 0 ? 1.05 : 0.82) }); }
}

/** One arm, hanging from the shoulder. s: 1 for the left, -1 for the right. */
export function arm(a, s, c, { main, trim, skin }) {
  const r = c.robe, bare = r === 'yogi' || r === 'thai' || (r === 'monk' && s < 0), top = r === 'monk' ? MAROON : ['apron', 'overalls', 'sari'].includes(r) ? trim : main, slim = ['tunic', 'kurta', 'overalls', 'blazer'].includes(r);
  if (r === 'tee') { a.limb([s * 0.035, -0.22, 0.015], [0, 0, 0], 0.036, 0.045, skin); a.limb([s * 0.02, -0.115, 0.008], [0, 0, 0], 0.066, 0.056, main); a.limb([s * 0.021, -0.122, 0.0085], [s * 0.0185, -0.104, 0.0075], 0.068, 0.067, trim); a.ball([0, 0, 0], 0.057, main); a.ball([s * 0.04, -0.25, 0.02], [0.042, 0.047, 0.042], skin); return; }
  if (bare) { a.limb([s * 0.035, -0.22, 0.015], [0, 0, 0], 0.036, 0.045, skin); if (r === 'thai') a.add(new TorusGeometry(0.046, 0.013, 6, 16), { at: [s * 0.01, -0.07, 0.005], turn: [Math.PI / 2, 0, 0], color: GOLD }); } else if (r === 'sari') { a.limb([s * 0.035, -0.22, 0.015], [0, 0, 0], 0.035, 0.042, skin); a.limb([s * 0.014, -0.09, 0.006], [0, 0, 0], 0.056, 0.054, top); for (const y of [-0.17, -0.19]) a.add(new TorusGeometry(0.039, 0.009, 6, 14), { at: [s * 0.03, y, 0.013], turn: [Math.PI / 2, 0, 0], color: GOLD }); } else if (r === 'puffer') { for (const [y, w] of [[-0.02, 0.078], [-0.09, 0.08], [-0.16, 0.074]]) a.ball([-s * y * 0.17, y, 0.01], [w, 0.052, w], top); } else {
    const cuff = r === 'cocoon' ? 0.088 : slim ? 0.05 : r === 'shoulders' ? 0.058 : 0.066;
    a.limb([s * 0.035, -0.2, 0.015], [0, 0, 0], cuff, r === 'cocoon' ? 0.075 : 0.052, top);
    a.limb([s * 0.036, -0.215, 0.016], [s * 0.032, -0.185, 0.014], cuff + 0.004, cuff + 0.003, r === 'overalls' ? top : r === 'blazer' ? '#f7f4ee' : trim === top ? main : trim);
    if (r === 'ruff') a.ball([s * 0.012, -0.03, 0], [0.09, 0.088, 0.088], top, { shade: (v, q) => 0.84 + Math.cos(q * 7) * 0.12 });
  }
  a.ball([0, 0, 0], 0.056, bare ? skin : top);
  a.ball([s * 0.04, -0.25, 0.02], [0.042, 0.047, 0.042], skin);
}

/** One leg with its shoe. */
export function leg(l, c, { low, shoe, skin }) {
  const short = SHORT.includes(c.robe), legs = short ? c.legs : 'fitted', cloth = short ? low : c.robe === 'coat' ? low : '#4a3040', bare = c.robe === 'monk' || c.robe === 'yogi' || c.robe === 'thai';
  if (legs === 'shorts') { l.limb([0, -0.19, 0], [0, 0.0, 0], 0.045, 0.055, skin); l.limb([0, -0.07, 0], [0, 0.03, 0], 0.085, 0.078, cloth); } else if (legs === 'skirt' || legs === 'balloon' || bare) l.limb([0, -0.19, 0], [0, 0.02, 0], 0.045, 0.058, skin); else if (legs === 'wide') l.limb([0, -0.185, 0], [0, 0.04, 0], 0.102, 0.075, cloth, { shade: (v, a) => 0.86 + Math.cos(a * 7) * 0.1 }); else l.limb([0, -0.19, 0], [0, 0.02, 0], 0.05, 0.062, cloth);
  const s = c.shoes;
  if (s === 'bare') { l.ball([0, -0.205, 0.025], [0.052, 0.036, 0.085], skin); return; }
  if (s === 'sandals') { l.ball([0, -0.203, 0.025], [0.05, 0.034, 0.08], skin); l.ball([0, -0.232, 0.025], [0.06, 0.014, 0.096], shoe); l.limb([-0.045, -0.2, 0.045], [0.045, -0.2, 0.045], 0.02, 0.02, shoe); return; }
  if (s === 'platform') { l.ball([0, -0.19, 0.025], [0.062, 0.045, 0.1], shoe); l.add(new CylinderGeometry(0.066, 0.07, 0.05, 14), { at: [0, -0.22, 0.03], size: [1, 1, 1.55], color: '#f4f0ea' }); return; }
  l.ball([0, -0.2, 0.025], [0.058, 0.042, 0.092], shoe);
  if (s === 'curled') { l.limb([0, -0.2, 0.09], [0, -0.165, 0.135], 0.026, 0.008, shoe); l.ball([0, -0.16, 0.13], 0.013, GOLD); }
  if (s === 'boots') l.limb([0, -0.2, 0], [0, -0.13, 0], 0.056, 0.06, shoe);
  if (s === 'tall') { l.limb([0, -0.2, 0], [0, -0.02, 0], 0.056, 0.07, shoe); l.limb([0, -0.035, 0], [0, -0.01, 0], 0.074, 0.074, '#f4f0ea'); }
}
