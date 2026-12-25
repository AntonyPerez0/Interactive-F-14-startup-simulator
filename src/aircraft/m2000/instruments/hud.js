/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · HEAD-UP DISPLAY
   The symbols on the glass are glass.js. The rest is here, and most of it is WHAT IS OUTSIDE. The photo flies over clouds at
   17,500 ft, and the same photo is used parked, on the runway and on the approach, so behind the frame lie other DCS pictures
   (tools/photos/m2000/hud-*.jpg), with the green words, the glass and the frame taken off them: an apron and a runway in the desert (F-16C
   guide, pages 98 and 123), the desert from the air (the same, 526), a runway to land on (F-15E guide, 203), and the photo's own clouds.
   What was hidden in them is filled from the same picture beside it. Their horizon is where the HUD has its own, and they turn with the
   heading. Over them go the two sheets of glass and then the edge of the frame, cut out of the photo along its outline.
   ============================================================ */
import { art } from './hud.art.js';
import { angleOf } from '../../kit/dials.js';
import { HUD, counter, engLts, fuelFlow, fuelPanel, hud, noseAt, panneLts, repeater, rwr, vtb } from './glass.js';
import * as own from '../systems.js';

const view = 'hud', deco = true, RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const trace = (c, P) => { P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ---------------- what is outside ---------------- the outline of all that is not frame, a pixel or two inside it; the cut-outs of its edge cover the rest */
const VIEW = [[[1193,249], [1180,249], [1178,251], [1178,255], [1180,258], [1180,272], [1178,275], [1178,290], [1179,291], [1185,291], [1188,287], [1192,261], [1195,257], [1195,251]],
  [[0,448], [0,1080], [233,1080], [233,1068], [237,1063], [237,1060], [242,1054], [254,1045], [257,1040], [271,1026], [274,1025], [281,1016], [289,1010], [292,1005], [305,992], [308,984], [350,943], [356,935], [374,917], [375,909], [377,907], [382,906], [384,902], [388,900], [398,889], [406,887], [408,884], [412,882], [414,878], [457,836], [458,828], [477,810], [476,805], [477,800], [479,798], [487,798], [489,796], [489,789], [475,777], [473,773], [469,772], [459,763], [452,764], [412,795], [410,793], [451,751], [453,751], [464,741], [466,741], [469,738], [470,732], [504,700], [505,701], [504,711], [514,721], [519,721], [523,719], [543,703], [556,703], [557,702], [557,696], [555,694], [546,694], [532,680], [528,678], [528,675], [531,671], [538,669], [547,662], [552,656], [582,629], [586,623], [586,620], [590,616], [591,613], [600,604], [612,598], [617,599], [619,601], [592,626], [590,630], [581,638], [581,647], [585,653], [592,658], [593,662], [597,665], [599,669], [609,674], [614,674], [617,671], [617,665], [615,664], [613,660], [614,658], [619,663], [627,664], [647,647], [654,645], [710,589], [720,584], [721,581], [737,566], [750,565], [761,556], [764,549], [767,535], [768,489], [765,476], [765,449], [767,446], [768,437], [768,421], [767,415], [765,412], [765,388], [768,384], [768,376], [766,373], [766,365], [763,361], [762,356], [764,346], [761,343], [761,337], [759,334], [759,318], [758,317], [759,310], [753,298], [752,249], [751,248], [752,237], [749,234], [748,225], [749,223], [748,214], [750,210], [750,204], [756,194], [773,193], [778,176], [780,174], [788,174], [792,178], [795,195], [795,215], [797,225], [797,234], [800,238], [798,243], [798,254], [800,266], [803,270], [800,274], [801,301], [803,305], [803,367], [801,370], [801,385], [803,388], [803,397], [801,413], [801,448], [805,472], [804,485], [810,511], [811,512], [845,512], [851,513], [860,519], [882,519], [883,518], [934,517], [936,515], [937,510], [940,508], [995,508], [1004,518], [1069,519], [1081,513], [1120,513], [1122,511], [1121,503], [1125,481], [1125,472], [1129,444], [1129,413], [1127,410], [1127,393], [1129,389], [1129,379], [1127,376], [1127,372], [1129,369], [1129,363], [1127,360], [1127,346], [1129,343], [1129,334], [1127,331], [1129,327], [1128,294], [1130,290], [1131,275], [1128,271], [1129,258], [1132,254], [1131,241], [1135,236], [1137,208], [1140,192], [1140,177], [1144,174], [1151,174], [1155,178], [1157,191], [1159,193], [1176,193], [1179,195], [1180,202], [1183,205], [1203,206], [1210,208], [1229,220], [1222,236], [1222,244], [1216,261], [1215,275], [1210,288], [1210,296], [1207,304], [1206,313], [1202,321], [1201,331], [1199,334], [1198,348], [1194,359], [1194,363], [1192,366], [1192,373], [1190,375], [1190,380], [1188,388], [1186,390], [1185,400], [1182,408], [1182,418], [1180,422], [1180,427], [1176,436], [1176,440], [1167,472], [1166,506], [1163,510], [1163,513], [1166,516], [1167,523], [1166,533], [1168,535], [1169,549], [1174,554], [1178,555], [1184,560], [1194,561], [1203,566], [1209,566], [1215,563], [1244,563], [1267,576], [1273,581], [1283,585], [1337,638], [1342,644], [1343,648], [1346,649], [1350,653], [1351,656], [1355,657], [1359,662], [1368,668], [1390,690], [1390,697], [1386,700], [1384,704], [1379,706], [1374,711], [1373,714], [1366,720], [1366,727], [1370,729], [1377,737], [1381,739], [1447,804], [1449,804], [1454,810], [1457,811], [1476,832], [1489,843], [1508,863], [1511,864], [1519,873], [1522,874], [1527,881], [1530,882], [1536,889], [1539,890], [1545,898], [1555,907], [1558,908], [1561,913], [1569,919], [1573,925], [1600,950], [1611,964], [1616,968], [1622,969], [1625,975], [1629,977], [1635,985], [1639,986], [1665,1012], [1667,1016], [1671,1017], [1692,1037], [1695,1042], [1698,1043], [1709,1055], [1712,1056], [1715,1060], [1715,1071], [1719,1080], [1920,1080], [1920,419], [1913,414], [1853,337], [1843,327], [1846,324], [1845,316], [1840,314], [1828,314], [1824,312], [1696,204], [1641,167], [1633,164], [1629,159], [1624,158], [1620,153], [1617,153], [1614,150], [1610,149], [1604,142], [1559,112], [1544,106], [1539,106], [1529,100], [1523,99], [1520,96], [1510,96], [1507,98], [1503,98], [1499,101], [1496,101], [1492,104], [1485,105], [1464,112], [1461,111], [1428,111], [1416,103], [1410,103], [1403,100], [1399,96], [1390,95], [1381,90], [1363,86], [1354,80], [1338,76], [1333,72], [1299,61], [1297,59], [1286,57], [1281,54], [1270,51], [1257,45], [1247,38], [1234,33], [1230,29], [1225,17], [1221,0], [629,0], [625,3], [622,3], [603,10], [537,28], [527,32], [518,31], [513,29], [503,29], [500,31], [500,41], [469,53], [391,97], [301,157], [185,247], [124,297], [110,310], [93,334], [93,340], [86,344], [85,349], [80,350], [78,352], [78,355], [64,369], [64,371], [58,377], [53,386], [47,390], [46,395], [40,400], [39,405], [32,410], [32,413], [25,418], [21,425], [12,435], [11,438]]];
/* the plates: how many of their pixels go to one of the photo. Their pivots are straight ahead, on the horizon */
const PER = { run: .72, apron: .72, plain: .72, puffs: .72, high: .84 };
const LEFT = 1029.4, RIGHT = 1024.75, ROUND = 2 * (LEFT + RIGHT);            // the desert, from its middle to either edge: it goes on as in a mirror, and after two of them it is the same again
const PAN = ROUND / 180, FAR = HUD.deg / RAD;                                // pixels to a degree of heading, near enough the 22 of the HUD; and to a radian, straight ahead
const TOP = 'rgb(120,148,174)';                                              // the sky over the upper edge of the airfield, which fades into it
const FOOT = 48;                                                             // the hills in the desert reach that far down below the horizon
const off180 = v => ((v + 540) % 360 + 360) % 360 - 180;
/* the two sheets of glass, and what they leave of the light */
const NEAR = [[751, 122], [855, 75.5], [872, 70], [905, 65.8], [956, 64.6], [1010, 65], [1050, 67.5], [1070, 70.5], [1184, 123], [1180, 190], [1180, 295.6], [757, 295.6], [756, 190]],
  FARTHER = [[779, 139.5], [870, 100.5], [905, 98.3], [956, 96.5], [1010, 96.5], [1040, 98], [1060, 100.5], [1072, 105.5], [1154, 140], [1152, 172], [1130, 295.6], [800, 295.6], [781, 170]], BELOW = [[790, 295.6], [1140, 295.6], [1125, 520], [805, 520]];
const outside = { id: 'outside_hud', view, kind: 'inst', name: 'OUTSIDE', deco, art, x: 0, y: 0, w: 1920, h: 1080,
  data(S) {
    const a = S.air, h = own.height(S), d = { on: a.alt > 9000 ? 'high' : 'land', y: noseAt({ m: own.hudMode(S) }), pitch: Math.round(a.pitch * 20) / 20, bank: r1(a.bank) };
    if (d.on === 'high') {                                                   // in the turn the clouds go by, and he with them
      const b = S.bogey, fight = a.scene === 'mag'; Object.assign(d, { turn: r2(a.hdg - (fight ? 328 : 112)), shot: S.fly ? 1 : 0, hit: S.gone ? 1 : 0, gone: S.gone ? 1 : 0 });
      return b && fight ? { ...d, bx: r2(off180(b.brg - a.hdg)), by: r2(Math.atan2(b.alt - a.alt, b.rng * 6076) / RAD), big: Math.round(80 / b.rng) / 1000 } : d;
    }
    const near = h < 30, land = a.scene === 'lnd';
    return { ...d, turn: r2(a.hdg - own.RUNWAY), h: h < 60 ? r1(h) : h < 300 ? Math.round(h) : Math.round(h / 4) * 4, run: near ? 1 : 0, strip: h > 1 && (land ? S.away : a.scene === 'to' && h < 420) ? 1 : 0, off: land ? 0 : 1 };
  },
  smooth: { pitch: 7, bank: 7, y: 4, turn: 7, run: 3, strip: 1.5, h: 6, shot: 3, hit: 9, gone: .65, bx: 6, by: 6 },
  draw(c, d, A) {
    c.save(); c.beginPath(); VIEW.forEach(P => trace(c, P)); c.clip(); if (Math.abs(d.bank) > .5) c.imageSmoothingQuality = 'low';
    const put = (id, x, y, sx, sy, alpha = 1) => { const p = art.sprites[id]; if (p) A.put(id, { dx: x - p[6], dy: y - p[7], sx: sx / PER[id], sy: sy / PER[id], alpha }); };
    const band = (y0, y1, f) => { c.save(); c.beginPath(); c.rect(-2600, y0, 5200, y1 - y0); c.clip(); f(); c.restore(); };
    c.translate(HUD.x, d.y); c.rotate(-d.bank * RAD); c.translate(0, d.pitch * HUD.deg);
    if (d.on === 'high') { put('high', -d.turn * HUD.deg, 0, 1, 1); him(c, d, A); }
    else {
      const run = Math.min(1, d.run * 1.02), side = off180(d.turn);
      if (run < .995) {                                                      // the lower you are, the wider the ground lies
        const X = -((d.turn * PAN % ROUND) + ROUND) % ROUND, wide = 1 + (clamp(1500 / Math.max(d.h, 1), 1, 3.4) - 1) * (1 - ramp(Math.abs(side), 40, 85)), deep = clamp(d.h / 1500, 1, 1.35);
        const row = (s, sy) => { for (let m = -2; m <= 2; m++) for (const [at, way] of [[0, 1], [2 * RIGHT, -1]]) { const x = x0 + s * (m * ROUND + at), l = x - s * (way > 0 ? LEFT : RIGHT), r = x + s * (way > 0 ? RIGHT : LEFT); if (r > -1350 && l < 1350) put('plain', x, 0, s * way * 1.0008, sy); } };
        const x0 = X > -ROUND / 2 ? X : X + ROUND, g = c.createLinearGradient(0, -1100, 0, -340); g.addColorStop(0, 'rgb(76,132,176)'); g.addColorStop(1, 'rgb(97,157,190)'); c.fillStyle = g; c.fillRect(-1700, -1700, 3400, 1720);
        if (d.pitch > 8 || Math.abs(d.bank) > 5) for (let i = 0; i < (Math.abs(d.bank) > 20 ? 4 : 1); i++) for (const m of [-2, -1, 0, 1, 2]) { const x = x0 + m * ROUND / 2 + [700, 1500, 300, 1100][i]; if (Math.abs(x) < 2500) put('puffs', x, -465 - 190 * i, i % 2 ? -1 : 1, 1, .95); }      // over its upper edge some more of its clouds
        band(-399, FOOT, () => row(1, 1)); band(FOOT - .5, 1700, () => { c.translate(0, FOOT * (1 - deep)); row(wide, deep); });
        if (d.strip > .01 && Math.abs(side) < 70) strip(c, d, A, -side * HUD.deg);
      }
      if (run > .005) {
        c.globalAlpha = run; const k = 1 + Math.min(1.7, d.h / 15), X = -side * HUD.deg;     // off the wheels the ground opens under you, until the desert takes over
        c.fillStyle = TOP; c.fillRect(-1700, -1700, 3400, 1720);
        const yard = (x, wide, sy) => Math.abs(x) < 2300 && put('apron', x, 0, wide, sy);
        const parked = Math.abs(X) > 1700 && side > 0, all = sy => { yard(X - 2101, 1, sy); yard(X + 2020 - 7920, 1, sy); yard(X - 2101 + 7920, 1, sy); if (!parked) yard(X + 2020, 1, sy); if (Math.abs(X) < 2200) put('run', X, 0, 1, sy); if (parked) yard(X + 2020, 1.22, sy); };      // heading 340, where it parks again: over all of the view
        if (k < 1.02) all(1); else { band(-1700, 5, () => all(1)); band(4.5, 1700, () => { c.translate(0, 5 * (1 - k)); all(k); }); }
        c.globalAlpha = 1;
      }
    }
    c.restore();
    c.save(); c.globalCompositeOperation = 'multiply'; const tint = (ink, ...P) => { c.beginPath(); P.forEach(p => trace(c, p)); c.fillStyle = ink; c.fill('evenodd'); };
    c.beginPath(); VIEW.forEach(P => trace(c, P)); c.clip(); tint('rgb(204,207,224)', NEAR, FARTHER); tint('rgb(171,181,207)', FARTHER); tint('rgb(201,208,221)', BELOW); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(30,42,56,.28)'; c.fillRect(800, 295, 330, 1.3); c.restore();
    for (const id of ['canL', 'canR', 'glassF', 'dashL', 'dashR']) A.put(id);
  },
  read: S => S.air.alt > 9000 ? 'over the clouds' : own.airborne(S) ? 'the desert' : 'the airfield' };
/* The runway you come back to, 2400 m long and 60 wide as the ILS has it (own.hudPicture draws the same one in green). The cut-out is a DCS runway seen from the approach, its edges
   made upright: a line across it at the row y of that picture, 380 being its horizon, was 787 * 255 / (y - 380) m away, and its beginning 787 m. So each strip of it goes to where it belongs. */
function strip(c, d, A, X) {
  const p = art.sprites.rwy, H = d.h * .3048 + 3.4; if (!p || H < 5) return;
  const D = H / Math.tan(3 * RAD), near = d.off ? -900 + d.h * 2.6 : Math.max(H * 2, D - 300) + ramp(Math.abs(X), 200, 1200) * 1500, F = FAR * H; c.save(); c.globalAlpha *= d.strip;
  for (let y1 = F / (near + 2400), y2; y1 < 1250; y1 = y2) {
    y2 = Math.max(y1 + 2, y1 * 1.07); const row = y => 787 * 255 / Math.max(300, F / y - near + 787), r1 = row(y1), r2 = Math.min(312, row(y2)); if (r1 > 311) break;
    if (row(y2) > 312) y2 = F / (near - 787 + 787 * 255 / 312);
    const k = 270 / 249, sy = (y2 - y1) / Math.max(1e-3, (r2 - r1) * k), w1 = y1 * 30 / H, w2 = y2 * 30 / H, w = (w1 + w2) / 2, m = (y1 + y2) / 2;
    for (const e of [-1, 1]) {                                               // each half leans with its edge
      c.save(); c.beginPath(); c.rect(X + (e < 0 ? -w2 * 2.2 : 0), y1 - .3, w2 * 2.2, y2 - y1 + .6); c.clip(); c.transform(1, 0, e * (w2 - w1) / (y2 - y1), 1, X - e * (w2 - w1) / (y2 - y1) * m, 0);
      A.put('rwy', { dx: -p[6], dy: y1 - (r1 - 63) * k * sy - p[7], sx: w / 80, sy }); c.restore();
    }
  }
  c.restore();
}
/* The one the Magic is for: a jet from behind, small, and then the hit and the smoke of the missile. The circle of the HUD goes round the same place, so he does not turn with the horizon */
function him(c, d, A) {
  if (d.bx === undefined || Math.abs(d.bx) > 40) return;
  c.translate(0, -d.pitch * HUD.deg); c.rotate(d.bank * RAD); const x = d.bx * HUD.deg, y = (d.pitch - d.by) * HUD.deg, put = (id, s, alpha) => { const p = art.sprites[id]; if (p && alpha > .01) A.put(id, { dx: x - p[6], dy: y - p[7], sx: s, sy: s, alpha }); };
  const burst = Math.min(1, d.gone * 2.4);
  for (let i = 0; i < 3; i++) put('smoke', .55, Math.max(d.shot * .8, d.hit * (1 - ramp(d.gone, .55, 1))));      // it is thin 
  if (d.hit < .9) put('bogey', d.big, .9 * (1 - d.hit)); put('boom', .12 + burst * .32, d.hit * (1 - ramp(d.gone, .3, .8)));
}

/* ============================================================
   THE PANEL UNDER IT, ONLY TO LOOK RIGHT
   Three or four pixels are a mark here. The faces are this photo's own with the needles taken off (tools/photos/m2000/hud-clean.jpg);
   the angles were read off the marks. Ball, drum and compass are drawn, as nothing in the photo shows them another way.
   ============================================================ */
const box = (id, name, x, y, w, h, more) => ({ id: id + '_hud', view, kind: 'inst', name, deco, art, x, y, w, h, read: () => '', ...more });
const WHITE = 'rgb(188,187,181)', ink = (c, col, w, ...P) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const area = (c, col, ...P) => { c.fillStyle = col; c.beginPath(); trace(c, P); c.fill(); };
const KT = [[0, 0], [50, 7], [100, 49], [150, 90], [200, 122], [300, 185], [400, 234], [500, 270], [600, 300], [700, 326], [800, 351]];
const NR = [[0, 227], [10, 252], [20, 274], [30, 298], [40, 321], [50, 346], [60, 372], [70, 395], [80, 419], [90, 446], [100, 467], [110, 495]];
const TT = [[0, 250], [1, 271], [2, 294], [3, 315], [4, 338], [5, 361], [6, 383], [7, 405], [8, 428], [9, 452], [10, 471]];
const VS = [[-6, 90], [-5, 111], [-4, 131], [-3, 155], [-2, 180], [-1, 223], [0, 270], [1, 317], [2, 360], [3, 385], [4, 409], [5, 429], [6, 450]];
const hand = (c, x, y, deg, ...parts) => { c.save(); c.translate(x, y); c.rotate(deg * RAD); for (const [r0, r1, w] of parts) area(c, 'rgb(196,196,190)', [-w, -r0], [-w, -r1 + w], [0, -r1], [w, -r1 + w], [w, -r0]); c.restore(); };
const round = v => [r2(Math.sin(v * RAD)), r2(Math.cos(v * RAD))], back = (s, k) => Math.atan2(s, k) / RAD;
const wheel = { ink: '#b4b2ab' };

const asi = box('asi', 'AIRSPEED', 452, 966, 98, 98, { data: S => ({ a: r1(angleOf(KT, clamp(S.air.ias, 0, 800))) }), smooth: { a: 5 }, draw(c, d, A) { A.face('asi'); hand(c, 500.5, 1016, d.a, [-6, 21, 1.6], [28, 45, 1.7]); } });
const alt = box('alt', 'ALTIMETER', 574, 968, 98, 98, { data: S => { const f = Math.max(0, S.air.alt), [s, k] = round(f * .36); return { t: Math.floor(f / 10000), k: Math.floor(f / 1000) % 10, h: Math.floor(f / 100) % 10, s, c: k }; }, smooth: { s: 8, c: 8 },
  draw(c, d, A) {
    A.face('alt'); if (d.t) counter(c, String(d.t), [601.6, 1004.6], [601.6, 1004.6], 5, 8.6, wheel); else { c.save(); c.beginPath(); c.rect(598.6, 1000.4, 6.4, 9.6); c.clip(); for (let i = -1; i < 4; i++) ink(c, WHITE, 1.7, [596, 1006 + i * 4.4], [608, 996 + i * 4.4]); c.restore(); }
    counter(c, String(d.k), [614.8, 1005.4], [614.8, 1005.4], 5.8, 9.4, wheel); counter(c, d.h + '00', [633.6, 1004.8], [646.6, 1004.4], 5, 8.8, wheel); hand(c, 622.4, 1016.6, back(d.s, d.c), [23, 38.5, 1.7]);
  } });
const vsi = box('vsi', 'VERTICAL SPEED', 566, 884, 66, 68, { data: S => ({ v: Math.round(S.air.vs / 20) / 50 || 0 }), smooth: { v: 5 }, draw(c, d, A) { A.face('vsi'); A.put('vN', { rot: angleOf(VS, clamp(d.v, -6, 6)) - 180 }); } });
const n1 = box('n1', 'N', 1338, 844, 82, 76, { data: S => ({ n: r1(own.n1(S)) }), smooth: { n: 6 }, draw(c, d, A) { A.face('n'); const f = Math.floor(d.n + .05), s = String(f % 100).padStart(2, '0'); if (f > 99) counter(c, '1', [1367.4, 905.6], [1367.4, 905.6], 4, 7.6, { ink: '#a3a19b' }); counter(c, s, [1373.2, 905.6], [1383.2, 905.2], 4.6, 7.8, { ink: '#a3a19b' }); A.put('nN', { rot: angleOf(NR, d.n) - 446.5 }); } });
const tt7 = box('tt7', 'Tt7', 1338, 928, 76, 58, { data: S => ({ t: r2(own.tt7(S) / 100) }), smooth: { t: 5 }, draw(c, d, A) { A.face('tt7'); A.put('tN', { rot: angleOf(TT, clamp(d.t, 0, 10)) - 403.8 }); } });

/* figures on ball and card: strokes on a grid 4 wide and 6 high */
const PEN = { 0: 'M2 0C4.6 0 4.6 6 2 6S-.6 0 2 0', 1: 'M2 0V6', 2: 'M.2 1.6C.6 -.8 4 -.4 3.6 2C3.4 3.2 1.4 4 .2 6H3.9', 3: 'M.4 .3C4 -1 4.4 2.6 1.6 2.8C5 2.8 4.6 6.4 1.6 6C.9 6 .4 5.6 .1 5', 4: 'M1.9 0L.1 4.2H4M3 2.9V6', 5: 'M3.6 0H.8L.4 2.6C2 1.6 4.2 2.4 3.9 4.2C3.6 6.4 .8 6.6 .1 5', 6: 'M3 0C1.4 1.4 -.2 3.6 .3 4.8C1 6.6 4 6.2 3.8 4.1C3.6 2.2 1 2.2 .4 3.8', 7: 'M.1 0H3.9L1.4 6', 8: 'M2 0C4.2 0 4 2.8 2 2.8S-.2 0 2 0M2 2.8C4.8 2.8 4.6 6 2 6S-.8 2.8 2 2.8', 9: 'M3.7 2C3.4 3.8 .4 3.8 .2 2C0 -.4 3.6 -.6 3.8 1.6C3.9 3 2.6 5 1.2 6', N: 'M0 6V0L4 6V0', E: 'M3.8 0H.2V6H3.8M.2 2.9H3.2', S: 'M3.6 .9C3 -.4 .4 -.4 .3 1.4C.2 3.2 3.9 2.6 3.9 4.6C3.8 6.4 .8 6.4 .1 5', W: 'M-.2 0L1 6L2 .4L3 6L4.2 0' }, pens = {};
const pen = ch => pens[ch] || (pens[ch] = typeof Path2D === 'undefined' ? null : new Path2D(PEN[ch]));
const named = h => ({ 0: 'N', 9: 'E', 18: 'S', 27: 'W' })[h] || String(h);
function write(c, s, w, h, gap, lw) { [...s].forEach((ch, i) => { const p = pen(ch); if (!p) return; c.save(); c.translate((i - (s.length - 1) / 2) * (w + gap) - w / 2, -h / 2); c.scale(w / 4, h / 6); c.lineWidth = lw * 5 / (w / 4 * 5 + h / 6 * 5) * 2; c.stroke(p); c.restore(); }); }

/* The main horizon: a ball of 54 pixels seen from 10 degrees above, its lines meant for 10 and 12 apart, behind a round window. Fitted to the lines of the photo */
const adi = box('adi', 'MAIN HORIZON', 660, 814, 116, 122, {
  data: S => own.adiOn(S) ? { on: 1, p: r1(S.air.pitch), b: r1(S.air.bank), s: round(own.hdgShown(S))[0], c: round(own.hdgShown(S))[1] } : { on: 0, p: 0, b: 0, s: 0, c: 1 }, smooth: { p: 6, b: 6, s: 6, c: 6 },
  draw(c, d, A) {
    const X = 720.6, Y = 874, R = 54.4, hdg = back(d.s, d.c), kb = Math.cos(d.b * RAD), sb = Math.sin(d.b * RAD), T = 10.6 * RAD;
    const P = (lat, lon) => { const f = lat * 1.2 * RAD, l = (lon - hdg) * 1.3 * RAD, p = d.p * 1.2 * RAD; let x = Math.cos(f) * Math.sin(l), y = Math.sin(f), z = Math.cos(f) * Math.cos(l); [y, z] = [y * Math.cos(p) - z * Math.sin(p), y * Math.sin(p) + z * Math.cos(p)]; [x, y] = [x * kb - y * sb, x * sb + y * kb]; [y, z] = [y * Math.cos(T) - z * Math.sin(T), y * Math.sin(T) + z * Math.cos(T)]; return [X + x * R, Y - y * R, z]; };
    const run = (L, col, w) => { let on = false; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const q of L) { if (q[2] > .04) { on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; } else on = false; } c.stroke(); };
    A.face('adiF'); c.save(); c.beginPath(); c.rect(660, 814, 115.6, 122); c.clip(); c.save(); c.beginPath(); c.ellipse(720.8, 875.6, 54.6, 50.2, 0, 0, 7); c.clip();
    let g = c.createRadialGradient(712, 852, 8, 720, 874, 60); g.addColorStop(0, 'rgb(52,58,71)'); g.addColorStop(1, 'rgb(40,45,55)'); c.fillStyle = g; c.fillRect(660, 814, 120, 122);
    const H = []; for (let l = -69; l <= 69; l += 3) { const q = P(0, hdg + l); if (q[2] > 0) H.push(q); } if (H.length > 1) { const a = H[0], b = H[H.length - 1], n = P(4, hdg), s = P(-4, hdg), m = Math.hypot(s[0] - n[0], s[1] - n[1]) || 1, u = (s[0] - n[0]) / m * 200, v = (s[1] - n[1]) / m * 200; area(c, 'rgb(19,15,14)', ...H, [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]); }
    const mid = Math.round(hdg / 10) * 10, UP = 'rgba(158,164,176,.82)', LOW = 'rgba(142,139,133,.75)', across = a => { const L = []; for (let l = -80; l <= 80; l += 5) L.push(P(a, mid + l)); return L; };
    for (let a = -70; a <= 70; a += 10) if (a) run(across(a), a > 0 ? UP : LOW, 1);
    for (let l = mid - 70; l <= mid + 70; l += 10) { const big = l % 30 === 0; for (let a = -75; a < 75; a += 10) if (!(big && (a === 15 || a === -15 || a === 45 || a === -45))) run([P(a - 2.6, l), P(a + 2.6, l)], a > 0 ? UP : LOW, 1.05);
      if (big) for (const a of [15, -15, 45]) { const q = P(a, l), r = P(a, l + 4), v = P(a + 4, l); if (q[2] < .3) continue; c.save(); c.transform((r[0] - q[0]) / 4, (r[1] - q[1]) / 4, (q[0] - v[0]) / 4, (q[1] - v[1]) / 4, q[0], q[1]); c.strokeStyle = a > 0 ? 'rgb(170,175,184)' : 'rgb(152,149,143)'; c.lineCap = 'round'; write(c, named(((l / 10) % 36 + 36) % 36), 3.1, 5.6, 1.4, 1.1); c.restore(); } }
    run(across(0), 'rgb(190,190,184)', 2.3);
    if (!d.on) { c.save(); c.beginPath(); c.rect(660, 846, 122, 8.4); c.clip(); c.fillStyle = 'rgb(150,152,150)'; c.fillRect(660, 846, 122, 9); for (let x = 657; x < 780; x += 10.2) area(c, 'rgb(142,50,40)', [x, 855], [x + 8.8, 845.6], [x + 13.8, 845.6], [x + 5, 855]); c.restore(); }
    ink(c, 'rgba(150,142,146,.8)', 1.2, [721.6, 826], [721, 880]); c.restore();
    area(c, 'rgb(139,132,132)', [692, 880.4], [709, 881.4], [709, 885.4], [692, 884.6]); area(c, 'rgb(147,133,133)', [734.4, 881.8], [754.6, 879.6], [754.6, 883.8], [734.4, 885.6]);
    c.save(); c.translate(720.6, 876); c.scale(1, .95); c.rotate(d.b * RAD); area(c, 'rgb(156,152,148)', [-4.4, 43.4], [4.4, 43.4], [1, 54.6], [-.8, 54.6]); c.restore(); c.restore();
  } });
/* the small one: a drum behind a little airplane; its striped flag is there without power */
const sadi = box('sadi', 'STANDBY HORIZON', 704, 974, 82, 72, { data: S => { const on = own.sadiOn(S); return { p: on ? r1(clamp(S.air.pitch, -60, 60)) : 0, b: on ? r1(S.air.bank) : 0, f: own.sadiFlag(S) }; }, smooth: { p: 6, b: 6 },
  draw(c, d) {
    const U = 1.05; c.save(); c.beginPath(); c.moveTo(712, 1041.6); c.lineTo(712, 994); c.quadraticCurveTo(724, 978.6, 745.4, 978.2); c.quadraticCurveTo(766, 978.6, 779, 994); c.lineTo(779, 1041.6); c.closePath(); c.clip(); c.fillStyle = 'rgb(17,16,17)'; c.fillRect(704, 974, 82, 72);
    c.translate(745.5, 1018.6); c.rotate(d.b * RAD); let g = c.createLinearGradient(0, -40, 0, -26); g.addColorStop(0, 'rgb(38,39,48)'); g.addColorStop(1, 'rgb(43,47,54)'); c.fillStyle = g; c.fillRect(-30.6, -60, 61.4, 60); c.beginPath(); c.rect(-30.6, -27.4, 61.4, 60); c.clip();
    const h = d.p * U; c.fillStyle = 'rgb(47,52,62)'; c.fillRect(-31, -28, 62, 62); c.fillStyle = 'rgb(22,18,18)'; c.fillRect(-31, h, 62, 120); c.fillStyle = 'rgb(140,142,146)';
    for (const a of [10, 20, 30, 40, 50, -10, -20, -30, -40]) { const y = h - a * U; c.globalAlpha = a > 0 ? 1 : .55; for (const [x, w] of [[-26, 5], [-7, 3.6], [8.6, 3.2], [26, 4.4]]) { c.fillRect(x - w, y - .5, 2 * w, 1); if (a > 0) c.fillRect(x - .5, y - 3.4, 1, 6.8); } c.save(); c.translate(-15.4, y); c.strokeStyle = 'rgb(176,176,174)'; c.lineCap = 'round'; write(c, String(Math.abs(a) / 10), 3.6, 6.2, 0, 1); c.restore(); } c.globalAlpha = 1;
    c.fillStyle = 'rgb(182,181,176)'; c.fillRect(-31, h - 1, 62, 2); c.fillRect(-16.6, h, 2.8, 2.6); c.fillRect(15.4, h, 2.8, 2.6); c.restore();
    c.fillStyle = 'rgb(170,168,164)'; c.fillRect(722.6, 1016.4, 14.6, 2.9); c.fillRect(753.6, 1016.4, 14.4, 2.9); c.fillRect(743.8, 1016.2, 3.4, 3.2);
    if (d.f) { c.save(); c.beginPath(); trace(c, [[711.6, 997.6], [719.6, 997.8], [720, 1000], [717, 1007], [710, 1021], [704.4, 1033], [704, 1022], [708, 1009]]); c.clip(); c.fillStyle = 'rgb(152,56,42)'; c.fillRect(702, 995, 22, 42); c.fillStyle = 'rgb(24,22,22)'; for (const y of [1001.6, 1006.2, 1011.6, 1017, 1023]) c.fillRect(702, y, 22, 1.9); c.restore(); }
  } });
/* the HSI: a card with the heading, a wide hand and a thin one, four wheels, and red flags */
const hsi = box('hsi', 'HSI', 1152, 960, 140, 120, { data: S => { const h = own.hsiPicture(S), [cs, cc] = round(h.card), [bs, bc] = round(h.brg - h.card); return { cs, cc, bs, bc, t: h.dist, f: h.flag }; }, smooth: { cs: 6, cc: 6, bs: 6, bc: 6 },
  draw(c, d, A) {
    const X = 1221.4, Y = 1026, card = back(d.cs, d.cc), brg = back(d.bs, d.bc), INK = 'rgb(160,157,150)'; A.face('hsi');
    if (d.f) { c.fillStyle = 'rgb(140,28,28)'; c.fillRect(1187, 1028, 20.4, 3); c.fillRect(1231.6, 1027.6, 16.6, 4); c.fillRect(1212.6, 1037.4, 15, 5); }
    counter(c, d.t, [1194.8, 999.6], [1244.2, 999.8], 6.4, 10, { ink: '#a9a69e' }); ink(c, 'rgb(128,125,120)', 1.3, [1184.4, 1012], [1231, 1012]); c.fillStyle = INK; c.beginPath(); c.arc(1235, 1010.6, 1.3, 0, 7); c.fill();
    c.save(); c.translate(X, Y); c.scale(1, .94); c.lineCap = 'butt';
    for (let a = 0; a < 360; a += 5) { const t = (a - card) * RAD, s = Math.sin(t), q = -Math.cos(t), n = a % 10 ? 60 : 56.4; ink(c, 'rgb(136,130,126)', a % 10 ? .9 : 1.15, [s * n, q * n], [s * 66.4, q * 66.4]);
      if (a % 30 === 0) { c.save(); c.rotate(t); c.translate(0, -49.4); c.lineCap = 'round'; c.strokeStyle = INK; write(c, named(a / 10), 5, 7.6, 1.9, 1.3); c.restore(); } }
    c.rotate(brg * RAD); ink(c, 'rgb(178,176,168)', 1.8, [0, -5], [0, -58]); ink(c, 'rgb(178,176,168)', 1.8, [0, 5], [0, 57]); area(c, 'rgb(178,176,168)', [-2.4, -50], [0, -60], [2.4, -50]);
    ink(c, 'rgb(158,156,150)', 1, [-5.4, 60], [-5.4, -45]); ink(c, 'rgb(158,156,150)', 1, [5.4, 60], [5.4, -45]); ink(c, 'rgb(158,156,150)', 1.2, [-7.2, -45.4], [0, -55.4], [7.2, -45.4], [-7.2, -45.4]); c.restore();
  } });
/* the switches of other pictures that show here, in the positions the photo does not have: from the photo ftop, laid over this one */
const other = (id, x, y, home, more = {}) => box(id, id, x - 24, y - 24, 48, 52, { data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (d.at === home) return; const p = art.sprites[id + '_' + d.at]; if (!p) return; if (more.ring) { c.strokeStyle = 'rgb(196,197,196)'; c.lineWidth = 2; c.beginPath(); c.arc(x + .2, y + .8, 16.2, .32 * Math.PI, .62 * Math.PI); c.stroke(); } A.put(id + '_' + d.at, { dx: x - p[6], dy: y - p[7] }); } });
const eo = box('eo', 'DECOYS', 1298, 628, 28, 28, { data: () => ({}), draw(c, d, A) { A.face('eo'); } });
const bingo = box('bingo', 'BINGO', 1446, 944, 46, 36, { data: S => ({ b: S.sw.bingoSel }), draw(c, d) { if (d.b === '28') return; c.fillStyle = 'rgb(22,21,20)'; c.fillRect(1451, 957, 8, 10); c.fillRect(1472.4, 957, 7.6, 10); counter(c, d.b, [1455, 962], [1476.2, 962], 4.6, 7.4, { ink: '#8f8d87' }); } });

export const gauges = [
  outside, hud({ id: 'hud', view, name: 'HUD' }),
  vtb({ id: 'vtb_hud', view, deco }), rwr({ id: 'rwr_hud', view, deco }), engLts({ id: 'engLts_hud', view, deco }), fuelFlow({ id: 'ff_hud', view, deco }), fuelPanel({ id: 'fuelQ_hud', view, deco }), panneLts({ id: 'panne_hud', view, deco }), repeater({ id: 'repeater_hud', view, deco }),
  adi, vsi, asi, alt, sadi, hsi, n1, tt7, eo, bingo, other('hudAlt', 1063.3, 852.6, 'h', { ring: true }), other('radAltPower', 1062.6, 930, 'on', { ring: true }), other('spinSw', 578.6, 861, 'norm'),
];
