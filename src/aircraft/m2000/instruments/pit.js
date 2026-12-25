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
import { aoaStrip, cautPanel, counter, engLts, fuelFlow, fuelPanel, gearLts, panneLts, pca, pcn, ppa, radio, repeater, rwr, vtb } from './glass.js';
import * as own from '../systems.js';
import { lookout, parkedAt } from './hud.js';

const view = 'pit', RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inst = o => ({ view, kind: 'inst', art, deco: true, ...o });
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ---------------- what is outside ----------------
   The photo is over fields at three thousand feet. Through its windows goes what the HUD looks out on, seen from up here: the same land, the same runway (hud.js).
   Where it parks it stands on concrete: real, from the guide's page 73, turned into this view with the place and the angle of both cameras; the left is the
   right, the other way round. The knob of the canopy lock covers a little of the window when it is forward, and its hinge when it is aft */
const PANES = [[[624,9], [616,10], [612,7], [603,18], [599,25], [584,43], [583,49], [589,56], [597,48], [602,47], [608,40], [620,41], [623,39], [625,35], [625,26], [623,23], [624,20], [623,13], [625,11]], [[61,574], [69,576], [76,576], [80,578], [113,577], [119,575], [128,568], [132,567], [139,562], [141,562], [150,555], [154,554], [164,547], [175,542], [178,539], [193,531], [196,528], [198,528], [242,501], [244,501], [253,494], [255,494], [264,488], [273,484], [289,473], [295,471], [304,464], [315,459], [320,455], [327,452], [330,449], [339,445], [342,442], [347,440], [362,430], [366,429], [381,417], [409,399], [413,395], [426,387], [436,379], [439,378], [443,374], [437,359], [418,333], [414,324], [415,323], [414,322], [415,310], [461,252], [462,249], [469,242], [486,220], [487,217], [492,212], [491,211], [492,206], [501,196], [502,193], [490,182], [490,178], [496,172], [498,172], [507,180], [511,182], [527,163], [527,161], [538,148], [537,147], [544,141], [565,113], [560,107], [560,105], [564,101], [567,101], [572,105], [577,99], [563,85], [549,101], [545,103], [534,106], [525,110], [522,110], [519,112], [514,112], [510,108], [511,101], [546,56], [567,51], [567,49], [583,30], [592,16], [598,10], [605,-2], [0,-2], [0,294], [2,296], [2,299], [5,306], [5,310], [8,314], [8,317], [11,322], [15,337], [18,342], [18,346], [20,347], [21,353], [23,355], [23,359], [27,366], [27,369], [31,379], [33,401], [36,411], [37,425], [39,427], [39,435], [40,436], [42,454], [46,473], [47,486], [51,504], [52,519], [54,525], [55,539], [58,552], [58,561], [60,563], [60,568], [62,570], [60,571]], [[1314,-2], [1319,5], [1352,49], [1382,86], [1408,121], [1423,138], [1424,141], [1432,150], [1433,153], [1448,171], [1453,179], [1458,184], [1459,187], [1485,218], [1515,258], [1533,279], [1537,281], [1540,288], [1544,293], [1547,301], [1546,309], [1522,335], [1528,335], [1529,336], [1520,343], [1504,359], [1499,367], [1579,414], [1584,415], [1600,424], [1606,426], [1608,428], [1610,428], [1612,430], [1618,432], [1620,434], [1624,435], [1626,437], [1628,437], [1630,439], [1634,440], [1636,442], [1642,444], [1664,456], [1668,457], [1674,461], [1679,461], [1683,463], [1690,463], [1701,476], [1727,489], [1729,489], [1755,503], [1756,502], [1757,504], [1762,505], [1763,507], [1764,506], [1767,509], [1770,509], [1782,516], [1783,515], [1787,517], [1788,519], [1791,519], [1792,521], [1795,521], [1822,535], [1824,535], [1825,537], [1829,538], [1833,541], [1834,540], [1837,542], [1846,542], [1847,543], [1875,544], [1880,542], [1899,539], [1901,537], [1909,534], [1913,496], [1914,495], [1915,477], [1916,476], [1916,471], [1914,470], [1914,468], [1917,466], [1917,461], [1922,455], [1922,-2]]];
const land = lookout({ id: 'outside_pit', view, cam: [960, 540, 1035, 30], windows: PANES, box: [0, 0, 1920, 584], parked: true });
const HINGE = [[1724,502],[1725.5,494.5],[1735,487],[1745,490.5],[1750,498],[1765,499],[1767,508],[1762,515],[1724,515]];
const apron = side => inst({ id: `apron${side}_pit`, name: 'OUTSIDE', x: side === 'L' ? 0 : 1310, y: 0, w: side === 'L' ? 640 : 610, h: side === 'L' ? 582 : 562,
  data: S => ({ on: parkedAt(S) ? 1 : 0, k: side === 'R' && S.sw.canopyLock === 'aft' ? 1 : 0 }), smooth: { on: 2.2 },
  draw(c, d, A) {
    if (d.on < .01) return; c.globalAlpha = Math.min(1, d.on * 1.01);
    if (d.k) { A.face('apronK'); path(c, HINGE); c.rect(1300, -4, 640, 580); c.clip('evenodd'); }
    A.face('apron' + side);
  },
  read: S => parkedAt(S) ? 'concrete' : '' });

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
   on a wheel that has only the even ones; 00 is painted on. On all of them the higher figure is above */
const alt = inst({ id: 'alt_pit', name: 'ALTIMETER', x: 659, y: 305, w: 88, h: 88,
  data: S => ({ v: Math.round(Math.max(0, S.air.alt) / 5) * 5 }), smooth: { v: 6 },
  draw(c, d, A) {
    A.face('alt'); const v = Math.max(0, d.v), ink = 'rgb(158,180,184)', at = (x, y, w, h, paint) => { c.save(); c.beginPath(); c.rect(x - w / 2, y - h / 2, w, h); c.clip(); paint(); c.restore(); };
    const ten = Math.floor(v / 10000), one = Math.floor(v / 1000) % 10, h = v % 1000 / 200, low = Math.floor(h), off = h - low, up = clamp((v % 1000 - 900) / 100, 0, 1);
    if (ten) counter(c, String(ten), [685.4, 340.3], [685.4, 340.3], 4, 7.8, { ink, thick: 1 });
    else at(685, 340.2, 5.8, 8.4, () => { c.fillStyle = ink; for (let i = -2; i < 3; i++) { path(c, [[680.4, 343.4 + i * 4.4], [690, 335.4 + i * 4.4], [690, 337.4 + i * 4.4], [680.4, 345.4 + i * 4.4]]); c.fill(); } });
    at(695.4, 341, 8, 11.4, () => [0, 1].forEach(n => counter(c, String((one + n) % 10), [695.4, 341.4 - (n - up) * 10], [695.4, 341.4 - (n - up) * 10], 5, 8.4, { ink, thick: 1.1 })));
    at(709.2, 340.4, 5, 13, () => [-1, 0, 1].forEach(n => counter(c, String(((low + n + 5) % 5) * 2), [709.2, 340.2 - (n - off) * 9], [709.2, 340.2 - (n - off) * 9], 3.5, 7, { ink, thick: .9 })));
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
  data: S => { const on = own.adiOn(S); return { p: on ? r1(S.air.pitch) : 0, b: on ? r1(S.air.bank) : 0, h: Math.round(own.hdgShown(S)), off: on ? 0 : 1 }; }, smooth: { p: 6, b: 6, h: 8 },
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
    if (d.off) { c.save(); c.beginPath(); c.rect(720, 204.8, 103, 7.2); c.clip(); c.fillStyle = 'rgb(136,146,149)'; c.fillRect(720, 204, 103, 9); c.fillStyle = 'rgb(134,54,46)'; for (let x = 718; x < 824; x += 8.7) { path(c, [[x, 212.4], [x + 7.5, 204.4], [x + 11.8, 204.4], [x + 4.3, 212.4]]); c.fill(); } c.restore(); }      // without the inertial unit a striped flag lies across it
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
    c.save(); c.beginPath(); c.rect(1283.6, 245.2, 8.6, 11.6); c.clip(); [-1, 0, 1].forEach(k => { const v = tens + k; if (v < 0) return; const y = 251 - (k - up) * 7.6; if (v > 9) counter(c, String(v), [1286, y], [1289.8, y], 2.6, 6, { ink, thick: .9 }); else counter(c, String(v), [1288.4, y], [1288.4, y], 3.6, 6, { ink, thick: .95 }); }); c.restore();
    c.save(); c.beginPath(); c.rect(1293, 244.2, 8.6, 13.8); c.clip(); [-1, 0, 1].forEach(k => { const y = 251 - (k - off) * 7.6; counter(c, String((low + k + 10) % 10), [1296.8, y], [1296.8, y], 3.6, 6, { ink, thick: .95 }); }); c.restore();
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

/* the two BINGO drums, turned in the engine photo; here they stand at 12 */
const bingo = inst({ id: 'bingo_pit', name: 'BINGO', x: 1342, y: 286, w: 32, h: 19, data: S => ({ b: S.sw.bingoSel }),
  draw(c, d) { if (d.b === '12') return; [[1349.6, d.b[0]], [1365.8, d.b[1]]].forEach(([x, n], i) => { if (n === '12'[i]) return; c.fillStyle = 'rgb(33,32,30)'; c.fillRect(x - 3.6, 289.6, 7.2, 11.4); counter(c, n, [x, 295.3], [x, 295.3], 3.6, 6.8, { ink: 'rgb(178,178,171)', thick: 1 }); }); },
  read: S => S.sw.bingoSel + '00 kg' });

/* ---------------- the throttle ---------------- forward in the photo. Aft, the console shows that was behind it, from the guide's page 51, brought into the shade of this photo */
const AFT = { off: 1, idle: .86, app: .42, cruise: .2, mil: .05, ab: 0 };
const throttle = inst({ id: 'throttle_pit', name: 'THROTTLE', x: 236, y: 716, w: 330, h: 364, data: S => ({ t: AFT[S.sw.throttle] ?? 0 }), smooth: { t: 4 },
  draw(c, d, A) { if (d.t < .004) return; const k = 1 + .17 * d.t; A.face('console'); c.save(); c.shadowColor = `rgba(0,0,0,${Math.min(.55, d.t * 3)})`; c.shadowBlur = 18; c.shadowOffsetX = -5; c.shadowOffsetY = 10; A.put('grip', { dx: -60 * d.t, dy: 178 * d.t, sx: k, sy: k }); c.restore(); },
  read: S => ({ off: 'STOP', idle: 'IDLE', app: 'approach', cruise: 'cruise', mil: 'full dry', ab: 'PC' })[S.sw.throttle] || '' });

/* ---------------- with light in it ---------------- */
const lit = { view, deco: true, art };
/* the small lamps in the keys of the green radio go out with it */
const green = radio({ ...lit, id: 'radio_pit', face: 'radio' }), vuhf = { ...green, x: 464, y: 716, w: 90, h: 30, draw(c, d, A) { green.draw(c, d, A); if (d.t) return; c.fillStyle = 'rgba(25,26,27,.55)'; for (const g of [1, 0]) for (const [x, y, w, h] of [[468, 725.6, 15, 5], [516.5, 735.5, 13, 7.5], [532, 736.5, 6.5, 6]]) c.fillRect(x - g, y - g, w + g * 2, h + g * 2); } };
export const gauges = [
  land, apron('L'), apron('R'),
  asi, alt, vsi, adi, sadi, hsi, neng, lox, clock, bingo,
  vtb({ ...lit, id: 'vtb_pit', face: 'vtb' }), pca({ ...lit, id: 'pca_pit', face: 'pca' }), ppa({ ...lit, id: 'ppa_pit', face: 'ppa' }), rwr({ ...lit, id: 'rwr_pit', face: 'rwr' }),
  pcn({ ...lit, id: 'pcn_pit', face: 'pcn' }), cautPanel({ ...lit, id: 'cautP_pit' }), engLts({ ...lit, id: 'engLts_pit' }), fuelFlow({ ...lit, id: 'ff_pit', face: 'flow' }), fuelPanel({ ...lit, id: 'fuelQ_pit', face: 'jaug' }),
  throttle, gearLts({ ...lit, id: 'gearLts_pit' }), panneLts({ ...lit, id: 'panne_pit' }), vuhf, repeater({ ...lit, id: 'repeater_pit', face: 'rep' }), aoaStrip({ ...lit, id: 'aoaG_pit', face: 'strip' }),
];
