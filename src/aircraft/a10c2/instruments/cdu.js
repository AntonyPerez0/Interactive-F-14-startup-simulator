/* ============================================================
   A-10C II · INSTRUMENTS · CDU & AAP
   The screen of the CDU, the last rows of the caution panel, PITOT HEAT as it stands, and two dials: the
   liquid oxygen, half in the sun, and the cabin altitude, all but dark.

   Both dials are seen at a slant: `E` is what makes a round one, a unit across, into the
   one in the photo, fitted to its printed marks. A needle is turned on the round dial and
   seen through E. It stands a little in front of the face, so the marks are taken as they
   are seen from where the needle turns: `marks` are their outer ends in the photo.
   ============================================================ */
import { art } from './cdu.art.js';
import { cautionPanel, cdu } from './glass.js';
import * as own from '../systems.js';

const DEG = 180 / Math.PI;
const inv = ([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; };
/* a point of the photo, seen from the pivot: degrees clockwise from the top of the round dial */
const flat = (g, x, y) => { const [a, b, c, d] = inv(g.E), u = x - g.c[0], v = y - g.c[1]; return Math.atan2(a * u + b * v, -(c * u + d * v)) * DEG; };
const dial = g => {
  let last = null;
  const scale = g.marks.map(([v, x, y]) => { let a = flat(g, x, y); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; });
  const angle = v => {
    v = Math.max(scale[0][0], Math.min(scale[scale.length - 1][0], v));
    const i = Math.max(1, scale.findIndex(s => s[0] >= v)), [p, a] = scale[i - 1], [q, b] = scale[i];
    return a + (b - a) * (v - p) / (q - p);
  };
  const [a, b, c, d] = g.E, [e, f, h, i] = inv(g.E), home = flat({ ...g, c: g.at }, ...g.tip);
  const put = (ctx, A, name, to) => {
    const [x, y] = g.c, [X, Y] = g.at;
    ctx.save(); ctx.translate(x, y); ctx.transform(a, c, b, d, 0, 0); ctx.rotate((to - home) / DEG); ctx.transform(e, h, f, i, 0, 0); ctx.translate(-X, -Y);
    A.put(name); ctx.restore();
  };
  return { id: g.id, view: 'cdu', kind: 'inst', name: g.name, deco: true, x: g.x, y: g.y, w: g.w, h: g.h, art,
    data: S => ({ a: Math.round(angle(g.value(S)) * 10) / 10 }), smooth: { a: 5 },
    draw(ctx, now, A) { A.face(g.face); g.draw(ctx, A, name => put(ctx, A, name, now.a)); },
    read: g.read };
};

/* The caution panel lies in the sun here and its glass is bright. A lamp that is lit is dark glass with green words,
   so the whole of its glass goes dark first; the words, and the patch under them, are drawn as everywhere else. */
const GLASS = {
  mode4: [[392.6, 18.2], [466.4, -14.9], [477.1, 4.4], [405, 37.6]],
  eacC: [[409.2, 52.7], [484.3, 19], [494.9, 38.3], [421.5, 72]],
  stall: [[427.5, 86.2], [501.0, 52.9], [512.4, 72.6], [439.5, 106.2]],
  apuGenC: [[444.5, 121.8], [519.7, 87.1], [531.6, 107.4], [456.2, 141.2]],
  fpL: [[498.5, 12], [571, -19], [581, 0], [507, 32]],
  convL: [[515, 45.5], [588, 13], [598.5, 33], [525, 67]],
  genL: [[532, 81], [606, 47.5], [616, 67], [541, 100]],
  convR: [[603, 6.5], [676, -25], [687, -5.5], [612.5, 27]],
  genR: [[620, 41], [693, 8.5], [704.5, 28], [630, 61]],
  instInv: [[706.5, 4], [780, -27], [791, -8], [717, 23.5]],
};
const panel = cautionPanel({ id: 'cautions_cdu', view: 'cdu', name: 'CAUTION PANEL', deco: true, cells: [[0, 9, 452.3, 45.6], [0, 11, 487.8, 114.5], [2, 11, 662, 34.8], [2, 10, 645, 1]] });
const cautions = { ...panel, draw(c, d, A) {
  const lit = d.on.split(',').filter(k => GLASS[k]).map(k => GLASS[k]);
  if (!lit.length) return;
  c.save(); c.beginPath();
  for (const q of lit) q.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)), c.closePath();
  c.fillStyle = 'rgb(25,35,20)'; c.fill();
  c.strokeStyle = 'rgba(25,35,20,.45)'; c.lineJoin = 'round';                    // the bright rim of the glass is soft
  for (const w of [2.8, 1.6]) { c.lineWidth = w; c.stroke(); }
  c.beginPath();                                                                 // the words, and nothing of their dark patch beside the glass
  for (const q of lit) { const X = (q[0][0] + q[2][0]) / 2, Y = (q[0][1] + q[2][1]) / 2; q.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X + (x - X) * 1.02, Y + (y - Y) * 1.02 + (i < 2 ? -1 : 1) * .9)); c.closePath(); }
  c.clip(); panel.draw(c, d, A); c.restore();
} };

/* where the shadow of the canopy rail lies on the oxygen dial, and how soft its edge is */
const SHADE = [[1192, 150], [1199, 174], [1212, 181], [1224, 191], [1233, 202], [1242, 213], [1250, 228], [1258, 246], [1268, 268], [1290, 300], [1320, 300], [1320, 150]];
const SOFT = Array.from({ length: 14 }, (_, i) => [-4.5 + i * .7, i < 13 ? 1 / (14 - i) * .9 : 1]);

export const gauges = [
  /* the lettering fitted once more, to every letter of the page in the photo, and the glass between them */
  cdu({ id: 'cdu', view: 'cdu', name: 'CONTROL DISPLAY UNIT (CDU)', corners: [[526.9, 242.1], [815.8, 108.9], [609.7, 406.1], [904.8, 270.5]], glass: ['rgb(57,65,68)', 'rgb(62,70,73)'], near: S => own.jtacOn(S) ? 365 : 0 }),
  cautions,
  dial({ id: 'lox_cdu', name: 'LIQUID OXYGEN', x: 1112, y: 158, w: 176, h: 164, face: 'lox',
    c: [1199.9, 238.4], at: [1201, 239], tip: [1203.7, 313.8], E: [81.24, -3.93, -3.93, 77.11], value: own.lox,
    marks: [[0, 1130, 285.6], [1, 1120.6, 239.8], [2, 1142.5, 195.4], [3, 1186, 168.5], [4, 1235.6, 169.4], [5, 1272.3, 197.9]],
    draw(c, A, put) {
      put('loxLit');
      for (const [by, alpha] of SOFT) {                        // into the shade a little at a time
        c.save(); c.beginPath(); SHADE.forEach(([x, y], i) => i ? c.lineTo(x + by * .82, y - by * .57) : c.moveTo(x + by * .82, y - by * .57)); c.clip();
        c.globalAlpha *= alpha; put('loxShade'); c.restore();
      }
    },
    read: S => own.inst(S) ? own.lox(S).toFixed(1) + ' liters' : 'no power' }),
  dial({ id: 'cabin_cdu', name: 'CABIN ALTITUDE', x: 1476, y: 450, w: 204, h: 194, face: 'cabin',
    c: [1573.7, 546.8], at: [1573.7, 546.8], tip: [1592.7, 631], E: [100.42, -.12, -.12, 91.08], value: S => own.cabinAlt(S) / 1000,
    marks: [[0, 1627.4, 626.9], [5, 1577.1, 640], [10, 1528.9, 627.4], [15, 1492.9, 596.4], [20, 1477.1, 553.1], [25, 1487.1, 507.9]],
    draw(c, A, put) { put('cabin'); },
    read: S => (Math.round(own.cabinAlt(S) / 100) * 100).toLocaleString('en-US') + ' ft' }),
  /* the PITOT HEAT switch is worked in the oxygen view; here it only stands as it stands there. The photo has it at ON */
  { id: 'pitot_cdu', view: 'cdu', kind: 'inst', name: 'PITOT HEAT switch', deco: true, x: 1274, y: 472, w: 138, h: 186, art,
    data: S => ({ off: S.sw.pitotHeat === 'on' ? 0 : 1 }),
    draw(c, d, A) { if (d.off) A.face('pitot'); },
    read: S => S.sw.pitotHeat === 'on' ? 'ON' : 'OFF' },
];
