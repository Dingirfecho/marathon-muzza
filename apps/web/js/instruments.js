// The instruments of the orchestra, made from sine waves. It also runs as a worker,
// so that preparing the sounds never slows the walk down.
export const RATE = 32000, TAU = Math.PI * 2;
export const noise = () => Math.random() * 2 - 1;

/** Fills a buffer and evens out its loudness. */
function sample(seconds, make) {
  const n = Math.floor(seconds * RATE), x = new Float32Array(n);
  make(x, n);
  let peak = 1e-6;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const tail = RATE * 0.04;
  for (let i = 0; i < n; i++) x[i] = (x[i] / peak) * 0.9 * Math.min(1, (n - i) / tail);
  return x;
}
/** Adds up harmonics: amp(h) is the loudness of each one, bend(t) a small change of pitch. */
function tones(x, f, amp, env, bend = () => 1, phase = 0) {
  const top = Math.min(24, Math.floor((RATE * 0.42) / f));
  for (let h = 1; h <= top; h++) {
    const a = amp(h);
    if (a < 0.002) continue;
    let p = phase * h * 0.37;
    for (let i = 0; i < x.length; i++) { const t = i / RATE; p += (f * h * bend(t)) / RATE; x[i] += Math.sin(TAU * p) * a * env(t, h); }
  }
}

// Each one makes a sample at a given pitch; samples are made every half octave and stretched in between.
const MAKE = {
  // Two reeds an octave apart, with the hollow odd harmonics and the push of the bellows.
  bandoneon: (f) => sample(3.2, (x) => {
    const push = (t) => Math.min(1, t / 0.022) * (0.82 + 0.18 * Math.exp(-t * 7)) * (1 + 0.03 * Math.sin(t * 31));
    const body = (h) => 1 / (1 + ((h * f - 900) / 1500) ** 2);
    tones(x, f, (h) => ((h % 2 ? 1 : 0.55) / h ** 0.85) * body(h), push);
    tones(x, f * 2.003, (h) => (0.42 / h ** 1.1) * body(h * 2), push, undefined, 0.4);
    for (let i = 0, l = 0; i < RATE * 0.03; i++) { l += (noise() - l) * 0.3; x[i] += l * 0.25 * (1 - i / (RATE * 0.03)); }
  }),
  violin: (f) => sample(3.4, (x) => {
    const bend = (t) => 1 + 0.0055 * Math.sin(t * 36) * Math.min(1, Math.max(0, t - 0.12) * 4) - 0.012 * Math.exp(-t * 26);
    const body = (q) => 0.35 + Math.exp(-(((q - 520) / 260) ** 2)) + 0.8 * Math.exp(-(((q - 1250) / 420) ** 2)) + 0.5 * Math.exp(-(((q - 2900) / 700) ** 2));
    tones(x, f, (h) => body(h * f) / h, (t) => Math.min(1, t / 0.07), bend);
    let l = 0; for (let i = 0; i < x.length; i++) { const w = noise(); l += (w - l) * 0.5; x[i] += (w - l) * 0.02 * Math.min(1, i / RATE / 0.05); }
  }),
  piano: (f) => sample(2.4, (x) => {
    for (const d of [0.9994, 1.0007]) tones(x, f * d, (h) => Math.abs(Math.sin(h * 0.39)) / h ** 1.05, (t, h) => Math.min(1, t * 500) * (0.75 * Math.exp(-t * (1.6 + h * 0.75)) + 0.25 * Math.exp(-t * (0.7 + h * 0.22))), undefined, d);
    for (let i = 0, l = 0; i < RATE * 0.02; i++) { l += (noise() - l) * 0.2; x[i] += l * 0.5 * (1 - i / (RATE * 0.02)); }
  }),
  bass: (f) => sample(1.7, (x) => {
    tones(x, f, (h) => 1 / h ** 1.35, (t, h) => Math.min(1, t * 160) * Math.exp(-t * (1.7 + h * 0.85)), (t) => 1 + 0.012 * Math.exp(-t * 40));
    for (let i = 0, l = 0; i < RATE * 0.03; i++) { l += (noise() - l) * 0.12; x[i] += l * 0.9 * (1 - i / (RATE * 0.03)); }
  }),
  // the scrape behind the bridge of a violin, and a knock on the wood
  chicharra: () => sample(0.16, (x, n) => { let l = 0; for (let i = 0; i < n; i++) { const t = i / RATE, w = noise(); l += (w - l) * 0.4; x[i] = (w - l) * (((t * 95) % 1) < 0.4 ? 1 : 0.2) * Math.exp(-t * 22); } }),
  knock: () => sample(0.2, (x, n) => { for (let i = 0; i < n; i++) { const t = i / RATE; x[i] = Math.sin(TAU * 190 * t) * Math.exp(-t * 34) + noise() * 0.4 * Math.exp(-t * 90); } }),
};
export const make = (name, base) => MAKE[name](440 * 2 ** ((base - 69) / 12));
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data: [id, name, base] }) => { const x = make(name, base); self.postMessage([id, x], [x.buffer]); };
