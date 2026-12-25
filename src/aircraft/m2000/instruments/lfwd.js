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

/* ---------------- the throttle and the switches it hides ----------------
   How far along its slot the throttle stands at each stop is what lcon.js shows, 1 at IDLE. It was
   .13 in this photo, FULL DRY, and from here all of it goes in a straight line, near enough: the
   grip turns half a degree on the way. At IDLE and STOP it is out of the picture. At PC it is further
   forward than in the photo, so more of the arm is seen than the photo has: lfwd-pc.
   PELLES, SOURIS and BECS off AUTO are those of lcon, which was taken like page 51. */
const HERE = .13, PLACE = { off: 1.07, idle: 1, app: .45, cruise: .22, mil: HERE, ab: .05 }, WAY = [-618, 539], PC = [49, -43];
const levers = { id: 'throttle_lfwd', view, kind: 'inst', name: 'THROTTLE', deco, art, ...frame(0, 480, 530, 1080),
  data: S => ({ s: PLACE[S.sw.throttle] ?? 1, p: S.sw.pelles, c: S.sw.souris, b: S.sw.becs }), smooth: { s: 5 },
  draw(c, d, A) {
    const t = d.s - HERE, away = Math.abs(t) > .002, at = { dx: WAY[0] * t, dy: WAY[1] * t };
    if (away) A.face('open');
    if (away && d.p !== 'auto') A.put('pelles_r');
    if (away && d.c !== 'auto') A.put('souris_r');
    if (d.b !== 'auto') A.put('becs_' + d.b);
    if (d.s > .95 || !away && d.b === 'auto') return;
    if (!away) return A.put('grip');
    const past = t < 0 ? 'Pc' : '', to = past ? { dx: at.dx - PC[0], dy: at.dy - PC[1] } : at;
    A.put('shade' + past, to); A.put('grip' + past, to);
  } };

export const gauges = [
  gearLts({ id: 'gearLts', view, name: 'GEAR LIGHTS' }),
  greenBox,
  pca({ id: 'pca_lfwd', view, deco, art, face: 'pca' }),
  gearKnob,
  levers,
];
