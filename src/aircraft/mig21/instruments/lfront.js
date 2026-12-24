/* ============================================================
   MIG-21BIS · INSTRUMENTS · GEAR AND LEFT FRONT
   The lights of the wheels, the green STAB light and the lamp on the canopy rail. The rest is here
   only to look right: airspeed, altimeter and radar altimeter at the edge, the oxygen dials, the
   throttle, and five switches that are worked in other pictures.

   The dials are seen at a steep angle. `E` is what a round dial became in the photo, `p` where the needle is
   pinned, and the angles of the scales are those on the round dial, clockwise from its own top,
   measured on the printed marks. The needles hang above the marks and are seen from the left, so their
   scales were worked out for the tip to stand on the printed mark, not for the pin to lie in the middle.

   The throttle stands at MIN in the photo. Its other places are cut-outs of the same grip, turned on the
   lever's own axis, which was found from ten pictures of it. An instrument lies above every switch, so the lever
   of the wheels is laid down once more over the lights it hangs in front of.
   ============================================================ */
import { art } from './lfront.art.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';
import { LENS, gearLts, lens } from './glass.js';

const view = 'lfront', RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
const deco = o => ({ view, kind: 'inst', deco: true, art, ...o });

/* ---------------- a needle, turned in the plane of its dial ---------------- */
const turned = (c, [x, y], [a, b, d, e], deg, fn) => {
  const k = a * e - b * d;
  c.save(); c.translate(x, y); c.transform(a, b, d, e, 0, 0); c.rotate(deg * RAD); c.transform(e / k, -b / k, -d / k, a / k, 0, 0); c.translate(-x, -y); fn(); c.restore();
};
const angle = (h, v) => h.turn ? Math.floor(v / h.turn) * 360 + angleOf(h.scale, v - Math.floor(v / h.turn) * h.turn) : angleOf(h.scale, v);
const dial = g => deco({ id: g.id, name: g.name, x: g.x, y: g.y, w: g.w, h: g.h,
  data: S => Object.fromEntries(g.hands.map((h, i) => ['a' + i, r1(angle(h, h.value(S)))])),
  smooth: Object.fromEntries(g.hands.map((h, i) => ['a' + i, 5])),
  draw(c, d, A) {
    if (g.clip) { c.beginPath(); g.clip.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip(); }
    A.face(g.face);
    g.hands.forEach((h, i) => turned(c, g.p, g.E, d['a' + i] - h.home, () => { (h.root || []).forEach(([dx, dy]) => A.put(h.put, { dx, dy })); A.put(h.put); }));
    (g.over || []).forEach(n => A.put(n));
  },
  read: g.read });

/* km/h, once round for 1000; it only leaves the 0 at a hundred */
const ASI = [[0, 2.3], [50, 18.5], [100, 34.8], [150, 50.0], [200, 65.7], [250, 82.5], [300, 99.5], [350, 116.4], [400, 134.4], [450, 152.7], [500, 171.1], [550, 191.0], [600, 210.9], [650, 229.9], [700, 250.4], [750, 269.8], [800, 289.4], [850, 308.6], [900, 327.8], [950, 346.0], [1000, 362.3]];
const asi = dial({ id: 'asi_lfront', name: 'AIRSPEED', x: 1700, y: 0, w: 220, h: 390, p: [1848.5, 183.3], E: [.5451, -.1072, .1446, .8842], face: 'asi',
  clip: [[1700, 0], [1872, 0], [1886, 40], [1902, 60], [1894, 72], [1894, 92], [1902, 108], [1920, 119], [1920, 390], [1700, 390]],      // the knob in the corner stands in front of the glass
  hands: [{ put: 'asiN', home: -143, scale: ASI, turn: 1000, value: S => { const v = own.kmh(S); return v < 90 ? 0 : v < 110 ? (v - 90) * 5.5 : v; } }], read: S => own.kmh(S).toFixed(0) + ' km/h' });

/* the long needle once round for 1000 m, the short one km */
const ALT = [[0, 4.3], [100, 37.4], [200, 69.5], [300, 101.7], [400, 135.2], [500, 170.5], [550, 188.8], [600, 208.8], [650, 229.7], [700, 251.1], [750, 270.9], [800, 291.0], [850, 310.9], [900, 329.5], [950, 347.0], [1000, 364.3]];
const KM = [[0, 7.5], [5, 58.5], [10, 99.1], [15, 149.8], [20, 212.5], [25, 287.1], [30, 350.4]];
const alt = dial({ id: 'alt_lfront', name: 'ALTIMETER', x: 1640, y: 391, w: 250, h: 345, p: [1762.9, 554.4], E: [.4702, .0074, .1402, .792], face: 'alt', over: ['altKnob'],
  hands: [{ put: 'altS', home: 66.6, scale: KM, value: S => own.metres(S) / 1000 }, { put: 'altL', home: -24.2, scale: ALT, turn: 1000, value: own.metres }], read: S => own.metres(S).toFixed(0) + ' m' });

/* over 600 m its needle hangs at the foot, as photographed; without power it lies at 0 */
const RALT = [[0, -124.8], [10, -103.3], [20, -86.8], [30, -67.4], [40, -52.6], [50, -31.5], [60, -21.4], [70, -7.4], [80, -2.1], [90, 6.8], [100, 11.7], [200, 44.4], [300, 74.7], [400, 93.4], [600, 117.3], [640, 183.6]];
const ralt = dial({ id: 'ralt_lfront', name: 'RADAR ALTIMETER', x: 1570, y: 712, w: 220, h: 308, p: [1673.4, 857.2], E: [.4218, .0822, .116, .7304], face: 'ralt', over: ['raltDisc', 'raltKnob'],
  hands: [{ put: 'raltN', home: 183.6, root: [[5, -13]], scale: RALT, value: S => own.radAltOn(S) ? own.height(S) : 0 }], read: S => own.radAltOn(S) ? own.height(S).toFixed(0) + ' m' : 'no power' });

/* ---------------- oxygen ---------------- the lungs are white while they are open; the lower needle lies at 0 in a dead jet */
const lungs = deco({ id: 'lungs_lfront', name: 'OXYGEN', x: 950, y: 420, w: 165, h: 375, data: S => ({ open: own.breath(S), on: S.power ? 1 : 0 }),
  draw(c, d, A) { if (!d.open) A.face('lungs'); if (!d.on) A.face('oxy'); }, read: S => own.breath(S) ? 'open' : 'shut' });

/* ---------------- switches of other pictures ---------------- */
const small = deco({ id: 'small_lfront', name: 'SPS and ARU', x: 150, y: 270, w: 360, h: 170, data: S => ({ sps: S.sw.spsSw, aru: S.sw.aruMode }),
  draw(c, d, A) { if (d.sps === 'manual') A.put('spsM'); if (d.aru === 'manual') A.put('aruM'); }, read: S => S.sw.spsSw });
const FLAPS = ['flapUp', 'flapTo', 'flapLand'];
const flaps = deco({ id: 'flaps_lfront', name: 'FLAPS', x: 0, y: 960, w: 330, h: 120, data: S => Object.fromEntries(FLAPS.map(k => [k, S.sw[k]])),
  draw(c, d, A) { FLAPS.forEach(k => { if (d[k] === 'in') { A.face(k); A.put(k + 'C', { dx: 4, dy: 13 }); } }); }, read: S => FLAPS.find(k => S.sw[k] === 'in') || 'none' });

/* The photo has the red cover of the JATO button up and channel 1 in the window: the other two pictures of this wall have the cover shut and channel 8 */
const agree = deco({ id: 'agree_lfront', name: 'JATO COVER AND CHANNEL', x: 268, y: 626, w: 800, h: 290, data: () => ({}), draw(c, d, A) { A.face('guard'); A.face('channel'); }, read: () => 'shut' });

/* where each cut-out of the throttle belongs: how far it lies from its place on the sheet they were cut from */
const STAND = { off: [243, 629], past: [-30, 568], taxi: [-253, 470], lnd: [-503, 431], final: [-864, 422], mil: [632, -7], afb: [272, -1] };
const throttle = deco({ id: 'throttle_lfront', name: 'THROTTLE', x: 240, y: 410, w: 930, h: 650, data: S => ({ at: S.sw.throttle }),
  draw(c, d, A) { const at = STAND[d.at]; if (!at) return; A.face('quadrant'); A.put('thr_' + d.at, { dx: at[0], dy: at[1] }); }, read: S => S.sw.throttle });

/* ---------------- the lever of the wheels, in front of its lights ---------------- */
const gearGrip = deco({ id: 'gearGrip_lfront', name: 'GEAR LEVER', x: 1410, y: 440, w: 150, h: 300, data: S => ({ at: S.sw.gearLever }),
  draw(c, d, A) { if (d.at === 'down') A.put('gearD'); else if (d.at === 'neutral') A.put('gearN'); }, read: S => S.sw.gearLever });

export const gauges = [asi, alt, ralt, agree, lungs, small, flaps, throttle,
  gearLts({ id: 'gearLts', view, name: 'WHEELS AND FLAPS', behind: null }), gearGrip,
  lens({ id: 'stabLt', view, name: 'AUTOPILOT STAB LIGHT', items: LENS.stab_lfront }),
  lens({ id: 'seal_lfront', view, deco: true, items: LENS.seal_lfront }),
  { ...lens({ id: 'rsbn_lfront', view, deco: true, items: LENS.rsbn_lfront }), art, draw(c, d, A) { if (d.on[0] === '1') A.face('rsbn'); } },        // lit as the picture beside this one shows them
];
