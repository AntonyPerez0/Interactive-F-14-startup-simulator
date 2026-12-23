/* ============================================================
   F-4E · THE DISPENSERS AND THE LEFT WALL, BACK SEAT
   The two lights of the AN/ALE-40, both lit in the photo, and the two dials beside it.

   Both dials are seen at a slant: PLANE is how a flat dial of radius 1 lies in the photo, fitted
   to the outer ends of the printed marks. A needle is turned flat and then laid in.
   ============================================================ */
import { art } from './wlwall.art.js';
import { cabinAlt } from '../systems.js';

const VIEW = 'wlwall', RAD = Math.PI / 180, r2 = v => Math.round(v * 100) / 100;
const inst = o => ({ view: VIEW, kind: 'inst', art, ...o });
const deco = o => inst({ deco: true, ...o });

/* the lights were photographed lit; one that is out gets its dark glass */
const LIGHTS = [['chaffLt', 'CHAFF', 'chaffOut'], ['flareLt', 'FLARE', 'flareOut']];
const lights = inst({
  id: 'wAleLts', name: 'CHAFF AND FLARE LIGHTS', x: 993, y: 670, w: 80, h: 160,
  data: S => ({ chaffLt: S.caution.chaffLt ? 1 : 0, flareLt: S.caution.flareLt ? 1 : 0 }),
  draw(c, d, A) { for (const [k, , out] of LIGHTS) if (!d[k]) A.face(out); },
  read: S => LIGHTS.filter(k => S.caution[k[0]]).map(k => k[1]).join(', ') || 'dark',
});

/* laid in: x and y are the pivot, and the needle on the flat sheet points along its first axis at nought */
const laid = (c, [ax, ay, bx, by], [x, y], turn, fn) => {
  c.save(); c.translate(x, y); c.transform(ax, ay, bx, by, 0, 0); c.rotate(turn * RAD); fn(); c.restore();
};

/* ---------------- liquid oxygen ---------------- 18 degrees a litre; the photo has it at 9.8 */
const LOX = [-71.98, 12.88, -6.72, -42.34], LOX_AT = [660.8, 816.3], LOX_HOME = 9.78;
const lox = deco({
  id: 'lox_wlwall', name: 'LIQUID OXYGEN', x: 582, y: 762, w: 160, h: 98,
  data: S => ({ v: S.rear ? 9 : 0 }), smooth: { v: 4 },
  draw(c, d, A) {
    A.face('lox');
    laid(c, LOX, LOX_AT, (d.v - LOX_HOME) * 18.05, () => {
      const [a, b, p, q] = LOX, k = 1 / (a * q - b * p);
      c.transform(q * k, -b * k, -p * k, a * k, 0, 0); c.translate(-LOX_AT[0], -LOX_AT[1]);
      A.put('loxN');
    });
  },
  read: S => S.rear ? '9 litres' : 'no power',
});

/* ---------------- cabin altitude ---------------- 6 degrees a thousand feet
   The needle was behind the knob in front of the dial, so this one is drawn, with its measurements from
   guide page 731. The glass ends at the rim, and the knob stands in front of it. */
const CAB = [15.85, 47.05, -76.17, 13.94], CAB_AT = [874.1, 837.5];
const cabin = deco({
  id: 'cabin_wlwall', name: 'CABIN PRESSURE ALTITUDE', x: 786, y: 768, w: 172, h: 106,
  data: S => ({ v: r2(cabinAlt(S) / 1000) }), smooth: { v: 5 },
  draw(c, d, A) {
    A.face('cab');
    c.save();
    c.beginPath(); c.moveTo(786, 768); c.lineTo(958, 768); c.lineTo(958, 838); c.lineTo(931, 855); c.lineTo(908, 863); c.lineTo(893, 866.8); c.lineTo(878.5, 868.6);
    c.lineTo(873.5, 861.5); c.lineTo(866, 861.5); c.lineTo(852, 870); c.lineTo(838, 868.8); c.lineTo(818, 862.5); c.lineTo(786, 840); c.closePath(); c.clip();
    laid(c, CAB, CAB_AT, d.v * 6, () => {                  // its root is as black as the dial and hides the lettering
      const root = c.createLinearGradient(0, -.062, 0, .062);
      for (const [at, o] of [[0, 0], [.22, 1], [.78, 1], [1, 0]]) root.addColorStop(at, `rgba(33,37,46,${o})`);
      c.fillStyle = root; c.fillRect(.05, -.062, .36, .124);
      c.lineJoin = 'round';
      for (const [w, o] of [[.03, .3], [.014, .5], [0, 1]]) {
        c.fillStyle = c.strokeStyle = `rgba(150,155,162,${o})`; c.lineWidth = w;
        c.beginPath(); c.moveTo(.405, -.036); c.lineTo(.8, -.004); c.lineTo(.8, .004); c.lineTo(.405, .036); c.closePath();
        if (w) c.stroke(); else c.fill();
      }
    });
    c.restore();
  },
  read: S => `${(Math.round(cabinAlt(S) / 100) * 100).toLocaleString('en-US')} ft`,
});

export const gauges = [lights, lox, cabin];
