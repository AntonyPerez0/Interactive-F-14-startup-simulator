/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · GEAR & RADIOS
   The lamps at the gear lever. The rest only looks right: the green radio, the corner of the
   weapon panel, the red knob that glows while the wheels move, and the throttle, which stood
   forward when the photo was taken.

   The photo was taken in flight with the radio on, so with FF P 001 it is left as it is. Dark,
   its keys are those of page 309, the same box in the same light with its lamps out.

   What lies under the throttle comes from page 51, taken from the same place with the head
   turned: laid over this photo it fits to half a pixel. The switch of the slats stands next to
   the grip, partly behind it, so it is drawn here too.
   ============================================================ */
import { art } from './lfwd.art.js';
import { gearLts, radio, pca } from './glass.js';
import * as own from '../systems.js';

const view = 'lfwd', deco = true;
const frame = (x, y, X, Y) => ({ x, y, w: X - x, h: Y - y });

/* ---------------- the green radio ---------------- */
const HOME = 'FF P 001';                                                     // what is burned in
const box = radio({ id: 'radio_lfwd', view, deco, art, face: 'window' });
const greenBox = { ...box, draw(c, d, A) {
  if (d.t === HOME) return;                                                 // the photo has it
  if (!d.t) return A.face('keys');
  box.draw(c, d, A);
  A.face('keysLit');                                                         // the photo's own words over the drawn ones
} };

/* ---------------- the knob of the gear lever ----------------
   lit from inside until the wheels are there; pages 45 and 369 show it at the top and at the bottom */
const GLOW = { up: ['glowUp', -270, -640, 727, 91], down: ['glowDown', -470, -515, 716, 210] };
const gearKnob = { id: 'gearKnob_lfwd', view, kind: 'inst', name: 'GEAR LEVER', deco, art, ...frame(600, 0, 850, 330),
  data: S => ({ at: S.sw.gearLever, on: S.caution.gearMv ? 1 : 0 }),
  draw(c, d, A) {
    if (!d.on) return;
    const [name, dx, dy, x, y] = GLOW[d.at] || GLOW.down, f = c.createRadialGradient(x, y, 40, x, y, 112);
    f.addColorStop(0, 'rgba(255,96,24,.36)'); f.addColorStop(1, 'rgba(255,70,10,0)');
    c.fillStyle = f; c.fillRect(600, 0, 250, 330);
    A.put(name, { dx, dy });
  } };

/* ---------------- the throttle and the slats ----------------
   Page 51 shows the grip at the other end of its slot, 560 px to the left and 500 down from here:
   out of the picture. In between it goes in a straight line, by the thrust it stands for. */
const BACK = [-563, 500], STAND = { off: 1, idle: 1, app: .4, cruise: .17, mil: 0, ab: 0 };
const BECS = { sortis: { rot: 13, sy: 1.24, sx: 1.03 }, rentres: { rot: -21, sy: .84, sx: .98 }, auto: {} };
const levers = { id: 'throttle_lfwd', view, kind: 'inst', name: 'THROTTLE', deco, art, ...frame(0, 500, 470, 1080),
  data: S => ({ t: STAND[S.sw.throttle] ?? 1, s: S.sw.becs }), smooth: { t: 5 },
  draw(c, d, A) {
    const away = d.t > .004, slats = d.s !== 'auto';
    if (away) A.face('open');
    if (slats) { A.face(away ? 'becsOpen' : 'becs'); A.put('becsBat', BECS[d.s]); }
    if (d.t > .9 || !away && !slats) return;
    const at = { dx: BACK[0] * d.t, dy: BACK[1] * d.t };
    if (away) A.put('shade', at);
    A.put('grip', at);
  } };

export const gauges = [
  gearLts({ id: 'gearLts', view, name: 'GEAR LIGHTS' }),
  greenBox,
  pca({ id: 'pca_lfwd', view, deco, art, face: 'pca' }),
  gearKnob,
  levers,
];
