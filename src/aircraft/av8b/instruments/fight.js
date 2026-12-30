/* ============================================================
   AV-8B · INSTRUMENTS · FOR A FIGHT
   The HUD, both displays and MASTER ARM in one picture: tools/instruments/av8b/fight-photo.py puts the photo together, dark, and glass.js lights it. In a fight the
   windows show the sky of kit/outside.js and whoever is in it; in the other scenes they show what the picture `hud` does, laid under this one with the same horizon.
   26 pixels are a degree, and the nose of the jet points at 961, 104: measured on the ladder of pages 166 to 168.
   ============================================================ */
import { art } from './fight.art.js';
import { CAM, HUD, NEAR, cautLts, channels, engPanel, hud, modeLts, mpcd, odu, threatLts, ufc, warnLts } from './glass.js';
import { fightSky, painted } from './hud.js';
import { spotter } from '../../kit/spotter.js';
import { gauges as front } from './front.js';
import * as own from '../systems.js';

const view = 'fight', deco = true, cam = CAM.fight;
/* the windows, round their edges, as tools/make-windows.py found them */
const WINDOWS = [[[752, 475], [752, 506], [761, 506], [761, 499]], [[1167, 471], [1161, 503], [1168, 502]], [[1190, 164], [1187, 168], [1187, 236], [1189, 236], [1198, 195], [1198, 189], [1195, 181], [1195, 171], [1193, 166]], [[728, 164], [723, 170], [723, 182], [719, 187], [719, 191], [721, 195], [729, 237], [732, 240], [732, 178], [731, 168]], [[0, 287], [0, 1079], [182, 1079], [182, 1077], [186, 1073], [207, 1068], [219, 1061], [243, 1055], [258, 1054], [297, 1019], [293, 985], [290, 976], [292, 962], [289, 951], [284, 907], [280, 893], [280, 880], [278, 876], [278, 838], [292, 825], [302, 821], [307, 815], [341, 802], [341, 772], [343, 769], [344, 742], [347, 732], [348, 710], [352, 702], [352, 697], [356, 692], [366, 665], [373, 660], [386, 639], [408, 612], [409, 606], [416, 596], [432, 582], [458, 567], [470, 554], [486, 542], [508, 530], [546, 517], [585, 512], [674, 512], [677, 514], [687, 514], [705, 511], [718, 511], [720, 509], [716, 471], [713, 412], [711, 407], [711, 392], [708, 371], [708, 352], [706, 345], [701, 284], [702, 276], [700, 272], [700, 260], [696, 247], [696, 240], [694, 237], [694, 224], [690, 211], [690, 198], [694, 184], [696, 164], [729, 134], [744, 134], [747, 137], [762, 220], [760, 253], [764, 262], [770, 384], [771, 397], [774, 402], [776, 429], [775, 471], [778, 485], [781, 489], [805, 489], [807, 487], [807, 467], [810, 464], [815, 464], [817, 462], [817, 440], [820, 437], [845, 436], [848, 439], [847, 463], [849, 466], [849, 488], [853, 492], [912, 490], [1073, 490], [1079, 486], [1141, 486], [1143, 484], [1146, 474], [1148, 454], [1145, 440], [1148, 374], [1151, 369], [1152, 329], [1156, 259], [1159, 254], [1158, 232], [1153, 227], [1153, 222], [1155, 218], [1158, 192], [1164, 171], [1163, 160], [1166, 148], [1166, 140], [1168, 134], [1171, 132], [1188, 133], [1220, 162], [1228, 200], [1228, 209], [1225, 223], [1221, 232], [1223, 241], [1219, 256], [1217, 274], [1214, 335], [1211, 352], [1209, 407], [1207, 410], [1205, 463], [1203, 487], [1201, 491], [1201, 509], [1203, 511], [1302, 516], [1312, 518], [1343, 519], [1357, 522], [1365, 522], [1371, 516], [1379, 517], [1406, 526], [1424, 534], [1432, 539], [1438, 546], [1452, 553], [1460, 561], [1470, 566], [1475, 566], [1504, 583], [1522, 599], [1537, 620], [1545, 628], [1554, 646], [1558, 650], [1562, 667], [1568, 679], [1567, 683], [1570, 688], [1578, 740], [1579, 788], [1583, 791], [1619, 802], [1631, 808], [1644, 821], [1647, 830], [1645, 873], [1647, 875], [1656, 876], [1673, 887], [1697, 887], [1704, 890], [1711, 899], [1709, 921], [1709, 951], [1706, 978], [1707, 993], [1705, 1001], [1698, 1007], [1689, 1008], [1687, 1010], [1687, 1016], [1684, 1019], [1662, 1019], [1660, 1021], [1670, 1048], [1675, 1055], [1686, 1057], [1706, 1074], [1707, 1079], [1919, 1079], [1919, 307], [1914, 302], [1903, 282], [1891, 266], [1884, 252], [1874, 239], [1864, 222], [1853, 209], [1846, 197], [1803, 147], [1802, 144], [1767, 107], [1719, 61], [1717, 55], [1655, 0], [356, 0], [348, 5], [342, 3], [340, 0], [255, 0], [249, 7], [202, 44], [174, 71], [171, 72], [108, 137], [62, 193], [28, 249], [6, 281]]];
/* the two sheets of glass, up to the posts and a little behind them: the lower edge of the darker half of the nearer one is at 258. Then the pane before the little camera, and the vane on the nose */
const TINT = [[[[734.5, 109], [846, 26.5], [1071.7, 26.5], [1184, 109], [1181, 134], [1168, 180], [1162, 258.6], [756, 258.6], [751, 180], [739, 134]], 'rgba(6,54,64,.42)'], [[[756, 258.6], [1162, 258.6], [1156, 400], [1151, 491], [771, 491], [763, 400]], 'rgba(12,40,46,.28)'],
  [[[694.4, 129], [840.7, 22.5], [1079.3, 22.5], [1224, 129], [1216, 176], [1181, 134], [1184, 109], [1071.7, 26.5], [846, 26.5], [734.5, 109], [739, 134], [704, 176]], 'rgba(10,50,60,.13)'], [[[770, 453], [852, 452], [856, 460], [771, 461]], 'rgba(8,30,34,.4)'],
  [[[868.6, 446], [870.2, 444], [871.4, 487], [868.2, 487]], 'rgba(34,38,38,.92)'], [[[874, 462], [876, 455], [879.6, 460], [880.4, 483], [874.4, 483]], 'rgba(52,56,56,.8)']];
const rims = c => {
  const rim = (P, w) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = w; c.stroke(); };
  c.save(); c.strokeStyle = 'rgba(44,58,62,.82)'; c.lineJoin = 'round'; rim([[703, 158], [694.4, 129], [840.7, 22.4], [1079.3, 22.4], [1224, 129], [1216.4, 158]], 1.3); rim([[739, 133], [734.5, 109], [846, 26.4], [1071.7, 26.4], [1184, 109], [1180.6, 133]], 1.8); c.restore();
};
/* the knobs that other pictures work, turned to where they are */
const KNOBS = { rwrKnob: [48, { off: -146, on: -89, vol: 48 }], ecmKnob: [-135, { off: -135, stby: -63, bit: 0, rcv: 52, rpt: 135 }], mpcdLBrt: [137, { off: 230, brt: 137 }], mpcdRBrt: [137, { off: 225, brt: 137 }], ufcBrt: [155, { off: 225, brt: 155 }] };
const AT = { rwrKnob: [1546, 800, 11], ecmKnob: [1552.2, 957, 17], mpcdLBrt: [595.2, 721.1, 12], mpcdRBrt: [1327.2, 727.5, 12], ufcBrt: [1103.2, 605.5, 17] };
const knob = id => { const [x, y, r] = AT[id], [home, to] = KNOBS[id]; return { id: id + '_fight', view, kind: 'inst', name: id, deco, art, x: Math.floor(x - r - 2), y: Math.floor(y - r - 2), w: 2 * r + 5, h: 2 * r + 5, data: S => ({ a: to[S.sw[id]] - home }), smooth: { a: 9 }, draw(c, d, A) { if (Math.abs(d.a) > .5) A.put(id, { rot: d.a }); }, read: S => S.sw[id] }; };
/* the standby ball, its upper half: that of the front panel, laid where this one is */
const ball = front.find(g => g.id === 'adi_front'), BALL = { x: 1015.5 - 1250.6 * .72, y: 1069.5 - 947.5 * .72, s: .72 };
const adi = { ...ball, id: 'adi_fight', view, art, x: 978, y: 1030, w: 76, h: 50, draw(c, d, A) { c.save(); c.translate(BALL.x, BALL.y); c.scale(BALL.s, BALL.s); ball.draw(c, d, A); c.restore(); } };

export const gauges = [
  painted({ id: 'out_fight', view, frame: { s: cam.deg / HUD.deg, x: cam.x - HUD.x * cam.deg / HUD.deg, y: cam.y - HUD.nose * cam.deg / HUD.deg, windows: WINDOWS, edges: c => { TINT.forEach(([P, ink]) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = ink; c.fill(); }); rims(c); } } }),
  fightSky({ id: 'sky_fight', view, art, cam, glass: TINT.map(([poly, fill]) => ({ poly, fill })), edges: rims }),
  hud({ id: 'hudF', view, name: 'HUD' }),
  ufc({ id: 'ufc_fight', view, deco, clean: true }), odu({ id: 'odu_fight', view, deco, clean: true }), channels({ id: 'chans_fight', view, deco, clean: true }), engPanel({ id: 'engP_fight', view, deco }),
  mpcd({ id: 'mpcdLF', view, side: 'l', name: 'LEFT MPCD', near: NEAR }), mpcd({ id: 'mpcdRF', view, side: 'r', name: 'RIGHT MPCD', near: NEAR }),
  modeLts({ id: 'modeLtsF', view, name: 'MASTER MODE LIGHTS', clean: true }), warnLts({ id: 'warnRF', view, deco }), threatLts({ id: 'threatF', view }), cautLts({ id: 'cautLF', view, deco }), adi, ...Object.keys(KNOBS).map(knob),
  /* the hit, seen from outside: on the left of the glass, where only the sky is */
  spotter({ id: 'hitF', view, box: [96, 96, 560, 340], when: S => (!own.diving(S) || own.away(S)) && own.settledDown(S), far: S => own.seenFrom(S)[0], up: S => own.seenFrom(S)[1] }),
];
