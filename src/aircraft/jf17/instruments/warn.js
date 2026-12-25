/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · WARNING PANEL
   The warning panel and OXY BLINK. To look right only: the oxygen gauge over them, the green beads of the
   AAP under them and its INS knob, which is worked in `rcon`, and the canopy handle.
   Nothing here is drawn. The photo has the captions out, OXY BLINK and eleven beads lit, the knob at NAV and
   the needle at 21; every other state is another of the guide's pictures, taken from the same seat, turned
   to lie on this one: the lamp test of page 22, the dark button and the knob of pages 83 and 92.
   ============================================================ */
import { art } from './warn.art.js';
import { aapDots, oxyBlink, warnings } from './glass.js';
import * as own from '../systems.js';

const view = 'warn', RAD = Math.PI / 180;

/* ---------------- forty-two captions ---------------- one figure for each, as they come from the systems */
const panel = { ...warnings({ id: 'warnP', view, name: 'WARNING PANEL' }), art,
  draw(c, d, A) { [...d.on].forEach((v, i) => { if (v === '1') A.put('w' + i, { alpha: d.dim ? .62 : 1 }); }); } };

/* ---------------- OXY BLINK ---------------- with it goes the green light on the plug over it: the lamp itself is what a step points at, the plug only looks right */
const wink = (o, y, h) => ({ ...oxyBlink({ view, ...o }), art, x: 1102, y, w: 112, h, draw(c, d, A) { if (d.on && !d.dim) return; A.face('oxy'); if (d.on) A.put('oxyLit', { alpha: .6 }); } });
const blink = wink({ id: 'oxyG', name: 'OXY BLINK' }, 236, 112), plug = wink({ id: 'oxyPlug_warn', name: 'PLUG OVER OXY BLINK', deco: true }, 124, 112);

/* ---------------- the beads of the AAP ---------------- dark ones are laid over those that are lit in the photo */
const LIT = Object.keys(art.sprites).filter(k => k.startsWith('d_'));
const beads = { ...aapDots({ id: 'aapG_warn', view, deco: true }), art, x: 1138, y: 808, w: 392, h: 266,
  draw(c, d, A) { for (const k of LIT) if (!d[k.slice(2)]) A.put(k); } };

/* ---------------- oxygen ---------------- hundreds of psi, 0 to 35.
   DIAL lays a circle, which the outer ends of the marks lie on, into the photo, as they were measured there: 0, 5, 10, 15, 30 and 35.
   A mark is 7.23 degrees. The needle is cut out whole, so it is the one at 15: at 21 its point is above the edge of the photo */
const DIAL = [89.29315, 46.21809, 535.09052, -38.49433, 98.34053, 77.9802, .00715, .00604], HOME = 15, STEP = 7.23;
const lay = (x, y) => { const [a, b, c, d, e, f, g, h] = DIAL, z = g * x + h * y + 1; return [(a * x + b * y + c) / z, (d * x + e * y + f) / z]; };
const ray = (v, r) => { const t = (-133.5 + STEP * v) * RAD; return [Math.sin(t) * r, -Math.cos(t) * r]; };
const turned = (v, r, side) => { const [x, y] = ray(v, r), [u, w] = ray(v + 90 / STEP, side); return lay(x + u, y + w); };
/* three points of the needle, where they were and where they are now, say how it lies */
function lie(v) {
  const p = [[.2, 0], [.95, 0], [.6, .1]], [a, b, c] = p.map(q => turned(HOME, ...q)), [A, B, C] = p.map(q => turned(v, ...q));
  const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - a[0], y2 = c[1] - a[1], D = x1 * y2 - x2 * y1, k = i => { const u = B[i] - A[i], w = C[i] - A[i]; return [(u * y2 - w * y1) / D, (w * x1 - u * x2) / D]; };
  const [m, n] = k(0), [o, q] = k(1); return [m, o, n, q, A[0] - m * a[0] - n * a[1], A[1] - o * a[0] - q * a[1]];
}
const oxygen = { id: 'oxyP_warn', view, kind: 'inst', deco: true, art, name: 'OXYGEN', x: 440, y: 0, w: 130, h: 76, smooth: { v: 4 },
  data: S => ({ v: Math.round(own.oxyPsi(S) * 100) / 100 }),
  draw(c, d, A) { A.face('dial'); c.save(); c.transform(...lie(d.v)); A.put('needle'); c.restore(); },
  read: S => (own.oxyPsi(S) * 100).toFixed(0) + ' psi' };

/* ---------------- the INS knob ---------------- */
const ins = { id: 'insKnob_warn', view, kind: 'inst', deco: true, art, name: 'INS KNOB', x: 1094, y: 774, w: 130, h: 122,
  data: S => ({ at: S.sw.insKnob }), draw(c, d, A) { if (d.at !== 'nav') { A.face('ins'); A.put('ins_' + d.at); } }, read: S => S.sw.insKnob };

/* ---------------- the canopy handle ---------------- worked in `rwall`, locked in the photo. The wall behind it is made up of what can be
   seen of it; the handle in its other places is laid out from its measures, in the light of this photo, as far back as it is in `rcon` */
const canopy = { id: 'canopyHandle_warn', view, kind: 'inst', deco: true, art, name: 'CANOPY HANDLE', x: 1480, y: 240, w: 440, h: 780,
  data: S => ({ at: S.sw.canopyHandle }), draw(c, d, A) { if (d.at === 'lock' || !d.at) return; A.face('vent'); A.put('hand_' + d.at); }, read: S => S.sw.canopyHandle };
/* OXY BLINK is mirrored in the air vent, a green point: gone while it is dark */
const spark = { ...oxyBlink({ id: 'oxyG_vent', view, deco: true }), art, name: 'OXY BLINK IN THE VENT', x: 1482, y: 512, w: 30, h: 30, draw(c, d, A) { if (!d.on) A.face('spark'); } };

/* the MSL volume knob just looks in at the lower edge: of its pointer nothing is to be seen but at MIDDLE */
const msl = { id: 'volMsl_warn', view, kind: 'inst', deco: true, art, name: 'MSL VOLUME', x: 1806, y: 1056, w: 60, h: 24,
  data: S => ({ at: S.sw.volMsl }), draw(c, d, A) { if (d.at !== 'mid') A.face('msl'); }, read: S => S.sw.volMsl };

export const gauges = [panel, blink, plug, beads, oxygen, ins, spark, msl, canopy];
