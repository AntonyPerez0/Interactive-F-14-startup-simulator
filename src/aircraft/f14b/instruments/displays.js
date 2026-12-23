/* ============================================================
   F-14B · THE PILOT'S DISPLAYS
   The VDI and the HSD, which both pilot photos show, and the ALR-67
   threat scope beside the BDHI. What is on each of them is in
   displays-*.js next to this.
   ============================================================ */
import { art } from './displays.art.js';
import { VDI, vdiData, vdiRead, drawVdi } from './displays-vdi.js';
import { hsdNav, hsdWords, drawNav } from './displays-hsd.js';
import { rwrData, rwrRead, drawRwr } from './displays-rwr.js';
import { drawTid, tidData, tidHits, tidWords } from './tid.js';

const HSD = { x: 793, y: 674, w: 345, h: 398 };
const REPEAT = { x: 797, y: 705, w: 338, h: 338 };        // the round scope, on a square tube

const hsdOn = S => S.power && S.sw.hsdPower === 'on';

/* ECM and its override do nothing here, as in the jet: those pages belong to
   the older ALR-45, and this one has the ALR-67 with a scope of its own. */
const hsd = {
  data: S => ({ on: hsdOn(S) ? 1 : 0, ...(S.sw.hsdMode === 'tid' ? { tid: tidData(S) } : { nav: hsdNav(S) }) }),
  read: S => !hsdOn(S) ? 'off' : S.sw.hsdMode === 'tid' ? 'TID repeat, ' + tidWords(S) : hsdWords(S),
  hits: S => hsdOn(S) && S.sw.hsdMode === 'tid' ? tidHits(S, REPEAT) : [],
  draw(c, d) {
    screen(c);
    c.globalAlpha = Math.min(1, d.on);
    if (d.tid) drawTid(c, d.tid, REPEAT);
    if (d.nav) drawNav(c, d.nav, 968.5, 896.8);
  },
};

/* a black tube, and it is as black lit as not */
function screen(c) {
  const { x, y, w, h } = HSD;
  c.fillStyle = '#010101';
  c.beginPath();
  c.moveTo(x + 44, y); c.lineTo(x + w - 44, y); c.quadraticCurveTo(x + w - 1, y + 1, x + w, y + 44);
  c.lineTo(x + w, y + h - 44); c.quadraticCurveTo(x + w - 1, y + h - 1, x + w - 44, y + h);
  c.lineTo(x + 44, y + h); c.quadraticCurveTo(x + 1, y + h - 1, x, y + h - 44);
  c.lineTo(x, y + 44); c.quadraticCurveTo(x + 1, y + 1, x + 44, y);
  c.fill();
}

const vdi = { ...VDI, name: 'VDI', data: vdiData, read: vdiRead, draw: drawVdi, smooth: { on: 2.5 } };

export const gauges = [
  { id: 'scVdi', view: 'front', kind: 'inst', ...vdi },
  { id: 'scVdiC', view: 'consoles', kind: 'inst', ...vdi },
  { id: 'scHsd', view: 'front', kind: 'inst', name: 'HSD', ...HSD, ...hsd, smooth: { on: 2.5 } },
  { id: 'scHsdC', view: 'consoles', kind: 'inst', name: 'HSD', ...HSD, ...hsd, smooth: { on: 2.5 } },
  { id: 'scRwr', view: 'front', kind: 'inst', name: 'ALR-67', art, x: 1471, y: 442, w: 174, h: 174, data: rwrData, read: rwrRead,
    draw(c, d, A) { A.face('rwr'); drawRwr(c, d, 1558, 529, 86); } },
];
