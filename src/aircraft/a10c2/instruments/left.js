/* ============================================================
   A-10C II · INSTRUMENTS · GEAR & ARMAMENT
   The photo was taken in a left turn at 6,000 ft: every needle, ball, card and figure
   in it has been taken off (tools/instruments/a10c2/left.json) and is put back at today's value.

   A dial is seen at a slant. `E` is what makes a round one, a unit across, into the one in the
   photo (as in f4e/instruments/pedestal.js) and `c` its middle. `marks` are the outer ends of the
   printed marks, in photo pixels, measured one by one.
   ============================================================ */
import { art } from './left.art.js';
import * as own from '../systems.js';
import { gearLts, mfcd, navPanel, uhfWindow } from './glass.js';
import { country } from './combiner.js';

const DEG = 180 / Math.PI, r1 = v => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turn = v => ((v % 360) + 360) % 360;
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const fillPoly = (c, pts, ink) => { poly(c, pts); c.fillStyle = ink; c.fill(); };

/* ---------------- needles ---------------- */
const flat = (g, [x, y]) => {
  const [a, b, c, d] = g.E, k = a * d - b * c, u = x - g.c[0], v = y - g.c[1];
  return Math.atan2((d * u - c * v) / k, -(a * v - b * u) / k) * DEG;
};
const scaleOf = g => { let last = null; return g.marks.map(([v, x, y]) => { let a = flat(g, [x, y]); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; }); };
function angle(s, v) {
  if (v <= s[0][0]) return s[0][1];
  for (let i = 1; i < s.length; i++) if (v <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]);
  return s[s.length - 1][1];
}
/* the cut-out `put`, whose end stood at `tip` in the photo, turned to a value */
function point(c, A, g, v) {
  const [a, b, d, e] = g.E, k = a * e - b * d;
  c.save(); c.translate(...g.c); c.transform(a, b, d, e, 0, 0); c.rotate((angle(g.scale, v) - g.home) / DEG); c.transform(e / k, -b / k, -d / k, a / k, 0, 0); c.translate(-g.c[0], -g.c[1]);
  A.put(g.put); c.restore();
}
const D = {
  flap: { put: 'flapN', tip: [418.5, 734.6], c: [361, 747.5], E: [13.264, 50.194, -57.48, 13.061], marks: [[0, 418.5, 734.6], [2, 419.5, 740], [4, 420, 747], [6, 419.5, 753.5], [8, 418, 760], [10, 415.5, 766], [12, 413, 772],
    [14, 408, 777], [16, 404, 782], [18, 398.5, 787], [20, 392.5, 790.5], [22, 386, 793.5], [24, 379.5, 796], [26, 372.5, 798.5], [28, 365.5, 799], [30, 358, 799.5]] },
  aoa: { put: 'aoaN', tip: [1270.4, 799.4], c: [1217, 754], E: [78.2, -.7, -5.1, 70.8], marks: [[0, 1140.1, 753], [1, 1138.7, 764], [2, 1139.8, 775.1], [3, 1144.1, 785], [4, 1150.4, 794.8], [5, 1157.9, 803.5], [6, 1166.9, 810.3],
    [7, 1177.2, 815.6], [8, 1188.3, 820.1], [9, 1200.2, 822.3], [10, 1212.3, 823.4], [11, 1224.4, 822.3], [12, 1236.3, 819.4], [13, 1247.4, 815], [14, 1258.3, 808.9], [15, 1268.5, 800.8], [16, 1276.1, 793.6], [20, 1295.4, 752], [30, 1219, 690]] },
  asi: { put: 'asiN', tip: [1286.3, 294], c: [1204.7, 229.3], E: [122.9, 0, 0, 120.8], marks: [[0, 1211, 108.7], [50, 1245.3, 109.3], [100, 1296.5, 150], [150, 1323.7, 212.7], [200, 1315.3, 279.7], [250, 1268, 331], [300, 1201.3, 350.3],
    [350, 1136, 331.3], [400, 1091.4, 281.3], [450, 1083.7, 212.7], [500, 1116, 150]] },
  itt: { put: 'ittN', tip: [1846.9, 435], c: [1893, 470], E: [70, 0, 0, 70], marks: [[0, 1960, 490], [200, 1917.8, 531.4], [300, 1886.6, 540], [400, 1855, 534], [500, 1834, 512], [600, 1829, 488.6], [700, 1833.6, 461.3], [800, 1843, 434], [900, 1868, 414], [1000, 1899, 408]] },
  /* its middle is beyond the edge of the picture: the needle comes in now and then, on its way past 7 and 8 */
  alt: { put: 'asiN', tip: [1286.3, 294], c: [1968, 226], scale: [[0, 0], [1000, 360]] },
};
for (const k of ['flap', 'aoa', 'asi', 'itt']) { D[k].scale = scaleOf(D[k]); D[k].home = flat(D[k], D[k].tip); }
const dial = ({ g, face, value, rest = 0, on = () => true, under, ...it }) => ({ view: 'left', kind: 'inst', art, ...it,
  data: S => ({ v: r1(on(S) ? value(S) : rest), off: on(S) ? 0 : 1 }), smooth: { v: 6 },
  draw(c, d, A) { A.face(face); if (under) under(c, d, A); point(c, A, D[g], d.v); } });

/* ---------------- flags ---------------- where each stands and how it looks is from pictures of a cold jet */
const RED = '#c23c3a';
/* a red slab, its shadow, and OFF on it: `at` the middles of the letters, `h` their height, `w` their width, `lean` in degrees */
function flag(c, q, { at = [], h = 9, w = 6, lean = 0, ink = '#240d0c', thick = 1.6, sink = 0 } = {}) {
  c.save(); if (!sink) { c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 3; c.shadowOffsetX = 1; c.shadowOffsetY = 1.4; }
  fillPoly(c, q, RED); c.restore();
  c.strokeStyle = 'rgba(60,8,8,.45)'; c.lineWidth = .8; poly(c, q); c.stroke();
  at.forEach(([x, y], i) => {
    c.save(); c.translate(x, y); c.rotate(lean / DEG); c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (!i) c.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); else { c.moveTo(w / 2, -h / 2); c.lineTo(-w / 2, -h / 2); c.lineTo(-w / 2, h / 2); c.moveTo(-w / 2, -.04 * h); c.lineTo(w * .3, -.04 * h); }
    c.stroke(); c.restore();
  });
}

/* ---------------- the two attitude indicators ----------------
   The ball is a flat strip under a round window, moved by the pitch and turned by the bank; the shade at its
   edge, the bars of the aircraft and the index stay with the glass. */
const level = S => ({ p: 0, b: 0, off: 1 }), attitude = on => S => on(S) ? { p: r1(S.air.pitch), b: r1(S.air.bank), off: 0 } : level(S);
function ball(c, A, { win: [x, y, rx, ry, lean = 0], at, E, put, pivot, R, most, drum, rim }, d) {
  c.beginPath(); c.ellipse(x, y, rx, ry, lean / DEG, 0, 7); c.clip();
  c.save(); c.translate(...at); c.transform(...E, 0, 0); c.rotate(-d.b / DEG); c.translate(-pivot[0], -pivot[1] + R * Math.sin(clamp(d.p, -most, most) / DEG)); A.put(put); c.restore();
  if (drum) { c.save(); c.translate(...at); c.rotate(-d.b / DEG); c.fillStyle = '#121414'; c.fillRect(-90, -90, 90 - drum, 180); c.fillRect(drum, -90, 90 - drum, 180); c.restore(); }          // a drum: its sides are straight
  c.save(); c.translate(x, y); c.rotate(lean / DEG); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [s, a] of rim) g.addColorStop(s, `rgba(10,18,26,${a})`);
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
}
const index = (c, [x, y], E, b, r, h, w) => { c.save(); c.translate(x, y); c.transform(...E, 0, 0); c.rotate(-b / DEG); fillPoly(c, [[-w, r - h], [w, r - h], [0, r]], '#dcdfdc'); c.restore(); };
/* white bars with a dark edge */
function bars(c, lines, ink = '#e4e9e7') {
  c.lineCap = c.lineJoin = 'round';
  for (const [edge, col] of [[2.2, '#454c4e'], [0, ink]]) for (const [w, ...p] of lines) { c.strokeStyle = col; c.lineWidth = w + edge; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
}
const ADI = { win: [1603.3, 133.4, 144.8, 156.6, 17.9], at: [1611, 141], E: [1, -.022, -.07, 1], put: 'ball', pivot: [165, 860], R: 197, most: 21, rim: [[0, 0], [.84, 0], [.93, .16], [.975, .42], [1, .8]] };
const adi = { id: 'adi_left', view: 'left', kind: 'inst', name: 'ATTITUDE DIRECTOR INDICATOR (ADI)', deco: true, art, x: 1410, y: 0, w: 420, h: 390,
  /* the turn needle: a standard turn, three degrees a second, is one block to the side */
  data: S => { const d = attitude(own.adiOn)(S); return { ...d, t: d.off || S.air.tas < 60 ? 0 : r1(clamp(1091 * Math.tan(S.air.bank / DEG) / S.air.tas / 3, -1.5, 1.5)) }; },
  smooth: { p: 8, b: 8, t: 4 },
  draw(c, d, A) {
    A.face('adiBar'); A.face('adiSlip');
    A.put('slip', { dx: 25.6, dy: .4 }); A.put('turn', { dx: 27 + d.t * 24 });
    c.save(); ball(c, A, ADI, d);
    fillPoly(c, [[1450, 148], [1478, 143.5], [1479, 163.5], [1450, 170]], 'rgb(60,68,71)'); fillPoly(c, [[1755, 146], [1731, 143], [1730, 160.5], [1755, 167]], 'rgb(60,68,71)');
    index(c, [1603, 140], ADI.E, d.b, 147, 25, 7.5);
    bars(c, [[7, [1526.5, 143.5], [1586, 145.6]], [7, [1665.5, 145], [1711, 141.6]], [4.6, [1577, 151], [1596.5, 169.5], [1626.5, 146], [1650, 168.8], [1670.5, 150.5]]]);
    c.fillStyle = '#e4e9e7'; c.strokeStyle = '#454c4e'; c.lineWidth = 1.3; c.beginPath(); c.arc(1626.6, 145.6, 3.8, 0, 7); c.fill(); c.stroke();
    c.restore();
    fillPoly(c, [[1445.4, 124.2], [1456.4, 117.9], [1468.8, 118.3], [1468.2, 130.4], [1456.2, 130.6]], '#dfe3e1');                              // the glide slope arrow, half before the ball
    if (d.off) flag(c, [[1457, 237], [1469.6, 233.6], [1502.6, 267], [1506.2, 276.6], [1507, 287.6], [1495.6, 296], [1457, 260.4], [1454.8, 253.6]], { at: [[1466.4, 248.6], [1479.8, 264], [1493.4, 279.4]], h: 13, w: 8.4, lean: 8, thick: 1.9 });
  } };
const SAI = { win: [1011.3, 533.3, 58.2, 55.2], at: [1010.5, 538], E: [1, 0, 0, 1], put: 'ball2', pivot: [405, 825], R: 109, most: 24, drum: 53.2, rim: [[0, 0], [.92, 0], [.97, .22], [1, .6]] };
const sai = { id: 'sai', view: 'left', kind: 'inst', name: 'STANDBY ATTITUDE INDICATOR', art, x: 932, y: 474, w: 140, h: 118,
  data: attitude(own.saiOn), smooth: { p: 8, b: 8 },
  draw(c, d, A) {
    c.save(); ball(c, A, SAI, d);
    const g = c.createLinearGradient(1024, 477, 1010, 512); g.addColorStop(0, 'rgba(18,34,50,.93)'); g.addColorStop(.45, 'rgba(40,66,90,.62)'); g.addColorStop(1, 'rgba(60,90,115,0)'); c.fillStyle = g;
    c.save(); c.translate(...SAI.at); c.rotate(-d.b / DEG); c.beginPath(); c.rect(-SAI.drum, -90, 2 * SAI.drum, 180); c.restore(); c.save(); c.clip(); c.fillRect(940, 470, 140, 124); c.restore();      // the shadow of the rim, on the drum alone
    index(c, [1010.5, 533], SAI.E, d.b, 52.5, 13, 5);
    c.strokeStyle = 'rgba(72,78,78,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(1047, 540); c.quadraticCurveTo(1048, 548, 1056, 548.6); c.lineTo(1069, 548); c.stroke();                   // the arm that holds the bars
    bars(c, [[4.6, [972.5, 537.2], [992, 537.2]], [4.6, [1028.5, 536.6], [1048.5, 536.4]]]);
    c.fillStyle = '#e4e9e7'; c.strokeStyle = '#454c4e'; c.lineWidth = 1.2; c.beginPath(); c.arc(1010.4, 536.8, 3.2, 0, 7); c.fill(); c.stroke();
    c.restore();
    if (d.off) {                                                              // the flag swings in from the ring at the left, over the edge of the ball
      c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 3; c.shadowOffsetX = 1; c.shadowOffsetY = 1.4; c.fillStyle = RED; c.beginPath(); c.moveTo(953, 500.4); c.lineTo(972.4, 499.6); c.lineTo(964.6, 507.4); c.lineTo(958, 511.4);
      c.quadraticCurveTo(946, 531, 943.8, 560.6); c.lineTo(941.8, 562.8); c.lineTo(937.8, 554); c.quadraticCurveTo(937.4, 524, 953, 500.4); c.fill(); c.restore();
      c.strokeStyle = 'rgba(255,190,180,.45)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(954, 501.4); c.lineTo(969, 500.8); c.stroke();
    }
  },
  read: S => !own.saiOn(S) ? 'OFF flag, ' + (S.sw.saiCage === 'caged' ? 'caged' : 'no power') : Math.abs(S.air.pitch).toFixed(0) + '\u00b0 nose ' + (S.air.pitch < 0 ? 'down' : 'up') + ', ' + Math.abs(S.air.bank).toFixed(0) + '\u00b0 ' + (S.air.bank < 0 ? 'left' : 'right') + ' bank',
};

/* ---------------- the clock ---------------- seven bars to a figure, light on dark glass. Bars that meet at a corner run into each other;
   those in line, one above the other, leave a gap */
const RUNS = (() => { const G = .055, l = 0, r = 1, up = .5 - G, dn = .5 + G; return {
  0: [[[l, up], [l, 0], [r, 0], [r, up]], [[l, dn], [l, 1], [r, 1], [r, dn]]], 1: [[[r, .02], [r, up]], [[r, dn], [r, .98]]], 2: [[[.08, 0], [r, 0], [r, .5], [l, .5], [l, 1], [.92, 1]]],
  3: [[[.08, 0], [r, 0], [r, up]], [[.12, .5], [.86, .5]], [[r, dn], [r, 1], [.08, 1]]], 4: [[[l, .02], [l, .5], [.86, .5]], [[r, .02], [r, up]], [[r, dn], [r, .98]]], 5: [[[.92, 0], [l, 0], [l, .5], [r, .5], [r, 1], [.08, 1]]],
  6: [[[.92, 0], [l, 0], [l, up]], [[l, dn], [l, 1], [r, 1], [r, .5], [.14, .5]]], 7: [[[.08, 0], [r, 0], [r, up]], [[r, dn], [r, .98]]],
  8: [[[l, up], [l, 0], [r, 0], [r, up]], [[l, dn], [l, 1], [r, 1], [r, dn]], [[.14, .5], [.86, .5]]], 9: [[[.86, .5], [l, .5], [l, 0], [r, 0], [r, up]], [[r, dn], [r, 1], [.08, 1]]] }; })();
function figure(c, ch, x, y, w, h) { c.beginPath(); for (const run of RUNS[ch]) run.forEach(([a, b], i) => i ? c.lineTo(x + a * w, y + b * h) : c.moveTo(x + a * w, y + b * h)); c.stroke(); }
const clock = { id: 'clockG', view: 'left', kind: 'inst', name: 'CLOCK', art, x: 950, y: 704, w: 124, h: 114,
  data: S => { const t = own.clock(S); return { t: own.inst(S) ? t.h + t.m + t.s : '' }; },
  draw(c, d, A) {
    A.face('clock');
    if (!d.t) return;
    c.save(); c.strokeStyle = c.fillStyle = '#c2d3d3'; c.lineWidth = 3.3; c.lineCap = 'butt'; c.lineJoin = 'round'; c.shadowColor = 'rgba(160,200,205,.55)'; c.shadowBlur = 2;
    [979.5, 995, 1017.2, 1033.6].forEach((x, i) => figure(c, d.t[i], x, 743.2, 11.6, 17.8)); [996.5, 1013.8].forEach((x, i) => figure(c, d.t[4 + i], x, 766, 11.6, 16.8));
    for (const y of [749.4, 754.8]) { c.beginPath(); c.ellipse(1012, y, 2.5, 1.9, 0, 0, 7); c.fill(); }
    c.shadowBlur = 0; c.lineWidth = 2.1; c.beginPath(); c.moveTo(1023, 787.2); c.lineTo(1018.4, 787.2); c.quadraticCurveTo(1016.6, 787.2, 1016.6, 789); c.lineTo(1016.6, 795.4); c.quadraticCurveTo(1016.6, 797.2, 1018.4, 797.2); c.lineTo(1023, 797.2); c.stroke();
    c.translate(1012.5, 760.5); c.scale(1, .92); c.rotate(+d.t.slice(4) * 6 / DEG); c.strokeStyle = '#9fb0b1'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -41); c.lineTo(0, -55.5); c.stroke();
    c.restore();
  },
  read: S => { const t = own.clock(S); return !own.inst(S) ? 'dark' : t.h + ':' + t.m + ':' + t.s; },
};

/* ---------------- the HSI ----------------
   The card, the course arrow with its dots, the heading bug and the bearing pointer were cut out of the photo laid flat, north up,
   two pixels to one: E lays them back. `was` is where on the card each of them stood. */
const H = { c: [1568.3, 596.4], E: [.9905, -.0156, -.086, .9306] }, CRS = 31, BUG = 30, PARKED = 30;
function lay(c, A, put, pivot, by) { c.save(); c.translate(...H.c); c.transform(...H.E, 0, 0); c.rotate(by / DEG); c.scale(.5, .5); c.translate(-pivot[0], -pivot[1]); A.put(put); c.restore(); }
const WHEELS = { miles: [[1386.2, 489.6], [1403.9, 488.6], [1420.3, 489.2]], course: [[1719.6, 485.8], [1735.3, 485.6], [1753.8, 485.4]] };
function wheels(c, A, at, text) {
  at.forEach(([x, y], i) => { c.save(); c.translate(x, y); c.transform(1, 0, -.06, 1, 1.4, 0); A.drum('digits', +text[i], [0, 0, 14, 24]); c.restore();
    const g = c.createLinearGradient(0, y - 1, 0, y + 25); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(.3, 'rgba(0,0,0,0)'); g.addColorStop(.72, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = g; c.fillRect(x - .5, y - 1, 15.5, 26); });
}
const three = n => String(Math.min(999, Math.round(n))).padStart(3, '0');
const hsi = { id: 'hsi', view: 'left', kind: 'inst', name: 'HORIZONTAL SITUATION INDICATOR (HSI)', art, x: 1378, y: 440, w: 412, h: 312,
  data(S) { const on = own.ac(S), w = own.steer(S); return { on: on ? 1 : 0, h: on ? r1(turn(S.air.hdg)) : PARKED, b: on ? w.brg : 0, nm: three(on ? w.nm : 0) }; },
  draw(c, d, A) {
    A.face('hsi');
    lay(c, A, 'card', [330, 330], -d.h);
    if (!d.on) { c.save(); c.translate(...H.c); c.transform(...H.E, 0, 0); c.rotate((CRS - d.h) / DEG); fillPoly(c, [[-28, -54], [9, -54], [9, -41.5], [-28, -41.5]], RED); c.restore(); }      // no bearing to believe: the small flag behind the course arrow
    lay(c, A, 'crs', [994, 328.9], CRS - 335.45 - d.h);
    lay(c, A, 'bug', [1620, 330], BUG - .8 - d.h);
    lay(c, A, 'ptrTail', [1620, 330], d.b - 335.2 - d.h); lay(c, A, 'ptrHead', [1620, 330], d.b - 336.6 - d.h);
    c.strokeStyle = 'rgba(10,12,12,.3)'; c.lineWidth = .9; c.beginPath(); c.moveTo(1579, 480); c.lineTo(1557.6, 712.7); c.stroke();                      // the line on the glass
    c.strokeStyle = '#dde1de'; c.lineCap = 'butt'; for (const [w, x, y, X, Y] of [[2.8, 1539.5, 600, 1602.5, 598.4], [4.6, 1572.2, 588, 1569, 617.4], [2.8, 1557, 614.8, 1582.4, 614.4]]) { c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); }
    wheels(c, A, WHEELS.miles, d.nm); wheels(c, A, WHEELS.course, three(CRS));
    if (!d.on) {
      c.save(); poly(c, [[1383.6, 491], [1437.4, 490.4], [1436.6, 513.4], [1381.4, 514]]); c.clip(); c.fillStyle = '#d6cdc6'; c.fillRect(1378, 488, 64, 28);                // the striped shutter over the miles
      c.fillStyle = RED; for (let x = 1346; x < 1450; x += 13) fillPoly(c, [[x + 26, 488], [x + 33, 488], [x + 7, 516], [x, 516]], RED);
      const g = c.createLinearGradient(0, 490, 0, 514); g.addColorStop(0, 'rgba(10,8,8,.4)'); g.addColorStop(.25, 'rgba(10,8,8,.08)'); g.addColorStop(1, 'rgba(10,8,8,.2)'); c.fillStyle = g; c.fillRect(1378, 488, 64, 28); c.restore();
      flag(c, [[1755.5, 536.2], [1783.4, 535.8], [1779.6, 578.4], [1751.8, 578]], { sink: 1, at: [[1766.8, 543.8], [1766, 557], [1765.2, 570.2]], h: 9, w: 6, lean: 3, thick: 1.5, ink: '#4a0f0e' });
    }
  },
  read: S => !own.ac(S) ? 'OFF flag' : 'heading ' + three(turn(S.air.hdg)) + ', ' + own.steer(S).nm + ' nm to waypoint ' + own.steer(S).n,
};

/* ---------------- what is only partly in the picture ---------------- */
const asi = dial({ id: 'asi_left', name: 'AIRSPEED', deco: true, g: 'asi', face: 'asi', x: 1078, y: 100, w: 256, h: 258, value: S => S.air.ias,
  under(c, d, A) {                                                          // the drum: tens and units, 35.2 px for ten knots
    c.save(); poly(c, [[1164.4, 153.8], [1251, 153.4], [1250, 187], [1163.4, 187.8]]); c.clip(); c.fillStyle = '#0b0d0e'; c.fillRect(1160, 150, 95, 42);
    c.save(); c.translate(1206.8, 152.6); c.scale(.5, .5); c.translate(-(417 + ((d.v % 100) / 10 + (d.v % 100 < 25 ? 10 : 0)) * 70.4), -690); A.put('tape'); c.restore();
    const g = c.createLinearGradient(1163, 0, 1251, 0); for (const [s, a] of [[0, 1], [.035, .8], [.13, .3], [.26, .04], [.5, 0], [.78, .04], [.9, .4], [.955, .95], [1, 1]]) g.addColorStop(s, `rgba(8,10,11,${a})`); c.fillStyle = g; c.fillRect(1160, 150, 95, 42);
    const v = c.createLinearGradient(0, 153, 0, 188); for (const [s, a] of [[0, .85], [.09, .35], [.18, 0], [.86, 0], [1, .5]]) v.addColorStop(s, `rgba(8,10,11,${a})`); c.fillStyle = v; c.fillRect(1160, 150, 95, 42);
    c.restore();
  } });
const alt = { id: 'alt_left', view: 'left', kind: 'inst', name: 'ALTIMETER', deco: true, art, x: 1846, y: 112, w: 74, h: 226,
  data: S => ({ v: Math.round(Math.max(0, S.air.alt) / 5) * 5 }), smooth: { v: 6 },
  draw(c, d, A) {
    A.face('alt');
    const roll = n => Math.floor(n) + Math.max(0, n % 1 - .9) * 10, shade = (x, w) => { const g = c.createLinearGradient(0, 209, 0, 239); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(.3, 'rgba(0,0,0,0)'); g.addColorStop(.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; c.fillRect(x, 209, w, 30); };
    c.save(); poly(c, [[1904.4, 209.4], [1921, 209.4], [1921, 238.8], [1902.6, 238.8]]); c.clip(); A.drum('altDigits', roll(d.v / 1000), [1902.4, 208.6, 25, 30.4]); shade(1902, 20); c.restore();
    if (d.v >= 9900) { c.save(); poly(c, [[1882.6, 209.6], [1900.6, 209.4], [1898.6, 238.6], [1880.4, 238.6]]); c.clip(); A.drum('altDigits', d.v >= 10000 ? roll(d.v / 10000) : (d.v - 9900) / 100, [1878, 208.6, 25, 30.4]); shade(1879, 22); c.restore(); }
    c.save(); c.translate(...D.alt.c); c.rotate((angle(D.alt.scale, d.v % 1000) - Math.atan2(81.6, -64.7) * DEG) / DEG); c.scale(1.04, 1.04); c.translate(-1204.7, -229.3); A.put('asiN'); c.restore();
  } };
/* the lamps on the video box, alight in the photo */
const box = { id: 'videoLts_left', view: 'left', kind: 'inst', name: 'VIDEO RECORDER LIGHTS', deco: true, art, x: 108, y: 584, w: 138, h: 50, data: S => ({ on: S.power ? 1 : 0 }), draw(c, d, A) { if (!d.on) { A.put('lampG'); A.put('lampB'); } } };

/* the video box stands in front of the L-SAFE light */
const gear = gearLts({ id: 'gearLts', view: 'left', name: 'LANDING GEAR LIGHTS' });
const behind = { ...gear, draw(c, d, A) { c.save(); poly(c, [[262, 470], [276.5, 547], [284, 600], [293, 656], [430, 660], [430, 470]]); c.clip(); gear.draw(c, d, A); c.restore(); } };

/* EGI and STR PT are lit in the photo: while they are, the photo shows (EGI sinks as it is pressed), and dark ones are laid over it */
const nav = navPanel({ id: 'nmsp', view: 'left', name: 'NAV MODE PANEL' }), KEYS = { egi: [1, [[1536, 795], [1596, 793], [1594, 848], [1534, 849]]], strpt: [3, [[1406, 863], [1464, 862], [1462, 914], [1402, 915]]] };
const keys = { ...nav, art, draw(c, d, A) {
  c.save(); c.beginPath(); c.rect(nav.x, nav.y, nav.w, nav.h); for (const [, q] of Object.values(KEYS)) { q.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); } c.clip('evenodd'); nav.draw(c, d, A); c.restore();
  for (const k in KEYS) if (d.on[KEYS[k][0]] !== '1') A.face(k);
} };

/* the lowest line of the map in the photo looks out from under the screen: it is laid over first */
const mfd = mfcd({ id: 'mfcdLG', view: 'left', name: 'LEFT MFCD', side: 'L' });
const screen = { ...mfd, h: 309, draw(c, d, A) { fillPoly(c, [[499.5, 299], [946, 297], [946, 303.6], [820, 304.6], [640, 306.2], [505, 307.4], [499.5, 305]], '#1a1b1b'); mfd.draw(c, d, A); } };

export const gauges = [
  /* over a ground that is really there the window shows that. Else it is the photo's own, the towns of the Caucasus */
  country({ id: 'outside_left', view: 'left', art, cam: { x: 1690, y: -1040, deg: 30 }, sky: S => S.air.scene && S.air.scene !== 'defend' ? own.skyFor(S) : null }),
  behind,
  dial({ id: 'flapG', name: 'FLAPS', g: 'flap', face: 'flap', x: 366, y: 722, w: 60, h: 84, value: own.flapDeg, on: own.inst, read: S => !own.inst(S) ? 'no power' : own.flapDeg(S).toFixed(0) + ' \u00b0' }),
  dial({ id: 'aoaG', name: 'ANGLE OF ATTACK', g: 'aoa', face: 'aoa', x: 1136, y: 684, w: 164, h: 152, value: own.aoa, on: own.inst,
    under(c, d) {                                                             // the flag in its window beside the 20
      if (!d.off) return;
      const g = c.createLinearGradient(0, 739, 0, 765); for (const [s, k] of [[0, '#b04a48'], [.35, '#d98a84'], [.6, '#c74b49'], [1, '#a83533']]) g.addColorStop(s, k); fillPoly(c, [[1246, 739.4], [1257, 739.2], [1256.6, 764.8], [1245.6, 765]], g);
    }, read: S => !own.inst(S) ? 'no power' : own.aoa(S).toFixed(1) + ' units' }),
  sai,
  uhfWindow({ id: 'uhfRpt', view: 'left', name: 'UHF FREQUENCY REPEATER' }),
  clock, hsi,
  keys,
  screen,
  asi, adi, alt, box,
  dial({ id: 'ittL_left', name: 'LEFT ENGINE TEMPERATURE', deco: true, g: 'itt', face: 'itt', x: 1838, y: 412, w: 82, h: 120, value: S => own.itt(S, 'L') }),
];
