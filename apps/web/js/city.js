// Buenos Aires from the real street plan: blocks, buildings, trees and pizzerias, in pieces that are built when needed.
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking, ShapeUtils, Vector2,
} from '../vendor/three.min.js';
import { canvas, rng, texture, toTexture } from './textures.js';

export const KERB = 0.14;
const CELL = 60, SHOP = 0.8, DEEP = 5;
const AIRY = ['french', 'french2', 'modern', 'modern2', 'balcony', 'balcony2', 'brick'];
const TINTS = ['#ffffff', '#fff2dc', '#f6e3d0', '#e6ece8', '#f3dcc8', '#e2e4ee', '#fbe9c0', '#efd3c6'].map((c) => new Color(c));
const HOUSES = ['#f4d9a8', '#e9b9a0', '#bcd3c6', '#f0e8d8', '#d9c0d0', '#c7d6e4', '#f2c98c', '#e4a58c'].map((c) => new Color(c));
const ROOFS = ['#fff6e6', '#cf7a5c', '#d8d6d2', '#efe0c8', '#b7bcc0', '#d99a78', '#e6dccd', '#c3b8a8'].map((c) => new Color(c));
const WHITE = new Color('#ffffff');

const pairs = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(new Vector2(a[i] / 10, a[i + 1] / 10)); return o; };

/** Buildings between the viewer and a street are cut down to their ground floor, so that the street can be seen. */
export const view = { uCam: { value: new Vector2(0, 1) }, uHero: { value: new Vector2() }, uCut: { value: 1 } };
const cutting = (shader) => {
  Object.assign(shader.uniforms, view);
  shader.vertexShader = `attribute vec4 aSelf;\nuniform vec2 uCam, uHero;\nuniform float uCut;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
    if (aSelf.x < 9000.0) {
      float ahead = dot(aSelf.zw, uCam);
      float k = smoothstep(0.7, 1.9, ahead) * (1.0 - smoothstep(11.0, 14.0, ahead));
      vec2 away = aSelf.xy - uHero;
      float a = dot(away, uCam), b = abs(away.x * uCam.y - away.y * uCam.x);
      k = max(k, smoothstep(0.2, 1.4, a) * (1.0 - smoothstep(11.0, 14.0, a)) * (1.0 - smoothstep(6.0, 10.0, b)));
      transformed.y = min(transformed.y, mix(30.0, ${(SHOP + KERB).toFixed(2)}, pow(k * uCut, 0.35)));
    }`);
};

const mats = {};
export function material(name) {
  if (mats[name]) return mats[name];
  const t = texture(name), m = new MeshLambertMaterial({ map: t.map, vertexColors: true, ...(t.cut && { alphaTest: 0.45, side: DoubleSide }) });
  if (t.glow) { m.emissiveMap = t.glow; m.emissive = new Color('#ffffff'); m.emissiveIntensity = 0; }
  m.onBeforeCompile = cutting;
  return (mats[name] = m);
}
const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
depth.onBeforeCompile = cutting;
export function setNight(k) { for (const m of Object.values(mats)) if (m.emissiveMap) m.emissiveIntensity = 0.95 * k; for (const m of signs) m.emissiveIntensity = 0.25 + 0.7 * k; }

/** Collects triangles by texture. */
export class Batch {
  constructor() { this.b = new Map(); this.self = [9999, 0, 0, 0]; }
  tri(tex, a, b, c, ua, ub, uc, n, col, la = 1, lb = 1, lc = 1) {
    let k = this.b.get(tex);
    if (!k) this.b.set(tex, (k = { p: [], n: [], u: [], c: [], s: [] }));
    k.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    k.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    for (const l of [la, lb, lc]) { k.n.push(n[0], n[1], n[2]); k.c.push(col.r * l, col.g * l, col.b * l); k.s.push(...this.self); }
  }
  quad(tex, a, b, c, d, ua, ub, uc, ud, n, col = WHITE, low = 1, high = 1) {
    this.tri(tex, a, b, c, ua, ub, uc, n, col, low, low, high);
    this.tri(tex, a, c, d, ua, uc, ud, n, col, low, high, high);
  }
  /** Upright wall from p to q. It faces (-dz, dx), with z to the south. */
  wall(tex, p, q, y0, y1, n, col, u0 = 0, low = 0.8, high = 1.04) {
    const t = texture(tex), l = Math.hypot(q[0] - p[0], q[1] - p[1]) / t.u, h = (y1 - y0) / t.v;
    this.quad(tex, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [u0, 0], [u0 + l, 0], [u0 + l, h], [u0, h], n, col, low, high);
  }
  box(tex, x, y, z, w, h, d, turn = 0, col = WHITE) {
    const c = Math.cos(turn), s = Math.sin(turn), P = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]);
    P.forEach((p, i) => { const q = P[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; this.wall(tex, p, q, y, y + h, [-(q[1] - p[1]) / l, 0, (q[0] - p[0]) / l], col); });
    this.quad(tex, ...P.map(([a, b]) => [a, y + h, b]), [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0], col);
  }
  /** Flat polygon with holes at height y. */
  flat(tex, rings, y, col = WHITE) {
    const t = texture(tex), [out, ...holes] = rings;
    if (ShapeUtils.isClockWise(out)) out.reverse();
    for (const h of holes) if (!ShapeUtils.isClockWise(h)) h.reverse();
    const all = [...out, ...holes.flat()];
    for (const f of ShapeUtils.triangulateShape(out, holes)) {
      const [a, b, c] = [f[2], f[1], f[0]].map((i) => all[i]);
      const uv = (p) => [p.x / t.u, -p.y / t.v], at = (p) => [p.x, y, p.y];
      this.tri(tex, at(a), at(b), at(c), uv(a), uv(b), uv(c), [0, 1, 0], col);
    }
  }
  /** Walls all around a polygon. inside: the polygon is a hole and the walls look into it. */
  skirt(tex, ring, y0, y1, col = WHITE, inside = false, low = 0.75) {
    const pts = ShapeUtils.isClockWise(ring) !== inside ? ring : [...ring].reverse();
    let u = 0;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], l = Math.hypot(q.x - p.x, q.y - p.y);
      if (l < 1e-4) return;
      this.wall(tex, [p.x, p.y], [q.x, q.y], y0, y1, [-(q.y - p.y) / l, 0, (q.x - p.x) / l], col, u, low, 1);
      u += l / texture(tex).u;
    });
  }
  meshes(shadows = true) {
    const g = new Group();
    for (const [tex, k] of this.b) {
      const geo = new BufferGeometry();
      for (const [name, a, n] of [['position', k.p, 3], ['normal', k.n, 3], ['uv', k.u, 2], ['color', k.c, 3], ['aSelf', k.s, 4]]) geo.setAttribute(name, new Float32BufferAttribute(a, n));
      const m = new Mesh(geo, material(tex));
      m.receiveShadow = true;
      m.castShadow = shadows && !texture(tex).cut;
      m.customDepthMaterial = depth;
      m.updateMatrix(); m.matrixAutoUpdate = false;
      g.add(m);
    }
    this.b.clear();
    return g;
  }
}

const signs = [];
const FILLETS = [['#7d1f26', '#f7d775'], ['#174f3f', '#f7d775'], ['#1f3b73', '#ffe9b0'], ['#5a2350', '#ffd98a'], ['#20242c', '#ffb14d']];
/** A shop sign in the manner of the painted signs of the city. */
function sign(name, i) {
  const w = 512, h = 144, c = canvas(w, h), g = c.getContext('2d'), [back, gold] = FILLETS[i % FILLETS.length];
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, back); f.addColorStop(1, new Color(back).multiplyScalar(0.55).getStyle());
  g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.strokeStyle = gold; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 2; g.strokeRect(17, 17, w - 34, h - 34);
  for (const s of [-1, 1]) { // scrolls at both ends
    g.save(); g.translate(w / 2 + s * 212, h / 2); g.scale(s, 1); g.lineWidth = 5; g.lineCap = 'round';
    for (const v of [-1, 1]) { g.beginPath(); g.moveTo(-14, 0); g.bezierCurveTo(0, v * 14, 26, v * 16, 24, v * 34); g.bezierCurveTo(20, v * 46, 4, v * 42, 8, v * 30); g.stroke(); }
    g.fillStyle = '#e4573d'; g.beginPath(); g.arc(12, 0, 7, 0, 7); g.fill(); g.restore();
  }
  const text = name.replace(/ \(.*/, '');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 74;
  do { g.font = `700 ${size}px Alegreya, Georgia, serif`; size -= 3; } while (g.measureText(text).width > 372);
  g.fillStyle = '#1b0f12'; g.fillText(text, w / 2 + 3, h / 2 + 5); g.fillStyle = gold; g.fillText(text, w / 2, h / 2 + 2);
  const m = new MeshLambertMaterial({ map: toTexture(c), emissive: new Color('#ffffff'), emissiveIntensity: 0.25 });
  m.emissiveMap = m.map;
  signs.push(m);
  return m;
}

export class City {
  constructor(map, streets) {
    this.map = map;
    this.streets = streets;
    this.group = new Group();
    this.cells = new Map();
    const cell = (x, z) => { const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; if (!this.cells.has(k)) this.cells.set(k, { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, homes: [], blocks: [], edges: [], lots: [] }); return this.cells.get(k); };
    for (const [kind, list] of [['blocks', map.blocks], ['lots', map.parks]]) for (const r of list) cell(r[0][0] / 10, r[0][1] / 10)[kind].push(r);
    for (let i = 0; i < map.buildings.length; i += 3) cell(map.buildings[i][0] / 10, map.buildings[i][1] / 10).homes.push(i);
    for (const e of streets.edges) cell(e.line[0][0], e.line[0][1]).edges.push(e);
    this.doors = map.pizzerias.map((p) => ({ x: p.at[0] / 10, z: p.at[1] / 10 }));
    this.base();
  }

  base() {
    const b = new Batch(), rings = this.map.region.map(pairs);
    b.flat('asphalt', rings.map((r) => [...r]), 0);
    rings.forEach((r, i) => b.skirt('earth', r, -DEEP, 0, WHITE, i > 0, 0.45));
    this.group.add(b.meshes(false));
    this.obelisk();
    this.pizzerias();
  }

  /** Builds the pieces near a point; far away ones follow a few at a time. */
  build(x, z, reach, budget) {
    const left = [...this.cells.values()].filter((c) => !c.group && Math.hypot(c.x - x, c.z - z) < reach + CELL * 0.75).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    for (const c of left.slice(0, budget)) { c.group = this.piece(c); this.group.add(c.group); }
    return Math.min(left.length, budget);
  }

  piece(c) {
    const b = new Batch(), rand = rng(Math.round(c.x * 31 + c.z * 17));
    for (const [tex, list, y] of [['tiles', c.blocks, KERB], ['grass', c.lots, KERB]]) for (const r of list) {
      const rings = r.map(pairs);
      rings.forEach((q, i) => b.skirt('tiles', q, 0, y, WHITE, i > 0, 0.8));
      b.flat(tex, rings, y);
      if (tex === 'grass') this.grove(b, rings, rand);
    }
    for (const i of c.homes) this.home(b, i, rand);
    for (const e of c.edges) this.street(b, e, rand);
    return b.meshes();
  }

  home(b, i, rand) {
    const ring = this.map.buildings[i], h = this.map.buildings[i + 1] / 10, front = this.map.buildings[i + 2];
    const pts = pairs(ring), n = pts.length, cx = pts.reduce((s, p) => s + p.x, 0) / n, cz = pts.reduce((s, p) => s + p.y, 0) / n;
    const near = this.streets.avenueAt(cx, cz);
    if (this.doors.some((d) => pts.some((p) => Math.hypot(p.x - d.x, p.y - d.z) < 0.25))) return;
    b.self = [cx, cz, cx - near.x, cz - near.z];
    const tall = h > 1.7, tex = h > 5.2 && rand() < 0.4 ? 'glass' : AIRY[Math.floor(rand() * AIRY.length)];
    const tint = (tall ? TINTS : HOUSES)[Math.floor(rand() * 8)], y1 = KERB + h, low = Math.min(SHOP, h) + KERB;
    const ground = near.off < 40 || rand() < 0.3 ? 'shops' : 'doors', cw = ShapeUtils.isClockWise(pts);
    let u = Math.floor(rand() * 4) / 4;
    pts.forEach((p, k) => {
      const q = pts[(k + 1) % n], l = Math.hypot(q.x - p.x, q.y - p.y);
      if (l < 0.05) return;
      const [a, z] = cw ? [p, q] : [q, p], N = [-(z.y - a.y) / l, 0, (z.x - a.x) / l], street = (front >>> k) & 1;
      if (street) {
        b.wall(ground, [a.x, a.y], [z.x, z.y], KERB, low, N, ground === 'doors' ? tint : WHITE, u, 0.86, 1);
        if (y1 > low) b.wall(tex, [a.x, a.y], [z.x, z.y], low, y1, N, tint, Math.floor(rand() * 2) / 2, 0.92, 1.05);
        u += l / 4;
      } else b.wall('party', [a.x, a.y], [z.x, z.y], KERB, y1, N, tint, 0, 0.7, 1);
    });
    b.flat('roof', [pts], y1, ROOFS[Math.floor(rand() * ROOFS.length)]);
    if (h > 2.3 && rand() < 0.75) { // the lift house and the water tank
      const c = [cx + (rand() - 0.5) * 0.3, cz + (rand() - 0.5) * 0.3];
      if (inside(pts, ...c)) { b.box('party', c[0], y1, c[1], 0.5, 0.35, 0.42, rand() * 0.2, tint); b.box('plain', c[0] + 0.1, y1 + 0.35, c[1], 0.24, 0.22, 0.24, 0, TINTS[3]); }
    }
    b.self = [9999, 0, 0, 0];
  }

  street(b, e, rand) {
    const line = e.line, wide = e.half > 1.7, name = this.streets.names[e.street], paint = new Color(wide ? '#f4ead0' : '#cfc9c0');
    let run = wide ? 1.9 : 1.1;
    const last = line.length - 1;
    for (let k = 1; k < line.length; k++) {
      const [px, pz] = line[k - 1], [qx, qz] = line[k], l = Math.hypot(qx - px, qz - pz), dx = (qx - px) / l, dz = (qz - pz) / l;
      if (l < 0.02) continue;
      const strip = (at, long, side, w) => {
        const x = px + dx * at - dz * side, z = pz + dz * at + dx * side, X = x + dx * long, Z = z + dz * long, y = 0.012;
        b.quad('plain', [x + dz * w, y, z - dx * w], [x - dz * w, y, z + dx * w], [X - dz * w, y, Z + dx * w], [X + dz * w, y, Z - dx * w], [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0], paint);
      };
      for (; e.long > 45 && run < l - (k === last ? 1.9 : 0.6); run += wide ? 1.3 : 2.2) for (const s of wide ? [-0.55, 0.55] : [0]) strip(run, wide ? 0.6 : 0.35, s, 0.035);
      run = Math.max(0.3, run - l);
      // Trees on both pavements, set back from the corners.
      for (let at = 1.9 + rand(); at < l - 1.6; at += 2.3 + rand() * 1.5) for (const s of [-1, 1]) {
        if (rand() < 0.42) continue;
        const w = e.half - 0.46, x = px + dx * at - dz * w * s, z = pz + dz * at + dx * w * s;
        if (this.streets.road(x, z) || this.doors.some((d) => Math.hypot(d.x - x, d.z - z) < 2.6)) continue;
        this.tree(b, x, z, 0.8 + rand() * 0.35, name === 'Avenida Corrientes' ? 'leaf' : ['leaf', 'leaf', 'tipa', 'jacaranda'][Math.floor(rand() * 4)], rand);
      }
    }
    // Zebra crossings at both ends of the avenue's corners.
    if (e.half > 1.7 && e.long > 60) for (const [n, m] of [[line[0], line[1]], [line.at(-1), line.at(-2)]]) {
      const l = Math.hypot(m[0] - n[0], m[1] - n[1]);
      if (l < 3) continue;
      const dx = (m[0] - n[0]) / l, dz = (m[1] - n[1]) / l;
      for (let s = -e.half + 0.75; s < e.half - 0.6; s += 0.3) { const x = n[0] + dx * 1.55 - dz * s, z = n[1] + dz * 1.55 + dx * s, X = x + dx * 0.55, Z = z + dz * 0.55, w = 0.075; b.quad('plain', [x + dz * w, 0.014, z - dx * w], [x - dz * w, 0.014, z + dx * w], [X - dz * w, 0.014, Z + dx * w], [X + dz * w, 0.014, Z - dx * w], [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0], paint); }
    }
  }

  tree(b, x, z, s, leaf, rand) {
    b.box('plain', x, KERB, z, 0.09, 0.75 * s, 0.09, rand() * 3, new Color('#6b4b38'));
    for (let i = 0; i < 4; i++) {
      const a = i * 0.785 + rand() * 0.4, w = (0.62 + rand() * 0.18) * s, y = KERB + 0.55 * s + rand() * 0.12, dx = Math.cos(a) * w, dz = Math.sin(a) * w, lean = (rand() - 0.5) * 0.3, N = [0.2, 0.96, 0.2];
      b.quad(leaf, [x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx + dz * lean, y + 1.25 * s, z + dz - dx * lean], [x - dx + dz * lean, y + 1.25 * s, z - dz - dx * lean], [0, 0], [1, 0], [1, 1], [0, 1], N, WHITE, 0.72, 1.1);
    }
    const w = 0.6 * s, y = KERB + 1.25 * s;
    b.quad(leaf, [x - w, y, z + w], [x + w, y, z + w], [x + w, y, z - w], [x - w, y, z - w], [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0], WHITE, 1.05, 1.05);
  }

  grove(b, rings, rand) {
    const [out, ...holes] = rings, xs = out.map((p) => p.x), zs = out.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const n = Math.min(240, ((x1 - x0) * (z1 - z0)) / 7);
    for (let i = 0; i < n; i++) {
      const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0);
      if (inside(out, x, z) && !holes.some((h) => inside(h, x, z)) && !this.streets.open(x, z)) this.tree(b, x, z, 0.9 + rand() * 0.6, ['leaf', 'leaf', 'tipa', 'jacaranda'][Math.floor(rand() * 4)], rand);
    }
  }

  obelisk() {
    const o = this.map.landmarks.find((l) => l.id === 'obelisco'), x = o.at[0] / 10, z = o.at[1] / 10, b = new Batch(), c = new Color('#f6f1e6');
    const step = (w0, w1, y0, y1) => {
      const P = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
      P.forEach((p, i) => { const q = P[(i + 1) % 4], n = [-(q[1] - p[1]) / 2, 0.05, (q[0] - p[0]) / 2]; b.quad('plain', [x + p[0] * w0, y0, z + p[1] * w0], [x + q[0] * w0, y0, z + q[1] * w0], [x + q[0] * w1, y1, z + q[1] * w1], [x + p[0] * w1, y1, z + p[1] * w1], [0, 0], [1, 0], [1, 4], [0, 4], n, c, 0.86, 1.04); });
    };
    b.box('tiles', x, 0, z, 4.4, 0.2, 4.4); b.box('grass', x, 0.2, z, 3.4, 0.1, 3.4); b.box('plain', x, 0.3, z, 2, 0.24, 2, 0, c);
    step(0.72, 0.52, 0.5, 10.2); step(0.52, 0.04, 10.2, 11.2);
    for (const [dx, dz, w, d] of [[0, 0.71, 0.1, 0.03], [0.71, 0, 0.03, 0.1]]) b.box('plain', x + dx * 0.76, 9.6, z + dz * 0.76, w, 0.2, d, 0, new Color('#3a3038'));
    const g = b.meshes();
    this.group.add(g);
  }

  pizzerias() {
    this.map.pizzerias.forEach((p, i) => {
      const [ox, oz] = p.out, x = p.at[0] / 10, z = p.at[1] / 10, turn = Math.atan2(ox, oz), b = new Batch();
      const put = (r, f) => [x + Math.cos(turn) * r + ox * f, z - Math.sin(turn) * r + oz * f];
      const W = 2.5, wall = new Color(['#f3dfb6', '#e8c39a', '#f1e6cf'][i % 3]), red = new Color('#c2352c'), cream = new Color('#fff3d9'), green = new Color('#1f6b4c');
      const box = (r, y, f, w, h, d, col) => b.box('plain', ...((q) => [q[0], y, q[1]])(put(r, f)), w, h, d, turn, col);
      box(0, KERB, -0.55, W, 2.15, 1.1, wall); box(0, KERB + 2.15, -0.55, W + 0.14, 0.12, 1.24, red);
      box(0, KERB, 0.02, W, 0.22, 0.06, green);
      for (const r of [-0.86, 0.86]) box(r, KERB + 0.28, 0.02, 0.62, 0.72, 0.05, new Color('#ffd98a'));
      box(0, KERB, 0.02, 0.72, 1, 0.05, new Color('#4a2418')); box(0, KERB + 0.1, 0.04, 0.5, 0.8, 0.05, new Color('#ffe3a0'));
      const n = 10; // striped awning
      for (let k = 0; k < n; k++) {
        const r0 = -W / 2 + (k * W) / n, r1 = r0 + W / n, [a, c] = [put(r0, 0), put(r1, 0)], [d, e] = [put(r0, 0.55), put(r1, 0.55)], col = [red, cream, green, cream][k % 4];
        b.quad('plain', [d[0], 1.06, d[1]], [e[0], 1.06, e[1]], [c[0], 1.36, c[1]], [a[0], 1.36, a[1]], [0, 0], [1, 0], [1, 1], [0, 1], [ox * 0.4, 0.9, oz * 0.4], col);
        b.quad('plain', [d[0], 0.96, d[1]], [e[0], 0.96, e[1]], [e[0], 1.06, e[1]], [d[0], 1.06, d[1]], [0, 0], [1, 0], [1, 1], [0, 1], [ox, 0, oz], col);
      }
      const g = b.meshes(), s = new BufferGeometry(), h0 = 1.5, h1 = 2.2, pos = [], norm = [];
      // One sign over the door and another on the back, for when the shop is seen from behind.
      for (const [side, f] of [[1, 0.07], [-1, -1.12]]) {
        const L = put(side * (-W / 2 + 0.04), f), R = put(side * (W / 2 - 0.04), f);
        pos.push(L[0], h0, L[1], R[0], h0, R[1], R[0], h1, R[1], L[0], h0, L[1], R[0], h1, R[1], L[0], h1, L[1]);
        for (let k = 0; k < 6; k++) norm.push(ox * side, 0, oz * side);
      }
      s.setAttribute('position', new Float32BufferAttribute(pos, 3));
      s.setAttribute('normal', new Float32BufferAttribute(norm, 3));
      s.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
      g.add(new Mesh(s, sign(p.name, i)));
      this.group.add(g);
    });
  }

  stats() { let tris = 0; this.group.traverse((o) => { if (o.geometry) tris += o.geometry.attributes.position.count / 3; }); return { tris, built: [...this.cells.values()].filter((c) => c.group).length, cells: this.cells.size }; }
}

export function inside(ring, x, z) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.y > z !== b.y > z && x < ((b.x - a.x) * (z - a.y)) / (b.y - a.y) + a.x) hit = !hit; }
  return hit;
}
