/* ============================================================
   AV-8B · INSTRUMENTS · FLAPS AND GEAR
   The FLAPS window and the lamps of the gear. To look right only: the armament windows, the corner
   of the left display, STO, and the switches of the left console and MASTER ARM as they stand.

   The photo was taken with the gear down and locked, so its green lamps are lit already: a dark
   lamp is what is laid over it. That dark glass, and the switches where they are not as
   photographed, are pieces of other pictures of this cockpit, laid over this one
   (tools/photos/av8b/lfwd-a and lfwd-b).
   ============================================================ */
import { art } from './lfwd.art.js';
import { flapWin, gearLts, armPanel, mpcd, smallLt } from './glass.js';

const view = 'lfwd';

/* amber, behind the lower glass: two bulbs, as in the green ones above */
const AMBER = [[1229, 566], [1166, 618], [1227.5, 650.5], [1158, 703.5]], LEAN = 25 * Math.PI / 180;
function amber(c) {
  AMBER.forEach(([x, y], i) => {
    c.save(); c.translate(x, y); c.rotate(LEAN);
    for (const u of [-10.5, 10.5]) {
      c.save(); c.translate(u, 0); c.scale(1, .68);
      const f = c.createRadialGradient(0, 0, 0, 0, 0, 14); f.addColorStop(0, '#fff6d8'); f.addColorStop(.38, '#ffdf86'); f.addColorStop(.62, 'rgba(255,150,20,.92)'); f.addColorStop(1, 'rgba(120,50,0,0)');
      c.fillStyle = f; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); c.restore();
    }
    c.strokeStyle = '#4a2606'; c.lineWidth = 1.6; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    [[[-3, 4], [-3, -4], [3, 4], [3, -4]], [[-1.5, -4], [-1.5, 4], [2.5, 4]], [[-3, 4], [-3, -4], [1, -4], [2.6, -2.4], [1, -.4], [-3, -.4], [0, -.4], [3, 4]], [[-3.4, 4], [-3.4, -4], [0, 1], [3.4, -4], [3.4, 4]]][i].forEach(([X, Y], k) => c[k ? 'lineTo' : 'moveTo'](X, Y));
    c.stroke(); c.restore();
  });
}
const lamps = { ...gearLts({ id: 'gearLts', view, name: 'LANDING GEAR LIGHTS' }), art, draw(c, d, A) { if (!d.g) A.face('lamps'); if (d.a) amber(c); } };

/* the window as photographed says 25: blank first, then the figures, as big as they are there */
const base = flapWin({ id: 'flapW', view, name: 'FLAPS WINDOW' }), HOLE = [[1001.8, 475], [1039.5, 491.4], [1029, 512.7], [993, 496.5]];
const flaps = { ...base, x: 988, y: 470, w: 56, h: 48, art, draw(c, d, A) {
  A.face('flapDark'); if (!d.t) return;
  c.save(); c.beginPath(); HOLE.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
  c.translate(1015.7, 493); c.scale(1.1, 1.1); c.translate(-1015.5, -492); base.draw(c, d, A); c.restore();
} };

/* The armament windows show what the photo does, but for three things: nothing without power, no SEL over 2 and 6
   unless it is chosen, and in air-to-air two bars for the fuze and SEL where a Sidewinder hangs */
const armBase = armPanel({ id: 'arm_lfwd', view, deco: true });
const arm = { ...armBase, x: 1460, y: 174, w: 460, h: 572, art, draw(c, d, A) {
  if (!d.mode) { A.face('armDark'); return; }
  if (d.fuz !== 'SAFE') { A.face('fuz'); for (const [dx, dy] of [[66, 53], [89, 70]]) A.put('bar', { dx, dy }); }
  if (!d.sel.includes('2')) A.face('dash2');
  if (!d.sel.includes('6')) A.face('dash6');
  if (d.sel.includes('1')) A.put('sel2', { dx: -52.6, dy: -42.8 });
  if (d.sel.includes('7')) A.put('sel6', { dx: 57, dy: 44.6 });
} };

/* a switch worked in another picture: how it stands where it is not as photographed */
const stands = (sw, [x, y, w, h], ...states) => ({
  id: `${sw}_lfwd`, view, kind: 'inst', name: '', deco: true, x, y, w, h, art,
  data: S => ({ at: states.includes(S.sw[sw]) ? S.sw[sw] : '' }),
  draw(c, d, A) { if (d.at) A.face(sw + d.at[0].toUpperCase() + d.at.slice(1)); },
});

export const gauges = [
  flaps,
  lamps,
  arm,
  mpcd({ id: 'mpcdL_lfwd', view, side: 'l', deco: true }),
  smallLt({ id: 'stoLt_lfwd', view, deco: true }),
  stands('qFeel', [296, 858, 86, 90], 'off'),
  stands('rpsYaw', [468, 828, 84, 84], 'off', 'test'),
  stands('sasYaw', [214, 884, 74, 104], 'off'),
  stands('sasRoll', [282, 994, 106, 86], 'off'),
  stands('masterArm', [1430, 0, 108, 46], 'on'),
];
