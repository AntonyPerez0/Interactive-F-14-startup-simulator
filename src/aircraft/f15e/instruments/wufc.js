/* ============================================================
   F-15E · INSTRUMENTS · THE UPFRONT CONTROL OF THE REAR SEAT
   The UFC is what a checklist looks at here. Round the edge, only to look right: the
   corners of the two displays above it, the fuel gauge and a slice of the altimeter.
   The clock is left as it was photographed.

   `wufc-clean` is this photo with everything burned in taken off. The red glass of the
   UFC looks the same with the power off (guide page 160): only the letters go.
   A dial is seen from the side: `E` makes a round one into what the photo shows, `p` is
   where the needle turns and `scale` the printed marks, as seen from there.
   ============================================================ */
import { art } from './wufc.art.js';
import { angleOf } from '../../kit/dials.js';
import { fuelDrums, mpd, ufc } from './glass.js';
import * as own from '../systems.js';

const view = 'wufc', RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
const deco = o => ({ view, kind: 'inst', deco: true, art, ...o });
const inv = ([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; };

/* ---------------- the letters of the UFC ----------------
   Each is made of fourteen short bars with gaps between them, which is what gives DCS its 5 with a slanting
   foot and its B like a D. Traced from this photo; B, 4, 9, H, J, K, Q and Y are on guide pages 449 and 798.
   a top, b c right, d bottom, e f left, g h middle, i l the post, j k m n the slanting ones. */
const BAR = { a: [-4.5, 0, 4.5, 0], b: [6.2, 1.9, 6.2, 9.9], c: [6.2, 12, 6.2, 20], d: [-4.5, 21.9, 4.5, 21.9], e: [-6.2, 12, -6.2, 20], f: [-6.2, 1.9, -6.2, 9.9], g: [-4.3, 10.9, -1.5, 10.9], h: [1.5, 10.9, 4.3, 10.9],
  i: [0, 2, 0, 9.3], l: [0, 12.6, 0, 19.9], j: [-4.6, 2.4, -1.4, 8.9], k: [4.6, 2.4, 1.4, 8.9], m: [-1.4, 13, -4.6, 19.5], n: [1.4, 13, 4.6, 19.5] };
const LETTER = { A: 'abcefgh', B: 'abcdhil', C: 'adef', D: 'abcdil', E: 'adefgh', F: 'aefgh', G: 'acdefh', H: 'bcefgh', I: 'adil', J: 'bcd', K: 'efgkn', L: 'def', M: 'bcefjk', N: 'bcefjn', O: 'abcdef', P: 'abefgh', Q: 'abcdefn', R: 'abefghn', S: 'acdfgh', T: 'ail', U: 'bcdef', V: 'efkm', W: 'bcefmn', X: 'jkmn', Y: 'jkl', Z: 'adkm',
  0: 'abcdefkm', 1: 'bc', 2: 'abdegh', 3: 'abcdgh', 4: 'bcfgh', 5: 'adfgn', 6: 'acdefgh', 7: 'abc', 8: 'abcdefgh', 9: 'abcdfgh', '-': 'gh', '/': 'km', "'": 'f', '*': 'ghijklmn', '+': 'ghil' };
/* where the 440 by 31 units of each window lie in the photo, and the colour of its letters */
const ROWS = [[773.1, 269.1, 1129, 241.3, 775, 293.3], [777.7, 322.4, 1133.4, 293.7, 779.9, 346.4], [782.9, 375.2, 1137.7, 345.9, 785.1, 399.6], [787.7, 430.2, 1141.7, 400.1, 789.8, 454], [792.2, 483.6, 1146, 452.1, 794.2, 507.8], [796.2, 536.6, 1149.8, 504, 798.5, 560.5]];
const INK = ['133,118,120', '124,77,74', '124,79,75', '129,70,70', '127,117,119', '124,113,115'], POINTS = '.\u00b0', PITCH = 21.7;
const size = s => [...s].filter(t => !POINTS.includes(t)).length;
function type(c, s, x) {
  let i = 0;
  for (const t of s) {
    if (POINTS.includes(t)) { c.moveTo(x + (i - .5) * PITCH, t === '.' ? 24.6 : 5); c.lineTo(x + (i - .5) * PITCH, t === '.' ? 24.9 : 5.3); continue; }      // between two letters
    for (const b of LETTER[t] || '') { const [p, q, r, u] = BAR[b], X = x + i * PITCH; c.moveTo(X + p, q + 4.3); c.lineTo(X + r, u + 4.3); }
    i++;
  }
}
const base = ufc({ id: 'wUfcG', view, name: 'UFC, REAR', rear: true });
const wUfcG = { ...base, art, x: 772, y: 236, w: 384, h: 330, draw(c, d, A) {
  A.face('ufc');
  if (d.l) d.l.forEach(([a, b, mid], i) => {
    const [x, y, X, Y, u, v] = ROWS[i];
    c.save(); c.transform((X - x) / 440, (Y - y) / 440, (u - x) / 31, (v - y) / 31, x, y);
    c.beginPath(); type(c, a, 13.5); type(c, b, 13.5 + (20 - size(b)) * PITCH); if (mid) type(c, mid, 13.5 + Math.floor((20 - size(mid)) / 2 + .5) * PITCH);
    c.lineCap = 'round'; c.globalAlpha = d.dim ? .55 : 1;
    c.strokeStyle = `rgba(${INK[i]},.36)`; c.lineWidth = 3.8; c.stroke();                                     // the glow
    c.strokeStyle = `rgb(${INK[i]})`; c.lineWidth = 2.2; c.stroke();
    c.restore();
  });
} };
const mpdIR = mpd({ id: 'mpdIR_wufc', view, deco: true, D: 'IR', art, face: 'IR' });
const mpdOR = mpd({ id: 'mpdOR_wufc', view, deco: true, D: 'OR', art, face: 'OR' });

/* ---------------- the fuel gauge ---------------- */
const FUEL = { p: [191.5, 499.5], E: [57, -2.22, -2.22, 55.06], home: 86.3, scale: [[0, -136.4], [1000, -117.5], [2000, -100.5], [3000, -83.6], [4000, -66.9], [5000, -51.8], [6000, -36.1], [7000, -20.7], [8000, -4.7], [9000, 11.4], [10000, 26.5], [11000, 42.9], [12000, 59.5], [13000, 79.4], [14000, 102.8]] };
/* the wheels are as dark as the dial and their figures grey */
const wheels = fuelDrums({ id: 'wFuelT_wufc', view, deco: true, art, face: 'total' }), WINDOW = [[178.5, 526.5], [219, 517.5], [222.5, 532.5], [183, 541.5]];
const drums = { ...wheels, draw(c, d, A) {
  wheels.draw(c, d, A);
  c.save(); c.beginPath(); WINDOW.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.clip();
  for (const [how, ink] of [['multiply', 'rgb(186,190,193)'], ['difference', 'rgb(9,11,12)']]) { c.globalCompositeOperation = how; c.fillStyle = ink; c.fillRect(170, 510, 60, 40); }
  c.restore();
} };
const fuel = deco({ id: 'wFuel_wufc', name: 'FUEL QUANTITY, REAR', x: 126, y: 434, w: 136, h: 130,
  data: S => ({ a: r1(angleOf(FUEL.scale, own.fuelPicture(S).int)) }), smooth: { a: 5 },
  draw(c, d, A) {
    const { p, E, home } = FUEL;
    A.face('fuel');
    c.save(); c.translate(...p); c.transform(...E, 0, 0); c.rotate((d.a - home) * RAD); c.transform(...inv(E), 0, 0); c.translate(-p[0], -p[1]); A.put('fuelN'); c.restore();
  },
  read: own.fuelSays });

/* ---------------- the altimeter ----------------
   Its middle is out of the picture on the left, so the needle comes by between 100 and 450 feet of each thousand.
   There is none to cut out of this photo; the shape is that of guide page 106. One unit is the ring of the marks */
const alt = deco({ id: 'wAlt_wufc', name: 'STANDBY ALTIMETER, REAR', x: 0, y: 484, w: 58, h: 140,
  data: S => ({ v: Math.round(S.air.alt) }), smooth: { v: 6 },
  draw(c, d, A) {
    A.face('alt');
    c.save(); c.translate(-14, 552.2); c.transform(67, -.3, -.3, 67.2, 0, 0); c.rotate((d.v * .36 - 14.1) * RAD);
    c.fillStyle = 'rgb(214,214,214)'; c.beginPath(); [[-.017, -.13], [-.017, -.43], [-.043, -.49], [-.043, -.6], [0, -.82], [.043, -.6], [.043, -.49], [.017, -.43], [.017, -.13]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill();
    c.restore();
  },
  read: S => S.air.alt.toFixed(0).replace(/^-0$/, '0') + ' ft' });

export const gauges = [wUfcG, mpdIR, mpdOR, drums, fuel, alt];
