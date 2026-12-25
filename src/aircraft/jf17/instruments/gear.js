/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · GEAR PANEL
   The photo was taken on the approach: every light of the gear panel on, MASTER ARM at ARM, the brake at NORM,
   the light switch at LDG and TEF at DOWN. So `dnOut`, `sbOut`, `dchOut`, `tefOut` are the lights as they look when they are out, from the
   guide's picture p110-1287 (one that is lit is the photo's own), `glow` is everything round them that the three green ones shine on, without that
   light, and the switches that are worked in another photo are laid over it wherever the jet has them otherwise,
   from the pictures p106-1249, p106-1255, p107-1263, p112-1297 and p49-875. SIM is the lever of GND JETT, which
   stands the same way beside it. With the seat at SAFE the yellow strap is gone and its handle stands up in front
   of MASTER ARM: `safeUp` and `safeDn`, for either way of TEF, from p86-1073 laid onto this console.
   ============================================================ */
import { art } from './gear.art.js';
import { gearLights, mfcd } from './glass.js';
import * as own from '../systems.js';

const view = 'gear';
const deco = (id, name, [x, y, w, h], data, draw) => ({ id: id + '_gear', view, kind: 'inst', deco: true, name, x, y, w, h, art, data, draw });
/* `put` says which cut-out goes with which position; what is not in it, the photo has */
const as = (id, name, box, put) => deco(id, name, box, S => ({ at: S.sw[id] }), (c, d, A) => { if (put[d.at]) A.put(put[d.at]); });

const drawn = gearLights({ id: 'gearLts', view, name: 'GEAR PANEL LIGHTS', art }), none = { face() {} };
const lights = { ...drawn, draw(c, d, A) { for (const k of ['dn', 'sb', 'dch', 'tef']) if (!d[k]) A.face(k + 'Out'); if (d.way) drawn.draw(c, { way: d.way }, none); } };      // no picture shows the light at the nose lit

export const gauges = [
  deco('glow', 'GREEN LIGHT ROUND THE PANEL', [0, 160, 1020, 920], S => ({ on: own.gearPicture(S).dn, knob: S.sw.gearLever === 'dn' ? 1 : 0 }), (c, d, A) => { if (d.on) return; A.face('glow'); if (d.knob) A.put('glowKnob'); }),
  lights,
  deco('mfcdTop', 'LEFT DISPLAY, ITS TOP LINE', [1390, 0, 530, 10], () => ({}), (c, d, A) => A.face('mfcdTop')),      // where the letters of the photo shone past the edge of the picture
  mfcd({ id: 'mfcdL_gear', view, deco: true, side: 'l' }),
  as('masterArm', 'MASTER ARM', [812, 748, 96, 118], { off: 'armOff', sim: 'armSim' }),
  as('parkBrake', 'PARK / NORM', [454, 842, 124, 136], { park: 'parkOn' }),
  as('lightSw', 'LIGHT SWITCH', [602, 920, 142, 124], { off: 'lightOff', taxi: 'lightTaxi' }),
  as('tefSw', 'TEF SWITCH', [676, 954, 100, 126], { up: 'tefUp' }),
  deco('seatArm', 'SEAT ARMING HANDLE', [680, 720, 320, 360], S => ({ f: S.sw.seatArm === 'safe' ? S.sw.tefSw === 'up' ? 'safeUp' : 'safeDn' : '' }), (c, d, A) => { if (d.f) A.face(d.f); }),
];
