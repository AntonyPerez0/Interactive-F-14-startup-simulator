/* ============================================================
   TESTS · HEAR
   There is no browser in these tests, and nobody listening. So this is just enough of an
   AudioContext to run src/core/engine-sound.js on, one that keeps what it is told, and a way to
   work out from that how loud it is and where in the spectrum: the loops are really drawn,
   their power is taken line by line, moved to where the playing speed puts it and passed
   through the filters as the Web Audio specification has them.

   Good to a decibel or so against Chromium's own rendering (tools/measure-sound.mjs).
   ============================================================ */
import { drawing } from '../src/core/engine-loops.js';

/* ---------- a parameter that knows where it is at any moment, and tells of a jump ---------- */
class Param {
  constructor(v) { this.at0 = v; this.ev = []; this.jumps = []; }
  set value(v) { this.at0 = v; this.ev = []; }
  get value() { return this.at0; }
  /* forgets what is over, so that an hour of it stays quick */
  read(t) {
    let v = this.at0, from = 0, fall = null;
    const settle = x => fall ? fall.to + (v - fall.to) * Math.exp(-(x - fall.t) / fall.tau) : v;
    let i = 0;
    for (; i < this.ev.length; i++) {
      const e = this.ev[i];
      if (e.kind === 'line') {
        const a = settle(from);
        if (t < e.t) { v = e.t > from ? a + (e.v - a) * Math.max(0, t - from) / (e.t - from) : e.v; fall = null; return v; }
        v = e.v; fall = null; from = e.t; continue;
      }
      if (e.t > t) break;
      const a = settle(e.t);
      if (e.kind === 'set') { if (Math.abs(a - e.v) > .004) this.jumps.push([e.t, a, e.v]); v = e.v; fall = null; }
      else { v = a; fall = { t: e.t, to: e.v, tau: e.tau }; }
      from = e.t;
    }
    const now = settle(t);
    if (i === this.ev.length) { this.at0 = now; this.ev = fall && Math.abs(now - fall.to) > 1e-7 ? [{ kind: 'fall', t, v: fall.to, tau: fall.tau }] : []; if (!this.ev.length && fall) this.at0 = fall.to; }
    return now;
  }
  add(e) { if (!Number.isFinite(e.v) || !Number.isFinite(e.t)) throw new Error('not a number for an AudioParam'); this.ev.push(e); this.ev.sort((a, b) => a.t - b.t); return this; }
  setValueAtTime(v, t) { return this.add({ kind: 'set', v, t }); }
  linearRampToValueAtTime(v, t) { return this.add({ kind: 'line', v, t }); }
  exponentialRampToValueAtTime(v, t) { return this.add({ kind: 'line', v, t }); }                // near enough for what is asked of it here
  setTargetAtTime(v, t, tau) { return this.add({ kind: 'fall', v, t, tau }); }
  cancelScheduledValues(t) { this.ev = this.ev.filter(e => e.t < t); return this; }
}

export function fakeAudio() {
  const nodes = [];
  const node = (kind, params = {}, more = {}) => {
    const n = { kind, to: [], connect(x) { n.to.push(x); return x; }, disconnect() { n.to = []; n.gone = true; }, ...params, ...more };
    if (kind !== 'out') nodes.push(n);
    return n;
  };
  const ctx = {
    currentTime: 0, sampleRate: 48000, nodes, buffers: [],
    destination: node('out'),
    createBuffer: (n, length, sampleRate) => { const d = Array.from({ length: n }, () => null), b = { numberOfChannels: n, length, sampleRate, duration: length / sampleRate, getChannelData: i => d[i] ||= { set: x => { d[i] = x; } } }; return b; },          // an old Safari's: no copyToChannel
    createGain: () => node('gain', { gain: new Param(1) }),
    createOscillator: () => { const n = node('tone', { frequency: new Param(440) }, { type: 'sine', from: null, start(t = 0) { n.from = t; }, stop() {} }); return n; },
    createDynamicsCompressor: () => node('limiter', Object.fromEntries(['threshold', 'knee', 'ratio', 'attack', 'release'].map(k => [k, new Param(0)]))),
    createStereoPanner: () => node('pan', { pan: new Param(0) }),
    createBiquadFilter: () => node('filter', { frequency: new Param(350), Q: new Param(1), gain: new Param(0) }, { type: 'lowpass' }),
    createBufferSource: () => { const n = node('source', { playbackRate: new Param(1) }, { loop: false, from: null, till: Infinity, start(t = 0) { n.from = t; }, stop(t = 0) { n.till = t; } }); return n; },
    /* time goes by: what has been told to stop has stopped, and says so */
    pass(t) {
      ctx.currentTime = t;
      for (const n of [...nodes]) if (n.kind === 'source' && n.till <= t && !n.over) { n.over = true; if (n.onended) n.onended(); }
      for (let i = nodes.length - 1; i >= 0; i--) if (nodes[i].gone || nodes[i].over) { if (nodes[i].gain && nodes[i].gain.jumps && nodes[i].gain.jumps.length) ctx.jumps.push(...nodes[i].gain.jumps); nodes.splice(i, 1); }
    },
    jumps: [],
    get playing() { return nodes.filter(n => n.kind === 'source' && !n.over); },
  };
  return ctx;
}

/* ---------- the power of a loop, line by line: [[Hz, power], …] in steps of 1/48 octave, 1 in all ---------- */
const FINE = 48;
const spectra = new WeakMap();
function spectrum(b) {
  const key = b.getChannelData(0);
  if (spectra.has(key)) return spectra.get(key);
  const N = 8192, p = new Float64Array(N / 2), re = new Float64Array(N), im = new Float64Array(N), ch = b.numberOfChannels;
  for (let from = 0; from + N <= b.length; from += N * 2) for (let c = 0; c < ch; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < N; i++) { re[i] = d[from + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; }
    for (let i = 1, j = 0; i < N; i++) { let k = N >> 1; for (; j & k; k >>= 1) j ^= k; j ^= k; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
    for (let len = 2; len <= N; len <<= 1) { const h = len >> 1, w = -2 * Math.PI / len;
      for (let k = 0; k < h; k++) { const C = Math.cos(w * k), Z = Math.sin(w * k); for (let a = k; a < N; a += len) { const q = a + h, x = re[q] * C - im[q] * Z, y = re[q] * Z + im[q] * C; re[q] = re[a] - x; im[q] = im[a] - y; re[a] += x; im[a] += y; } } }
    for (let k = 1; k < N / 2; k++) p[k] += re[k] ** 2 + im[k] ** 2;
  }
  const hz = b.sampleRate / N, bins = new Map(); let all = 0;
  for (let k = 1; k < N / 2; k++) { const o = Math.round(Math.log2(k * hz) * FINE), v = bins.get(o) || [0, 0]; v[0] += k * hz * p[k]; v[1] += p[k]; bins.set(o, v); all += p[k]; }
  const out = [...bins.values()].filter(v => v[1]).map(([a, q]) => [a / q, q / all]);
  spectra.set(key, out);
  return out;
}

/* how much a filter lets through at a frequency, as power */
function through(n, t, sr = 48000) {
  const w = 2 * Math.PI * Math.min(n.frequency.read(t), sr / 2) / sr, Q = n.Q.read(t), A = 10 ** (n.gain.read(t) / 40), c = Math.cos(w), s = Math.sin(w);
  let a, b;
  if (n.type === 'lowpass' || n.type === 'highpass') { const al = s / (2 * 10 ** (Q / 20)), k = n.type === 'lowpass' ? 1 - c : 1 + c; b = [k / 2, n.type === 'lowpass' ? k : -k, k / 2]; a = [1 + al, -2 * c, 1 - al]; }
  else if (n.type === 'peaking') { const al = s / (2 * Q); b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]; }
  else { const al = s / 2 * Math.SQRT2, r = 2 * Math.sqrt(A) * al; b = [A * (A + 1 + (A - 1) * c + r), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - r)]; a = [A + 1 - (A - 1) * c + r, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - r]; }
  const m = (k, z) => (k[0] + k[1] * Math.cos(z) + k[2] * Math.cos(2 * z)) ** 2 + (k[1] * Math.sin(z) + k[2] * Math.sin(2 * z)) ** 2;
  return f => m(b, 2 * Math.PI * f / sr) / m(a, 2 * Math.PI * f / sr);
}

/* What comes out at this moment. `power(from, to)` in that band, `total`, all of one ear on average; `ears(from, to)`
   for the left and the right one. `tone(Hz)` is how far a line there stands out: dB over the noise in the critical
   band round it, the way ECMA-74 has it, where from 8 dB up it is called prominent. */
export function listen(ctx) {
  const t = ctx.currentTime, lines = [], ways = new Map();
  const way = n => { if (!ways.has(n)) ways.set(n, through(n, t)); return ways.get(n); };
  for (const src of ctx.playing) {
    if (src.from > t) continue;
    const rate = src.playbackRate.read(t);
    let g = 1, n = src.to[0], filters = [], l = 1, r = 1;
    const meet = n && n.kind === 'gain' ? n.to[0] : n;
    if (meet && meet.channelCountMode !== 'explicit') throw new Error('where voices meet, the number of channels must not change with them: a panner jumps by 3 dB, a filter starts again from nothing');
    for (; n && n.kind !== 'out'; n = n.to[0]) {
      if (n.kind === 'gain') g *= n.gain.read(t) ** 2;
      else if (n.kind === 'pan') {                                          // as the specification pans two channels: a noise that differs from left to right, or a tone the same in both
        const x = Math.abs(n.pan.read(t)) * Math.PI / 2, far = Math.cos(x) ** 2, near = src.buffer.numberOfChannels === 1 ? (1 + Math.sin(x)) ** 2 : 1 + Math.sin(x) ** 2;
        [l, r] = n.pan.read(t) > 0 ? [far, near] : [near, far];
      }
      else filters.push(way(n));
    }
    if (!n || g < 1e-14) continue;
    for (const [f, p] of spectrum(src.buffer)) { const F = f * rate; if (F > 15 && F < 20000) { const q = filters.reduce((q, x) => q * x(F), g * p); lines.push([F, q * (l + r) / 2, q * l, q * r]); } }
  }
  const power = (a, b) => lines.reduce((s, [f, p]) => f >= a && f < b ? s + p : s, 0);
  const ears = (a = 0, b = 1e9) => lines.reduce(([x, y], [f, , l, r]) => f >= a && f < b ? [x + l, y + r] : [x, y], [0, 0]);
  const grid = new Map(), step = f => Math.round(Math.log2(f) * FINE);
  for (const [f, p] of lines) grid.set(step(f), (grid.get(step(f)) || 0) + p);
  const tone = F => {
    const at = i => grid.get(step(F) + i) || 0, wide = 25 + 75 * (1 + 1.4 * (F / 1000) ** 2) ** .69, own = [-2, -1, 0, 1, 2].reduce((q, i) => q + at(i), 0);
    const beside = [3, 4, 5, 6, 7, 8].flatMap(i => [at(i), at(-i)]).sort((a, b) => a - b), noise = (beside[5] + beside[6]) / 2;       // of one step
    return dB(Math.max(0, own - 5 * noise)) - dB(noise * wide / (F * Math.LN2 / FINE));
  };
  return { power, total: power(0, 1e9), ears, tone };
}
export const dB = p => 10 * Math.log10(p + 1e-30);

/* the loops of a jet, drawn once for all the tests that want them */
const drawn = new Map();
export const loopsOf = (key, P) => { if (!drawn.has(key)) drawn.set(key, [...drawing(P)].filter(Boolean)); return drawn.get(key); };
