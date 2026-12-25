/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · THE WHOLE COCKPIT
   The opening picture, everything in it small, and nothing here is worked. It was taken on the stand, on battery, with a good deal
   alight and the canopy open. Every screen, lamp and word of it was wiped off the photo itself (tools/photos/jf17/pit-clean.jpg); what is lit now is glass.js.

   What is outside is the land of hud.js, from the stand to the climb: never the photo's own, or the two views would look out on two places.
   When the canopy is shut its bow with the mirrors is there, from page 12 too, laid over this photo by the edge of the windshield both of them show.
   ============================================================ */
import { art } from './pit.art.js';
import { altTape, clock, gearLights, hud, master, mfcd, noseAt, speedTape, status, ufcp, ufcpDots, warnings } from './glass.js';
import { lookout } from './hud.js';
import * as own from '../systems.js';

const view = 'pit', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const off180 = v => ((v + 540) % 360 + 360) % 360 - 180;
const inst = o => ({ view, kind: 'inst', art, deco: true, read: () => '', ...o });
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ============================================================
   WHAT IS OUTSIDE      hud.js paints it: the same land from the same place, seen by this photo's camera. Its picture reaches a pixel or two over the edge of the frame, and the frame's own edge lies on it
   ============================================================ */
const PANES = [[[1568,521],[1565,523],[1563,535],[1562,536],[1562,541],[1566,547],[1560,567],[1558,569],[1549,572],[1530,572],[1529,571],[1514,570],[1512,571],[1510,585],[1513,587],[1534,594],[1559,607],[1571,611],[1581,616],[1584,616],[1586,615],[1588,594],[1589,593],[1589,587],[1590,586],[1589,552],[1586,546],[1585,541],[1582,538],[1579,532],[1571,523]],[[1583,488],[1581,489],[1579,500],[1578,501],[1572,501],[1568,503],[1568,512],[1587,532],[1590,540],[1592,541],[1594,540],[1592,489],[1590,488]],[[1105,275],[1103,276],[1103,280],[1101,285],[1101,292],[1099,297],[1097,312],[1096,313],[1096,318],[1095,319],[1095,325],[1094,326],[1094,333],[1103,341],[1106,340],[1106,294],[1107,293],[1107,276]],[[809,275],[807,276],[807,304],[806,305],[806,347],[808,348],[811,347],[815,337],[821,332],[817,302],[814,293],[811,276]],[[1457,-4],[1457,1],[1484,27],[1489,34],[1528,79],[1575,147],[1610,212],[1610,214],[1620,235],[1623,244],[1628,253],[1628,255],[1638,278],[1638,281],[1644,297],[1644,300],[1647,306],[1648,312],[1651,319],[1651,322],[1657,338],[1658,346],[1659,347],[1659,350],[1662,359],[1662,363],[1665,372],[1666,381],[1668,386],[1669,395],[1671,400],[1671,404],[1673,409],[1673,415],[1674,416],[1674,422],[1675,423],[1675,431],[1676,432],[1676,441],[1677,442],[1677,449],[1678,450],[1678,458],[1679,459],[1679,467],[1680,468],[1680,477],[1681,478],[1683,554],[1682,555],[1681,590],[1680,591],[1679,616],[1678,617],[1678,626],[1677,627],[1675,660],[1715,706],[1734,731],[1756,756],[1775,782],[1808,819],[1811,826],[1841,861],[1858,878],[1861,879],[1864,882],[1864,884],[1917,936],[1923,937],[1923,-4]],[[323,603],[327,614],[327,617],[331,618],[389,590],[391,590],[406,583],[406,579],[402,567],[402,555],[403,552],[421,521],[442,491],[458,473],[482,451],[505,428],[526,411],[560,390],[580,380],[592,376],[597,376],[598,375],[635,376],[636,375],[644,374],[653,370],[666,368],[667,367],[672,367],[673,366],[767,365],[768,366],[777,366],[779,367],[782,365],[782,351],[784,348],[791,348],[793,347],[794,296],[793,295],[793,267],[792,266],[792,245],[791,244],[791,232],[790,231],[790,218],[789,217],[789,208],[788,207],[788,198],[787,197],[786,179],[785,178],[785,172],[784,171],[784,163],[783,162],[783,156],[782,155],[782,150],[781,149],[780,139],[779,138],[778,126],[779,125],[779,116],[780,115],[782,79],[783,78],[797,78],[799,77],[799,70],[800,69],[811,69],[812,70],[813,82],[814,83],[815,93],[816,94],[817,108],[818,109],[819,120],[820,121],[821,130],[822,131],[822,139],[823,140],[823,149],[822,150],[823,188],[824,189],[824,203],[825,204],[826,223],[827,224],[828,259],[829,260],[829,270],[830,271],[830,279],[831,280],[831,301],[829,304],[829,315],[830,316],[830,322],[831,323],[832,330],[837,332],[835,333],[835,339],[837,343],[837,346],[839,347],[844,347],[847,345],[847,343],[839,333],[841,332],[847,336],[853,346],[857,349],[858,348],[945,348],[947,347],[948,336],[950,332],[955,328],[957,328],[958,329],[961,329],[966,333],[967,338],[969,340],[969,346],[972,348],[997,348],[999,347],[1000,342],[1004,339],[1008,339],[1011,342],[1012,346],[1015,348],[1060,348],[1063,346],[1065,340],[1071,333],[1082,331],[1083,315],[1084,314],[1084,308],[1085,307],[1085,301],[1082,297],[1082,293],[1083,292],[1083,285],[1085,279],[1085,270],[1086,269],[1086,251],[1087,250],[1087,235],[1088,234],[1088,220],[1089,219],[1089,205],[1090,204],[1090,169],[1091,168],[1091,162],[1092,161],[1092,149],[1091,147],[1092,146],[1094,125],[1095,124],[1096,112],[1098,105],[1102,70],[1103,69],[1114,69],[1115,70],[1115,77],[1117,78],[1130,78],[1131,79],[1132,92],[1133,93],[1133,108],[1134,109],[1134,118],[1135,119],[1135,136],[1134,137],[1134,142],[1132,149],[1132,157],[1131,158],[1128,184],[1127,185],[1127,195],[1126,196],[1125,217],[1124,218],[1124,229],[1123,230],[1121,272],[1120,273],[1120,313],[1119,314],[1119,347],[1121,348],[1129,348],[1131,350],[1132,353],[1131,365],[1133,366],[1241,366],[1242,367],[1247,367],[1248,368],[1253,368],[1258,370],[1262,370],[1269,373],[1281,375],[1282,376],[1288,376],[1289,377],[1314,376],[1326,380],[1329,380],[1331,382],[1356,395],[1379,410],[1408,433],[1432,450],[1460,477],[1468,488],[1470,489],[1472,488],[1472,457],[1470,456],[1470,442],[1471,441],[1570,441],[1576,438],[1578,434],[1579,424],[1582,422],[1582,418],[1579,410],[1578,401],[1573,384],[1572,375],[1569,367],[1569,363],[1568,362],[1566,351],[1555,318],[1546,301],[1546,299],[1542,292],[1542,290],[1538,283],[1538,281],[1524,250],[1522,248],[1506,217],[1491,193],[1488,190],[1458,146],[1425,107],[1371,54],[1324,17],[1300,2],[1298,0],[1298,-4],[616,-4],[616,0],[613,3],[592,16],[538,59],[484,114],[460,142],[450,155],[449,158],[439,172],[423,192],[385,262],[383,269],[378,278],[378,280],[374,287],[372,294],[362,315],[360,324],[352,346],[352,349],[344,370],[344,373],[341,382],[341,386],[339,391],[338,400],[335,409],[335,414],[333,419],[333,423],[330,432],[328,453],[327,454],[327,462],[326,463],[326,471],[325,472],[325,479],[324,480],[324,487],[323,488],[323,497],[322,498],[321,572],[322,573],[322,586],[323,587]],[[468,-4],[-4,-4],[-4,927],[2,926],[18,914],[36,897],[44,891],[72,862],[104,825],[121,803],[134,789],[165,748],[178,734],[201,704],[239,660],[239,647],[238,646],[238,635],[237,634],[237,624],[236,623],[236,613],[235,612],[234,581],[233,580],[233,567],[232,566],[232,507],[233,506],[233,482],[234,481],[235,462],[236,461],[238,436],[240,429],[240,421],[241,420],[243,402],[245,397],[247,383],[249,378],[250,369],[251,368],[253,355],[255,350],[255,345],[278,276],[279,270],[285,259],[285,257],[288,252],[288,250],[291,245],[294,236],[298,229],[300,222],[303,218],[305,211],[316,190],[318,188],[326,171],[328,169],[331,162],[336,155],[345,138],[357,122],[367,106],[370,103],[385,80],[402,61],[409,51],[421,39],[425,33],[433,25],[451,11],[453,12],[467,2],[468,1]]];
const N = noseAt(view), DOWN = Math.atan((540 - N.y) / 1061) / RAD;           // so far it looks down: the horizon is where the HUD has it
/* the two sheets of the HUD and what they leave of the light, measured on both sides of their edges */
const OUTER = [[792, 98], [782.4, 42.6], [853.5, 12.8], [1061, 12.8], [1132.8, 42.4], [1124, 98], [1121, 347], [796, 347]], INNER = [[805.4, 68], [803.8, 50], [865.5, 24], [1049, 24], [1111.8, 49.6], [1109.4, 68], [1084, 300], [1082, 347], [833, 347], [832, 300]];
const glass = { data: () => ({}), draw(c) {
  const add = P => { P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  c.save(); c.beginPath(); PANES.forEach(add); c.clip('evenodd'); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(217,229,242)'; c.beginPath(); add(OUTER); add(INNER); c.fill('evenodd');
  const f = c.createLinearGradient(0, 110, 0, 148); f.addColorStop(0, 'rgb(186,199,234)'); f.addColorStop(1, 'rgb(214,221,232)'); c.fillStyle = f; c.beginPath(); add(INNER); c.fill(); c.restore();
} };
const outside = lookout({ id: 'outside_pit', view, cam: [960, 540, 1061, DOWN], windows: PANES, hole: [655, 712], box: [0, 0, 1920, 944], over: glass });
const frame = inst({ id: 'frame_pit', name: 'FRAME', x: 0, y: 0, w: 1920, h: 944, data: () => ({ on: 1 }), draw(c, d, A) { A.put('rim'); A.put('edges'); } });

/* ============================================================
   THE CANOPY      open in the photo. Its bow comes down from above and behind; shut, it lies on the sill. The mirrors show where the jet is
   ============================================================ */
const MIRRORS = [['mirL', 132, 187], ['mirR', 1642, 168]];
const canopy = inst({
  id: 'canopy_pit', name: 'CANOPY', x: 0, y: 0, w: 1920, h: 980, data: S => ({ up: r3(S.canopy), on: own.airborne(S) ? 0 : 1 }), smooth: { up: 9 },
  draw(c, d, A) {
    if (d.up > .985) return; c.save(); c.translate(960, -1250 * d.up); const k = 1 + .5 * d.up; c.scale(k, k); c.translate(-960, 0); A.put('bowL'); A.put('bowR');
    if (d.on) for (const [id, x, y] of MIRRORS) { const p = art.sprites[id]; if (p) A.put(id, { dx: x - (id === 'mirL' ? 5 : 155), dy: y }); }
    c.restore();
  },
  read: S => S.canopy > .98 ? 'open' : S.canopy < .02 ? 'shut' : 'on its way',
});

/* ============================================================
   SWITCHES THAT ARE WORKED IN OTHER PICTURES      a few pixels each, but they must not say something else
   ============================================================ */
const gear = inst({ id: 'gearLever_pit', name: 'LANDING GEAR LEVER', x: 474, y: 910, w: 94, h: 162, data: S => ({ up: S.sw.gearLever === 'up' ? 1 : 0 }), draw(c, d, A) { if (d.up) A.face('gearUp'); }, read: S => S.sw.gearLever === 'up' ? 'UP' : 'DN' });
/* the photo has them turned up, pointer to the right; left is off, up is the middle */
const KNOB = { min: 270, off: 270, mid: 0, max: 90 };
const knob = (id, face, x, name) => inst({ id: id + '_pit', name, x: x - 20, y: 610, w: 40, h: 30, data: S => ({ a: KNOB[S.sw[id]] ?? 90 }), smooth: { a: 14 },
  draw(c, d, A) { if (Math.abs(d.a - 90) < .5) return; A.face(face); const s = Math.sin((d.a - 0) * RAD), k = Math.cos(d.a * RAD), y = 625.2, at = r => [x + s * r * 14.2, y - k * r * 9.6]; c.lineCap = 'butt'; c.strokeStyle = 'rgba(24,26,31,.85)'; c.lineWidth = 4.6; line(c, at(-.18), at(.98)); c.strokeStyle = 'rgb(206,206,200)'; c.lineWidth = 1.9; line(c, at(-.06), at(.97)); },
  read: S => ({ min: 'LEFT', off: 'OFF', mid: 'MIDDLE', max: 'RIGHT' })[S.sw[id]] || '' });
const chute = inst({ id: 'dragChute_pit', name: 'D/CH SWITCH', x: 494, y: 652, w: 44, h: 42, data: S => ({ t: { deploy: -1, mid: 0, jett: 1 }[S.sw.dragChute] ?? 0 }), smooth: { t: 22 },
  draw(c, d, A) { if (Math.abs(d.t) < .02) return; A.face('dch'); const x = 509.5 + (d.t > 0 ? 1.4 : -.8) * Math.abs(d.t), y = 675 + d.t * (d.t < 0 ? 9.5 : 7); c.lineCap = 'round'; c.strokeStyle = 'rgba(12,13,15,.6)'; c.lineWidth = 6; line(c, [518, 669], [x + 1.2, y + 1.4]); c.strokeStyle = 'rgb(104,110,116)'; c.lineWidth = 3.4; line(c, [518, 668.6], [x, y]); c.fillStyle = 'rgb(168,168,160)'; c.beginPath(); c.arc(x, y, 2.8, 0, 7); c.fill(); },
  read: S => ({ deploy: 'DEPLOY', mid: 'MIDDLE', jett: 'JETT' })[S.sw.dragChute] || '' });
/* off in the photo, the lever down to the right */
const clockSw = inst({ id: 'clockSw_pit', name: 'CLOCK SWITCH', x: 1392, y: 744, w: 24, h: 26, data: S => ({ on: S.sw.clockSw === 'on' ? 1 : 0 }),
  draw(c, d) { if (!d.on) return; c.fillStyle = 'rgb(33,33,32)'; path(c, [[1401.6, 760.4], [1409, 760], [1409, 767.4], [1402, 767.4]]); c.fill(); c.lineCap = 'round'; c.strokeStyle = 'rgb(128,124,120)'; c.lineWidth = 2.6; line(c, [1403.4, 756.6], [1407.2, 752.2]); }, read: S => S.sw.clockSw === 'on' ? 'ON' : 'OFF' });

/* The magnetic compass: a card that floats round, its figures in tens of degrees growing to the left. Read off the photo: 30 degrees are 17 pixels in the middle, and the line stands 17 degrees right of it */
const compass = inst({ id: 'compass_pit', name: 'COMPASS', x: 1500, y: 500, w: 70, h: 40, data: S => { const m = off180(S.air.hdg - 6) * RAD; return { s: r3(Math.sin(m)), k: r3(Math.cos(m)) }; }, smooth: { s: 3, k: 3 },
  draw(c, d, A) {
    A.face('card'); const h = Math.atan2(d.s, d.k) / RAD; c.save(); path(c, [[1505.5, 509], [1535, 511.5], [1564, 509], [1561, 533.5], [1535, 536], [1503.5, 533.5]]); c.clip(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 8.4px Arial, sans-serif';
    for (let v = 0; v < 360; v += 5) { const a = (17 + off180(h - v)) * RAD; if (Math.abs(a) > 1.25) continue; const k = Math.cos(a), x = 1536.5 + 33 * Math.sin(a), y = 511 + 2.6 * k; c.strokeStyle = `rgba(150,152,146,${r2(.15 + .5 * k)})`; c.lineWidth = .9; line(c, [x, y], [x - .4, y + (v % 10 ? 4 : 6.4)]); if (v % 30) continue; c.save(); c.translate(x - .8, y + 11.6); c.scale(Math.max(.35, k), 1); c.fillStyle = `rgba(186,188,182,${r2(.25 + .55 * k)})`; c.fillText(String(v / 10), 0, 0); c.restore(); }
    c.restore(); c.strokeStyle = 'rgba(222,220,212,.9)'; c.lineWidth = 1.2; line(c, [1548.2, 506], [1547.4, 512], [1543.6, 533]);
  },
  read: S => `${Math.round((S.air.hdg - 6 + 720) % 360)}\u00b0 magnetic` });

/* ---------------- with light in it ---------------- */
const lit = { view, deco: true, art };
export const gauges = [
  outside, frame, canopy,
  hud({ ...lit, id: 'hud_pit' }), speedTape({ ...lit, id: 'asi_pit' }), altTape({ ...lit, id: 'alt_pit' }),
  mfcd({ ...lit, id: 'mfcdL_pit', side: 'l', face: 'mfcdL' }), mfcd({ ...lit, id: 'mfcdC_pit', side: 'c', face: 'mfcdC' }), mfcd({ ...lit, id: 'mfcdR_pit', side: 'r', face: 'mfcdR' }),
  ufcp({ ...lit, id: 'ufcpG_pit', face: 'ufcp' }), ufcpDots({ ...lit, id: 'hnsG_pit' }), status({ ...lit, id: 'statG_pit', face: 'stat' }), master({ ...lit, id: 'masterW_pit', face: 'master' }), warnings({ ...lit, id: 'warnP_pit', face: 'warnP' }),
  compass, gearLights({ ...lit, id: 'gearLts_pit', face: 'gearP' }), gear, clock({ ...lit, id: 'clock_pit' }),
  knob('hudCont', 'contK', 844, 'HUD CONT'), knob('hudBrt', 'brtK', 900.5, 'HUD BRT'), knob('ufcpBrt', 'ufK', 1071, 'UFCP BRT'), chute, clockSw,
];
