/* ============================================================
   CORE · ENGINE LOOPS
   Draws the loops core/engine-sound.js plays. Nothing is recorded and
   nothing is downloaded: every loop is made here, on the visitor's own
   machine, from the few figures in the jet's sound profile.

   Everything that turns with a shaft is one loop, written in the frequency
   domain at the shaft's top speed and then played faster or slower with the
   shaft. So every tone in it stays at its true multiple of the shaft from
   standstill to full power. A tone is never a bare sine: it is a line whose
   phase and strength wander a little, on a hump of noise as wide as the ones
   measured in recordings (1 to 2 % of the frequency), with weak neighbours one
   turn to either side. Noise is a loop as well, shaped band by band.

   Each loop is the inverse transform of a line spectrum, so its end meets its
   beginning by construction: there is no seam anywhere in it.

   Drawing them all takes a phone the better part of a second. A worker does it,
   which is this same file. Where there is no worker (an old browser, or the
   single-file build) the page does it, a few milliseconds at a time.
   ============================================================ */

const HI = 48000, LO = 24000;                    // what holds tones, and what holds only noise
const TAU = 6.283185307179586;

/* straight lines between [x, y] points, flat past the ends */
export function curve(p, x) {
  if (!(x > p[0][0])) return p[0][1];
  for (let i = 1; i < p.length; i++)
    if (x <= p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
  return p[p.length - 1][1];
}

/* the same dice every time, so that a jet sounds the same on every visit */
export function dice(seed) {
  let a = seed >>> 0;
  const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  u.bell = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(TAU * u());
  return u;
}

/* One turn and a quarter of a sine: noise needs no finer angles. */
const RING = 4096, ring = new Float32Array(RING + RING / 4);
for (let i = 0; i < ring.length; i++) ring[i] = Math.sin(TAU * i / RING);

/* ---------- transform, unscaled, sign +1 (spectrum to sound) or -1 ----------
   Like all the long ones here it stops for breath now and then: a yield is
   where the page may go on with something else. */
const turns = {};
function* fft(re, im, sign) {
  const n = re.length, half = n >> 1;
  let tw = turns[n];
  if (!tw) {
    tw = { c: new Float32Array(half), s: new Float32Array(half) };
    for (let i = 0; i < half; i++) {
      tw.c[i] = Math.cos(TAU * i / n); tw.s[i] = Math.sin(TAU * i / n);
      if (!(i + 1 & 16383)) yield;
    }
    turns[n] = tw;
  }
  const { c, s } = tw;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = half;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    if (!(i & 65535)) yield;
  }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, step = n / len;
    for (let from = 0; from < n; from += len) {
      for (let a = from, w = 0, end = from + h; a < end; a++, w += step) {
        const wr = c[w], wi = sign * s[w], b = a + h, xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
    if (n > 4096) yield;
  }
}

/* ---------- a spectrum under construction: half of one, for one channel ---------- */
const sheet = n => ({ n, re: new Float32Array(n / 2), im: new Float32Array(n / 2), p: 0 });

/* noise with a bell-shaped hump of the given total power, round `f` Hz */
function addHump(sh, u, sr, f, width, power) {
  const hz = sr / sh.n, sd = Math.max(1.5, width / hz), c = f / hz;
  const from = Math.max(2, Math.floor(c - 3 * sd)), to = Math.min(sh.n / 2 - 1, Math.ceil(c + 3 * sd));
  let sum = 0;
  for (let k = from; k <= to; k++) sum += Math.exp(-(((k - c) / sd) ** 2) / 2);
  if (!sum) return;
  const a = Math.sqrt(power / sum);
  for (let k = from; k <= to; k++) {
    const g = a * Math.exp(-(((k - c) / sd) ** 2) / 4), r = u() * RING | 0;
    sh.re[k] += g * ring[r + RING / 4]; sh.im[k] += g * ring[r];
  }
  sh.p += power;
}

/* a line: a tone that wanders in phase and strength as the shaft and the air
   between it and the ear do. Built as a short slow envelope and moved into place. */
const ENV = 1024;
function slow(u, lines, rms) {                   // a slow random signal that closes on itself
  const v = new Float32Array(ENV);
  let e = 0;
  for (let k = 1; k <= lines; k++) {
    const a = u.bell() / Math.sqrt(k), b = u.bell() / Math.sqrt(k);
    e += (a * a + b * b) / 2;
    for (let i = 0; i < ENV; i++) { const r = (k * i << 2) & RING - 1; v[i] += a * ring[r + RING / 4] + b * ring[r]; }
  }
  const g = rms / Math.sqrt(e || 1);
  for (let i = 0; i < ENV; i++) v[i] *= g;
  return v;
}
function* addLine(sh, u, sr, f, order, power, shaft, own) {
  const k0 = Math.round(f / (sr / sh.n));
  if (k0 < 2 || k0 > sh.n / 2 - ENV / 2) return;
  const re = new Float32Array(ENV), im = new Float32Array(ENV);
  const phase = slow(u, 26, own), swell = slow(u, 14, .16);
  for (let i = 0; i < ENV; i++) {
    const a = Math.max(.2, 1 + swell[i]), p = shaft[i] * order + phase[i];
    re[i] = a * Math.cos(p); im[i] = a * Math.sin(p);
  }
  yield* fft(re, im, -1);
  const g = Math.sqrt(power) / ENV, turn = u() * TAU, c = Math.cos(turn) * g, s = Math.sin(turn) * g;
  for (let j = -ENV / 2; j < ENV / 2; j++) {
    const k = k0 + j, i = j & ENV - 1;
    if (k < 2) continue;
    sh.re[k] += re[i] * c - im[i] * s; sh.im[k] += re[i] * s + im[i] * c;
  }
  sh.p += power;
}

/* lines: [multiple of the shaft, dB, dB of its hump of noise, width of that hump as a part of the frequency, how much it wanders by itself] */
function* tones(n, seed, def) {
  const sh = sheet(n), u = dice(seed), turn = def.rpm / 60, shaft = slow(u, 9, def.wander ?? .035);
  for (const [order, level, hump = -120, wide = .012, own = .5] of def.lines || []) {
    if (level > -100) yield* addLine(sh, u, HI, order * turn, order, 10 ** (level / 10), shaft, own);
    if (hump > -100) addHump(sh, u, HI, order * turn, order * turn * wide, 10 ** (hump / 10));
    yield;
  }
  /* buzz-saw: each fan blade throws a slightly different shock, so there is a tone at
     every turn of the shaft, no two alike in strength */
  if (def.saw) for (let o = 1; o <= def.saw.to; o++) {
    const l = -10 * Math.log10(1 + (o / def.saw.knee) ** def.saw.fall) + u.bell() * 3.2 - (o < 2 ? def.saw.first ?? 5 : 0);
    yield* addLine(sh, u, HI, o * turn, o, 10 ** (l / 10), shaft, .35 + o * .03);
    addHump(sh, u, HI, o * turn, turn * .22, 10 ** ((l - 5) / 10));
    yield;
  }
  return sh;
}

/* noise with the given third-octave levels: [[Hz, dB per third-octave], …] */
function* noise(n, seed, bands) {
  const sh = sheet(n), u = dice(seed), hz = LO / n, pts = bands.map(([f, l]) => [Math.log(f), l]);
  const top = bands[bands.length - 1][0];
  for (let k = 3, a = 0; k < n / 2; k++) {
    if (k < 256 || !(k & 15)) {                                             // the shape is smooth: no need to ask at every line
      const f = k * hz;
      let l = curve(pts, Math.log(f));
      if (f < bands[0][0]) l -= 40 * Math.log10(bands[0][0] / f);           // falls away under the first band
      if (f > top) l -= 60 * Math.log10(f / top);
      a = Math.sqrt(10 ** (l / 10) / (.2316 * f) * hz);
    }
    const r = u() * RING | 0;
    sh.re[k] += a * ring[r + RING / 4]; sh.im[k] += a * ring[r]; sh.p += a * a;
    if (!(k & 16383)) yield;
  }
  return sh;
}

/* Two half spectra in, one transform, two finished loops out, each at 0 dB RMS. */
function* sound(a, b) {
  const n = a.n, re = new Float32Array(n), im = new Float32Array(n);
  const ga = 1 / Math.sqrt(2 * a.p || 1), gb = 1 / Math.sqrt(2 * b.p || 1);
  for (let k = 1; k < n / 2; k++) {
    const ar = a.re[k] * ga, ai = a.im[k] * ga, br = b.re[k] * gb, bi = b.im[k] * gb;
    re[k] = ar - bi; im[k] = ai + br;
    re[n - k] = ar + bi; im[n - k] = br - ai;
    if (!(k & 32767)) yield;
  }
  yield* fft(re, im, 1);
  return [re, im];
}

/* ---------- everything one jet needs ----------
   Comes back with { name, rate, data } for every loop that is ready, the ones that
   are heard first, first, and with nothing at each stop for breath. */
const NONE = { rpm: 60, lines: [] };
export function* drawing(P) {
  const N = 1 << 18, M = 1 << 17;                                           // 5.5 s of tones, 5.5 or 11 s of noise
  let k = P.seed;
  function* two(nameA, a, nameB, b) {
    const [x, y] = yield* sound(yield* a, yield* b);
    yield { name: nameA, rate: HI, data: [x] };
    if (nameB) yield { name: nameB, rate: HI, data: [y] };
  }
  function* wide(name, n, bands) {                                          // left and right are not the same noise
    yield { name, rate: LO, data: yield* sound(yield* noise(n, ++k, bands), yield* noise(n, ++k, bands)) };
  }
  yield* two('fans', tones(N, ++k, { rpm: 60, wander: 0, lines: P.fans.lines }), 'hum', tones(N, ++k, { rpm: 24000, wander: 0, lines: P.hum.lines }));
  yield* wide('low', N, P.low);
  yield* two('fan', tones(N, ++k, P.fan), 'buzz', tones(N, ++k, P.buzz));
  yield* two('core', tones(N, ++k, P.core), 'whine', tones(N, ++k, P.whine));
  yield* wide('roar', M, P.roar);
  if (P.air) yield* wide('air', N, P.air.noise);
  yield* two('works', tones(N, ++k, P.works), P.starter && 'starter', tones(N, ++k, P.starter || NONE));
  if (P.turbine) {
    yield* two('turbine', tones(N, ++k, P.turbine), null, tones(N, ++k, NONE));
    yield* wide('rush', M, P.turbine.noise);
  }
  yield* wide('wind', M, P.wind.noise);
}

/* Has them drawn, out of the way, and hands each one over: take({ name, rate, data }).
   Gives back a function that calls it off. */
export function drawLoops(P, take) {
  let worker = null, off = false, slices = null;
  const here = () => {
    if (off || slices) return;
    slices = drawing(P);
    const some = () => {
      const from = performance.now();
      while (!off && performance.now() - from < 4) {
        const { value, done } = slices.next();
        if (done) return;
        if (value) take(value);
      }
      if (!off) setTimeout(some, 12);
    };
    some();
  };
  try {
    worker = new Worker('src/core/engine-loops.js', { type: 'module' });
    worker.onmessage = e => { if (!off) e.data ? take(e.data) : worker.terminate(); };
    worker.onerror = e => { e.preventDefault(); worker.terminate(); here(); };
    worker.postMessage(P);
  } catch (e) { here(); }
  return () => { off = true; if (worker) worker.terminate(); };
}

/* and this is the worker */
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    for (const loop of drawing(e.data)) if (loop) self.postMessage(loop, loop.data.map(d => d.buffer));
    self.postMessage(null);
  };
}
