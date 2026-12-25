/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · INS & AIR
   Nothing here is to be read. The photo was taken in flight, so what is worked in another photo is
   laid over it wherever the jet has it otherwise: the engine start panel in the lower corner, the
   countermeasures in the upper one, and the two yellow lamps of the air conditioning, C and F,
   which are out without power. Each piece is that switch in that position, in this photo's light;
   those of the upper corner are the ones of the photo nav, turned to fit.
   ============================================================ */
import { art } from './ins.art.js';

const view = 'ins';
/* every position of these has its own cut-out, but the one of the photo, `home` */
const set = (id, name, home, [x, y, w, h]) => ({ id: id + '_ins', view, kind: 'inst', deco: true, name, x, y, w, h, art,
  data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (d.at !== home) A.put(id + '_' + d.at); } });
/* `put` says which cut-out goes with which position; what is not in it, the photo has */
const as = (id, name, [x, y, w, h], put) => ({ id: id + '_ins', view, kind: 'inst', deco: true, name, x, y, w, h, art,
  data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (put[d.at]) A.put(put[d.at]); } });
const lamps = { id: 'lamps_ins', view, kind: 'inst', deco: true, name: 'C AND F LAMPS', x: 900, y: 578, w: 142, h: 136, art,
  data: S => ({ on: S.power ? 1 : 0 }), draw(c, d, A) { if (!d.on) A.put('lampsOff'); } };
/* the lower corner of the keypad's VAL is all that shows of it here, at the upper edge */
const val = { id: 'val_ins', view, kind: 'inst', deco: true, name: 'VAL KEY', x: 316, y: 0, w: 30, h: 12, art,
  data: S => ({ on: S.power ? 1 : 0 }), draw(c, d, A) { if (!d.on) A.put('valOff'); } };

export const gauges = [
  lamps, val,
  set('ewMode', 'MODES KNOB', 'normal', [390, 122, 124, 120]),
  set('jammerSw', 'BR SWITCH', 'on', [482, 109, 78, 82]), set('rwrSw', 'DA SWITCH', 'on', [515, 84, 80, 80]),
  set('mlwsSw', 'D2M SWITCH', 'on', [551, 52, 82, 86]), set('decoyMode', 'LL SWITCH', 'sa', [586, 29, 80, 84]),
  set('decoyProg', 'LL PROGRAM KNOB', '1', [626, 0, 152, 86]),
  as('pumpL', 'LEFT POMPES BP', [1362, 820, 84, 108], { off: 'pumpLoff' }),
  as('pumpR', 'RIGHT POMPES BP', [1438, 754, 76, 98], { off: 'pumpRoff' }),
  as('coupeFeu', 'COUPE FEU', [1452, 836, 134, 136], { closed: 'shut' }),
  as('ignSel', 'G / VENT / D', [1376, 948, 90, 90], { vent: 'ignV', g: 'ignG' }),
  as('starterPump', 'POMPE DEM', [1288, 886, 78, 112], { on: 'starterOn' }),
  as('starterCover', 'STARTER COVER', [1204, 886, 190, 194], { open: 'coverOpen' }),
];
