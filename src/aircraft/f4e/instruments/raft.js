/* ============================================================
   F-4E · THE COMPASS PANEL
   The sync indicator: how far the compass is off the flux valve. It was photographed with
   its needle hard over on the plus. That is where it hangs without power and while the
   gyro is out of the loop, in COMP; otherwise it stands in the middle, as in the guide's
   pictures of a jet that has just been given power.

   The panel is seen at a slant, so the needle's tip goes round an ellipse. U and V are the
   half axes of a unit circle on this panel, measured on the dials beside it, and the angle
   is the one on the dial, 0 in the middle. In both guide pictures the needle comes out
   the same length by it.
   ============================================================ */
import { art } from './raft.art.js';

const RAD = Math.PI / 180;
const PX = 794.3, PY = 647.8;                                  // the pivot, below the window
const U = [.5299, .8480], V = [-.7125, .4452];
const MID = 176.5, LONG = 54.4;
const HARD = -27.6;                                            // as photographed
const good = S => S.power && S.sw.compass !== 'comp';

const sync = {
  id: 'sync_raft', view: 'raft', kind: 'inst', name: 'SYNC IND', deco: true, art, x: 742, y: 588, w: 80, h: 72,
  data: S => ({ a: good(S) ? 0 : HARD }),
  smooth: { a: 4 },
  draw(c, d, A) {
    A.face('sync');
    const t = (MID + d.a) * RAD, x = U[0] * Math.cos(t) + V[0] * Math.sin(t), y = U[1] * Math.cos(t) + V[1] * Math.sin(t);
    const lay = name => A.put(name, { dx: PX - 800, dy: PY - 700, rot: Math.atan2(y, x) / RAD, sx: Math.hypot(x, y) });
    const hub = () => c.ellipse(785.6, 638.15, 20.5, 17.22, 58 * RAD, 0, 7);
    c.save();
    c.beginPath(); c.moveTo(742, 662.2); c.lineTo(822, 616.6); c.lineTo(822, 588); c.lineTo(742, 588); c.closePath(); c.clip();     // the lip of the window
    c.save(); c.beginPath(); c.rect(742, 588, 80, 72); hub(); c.clip('evenodd'); lay('outer'); c.restore();
    c.beginPath(); hub(); c.clip(); lay('inner');
    c.restore();
  },
  read: S => !S.power ? 'no power' : good(S) ? 'in the middle' : 'off to the side',
};

export const gauges = [sync];
