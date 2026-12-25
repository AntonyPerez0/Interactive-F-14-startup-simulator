/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · BESIDE THE PARKING BRAKE
   Nothing here is read. But the engine start panel, CAP SEC, the display knob of the INS, JVN and
   the two yellow keys of the air conditioning lie in the picture and are worked in others, so they stand where the jet
   has them. The photo has the pumps on, the igniters at D, the orange cover shut and the keys lit;
   every other position is a piece of tools/photos/m2000/brake-a, -b and -c, made from the pictures
   on pages 22, 72 and 74 of the guide.
   ============================================================ */
import { art } from './brake.art.js';

/* where the display knob points, clockwise from the top, seen as flat as its dial lies here */
const WAY = { n: 0, sts: -24, dci: -66, crv: -110, main: -158 };

export const gauges = [
  { id: 'start_brake', view: 'brake', kind: 'inst', deco: true, name: 'ENGINE START PANEL', x: 664, y: 682, w: 222, h: 268, art,
    data: ({ sw }) => ({ l: sw.pumpL === 'on' ? 1 : 0, r: sw.pumpR === 'on' ? 1 : 0, ign: sw.ignSel, cut: sw.coupeFeu === 'closed' ? 1 : 0, up: sw.starterCover === 'open' ? 1 : 0, p: sw.starterPump === 'on' ? 1 : 0 }),
    draw(c, d, A) {
      if (!d.l) A.face('pumpL'); if (!d.r) A.face('pumpR');
      if (d.cut) A.face('coupe');
      if (d.ign !== 'd') A.face(d.ign === 'g' ? 'ignG' : 'ignVent');
      if (d.up) A.face('cover'); else if (d.p) A.face('pump');
    },
    read: () => '' },
  { id: 'shelf_brake', view: 'brake', kind: 'inst', deco: true, name: 'CAP SEC, INS AND JVN', x: 104, y: 816, w: 522, h: 264, art,
    data: ({ sw, power }) => ({ cap: sw.capSec === 'on' ? 1 : 0, op: sw.insOp, jvn: sw.jvnSw === 'jvn' ? 1 : 0, lit: power ? 1 : 0 }),
    draw(c, d, A) {
      if (!d.cap) A.face('capSec');
      if (d.op !== 'n') { A.face('insOp'); A.put('dot', { rot: WAY[d.op] }); A.put('bar', { rot: WAY[d.op] }); }
      if (d.jvn) A.face('jvn');
      if (!d.lit) A.face('keys');
    },
    read: () => '' },
];
