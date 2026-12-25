/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · THE WHOLE COCKPIT
   The opening picture, everything in it small. Nothing here is read by a checklist: it is here so that
   the picture says what the jet says, dark and at rest when it is cold. What is lit comes from glass.js.

   The photo was taken in the air. Under each needle, figure and word lies the same spot of the same panel
   from other pictures of the guide, laid over this one (tools/photos/m2000/pit-clean.jpg). The needles are
   this photo's own. Angles are clockwise from the top, measured on the printed marks from the pin.
   ============================================================ */
import { art } from './pit.art.js';
import { needle } from '../../kit/needles.js';
import { angleOf } from '../../kit/dials.js';
import { PCNS, aoaStrip, cautPanel, counter, engLts, fuelFlow, fuelPanel, gearLts, panneLts, pca, pcn, ppa, radio, repeater, rwr, vtb } from './glass.js';
import * as own from '../systems.js';

const view = 'pit', RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inst = o => ({ view, kind: 'inst', art, deco: true, ...o });
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ---------------- what is outside ----------------
   The photo is over fields at three thousand feet. On its wheels the jet stands on concrete: real, from the guide's page 73, turned
   into this view with the place and the angle of both cameras; the left is the right, the other way round. The knob of the canopy
   lock covers a little of the window when it is forward, and its hinge when it is aft */
const HINGE = [[1724,502],[1725.5,494.5],[1735,487],[1745,490.5],[1750,498],[1765,499],[1767,508],[1762,515],[1724,515]];
const apron = side => inst({ id: `apron${side}_pit`, name: 'OUTSIDE', x: side === 'L' ? 0 : 1310, y: 0, w: side === 'L' ? 640 : 610, h: side === 'L' ? 582 : 562,
  data: S => ({ on: own.airborne(S) ? 0 : 1, k: side === 'R' && S.sw.canopyLock === 'aft' ? 1 : 0 }),
  draw(c, d, A) {
    if (!d.on) return;
    if (d.k) { A.face('apronK'); path(c, HINGE); c.rect(1300, -4, 640, 580); c.clip('evenodd'); }
    A.face('apron' + side);
  },
  read: S => own.airborne(S) ? 'fields far below' : 'concrete' });

/* ---------------- letters for the balls and the card ---------------- */
const LETTER = { N: [[0, 6], [0, 0], [4, 6], [4, 0]], E: [[4, 0], [0, 0], [0, 3], [3.4, 3], [0, 3], [0, 6], [4, 6]], S: [[4, .8], [2.6, 0], [1, 0], [0, 1.4], [1, 2.8], [3, 3.2], [4, 4.6], [3, 6], [1, 6], [0, 5.2]], W: [[0, 0], [1, 6], [2, 1.6], [3, 6], [4, 0]] };
function word(c, s, x, y, w, h, ink, thick) {
  if (LETTER[s]) { c.strokeStyle = ink; c.lineWidth = thick; c.lineJoin = c.lineCap = 'round'; line(c, ...LETTER[s].map(([u, v]) => [x + (u / 4 - .5) * w * 1.15, y + (v / 6 - .5) * h])); }
  else { const p = w * .72; counter(c, s, s.length > 1 ? [x - p, y] : [x, y], [x + p, y], w, h, { ink, thick }); }
}

/* ---------------- airspeed, height, climb ---------------- */
const asi = needle({ id: 'asi_pit', view, name: 'AIRSPEED', deco: true, art, x: 562, y: 306, w: 88, h: 88, face: 'asi', unit: 'kt',
  hands: [{ put: 'asiN', home: 252.4, scale: [[0, -.7], [40, -.7], [50, 5.9], [100, 40.9], [150, 88.1], [200, 118.9], [300, 177.9], [400, 230.8], [500, 270.3], [600, 296.8], [700, 321.6], [800, 344.3]], value: S => S.air.ias }] });
const ALTS = [-6.8, 31.8, 70.2, 105.3, 138, 171, 207.8, 250.1, 285.5, 320, 353.2].map((a, i) => [i * 100, a]);
/* the pointer goes round once for a thousand feet. Beside it: a striped flag or the ten thousands, the thousands, and the hundreds
   on a wheel that has only the even ones; 00 is painted on */
const alt = inst({ id: 'alt_pit', name: 'ALTIMETER', x: 659, y: 305, w: 88, h: 88,
  data: S => ({ v: Math.round(Math.max(0, S.air.alt) / 5) * 5 }), smooth: { v: 6 },
  draw(c, d, A) {
    A.face('alt'); const v = Math.max(0, d.v), ink = 'rgb(158,180,184)', at = (x, y, w, h, paint) => { c.save(); c.beginPath(); c.rect(x - w / 2, y - h / 2, w, h); c.clip(); paint(); c.restore(); };
    const ten = Math.floor(v / 10000), one = Math.floor(v / 1000) % 10, h = v % 1000 / 200, low = Math.floor(h), off = clamp((h - low - .7) / .3, 0, 1), up = low === 4 ? off : 0;
    if (ten) counter(c, String(ten), [685.4, 340.3], [685.4, 340.3], 4, 7.8, { ink, thick: 1 });
    else at(685, 340.2, 5.8, 8.4, () => { c.fillStyle = ink; for (let i = -2; i < 3; i++) { path(c, [[680.4, 343.4 + i * 4.4], [690, 335.4 + i * 4.4], [690, 337.4 + i * 4.4], [680.4, 345.4 + i * 4.4]]); c.fill(); } });
    at(695.4, 341, 8, 11.4, () => [0, 1].forEach(n => counter(c, String((one + n) % 10), [695.4, 341.4 + (n - up) * 10], [695.4, 341.4 + (n - up) * 10], 5, 8.4, { ink, thick: 1.1 })));
    at(709.2, 340.4, 5, 13, () => [-1, 0, 1].forEach(n => counter(c, String(((low + n + 5) % 5) * 2), [709.2, 340.2 + (n - off) * 9], [709.2, 340.2 + (n - off) * 9], 3.5, 7, { ink, thick: .9 })));
    A.put('altN', { rot: angleOf(ALTS, v % 1000) - 193.6 });
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft' });
const vsi = needle({ id: 'vsi_pit', view, name: 'VERTICAL SPEED', deco: true, art, x: 658, y: 252, w: 33, h: 33, unit: 'thousand ft/min', dp: 1,
  hands: [{ put: 'vsiN', home: 223.2, scale: [[-6, 109.8], [-4, 127.2], [-2, 170.9], [-1, 212.2], [-.5, 239.5], [0, 270], [.5, 302], [1, 317.2], [2, 356], [4, 405], [6, 435.3]], value: S => S.air.vs / 1000 }] });

/* ---------------- the main horizon ----------------
   A ball seen from close by and a little above: 12.7 degrees of it to every 10 of pitch or heading, fitted to the lines in the photo */
const BALL = { x: 771.5, y: 232.4, r: 46.4, gear: 1.27, from: 6.9 };
const HEADS = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
const adi = inst({ id: 'adi_pit', name: 'MAIN HORIZON', x: 722, y: 184, w: 99, h: 95,
  data: S => { const on = own.adiOn(S); return { p: on ? r1(S.air.pitch) : 0, b: on ? r1(S.air.bank) : 0, h: Math.round(own.hdgShown(S)) }; }, smooth: { p: 6, b: 6, h: 8 },
  draw(c, d) {
    const { x: X, y: Y, r: R, gear, from } = BALL, lat = v => (from + (d.p - v) * gear) * RAD, white = a => `rgba(150,168,178,${a})`;
    const spot = (v, l) => { const a = lat(v), b = l * gear * RAD; return [X + R * Math.sin(b) * Math.cos(a), Y + R * (Math.sin(a) * Math.cos(from * RAD * .5) - Math.cos(a) * (Math.cos(b) - 1) * -.115), Math.cos(a) * Math.cos(b)]; };
    const row = (v, w, ink) => { if (Math.abs(lat(v)) > 1.45) return; c.strokeStyle = ink; c.lineWidth = w; const P = []; for (let l = -70; l <= 70; l += 5) P.push(spot(v, l)); line(c, ...P); };
    c.save(); c.beginPath(); c.ellipse(X, 230.8, 46.4, 43.4, 0, 0, 7); c.clip(); c.beginPath(); c.rect(720, 187.6, 103, 90); c.clip();
    c.translate(X, Y); c.rotate(-d.b * RAD); c.translate(-X, -Y);
    c.fillStyle = 'rgb(27,27,29)'; c.fillRect(X - 70, Y - 70, 140, 140);
    const a0 = lat(0), hz = clamp(a0, -1.5, 1.5); c.fillStyle = 'rgb(53,62,76)'; c.beginPath(); c.moveTo(X - 70, Y - 80); for (let l = -70; l <= 70; l += 5) { const [x, y] = Math.abs(a0) < 1.5 ? spot(0, l) : [X + l, Y + (hz > 0 ? 90 : -90)]; c.lineTo(x, y); } c.lineTo(X + 70, Y - 80); c.closePath(); c.fill();
    for (const v of [-50, -40, -30, -20, -10, 10, 20, 30, 40, 50, 60]) row(v, .95, white(v > 0 ? .66 : .56));
    c.lineCap = 'butt'; const near = Math.round(d.h / 10) * 10;
    for (let h = near - 70; h <= near + 70; h += 10) for (const v of [-45, -35, -25, -15, -5, 5, 15, 25, 35, 45, 55]) {
      const l = h - d.h, P = spot(v - 3, l), Q = spot(v + 3, l), t = ((h % 360) + 360) % 360; if (P[2] < .12 || Q[2] < .12 || Math.abs(lat(v)) > 1.35) continue;
      if (t % 30 === 0 && [-15, 15, 45].includes(v)) { const [x, y, z] = spot(v, l); c.save(); c.translate(x, y); c.scale(Math.max(.4, z), 1); c.globalAlpha *= .85; word(c, HEADS[t] || String(t / 10), 0, 0, 3.6, 5.6, 'rgb(160,178,188)', .85); c.restore(); }
      else { c.strokeStyle = white(.6); c.lineWidth = .9; line(c, P, Q); }
      if (Math.abs(v) === 5) { const p = spot(v < 0 ? -.8 : .8, l + 5), q = spot(v < 0 ? -3.6 : 3.6, l + 5); if (p[2] > .15) { c.strokeStyle = white(.45); line(c, p, q); } }
    }
    row(0, 1.9, 'rgb(172,190,194)');
    /* the mark on the ball that shows the bank, over the fixed one */
    c.fillStyle = 'rgb(150,172,176)'; path(c, [[X - 1.6, 266], [X + 5.6, 266], [X + 2.4, 275.6]]); c.fill();
    c.restore();
    /* rounder towards the edge, and the bar that hangs over the middle */
    c.save(); c.beginPath(); c.ellipse(X, 230.8, 46.6, 43.6, 0, 0, 7); c.clip(); const f = c.createRadialGradient(X, 230, 24, X, 230, 47); f.addColorStop(0, 'rgba(10,12,14,0)'); f.addColorStop(.72, 'rgba(10,12,14,.12)'); f.addColorStop(1, 'rgba(10,12,14,.6)'); c.fillStyle = f; c.fillRect(X - 50, 184, 100, 95);
    c.strokeStyle = 'rgba(168,182,190,.7)'; c.lineWidth = 1; line(c, [768.2, 189], [770.2, 236]); c.restore();
  },
  read: S => own.adiOn(S) ? own.adiSays(S) : 'no attitude yet' });

/* ---------------- the small horizon ---------------- a drum behind a little airplane; caged it rests level. The striped flag is there without power */
const sadi = inst({ id: 'sadi_pit', name: 'STANDBY HORIZON', x: 756, y: 313, w: 74, h: 72,
  data: S => { const on = own.sadiOn(S); return { p: on ? r1(clamp(S.air.pitch, -60, 60)) : 0, b: on ? r1(S.air.bank) : 0, f: own.sadiFlag(S) }; }, smooth: { p: 5, b: 5, f: 6 },
  draw(c, d, A) {
    A.face('sadi'); const X = 797.6, Y = 349.4, H = Y + d.p * .9, white = 'rgba(122,140,152,.78)';
    c.save(); c.translate(X, 348.6); c.rotate(-d.b * RAD); c.translate(-X, -348.6);
    c.save(); c.beginPath(); c.moveTo(773.4, 368.4); c.lineTo(773, 323.6); c.quadraticCurveTo(783, 317, 797, 316.8); c.quadraticCurveTo(811, 317, 821.2, 323.6); c.lineTo(822.4, 368.4); c.closePath(); c.clip();
    c.fillStyle = 'rgb(28,28,29)'; c.fillRect(765, 310, 65, 60); if (H > 312) { const g = c.createLinearGradient(0, 316, 0, Math.max(317, H)); g.addColorStop(0, 'rgb(40,46,51)'); g.addColorStop(1, 'rgb(46,53,60)'); c.fillStyle = g; c.fillRect(765, 310, 65, H - 310); c.fillStyle = 'rgb(49,58,70)'; c.fillRect(765, H - 21.6, 65, 21.6); c.fillStyle = 'rgba(24,28,32,.8)'; c.fillRect(765, H - 21.8, 65, .7); }
    for (let k = -2; k <= 2; k++) { if (!k) continue; const y = H - k * (k > 0 ? 9.1 : 7.9); if (y < 315 || y > 370) continue; c.strokeStyle = white; c.lineWidth = .9; [777.2, 791.7, 803.7, 817.8].forEach((x, i) => { const w = i === 0 || i === 3 ? 3.6 : 2.7; line(c, [x - w, y], [x + w, y]); if (k > 0) line(c, [x, y - 2.4], [x, y + 2.4]); }); counter(c, String(Math.abs(k)), [785.6, y], [785.6, y], 3, 4.8, { ink: white, thick: .85 }); }
    c.strokeStyle = 'rgb(178,196,202)'; c.lineWidth = 1.7; line(c, [770, H], [826, H]); c.restore();
    c.fillStyle = 'rgb(150,166,170)'; c.fillRect(799.1, 368.4, 2.1, 7.4); c.restore();
    c.fillStyle = 'rgb(172,190,196)'; c.fillRect(784, 346.7, 7.6, 2.2); c.fillRect(805.2, 346.7, 7.8, 2.2); c.beginPath(); c.arc(797.8, 347.8, 1.25, 0, 7); c.fill(); c.beginPath(); c.arc(786.8, 351, 1, 0, 7); c.arc(811.6, 351, 1, 0, 7); c.fill();
    if (d.f > .02) { c.save(); c.globalAlpha *= d.f; const q = ([x, y]) => [X + (x - 1302) * .146, 349 + (y - 331) * .146]; path(c, [[1108, 216], [1160, 220], [1152, 246], [1124, 272], [1100, 322], [1080, 368], [1063, 426], [1048, 380], [1070, 300], [1094, 236]].map(q)); c.fillStyle = 'rgb(166,68,50)'; c.fill(); c.clip(); c.strokeStyle = 'rgb(30,26,26)'; c.lineWidth = 1.05; [[232, 236], [262, 274], [296, 298], [326, 330]].forEach(([a, b]) => line(c, q([1040, b]), q([1165, a]))); c.restore(); }
  },
  read: own.sadiSays });

/* ---------------- HSI ----------------
   Drawn on the flat dial as the big pictures of the guide show it, 800 across, its marks 300 from the middle, and laid into the photo.
   The card turns with its N and 18; the wide needle stands where the next point is; two more red flags when there is none */
const FLAT = [.17434, -.00204, -.01589, .17061, 1164.08, 349.97];
const hsi = inst({ id: 'hsi_pit', name: 'HSI', x: 1110, y: 295, w: 109, h: 109,
  data: S => { const h = own.hsiPicture(S); return { card: h.card, brg: h.brg, t: h.dist, f: h.flag ? 1 : 0 }; },
  draw(c, d, A) {
    A.face('hsi'); c.save(); c.transform(...FLAT); c.lineCap = 'butt';
    const ink = 'rgb(160,167,165)';
    if (d.f) { c.fillStyle = 'rgb(186,64,48)'; path(c, [[52, 16], [58, -10], [108, -10], [114, 16]]); c.fill(); path(c, [[-36, 78], [-30, 54], [24, 54], [30, 78]]); c.fill(); }
    counter(c, d.t, [-111, -118], [107, -118], 40, 58, { ink: 'rgb(170,179,177)', thick: 8 });
    c.save(); c.rotate(-d.card * RAD); c.strokeStyle = ink;
    for (let a = 0; a < 360; a += 5) { c.save(); c.rotate(a * RAD); const big = a % 10 === 0; c.globalAlpha *= big ? .9 : .72; c.lineWidth = big ? 5.6 : 4.6; line(c, [0, big ? -291 : -287], [0, big ? -243 : -257]); c.restore(); }
    for (let a = 30; a < 360; a += 30) { if (a === 180) continue; c.save(); c.rotate(a * RAD); word(c, String(a / 10), 0, -216, 23, 36, ink, 6); c.restore(); }
    c.strokeStyle = 'rgb(168,178,178)'; c.lineWidth = 6; line(c, [0, -286], [0, -34]); line(c, [0, 34], [0, 286]); word(c, 'N', 0, -216, 26, 34, 'rgb(168,178,178)', 8); word(c, '18', 0, 216, 23, 36, ink, 6);
    c.rotate(d.brg * RAD); c.lineWidth = 5; line(c, [-20, 190], [-20, -186]); line(c, [20, 190], [20, -186]); line(c, [-36, -186], [36, -186], [0, -232], [-36, -186]);
    c.restore();
    /* the mark at the top stands still, in front of the card */
    c.strokeStyle = 'rgb(70,150,120)'; c.lineWidth = 7; line(c, [-42, -298], [0, -258], [42, -298]); c.fillStyle = 'rgb(176,186,182)'; path(c, [[-20, -300], [20, -300], [0, -260]]); c.fill();
    c.restore();
  },
  read: own.hsiSays });

/* ---------------- N and Tt7 ---------------- on one face; under N the same figure on two wheels */
const NS = [[0, 231], [10, 249.8], [20, 272.5], [30, 297.6], [40, 326], [50, 349], [60, 372.9], [70, 395], [80, 418], [90, 443.3], [100, 471.9], [110, 502.6]];
const TS = [[0, 257.6], [2, 296], [4, 348.7], [5, 367.8], [6, 386], [7, 404], [8, 420], [9, 440], [10, 462.5]];
const neng = inst({ id: 'n1_pit', name: 'N AND Tt7', x: 1258, y: 192, w: 82, h: 126,
  data: S => ({ n: r1(clamp(own.n1(S), 0, 110)), t: r1(own.tt7(S) / 100) }), smooth: { n: 6, t: 6 },
  draw(c, d, A) {
    A.face('neng'); const n = Math.max(0, d.n), one = n % 10, low = Math.floor(one), off = one - low, tens = Math.floor(n / 10), up = low === 9 ? off : 0, ink = 'rgb(168,174,170)';
    c.save(); c.beginPath(); c.rect(1283.6, 245.2, 8.6, 11.6); c.clip(); [-1, 0, 1].forEach(k => { const v = tens + k; if (v < 0) return; const y = 251 + (k - up) * 7.6; if (v > 9) counter(c, String(v), [1286, y], [1289.8, y], 2.6, 6, { ink, thick: .9 }); else counter(c, String(v), [1288.4, y], [1288.4, y], 3.6, 6, { ink, thick: .95 }); }); c.restore();
    c.save(); c.beginPath(); c.rect(1293, 244.2, 8.6, 13.8); c.clip(); [-1, 0, 1].forEach(k => { const y = 251 + (k - off) * 7.6; counter(c, String((low + k + 10) % 10), [1296.8, y], [1296.8, y], 3.6, 6, { ink, thick: .95 }); }); c.restore();
    for (const [x, y, a, from, to] of [[1299, 227.7, angleOf(NS, n), 1.4, 31], [1285.1, 304, angleOf(TS, d.t), -3.6, 21.2]]) { c.save(); c.translate(x, y); c.rotate(a * RAD); c.fillStyle = 'rgba(0,0,0,.35)'; path(c, [[-.3, -from], [1.6, -from], [1.2, -to], [.2, -to]]); c.fill(); c.fillStyle = 'rgb(196,200,197)'; path(c, [[-.95, -from], [.95, -from], [.6, -to], [-.6, -to]]); c.fill(); c.restore(); }
  },
  read: S => `N ${own.n1(S).toFixed(0)} %, Tt7 ${own.tt7(S).toFixed(0)} \u00b0C` });

/* ---------------- oxygen ---------------- a short pointer that runs along the marks; the frame hides the upper right */
const LOX = [[0, 239.7], [1, 281], [2, 325], [3, 372], [4, 418], [5, 463]];
const lox = inst({ id: 'lox_pit', name: 'OXYGEN', x: 1376, y: 482, w: 38, h: 34, data: S => ({ v: r1(own.oxygen(S)) }), smooth: { v: 4 },
  draw(c, d, A) {
    A.face('lox'); c.save(); path(c, [[1376, 482], [1390, 482], [1398, 488], [1407, 497], [1413, 503], [1413, 516], [1376, 516]]); c.clip();
    c.translate(1394.7, 499.5); c.rotate(angleOf(LOX, d.v) * RAD); c.fillStyle = 'rgb(226,226,220)'; path(c, [[-.5, -13.8], [.5, -13.8], [1.2, -10.6], [.7, -9], [-.7, -9], [-1.2, -10.6]]); c.fill(); c.restore();
  },
  read: S => own.oxygen(S) ? own.oxygen(S).toFixed(1) + ' liters' : 'no power' });

/* ---------------- the clock ---------------- six o'clock in the photo, and on it goes. It stands 14 degrees askew */
const clock = inst({ id: 'clock_pit', name: 'CLOCK', x: 456, y: 380, w: 84, h: 78, data: S => ({ m: Math.floor((S.rt || 0) / 10) / 6 }),
  draw(c, d, A) { A.face('clock'); A.put('hourN', { rot: d.m / 2 }); A.put('minN', { rot: d.m * 6 - 3.4 }); c.fillStyle = 'rgb(176,180,178)'; c.beginPath(); c.arc(497.1, 420, 2.3, 0, 7); c.fill(); c.fillStyle = 'rgb(40,40,40)'; c.beginPath(); c.arc(497.1, 420, .8, 0, 7); c.fill(); },
  read: S => `6:${String(Math.floor((S.rt || 0) / 60) % 60).padStart(2, '0')}` });

/* ---------------- with light in it ---------------- */
const lit = { view, deco: true, art };
const keys = PCNS.pit, wide = (P, by) => { const x = P.reduce((n, p) => n + p[0], 0) / 4, y = P.reduce((n, p) => n + p[1], 0) / 4; return P.map(([u, v]) => [u + Math.sign(u - x) * by, v + Math.sign(v - y) * by]); };
const box = pcn({ ...lit, id: 'pcn_pit', face: 'pcn' });
const dim = { ...box, draw(c, d, A) {
  box.draw(c, d, A);
  if (d.keys) return;                                                        // the lamps in the keys are out: their glass is grey
  c.fillStyle = 'rgba(44,44,38,.47)'; for (const by of [1.6, .7, 0]) { for (const [a, b, e, f] of [...keys.yellow, ...keys.two]) { path(c, wide([a, b, f, e], by)); c.fill(); } for (const [x, y, a, b] of keys.round) { c.beginPath(); c.ellipse(x, y, a + by * .8, b + by * .8, 0, 0, 7); c.fill(); } }
} };

/* the small lamps in the keys of the green radio go out with it */
const green = radio({ ...lit, id: 'radio_pit', face: 'radio' }), vuhf = { ...green, x: 464, y: 716, w: 90, h: 30, draw(c, d, A) { green.draw(c, d, A); if (d.t) return; c.fillStyle = 'rgba(25,26,27,.55)'; for (const g of [1, 0]) for (const [x, y, w, h] of [[468, 725.6, 15, 5], [516.5, 735.5, 13, 7.5], [532, 736.5, 6.5, 6]]) c.fillRect(x - g, y - g, w + g * 2, h + g * 2); } };
/* the wheels of JAUG and DETOT stand in the shade here */
const wheels = fuelPanel({ ...lit, id: 'fuelQ_pit', face: 'jaug' }), shade = { ...wheels, draw(c, d, A) { A.face('jaug'); c.save(); c.globalAlpha *= .66; wheels.draw(c, d, A); c.restore(); } };

export const gauges = [
  apron('L'), apron('R'),
  asi, alt, vsi, adi, sadi, hsi, neng, lox, clock,
  vtb({ ...lit, id: 'vtb_pit', face: 'vtb' }), pca({ ...lit, id: 'pca_pit', face: 'pca' }), ppa({ ...lit, id: 'ppa_pit', face: 'ppa' }), rwr({ ...lit, id: 'rwr_pit', face: 'rwr' }),
  dim, cautPanel({ ...lit, id: 'cautP_pit' }), engLts({ ...lit, id: 'engLts_pit' }), fuelFlow({ ...lit, id: 'ff_pit', face: 'flow' }), shade,
  gearLts({ ...lit, id: 'gearLts_pit' }), panneLts({ ...lit, id: 'panne_pit' }), vuhf, repeater({ ...lit, id: 'repeater_pit', face: 'rep' }), aoaStrip({ ...lit, id: 'aoaG_pit', face: 'strip' }),
];
