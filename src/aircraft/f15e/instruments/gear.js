/* ============================================================
   F-15E STRIKE EAGLE · INSTRUMENTS · GEAR AND ARMAMENT
   The four gear and flap lights and the lamp in the handle. Round the edge of the picture,
   only to look right: airspeed, the standby horizon, angle of attack and climb, a corner of
   the left display, and the switches of the panel below, worked in the view `fuel`.

   The panel is seen from the left, so a round dial is a slanted oval. `c` is where a needle
   turns and `E` what makes the oval of a circle, both fitted to the printed marks; `marks`
   are their outer ends in photo pixels, measured one by one.
   ============================================================ */
import { art } from './gear.art.js';
import { mpd } from './glass.js';
import * as own from '../systems.js';

const view = 'gear', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const path = (c, P, close = 1) => { P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
const inst = o => ({ view, kind: 'inst', art, ...o }), deco = o => inst({ deco: true, ...o });

/* ---------------- lights ----------------
   The photo has them lit: a light that is out is a patch of dark glass. The raised handle stands in front of LEFT
   and of a corner of NOSE: `RAISED` is its outline, and nothing is drawn there. */
const RAISED = [[1148, 622], [1157, 621], [1175, 625], [1200, 631], [1212, 636], [1222, 643], [1232, 652], [1234.5, 662], [1234, 676], [1232, 690], [1226, 712], [1217, 738], [1199, 768], [1178, 781], [1140, 774], [1112, 762], [1105, 734], [1108, 700], [1120, 661], [1138, 629]];
const SAY = [['gearN', 'NOSE'], ['gearL', 'LEFT'], ['gearR', 'RIGHT'], ['flapMove', 'FLAP amber'], ['flapDown', 'FLAP green'], ['gearRed', 'red light in the handle']];
const gearLts = inst({ id: 'gearLts', name: 'GEAR AND FLAP LIGHTS', x: 1010, y: 570, w: 296, h: 388,
  data: S => ({ on: SAY.map(([k]) => S.caution[k] ? 1 : 0).join(''), up: S.sw.gearHandle === 'up' ? 1 : 0 }),
  draw(c, d, A) {
    const [n, l, r, move, down, red] = [...d.on].map(Number);
    c.save();
    if (d.up) { c.beginPath(); c.rect(1010, 570, 296, 388); path(c, RAISED); c.clip('evenodd'); }
    if (!n) A.face('nose');
    if (!l) A.face('left');
    if (!r) A.face('right');
    if (!down) A.face('flapG');
    if (move) { A.put('flapA'); }
    c.restore();
    if (!red) return;
    const [x, y] = d.up ? [1168, 701] : [1139, 831], g = c.createRadialGradient(x, y, 40, x, y, 124);      // what it throws on the panel round it
    g.addColorStop(0, 'rgba(255,24,14,.3)'); g.addColorStop(.4, 'rgba(255,20,12,.15)'); g.addColorStop(.7, 'rgba(255,20,12,.045)'); g.addColorStop(1, 'rgba(255,20,12,0)');
    c.fillStyle = g; c.fillRect(1010, 570, 296, 388);
    A.put(d.up ? 'litUp' : 'litDn', { alpha: .96 });
  },
  read: S => SAY.filter(([k]) => S.caution[k]).map(([, w]) => w).join(', ') || 'all dark' });

/* ---------------- needles on slanted ovals ---------------- */
const at6 = (x0, y0, k, list) => list.map(([v, x, y]) => [v, x0 + x / k, y0 + y / k]);
const ASI = { c: [1536, 294.15], E: [70.02, 6.96, 6.96, 91.19], tip: [1503.8, 353.4], marks: at6(1445, 185, 6, [[50, 627, 148], [60, 735, 212], [68, 820, 307], [76, 885, 410], [84, 930, 522], [92, 960, 645], [100, 968, 745], [110, 962, 848], [120, 932, 950], [130, 897, 1040], [140, 832, 1112], [150, 767, 1178], [160, 687, 1197], [170, 597, 1195], [180, 510, 1187], [190, 412, 1135],
  [200, 332, 1067], [250, 232, 948], [300, 165, 797], [350, 125, 652], [400, 122, 505], [450, 135, 422], [500, 165, 350], [550, 192, 285], [600, 232, 232], [650, 280, 185], [700, 330, 142], [750, 390, 110], [800, 458, 100], [850, 523, 108]]) };
const AOA = { c: [1509.22, 516.47], E: [67.58, 9.31, 9.31, 85.95], tip: [1450.4, 532], marks: at6(1430, 415, 6, [[0, 67, 533], [1, 75, 598], [2, 90, 662], [3, 110, 725], [4, 135, 788], [5, 170, 850], [6, 205, 903], [7, 240, 955], [8, 285, 1000], [9, 337, 1035], [10, 390, 1070], [11, 440, 1095], [12, 492, 1115], [13, 545, 1123], [14, 598, 1128], [15, 650, 1118], [16, 700, 1100], [17, 742, 1072], [18, 785, 1038], [19, 820, 1000], [20, 838, 942], [30, 782, 378], [40, 332, 82], [45, 130, 240]]) };
const VVI = { c: [1712.21, 598.51], E: [74.08, 9.5, 9.5, 87.98], tip: [1645, 581.6], marks: [...at6(1625, 490, 6, [[-6000, 955, 910], [-5500, 942, 968], [-5000, 920, 1015], [-4500, 877, 1075], [-4000, 825, 1118], [-3500, 755, 1152], [-3000, 680, 1172], [-2500, 578, 1175], [-2000, 475, 1148], [-1500, 342, 1073], [-1000, 238, 972], [-900, 212, 933], [-800, 187, 895], [-700, 162, 858], [-600, 142, 815]]),
  ...at6(1628, 500, 10, [[-500, 168, 1195], [-400, 133, 1088], [-300, 107, 978], [-200, 98, 878], [-100, 93, 770], [0, 102, 668], [100, 120, 573], [200, 152, 483], [300, 195, 397], [400, 245, 318], [500, 305, 250]]),
  ...at6(1625, 490, 6, [[600, 235, 185], [700, 265, 160], [800, 293, 143], [900, 325, 130], [1000, 362, 120], [1500, 488, 112], [3000, 800, 320], [3500, 850, 395], [4000, 897, 472], [4500, 922, 545], [5000, 953, 625], [5500, 962, 680], [6000, 970, 738]])] };
const flat = (g, [x, y]) => { const [a, b, d, e] = g.E, n = a * e - b * d, X = x - g.c[0], Y = y - g.c[1]; return Math.atan2((e * X - b * Y) / n, -(a * Y - d * X) / n) / RAD; };
for (const g of [ASI, AOA, VVI]) { let last = null; g.scale = g.marks.map(([v, x, y]) => { let a = flat(g, [x, y]); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; }); g.home = flat(g, g.tip); }
const angle = ({ scale: s }, v) => {
  if (v <= s[0][0]) return s[0][1];
  for (let i = 1; i < s.length; i++) if (v <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]);
  return s[s.length - 1][1];
};
/* the cut-outs turned to `a` on the round dial, from where they were in the photo */
function turn(c, A, g, a, ...names) {
  const [m, b, d, e] = g.E, n = m * e - b * d;
  c.save(); c.translate(...g.c); c.transform(m, d, b, e, 0, 0); c.rotate((a - g.home) * RAD); c.transform(e / n, -d / n, -b / n, m / n, 0, 0); c.translate(-g.c[0], -g.c[1]);
  names.forEach(k => A.put(k)); c.restore();
}
const dial = (id, name, g, box, face, put, value, over) => deco({ id, name, ...box, data: S => ({ a: r1(angle(g, value(S))) }), smooth: { a: 5 },
  draw(c, d, A) { c.save(); if (over) { c.beginPath(); c.rect(box.x, box.y, box.w, box.h); path(c, over); c.clip('evenodd'); } A.face(face); turn(c, A, g, d.a, ...put); c.restore(); } });
const asi = dial('asi_gear', 'STANDBY AIRSPEED', ASI, { x: 1456, y: 194, w: 158, h: 200 }, 'asi', ['asiN'], S => S.air.ias);
const aoaG = dial('aoaG_gear', 'ANGLE OF ATTACK', AOA, { x: 1434, y: 424, w: 150, h: 186 }, 'aoa', ['aoaN'], S => clamp(own.aoa(S), 0, 45));
/* the caging knob stands in front of its upper edge */
const KNOB = [[1700, 484], [1712, 460], [1790, 460], [1790, 522], [1752, 527], [1744, 533.5], [1733, 537], [1720, 534], [1711, 527], [1706.5, 514], [1706.5, 500]];
const vvi = dial('vvi_gear', 'VERTICAL SPEED', VVI, { x: 1632, y: 505, w: 158, h: 186 }, 'vvi', ['vviT', 'vviN'], S => clamp(S.air.vs, -6000, 6000), KNOB);

/* ============================================================
   THE STANDBY HORIZON
   A drum behind a round window. It rolls 2.06 degrees for each degree of pitch, and all of it
   turns with the bank; its lines were fitted to those in the photo (8.6 degrees nose down) within
   a pixel or so, and what stands further up and down was read off the pictures of guide pages 48 and 177.
   `x` and `y` go across the window and down it, `deep` is how the photo shows depth.
   Caged, the little aeroplane is wound up a bit and the flag is out, as on page 177.
   ============================================================ */
const W = { c: [1718.9, 367.3], x: [62.33, 18.96], y: [-12.26, 70.66], drum: [1720, 370.1], deep: [47.1, -17.3], roll: 2.06, tall: 1.115, wide: 1 };
const EDGE = 39.5;
/* the window, its edge followed in the photo */
const HOLE = [[233, 345], [262, 272], [302, 230], [368, 191], [430, 168], [512, 153], [603, 161], [704, 206], [785, 271], [855, 352], [905, 437], [944, 560], [950, 662], [928, 764], [874, 880], [800, 968], [650, 1022], [470, 1004], [350, 900], [288, 812], [236, 742], [224, 620], [226, 480]].map(([x, y]) => [1625 + x / 6, 270 + y / 6]);
/* the letters on it, on a grid 4 wide and 6 high */
const arc = (x, y, a, b, from, to) => Array.from({ length: 13 }, (_, i) => { const t = (from + (to - from) * i / 12) * RAD; return [x + a * Math.sin(t), y - b * Math.cos(t)]; });
const LETTERS = { C: [arc(2.2, 3, 2.1, 3, 60, -240)], L: [[[0, 0], [0, 6], [3.6, 6]]], I: [[[2, 0], [2, 6]]], M: [[[0, 6], [0, 0], [2, 3.6], [4, 0], [4, 6]]], V: [[[0, 0], [2, 6], [4, 0]]], E: [[[3.8, 0], [.2, 0], [.2, 6], [3.8, 6]], [[.2, 3], [3.2, 3]]],
  B: [[[2, 0], [0, 0], [0, 6], [2, 6]], [[0, 2.9], [2, 2.9]], arc(2, 1.45, 1.6, 1.45, 0, 180), arc(2, 4.45, 2, 1.55, 0, 180)], D: [[[1.4, 0], [0, 0], [0, 6], [1.4, 6]], arc(1.4, 3, 2.6, 3, 0, 180)],
  0: [arc(2, 3, 2, 3, 0, 360)], 3: [[...arc(1.9, 1.45, 1.7, 1.45, -65, 180), ...arc(1.9, 4.45, 2.1, 1.55, 0, 250)]], 6: [arc(2, 4.2, 2, 1.8, 0, 360), [[.1, 3.8], [2.8, 0]]] };
const sai = deco({ id: 'sai_gear', name: 'STANDBY ATTITUDE INDICATOR', x: 1624, y: 282, w: 184, h: 176,
  data: S => own.saiOn(S) ? { on: 1, pitch: r1(clamp(S.air.pitch, -80, 80)), bank: r1(S.air.bank), up: 0 } : { on: 0, pitch: 0, bank: 0, up: S.sw.stbyAdi === 'caged' ? .19 : 0 },
  smooth: { pitch: 6, bank: 6, up: 6 },
  draw(c, d, A) {
    const cs = Math.cos(-d.bank * RAD), sn = Math.sin(-d.bank * RAD);
    const put = (o, u, v, z = 0) => { const X = u * cs - v * sn, Y = u * sn + v * cs; return [o[0] + X * W.x[0] + Y * W.y[0] + z * W.deep[0], o[1] + X * W.x[1] + Y * W.y[1] + z * W.deep[1]]; };
    const roll = th => (th - d.pitch) * W.roll, seen = th => Math.abs(roll(th)) < EDGE + 9;
    const P = (u, th) => { const f = clamp(roll(th), -89, 89) * RAD; return put(W.drum, u, -Math.sin(f) * W.tall, 1 - Math.cos(f)); };
    const glass = (u, v) => [W.c[0] + u * W.x[0] + v * W.y[0], W.c[1] + u * W.x[1] + v * W.y[1]];
    const line = (...L) => { c.beginPath(); path(c, L, 0); c.stroke(); };
    c.save();
    c.beginPath(); HOLE.forEach((p, i) => { const q = HOLE[(i + 1) % HOLE.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) { const o = HOLE[HOLE.length - 1]; c.moveTo((o[0] + p[0]) / 2, (o[1] + p[1]) / 2); } c.quadraticCurveTo(...p, ...m); }); c.closePath();
    c.strokeStyle = 'rgb(20,22,25)'; c.lineWidth = 5; c.stroke(); c.clip();
    c.fillStyle = 'rgb(24,26,30)'; c.fillRect(1624, 282, 184, 176);
    c.save(); c.beginPath(); path(c, [[-W.wide, -2], [W.wide, -2], [W.wide, 2], [-W.wide, 2]].map(p => put(W.drum, ...p))); c.clip();          // beside the drum it is dark
    /* above and below the part of the drum that shows, `EDGE` degrees each way, there are plates, a grey and a black one */
    const rim = (u, f) => put(W.drum, u, -Math.sin(f * RAD) * W.tall, 1 - Math.cos(f * RAD)), far = put([0, 0], 0, 3), on = ([x, y], k = 1) => [x + k * far[0], y + k * far[1]];
    const below = (p, q) => { c.beginPath(); path(c, [p, q, on(q), on(p)]); c.fill(); };
    let g = c.createLinearGradient(1700, 296, 1716, 380); g.addColorStop(0, 'rgb(142,150,153)'); g.addColorStop(1, 'rgb(153,161,167)');
    c.fillStyle = 'rgb(139,147,149)'; c.fillRect(1624, 282, 184, 176);
    c.fillStyle = g; below(rim(-1.2, EDGE), rim(1.2, EDGE));
    g = c.createLinearGradient(1728, 330, 1712, 436); g.addColorStop(0, 'rgb(41,48,54)'); g.addColorStop(.38, 'rgb(37,42,47)'); g.addColorStop(.62, 'rgb(26,29,34)'); g.addColorStop(1, 'rgb(27,30,35)');
    c.fillStyle = g; if (roll(0) > -EDGE) below(rim(-1.2, Math.min(EDGE, roll(0))), rim(1.2, Math.min(EDGE, roll(0))));
    c.fillStyle = 'rgb(27,30,35)'; below(rim(-1.2, -EDGE), rim(1.2, -EDGE));
    c.beginPath(); path(c, [rim(-1.2, EDGE), rim(1.2, EDGE), rim(1.2, -EDGE), rim(-1.2, -EDGE)]); c.clip();
    const word = (s, u, th, w, h, up) => { for (const run of LETTERS[s]) line(...run.map(([x, y]) => P(u + (x / 4 - .5) * w, th + (.5 - y / 6) * h))); };
    c.lineCap = 'butt'; c.lineJoin = 'round';
    for (let th = -90; th <= 90; th += 5) {
      if (!th || !seen(th)) continue;
      const k = Math.abs(th), thin = Math.max(.35, Math.cos(roll(th) * RAD)), ink = th > 0 ? 'rgb(52,59,66)' : 'rgb(128,132,136)';
      c.strokeStyle = ink; c.lineWidth = 2.1 * thin;
      const half = k % 10 || k % 30 === 0 ? .138 : .726; line(P(-half, th), P(half, th));
      if (k % 30 === 0) { for (const m of [-1, 1]) line(P(m * .51, th), P(m * .77, th)); c.lineWidth = 1.9 * thin; word(String(k / 10), -.27, th, .145, 7.3); word('0', .26, th, .145, 7.3); }
      if (k === 15) { c.lineWidth = 1.35 * thin; (th > 0 ? [['C', -.355], ['L', -.265], ['I', -.205], ['M', .22], ['B', .33]] : [['D', -.315], ['I', -.235], ['V', .235], ['E', .33]]).forEach(([s, u]) => word(s, u, th, .072, 3.9)); }
    }
    if (seen(0)) { c.fillStyle = 'rgb(212,215,220)'; for (const u of [-.93, -.56, -.187, .187, .56, .93]) { c.beginPath(); path(c, [P(u - .1, 0), P(u + .1, 0), P(u + .1, -1.85), P(u - .1, -1.85)]); c.fill(); } }
    c.restore();
    /* the pointer of the bank turns with the drum */
    c.fillStyle = 'rgb(214,215,217)'; c.beginPath(); path(c, [put([W.c[0] + 2, W.c[1]], -.083, .765), put([W.c[0] + 2, W.c[1]], .083, .765), put([W.c[0] + 2, W.c[1]], .006, .94)]); c.fill();
    /* the little aeroplane and the wires that hold it */
    c.strokeStyle = 'rgb(23,27,31)'; c.lineCap = 'round'; c.lineWidth = .95;
    const w = (...L) => line(...L.map(([u, v]) => glass(u, v - d.up)));
    w(...Array.from({ length: 17 }, (_, i) => { const t = Math.PI * i / 16; return [-.015 - .315 * Math.cos(t), .025 + .255 * Math.sin(t)]; })); w([-.33, .02], [.3, .03]); c.lineWidth = 2; w([-.17, .015], [.14, .02]); c.lineWidth = .95; w([.72, .06], [.735, .12], [.765, .17], [.81, .21], [.86, .235], [.92, .248], [1.02, .25]);
    const lift = [-d.up * W.y[0], -d.up * W.y[1]]; for (const k of ['barL', 'barR', 'dot']) A.put(k, { dx: lift[0], dy: lift[1] });
    c.restore();
    A.put('marks');
    if (d.on) return;
    const F = [[-.71, -.62], [-1.02, -.62], [-1.18, -.375], [-1.29, -.035], [-1.375, .28], [-1.27, .59], [-1.235, .28], [-1.155, -.035], [-.985, -.335]].map(p => glass(...p));
    g = c.createLinearGradient(1668, 308, 1636, 400); g.addColorStop(0, 'rgb(206,34,20)'); g.addColorStop(.55, 'rgb(186,28,16)'); g.addColorStop(1, 'rgb(150,22,14)');
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 2; c.shadowOffsetX = 1; c.shadowOffsetY = 1; c.fillStyle = g; c.beginPath(); path(c, F); c.fill(); c.restore();
  },
  read: S => own.saiOn(S) ? 'on' : 'OFF flag' });

/* ---------------- the panel below ----------------
   In the photo the ramps are at AUTO and the CAS switches ON. `EMERG` and `OFF` are laid over it; RESET lasts less than a second and is not worked here. */
const LOW = [['rampL', 'emerg'], ['rampR', 'emerg'], ['casYaw', 'off'], ['casRoll', 'off'], ['casPitch', 'off']];
const low = deco({ id: 'low_gear', name: 'MISC AND CAS SWITCHES', x: 598, y: 732, w: 446, h: 348,
  data: S => ({ off: LOW.map(([k, v]) => S.sw[k] === v ? 1 : 0).join('') }),
  draw(c, d, A) { LOW.forEach(([k], i) => { if (d.off[i] === '1') A.face(k); }); } });

export const gauges = [gearLts, asi, sai, aoaG, vvi, low, mpd({ id: 'mpdL_gear', view, deco: true, D: 'L' })];
