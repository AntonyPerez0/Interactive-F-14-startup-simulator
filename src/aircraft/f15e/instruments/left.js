/* ============================================================
   F-15E · INSTRUMENTS · SENSORS, IFF AND LIGHTS
   One lamp: REPLY, beside the IFF switches. Nobody answers mode 4 here, so it only comes on with
   the light test. Dark, it is the photo's own. The legend reads down the panel, tops to the right.
   ============================================================ */
import { caps } from './glass.js';

/* the window, from the top left of the word round to its bottom right as it is read */
const reply = caps({ id: 'replyLt_left', view: 'left', name: 'REPLY LIGHT', deco: true, none: 'dark',
  items: [{ k: 'replyLt', w: 'REPLY', q: [[628.5, 416], [639, 464.5], [601, 421], [612.5, 469.5]] }] });

export const gauges = [{ ...reply,
  data: S => ({ ...reply.data(S), low: S.sw.iffMaster === 'low' }),
  draw(c, d, A) {
    c.save();
    if (d.low) {                       // the knob of the MASTER switch stands in front of its lower end
      c.beginPath(); c.rect(560, 380, 120, 120); c.ellipse(621.5, 480.5, 16.5, 16, 0, 0, Math.PI * 2, true); c.clip('evenodd');
    }
    reply.draw(c, d, A);
    c.restore();
  } }];
