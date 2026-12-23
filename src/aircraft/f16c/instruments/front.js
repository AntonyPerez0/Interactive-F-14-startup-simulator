/* ============================================================
   F-16C · INSTRUMENTS · THE FRONT
   The two displays and the data entry display under the glass they are
   photographed in, the head-up display over the scenery, the standby
   horizon, the fuel flow counter, and what can be seen of the dials
   round the edge. Every scale was measured off the printed marks.
   ============================================================ */
import { art } from './front.art.js';
import { mfd, ded } from './glass.js';
import { avionics } from '../systems.js';
import { angleOf } from '../../kit/dials.js';
import { text, line, beam } from '../../../core/glyphs.js';

const RAD = Math.PI / 180;
const E = S => S.eng.E;
const r1 = v => Math.round(v * 10) / 10;
const poly = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ---------------- the displays ----------------
   The page is drawn on the photographed glass, with what the glass mirrors left in
   it, so the plain backing that glass.js lays down first is passed over. */
function onGlass(g, face, dim) {
  return { ...g, art,
    draw(c, d, A) {
      A.face(face);
      const on = d.on || d.s !== undefined && d.s !== null;
      if (!on) { c.fillStyle = dim.colour; poly(c, dim.glass); c.fill(); return; }
      const fill = c.fillRect;
      c.fillRect = () => { c.fillRect = fill; };
      try { g.draw(c, d, A); } finally { c.fillRect = fill; }
    } };
}
const rounded = ([a, b, c, d], r) => {              // the four corners of the glass, cut across in three
  const out = [], P = [a, b, c, d];
  P.forEach((p, i) => {
    const q = P[(i + 3) % 4], n = P[(i + 1) % 4], to = (m, k) => { const l = Math.hypot(m[0] - p[0], m[1] - p[1]); return [p[0] + (m[0] - p[0]) * r * k / l, p[1] + (m[1] - p[1]) * r * k / l]; };
    const s = to(q, 1), t = to(n, 1);
    for (let j = 0; j <= 6; j++) { const u = j / 6, v = 1 - u; out.push([v * v * s[0] + 2 * u * v * p[0] + u * u * t[0], v * v * s[1] + 2 * u * v * p[1] + u * u * t[1]]); }
  });
  return out;
};
const mfdL = onGlass(mfd({ id: 'mfdL', view: 'front', name: 'LEFT MFD', side: 'l', corners: [[230.6, 659.6], [585.4, 659.6], [237.4, 992]] }), 'mfdL',
  { colour: 'rgba(9,8,5,.64)', glass: rounded([[232, 657.5], [574.5, 657.5], [580.5, 1001.5], [237.5, 1001.5]], 34) });
const mfdR = onGlass(mfd({ id: 'mfdR', view: 'front', name: 'RIGHT MFD', side: 'r', corners: [[1361, 661.5], [1717.6, 661.5], [1355.5, 995]] }), 'mfdR',
  { colour: 'rgba(9,8,5,.64)', glass: rounded([[1365.5, 659], [1710, 659], [1705.5, 1003], [1360.5, 1003]], 34) });
const upfront = onGlass(ded({ id: 'ded', view: 'front', name: 'DATA ENTRY DISPLAY', corners: [[1399, 265], [1762, 265], [1397.5, 384.7]] }), 'ded',
  { colour: 'rgba(9,10,9,.5)', glass: [[1398, 266], [1754, 266], [1751.5, 386], [1395.5, 386]] });

/* ---------------- the head-up display ----------------
   Only its lower half is in the photo. 11.2 px is ten knots or a hundred feet, 7 px a degree. */
const GREEN = '#66ee86', EYE = 27.5, DOT = 969;
/* the top edge of the glareshield, which the picture goes down behind */
const SILL = [[700, 156], [740, 149.5], [775, 142], [800, 137.4], [825, 135.2], [860, 134.8], [1105, 134.8], [1135, 136.4], [1165, 141.5], [1200, 148.5], [1240, 157]];
const lit = S => S.power && S.sw.hudSym === 'on';
const comma = n => n >= 1000 ? Math.floor(n / 1000) + ',' + String(n % 1000).padStart(3, '0') : String(n);
const armed = S => S.sw.masterArm === 'arm' ? 'ARM' : S.sw.masterArm === 'sim' ? 'SIM' : S.tm.align.t && !S.tm.align.ok ? 'ALIGN' : '';
const hud = {
  id: 'hud', view: 'front', kind: 'inst', x: 700, y: 0, w: 560, h: 150, name: 'HEAD-UP DISPLAY', art,
  data: S => lit(S) ? { on: 1, v: Math.round(S.air.ias), alt: Math.round(S.air.alt / 10) * 10, hdg: r1(((S.air.hdg % 360) + 360) % 360), say: armed(S), m: S.air.g ? r1(S.air.g) : 1 } : { on: 0 },
  draw(c, d, A) {
    A.face('hud');
    if (!d.on) return;
    c.beginPath(); c.moveTo(700, 0); SILL.forEach(p => c.lineTo(...p)); c.lineTo(1260, 0); c.closePath(); c.clip();
    c.globalAlpha = .93;
    beam(c, GREEN, 1.75, 0);
    const word = (s, x, y, o = {}) => text(c, s, x, y - 8.2, { h: 16.4, w: 9.6, gap: 3.4, width: 1.75, ...o });
    /* figures with a comma, which takes no room of its own */
    const thousands = (s, x, y, o) => { const [a, b] = s.split(','), w = 11.7; word(b, x + (b ? b.length * w - 2.7 : 0), y, { ...o, align: 'right' }); if (a !== undefined) { word(a, x - 5.6, y, { ...o, align: 'right' }); line(c, x - 2.2, y + 7, x - 3.8, y + 11); } };
    /* airspeed */
    line(c, 716.5, 15, 764.5, 15, 776, 27.5, 764.5, 40, 718, 40, 716.5, 15);
    word(d.v, 765, 27.5, { align: 'right' });
    line(c, 782, EYE, 812, EYE); word('C', 794.5, 15, { h: 14.5 });
    for (let v = Math.max(0, Math.ceil((d.v - 110) / 10) * 10); v < d.v + 30; v += 10) {
      const y = EYE + (d.v - v) * 1.12, main = v % 50 === 0;
      line(c, main ? 779.5 : 784, y, 791.5, y);
      if (main && Math.abs(y - EYE) > 22.6) word(String(v / 10).padStart(2, '0'), 778, y, { align: 'right' });
    }
    /* height */
    line(c, 1171.5, 15.8, 1234, 15.8, 1233, 41, 1170, 41, 1159.5, 28, 1171.5, 15.8);
    if (d.alt >= 1000) thousands(comma(d.alt), 1198.1, 28.5, { w: 8.8, gap: 2.9 }); else word(d.alt, 1230.5, 28.5, { align: 'right', w: 9, gap: 2.7 });
    line(c, 1127, EYE, 1156, EYE);
    for (let v = Math.max(0, Math.ceil((d.alt - 1050) / 100) * 100); v < d.alt + 300; v += 100) {
      const y = EYE + (d.alt - v) * .1125, main = v % 500 === 0;
      line(c, 1145.5, y, main ? 1157.5 : 1153.5, y);
      if (main && Math.abs(y - EYE) > 22.6) thousands(String(Math.floor(v / 1000)).padStart(2, '0') + ',' + v % 1000 / 100, 1187, y, { w: 9, gap: 2.7 });
    }
    /* heading: the tops of the scale just show */
    line(c, DOT, 107, DOT, 129);
    for (let k = -14; k <= 14; k++) {
      const x = DOT + (Math.round(d.hdg / 5) * 5 + k * 5 - d.hdg) * 7;
      if (x > 880 && x < 1058) line(c, x, 133.6, x, 142);
    }
    if (d.say) word(d.say, 793, 132);
    line(c, 1146, 138.6, 1181.5, 138.6, 1181.5, 150);
  },
  read: S => !lit(S) ? 'dark' : `${Math.round(S.air.ias)} kt, ${comma(Math.round(S.air.alt / 10) * 10)} ft, heading ${String(Math.round(S.air.hdg) % 360).padStart(3, '0')}${armed(S) ? ', ' + armed(S) : ''}`,
};

/* ---------------- the standby horizon ----------------
   The drum and the two caps over and under it lean together; the drum rolls with pitch.
   It was photographed with the horizon 8.6 px above the little jet: 2 px a degree. */
const C = [1467, 489], WINDOW = [[1424.5, 445.4], [1510.5, 447.2], [1516.6, 455], [1516, 519], [1508.5, 532], [1423, 530.4], [1414.4, 519], [1415.8, 457.5]];
const caged = S => S.sw.saiCage === 'caged' || !S.power;
const sai = {
  id: 'sai', view: 'front', kind: 'inst', x: 1380, y: 425, w: 175, h: 140, name: 'STANDBY HORIZON', art,
  data: S => caged(S) ? { bank: 0, pitch: 0, off: 1 } : { bank: r1(S.air.bank), pitch: r1(Math.max(-28, Math.min(28, S.air.pitch))), off: 0 },
  smooth: { bank: 6, pitch: 6 },
  draw(c, d, A) {
    c.save();
    c.beginPath(); c.arc(...C, 59.6, 0, 7); c.clip();
    c.fillStyle = '#121315'; c.fillRect(1400, 425, 134, 130);
    c.translate(...C); c.rotate(-d.bank * RAD); c.translate(-C[0], -C[1]);
    A.put('capTop'); A.put('capBot');
    poly(c, WINDOW); c.clip();
    c.translate(0, 8.6 + d.pitch * 2);
    A.face('drum');
    c.translate(0, -8.6 - d.pitch * 2);
    const s = c.createLinearGradient(0, 446, 0, 532);        // it is round: darker where it goes away from you
    s.addColorStop(0, 'rgba(14,20,26,.26)'); s.addColorStop(.3, 'rgba(14,20,26,0)'); s.addColorStop(.72, 'rgba(10,12,16,0)'); s.addColorStop(1, 'rgba(10,12,16,.3)');
    c.fillStyle = s; c.fillRect(1408, 440, 116, 98);
    c.restore();
    A.put('jet');
    if (d.off) A.face('off');
  },
  read: S => !S.power ? 'OFF flag, no power' : caged(S) ? 'OFF flag, caged' : `pitch ${Math.round(S.air.pitch)}\u00b0, bank ${Math.round(S.air.bank)}\u00b0`,
};

/* ---------------- fuel flow ---------------- */
const roll = (v, step) => {                                  // a wheel turns over while the one below it goes from 9 to 0
  const n = Math.floor(v / step), into = (v % step) / step, lead = step === 100 ? 1 : 100 / step;
  return step === 100 ? v / step : n + Math.max(0, (into - (1 - lead)) / lead);
};
const flow = S => S.gen ? Math.max(0, E(S).ff) : 0;
const fuelFlow = {
  id: 'fuelFlow', view: 'front', kind: 'inst', x: 1606, y: 486, w: 130, h: 86, name: 'FUEL FLOW', art,
  data: S => ({ f: Math.round(flow(S) / 5) * 5 }), smooth: { f: 5 },
  draw(c, d, A) {
    A.face('ff');
    A.drum('ffTen', roll(d.f, 1e4), [1624.3, 517, 17.2, 23]);
    A.drum('ffOne', roll(d.f, 1e3), [1644, 517, 15.8, 23]);
    c.save(); c.beginPath(); c.rect(1660.8, 506.3, 19.8, 44.3); c.clip();
    for (const k of [-1, 0, 1]) A.drum('ffHun', roll(d.f, 100) + k, [1660.8, 516.4 + k * 24.5, 19.8, 24.5]);
    c.restore();
    const s = c.createLinearGradient(0, 506, 0, 551);
    s.addColorStop(0, 'rgba(8,9,10,.45)'); s.addColorStop(.3, 'rgba(8,9,10,0)'); s.addColorStop(.75, 'rgba(8,9,10,0)'); s.addColorStop(1, 'rgba(8,9,10,.35)');
    c.fillStyle = s; c.fillRect(1660.8, 506.3, 19.8, 44.3);
  },
  read: S => S.gen ? comma(Math.round(flow(S) / 100) * 100) + ' pph' : 'no power',
};

/* ---------------- pictures only ---------------- */
const deco = g => ({ view: 'front', kind: 'inst', deco: true, art, ...g });
const about = (c, [x, y], deg, f) => { c.save(); c.translate(x, y); c.rotate(deg * RAD); f(); c.restore(); };

/* The airspeed indicator: the disc in the middle turns with its pointer and Mach numbers, all of it in the shade. */
const KT = [[0, 2], [80, 16], [90, 27], [100, 35], [150, 90], [200, 137], [300, 191], [400, 231], [500, 262], [600, 290], [700, 314.6], [800, 336]];
const PAINT = '#5a7389';
const asi = deco({ id: 'asiFront', x: 695, y: 896, w: 250, h: 184,
  data: S => ({ a: r1(angleOf(KT, S.air.ias)) }), smooth: { a: 5 },
  draw(c, d, A) {
    A.face('asi');
    c.save(); c.beginPath(); c.rect(695, 921, 250, 159); c.rect(695, 896, 185, 25); c.clip();
    about(c, [819, 1018], d.a - 217.6, () => {
      c.translate(-819, -1018);
      c.fillStyle = PAINT;
      poly(c, [[820.8, 1009.6], [828.4, 1016.4], [803, 1046], [790.8, 1053.2], [794.8, 1040]]); c.fill();
      poly(c, [[773.5, 1072.5], [776, 1074], [767, 1090], [751, 1101.5], [757.5, 1084]]); c.fill();
      beam(c, '#50636f', 2.2, 0); c.lineCap = 'butt';
      line(c, 751.6, 1055.4, 765.4, 1047.8); line(c, 755.2, 1062, 763, 1057.2); line(c, 760.4, 1069.4, 772, 1059.4); line(c, 794.6, 1077, 789, 1092);
      A.put('m1'); A.put('m5');
    });
    c.restore();
  } });

/* The altimeter: a needle for hundreds and a counter. The sun is on part of its face, and on what passes over it. */
const HUB = [1120, 1019], SUN = [[960, 921], [975, 930], [1096, 1005], [1126, 1023], [1216, 1081], [1165, 872], [960, 872]];
const alt = deco({ id: 'altFront', x: 998, y: 888, w: 246, h: 192,
  data: S => ({ h: Math.round(Math.max(0, S.air.alt) / 5) * 5 }), smooth: { h: 5 },
  draw(c, d, A) {
    A.face('alt');
    const ten = roll(d.h, 1e4);
    if (ten > 0) A.drum('altTen', ten, [1038.6, 1003.2, 21.4, 32]);
    A.drum('altOne', roll(d.h, 1e3), [1061, 1003.2, 23, 32]);
    c.save(); c.beginPath(); c.rect(1086, 991, 20.4, 59); c.clip();
    for (const k of [-1, 0, 1]) A.drum('altHun', roll(d.h, 100) + k, [1086, 1004 + k * 30, 20.4, 30]);
    c.restore();
    c.save(); c.beginPath(); c.rect(998, 922, 246, 158); c.rect(1078, 888, 166, 34); c.clip();
    for (const [sun, blade, tail] of [[0, '#48617e', '#0c0d10'], [1, '#d9dad2', '#3b3b38']]) {
      c.save();
      if (sun) { poly(c, SUN); c.clip(); }
      about(c, HUB, d.h % 1000 * .36, () => {
        c.fillStyle = tail; c.fillRect(-1, -22, 2, 90);
        c.fillStyle = blade;
        c.beginPath(); c.moveTo(-1.2, -22); c.lineTo(-1.6, -40); c.lineTo(-5.6, -49); c.lineTo(-5.6, -91); c.lineTo(0, -113); c.lineTo(5.6, -91); c.lineTo(5.6, -49); c.lineTo(1.6, -40); c.lineTo(1.2, -22); c.fill();
      });
      c.restore();
    }
    c.restore();
  } });

/* what shows of the engine dials */
const OIL = [[0, 110.9], [20, 171.5], [40, 241.6], [60, 301.3], [80, 362.3], [100, 428.8]];
const NOZ = [[0, 63], [60, 201.8], [80, 248.6], [100, 291]];
const RPM = [[0, -10], [20, 26], [40, 66], [60, 109], [70, 135], [80, 180], [90, 223], [100, 276.5], [110, 320]];
/* the nozzle is open at idle, nearly shut at full dry power and open again with the burner lit */
const nozzle = S => { const n = E(S).n2; return !S.gen ? 0 : E(S).ab ? 65 : n < 70 ? 85 : n < 92 ? 85 - (n - 70) * 3.5 : 8; };
const engine = deco({ id: 'edge', x: 1826, y: 624, w: 94, h: 456,
  data: S => ({ o: r1(angleOf(OIL, S.power ? E(S).oil : 0)), n: r1(angleOf(NOZ, nozzle(S))), r: r1(angleOf(RPM, E(S).n2)) }), smooth: { o: 4, n: 3, r: 5 },
  draw(c, d, A) {
    A.face('oil'); A.face('rpm');
    about(c, [1881.5, 683], d.o, () => { c.fillStyle = '#435567'; poly(c, [[-1.2, -37], [1.2, -37], [4.8, -16], [-4.8, -16]]); c.fill(); });
    about(c, [1915, 815], d.n, () => { c.fillStyle = '#d2d3cc'; poly(c, [[-1.4, -54], [1.4, -54], [4.6, -18], [-4.6, -18]]); c.fill(); });
    about(c, [1938, 1000], d.r, () => { c.fillStyle = '#bcc0c2'; poly(c, [[-1.3, -65], [1.3, -65], [1.3, -55], [4.8, -52], [4.8, -14], [-4.8, -14], [-4.8, -52], [-1.3, -55]]); c.fill(); });
  } });

/* the threat warning scope and the OPEN light on its button */
const rwr = deco({ id: 'rwr', x: 290, y: 415, w: 245, h: 85,
  data: S => ({ on: avionics(S, 'rwrPower') ? 1 : 0 }),
  draw(c, d, A) { A.face('rwr'); A.face('open'); if (d.on) { A.put('rwrOn'); A.put('openOn'); } } });

/* the three lights of the angle of attack indexer, half hidden by its own hood */
const SEEN = [[423, 72], [452, 72], [455.5, 174.5], [479, 197], [479, 211], [423, 211]];
const aoa = deco({ id: 'aoaFront', x: 418, y: 60, w: 64, h: 154,
  data: S => { const a = S.air.aoa, on = S.gen; return { slow: on && a > 13.5 ? 1 : 0, good: on && a > 10.4 && a < 14.6 ? 1 : 0, fast: on && a < 11.6 ? 1 : 0 }; },
  draw(c, d, A) {
    A.face('aoa');
    if (d.fast) A.put('aoaLow');
    poly(c, SEEN); c.clip();
    c.lineCap = 'butt';
    for (const [w, g, r] of [[8, 'rgba(110,255,170,.22)', 'rgba(255,70,50,.24)'], [5, 'rgba(126,255,182,.75)', 'rgba(255,78,58,.78)'], [2.6, '#d4ffe6', '#ffb09a']]) {
      c.lineWidth = w;
      if (d.good) { c.strokeStyle = g; for (const a of [0, Math.PI]) { c.beginPath(); c.ellipse(450, 134, 14.5, 15.5, 0, a + .22, a + Math.PI - .22); c.stroke(); } }
      if (d.slow) { c.strokeStyle = r; line(c, 434.5, 68, 444, 100); line(c, 465.5, 68, 456, 100); }
    }
  } });

export const gauges = [mfdL, mfdR, upfront, hud, sai, fuelFlow, asi, alt, engine, rwr, aoa];
