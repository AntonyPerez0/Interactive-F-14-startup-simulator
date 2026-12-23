/* ============================================================
   F-14B · DETAIL DATA DISPLAY
   The small green scope at the RIO's eye level: raw returns, painted
   by the sweep and fading until it comes round again. Azimuth runs
   across it, 30 degrees to each printed line. Up it is range in the
   pulse modes and closing rate in the pulse doppler ones.
   ============================================================ */
import { line, ring } from '../../../core/glyphs.js';
import { shotRange } from '../systems.js';
import { antenna, isStt, subject } from './tid.js';

const X = 967, TOP = 127, FOOT = 252.5, PER = 32.8 / 30;       // pixels to a degree
const LIT = '#7ad897', HOT = '#aef3bd';
const r1 = v => Math.round(v * 10) / 10 || 0;

export const dddRange = 100;                                   // the 100 mile button, the only one that holds these four

const pulse = S => S.sw.radarMode === 'pulsesrch' || S.sw.radarMode === 'pulsestt';
export const wcsLit = S => !!S.power && !!S.rio.wcsUp;

/* closing rate against the marks on the right: 200 knots to each, nought at the lowest */
const rateY = kt => 232 - kt / 200 * 21;
const rangeY = nm => FOOT - nm / dddRange * (FOOT - TOP);

export function dddData(S) {
  if (!wcsLit(S)) return { on: false };
  const B = S.bvr, a = antenna(S), p = pulse(S), d = { on: true, p, sweep: Math.round(a.az * PER), hits: [] };
  if (S.sw.wcsMode !== 'xmt' || !B) return { ...d, quiet: true };
  d.dir = a.dir;
  d.w = +S.sw.azScan || 20;
  const y = c => p ? rangeY(c.rng) : rateY(B.closure + (c.id - 2) * 16);
  if (isStt(S)) {
    const c = subject(S);
    if (!c) return d;
    d.lock = { az: r1(c.az), y: r1(y(c)), rate: r1(rateY(B.closure)), bank: r1(S.air.bank), pitch: r1(S.air.pitch) };
    if (B.armed && (B.weapon === 'ph' || B.weapon === 'sp')) {
      const far = shotRange(B)[0];
      d.shot = { x: r1(c.az), y: r1(-a.el), max: r1(rangeY(far)), min: r1(rangeY(far * .12)), at: r1(rangeY(c.rng)) };
    }
    return d;
  }
  /* how long since the beam went over each of them */
  const leg = 2 * d.w / 80, into = (S.t / leg) % 1 * leg, right = Math.floor(S.t / leg) % 2 === 0;
  d.hits = B.contacts.filter(c => c.rng < 82 && Math.abs(c.az) <= d.w).map(c => {
    const pass = right ? (c.az + d.w) / 80 : (d.w - c.az) / 80;
    const age = into >= pass ? into - pass : into + leg - (right ? (d.w - c.az) / 80 : (c.az + d.w) / 80);
    return [r1(c.az), r1(y(c)), Math.round(Math.exp(-age / 1.3) * 20) / 20];
  });
  return d;
}

/* the same speckle every time, so nothing crawls that should not */
const grain = n => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };

/* a mark with the soft edge the tube gives it */
function mark(c, x, y, w, h) {
  const k = c.globalAlpha;
  c.globalAlpha = k * .3; c.fillRect(x - .7, y - .7, w + 1.4, h + 1.4);
  c.globalAlpha = k * .8; c.fillRect(x, y, w, h);
  c.globalAlpha = k;
}

export function drawDdd(c, d, A) {
  A.face(d.on ? 'ddd' : 'dddOff');
  if (!d.on) return;
  c.save();
  c.beginPath(); c.rect(880, TOP, 174, 142); c.clip();
  c.lineCap = 'butt';
  c.strokeStyle = c.fillStyle = LIT;

  const sx = X + d.sweep;
  if (d.lock) {
    const { az, y, rate, bank, pitch } = d.lock, x = d.p ? X + az * PER : 905;
    /* the target between its gates; in pulse doppler they sit out on the left
       and a made-up mark shows where it really is */
    c.globalAlpha = .09; c.fillRect(x - 5, TOP, 10, FOOT - TOP); c.globalAlpha = .95;
    c.fillStyle = c.strokeStyle = HOT;
    mark(c, x - 5.5, y - 5.4, 11, 1.3); mark(c, x - 5.5, y + 4.1, 11, 1.3); mark(c, x - 3.4, y - .8, 6.8, 1.6);
    if (!d.p) mark(c, X + az * PER - 5, (d.shot ? d.shot.at : y) - .7, 10, 1.4);
    mark(c, 1035, rate - .8, 10, 1.6);
    c.lineWidth = 1.05; c.globalAlpha = .85; c.shadowColor = LIT; c.shadowBlur = 3;
    c.save(); c.translate(X, 189.5); c.rotate(-bank * Math.PI / 180);
    const h = Math.max(-55, Math.min(55, pitch * PER));
    line(c, -84, h, -10, h); line(c, 10, h, 84, h);
    c.restore();
    if (d.shot) {
      ring(c, X, 189.5, 23);
      c.strokeRect(X + Math.max(-60, Math.min(60, d.shot.x * PER)) - 3, 189.5 + Math.max(-50, Math.min(50, d.shot.y * PER)) - 3, 6, 6);
      c.shadowBlur = 0; mark(c, X - 17, d.shot.max - .7, 8, 1.4); mark(c, X - 17, d.shot.min - .7, 8, 1.4);
    }
  } else {
    /* freshly written behind the sweep */
    if (!d.quiet) {
      const back = -d.dir;
      for (let i = 0; i < 9; i++) { c.globalAlpha = .1 * (1 - i / 9); c.fillRect(sx + (back > 0 ? 1 + i * 3 : -1 - (i + 1) * 3), TOP, 3, FOOT - TOP); }
    }
    if (d.p && !d.quiet) {                                     // the ground below, straight down
      c.globalAlpha = .5; c.fillRect(X - d.w * PER, 246, 2 * d.w * PER, 1.3);
      for (let i = 0; i < 40; i++) { c.globalAlpha = .28 * grain(i); c.fillRect(X + (grain(i + 50) * 2 - 1) * d.w * PER, 247.5 + grain(i + 90) * 4, 2, .9); }
    }
    for (const [az, y, k] of d.hits) {
      c.globalAlpha = .25 + .75 * k; c.fillStyle = HOT;
      const x = X + az * PER;
      if (d.p) mark(c, x - 3, y - .9, 6, 1.8);
      else mark(c, x - 4.5, y - .7, 9, 1.4);
      c.fillStyle = LIT;
    }
    c.fillStyle = LIT;                                         // the sweep, as ragged as the picture tube draws it
    for (let y = TOP, i = 0; y < FOOT; y++, i++) {
      const j = grain(i) * .5 - .25, k = .55 + .45 * grain(i + 300);
      c.globalAlpha = .3; c.fillRect(sx - 1.6 + j, y, 3.2, 1);
      c.globalAlpha = .85 * k; c.fillRect(sx - .8 + j, y, 1.6, 1);
    }
  }
  /* automatic gain along the foot, pulse doppler only */
  if (!d.p && !d.quiet) {
    c.globalAlpha = .6; c.lineWidth = 1.1; c.strokeStyle = LIT;
    c.beginPath();
    const w = d.lock ? 24 : d.w;
    for (let q = -w; q <= w; q += 2) {
      const bump = (d.lock ? [[d.lock.az, 0, 1]] : d.hits).reduce((m, h) => m + 5 * Math.exp(-((q - h[0]) ** 2) / 14) * .8, 0);
      const y = 249 - grain(q + 200) * 1.6 - bump;
      q === -w ? c.moveTo(X + q * PER, y) : c.lineTo(X + q * PER, y);
    }
    c.stroke();
  }
  c.restore();
}

export function dddWords(S) {
  if (!wcsLit(S)) return 'off';
  if (S.sw.wcsMode !== 'xmt') return 'warm, radar not transmitting';
  if (!S.bvr) return 'on';
  if (isStt(S)) { const c = subject(S); return c ? `locked on ${c.name}, ${Math.round(c.rng)} nm, closing at ${Math.round(S.bvr.closure)} kt` : 'no lock'; }
  const n = dddData(S).hits.length;
  return `${pulse(S) ? 'range' : 'closing rate'} against azimuth, ${n} return${n === 1 ? '' : 's'}`;
}
