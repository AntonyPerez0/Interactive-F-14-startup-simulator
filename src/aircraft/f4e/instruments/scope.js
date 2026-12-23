/* ============================================================
   F-4E · INSTRUMENTS · THE RADAR SCOPE, THE RADAR WARNING SCOPE AND WHAT IS ROUND THEM
   The two scopes, the lights on the glare shield and the windscreen frame, the gunsight's
   reticle, and the tops of the dials along the lower edge.

   The photo was taken in the air at 845 ft and about 340 knots, everything alight. The faces are
   the photo with that taken off. Every scale was measured off the printed marks, clockwise from
   the top of the picture. What a lit word looks like is from guide pages 709 to 711: the letters
   are not equally bright.
   ============================================================ */
import { art } from './scope.art.js';
import { angleOf } from '../../kit/dials.js';
import { radarScope, rwrScope, rwrKeys } from './glass.js';
import { radarPicture, adiOn, radAlt, radAltOn } from '../systems.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const stroke = (c, colour, w, ...P) => { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const fill = (c, colour, P) => { c.fillStyle = colour; path(c, P); c.fill(); };
const polar = ([x, y], a, r) => [x + r * Math.sin(a * RAD), y - r * Math.cos(a * RAD)];
const word = (A, name, n) => { for (let i = 0; i < n; i++) A.put(name + i); };
/* one wheel of a counter: figure `v` at (x, y), rolling, its neighbours `pitch` above and below */
function wheel(A, set, v, x, y, pitch, look) {
  const n = Math.floor(v), f = v - n;
  for (let k = -1; k <= 2; k++) A.put(set + ((n + k) % 10 + 10) % 10, { dx: x - 100, dy: y - 100 + (k - f) * pitch, ...look });
}
/* the higher wheels go round while the lowest passes from 9 to 0. v in units of the lowest wheel */
const carry = (v, p) => Math.floor(v / p) + Math.max(0, v % p - p + 1);
const window_ = (c, x, y, w, h, f) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); };

/* ---------------- lamps ---------------- */
/* { items:[[lamp, what it says, cut-out, letters]] }: the cut-outs of a word are laid down where it stands */
const lamps = ({ items, face, none, ...g }) => ({ kind: 'inst', view: 'scope', art, ...g,
  data: S => ({ on: items.map(([lamp]) => S.power && S.caution[lamp] ? 1 : 0).join('') }),
  draw(c, d, A) {
    if (face) A.face(face);
    items.forEach(([, , ...cuts], i) => { if (d.on[i] === '1') for (let k = 0; k < cuts.length; k += 2) cuts[k + 1] ? word(A, cuts[k], cuts[k + 1]) : A.put(cuts[k]); });
  },
  read: S => items.filter(([lamp]) => S.power && S.caution[lamp]).map(i => i[1]).join(', ') || none });

const wpnLts = lamps({ id: 'wpnLts', name: 'WEAPON LIGHTS', x: 226, y: 738, w: 98, h: 146, face: 'wpn', none: 'all dark',
  items: [['selRadar', 'RADAR', 'radar', 5], ['selHeat', 'HEAT', 'heat', 4], ['selGun', 'GUN', 'gun', 0], ['armLt', 'ARM', 'arm', 3]] });
const inRangeLt = lamps({ id: 'inRangeLt', name: 'IN RANGE LIGHT', x: 592, y: 468, w: 64, h: 136, none: 'dark', items: [['inRange', 'lit', 'inr', 6]] });
const shootLts = lamps({ id: 'shootLts', name: 'SHOOT LIGHTS', x: 344, y: 124, w: 1124, h: 108, none: 'dark', items: [['shoot', 'lit', 'shL', 5, 'shR', 5]] });
const wheels = lamps({ id: 'wheels_scope', name: 'WHEELS LIGHT', deco: true, x: 350, y: 328, w: 114, h: 44, none: 'dark', items: [['wheels', 'lit', 'whl', 6]] });
const masterCau = lamps({ id: 'masterCau_scope', name: 'MASTER CAUTION LIGHT', deco: true, x: 1430, y: 924, w: 100, h: 44, none: 'out', items: [['masterCaution', 'lit', 'mc', 6, 'md', 7]] });
const fireLts = lamps({ id: 'fireLts_scope', name: 'FIRE LIGHTS', deco: true, x: 1384, y: 984, w: 206, h: 70, none: 'out',
  items: [['fireL', 'left', 'fla', 4, 'flb', 6], ['fireR', 'right', 'fra', 4, 'frb', 6]] });

/* the range the scopes are set to. The figures of the lit 50 do for the others too */
const FIVE = [1448.5, 326.5], NOUGHT = [1472.4, 325.3];
const range = S => { const p = radarPicture(S, 'front'); return p.on ? p.range : 0; };
const rangeLts = { id: 'rangeLts', view: 'scope', kind: 'inst', name: 'SCOPE RANGE LIGHTS', x: 1252, y: 300, w: 240, h: 62, art,
  data: S => ({ r: range(S) }),
  draw(c, d, A) {
    A.face('fifty');
    const at = (k, from, x, y) => A.put(k, { dx: x - from[0], dy: y - from[1] });
    if (d.r === 5) at('r5', FIVE, 1280.5, 338);
    if (d.r === 10) { A.put('r1'); at('r0', NOUGHT, 1349.5, 335); }
    if (d.r === 25) { A.put('r20'); at('r5', FIVE, 1411, 330.2); }
    if (d.r === 50) { A.put('r5'); A.put('r0'); }
  },
  read: S => { const r = range(S); return !r ? 'dark' : r > 50 ? `dark: ${r} nm has no light` : r + ' nm'; } };

/* ---------------- the gunsight ----------------
   only there with the shutter open: a circle with its tabs, four short bars and the pipper.
   With a lock the thick bar runs round the inside from the six o'clock, longer the farther he is. */
const RET = [907, 160], INK = 'rgba(255,164,156,.9)';
const reticle = { id: 'reticle_scope', view: 'scope', kind: 'inst', deco: true, name: 'GUNSIGHT RETICLE', x: 824, y: 72, w: 166, h: 176, art,
  data(S) {
    const on = S.power && ['ag', 'aa'].includes(S.sw.sightMode) && S.sw.sightShutter === 'open', b = S.bogey;
    return { on: on ? 1 : 0, b: r1(S.air.bank), n: on && S.sw.sightMode === 'aa' && b && b.lock ? r1(clamp(b.rng / 8, .08, .92)) : 0 };
  },
  smooth: { b: 6, n: 3 },
  draw(c, d) {
    if (!d.on) return;
    c.save(); c.translate(...RET); c.shadowColor = 'rgba(255,120,110,.5)'; c.shadowBlur = 2;
    c.strokeStyle = c.fillStyle = INK; c.lineWidth = 2.6;
    c.beginPath(); c.arc(0, 0, 62.5, 0, 7); c.stroke();
    fill(c, INK, [[0, -70], [4.5, -62], [-4.5, -62]]);
    c.fillRect(-68.5, -3.2, 6, 6.4); c.fillRect(62.5, -3.2, 6, 6.4);
    c.lineWidth = 3;
    for (const a of [0, 90, 180, 270]) { c.save(); c.rotate(a * RAD); c.beginPath(); c.moveTo(-7.5, -31); c.lineTo(7.5, -31); c.stroke(); c.restore(); }
    c.beginPath(); c.arc(0, 0, 2.6, 0, 7); c.fill();
    c.save(); c.rotate(-d.b * RAD); fill(c, INK, [[-4.5, -81], [4.5, -81], [0, -72.5]]); c.fillRect(-80, -4, 8, 8); c.fillRect(72, -4, 8, 8); c.restore();
    if (d.n) {
      const end = 90 - d.n * 360;
      c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 58, end * RAD, 90 * RAD); c.stroke();
      c.save(); c.rotate(end * RAD); c.fillRect(42, 0, 20, 8); c.restore();
    }
    c.restore();
  } };

/* ---------------- airspeed: the upper half of it ----------------
   The bar and the arrow turn together. The Mach numbers are on a ring of their own, seen to the
   left of KNOTS, which turns so that the arrow stands on today's Mach. */
const AC = [609.7, 1060];
const aKt = [[0, 0], [80, 24.3], [90, 31.8], [100, 39.7], [110, 46.9], [120, 54.9], [130, 63], [140, 71.5], [150, 80.3], [160, 88.5], [170, 97], [200, 121], [250, 155], [300, 184], [340, 206], [400, 240], [500, 284], [600, 318], [700, 345]];
/* where the numbers stood in the photo */
const aMach = [[0, 173], [.4, 178], [.5, 204], [.6, 228], [.7, 247.3], [.8, 265.2], [.9, 283], [1, 301.1], [1.1, 317.8], [1.2, 333.5], [1.3, 347.5], [1.4, 358.5], [1.6, 380], [1.8, 400], [2, 420], [2.2, 439], [2.4, 455]];
const MACH = ['.4', '.5', '.6', '.7', '.8', '.9', '1.0', '1.2', '1.4', '1.6', '1.8', '2.0', '2.2', '2.4'];
const INKD = 'rgba(150,154,150,.62)';
const asi = { id: 'asi_scope', view: 'scope', kind: 'inst', deco: true, name: 'AIRSPEED AND MACH', x: 508, y: 958, w: 204, h: 122, art,
  data: S => { const a = angleOf(aKt, S.air.ias); return { a: r1(a), m: r1(a - angleOf(aMach, S.air.mach || 0)) }; },
  smooth: { a: 5, m: 5 },
  draw(c, d, A) {
    A.face('asi');
    c.save();
    path(c, [AC, ...[250, 270, 290, 310, 330, 345].map(a => polar(AC, a, 120)), polar(AC, 356.5, 120), polar(AC, 356.5, 79), polar(AC, 344, 78)]); c.clip();
    const tick = (v, from, w = 2.2) => { const a = angleOf(aMach, v) + d.m; stroke(c, INKD, w, polar(AC, a, 95.5), polar(AC, a, from)); };
    for (let i = 20; i < 50; i++) tick(i / 50, i % 5 ? 87.5 : 84);
    for (let i = 20; i <= 49; i++) tick(i / 20, i % 4 ? 86 : 84, 2);
    fill(c, 'rgb(150,154,152)', [polar(AC, 309.5 + d.m - 3.6, 96.5), polar(AC, 309.5 + d.m + 3.6, 96.5), polar(AC, 309.5 + d.m + 1, 81), polar(AC, 309.5 + d.m - 1, 81)]);
    MACH.forEach((l, i) => { const a = angleOf(aMach, +l) + d.m, [x, y] = polar(AC, a, l[0] === '.' ? 77.5 : 73); if ((a + 720) % 360 < 339) A.put('m' + i, { dx: x - 100, dy: y - 100, rot: a - 265 }); });
    c.restore();
    c.save(); c.translate(...AC); c.rotate(d.a * RAD);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 2;
    fill(c, 'rgb(112,119,118)', [[-3, 6], [3, 6], [3, -31], [0, -36], [-3, -31]]);
    fill(c, 'rgb(112,119,118)', [[0, -94], [3.4, -86], [2.4, -78], [1.2, -64], [-1.2, -64], [-2.4, -78], [-3.4, -86]]);
    c.restore();
  } };

/* ---------------- altimeter ---------------- */
const aAlt = [[0, -2.4], [100, 32.8], [200, 69.2], [250, 88.3], [300, 106], [500, 178.6], [700, 250], [750, 268.3], [800, 286.5], [900, 322.6], [1000, 357.6]];
const alt = { id: 'alt_scope', view: 'scope', kind: 'inst', deco: true, name: 'ALTIMETER', x: 1146, y: 950, w: 200, h: 130, art,
  data: S => ({ n: Math.round(Math.max(0, S.air.alt) / 2) * 2, f: !S.power || S.stbyAlt ? 1 : 0 }), smooth: { n: 6 },
  draw(c, d, A) {
    A.face('alt');
    if (d.f) { c.save(); c.fillStyle = 'rgb(74,31,33)'; c.beginPath(); c.roundRect(1181, 1010.8, 36, 11.6, 1.5); c.fill(); c.restore(); A.put('stby'); }
    const h = d.n / 100;
    window_(c, 1169.5, 1041, 42, 26.8, () => { wheel(A, 'w', carry(h, 100), 1182.5, 1054.8, 17); wheel(A, 'w', carry(h, 10), 1202.5, 1054.4, 17); });
    /* the hundreds are black on white */
    c.save(); path(c, [[1214.8, 1029.4], [1228.6, 1029.4], [1230.2, 1075.6], [1216.4, 1075.8]]); c.clip();
    const g = c.createLinearGradient(0, 1029, 0, 1076); g.addColorStop(0, '#5b6062'); g.addColorStop(.3, '#777c7b'); g.addColorStop(.75, '#6b6d67'); g.addColorStop(1, '#55564f');
    c.fillStyle = g; c.fillRect(1212, 1028, 20, 50);
    wheel(A, 'k', h, 1222.6, 1052.8, 19.5);
    c.restore();
    A.put('altN', { rot: angleOf(aAlt, d.n % 1000) - 302.9 });
  } };

/* ---------------- radar altimeter: the needle comes into the picture low down and very high up ---------------- */
const RC = [364.8, 1081.6];
const aRad = [[0, .5], [50, 41.2], [100, 72.7], [150, 100], [200, 118], [500, 180], [1000, 225], [1500, 255], [2000, 283], [3000, 297.9], [4000, 306.8], [5000, 318.3]];
const rad = { id: 'radAltG_scope', view: 'scope', kind: 'inst', deco: true, name: 'RADAR ALTIMETER', x: 270, y: 990, w: 190, h: 90, art,
  data: S => ({ a: r1(angleOf(aRad, radAltOn(S) ? radAlt(S) : 0)) }), smooth: { a: 5 },
  draw(c, d) {
    c.save(); c.translate(...RC); c.rotate(d.a * RAD); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 2;
    fill(c, 'rgb(128,132,130)', [[-1.7, -38], [1.7, -38], [1.9, -78], [0, -83], [-1.9, -78]]);
    c.restore();
  } };

/* ---------------- the top of the attitude ball ----------------
   In the photo it is 11 degrees to the left. `lat` is up the ball, `lon` round it from where the jet points. */
const BC = [934.5, 1113], BR = 99.2, LINE = 'rgba(30,43,58,.92)';
const NAMES = { 0: 'N', 30: '3', 60: '6', 90: 'E', 120: '12', 150: '15', 180: 'S', 210: '21', 240: '24', 270: 'W', 300: '30', 330: '33' };
const adi = { id: 'adi_scope', view: 'scope', kind: 'inst', deco: true, name: 'ATTITUDE DIRECTOR INDICATOR', x: 826, y: 994, w: 218, h: 86, art,
  data: S => { const on = adiOn(S); return { on: on ? 1 : 0, b: on ? r1(S.air.bank) : 0, p: on ? r1(clamp(S.air.pitch, -60, 60)) : 0, h: on ? r1((S.air.hdg % 360 + 360) % 360) : 0 }; },
  smooth: { b: 6, p: 6 },
  draw(c, d, A) {
    A.face('adi');
    const sp = Math.sin(d.p * RAD), cp = Math.cos(d.p * RAD);
    const at = (lat, lon) => { const s = Math.sin(lat * RAD), k = Math.cos(lat * RAD); return [BR * .7 * lon / 30 * (1 - .14 * (lat / 47) ** 2), -BR * (s * cp - k * sp)]; };
    c.save();
    c.beginPath(); c.arc(...BC, BR - 1.2, 0, 7); c.clip();
    c.translate(...BC); c.rotate(-d.b * RAD);
    const y0 = BR * sp;                                    // the ground comes up when the nose goes down
    const g = c.createLinearGradient(0, y0, 0, y0 + 70); g.addColorStop(0, '#15181b'); g.addColorStop(1, '#0d0f11');
    c.fillStyle = g; c.fillRect(-130, y0, 260, 260);
    stroke(c, 'rgba(120,128,134,.9)', 2, [-130, y0], [130, y0]);
    for (let q = Math.ceil((d.h - 50) / 30) * 30; q <= d.h + 50; q += 30) {
      const lon = q - d.h, P = []; for (let v = 4; v <= 67; v += 7) P.push(at(v, lon));
      stroke(c, LINE, 1.9, ...P);
      for (const [v, w] of [[15, 3.4], [30, 3.8], [47, 11.5], [67, 4.6]]) { const [x, y] = at(v, lon); stroke(c, LINE, 2, [x - w, y], [x + w, y]); }
      const [x, y] = at(78, lon), n = NAMES[(q % 360 + 360) % 360];
      A.put('h' + n, { dx: x - 100, dy: y - 100, sy: .85 });
    }
    c.restore();
    /* round at the edge */
    c.save(); c.beginPath(); c.arc(...BC, BR, 0, 7); c.clip();
    const e = c.createRadialGradient(...BC, BR - 9, ...BC, BR); e.addColorStop(0, 'rgba(18,22,26,0)'); e.addColorStop(1, 'rgba(18,22,26,.75)');
    c.fillStyle = e; c.fillRect(826, 1000, 218, 90); c.restore();
    A.put('adiP', { rot: -d.b - 11.2 });
    if (!d.on) {                                           // the red flag over the ball, guide page 147
      c.save(); c.lineWidth = 9.5; c.lineCap = 'round';
      for (const [w, ink] of [[10.5, 'rgba(8,8,9,.55)'], [8.5, 'rgb(76,30,32)'], [3.5, 'rgb(90,37,39)']]) { c.lineWidth = w; c.strokeStyle = ink; c.beginPath(); c.arc(...BC, 105.5, -105 * RAD, -92 * RAD); c.stroke(); }
      c.restore();
    }
  } };

/* ---------------- two counters ---------------- */
const tas = { id: 'tas_scope', view: 'scope', kind: 'inst', deco: true, name: 'TRUE AIRSPEED', x: 164, y: 898, w: 68, h: 42, art,
  data: S => ({ v: S.power ? Math.round(S.air.tas) : 0 }), smooth: { v: 4 },
  draw(c, d, A) {
    A.face('tas');
    const look = { sx: .92, sy: .95, alpha: .4 };
    window_(c, 166, 908.8, 47, 22.6, () => [[1000, 173.6], [100, 189.6], [10, 204.8]].forEach(([p, x]) => wheel(A, 'w', carry(d.v, p), x, 920, 16.4, look)));
    c.save(); path(c, [[213, 902.5], [222.8, 902.5], [226.8, 907], [229, 911], [229, 934], [213, 934]]); c.clip(); wheel(A, 'w', d.v, 221, 920.4, 14.8, look); c.restore();
  } };
/* The tape is the fuel in the body, thousands of pounds, and the figures all of it, in tens. In the photo
   12,050 lb stand against 7.4 on the tape. */
const FC = [1653.5, 969], aTape = [[0, -90], [1000, -74], [2000, -58], [3000, -41], [4000, -24.6], [5000, -6], [6000, 11.6], [7000, 30.6], [8000, 50], [9000, 70], [10000, 90]];
const fuel = { id: 'fuel_scope', view: 'scope', kind: 'inst', deco: true, name: 'FUEL QUANTITY', x: 1590, y: 906, w: 128, h: 90, art,
  data: S => ({ t: S.power ? Math.round(S.fuel / 10) : 0 }), smooth: { t: 3 },
  draw(c, d, A) {
    A.face('fuel');
    const a = angleOf(aTape, Math.min(d.t * 10 * .617, 7430)), end = 41;
    if (a < end - 1) {                                     // the tape is only as long as this; what it lay on is dark, with its fine marks
      c.save(); c.lineWidth = 8; c.strokeStyle = 'rgb(17,18,20)';
      c.beginPath(); c.arc(...FC, 55.6, (a - 90) * RAD, (end - 90) * RAD); c.stroke();
      for (let v = 0; v <= 7600; v += 200) { const q = angleOf(aTape, v); if (q > a + .5 && q < end) stroke(c, 'rgba(120,122,124,.42)', v % 1000 ? 1 : 1.5, polar(FC, q, 58.2), polar(FC, q, v % 1000 ? 54.5 : 52)); }
      c.restore();
    }
    window_(c, 1616, 972, 70, 20.6, () => [[1000, 1623], [100, 1642], [10, 1660], [1, 1678]].forEach(([p, x]) => wheel(A, 'w', p === 1 ? d.t : carry(d.t, p), x, 983, 16.6, { alpha: .62 })));
  } };

export const gauges = [
  radarScope({ id: 'scope', view: 'scope', seat: 'front', name: 'RADAR SCOPE', art, face: 'scope' }),
  rwrScope({ id: 'rwr', view: 'scope', name: 'RADAR WARNING SCOPE (RWR)', art, face: 'rwr' }),
  rwrKeys({ id: 'rwrKeys', view: 'scope', name: 'RWR BUTTON LIGHTS', art, face: 'keys' }),
  wpnLts, inRangeLt, shootLts, rangeLts,
  reticle, wheels, masterCau, fireLts, asi, alt, rad, adi, tas, fuel,
];
