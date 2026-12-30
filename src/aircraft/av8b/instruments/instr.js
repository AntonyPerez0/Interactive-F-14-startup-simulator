/* ============================================================
   AV-8B · INSTRUMENTS · THE STANDBY PANEL
   Airspeed, attitude, altimeter, angle of attack, climb, turn and slip and the fuel. Round the
   edge, only to look right: the displays, the armament panel, the gear lights, the hydraulics, and
   the switches of other pictures that show here too.

   The faces without their needles (tools/photos/av8b/instr-clean.jpg) are the photo itself with what
   the needle hid taken from other pictures of the same dials. Every scale was measured off the printed
   marks: `scale` is how far the needle turns from the top, on the round dial, for its tip to stand
   on the mark; `E` is what the round dial became in the photo and `p` where the needle is pinned.
   The drum of the attitude was measured in three pictures with the jet in three attitudes; all its marks
   come out within a pixel.
   ============================================================ */
import { art } from './instr.art.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';
import { mpcd, armPanel, hydPanel, warnLts, cautLts, gearLts, fuelPanel, NEAR_ARM } from './glass.js';

const view = 'instr', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const inst = o => ({ view, kind: 'inst', art, ...o });
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
const line = (c, P, w, ink) => { path(c, P); c.lineWidth = w; c.strokeStyle = ink; c.stroke(); };
const soft = (c, px) => { const m = c.getTransform(); c.filter = `blur(${px * Math.hypot(m.a, m.b)}px)`; };        // the photo is not as sharp as a pen

/* ---------------- a needle, turned in the plane of its dial ---------------- */
const turned = (c, { p, E }, deg, fn) => {
  const [a, b, d, e] = E, k = a * e - b * d;
  c.save(); c.translate(...p); c.transform(a, b, d, e, 0, 0); c.rotate(deg * RAD); c.transform(e / k, -b / k, -d / k, a / k, 0, 0); c.translate(-p[0], -p[1]); fn(); c.restore();
};
const dial = g => inst({ id: g.id, name: g.name, deco: g.deco, x: g.x, y: g.y, w: g.w, h: g.h,
  data: S => ({ a: r1(g.angle ? g.angle(S) : angleOf(g.scale, g.value(S))), ...(g.more && g.more(S)) }), smooth: { a: 5, ...g.smooth },
  draw(c, d, A) { A.face(g.face); if (g.under) g.under(c, d, A); turned(c, g, d.a - g.home, () => A.put(g.put)); },
  read: g.read });

/* ---------------- airspeed ---------------- hundreds of knots. There is nothing printed below 100: at rest it stands in the gap at the top */
const asi = dial({ id: 'asi', name: 'AIRSPEED', x: 706, y: 456, w: 142, h: 130, p: [778.8, 527.3], E: [1.0167, .0166, .0166, .9341], face: 'asi', put: 'asiN', home: 118.5,
  scale: [[0, -3.1], [50, 13], [100, 29.5], [150, 46.3], [200, 63.7], [250, 81.7], [300, 100.6], [350, 120.2], [400, 140.4], [450, 161], [500, 181.5], [550, 201.7], [600, 221.3], [650, 240.1], [700, 258.2], [750, 275.6], [800, 292.4], [850, 308.8], [900, 324.9], [950, 340.9]],
  value: S => S.air.ias, read: S => S.air.ias.toFixed(0) + ' kt' });

/* ---------------- angle of attack ---------------- in units. The white block lies from 6.5 to 8.5 */
const aoaG = dial({ id: 'aoaG', name: 'ANGLE OF ATTACK', x: 710, y: 651, w: 156, h: 134, p: [786.9, 712.4], E: [.9002, .0023, .0023, .7863], face: 'aoa', put: 'aoaN', home: 107.2,
  scale: [[-5, 212.7], [-4, 205.6], [-3, 198.3], [-2, 190.6], [-1, 183.7], [0, 175.7], [1, 168.7], [2, 161.4], [3, 153.7], [4, 146.6], [5, 139.1], [6, 131.6], [7, 122], [8, 112], [9, 101.7], [10, 93.5], [11, 86.3], [12, 78.3], [13, 70.6], [14, 62.6], [15, 54.4], [16, 46.7], [17, 39], [18, 30.6], [19, 23.1], [20, 15.1], [21, 7.1], [22, -.9], [23, -9.1], [24, -17.2], [25, -25.4]],
  value: S => S.air.aoa, read: S => S.air.aoa.toFixed(0).replace('-0', '0') + ' units' });

/* ---------------- climb ---------------- thousands of feet a minute, 0 at the left */
const vsi = dial({ id: 'vsi', name: 'VERTICAL SPEED', x: 948, y: 643, w: 150, h: 134, p: [1023.3, 710.4], E: [1, 0, 0, .889], face: 'vsi', put: 'vsiN', home: -25.6,
  scale: [[-6, -259.2], [-5, -246.1], [-4, -227.6], [-3.5, -218], [-3, -207.8], [-2.5, -194.3], [-2, -181.6], [-1.5, -163.6], [-1, -147.7], [-.9, -143.1], [-.8, -138.6], [-.7, -133.7], [-.6, -129.1], [-.5, -124.4], [-.4, -117.6], [-.3, -111], [-.2, -104.4], [-.1, -97.2], [0, -90.6], [.1, -84.1], [.2, -77.1], [.3, -70.1], [.4, -63.4], [.5, -56.6], [1, -32.2], [2, 2.3], [3, 29.2], [4, 49.7], [5, 67.5], [6, 80.4]],
  value: S => S.air.vs / 1000, read: S => (Math.round(S.air.vs / 50) * 50 || 0) + ' ft/min' });

/* ---------------- the altimeter ----------------
   The needle goes round once for 1000 ft. The counter has a striped flag or a 1 for the ten thousands,
   a wheel of thousands and one of hundreds; the last two noughts are painted on. A wheel stands still and
   rolls over in the last feet before the next figure. */
const ALT = [[0, 0], [100, 35.3], [200, 71.5], [300, 108.6], [400, 146.1], [500, 183.4], [600, 220], [700, 255.6], [800, 290.5], [900, 325.1], [1000, 360]];
const FIG = {
  0: 'M2,0C-.6,0 -.6,6 2,6C4.6,6 4.6,0 2,0Z', 1: 'M2,0L2,6', 2: 'M.2,1.7C.3,-.6 3.8,-.6 3.7,1.8C3.6,3 1.4,4.4 .1,6L3.8,6', 3: 'M.4,0L3.6,0L1.9,2.4C4.5,2.3 4.5,6 2,6C.9,6 .2,5.5 0,4.7', 4: 'M2.8,6L2.8,0L-.1,4.4L4.1,4.4',
  5: 'M3.6,0L.7,0L.3,2.8C1.6,1.7 4,2.2 4,4C4,6.3 .8,6.7 0,4.9', 6: 'M3,0L.5,3.2C-.9,5.8 1,6 2,6C4.6,6 4.6,2.2 2,2.2C1.2,2.2 .7,2.7 .4,3.4', 7: 'M0,0L3.9,0L1.3,6', 8: 'M2,2.7C0,2.7 0,0 2,0C4,0 4,2.7 2,2.7C-.6,2.7 -.6,6 2,6C4.6,6 4.6,2.7 2,2.7Z', 9: 'M1,6L3.5,2.8C4.9,.2 3,0 2,0C-.6,0 -.6,3.8 2,3.8C2.8,3.8 3.3,3.3 3.6,2.6' };
const STROKES = Object.fromEntries(Object.entries(FIG).map(([n, d]) => [n, d.match(/[MLCZ][^MLCZ]*/g).map(t => [t[0], (t.slice(1).match(/-?[\d.]+/g) || []).map(Number)])]));
function wheel(c, v, x) {
  const n = Math.floor(v), f = v - n;
  for (const [m, y] of [[n, 633.9 + f * 14.4], [n + 1, 633.9 - (1 - f) * 14.4]]) {
    if (y < 621 || y > 647) continue;
    c.beginPath();
    for (const [k, p] of STROKES[((m % 10) + 10) % 10]) { const q = p.map((u, j) => j % 2 ? y + (u - 3) * 1.93 : x + (u - 2) * 2.05);
      if (k === 'M') c.moveTo(...q); else if (k === 'C') c.bezierCurveTo(...q); else if (k === 'Z') c.closePath(); else c.lineTo(...q); }
    c.stroke();
  }
}
const roll = (v, last) => { const n = Math.floor(v), f = v - n; return n + (f > 1 - last ? (f - 1 + last) / last : 0); };
const setTo = S => S.sw.baroKnob === 'set';
const alt = dial({ id: 'alt', name: 'ALTIMETER', x: 1194, y: 580, w: 162, h: 146, p: [1275.4, 655.5], E: [.9983, -.0251, -.0251, .8946], face: 'alt', put: 'altN', home: 65.5,
  angle: S => { const v = Math.max(0, S.air.alt); return Math.floor(v / 1000) * 360 + angleOf(ALT, v % 1000); },
  more: S => { const v = Math.max(0, S.air.alt), h = roll(v / 100, .16), t = roll(h / 10, .1); return { h: r2(h), t: r2(t), k: Math.floor(v / 10000), set: setTo(S) ? 1 : 0 }; },
  under(c, d, A) {
    if (d.set) A.face('set67');
    c.save(); c.beginPath(); c.rect(1230.6, 625.9, 42, 15.5); c.clip();
    if (d.k) { c.fillStyle = 'rgb(18,18,19)'; c.fillRect(1230.6, 625, 12.6, 17); }
    soft(c, .48); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 1.2; c.strokeStyle = 'rgb(172,171,163)';
    if (d.k) wheel(c, d.k, 1237.2);
    wheel(c, d.t, 1250.9); wheel(c, d.h, 1265.3);
    c.restore();
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft, ' + (setTo(S) ? '29.67' : '29.92') });

/* ---------------- the attitude drum ----------------
   A drum 295 pixels thick, seen from above, behind a round window, with a cap over its top and one over its foot that
   roll with it. `at` is how far from the aeroplane a mark lies that is `d` degrees over the nose. */
const AD = [1017.9, 478.5], OPEN = [1018.2, 477.9, 60.9, 54.6], Q = .896, HALF = 58.6;
const at = d => -147.55 * (Math.sin((d - 32.4) * RAD) + .5358) / Q;
const DARK = 'rgb(14,23,35)', PALE = 'rgb(150,150,146)';
const BIG = { 3: 'M-.8,-1L.85,-1L-.05,-.18C1.1,-.2 1.2,1 0,1C-.5,1 -.85,.75 -.95,.4', 0: 'M0,-1C-1.15,-1 -1.15,1 0,1C1.15,1 1.15,-1 0,-1Z' };
const WORD = { C: [[1.9, .9], [1.5, .15], [1, 0], [.35, .4], [0, 2], [.35, 3.6], [1, 4], [1.6, 3.8], [2, 3]], L: [[0, 0], [0, 4], [1.9, 4]], I: [[0, 0], [0, 4]], M: [[0, 4], [0, 0], [.95, 2.5], [1.9, 0], [1.9, 4]], V: [[0, 0], [.85, 4], [1.7, 0]] };
function word(c, s, x, y, k, ink) {                                          // x, y the left end and the middle; 4 k high
  c.strokeStyle = ink; c.lineWidth = 1.35; c.lineJoin = c.lineCap = 'round';
  for (const t of s) {
    const go = P => { path(c, P.map(([u, v]) => [x + u * k, y + (v - 2) * k])); c.stroke(); };
    if (WORD[t]) go(WORD[t]);
    else if (t === 'D') { c.beginPath(); c.moveTo(x, y - 2 * k); c.lineTo(x + .7 * k, y - 2 * k); c.bezierCurveTo(x + 2.4 * k, y - 2 * k, x + 2.4 * k, y + 2 * k, x + .7 * k, y + 2 * k); c.lineTo(x, y + 2 * k); c.closePath(); c.stroke(); }
    else if (t === 'B') { c.beginPath(); c.moveTo(x, y + 2 * k); c.lineTo(x, y - 2 * k); c.lineTo(x + .9 * k, y - 2 * k); c.bezierCurveTo(x + 2 * k, y - 2 * k, x + 2 * k, y - .1 * k, x + .9 * k, y - .1 * k); c.lineTo(x, y - .1 * k); c.moveTo(x + .9 * k, y - .1 * k); c.bezierCurveTo(x + 2.3 * k, y - .1 * k, x + 2.3 * k, y + 2 * k, x + .9 * k, y + 2 * k); c.lineTo(x, y + 2 * k); c.stroke(); }
    else if (t === 'E') { go([[1.8, 0], [0, 0], [0, 4], [1.9, 4]]); go([[0, 1.9], [1.5, 1.9]]); }
    x += k * (t === 'V' ? 2.35 : 2.75);
  }
}
const curve = (c, s, x, y, a, b, ink, w) => { c.beginPath(); for (const t of s.match(/[MLCZ][^MLCZ]*/g)) { const q = (t.slice(1).match(/-?[\d.]+/g) || []).map((u, j) => j % 2 ? y + u * b : x + u * a); t[0] === 'M' ? c.moveTo(...q) : t[0] === 'C' ? c.bezierCurveTo(...q) : t[0] === 'Z' ? c.closePath() : c.lineTo(...q); } c.lineWidth = w; c.strokeStyle = ink; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const adi = inst({ id: 'adi', name: 'STANDBY ATTITUDE', x: 950, y: 416, w: 138, h: 124,
  data: S => S.power ? { pitch: r2(clamp(own.pitch(S), -85, 85)), bank: r1(S.air.bank) } : { pitch: 0, bank: 0 }, smooth: { pitch: 6, bank: 6 },
  draw(c, d) {
    c.beginPath(); c.ellipse(...OPEN, 0, 0, 7); c.clip();
    c.fillStyle = 'rgb(21,22,24)'; c.fillRect(950, 416, 138, 124);
    c.save(); c.translate(...AD); c.scale(1, Q); c.rotate(-d.bank * RAD);
    /* the two halves of the drum */
    c.save(); c.beginPath(); c.rect(-HALF, -46.3, 2 * HALF, 92.6); c.clip();
    const h = at(-d.pitch) + 2;
    if (h > -47) {
      const g = c.createLinearGradient(-HALF, 0, HALF, 0); [[0, 'rgb(112,117,121)'], [.05, 'rgb(118,123,127)'], [.3, 'rgb(120,125,129)'], [.62, 'rgb(115,120,123)'], [.92, 'rgb(110,114,117)'], [1, 'rgb(92,96,99)']].forEach(([p, k]) => g.addColorStop(p, k));
      c.fillStyle = g; c.fillRect(-HALF, -47, 2 * HALF, h + 47);
      const u = c.createLinearGradient(0, -46.3, 0, 22); u.addColorStop(0, 'rgba(66,76,90,.26)'); u.addColorStop(.4, 'rgba(90,98,108,.1)'); u.addColorStop(1, 'rgba(128,132,132,.08)'); c.fillStyle = u; c.fillRect(-HALF, -47, 2 * HALF, h + 47);
    }
    if (h < 47) { const g = c.createLinearGradient(0, h, 0, h + 16); g.addColorStop(0, 'rgb(23,20,16)'); g.addColorStop(1, 'rgb(19,18,17)'); c.fillStyle = g; c.fillRect(-HALF, h, 2 * HALF, 47 - h + 47); }
    soft(c, .5);
    { const g = c.createLinearGradient(-HALF, 0, HALF, 0); g.addColorStop(0, 'rgb(176,175,168)'); g.addColorStop(.7, 'rgb(172,172,166)'); g.addColorStop(1, 'rgb(150,151,146)'); c.fillStyle = g; c.fillRect(-HALF, h - 3.9, 2 * HALF, 3.7); }
    /* its marks. The short ones at 5 lie a little high */
    for (let e = -60; e <= 60; e += 5) {
      if (!e) continue;
      const v = e - d.pitch, y = at(v + (e === 5 ? .6 : e === -5 ? -.3 : 0)); if (Math.abs(v) > 60 || Math.abs(y) > 58) continue;
      const k = Math.max(.35, Math.cos((v - 32.4) * RAD)), up = e > 0, ink = up ? DARK : PALE, t = (up ? 2.25 : 1.35) * (.4 + .6 * k), x = 1.8, bar = (a, b) => { c.lineCap = 'butt'; line(c, [[a, y], [b, y]], t, ink); };
      if (Math.abs(e) % 30 === 0) {
        bar(x - 6.6, x + 6.6); bar(-45, -30); bar(30, 45);
        const n = Math.abs(e) === 30 ? '30' : '60';
        curve(c, n === '30' ? BIG[3] : 'M.6,-1L-.75,.2C-1.2,1 -.4,1 0,1C1.1,1 1.1,-.25 0,-.25C-.4,-.25 -.7,-.05 -.85,.3', x - 15.2, y, 4.7, 10.4 * k, ink, up ? 2 : 1.4); curve(c, BIG[0], x + 15.6, y, 4.7, 10.4 * k, ink, up ? 2 : 1.4);
      } else if (e % 10 === 0) { c.lineCap = 'butt'; line(c, [[-45, y], [44.6, y]], t, ink); }
      else bar(x - 8.1, x + 8.1);
      if (Math.abs(e) === 15) { c.save(); c.translate(0, y); c.scale(1, k); word(c, up ? 'CLI' : 'DI', up ? -23.4 : -18.6, 0, up ? 2.55 : 2.4, ink); word(c, up ? 'MB' : 'VE', up ? 14.9 : 13.4, 0, up ? 2.55 : 2.4, ink); c.restore(); }
    }
    c.filter = 'none'; c.restore();
    /* the caps, and the pointer on the upper one */
    { const g = c.createLinearGradient(0, -62, 0, -46); [[0, 'rgb(38,42,46)'], [.2, 'rgb(74,81,87)'], [.45, 'rgb(106,114,121)'], [.75, 'rgb(121,130,136)'], [1, 'rgb(127,135,140)']].forEach(([p, k]) => g.addColorStop(p, k)); c.fillStyle = g; c.fillRect(-64, -70, 128, 23.9); }
    { const g = c.createLinearGradient(0, 37, 0, 44.4); g.addColorStop(0, 'rgba(20,20,22,0)'); g.addColorStop(1, 'rgba(20,20,22,.7)'); c.fillStyle = g; c.fillRect(-64, 37, 128, 7.4); c.fillStyle = 'rgb(20,20,22)'; c.fillRect(-64, 44.4, 128, 22); }
    soft(c, .45); path(c, [[1.1, -60.2], [-3.6, -47.2], [5.6, -47.2]]); c.closePath(); c.lineJoin = 'miter'; c.lineWidth = 2; c.strokeStyle = 'rgb(18,26,34)'; c.stroke(); c.fillStyle = 'rgb(204,206,201)'; c.fill();
    c.restore();
    /* the edge of the window throws a shadow, more at the top */
    { c.save(); soft(c, 1); c.lineWidth = 2.4; c.strokeStyle = 'rgba(14,16,18,.55)'; c.beginPath(); c.ellipse(OPEN[0], OPEN[1], OPEN[2] + .6, OPEN[3] + .6, 0, 0, 7); c.stroke(); c.restore(); }
    /* the aeroplane, which stays where it is, and the wire that holds it */
    c.save(); soft(c, .45);
    c.lineCap = 'butt'; c.strokeStyle = 'rgb(20,28,38)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(999.3, 481); c.bezierCurveTo(1002.2, 498, 1032.6, 498.4, 1036.4, 481); c.stroke();
    c.beginPath(); c.moveTo(1060.4, 480.6); c.bezierCurveTo(1062.6, 485.6, 1066.6, 489.6, 1080, 489.8); c.stroke();
    line(c, [[999.8, 478.6], [1035.8, 478.6]], 1.8, 'rgb(24,32,42)');
    const wing = (x, y, w, H) => { const g = c.createLinearGradient(0, y, 0, y + H); g.addColorStop(0, 'rgb(150,152,150)'); g.addColorStop(.35, 'rgb(180,181,175)'); g.addColorStop(1, 'rgb(172,173,168)'); c.fillStyle = g; c.fillRect(x, y, w, H); };
    wing(972.7, 476.8, 27.2, 4.3); wing(1035.3, 476.9, 27.7, 4);
    c.fillStyle = 'rgb(182,183,178)'; c.beginPath(); c.arc(1017.8, 478.6, 2.75, 0, 7); c.fill();
    c.restore();
  },
  read: S => own.adiSays(S) });

/* ---------------- only to look right ---------------- */
/* turn and slip: a block is 22 pixels. The ball lies between its two hairs */
const turnI = inst({ id: 'turn_instr', name: 'TURN AND SLIP', deco: true, x: 750, y: 892, w: 96, h: 56,
  data: S => ({ t: S.power ? r1(clamp(S.air.bank / 30 * 22, -33, 33)) : 0 }), smooth: { t: 5 },
  draw(c, d, A) { A.face('turn'); A.put('ball', { dx: 28.6, dy: 1.6 }); A.put('hairs'); c.beginPath(); c.rect(755, 896, 86, 20); c.clip(); A.put('blade', { dx: 11.7 + d.t, dy: .4 }); },
});
const accu = dial({ id: 'accu_instr', name: 'ACCUMULATOR', deco: true, x: 1765, y: 1012, w: 50, h: 40, p: [1770.6, 1047], E: [1, 0, 0, 1], face: 'accu', put: 'accuN', home: 58.6, scale: [[0, -60], [1, -30], [2, 15.8], [3, 58.2], [3.5, 80]], value: S => S.acc / 1000 });
/* the pixel or two round the big displays where the map and the rings of the photo look out from behind what is drawn over them */
const rim = (id, face, x, y, w, h) => inst({ id, name: 'edge', deco: true, x, y, w, h, data: () => ({}), draw(c, d, A) { face.forEach(f => A.face(f)); } });
/* a switch that is worked in another picture: `off` is where the photo does not show it */
const shown = (id, face, away, x, y, w, h) => inst({ id: id + '_instr', name: id, deco: true, x, y, w, h, data: S => ({ on: S.sw[id] === away ? 1 : 0 }), draw(c, d, A) { if (d.on) A.face(face); } });

export const gauges = [
  asi, adi, alt, aoaG, vsi,
  fuelPanel({ id: 'fuelQ', view, name: 'FUEL QUANTITY' }),
  turnI, accu,
  rim('rimL_instr', ['rimL', 'rimS', 'rimT'], 82, 0, 464, 367), rim('rimR_instr', ['rimR'], 1322, 160, 76, 24),
  mpcd({ id: 'mpcdL_instr', view, side: 'l', deco: true }), mpcd({ id: 'mpcdR_instr', view, side: 'r', deco: true }),
  armPanel({ id: 'arm_instr', view, name: 'ARMAMENT PANEL', near: NEAR_ARM }), hydPanel({ id: 'hyd_instr', view, deco: true }),
  warnLts({ id: 'warnR_instr', view, deco: true }), cautLts({ id: 'cautL_instr', view, deco: true }), gearLts({ id: 'gearLts_instr', view, deco: true }),
  shown('hudSym', 'symOff', 'off', 750, 231, 62, 70), shown('hudVidBrt', 'vidSet', 'set', 943, 230, 64, 69), shown('hudVidCont', 'conSet', 'set', 1043, 230, 64, 69), shown('altSel', 'rdr', 'rdr', 1127, 230, 57, 80),
  shown('flirSw', 'flirOff', 'off', 788, 994, 41, 67), shown('dmtSw', 'dmtOff', 'off', 915, 1052, 65, 28),
];
