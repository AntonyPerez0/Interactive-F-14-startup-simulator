/* ============================================================
   MIG-21BIS · INSTRUMENTS · THE WHOLE FRONT
   The opening picture. Nothing here is read by a checklist: every dial, lamp and lever is
   `deco`, and says what the same one says in the close pictures.

   The faces behind the needles are real. The guide shows these dials a score of times, with
   the needles elsewhere: laid over this photo and compared, they give each dial without its
   needle (tools/photos/mig21/front-clean.jpg). The same goes for the levers that stand
   differently in a cold jet.

   DIAL holds what was measured on the printed marks: `p` where the needle turns, `e` the
   ellipse the marks lie on (its middle from p, half its width and height), `m` values and
   their angles, clockwise from the top. The dials are seen from above, so a needle is
   shorter upright than lying down: hand() stretches it by the ellipse.
   ============================================================ */
import { art } from './front.art.js';
import { angleOf } from '../../kit/dials.js';
import { LENS, fuelLts, gearLts, leftLts, lens, radar, rwr, sight, sightWindows, upkPanel, upkStatus, view as out, warnLts } from './glass.js';
import * as own from '../systems.js';

const view = 'front', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const DIAL = {
  asi: { p: [575.4, 843.2], e: [.2, -2.3, 50.8, 44.3], m: [[0, 357.6], [50, 377], [100, 396], [150, 414], [200, 430.5], [250, 447], [300, 463], [350, 479], [400, 496], [450, 513.6], [500, 533.4], [550, 553.6], [600, 575], [650, 595], [700, 614], [750, 631.6], [800, 648], [850, 664.8], [900, 681.6], [950, 699], [1000, 717.6]] },
  altL: { p: [586.7, 964.4], e: [.2, -.6, 49, 43], m: [[0, 357.8], [50, 377.1], [100, 395], [150, 412.8], [200, 429.4], [250, 446.5], [300, 462.4], [350, 478.3], [400, 495.3], [450, 513.9], [500, 534], [550, 555.5], [600, 576.5], [650, 596.2], [700, 614.2], [750, 631.4], [800, 647.7], [850, 663.9], [900, 681.3], [950, 699.2], [1000, 717.8]] },
  altS: { p: [586.7, 964.4], e: [0, -3.2, 26, 22], m: [[0, 0], [1, 13.7], [2, 24.6], [3, 36.4], [4, 47.4], [5, 57.8], [6, 68.3], [7, 78.1], [8, 87.9], [9, 96.3], [10, 105.4], [11, 114.8], [12, 124.3], [13, 134.4], [14, 145.4], [15, 156.8], [16, 169.5], [17, 182.8], [18, 196.3], [19, 210.1], [20, 223.4], [21, 236.3], [22, 247.2], [23, 258.7], [24, 269.5], [25, 280.9], [26, 292], [27, 302.6], [28, 313.5], [29, 325.5], [30, 337.1]] },
  mach: { p: [891.8, 991.9], e: [-1, .1, 44.4, 40.3], m: [[.6, 12], [.7, 27], [.8, 41], [.9, 54.6], [1, 68.4], [1.1, 81.4], [1.2, 94], [1.3, 107], [1.4, 120.4], [1.5, 134.4], [1.6, 149], [1.7, 164], [1.8, 179.6], [1.9, 195], [2, 210], [2.1, 224], [2.2, 238], [2.3, 251], [2.4, 264], [2.5, 276.6], [2.6, 289.4], [2.7, 302.4], [2.8, 316.4], [2.9, 330.8], [3, 346]] },
  rpm: { p: [1290.5, 844.5], e: [-1, -.7, 50.1, 46.1], m: [[0, 45.8], [10, 74.6], [20, 105.2], [30, 138.8], [40, 174.2], [50, 207.9], [60, 237.8], [70, 266.3], [80, 296.1], [90, 328.4], [100, 361.8], [110, 393.2]] },
  egt: { p: [1288.7, 964.7], e: [-.2, -1, 44.2, 39], m: [[290, 245], [300, 250.8], [400, 271], [500, 300], [600, 335.2], [700, 394], [800, 437], [900, 471]] },
  fuelG: { p: [1281.6, 1073], e: [-1, 2.5, 46.6, 40.5], m: [[0, 205], [1000, 257.5], [1200, 267], [1400, 276], [1600, 285.4], [1800, 295], [2000, 305], [2200, 315.6], [2400, 327], [2600, 337.8], [2800, 350], [3000, 361.4], [3200, 372], [3400, 382.6], [3600, 393], [3800, 403.2], [4000, 413], [4200, 422.4], [4400, 431.6], [4600, 441], [4800, 450], [5000, 459], [6000, 508]] },
  aoa: { p: [1290.2, 636.5], e: [0, -.3, 39, 36.7], m: [[-10, 157], [-5, 185.5], [0, 211.6], [5, 236.4], [10, 261], [15, 286.4], [20, 313.4], [25, 341], [30, 368], [35, 394.4]] },
  gG: { p: [1187.9, 635], e: [-2.1, 1.2, 37.9, 35.5], m: [[-5, 252.2], [-4, 271.9], [-3, 291.6], [-2, 312.8], [-1, 334.8], [0, 356.6], [1, 379.8], [2, 402], [3, 424.6], [4, 447.3], [5, 471.4], [6, 496.4], [7, 521], [8, 544.7], [9, 566.1], [10, 586.4]] },
  aru: { p: [694.7, 651.2], e: [-.1, -.1, 33, 31], m: [[450, 244.5], [500, 265.2], [550, 291.1], [600, 312], [650, 336.9], [700, 363.8], [750, 396.7], [800, 423.8], [850, 445.8]] },
  cone: { p: [684.85, 548], e: [-1.2, -.5, 34.2, 33.5], m: [[0, 176.6], [1, 206.5], [2, 238], [3, 269], [4, 299.6], [5, 328.6], [6, 357], [7, 388], [8, 419], [9, 449], [10, 478]] },
  vs: { p: [891.5, 865.2], e: [-.6, -1.2, 45.4, 42], m: [[-200, 122], [-150, 140.9], [-100, 160.6], [-50, 189.1], [-20, 199.9], [-10, 237.1], [0, 270.6], [10, 303.8], [20, 339.4], [50, 350.2], [100, 377.1], [150, 395.4], [200, 413.7]] },
  ralt: { p: [590.5, 1083], m: [[0, 245], [10, 265.7], [20, 281], [30, 297], [40, 310.3], [50, 328], [60, 341], [80, 360], [100, 373.5], [200, 407.3], [300, 434], [400, 449.3], [600, 467.6]] },
  hyd: { p: [1147, 1067.3], m: [[0, 180], [100, 137], [200, 108.5], [250, 92.4], [300, 80.8]] },
};
/* how far the ring of marks is from where the needle turns, in that direction */
function reach([dx, dy, rx, ry], deg) {
  const s = Math.sin(deg * RAD), c = -Math.cos(deg * RAD), A = (s / rx) ** 2 + (c / ry) ** 2, B = -2 * (s * dx / rx ** 2 + c * dy / ry ** 2), C = (dx / rx) ** 2 + (dy / ry) ** 2 - 1;
  return (-B + Math.sqrt(B * B - 4 * A * C)) / 2 / A;
}
/* a needle cut out where it stood at `home`, laid at `deg` */
function hand(c, A, name, d, home, deg) {
  const [x, y] = d.p, k = reach(d.e, deg) / reach(d.e, home);
  c.save(); c.translate(x, y); c.rotate(deg * RAD); c.scale(1, k); c.rotate(-home * RAD); c.translate(-x, -y); A.put(name); c.restore();
}
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
/* drawn everywhere but where something stands in front */
const but = (c, box, P, fn) => { c.save(); c.beginPath(); c.rect(...box); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (P.length) c.closePath(); c.clip('evenodd'); fn(); c.restore(); };
const deco = (id, name, [x, y, w, h], more) => ({ id: id + '_front', view, kind: 'inst', deco: true, name, x, y, w, h, art, read: () => '', ...more });
const at = (d, v) => r1(angleOf(DIAL[d].m, v));

/* ---------------- needles ---------------- */
const RED_KNOB = [[519, 986], [531, 983], [543, 989], [551, 1000], [553.5, 1014], [549, 1026], [541, 1032], [519, 1032]];         // the gear lever's wheel hangs over the altimeter while it stands in the middle
const asi = deco('asi', 'AIRSPEED', [512, 785, 130, 118], { data: S => ({ a: at('asi', own.kmhShown(S) % 1000) + (own.kmh(S) >= 1000 ? 360 : 0) }), smooth: { a: 5 }, draw(c, d, A) { A.face('asi'); hand(c, A, 'asi', DIAL.asi, 196.6, d.a); } });
const alt = deco('alt', 'ALTIMETER', [525, 908, 130, 112], { data: S => ({ a: r1(own.metres(S) * .36), b: at('altS', own.metres(S) / 1000), k: S.sw.gearLever === 'neutral' ? 1 : 0 }), smooth: { a: 5, b: 5 },
  draw(c, d, A) { A.face('alt'); but(c, [525, 908, 130, 112], d.k ? RED_KNOB : [], () => { hand(c, A, 'altS', DIAL.altS, 68.9, d.b); const m = ((d.a / .36) % 1000 + 1000) % 1000; hand(c, A, 'altL', DIAL.altL, 265.5, angleOf(DIAL.altL.m, m)); }); } });
const tasM = deco('tasM', 'MACH AND TRUE AIRSPEED', [836, 940, 110, 104], { data: S => ({ m: at('mach', S.air.mach || 0), t: at('mach', S.air.tas * 1.852 / 1000 || 0) }), smooth: { m: 5, t: 5 }, draw(c, d, A) { A.face('tasM'); hand(c, A, 'tas', DIAL.mach, 65.1, d.t); hand(c, A, 'mach', DIAL.mach, 43.1, d.m); } });
const rpm = deco('rpm', 'R.P.M.', [1230, 785, 122, 116], { data: S => ({ a: at('rpm', own.n1(S)), b: at('rpm', own.n2(S)) }), smooth: { a: 5, b: 5 }, draw(c, d, A) { A.face('rpm'); hand(c, A, 'n1', DIAL.rpm, 153, d.a); hand(c, A, 'n2', DIAL.rpm, 207.7, d.b); } });
const egt = deco('egt', 'EGT', [1234, 914, 112, 100], { data: S => ({ a: at('egt', own.egt(S)) }), smooth: { a: 5 }, draw(c, d, A) { A.face('egt'); hand(c, A, 'egt', DIAL.egt, 61.3, d.a); } });
const BOSS = [[1240, 1020], [1254, 1020], [1262, 1031], [1264.5, 1040], [1261, 1045], [1254, 1047], [1240, 1047]];            // the round nut on the edge of the fuel dial
const fuelG = deco('fuelG', 'FUEL QUANTITY', [1226, 1022, 112, 58], { data: S => ({ a: at('fuelG', own.fuelShown(S)) }), smooth: { a: 5 }, draw(c, d, A) { A.face('fuelG'); but(c, [1226, 1022, 112, 58], BOSS, () => hand(c, A, 'fuelG', DIAL.fuelG, 344.2, d.a)); A.put('fuelHub'); } });
const aoa = deco('aoa', 'ANGLE OF ATTACK', [1244, 590, 94, 92], { data: S => ({ a: at('aoa', S.air.aoa || 0) }), smooth: { a: 5 }, draw(c, d, A) { A.face('aoa'); hand(c, A, 'aoa', DIAL.aoa, 1.7, d.a); } });
const gG = deco('g', 'ACCELERATION', [1138, 590, 102, 94], { data: S => ({ a: at('gG', S.air.g) }), smooth: { a: 5 }, draw(c, d, A) { A.face('gG'); hand(c, A, 'gG', DIAL.gG, 77, d.a); } });
const aru = deco('aru', 'STABILIZER ARM', [652, 612, 84, 76], { data: S => ({ a: at('aru', S.aru) }), smooth: { a: 5 }, draw(c, d, A) { A.face('aru'); hand(c, A, 'aru', DIAL.aru, 267.9, d.a); } });
const cone = deco('cone', 'INLET CONE', [642, 510, 86, 82], { data: S => ({ a: at('cone', S.cone / 10) }), smooth: { a: 5 }, draw(c, d, A) { A.face('cone'); hand(c, A, 'cone', DIAL.cone, 238.3, d.a); } });
const da200 = deco('da200', 'CLIMB AND TURN', [834, 812, 118, 104], { data: S => ({ a: at('vs', own.sink(S)), t: r1(clamp(own.turnNeedle(S), -33, 33) * .9) }), smooth: { a: 5, t: 5 },
  draw(c, d, A) { A.face('da200'); A.put('blade', { rot: d.t }); hand(c, A, 'vs', DIAL.vs, 272.7, d.a); } });
/* two that the lower edge cuts off: painted, for the photo hides their needles */
const KNOB = [[606, 1027], [640, 1027], [640, 1048], [630, 1056], [620, 1056], [610, 1048]];
const ralt = deco('ralt', 'RADAR ALTIMETER', [528, 1028, 125, 52], { data: S => ({ a: !own.radAltOn(S) ? 245 : own.height(S) > 600 ? 548 : at('ralt', own.height(S)) }), smooth: { a: 4 },
  draw(c, d) { const [x, y] = DIAL.ralt.p; but(c, [528, 1028, 125, 52], KNOB, () => { c.translate(x, y); c.scale(1, .93); c.rotate(d.a * RAD); path(c, [[-2, -17.5], [-1.7, -32], [0, -38], [1.7, -32], [2, -17.5]]); c.closePath(); c.fillStyle = 'rgb(188,188,186)'; c.fill(); }); } });
const hyd = deco('hyd', 'HYDRAULIC PRESSURE', [1170, 1054, 30, 26], { data: S => ({ a: at('hyd', own.boosterP(S)) }), smooth: { a: 4 },
  draw(c, d, A) { A.face('hyd'); const [x, y] = DIAL.hyd.p; c.beginPath(); c.rect(1172, 1054, 28, 26); c.clip(); c.translate(x, y); c.rotate(d.a * RAD); path(c, [[-1.7, -20], [-1.3, -39.5], [1.3, -39.5], [1.7, -20]]); c.closePath(); c.fillStyle = 'rgb(196,198,196)'; c.fill(); } });
/* the white needle on the missiles' scale of the sight. It swings about a point far under the scales */
const RANGE = [[0, -22.7], [1, -19], [3, -11.4], [5, 0], [7, 11.1], [9, 21.7]];
const aspRng = deco('aspRng', 'MISSILE RANGE', [886, 452, 104, 36], { data: S => ({ a: r1(angleOf(RANGE, own.aspWhite(S))) }), smooth: { a: 4 }, draw(c, d, A) { if (Math.abs(d.a + 22.7) < .2) return; A.face('aspRng'); A.put('aspRng', { rot: d.a + 22.7 }); } });
/* the red one above it, for the gun, turns with it */
const RED = [[400, -26], [800, -12.9], [1200, 0], [1600, 13.1], [2000, 26]];
const aspRed = deco('aspRed', 'GUN RANGE', [876, 422, 124, 36], { data: S => ({ a: r1(angleOf(RED, own.aspRange(S))) }), smooth: { a: 4 }, draw(c, d, A) { if (d.a < -25.9) return; A.face('aspRed'); A.put('aspRed', { rot: d.a + 26 }); } });

/* ---------------- the horizon ----------------
   A tape on a drum, white above and black below, behind a window. `Y` is where the drum brings each degree, measured on three photos of
   it: 0 at the middle of the little ring. The bird leans about that ring. The bars stay in the middle: nobody flies them here. */
const Y = [[-24, 903], [-20, 894.8], [-15, 886.2], [-10, 876.8], [-5, 867.2], [0, 857.6], [5, 847.6], [10, 837.4], [15, 827.2], [20, 816], [25, 804]];
const WINDOW = [[705.4, 822], [716.4, 813.8], [757, 813.8], [768.8, 819.5], [771.5, 889], [762.4, 895.4], [719, 895.4], [708.4, 888.4]];
const TEN = { 0: c => { c.moveTo(3.4, 3); c.ellipse(1.7, 3, 1.7, 3, 0, 0, 7); }, 1: c => { c.moveTo(1.7, 0); c.lineTo(1.7, 6); }, 2: c => { c.moveTo(.1, 1.7); c.bezierCurveTo(.2, -.6, 3.4, -.6, 3.3, 1.8); c.bezierCurveTo(3.2, 3, 1.2, 4.6, 0, 6); c.lineTo(3.5, 6); }, 3: c => { c.moveTo(.2, 0); c.lineTo(3.2, 0); c.lineTo(1.6, 2.4); c.bezierCurveTo(4.1, 2.3, 4.1, 6, 1.7, 6); c.bezierCurveTo(.8, 6, .1, 5.5, 0, 4.7); },
  4: c => { c.moveTo(2.6, 6); c.lineTo(2.6, 0); c.lineTo(-.2, 4.4); c.lineTo(3.6, 4.4); }, 5: c => { c.moveTo(3.2, 0); c.lineTo(.6, 0); c.lineTo(.3, 2.7); c.bezierCurveTo(1.6, 1.7, 3.6, 2.2, 3.6, 4); c.bezierCurveTo(3.6, 6.3, .7, 6.7, 0, 4.9); }, 6: c => { c.moveTo(2.5, 0); c.lineTo(.4, 3.2); c.moveTo(3.5, 4.2); c.ellipse(1.75, 4.2, 1.75, 1.8, 0, 0, 7); }, 7: c => { c.moveTo(0, 0); c.lineTo(3.5, 0); c.lineTo(1.2, 6); },
  8: c => { c.moveTo(3.2, 1.4); c.ellipse(1.75, 1.4, 1.45, 1.4, 0, 0, 7); c.moveTo(3.55, 4.4); c.ellipse(1.75, 4.4, 1.8, 1.6, 0, 0, 7); }, 9: c => { c.moveTo(3.5, 1.8); c.ellipse(1.75, 1.8, 1.75, 1.8, 0, 0, 7); c.moveTo(3.1, 2.8); c.lineTo(1, 6); } };
const digits = (c, s, x, y, h, w, step) => { [...s].forEach((n, i) => { c.save(); c.translate(x + (i - (s.length - 1) / 2) * step - w / 2, y - h / 2); c.scale(w / 3.5, h / 6); c.beginPath(); TEN[n](c); c.restore(); c.stroke(); }); };
const kpp = deco('kpp', 'ATTITUDE', [662, 780, 156, 152], { data: S => { const k = own.kpp(S); return { p: r1(clamp(k.pitch, -78, 78)), b: r1(k.bank) }; }, smooth: { p: 6, b: 6 },
  draw(c, d, A) {
    A.face('kpp');
    const up = v => angleOf(Y, v - d.p), x = y => 735.6 + (y - 836) * .0404;
    c.save(); path(c, WINDOW); c.closePath(); c.clip();
    c.fillStyle = 'rgb(24,24,28)'; c.fillRect(700, 808, 80, 92);
    const edge = d.p > 24 ? 900 : d.p < -25 ? 800 : up(.6);
    if (edge > 812) { const g = c.createLinearGradient(700, 812, 775, 880); g.addColorStop(0, 'rgb(158,172,190)'); g.addColorStop(1, 'rgb(141,155,173)'); c.fillStyle = g; c.fillRect(700, 806, 80, edge - 806); c.fillStyle = 'rgba(8,10,14,.8)'; c.fillRect(700, edge, 80, .8); }
    for (let v = Math.ceil((d.p - 24) / 5) * 5; v <= d.p + 25; v += 5) {
      const y = up(v), X = x(y); if (!v || Math.abs(v) > 90) continue;
      c.strokeStyle = v > 0 ? 'rgb(30,34,42)' : 'rgb(182,186,192)'; c.lineCap = 'butt'; c.lineJoin = 'round';
      if (v % 10) { c.lineWidth = 1.5; path(c, [[X - 11.6, y], [X + 11.6, y]]); c.stroke(); }
      else { c.lineWidth = 1.4; path(c, [[X - 20.2, y + .2], [X - 11.8, y]]); c.stroke(); path(c, [[X + 11.4, y - .1], [X + 20, y - .3]]); c.stroke(); c.lineWidth = 1.25; digits(c, String(Math.abs(v)), X - .2, y - .1, 7, 4.6, 8.7); }
    }
    for (const v of [2.5, -2.4]) { const y = up(v), X = x(y); if (Math.abs(v - d.p) > 23) continue; c.strokeStyle = v > 0 ? 'rgb(30,34,42)' : 'rgb(182,186,192)'; c.lineWidth = 1.2; path(c, [[X - 5.7, y], [X + 5.7, y]]); c.stroke(); }
    { const g = c.createLinearGradient(0, 884, 0, 896); g.addColorStop(0, 'rgba(10,10,12,0)'); g.addColorStop(1, 'rgba(10,10,12,.55)'); c.fillStyle = g; c.fillRect(700, 884, 80, 12); }
    c.restore();
    c.lineCap = 'butt'; c.lineJoin = 'round';
    c.save(); c.translate(738.6, 857.7); c.scale(1, .97); c.rotate(d.b * RAD); c.strokeStyle = 'rgb(178,186,192)'; c.lineWidth = 1.25;
    path(c, [[-50.2, .2], [-39, 1.9], [-32.4, 4], [-16.2, 9.1], [0, 5.4], [17, 9.1], [35, 2.4], [51, .2]]); c.stroke(); path(c, [[-16.2, 9.1], [-16.2, 14]]); c.stroke(); path(c, [[17, 9.1], [17, 14]]); c.stroke(); c.restore();
    c.strokeStyle = 'rgb(148,142,42)'; c.lineWidth = 1.7; path(c, [[706.8, 857.8], [761.2, 857]]); c.stroke(); path(c, [[737.4, 841.6], [739.9, 894.4]]); c.stroke();
    c.strokeStyle = 'rgb(188,196,200)'; c.lineWidth = 1.15; c.beginPath(); c.ellipse(738.8, 857.6, 5.9, 5.8, 0, 0, 7); c.stroke();
  } });

/* ---------------- the course dial ----------------
   Its card and its needles are drawn flat, on a circle with radius 1, and laid into the ellipse the photo shows. The glass is dark towards the upper right */
const NPP = [745.58, 1011.63, 53.87, 47.61], TOP = -2, COURSE = 95;                      // where the course needle was set, as on the dial in `main`
const lit = deg => .28 + .6 * Math.max(0, Math.min(1, .5 - .62 * Math.cos((deg - 28) * RAD)));
const npp = deco('npp', 'COURSE', [682, 955, 128, 114], { data: S => { const h = own.nppHdg(S), t = own.arcBrg(S); return { x: r1(Math.sin(h * RAD) * 100), y: r1(Math.cos(h * RAD) * 100), t: t === null ? 44 : r1((((t - h + TOP) % 360) + 360) % 360) }; }, smooth: { x: 6, y: 6, t: 4 },
  draw(c, d, A) {
    A.face('npp');
    const h = Math.atan2(d.x, d.y) / RAD, up = v => v - h + TOP, ink = (deg, a = 1) => `rgba(192,198,200,${(lit(deg) * a).toFixed(3)})`;
    c.save(); c.transform(NPP[2], .59, -.59, NPP[3], NPP[0], NPP[1]);
    const from = (deg, fn) => { c.save(); c.rotate(deg * RAD); fn(); c.restore(); }, go = (deg, w, a, ...P) => { c.strokeStyle = ink(deg, a); c.lineWidth = w; path(c, P); c.stroke(); };
    c.lineCap = 'butt'; c.lineJoin = 'miter';
    for (let v = 0; v < 360; v += 2) { const a = up(v); from(a, () => v % 10 ? go(a, .013, .42, [0, -.995], [0, -.935]) : go(a, .024, .9, [0, -.995], [0, -.862])); }
    for (let v = 0; v < 360; v += 30) { const a = up(v); from(a, () => { c.strokeStyle = ink(a, .8); c.lineWidth = .02; digits(c, String(v / 10), 0, -.755, .128, .068, .115); }); }
    /* the course needle turns with the card */
    from(up(COURSE), () => {
      const a = up(COURSE), b = a + 180;
      go(a, .025, 1, [0, -.99], [0, -.61]); go(a, .025, 1, [-.045, -.44], [-.045, -.54], [0, -.61], [.045, -.54], [.045, -.44], [-.045, -.44]);
      go(b, .025, 1, [-.055, .48], [-.055, .82], [0, .885], [.055, .82], [.055, .48], [-.055, .48]); go(b, .025, 1, [0, .885], [0, .99]);
      for (const [t, n] of [[-37, 3], [-17, 4], [17, 4], [37, 3], [146, 2], [-146, 2]]) from(t, () => { c.fillStyle = ink(a + t); c.fillRect(-.028, -.545, .056, .056); c.strokeStyle = ink(a + t, .9); c.lineWidth = .017; digits(c, String(n), 0, -.42, .085, .05, 0); });
    });
    /* the thin one, for the beacon */
    from(d.t, () => { go(d.t, .026, 1, [0, -.99], [0, -.72]); c.fillStyle = ink(d.t); path(c, [[-.052, -.72], [.052, -.72], [.03, -.63], [-.03, -.63]]); c.closePath(); c.fill(); });
    from(d.t - 3, () => { c.strokeStyle = ink(d.t + 178); c.lineWidth = .026; c.beginPath(); c.arc(0, .745, .078, 0, 7); c.stroke(); path(c, [[0, .67], [0, .61]]); c.stroke(); path(c, [[0, .825], [0, .99]]); c.stroke(); });
    c.restore();
  } });

/* ---------------- lamps ---------------- */
const only = (id, name, box, face, on) => deco(id, name, box, { data: S => ({ on: on(S) ? 1 : 0 }), draw(c, d, A) { if (!d.on) [].concat(face).forEach(f => A.face(f)); } });
/* the photo has both lit, and their red on the edge of the canopy above */
const sua = [['sua', [734, 270, 66, 56], 'suaL'], ['sua2', [1070, 270, 66, 56], 'suaR'], ['suaGlow', [645, 130, 37, 32], 'glowL'], ['suaGlow2', [1177, 129, 37, 32], 'glowR']].map(([id, box, face]) => only(id, 'ANGLE OF ATTACK LAMP', box, face, S => S.caution.sua));
const gl = (id, name, more) => ({ id: id + '_front', view, name, deco: true, ...more });
/* lamps that are dark in the photo: lit, they are those of other pictures of the guide, the light in the openings of the shade */
const bulb = (id, name, k, [x, y, r], face) => only(id, name, [x - r, y - r, 2 * r, 2 * r], face, S => !S.caution[k]);
/* the frames of the warning lights without the green of the words that burn in the photo */
const clean = g => ({ ...g, art, x: g.x - 4, y: g.y - 4, w: g.w + 8, h: Math.min(1080 - g.y + 4, g.h + 8), draw(c, d, A) { A.face('wins'); g.draw(c, d, A); } });
/* dark, the photo has the radar's screen as it is; the scale and the picture come with the current */
const scope = g => ({ ...g, draw(c, d, A) { if (d.st !== 'off' && d.st !== 'stby' || d.swoff) g.draw(c, d, A); } });

/* ---------------- levers worked in other pictures ----------------
   They stand here as they stand there. The photo was taken in the air, armed for infrared missiles, so in a cold jet
   nearly all of them have moved: each is laid over the photo as another picture of the guide shows it */
const moved = (id, name, box, face, away) => only(id, name, box, face, S => !away(S.sw));
/* seven places of the weapon knob were photographed; the other four are the nearest of those, turned on */
const KNOB_AT = { rkt16: ['kRkt16', 0], rkt8: ['kRkt8', 0], rkt4: ['kS24a', -35], s24a: ['kS24a', 0], s24b: ['kS24b', 0], ir34: ['kIr34', 0], ir12: ['kIr34', 24], ir1: ['kIr1', 0], ir2: ['kIr1', 25], ir3: ['kIr3', 0], ir4: ['kIr3', 31] };
const wpn = deco('wpn', 'WEAPON KNOB', [530, 570, 94, 86], { data: S => ({ at: S.sw.wpnSel }), draw(c, d, A) {
  if (d.at === 'ir1') return;                                               // the photo itself
  const [name, rot] = KNOB_AT[d.at], s = art.sprites[name]; A.face('knob'); if (s) A.put(name, { rot, dx: 577 - s[6], dy: 612 - s[7] }); } });
const msl = deco('msl', 'IR / SAR SWITCH', [484, 636, 48, 82], { data: S => ({ at: S.sw.mslType }), draw(c, d, A) {
  if (d.at === 'ir') return;
  if (d.at === 'sar') return A.face('sar');
  c.save(); c.beginPath(); c.rect(484, 636, 48, 41); c.clip(); A.face('sar'); c.restore();                     // in the middle it points at the pilot
  c.lineCap = 'round'; const g = c.createLinearGradient(501, 0, 514, 0); g.addColorStop(0, 'rgb(150,136,62)'); g.addColorStop(.45, 'rgb(186,170,92)'); g.addColorStop(1, 'rgb(92,80,34)'); c.strokeStyle = g; c.lineWidth = 9; path(c, [[509.5, 676], [505.5, 681]]); c.stroke();
  c.fillStyle = 'rgb(17,17,16)'; c.beginPath(); c.ellipse(504.6, 682.4, 5.3, 4.9, 0, 0, 7); c.fill(); } });
const levers = [
  moved('master', 'AIR / GND SWITCH', [448, 636, 42, 86], 'gnd', s => s.masterMode === 'gnd'), msl, wpn,
  moved('noseB', 'NOSEGEAR BRK HANDLE', [696, 688, 92, 86], 'noseOff', s => s.noseBrake === 'off'),
  moved('gunSw', 'GN / LNC SWITCH', [750, 460, 36, 38], 'gunGn', s => s.sightGun === 'gn'),
  moved('shootSw', 'S / B SWITCH', [750, 502, 36, 40], 'shootB', s => s.sightShoot === 'b'),
  moved('autoSw', 'AUT / MAN SWITCH', [754, 542, 36, 40], 'autoMan', s => s.sightAuto === 'man'),
  /* one patch for both red handles: they lie in one another's way */
  moved('handles', 'CANOPY LOCK AND SEAL', [310, 890, 210, 158], 'handles', s => s.canopyLock === 'unlocked'),
  moved('sightMsl', 'MSL / GYRO LEVER', [790, 548, 62, 88], 'msl', s => s.sightMsl === 'msl'),
  moved('pipSw', 'PIPPER SWITCH', [1028, 620, 40, 40], 'pip', s => s.pipper === 'off'),
  moved('netSw', 'FIXED NET SWITCH', [972, 678, 42, 32], 'net', s => s.netSw === 'off'),
];

/* the gear lever: the photo has it in the middle. Its lights: red is in the photo, the green ones stand lower, and the left one is out of the picture */
const gear = deco('gear', 'GEAR LEVER AND LIGHTS', [430, 924, 138, 156], { data: S => ({ at: S.sw.gearLever, red: S.caution.red ? 1 : 0, green: S.caution.green ? 1 : 0 }), draw(c, d, A) {
  if (!d.red) A.face('legs');
  if (d.green) for (const [x, y] of [[459.3, 1075.5], [475.4, 1068]]) { c.save(); c.translate(x, y); c.rotate(12 * RAD); c.shadowColor = 'rgba(20,220,50,.7)'; c.shadowBlur = 4; c.fillStyle = '#22b52e'; c.beginPath(); c.ellipse(0, 0, 1.7, 4, 0, 0, 7); c.fill(); c.restore(); }
  if (d.at !== 'neutral') A.face(d.at === 'up' ? 'gearUp' : 'gearDown');
} });
const flapsOut = gearLts(gl('flapsOut', 'FLAPS OUT', { legs: [], win: [, [[486.5, 1052], [510, 1038], [487.5, 1063.5], [510.5, 1051.5]]] }));

export const gauges = [
  out({ view, art }), sight({ ...gl('asp', 'SIGHT GLASS', { art }), deco: false }), ...sua,
  ...levers, asi, alt, gear, flapsOut, tasM, rpm, egt, fuelG, aoa, gG, aru, cone, da200, ralt, hyd, aspRng, aspRed, kpp, npp,
  sightWindows(gl('windows', 'SIGHT WINDOWS', { art, face: 'darkWin' })),
  lens(gl('sight', 'SIGHT LAMPS', { items: [{ ...LENS.sight_front[0], at: [759.9, 444.8, 8.5, 8.5, 70] }, LENS.sight_front[1]] })), only('egress', 'EGRESS', [1012, 425, 33, 33], 'darkEgress', S => S.caution.egress), only('atc', 'ATC RESP', [1250, 546, 31, 31], 'darkAtc', S => S.caution.atcResp),
  bulb('r60', 'R-60 LAMP', 'r60', [1107.4, 702.9, 12], 'lit62'), bulb('sorc', 'SORC', 'sorc', [785.2, 757.3, 20], 'litSorc'), bulb('oil', 'OIL', 'oilLt', [1214.6, 835, 13], 'litOil'), bulb('gyro', 'GYROS', 'cage', [1170.8, 1047.3, 13], 'litGyro'), bulb('arrest', 'ARREST', 'arrest', [675.8, 926, 12], 'litArrest'),
  lens(gl('seal', 'CANOPY LIGHT', { items: LENS.seal_front })),
  clean(warnLts(gl('warn', 'WARNING LIGHTS'))), clean(leftLts(gl('left', 'LIGHTS LEFT OF THE EGT DIAL'))), clean(fuelLts(gl('fuel', 'FUEL LIGHTS'))),
  scope(radar({ ...gl('radar', 'RADAR SCREEN'), deco: false })), rwr(gl('rwr', 'WARNING RECEIVER')),
  upkPanel(gl('upk')), upkStatus({ id: 'upkStatus', view }),
];
