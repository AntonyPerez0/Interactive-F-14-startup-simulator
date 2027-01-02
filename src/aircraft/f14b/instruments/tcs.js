/* ============================================================
   F-14B · THE TCS PICTURE
   The camera's picture in green, on the back seat's TID (rio.js) and, in the gun attack, on the pilot's VDI (displays-vdi.js). Pages 309 and 373.
   ============================================================ */
import { range, placeOf, under } from '../../kit/ground.js';
import { groundData, paintGround, paintThings } from '../../kit/terrain.js';

const FOV = { wide: 12, nar: 4 };                      // degrees across: the trainer's own

/* what it shows when it looks at `to`, an id or a place. Where the cross is: from the nose, which is the middle of the picture when the camera looks straight ahead */
export function tcsData(S, to) {
  const r = range(S, to), p = placeOf(S, to), fov = FOV[S.sw.tcsFov];
  const at = [Math.max(-1, Math.min(1, r.az / 30)), Math.max(-1, Math.min(1, (r.el - S.air.pitch) / 30))].map(v => Math.round(v * 50) / 50);
  return { fov, at, land: groundData(S, { hdg: r.brg, pitch: r.el, bank: 0, at: [S.strike.me.n, S.strike.me.e, Math.max(S.air.alt, p.u + 100)] }) };
}
export function drawTcs(c, d, [x, y, w, h], round = 34) {
  const deg = w / d.fov, box = [x - w / 2, y - h / 2, w, h];
  c.save(); c.beginPath(); c.roundRect(...box, round); c.clip();
  paintGround(c, d.land, { x, y, deg }, box, { tone: 'ccd' }); paintThings(c, d.land, { x, y, deg }, box, { tone: 'ccd' });
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#48ff60'; c.fillRect(...box); c.globalCompositeOperation = 'source-over';
  c.strokeStyle = '#8df08a'; c.lineWidth = 1.6;
  const seg = (a, b, e, f) => { c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); };
  for (const k of [.35, .65]) seg(x - w / 2 + k * w, y - .15 * h, x - w / 2 + k * w, y + .15 * h);
  for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.strokeRect(x + i * 10 - 1, y + j * 10 - 1, 2, 2);
  const X = x + d.at[0] * w * .4, Y = y - d.at[1] * h * .4; seg(X - 60, Y, X - 6, Y); seg(X + 6, Y, X + 60, Y); seg(X, Y - 60, X, Y - 6); seg(X, Y + 6, X, Y + 60);
  c.restore();
}
