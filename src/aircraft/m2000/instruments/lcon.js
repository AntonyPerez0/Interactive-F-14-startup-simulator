/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · THE LEFT CONSOLE
   Only things to look right: the big red throttle, the little window of the green radio and the
   two radio knobs, which are worked in the picture of the gear and radio panel.

   The photo has the throttle at IDLE: a hand's breadth of slot is left behind it, the way to STOP. It
   runs on a wide arc, 10.8 degrees from IDLE to the end of the slot, worked out from four pictures of
   it whose cameras were fitted to each other. Its faces, from those pictures, are laid where they
   would be seen from here at each stop (tools/photos/m2000/lcon-thr-*), and so is its shadow. What it
   covers at IDLE, the rear radar switches and the wall, comes from two pictures with it pushed forward.
   ============================================================ */
import { art } from './lcon.art.js';
import { radio } from './glass.js';

const view = 'lcon', deco = o => ({ view, kind: 'inst', art, deco: true, ...o });

/* how far along each stop is, 1 at IDLE, and where the middle of the throttle is seen then. On its way
   from one to the next it is the picture of where it is going that moves */
const PLACE = { off: 1.07, idle: 1, app: .45, cruise: .22, mil: .13, ab: .05 };
const WAY = [[.05, 950, 251], [.13, 899, 275], [.22, 840, 303], [.45, 688, 379], [1, 315, 590], [1.07, 267.5, 619.5]];
const seen = s => { let i = 1; while (i < WAY.length - 1 && s > WAY[i][0]) i++; const [a, x, y] = WAY[i - 1], [b, X, Y] = WAY[i], f = (s - a) / (b - a); return [x + (X - x) * f, y + (Y - y) * f]; };
const throttle = deco({ id: 'throttle_lcon', name: 'THROTTLE', x: 60, y: 0, w: 1300, h: 1080,
  data: S => ({ at: S.sw.throttle, s: PLACE[S.sw.throttle] ?? 1 }), smooth: { s: 5 },
  draw(c, d, A) {
    const home = PLACE[d.at] ?? 1, there = Math.abs(d.s - home) < .002;
    if (there && home === 1) return;                                         // the photo has it
    const pic = home === 1 ? 'off' : d.at, [x, y] = seen(d.s), [X, Y] = seen(PLACE[pic]), to = there ? {} : { dx: x - X, dy: y - Y };
    A.face('bare'); A.put('sh_' + pic, to); A.put('th_' + pic, to);
  },
  read: S => S.sw.throttle });

/* the green radio. FF P 001 is the photo's own. Its keys are lit with the box on, and in the photo they are not:
   their words, and the window with nothing in it, are those of lfwd laid in */
const box = radio({ id: 'radio_lcon', view, name: 'V/UHF RADIO', deco: true, art, face: 'window' });
const greenBox = { ...box, x: 1320, y: 70, w: 340, h: 380, draw(c, d, A) {
  if (!d.t) return A.put('windowOff');
  if (d.t !== 'FF P 001') box.draw(c, d, A);
  A.face('keysLit');
} };

/* a radio knob, from the photo's own faces turned about its foot; `home` is where the photo has it */
const knob = (id, name, sw, pre, home, box) => deco({ id: id + '_lcon', name, ...box,
  data: S => ({ at: S.sw[sw] === home ? '' : S.sw[sw] }),
  draw(c, d, A) { if (d.at) A.put(pre + d.at); },
  read: S => S.sw[sw] });

export const gauges = [
  greenBox,
  knob('vuhfMode', 'V/UHF KNOB', 'vuhfMode', 'v_', 'ff', { x: 1262, y: 60, w: 113, h: 115 }),
  knob('uhfMode', 'UHF KNOB', 'uhfMode', 'u_', 'm', { x: 1555, y: 8, w: 100, h: 112 }),
  throttle,
];
