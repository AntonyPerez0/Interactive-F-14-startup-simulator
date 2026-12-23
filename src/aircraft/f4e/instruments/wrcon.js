/* ============================================================
   F-4E · WSO RIGHT CONSOLE
   The navigation computer's own position and variation: three rows of counter wheels, read
   without power. The photo was taken over Guam, so its digits are off and the wheels are laid
   in the slots, each in the perspective its own window has. What stands in front of the
   LONGITUDE window, the wind knob, goes back on top: it hides the first wheel.
   VARIATION shows whole degrees, EAST 006 for 6.0; the words NORTH, EAST and E are the photo's.
   ============================================================ */
import { art } from './wrcon.art.js';
import * as own from '../systems.js';

const RAD = Math.PI / 180;
/* x, y: the middle of the first wheel that can be seen; dx, dy to the next one; the way the
   digits run and the way they stand, in degrees; how big. Measured on the photographed ones. */
const ROWS = {
  lat: { x: 1014.5, y: 648.4, dx: 4.05, dy: -7.15, run: -61, down: 16, size: .95 },
  lon: { x: 1076.4, y: 712.8, dx: 7.3, dy: -16.3, run: -64, down: 15, size: .98 },
  magVar: { x: 941.4, y: 760.2, dx: 6, dy: -9.4, run: -59, down: 19, size: 1.08 },
};
const wheels = {
  lat: s => s.replace(/\D/g, ''),
  lon: s => s.replace(/\D/g, '').slice(1),                      // the first is behind the knob
  magVar: s => String(Math.round(parseFloat(s.replace(/[^\d.]/g, '')))).padStart(3, '0'),
};
const digits = S => Object.fromEntries(Object.keys(ROWS).flatMap(k => [...wheels[k](own.navWindow(S, k))].map((n, i) => [k + i, +n])));

export const gauges = [{
  id: 'navWin', view: 'wrcon', kind: 'inst', name: 'POSITION AND VARIATION WINDOWS', x: 926, y: 612, w: 186, h: 162, art,
  data: digits,
  smooth: Object.fromEntries(['lat0', 'lat1', 'lat2', 'lat3', 'lon0', 'lon1', 'lon2', 'lon3', 'magVar0', 'magVar1', 'magVar2'].map(k => [k, 5])),
  draw(c, d, A) {
    A.face('nav');
    c.save();
    c.globalCompositeOperation = 'lighter';                    // paint on the wheel, in the light of the slot
    for (const [k, r] of Object.entries(ROWS)) for (let i = 0; k + i in d; i++) {
      c.save();
      c.transform(Math.cos(r.run * RAD) * r.size, Math.sin(r.run * RAD) * r.size, Math.cos(r.down * RAD) * r.size, Math.sin(r.down * RAD) * r.size, r.x + r.dx * i, r.y + r.dy * i);
      c.globalAlpha = .25;                                     // no sharper than the photo round them
      for (const [u, v] of [[-.4, -.35], [.4, -.35], [-.4, .35], [.4, .35]]) A.drum('digits', d[k + i], [u - 4, v - 6, 8, 12]);
      c.restore();
    }
    c.restore();
    A.put('windKnob');
  },
  read: S => `${own.navWindow(S, 'lat')}, ${own.navWindow(S, 'lon')}, ${own.navWindow(S, 'magVar')}`,
}];
