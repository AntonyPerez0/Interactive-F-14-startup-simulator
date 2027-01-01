/* ============================================================
   F/A-18C HORNET · THE HUD AT THE GROUND
   The bombing marks of pages 376, 377, 381 and 382, and the ring of rockets and gun of 390 to 393, of Chuck's guide, and the diamond, the cue and the words of the GPS weapons, from hudMarks() of strike.js: places in degrees
   right and up of the waterline. Sizes are measured on those pictures. c is clipped to the glass and in the HUD's ink.
   ============================================================ */
import { line, ring } from '../../../core/glyphs.js';

export function drawBombsight(c, d, { X, Y, deg: k, word, right, top }) {
  const at = p => [X + p[0] * k, Y - p[1] * k], v = at(d.fpm);
  /* under the altitude box, one under the other */
  const row = (s, n) => word(c, s, right, top + n * 27, { h: 14, align: 'left' });
  if (d.mode) row(d.mode, 0);
  /* the laser armed or firing, 2.9 degrees over the velocity vector; CODE boxed and flashing while the next bomb has none: pages 437 and 438 */
  if (d.laser) word(c, d.laser, v[0], v[1] - 2.9 * k, { h: 14 });
  if (d.code === 1) { const y = Y + 9.8 + 3.05 * k; word(c, 'CODE', right - 36, y, { h: 12 }); c.strokeRect(right - 62, y - 10, 52, 20); }      // on the line of AUTO, left of it
  if (d.rel !== undefined) row(d.rel + ' REL', 1);
  if (d.left) row(d.left, 1);
  if (d.tti !== undefined) row(d.tti + ' TTI', 1);
  if (d.tgt !== undefined) row(d.tgt + ' TGT', 2);
  if (d.asl) { const [a, b] = d.asl.map(at), f = 3; line(c, a[0] + (a[0] - b[0]) * f, a[1] + (a[1] - b[1]) * f, b[0] - (a[0] - b[0]) * f, b[1] - (a[1] - b[1]) * f); }
  if (d.cue) { const [x, y] = at(d.cue); line(c, x - 1.45 * k, y, x + 1.45 * k, y); }
  if (d.line) {                                                        // the fall line, the cross on it or the bar above it
    const [x, y] = at(d.line);
    line(c, v[0], v[1] + 8.3, x, y + (d.cross ? .9 * k : 0));
    if (d.cross) line(c, x - .9 * k, y, x + .9 * k, y);
    else { const [u, w] = at([d.fpm[0] + (d.line[0] - d.fpm[0]) * .6, d.bar]); line(c, u - 1.45 * k, w, u + 1.45 * k, w); }
  }
  if (d.pull !== undefined) { const y = at([0, d.pull])[1]; for (const s of [-1, 1]) line(c, v[0] + s * 1.5 * k, y - .4 * k, v[0] + s * 1.5 * k, y, v[0] + s * .45 * k, y); }
  if (d.ring) {                                                        // unwinds anticlockwise with the range; the long stroke outside is where IN RNG comes up
    const [x, y] = at(d.ring), R = 1.45 * k, out = (h, a, b) => { const s = Math.sin(h * Math.PI / 6), q = Math.cos(h * Math.PI / 6); line(c, x + s * a, y - q * a, x + s * b, y - q * b); };
    for (let h = 0; h < 12; h++) out(h, R, R + .25 * k);
    out(d.top, R, R + .5 * k); out(d.arc, R - .4 * k, R); out(0, R, R + .5 * k);
    c.save(); c.lineWidth = 3; ring(c, x, y, R, 0, Math.max(.1, d.arc * 30)); c.restore();
    c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill();
    if (d.rng) word(c, 'IN RNG', x, y - 1.95 * k, { h: 14 });
    if (d.x) { const r = 2.4 * k, Y = v[1] + 2.4 * k; line(c, v[0] - r, Y - r, v[0] + r, Y + r); line(c, v[0] - r, Y + r, v[0] + r, Y - r); }
  }
  if (d.rows) for (const [down, s, out] of d.rows) {                                 // GPS weapons: pages 403 to 417 and 428
    const y = Y + 9.8 + down * k, w = word(c, s, right - 3, y, { h: 12, align: 'left' });
    if (out) { line(c, right - 7, y - 10, right + w + 1, y + 10); line(c, right - 7, y + 10, right + w + 1, y - 10); }      // a Maverick without a lock: page 441
  }
  if (d.tri) { const [x, y] = at(d.tri), u = .35 * k, v = .4 * k; line(c, x - u, y - v / 2, x + u, y - v / 2, x, y + v / 2, x - u, y - v / 2); }      // where the Maverick looks: pages 441 and 447
  if (d.dia) { const [x, y] = at(d.dia), r = .32 * k; line(c, x, y - r, x + r, y, x, y + r, x - r, y, x, y - r); }
  if (d.steer !== undefined) { const x = X + d.steer * 8.75, y = 52.5, r = 4.6; line(c, x, y - r, x + r, y, x, y + r, x - r, y, x, y - r); }      // the steering cue under the heading scale
  if (d.loc) {                                                         // where the target is when the glass ends before it, and how many degrees from the nose
    const [a, b, n] = d.loc, l = 1.8 * k, x = v[0] + a * l, y = v[1] - b * l, t = Math.atan2(-b, a);
    line(c, v[0] + a * 8.3, v[1] - b * 8.3, x, y); line(c, x - Math.cos(t - .4) * 7, y - Math.sin(t - .4) * 7, x, y, x - Math.cos(t + .4) * 7, y - Math.sin(t + .4) * 7); word(c, n, x + 13, y + 6, { h: 12 });
  }
  if (d.ball) { const [x, y] = at(d.ball); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(c, x + Math.sin(a) * 1.3 * k, y - Math.cos(a) * 1.3 * k, x + Math.sin(a) * 1.75 * k, y - Math.cos(a) * 1.75 * k); } ring(c, x, y, 1.5); }
  if (d.td) {                                                          // four open corners and a dot
    const [x, y] = at(d.td), r = .38 * k, s = .14 * k;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(c, x + a * r, y + b * (r - s), x + a * r, y + b * r, x + a * (r - s), y + b * r);
    ring(c, x, y, 1.6);
  }
}
