/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · AAP AND AUDIO (the photo `rcon`)
   The beads on the buttons of the AAP. Everything else here is only to look right: the lowest rows of the
   warning panel, and what is worked in another photo and seen in this one as well: the three ELEC switches,
   the air temperature knob and the canopy handle with the air vent behind it. The photo was taken in flight,
   all of them on and the canopy locked.
   What stands otherwise than in the photo is made of the guide's own pictures of this panel (pages 20, 83, 87,
   92, 93, 95, 104 and 122): the place of the camera was worked out for each of them, the knobs and handles were
   measured in several at once, and their pixels laid back as this camera sees them, in the light of this photo.
   ============================================================ */
import { art } from './rcon.art.js';
import { aapDots, warnings } from './glass.js';

const view = 'rcon', deco = (id, name, [x, y, w, h], sw, draw) => ({ id: id + '_rcon', view, name, kind: 'inst', deco: true, art, x, y, w, h, data: S => ({ at: S.sw[sw] }), draw, read: S => S.sw[sw] });

/* a switch of the ELEC panel: on in the photo */
const elec = (id, name, box) => deco(id, name, box, id, (c, d, A) => { if (d.at === 'off') A.face(id); });

/* its scale runs on under the edge of the photo. The photo has the pointer between two marks, so it is always laid down */
const airTemp = deco('airTemp', 'AIR TEMPERATURE', [1515, 926, 206, 154], 'airTemp', (c, d, A) => { A.face('dial'); A.put('temp_' + d.at); });

/* locked in the photo. Pulled back it hangs over the edge of the audio panel; it is drawn a hand's breadth
   short of where it would be, or it would hide the MSL knob, which is worked while the canopy is open */
const canopy = deco('canopyHandle', 'CANOPY HANDLE', [1430, 0, 490, 664], 'canopyHandle', (c, d, A) => { if (d.at === 'lock' || !d.at) return; A.face('vent'); A.put('hand_' + d.at); });

/* the yellow captions of the lowest rows, those of the lamp test of page 22 as they look from here */
const rows = { ...warnings({ id: 'warnP_rcon', view, deco: true }), art,
  draw(c, d, A) { [...d.on].forEach((v, i) => { if (v === '1' && art.sprites['w' + i]) A.put('w' + i, { alpha: d.dim ? .62 : 1 }); }); } };

export const gauges = [
  rows,
  elec('battSw', 'BATT', [920, 150, 134, 118]),
  elec('acGenSw', 'AC GEN', [1034, 98, 134, 118]),
  elec('dcGenSw', 'DC GEN', [1144, 48, 134, 118]),
  airTemp,
  aapDots({ id: 'aapG', view, name: 'AAP LIGHTS', art, face: 'dots' }),
  canopy,
];
