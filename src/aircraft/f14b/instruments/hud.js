/* ============================================================
   F-14B · INSTRUMENTS · LOOKING OUT
   What is outside, the head-up display on the round windscreen glass, and under it what else this photo shows: the VDI,
   the armament panel and the dials. The photo is made by tools/instruments/f14b/hud-photo.py.

   The dials, lamps and tubes are those of the front panel, drawn by the same functions from the same state: AT says where each lies in
   this photo. So there is one of everything, seen twice.

   The HUD is drawn in pixels of the photo. ADL is the armament datum line, the gun cross: the nose points there. DEG of its pixels are a
   degree outside. Both are measured: DEG from the ground in pages 44 to 47, which are one moment looked at in several directions, and the
   distance from the cross to the reticle (4.8 degrees) that this photo shares with them.
   ============================================================ */
import { art } from './hud.art.js';
import { gauges as engine } from './engine.js';
import { gauges as flight } from './flight.js';
import { gauges as displays } from './displays.js';
import { FIELD, DECK, marks, target, roundsLeft, counted, left, shotRange, picture, threats } from '../systems.js';
import { closure } from '../../kit/fight.js';
import { outside } from '../../kit/outside.js';
import { spotter } from '../../kit/spotter.js';
import { sight } from '../strike.js';
import { tald } from './tald.js';
import { text, line, beam, ring } from '../../../core/glyphs.js';

export const CAM = { x: 952.6, y: 181.6, deg: 18.4 };                                    // the ADL
export const RET = { x: 953.4, y: 270.7 };                                               // the dot of the aircraft reticle

/* Where a dial of the front panel lies here: x' = a x + c y + e, y' = b x + d y + f. hud-photo.py reads these too, so they stay plain JSON. */
export const AT = {
  "inAlt": [0.7363, 0.0431, 0.0126, 0.678, 235.95, 556.92],
  "inVsi": [0.6668, 0.0353, 0.0745, 0.5921, 224.49, 586.38],
  "ndRadalt": [0.7646, 0.035, 0.0386, 0.6576, 199.61, 572.31],
  "inAsi": [0.7363, 0.0431, 0.0126, 0.678, 236.08, 546.62],
  "inSai": [0.7298, 0.0013, -0.0311, 0.703, 293.74, 556.96],
  "inBdhi": [0.7574, -0.003, -0.0265, 0.7235, 252.29, 551.84],
  "scRwr": [0.691, -0.02, -0.012, 0.712, 345.27, 581.0],
  "inAoa": [0.763, 0.0, 0.032, 0.7936, 179.17, 563.69],
  "inSweep": [0.77, 0.0, -0.0235, 0.753, 258.16, 559.67],
  "tapeRpm": [0.75, 0.0, 0.08, 0.663, 202.5, 528.88],
  "tapeTit": [0.75, 0.0, 0.05, 0.684, 225.85, 510.71],
  "dgFuel": [0.7, 0.0, -0.02, 0.635, 294.49, 540.41],
  "inG": [0.7678, 0.1353, -0.1132, 0.6453, 278.93, 339.82],
  "scUhfA": [0.8196, -0.0026, -0.039, 0.7597, 166.61, 530.57],
  "scVuhf": [0.7591, -0.0104, -0.0325, 0.7662, 254.64, 540.56],
  "scVdi": [0.76, -0.012, 0.0, 0.845, 228.4, 518.96],
  "flSta1A": [0.9157, -0.0097, 0.033, 0.8777, 74.54, 579.98],
  "flSta1B": [0.9139, -0.0096, 0.0267, 0.8769, 77.11, 580.13],
  "flSta3": [0.9123, -0.0096, 0.0209, 0.8762, 79.6, 580.26],
  "flSta4": [0.9105, -0.0096, 0.0147, 0.8754, 82.33, 580.41],
  "flSta5": [0.9032, -0.0095, -0.0118, 0.8725, 94.8, 580.9],
  "flSta6": [0.9016, -0.0095, -0.0175, 0.8718, 97.74, 581.03],
  "flSta8B": [0.8999, -0.0095, -0.0235, 0.871, 100.94, 581.16],
  "flSta8A": [0.8981, -0.0094, -0.0296, 0.8702, 104.21, 581.3],
  "dgAcm": [0.9227, -0.0083, 0.0203, 0.8968, 71.28, 575.8],
  "dgTurn": [0.9084, -0.0094, 0.0015, 0.8768, 86.95, 579.91],
  "dgGear": [0.9883, 0.0023, 0.0979, 0.9362, 82.36, 404.98],
  "dgNoz": [0.82, 0.02, 0.03, 0.76, 196.95, 456.43],
  "dgNozR": [0.82, 0.02, 0.03, 0.76, 203.29, 451.39]
};
/* what of it can be seen, where something stands in front */
export const SEEN = {
  "inAsi": [[560, 700], [607, 700], [612, 745.5], [673, 745.5], [701, 792], [706, 794], [706, 820], [730, 822], [730, 860], [560, 860]],
  "inSai": [[1246, 735], [1209, 787], [1209, 860], [1310, 860], [1310, 735]],
  "inBdhi": [[1190, 855], [1306, 855], [1305, 876], [1312, 885], [1322, 887], [1345, 887], [1345, 1005], [1190, 1005]]
};

const RAD = Math.PI / 180, W = 1920, H = 1080;
const r1 = v => Math.round(v * 10) / 10 || 0, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const path = (c, P) => { P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ---------------- the front panel's, once more ---------------- */
const front = [...engine, ...flight, ...displays];
function again(id, of, { at = of, deco = true, clip = SEEN[at], name } = {}) {
  const g = front.find(k => k.id === of), [a, b, c, d, e, f] = AT[at];
  const X = [], Y = []; for (const x of [g.x, g.x + g.w]) for (const y of [g.y, g.y + g.h]) { X.push(a * x + c * y + e); Y.push(b * x + d * y + f); }
  if (clip) for (const [v, i] of [[X, 0], [Y, 1]]) { const lo = Math.max(Math.min(...v), Math.min(...clip.map(p => p[i]))), hi = Math.min(Math.max(...v), Math.max(...clip.map(p => p[i]))); v.length = 0; v.push(lo, hi); }
  const x = Math.max(0, Math.floor(Math.min(...X))), y = Math.max(0, Math.floor(Math.min(...Y)));
  return { ...g, id, view: 'hud', deco, name: name || g.name, x, y, w: Math.min(W, Math.ceil(Math.max(...X))) - x, h: Math.min(H, Math.ceil(Math.max(...Y))) - y, hits: undefined,
    draw(k, D, A) { if (clip) { k.beginPath(); path(k, clip); k.clip(); } k.transform(a, b, c, d, e, f); g.draw(k, D, A); } };
}
const TUBE = [[832, 789.5], [890, 788.3], [1000, 786.2], [1085.5, 784.6], [1086, 900], [1088.5, 1012], [1078, 1027.5], [1060, 1029.5], [850, 1030.5], [832, 1019], [830.5, 1005]];
const TAPE = [[622, 1010.5], [672, 1010.5], [672, 1080], [622, 1080]], TAPE2 = [[676, 1011], [728, 1011], [728, 1080], [676, 1080]];

/* ---------------- outside ---------------- */
/* the opening of the windscreen, and the camera that stands in front of its foot */
const GLASS = [[788, 0], [766, 36], [746, 80], [732, 128], [724, 182], [724, 233], [734, 285], [748, 332], [772, 381], [800, 422], [838, 463], [1069, 463], [1108, 418], [1127, 390], [1142, 363], [1163, 312], [1176, 255], [1179, 227], [1179, 200], [1171, 138], [1156, 82], [1134, 36], [1111, 0]];
const CAMERA = [[928, 470], [929, 372], [933, 363], [943, 359.5], [959, 359.5], [970, 363], [975, 372], [975, 470]];
const out = outside({ id: 'hudOut', view: 'hud', cam: CAM, art, windows: 'win',
  sky: S => S.air.alt > 6000 ? 'land' : S.landing === 'carrier' || S.air.ground === DECK ? 'sea' : 'low',
  glass: [{ poly: GLASS, fill: 'rgba(40,86,84,.12)' }], gun: { from: [-3.5, -2.5], colour: [255, 206, 120] } });

/* ---------------- the head-up display ----------------
   What the guide shows on it, by master mode (pages 47, 48, 201, 218, 558): the reticle, always; the pitch ladder, whose lines are read at the
   reticle, every 5 degrees, or every 30 and squeezed in CRUISE and A/A; the heading scale but for A/A; the vertical speed scale in T.O. and LDG,
   the altitude scale in LDG and A/G, the velocity vector in LDG and A/G, the ADL in A/A and A/G. It never writes speed or height as figures. */
const GREEN = '#9dffd0';
const say = (c, s, x, y, h = 13.5, align = 'center') => text(c, s, x, y - h / 2, { h, w: h * .55, gap: h * .24, width: h > 11 ? 1.6 : 1.3, align });
export const hudOn = S => !!S.power && S.sw.hudPower === 'on';
/* how far the flight path lies under the nose, degrees */
const below = a => a.ias < 60 ? 0 : a.pitch - Math.atan2(a.vs, a.ias * 101) / RAD;

/* A/A, what the weapon adds (400 to 414). `cross` is the big gapped cross with a dot, `dia` the diamond, both where combat.js has them in degrees
   of the gun cross. With a lock the closing rate stands on the left and his range on the right, on a scale that is as long as it has to be:
   1, 5, 10 or 50 miles. The gun has two bars on it, the missiles their longest and their shortest shot. */
const GUNBARS = { 1: [.7, .4], 5: [.77, .48] }, r2 = v => Math.round(v * 100) / 100 || 0, spot = p => p && [r2(p.x), r2(p.y)];
function fight(S) {
  const w = S.sw.weaponSel, B = S.bvr, M = marks(S), f = target(S), d = {};
  if (!B) return d;
  if (w !== 'off') { d.w = { gun: 'G', sw: 'SW', sp: 'SP', ph: 'PH' }[w]; d.n = w === 'gun' ? Math.floor(roundsLeft(S) / 100) : left(S).length; }
  d.cross = spot(M.pipper || M.sees); d.dia = spot(M.scan || M.box || M.far);
  if (f && w !== 'off' && !(w === 'gun' && B.manual)) {
    const top = w === 'gun' && f.rng <= 1 ? 1 : [5, 10, 50].find(v => v >= f.rng) || 50;
    d.rate = Math.round(closure(S, f) / 10) * 10; d.top = top; d.rng = r2(f.rng); d.bars = w === 'gun' ? GUNBARS[top] || [] : shotRange(B);
  }
  /* in TWS AUTO a T at the height of the reticle says which way to turn, and only that (290) */
  if (!f && S.sw.radarMode === 'twsauto' && B.armed && (w === 'ph' || w === 'sp')) { const c = picture(S).find(k => k.prio === 1); if (c) d.turn = r1(clamp(c.az * .5, -4, 4)); }
  return d;
}
export function hudData(S) {
  if (!hudOn(S)) return { on: 0 };
  const a = S.air, m = S.sw.masterMode, d = { on: 1, m, pitch: r1(a.pitch * 2) / 2, bank: r1(((a.bank + 180) % 360 + 360) % 360 - 180) };
  if (m !== 'aa') d.hdg = r1(((a.hdg % 360) + 360) % 360);
  if (m === 'to' || m === 'ldg') d.vs = Math.round(clamp(a.vs, -1900, 1900) / 20) * 20;
  if (m === 'ldg' || m === 'ag') { d.alt = Math.round(Math.max(0, a.alt - (m === 'ldg' ? a.ground : 0)) / 10) * 10; d.vv = r1(below(a)); }
  if (m === 'aa' || m === 'ag') d.adl = 1;
  if (m === 'aa') Object.assign(d, fight(S));
  if (m === 'ag' && S.strike) attack(S, d);
  return d;
}
/* ---------------- A/G, in a drill at the ground ---------------- pages 360 to 366. Everything in degrees of the gun cross, from strike.js */
function attack(S, d) {
  const a = S.air, M = sight(S), w = S.sw.weaponSel, p = k => M[k] && [r2(M[k].x), r2(M[k].y)];
  Object.assign(d, { pitch: r2(a.pitch), bank: r2(((a.bank + 180) % 360 + 360) % 360 - 180), alt: Math.round(Math.max(0, a.alt) / 100) * 100 });
  d.ag = { word: w === 'off' ? 'ORD' : w === 'gun' ? 'G' : w.toUpperCase(), ...(w === 'gun' ? { n: Math.floor(counted(S) / 100) } : w === 'off' ? {} : { n: S.bvr ? left(S).length : 2 }) };
  if (M) for (const k of ['vv', 'line', 'pipper', 'pull', 'diamond', 'lower', 'upper', 'point']) if (M[k]) d.ag[k] = p(k);
  if (M && M.point) d.ag.close = M.close;
}
function ground(c, d) {
  const D = CAM.deg, A = d.ag, b = d.bank * RAD, down = [Math.sin(b), Math.cos(b)];                  // on the canvas, y down: the way to the ground
  const flat = (x, y, dx) => { c.save(); c.translate(x, y); c.rotate(-b); line(c, -dx, 0, dx, 0); c.restore(); };
  /* the ladder, every 5 degrees and one to one with the world */
  c.save(); c.translate(CAM.x, CAM.y); c.rotate(-b);
  for (let p = -90; p <= 90; p += 5) {
    const y = (d.pitch - p) * D; if (y < -100 || y > 250) continue;
    for (const s of [-1, 1]) {
      if (p < 0) for (const x of [28, 46, 64]) line(c, s * x, y, s * (x + 11), y); else line(c, s * (p ? 28 : 28), y, s * (p ? 75 : 110), y);
      if (p) say(c, (p > 0 ? '+' : '-') + Math.abs(p), s * 86, y + 6, 10);
    }
  }
  c.restore();
  /* the heading, 2.3 degrees of the glass to ten of heading */
  for (let k = Math.ceil((d.hdg - 12) / 5) * 5; k <= d.hdg + 12; k += 5) {
    const X = CAM.x + (k - d.hdg) * .23 * D, Y = CAM.y - .3 * D;
    if (k % 10) dot(c, X, Y - 2); else { line(c, X, Y - 5, X, Y); say(c, String(((k / 10) % 36 + 36) % 36), X, CAM.y - 1.1 * D, 13.5); }
  }
  /* the height, thousands of feet: eight dots, 0 to 14, and a caret that goes on up out of the scale */
  const X = CAM.x + 5.1 * D, Y = k => CAM.y + (9.2 - k * .425) * D;
  for (let k = 0; k <= 14; k += 2) dot(c, X, Y(k));
  say(c, '10', X + 8, Y(10), 13.5, 'left'); say(c, '0', X + 8, Y(0), 13.5, 'left');
  { const y = Y(Math.min(d.alt / 1000, 22)); line(c, X - 16, y - 5.5, X - 8, y, X - 16, y + 5.5); }
  mid(c, A.word, 0, -7.8); if (A.n !== undefined) mid(c, A.n, 0, -8.75);
  if (A.vv) { const [x, y] = at(...A.vv); ring(c, x, y, .35 * D); c.save(); c.translate(x, y); c.rotate(-b); line(c, -.85 * D, 0, -.35 * D, 0); line(c, .35 * D, 0, .85 * D, 0); line(c, 0, -.35 * D, 0, -.65 * D); c.restore(); }
  /* the bomb fall line: from 4 degrees above the gun cross to 12.7 under it, with a gap where the pipper lies on it */
  if (A.line) {
    const [x, y] = at(...A.line), t = (CAM.y - y) / down[1], from = t - 4 * D, to = t + 12.7 * D, seg = (a, z) => { if (z > a) line(c, x + down[0] * a, y + down[1] * a, x + down[0] * z, y + down[1] * z); };
    if (A.pipper) { const [px, py] = at(...A.pipper), q = (px - x) * down[0] + (py - y) * down[1]; seg(from, Math.min(to, q - .25 * D)); seg(Math.max(from, q + .25 * D), to); } else seg(from, to);
  }
  if (A.pipper && A.pipper[1] > -12.7) { const [x, y] = at(...A.pipper); c.save(); c.translate(x, y); c.rotate(-b); for (const s of [-1, 1]) line(c, s * .55 * D, 0, s * 1.75 * D, 0); c.restore(); }
  if (A.pull) { const [x, y] = at(...A.pull); c.save(); c.translate(x, y); c.rotate(-b); const q = .9 * D, h = .6 * D; line(c, -q, -h, -q, 0, q, 0, q, -h); c.restore(); }
  /* the impact point of rockets and gun (370, 372): far off a diamond with a dot in it and three arms, near enough the diamond goes and a cross is left */
  if (A.point && A.point[1] > -12.7) {
    const [x, y] = at(...A.point), q = .6 * D; c.save(); c.translate(x, y); c.rotate(-b); dot(c, 0, 0);
    for (const [u, v, long] of [[1, 0, 1.7], [-1, 0, 1.7], [0, -1, 1.7], [0, 1, .9]]) line(c, u * q, v * q, u * long * D, v * long * D);
    if (!A.close) { c.beginPath(); c.moveTo(0, -q); c.lineTo(q, 0); c.lineTo(0, q); c.lineTo(-q, 0); c.closePath(); c.stroke(); }
    c.restore();
  }
  /* cut off at the lower edge it looks like a peaked roof (366) */
  if (A.diamond) { const [x, y] = at(A.diamond[0], Math.max(A.diamond[1], -12.4)), q = .6 * D; c.beginPath(); c.moveTo(x, y - q); c.lineTo(x + q, y); c.lineTo(x, y + q); c.lineTo(x - q, y); c.closePath(); c.stroke(); }
  for (const [k, w] of [['lower', .6], ['upper', .9]]) if (A[k] && A[k][1] > -13 && A[k][1] < 5) flat(...at(...A[k]), w * D);
}

const dot = (c, x, y) => { c.beginPath(); c.arc(x, y, 1.1, 0, 7); c.fill(); };

function ladder(c, d) {
  const wide = d.m === 'aa' || d.m === 'cruise', step = wide ? 30 : 5, per = wide ? 4.2 : 15.2;
  c.save(); c.translate(RET.x, RET.y); c.rotate(-d.bank * RAD);
  for (let p = -90; p <= 90; p += step) {
    const y = (d.pitch - p) * per; if (Math.abs(y) > 185) continue;
    for (const s of [-1, 1]) {
      if (p < 0) for (const x of [9, 30, 51]) line(c, s * x, y, s * (x + 12), y); else line(c, s * 9, y, s * 63, y);
      if (p) say(c, (p > 0 ? '+' : '-') + Math.abs(p), s * 68, y + 6, 9.5);
    }
  }
  c.restore();
}
/* dots up a line, a word at some of them, and a caret at the value: `per` pixels to one */
function upright(c, x, side, marks, y, v) {
  for (const [at, word] of marks) { dot(c, x, y(at)); if (word) say(c, word, x + side * 7, y(at), 13.5, side < 0 ? 'right' : 'left'); }
  const Y = y(v), q = x - side * 8; line(c, q - side * 8, Y - 5.5, q, Y, q - side * 8, Y + 5.5);
}

/* this HUD's own letters, where they are not the usual ones: 4 wide and 6 high */
const OWN = { G: [3.4, 0, .6, 0, 0, .8, 0, 5.2, .6, 6, 4, 6, 4, 3, 2.6, 3], 5: [0, 0, 0, 2.4, 3, 2.4, 4, 3.2, 4, 5.2, 3.2, 6, 1.6, 6], 4: [0, 0, 0, 4.3, 4, 4.3, 4, 0, 4, 6],
  S: [4, .7, 3.4, 0, .5, 0, .1, .6, 3.9, 5.2, 3.6, 6, 0, 6], W: [0, 0, 0, 5.2, .5, 6, 1.5, 6, 2, 5.3, 2, 2.6, 2, 5.3, 2.5, 6, 3.5, 6, 4, 5.2, 4, 0], P: [0, 6, 0, 0, 3.4, 0, 4, .7, 4, 2.6, 3.4, 3.2, 0, 3.2], H: [0, 0, 0, 6, 0, 3, 4, 3, 4, 0, 4, 6] };
const at = (x, y) => [CAM.x + x * CAM.deg, CAM.y - y * CAM.deg];
/* words 0.77 degrees high; x, y the middle of the left end, or of the right one */
function big(c, s, x, y, right, w = .66 * .77 * CAM.deg) {
  const h = .77 * CAM.deg, gap = h * .28, all = [...String(s)]; let [X, Y] = at(x, y); X -= right ? all.length * (w + gap) - gap : 0;
  for (const ch of all) {
    const p = OWN[ch], low = ch === '1' && all.length > 1;                    // the 1 of the 10 is a short one
    if (p) line(c, ...p.map((v, i) => i % 2 ? Y - h / 2 + v * h / 6 : X + v * w / 4)); else { const k = low ? .66 : 1; text(c, ch, X + (low ? w * .35 : 0), Y + h / 2 - h * k, { h: h * k, w: w * k, width: 1.9 }); }
    X += w + gap;
  }
}
const mid = (c, s, x, y) => { const h = .77 * CAM.deg, w = h * (String(s).length > 1 ? 1 : .66), n = String(s).length * (w + h * .28) - h * .28; big(c, s, x - n / 2 / CAM.deg, y, 0, w); };
function weapons(c, d) {
  const D = CAM.deg;
  if (d.w) { mid(c, d.w, 0, -7.55); mid(c, d.n, 0, -8.5); }
  if (d.dia) { const [x, y] = at(...d.dia), q = .59 * D; c.beginPath(); c.moveTo(x, y - q); c.lineTo(x + q, y); c.lineTo(x, y + q); c.lineTo(x - q, y); c.closePath(); c.stroke(); }
  if (d.cross) { const [x, y] = at(...d.cross); dot(c, x, y); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, x + u * .52 * D, y + v * .52 * D, x + u * 1.68 * D, y + v * 1.68 * D); }
  if (d.turn !== undefined) { const [x, y] = at(d.turn, -4.85); c.save(); c.translate(x, y); c.rotate(-d.bank * RAD); line(c, -.385 * D, 0, .385 * D, 0); line(c, 0, 0, 0, -.47 * D); c.restore(); }
  if (d.rng === undefined) return;
  for (let k = -2; k <= 10; k += 2) dot(c, ...at(-5, -4.85 + k * .485));
  big(c, 10, -5.25, 0, 1); big(c, 0, -5.25, -4.85, 1); big(c, '-2', -5.25, -5.82, 1);
  { const [x, y] = at(-4.7, clamp(-4.85 + d.rate * .00485, -6.2, .3)); line(c, x + .52 * D, y - .3 * D, x, y, x + .52 * D, y + .3 * D); }
  const one = d.top === 1, Y = v => one ? -1.86 - (1 - v) * 9.45 : -9.7 * (1 - v / d.top);
  if (one) for (let k = 4; k <= 10; k++) dot(c, ...at(4.95, Y(k / 10))); else for (let v = d.top === 50 ? 10 : 1; v <= d.top; v += d.top === 50 ? 10 : 1) dot(c, ...at(4.95, Y(v)));
  big(c, d.top, 5.3, Y(d.top));
  for (const v of d.bars) { const [x, y] = at(5.2, v > d.top ? .6 : Y(v)); line(c, x, y, x + .53 * D, y); }
  { const [x, y] = at(4.62, Math.max(-11.3, Y(Math.min(d.rng, d.top)))); line(c, x - .48 * D, y - .27 * D, x, y, x - .48 * D, y + .27 * D); }
}
export function drawHud(c, d) {
  const { x, y } = RET;
  c.save(); c.beginPath(); path(c, GLASS); path(c, CAMERA); c.clip('evenodd');
  beam(c, GREEN, 1.9, 0); c.shadowColor = 'rgba(0,50,34,.8)'; c.shadowBlur = 3;
  /* the aircraft reticle */
  for (const s of [-1, 1]) line(c, x + s * 29, y, x + s * 9, y, x + s * 9, y + 8);
  dot(c, x, y);
  if (d.ag) ground(c, d); else ladder(c, d);
  if (d.adl) { line(c, CAM.x - 9.5, CAM.y, CAM.x + 9.5, CAM.y); line(c, CAM.x, CAM.y - 10.5, CAM.x, CAM.y + 10.5); }
  if (d.m === 'aa') weapons(c, d);
  if (d.hdg !== undefined && !d.ag) {
    const Y = y - 82; line(c, x - 4.5, Y + 13, x, Y + 4.5, x + 4.5, Y + 13);
    for (let k = Math.ceil((d.hdg - 17.5) / 5) * 5; k <= d.hdg + 17.5; k += 5) { const X = x + (k - d.hdg) * 3.6; if (k % 10) dot(c, X, Y - 1); else { line(c, X, Y - 3, X, Y + 3); say(c, String(((k / 10) % 36 + 36) % 36), X, Y - 13); } }
  }
  if (d.vs !== undefined) upright(c, x - 80, -1, [[1500], [1000, '+1'], [500], [0, '0'], [-500], [-1000, '-1'], [-1500]], v => y - v * .0265, d.vs);
  if (d.alt !== undefined && !d.ag) {
    const k = d.m === 'ag' ? 10000 : 1000, foot = y + 64;
    upright(c, x + 79, 1, [0, .2, .4, .6, .8, 1, 1.2, 1.4].map(v => [v, v === 0 ? '0' : v === 1 ? String(k / 1000) : '']), v => foot - v * 64, clamp(d.alt / k, 0, 1.5));
  }
  if (d.vv !== undefined && !d.ag) { const Y = CAM.y + d.vv * CAM.deg; ring(c, CAM.x, Y, 5.5); line(c, CAM.x - 13, Y, CAM.x - 5.5, Y); line(c, CAM.x + 5.5, Y, CAM.x + 13, Y); line(c, CAM.x, Y - 5.5, CAM.x, Y - 10); }
  c.restore();
}

/* the same in words */
function words(S) {
  if (S.sw.masterMode === 'ag' && S.strike) {
    const g = hudData(S).ag || {};
    return [g.word && g.word + (g.n === undefined ? '' : ' ' + g.n), g.point && g.point[1] > -12.7 && (g.close ? 'impact point: a cross' : 'impact point: a diamond'), g.pipper && g.pipper[1] > -12.7 && 'impact point on the bomb fall line', g.line && !g.pipper && 'bomb fall line', g.diamond && (S.strike.mark ? 'diamond on the designated spot' : S.g.slew < .1 ? 'diamond caged on the velocity vector' : 'diamond on the bomb fall line'), g.lower && 'lower solution cue', g.upper && 'upper solution cue'];
  }
  const d = S.sw.masterMode === 'aa' ? fight(S) : {}, M = marks(S);
  return [d.w && `${d.w} ${d.n}`, d.cross && S.sw.weaponSel === 'gun' && (S.bvr.manual ? 'fixed pipper, manual' : 'computed pipper'), d.dia && (M.scan ? 'the diamond is searching' : M.box ? 'diamond on the target' : 'diamond for 2,000 ft'),
    d.rng !== undefined && `range ${d.rng.toFixed(1)} nm, closing at ${d.rate} kt`];
}
const MODE = { to: 'T.O.', cruise: 'CRUISE', aa: 'A/A', ag: 'A/G', ldg: 'LDG' };
const hud = { id: 'hudMain', view: 'hud', kind: 'inst', name: 'HUD', x: 722, y: 0, w: 460, h: 466, data: hudData, draw: (c, d) => { if (d.on) drawHud(c, d); },
  read(S) {
    if (!hudOn(S)) return 'dark';
    const a = S.air, p = Math.round(a.pitch), b = Math.round(((a.bank + 180) % 360 + 360) % 360 - 180);
    return [MODE[S.sw.masterMode], S.sw.masterMode === 'aa' ? '' : 'heading ' + String(Math.round(((a.hdg % 360) + 360) % 360) % 360).padStart(3, '0'), `pitch ${p > 0 ? '+' : ''}${p}°`, b ? `bank ${Math.abs(b)}° ${b < 0 ? 'left' : 'right'}` : 'wings level', ...words(S)].filter(Boolean).join(', ');
  } };

/* ---------------- the pilot's threat lamps, right of the glass ---------------- SAM, AAA, AI and one without a word, top to bottom (430). AI is lit,
   and steady, while a fighter's radar has him, and SAM while one on the ground has (398). `y`: the middle of it */
const lamp = (id, word, y, lit, says) => ({ id, view: 'hud', kind: 'inst', name: word + ' THREAT LAMP', x: 1247, y: y - 11, w: 36, h: 23, data: S => ({ on: lit(S) ? 1 : 0 }),
  draw(c, d) {
    if (!d.on) return;
    c.save(); c.translate(1265.5, y); c.scale(1.7, 1);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 9); g.addColorStop(0, 'rgb(236,30,34)'); g.addColorStop(.5, 'rgb(196,20,26)'); g.addColorStop(1, 'rgba(90,6,10,0)');
    c.fillStyle = g; c.fillRect(-10, -8, 20, 16); c.restore();
    c.strokeStyle = 'rgb(58,4,8)'; text(c, word, 1265.5, y - 4.5, { h: 9, w: 6.5, gap: 2.5, width: 1.5, align: 'center' });
  }, read: S => lit(S) ? says : 'out' });
const threat = lamp('hudAi', 'AI', 429, S => threats(S).some(t => t.lock && !t.sam), 'lit: a fighter has his radar locked on you');
const sam = lamp('hudSam', 'SAM', 393, S => threats(S).some(t => t.lock && t.sam), 'lit: a site on the ground has its radar locked on you');

/* ---------------- the legends on the armament panel are lamps, and dead without power ---------------- */
const noAcm = { id: 'noAcm_hud', view: 'hud', kind: 'inst', deco: true, name: '', art, x: 868, y: 602, w: 272, h: 126, data: S => ({ dark: !S.power }), draw(c, d, A) { if (d.dark) A.face('dark'); } };

/* the hit, when it is under you */
const hit = spotter({ id: 'hudHit', view: 'hud', box: [1300, 40, 560, 315], far: 700, up: 260, stay: 30, guns: true, when: S => S.air.pitch > -8 });

export const gauges = [
  out, hud,
  again('hudVdi', 'scVdi', { deco: false, clip: TUBE }),
  { ...again('hudRwr', 'scRwr', { deco: false }), near: S => S.strike ? 300 : 0 },
  ...['1A', '1B', '3', '4', '5', '6', '8B', '8A'].map(n => again('hudSta' + n, 'flSta' + n, { deco: false })),
  again('hudAcm', 'dgAcm', { deco: false }), threat, sam,
  again('hudAsi', 'inAsi', { deco: false }), again('hudAlt', 'inAlt', { deco: false }),
  ...Object.entries({ Vsi: 'inVsi', Ralt: 'ndRadalt', Sai: 'inSai', Bdhi: 'inBdhi', G: 'inG', Aoa: 'inAoa', Sweep: 'inSweep', Gear: 'dgGear', Fuel: 'dgFuel', Turn: 'dgTurn', UhfA: 'scUhfA', Vuhf: 'scVuhf' }).map(([k, v]) => again('hud' + k + '_d', v)),
  again('hudRpm_d', 'tapeRpm', { clip: TAPE }), again('hudTit_d', 'tapeTit', { clip: TAPE2 }),
  /* two dials in one picture there, and set further apart here */
  again('hudNozL_d', 'dgNoz', { clip: [[500, 1028], [556, 1028], [556, 1080], [500, 1080]] }), again('hudNozR_d', 'dgNoz', { at: 'dgNozR', clip: [[557, 1022], [614, 1022], [614, 1080], [557, 1080]] }),
  noAcm, hit, tald,
];
