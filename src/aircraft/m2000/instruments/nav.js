/* ============================================================
   MIRAGE 2000C · THE PANELS BESIDE THE SEAT
   The PCN and what shows of the caution panel over it. The photo was taken in flight: its windows
   say 242.6 and 00 01, and every key is lit. The windows are laid over with dark ones of another
   picture of the same light; the keys keep the lamps of the photo, and are laid over with
   unlit ones as long as there is no power. VAL, when it asks to be pressed, is a photo too.
   ============================================================ */
import * as own from '../systems.js';
import { pcn, cautPanel } from './glass.js';
import { art } from './nav.art.js';

/* A button sinks under the finger, and the page does that to its cut-out by itself: what lies over it has to go along. */
const HOLD = { prep: [714, 452], ins: [1225, 415], val: [919, 595] };
const down = ([x, y]) => {
  if (typeof document === 'undefined' || !document.querySelectorAll) return 0;
  for (const { style: b } of document.querySelectorAll('.part.button.in')) {
    const u = x - parseFloat(b.left), v = y - parseFloat(b.top);
    if (u > 0 && v > 0 && u < parseFloat(b.width) && v < parseFloat(b.height)) return 1;
  }
  return 0;
};
const lay = (A, name, held, c) => { if (!held) return A.put(name); c.save(); c.filter = 'brightness(.72)'; A.put(name, { sx: .93, sy: .93, dy: .6 }); c.restore(); };

const glass = pcn({ id: 'pcn', view: 'nav', name: 'PCN', art, face: 'glass' });

export const gauges = [
  { ...glass,
    data: S => ({ ...own.pcnPicture(S), hold: Object.entries(HOLD).map(([, at]) => down(at)).join('') }),
    draw(c, d, A) {
      const held = n => d.hold['prep ins val'.split(' ').indexOf(n)] === '1';
      if (!d.keys) for (const n of ['prep', 'dest', 'ins', 'eff', 'bad', 'rec', 'mrq', 'val']) lay(A, n, held(n), c);
      if (d.val) {
        c.save(); c.shadowColor = 'rgba(255,120,10,.8)'; c.shadowBlur = 10; lay(A, 'valLit', held('val'), c); c.restore();
      }
      glass.draw(c, { ...d, val: 0 }, A);
    } },
  cautPanel({ id: 'cautP_nav', view: 'nav', deco: true }),
];
