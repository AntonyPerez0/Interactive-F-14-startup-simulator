/* ============================================================
   F-4E · THE OPTICAL SIGHT
   The red reticle on the glass, for every photo it shows in. Measured on guide pages 648, 658 and 659, in parts of the
   outer ring's radius, which is 25 mils: 1.432 degrees. A pipper of 2 mils, four arcs on 25 mils across, the ring of 50, a mark
   on top and at the sides, range ticks at one, two, four and five o'clock, and outside them the roll marks, which stay level.
   With a lock a thick bar runs from six o'clock up the right side: its end is the range.

   reticle({ id, view, name, box, at:[x, y] of the boresight line, deg: pixels to a degree, pane: the outline of the glass, ink })
   ============================================================ */
import { sightOn, reticle as where, rangeBar } from '../systems.js';

const RAD = Math.PI / 180, RING = 1.432, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
export function reticle({ box: [x, y, w, h], at, deg, pane, ink = 'rgba(255,116,98,.95)', ...g }) {
  const R = RING * deg;
  return { kind: 'inst', x, y, w, h, ...g,
    data(S) { const on = sightOn(S), p = on ? where(S) : { x: 0, y: 0 }, a = on ? rangeBar(S) : null; return { on: on ? 1 : 0, x: r2(p.x), y: r2(p.y), b: r1(S.air.bank), bar: a === null ? 0 : 1, n: a === null ? 180 : r1(a) }; },
    smooth: { b: 6, n: 4, x: 9, y: 9 },
    draw(c, d) {
      if (!d.on) return;
      const ray = (a, r0, r, wide) => { c.save(); c.rotate(a * RAD); c.fillRect(-wide * R / 2, -r * R, wide * R, (r - r0) * R); c.restore(); };
      c.save(); path(c, pane); c.clip();
      c.translate(at[0] + d.x * deg, at[1] - d.y * deg);
      c.strokeStyle = c.fillStyle = ink; c.shadowColor = 'rgba(255,90,70,.6)'; c.shadowBlur = 2;
      c.lineWidth = Math.max(1.6, .045 * R); c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke();
      c.beginPath(); c.arc(0, 0, Math.max(1.6, .045 * R), 0, 7); c.fill();
      for (const a of [0, 90, 180, 270]) { c.lineWidth = Math.max(1.6, .055 * R); c.beginPath(); c.arc(0, 0, R / 2, (a - 14.5) * RAD, (a + 14.5) * RAD); c.stroke(); }
      for (const a of [30, 60, 120, 150]) ray(a, 1, 1.11, .045);
      path(c, [[0, -1.12 * R], [.07 * R, -R], [-.07 * R, -R]]); c.fill(); ray(90, 1, 1.1, .15); ray(270, 1, 1.1, .15);
      c.save(); c.rotate(-d.b * RAD); path(c, [[-.09 * R, -1.3 * R], [.09 * R, -1.3 * R], [0, -1.16 * R]]); c.fill(); ray(90, 1.15, 1.27, .16); ray(270, 1.15, 1.27, .16); c.restore();
      if (d.bar) {
        c.lineWidth = .145 * R; c.beginPath(); c.arc(0, 0, .928 * R, (d.n - 90) * RAD, 90 * RAD); c.stroke();
        /* its end: a tab inwards, cut off at six o'clock when he is that near */
        const to = Math.min(180, d.n + 12.5); path(c, [[d.n, .99], [d.n, .69], [to, .69], [to, .99]].map(([a, r]) => [r * R * Math.sin(a * RAD), -r * R * Math.cos(a * RAD)])); c.fill();
      }
      c.restore();
    },
    read(S) { const a = sightOn(S) ? rangeBar(S) : null; return !sightOn(S) ? 'dark' : a === null ? 'on, no range' : 'range bar at ' + (Math.round(a / 30) || 12) + " o'clock"; } };
}
