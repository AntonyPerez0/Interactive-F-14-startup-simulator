/* ============================================================
   F-15E · INSTRUMENTS · FUEL, TRIM AND CAS
   The green light beside T/O TRIM is the only thing here a checklist looks at. The rest is
   the edge of the picture, which was taken at four thousand feet with the gear up: the gear
   handle, MASTER ARM and the four small dials are worked and read in other views and only
   have to agree with those.

   The handle and the lever of MASTER ARM in their other places are one piece each, with
   what is behind them. The panel is seen from far off to the side, so a round dial is a
   leaning oval: `E` makes the one into the other, `p` is where the needle turns, `home`
   where it pointed in the photo, and `scale` the printed marks one by one, all measured
   on the round dial as seen from p.
   ============================================================ */
import { art } from './fuel.art.js';
import { angleOf } from '../../kit/dials.js';
import { LENS, gearLts, lens } from './glass.js';
import * as own from '../systems.js';

const RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DIAL = {
  asi: { p: [1731.5, 98], E: [.8252, .091, .091, 1.2218], home: -62.6, scale: [[0, 39.2], [60, 46.5], [100, 110.4], [110, 121.7], [120, 134.9], [130, 146.2], [140, 159.9], [150, 172.1], [160, 183.8], [170, 196.5], [180, 208.5], [190, 221.8], [200, 233.7], [250, 250.7], [300, 267.5], [350, 282.6], [400, 297.9], [450, 307.1], [500, 315.8], [550, 324.3], [600, 332.3], [650, 341.1], [700, 350.2], [750, 359.5], [800, 368.8]] },
  aoa: { p: [1661.5, 296], E: [.8031, .1655, .1655, 1.2793], home: 158.8, scale: [[0, -71.1], [5, -106.6], [10, -142.6], [15, -183], [20, -224.3], [30, -292], [40, -351.1]] },
  vvi: { p: [1827, 446], E: [.8648, .1517, .1517, 1.1829], home: 114.4, scale: [[-6000, 126.1], [-5000, 138.8], [-4000, 157.4], [-3000, 178.6], [-2000, 206.8], [-1000, 242.9], [-500, 268.6], [0, 305.9], [500, 343.9], [1000, 369], [2000, 399.6], [3000, 424], [4000, 440.7], [5000, 456.2], [6000, 467.5]] },
};
const inv = ([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; };
function hand(c, A, k, angle) {
  const f = DIAL[k];
  c.save();
  c.translate(...f.p); c.transform(...f.E, 0, 0); c.rotate((angle - f.home) * RAD); c.transform(...inv(f.E), 0, 0); c.translate(-f.p[0], -f.p[1]);
  A.put(k + 'N');
  c.restore();
}
const deco = (id, name, [x, y, w, h], data, draw, read, smooth) => ({ id: id + '_fuel', view: 'fuel', kind: 'inst', name, deco: true, art, x, y, w, h, data, smooth, draw, read });
const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* The top of the airspeed dial is behind the frame of the left display */
const GLASS = [[1687, 8], [1697, 16], [1706, 23], [1716, 32], [1720, 44], [1724, 48], [1737, 51], [1746, 56], [1758, 66], [1771, 77], [1783, 84], [1791, 91], [1795, 120], [1790, 160], [1760, 200], [1690, 190], [1650, 100], [1660, 20]];
const dials = [
  deco('asi', 'STANDBY AIRSPEED', [1648, 0, 152, 204], S => ({ a: r1(angleOf(DIAL.asi.scale, S.air.ias)) }), (c, d, A) => {
    A.face('asi'); c.save(); path(c, GLASS); c.clip(); hand(c, A, 'asi', d.a); c.restore();
  }, S => S.air.ias.toFixed(0).replace(/^-0$/, '0') + ' kt', { a: 5 }),
  deco('aoaG', 'ANGLE OF ATTACK', [1594, 196, 138, 202], S => ({ a: r1(angleOf(DIAL.aoa.scale, own.aoa(S))) }), (c, d, A) => { A.face('aoa'); hand(c, A, 'aoa', d.a); }, S => own.aoa(S).toFixed(1).replace(/^-0$/, '0') + ' units', { a: 5 }),
  /* the knob of the attitude indicator stands in front of this one */
  deco('vvi', 'VERTICAL SPEED', [1756, 346, 154, 200], S => ({ a: r1(angleOf(DIAL.vvi.scale, S.air.vs)) }), (c, d, A) => { A.face('vvi'); hand(c, A, 'vvi', d.a); A.put('knob'); }, S => S.air.vs.toFixed(0).replace(/^-0$/, '0') + ' ft/min', { a: 5 }),
];

/* ---------------- the standby attitude indicator ----------------
   Its right half is out of the picture. A drum behind a round window: it rolls 2.06 degrees for each
   degree of pitch, and all of it turns with the bank. Its lines were fitted to those in the photo,
   taken at 26 degrees nose up, within two pixels. `x` and `y` go across the drum and down it, `deep`
   away from us; `ring` is the plane of the printed marks, where the pointer of the bank goes round.
   Caged, the little aeroplane is wound up a bit and the flag is out, as on guide page 177. */
const DRUM = { at: [1883.1, 248.1], x: [52.74, 47.07], y: [-27, 55.9], deep: [45.76, -16.92], roll: 2.06, tall: 1.2 }, RING = { at: [1876.9, 250.2], x: [66, 54.4], y: [-24.4, 68.4] };
const WINDOW = [[1845, 178.5], [1839.5, 188.5], [1831.5, 203], [1825.5, 217], [1822, 230], [1821, 241], [1823, 256], [1827, 265], [1832, 277], [1840, 290], [1849, 300.5], [1858, 309], [1870, 317], [1884, 323], [1895, 325.5], [1903, 324.5], [1920, 318], [1940, 318], [1940, 220], [1920, 206], [1910, 194.5], [1900, 186.5], [1890, 180], [1880, 176], [1870, 174], [1861, 174.2], [1852, 176.6]];
/* the letters on it, on a grid 4 wide and 6 high */
const bow = (x, y, a, b, from, to) => Array.from({ length: 13 }, (_, i) => { const t = (from + (to - from) * i / 12) * RAD; return [x + a * Math.sin(t), y - b * Math.cos(t)]; });
const LETTERS = { C: [bow(2.2, 3, 2.1, 3, 60, -240)], L: [[[0, 0], [0, 6], [3.6, 6]]], I: [[[2, 0], [2, 6]]], M: [[[0, 6], [0, 0], [2, 3.6], [4, 0], [4, 6]]], V: [[[0, 0], [2, 6], [4, 0]]], E: [[[3.8, 0], [.2, 0], [.2, 6], [3.8, 6]], [[.2, 3], [3.2, 3]]],
  B: [[[2, 0], [0, 0], [0, 6], [2, 6]], [[0, 2.9], [2, 2.9]], bow(2, 1.45, 1.6, 1.45, 0, 180), bow(2, 4.45, 2, 1.55, 0, 180)], D: [[[1.4, 0], [0, 0], [0, 6], [1.4, 6]], bow(1.4, 3, 2.6, 3, 0, 180)],
  0: [bow(2, 3, 2, 3, 0, 360)], 3: [[[.4, 0], [3.6, 0], [1.9, 2.3], ...bow(2, 4.15, 2, 1.85, 10, 255)]], 6: [bow(2, 4.2, 2, 1.8, 0, 360), [[.1, 3.8], [2.8, 0]]] };
const FLAG = [[1853, 183], [1833, 167], [1816, 181], [1796, 203], [1793.5, 219], [1798, 238], [1801, 218], [1806, 205], [1818, 193], [1834, 186]];
const sai = deco('sai', 'STANDBY ATTITUDE INDICATOR', [1786, 148, 134, 196],
  S => own.saiOn(S) ? { on: 1, p: r1(clamp(S.air.pitch, -80, 80)), b: r1(S.air.bank), up: 0 } : { on: 0, p: 0, b: 0, up: S.sw.stbyAdi === 'caged' ? .19 : 0 },
  (c, d, A) => {
    const cs = Math.cos(-d.b * RAD), sn = Math.sin(-d.b * RAD), turned = (o, u, v) => { const X = u * cs - v * sn, Y = u * sn + v * cs; return [X * o.x[0] + Y * o.y[0], X * o.x[1] + Y * o.y[1]]; };
    const on = (u, f) => { const [x, y] = turned(DRUM, u, -Math.sin(f * RAD) * DRUM.tall), z = 1 - Math.cos(f * RAD); return [DRUM.at[0] + x + z * DRUM.deep[0], DRUM.at[1] + y + z * DRUM.deep[1]]; };
    /* how far round it can be seen, down and up: from here not as far below as above */
    const X = turned(DRUM, 1, 0), Y = turned(DRUM, 0, DRUM.tall), across = v => X[0] * v[1] - X[1] * v[0], edge = Math.atan(across(Y) / across(DRUM.deep)) / RAD, low = edge < 0 ? edge : -90, high = edge > 0 ? edge : 90;
    const roll = th => (th - d.p) * DRUM.roll, seen = th => roll(th) > low && roll(th) < high, P = (u, th) => on(u, clamp(roll(th), low, high));
    const line = L => { c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
    if (!d.on) A.face('sai');
    c.save(); path(c, WINDOW); c.strokeStyle = 'rgb(15,16,18)'; c.lineWidth = 1.6; c.stroke(); c.clip();
    c.fillStyle = 'rgb(224,225,220)'; c.fillRect(1786, 148, 134, 196);
    /* the black half, down to the edge of the drum, and what is under that */
    const [a, b] = [P(-4, 0), P(4, 0)], far = [Y[0] * 5, Y[1] * 5];
    let g = c.createLinearGradient(...on(0, 0), on(0, 0)[0] - 26, on(0, 0)[1] + 58); g.addColorStop(0, 'rgb(47,54,59)'); g.addColorStop(1, 'rgb(37,42,45)');
    c.fillStyle = g; path(c, [a, b, [b[0] + far[0], b[1] + far[1]], [a[0] + far[0], a[1] + far[1]]]); c.fill();
    c.lineCap = 'butt'; c.lineJoin = 'round';
    for (let th = -90; th <= 90; th += 5) {
      if (!th || !seen(th)) continue;
      const k = Math.abs(th), thin = clamp(Math.cos((roll(th) + 14) * RAD), .4, 1), word = (s, u, w, h) => { for (const run of LETTERS[s]) line(run.map(([x, y]) => P(u + (x / 4 - .5) * w, th + (.5 - y / 6) * h))); };
      c.strokeStyle = th > 0 ? 'rgb(74,77,75)' : 'rgb(158,164,166)'; c.lineWidth = 1.6 * thin;
      const [l, r] = k % 30 === 0 ? [-.138, .138] : k === 15 ? [-.12, .15] : k % 10 ? [-.113, .163] : [-.75, .705]; line([P(l, th), P(r, th)]);
      if (k % 30 === 0) { for (const m of [-1, 1]) line([P(m * .51, th), P(m * .77, th)]); c.lineWidth = 1.9 * thin; word(String(k / 10), -.285, .15, 7.6); word('0', .275, .15, 7.6); }
      if (k === 15) { c.lineWidth = .95 * thin; (th > 0 ? [['C', -.36], ['L', -.265], ['I', -.205], ['M', .235], ['B', .345]] : [['D', -.32], ['I', -.24], ['V', .25], ['E', .345]]).forEach(([s, u]) => word(s, u, .075, 4.2)); }
    }
    if (seen(0)) { c.fillStyle = 'rgb(240,241,238)'; for (const u of [-.93, -.56, -.187, .187, .56, .93]) { path(c, [P(u - .1, 0), P(u + .1, 0), P(u + .1, -1.65), P(u - .1, -1.65)]); c.fill(); } }
    /* round, and brightest in the middle */
    g = c.createRadialGradient(1886, 244, 26, 1886, 244, 84); g.addColorStop(0, 'rgba(12,14,16,0)'); g.addColorStop(.6, 'rgba(12,14,16,.1)'); g.addColorStop(1, 'rgba(12,14,16,.3)'); c.fillStyle = g; c.fillRect(1786, 148, 134, 196);
    /* the little aeroplane and the wires that hold it */
    c.save(); c.translate(-d.up * RING.y[0], -d.up * RING.y[1]);
    c.strokeStyle = 'rgb(38,40,40)'; c.lineCap = 'butt'; c.lineWidth = 2; line([[1862, 236.6], [1875.5, 248.2]]); line([[1880.6, 252.6], [1893.6, 263]]);
    c.lineWidth = 1.5; c.beginPath(); c.moveTo(1859.6, 237.5); c.bezierCurveTo(1860, 256, 1872, 273, 1886, 271.4); c.quadraticCurveTo(1892, 270.4, 1895.4, 267.2); c.moveTo(1915, 285); c.quadraticCurveTo(1916, 296, 1922, 304); c.stroke();
    c.fillStyle = 'rgb(246,247,243)'; path(c, [[1839.8, 214.6], [1862.3, 233], [1859.8, 237.4], [1837.2, 218.8]]); c.fill(); path(c, [[1895.4, 261.8], [1919.6, 281.8], [1917, 286.2], [1892.8, 266]]); c.fill();
    c.beginPath(); c.arc(1878, 250.3, 2.9, 0, 7); c.fill();
    c.restore(); c.restore();
    /* the pointer of the bank goes round with the drum */
    c.fillStyle = 'rgb(244,245,242)'; path(c, [[-.098, .674], [.055, .677], [-.031, .855]].map(([u, v]) => { const [x, y] = turned(RING, u, v); return [RING.at[0] + x, RING.at[1] + y]; })); c.fill();
    if (d.on) return;
    g = c.createLinearGradient(1842, 172, 1796, 236); g.addColorStop(0, 'rgb(216,56,26)'); g.addColorStop(.5, 'rgb(203,44,20)'); g.addColorStop(1, 'rgb(158,32,15)');
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 3; c.shadowOffsetX = 2; c.shadowOffsetY = 1; c.fillStyle = g; path(c, FLAG); c.fill(); c.restore();
  }, S => !own.saiOn(S) ? 'OFF flag' : `${Math.abs(S.air.pitch).toFixed(0)}\u00b0 nose ${S.air.pitch < 0 ? 'down' : 'up'}, ${Math.abs(S.air.bank).toFixed(0)}\u00b0 ${S.air.bank < 0 ? 'left' : 'right'} bank`, { p: 5, b: 5, up: 5 });

/* ---------------- worked in the view of the gear ---------------- */
const KNOB = {
  down: { at: [1300, 437], edge: [[1279, 370], [1290, 370], [1305, 374], [1319, 383], [1327, 394], [1333, 408], [1338, 430], [1343, 455], [1346, 476], [1343, 489], [1334, 500], [1322, 504], [1308, 499], [1290, 489], [1276, 479], [1263, 466], [1253, 445], [1249, 425], [1252, 405], [1260, 387], [1268, 376]] },
  up: { at: [1326, 349], edge: [[1257, 372], [1258, 350], [1264, 326], [1276, 304], [1295, 284], [1316, 274], [1326, 274], [1345, 281], [1377, 297], [1393, 309], [1397, 320], [1394, 336], [1372, 376], [1347, 412], [1331, 424], [1318, 425], [1300, 416], [1262, 391]] },
};
const switches = [
  deco('gearHandle', 'LANDING GEAR HANDLE', [1212, 240, 206, 292], S => ({ v: S.sw.gearHandle === 'down' ? 1 : 0, red: S.caution.gearRed ? 1 : 0 }), (c, d, A) => {
    if (d.v) A.face('gearDown');
    if (!d.red) return;
    /* a lamp inside the knob: it glows all over, its ribs and its dark side still to be seen, and on what is round it */
    const K = KNOB[d.v ? 'down' : 'up'], [x, y] = K.at, halo = c.createRadialGradient(x, y, 40, x, y, 92);
    halo.addColorStop(0, 'rgba(255,20,14,.34)'); halo.addColorStop(1, 'rgba(255,20,14,0)'); c.fillStyle = halo; c.fillRect(x - 92, y - 92, 184, 184);
    A.face(d.v ? 'knobDown' : 'knobUp');
    c.save(); path(c, K.edge); c.clip();
    c.globalCompositeOperation = 'color-dodge'; c.fillStyle = 'rgb(208,20,17)'; c.fillRect(x - 92, y - 92, 184, 184);
    c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(255,16,12,.5)'; c.fillRect(x - 92, y - 92, 184, 184);
    c.restore();
  }, S => S.sw.gearHandle + (S.caution.gearRed ? ', red light in it' : '')),
  deco('masterArm', 'MASTER ARM SWITCH', [1434, 116, 116, 92], S => ({ v: S.sw.masterArm === 'arm' ? 1 : 0 }), (c, d, A) => { if (d.v) A.face('arm'); }, S => S.sw.masterArm),
  gearLts({ id: 'gearLts_fuel', view: 'fuel', deco: true, art, handle: null }),                       // its glow is drawn with the handle, above
];

/* Lit, the glass goes green in its steel ring and keeps its shine (guide page 183) */
const trim = { ...lens({ id: 'toTrimL', view: 'fuel', name: 'T/O TRIM LIGHT', items: LENS.trim_fuel, art }), draw(c, d) {
  if (d.on !== '1') return;
  c.save(); c.translate(1006.2, 804.6); c.scale(1, .9);
  const round = (r, stops, x = 0, y = 0) => { const g = c.createRadialGradient(x, y, 0, 0, 0, r); stops.forEach(([at, ink]) => g.addColorStop(at, ink)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
  round(26, [[.5, 'rgba(40,230,140,.34)'], [.8, 'rgba(40,230,140,.14)'], [1, 'rgba(40,230,140,0)']]);
  round(15.6, [[0, 'rgba(206,255,232,.96)'], [.22, 'rgba(110,244,178,.95)'], [.55, 'rgba(42,208,130,.94)'], [.9, 'rgba(20,150,92,.92)'], [1, 'rgba(18,120,76,0)']], -3.5, -4);
  c.restore();
} };

export const gauges = [
  trim,
  ...dials, sai, ...switches,
];
