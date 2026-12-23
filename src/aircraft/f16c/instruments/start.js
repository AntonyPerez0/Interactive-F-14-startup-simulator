/* ============================================================
   F-16C · INSTRUMENTS · JET START
   The frequency window of the backup UHF set. The photo shows it lit, so the
   lit window is the photo itself and the dark one is the glass with its figures off.
   ============================================================ */
import { art } from './start.art.js';

const lit = S => !!S.power && !!S.sw.uhfFunc && S.sw.uhfFunc !== 'off';

export const gauges = [
  { id: 'uhfFreq', view: 'start', kind: 'inst', name: 'BACKUP UHF FREQUENCY', x: 834, y: 296, w: 184, h: 78, art,
    data: S => ({ on: lit(S) ? 1 : 0 }),
    draw(c, d, A) { if (!d.on) A.face('freq'); },
    read: S => lit(S) ? '205.000' : 'dark' },
];
