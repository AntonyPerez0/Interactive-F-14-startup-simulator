/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · HEAD-UP DISPLAY
   The symbols on the glass are glass.js. The rest is here, and that is WHAT IS OUTSIDE. The photo flies at 10,430 ft, and it is used
   parked, on the takeoff roll and on the approach as well. So behind the frame lie DCS pictures (tools/photos/jf17/hud-*.jpg, cut by
   tools/instruments/jf17/hud-plates.py from Chuck's guides), with airplanes, words, glass and frame taken off them. One land, from the stand to
   the climb: the sky is the photo's own; under it a range of hills, a town and woods, seen from 400 ft; the fields and villages one sees
   from 1650 ft, that come up as you climb; and near by the airfield, kept as it looks from straight above and laid down row by row as it is
   from where you are: the runway comes nearer, passes under you, and stands still when you do. High up it is the photo's own plain.
   Their horizon is where the HUD has its own, and they turn with the heading. Over them go the two sheets of glass and then the edge of the frame.
   ============================================================ */
import { art } from './hud.art.js';
import { HUD, altTape, hud, master, mfcd, noseAt, speedTape, status, ufcp, ufcpDots } from './glass.js';
import * as own from '../systems.js';

const view = 'hud', deco = true, RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, mod = (v, n) => ((v % n) + n) % n;
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const trace = (c, P) => { P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const off180 = v => mod(v + 180, 360) - 180;

/* ---------------- what is outside ---------------- the outline of all that is not frame, a pixel or two inside it; the cut-outs of its edge cover the rest */
const VIEW = [[[1308,520],[1304,520],[1301,524],[1301,530],[1297,539],[1296,548],[1294,552],[1293,563],[1288,574],[1288,579],[1283,593],[1283,601],[1280,607],[1280,610],[1278,614],[1277,621],[1275,625],[1275,628],[1267,657],[1268,701],[1276,717],[1277,722],[1284,737],[1287,747],[1292,755],[1300,755],[1302,753],[1302,747],[1305,744],[1308,743],[1308,738],[1304,735],[1303,732],[1304,731],[1311,731],[1312,730],[1312,723],[1313,722],[1312,686],[1311,685],[1310,616],[1309,615],[1310,613],[1310,589],[1311,588],[1310,572],[1311,571],[1312,524],[1311,522]],[[627,504],[625,506],[625,514],[627,517],[625,523],[625,541],[626,542],[626,558],[627,559],[627,565],[628,566],[628,570],[627,571],[627,617],[629,620],[629,628],[628,629],[628,640],[626,645],[626,658],[627,659],[626,667],[627,669],[626,670],[626,677],[625,678],[624,726],[626,729],[640,730],[642,732],[641,735],[642,748],[645,750],[650,750],[655,743],[655,740],[658,737],[658,733],[665,722],[666,716],[669,713],[669,711],[672,706],[672,703],[674,700],[674,697],[677,693],[677,687],[675,683],[675,675],[673,671],[673,668],[674,667],[673,650],[671,646],[668,631],[665,626],[665,620],[663,613],[661,610],[661,606],[656,591],[655,583],[651,576],[651,571],[650,570],[649,560],[648,559],[646,548],[640,535],[640,528],[638,525],[638,520],[636,516],[635,509],[632,504]],[[-3,244],[-3,879],[3,879],[8,876],[18,867],[52,843],[61,839],[64,836],[74,831],[76,831],[86,826],[88,824],[113,812],[115,810],[124,806],[130,802],[147,797],[151,797],[152,796],[172,795],[173,794],[198,794],[199,793],[209,793],[213,791],[216,791],[222,788],[231,785],[234,785],[246,780],[255,779],[260,776],[267,775],[275,771],[278,771],[284,767],[297,763],[303,756],[315,750],[324,750],[327,748],[329,748],[333,744],[362,734],[377,733],[380,731],[398,731],[403,728],[421,728],[422,727],[452,727],[453,728],[460,728],[463,726],[483,726],[486,728],[497,728],[500,726],[512,726],[513,727],[524,726],[525,727],[535,727],[536,728],[542,728],[543,727],[551,728],[554,726],[557,726],[560,728],[577,728],[578,729],[588,729],[590,727],[590,710],[591,709],[592,679],[593,678],[594,589],[593,588],[593,573],[592,572],[592,568],[593,567],[593,551],[592,550],[592,532],[591,531],[592,529],[592,524],[591,523],[591,505],[589,502],[589,498],[588,497],[588,493],[589,492],[589,485],[588,484],[589,474],[587,471],[588,462],[586,459],[586,455],[584,449],[585,437],[583,434],[583,430],[582,429],[581,405],[580,404],[580,398],[579,397],[579,390],[577,387],[577,384],[576,383],[576,373],[574,370],[575,368],[575,362],[573,360],[573,351],[570,348],[569,336],[565,324],[563,309],[561,306],[559,291],[558,290],[558,278],[561,273],[561,267],[563,265],[563,260],[565,256],[566,247],[569,237],[569,231],[570,230],[569,216],[570,215],[571,208],[573,206],[573,198],[574,197],[575,188],[577,183],[577,178],[580,175],[594,175],[597,173],[612,173],[614,175],[618,185],[620,186],[625,186],[629,182],[631,176],[633,161],[637,156],[639,156],[642,158],[651,158],[654,156],[659,156],[662,159],[662,162],[664,167],[664,172],[665,173],[665,178],[668,187],[670,203],[672,208],[673,219],[675,223],[676,235],[678,240],[678,244],[680,248],[680,254],[681,255],[681,260],[683,266],[683,271],[686,281],[686,287],[688,291],[688,298],[691,308],[691,314],[687,321],[687,327],[690,330],[689,361],[692,370],[691,377],[690,378],[690,385],[691,386],[691,397],[692,398],[691,400],[691,410],[692,411],[692,417],[693,418],[692,431],[694,435],[693,454],[694,455],[694,466],[695,467],[695,474],[696,475],[696,482],[697,483],[696,485],[696,491],[697,492],[697,498],[698,499],[697,518],[698,519],[698,539],[700,543],[699,560],[701,562],[701,565],[702,566],[702,575],[705,582],[706,592],[710,601],[710,604],[708,609],[705,611],[702,611],[700,613],[701,624],[699,628],[699,633],[701,637],[702,646],[705,650],[713,650],[719,646],[721,646],[734,640],[743,640],[746,641],[748,643],[754,645],[756,648],[761,652],[766,660],[766,665],[769,672],[769,676],[787,693],[792,693],[797,690],[799,690],[802,687],[807,686],[816,680],[823,680],[826,678],[829,679],[874,679],[875,678],[883,678],[886,680],[897,680],[898,679],[952,679],[953,678],[953,646],[954,645],[954,642],[957,635],[965,628],[966,626],[966,621],[965,620],[966,618],[971,615],[974,615],[975,614],[978,614],[990,620],[995,628],[996,658],[997,659],[996,676],[998,678],[1001,678],[1002,679],[1053,679],[1055,674],[1062,667],[1066,665],[1070,665],[1073,666],[1080,673],[1085,680],[1119,680],[1121,678],[1121,672],[1124,669],[1130,669],[1132,671],[1132,679],[1134,681],[1143,685],[1151,691],[1154,692],[1162,692],[1178,679],[1179,677],[1179,671],[1182,666],[1182,664],[1184,662],[1188,653],[1197,644],[1203,641],[1213,640],[1223,643],[1231,648],[1238,649],[1240,647],[1241,637],[1243,634],[1241,622],[1245,618],[1245,607],[1246,606],[1246,595],[1242,592],[1238,592],[1237,591],[1237,587],[1238,586],[1238,581],[1241,574],[1242,557],[1243,556],[1243,549],[1242,548],[1242,544],[1243,543],[1243,524],[1244,523],[1244,510],[1245,509],[1245,493],[1247,489],[1247,485],[1246,484],[1246,469],[1248,466],[1248,461],[1247,459],[1249,456],[1249,436],[1250,435],[1251,397],[1252,396],[1252,372],[1253,371],[1253,356],[1254,355],[1254,340],[1253,339],[1253,335],[1254,334],[1254,323],[1255,322],[1255,318],[1251,315],[1251,310],[1252,309],[1252,305],[1254,299],[1254,293],[1256,287],[1257,277],[1259,273],[1259,265],[1260,264],[1261,253],[1262,252],[1264,237],[1266,231],[1266,226],[1267,225],[1267,221],[1269,215],[1270,204],[1271,203],[1271,199],[1272,198],[1272,194],[1274,188],[1274,182],[1276,178],[1276,171],[1279,164],[1279,159],[1280,157],[1283,155],[1289,157],[1297,157],[1300,155],[1304,155],[1307,157],[1311,180],[1312,182],[1316,185],[1320,185],[1321,184],[1323,177],[1328,171],[1340,171],[1343,173],[1358,173],[1361,179],[1361,184],[1363,189],[1364,198],[1365,199],[1366,207],[1369,217],[1369,223],[1367,225],[1367,231],[1369,234],[1369,243],[1370,244],[1370,247],[1372,249],[1372,257],[1374,260],[1374,266],[1377,270],[1377,275],[1378,276],[1378,282],[1376,285],[1377,297],[1375,303],[1375,308],[1373,312],[1373,316],[1371,321],[1369,334],[1366,337],[1367,346],[1366,347],[1364,363],[1362,367],[1362,375],[1359,380],[1360,391],[1359,392],[1359,398],[1358,399],[1357,414],[1355,418],[1355,432],[1353,437],[1353,445],[1351,447],[1352,461],[1351,462],[1351,473],[1350,474],[1350,487],[1348,492],[1349,503],[1348,504],[1348,507],[1346,509],[1346,513],[1348,516],[1348,518],[1347,519],[1347,539],[1345,542],[1346,553],[1344,556],[1344,561],[1346,564],[1346,571],[1345,572],[1345,636],[1344,637],[1344,643],[1346,647],[1346,667],[1344,670],[1344,676],[1345,677],[1345,684],[1347,691],[1345,694],[1345,698],[1346,699],[1346,713],[1348,716],[1348,730],[1350,733],[1354,733],[1357,731],[1385,731],[1388,733],[1393,733],[1396,731],[1414,732],[1417,730],[1477,730],[1478,731],[1500,731],[1501,732],[1509,732],[1510,733],[1555,732],[1558,734],[1566,734],[1568,733],[1569,734],[1578,735],[1582,738],[1586,738],[1592,740],[1600,745],[1606,745],[1621,752],[1629,753],[1632,756],[1635,756],[1638,758],[1642,758],[1651,762],[1656,763],[1661,766],[1664,766],[1674,771],[1677,771],[1684,776],[1691,777],[1696,781],[1700,781],[1711,786],[1732,792],[1746,799],[1773,798],[1777,800],[1784,800],[1785,801],[1790,801],[1795,803],[1799,803],[1813,810],[1815,810],[1820,814],[1824,815],[1826,817],[1828,817],[1830,819],[1838,823],[1840,823],[1842,825],[1844,825],[1850,828],[1854,832],[1861,834],[1862,836],[1869,839],[1871,841],[1876,842],[1883,848],[1885,848],[1889,852],[1894,854],[1897,857],[1900,857],[1905,860],[1909,864],[1913,865],[1917,868],[1922,868],[1922,205],[1914,204],[1910,199],[1905,197],[1892,185],[1889,184],[1880,176],[1877,172],[1873,171],[1866,164],[1849,151],[1841,142],[1837,141],[1816,123],[1812,122],[1807,117],[1799,113],[1795,110],[1792,106],[1788,105],[1780,99],[1777,98],[1774,94],[1771,93],[1766,88],[1758,85],[1744,74],[1736,70],[1731,65],[1723,61],[1716,54],[1714,54],[1708,50],[1699,46],[1697,43],[1683,37],[1675,31],[1665,27],[1664,25],[1657,23],[1646,15],[1641,14],[1638,10],[1630,8],[1627,6],[1622,-3],[336,-3],[336,-2],[332,4],[323,8],[314,14],[308,16],[305,19],[300,21],[298,23],[291,25],[282,32],[273,36],[266,41],[262,42],[258,45],[255,45],[250,50],[246,51],[243,54],[237,57],[227,65],[221,68],[214,74],[208,77],[204,81],[201,82],[192,89],[189,90],[169,105],[166,106],[161,110],[158,110],[156,113],[150,118],[142,121],[137,127],[133,129],[121,139],[119,139],[109,150],[106,151],[97,160],[90,165],[86,166],[78,175],[73,177],[70,182],[65,185],[60,190],[57,191],[56,193],[42,205],[38,206],[36,210],[28,216],[26,219]]];
/* the plates: how many of their pixels go to one of the photo, and how wide they are. Their pivots are in their middle, on the horizon. Each goes on as in a mirror, and after two of them it is the same again */
const PER = { high: .7, near: .7, land: .7, low: .8, trees: 1 }, WIDTH = { high: 2628, near: 2628, land: 2628, low: 2628, trees: 1314 }, FAR = HUD.deg / RAD;      // pixels to a radian, straight ahead
const PHASE = { sky: 700, low: 800, land: 420, trees: -440 };                   // what of each plate is seen along the runway
const DIP = 34, LOWFROM = 130;                                               // the photo's horizon hangs that far under the level, so high up it is; and how many metres up the low picture was taken
/* ---------------- the ground ---------------- seen from above: X metres right of the middle of the runway, Z on from its beginning. Each picture: its size, its pixels to a metre
   across and along, the Z of its upper edge, and whether it goes on for ever */
const EYE = 3.4, AIM = 300, END = 1890, WIDE = 2800, DEEP = 1100;
const MAP = { field: [476, 789, .7, .3, 2300, 0], grit: [1360, 200, 130, 70, 0, 1], mottle: [200, 200, 1, 1, 0, 1], turf: [560, 480, 5, 3, 0, 1], blade: [1680, 320, 30, 16, 0, 1], tile: [406, 200, 7, 4, 100, 1], slab: [1320, 800, 42.6, 16, 100, 1], dash: [17, 200, 7, 4, 100, 1], paint: [306, 698, 9, 4.5, 155, 0], marks: [110, 426, 5, 3, 0, 0], lane: [252, 87, 6, 6, 14.5, 0] };
const TIMES = { grit: 4, blade: 4, slab: 4 };                               // so often side by side already: fewer pieces to lay
const SOLID = ['turf', 'blade', 'slab', 'grit', 'mottle'];                     // nothing shows through these, not even in the outermost pixel, where the cut-out is soft
let maps = null; const floors = {}, small = new Map(), sheetOf = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
/* taken off the sheet once, by way of the canvas that is about to be painted */
function unpack(c, A) {
  if (maps || typeof document === 'undefined') return maps; maps = {}; const wide = Math.max(300, c.canvas.width), high = Math.max(300, c.canvas.height);
  const take = (id, w, h, x0, y0, twice) => {
    const v = sheetOf(w, twice ? h * 2 : h), k = v.getContext('2d');
    for (let y = 0; y < h; y += high) for (let x = 0; x < w; x += wide) { const n = Math.min(wide, w - x), m = Math.min(high, h - y); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, m); c.beginPath(); c.rect(0, 0, n, m); c.clip(); for (let i = SOLID.includes(id) ? 4 : 1; i--;) A.put(id, { dx: -x0 - x, dy: -y0 - y }); for (const t of twice ? [0, h] : [0]) k.drawImage(c.canvas, 0, 0, n, m, x, y + t, n, m); c.clearRect(0, 0, n, m); c.restore(); }
    return maps[id] = v;
  };
  for (const id in MAP) { const p = art.sprites[id], [w, h, , , , on] = MAP[id]; if (p) take(id, w / (TIMES[id] || 1), h, p[6], p[7], on); }
  { const a = maps.slab, v = sheetOf(1320, 1600), k = v.getContext('2d'); for (const x of [0, 660]) { k.drawImage(a, x, 0); for (const y of [-341, 459, 1259]) k.drawImage(a, 0, 0, 330, 800, x + 330, y, 330, 800); } maps.slab = v; }       // its neighbour is the same three slabs further on
  for (const id of ['grit', 'blade']) { const a = maps[id], v = sheetOf(a.width * 4, a.height), k = v.getContext('2d'); for (let n = 0; n < 4; n++) k.drawImage(a, n * a.width, 0); maps[id] = v; }
  for (const id in PER) { const p = art.sprites[id]; if (p) take(id, p[2], p[3], p[4], p[5]); }
  { const p = art.sprites.high, v = maps.near = sheetOf(p[2], p[3]), k = v.getContext('2d'), y = p[7] - p[5], g = k.createLinearGradient(0, y + 158, 0, y + 186); k.drawImage(maps.high, 0, 0); k.globalCompositeOperation = 'destination-in'; g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); k.fillStyle = g; k.fillRect(0, 0, p[2], p[3]); }      // the lower part of the plain once more, twice as big, for right under you
  return maps;
}
/* a plate side by side with itself, turned over every other time, as far as it is seen: `x` is where its middle is, y its horizon; only its rows from r0 to r1, in pixels of the photo from there */
function band(k, id, x, y, half, sx = 1, sy = 1, r0 = -1e4, r1 = 1e4) {
  const p = art.sprites[id === 'near' ? 'high' : id], v = maps[id]; if (!p || !v) return; const e = PER[id], W = WIDTH[id] * sx, py = p[7] - p[5], a = clamp(py + r0 * e, 4, v.height - 4), b = clamp(py + r1 * e, 4, v.height - 4); if (b - a < .5) return;
  const cut0 = a > 4 ? 1.5 : 0, n0 = Math.floor((-half - x) / W + .5), n1 = Math.ceil((half - x) / W - .5);
  for (let n = n0; n <= n1; n++) { k.save(); k.translate(x + n * W, y); k.scale(n % 2 ? -1 : 1, 1); k.drawImage(v, 4, a, v.width - 8, b - a, -W / 2 - 1.2, (a - py) / e * sy - cut0, W + 2.4, (b - a) / e * sy + cut0); k.restore(); }
}
/* the same picture i times half as wide and j times half as high, for far away */
function less(id, i, j) {
  if (!i && !j) return maps[id]; const key = id + i + j; if (small.has(key)) return small.get(key);
  const from = i ? less(id, i - 1, j) : less(id, i, j - 1), v = sheetOf(i ? Math.max(1, Math.round(from.width / 2)) : from.width, i ? from.height : Math.max(1, Math.round(from.height / 2))), k = v.getContext('2d');
  k.drawImage(from, 0, 0, from.width, from.height, 0, 0, v.width, v.height); small.set(key, v); return v;
}
/* and side by side with itself so often that it is as wide as the first: then a row far away takes no more pieces than one close by */
function wide(id, i, j) {
  if (!i) return less(id, 0, j); const key = 'w' + id + i + j; if (small.has(key)) return small.get(key); const from = less(id, i, j), n = 1 << i, v = sheetOf(from.width * n, from.height), k = v.getContext('2d');
  for (let q = 0; q < n; q++) k.drawImage(from, q * from.width, 0); small.set(key, v); return v;
}
/* one row of the screen, s pixels high at y: the ground from Z on for `len` metres, w pixels wide from x. u, U: only that part of its width */
let dots = 1;                                                                  // how many pixels go to one of the photo's on the sheet that is being painted
function row(k, id, y, s, x, w, Z, len, alpha, top = MAP[id][4], u = 0, U = 1, i = -1) {
  const [W, H, , kz, , on] = MAP[id], n = len * kz; if (alpha < .01 || w * (U - u) < .4) return;
  const j = clamp(Math.floor(Math.log2(n / s / dots) + (id === 'slab' ? .95 : .3)), 0, 6), m = i < 0 ? less(id, clamp(Math.floor(Math.log2(W / w / dots) + .3), 0, 6), j) : wide(id, i, j), q = m.height / (on ? 2 * H : H); let high = Math.max(n * q, 1.4), at = (top - Z - len / 2) * kz * q;
  if (on) { high = Math.min(high, H * q); at = mod(at - high / 2, H * q); if (at + high > m.height) at -= H * q; } else { at -= high / 2; if (at + high < 0 || at > m.height) return; at = clamp(at, 0, m.height - 1); high = Math.min(high, m.height - at); }
  k.globalAlpha = alpha; k.drawImage(m, m.width * u, at, m.width * (U - u), high, x + w * u, y, w * (U - u), s);
}
/* what is under you, from H metres up at Z: the runway X pixels to the side, or with `yard` the concrete where it parks. `grass` how much of it there is far to the sides, `blur` how far you go in
   a picture; `half` and `deep` how much of it can be seen, `hole` from which row on the frame hides its middle, and how much; `Q` how many pixels go to one of the HUD's photo; `wipe` where, as you turn, the one ground goes over into the other */
const FINE = 130;                                                             // so many rows of it are drawn half a pixel high: with whole ones the joints of the concrete break up into dots
function floor(kind, H, Z, X, grass, blur, { half, down: deep, hole, Q }, wipe, under = 0) {
  const f = floors[kind + Q] ||= { v: sheetOf(WIDE * Q, DEEP * Q), hi: null, key: '' }, yard = kind === 'yard', lawn = kind === 'lawn', from = wipe === undefined || yard ? -half : Math.max(-half, Math.round(wipe - 150)), to = wipe === undefined || !yard ? half : Math.min(half, Math.round(wipe + 150)), key = [H, Z, X, grass, blur, half, deep, wipe, hole, under].join(); if (key === f.key) return f.v; f.key = key; dots = Q;
  const mid = WIDE / 2 + X; let k, L, R;
  const open = (v, q) => { k = v.getContext('2d'); k.setTransform(Q, 0, 0, q, 0, 0); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; k.clearRect(WIDE / 2 - half - 4, 0, 2 * half + 8, deep + 8); k.imageSmoothingQuality = 'low'; };
  /* its rows from y0 to y1, s high each, between a and b */
  const rows = (y0, y1, s, a = from, b = to) => { if (b - a < 1 || y1 <= y0) return; L = a - X; R = b - X; k.save(); k.beginPath(); k.rect(WIDE / 2 + a, 0, b - a, y1); k.clip(); for (let y = y0; y < y1; y += s) line(y, s); k.restore(); };
  const over = (id, y, s, w, z, len, alpha, top = MAP[id][4], l = L, r = R, off = 0) => { const i = clamp(Math.floor(Math.log2(MAP[id][0] / w / Q) + .3), 0, 6), W = w * (1 << i); if (alpha > .01) for (let n = Math.floor((l - off) / W); n * W + off < r; n++) row(k, id, y, s, mid + off + n * W, W + .4, z, len, alpha, top, 0, 1, i); };
  /* right before the wheels one sees the grain of the concrete */
  const gritty = (y, s, z, len, px, D, side) => { const alpha = .75 * (1 - ramp(D, 12, 26)); if (alpha < .02) return; k.globalCompositeOperation = 'overlay'; over('grit', y, s, 10.4616 * px, z, len, alpha, 0, Math.max(L, side ? -side * px : -1e9), Math.min(R, side ? side * px : 1e9)); k.globalCompositeOperation = 'source-over'; };
  const line = (y, s) => {
    const D0 = FAR * H / y, D1 = FAR * H / (y + s), D = FAR * H / (y + s / 2), px = (y + s / 2) / H, len = Math.max(D0 - D1, blur), z = Z + D1, far = lawn || yard ? 1 - ramp(D, 5000, 9000) : 1; if (far < .01 || !yard && !lawn && grass < .01 && (z < -340 || z > END + 600)) return;
    /* grass: all over the land while you are low, and from higher up only round the airfield. Not where all one sees is concrete */
    const w = 112 * px, bare = !lawn && !yard && z > .6 && z < END && L > -28 * px && R < 28 * px, e = yard ? z - Math.max(0, Z - 38) : 0;      // the grass before the stand never comes nearer than 35 m: however long you wait with the turn, you do not roll off the concrete
    if (!bare && !(yard && e < 72.4)) {
      const near = yard || lawn || under < .01 ? 0 : under * ramp(z, -420, -160) * (1 - ramp(z, END + 150, END + 380)) * (1 - ramp(D, 600, 1000)), calm = 1 / (1 + len / 30), wob = 50 * Math.sin(z / 170) * calm + 25 * Math.sin(z / 61 + 2) * calm, much = Math.max(grass, near);
      if (grass > .01) over('turf', y, s, w, z, len, far * grass); else if (near > .01) { let e0 = 0; for (const [e1, a] of [[180, 1], [205, .84], [230, .67], [255, .5], [280, .34], [305, .17]]) { const e = e1 + wob; k.save(); k.beginPath(); if (e0) { k.rect(mid - e * px, y, (e - e0) * px, s); k.rect(mid + e0 * px, y, (e - e0) * px, s); } else k.rect(mid - e * px, y, 2 * e * px, s); k.clip(); over('turf', y, s, w, z, len, near * a); k.restore(); e0 = e; } }
      if (grass > .01) { k.globalCompositeOperation = 'overlay'; over('mottle', y, s, 360 * px, z / 1.8, len / 1.8, .42 * far); k.globalCompositeOperation = 'source-over'; }
      const seen = yard || H < 6 ? 0 : ramp(D, 350, 900) * (lawn ? 0 : 1); if (seen > .01) row(k, 'field', y, s, mid - 340 * px, 680 * px, z, len, seen);      // from further off, the airfield as one picture
      if (D < 90 && !lawn) over('blade', y, s, 56 * px, z, len, (1 - ramp(D, 35, 90)) * much);
    }
    if (yard) {
      if (e < 73) { over('slab', y, s, 30.96 * px, z, len, ramp(73 - e, -.4, .5), MAP.slab[4], L, R, 3.87 * px); gritty(y, s, z, len, px, D); }
      if (e + len > 118 && e < 132.6) over('lane', y, s, 42 * px, e, len, 1, 132.6);
    } else if (!lawn) {
      if (z + len > 9.7 && z < 24.3) for (const e of [0, 1]) for (let n = 0; n < 12; n++) row(k, 'lane', y, s, e ? mid + (26 + n * 42) * px : mid - (68 + n * 42) * px, 42 * px + .4, z, len, grass > .01 ? 1 : 1 - ramp(n, 3, 8), 24.3);
      if (z + len > 0 && z < END) {
        const cut = ramp(z + len, 0, .5), close = (1 - ramp(D, 34, 70)) * cut; if (close < .99 || L < -22 * px || R > 22 * px) row(k, 'tile', y, s, mid - 29 * px, 58 * px, z, len, cut);
        if (close > .01) { row(k, 'slab', y, s, mid - 30.96 * px, 30.96 * px + .4, z, len, close, 100, .28, 1); row(k, 'slab', y, s, mid, 30.96 * px, z, len, close, 100, 0, .72); }
        if (z + len > 200 && z < 340) row(k, 'marks', y, s, mid - 11 * px, 22 * px, z, len, cut * .85, 341);
        if (z > 330 && z < 472) row(k, 'marks', y, s, mid - 9.5 * px, 22 * px, z, len, cut * .6, 472);
        if (z < 155) row(k, 'paint', y, s, mid - (z > 60 && z < 100 ? 17.3 : 17) * px, 34 * px, z, len, cut * .96); if (z + len > 155) row(k, 'dash', y, s, mid - 1.4 * px, 2.8 * px, z, len, cut * .96 * ramp(z, 150, 158));
        gritty(y, s, z, len, px, D, 27);
      }
    }
  };
  /* it gets bluer with the distance */
  const air = () => { const near = Math.min(deep, FAR * H / 700), g = k.createLinearGradient(0, 0, 0, near); for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, `rgba(140,158,168,${r2((.45 + .3 * under) * ramp(i ? FAR * H * 12 / i / near : 1e6, 700, 4500))})`); k.globalAlpha = 1; k.globalCompositeOperation = 'source-atop'; k.fillStyle = g; k.fillRect(WIDE / 2 + from, 0, to - from, near); k.globalCompositeOperation = 'source-over'; };
  const step = 1 / Q, fine = Q === 1 && H < 30 && !lawn && blur < 2.5 && wipe === undefined, turn = Math.ceil(FINE * Q) * step, last = hole ? clamp(Math.ceil(hole[0] * Q) * step, turn, deep) : deep;
  if (fine) { open(f.hi ||= sheetOf(WIDE, FINE * 2), 2); rows(.5, Math.min(FINE, deep), .5); }
  open(f.v, Q); if (fine) k.drawImage(f.hi, 0, 0, WIDE, FINE * 2, 0, 0, WIDE, FINE); else rows(step, Math.min(turn, deep), step);
  rows(turn, last, (H < 30 && !lawn && blur < 2.5 ? 1 : 2) * step); if (last < deep) { rows(last, deep, 2 * step, from, Math.min(to, -hole[1])); rows(last, deep, 2 * step, Math.max(from, hole[1]), to); }
  if (!fine && !lawn && Q === 1 && last > turn + 8) { const h = Math.floor(last - turn) - 5; k.globalAlpha = .5; k.drawImage(f.v, 0, turn + 4, WIDE, h, 0, turn + 5, WIDE, h); }      // no steps where two rows meet
  air(); if (wipe !== undefined && !yard) { const x = WIDE / 2 + wipe, g = k.createLinearGradient(x - 150, 0, x + 150, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.globalCompositeOperation = 'destination-out'; k.fillStyle = g; k.fillRect(x - 160, 0, 310, DEEP); k.globalCompositeOperation = 'source-over'; }
  return f.v;
}
/* How far along the runway you are. On the approach the marker leads to a spot 300 m on from the bars. On the ground it is what you have rolled since you got there */
const gone = { t: -1, z: 0, way: 0, on: '' };
function along(S, h) {
  const a = S.air, on = a.scene === 'lnd' || a.scene === 'to' ? a.scene : '', dt = S.t - gone.t, turn = off180(a.hdg - own.RUNWAY); if (gone.on !== on || dt < 0 || dt > 60) Object.assign(gone, { on, z: on === 'lnd' ? h > 1 ? -1500 : AIM + 60 : h < 1 ? 20 : 900, way: 0 }); gone.t = S.t;
  if (on === 'lnd' && h > .3 && S.turned) return gone.z = AIM - h / Math.tan(2.9 * RAD); if (on === 'lnd' && h < 1 && gone.z < 0) gone.z = AIM;
  const m = a.ias * .5144 * clamp(dt, 0, 1); gone.way += m; if (h > 1 || Math.abs(turn) < 12) gone.z += m * Math.cos(turn * RAD);
  if (h < 1) while (gone.z > 1250) gone.z -= 50; return gone.z = Math.min(gone.z, 9000);      // the runway is the same every fifty metres: however long you take, you do not roll off its end
}

/* all of it as it is straight ahead and level, k's middle on the horizon: `half` to either side, `down` under it. Other photos look out on this one too */
function world(k, d, how) {
  const { half, down, Q } = how;
  const pan = d.turn * HUD.deg, at = (id, more = 0) => { const P = 2 * WIDTH[id], x = mod(-pan - (PHASE[id] || 0) + more, P); return x > P / 2 ? x - P : x; }, clip = (y0, y1, f) => { k.save(); k.beginPath(); k.rect(-half - 9, y0, 2 * half + 18, y1 - y0); k.clip(); f(); k.restore(); };
  k.fillStyle = 'rgb(92,142,180)'; if (d.on === 'high') { const s = d.zoom; k.fillRect(-half, -1500, 2 * half, 1300); band(k, 'high', -pan, 0, half, s, s, -1e4, 545); if (down > 440 * s) band(k, 'near', -pan * 1.3 + 900, 0, half, 2.04 * s, 2.04 * s, 215); return; }
  const h = d.h, H = r2(h + EYE), n = r2(ramp(h, 205, 300)), side = off180(d.turn), sky = mod(-pan - PHASE.sky + WIDTH.high, 2 * WIDTH.high) - WIDTH.high;
  k.fillRect(-half, -1800, 2 * half, 1500); clip(-1800, 30, () => band(k, 'high', sky, -DIP, half));
  const X = r1(-side * HUD.deg), run = d.strip, yard = d.yard, lift = clamp(H / LOWFROM, .1, 2.6), high = h > 12;
  band(k, 'low', at('low'), 0, half, 1, 1, -1e4, 6); 
  const lay = (v, alpha = 1) => { k.globalAlpha = alpha; const q = v.width / WIDE, w = Math.min(half, WIDE / 2), h = Math.min(down + 2, DEEP); k.drawImage(v, (WIDE / 2 - w) * q, 0, 2 * w * q, h * q, -w, 0, 2 * w, h); k.globalAlpha = 1; }, blur = r2(d.v * .1);
  if (high) { if (n < .99) lay(floor('lawn', H, d.z, X, 1, blur, { ...how, Q: H > 74 ? Math.min(Q, .6) : Q })); band(k, 'low', at('low'), 6 - 6 * lift, half, 1, lift, 6); }
  if (n > .01) { const s = mix(1, .7, ramp(h, 500, 1300)); k.globalAlpha = n; if (down > 560 * s) band(k, 'land', at('land', 700) * s, 0, half, 1.9 * s, 1.9 * s, 250); band(k, 'land', at('land') * s, 0, half, s, s); k.globalAlpha = 1; }
  if (!high || run > .01) {
    const wipe = yard > .99 ? 1e4 : yard < .01 ? -1e4 : mix(-half - 150, half + 150, yard);                       // as you turn out of the stand, the runway comes in from the right
    if (wipe > -half - 140) lay(floor('yard', H, r2(d.way), r1(-(d.turn - own.STAND + own.RUNWAY) * HUD.deg), 1, blur, how, wipe > half + 140 ? undefined : wipe));
    if (wipe < half + 140) lay(floor('run', H, d.z, X, high ? 0 : 1, blur, how, wipe < -half - 140 ? undefined : wipe, high ? n : 0), high ? run : 1);
  }
  const t = 1 - ramp(h, 62, 84), s = mix(1, .36, ramp(h, 6, 66)); if (t > .01) { k.globalAlpha = t; band(k, 'trees', at('trees') * s, 2 + FAR * h / 2900, half, s, s); k.globalAlpha = 1; }      // the woods round the field: the higher up, the smaller they look before the ones behind them
}
/* How far over the horizon the cross is, along the way that is down. In a turn the wing pulls the nose round and not up, so it is less than the pitch: the horizon goes through the flight path marker
   when the jet neither climbs nor sinks, and there the HUD draws it too */
const over = a => { const up = a.ias < 30 ? a.pitch : Math.atan2(a.vs, a.ias * 101) / RAD; return up + (a.pitch - up) * Math.cos(a.bank * RAD); };
const looks = S => {
  const a = S.air, h = own.height(S) * .3048, d = { on: a.alt > 9000 ? 'high' : 'land', pitch: r2(over(a)), bank: r1(a.bank) };
  if (d.on === 'high') return { ...d, turn: r2(off180(a.hdg - (a.scene === 'sd10' ? 306 : 27))), zoom: a.alt > 20000 ? .9 : 1 };      // in the turn the land goes by
  const land = a.scene === 'lnd', to = a.scene === 'to', turn = r2(a.hdg - own.RUNWAY), side = Math.abs(off180(turn)), low = h < .3, z = along(S, h);
  return { ...d, turn, h: h < 20 ? r2(h) : h < 90 ? r1(h) : Math.round(h), z: r1(z), way: low ? r1(gone.way) : 0, v: Math.round(a.ias / 10), yard: low && !land ? to ? r2(ramp(side, 3, 22)) : 1 : 0, strip: low ? 1 : land && !S.turned ? z < 3500 ? 1 : 0 : side < 75 ? 1 : 0 };
};
const EASE = { pitch: 7, bank: 7, turn: 7, strip: 1.5 }, SAYS = S => S.air.alt > 9000 ? 'the plain, far below' : own.airborne(S) ? 'fields and villages' : 'the airfield';
/* The one the missiles are for: a jet far off, and then the hit and the smoke. What the HUD draws goes round the same place, so he does not turn with the horizon. c's middle is the cross */
const FOE = { hit: 9, bx: 6, by: 6 };
const foe = S => { const f = own.man(S), a = S.air, m = own.inFlight(S), hit = f && f.gone !== null; return a.alt > 9000 && f ? { bx: r2(off180(f.brg - a.hdg)), by: r2(Math.atan2(f.alt - a.alt, f.rng * 6076) / RAD - a.pitch), big: r2(clamp(4 / f.rng, .2, 4)), shot: hit ? 1 : m ? Math.max(.01, r2(m.t / m.tof)) : 0, hit: hit ? 1 : 0, gone: hit ? r2(clamp(f.gone / 5, 0, 1)) : 0 } : {}; };
/* your missile: a glare low at the left (page 370), and then the thin trail it leaves on the way to him */
function trail(c, d, x, y) {
  const X0 = -190, Y0 = 330, u = 1 - (1 - d.shot) ** 4, X = X0 + (x - X0) * u, Y = Y0 + (y - Y0) * u, R = Math.max(9, 110 * (1 - u)), a = Math.max(.7, 1 - d.shot * 1.5) * (1 - ramp(d.gone, .05, .6)); if (a < .01) return;
  const t = c.createLinearGradient(X0, Y0, X, Y); t.addColorStop(0, 'rgba(238,238,242,0)'); t.addColorStop(1, `rgba(244,244,248,${r2(.8 * a)})`); c.strokeStyle = t; c.lineCap = 'round'; c.lineWidth = Math.max(2.4, 14 * (1 - u)); c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X, Y); c.stroke();
  if (d.hit > .5) return; const g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(255,252,244,${r2(Math.max(a, .5))})`); g.addColorStop(.1, `rgba(255,246,232,${r2(.95 * a)})`); g.addColorStop(.3, `rgba(255,220,190,${r2(.5 * a)})`); g.addColorStop(.6, `rgba(255,206,176,${r2(.16 * a)})`); g.addColorStop(1, 'rgba(255,200,170,0)'); c.globalCompositeOperation = 'screen'; c.fillStyle = g; c.fillRect(X - R, Y - R, 2 * R, 2 * R); c.globalCompositeOperation = 'source-over';      // light is added to the sky, not laid over it
}
function him(c, d, A) {
  if (d.bx === undefined || Math.abs(d.bx) > 40) return;
  const x = d.bx * HUD.deg, y = -d.by * HUD.deg, put = (id, s, alpha) => { const p = art.sprites[id]; if (p && alpha > .01) A.put(id, { dx: x - p[6], dy: y - p[7], sx: s, sy: s, alpha }); };
  if (d.shot > .005) trail(c, d, x, y);
  const burst = Math.min(1, d.gone * 5), k = clamp(d.big / 1.3, .45, 1);
  put('smoke', .5 * k, d.hit * (1 - ramp(d.gone, .55, 1))); if (d.hit < .9) put('bogey', clamp(d.big * .05, .016, .2), .9 * (1 - d.hit)); put('boom', (.1 + burst * .3) * k, d.hit * (1 - ramp(d.gone, .4, .9)));
}

/* standing where it parks, and not on the runway */
export const parkedAt = S => !own.airborne(S) && S.air.ias <= 1.5 && Math.abs(off180(S.air.hdg - own.RUNWAY)) > 15;
/* The same through the windows of a photo that looks down into the cockpit. `cam`: the middle of its picture, its focal length, how many degrees it looks down. A row of the one is a row of
   the other, so it is bent into place row by row. With `parked` something else covers it while the jet stands; `over` is what lies on it; `hole`: from which row of the photo on there are only windows so far and further
   from its middle */
export function lookout({ id, view, cam: [cx, cy, f, down], windows, hole, box: [x, y, w, h], parked, over }) {
  const UP = 560, LOW = 1090, HALF = 1390, Q = Math.min(1, Math.round(f / FAR * 11) / 10), mine = { v: null, key: '' };      // no finer than this photo shows it
  return { id, view, kind: 'inst', name: 'OUTSIDE', deco: true, art, x, y, w, h, data: S => ({ ...looks(S), ...foe(S), stand: parked && parkedAt(S) ? 1 : 0, ...(over ? over.data(S) : {}) }), smooth: { ...EASE, ...FOE, stand: 2.2 }, read: SAYS,
    draw(c, d, A) {
      if (!(d.stand > .995) && unpack(c, A)) {
        /* which way is down, as the camera has it: how far it looks down on the land, how far that leans, and how far aside of the nose it looks */
        const p = d.pitch * RAD, b = d.bank * RAD, t0 = down * RAD, n = [Math.sin(b) * Math.cos(p), Math.cos(b) * Math.cos(p), -Math.sin(p)], F = [0, Math.sin(t0), Math.cos(t0)], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], flat = u => u.map((q, i) => q - n[i] * dot(n, u));
        const tilt = Math.asin(clamp(dot(n, F), -1, 1)), lean = Math.atan2(n[0], n[1] * Math.cos(t0) - n[2] * Math.sin(t0)), a = flat([0, 0, 1]), q = flat(F), aside = Math.atan2(n[0] * (a[1] * q[2] - a[2] * q[1]) + n[1] * (a[2] * q[0] - a[0] * q[2]) + n[2] * (a[0] * q[1] - a[1] * q[0]), dot(a, q)) / RAD;
        const e = { ...d, turn: d.turn + aside, stand: 0 }, key = JSON.stringify(e), level = Math.abs(lean) < .01;
        /* which rows and columns of its picture the windows need */
        const C = Math.cos(lean), I = Math.sin(lean); let top = 1e9, foot = -1e9, l = 1e9, r = -1e9; for (const [u, v] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { const X = (u - cx) * C - (v - cy) * I, Y = (u - cx) * I + (v - cy) * C; top = Math.min(top, Y); foot = Math.max(foot, Y); l = Math.min(l, X); r = Math.max(r, X); }
        const q1 = level ? Q : Math.min(Q, .5); if (!mine.v) mine.v = sheetOf(2 * HALF * Q, (UP + LOW) * Q);
        if (key !== mine.key) { mine.key = key; const k = mine.v.getContext('2d'); k.setTransform(q1, 0, 0, q1, 0, 0); k.clearRect(0, 0, 2 * HALF, UP + LOW); k.translate(HALF, UP); k.imageSmoothingQuality = 'low'; const at = u => FAR * Math.tan(tilt + Math.atan(u / f)), deep = clamp(Math.ceil(at(Math.min(foot, f * 1.2))) + 3, 2, LOW), v = hole && at(hole[0] - cy); world(k, e, { half: HALF, down: deep, hole: level && hole ? [Math.round(v), Math.floor(Math.min(hole[1] * (FAR * Math.cos(tilt) + v * Math.sin(tilt)) / f, hole[1] / (w / 2) * HALF)) - 8] : undefined, Q: q1 }); }
        /* leaning, the rows go on a sheet of their own first, half as fine, and that is turned: a turn is quick, and so has the drawing to be */
        const s = 2, cs = Math.cos(tilt), sn = Math.sin(tilt), q2 = level ? 1 : .5; let k2 = c, x2 = 0, y2 = 0; c.save(); c.beginPath(); windows.forEach(P => trace(c, P)); c.clip('evenodd');
        if (level) c.translate(cx, cy); else { const wide = Math.ceil((r - l) * q2) + 2, high = Math.ceil((foot - top) * q2) + 4; if (!mine.r) mine.r = sheetOf(8, 8); if (mine.r.width < wide || mine.r.height < high) { mine.r.width = Math.max(mine.r.width, wide); mine.r.height = Math.max(mine.r.height, high); } k2 = mine.r.getContext('2d'); x2 = l; y2 = Math.floor(top); }
        k2.imageSmoothingQuality = 'low';
        for (let Y = Math.floor(top); Y < foot; Y += s) {
          const at = u => FAR * Math.tan(clamp(tilt + Math.atan(u / f), -.6, 1.4)), v0 = at(Y), v1 = at(Y + s), k = f / (FAR * (cs + (v0 + v1) / 2 / FAR * sn)), from = (v0 > LOW - 4 ? Math.max(0, 2 * (LOW - 4) - v0) : Math.max(v0, 4 - UP)) + UP;      // over its upper edge the sky is of one colour, under its lower one the ground goes back as in a mirror
          const L = l / k, R = r / k, big = Math.max(1, (R - L) / (2 * HALF)), half = (R - L) / 2 / big, X0 = clamp(HALF + (L + R) / 2 - half, 0, 2 * HALF - 2 * half);
          k2.drawImage(mine.v, X0 * q1, from * q1, 2 * half * q1, Math.max(1, Math.min(v1 - v0, UP + LOW - from) * q1), level ? l : 0, (Y - y2) * q2, (r - l) * q2, s * q2);
        }
        if (!level) { c.translate(cx, cy); c.rotate(-lean); c.imageSmoothingQuality = 'low'; c.drawImage(mine.r, 0, 0, (r - l) * q2, (foot - y2) * q2, x2, y2, r - l, foot - y2); }
        c.restore();
        if (d.on === 'high') { const N = noseAt(view); c.save(); c.beginPath(); windows.forEach(P => trace(c, P)); c.clip('evenodd'); c.translate(N.x, N.y); c.scale(N.degX / HUD.deg, N.degY / HUD.deg); him(c, d, A); c.restore(); }
      }
      if (over) over.draw(c, d, A);
    } };
}
/* the two sheets of glass, and what they leave of the light: bluer at their sides than in the middle */
const NEAR = [[569, 100], [729, 35], [1206, 35], [1367, 100], [1346, 225], [1270, 330], [1254, 380], [1244, 600], [1238, 660], [1214, 716], [728, 716], [704, 660], [698, 600], [684, 380], [670, 330], [598, 225]], FARTHER = [[640, 119], [773, 66], [1165, 66], [1301, 119], [1291, 175], [1256, 376], [686, 376], [650, 175]];
let turned = null;
const outside = { id: 'outside_hud', view, kind: 'inst', name: 'OUTSIDE', deco, art, x: 0, y: 0, w: 1920, h: 1080,
  data(S) {
    return { ...looks(S), ...foe(S) };
  },
  smooth: { ...EASE, ...FOE },
  draw(c, d, A) {
    const at = noseAt(view);
    if (unpack(c, A)) {
      const level = Math.abs(d.bank) < .5; c.save(); c.beginPath(); VIEW.forEach(P => trace(c, P)); c.clip(); c.translate(at.x, at.y);
      if (level) { c.translate(0, d.pitch * at.degY); const y = at.y + d.pitch * at.degY; world(c, d, { half: 985, down: clamp(Math.ceil(890 - y), 2, DEEP), hole: [Math.round(758 - y), 645], Q: 1 }); }
      else {                                                                 // leaning, it goes on a sheet of its own first, a little less fine, and that is turned: a turn is quick, and so has the drawing to be
        const Q = .7, HALF = 1240, up = 1000, y = d.pitch * at.degY, C = Math.cos(d.bank * RAD), I = Math.sin(d.bank * RAD); let half = 0, foot = 0; for (const [u, v] of [[0, 0], [1920, 0], [0, 880], [1920, 880]]) { half = Math.max(half, Math.abs((u - at.x) * C - (v - at.y) * I) + 4); foot = Math.max(foot, (u - at.x) * I + (v - at.y) * C); }
        const v = turned ||= sheetOf(2 * HALF * Q, (up + DEEP) * Q), k = v.getContext('2d'); half = Math.min(HALF, Math.ceil(half)); k.setTransform(Q, 0, 0, Q, 0, 0); k.clearRect(0, 0, 2 * HALF, up + DEEP); k.translate(HALF, up); k.imageSmoothingQuality = 'low'; world(k, d, { half, down: clamp(Math.ceil(foot - y) + 4, 2, DEEP), Q });
        c.rotate(-d.bank * RAD); c.imageSmoothingQuality = 'low'; c.drawImage(v, -HALF, y - up, 2 * HALF, up + DEEP);
      }
      c.restore();
      if (d.on === 'high') { c.save(); c.beginPath(); VIEW.forEach(P => trace(c, P)); c.clip(); c.translate(at.x, at.y); him(c, d, A); c.restore(); }
    }
    c.save(); c.beginPath(); VIEW.forEach(P => trace(c, P)); c.clip(); c.globalCompositeOperation = 'multiply';
    const tint = (P, g, ...stops) => { stops.forEach(([at, ink]) => g.addColorStop(at, ink)); c.beginPath(); trace(c, P); c.fillStyle = g; c.fill(); };
    tint(NEAR, c.createLinearGradient(690, 0, 1250, 0), [0, 'rgb(203,209,232)'], [.32, 'rgb(198,215,226)'], [.68, 'rgb(198,215,226)'], [1, 'rgb(203,209,232)']); tint(FARTHER, c.createLinearGradient(0, 66, 0, 376), [0, 'rgb(221,231,247)'], [.45, 'rgb(221,231,247)'], [1, 'rgb(240,244,250)']); c.restore();
    for (const id of ['bowL', 'bowR', 'glassF', 'dashL', 'dashR']) A.put(id);
    /* the end of a word of the right display, just outside what glass.js covers */
    c.fillStyle = 'rgb(16,16,18)'; c.fillRect(1371, 1021, 16, 34);
  },
  read: SAYS };
export const gauges = [
  outside, hud({ id: 'hud', view, name: 'HUD' }), speedTape({ id: 'asi', view, name: 'AIRSPEED' }), altTape({ id: 'alt', view, name: 'ALTITUDE' }),
  ufcp({ id: 'ufcpG_hud', view, deco }), ufcpDots({ id: 'hnsG_hud', view, deco }), mfcd({ id: 'mfcdL_hud', view, deco, side: 'l' }), mfcd({ id: 'mfcdR_hud', view, deco, side: 'r' }), status({ id: 'statG_hud', view, deco }), master({ id: 'masterW_hud', view, deco }),
];
