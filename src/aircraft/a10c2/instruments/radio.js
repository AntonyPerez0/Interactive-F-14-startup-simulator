/* ============================================================
   A-10C II · INSTRUMENTS · THE RADIOS ON THE LEFT CONSOLE
   The screen of the ARC-210 and the two windows of the UHF set. The photo was
   taken with both sets on and tuned to the very frequencies the jet has here,
   133.000, 251.000 and channel 01, so what is lit is the photo and only the
   dark glass is laid over it. What each one reads comes from glass.js.
   The function knob of the UHF set is worked in another picture; here it only
   follows. It was photographed at MAIN, so it is a cut-out in every other position.
   ============================================================ */
import { art } from './radio.art.js';
import { arc210, uhfChannel, uhfWindow } from './glass.js';

const VIEW = 'radio';
const TURNED = { off: 'uhfOff', both: 'uhfBoth', adf: 'uhfAdf' };           // MAIN is the photo

/* a window of glass.js that shows the photo when it is lit, and `face` when it is not */
const asPhotographed = (g, face, x, y, w, h) => ({ ...g, art, x, y, w, h,
  data: S => ({ on: g.data(S).on }),
  draw(c, d, A) { if (!d.on) A.face(face); } });

/* the photo has 251.000 in it */
const freq = uhfWindow({ id: 'uhfWin_radio', view: VIEW, name: 'UHF FREQUENCY WINDOW', deco: true, art, face: 'uhf' });

export const gauges = [
  asPhotographed(arc210({ id: 'arcLcd', view: VIEW, name: 'ARC-210 SCREEN' }), 'arc', 705, 347, 310, 255),
  asPhotographed(uhfChannel({ id: 'uhfCh', view: VIEW, name: 'UHF CHANNEL WINDOW' }), 'chan', 696, 782, 71, 64),
  { ...freq, x: 524, y: 800, w: 166, h: 119, draw(c, d, A) { if (!d.on || d.text !== '251.000') freq.draw(c, d, A); } },
  { id: 'uhfKnob_radio', view: VIEW, kind: 'inst', name: 'UHF FUNCTION KNOB', deco: true, art, x: 275, y: 929, w: 122, h: 118,
    data: S => ({ at: S.sw.uhfFunc }),
    draw(c, d, A) { if (TURNED[d.at]) A.put(TURNED[d.at]); } },
];
