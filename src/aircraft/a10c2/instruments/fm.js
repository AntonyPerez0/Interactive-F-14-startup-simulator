/* ============================================================
   A-10C II · THE UHF SET'S FREQUENCY WINDOW
   The photo was taken with the set on 251.000, which is what it is tuned to until its knobs are turned. So the window is the
   photo while the set works there; with it off the glass is laid down with the figures taken off.
   ============================================================ */
import { art } from './fm.art.js';
import { uhfWindow } from './glass.js';

const glass = uhfWindow({ id: 'uhfWin', view: 'fm', name: 'UHF FREQUENCY WINDOW', art, face: 'uhfDark' });
export const gauges = [
  { ...glass, draw(c, d, A) { if (!d.on || d.text !== '251.000') glass.draw(c, d, A); } },
];
