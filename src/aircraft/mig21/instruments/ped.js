/* ============================================================
   MIG-21BIS · INSTRUMENTS · THE PEDESTAL
   Volts, oil pressure, the pylon lights and the brakes. Round them, only to look right: the
   clock, the hydraulic dial, the edge of the fuel gauge, the battery's charge, the pressure
   in the cabin and the lamp of the gyros.

   The dials are seen at a slant, so a round face is a leaning oval. `lean` is that oval as a
   matrix, fitted to each bezel: a needle is turned in the plane of its face, and gets longer
   and shorter as it goes round. Every angle here is one on the round face, clockwise from its
   top, worked out from the printed marks as they stand in the photo. A blue bolt that sticks
   up in front of a dial is laid over its needle again.
   ============================================================ */
import { art } from './ped.art.js';
import { angleOf } from '../../kit/dials.js';
import { storeLts } from './glass.js';
import * as own from '../systems.js';

const view = 'ped', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const say = (v, dp, unit) => v.toFixed(dp).replace(/^-0$/, '0') + unit;

/* turned by `deg` in the plane of a face that leans by [a, b, d], a symmetrical matrix, about p */
function turned(c, [x, y], [a, b, d], deg, paint) {
  const n = a * d - b * b;
  c.save(); c.translate(x, y); c.transform(a, b, b, d, 0, 0); c.rotate(deg * RAD); c.transform(d / n, -b / n, -b / n, a / n, 0, 0); c.translate(-x, -y); paint(); c.restore();
}
/* hands: the cut-out, where it turns, the angle it has in the photo, its marks, what it shows. `from` is where the cut-out was moved from, `back` lays it
   down once more that much nearer the middle, so that it is long enough at every angle. `under`: plates on the face that hide the feet of the needles */
const dial = ({ face, lean, hands, over = [], under = [], unit = '', dp = 0, ...g }) => ({
  view, kind: 'inst', art, ...g,
  data: S => Object.fromEntries(hands.map((h, i) => ['a' + i, r1(angleOf(h.scale, h.value(S)))])),
  smooth: Object.fromEntries(hands.map((h, i) => ['a' + i, 5])),
  draw(c, d, A) {
    if (face) A.face(face);
    c.save();
    under.forEach(p => { c.beginPath(); c.rect(g.x, g.y, g.w, g.h); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip('evenodd'); });
    hands.forEach((h, i) => turned(c, h.at, lean, d['a' + i] - h.home, () => {
      if (h.back) A.put(h.put, { dx: h.back[0], dy: h.back[1] });
      A.put(h.put, h.from && { dx: h.at[0] - h.from[0], dy: h.at[1] - h.from[1] });
    }));
    c.restore();
    over.forEach(p => A.put(p));
  },
  read: g.deco ? undefined : S => say(hands[0].value(S), dp, unit),
});

/* ---------------- volts and oil ---------------- */
const volt = dial({ id: 'volt', name: 'VOLTMETER', x: 870, y: 115, w: 130, h: 115, face: 'volt', lean: [.9323, .1133, .8103], over: ['postV'], unit: ' V', dp: 1,
  hands: [{ put: 'voltN', at: [934.8, 175.6], home: 116.9, value: S => S.volts, scale: [[0, -119], [5, -77.5], [10, -36.3], [15, 8.4], [20, 52.2], [25, 90.4], [30, 132.3]] }] });
const oil = dial({ id: 'oil', name: 'OIL PRESSURE', x: 608, y: 358, w: 128, h: 122, face: 'oil', lean: [.9035, .0946, .9072], unit: ' kg/cm\u00b2', dp: 1,
  hands: [{ put: 'oilN', at: [672, 428], home: 24.9, value: own.oil, scale: [[0, -53.9], [1, -37.1], [2, -21.8], [3, -6], [4, 9.3], [5, 23.2], [6, 37.3], [7, 50.9], [8, 65.4]] }] });

/* ---------------- the brakes ----------------
   Two needles, one for each wheel, each round a half of its own: they rest pointing away from each other */
const brakeP = dial({ id: 'brakeP', name: 'BRAKE PRESSURE', x: 796, y: 902, w: 168, h: 146, face: 'brake', lean: [.949, .0999, .804], over: ['postL', 'postR'], unit: ' kg/cm\u00b2',
  hands: [{ put: 'brakeL', at: [874, 974.5], home: -166.8, value: S => S.brake, scale: [[0, -166.8], [4, -124.6], [8, -74.3], [16, 11.9]] },
    { put: 'brakeR', at: [888, 973.3], home: 14.5, value: S => S.brake, scale: [[0, 14.5], [4, 54.1], [8, 103.3], [12, 153], [16, 190.7]] }] });

/* ---------------- only to look right ---------------- */
const deco = o => dial({ deco: true, ...o });
const hyd = deco({ id: 'hyd_ped', name: 'HYDRAULIC PRESSURE', x: 1462, y: 95, w: 268, h: 210, face: 'hyd', lean: [.9994, .0107, .795], over: ['postU'],
  under: [[[1495.3, 62.5], [1572.7, 79.0], [1556.8, 131.2], [1552.3, 136.2], [1544.7, 137.1], [1478.0, 122.4]], [[1613.4, 300.6], [1628.7, 253.5], [1633.0, 249.4], [1639.0, 249.1], [1701.4, 263.4], [1683.1, 317.0]]],
  hands: [{ put: 'hydU', back: [-12.3, -6.5], at: [1529.2, 111.4], home: 128.5, value: own.boosterP, scale: [[0, 210.9], [100, 169.3], [200, 128.5], [300, 85.7]] },
    { put: 'hydL', back: [1, 13], at: [1650.5, 273.6], home: -6, value: own.mainP, scale: [[0, -89], [100, -49.2], [160, -25.6], [200, -7.4], [240, 8.4], [300, 31.7]] }] });
/* its needle is out of the picture while there is more than two tons in the tanks: from the uncropped photo */
const fuel = deco({ id: 'fuel_ped', name: 'FUEL QUANTITY', x: 1770, y: 104, w: 150, h: 240, lean: [.9979, -.0253, .7005], over: ['hubF'],
  hands: [{ put: 'fuelN', at: [1950, 220], from: [1650, 220], home: 29.7, value: own.fuelShown, scale: [[0, -140.3], [1000, -85.5], [2000, -32.5], [3000, 14.9], [6000, 172]] }] });
const charge = deco({ id: 'charge_ped', name: 'BATTERY CHARGE', x: 838, y: 730, w: 186, h: 162, face: 'charge', lean: [.9365, .1139, .7959], over: ['postC'],
  hands: [{ put: 'chargeN', at: [933.7, 808.6], home: -14.1, value: S => S.power ? S.charge : 0, scale: [[0, -133.3], [1, -108.4], [2, -79.6], [3, -51.8], [4, -18.5], [5, 12.4], [7, 70.7], [8, 98.6], [9, 129.3], [10, 158.6]] }] });
const cabin = deco({ id: 'cabin_ped', name: 'CABIN PRESSURE', x: 558, y: 770, w: 180, h: 160, face: 'cabin', lean: [.917, .1237, .8156],
  hands: [{ put: 'cabinN', at: [658, 847], home: -98.6, value: S => own.canopySealed(S) ? clamp((S.air.alt - 6500) / 30000, 0, .3) : 0, scale: [[0, -98.6], [.1, -128.5], [.3, -193.9]] }] });

/* The clock. The minute hand is cut off by the top of the photo when it stands near the hour, so it comes from another one.
   The thin hand is a line: in the photo there is only the foot of it */
const FACE = [.9104, .1256, .8239], HUB = [693, 43];
const HOURS = [[0, 4.9], [4, 121.9], [5, 151.6], [6, 181.8], [7, 213.4], [8, 244.4], [9, 275.2], [12, 364.9]];
const clock = { id: 'clock_ped', name: 'CLOCK', view, kind: 'inst', deco: true, art, x: 545, y: 0, w: 300, h: 172,
  data: S => { const t = own.clock(S); return { h: r1(angleOf(HOURS, t.h)), m: r1(angleOf(HOURS, t.m / 5)), s: r1(angleOf(HOURS, Math.floor(t.s) / 5)) }; },
  draw(c, d, A) {
    A.face('clock');
    turned(c, HUB, FACE, d.h - 275.9, () => A.put('hourN'));
    turned(c, HUB, FACE, d.m - 4.9, () => A.put('minN', { dy: -200, sx: .95, sy: .95 }));
    c.save(); c.translate(...HUB); c.transform(FACE[0], FACE[1], FACE[1], FACE[2], 0, 0); c.rotate(d.s * RAD);
    c.fillStyle = 'rgb(118,121,114)'; c.beginPath(); c.moveTo(-1.5, -5); c.lineTo(1.5, -5); c.lineTo(.7, -132); c.lineTo(-.7, -132); c.closePath(); c.fill();
    c.fillStyle = 'rgb(8,8,8)'; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill(); c.restore();
  } };

/* the lamp of the gyros, dark in the photo; lit, it is one like it from guide page 98 */
const gyroLt = { id: 'gyro_ped', view, kind: 'inst', deco: true, name: 'GYRO LAMP', x: 1532, y: 12, w: 86, h: 86, art, data: S => ({ on: S.caution.cage ? 1 : 0 }), draw(c, d, A) { if (d.on) A.face('litGyro'); } };

/* the lamp of TACT DROP. It is red in the sun too; armed, three openings burn in it (guide page 231) */
const bombLt = { id: 'bombLt', view, kind: 'inst', name: 'BOMBS ARMED LAMP', x: 750, y: 390, w: 60, h: 56, art, data: S => ({ on: S.caution.armed ? 1 : 0 }), draw(c, d, A) { if (d.on) A.face('litBomb'); }, read: S => !S.power ? 'dark' : S.caution.armed ? 'red' : 'out' };

export const gauges = [volt, oil, storeLts({ id: 'stores', view, name: 'PYLON AND TANK LIGHTS' }), brakeP, bombLt,
  hyd, fuel, charge, cabin, clock, gyroLt];
