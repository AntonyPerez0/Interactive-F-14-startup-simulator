/* ============================================================
   A-10C II · THE LIGHT ON THE THROTTLE CONSOLE
   TAKE OFF TRIM: green words on the dark glass over the T/O TRIM button. The words are
   drawn stroke by stroke over the game's own, on the guide's page 117, and laid into the lie
   of the glass in this photo; the photo itself has the light out.
   ============================================================ */
import { art } from './throttle.art.js';
import { toTrim } from './glass.js';

const light = toTrim({ id: 'toTrimG', view: 'throttle', name: 'TAKE OFF TRIM LIGHT', art });

export const gauges = [
  { ...light, draw(c, d, A) { if (d.on === '1') A.put('lit'); } },
];
