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

const wUfcG = ufc({ id: 'wUfcG', view, name: 'UFC, REAR', rear: true, art, face: 'ufc' });
const mpdIR = mpd({ id: 'mpdIR_wufc', view, deco: true, D: 'IR', art, face: 'IR' });
const mpdOR = mpd({ id: 'mpdOR_wufc', view, deco: true, D: 'OR', art, face: 'OR' });

/* ---------------- the fuel gauge ---------------- */
const FUEL = { p: [191.5, 499.5], E: [57, -2.22, -2.22, 55.06], home: 86.3, scale: [[0, -136.4], [1000, -117.5], [2000, -100.5], [3000, -83.6], [4000, -66.9], [5000, -51.8], [6000, -36.1], [7000, -20.7], [8000, -4.7], [9000, 11.4], [10000, 26.5], [11000, 42.9], [12000, 59.5], [13000, 79.4], [14000, 102.8]] };
const drums = fuelDrums({ id: 'wFuelT_wufc', view, deco: true, art, face: 'total' });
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
