/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · RIGHT WALL, THE CANOPY
   Nothing here is to be read. In the photo the canopy is down. While it stands open its frame is gone from
   the upper edge and the rail with its hook and the stand outside are to be seen, as in the guide's picture
   p99-1192; on its way the frame of the photo comes down over them, its front end, at the left, from higher up
   than the end by the hinge. The lights at the lower edge are glass.js; the switches there are worked in other
   photos and stand here as they do in those. Every position but the one of the photo has its own cut-out.
   ============================================================ */
import { art } from './rwall.art.js';
import { aapDots, oxyBlink } from './glass.js';

const view = 'rwall';
const set = (id, name, home, [x, y, w, h]) => ({ id: id + '_rwall', view, kind: 'inst', deco: true, name, x, y, w, h, art,
  data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (d.at !== home) A.put(id + '_' + d.at); } });

const UP = [340, 125];                                      // how far the frame goes up at the left and at the right edge, until it is out of sight
const canopy = { id: 'canopy_rwall', view, kind: 'inst', deco: true, name: 'CANOPY', x: 0, y: 0, w: 1920, h: 412, art,
  data: S => ({ up: Math.round(S.canopy * 500) / 500 }), smooth: { up: 5 },
  draw(c, d, A) {
    if (d.up <= 0) return;
    if (d.up < .06) { c.save(); c.globalAlpha *= d.up / .06; A.face('open'); c.restore(); } else A.face('open');      // the light on the rail changes as the frame lifts off it, not at once
    if (d.up >= 1) return;
    const e = d.up * d.up * (3 - 2 * d.up);
    c.save(); c.transform(1, (UP[0] - UP[1]) / 1920 * e, 0, 1, 0, -UP[0] * e); A.put('frame'); c.restore();
  } };

export const gauges = [
  canopy,
  aapDots({ id: 'aapG_rwall', view, deco: true }),
  oxyBlink({ id: 'oxyG_rwall', view, deco: true }),
  set('oxyBrt', 'BRT OF OXY BLINK', 'mid', [0, 826, 82, 72]),
  set('dcGenSw', 'DC GEN', 'on', [36, 976, 126, 104]),
  set('volMsl', 'MSL VOLUME', 'mid', [638, 954, 76, 78]),
  set('ecsKnob', 'ECS KNOB', 'norm', [742, 966, 148, 114]),
  set('antiCol', 'ANTI-COL / TOW', 'off', [1276, 952, 104, 94]),
  set('antiColCode', 'CODE KNOB', 'off', [1376, 936, 142, 136]),
  set('formLt', 'FORMATION KNOB', 'off', [1272, 1016, 142, 64]),
];
