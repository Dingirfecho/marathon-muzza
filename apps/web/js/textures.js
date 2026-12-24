// Every texture is painted here, in code, at start-up.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from '../vendor/three.min.js';

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const smooth = (t) => t * t * (3 - 2 * t);
function noise(size, cells, rand) {
  const g = Float32Array.from({ length: cells * cells }, rand);
  const at = (x, y) => g[(((y % cells) + cells) % cells) * cells + (((x % cells) + cells) % cells)];
  return (x, y) => {
    const fx = (x / size) * cells, fy = (y / size) * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = smooth(fx - x0), ty = smooth(fy - y0);
    const a = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx, b = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
    return a * (1 - ty) + b * ty;
  };
}
/** Uneven light over a flat colour, so that it looks painted by hand. */
function grain(g, w, h, rand, amount = 0.12, cells = 6) {
  const ns = [noise(w, cells, rand), noise(w, cells * 2, rand), noise(w, cells * 5, rand)], img = g.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const k = 1 + (ns[0](x, y) * 0.5 + ns[1](x, y) * 0.3 + ns[2](x, y) * 0.2 - 0.5) * 2 * amount;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(img, 0, 0);
}
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function dabs(g, w, h, rand, colors, count, r, alpha = 0.3) {
  g.globalAlpha = alpha;
  for (let i = 0; i < count; i++) { g.fillStyle = colors[Math.floor(rand() * colors.length)]; g.beginPath(); g.ellipse(rand() * w, rand() * h, r * (0.4 + rand()), r * (0.3 + rand() * 0.6), rand() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}

// Glass that is lit at night in some of the windows.
function pane(g, glow, rand, x, y, w, h, tone = '#5b7f9c') {
  const f = g.createLinearGradient(x, y, x + w, y + h);
  f.addColorStop(0, '#d9eef2'); f.addColorStop(0.3, tone); f.addColorStop(1, '#24364c');
  g.fillStyle = f; g.fillRect(x, y, w, h);
  if (glow && rand() < 0.55) rect(glow, ['#ffd88a', '#ffc56a', '#ffe9b8'][Math.floor(rand() * 3)], x, y, w, h);
}

// --- façades: 128 x 64 texels are two units along the wall and one unit up ------
const french = (wall, shade, light) => (g, w, h, rand, glow) => {
  rect(g, wall, 0, 0, w, h);
  for (let x = 0; x < w; x += 32) {
    rect(g, shade, x + 7, 9, 18, 47); rect(g, light, x + 6, 6, 20, 4); rect(g, '#6d4a38', x + 9, 12, 14, 43);
    pane(g, glow, rand, x + 10, 13, 12, 41); rect(g, '#6d4a38', x + 15.2, 13, 1.6, 41); rect(g, '#6d4a38', x + 10, 24, 12, 1.4);
    rect(g, '#1f2326', x + 4, 41, 24, 1.8); rect(g, '#1f2326', x + 4, 55, 24, 1.8);
    for (let i = 0; i < 9; i++) rect(g, '#1f2326', x + 4.4 + i * 2.8, 41, 1, 15);
    rect(g, shade, x + 3, 57, 26, 3);
  }
  rect(g, light, 0, 0, w, 3); rect(g, shade, 0, 3, w, 1.5);
  grain(g, w, h, rand, 0.1);
};
const modern = (wall, shade, light, blind) => (g, w, h, rand, glow) => {
  rect(g, wall, 0, 0, w, h);
  for (const [x, l] of [[8, 46], [74, 46]]) {
    rect(g, shade, x - 2, 14, l + 4, 34); rect(g, '#e9ecec', x, 16, l, 30); pane(g, glow, rand, x + 2, 18, l / 2 - 3, 26); pane(g, glow, rand, x + l / 2 + 1, 18, l / 2 - 3, 26);
    const drop = 4 + rand() * 13;
    rect(g, blind, x + 2, 18, l - 4, drop); for (let i = 0; i < drop; i += 3) rect(g, '#0002', x + 2, 18 + i, l - 4, 1);
    rect(g, light, x - 3, 47, l + 6, 3); rect(g, shade, x - 3, 50, l + 6, 1.5);
  }
  rect(g, shade, 0, 61, w, 3);
  grain(g, w, h, rand, 0.1);
};
const balcony = (wall, shade, light, rail) => (g, w, h, rand, glow) => {
  rect(g, wall, 0, 0, w, h);
  for (const x of [6, 70]) {
    rect(g, shade, x, 8, 52, 46); pane(g, glow, rand, x + 4, 12, 21, 40); pane(g, glow, rand, x + 27, 12, 21, 40);
    rect(g, rail, x - 2, 36, 56, 18); rect(g, light, x - 3, 34, 58, 3); rect(g, '#0002', x - 2, 50, 56, 4);
    if (rand() < 0.8) dabs2(g, rand, x + 4 + rand() * 30, 33);
  }
  rect(g, shade, 0, 58, w, 6);
  grain(g, w, h, rand, 0.1);
};
function dabs2(g, rand, x, y) { for (let i = 0; i < 16; i++) { g.fillStyle = ['#3f7a3c', '#5b9a48', '#2f5f33', '#d8587a'][Math.floor(rand() * 4)]; g.beginPath(); g.arc(x + rand() * 13, y - rand() * 6, 2.2, 0, 7); g.fill(); } }
const brick = (g, w, h, rand, glow) => {
  rect(g, '#8d4a35', 0, 0, w, h);
  for (let r = 0; r < 16; r++) for (let c = -1; c < 13; c++) rect(g, ['#a85b40', '#b5674a', '#9b5039', '#bd7355'][Math.floor(rand() * 4)], c * 10.67 + (r % 2 ? 5.3 : 0), r * 4, 9.8, 3.3);
  for (const x of [12, 76]) { rect(g, '#e6dcc8', x - 3, 9, 46, 4); rect(g, '#3a2a26', x, 13, 40, 38); pane(g, glow, rand, x + 2, 15, 17, 34); pane(g, glow, rand, x + 21, 15, 17, 34); rect(g, '#e6dcc8', x - 3, 50, 46, 4); }
  grain(g, w, h, rand, 0.12);
};
const glass = (g, w, h, rand, glow) => {
  rect(g, '#2c4459', 0, 0, w, h);
  for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 32) pane(g, rand() < 0.6 ? glow : null, rand, x + 1, y + 1, 14, 24, ['#6d9ab5', '#7fb0c4', '#547f9c'][Math.floor(rand() * 3)]);
  for (let y = 25; y < h; y += 32) rect(g, '#93a9b5', 0, y, w, 7);
};
// Side walls with nothing on them, as wherever a neighbour is lower.
const party = (g, w, h, rand) => {
  rect(g, '#cfc2ae', 0, 0, w, h);
  dabs(g, w, h, rand, ['#b9a992', '#e0d5c3', '#a7998a'], 90, 12, 0.16);
  for (let i = 0; i < 5; i++) { const x = rand() * w, f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#6d5f5540'); f.addColorStop(1, '#6d5f5500'); g.fillStyle = f; g.fillRect(x, 0, 3 + rand() * 6, h); }
  grain(g, w, h, rand, 0.12);
};

// --- ground floors: 256 x 64 texels are four units along and 0.8 up -------------
const shops = (g, w, h, rand, glow) => {
  rect(g, '#b9ad9c', 0, 0, w, h);
  const signs = ['#c8372f', '#1f6f54', '#e0a52c', '#27508f', '#7a2f5e', '#e8e0cf', '#2b2b33', '#d8662d'];
  for (let i = 0; i < 4; i++) {
    const x = i * 64 + 2, c = signs[Math.floor(rand() * signs.length)], d = signs[Math.floor(rand() * signs.length)];
    rect(g, '#3a322f', x, 2, 60, 62); rect(g, c, x, 2, 60, 15); if (glow) rect(glow, c, x, 2, 60, 15);
    g.fillStyle = c === '#e8e0cf' || c === '#e0a52c' ? '#3a2430' : '#fff4d6';
    for (let k = 0, p = x + 7; k < 6 && p < x + 50; k++) { const l = 4 + rand() * 6; g.fillRect(p, 6, l, 7); if (glow) rect(glow, '#fff4d6', p, 6, l, 7); p += l + 2; }
    pane(g, null, rand, x + 3, 24, 36, 34, '#c9a86a'); pane(g, null, rand, x + 42, 24, 15, 40, '#8d7a5a');
    if (glow) { rect(glow, '#ffd28a', x + 3, 24, 36, 34); rect(glow, '#e0a860', x + 42, 24, 15, 40); }
    for (let s = 0; s < 8; s++) rect(g, s % 2 ? '#f3ead6' : d, x + s * 7.5, 17, 7.5, 7);
    for (let k = 0; k < 7; k++) rect(g, signs[Math.floor(rand() * signs.length)], x + 5 + k * 4.7, 44 + rand() * 6, 3.4, 12);
  }
  grain(g, w, h, rand, 0.07);
};
const doors = (g, w, h, rand, glow) => {
  rect(g, '#cdbfa9', 0, 0, w, h);
  rect(g, '#9a8b7a', 0, 50, w, 14);
  for (const [x, kind] of [[10, 0], [52, 1], [104, 2], [160, 1], [206, 0]]) {
    if (kind === 0) { rect(g, '#5a3524', x, 14, 20, 50); rect(g, '#7a4b31', x + 2, 16, 7, 46); rect(g, '#7a4b31', x + 11, 16, 7, 46); rect(g, '#e3d6bd', x - 2, 10, 24, 4); }
    if (kind === 1) { rect(g, '#e3d6bd', x - 2, 14, 32, 4); pane(g, glow, rand, x, 18, 28, 28); for (let i = 0; i < 9; i++) rect(g, '#22262a', x + i * 3.4, 18, 1, 28); }
    if (kind === 2) { rect(g, '#7f8a87', x, 16, 42, 48); for (let y = 18; y < 64; y += 5) rect(g, '#6a7573', x, y, 42, 1.6); }
  }
  grain(g, w, h, rand, 0.1);
};

// --- ground -------------------------------------------------------------------
const asphalt = (g, w, h, rand) => { rect(g, '#5c5b66', 0, 0, w, h); dabs(g, w, h, rand, ['#4f4e5a', '#6b6a74', '#74727a'], 500, 5, 0.2); for (let i = 0; i < 3; i++) dabs(g, w, h, rand, ['#403f4b'], 4, 24, 0.12); grain(g, w, h, rand, 0.12, 5); };
const tiles = (g, w, h, rand) => {
  rect(g, '#b5ab9b', 0, 0, w, h);
  for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 16) { rect(g, ['#d3c9b6', '#cbbfab', '#d9d0bf', '#c6baa6'][Math.floor(rand() * 4)], x + 0.6, y + 0.6, 14.8, 14.8); for (let i = 1; i < 4; i++) rect(g, '#a99d8b88', x + i * 4, y + 1, 0.8, 14); }
  grain(g, w, h, rand, 0.12);
};
const grass = (g, w, h, rand) => {
  rect(g, '#5f8f43', 0, 0, w, h); grain(g, w, h, rand, 0.3, 4); g.lineCap = 'round';
  for (let i = 0; i < 1500; i++) { g.globalAlpha = 0.5; g.strokeStyle = ['#4b7a38', '#7fae52', '#a3c46a', '#3f6d33'][Math.floor(rand() * 4)]; const x = rand() * w, y = rand() * h; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand() * 4 - 2, y - 3 - rand() * 5); g.stroke(); }
  g.globalAlpha = 1;
};
const roof = (g, w, h, rand) => {
  rect(g, '#d9d3ca', 0, 0, w, h);
  for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 16) rect(g, ['#efeae2', '#e9e3da', '#f3eee7'][Math.floor(rand() * 3)], x + 0.5, y + 0.5, 15, 15);
  dabs(g, w, h, rand, ['#a59683', '#e8dccb'], 14, 16, 0.07); grain(g, w, h, rand, 0.06);
};
const earth = (g, w, h, rand) => {
  const n = noise(w, 4, rand), m = noise(w, 9, rand), cols = ['#5a3f3a', '#6d4c40', '#83604c', '#9a745a', '#705048'];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = y + n(x, y) * 50; g.fillStyle = cols[Math.floor(v / 26) % cols.length]; g.globalAlpha = 0.75 + m(x, y) * 0.25; g.fillRect(x, y, 2, 2); }
  g.globalAlpha = 1; dabs(g, w, h, rand, ['#b08c70', '#453034'], 70, 6, 0.3); grain(g, w, h, rand, 0.2);
};
const leaves = (cols) => (g, w, h, rand) => {
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 230; i++) {
    const a = rand() * 6.28, r = Math.sqrt(rand()) * w * 0.42, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r * 0.9, lit = 1 - y / h + (rand() - 0.5) * 0.5;
    g.fillStyle = cols[Math.max(0, Math.min(cols.length - 1, Math.floor(lit * cols.length)))];
    g.save(); g.translate(x, y); g.rotate(a * 7); g.beginPath(); g.ellipse(0, 0, 7.5, 4.2, 0, 0, 7); g.fill(); g.restore();
  }
};
const plain = (g, w, h, rand) => { rect(g, '#ffffff', 0, 0, w, h); grain(g, w, h, rand, 0.06); };

// name: [width, height, painter, units along, units up, lit at night, cut out]
const DEFS = {
  french: [128, 64, french('#e9dcc2', '#b9a688', '#fdf5e2'), 2, 1, 1],
  french2: [128, 64, french('#d9cdbd', '#a3978a', '#f3ebdf'), 2, 1, 1],
  modern: [128, 64, modern('#e4e0d6', '#aba79f', '#ffffff', '#c9b48e'), 2, 1, 1],
  modern2: [128, 64, modern('#d3b48f', '#99785a', '#f0dcc0', '#8a6f52'), 2, 1, 1],
  balcony: [128, 64, balcony('#dfd8cb', '#8d8780', '#ffffff', '#c2b7a6'), 2, 1, 1],
  balcony2: [128, 64, balcony('#c9d0cd', '#7d8786', '#f3f7f5', '#7fa39a'), 2, 1, 1],
  brick: [128, 64, brick, 2, 1, 1], glass: [128, 64, glass, 2, 1, 1], party: [128, 128, party, 3, 3],
  shops: [256, 64, shops, 4, 0.8, 1], doors: [256, 64, doors, 4, 0.8, 1],
  asphalt: [256, 256, asphalt, 6, 6], tiles: [128, 128, tiles, 2, 2], grass: [256, 256, grass, 4, 4], roof: [128, 128, roof, 2, 2], earth: [256, 256, earth, 5, 5], plain: [64, 64, plain, 1, 1],
  leaf: [128, 128, leaves(['#274d2b', '#386a34', '#4e8440', '#6ba04c', '#94bf62']), 1, 1, 0, 1],
  tipa: [128, 128, leaves(['#4d6a1f', '#6b8a2c', '#8fae3b', '#b9cc52', '#f0d95c']), 1, 1, 0, 1],
  jacaranda: [128, 128, leaves(['#5a4391', '#7258ad', '#8f74c6', '#ab93dc', '#d0c0f2']), 1, 1, 0, 1],
};

export function toTexture(c) {
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 8;
  t.colorSpace = SRGBColorSpace;
  return t;
}
const cache = {};
export function texture(name) {
  if (cache[name]) return cache[name];
  const [w, h, paint, u, v, lit, cut] = DEFS[name], c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
  let glow = null;
  if (lit) { glow = canvas(w, h).getContext('2d'); rect(glow, '#000', 0, 0, w, h); }
  let seed = 7;
  for (const ch of name) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  paint(g, w, h, rng(seed), glow);
  return (cache[name] = { map: toTexture(c), glow: glow && toTexture(glow.canvas), u, v, cut });
}

/** A slice of muzzarella with its fainá-coloured crust. Used in the map and in the windows. */
export function slice(g, w, h, eaten = false) {
  g.clearRect(0, 0, w, h);
  g.save(); g.scale(w / 100, h / 100); g.lineJoin = 'round';
  const shape = () => { g.beginPath(); g.moveTo(50, 94); g.lineTo(13, 24); g.quadraticCurveTo(50, 6, 87, 24); g.closePath(); };
  g.lineWidth = 9; g.strokeStyle = '#3a1c1a'; shape(); g.stroke();
  g.fillStyle = '#f6cf5c'; shape(); g.fill();
  g.save(); shape(); g.clip();
  g.fillStyle = '#d24a2c'; g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(50, 12, 100, 32); g.lineTo(100, 38); g.quadraticCurveTo(50, 20, 0, 38); g.fill();
  g.fillStyle = '#fbe28c'; for (const [x, y, r] of [[34, 40, 9], [60, 36, 10], [50, 58, 9], [42, 74, 5], [64, 55, 5]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.75, 0.3, 0, 7); g.fill(); }
  g.fillStyle = '#c98b3a'; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, 0); g.lineTo(100, 0); g.lineTo(100, 30); g.quadraticCurveTo(50, 10, 0, 30); g.fill();
  g.fillStyle = '#e9b862'; g.beginPath(); g.moveTo(14, 21); g.quadraticCurveTo(50, 7, 86, 21); g.lineTo(84, 25); g.quadraticCurveTo(50, 11, 16, 25); g.fill();
  g.restore();
  g.lineWidth = 2; g.strokeStyle = '#2c4a22';
  for (const [x, y] of [[40, 47], [60, 47], [50, 68]]) { g.fillStyle = '#56702f'; g.beginPath(); g.ellipse(x, y, 6, 4.8, 0.4, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#c33b2c'; g.beginPath(); g.arc(x + 1, y, 1.8, 0, 7); g.fill(); }
  if (eaten) { g.globalCompositeOperation = 'destination-out'; for (const [x, y] of [[50, 96], [40, 84], [60, 84], [50, 78]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); } }
  g.restore();
}
