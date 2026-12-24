// A small stage for portraits and for the character preview.
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from '../vendor/three.min.js';
import { animate, person } from './people.js';

let gl, scene, camera;
function stage() {
  if (gl) return;
  gl = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  scene = new Scene();
  camera = new PerspectiveCamera(22, 1, 0.1, 20);
  const key = new DirectionalLight(new Color('#fff0d6'), 2.6);
  key.position.set(1.6, 2.4, 2.6);
  scene.add(key, new HemisphereLight(new Color('#dfe6ff'), new Color('#9a7768'), 1.7));
}

function draw(target, figure, near) {
  const w = target.width, h = target.height, g = target.getContext('2d');
  gl.setPixelRatio(1);
  gl.setSize(w, h, false);
  camera.aspect = w / h;
  if (near) { camera.position.set(0, 1.08, 1.95); camera.lookAt(0, 1.0, 0); } else { camera.position.set(0, 1.15, 4.6); camera.lookAt(0, 0.79, 0); }
  camera.updateProjectionMatrix();
  scene.add(figure);
  gl.render(scene, camera);
  scene.remove(figure);
  g.clearRect(0, 0, w, h);
  g.drawImage(gl.domElement, 0, 0);
}

/** A single picture: head and shoulders, or the full figure. */
export function portrait(target, cfg, full) {
  stage();
  const p = person({ mala: false, ...cfg, ...(!full && { holds: null }) });
  p.userData.body.scale.setScalar(1);
  animate(p, 'idle', 0);
  p.rotation.y = -0.3;
  draw(target, p, !full);
  p.traverse((o) => o.geometry?.dispose());
}

/** Full figure, turning slowly. Returns { set, turn, stop }. */
export function preview(target, cfg, still) {
  stage();
  let p = person({ mala: false, ...cfg }), angle = -0.3, on = true, spin = !still, last = 0;
  const loop = (ms) => {
    if (!on) return;
    const dt = Math.min(0.05, (ms - last) / 1000);
    last = ms;
    if (spin) angle += dt * 0.5;
    animate(p, 'idle', still ? 0 : ms / 1000);
    p.rotation.y = angle;
    draw(target, p, false);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return {
    set(next) { p.traverse((o) => o.geometry?.dispose()); p = person({ mala: false, ...next }); },
    turn(d) { spin = false; angle += d; },
    stop() { on = false; },
  };
}
