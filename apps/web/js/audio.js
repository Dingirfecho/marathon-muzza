// Tango, milonga and vals for the walk. The three tunes are original and every
// instrument (bandoneon, violin, piano, double bass) is synthesized here.
import { store } from './dom.js';
import { make, noise, RATE } from './instruments.js';

const LEVEL = { bandoneon: 0.2, violin: 0.15, piano: 0.2, bass: 0.42, chicharra: 0.05, knock: 0.12 }, PAN = { bandoneon: -0.22, violin: 0.32, piano: 0.12, bass: -0.05, chicharra: 0.4, knock: -0.35 };
const HELD = ['bandoneon', 'violin'];

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "F#4" as a key number, 69 being A4 */
const key = (n) => NOTE[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) + (Number(n.at(-1)) + 1) * 12;

/** "G4:1.5 A4:.5 -:1" becomes [beat, instrument, key, loudness, length] */
function line(inst, text, start = 0, loud = 1, shift = 0) {
  const out = [];
  let b = start;
  for (const w of text.replaceAll('|', ' ').trim().split(/\s+/)) { const [n, d] = w.split(':'); if (n !== '-') out.push([b, inst, key(n) + shift, loud * (b % 1 ? 0.9 : 1), +d]); b += +d; }
  return out;
}
const beats = (text) => text.replaceAll('|', ' ').trim().split(/\s+/).reduce((s, w) => s + +w.split(':')[1], 0);

// Chords as a bass note and three or four keys for the right hand.
const CHORDS = {
  Am: ['A2', 'E3', 'A3 C4 E4'], A7: ['A2', 'E3', 'G3 C#4 E4'], Dm: ['D3', 'A2', 'A3 D4 F4'], E7: ['E2', 'B2', 'G#3 B3 D4'], F: ['F2', 'C3', 'A3 C4 F4'], G7: ['G2', 'D3', 'G3 B3 F4'], C: ['C3', 'G2', 'G3 C4 E4'],
  D: ['D3', 'A2', 'F#3 A3 D4'], D7: ['D3', 'A2', 'F#3 A3 C4'], G: ['G2', 'D3', 'G3 B3 D4'], Bm: ['B2', 'F#2', 'F#3 B3 D4'], 'F#7': ['F#2', 'C#3', 'F#3 A#3 E4'], Em: ['E2', 'B2', 'G3 B3 E4'], B7: ['B2', 'F#2', 'F#3 A3 D#4'],
};
/** One chord per bar, played with the pattern of the dance. */
function band(chords, bar, pattern, start = 0) {
  return chords.trim().split(/\s+/).flatMap((name, i, all) => {
    const [low, fifth, high] = CHORDS[name], at = start + i * bar, keys = high.split(' ').map(key), next = CHORDS[all[(i + 1) % all.length]][0];
    return pattern(i, { low: key(low), fifth: key(fifth), keys, next: key(next) }).map(([b, ...n]) => [at + b, ...n]);
  });
}
const stab = (b, keys, loud, inst = 'piano', long = 0.4) => keys.map((k) => [b, inst, k, loud, long]);
// Tango: four marked beats, and every fourth bar the syncopated figure.
const marcato = (i, { low, fifth, keys, next }) => (i % 4 === 3
  ? [[0, 'bass', low, 0.9], [1.5, 'bass', fifth, 0.7], [2, 'bass', low, 0.85], ...stab(0, keys, 0.5), ...stab(0.5, keys, 0.75), ...stab(1.5, keys, 0.6), ...stab(2, keys, 0.6), [3, 'bass', next - 2, 0.6], [3.5, 'bass', next - 1, 0.7], [0.5, 'chicharra', null, 1], [1.5, 'chicharra', null, 0.7]]
  : [[0, 'bass', low, 1], [1, 'bass', fifth, 0.55], [2, 'bass', low, 0.85], [3, 'bass', fifth, 0.55], ...stab(0, keys, 0.65), ...stab(1, keys, 0.36), ...stab(2, keys, 0.58), ...stab(3, keys, 0.36)]);
const soft = (i, { low, fifth, keys }) => [[0, 'bass', low, 0.85], [2, 'bass', fifth, 0.6], ...stab(1, keys, 0.32), ...stab(2, keys, 0.3), ...stab(3, keys, 0.32), ...keys.flatMap((k) => [[0, 'bandoneon', k, 0.2, 3.8]])];
// Milonga: the 3-3-2 of the habanera.
const habanera = (i, { low, fifth, keys }) => [[0, 'bass', low, 0.95], [0.75, 'bass', fifth, 0.7], [1, 'bass', fifth, 0.6], [1.5, 'bass', low, 0.7], ...stab(0.25, keys, 0.22), ...stab(0.75, keys, 0.45), ...stab(1.5, keys, 0.35), [0.75, 'knock', null, 0.8], [1.5, 'knock', null, 0.5]];
// Vals: one low, two high.
const waltz = (i, { low, fifth, keys }) => [[0, 'bass', i % 2 ? fifth : low, 0.95], ...stab(1, keys, 0.36), ...stab(2, keys, 0.3)];

const TANGO_A = `E5:.5 D#5:.5 E5:.5 C5:.5 A4:1 -:.5 A4:.5 | C5:.5 B4:.5 C5:.5 D5:.5 E5:1.5 C5:.5 | D5:.5 C#5:.5 D5:.5 B4:.5 G#4:1 -:.5 G#4:.5 | B4:.5 A#4:.5 B4:.5 C5:.5 D5:2
  | F5:1.5 E5:.5 D5:.5 B4:.5 G#4:.5 B4:.5 | E5:1.5 D5:.5 C5:.5 B4:.5 D5:.5 G#4:.5 | A4:.5 C5:.5 E5:.5 A5:.5 G#5:.5 A5:.5 E5:1 | C5:1 A4:1 -:1 E4:.25 F4:.25 F#4:.25 G#4:.25
  | E5:.5 D#5:.5 E5:.5 C5:.5 A4:1 -:.5 A4:.5 | C#5:.5 E5:.5 G5:.5 A5:.5 G5:1.5 E5:.5 | F5:.5 E5:.5 F5:.5 D5:.5 A4:1 -:.5 A4:.5 | D5:.5 E5:.5 F5:.5 G5:.5 A5:2
  | C6:1.5 B5:.5 A5:.5 E5:.5 C5:.5 E5:.5 | D5:.5 F5:.5 E5:.5 D5:.5 C5:.5 B4:.5 G#4:.5 B4:.5 | A4:1 E5:1 C5:1 -:1 | G#4:1 A4:1 -:2`;
const TANGO_B = `A5:3 G5:.5 F5:.5 | F5:2 D5:1 E5:.5 F5:.5 | G5:3 F5:.5 E5:.5 | E5:2 C5:1 D5:.5 E5:.5 | F5:2 A5:1 F5:1 | E5:1.5 D5:.5 B4:1 G#4:1 | A4:1 B4:.5 C5:.5 E5:2 | G5:2 C#5:1 E5:1
  | F5:3 E5:.5 D5:.5 | B5:2 A5:1 G5:1 | G5:1.5 E5:.5 C5:2 | A5:2 F5:1 C5:1 | D5:1 F5:1 A5:1 F5:1 | G#5:1.5 F5:.5 E5:1 D5:1 | C5:1 B4:1 A4:2 | A4:3 -:1`;
const TANGO_LOW = `C5:4 | B4:4 | C5:4 | A4:2 G4:2 | A4:4 | G#4:4 | A4:4 | G4:2 A4:2 | A4:4 | B4:4 | C5:4 | C5:2 A4:2 | A4:4 | B4:4 | E4:4 | E4:3 -:1`;
const A_CHORDS = 'Am Am E7 E7 E7 E7 Am Am Am A7 Dm Dm Am E7 Am', B_CHORDS = 'F G7 C Am Dm E7 Am A7 Dm G7 C F Dm E7 Am Am';
const chan = (at) => [...stab(at, CHORDS.E7[2].split(' ').map(key), 0.9), [at, 'bass', key('E2'), 1], ...stab(at + 1, CHORDS.Am[2].split(' ').map(key), 0.75), [at + 1, 'bass', key('A2'), 0.9]]; // the two chords that end a tango

const MILONGA_A = `F#5:.25 A5:.25 F#5:.25 D5:.25 A4:.5 D5:.5 | F#5:.25 E5:.25 D5:.25 E5:.25 F#5:1 | G5:.25 F#5:.25 E5:.25 C#5:.25 A4:.5 C#5:.5 | E5:.25 D5:.25 C#5:.25 D5:.25 E5:1
  | A5:.25 G5:.25 F#5:.25 G5:.25 E5:.5 C#5:.5 | B4:.25 C#5:.25 D5:.25 E5:.25 G5:.5 E5:.5 | F#5:.25 E5:.25 D5:.25 C#5:.25 D5:.5 F#5:.5 | A5:1 -:1
  | F#5:.25 A5:.25 F#5:.25 D5:.25 A4:.5 D5:.5 | C5:.25 D5:.25 F#5:.25 A5:.25 C6:.75 A5:.25 | B5:.25 A5:.25 G5:.25 F#5:.25 G5:.5 D5:.5 | B4:.25 D5:.25 G5:.25 B5:.25 D6:1
  | A5:.25 F#5:.25 D5:.25 F#5:.25 A5:.5 F#5:.5 | G5:.25 E5:.25 C#5:.25 E5:.25 A4:.5 C#5:.5 | D5:.5 F#5:.25 E5:.25 D5:1 | D5:1 -:1`;
const MILONGA_B = `B4:.75 C#5:.25 D5:.5 F#5:.5 | E5:.75 C#5:.25 A#4:1 | C#5:.75 D5:.25 E5:.5 G5:.5 | F#5:.75 D5:.25 B4:1 | G5:.75 F#5:.25 E5:.5 B4:.5 | C#5:.25 E5:.25 G5:.25 A5:.25 G5:1 | F#5:.75 E5:.25 D5:.5 A4:.5 | D5:1.5 -:.5
  | B5:.75 A5:.25 G5:.5 D5:.5 | C#5:.25 E5:.25 A5:.25 G5:.25 E5:1 | F#5:.75 A5:.25 F#5:.5 D5:.5 | D5:.25 C#5:.25 B4:.25 C#5:.25 D5:1 | E5:.75 G5:.25 B5:.5 G5:.5 | A5:.25 G5:.25 E5:.25 C#5:.25 A4:1 | D5:.5 A4:.25 C#5:.25 D5:1 | D5:1 -:1`;
const VALS_A = `B4:1 E5:1 G5:1 | F#5:.5 G5:.5 F#5:.5 E5:.5 D#5:.5 E5:.5 | F#5:2 B4:1 | A5:.5 G5:.5 F#5:.5 E5:.5 D#5:1 | C5:1 B4:1 F#5:1 | A5:2 F#5:1 | G5:.5 F#5:.5 E5:.5 D#5:.5 E5:1 | B4:3
  | B4:1 E5:1 G5:1 | B5:.5 A5:.5 G5:.5 F#5:.5 E5:1 | C5:1 E5:1 A5:1 | C6:2 A5:1 | B5:1 G5:1 E5:1 | F#5:.5 G5:.5 F#5:.5 E5:.5 D#5:1 | E5:1 B4:1 G4:1 | E4:2 -:1`;
const VALS_B = `D5:2 B4:1 | G5:2 D5:1 | C6:1 A5:1 F#5:1 | D5:3 | A5:1 F#5:1 D5:1 | C5:1 D5:1 F#5:1 | B5:.5 A5:.5 G5:.5 F#5:.5 G5:1 | D5:3
  | E5:1 G5:1 C6:1 | E5:1 A5:1 C6:1 | B5:2 G5:1 | E5:3 | A5:.5 G5:.5 F#5:.5 E5:.5 D#5:.5 F#5:.5 | B5:1 A5:1 F#5:1 | E5:1 G5:1 B5:1 | E5:2 -:1`;

const THEMES = {
  tango: {
    bpm: 122, beats: 196,
    notes: [
      ...line('bandoneon', TANGO_A, 0), ...band(A_CHORDS, 4, marcato), ...chan(60),
      ...line('violin', TANGO_B, 64), ...band(B_CHORDS, 4, soft, 64), ...line('violin', 'E5:4 D5:4 B4:4 G#4:4', 16, 0.35),
      ...line('bandoneon', TANGO_A, 128, 1), ...line('violin', TANGO_LOW.split('|').slice(4, 8).join('|'), 144, 0.5), ...line('violin', TANGO_A.split('|').slice(8).join('|'), 160, 0.45, -12), ...band(A_CHORDS, 4, marcato, 128), ...chan(188),
    ],
  },
  milonga: {
    bpm: 98, beats: 98,
    notes: [
      ...line('bandoneon', MILONGA_A, 0, 0.95), ...line('violin', MILONGA_B, 32), ...line('bandoneon', MILONGA_A, 64, 0.95), ...line('violin', MILONGA_A.split('|').slice(8).join('|'), 80, 0.4, -12),
      ...[0, 64].flatMap((s) => band('D D A7 A7 A7 A7 D D D D7 G G D A7 D D', 2, habanera, s)), ...band('Bm F#7 F#7 Bm Em A7 D D G A7 D Bm Em A7 D D', 2, habanera, 32),
    ],
  },
  vals: {
    bpm: 176, beats: 147,
    notes: [
      ...line('violin', VALS_A, 0), ...line('bandoneon', VALS_B, 48), ...line('violin', VALS_A, 96), ...line('bandoneon', VALS_A.split('|').slice(8).join('|'), 120, 0.4, -12),
      ...[0, 96].flatMap((s) => band('Em Em B7 B7 B7 B7 Em Em Em Em Am Am Em B7 Em Em', 3, waltz, s)), ...band('G G D7 D7 D7 D7 G G C Am Em Em B7 B7 Em Em', 3, waltz, 48),
    ],
  },
};
export const TUNES = Object.keys(THEMES);
/** Used by the tests: every tune must fill its bars exactly. */
export const lengths = () => Object.fromEntries(Object.entries({ TANGO_A, TANGO_B, TANGO_LOW, MILONGA_A, MILONGA_B, VALS_A, VALS_B }).map(([k, v]) => [k, v.split('|').map(beats)]));

const baseOf = (k) => (k === null ? 69 : Math.round(k / 6) * 6);
class Band {
  constructor(ctx) {
    this.ctx = ctx; this.bank = new Map();
    this.master = ctx.createGain();
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -12; limit.ratio.value = 5;
    this.master.connect(limit).connect(ctx.destination);
    // The room: a small dance hall.
    this.room = ctx.createConvolver();
    const n = Math.floor(ctx.sampleRate * 1.6), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (noise() - l) * (0.5 - 0.35 * t); d[i] = l * (1 - t) ** 3; } }
    this.room.buffer = ir;
    const back = ctx.createGain(); back.gain.value = 0.32;
    this.room.connect(back).connect(this.master);
  }
  buffer(name, k, ready) {
    const base = baseOf(k), id = name + base;
    if (!this.bank.has(id)) { const x = ready || make(name, base), b = this.ctx.createBuffer(1, x.length, RATE); b.copyToChannel(x, 0); this.bank.set(id, { b, base }); }
    return this.bank.get(id);
  }
  hit([, name, k, loud, long], when, out, beat) {
    const { b, base } = this.buffer(name, k), s = this.ctx.createBufferSource(), g = this.ctx.createGain(), pan = this.ctx.createStereoPanner?.(), level = LEVEL[name] * loud;
    s.buffer = b; s.playbackRate.value = k === null ? 1 : 2 ** ((k - base) / 12);
    g.gain.setValueAtTime(level, when); s.start(when);
    if (HELD.includes(name)) { const end = when + long * beat * (long <= 0.5 ? 0.78 : 0.93); g.gain.setValueAtTime(level, end); g.gain.setTargetAtTime(0, end, 0.035); s.stop(end + 0.3); } else if (name === 'piano') { g.gain.setTargetAtTime(0, when + long * beat, 0.09); s.stop(when + long * beat + 0.7); }
    s.connect(g);
    if (pan) { pan.pan.value = PAN[name]; g.connect(pan).connect(out); } else g.connect(out);
  }
  bus(level) { const g = this.ctx.createGain(); g.gain.value = level; g.connect(this.master); g.connect(this.room); return g; }
}

let ctx = null, orchestra = null, music = null, quiet = store.get('mute') === '1', want = TUNES.includes(store.get('tune')) ? store.get('tune') : 'tango';
const VOLUME = 0.95;
/** Browsers only allow sound after a touch or a key. */
export function wake() {
  if (quiet) return;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC(); orchestra = new Band(ctx); orchestra.master.gain.value = VOLUME;
    setInterval(pump, 200);
    begin(want);
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume();
}
function begin(name) {
  if (music) { const old = music.out; old.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => old.disconnect(), 2500); }
  const th = THEMES[name], notes = [...th.notes].sort((a, b) => a[0] - b[0]), mine = { name, notes, beat: 60 / th.bpm, i: 0, start: Infinity, length: (th.beats * 60) / th.bpm, out: orchestra.bus(1) };
  music = mine;
  const samples = [...new Map(notes.map((n) => [n[1] + baseOf(n[2]), n])).values()].filter((n) => !orchestra.bank.has(n[1] + baseOf(n[2])));
  Promise.all(samples.map(async ([, inst, k]) => orchestra.buffer(inst, k, await prepare(inst, baseOf(k))))).then(() => { if (music === mine) mine.start = ctx.currentTime + 0.25; });
}
const jobs = new Map();
let worker = null, count = 0;
/** Makes a sample away from the page, or here if workers are not allowed. */
function prepare(name, base) {
  if (worker === null) {
    try { worker = new Worker(new URL('./instruments.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data: [id, x] }) => { jobs.get(id)?.done(x); jobs.delete(id); }; worker.onerror = () => { worker = false; for (const j of jobs.values()) j.done(make(j.name, j.base)); jobs.clear(); }; } catch { worker = false; }
  }
  if (!worker) return new Promise((r) => { setTimeout(() => r(make(name, base)), 20 * count++); });
  return new Promise((done) => { jobs.set(++count, { done, name, base }); worker.postMessage([count, name, base]); });
}
function pump() {
  if (!music || ctx.state !== 'running' || music.start === Infinity) return;
  const ahead = ctx.currentTime + 0.8;
  for (; music.i < music.notes.length; music.i++) {
    const n = music.notes[music.i], when = music.start + n[0] * music.beat;
    if (when > ahead) return;
    if (when > ctx.currentTime - 0.1) orchestra.hit(n, Math.max(when, ctx.currentTime), music.out, music.beat);
  }
  if (ctx.currentTime > music.start + music.length + 1.5) { want = TUNES[(TUNES.indexOf(music.name) + 1) % TUNES.length]; begin(want); } // one after another
}
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (!quiet) ctx.resume(); });

export const muted = () => quiet, tune = () => want;
export function mute(on) {
  quiet = on; store.set('mute', on ? '1' : '0');
  if (!on) wake(); else if (ctx) ctx.suspend();
}
export function play(name) { want = name; store.set('tune', name); if (quiet) { quiet = false; store.set('mute', '0'); } if (ctx) { ctx.resume(); if (music.name !== name) begin(name); } else wake(); }

/** Renders a tune without playing it, to check its levels. */
export async function render(name, seconds) {
  const off = new OfflineAudioContext(2, seconds * 44100, 44100), b = new Band(off), out = b.bus(1), th = THEMES[name], beat = 60 / th.bpm;
  b.master.gain.value = VOLUME;
  for (const n of th.notes) if (n[0] * beat < seconds) b.hit(n, n[0] * beat + 0.05, out, beat);
  return off.startRendering();
}
