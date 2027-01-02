/* ============================================================
   F-14B · INSTRUMENTS · THE DECOY, SEEN FROM OUTSIDE
   It drops away under the jet, and the sites that fire at it are miles ahead of it: no window shows either. So this is the outside view of the game,
   as a small picture over the photo, like kit/spotter.js for a bomb: beside the decoy and looking the way it glides, with the wings that come
   out of it, and the smoke that comes up at it from the ground (page 399). Where everything is says decoy.js.
   ============================================================ */
import { axes, body, clamp, dot, flat, glow, puff, rgb, ribbon, mix, RAD, SUN } from '../../kit/paint.js';
import { groundData, paintGround, paintThings } from '../../kit/terrain.js';
import { glides, gliding, wings, missiles, climbs, FLIES } from '../decoy.js';
import { find, placeOf, seen } from '../../kit/ground.js';

const BOX = [1300, 40, 560, 315], [X, Y, W, H] = BOX, FOV = 46;
const CAM = { x: X + W / 2, y: Y + H / 2, deg: W / 2 / Math.tan(FOV / 2 * RAD) * RAD };
const r1 = v => Math.round(v * 10) / 10;

/* ---------------- the decoy ---------------- feet: x forward, y right, z up. A square body with a pointed nose, straight wings that flip out, three fins */
function model(open) {
  const F = [], skin = [172, 176, 176], dark = [104, 110, 114];
  body(F, [[3.9, .06, .06], [3, .36, .3], [-3, .42, .36], [-3.9, .3, .28]], skin, dark, 4, .2);
  const back = (1 - open) * 78 * RAD, c = Math.cos(back), s = Math.sin(back);                       // folded they lie along its back
  for (const q of [-1, 1]) flat(F, [[.35, 0], [.2, 2.7], [-.25, 2.7], [-.35, 0]].map(([x, y]) => [x * c - y * s, q * (x * s + y * c), .42]), [214, 218, 218], dark);
  for (const a of [90, 210, 330]) { const C = Math.cos(a * RAD), N = Math.sin(a * RAD), p = (x, r) => [x, r * C, r * N]; flat(F, [p(-2.6, .3), p(-3.3, 1.3), p(-3.8, 1.3), p(-3.8, .3)], dark, dark); }
  return F;
}
function solid(c, land, F, at, hdg, pitch, bank) {
  const A = axes(hdg, pitch, bank), to = p => at.map((v, i) => v + A[0][i] * p[0] + A[1][i] * p[1] + A[2][i] * p[2]), eye = [land.strike.me.n, land.strike.me.e, land.air.alt];
  F.map(f => ({ f, m: to(f.m) })).map(o => ({ ...o, r: Math.hypot(...o.m.map((v, i) => v - eye[i])) })).sort((a, b) => b.r - a.r).forEach(({ f, m }) => {
    const n = A[0].map((_, i) => A[0][i] * f.n[0] + A[1][i] * f.n[1] + A[2][i] * f.n[2]), faces = dot(n, m.map((v, i) => eye[i] - v)) > 0; if (!faces && !f.both) return;
    const P = f.P.map(p => seen(land, CAM, to(p))); if (P.some(p => !p)) return;
    c.fillStyle = c.strokeStyle = rgb(mix([20, 24, 30], faces ? f.top : f.low, clamp(.55 + .5 * dot(n, SUN) * (faces ? 1 : -1), .3, 1))); c.lineWidth = .6;
    c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.fill(); c.stroke();
  });
}

/* ---------------- what there is to see ---------------- */
function data(S) {
  if (!S.strike || !gliding(S)) return { on: 0 };
  const d = S.strike.decoy, p = glides(d), h = d.way * RAD, side = -3, back = 23;                    // from behind it, a little to its left and over it
  const eye = [p[0] - Math.cos(h) * back - Math.sin(h) * side, p[1] - Math.sin(h) * back + Math.cos(h) * side, p[2] + 2.5];
  return { on: 1, way: r1(d.way), open: Math.round(wings(d) * 20) / 20, sway: r1(2.5 * Math.sin(d.t * .9)), land: groundData(S, { at: eye, hdg: d.way, pitch: -5 }), at: p,
    /* the smoke of each, as far as it has got: the places it was at, and how long ago. Seen from miles away it is drawn thicker than it is */
    up: missiles(S).map(({ id, age }) => { const now = Math.min(age, FLIES), N = Math.max(2, Math.ceil(now * 4)); return { from: placeOf(S, find(S, id)), age: r1(age), trail: Array.from({ length: N + 1 }, (_, i) => [...climbs(S, id, now * i / N), age - now * i / N]) }; }) };
}
function draw(c, d) {
  if (!d.on) return;
  c.save(); c.save(); c.beginPath(); c.roundRect(X + 2, Y + 2, W - 4, H - 4, 14); c.clip(); paintGround(c, d.land, CAM, BOX); paintThings(c, d.land, CAM, BOX);
  for (const m of d.up) {
    const P = m.trail.map(([n, e, u, ago], i) => { const q = seen(d.land, CAM, [n, e, u]); return q && { x: q.x, y: q.y, w: 1.6 + Math.min(4, ago * .5) + Math.min(5, 20 * q.px), a: clamp(1.1 - ago / 15, 0, .95), col: [244, 244, 242], s: i }; }).filter(Boolean), head = P.at(-1), foot = seen(d.land, CAM, m.from);
    if (foot && m.age < 6) { glow(c, foot.x, foot.y, 16 * Math.max(0, 1 - m.age / 1.5), [255, 190, 110], 1); puff(c, foot.x, foot.y, 4 + m.age * 1.4, [226, 216, 200], .8 * (1 - m.age / 6), 3); }
    ribbon(c, P);
    if (head && m.age < FLIES) glow(c, head.x, head.y, 9, [255, 200, 120], 1);
  }
  solid(c, d.land, model(d.open), d.at, d.way, -4, d.sway);
  const size = Math.round(H / 17);
  c.fillStyle = 'rgba(6,9,12,.62)'; c.fillRect(X, Y, W, size * 1.9); c.fillStyle = '#eef1f3'; c.font = `600 ${size}px Archivo,system-ui,sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('SEEN FROM OUTSIDE', X + size, Y + size * 1.02); c.restore();
  c.strokeStyle = 'rgba(238,241,243,.75)'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(X + 2, Y + 2, W - 4, H - 4, 14); c.stroke(); c.restore();
}
export const tald = { id: 'hudTald', view: 'hud', kind: 'inst', name: 'OUTSIDE VIEW, DECOY', x: X, y: Y, w: W, h: H, data, draw,
  read: S => !S.strike || !gliding(S) ? 'nothing has gone' : S.strike.drawn !== null ? 'missiles come up from the ground at the decoy' : wings(S.strike.decoy) < 1 ? 'the decoy has dropped clear' : 'the decoy glides, its wings open' };
