/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · HEAD-UP DISPLAY
   The symbols on the glass are glass.js. The rest is here, and most of it is WHAT IS OUTSIDE. The photo flies over clouds at
   17,500 ft, and the same photo is used parked, on the runway and on the approach, so behind the frame lie other DCS pictures
   (tools/photos/m2000/hud-*.jpg, cut by tools/instruments/m2000/hud-plates.py from Chuck's F-15E and F-16C guides), with jets, words, glass and
   frame taken off them. Far away it is always the same desert, its mountains and its clouds. Near by it is a real airfield, kept as it looks from
   straight above and laid down row by row as it is from where you are: so the runway comes nearer, passes under you, and stands still when you do.
   Their horizon is where the HUD has its own, and they turn with the heading. Over them go the two sheets of glass and then the edge of the frame.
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
const PER = { apron: .72, plain: .72, puffs: .72, high: .84 };
const LEFT = 1021.4, RIGHT = 1016.75, ROUND = 2 * (LEFT + RIGHT);            // the desert, from its middle to either edge: it goes on as in a mirror, and after two of them it is the same again
const PAN = ROUND / 180, FAR = HUD.deg / RAD;                                // pixels to a degree of heading, near enough the 22 of the HUD; and to a radian, straight ahead
const FOOT = 48;                                                             // the hills in the desert reach that far down below the horizon
const off180 = v => ((v + 540) % 360 + 360) % 360 - 180;
/* ---------------- the ground ---------------- seen from above: X metres right of the middle of the runway, Z on from its first dash. Each picture: its size, its pixels to a metre
   across and along, the Z of its upper edge, and whether it goes on for ever. `begin` is the beginning of the runway with what lies before it, `tile` all the rest, `core` the middle of it close by */
const PAINT = [[38, 63], [186, 216], [284, 330]], EYE = 3.4, BARS = -76, END = 2250, WIDE = 2800, DEEP = 1100;
const MAP = { core: [688, 800, 40, 16, 38, 1], tile: [920, 300, 10, 6, 38, 1], begin: [736, 1821, 8, 3, 330, 0], taxi: [432, 460, 8, 5, -12, 0], field: [500, 750, 5, 5, 0, 1], slabs: [412, 600, 24, 12, 0, 1] };
let maps = null; const floors = {}, small = new Map(), sheetOf = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
/* taken off the sheet once, by way of the canvas that is about to be painted */
function unpack(c, A) {
  if (maps || typeof document === 'undefined') return maps; maps = {}; const wide = Math.max(300, c.canvas.width), high = Math.max(300, c.canvas.height);
  const take = (id, w, h, x0, y0, twice) => {
    const v = sheetOf(w, twice ? h * 2 : h), k = v.getContext('2d');
    for (let y = 0; y < h; y += high) for (let x = 0; x < w; x += wide) { const n = Math.min(wide, w - x), m = Math.min(high, h - y); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, m); c.beginPath(); c.rect(0, 0, n, m); c.clip(); A.put(id, { dx: -x0 - x, dy: -y0 - y }); for (const t of twice ? [0, h] : [0]) k.drawImage(c.canvas, 0, 0, n, m, x, y + t, n, m); c.clearRect(0, 0, n, m); c.restore(); }
    return maps[id] = v;
  };
  for (const id in MAP) { const p = art.sprites[id], [w, h, , , , on] = MAP[id]; if (p) take(id, w, h, p[6], p[7], on); }
  for (const id in PER) { const p = art.sprites[id]; if (p) take(id, p[2], p[3], p[4], p[5]); }
  const v = maps.taxiL = sheetOf(432, 460), k = v.getContext('2d'); k.translate(432, 0); k.scale(-1, 1); k.drawImage(maps.taxi, 0, 0); MAP.taxiL = MAP.taxi; return maps;
}
/* a plate, its pivot at x, y */
function lay(k, id, x, y, sx = 1, sy = 1) {
  const p = art.sprites[id], v = maps[id]; if (!p || !v) return; sx /= PER[id]; sy /= PER[id]; k.save(); k.translate(x, y); k.scale(sx, sy); k.drawImage(v, p[4] - p[6], p[5] - p[7]); k.restore();
}
/* the same picture i times half as wide and j times half as high, for far away */
function less(id, i, j) {
  if (!i && !j) return maps[id]; const key = id + i + j; if (small.has(key)) return small.get(key);
  const from = i ? less(id, i - 1, j) : less(id, i, j - 1), v = sheetOf(i ? Math.max(1, Math.round(from.width / 2)) : from.width, i ? from.height : Math.max(1, Math.round(from.height / 2))), k = v.getContext('2d');
  k.drawImage(from, 0, 0, from.width, from.height, 0, 0, v.width, v.height); small.set(key, v); return v;
}
/* one row of the screen, s pixels high at y: the ground from Z on for `len` metres, w pixels wide from x. With u only what is right of that part of the picture */
function row(k, id, y, s, x, w, Z, len, alpha, u = 0) {
  const [W, H, , kz, top, on] = MAP[id], n = len * kz; if (alpha < .01 || w < 1) return;
  const m = less(id, clamp(Math.floor(Math.log2(W / w) + .3), 0, 5), clamp(Math.floor(Math.log2(n / s) - .1), 0, 6)), q = m.height / (on ? 2 * H : H); let high = Math.max(n * q, 1.4), at = (top - Z - len / 2) * kz * q;
  if (on) { high = Math.min(high, H * q); at -= high / 2; at = ((at % (H * q)) + H * q) % (H * q); if (at + high > m.height) at -= H * q; } else { at = clamp(at - high / 2, 0, m.height - 1); high = Math.min(high, m.height - at); }
  k.globalAlpha = alpha; k.drawImage(m, m.width * u, at, m.width * (1 - u), high, x, y, w, s);
}
/* what is under you, from H metres up at Z: the runway X pixels to the side, or the concrete where it parks. `blur`: how far you go in a picture; `half` and `deep`: how much of it can be seen */
function floor(kind, H, Z, X, sand, way, blur, half, deep) {
  const f = floors[kind] ||= { v: sheetOf(WIDE, DEEP), key: '' }, key = [H, Z, X, sand, way, blur, half, deep].join(); if (key === f.key) return f.v; f.key = key;
  const k = f.v.getContext('2d'), mid = WIDE / 2 + X; k.globalAlpha = 1; k.clearRect(0, 0, WIDE, DEEP); k.save(); k.beginPath(); k.rect(WIDE / 2 - half, 0, 2 * half, deep); k.clip(); k.imageSmoothingQuality = 'low';
  for (let y = 1, s; y < deep; y += s) {
    s = y < 120 ? 1 : 2; const D0 = FAR * H / y, D1 = FAR * H / (y + s), D = FAR * H / (y + s / 2), px = (y + s / 2) / H, len = Math.max(D0 - D1, blur), z = Z + D1;
    if (kind === 'yard') { if (D0 > 46) continue; const w = 17.17 * px; for (let n = Math.floor((-half - X) / w); n * w < half - X; n++) row(k, 'slabs', y, s, mid + n * w, w + .5, z, len, 1); continue; }
    const seen = sand * (1 - ramp(D, 450, 1500)); if (seen > .01 && !(way > .99 && z > 40 && 40 * px > half + Math.abs(X))) { const w = 100 * px; for (let n = Math.floor((-half - X) / w); n * w < half - X; n++) row(k, 'field', y, s, mid + n * w, w + .5, z + n * 53, len, seen); }
    if (way < .01 || Math.abs(X) > 2600) continue;
    if (z + len > 285 && z < END) row(k, 'tile', y, s, mid - 46 * px, 92 * px, z, len, way);
    if (z < 330 && z + len > -277 && len < 500) row(k, 'begin', y, s, mid - 46 * px, 92 * px, z, len, way);
    if (z < -12 && z + len > -104 && len < 200) { row(k, 'taxi', y, s, mid + 46 * px, 54 * px + .5, z, len, way); row(k, 'taxi', y, s, mid + 100 * px, 400 * px, z, len, way, .86); row(k, 'taxiL', y, s, mid - 100 * px, 54 * px + .5, z, len, way); row(k, 'taxi', y, s, mid - 500 * px, 400 * px + .5, z, len, way, .86); }
    if (D < 55 && z > -27) {                                                 // close by its slabs are sharper; not where there is paint on them
      const near = way * (1 - ramp(D, 26, 55)) * ramp(z, -27, -20), bare = near * PAINT.reduce((n, [a, b]) => n * (1 - ramp(z, a - 6, a - 2) * (1 - ramp(z, b + 1, b + 5))), 1);
      for (const x of [-25.75, 8.58]) row(k, 'slabs', y, s, mid + x * px, 17.17 * px, z, len, bare); row(k, 'core', y, s, mid - 8.6 * px, 17.2 * px, z, len, near);
    }
  }
  k.globalAlpha = .5; if (deep > 130) k.drawImage(f.v, 0, 120, WIDE, deep - 121, 0, 121, WIDE, deep - 121);      // no steps where two rows meet
  if (kind === 'yard') { k.globalAlpha = 1; k.globalCompositeOperation = 'destination-out'; for (const e of [-1, 1]) { const g = k.createLinearGradient(mid + e * 960, 0, mid + e * 1200, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); k.fillStyle = g; k.fillRect(e > 0 ? mid + 960 : 0, 0, e > 0 ? WIDE * 2 : Math.max(0, mid - 960), DEEP); } k.globalCompositeOperation = 'source-over'; }
  k.restore(); return f.v;
}
/* How far along the runway you are. On the approach the ILS says so: its beam leads to a spot 300 m on from the bars. On the ground it is what you have rolled since you got there */
const gone = { t: -1, z: 0, way: 0, on: '' };
function along(S, h) {
  const a = S.air, on = a.scene === 'lnd' ? 'lnd' : a.scene === 'to' ? 'to' : '', dt = S.t - gone.t; if (gone.on !== on || dt < 0 || dt > 60) Object.assign(gone, { on, z: on === 'lnd' ? BARS + 235 : on === 'to' && h < 1 ? -60 : 600, way: 0 }); gone.t = S.t;
  if (on === 'lnd' && h > 1) return gone.z = BARS + 300 - (h * .3048 + EYE) / Math.tan(3 * RAD);
  const m = a.ias * .5144 * clamp(dt, 0, 1); gone.way = (gone.way + m) % 50; gone.z += m * Math.max(0, Math.cos((a.hdg - own.RUNWAY) * RAD));      // only what of it is along the runway
  while (gone.z > 1250) gone.z -= 50; return gone.z;                         // which is the same every fifty metres: however long you take, you do not run off its end
}

/* all of it as it is straight ahead and level, k's middle on the horizon: `half` to either side, `down` under it. Three photos look out on this one */
function world(k, d, half, down) {
  if (d.on === 'high') { const x = -d.turn * HUD.deg; if (Math.abs(x) < 1600) lay(k, 'high', x, 0); return; }
  const side = off180(d.turn), X = -((d.turn * PAN % ROUND) + ROUND) % ROUND, wide = 1 + (clamp(1500 / Math.max(d.h, 1), 1, 3.4) - 1) * (1 - ramp(Math.abs(side), 40, 85)), deep = clamp(d.h / 1500, 1, 1.35);      // the lower you are, the wider the ground lies
  const band = (y0, y1, f) => { k.save(); k.beginPath(); k.rect(-2600, y0, 5200, y1 - y0); k.clip(); f(); k.restore(); }, end = half + 370;
  const go = (s, sy) => { for (let m = -2; m <= 2; m++) for (const [at, way] of [[0, 1], [2 * RIGHT, -1]]) { const x = x0 + s * (m * ROUND + at), l = x - s * (way > 0 ? LEFT : RIGHT), r = x + s * (way > 0 ? RIGHT : LEFT); if (r > -end && l < end) lay(k, 'plain', x, 0, s * way * 1.003, sy); } };
  const x0 = X > -ROUND / 2 ? X : X + ROUND, g = k.createLinearGradient(0, -1100, 0, -340); g.addColorStop(0, 'rgb(76,132,176)'); g.addColorStop(1, 'rgb(97,157,190)'); k.fillStyle = g; k.fillRect(-1700, -1700, 3400, 1720);
  k.globalAlpha = .95; if (d.pitch > 8 || Math.abs(d.bank) > 5) for (let i = 0; i < (Math.abs(d.bank) > 20 ? 4 : 1); i++) for (const m of [-2, -1, 0, 1, 2]) { const x = x0 + m * ROUND / 2 + [700, 1500, 300, 1100][i]; if (Math.abs(x) < 2500) lay(k, 'puffs', x, -465 - 190 * i, i % 2 ? -1 : 1, 1); } k.globalAlpha = 1;      // over its upper edge some more of its clouds
  const H = r2(d.h * .3048 + EYE), at = r1(-side * HUD.deg), sand = r2(1 - ramp(d.h, 160, 480)), way = r2(d.strip * (1 - ramp(Math.abs(side), 22, 40) * (d.h > 1 ? 1 : 0)));
  band(-399, FOOT, () => go(1, 1)); band(FOOT - .5, sand > .99 ? Math.max(60, FAR * H / 440) : 1700, () => { k.translate(0, FOOT * (1 - deep)); go(wide, deep); });
  if (sand < .01 && way < .01) return;
  k.drawImage(floor('run', H, d.z, at, sand, way, r2(d.v * .1), half, down), -WIDE / 2, 0);
  if (d.run > .01) for (const x of [at - 2101, at + 2020 - 7920, at - 2101 + 7920, at + 2020]) if (Math.abs(x) < half + 1175) {      // where it parks, and the way to the runway
    k.globalAlpha = d.run; k.drawImage(floor('yard', H, d.yard, r1(x), 0, 0, r2(d.v * .1), half, down), -WIDE / 2, 0); lay(k, 'apron', x, 0, x > 0 && side > 60 ? 1.22 : 1); k.globalAlpha = 1;
  }
}
const looks = S => {
  const a = S.air, h = own.height(S), d = { on: a.alt > 9000 ? 'high' : 'land', pitch: Math.round(a.pitch * 20) / 20, bank: r1(a.bank) };
  if (d.on === 'high') return { ...d, turn: r2(a.hdg - (a.scene === 'mag' ? 328 : 112)) };                        // in the turn the clouds go by
  const land = a.scene === 'lnd', turn = r2(a.hdg - own.RUNWAY), sees = h < 500 || land && S.away && Math.abs(off180(turn)) < 80;
  return { ...d, turn, h: h < 60 ? r2(h) : h < 300 ? r1(h) : Math.round(h), z: sees ? r2(along(S, h)) : 0, v: sees ? Math.round(a.ias / 10) : 0, yard: h < 1 && Math.abs(off180(turn)) > 8 ? r2(gone.way) : 0, run: h < 2 && a.ias < 45 && !land ? 1 : 0, strip: h < 1 || (land ? S.away : h < 420) ? 1 : 0 };
};
/* past the upper and the lower edge of what there is it goes back again, as in a mirror */
const fold = (v, a, b, e) => { if (v > e) return Math.max(0, 2 * e - v); if (v >= a) return v; const n = b - a, m = (a - v) % (2 * n); return a + (m > n ? 2 * n - m : m); };
const EASE = { pitch: 7, bank: 7, turn: 7, run: 2, strip: 1.5 }, SAYS = S => S.air.alt > 9000 ? 'over the clouds' : own.airborne(S) ? 'the desert' : 'the airfield';
/* standing where it parks, and not on the runway */
export const parkedAt = S => !own.airborne(S) && S.air.ias <= 1.5 && Math.abs(off180(S.air.hdg - own.RUNWAY)) > 30;
/* The same through the windows of a photo that looks down into the cockpit. `cam`: the middle of its picture, its focal length, how many degrees it looks down. A row of the one is a row of
   the other, so it is bent into place row by row. With `parked` something else covers it while the jet stands; `over` is what lies on it */
export function lookout({ id, view, cam: [cx, cy, f, down], windows, box: [x, y, w, h], parked, over }) {
  const UP = 560, LOW = 1090, HALF = 1390, mine = { v: null, key: '' };
  return { id, view, kind: 'inst', name: 'OUTSIDE', deco: true, art, x, y, w, h, data: S => ({ ...looks(S), stand: parked && parkedAt(S) ? 1 : 0, ...(over ? over.data(S) : {}) }), smooth: { ...EASE, stand: 2.2 }, read: SAYS,
    draw(c, d, A) {
      if (!(d.stand > .995) && unpack(c, A)) {
        /* which way is down, as the camera has it: how far it looks down on the land, how far that leans, and how far aside of the nose it looks */
        const p = d.pitch * RAD, b = d.bank * RAD, t0 = down * RAD, n = [Math.sin(b) * Math.cos(p), Math.cos(b) * Math.cos(p), -Math.sin(p)], F = [0, Math.sin(t0), Math.cos(t0)], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], flat = u => u.map((q, i) => q - n[i] * dot(n, u));
        const tilt = Math.asin(clamp(dot(n, F), -1, 1)), lean = Math.atan2(n[0], n[1] * Math.cos(t0) - n[2] * Math.sin(t0)), a = flat([0, 0, 1]), q = flat(F), aside = Math.atan2(n[0] * (a[1] * q[2] - a[2] * q[1]) + n[1] * (a[2] * q[0] - a[0] * q[2]) + n[2] * (a[0] * q[1] - a[1] * q[0]), dot(a, q)) / RAD;
        const e = { ...d, turn: d.turn + aside, stand: 0 }, key = JSON.stringify(e), level = Math.abs(lean) < .01;
        if (!mine.v) mine.v = sheetOf(2 * HALF, UP + LOW);
        if (key !== mine.key) { mine.key = key; const k = mine.v.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, 2 * HALF, UP + LOW); k.translate(HALF, UP); k.imageSmoothingQuality = 'low'; world(k, e, HALF, LOW); }
        /* which rows and columns of its picture the windows need */
        const C = Math.cos(lean), Q = Math.sin(lean); let top = 1e9, foot = -1e9, l = 1e9, r = -1e9; for (const [u, v] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { const X = (u - cx) * C - (v - cy) * Q, Y = (u - cx) * Q + (v - cy) * C; top = Math.min(top, Y); foot = Math.max(foot, Y); l = Math.min(l, X); r = Math.max(r, X); }
        /* leaning, the rows go on a sheet of their own first, half as fine, and that is turned: a turn is quick, and so has the drawing to be */
        const s = 2, cs = Math.cos(tilt), sn = Math.sin(tilt), q2 = level ? 1 : .5; let k2 = c, x2 = 0, y2 = 0; c.save(); c.beginPath(); windows.forEach(P => trace(c, P)); c.clip('evenodd');
        if (level) c.translate(cx, cy); else { const wide = Math.ceil((r - l) * q2) + 2, high = Math.ceil((foot - top) * q2) + 4; if (!mine.r) mine.r = sheetOf(8, 8); if (mine.r.width < wide || mine.r.height < high) { mine.r.width = Math.max(mine.r.width, wide); mine.r.height = Math.max(mine.r.height, high); } k2 = mine.r.getContext('2d'); x2 = l; y2 = Math.floor(top); }
        k2.imageSmoothingQuality = 'low';
        for (let Y = Math.floor(top); Y < foot; Y += s) {
          const at = u => FAR * Math.tan(clamp(tilt + Math.atan(u / f), -.6, 1.4)), v0 = at(Y), v1 = at(Y + s), k = f / (FAR * (cs + (v0 + v1) / 2 / FAR * sn)), from = fold(v0, -(d.on === 'high' ? 470 : UP - 4), -210, LOW - 4) + UP;
          const L = l / k, R = r / k, big = Math.max(1, (R - L) / (2 * HALF)), half = (R - L) / 2 / big, X0 = clamp(HALF + (L + R) / 2 - half, 0, 2 * HALF - 2 * half);
          k2.drawImage(mine.v, X0, from, 2 * half, Math.max(1, Math.min(v1 - v0, UP + LOW - from)), level ? l : 0, (Y - y2) * q2, (r - l) * q2, s * q2);
        }
        if (!level) { c.translate(cx, cy); c.rotate(-lean); c.imageSmoothingQuality = 'low'; c.drawImage(mine.r, 0, 0, (r - l) * q2, (foot - y2) * q2, x2, y2, r - l, foot - y2); }
        c.restore();
      }
      if (over) over.draw(c, d, A);
    } };
}

/* the two sheets of glass, and what they leave of the light */
const NEAR = [[751, 122], [855, 75.5], [872, 70], [905, 65.8], [956, 64.6], [1010, 65], [1050, 67.5], [1070, 70.5], [1184, 123], [1180, 190], [1180, 295.6], [757, 295.6], [756, 190]],
  FARTHER = [[779, 139.5], [870, 100.5], [905, 98.3], [956, 96.5], [1010, 96.5], [1040, 98], [1060, 100.5], [1072, 105.5], [1154, 140], [1152, 172], [1130, 295.6], [800, 295.6], [781, 170]], BELOW = [[790, 295.6], [1140, 295.6], [1125, 520], [805, 520]];
const outside = { id: 'outside_hud', view, kind: 'inst', name: 'OUTSIDE', deco, art, x: 0, y: 0, w: 1920, h: 1080,
  data(S) {
    const a = S.air, d = { ...looks(S), y: noseAt({ m: own.hudMode(S) }) }; if (d.on !== 'high') return d;
    const b = own.man(S), down = own.gone(S) ? 1 : 0; Object.assign(d, { shot: own.flying(S) ? 1 : 0, hit: down, gone: down });                         // and he with them
    return b && a.scene === 'mag' ? { ...d, bx: r2(off180(b.brg - a.hdg)), by: r2(Math.atan2(b.alt - a.alt, b.rng * 6076) / RAD), big: Math.round(80 / b.rng) / 1000 } : d;
  },
  smooth: { ...EASE, y: 4, shot: 3, hit: 9, gone: .65, bx: 6, by: 6 },
  draw(c, d, A) {
    if (unpack(c, A)) {
      const level = Math.abs(d.bank) < .5; c.save(); c.beginPath(); VIEW.forEach(P => trace(c, P)); c.clip(); if (!level) c.imageSmoothingQuality = 'low';
      c.translate(HUD.x, d.y); c.rotate(-d.bank * RAD); c.translate(0, d.pitch * HUD.deg); world(c, d, level ? 975 : 1200, level ? clamp(Math.ceil(1090 - d.y - d.pitch * HUD.deg), 2, DEEP) : DEEP); if (d.on === 'high') him(c, d, A); c.restore();
    }
    c.save(); c.globalCompositeOperation = 'multiply'; const tint = (ink, ...P) => { c.beginPath(); P.forEach(p => trace(c, p)); c.fillStyle = ink; c.fill('evenodd'); };
    c.beginPath(); VIEW.forEach(P => trace(c, P)); c.clip(); tint('rgb(204,207,224)', NEAR, FARTHER); tint('rgb(171,181,207)', FARTHER); tint('rgb(201,208,221)', BELOW); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(30,42,56,.28)'; c.fillRect(800, 295, 330, 1.3); c.restore();
    for (const id of ['canL', 'canR', 'glassF', 'dashL', 'dashR']) A.put(id);
  },
  read: SAYS };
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
const alt = box('alt', 'ALTIMETER', 574, 968, 98, 98, { data: S => { const f = Math.max(0, S.air.alt), [s, k] = round(f * .36); return { t: Math.floor(f / 10000), k: Math.floor(f / 1000) % 10, h: Math.round(f % 1000 / 8) / 25, s, c: k }; }, smooth: { s: 8, c: 8 },
  draw(c, d, A) {
    A.face('alt'); if (d.t) counter(c, String(d.t), [601.6, 1004.6], [601.6, 1004.6], 5, 8.6, wheel); else { c.save(); c.beginPath(); c.rect(598.6, 1000.4, 6.4, 9.6); c.clip(); for (let i = -1; i < 4; i++) ink(c, WHITE, 1.7, [596, 1006 + i * 4.4], [608, 996 + i * 4.4]); c.restore(); }
    counter(c, String(d.k), [614.8, 1005.4], [614.8, 1005.4], 5.8, 9.4, wheel); counter(c, '00', [640.1, 1004.6], [646.6, 1004.4], 5, 8.8, wheel);
    c.save(); c.beginPath(); c.rect(630, 998.2, 7, 17.6); c.clip(); for (let i = Math.floor(d.h) - 1; i <= Math.floor(d.h) + 2; i++) counter(c, String((i + 5) % 5 * 2), [633.6, 1004.8 + (d.h - i) * 12.6], [633.6, 1004.8 + (d.h - i) * 12.6], 5, 8.8, wheel); c.restore();      // only the even hundreds, the higher above
    hand(c, 622.4, 1016.6, back(d.s, d.c), [23, 38.5, 1.7]);
  } });
const vsi = box('vsi', 'VERTICAL SPEED', 566, 884, 66, 68, { data: S => ({ v: Math.round(S.air.vs / 20) / 50 || 0 }), smooth: { v: 5 }, draw(c, d, A) { A.face('vsi'); for (const id of ['vT', 'vN']) A.put(id, { rot: angleOf(VS, clamp(d.v, -6, 6)) - 180 }); } });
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
    c.save(); c.translate(720.6, 876); c.scale(1, .95); c.rotate(-d.b * RAD); area(c, 'rgb(156,152,148)', [-4.4, 43.4], [4.4, 43.4], [1, 54.6], [-.8, 54.6]); c.restore(); c.restore();
  } });
/* the small one: a drum behind a little airplane; its striped flag is there without power */
const sadi = box('sadi', 'STANDBY HORIZON', 704, 974, 82, 72, { data: S => { const on = own.sadiOn(S); return { p: on ? r1(clamp(S.air.pitch, -60, 60)) : 0, b: on ? r1(S.air.bank) : 0, f: own.sadiFlag(S) }; }, smooth: { p: 6, b: 6 },
  draw(c, d) {
    const U = 1.05; c.save(); c.beginPath(); c.moveTo(712, 1041.6); c.lineTo(712, 994); c.quadraticCurveTo(724, 978.6, 745.4, 978.2); c.quadraticCurveTo(766, 978.6, 779, 994); c.lineTo(779, 1041.6); c.closePath(); c.clip(); c.fillStyle = 'rgb(17,16,17)'; c.fillRect(704, 974, 82, 72);
    c.translate(745.5, 1018.6); c.rotate(-d.b * RAD); let g = c.createLinearGradient(0, -40, 0, -26); g.addColorStop(0, 'rgb(38,39,48)'); g.addColorStop(1, 'rgb(43,47,54)'); c.fillStyle = g; c.fillRect(-30.6, -60, 61.4, 60); c.beginPath(); c.rect(-30.6, -27.4, 61.4, 60); c.clip();
    const h = d.p * U; c.fillStyle = 'rgb(47,52,62)'; c.fillRect(-31, -28, 62, 62); c.fillStyle = 'rgb(22,18,18)'; c.fillRect(-31, h, 62, 120); c.fillStyle = 'rgb(140,142,146)';
    for (const a of [10, 20, 30, 40, 50, -10, -20, -30, -40]) { const y = h - a * U; c.globalAlpha = a > 0 ? 1 : .55; for (const [x, w] of [[-26, 5], [-7, 3.6], [8.6, 3.2], [26, 4.4]]) { c.fillRect(x - w, y - .5, 2 * w, 1); if (a > 0) c.fillRect(x - .5, y - 3.4, 1, 6.8); } c.save(); c.translate(-15.4, y); c.strokeStyle = 'rgb(176,176,174)'; c.lineCap = 'round'; write(c, String(Math.abs(a) / 10), 3.6, 6.2, 0, 1); c.restore(); } c.globalAlpha = 1;
    c.fillStyle = 'rgb(182,181,176)'; c.fillRect(-31, h - 1, 62, 2); c.fillRect(-16.6, h, 2.8, 2.6); c.fillRect(15.4, h, 2.8, 2.6); c.restore();
    c.fillStyle = 'rgb(170,168,164)'; c.fillRect(722.6, 1016.4, 14.6, 2.9); c.fillRect(753.6, 1016.4, 14.4, 2.9); c.fillRect(743.8, 1016.2, 3.4, 3.2);
    if (d.f) { c.save(); c.beginPath(); trace(c, [[711.6, 997.6], [719.6, 997.8], [720, 1000], [717, 1007], [710, 1021], [704.4, 1033], [704, 1022], [708, 1009]]); c.clip(); c.fillStyle = 'rgb(152,56,42)'; c.fillRect(702, 995, 22, 42); c.fillStyle = 'rgb(24,22,22)'; for (const y of [1001.6, 1006.2, 1011.6, 1017, 1023]) c.fillRect(702, y, 22, 1.9); c.restore(); }
  } });
/* the HSI: a card with the heading, a wide hand to the next point and a thin one that keeps to north, four wheels, and red flags */
const hsi = box('hsi', 'HSI', 1152, 960, 140, 120, { data: S => { const h = own.hsiPicture(S), [cs, cc] = round(h.card), [bs, bc] = round(h.brg - h.card), [ns, nc] = round(own.navOk(S) ? -h.card : 90); return { cs, cc, bs, bc, ns, nc, t: h.dist, f: h.flag }; }, smooth: { cs: 6, cc: 6, bs: 6, bc: 6, ns: 6, nc: 6 },
  draw(c, d, A) {
    const X = 1221.4, Y = 1026, card = back(d.cs, d.cc), brg = back(d.bs, d.bc), INK = 'rgb(160,157,150)'; A.face('hsi');
    if (d.f) { c.fillStyle = 'rgb(140,28,28)'; c.fillRect(1187, 1028, 20.4, 3); c.fillRect(1231.6, 1027.6, 16.6, 4); c.fillRect(1212.6, 1037.4, 15, 5); }
    counter(c, d.t, [1194.8, 999.6], [1244.2, 999.8], 6.4, 10, { ink: '#a9a69e' }); ink(c, 'rgb(128,125,120)', 1.3, [1184.4, 1012], [1231, 1012]); c.fillStyle = INK; c.beginPath(); c.arc(1235, 1010.6, 1.3, 0, 7); c.fill();
    c.save(); c.translate(X, Y); c.scale(1, .94); c.lineCap = 'butt';
    for (let a = 0; a < 360; a += 5) { const t = (a - card) * RAD, s = Math.sin(t), q = -Math.cos(t), n = a % 10 ? 60 : 56.4; ink(c, 'rgb(136,130,126)', a % 10 ? .9 : 1.15, [s * n, q * n], [s * 66.4, q * 66.4]);
      if (a % 30 === 0) { c.save(); c.rotate(t); c.translate(0, -49.4); c.lineCap = 'round'; c.strokeStyle = INK; write(c, a ? String(a / 10) : 'N', 5, 7.6, 1.9, 1.3); c.restore(); } }
    c.save(); c.rotate(Math.atan2(d.ns, d.nc)); ink(c, 'rgb(178,176,168)', 1.8, [0, -5], [0, -58]); ink(c, 'rgb(178,176,168)', 1.8, [0, 5], [0, 57]); area(c, 'rgb(178,176,168)', [-2.4, -50], [0, -60], [2.4, -50]); c.restore(); c.rotate(brg * RAD);
    ink(c, 'rgb(158,156,150)', 1, [-5.4, 60], [-5.4, -45]); ink(c, 'rgb(158,156,150)', 1, [5.4, 60], [5.4, -45]); ink(c, 'rgb(158,156,150)', 1.2, [-7.2, -45.4], [0, -55.4], [7.2, -45.4], [-7.2, -45.4]); c.restore();
  } });
/* the switches of other pictures that show here, in the positions the photo does not have: from the photo ftop, laid over this one */
const other = (id, x, y, home, more = {}) => box(id, id, x - 24, y - 24, 48, 52, { data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (d.at === home) return; const p = art.sprites[id + '_' + d.at]; if (!p) return; if (more.ring) { c.strokeStyle = 'rgb(196,197,196)'; c.lineWidth = 2; c.beginPath(); c.arc(x + .2, y + .8, 16.2, .32 * Math.PI, .62 * Math.PI); c.stroke(); } A.put(id + '_' + d.at, { dx: x - p[6], dy: y - p[7] }); } });
const eo = box('eo', 'DECOYS', 1298, 628, 28, 28, { data: () => ({}), draw(c, d, A) { A.face('eo'); } });
const bingo = box('bingo', 'BINGO', 1446, 944, 46, 36, { data: S => ({ b: S.sw.bingoSel }), draw(c, d) { if (d.b === '28') return; c.fillStyle = 'rgb(22,21,20)'; c.fillRect(1451, 957, 8, 10); c.fillRect(1472.4, 957, 7.6, 10); counter(c, d.b, [1455, 962], [1476.2, 962], 4.6, 7.4, { ink: '#8f8d87' }); } });

export const gauges = [
  outside, hud({ id: 'hud', view, name: 'HUD' }),
  vtb({ id: 'vtb_hud', view, deco }), rwr({ id: 'rwr_hud', view, deco, art, face: 'rwr' }), engLts({ id: 'engLts_hud', view, deco }), fuelFlow({ id: 'ff_hud', view, deco }), fuelPanel({ id: 'fuelQ_hud', view, deco }), panneLts({ id: 'panne_hud', view, deco }), repeater({ id: 'repeater_hud', view, deco }),
  adi, vsi, asi, alt, sadi, hsi, n1, tt7, eo, bingo, other('hudAlt', 1063.3, 852.6, 'h', { ring: true }), other('radAltPower', 1062.6, 930, 'on', { ring: true }), other('spinSw', 578.6, 861, 'norm'),
];
