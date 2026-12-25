/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · THE LEFT CONSOLE
   The window of the V/UHF radio, and what this picture shows of things worked in another one: the panel in
   front of it with ENG CTRL, the start selector and A/B, the corner of the one with START PUMP, LIGHT and TEF,
   and the arming handle of the seat.

   The photo was taken in a running jet with the seat armed. Where a switch stands otherwise a finished
   piece of the panel is laid over it: the lever is one of the photo's own that stands that way (SEC at OFF,
   A/B at ON), and the words behind it come from other pictures of the guide laid into this one
   (tools/photos/jf17/lcon-alt). At SAFE the white tag of the arming handle is out of the picture; what is left
   of it is the black arm it hangs on. The dark glass is the real one, from the picture of the radio at OFF.
   ============================================================ */
import { art } from './lcon.art.js';
import { radio } from './glass.js';
import * as own from '../systems.js';

const view = 'lcon';

/* a switch of another picture: `faces` by its state, and none for the one the photo has */
const seen = (sw, name, [x, y, w, h], faces) => ({ id: sw + '_lcon', view, kind: 'inst', name, deco: true, art, x, y, w, h,
  data: S => ({ f: faces[S.sw[sw]] || '' }),
  draw(c, d, A) { if (d.f) A.face(d.f); },
  read: S => S.sw[sw] });

export const gauges = [
  radio({ id: 'radioG', view, name: 'V/UHF WINDOW', art, face: 'glass' }),
  /* the red lamp under the mode knob, alight in the photo */
  { id: 'radioLamp_lcon', view, kind: 'inst', name: 'V/UHF LAMP', deco: true, art, x: 428, y: 634, w: 80, h: 74,
    data: S => ({ on: own.radioOn(S) ? 1 : 0 }), draw(c, d, A) { if (!d.on) A.face('lampOff'); }, read: S => own.radioOn(S) ? 'lit' : 'dark' },
  seen('engCtrl', 'ENG CTRL', [1390, 118, 90, 96], { off: 'engCtrl_off' }),
  seen('abSw', 'A/B', [1126, 270, 90, 102], { off: 'ab_off' }),
  seen('startMode', 'START SELECTOR', [1082, 354, 88, 100], { eng: 'start_eng', starter: 'start_starter' }),
  seen('startPump', 'START PUMP', [1512, 52, 96, 86], { off: 'pump_off' }),
  seen('tefSw', 'TEF', [1602, 0, 100, 78], { down: 'tef_down' }),
  seen('lightSw', 'LIGHT', [1560, 0, 60, 32], { ldg: 'light_ldg', taxi: 'light_taxi' }),
  seen('seatArm', 'SEAT ARMING HANDLE', [1610, 0, 180, 276], { safe: 'seat_safe' }),
];
