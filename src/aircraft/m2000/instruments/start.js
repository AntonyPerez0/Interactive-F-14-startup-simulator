/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · ENGINE START
   Nothing here is to be read. The INS panel at the top of the photo is worked in the photo ins and
   has to stand here as it does there: its two knobs, CAP SEC and JVN. The yellow lamps of the air
   conditioning, C and F, are out without power.
   ============================================================ */
import { art } from './start.art.js';

const view = 'start';
const deco = (id, name, [x, y, w, h], data, draw) => ({ id: id + '_start', view, kind: 'inst', deco: true, name, x, y, w, h, art, data, draw });
const as = (id, name, box, put) => deco(id, name, box, S => ({ at: S.sw[id] }), (c, d, A) => { if (put[d.at]) A.put(put[d.at]); });
/* where the printed marks stand round the skirt of each knob, and where the white line was in the photo: degrees clockwise from the top */
const MODE = { ar: 87, vei: 112, cal: 146, tst: 180, aln: 207, alcm: 233, nav: 261, sec: 287 }, OP = { main: 216, crv: 248, dci: 283, sts: 323, n: 361 };

export const gauges = [
  deco('lamps', 'C AND F LAMPS', [884, 382, 130, 142], S => ({ on: S.power ? 1 : 0 }), (c, d, A) => { if (!d.on) A.put('lampsOff'); }),
  deco('insMode', 'INS MODE KNOB', [796, 284, 88, 92], S => ({ a: MODE[S.sw.insMode] }), (c, d, A) => { if (d.a === MODE.nav) return; A.face('mode'); A.put('modeSpot', { rot: d.a - MODE.nav }); A.put('modeLine', { rot: d.a - MODE.nav }); }),
  deco('insOp', 'INS DISPLAY KNOB', [1080, 134, 60, 74], S => ({ a: OP[S.sw.insOp] }), (c, d, A) => { if (d.a === OP.n) return; A.face('op'); A.put('opLine', { rot: d.a - OP.n }); }),
  as('capSec', 'CAP SEC', [1130, 14, 82, 94], { off: 'capOff' }),
  as('jvnSw', 'JVN / N', [1000, 494, 86, 112], { jvn: 'jvnUp' }),
];
