/* ============================================================
   MIRAGE 2000C · HUD PANEL (the photo `ftop`)
   The attitude ball, and round it only for show the climb, N, Tt7, the tops of airspeed, altimeter,
   standby horizon and HSI, and what glows: radio, radar warning, PC, fuel flow. The photo was taken
   in a right bank at 19,600 ft. Its faces were made clean with other pictures of the same panel
   (guide pages 38, 72, 74 and 84), brought into line with this one: tools/photos/m2000/ftop-*.jpg.
   ============================================================ */
import { art } from './ftop.art.js';
import { aoaStrip, panneLts, repeater, rwr, engLts, fuelFlow, fuelPanel, counter } from './glass.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';
import { lookout } from './hud.js';

const RAD = Math.PI / 180, WHITE = '#dcdcd4', r1 = v => Math.round(v * 10) / 10 || 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const path = (c, P, shut = true) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (shut) c.closePath(); };
const area = (c, ink, ...P) => { c.fillStyle = ink; path(c, P); c.fill(); };
const line = (c, ink, w, ...P) => { c.strokeStyle = ink; c.lineWidth = w; path(c, P, false); c.stroke(); };
const inst = g => ({ view: 'ftop', kind: 'inst', art, ...g });

/* What is drawn and not cut out goes on a sheet with twice the photo's pixels first and comes from there a little
   soft, as sharp as the photo is and no sharper */
let spare = null;
function soften(c, x, y, w, h, paint) {
  const K = 2;
  if (!spare) { if (typeof document === 'undefined') return paint(c); spare = document.createElement('canvas'); }
  const k = spare.getContext && spare.getContext('2d'); if (!k) return paint(c);
  spare.width = w * K; spare.height = h * K; k.setTransform(K, 0, 0, K, -x * K, -y * K);
  paint(k);
  const r = .28, a = c.globalAlpha;                                            // laid down four times, a little apart: a blur that every browser knows
  [[-r, -r], [r, -r], [-r, r], [r, r]].forEach(([u, v], i) => { c.globalAlpha = a / (i + 1); c.drawImage(spare, x + u, y + v, w, h); });
  c.globalAlpha = a;
}

/* ---------------- the letters on ball and compass ---------------- strokes on a grid 4 wide and 6 high */
const bow = (x, y, a, b, from, to, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = (from + (to - from) * i / n) * RAD; return [x + a * Math.sin(t), y - b * Math.cos(t)]; });
const PEN = {
  0: [bow(2, 3, 1.75, 3, 0, 360, 24)], 1: [[[2, 0], [2, 6]]], 2: [[...bow(2, 1.7, 1.75, 1.7, -75, 110), [.2, 6], [3.9, 6]]],
  3: [[...bow(1.9, 1.5, 1.7, 1.5, -70, 180), ...bow(1.9, 4.45, 1.95, 1.55, 0, 250)]], 4: [[[1.9, 0], [.1, 4.2], [4, 4.2]], [[3, 2.9], [3, 6]]], 5: [[[3.6, 0], [.7, 0], [.4, 2.6], ...bow(1.9, 4.1, 2, 1.9, -30, 235)]],
  6: [[[3, 0], [.5, 3.3]], bow(2, 4.1, 1.95, 1.9, 0, 360, 24)], 7: [[[.1, 0], [3.9, 0], [1.4, 6]]], 8: [bow(2, 1.4, 1.6, 1.4, 0, 360, 20), bow(2, 4.4, 1.95, 1.6, 0, 360, 22)], 9: [bow(2, 1.9, 1.95, 1.9, 0, 360, 24), [[3.6, 2.7], [1.1, 6]]],
  N: [[[0, 6], [0, 0], [4, 6], [4, 0]]], E: [[[3.8, 0], [.2, 0], [.2, 6], [3.8, 6]], [[.2, 2.9], [3.2, 2.9]]], S: [[...bow(2, 1.55, 1.8, 1.55, 65, -180), ...bow(2, 4.55, 1.9, 1.45, 0, 250)]], W: [[[-.2, 0], [1, 6], [2, .4], [3, 6], [4.2, 0]]],
};
const NAME = h => ({ 0: 'N', 9: 'E', 18: 'S', 27: 'W' })[h] || String(h);
const WIDE = ch => ch === '1' ? .35 : 1;
/* where each stroke of a word goes, its middle at 0, 0, for letters w wide and h high with `gap` between them */
function strokes(s, w, h, gap) {
  const all = [...s].reduce((n, ch) => n + WIDE(ch) * w, 0) + gap * (s.length - 1); let at = -all / 2; const out = [];
  for (const ch of s) { const v = WIDE(ch) * w; for (const P of PEN[ch]) out.push(P.map(([x, y]) => [at + v / 2 + (x - 2) / 4 * w, (y / 6 - .5) * h])); at += v + gap; }
  return out;
}

/* ============================================================
   THE ATTITUDE BALL
   117 photo pixels in radius, behind a round window that shows its middle only, seen from 8.7
   degrees above and 4.8 from the right. That was fitted to 45 marks of the photo (within a pixel),
   where the jet flew at heading 236 with 5 degrees nose up and 7 left wing down, and to 46 of the
   large picture on guide page 372. A line on it is meant for 10 degrees and is 9 from the next.
   The dark wires and grey bars in front are the airplane and stay; the triangle rides on the roll ring.
   ============================================================ */
const BALL = { x: 673.1, y: 825.9, r: 117.2, far: 15.6, from: 8.7, side: -4.8 }, WIN = [665.2, 837.2, 88, 82.9], BOX = [574, 751, 182, 172];
const turn = (a, b, t) => { const s = Math.sin(t * RAD), k = Math.cos(t * RAD); return [a * k - b * s, a * s + b * k]; };
/* a place on the ball, in its own degrees of pitch and heading, in the photo; the third is how much it looks at you */
function sphere(pitch, bank, hdg) {
  const B = BALL;
  return (lat, lon) => {
    const f = lat * .9 * RAD, l = (lon - hdg) * RAD; let x = Math.cos(f) * Math.sin(l), y = Math.sin(f), z = Math.cos(f) * Math.cos(l);
    [y, z] = turn(y, z, pitch * .9); [x, y] = turn(x, y, bank); [z, x] = turn(z, x, B.side); [y, z] = turn(y, z, B.from);
    const k = B.r * (1 - 1 / B.far) / (1 - z / B.far); return [B.x + x * k, B.y - y * k, z];
  };
}
/* a stripe on it, `half` a width in degrees of the ball on either side of a line through places */
function stripe(k, P, pts, half, ink) {
  const L = [], R = [];
  pts.forEach(([a, b], i) => {
    const [a0, b0] = pts[Math.max(0, i - 1)], [a1, b1] = pts[Math.min(pts.length - 1, i + 1)], q = Math.max(.05, Math.cos(a * .9 * RAD)), da = (a1 - a0) * .9, db = (b1 - b0) * q, n = Math.hypot(da, db) || 1;
    const u = half * db / n / .9, v = -half * da / n / q, l = P(a + u, b + v), r = P(a - u, b - v); if (l[2] > .3 && r[2] > .3) { L.push(l); R.unshift(r); }
  });
  if (L.length > 1) area(k, ink, ...L, ...R);
}
const adi = g => inst({ ...g, x: 552, y: 748, w: 226, h: 210,
  data: S => own.adiOn(S) ? { on: 1, p: r1(S.air.pitch), b: r1(S.air.bank), hs: Math.round(Math.sin(own.hdgShown(S) * RAD) * 5e3) / 5e3, hc: Math.round(Math.cos(own.hdgShown(S) * RAD) * 5e3) / 5e3 } : { on: 0, p: 0, b: 0, hs: 0, hc: 1 },
  smooth: { p: 6, b: 6, hs: 6, hc: 6 },
  draw(c, d, A) {
    const hdg = Math.atan2(d.hs, d.hc) / RAD, P = sphere(d.p, d.b, hdg), win = k => { k.beginPath(); k.ellipse(...WIN, 0, 0, 7); };
    const seen = []; for (let l = -90; l <= 90; l += 3) { const q = P(0, hdg + l); if (q[2] > .05) seen.push(q); }
    c.save(); win(c); c.clip(); A.face('sky');
    /* the ground: all that is under the horizon */
    const n = P(1, hdg), s = P(-1, hdg), m = Math.hypot(s[0] - n[0], s[1] - n[1]) || 1, u = (s[0] - n[0]) / m * 420, v = (s[1] - n[1]) / m * 420;
    c.save(); if (seen.length > 1) { const a = seen[0], b = seen[seen.length - 1]; path(c, [...seen, [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]]); c.clip(); A.face('soil'); } c.restore();
    c.restore();
    soften(c, ...BOX, k => {
      k.save(); win(k); k.clip();
      const mid = Math.round(hdg / 10) * 10, UP = 'rgb(187,194,199)', LOW = 'rgb(163,164,159)', ink = a => a > 0 ? UP : LOW, across = a => { const Q = []; for (let l = -78; l <= 78; l += 4) Q.push([a, mid + l]); return Q; };
      for (let a = -80; a <= 80; a += 10) if (a) stripe(k, P, across(a), a > 0 ? .33 : .3, ink(a));
      for (let l = mid - 70; l <= mid + 70; l += 5) {
        const long = l % 10 === 0, named = l % 30 === 0;
        for (const up of [1, -1]) {
          stripe(k, P, [[up * 2, l], [up * (long ? 8 : 5), l]], .33, ink(up));
          if (long) for (const a of [15, 25, 35, 45, 55, 65, 75]) if (!(named && (a === 15 || a === 45))) stripe(k, P, [[up * a - 2.8, l], [up * a + 2.8, l]], .33, ink(up));
        }
        if (named) for (const a of [15, 45, -15, -45]) {
          const o = P(a, l); if (o[2] < .35) continue; const q = Math.cos(a * .9 * RAD), s = strokes(NAME(((l / 10) % 36 + 36) % 36), 2.7, 4.95, 1.35);
          k.strokeStyle = ink(a); k.lineCap = k.lineJoin = 'round'; k.lineWidth = 1.42 * (.45 + .55 * o[2]);
          for (const T of s) { path(k, T.map(([x, y]) => P(a - y / .9, l + x / q)), false); k.stroke(); }
        }
      }
      stripe(k, P, across(0), 1.18, 'rgb(208,212,211)');
      /* the light falls off at the rim */
      const w = k.createRadialGradient(0, 0, .93, 0, 0, 1); w.addColorStop(0, 'rgba(8,9,11,0)'); w.addColorStop(1, 'rgba(8,9,11,.42)');
      k.save(); k.translate(WIN[0], WIN[1]); k.scale(WIN[2], WIN[3]); k.fillStyle = w; k.fillRect(-1, -1, 2, 2); k.restore();
      k.restore();
      if (!d.on) {                                                             // without the inertial unit a striped flag lies across it: guide page 72
        k.save(); win(k); k.clip(); path(k, [[570, 788.6], [760, 788.6], [760, 802], [570, 802]]); k.clip();
        k.fillStyle = 'rgb(206,212,211)'; k.fillRect(570, 787, 190, 16); for (let x = 574.5; x < 770; x += 16.4) area(k, 'rgb(197,72,58)', [x, 802.5], [x + 14, 788], [x + 22, 788], [x + 8, 802.5]);
        k.fillStyle = 'rgba(10,12,14,.35)'; k.fillRect(570, 801, 190, 1.4); k.restore();
      }
      /* the airplane: wires, bars, the dot in the middle and the bar that comes down to it */
      k.lineCap = 'butt'; k.lineJoin = 'miter'; k.save(); win(k); k.clip();
      line(k, 'rgba(20,20,22,.92)', 1.05, [576, 857.4], [601, 853.2], [618, 850.8], [618, 846]); line(k, 'rgba(20,20,22,.92)', 1.05, [645.4, 847], [645.4, 853.6], [684, 853.4], [684, 846]); line(k, 'rgba(20,20,22,.92)', 1.05, [664.2, 853.5], [664.2, 847]);
      const f = k.createLinearGradient(0, 754, 0, 772); f.addColorStop(0, 'rgba(150,152,154,.2)'); f.addColorStop(.6, 'rgba(170,172,174,.55)'); f.addColorStop(1, 'rgb(178,181,184)'); area(k, f, [664.5, 754], [666.3, 754], [665.4, 842], [663.1, 842]);
      k.restore();
      area(k, 'rgb(172,175,175)', [616.2, 840.7], [646.4, 841.9], [646.4, 847.4], [616.2, 846.2]); area(k, 'rgb(152,155,158)', [682.4, 841.6], [714.8, 839.6], [714.8, 845], [682.4, 847]);
      k.fillStyle = 'rgb(180,184,186)'; k.beginPath(); k.arc(664.3, 844.2, 2.7, 0, 7); k.fill();
      /* the triangle on the roll ring, over its scale */
      k.save(); k.translate(664, 840); k.scale(1, .92); k.rotate((6.9 - d.b) * RAD); k.scale(1, 1 / .92); k.translate(-664, -840);
      area(k, 'rgb(176,178,176)', [664.6, 899.6], [679, 898], [675, 914.4], [674.8, 918.2], [673.2, 918.4], [672.4, 914.6]); k.restore();
    });
  },
  read: S => own.adiOn(S) ? own.adiSays(S) : 'no attitude yet' });

/* ============================================================
   ROUND IT, ONLY TO LOOK RIGHT
   ============================================================ */
/* turning in the plane of a dial that is a little less high than wide: k */
const about = (c, x, y, k, deg, paint) => { c.save(); c.translate(x, y); c.scale(1, k); c.rotate(deg * RAD); c.scale(1, 1 / k); c.translate(-x, -y); paint(); c.restore(); };
const N = [[0, 225.3], [10, 249.7], [20, 272.1], [30, 295.6], [40, 320.2], [50, 344.3], [60, 368.7], [70, 393], [80, 417.8], [90, 443.6], [100, 469.5], [110, 495.2]];
const TT = [[0, 251.8], [.5, 261.4], [1, 271.3], [1.5, 283], [2, 292.6], [3, 314.5], [4, 336.4], [5, 358.4], [6, 380.7], [7, 401.8], [8, 427.3], [8.5, 436.5], [9, 445.7], [9.5, 456.7], [10, 468]];
const VS = [[-6, 99.3], [-5, 110.1], [-4, 126.7], [-3, 152.5], [-2, 176.9], [-1.5, 194.9], [-1, 219.3], [-.5, 241.3], [0, 269.9], [.5, 298.4], [1, 320.7], [1.5, 344], [2, 361.5], [3, 385.5], [4, 410.4], [5, 427.9], [6, 435]];
const KT = [[0, 6.8], [50, 14.6], [100, 48.8], [150, 90.2], [200, 126.8], [250, 161.4], [300, 181.6], [350, 214.4], [400, 235.7], [450, 253.2], [500, 268.5], [600, 299.4], [700, 326.4], [800, 351.7]];
const FT = [[0, -.2], [100, 36.3], [200, 71.5], [300, 106.3], [400, 143.1], [500, 178.3], [600, 215.6], [700, 251.7], [800, 286.9], [900, 322.7], [1000, 359.8]];
const n1 = inst({ id: 'n1_ftop', name: 'N', deco: true, x: 1596, y: 768, w: 114, h: 122,
  data: S => ({ n: r1(own.n1(S)) }), smooth: { n: 6 },
  draw(c, d, A) {
    A.face('n');
    /* the two wheels under it: tens, that wait for the last of the ones, and ones */
    const wheel = (box, x, y, at, name, w, h) => { c.save(); c.beginPath(); c.rect(...box); c.clip(); for (let i = Math.floor(at) - 1; i <= Math.floor(at) + 2; i++) { const t = (i - at) * 38 * RAD; if (Math.abs(t) > 1.4) continue; const s = name(i), Y = y - 21 * Math.sin(t); c.globalAlpha = .45 + .55 * Math.cos(t); if (s) counter(c, s, [x - (s.length > 1 ? 4.2 : 0), Y], [x + 3.4, Y], w * (s.length > 1 ? .8 : 1), h * Math.cos(t), { ink: WHITE, thick: 1.7 }); if (box[0] > 1650) { c.fillStyle = WHITE; c.fillRect(1663.8, Y - .6, 6, 1.2); } } c.restore(); };
    const one = d.n % 10, ten = Math.floor(d.n / 10) + Math.max(0, one - 9);
    wheel([1632.2, 853, 17.6, 25.6], 1643.9, 865.6, ten, i => i < 0 ? '' : String(i), 6.6, 10);
    wheel([1650.8, 850.6, 20.8, 30.8], 1658.6, 865.8, one, i => String((i + 10) % 10), 6.6, 10);
    A.put('nN', { rot: angleOf(N, d.n) - 464.3 });
  } });
const tt7 = inst({ id: 'tt7_ftop', name: 'Tt7', deco: true, x: 1596, y: 898, w: 114, h: 92,
  data: S => ({ t: Math.round(own.tt7(S)) / 100 }), smooth: { t: 5 },
  draw(c, d, A) { A.face('tt7'); A.put('tN', { rot: angleOf(TT, d.t) - 403.9 }); } });
const vsi = inst({ id: 'vsi_ftop', name: 'VERTICAL SPEED', deco: true, x: 430, y: 862, w: 86, h: 86,
  data: S => ({ v: Math.round(S.air.vs / 20) / 50 || 0 }), smooth: { v: 5 },
  draw(c, d, A) { A.face('vsi'); A.put('vN', { rot: angleOf(VS, clamp(d.v, -6, 6)) - 269.9 }); } });
/* a white hand like a spear head, pointing up from its middle: `P` right of it, how far out and how far aside */
const spear = (c, x, y, k, deg, ...parts) => { c.lineJoin = 'round'; about(c, x, y, k, deg, () => parts.forEach(P => area(c, 'rgb(200,202,197)', ...P.map(([r, w]) => [x + w, y - r]), ...[...P].reverse().map(([r, w]) => [x - w, y - r])))); };
const asi = inst({ id: 'asi_ftop', name: 'AIRSPEED', deco: true, x: 236, y: 990, w: 162, h: 90,
  data: S => ({ a: angleOf(KT, clamp(S.air.ias, 0, 800)) }), smooth: { a: 5 },
  draw(c, d, A) { A.face('asi'); soften(c, 236, 990, 162, 90, k => spear(k, 316.5, 1069, .945, d.a, [[-9.5, 2.3], [35.5, 2.3], [37.5, 0]], [[45, 1.6], [49, 3.3], [59, 3], [66, 1.2], [73, .5]])); } });
const alt = inst({ id: 'alt_ftop', name: 'ALTIMETER', deco: true, x: 434, y: 990, w: 158, h: 90,
  data: S => { const f = Math.max(0, S.air.alt); return { h: Math.round(f % 1000 / 8) / 25, k: Math.floor(f / 1000) % 10, t: Math.floor(f / 10000), s: Math.round(Math.sin(f * .36 * RAD) * 500) / 500, c: Math.round(Math.cos(f * .36 * RAD) * 500) / 500 }; }, smooth: { s: 8, c: 8 },
  draw(c, d, A) {
    A.face('alt');
    const o = { ink: WHITE, thick: 2.05 };
    soften(c, 464, 1032, 70, 34, c => { if (d.t) counter(c, String(d.t), [474.6, 1045.8], [474.6, 1045.8], 9, 15, o);
    else { c.save(); c.beginPath(); c.rect(470, 1038, 10.4, 17.6); c.clip(); for (let i = -1; i < 4; i++) line(c, WHITE, 3, [467, 1048 + i * 7.6], [484, 1031 + i * 7.6]); c.restore(); }
    counter(c, String(d.k), [495, 1047.4], [495, 1047.4], 10.6, 15.6, o); 
    c.save(); c.beginPath(); c.rect(516.8, 1034.4, 12.6, 27.6); c.clip(); for (let i = Math.floor(d.h) - 1; i <= Math.floor(d.h) + 2; i++) counter(c, String((i + 5) % 5 * 2), [523, 1045.9 + (d.h - i) * 21.4], [523, 1045.9 + (d.h - i) * 21.4], 8.8, 15, { ink: WHITE, thick: 1.8 }); c.restore(); });      // the hundreds: only the even ones, the higher above
    let a = Math.atan2(d.s, d.c) / RAD; if (a < 0) a += 360; const v = angleOf(FT, a / .36);
    soften(c, 434, 990, 158, 90, k => spear(k, 509.8, 1064.2, .95, v, [[35.5, 1.4], [37, 2.6], [50, 2.9], [57, 1.5], [64, .4]]));
  } });
/* the standby horizon: a drum with a plain sheet of sky behind it, under a cover with a round top. A line for 10 degrees */
const sadi = inst({ id: 'sadi_ftop', name: 'STANDBY HORIZON', deco: true, x: 620, y: 988, w: 160, h: 92,
  data: S => { const on = own.sadiOn(S); return { p: on ? r1(clamp(S.air.pitch, -60, 60)) : 0, b: on ? r1(S.air.bank) : 0, f: own.sadiFlag(S) }; }, smooth: { p: 6, b: 6 },
  draw(c, d, A) {
    A.face('sadi');
    soften(c, 620, 988, 160, 92, k => {
      const X = 698.6, Y = 1060.6, U = 1.76;
      k.save(); k.beginPath(); k.ellipse(698.5, 1064, 65, 68, 0, 0, 7); k.clip(); k.translate(X, Y); k.rotate((-d.b - .9) * RAD);
      const sky = k.createLinearGradient(0, -65, 0, -36); sky.addColorStop(0, 'rgb(94,113,122)'); sky.addColorStop(1, 'rgb(101,119,127)'); k.fillStyle = sky; k.fillRect(-49, -90, 98, 91);
      k.beginPath(); k.rect(-49, -42.5, 98, 90); k.clip();
      const h = d.p * U, g = k.createLinearGradient(0, -42.5, 0, 6); [[0, 'rgb(136,148,152)'], [.3, 'rgb(121,136,143)'], [1, 'rgb(94,113,124)']].forEach(([p, i]) => g.addColorStop(p, i)); k.fillStyle = g; k.fillRect(-49, -42.5, 98, 90);
      k.fillStyle = 'rgb(37,37,37)'; k.fillRect(-49, h, 98, 200); k.fillStyle = WHITE;
      const at = a => h - a * U;
      for (const a of [10, 20, 30, 40, -10, -20, -30]) { const y = at(a); for (const [x, w] of [[-41, 7.6], [-13, 5.4], [11.6, 5.4], [39.4, 7.4]]) { k.fillRect(x - w, y - .6, 2 * w, 1.2); if (a > 0) k.fillRect(x - .6, y - 4, 1.2, 8); }
        k.strokeStyle = WHITE; k.lineWidth = 1.5; k.lineCap = k.lineJoin = 'round'; for (const T of strokes(String(Math.abs(a) / 10), 6, 9.6, 0)) { path(k, T.map(([x, z]) => [x - 25, z + y]), false); k.stroke(); } }
      k.fillRect(-49, h - 1.6, 98, 3.2); for (const x of [-23, 26]) { k.beginPath(); k.arc(x, h + 2.6, 2.6, 0, 7); k.fill(); }
      k.restore();
      k.strokeStyle = 'rgba(28,30,34,.8)'; k.lineWidth = .7; k.beginPath(); k.moveTo(687, 1060); k.lineTo(711, 1060); k.moveTo(685, 1063); k.quadraticCurveTo(698, 1089, 713, 1063); k.stroke();
      k.fillStyle = 'rgb(222,224,220)'; k.fillRect(665, 1058.4, 23, 4.4); k.fillRect(713, 1057.4, 22.6, 4.4); k.beginPath(); k.arc(699.4, 1060.2, 3.1, 0, 7); k.fill();
      if (d.f) {                                                               // the striped flag at the left: guide page 84
        const F = [[643, 1027.6], [657, 1027.7], [657.8, 1031.2], [652.6, 1042], [641.4, 1065.5], [629, 1090], [625, 1076], [632.5, 1056], [638, 1037.5]];
        k.save(); path(k, F); k.clip(); k.fillStyle = 'rgb(205,74,56)'; k.fillRect(620, 1024, 44, 60); k.fillStyle = 'rgb(33,33,33)'; for (const [a, b] of [[1033.4, 2.3], [1040.6, 3.4], [1049.4, 3.2], [1057.6, 2.2]]) { path(k, [[620, a + 1], [664, a - 1], [664, a - 1 + b], [620, a + 1 + b]]); k.fill(); } k.restore();
      }
    });
  } });
/* the HSI, its upper half: a card with the heading, a wide needle to the next point and a thin one that keeps to north (across, while the INS has nothing to say), four wheels, and red flags */
const hsi = inst({ id: 'hsi_ftop', name: 'HSI', deco: true, x: 1318, y: 950, w: 218, h: 130,
  data: S => { const h = own.hsiPicture(S), v = a => [Math.round(Math.sin(a * RAD) * 2e3) / 2e3, Math.round(Math.cos(a * RAD) * 2e3) / 2e3], [cs, cc] = v(h.card), [bs, bc] = v(h.brg - h.card), [ns, nc] = v(own.navOk(S) ? -h.card : 90); return { cs, cc, bs, bc, ns, nc, t: h.dist, f: h.flag }; }, smooth: { cs: 6, cc: 6, bs: 6, bc: 6, ns: 6, nc: 6 },
  draw(c, d, A) {
    const X = 1426.4, Y = 1058.6, card = Math.atan2(d.cs, d.cc) / RAD, brg = Math.atan2(d.bs, d.bc) / RAD, ink = 'rgb(205,206,198)';
    A.face('hsi');
    if (d.f) { area(c, 'rgb(222,76,52)', [1441.4, 1058.8], [1464.6, 1058], [1463.4, 1065.4], [1440.4, 1066.2]); area(c, 'rgb(214,70,52)', [1411.6, 1077], [1432.4, 1076.4], [1433.6, 1084], [1410, 1084]); }
    soften(c, 1318, 950, 218, 130, k => {
      counter(k, d.t, [1385, 1017.8], [1458.6, 1017.4], 8.6, 14.6, { ink: '#dcdcd4', thick: 2.2 });
      line(k, ink, 1.7, [1367.6, 1038.2], [1439, 1037.2]); k.fillStyle = ink; k.beginPath(); k.arc(1442.6, 1034, 1.9, 0, 7); k.fill();
      k.save(); k.translate(X, Y); k.scale(1, .985); k.lineCap = 'butt'; k.lineJoin = 'round';
      for (let a = 0; a < 360; a += 5) { const t = (a - card) * RAD, s = Math.sin(t), q = -Math.cos(t), n = a % 10 ? 86.4 : 80.8; if (q > .32) continue; line(k, ink, a % 10 ? 1.3 : 1.65, [s * n, q * n], [s * 96.6, q * 96.6]);
        if (a % 30 === 0) { k.save(); k.rotate(t); k.translate(0, -71.6); k.lineCap = 'round'; k.lineWidth = 1.9; k.strokeStyle = ink; for (const T of strokes(a ? String(a / 10) : 'N', 7.4, 11, 3)) { path(k, T, false); k.stroke(); } k.restore(); } }
      k.lineJoin = 'miter'; k.save(); k.rotate(Math.atan2(d.ns, d.nc));
      line(k, '#e2e2da', 2.6, [0, -7.5], [0, -84]); line(k, '#e2e2da', 2.6, [0, 7.5], [0, 84]); area(k, '#e2e2da', [-3.4, -72], [0, -86], [3.4, -72]); k.restore(); k.rotate(brg * RAD);
      line(k, '#d6d6ce', 1.5, [-8, 90], [-8, -66]); line(k, '#d6d6ce', 1.5, [8, 90], [8, -66]); path(k, [[-10.4, -66.6], [0, -81], [10.4, -66.6]]); k.lineWidth = 1.7; k.stroke();
      k.restore();
    });
  } });
/* the two BINGO drums, turned in the engine photo; here they stand at 28 */
const bingo = inst({ id: 'bingo_ftop', name: 'BINGO', deco: true, x: 1758, y: 930, w: 58, h: 34, data: S => ({ b: S.sw.bingoSel }), draw(c, d, A) { if (d.b === '28') return; A.face('d1'); A.face(d.b === '10' ? 'd0' : 'd2'); } });

const deco = { view: 'ftop', deco: true, art };
/* what is outside, over the coaming, past the bracket and through the glass of the HUD: what that looks out on (hud.js), from where this photo was taken. The outlines are those of the frame in the photo */
const PANES = [[[821,0], [821,99], [822,100], [828,100], [829,101], [832,100], [974,100], [976,102], [983,102], [984,101], [987,101], [988,102], [1039,102], [1040,101], [1063,102], [1064,101], [1067,101], [1069,98], [1069,72], [1072,65], [1072,48], [1080,36], [1080,34], [1083,31], [1085,25], [1091,20], [1091,16], [1093,11], [1098,8], [1102,8], [1103,9], [1109,9], [1110,8], [1119,8], [1120,9], [1150,9], [1151,10], [1175,10], [1176,9], [1197,10], [1199,12], [1199,15], [1202,17], [1202,49], [1203,50], [1203,71], [1204,72], [1204,95], [1205,96], [1205,99], [1208,101], [1239,102], [1245,98], [1253,96], [1256,94], [1259,94], [1268,91], [1284,91], [1285,90], [1284,0]], [[300,551], [297,550], [288,556], [286,559], [282,561], [278,565], [277,569], [278,570], [284,569], [286,566], [300,553]], [[457,447], [454,444], [441,444], [437,440], [434,440], [367,506], [366,508], [366,517], [369,521], [371,521], [375,525], [379,525], [392,512], [402,511], [413,501], [420,500], [429,503], [436,501], [440,498], [447,490], [449,484], [449,474], [447,470], [447,467], [451,463], [451,461], [449,459], [449,456], [457,449]], [[492,363], [489,362], [476,371], [462,386], [462,388], [463,389], [469,388], [472,384], [492,365]], [[1365,0], [1365,7], [1366,8], [1366,48], [1367,49], [1368,100], [1369,101], [1388,101], [1389,102], [1392,101], [1460,101], [1467,103], [1470,102], [1481,102], [1483,105], [1482,111], [1483,112], [1483,138], [1484,139], [1512,139], [1514,141], [1517,141], [1519,139], [1541,139], [1543,141], [1550,141], [1553,146], [1553,213], [1549,219], [1547,219], [1543,222], [1541,222], [1535,225], [1532,228], [1529,228], [1527,230], [1521,232], [1517,236], [1515,236], [1513,238], [1510,238], [1499,244], [1499,247], [1595,341], [1623,370], [1649,394], [1696,442], [1710,454], [1741,486], [1779,522], [1834,578], [1920,660], [1920,0]], [[786,0], [0,0], [0,941], [49,894], [50,892], [54,889], [54,887], [57,886], [63,878], [65,878], [157,787], [156,781], [183,753], [182,749], [165,731], [166,725], [173,718], [178,715], [181,715], [201,733], [204,733], [324,615], [324,612], [318,605], [320,598], [324,594], [328,595], [333,600], [338,601], [349,591], [350,585], [333,567], [329,564], [327,564], [292,598], [280,600], [276,602], [272,602], [268,604], [255,606], [254,607], [251,607], [242,610], [238,610], [233,612], [231,612], [224,605], [224,602], [230,591], [232,590], [239,582], [246,577], [257,565], [304,519], [338,516], [431,424], [431,422], [418,409], [418,407], [421,404], [423,404], [428,398], [431,397], [432,394], [436,390], [438,390], [444,384], [451,379], [454,375], [458,373], [459,371], [467,364], [467,362], [472,357], [475,352], [495,333], [499,331], [506,325], [511,325], [541,336], [550,344], [550,345], [536,358], [487,408], [487,414], [488,416], [506,434], [508,434], [516,426], [516,424], [508,415], [508,413], [512,410], [514,407], [519,407], [525,413], [530,412], [582,362], [600,343], [607,338], [613,338], [757,196], [760,201], [760,204], [765,218], [766,225], [768,229], [768,232], [770,236], [770,239], [772,243], [772,246], [774,250], [778,267], [784,283], [784,286], [786,289], [789,288], [789,262], [787,256], [785,238], [783,235], [780,235], [779,234], [779,231], [777,226], [778,223], [778,193], [777,192], [778,179], [779,178], [783,178], [785,175], [785,157], [786,156], [786,150], [788,148], [788,144], [786,142], [786,65], [788,63], [788,56], [787,55], [787,32], [786,31]], [[999,125], [1002,122], [1008,120], [1018,121], [1026,127], [1026,134], [1021,139], [1013,140.5], [1005,139], [1000,134]]];
const land = lookout({ id: 'outside_ftop', view: 'ftop', cam: [960, 540, 1833, 10.4], windows: PANES, box: [0, 0, 1920, 944],
  over: { data: () => ({}), draw(c) { c.save(); c.globalCompositeOperation = 'multiply'; path(c, PANES[0]); c.fillStyle = 'rgb(201,208,221)'; c.fill(); c.restore(); } } });

/* The gun sight's switch and the wingspan knob are worked in the photo `fight`. Here they stand as they do there: the photo has CCLT, and the knob's white mark at 15 */
const ENV = { 7: -92, 11: -62, 15: -28, 25: 50, 33: 112, 40: 178 };
const sight = inst({ ...deco, id: 'sight_ftop', name: 'CCLT / PRED', x: 950, y: 698, w: 56, h: 62, data: S => ({ pred: S.sw.fSight === 'pred' ? 1 : 0 }), draw(c, d, A) { if (d.pred) { const p = art.sprites.pred; A.put('pred', { dx: 976.8 - p[6], dy: 723.8 - p[7] }); } }, read: S => S.sw.fSight.toUpperCase() });
const env = inst({ ...deco, id: 'env_ftop', name: 'ENV', x: 858, y: 696, w: 60, h: 62, data: S => ({ v: S.sw.fEnv }),
  draw(c, d, A) { if (d.v === '15') return; A.face('env'); const a = ENV[d.v] * Math.PI / 180, u = Math.sin(a), v = -Math.cos(a); c.strokeStyle = '#e4e2da'; c.lineWidth = 1.9; c.beginPath(); c.moveTo(887.6 + u * 18, 727 + v * 18); c.lineTo(887.6 + u * 24.5, 727 + v * 24.5); c.stroke(); }, read: S => S.sw.fEnv + ' m' });

export const gauges = [
  land,
  aoaStrip({ id: 'aoaG', view: 'ftop', name: 'ANGLE OF ATTACK' }),
  adi({ id: 'adi', name: 'MAIN HORIZON' }),
  panneLts({ ...deco, id: 'panne_ftop' }), repeater({ ...deco, id: 'repeater_ftop', face: 'radio' }), rwr({ ...deco, id: 'rwr_ftop', face: 'rwr' }),
  engLts({ ...deco, id: 'engLts_ftop', face: 'pc' }), fuelFlow({ ...deco, id: 'ff_ftop', face: 'ff' }), fuelPanel({ ...deco, id: 'fuelQ_ftop', face: 'fuel' }),
  n1, tt7, vsi, asi, alt, sadi, hsi, bingo, sight, env,
];
