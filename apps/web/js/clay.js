import { BufferGeometry, Color, CylinderGeometry, Euler, Float32BufferAttribute, LatheGeometry, Matrix4, Quaternion, SphereGeometry, Vector2, Vector3 } from '../vendor/three.min.js';

// Collects primitives into one mesh with a colour per vertex.
export class Clay {
  constructor() { this.p = []; this.n = []; this.c = []; }

  add(geo, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, color = '#ffffff', shade = null }) {
    const g = geo.index ? geo.toNonIndexed() : geo, m = new Matrix4(), s = Array.isArray(size) ? size : [size, size, size];
    m.compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...s));
    g.computeBoundingBox();
    const low = g.boundingBox.min.y, tall = g.boundingBox.max.y - low || 1, src = g.attributes.position.array.slice(), base = new Color(color), k = new Color();
    g.applyMatrix4(m);
    const pos = g.attributes.position.array, nor = g.attributes.normal.array;
    for (let i = 0; i < pos.length; i += 3) {
      const v = (src[i + 1] - low) / tall, a = Math.atan2(src[i], src[i + 2]);
      k.copy(base).multiplyScalar(shade ? shade(v, a) : 0.84 + v * 0.2);
      this.p.push(pos[i], pos[i + 1], pos[i + 2]);
      this.n.push(nor[i], nor[i + 1], nor[i + 2]);
      this.c.push(k.r, k.g, k.b);
    }
    g.dispose();
    return this;
  }

  ball(at, size, color, more) { return this.add(new SphereGeometry(1, 16, 12), { at, size, color, ...more }); }
  turned(profile, color, more = {}) { return this.add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 28, more.open || 0, Math.PI * 2 - (more.open || 0) * 2), { color, ...more }); }
  limb(a, b, r0, r1, color, more) {
    const A = new Vector3(...a), B = new Vector3(...b), d = B.clone().sub(A), l = d.length();
    const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
    return this.add(new CylinderGeometry(r1, r0, l, 12), { at: A.add(B).multiplyScalar(0.5).toArray(), turn: [e.x, e.y, e.z], color, ...more });
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    return g;
  }
}
