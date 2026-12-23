/* ============================================================
   F-4E · INSTRUMENTS · GEAR AND FLAPS
   The left sub-panel: the little windows for the wheels, slats and flaps, the two boost
   pump gauges and the stabilator trim. Around it, only to look right: liquid oxygen and
   oxygen pressure, the VOR frequency, the missile lights and the accelerometer at the edge.

   Every scale was measured off the printed marks, clockwise from the top of the picture.
   The photo was taken in the air with the wheels, slats and flaps up: in that state a
   window shows the bare photo, and in any other its word is wiped off and another put in.
   ============================================================ */
import { art } from './lsub.art.js';
import { needle } from '../../kit/needles.js';
import * as own from '../systems.js';

const view = 'lsub';

/* ---------------- the windows ---------------- */
const WHEELS = [['gL', 0, 0], ['gN', 51.2, 11.9], ['gR', 104.2, 23.9]];       // and how far each is from the first
const gearInd = { id: 'gearInd', view, kind: 'inst', name: 'LANDING GEAR WINDOWS', x: 1068, y: 36, w: 152, h: 72, art,
  data: S => ({ w: own.wheel(S) }),
  draw(c, d, A) {
    if (d.w === 'UP') return;
    for (const [face, dx, dy] of WHEELS) { A.face(face); A.put(d.w === 'DOWN' ? 'wheel' : 'pole', { dx, dy }); }
  },
  read: S => ({ DOWN: 'three wheels', '///': 'striped', UP: 'UP' })[own.wheel(S)] };

const slatFlap = { id: 'slatFlap', view, kind: 'inst', name: 'SLATS AND FLAPS WINDOWS', x: 952, y: 110, w: 96, h: 60, art,
  data: S => ({ s: own.slatsWord(S), f: own.flapsWord(S) }),
  draw(c, d, A) {
    if (d.s !== 'IN') { A.face('slat'); d.s === 'OUT' ? A.put('out') : A.put('poleS'); }
    if (d.f !== 'UP') { A.face('flap'); d.f === 'DN' ? A.put('dn') : A.put('poleS', { dx: 53.8, dy: 13 }); }
  },
  read: S => 'slats ' + own.slatsWord(S).replace('///', 'striped') + ', flaps ' + own.flapsWord(S).replace('///', 'striped') };

/* ---------------- boost pumps: psi x 10, nought at the right ---------------- */
const boost = (k, g) => needle({ view, w: 88, h: 88, art, unit: 'psi', ...g,
  hands: [{ put: g.face + 'n', home: g.home, scale: [[0, 90], [10, 152], [20, 215.5], [30, 286.4], [40, 353.2]], value: S => own.boost(S, k) }] });

/* ---------------- stabilator trim: a mark a unit, nought the long one in the middle ---------------- */
const stabTrim = needle({ id: 'stabTrim', view, name: 'STABILATOR TRIM', x: 912, y: 192, w: 96, h: 96, art, face: 'trim',
  hands: [{ put: 'trimN', home: 250.4, scale: [[0, 279.5], [1, 270.3], [2, 261.2], [3, 252.3], [4, 243.8], [5, 234.6]], value: S => S.trim }],
  on: S => S.power, rest: 0,
  read: S => !S.power ? 'no power' : S.trim.toFixed(1) + ' units nose down' });

/* ---------------- only to look right ---------------- */
/* The dial is seen from the side: towards nought the needle has to be shorter. */
const LOX = [[0, 281.3], [2, 310.8], [4, 351.5], [6, 403], [8, 443.6], [10, 471]];
const at = (scale, v) => { const i = Math.min(scale.length - 2, Math.max(0, scale.findIndex(([a]) => a > v) - 1)), [a, x] = scale[i], [b, y] = scale[i + 1]; return x + (y - x) * (v - a) / (b - a); };
const lox = { id: 'lox_lsub', view, kind: 'inst', deco: true, name: 'LIQUID OXYGEN', x: 1096, y: 436, w: 106, h: 90, art,
  data: S => ({ v: S.power ? 9 : 0 }),
  smooth: { v: 2 },
  draw(c, d, A) { const k = .83 + .013 * d.v; A.face('lox'); A.put('loxN', { rot: at(LOX, d.v) - 468.3, sx: k, sy: k }); },
  read: S => (S.power ? 9 : 0) + ' litres' };

const oxygen = needle({ id: 'oxyPsi_lsub', view, name: 'OXYGEN SUPPLY PRESSURE', x: 1028, y: 524, w: 78, h: 66, art, face: 'oxp', unit: 'psi',
  hands: [{ put: 'oxpN', home: 22.4, scale: [[0, -56.8], [80, 22.4]], value: S => S.sw.oxySup === 'on' ? 80 : 0 }] });
oxygen.deco = true;

const vor = { id: 'vor_lsub', view, kind: 'inst', deco: true, name: 'VOR FREQUENCY', x: 476, y: 986, w: 84, h: 78, art,
  data: S => ({ on: own.cni(S) && S.sw.navVol === 'on' }),
  draw(c, d, A) { if (!d.on) A.face('vor'); },
  read: S => own.cni(S) && S.sw.navVol === 'on' ? '108.00' : 'dark' };

/* the missile lights: the words were alight in the photo, and each was cut out of it as it was */
const LIGHTS = [['heat', 'heat1', 'HEAT'], ['r4', 'rdr4', 'RDR'], ['r3', 'rdr3', 'RDR'], ['r7', 'rdr7', 'RDR'], ['ctk', 'clTk', 'CL TK']];
const wpn = { id: 'wpn_lsub', view, kind: 'inst', deco: true, name: 'MISSILE STATUS LIGHTS', x: 1778, y: 100, w: 142, h: 180, art,
  data: S => ({ on: LIGHTS.map(l => S.caution[l[1]] ? 1 : 0).join('') }),
  draw(c, d, A) { A.face('wpn'); LIGHTS.forEach(([k], i) => { if (d.on[i] === '1') A.put('w_' + k); }); },
  read: S => LIGHTS.filter(l => S.caution[l[1]]).map(l => l[2]).join(', ') || 'all dark' };

/* the live needle, and the two that would stay at the most and the least so far: at one g */
const G = [[-4, 178], [-3, 205], [-2, 229.4], [-1, 252], [0, 272.4], [1, 293], [2, 314.3], [3, 336.2], [4, 358], [6, 414.8], [8, 454.4], [10, 491.8]];
const gMeter = needle({ id: 'gMeter_lsub', view, name: 'ACCELEROMETER', x: 1782, y: 636, w: 134, h: 126, art, face: 'g', unit: 'g', dp: 1,
  hands: [{ put: 'gMin', home: 181, scale: G, value: () => 1 }, { put: 'gMax', home: 93.2, scale: G, value: () => 1 }, { put: 'gNow', home: 282.6, scale: G, value: S => S.air.g }],
  read: S => S.air.g.toFixed(1) + ' g' });
gMeter.deco = true;

export const gauges = [
  gearInd, slatFlap,
  boost('L', { id: 'boostGL', name: 'LEFT BOOST PUMP PRESSURE', face: 'bL', home: 307.6, x: 1050, y: 158 }),
  boost('R', { id: 'boostGR', name: 'RIGHT BOOST PUMP PRESSURE', face: 'bR', home: 289.6, x: 1158, y: 186 }),
  stabTrim, lox, oxygen, vor, wpn, gMeter,
];
