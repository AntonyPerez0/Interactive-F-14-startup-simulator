/* ============================================================
   A-10C II · INSTRUMENTS · OXYGEN AND ENVIRONMENT
   Oxygen pressure, liquid oxygen, cabin altitude and the flow blinker, and what the
   picture shows of the caution panel and the CDU.

   The console is seen at a slant, so its dials are ovals: `E` is what makes a round one,
   a unit across, into the one in the photo, and `c` is where the needle turns. Both come
   from the printed marks (20 of the oxygen quantity, 41 of the cabin altitude, the white arc
   of the pressure). A needle is turned on the round dial and seen through E. `at` is a
   point on its middle line in the photo.
   ============================================================ */
import { art } from './oxy.art.js';
import * as own from '../systems.js';
import { angleOf } from '../../kit/dials.js';
import { cautionPanel, cdu } from './glass.js';

const DEG = 180 / Math.PI;
const inv = ([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; };
/* a point of the photo as an angle on the round dial, clockwise from the top */
const flat = (g, [x, y]) => { const [a, b, c, d] = inv(g.E), u = x - g.c[0], v = y - g.c[1]; return Math.atan2(a * u + b * v, -(c * u + d * v)) * DEG; };

const D = {
  /* the scale is not even: the outer ends of its marks, in the photo */
  psi: { c: [883.7, 378.8], E: [55.144, -1.969, -1.969, 48.824], at: [909.4, 334.4], marks: [[0, 847.3, 424.2], [10, 840.6, 420], [20, 834.5, 413.6], [30, 830.1, 406.7], [40, 826.2, 399.2], [50, 822.9, 391.5], [60, 822.9, 382.8],
    [70, 824.6, 373.7], [80, 827.4, 365], [90, 831.2, 356.7], [100, 836.8, 348.3], [200, 855.1, 334], [300, 877.5, 325.6], [400, 901.5, 325.6], [450, 911.7, 329.5], [500, 922, 335.1]] },
  lox: { c: [956.66, 752.64], E: [90.417, -2.582, -2.582, 86.423], at: [1014.6, 682], scale: [[0, -144], [5, 37.75]],
    test: [[.2, -206], [1, -107.65], [5, 37.75]] },          // OXY IND TEST drives it into the gap below 0, as on page 108 of the guide
  cab: { c: [1511.54, 932.17], E: [111.065, 2.312, 2.312, 105.756], at: [1570.4, 1009.4], scale: [[0, -234.7], [5, -203.9], [10, -173.6], [50, 64.1]] },
};
{ let last = null;
  D.psi.scale = D.psi.marks.map(([v, x, y]) => { let a = flat(D.psi, [x, y]); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; return [v, last = a]; }); }

const dial = g => ({ id: g.id, view: 'oxy', kind: 'inst', name: g.name, x: g.x, y: g.y, w: g.w, h: g.h, art,
  data: S => ({ a: Math.round(angleOf(g.scale?.(S) || g.on.scale, g.value(S)) * 10) / 10 }),
  smooth: { a: 5 },
  draw(c, d, A) {
    const { c: at, E: [a, b, e, f] } = g.on, [p, q, r, s] = inv(g.on.E);
    A.face(g.face);
    c.save();
    c.translate(...at); c.transform(a, e, b, f, 0, 0);
    c.rotate((d.a - flat(g.on, g.on.at)) / DEG);
    c.transform(p, r, q, s, 0, 0); c.translate(-at[0], -at[1]);
    A.put(g.hand);
    c.restore();
  },
  read: g.read });

export const gauges = [
  dial({ id: 'oxyPress', name: 'OXYGEN PRESSURE', face: 'psi', hand: 'psiN', on: D.psi, x: 812, y: 308, w: 138, h: 132, value: own.oxyPsi, read: S => own.oxyPsi(S).toFixed(0) + ' psi' }),
  dial({ id: 'lox', name: 'LIQUID OXYGEN QUANTITY', face: 'lox', hand: 'loxN', on: D.lox, x: 854, y: 650, w: 208, h: 206, value: own.lox, scale: S => own.inst(S) && D.lox.test,
    read: S => !own.inst(S) ? 'no power' : own.lox(S) < .5 ? 'below 0, test' : own.lox(S).toFixed(1) + ' litres' }),
  dial({ id: 'cabinG', name: 'CABIN ALTITUDE', face: 'cab', hand: 'cabN', on: D.cab, x: 1392, y: 808, w: 240, h: 234, value: S => own.cabinAlt(S) / 1000, read: S => own.cabinAlt(S).toFixed(0) + ' ft' }),
  { id: 'flowB', view: 'oxy', kind: 'inst', name: 'OXYGEN FLOW BLINKER', x: 684, y: 528, w: 74, h: 76, art,
    data: S => ({ white: own.breath(S) ? 1 : 0 }),
    draw(c, d, A) { if (!d.white) A.face('flow'); },                         // the photo has it white
    read: S => S.sw.oxySupply !== 'on' ? 'black, no flow' : own.breath(S) ? 'white, breathing in' : 'black, breathing out' },
  /* The electrical panel is worked in its own picture. Here its switches only have to stand as they do there:
     the photo has the battery and the generators at PWR and the inverter at STBY. */
  { id: 'elec_oxy', view: 'oxy', kind: 'inst', name: 'ELECTRICAL PANEL', deco: true, x: 336, y: 100, w: 356, h: 336, art,
    data: S => ({ bat: S.sw.battSw, inv: S.sw.inverter, l: S.sw.acGenL, r: S.sw.acGenR }),
    draw(c, d, A) {
      if (d.bat === 'off') A.face('batOff');
      if (d.l === 'off') A.face('genLOff');
      if (d.r === 'off') A.face('genROff');
      if (d.inv !== 'stby') A.face(d.inv === 'test' ? 'invTest' : 'invOff');
    } },
  cautionPanel({ id: 'cautions_oxy', view: 'oxy', name: 'CAUTION PANEL', deco: true, cells: [[3, 4, 127.5, 451.3], [3, 11, 351.3, 662], [1, 11, 189, 809], [1, 8, 89, 714.6]] }),          // measured again on the frames of the cells
  cdu({ id: 'cdu_oxy', view: 'oxy', name: 'CDU', deco: true, face: 'cdu', art }),
];
