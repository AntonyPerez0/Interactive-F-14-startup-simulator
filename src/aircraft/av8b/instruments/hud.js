/* ============================================================
   AV-8B · INSTRUMENTS · HEAD-UP DISPLAY
   The HUD is glass.js. Its face, tools/photos/av8b/hud-clean.jpg, is the photo itself with the green
   taken out of it: stroke by stroke, the runway and the trees grown together from what lies at the
   same height beside them. The rest is only to look right: the up-front control, the option display, the ENGINE
   panel, both displays, the lights, and the switches of other pictures that show here.
   ============================================================ */
import { art } from './hud.art.js';
import { ENG, cautLts, channels, engPanel, hud, modeLts, mpcd, odu, ufc, warnLts } from './glass.js';

const view = 'hud', deco = true;
ENG.hud.glass = 'rgb(13,13,15)';                                             // its little windows are as black here as the panel round them
/* a switch as it is in the photo, or a cut-out of it in the position it has */
const other = (id, x, y, w, h) => ({ id: id + '_hud', view, kind: 'inst', name: id, deco, art, x, y, w, h,
  data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (art.faces[id + '_' + d.at]) A.face(id + '_' + d.at); }, read: S => S.sw[id] });

export const gauges = [
  hud({ id: 'hud', view, name: 'HUD', face: 'glass', art }),
  ufc({ id: 'ufc_hud', view, deco }), odu({ id: 'odu_hud', view, deco }), channels({ id: 'chans_hud', view, deco }),
  engPanel({ id: 'engP_hud', view, deco, face: 'eng', art }), mpcd({ id: 'mpcdL_hud', view, side: 'l', deco }), mpcd({ id: 'mpcdR_hud', view, side: 'r', deco }),
  warnLts({ id: 'warnR_hud', view, deco }), cautLts({ id: 'cautL_hud', view, deco }), modeLts({ id: 'modeLts_hud', view, deco }),
  other('mpcdLBrt', 396, 890, 52, 50), other('ufcBrt', 1030, 780, 58, 60), other('comm1Vol', 686, 924, 60, 70), other('comm2Vol', 1028, 920, 60, 70),
  other('mpcdRBrt', 1306, 894, 50, 50), other('rwrKnob', 1570, 978, 54, 54),
];
