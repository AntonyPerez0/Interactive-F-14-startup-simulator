/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · THE TEST PANEL
   Red over green, and ELEC and HYD, far back on the left. What they show is glass.js's; how they
   look alight is cut from the guide's own pictures of the two tests (page 83), laid into
   the panel as it lies here, with the light they throw on what is round them. Out, they are the photo's.
   ============================================================ */
import { art } from './laft.art.js';
import { testLts } from './glass.js';

/* the light round a lamp: `lie` is its lean, and it is 1.9 times as long as wide */
function halo(c, x, y, r, ink) {
  c.save(); c.translate(x, y); c.rotate(.36); c.scale(.62, 1);
  const f = c.createRadialGradient(0, 0, r * .3, 0, 0, r);
  for (const [at, a] of [[0, .62], [.35, .36], [.65, .12], [1, 0]]) f.addColorStop(at, `rgba(${ink},${a})`);
  c.fillStyle = f; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore();
}
const lamps = testLts({ id: 'testLts', view: 'laft', name: 'TEST LIGHTS', art });

export const gauges = [{ ...lamps, x: 370, y: 180, w: 400, h: 430,
  draw(c, d, A) {
    if (!A.has || !A.has('red')) return lamps.draw(c, d, A);
    if (d.r) halo(c, 517.8, 356, 112, '255,52,30');
    if (d.g) halo(c, 467.6, 486, 118, '120,255,170');
    if (d.r) A.put('red'); if (d.g) A.put('green'); if (d.word) A.put('words');
  } }];
