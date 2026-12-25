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

const throttle = deco({ id: 'throttle_lcon', name: 'THROTTLE', x: 60, y: 0, w: 1300, h: 1080,
  data: S => ({ at: S.sw.throttle === 'idle' ? '' : S.sw.throttle }),
  draw(c, d, A) { if (!d.at) return; A.face('bare'); A.put('sh_' + d.at); A.put('th_' + d.at); },
  read: S => S.sw.throttle });

/* a radio knob, from the photo's own faces turned about its foot; `home` is where the photo has it */
const knob = (id, name, sw, pre, home, box) => deco({ id: id + '_lcon', name, ...box,
  data: S => ({ at: S.sw[sw] === home ? '' : S.sw[sw] }),
  draw(c, d, A) { if (d.at) A.put(pre + d.at); },
  read: S => S.sw[sw] });

export const gauges = [
  radio({ id: 'radio_lcon', view, name: 'V/UHF RADIO', deco: true }),
  knob('vuhfMode', 'V/UHF KNOB', 'vuhfMode', 'v_', 'ff', { x: 1262, y: 60, w: 113, h: 115 }),
  knob('uhfMode', 'UHF KNOB', 'uhfMode', 'u_', 'm', { x: 1555, y: 8, w: 100, h: 112 }),
  throttle,
];
