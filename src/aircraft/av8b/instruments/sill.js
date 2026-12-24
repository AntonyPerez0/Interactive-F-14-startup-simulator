/* ============================================================
   AV-8B · INSTRUMENTS · RIGHT SILL
   All of it only to look right: the switch of this picture is the canopy lock. The RWR page, the fuel, the
   hydraulics and the lights are glass.js. The altimeter, the accumulator, the clock and what can be
   seen of the standby ball were measured here. The faces without their hands are tools/photos/av8b/sill-dials.jpg.

   The two READY lamps on the bow of the windshield are lit in the photo, for refueling in the air. Nobody does that
   here, so they are always the dark ones of page 70.
   ============================================================ */
import { art } from './sill.art.js';
import { angleOf } from '../../kit/dials.js';
import { cautPanel, channels, fuelPanel, hydPanel, mpcd, warnLts } from './glass.js';
import * as own from '../systems.js';

const view = 'sill', deco = true, RAD = Math.PI / 180;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inst = o => ({ view, kind: 'inst', deco, art, ...o });
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
const area = (c, P, ink) => { path(c, P); c.closePath(); c.fillStyle = ink; c.fill(); };
const line = (c, P, w, ink) => { path(c, P); c.lineWidth = w; c.strokeStyle = ink; c.stroke(); };
const soft = (c, px) => { const m = c.getTransform(); c.filter = `blur(${px * Math.hypot(m.a, m.b)}px)`; };      // the photo is not as sharp as a pen

/* ---------------- figures on wheels ---------------- on a grid 4 wide and 6 high */
const FIG = {
  0: 'M2,0C-.6,0 -.6,6 2,6C4.6,6 4.6,0 2,0', 1: 'M2,0L2,6', 2: 'M.2,1.7C.3,-.6 3.8,-.6 3.7,1.8C3.6,3 1.4,4.4 .1,6L3.8,6', 3: 'M.4,0L3.6,0L1.9,2.4C4.5,2.3 4.5,6 2,6C.9,6 .2,5.5 0,4.7', 4: 'M2.8,6L2.8,0L-.1,4.4L4.1,4.4',
  5: 'M3.6,0L.7,0L.3,2.8C1.6,1.7 4,2.2 4,4C4,6.3 .8,6.7 0,4.9', 6: 'M3,0L.5,3.2C-.9,5.8 1,6 2,6C4.6,6 4.6,2.2 2,2.2C1.2,2.2 .7,2.7 .4,3.4', 7: 'M0,0L3.9,0L1.3,6', 8: 'M2,2.7C0,2.7 0,0 2,0C4,0 4,2.7 2,2.7C-.6,2.7 -.6,6 2,6C4.6,6 4.6,2.7 2,2.7', 9: 'M1,6L3.5,2.8C4.9,.2 3,0 2,0C-.6,0 -.6,3.8 2,3.8C2.8,3.8 3.3,3.3 3.6,2.6' };
function figure(c, n, x, y, w, h) {                                          // x, y its middle
  c.beginPath();
  for (const t of FIG[((n % 10) + 10) % 10].match(/[MLC][^MLC]*/g)) { const q = t.slice(1).match(/-?[\d.]+/g).map((u, j) => j % 2 ? y + (u - 3) * h / 6 : x + (u - 2) * w / 4); c[{ M: 'moveTo', L: 'lineTo', C: 'bezierCurveTo' }[t[0]]](...q); }
  c.stroke();
}

/* ---------------- the altimeter ----------------
   Once round for 1000 ft. The dial lies at a slant: `at` is where a point of a round one, a unit across, comes in the photo. It
   was fitted to the ten marks, all of which come out within a pixel and a half. */
const at = (u, v) => { const w = .054 * u + .024 * v + 1; return [(100.503 * u + 33.595 * v + 327.654) / w, (6.38 * u + 88.496 * v + 980.429) / w]; };
const ALT = [[0, 0], [100, 35.3], [200, 71.5], [300, 108.6], [400, 146.1], [500, 183.4], [600, 220], [700, 255.6], [800, 290.5], [900, 325.1], [1000, 360]];
const roll = (v, last) => { const n = Math.floor(v), f = v - n; return n + (f > 1 - last ? (f - 1 + last) / last : 0); };
const alt = inst({ id: 'alt_sill', name: 'ALTIMETER', x: 226, y: 894, w: 190, h: 176, smooth: { a: 5 },
  data: S => { const v = Math.max(0, S.air.alt), h = roll(v / 100, .16); return { a: r1(Math.floor(v / 1000) * 360 + angleOf(ALT, v % 1000)), h: r2(h), t: r2(roll(h / 10, .1)), k: Math.floor(v / 10000) }; },
  draw(c, d, A) {
    A.face('alt');
    /* its window: the ten thousands are striped, then a wheel of thousands and one of hundreds */
    c.save(); path(c, [[261.5, 981.6], [317, 952.4], [323.5, 965.8], [267.5, 997]]); c.closePath(); c.clip();
    c.transform(.882, -.471, .36, .933, 300, 969); soft(c, .5); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 1.5; c.strokeStyle = 'rgb(82,84,86)';
    if (d.k) { c.fillStyle = 'rgb(16,15,15)'; c.fillRect(-42, -9, 28, 18); figure(c, d.k, -24, 0, 6, 11); }
    for (const [v, x] of [[d.t, -8.4], [d.h, 7]]) { const n = Math.floor(v), f = v - n; if (f < .98) figure(c, n, x, f * 15, 6.2, 11); if (f > .02) figure(c, n + 1, x, (f - 1) * 15, 6.2, 11); }
    c.restore();
    /* the needle, pale at its tip only */
    const s = Math.sin(d.a * RAD), k = Math.cos(d.a * RAD), P = l => l.map(([w, r]) => at(r * s + w * k, -r * k + w * s));
    c.save(); soft(c, .55); area(c, P([[-.055, .42], [.055, .42], [.045, .2], [-.045, .2]]), 'rgba(74,79,84,.36)');
    area(c, P([[0, .85], [.03, .76], [.062, .42], [-.062, .42], [-.03, .76]]), 'rgb(90,95,101)'); c.restore();
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft' });

/* ---------------- the accumulator ---------------- it stood at 3000 psi; from 2 to 3 its needle turns 28 degrees */
const accu = inst({ id: 'accu_sill', name: 'ACCUMULATOR', x: 862, y: 994, w: 92, h: 56, data: S => ({ p: r2(S.acc / 1000) }), smooth: { p: 4 },
  draw(c, d, A) { A.face('accu'); c.save(); c.beginPath(); c.rect(862, 994, 92, 42.6); c.clip(); A.put('accuN', { rot: (d.p - 3) * 28 }); c.restore(); }, read: S => S.acc.toFixed(0) + ' psi' });

/* ---------------- the clock ---------------- Zulu. The edge of the panel stands in front of its left half; fitted to the marks from 1 to 5 */
const onClock = (u, v) => [953.8 + 41.55 * u + 9.86 * v, 295.1 - 17.31 * u + 47.94 * v];
const clock = inst({ id: 'clock_sill', name: 'CLOCK', x: 958, y: 236, w: 48, h: 112,
  data: S => { const [h, m, s] = own.zulu(S).map(Number); return { h, m, s }; },
  draw(c, d, A) {
    A.face('clock');
    c.save(); path(c, [[963.6, 236], [1006, 236], [1006, 348], [965.4, 348]]); c.closePath(); c.clip(); soft(c, .5);
    const m = d.m + d.s / 60, hand = (deg, P) => { const s = Math.sin(deg * RAD), k = Math.cos(deg * RAD); area(c, P.map(([w, r]) => onClock(r * s + w * k, -r * k + w * s)), 'rgb(110,114,118)'); };
    hand((d.h % 12 + m / 60) * 30, [[-.04, .16], [-.055, .45], [0, .56], [.055, .45], [.04, .16]]);
    hand(m * 6, [[-.04, .16], [-.055, .74], [0, .86], [.055, .74], [.04, .16]]); hand(d.s * 6, [[-.028, .16], [-.012, .9], [.012, .9], [.028, .16]]);
    c.restore();
  },
  read: S => own.zulu(S).join(':') });

/* ---------------- the standby ball ----------------
   A strip of it, at the left edge of the picture. 2.5 pixels are a degree; the photo was taken with the nose 10 degrees up. */
const BALL = [-27, 955.5], LIE = -19.6, GLASS = [[-4, 899.4], [10, 902], [19, 906.6], [26.2, 913.4], [31, 922], [33.8, 933], [35.4, 947], [35.2, 961], [33, 974], [28, 990], [20, 1003], [10, 1013], [-4, 1020]];
const ball = inst({ id: 'adi_sill', name: 'STANDBY ATTITUDE', x: 0, y: 896, w: 40, h: 128, data: S => ({ p: r1(clamp(own.pitch(S), -40, 40)), b: r1(S.air.bank) }), smooth: { p: 6, b: 6 },
  draw(c, d) {
    const y = e => (d.p - e) * 2.5;
    c.save(); path(c, GLASS); c.closePath(); c.clip(); c.translate(...BALL); c.rotate(LIE * RAD);
    c.save(); c.rotate(-d.b * RAD);
    const sky = c.createLinearGradient(0, -60, 0, 40); sky.addColorStop(0, 'rgb(46,49,52)'); sky.addColorStop(.35, 'rgb(51,54,57)'); sky.addColorStop(1, 'rgb(58,62,65)');
    c.fillStyle = sky; c.fillRect(-90, -120, 180, 240); c.fillStyle = 'rgb(13,13,14)'; c.fillRect(-90, y(0), 180, 260);
    soft(c, .5); line(c, [[-90, y(0) - 1.4], [90, y(0) - 1.4]], 3, 'rgb(90,95,96)');
    for (let e = -40; e <= 40; e += 10) if (e && Math.abs(y(e)) < 50) line(c, [[-47, y(e)], [47, y(e)]], e > 0 ? 2.2 : 1.4, e > 0 ? 'rgb(15,19,25)' : 'rgb(62,62,60)');
    c.filter = 'none'; const cap = c.createLinearGradient(0, -66, 0, -47); cap.addColorStop(0, 'rgb(24,26,28)'); cap.addColorStop(1, 'rgb(47,51,54)'); c.fillStyle = cap; c.fillRect(-80, -90, 160, 43);
    c.restore();
    soft(c, .45); line(c, [[18, .9], [43, .4]], 3, 'rgb(92,92,88)'); line(c, [[18, 2.8], [44, 2.2]], 1.4, 'rgb(17,22,27)'); c.beginPath(); c.moveTo(43, 1); c.bezierCurveTo(47, 7.5, 52, 9.6, 64, 9.4); c.lineWidth = 1.7; c.strokeStyle = 'rgb(17,22,27)'; c.stroke();
    c.restore();
  },
  read: own.adiSays });

/* ---------------- the foot of the ENGINE panel, at the upper edge ---------------- the two figures of STAB */
const stab = inst({ id: 'stab_sill', name: 'STAB', x: 178, y: 0, w: 54, h: 36, data: S => ({ t: own.engPicture(S).stab || '' }),
  draw(c, d, A) { A.face('stab'); if (!d.t) return; c.save(); c.transform(.962, -.272, .24, .97, 196.4, 14.4); soft(c, .5); c.lineWidth = 1.9; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgb(112,111,108)'; [...d.t].forEach((n, i) => figure(c, +n, i * 23, 0, 11, 21)); c.restore(); }, read: S => own.engPicture(S).stab || 'dark' });

/* the rings of the page that was on the display shine a pixel or two past the edge of the column of lights in front of it */
const edge = inst({ id: 'edge_sill', name: 'MPCD EDGE', x: 240, y: 216, w: 124, h: 392, data: () => ({ on: 1 }),
  draw(c) { soft(c, .8); line(c, [[251, 226], [262.5, 264], [299, 396], [347.5, 562], [349, 569]], 4.5, 'rgba(9,9,10,.85)'); line(c, [[351, 565.5], [316, 581.5], [270, 598]], 6.5, 'rgba(9,9,10,.8)'); }, read: () => 'dark' });
const lamps = inst({ id: 'ready_sill', name: 'REFUELING LIGHTS', x: 1322, y: 76, w: 84, h: 264, data: () => ({ on: 0 }), draw(c, d, A) { A.face('lamps'); }, read: () => 'dark' });
/* a switch as it is in the photo, or a cut-out of it in the position it has */
const other = (id, x, y, w, h) => inst({ id: id + '_sill', name: id, x, y, w, h, data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (art.faces[id + '_' + d.at]) A.face(id + '_' + d.at); }, read: S => S.sw[id] });

export const gauges = [
  edge, mpcd({ id: 'mpcdR_sill', view, side: 'r', deco }), fuelPanel({ id: 'fuelQ_sill', view, deco }), hydPanel({ id: 'hyd_sill', view, deco }),
  cautPanel({ id: 'cautP_sill', view, deco }), warnLts({ id: 'warnR_sill', view, deco }), channels({ id: 'chans_sill', view, deco }),
  alt, accu, clock, ball, stab, lamps,
  other('mpcdRBrt', 336, 88, 64, 62), other('rwrKnob', 716, 98, 76, 56), other('expKnob', 744, 208, 98, 80), other('ecmKnob', 776, 314, 94, 82), other('comm2Vol', 0, 204, 66, 88),
];
