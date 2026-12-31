/* ============================================================
   A-10C II · INSTRUMENTS · DISPLAYS & UFC
   For the drills at the ground: the HUD, the up-front control under it, both MFCDs with all their buttons and the armament panel in one
   picture, page 37 of the guide. It is the main panel of front.js from further back, in the same light and the same second. So its
   dials are those of front.js, and at the lower edge those of engine.js, laid into this photo as they are: `LAID` says how each lies here, found by matching
   what is printed on them, to a quarter of a pixel. tools/instruments/a10c2/desk-photo.py says what was taken off the photo.

   The eye of the picture is so far down that the gun cross is over the edge of the glass, and so far to the left that half of the right column is off it. So the HUD stands
   lower here and nearer the middle, and as much smaller as it takes to have all of it on the glass, down to fifteen degrees under the gun
   cross, over the camera: a bomb is aimed down there. What is outside goes with it, as in hud.js: the ladder lies on the horizon.
   `near`: in a drill the photo comes so close to a screen, or to the HUD, that it is this many pixels high; on a phone as wide as the screen lets it.
   ============================================================ */
import { art } from './desk.art.js';
import { gauges as front } from './front.js';
import { gauges as engine } from './engine.js';
import { gauges as close } from './sight.js';
import { spotter } from '../../kit/spotter.js';
import { VM, dropping, ground, hitSeen, podSide, settled } from '../systems.js';
import { mfcd } from './glass.js';
import { camOf, combiner, windows } from './combiner.js';

const VIEW = 'desk';
/* a gauge of another photo, laid into this one: x' = a x + c y + e, y' = b x + d y + f, in the order of canvas transform() */
const lay = (g, [a, b, c, d, e, f], more = {}) => {
  const at = (x, y) => [a * x + c * y + e, b * x + d * y + f], P = [at(g.x, g.y), at(g.x + g.w, g.y), at(g.x, g.y + g.h), at(g.x + g.w, g.y + g.h)], X = P.map(p => p[0]), Y = P.map(p => p[1]);
  const x = Math.floor(Math.min(...X)), y = Math.floor(Math.min(...Y));
  return { ...g, id: g.id.replace(/_.*/, '') + '_desk', view: VIEW, deco: true, x, y, w: Math.ceil(Math.max(...X)) - x, h: Math.min(1080, Math.ceil(Math.max(...Y))) - y,
    draw(k, v, A) { k.save(); k.transform(a, b, c, d, e, f); k.beginPath(); k.rect(g.x, g.y, g.w, g.h); k.clip(); g.draw(k, v, A); k.restore(); }, ...more };
};
const LAID = {
  asi: [0.7119, -0.0091, -0.0424, 0.7376, 403.68, 264.9],
  alt: [0.6962, -0.0108, 0.0066, 0.7294, 375.69, 273.6],
  vvi: [0.6757, -0.0057, 0.0094, 0.687, 398.0, 295.75],
  adi: [0.6946, -0.0109, -0.0134, 0.7216, 397.14, 275.32],
  rwrG: [0.6841, -0.0023, -0.0386, 0.6942, 422.75, 288.75],
  cmscG: [0.6661, -0.0053, -0.0096, 0.6665, 421.75, 303.87],
  sai_front: [0.7212, -0.0052, -0.0376, 0.7736, 390.55, 231.98],
  hsi_front: [0.7137, -0.0116, -0.0168, 0.7558, 383.35, 245.64],
  ittL_front: [0.7079, -0.012, 0.0193, 0.7549, 349.12, 253.81],
  ittR_front: [0.7077, -0.0204, 0.0206, 0.7758, 348.62, 243.03],
  fanL_front: [0.7053, -0.0046, 0.024, 0.7554, 454.09, 243.45],
  fanR_front: [0.7029, -0.0043, 0.0428, 0.7623, 333.47, 234.27],
  hydLG_front: [0.7043, -0.0043, 0.0699, 0.7576, 302.42, 236.83],
  hydRG_front: [0.6734, 0.0018, 0.1003, 0.7694, 328.61, 212.05],
  uhfRpt_front: [0.7272, -0.0145, -0.0399, 0.7641, 394.83, 242.85],
  master_front: [0.6426, -0.0022, 0.0005, 0.6311, 443.36, 313.62],
  frontLts_front: [0.6661, -0.0053, -0.0096, 0.6665, 421.75, 303.87],
};
const LOW = {
  coreL: [0.5518, 0.0224, -0.0375, 0.5743, 767.35, 767.38],
  coreR: [0.5496, -0.0023, 0.0221, 0.5492, 637.62, 800.7],
  ffL: [0.5678, 0.0242, -0.031, 0.5683, 750.43, 765.32],
  ffR: [0.5678, 0.0242, -0.031, 0.5683, 751.23, 765.01],
  fuelG: [0.5663, 0.0139, 0.0011, 0.5706, 736.44, 776.12],
};
const of = (list, id) => list.find(g => g.id === id);
/* the lights under the left fire handle and the warning scope are read in drills */
const READ = { frontLts_front: { id: 'deskLts', deco: false, name: 'LIGHTS UNDER THE LEFT FIRE HANDLE', x: 668, w: 124, near: S => ground(S) ? 64 : 0 }, rwrG: { id: 'deskRwr', deco: false } };
/* the small ones at the left and right bow, seen from nearer in sight.js */
const BOW = { accel_sight: [.44, 0, 0, .44, 551.1, 35.7], stbyCompass_sight: [.44, .03, -.02, .44, 530.6, -12.6] };

const EYE = { x: 959, y: 104, k: .68 };
/* With bombs in CCIP he sits higher (`seat` in RUNS), as in the guide's pictures (245, 254), but not before: the menus of the IFFCC begin at the top of the glass. The ring hangs up to 15.2 degrees under the gun cross, and has to be seen over the camera */
const HIGH = { x: 959, y: 60, k: .6 }, seat = S => dropping(S)?.seat && S.mode === 'ccip' && !S.menu ? HIGH : EYE;
const GLASS = [[783, 57], [1136, 59], [1094, 404], [984, 404], [984, 385], [978, 365], [958, 358], [940, 364], [933, 385], [934, 404], [822, 404]];
const near = px => S => ground(S) ? px : 0;
/* A cluster bomb opens 2,200 ft over them, far above that small picture: with one of those it begins far enough off to have the opening in it, and comes nearer as they come down. ft */
const over = S => { const f = dropping(S)?.drop.kind === 'cbu105' && S.strike.falling.find(q => q.over === null); return f ? Math.min(2300, Math.max(0, f.p[2] - S.strike.floor)) : 0; };

export const gauges = [
  windows({ id: 'outside_desk', view: VIEW, art, cam: S => camOf(seat(S)), gun: { from: [0, -6], vm: VM, cloud: [9.6, 21] }, glass: [{ poly: [[776, 52], [1142, 52], [1100, 408], [816, 408]], fill: (c, d) => d.land ? 'rgba(20,20,20,.09)' : 'rgba(38,46,86,.10)' }] }),
  combiner({ id: 'hudD', view: VIEW, name: 'HEAD-UP DISPLAY (HUD)', eye: seat, edge: GLASS, near: near(620) }),
  ...Object.entries(LAID).map(([id, m]) => lay(of(front, id), m, READ[id])),
  lay(of(front, 'frontLts_front'), LAID.frontLts_front, { id: 'deskLtsR', x: 1122, w: 128 }),                                 // and the two under the right one
  ...Object.entries(LOW).map(([id, m]) => lay(of(engine, id), m)),
  ...Object.entries(BOW).map(([id, m]) => lay(of(close, id), m)),
  mfcd({ id: 'deskL', view: VIEW, name: 'LEFT MFCD', side: 'L', big: 1.22, near: near(400), close: S => podSide(S) === 'L' }),
  mfcd({ id: 'deskR', view: VIEW, name: 'RIGHT MFCD', side: 'R', big: 1.22, near: near(400), close: true }),
  /* where it hits, while you are pulling off: over the left side window, clear of the dials */
  { ...spotter({ id: 'deskHit', view: VIEW, box: [18, 60, 556, 326], when: S => !!dropping(S) && settled(S) && !hitSeen(S), far: S => Math.max(1100, 3.9 * (over(S) + 140)), up: S => 260 + .3 * over(S), mid: S => 52 + .76 * over(S) }), near: near(560) },
];
