import {
  CanvasTexture, Color, DirectionalLight, Float32BufferAttribute, BufferGeometry, Group, HemisphereLight, Mesh, MeshBasicMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry, Scene, Vector3, WebGLRenderer,
} from '../vendor/three.min.js';
import { Streets } from './graph.js';
import { Batch, City, KERB, setNight as cityNight, view } from './city.js';
import { canvas as sheet, rng, slice } from './textures.js';
import { animate, person, randomLook } from './people.js';
import { load, pickLanguage, t } from './i18n.js';
import { cleanLook, showCreator } from './creator.js';
import { GUIDE, SITE, whatsapp, WHATSAPP } from './guide.js';
import { around, locate, reach, WALK } from './near.js';
import { portrait } from './studio.js';
import * as audio from './audio.js';
import { $, button, el, icon, store } from './dom.js';
import { far, fill, kilometres, mapsLink, showJoin, showLanguages, showMore, showNear, showPlaces, showPlan, showWelcome, where } from './windows.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const lerp = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;

// --- renderer ---------------------------------------------------------------
const canvas = $('map');
let renderer;
try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch { /* reported in start() */ }
const scene = new Scene(), camera = new OrthographicCamera(-1, 1, 1, -1, 1, 4000);
const sun = new DirectionalLight('#fff0cf', 2.6), sky = new HemisphereLight('#c9dcff', '#a07f78', 1.8);
scene.add(sun, sun.target, sky);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.05;
sun.shadow.bias = -0.0008;
if (renderer) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false; }

const TILTS = [0.72, 1.08];
const DAY = { sun: new Color('#ffeecb'), sunK: 2.7, up: new Color('#cfe0ff'), down: new Color('#a58a7c'), skyK: 1.75, back: ['#4f8fb8', '#7db3cc', '#aed2d8', '#dde6d8', '#f5dfc2'] };
const NIGHT = { sun: new Color('#8ea6ff'), sunK: 0.8, up: new Color('#4c5fb0'), down: new Color('#3a2a52'), skyK: 1.25, back: ['#0b1230', '#151c46', '#28285e', '#46366e', '#7a4c74'] };
const state = { night: store.get('night') === '1', nightK: 0, turn: 0, yaw: Math.PI / 4, tilt: 0, pitch: TILTS[0], level: 2, zoom: 30, x: 0, z: 0, goal: { x: 0, z: 0 }, follow: true, w: 0, h: 0, spot: null, busy: false };
state.nightK = state.night ? 1 : 0;

let map, streets, city, box;
const spots = []; // everything with a pin
const kept = (k, or) => { try { return JSON.parse(store.get(k) || 'null') ?? or; } catch { return or; } };
export const game = { pizzerias: [], eaten: new Set(kept('eaten', [])), plan: { start: 'bajo', whole: true, stops: [] }, saved: kept('saved', []), look: cleanLook(kept('look', {})) };

function resize() {
  state.w = innerWidth; state.h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(state.w, state.h, false);
  paintSky();
}
function paintSky() {
  const c = $('sky'), w = (c.width = innerWidth), h = (c.height = innerHeight), g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, h);
  (state.night ? NIGHT : DAY).back.forEach((k, i, a) => f.addColorStop(i / (a.length - 1), k));
  g.fillStyle = f; g.fillRect(0, 0, w, h);
}
// Seen whole, the avenue lies along the screen: across it, or upright on a phone.
const facing = () => (state.level ? Math.PI / 4 + (state.turn * Math.PI) / 2 : state.w > state.h ? 0 : Math.PI / 2);
// Level 0 shows the whole avenue; 3 is closest.
function zoomFor(l) {
  const small = Math.min(state.w, state.h) < 600 ? 0.8 : 1;
  if (l) return [0, 13, 31, 56][l] * small;
  if (state.area) return Math.min(state.w, (state.h - (state.w < 700 ? 330 : 270)) / Math.sin(TILTS[1])) / ((WALK * 2.1) / map.unit); // the walk around the person
  const c = Math.abs(Math.cos(facing())), s = Math.abs(Math.sin(facing())), w = box.x1 - box.x0, d = box.z1 - box.z0;
  return Math.min(state.w / (w * c + d * s), (state.h - (state.w < 700 ? 330 : 270)) / ((w * s + d * c) * Math.sin(TILTS[1]))) * 0.95;
}

// --- the walker and the people around -----------------------------------------
const disc = (() => {
  const c = sheet(64, 64), g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  f.addColorStop(0, '#fff'); f.addColorStop(0.6, '#ffffffcc'); f.addColorStop(1, '#fff0');
  g.fillStyle = f; g.fillRect(0, 0, 64, 64); return new CanvasTexture(c);
})();
const flat = new PlaneGeometry(0.7, 0.7).rotateX(-Math.PI / 2), shade = new MeshBasicMaterial({ color: '#1b1030', transparent: true, opacity: 0.32, depthWrite: false, map: disc });
function stand(look, hero = false) {
  const g = new Group(), blob = new Mesh(flat, shade), figure = person({ mala: false, ...look }, { hero });
  figure.traverse((o) => { o.castShadow = false; });
  blob.position.y = 0.02; g.add(figure, blob); g.scale.setScalar(0.82); g.userData.figure = figure;
  return g;
}
const COOK = { skin: 1, robe: 'apron', color: 0, trim: 0, low: 9, hat: 'wool', legs: 'fitted' };
const hero = { x: 0, z: 0, y: 0, facing: 0, path: [], then: null, moving: false, mesh: null, long: 0 };
const crowd = [], cars = [], cooks = [];
const height = (x, z) => (streets.road(x, z) ? 0 : KERB);
const spin = (m, want, k) => { m.rotation.y += ((((want - m.rotation.y) % TAU) + Math.PI * 3) % TAU - Math.PI) * k; };

function moveHero(dt, time) {
  const sx = keys.has('arrowright') - keys.has('arrowleft'), sy = keys.has('arrowdown') - keys.has('arrowup');
  let going = false;
  if ((sx || sy) && !$('panel').open) {
    const l = Math.hypot(sx, sy), dx = (Math.cos(state.yaw) * sx + Math.sin(state.yaw) * sy) / l, dz = (-Math.sin(state.yaw) * sx + Math.cos(state.yaw) * sy) / l, s = dt * 5.2;
    hero.facing = Math.atan2(dx, dz); state.follow = true;
    for (const [mx, mz] of [[dx, dz], [dx, 0], [0, dz]]) if ((mx || mz) && streets.open(hero.x + mx * s, hero.z + mz * s)) { hero.x += mx * s; hero.z += mz * s; going = true; break; }
  } else if (hero.path.length) {
    // Long ways go by faster, but always with a gentle start and finish.
    let left = 0, p = [hero.x, hero.z];
    for (const q of hero.path) { left += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; if (left > 160) break; }
    hero.speed = lerp(hero.speed || 4, Math.max(4, Math.min(tour ? 15 : 34, left / 2.6)), Math.min(1, dt * 2.5));
    let s = dt * hero.speed;
    while (s > 0 && hero.path.length) {
      const [qx, qz] = hero.path[0], dx = qx - hero.x, dz = qz - hero.z, l = Math.hypot(dx, dz);
      if (l > 0.02) hero.facing = Math.atan2(dx, dz);
      if (l <= s) { hero.x = qx; hero.z = qz; hero.path.shift(); s -= l; } else { hero.x += (dx / l) * s; hero.z += (dz / l) * s; s = 0; }
    }
    going = true;
    if (!hero.path.length) { hero.speed = 4; const go = hero.then; hero.then = null; go?.(); }
  }
  hero.moving = going;
  hero.y = lerp(hero.y, height(hero.x, hero.z), Math.min(1, dt * 14));
  hero.mesh.position.set(hero.x, hero.y, hero.z);
  spin(hero.mesh, hero.facing, Math.min(1, dt * 12));
  hero.mesh.scale.setScalar(state.level === 1 ? 1.5 : 0.95);
  animate(hero.mesh.userData.figure, going ? 'walk' : 'idle', time * (going ? 1.15 : 1));
  if (state.follow && state.level) Object.assign(state.goal, { x: hero.x, z: hero.z });
  view.uHero.value.set(hero.x, hero.z);
}

function put(x, z) { Object.assign(hero, { x, z, y: height(x, z), path: [], then: null }); state.follow = true; Object.assign(state.goal, { x, z }); }
function walkTo(goal, then) {
  const p = streets.path(hero.x, hero.z, goal);
  if (!p) return false;
  hero.path = p.pts; hero.then = then || null; state.follow = true;
  if (state.level === 0) state.level = 2;
  return true;
}

// Passers-by stay on the pavements near the walker; cars and buses keep to the roadway.
function onEdge(side) {
  const near = [];
  for (let i = 0; i < 14 && !near.length; i++) {
    const a = Math.random() * TAU, r = 5 + Math.random() * 22, q = streets.nearest(state.x + Math.cos(a) * r, state.z + Math.sin(a) * r);
    if (q && q.e.long > 30 && (side || q.e.half > 1.2)) near.push(q);
  }
  return near[0];
}
function place(a, q, back) { Object.assign(a, { e: q.e, back, k: back ? q.k : q.k + 1, x: q.x, z: q.z, alive: true }); }
function advance(a, step, side) {
  const line = a.e.line;
  while (step > 0) {
    const p = line[a.k];
    if (!p) { // take another street at the corner; vehicles prefer to go straight on
      const n = a.back ? a.e.a : a.e.b, out = streets.nodes[n].out.filter(([, e]) => e !== a.e && (a.walk || e.half > 1.2));
      if (!out.length) { a.alive = false; return; }
      const turn = ([v]) => { const m = streets.nodes[v], c = streets.nodes[n], d = Math.atan2(m.x - c.x, m.z - c.z) - a.dir; return Math.abs(((d + Math.PI * 3) % TAU) - Math.PI); };
      const [, e] = a.walk ? out[Math.floor(Math.random() * out.length)] : out.sort((x, y) => turn(x) - turn(y))[0];
      a.back = e.b === n && e.a !== n; a.e = e; a.k = a.back ? e.line.length - 2 : 1;
      return;
    }
    const dx = p[0] - a.x, dz = p[1] - a.z, l = Math.hypot(dx, dz);
    if (l > 0.01) a.dir = Math.atan2(dx, dz);
    if (l <= step) { a.x = p[0]; a.z = p[1]; a.k += a.back ? -1 : 1; step -= l; } else { a.x += (dx / l) * step; a.z += (dz / l) * step; step = 0; }
  }
  const s = side(a.e), x = a.x - Math.cos(a.dir) * s, z = a.z + Math.sin(a.dir) * s;
  a.px = a.px === undefined || Math.hypot(x - a.px, z - a.pz) > 6 ? x : lerp(a.px, x, 0.12); a.pz = a.pz === undefined || Math.hypot(z - a.pz) > 6 ? z : lerp(a.pz, z, 0.12);
}
function moveOthers(dt, time) {
  const show = state.level > 1;
  for (const a of [...crowd, ...cars]) {
    a.mesh.visible = show;
    if (!show) continue;
    if (!a.alive || Math.hypot(a.x - state.x, a.z - state.z) > 40) { const q = onEdge(a.walk); if (!q) { a.mesh.visible = false; continue; } place(a, q, Math.random() < 0.5); a.px = undefined; a.dir = 0; }
    advance(a, dt * a.speed, a.walk ? (e) => (e.half - 0.34) * a.side : (e) => (e.half > 1.7 ? 0.62 : 0.3));
    if (!a.alive || a.px === undefined) continue;
    a.mesh.position.set(a.px, a.walk ? height(a.px, a.pz) : 0, a.pz);
    spin(a.mesh, a.dir, Math.min(1, dt * 7));
    if (a.walk) animate(a.mesh.userData.figure, 'walk', time * 0.62 + a.phase);
  }
  if (fede) { const d = Math.hypot(hero.x - fede.x, hero.z - fede.z); fede.mesh.visible = state.level > 0; animate(fede.mesh.userData.figure, state.spot === fede ? 'talk' : 'idle', time); spin(fede.mesh, d < 6 && state.spot !== fede ? Math.atan2(hero.x - fede.x, hero.z - fede.z) : state.yaw, 0.08); }
  for (const p of game.pizzerias) {
    const d = Math.hypot(p.x - state.x, p.z - state.z);
    let c = cooks.find((k) => k.p === p);
    if (!c && d < 34 && show) { c = { p, mesh: stand({ ...COOK, skin: p.i % 6, hair: ['short', 'bun', 'shaved', 'bob'][p.i % 4], beard: p.i % 3 ? 'none' : 'moustache', form: 'fmn'[p.i % 3] }) }; c.mesh.position.set(p.x + p.out[0] * 0.5 - p.out[1] * 0.95, KERB, p.z + p.out[1] * 0.5 + p.out[0] * 0.95); c.mesh.rotation.y = Math.atan2(...p.out); cooks.push(c); scene.add(c.mesh); }
    if (c) { c.mesh.visible = show && d < 34; if (c.mesh.visible) animate(c.mesh.userData.figure, state.spot === p ? 'talk' : 'idle', time + p.i); }
  }
}
let fede = null;
function vehicle(i) {
  const b = new Batch(), g = new Group(), c = (h) => new Color(h), box = (x, y, z, w, h, d, col) => b.box('plain', x, y, z, w, h, d, 0, c(col)), bus = i % 3 === 0;
  if (bus) {
    const [a, d] = [['#d4322b', '#f3ead6'], ['#1f5fa8', '#f0c23c'], ['#2f8a4e', '#f3ead6'], ['#e07a24', '#23304f']][(i / 3) % 4];
    box(0, 0.12, 0, 0.56, 0.3, 1.9, a); box(0, 0.42, 0, 0.54, 0.24, 1.86, '#26343f'); box(0, 0.66, 0, 0.56, 0.1, 1.9, d); box(0, 0.36, 0, 0.575, 0.05, 1.91, d); box(0, 0.62, 0.94, 0.4, 0.1, 0.04, '#ffd45a');
    for (const x of [-0.24, 0.24]) for (const z of [-0.6, 0.62]) box(x, 0, z, 0.1, 0.2, 0.26, '#1c1b22');
  } else {
    const taxi = i % 3 === 1, body = taxi ? '#23232a' : ['#c9cdd2', '#8f2b2b', '#3d5d86', '#e9e6de'][i % 4];
    box(0, 0.08, 0, 0.44, 0.17, 0.98, body); box(0, 0.25, -0.05, 0.38, 0.14, 0.52, '#31424e'); box(0, 0.39, -0.05, 0.4, 0.035, 0.54, taxi ? '#f2c12e' : body);
    if (taxi) box(0, 0.42, -0.05, 0.16, 0.06, 0.08, '#d6231f');
    for (const x of [-0.19, 0.19]) { for (const z of [-0.3, 0.32]) box(x, 0, z, 0.08, 0.15, 0.18, '#1c1b22'); box(x * 0.75, 0.15, 0.49, 0.09, 0.05, 0.02, '#fff0b8'); box(x * 0.75, 0.15, -0.49, 0.09, 0.05, 0.02, '#e0392e'); }
  }
  g.add(b.meshes());
  g.traverse((o) => { o.castShadow = false; });
  return g;
}

// --- the planned route ----------------------------------------------------------
let tour = null, ribbon = null, wide = null; // the route on the ground, and a thicker one for the whole view
const byId = (id) => game.pizzerias.find((p) => p.id === id);
const endOf = (id) => map.ends[id], other = () => (game.plan.start === 'bajo' ? 'chacarita' : 'bajo');
game.route = () => {
  const stops = game.plan.stops.map(byId).filter(Boolean), a = endOf(game.plan.start), b = game.plan.whole ? endOf(other()) : null;
  const { order, long } = streets.tour(a, stops.map((p) => p.node), b);
  let at = 0, last = a;
  return { long, end: b, stops: order.map((n) => { at += streets.between(last, n); last = n; return { p: stops.find((p) => p.node === n), at }; }) };
};
game.setPlan = (change) => {
  Object.assign(game.plan, change);
  store.set('plan', JSON.stringify(game.plan));
  if (tour) endTour();
  drawRoute(); buildStrip(); write();
};
const page = self.muzzaNative ? `https://${SITE}/apps/web/` : `${location.origin}${location.pathname}`; // the app shares the address of the site
game.link = () => `${page}#desde=${game.plan.start}${game.plan.whole ? '' : '&hasta=ultima'}&paradas=${game.plan.stops.join(',')}`;
function readLink() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (!q.has('paradas')) return false;
  Object.assign(game.plan, { start: q.get('desde') === 'chacarita' ? 'chacarita' : 'bajo', whole: q.get('hasta') !== 'ultima', stops: [...new Set(q.get('paradas').split(',').filter(byId))] });
  return true;
}
/** Google Maps takes a start, an end and up to nine stops in between, so long routes go in parts. */
game.stages = (r) => {
  const ends = { bajo: 'Av. Corrientes y Av. Leandro N. Alem, Buenos Aires', chacarita: 'Av. Corrientes y Av. Federico Lacroze, Buenos Aires' };
  const pts = [ends[game.plan.start], ...r.stops.map(({ p }) => `${p.name.replace(/ \(.*/, '')}, ${p.address}, Buenos Aires`), ...(game.plan.whole ? [ends[other()]] : [])], out = [];
  for (let i = 0; i < pts.length - 1; i += 10) {
    const part = pts.slice(i, i + 11), q = new URLSearchParams({ api: 1, travelmode: 'walking', origin: part[0], destination: part.at(-1) });
    if (part.length > 2) q.set('waypoints', part.slice(1, -1).join('|'));
    out.push(`https://www.google.com/maps/dir/?${q}`);
  }
  return out;
};
game.write = () => write();
game.nameIt = (name) => { game.plan.name = name; store.set('plan', JSON.stringify(game.plan)); };
game.setSaved = (list) => { game.saved = list; store.set('saved', JSON.stringify(list)); };
game.setEaten = (ids) => { game.eaten = new Set(ids); store.set('eaten', JSON.stringify(ids)); };
/** The points of the whole walk, for the picture and the GPX file. */
game.trail = () => { const r = game.route(), out = []; let last = endOf(game.plan.start); for (const n of [...r.stops.map((s) => s.p.node), ...(r.end === null ? [] : [r.end])]) { out.push(...streets.trace(streets.way(last, n) || [])); last = n; } return out; };
/** Puts new clothes on the walker. */
game.dress = (look) => {
  game.look = cleanLook(look); store.set('look', JSON.stringify(game.look));
  if (!hero.mesh) return;
  scene.remove(hero.mesh); hero.mesh.userData.figure.traverse((o) => o.geometry?.dispose());
  hero.mesh = stand(game.look, true); scene.add(hero.mesh);
};
function drawRoute() {
  for (const m of [ribbon, wide]) if (m) { scene.remove(m); m.geometry.dispose(); }
  ribbon = wide = null;
  const r = game.route(), pos = [], thick = [];
  if (!r.stops.length) return;
  let last = endOf(game.plan.start);
  for (const n of [...r.stops.map((s) => s.p.node), ...(r.end === null ? [] : [r.end])]) {
    const pts = streets.trace(streets.way(last, n) || []);
    last = n;
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, w = 0.13;
      thick.push(ax - dz * 2.4, 0, az + dx * 2.4, bx - dz * 2.4, 0, bz + dx * 2.4, bx + dz * 2.4, 0, bz - dx * 2.4, ax - dz * 2.4, 0, az + dx * 2.4, bx + dz * 2.4, 0, bz - dx * 2.4, ax + dz * 2.4, 0, az - dx * 2.4);
      for (let s = run; s < l; s += 1) { const e = Math.min(l, s + 0.62), P = [ax + dx * s, az + dz * s], Q = [ax + dx * e, az + dz * e], y = 0.035; pos.push(P[0] - dz * w, y, P[1] + dx * w, Q[0] - dz * w, y, Q[1] + dx * w, Q[0] + dz * w, y, Q[1] - dx * w, P[0] - dz * w, y, P[1] + dx * w, Q[0] + dz * w, y, Q[1] - dx * w, P[0] + dz * w, y, P[1] - dx * w); run = s + 1; }
      run = Math.max(0, run - l);
    }
  }
  [ribbon, wide] = [[pos, routeMat], [thick, wideMat]].map(([p, m]) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(p, 3));
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false; scene.add(mesh);
    return mesh;
  });
  wide.renderOrder = 9;
}
const routeMat = new MeshBasicMaterial({ color: '#ff4b33', side: 2 }), wideMat = new MeshBasicMaterial({ color: '#e01f1a', side: 2, depthTest: false, transparent: true });

/** Walks the whole plan, stopping at every pizzeria until told to carry on. */
game.run = () => {
  const r = game.route(), n = streets.nodes[endOf(game.plan.start)];
  closeSpot();
  curtain(() => { put(n.x, n.z); state.level = 2; tour = { stops: r.stops, i: 0 }; leg(); });
};
function leg() {
  const s = tour.stops[tour.i];
  closeSpot();
  if (s) walkTo(doorOf(s.p), () => { openSpot(s.p); });
  else if (game.plan.whole && !tour.done) { tour.done = true; const n = streets.nodes[endOf(other())]; walkTo({ x: n.x, z: n.z }, endTour); } else endTour();
  writeStrip();
}
function endTour() { tour = null; writeStrip(); if (state.spot) showSpot(); }

// --- around the person --------------------------------------------------------------
let here = null, ground0 = null; // where the person is, and the streets within the walk
const hereMat = new MeshBasicMaterial({ color: '#1f7bea', side: 2, depthTest: false, transparent: true, opacity: 0.6 });
game.located = () => !!here;
/** The pizzerias within the walk, the nearest first. Asks for the position the first time, or again if told to. */
game.near = async (fresh, known) => {
  if (!here || fresh || known) {
    const at = known || await locate(fresh), ways = around(streets, at);
    if (!here) { here = { id: 'here', kind: 'here', top: 1 }; spots.push(here); addPin(here); }
    Object.assign(here, at, { ways, away: ways.away });
    drawReach(); write();
  }
  const all = game.pizzerias.map((p) => ({ p, d: here.ways.to(p.node) })).sort((a, b) => a.d - b.d), list = all.filter(({ d }) => d <= WALK);
  for (const p of game.pizzerias) p.pin.classList.toggle('near', list.some((q) => q.p === p));
  return { here, list, closest: all[0] };
};
function drawReach() {
  if (ground0) { scene.remove(ground0); ground0.geometry.dispose(); ground0 = null; }
  const pos = [], w = 3;
  for (const [ax, az, bx, bz] of here.away <= WALK ? reach(streets, here.ways) : []) {
    const l = Math.hypot(bx - ax, bz - az) || 1, dx = ((bx - ax) / l) * w, dz = ((bz - az) / l) * w;
    pos.push(ax - dz, 0, az + dx, bx - dz, 0, bz + dx, bx + dz, 0, bz - dx, ax - dz, 0, az + dx, bx + dz, 0, bz - dx, ax + dz, 0, az - dx);
  }
  if (!pos.length) return;
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  ground0 = new Mesh(g, hereMat); ground0.frustumCulled = false; ground0.renderOrder = 8; scene.add(ground0);
}
/** Shows the whole walk around the person, who takes the place of the walker. */
game.showArea = () => {
  if (tour) endTour();
  closeSpot();
  curtain(() => { const { x, z } = here.ways.from; put(x, z); state.level = 0; state.area = true; state.follow = false; Object.assign(state.goal, { x: here.x, z: here.z }); });
};

// --- pizzerias, sights and stations ----------------------------------------------
const doorOf = (p) => ({ x: p.x + p.out[0] * 0.72, z: p.z + p.out[1] * 0.72 });
game.jump = (p) => { closeSpot(); curtain(() => { const d = doorOf(p); put(d.x, d.z); hero.facing = Math.atan2(-p.out[0], -p.out[1]); if (!state.level) state.level = 2; openSpot(p); }); };
function visit(p) {
  closeSpot();
  if (p.kind !== 'shop') return openSpot(p);
  const d = doorOf(p);
  if (Math.hypot(d.x - hero.x, d.z - hero.z) < 0.6) return openSpot(p);
  walkTo(d, () => openSpot(p));
}
function openSpot(p) {
  state.spot = p;
  if (p.kind === 'shop') { faceShop(p); hero.facing = Math.atan2(p.x - hero.x, p.z - hero.z); if (tour && tour.stops[tour.i]?.p === p) tour.at = p; }
  else { state.follow = false; Object.assign(state.goal, { x: p.x, z: p.z }); if (!state.level) state.level = 1; }
  showSpot();
}
/** Turns the view so that the front of a shop is in sight. */
function faceShop(p) {
  const now = Math.round(state.turn), best = [0, 1, -1, 2].map((d) => [Math.sin(Math.PI / 4 + ((now + d) * Math.PI) / 2) * p.out[0] + Math.cos(Math.PI / 4 + ((now + d) * Math.PI) / 2) * p.out[1], d]).find(([k]) => k > 0.35);
  if (best) state.turn = now + best[1];
}
function closeSpot() { if (state.spot) { state.spot = null; showSpot(); } }
function showSpot() {
  const p = state.spot, u = t.ui, foot = $('i-foot');
  $('info').hidden = !p;
  if (!p) return;
  const shop = p.kind === 'shop', fede = p.kind === 'guide';
  $('i-name').textContent = nameOf(p);
  $('i-where').textContent = shop ? where(p) : p.kind === 'subway' ? u.subway : '';
  $('i-text').textContent = fede ? `${t.guide.why} ${t.guide.how}` : shop ? t.shops[p.id] : p.kind === 'sight' ? t.sights[p.id] : '';
  $('i-far').textContent = fede ? '' : `${fill(u.fromBajo, { d: far(p.bajo) })} · ${fill(u.fromChacarita, { d: far(p.chacarita) })}${shop && p.off > 45 ? ` · ${fill(u.off, { d: far(p.off) })}` : ''}`;
  $('i-face').hidden = !shop && !fede;
  foot.replaceChildren();
  if (shop) {
    slice($('i-face').getContext('2d'), 200, 200, game.eaten.has(p.id));
    const l = el('label'), i = el('input'), a = el('a', u.maps), inside = game.plan.stops.includes(p.id);
    i.type = 'checkbox'; i.checked = game.eaten.has(p.id);
    i.onchange = () => { game.eaten[i.checked ? 'add' : 'delete'](p.id); store.set('eaten', JSON.stringify([...game.eaten])); slice($('i-face').getContext('2d'), 200, 200, i.checked); };
    l.append(i, u.ate); a.href = mapsLink(p); a.target = '_blank'; a.rel = 'noopener';
    foot.append(l, a);
    if (!tour) foot.append(button(inside ? u.remove : u.add, () => { game.setPlan({ stops: inside ? game.plan.stops.filter((q) => q !== p.id) : [...game.plan.stops, p.id] }); showSpot(); }));
  } else if (fede) { portrait($('i-face'), GUIDE); foot.append(whatsapp(), button(t.join.title, () => { closeSpot(); showJoin(game); }), button(t.guide.plan, () => { closeSpot(); showPlan(game); })); } else foot.append(button(u.go, () => { const g = { x: p.x, z: p.z }; closeSpot(); walkTo(g); }));
  foot.append(tour?.at === p ? button(u.next, () => { tour.at = null; tour.i++; leg(); }, 'main') : button(u.close, () => { closeSpot(); state.follow = true; canvas.focus({ preventScroll: true }); }));
  $('info').scrollTop = 0;
}

// --- pins -------------------------------------------------------------------------
const v = new Vector3(), project = (x, y, z) => { v.set(x, y, z).project(camera); return [((v.x + 1) / 2) * state.w, ((1 - v.y) / 2) * state.h]; };
function buildPins() {
  for (const bitten of [false, true]) { const c = sheet(96, 96); slice(c.getContext('2d'), 96, 96, bitten); document.documentElement.style.setProperty(bitten ? '--bitten' : '--slice', `url(${c.toDataURL()})`); }
  spots.forEach(addPin);
}
function addPin(s) {
  s.pin = el(s.kind === 'km' ? 'div' : 'button', '', `pin ${s.kind}`);
  s.pin.append(el('span'), el('i'));
  s.pin.hidden = true;
  if (s.kind !== 'km') s.pin.onclick = () => { if (s.kind === 'here') { showNear(game); return; } if (tour) endTour(); visit(s); };
  $('pins').append(s.pin);
}
const CLASS = { here: -2, guide: -1, shop: 0, sight: 1, km: 2, subway: 3 };
function movePins() {
  const taken = ['banner', 'menu', 'quick', 'camera', 'info', 'strip'].filter((id) => !$(id).hidden).map((id) => { const r = $(id).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  const order = [...spots].sort((a, b) => (b === state.spot) - (a === state.spot) || CLASS[a.kind] - CLASS[b.kind] || Math.hypot(a.x - state.x, a.z - state.z) - Math.hypot(b.x - state.x, b.z - state.z));
  const used = [], icons = new Map();
  for (const s of game.pizzerias) { const [x, y] = project(s.x, state.level ? s.top : 0, s.z), k = state.level ? 1 : 0.6; icons.set(s, [x - 15 * k, y - 38 * k, x + 15 * k, y - 4]); }
  for (const s of order) {
    const [x, y] = project(s.x, state.level ? s.top : 0, s.z), b = s.pin, on = s === state.spot, far0 = state.level === 0;
    const off = x < -40 || x > state.w + 40 || y < 0 || y > state.h + 60 || ((s.kind === 'subway' || s.kind === 'guide') && far0) || (s.kind === 'km' && (far0 ? s.n % 2 : false));
    b.hidden = off;
    if (off) continue;
    const icon_ = s.kind === 'shop' ? (far0 ? 26 : 40) : s.kind === 'km' ? 8 : 22, w = b._w || (b._w = b.firstChild.offsetWidth || 90), label = [x - w / 2 - 2, y - icon_ - 27, x + w / 2 + 2, y - icon_];
    // Icons that would pile up are left out, the least important first.
    const spot = [x - 11, y - icon_ + 2, x + 11, y - 4], piled = !on && s.kind !== 'km' && s.kind !== 'shop' && used.some((q) => spot[0] < q[2] && spot[2] > q[0] && spot[1] < q[3] && spot[3] > q[1]);
    if (piled) { b.hidden = true; continue; }
    const wants = on || s.kind === 'here' || s.kind === 'shop' || s.kind === 'km' || s.kind === 'guide' || (s.kind === 'sight' && !(far0 && state.w < 900)) || (s.kind === 'subway' && state.level === 3);
    const hit = label[0] < 0 || label[2] > state.w || label[1] < 0 || [...taken, ...used, ...[...icons].filter(([q]) => q !== s).map(([, q]) => q)].some((q) => label[0] < q[2] && label[2] > q[0] && label[1] < q[3] && label[3] > q[1]);
    b.classList.toggle('on', on);
    b.classList.toggle('mute', !wants || (hit && !on));
    b.classList.toggle('eaten', game.eaten.has(s.id));
    b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    used.push(spot);
    if (wants && !hit) used.push(label);
  }
}

// --- the strip with the whole avenue ------------------------------------------------
function buildStrip() {
  $('s-dots').replaceChildren(...game.pizzerias.map((p) => { const d = el('i'), k = p.along / streets.avenue; d.style.left = `${(1 - k) * 100}%`; d.className = `${p.off > 45 ? 'side' : ''} ${game.plan.stops.includes(p.id) ? 'in' : ''}`; d.title = p.name; return d; }));
}
let heard = '', moved = false; // until the first steps the strip says how to walk
function writeStrip() {
  const q = streets.avenueAt(hero.x, hero.z), u = t.ui, near = streets.nearest(hero.x, hero.z, true);
  // Chacarita is to the west, so it is on the left, as on a map.
  const side = q.off > 45 ? streets.nearest(q.x, q.z, true) : null, m = side ? Math.round(Math.min(...[near.e.a, near.e.b].map((n, i) => (i ? near.e.long - near.along : near.along) + streets.nodes[n].avenue))) : 0;
  $('s-me').style.left = `${(1 - q.at / streets.avenue) * 100}%`;
  const raw = streets.names[near.e.street], corr = near.e.street === corrientes, street = corr ? u.corrientes : raw.startsWith('Avenida ') ? fill(u.avenue, { s: raw.slice(8) }) : raw;
  if (hero.moving) moved = true;
  const text = !moved ? u.hint : [corr ? fill(u.here, { s: street, n: Math.max(100, Math.round(numberAt(q.at) / 100) * 100) }) : street, ...(m > 45 ? [fill(u.off, { d: far(m) })] : [])].join(' · ');
  const all = [text, fill(u.fromBajo, { d: far(q.at) }), fill(u.fromChacarita, { d: far(streets.avenue - q.at) }), tour ? tour.stops[tour.i]?.p.name || u.finish : ''].join('|');
  if (all === heard) return;
  heard = all;
  const [h, l, r, n] = all.split('|');
  $('s-here').textContent = h; $('s-bajo').textContent = l; $('s-chacarita').textContent = r;
  $('s-run').hidden = !tour;
  $('s-next').textContent = tour ? `${Math.min(tour.i + 1, tour.stops.length)} / ${tour.stops.length} · ${n}` : '';
}
// House numbers on Corrientes, read between the addresses that are known.
let corrientes = -1, numbers = [];
function numberAt(m) {
  let i = 1;
  while (i < numbers.length - 1 && numbers[i][0] < m) i++;
  const [a, b] = [numbers[i - 1], numbers[i]];
  return a[1] + ((m - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
}
$('s-line').addEventListener('click', (e) => {
  const r = $('s-track').getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), m = (1 - k) * streets.avenue, p = streets.pointAt(m);
  if (tour) endTour();
  closeSpot(); curtain(() => { put(p.x, p.z); if (!state.level) state.level = 2; });
});

// --- light and camera ---------------------------------------------------------------
function light() {
  const k = state.nightK, mix = (a, b) => a.clone().lerp(b, k);
  sun.color.copy(mix(DAY.sun, NIGHT.sun)); sun.intensity = lerp(DAY.sunK, NIGHT.sunK, k);
  sky.color.copy(mix(DAY.up, NIGHT.up)); sky.groundColor.copy(mix(DAY.down, NIGHT.down)); sky.intensity = lerp(DAY.skyK, NIGHT.skyK, k);
  cityNight(k);
}
const dir = new Vector3(), at = new Vector3(), shadowAt = { x: 1e9, z: 0, turn: 0, level: -1 };
let shift = 0;
function placeCamera() {
  const { yaw, pitch, zoom, w, h } = state, info = $('info'), low = $('strip').getBoundingClientRect().top;
  // The middle of the free part of the screen, above the strip and the card.
  const top = w < 700 ? 120 : 60, bottom = info.hidden ? low : info.getBoundingClientRect().top, want = h / 2 - (top + bottom) / 2;
  shift = calm.matches ? want : lerp(shift, want, 0.12);
  dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  at.set(state.x, 0.6, state.z);
  Object.assign(camera, { left: -w / 2 / zoom, right: w / 2 / zoom, top: (h / 2 - shift) / zoom, bottom: (-h / 2 - shift) / zoom });
  camera.position.copy(at).addScaledVector(dir, 1600);
  camera.lookAt(at); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  view.uCam.value.set(Math.sin(yaw), Math.cos(yaw));
}
function placeSun() {
  const on = state.level > 0;
  if (sun.castShadow !== on) sun.castShadow = on;
  if (!on) return;
  const r = Math.min(75, (Math.hypot(state.w, state.h) / 2 / zoomFor(Math.max(1, state.level))) * 1.25 + 8), turning = Math.abs(state.yaw - shadowAt.turn) > 0.02, moved = Math.hypot(state.x - shadowAt.x, state.z - shadowAt.z);
  if (moved < r * 0.06 && !turning && shadowAt.level === state.level && !shadowAt.dirty) return;
  Object.assign(shadowAt, { x: state.x, z: state.z, turn: state.yaw, level: state.level, dirty: false });
  const step = (r * 2) / 2048 * 8, x = Math.round(state.x / step) * step, z = Math.round(state.z / step) * step;
  sun.position.set(x - 34, 60, z + 26); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld();
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 190 }); sun.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true;
}
function setLevel(l) {
  state.level = Math.max(0, Math.min(3, l));
  state.area = false;
  if (!state.level) { state.follow = false; Object.assign(state.goal, { x: (box.x0 + box.x1) / 2, z: (box.z0 + box.z1) / 2 }); } else if (l === 1) state.follow = true;
}
async function curtain(work) {
  if (state.busy) return;
  state.busy = true; $('fade').classList.remove('off'); $('loading').textContent = '';
  await new Promise((r) => { setTimeout(r, calm.matches ? 0 : 320); });
  work();
  Object.assign(state, state.goal, { yaw: facing() });
  state.zoom = zoomFor(state.level);
  city.build(state.x, state.z, 90, 99);
  shadowAt.dirty = true;
  $('fade').classList.add('off'); state.busy = false;
}

// --- words ------------------------------------------------------------------------
const nameOf = (s) => (s.kind === 'sight' ? t.names[s.id] : s.kind === 'guide' ? t.guide.title : s.kind === 'here' ? t.near.you : s.name);
function write() {
  const u = t.ui;
  document.documentElement.lang = t.code; document.title = u.title;
  $('title').textContent = u.title; $('subtitle').textContent = u.subtitle;
  for (const k of ['plan', 'places', 'more']) $(`b-${k}`).textContent = u[k];
  for (const k of ['left', 'right', 'in', 'out', 'tilt', 'me']) { const b = $(`c-${k}`); b.innerHTML = icon(k); b.title = u[k]; b.setAttribute('aria-label', u[k]); }
  const n = state.night ? 'day' : 'night'; $('c-night').innerHTML = icon(n); $('c-night').title = u[n]; $('c-night').setAttribute('aria-label', u[n]);
  const s = audio.muted() ? 'soundOn' : 'soundOff'; $('c-sound').innerHTML = icon(s); $('c-sound').title = u[s]; $('c-sound').setAttribute('aria-label', u[s]);
  $('b-person').innerHTML = icon('person'); $('b-person').title = u.character; $('b-person').setAttribute('aria-label', u.character);
  $('b-near').innerHTML = icon('near'); $('b-near').title = t.near.button; $('b-near').setAttribute('aria-label', t.near.button);
  $('b-lang').textContent = t.code.toUpperCase(); $('b-lang').title = u.language; $('b-lang').setAttribute('aria-label', `${u.language}: ${t.label}`);
  $('b-whats').innerHTML = icon('chat'); $('b-whats').title = u.whatsapp; $('b-whats').setAttribute('aria-label', u.whatsapp); $('b-whats').href = `${WHATSAPP}?text=${encodeURIComponent(u.whatsHello)}`;
  canvas.setAttribute('aria-label', u.mapLabel); $('p-close').innerHTML = icon('close'); $('p-close').setAttribute('aria-label', u.close);
  $('s-stop').textContent = u.stop;
  const back = game.plan.start === 'chacarita';
  for (const s of spots) {
    if (s.kind === 'km') { const p = streets.pointAt(back ? streets.avenue - s.n * 1000 : s.n * 1000); s.x = p.x; s.z = p.z; s.pin.firstChild.textContent = kilometres(s.n); } else { s.pin.firstChild.textContent = nameOf(s); s.pin.setAttribute('aria-label', nameOf(s)); }
    s.pin._w = 0;
  }
  heard = ''; writeStrip(); showSpot();
}
game.setLang = async (code) => { await load(code); store.set('lang', code); write(); };

// --- input ------------------------------------------------------------------------
const keys = new Set(), touches = new Map();
let drag = null, pinch = 0;
function ground(x, y) { // where the pointer meets the street
  const o = new Vector3((x / state.w) * 2 - 1, 1 - (y / state.h) * 2, -1).unproject(camera), k = -(o.y - 0) / dir.y;
  return { x: o.x + dir.x * k, z: o.z + dir.z * k };
}
function pan(dx, dy) {
  const k = 1 / state.zoom, a = -dx * k, b = (-dy * k) / Math.sin(state.pitch), g = state.goal;
  state.follow = false;
  g.x = Math.max(box.x0, Math.min(box.x1, state.x + Math.cos(state.yaw) * a + Math.sin(state.yaw) * b));
  g.z = Math.max(box.z0, Math.min(box.z1, state.z - Math.sin(state.yaw) * a + Math.cos(state.yaw) * b));
  Object.assign(state, { x: g.x, z: g.z });
}
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 1) drag = { x: e.clientX, y: e.clientY, far: 0 };
  if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag.far = 99; }
});
canvas.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) {
    const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d > pinch * 1.35) { setLevel(state.level + 1); pinch = d; } else if (d < pinch / 1.35) { setLevel(state.level - 1); pinch = d; }
    return;
  }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.far += Math.abs(dx) + Math.abs(dy);
  if (drag.far > 8) { canvas.classList.add('drag'); pan(dx, dy); }
  drag.x = e.clientX; drag.y = e.clientY;
});
function release(e) {
  const had = touches.delete(e.pointerId);
  canvas.classList.remove('drag');
  if (had && e.type === 'pointerup' && drag && drag.far <= 8 && !touches.size) tap(e.clientX, e.clientY);
  if (touches.size === 1) { const [p] = touches.values(); drag = { x: p[0], y: p[1], far: 99 }; }
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
const goal = new Mesh(flat, new MeshBasicMaterial({ color: '#ffd45a', transparent: true, opacity: 0.8, depthWrite: false, map: disc }));
goal.visible = false; scene.add(goal);
function tap(x, y) {
  if (state.busy) return;
  closeSpot();
  if (tour) endTour();
  const g = ground(x, y);
  for (const p of game.pizzerias) { const [px, py] = project(p.x, 1.1, p.z); if (Math.hypot(px - x, py - y) < Math.max(20, state.zoom * 1.2)) return visit(p); }
  if (!inMap(g)) return;
  const q = streets.nearest(g.x, g.z, true);
  if (!q || q.d > 14) return;
  const to = streets.open(g.x, g.z) ? g : { x: q.x, z: q.z };
  if (state.level === 0) { curtain(() => { put(to.x, to.z); state.level = 2; }); return; }
  if (walkTo(to)) { goal.position.set(to.x, height(to.x, to.z) + 0.03, to.z); goal.visible = true; }
}
const inMap = (g) => g.x > box.x0 && g.x < box.x1 && g.z > box.z0 && g.z < box.z1;
let wheelAt = 0;
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (e.timeStamp - wheelAt < 180 || Math.abs(e.deltaY) < 4) return; wheelAt = e.timeStamp; setLevel(state.level + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
const night = () => { state.night = !state.night; store.set('night', state.night ? '1' : '0'); paintSky(); write(); };
const home = () => { state.follow = true; if (!state.level) state.level = 2; };
addEventListener('keydown', (e) => {
  if ($('panel').open || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k.startsWith('arrow')) { e.preventDefault(); if (!keys.has(k)) { keys.add(k); hero.path = []; hero.then = null; closeSpot(); if (tour) endTour(); if (!state.level) state.level = 2; } return; }
  const go = { q: () => { state.turn--; }, e: () => { state.turn++; }, '+': () => setLevel(state.level + 1), '=': () => setLevel(state.level + 1), '-': () => setLevel(state.level - 1), t: () => { state.tilt = 1 - state.tilt; }, n: night, escape: closeSpot }[k];
  if (go) { e.preventDefault(); go(); }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
$('c-left').onclick = () => { state.turn--; };
$('c-right').onclick = () => { state.turn++; };
$('c-in').onclick = () => setLevel(state.level + 1);
$('c-out').onclick = () => setLevel(state.level - 1);
$('c-tilt').onclick = () => { state.tilt = 1 - state.tilt; };
$('c-night').onclick = night;
$('c-sound').onclick = () => { audio.mute(!audio.muted()); write(); };
$('b-person').onclick = () => { closeSpot(); showCreator(game); };
$('b-lang').onclick = () => { closeSpot(); showLanguages(game); };
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => audio.wake(), { capture: true }); // browsers allow sound only after a touch
$('c-me').onclick = home;
$('b-plan').onclick = () => { closeSpot(); showPlan(game); };
$('b-places').onclick = () => { closeSpot(); showPlaces(game); };
$('b-near').onclick = () => { closeSpot(); showNear(game); };
$('b-more').onclick = () => { closeSpot(); showMore(game); };
$('s-stop').onclick = () => { hero.path = []; hero.then = null; endTour(); };
new ResizeObserver(() => document.documentElement.style.setProperty('--strip', `${$('strip').offsetHeight}px`)).observe($('strip'));
addEventListener('resize', () => { resize(); shadowAt.dirty = true; for (const s of spots) s.pin._w = 0; });
addEventListener('hashchange', () => { if (readLink()) game.setPlan({}); });

// --- loop -------------------------------------------------------------------------
let last = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const time = ms / 1000, dt = Math.min(0.05, time - last);
  last = time;
  const k = calm.matches ? 1 : 1 - Math.exp(-dt * 7);
  state.yaw = lerp(state.yaw, facing(), k);
  state.pitch = lerp(state.pitch, TILTS[state.level ? state.tilt : 1], k);
  state.zoom = lerp(state.zoom, zoomFor(state.level), k);
  moveHero(dt, time);
  if (!hero.path.length) goal.visible = false;
  for (const c of ['x', 'z']) state[c] = lerp(state[c], state.goal[c], k);
  if (state.nightK !== +state.night) { state.nightK = Math.abs(state.nightK - state.night) < 0.01 ? +state.night : lerp(state.nightK, +state.night, k); light(); }
  placeCamera();
  const reach = Math.hypot(state.w, state.h) / 2 / state.zoom / Math.sin(state.pitch);
  if (city.build(state.x, state.z, reach + 25, state.level ? 2 : 5)) shadowAt.dirty = true;
  view.uCut.value = lerp(view.uCut.value, state.level ? 1 : 0, k);
  moveOthers(calm.matches ? 0 : dt, time);
  hero.mesh.visible = state.level > 0;
  if (ribbon) { ribbon.visible = state.level > 0; wide.visible = !state.level; }
  if (ground0) ground0.visible = !state.level;
  document.body.classList.toggle('whole', !state.level);
  placeSun(); movePins(); writeStrip();
  renderer.render(scene, camera);
}

async function start() {
  await load(pickLanguage(store.get('lang')));
  $('loading').textContent = t.ui.loading;
  if (!renderer) { $('fail').textContent = t.ui.noWebgl; $('fail').hidden = false; $('fade').classList.add('off'); return; }
  [map] = await Promise.all([fetch('data/map.json').then((r) => r.json()), document.fonts.load('700 40px Alegreya')]);
  streets = new Streets(map);
  const xs = map.region[0].filter((_, i) => !(i % 2)), zs = map.region[0].filter((_, i) => i % 2);
  box = { x0: Math.min(...xs) / 10, x1: Math.max(...xs) / 10, z0: Math.min(...zs) / 10, z1: Math.max(...zs) / 10 };
  corrientes = streets.names.indexOf('Avenida Corrientes');
  // How far every corner is from the avenue on foot.
  streets.nodes.forEach((n) => { n.avenue = Infinity; });
  const line = [];
  streets.way(map.ends.bajo, map.ends.chacarita).forEach(({ e }) => { for (const n of [e.a, e.b]) if (!line.includes(n)) line.push(n); });
  const queue = [...line]; for (const n of line) streets.nodes[n].avenue = 0;
  while (queue.length) { const u = queue.shift(); for (const [w, e] of streets.nodes[u].out) { const d = streets.nodes[u].avenue + e.long; if (d < streets.nodes[w].avenue - 0.01) { streets.nodes[w].avenue = d; queue.push(w); } } }
  const spot = (s, node, x, z) => { const q = streets.avenueAt(x, z); return Object.assign(s, { x, z, along: q.at, bajo: node === undefined ? q.at : streets.between(map.ends.bajo, node), chacarita: node === undefined ? streets.avenue - q.at : streets.between(map.ends.chacarita, node) }); };
  game.pizzerias = map.pizzerias.map((p, i) => spot({ ...p, i, kind: 'shop', top: 2.5, off: streets.nodes[p.node].avenue }, p.node, p.at[0] / 10, p.at[1] / 10));
  numbers = [[0, 200], ...game.pizzerias.filter((p) => p.off < 1 && p.address.startsWith('Av. Corrientes')).map((p) => [p.bajo, +p.address.split(' ').at(-1)]).sort((a, b) => a[0] - b[0])];
  spots.push(...game.pizzerias,
    ...map.landmarks.map((l) => spot({ id: l.id, name: l.name, kind: 'sight', top: l.id === 'obelisco' ? 11.8 : 3 }, undefined, l.at[0] / 10, l.at[1] / 10)),
    ...map.stations.map((s) => spot({ id: `b-${s.name}`, name: s.name, kind: 'subway', top: 0.6 }, s.node, s.at[0] / 10, s.at[1] / 10)),
    ...Array.from({ length: Math.floor(streets.avenue / 1000) }, (_, i) => ({ id: `km${i}`, kind: 'km', n: i + 1, top: 0.2, x: 0, z: 0 })));
  Object.assign(game.plan, kept('plan', { stops: game.pizzerias.filter((p) => p.off <= 45).map((p) => p.id) }));
  readLink();
  resize();
  city = new City(map, streets);
  scene.add(city.group);
  hero.mesh = stand(game.look, true); scene.add(hero.mesh);
  const rand = rng(Date.now() & 0xffff);
  for (let i = 0; i < 12; i++) { const mesh = stand({ ...randomLook(rand, { being: false }), robe: ['tee', 'coat', 'overalls', 'dress', 'kurta'][i % 5], neck: 'none' }); crowd.push({ mesh, walk: true, side: i % 2 ? 1 : -1, speed: 0.9 + rand() * 0.6, phase: rand() * 6 }); scene.add(mesh); }
  for (let i = 0; i < 14; i++) { const mesh = vehicle(i); cars.push({ mesh, speed: i % 3 ? 4.6 + rand() * 1.5 : 3.4 }); scene.add(mesh); }
  const a = byId('guerrin'), q = doorOf(a);
  // Start next to the Obelisco end of the pizza district, on the avenue itself.
  put(q.x + 9, q.z - 0.2);
  const first = streets.nearest(hero.x, hero.z, true); put(first.x, first.z);
  // Fede waits on the pavement, a few steps from there.
  const near = streets.nearest(hero.x - 2.2, hero.z, true), [ax, az] = near.e.line[near.k], [bx, bz] = near.e.line[near.k + 1], l = Math.hypot(bx - ax, bz - az), side = (bx > ax ? 1 : -1) * (near.e.half - 0.55);
  fede = Object.assign(spot({ id: 'fede', kind: 'guide', top: 1.35 }, undefined, near.x + ((bz - az) / l) * side, near.z - ((bx - ax) / l) * side), { mesh: stand(GUIDE) });
  fede.mesh.position.set(fede.x, KERB, fede.z); fede.mesh.scale.setScalar(0.95); scene.add(fede.mesh); spots.push(fede);
  buildPins(); buildStrip(); light();
  Object.assign(state, { x: hero.x, z: hero.z, zoom: zoomFor(state.level) });
  drawRoute(); write();
  city.build(state.x, state.z, 90, 99);
  requestAnimationFrame(frame);
  $('fade').classList.add('off');
  if (!store.get('met')) showWelcome(game);
}
Object.assign(game, { state, hero, streets: () => streets, city: () => city, renderer }); // handy from the console and for tests
window.muzza = game;
self.muzzaNative?.onBack(() => { if ($('panel').open) { $('panel').close(); return true; } if (state.spot) { closeSpot(); return true; } if (tour) { hero.path = []; hero.then = null; endTour(); return true; } return false; });
start();
