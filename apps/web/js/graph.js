// The street network: distances on foot, routes and where one can stand.
// Lengths are in metres; positions are in map units.
export class Streets {
  constructor(map) {
    this.unit = map.unit;
    this.names = map.streets;
    this.nodes = [];
    for (let i = 0; i < map.nodes.length; i += 2) this.nodes.push({ x: map.nodes[i] / 10, z: map.nodes[i + 1] / 10, out: [] });
    this.cells = new Map();
    this.edges = map.edges.map(([a, b, street, half, long, mid], i) => {
      const A = this.nodes[a], B = this.nodes[b], line = [[A.x, A.z]];
      for (let k = 0; k < mid.length; k += 2) line.push([mid[k] / 10, mid[k + 1] / 10]);
      line.push([B.x, B.z]);
      const e = { i, a, b, street, half: half / 10 / map.unit, long: long / 10, line };
      A.out.push([b, e]); B.out.push([a, e]);
      line.slice(1).forEach((q, k) => {
        const p = line[k], s = { e, k, p, q };
        for (let x = Math.floor((Math.min(p[0], q[0]) - 3) / 10); x <= Math.floor((Math.max(p[0], q[0]) + 3) / 10); x++) for (let z = Math.floor((Math.min(p[1], q[1]) - 3) / 10); z <= Math.floor((Math.max(p[1], q[1]) + 3) / 10); z++) {
          const key = `${x},${z}`;
          if (!this.cells.has(key)) this.cells.set(key, []);
          this.cells.get(key).push(s);
        }
      });
      return e;
    });
    this.axis = [];
    let run = 0;
    for (let i = 0; i < map.axis.length; i += 2) {
      const x = map.axis[i] / 10, z = map.axis[i + 1] / 10, last = this.axis.at(-1);
      if (last) run += Math.hypot(x - last[0], z - last[1]);
      this.axis.push([x, z, run]);
    }
    this.trees = new Map(); // shortest ways already worked out, by starting node
    this.avenue = this.tree(map.ends.bajo).dist[map.ends.chacarita]; // the length of Corrientes, end to end
    this.stretch = this.avenue / run;
  }

  static closest(x, z, p, q) {
    const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1)));
    return [p[0] + dx * t, p[1] + dz * t, t];
  }

  /** The nearest street: { e, x, z, d (units), along (metres from the start of e) }. */
  nearest(x, z, all = false) {
    let best = null;
    const look = (s) => { const [px, pz, t] = Streets.closest(x, z, s.p, s.q), d = Math.hypot(px - x, pz - z); if (!best || d < best.d) best = { e: s.e, k: s.k, t, x: px, z: pz, d }; };
    (this.cells.get(`${Math.floor(x / 10)},${Math.floor(z / 10)}`) || []).forEach(look);
    if (!best && all) for (const e of this.edges) e.line.slice(1).forEach((q, k) => look({ e, k, p: e.line[k], q }));
    if (!best) return null;
    let run = 0, along = 0;
    best.e.line.slice(1).forEach((q, k) => { const l = Math.hypot(q[0] - best.e.line[k][0], q[1] - best.e.line[k][1]); if (k < best.k) along += l; if (k === best.k) along += l * best.t; run += l; });
    best.along = (along / (run || 1)) * best.e.long;
    return best;
  }

  /** On a street or its pavement, clear of the buildings. */
  open(x, z) {
    for (const s of this.cells.get(`${Math.floor(x / 10)},${Math.floor(z / 10)}`) || []) { const [px, pz] = Streets.closest(x, z, s.p, s.q); if (Math.hypot(px - x, pz - z) < s.e.half - 0.24) return true; }
    return false;
  }

  /** Whether a point is on the roadway, which is lower than the pavement. */
  road(x, z) {
    for (const s of this.cells.get(`${Math.floor(x / 10)},${Math.floor(z / 10)}`) || []) { const [px, pz] = Streets.closest(x, z, s.p, s.q); if (Math.hypot(px - x, pz - z) < s.e.half - 0.53) return true; }
    return false;
  }

  /** Metres along Corrientes from the Bajo, and metres away from the avenue. */
  avenueAt(x, z) {
    let best = [1e9, 0];
    for (let i = 1; i < this.axis.length; i++) {
      const p = this.axis[i - 1], q = this.axis[i], [px, pz, t] = Streets.closest(x, z, p, q), d = Math.hypot(px - x, pz - z);
      if (d < best[0]) best = [d, p[2] + (q[2] - p[2]) * t, px, pz];
    }
    return { off: best[0] * this.unit, at: best[1] * this.stretch, x: best[2], z: best[3] };
  }
  /** The point of the avenue at so many metres from the Bajo. */
  pointAt(m) {
    const r = m / this.stretch;
    let i = 1;
    while (i < this.axis.length - 1 && this.axis[i][2] < r) i++;
    const p = this.axis[i - 1], q = this.axis[i], t = (r - p[2]) / (q[2] - p[2] || 1);
    return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, dx: q[0] - p[0], dz: q[1] - p[1] };
  }

  /** Shortest ways from a node to all the others. */
  tree(start) {
    if (this.trees.has(start)) return this.trees.get(start);
    const dist = new Array(this.nodes.length).fill(Infinity), prev = [], heap = [[0, start]];
    dist[start] = 0;
    while (heap.length) {
      const [d, u] = heap[0], last = heap.pop();
      if (heap.length) { // sift down
        let i = 0;
        for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; }
        heap[i] = last;
      }
      if (d > dist[u]) continue;
      for (const [v, e] of this.nodes[u].out) {
        const n = d + e.long;
        if (n >= dist[v]) continue;
        dist[v] = n; prev[v] = [u, e];
        let i = heap.push([n, v]) - 1;
        while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
      }
    }
    const t = { dist, prev };
    this.trees.set(start, t);
    return t;
  }
  between(a, b) { return this.tree(a).dist[b]; }

  /** The streets from one node to another, as [{ e, back }]. */
  way(a, b) {
    const { prev } = this.tree(a), out = [];
    for (let n = b; n !== a;) { if (!prev[n]) return null; const [u, e] = prev[n]; out.push({ e, back: e.b !== n }); n = u; }
    return out.reverse();
  }

  /** A line along a way; side > 0 keeps to the right-hand kerb. */
  trace(way, side = 0) {
    const pts = [];
    for (const { e, back } of way) for (const p of back ? [...e.line].reverse() : e.line) {
      const l = pts.at(-1);
      if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.05) pts.push([p[0], p[1], e.half]); else l[2] = Math.max(l[2], e.half);
    }
    if (!side) return pts;
    return pts.map((p, i) => {
      const a = pts[i - 1] || p, b = pts[i + 1] || p, u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1;
      let x = -(u[1] / lu + v[1] / lv), z = u[0] / lu + v[0] / lv;
      const l = Math.hypot(x, z) || 1, w = (p[2] - 0.68) * side;
      return [p[0] + (x / l) * w, p[1] + (z / l) * w, p[2]];
    });
  }

  /** From any point to a node, or to another point: { pts, long }. */
  path(x, z, goal) {
    const from = this.nearest(x, z, true), to = goal.node === undefined ? this.nearest(goal.x, goal.z, true) : null;
    if (!from) return null;
    const starts = [[from.e.a, from.along], [from.e.b, from.e.long - from.along]], goals = to ? [[to.e.a, to.along], [to.e.b, to.e.long - to.along]] : [[goal.node, 0]];
    if (to && to.e === from.e) return { pts: [[goal.x, goal.z]], long: Math.abs(to.along - from.along) };
    let best = null;
    for (const [a, da] of starts) for (const [b, db] of goals) { const d = da + db + this.between(a, b); if (!best || d < best.long) best = { a, b, long: d }; }
    const pts = this.trace(this.way(best.a, best.b) || [], 1);
    if (to) pts.push([goal.x, goal.z]);
    return { pts, long: best.long };
  }

  /** The best order to visit some nodes between two ends (or with a free end), and its length. */
  tour(start, stops, end) {
    const d = (a, b) => this.between(a, b), order = [...stops].sort((a, b) => d(start, a) - d(start, b));
    const cost = (o) => { let s = 0, p = start; for (const n of o) { s += d(p, n); p = n; } return s + (end === null ? 0 : d(p, end)); };
    let best = cost(order);
    for (let better = true; better;) {
      better = false;
      for (let i = 0; i < order.length; i++) for (let j = 0; j < order.length; j++) {
        if (i === j) continue;
        const moved = [...order]; moved.splice(j, 0, ...moved.splice(i, 1));
        const turned = i < j ? [...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)] : null;
        for (const o of [moved, turned]) if (o) { const c = cost(o); if (c < best - 0.01) { best = c; order.splice(0, order.length, ...o); better = true; } }
      }
    }
    return { order, long: best };
  }
}
