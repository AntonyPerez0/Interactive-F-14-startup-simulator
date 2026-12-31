/* ============================================================
   MIG-21BIS · INSTRUMENTS · RIGHT FRONT
   Only the three lamps of the radar panel are read here. The rest is there to look right: the dials at the
   right edge of the front panel, the air on the ledge, the words of the warning lights, and the
   switches of the wall panel, which are worked in the picture beside this one.

   The dials are seen from far to one side. K takes a point of the flat dial, its middle at 0,0 and
   the outer end of its marks at 1, into the photo; it was fitted to the printed marks, on the pixel or
   two. The hands stand a little above the plate, which the eye here sees as `off`. They were
   straightened, hub at the pivot and `R` pixels long to the marks, and are laid back so that, from here,
   they point at the mark of today's reading.
   Angles are clockwise on the flat dial. `over` is what stands in front of it: a stud, a knob, the hub.

   The photo has the wall panel switched on, all but the camera, and the navigation lights at DIM.
   What stands otherwise is laid over it: other DCS pictures of this panel, brought into line with
   this one, their levers turned to where this eye sees them (tools/photos/mig21/rfront-*.jpg). Of the ledge no
   other picture will do: those four lean as AUX INVERTER beside them does.
   ============================================================ */
import { art } from './rfront.art.js';
import { LENS, figures, fuelLts, leftLts, lens, warnLts } from './glass.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';

const view = 'rfront', RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
const deco = o => ({ view, kind: 'inst', deco: true, art, ...o });

/* one hand, `a` on the flat dial */
function hand(c, A, name, { K, off, R }, a) {
  const at = (x, y) => { const z = K[6] * x + K[7] * y + 1; return [(K[0] * x + K[1] * y + K[2]) / z + off[0], (K[3] * x + K[4] * y + K[5]) / z + off[1]]; };
  const s = Math.sin(a * RAD), k = Math.cos(a * RAD), far = .9, hub = at(0, 0), end = at(s * far, -k * far), e = .05;
  const m = at(s, -k), mx = m[0] - off[0] - hub[0], my = m[1] - off[1] - hub[1], f = Math.min(.81, Math.hypot(end[0] - hub[0], end[1] - hub[1]) / Math.hypot(mx, my));      // it points at the printed mark, and ends short of it
  const p = at(s * .5 + k * e, -k * .5 + s * e), q = at(s * .5 - k * e, -k * .5 - s * e), n = art.sprites[name];
  c.save();
  c.transform((p[0] - q[0]) / (2 * e * R), (p[1] - q[1]) / (2 * e * R), -mx * f / (far * R), -my * f / (far * R), hub[0], hub[1]);
  c.translate(-n[6], -n[7]); A.put(name); c.restore();
}
const dial = ({ hands, over, face, ...g }) => deco({ ...g,
  data: S => Object.fromEntries(hands.map(([, v, scale], i) => ['a' + i, r1(angleOf(scale || g.scale, v(S)))])), smooth: Object.fromEntries(hands.map((h, i) => ['a' + i, 5])),
  draw(c, d, A) { A.face(face); hands.forEach(([n], i) => hand(c, A, n, g, d['a' + i])); over.forEach(f => A.face(f)); } });

const rpm = dial({ id: 'rpm_rfront', name: 'R.P.M.', x: 196, y: 108, w: 230, h: 350, face: 'rpm', over: ['rpmOver'], K: [111.477, 19.58, 300.938, -19.201, 146.216, 296.413, .05069, .02136], off: [11.1, 1.6], R: 140,
  scale: [[0, 42.4], [110, 388.8]], hands: [['rpm2', own.n2], ['rpm1', own.n1]] });
/* it begins at 300. Below that the hand rests on the dot */
const egt = dial({ id: 'egt_rfront', name: 'EGT', x: 262, y: 496, w: 196, h: 270, face: 'egt', over: ['egtHub', 'egtOver'], K: [84.926, 43.629, 353.708, -37.879, 160.419, 635.66, .01808, .07868], off: [8.3, -7.7], R: 120,
  scale: [[0, 246.1], [290, 246.1], [300, 251.7], [400, 273.2], [500, 302.2], [600, 335.7], [700, 392.1], [800, 441.4], [900, 469.9]], hands: [['egt', own.egt]] });
const fuel = dial({ id: 'fuelG_rfront', name: 'FUEL QUANTITY', x: 294, y: 760, w: 190, h: 290, face: 'fuel', over: ['fuelHub', 'fuelOver'], K: [92.854, -1.376, 383.3, -2.423, 110.502, 902.438, .04524, .00078], off: [9.7, 4.3], R: 115,
  scale: [[0, 190], [6000, 509.8]], hands: [['fuel', own.fuelShown]] });
/* both hands stand at 13.3 in the photo. The one for the brakes stays there; the other goes down as the air is used */
const air = dial({ id: 'air_rfront', name: 'AIR PRESSURE', x: 916, y: 948, w: 190, h: 126, face: 'air', over: ['airHub'], K: [-68.851, -178.373, 1000.78, -38.208, -266.402, 1032.02, -.00769, -.2275], off: [12.2, -8], R: 85,
  scale: [[0, 201.5], [15, 442.7]], hands: [['air', S => S.air13]] });
/* only the point of one hand is in the picture, from 170 up */
const hyd = deco({ id: 'hyd_rfront', name: 'HYDRAULIC PRESSURE', x: 200, y: 1020, w: 90, h: 60,
  data: S => ({ a: r1(angleOf([[0, -150], [100, -95], [200, -35.6], [300, 7]], own.mainP(S))) }), smooth: { a: 5 },
  draw(c, d, A) { A.face('hyd'); if (d.a > -75) A.put('hyd', { rot: d.a + 32 }); } });

/* ---------------- the wall panel, and four switches of the ledge under it ---------------- */
const WALL = ['radioPwr', 'conePwr', 'hydPump', 'trimPwr', 'arcPwr', 'radAlt', 'rsbnPwr', 'gyroSel', 'fdsPwr', 'apPwr', 'apPitch', 'irHeat', 'mslArm', 'pyl12', 'pyl34', 'fltRec', 'gunPwr', 'sightPwr', 'srzoPwr', 'pumpDisp', 'pump1', 'pump3', 'gyro2'];
const NAV = { off: 'sw_navOff', normal: 'sw_navNormal', bright: 'sw_navBright' };
const wall = deco({ id: 'wall_rfront', name: 'WALL PANEL', x: 1196, y: 400, w: 716, h: 680,
  data: S => ({ up: WALL.map(id => S.sw[id] === 'off' || S.sw[id] === 'aux' ? 0 : 1).join(''), cam: S.sw.camPwr === 'on' ? 1 : 0, nav: S.sw.navLights }),
  draw(c, d, A) { WALL.forEach((id, i) => { if (d.up[i] === '0') A.face('sw_' + id); }); if (d.cam) A.face('sw_camPwr'); if (NAV[d.nav]) A.face(NAV[d.nav]); } });

/* TRANSP burns in the photo, and stays as it is while it burns. Out, it has the dark glass of COD */
const transp = deco({ id: 'transp_rfront', name: 'TRANSP', x: 1548, y: 836, w: 52, h: 50, data: S => ({ on: S.caution.iffTr ? 1 : 0 }), draw(c, d, A) { if (!d.on) A.face('transp'); } });

/* The other lamps, lit: the glass of one that burns in a photo, TRANSP here or OIL in the engine's (`red`), laid over theirs.
   `spots` has the glass of each in this photo: its middle, half its width and height, its lean. Out, the photo is right */
const GLASS = { lit: [18.5, 15.5, 24], red: [22.8, 23.6, 0] };
export const burning = (g, items, art, spots) => ({ ...g, art, draw(c, d, A) {
  items.forEach(({ k, ink }, i) => {
    if (d.on[i] !== '1' || !spots[k]) return;
    const [x, y, a, b, turn] = spots[k], name = ink === 'green' ? 'lit' : 'red', [w, h, lean] = GLASS[name], n = art.sprites[name];
    c.save(); c.translate(x, y); c.rotate(turn * RAD); c.scale(a / w, b / h); c.rotate(-lean * RAD); c.translate(-n[6], -n[7]); A.put(name); c.restore();
  });
} });

/* A channel in its window, in the figures of the guide's pictures: one thickness, round ends. `step` is one part along the wheel */
const WIDE = [13.2, 0, 12.4, 11.9, 13, 12.2, 12.8, 12, 12.6, 12.8];
export const wheel = (A, ch, [x, y]) => {
  const put = (n, at) => A.put('n' + n, { dx: at * x, dy: at * y }), last = ch % 10, w = 6.2 + WIDE[last];
  if (ch < 10) put(ch, 0); else { put(1, .8 - w / 2); put(last, .8 + (w - WIDE[last]) / 2); }
};
const IFF = LENS.iff_rfront.filter(i => i.k !== 'iffTr');
const only = f => (o, ...a) => f({ view, deco: true, ...o }, ...a);
export const gauges = [
  burning(lens({ id: 'radLts', view, deco: true, name: 'RADAR PANEL LAMPS', items: LENS.rad_rfront }), LENS.rad_rfront, art, { radLow: [771.2, 734.8, 14, 11.4, 12], radBeam: [863.6, 743.4, 14, 11.4, 12] }),
  wall, rpm, egt, fuel, air, hyd,
  only(warnLts)({ id: 'warn_rfront' }), only(leftLts)({ id: 'left_rfront', art, face: 'leftL' }), only(fuelLts)({ id: 'fuel_rfront', art, face: 'fuelL' }),
  burning(only(lens)({ id: 'oil_rfront', items: LENS.oil_rfront }), LENS.oil_rfront, art, { oilLt: [189.6, 316.4, 19.5, 30.5, 12] }),
  burning(only(lens)({ id: 'gyro_rfront', items: LENS.gyro_rfront }), LENS.gyro_rfront, art, { cage: [210, 992.5, 17.5, 26, 18] }),
  burning(only(lens)({ id: 'iff_rfront', items: IFF }), IFF, art, { iffDec: [1552, 987, 17.5, 14.6, 24] }), transp,
  /* the photo has channel 1 and code 2; the other code is the real 1 of the picture beside this one */
  { ...only(figures)({ id: 'channel_rfront', what: 'channel' }), art, draw(c, d, A) { if (d.n !== '1') { A.face('channel'); wheel(A, +d.n, [.936, .023]); } } },
  { ...only(figures)({ id: 'code_rfront', what: 'code' }), art, draw(c, d, A) { if (d.n === '1') A.face('one'); } },
];
