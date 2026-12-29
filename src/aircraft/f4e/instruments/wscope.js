/* ============================================================
   F-4E · THE REAR SCOPE AND THE TARGET DESIGNATOR
   The photo was taken in the air with the radar searching. The scope's face is the bare
   glass behind the hood, and the picture is drawn on that. The two target designator
   buttons are dark in the photo, and lit ones are laid over them. At the left edge are the
   rear seat's wheels, slats and flaps, and the video recorder's minutes.
   The red T that lights beside the tube with a range track (guide page 690) is not drawn: laid on
   this photo by the scale's ticks and the 30 over it, it stands at 1037, 215, behind the hood's rim.
   ============================================================ */
import { art } from './wscope.art.js';
import { radarScope } from './glass.js';
import { wheel, slatsWord, flapsWord } from '../systems.js';

const VIEW = 'wscope';

/* ---------------- the scope ----------------
   What can be seen of the tube past the rubber hood: the hood's rim cuts it off below. */
const CLIP = [[704, 338], [740, 277], [812, 268.5], [860, 264.5], [985, 253], [1027, 300], [1034, 352], [1044, 398], [1052, 500], [1050, 527], [1040, 545], [1029, 562], [1017, 578], [1008, 590],
  [1000, 590.9], [980, 591.7], [960, 592], [940, 591.8], [920, 591.4], [900, 590.8], [880, 590.4], [860, 589.8], [840, 588.8], [820, 586.4], [810, 583.9], [800, 580.9], [790, 577.9], [780, 573.9],
  [770, 568.9], [760, 562.9], [750, 556.9], [740, 549.4], [728, 538.4], [720, 529.4], [712, 517.4], [706, 505.4]];
const tube = radarScope({ id: 'wScope', view: VIEW, seat: 'rear', name: 'RADAR SCOPE, REAR', art, clip: CLIP, face: 'scope' });
/* the clean glass mends a line of the hood's rim as well: once whole, before the tube is clipped to what shows */
const wScope = { ...tube, x: 700, y: 250, w: 356, h: 350, draw(c, d, A) { A.face('scope'); tube.draw(c, d, A); } };

/* ---------------- STOW and POWER ON ---------------- */
const CAPS = [['podStow', 'STOW', 'stowLit'], ['podOn', 'POWER ON', 'powerLit']];
const podLts = {
  id: 'podLts', view: VIEW, kind: 'inst', name: 'TARGET DESIGNATOR LIGHTS', x: 788, y: 950, w: 144, h: 70, art,
  data: S => ({ on: CAPS.map(k => S.caution[k[0]] ? 1 : 0).join('') }),
  draw(c, d, A) { CAPS.forEach((k, i) => { if (d.on[i] === '1') A.face(k[2]); }); },
  read: S => CAPS.filter(k => S.caution[k[0]]).map(k => k[1]).join(', ') || 'dark',
};

/* ---------------- wheels, slats and flaps ----------------
   Where each window is, and what stands in it in the photo. */
const WINDOWS = [['L', 156.5, 511.5, 'UP'], ['N', 219.5, 503, 'UP'], ['R', 282.5, 494.5, 'UP'], ['S', 361, 481, 'OUT'], ['F', 426, 473, 'UP']];
const FLAG = { '///': ['stripes', 219.5, 503], DOWN: ['wheel', 219.5, 503], IN: ['in', 361, 481], DN: ['dn', 426, 473] };
const flags = {
  id: 'wGear_wscope', view: VIEW, kind: 'inst', deco: true, name: 'WHEELS, SLATS, FLAPS', x: 134, y: 450, w: 316, h: 84, art,
  data: S => { const w = S.rear ? wheel(S) : '///'; return { s: [w, w, w, S.rear ? slatsWord(S) : '///', S.rear ? flapsWord(S) : '///'].join() }; },
  draw(c, d, A) {
    d.s.split(',').forEach((v, i) => {
      const [k, x, y, shown] = WINDOWS[i];
      if (v === shown || !FLAG[v]) return;
      const [put, fx, fy] = FLAG[v];
      A.face('blank' + k); A.put(put, { dx: x - fx, dy: y - fy });
    });
  },
};

/* ---------------- the video recorder's minutes ---------------- */
const minutes = {
  id: 'avtr_wscope', view: VIEW, kind: 'inst', deco: true, name: 'AVTR MINUTES', x: 126, y: 232, w: 88, h: 44, art,
  data: S => ({ on: S.rear ? 1 : 0 }),
  draw(c, d, A) { if (!d.on) A.face('minutes'); },
};

export const gauges = [wScope, podLts, flags, minutes];
