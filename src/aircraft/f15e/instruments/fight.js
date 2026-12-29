/* ============================================================
   F-15E · INSTRUMENTS · LOOKING OUT
   What is outside, the head-up display over it, and the panel under them: the three displays, the upfront control, MASTER ARM and the
   dials. The photo is two of Chuck's pictures joined (tools/instruments/f15e/hud-photo.py), with everything that is drawn here taken off.

   CAM is the gun cross: the HUD's W, the nose, stands two degrees under it, 20 pixels each (glass.js, HUD.fight). What fight.js counts from the nose
   of the jet counts from there, and so does the pitch.

   The pages, the lamps and the counters are glass.js's. The dials are those of the view `front`, needle and all, seen from here: `from` lays that
   photo over this one, a matrix for each piece of the panel, fitted by the marks they share.
   ============================================================ */
import { art } from './fight.art.js';
import * as glass from './glass.js';
import { gauges as FRONT } from './front.js';
import { outside } from '../../kit/outside.js';
import { fightState } from '../../kit/fight.js';

const view = 'fight', NOBODY = fightState();
export const CAM = { x: 920.7, y: 117.6, deg: 20 };

/* ---------------- the way out ---------------- the glass is a little darker than the air beside it, and mauve */
const PANE = glass.HUD.fight.edge;
const out = outside({ id: 'outF', view, cam: CAM, art, windows: 'win', sky: S => S.air.scene || S.air.alt > 6000 ? 'land' : 'low', fight: S => S.fight || NOBODY,
  glass: [{ poly: PANE, fill: 'rgba(96,84,122,.12)' }], /* the stream comes up from the foot of the glass, a little right of the middle, two by two and with smoke: measured on page 707 */
  gun: { from: [1.2, -6], colour: [255, 206, 120], near: .0065, pair: .11, smoke: .3, flashes: true } });

/* ---------------- drawn with light ----------------
   Seen from here a display is 237 pixels wide, and its lines would be a hair: they get some weight. What is filled or cut out stays as it is */
const fine = (c, k) => new Proxy(c, {
  get(t, n) { const v = t[n]; return typeof v === 'function' ? v.bind(t) : v; },
  set(t, n, v) { t[n] = n === 'lineWidth' ? v * k : v; return true; },
});
const page = (D, id, name) => { const g = glass.mpd({ id, view, name, D }); return { ...g, draw: (c, d, A) => g.draw(fine(c, 1.35), d, A) }; };

/* ---------------- LOCK/SHOOT ----------------
   the two lights on the canopy bow: yellow with the radar locked, and for a good shot (guide page 739). Their upper corner is out of the picture */
const LAMPS = [[[410, -9], [446, 51.5], [395.5, 81.5], [359, 23]], [[1570.5, -4], [1621.5, 30.5], [1576, 86], [1527.5, 57]]];
const lock = { id: 'lockLts', view, kind: 'inst', name: 'LOCK/SHOOT LIGHTS', x: 345, y: 0, w: 1292, h: 100,
  data: S => ({ on: S.caution.lockLt || S.caution.shootLt ? 1 : 0 }),
  draw(c, d) {
    if (!d.on) return;
    for (const q of LAMPS) {
      const x = q.reduce((a, p) => a + p[0], 0) / 4, y = q.reduce((a, p) => a + p[1], 0) / 4;
      const f = c.createRadialGradient(x, y, 6, x, y, 50); f.addColorStop(0, '#ffd21c'); f.addColorStop(.5, '#ffb60c'); f.addColorStop(.82, '#ff8a04'); f.addColorStop(1, '#e05a02');
      c.beginPath(); q.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath(); c.save(); c.shadowColor = 'rgba(255,150,20,.8)'; c.shadowBlur = 12; c.fillStyle = f; c.fill(); c.restore();
    }
  },
  read: S => S.caution.shootLt ? 'SHOOT' : S.caution.lockLt ? 'LOCK' : 'dark' };

/* ---------------- the dials of the view `front` ---------------- */
const LIE = {
  low: [[.564747, -.109154, 412.301], [-.00100435, .49277, 466.656], [-7.2494e-6, -.000111821, 1]],
  lowR: [[.575987, -.124603, 415.875], [.00768499, .48897, 462.565], [2.91942e-6, -.000120283, 1]],
  hyd: [[.441081, -.0888308, 515.447], [-.0600828, .451922, 544.715], [-5.3818e-5, -8.97636e-5, 1]],
};
/* `faces`: the photo has the bare dials already, so theirs is laid down only where it is asked for. `look` is a filter that brings a piece to this light */
function from(id, piece, { faces = false, look = '' } = {}) {
  const g = FRONT.find(o => o.id === id), [a, b, e] = LIE[piece], cx = g.x + g.w / 2, cy = g.y + g.h / 2;
  const at = (x, y) => { const z = e[0] * x + e[1] * y + 1; return [(a[0] * x + a[1] * y + a[2]) / z, (b[0] * x + b[1] * y + b[2]) / z]; };
  const [X, Y] = at(cx, cy), z = e[0] * cx + e[1] * cy + 1, m = [(a[0] - X * e[0]) / z, (b[0] - Y * e[0]) / z, (a[1] - X * e[1]) / z, (b[1] - Y * e[1]) / z];
  const P = [[g.x, g.y], [g.x + g.w, g.y], [g.x, g.y + g.h], [g.x + g.w, g.y + g.h]].map(p => at(...p)), L = [0, 1].map(k => Math.floor(Math.min(...P.map(p => p[k]))) - 1), R = [0, 1].map(k => Math.ceil(Math.max(...P.map(p => p[k]))) + 1);
  return { ...g, id: id.replace(/_front$/, '') + '_fight', view, deco: true, x: L[0], y: L[1], w: R[0] - L[0], h: Math.min(1080, R[1]) - L[1],
    draw(c, d, A) { c.save(); if (look) c.filter = look; c.transform(...m, X - m[0] * cx - m[2] * cy, Y - m[1] * cx - m[3] * cy); g.draw(c, d, faces ? A : { ...A, face() {} }); c.restore(); } };
}

const deco = id => ({ id: id + '_fight', view, deco: true });
export const gauges = [
  out, glass.hud({ id: 'hudF', view, name: 'HUD', thick: 1.8 }), lock,
  page('L', 'mpdLF', 'LEFT MPD'), page('R', 'mpdRF', 'RIGHT MPD'), page('C', 'mpdCF', 'MPCD'),
  glass.ufc(deco('ufcG')), glass.modeLts(deco('modeLts')), glass.warnLts(deco('warnLts')), glass.threatLt({ id: 'threatF', view }), glass.masterCau(deco('masterCau')), glass.fireLts(deco('fireLts')), glass.engMon(deco('engMon')),
  ...['asi', 'alt', 'aoaG', 'vvi'].map(k => from(k, 'low')), from('sai', 'low', { faces: true }), ...['hydUtil', 'hydPc1', 'hydPc2'].map(k => from(k, 'hyd')),
  from('cabin_front', 'lowR'), from('fuelN_front', 'lowR'), glass.fuelDrums(deco('fuelG')), from('fuelSel_front', 'lowR', { faces: true, look: 'brightness(1.5) saturate(.35)' }),
];
