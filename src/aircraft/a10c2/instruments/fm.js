/* ============================================================
   A-10C II · THE UHF SET'S FREQUENCY WINDOW
   The photo was taken with the set on 251.000, which is what it is tuned to here. So the window is the
   photo while the set works; with it off the glass is laid down with the figures taken off.
   ============================================================ */
import { art } from './fm.art.js';
import { FREQ } from '../systems.js';
import { uhfWindow } from './glass.js';

const glass = uhfWindow({ id: 'uhfWin', view: 'fm', name: 'UHF FREQUENCY WINDOW', art, face: 'uhfDark' });
export const gauges = [
  { ...glass, draw(c, d, A) { if (!d.on || FREQ.uhf !== '251.000') glass.draw(c, d, A); } },
];
