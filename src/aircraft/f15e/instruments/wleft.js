/* ============================================================
   F-15E · INSTRUMENTS · THE BACK SEAT'S LEFT CONSOLE
   Nothing here is read or lights. Only the ejection controls lever on the seat's
   edge has to agree with the jet: the photo has it down, ARMED, and a cold jet has
   it standing, LOCKED. It is worked under the picture, with the seat.
   ============================================================ */
import { art } from './wleft.art.js';

export const gauges = [
  { id: 'wSeatArm_wleft', view: 'wleft', kind: 'inst', name: 'Ejection controls lever, rear cockpit', deco: true, x: 880, y: 580, w: 384, h: 500, art,
    data: S => ({ up: S.sw.wSeatArm === 'armed' ? 0 : 1 }),
    draw(c, d, A) { if (d.up) A.face('locked'); },
    read: S => S.sw.wSeatArm === 'armed' ? 'ARMED' : 'LOCKED' },
];
