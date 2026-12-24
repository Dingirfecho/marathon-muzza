// Where the person is, and which pizzerias are a short walk away. The position never leaves the browser.
export const WALK = 1000; // metres

// In the phone app this comes from the phone, not from the web view (apps/app/src/native.js).
const native = self.muzzaNative;

// The same projection as scripts/build_map.py
const UNIT = 6, LON0 = -58.41, LAT0 = -34.6, KY = 111320, KX = KY * Math.cos((LAT0 * Math.PI) / 180);
export const toMap = (lat, lon) => ({ x: ((lon - LON0) * KX) / UNIT, z: ((LAT0 - lat) * KY) / UNIT });
export const toWorld = (x, z) => ({ lat: LAT0 - (z * UNIT) / KY, lon: LON0 + (x * UNIT) / KX });

export const placeOf = (c) => ({ ...toMap(c.latitude, c.longitude), margin: c.accuracy });
/** Asks for the position. Fails with 'denied' or 'failed'. */
export const locate = (fresh) => (native ? native.locate(fresh).then(placeOf) : new Promise((ok, no) => {
  if (!navigator.geolocation) { no(new Error('failed')); return; }
  navigator.geolocation.getCurrentPosition(({ coords }) => ok(placeOf(coords)), (e) => no(new Error(e.code === 1 ? 'denied' : 'failed')), { enableHighAccuracy: true, timeout: 20000, maximumAge: fresh ? 0 : 30000 });
}));
/** Newer Android phones give the exact position only through a button of their own; null where there is none. */
export const locationButton = () => native?.locationButton() ?? null;

/** Metres on foot from a point to every corner. Away from the known streets, the way to them is a guess. */
export function around(streets, { x, z }) {
  const from = streets.nearest(x, z, true), away = from.d * UNIT, extra = away > 20 ? away * 1.3 : 0, a = streets.tree(from.e.a).dist, b = streets.tree(from.e.b).dist;
  return { from, away, to: (n) => extra + Math.min(from.along + a[n], from.e.long - from.along + b[n]) };
}

/** The parts of the streets that can be reached within the walk, as [x1, z1, x2, z2]. */
export function reach(streets, { from, to }) {
  const out = [];
  for (const e of streets.edges) {
    const a = e === from.e ? WALK : WALK - to(e.a), b = e === from.e ? WALK : WALK - to(e.b), total = e.line.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - e.line[i][0], q[1] - e.line[i][1]), 0) || 1;
    if (a <= 0 && b <= 0) continue;
    let run = 0; // walked from the start of the street, in metres
    e.line.slice(1).forEach((q, i) => {
      const p = e.line[i], l = (Math.hypot(q[0] - p[0], q[1] - p[1]) / total) * e.long, cut = (k0, k1) => { if (k1 > k0) out.push([p[0] + (q[0] - p[0]) * k0, p[1] + (q[1] - p[1]) * k0, p[0] + (q[0] - p[0]) * k1, p[1] + (q[1] - p[1]) * k1]); }, in01 = (k) => Math.max(0, Math.min(1, k));
      const head = in01((a - run) / (l || 1)), tail = in01((e.long - b - run) / (l || 1));
      if (head >= tail) cut(0, 1); else { cut(0, head); cut(tail, 1); }
      run += l;
    });
  }
  return out;
}
