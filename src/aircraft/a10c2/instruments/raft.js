/* ============================================================
   A-10C II · INSTRUMENTS · BESIDE THE HELMET SIGHT SWITCH
   Only pictures: the corner of the CDU, the cabin altitude and a lamp on the TACAN
   panel, lit in the photo. The dial with its needle off, the glass without its page and
   the dark lamp are kept in tools/photos/a10c2/raft-clean.jpg.
   ============================================================ */
import { art } from './raft.art.js';
import { cabinAlt } from '../systems.js';
import { needle } from '../../kit/needles.js';
import { cdu } from './glass.js';

/* thousands of feet, clockwise from the top of the picture, off the printed marks */
const CABIN = [[0, 127.9], [1, 134], [2, 140], [3, 146.6], [4, 152.8], [5, 159], [10, 188.6]];

/* The page is written on a sheet no finer than the photo and laid over the glass from there,
   so its letters are as soft, and as green, as the ones the photo had. */
const page = cdu({ id: 'cdu_raft', view: 'raft', deco: true, name: 'CDU', art, face: 'cdu' });
const INK = 'rgb(20,212,28)', BARE = { face() {} };
let sheet = null;
function letters(d) {
  sheet = sheet || document.createElement('canvas');
  sheet.width = page.w; sheet.height = page.h;                                   // and so it is empty again
  const q = sheet.getContext('2d');
  q.translate(-page.x, -page.y);
  page.draw(q, d, BARE);
  q.globalCompositeOperation = 'source-in'; q.fillStyle = INK; q.fillRect(page.x, page.y, page.w, page.h);
  return sheet;
}

export const gauges = [
  { ...page, draw(c, d, A) { A.face('cdu'); if (d.s !== null) { c.globalAlpha = .92; c.drawImage(letters(d), page.x, page.y, page.w, page.h); } } },
  needle({ id: 'cabin_raft', view: 'raft', deco: true, name: 'CABIN PRESSURE ALTITUDE', x: 712, y: 0, w: 136, h: 100, art,
    face: 'cabin', hands: [{ put: 'needle', home: 152.3, scale: CABIN, value: S => cabinAlt(S) / 1000 }], unit: 'thousand ft', dp: 1 }),
  { id: 'tacanLt_raft', view: 'raft', kind: 'inst', deco: true, name: 'TACAN TEST LAMP', x: 728, y: 561, w: 32, h: 32, art,
    data: () => ({ v: 0 }), draw: (c, d, A) => A.face('lamp'), read: () => 'dark' },
];
