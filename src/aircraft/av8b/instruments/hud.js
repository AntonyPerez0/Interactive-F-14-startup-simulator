/* ============================================================
   AV-8B · INSTRUMENTS · HEAD-UP DISPLAY
   The HUD is glass.js. Its face, tools/photos/av8b/hud-clean.jpg, is the photo itself with the green
   taken out of it: stroke by stroke, the runway and the trees grown together from what lies at the
   same height beside them. The rest is only to look right: the up-front control, the option display, the ENGINE
   panel, both displays, the lights, and the switches of other pictures that show here.

   The photo stands on a runway. Higher than 100 ft, and round the ship, `outside` lays sky and land or sea behind the
   frame, drawn by tools/instruments/av8b/hud-plates.py, with the horizon where the HUD has it, and the ship by the rules of perspective.
   ============================================================ */
import { art } from './hud.art.js';
import { HUD, cautLts, channels, engPanel, hud, modeLts, mpcd, noseAt, odu, ufc, warnLts } from './glass.js';
import * as own from '../systems.js';

const view = 'hud', deco = true;
/* The little windows are the photo's own, black, with the figures and the dots taken out (tools/photos/av8b/hud-dark.jpg). The ENGINE
   panel lies in deep shade: white is half as light here, but the windows themselves stay as they are, so they go under it afterwards */
const shaded = (g, by, ...faces) => ({ ...g, draw(c, d, A) { g.draw(c, d, { ...A, face() {} }); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(0,0,0,${by})`; c.fillRect(g.x, g.y, g.w, g.h); c.globalCompositeOperation = 'destination-over'; faces.forEach(f => A.face(f)); c.restore(); } });
/* switched off, a display is as dark as all the rest in this shade */
const dark = g => ({ ...g, draw(c, d, A) { g.draw(c, d, A); if (d.p) return; c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(g.x, g.y, g.w, g.h); c.restore(); } });
/* a yellow line of the chart in the photo shows round the edge of the left display */
const edged = (g, P) => ({ ...g, x: g.x - 3, y: g.y - 3, w: g.w + 6, h: g.h + 3, draw(c, d, A) { c.save(); c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = 'rgb(8,8,9)'; c.lineWidth = 4; c.stroke(); c.restore(); g.draw(c, d, A); } });
/* a switch as it is in the photo, or a cut-out of it in the position it has */
const other = (id, x, y, w, h) => ({ id: id + '_hud', view, kind: 'inst', name: id, deco, art, x, y, w, h,
  data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (art.faces[id + '_' + d.at]) A.face(id + '_' + d.at); }, read: S => S.sw[id] });

/* ---------------- what is outside ---------------- the edges of the frame, the glareshield and the canopy, read off the photo at three times its size */
const VIEW = [[[0, 74], [50, 41], [123.5, 77], [283, 0], [1592, 0], [1610, 11], [1650, 36.5], [1670, 49.5], [1700, 70], [1732, 93.5], [1757, 114], [1797, 149], [1840, 191], [1870, 223], [1893, 249.5], [1898, 262], [1907, 280], [1920, 300], [1920, 1080], [1726, 1080], [1726, 1066], [1722, 1051], [1700, 1031], [1660, 993], [1643.5, 981], [1640.5, 945], [1632, 905], [1620, 868], [1600, 829], [1580, 799], [1555, 771], [1534, 750], [1528.5, 742], [1529, 731], [1521, 725], [1513, 724], [1500, 713], [1490, 701], [1475, 687], [1455, 676.5], [1430, 666], [1400, 658.5], [1350, 653.5], [1250, 651], [1182, 650.5],
  [1186, 600], [1188.7, 550], [1193.4, 500], [1197, 450], [1200, 400], [1203, 375], [1207.5, 350], [1213.6, 320], [1211, 298], [1208.6, 297], [1205, 265], [1197, 254], [1165, 212], [1160, 208.6], [1143.6, 208.6], [1123, 316], [1126.6, 320], [1124.6, 350], [1121.6, 400], [1119.6, 450], [1117, 500], [1113.5, 550], [1112.4, 582.5], [1115.6, 584], [1111, 612], [1109.4, 624.6], [1016, 624.6], [990, 616], [965, 608], [948, 603], [943, 597], [930, 585], [915, 574], [903, 567], [878, 562.4], [850, 567.6], [835, 577], [820, 588], [813, 601.6], [800, 604.6], [780, 610.6], [775, 612], [775, 535], [777, 532], [804.6, 523.6], [806, 521], [802.6, 513], [797, 514], [776, 526], [771, 528.4], [760, 528.4], [757.4, 531], [752, 525], [745.4, 498], [741, 495], [727, 498], [724.6, 502], [726.6, 553], [731, 555.4], [757, 546], [759, 549], [759, 616.6], [752, 624], [740.4, 624], [740.4, 559], [702.6, 559], [701.6, 591], [697, 600], [690, 601.4], [690, 627], [654.4, 627], [651, 600], [647.6, 585], [650, 583], [649, 550], [647, 500], [645, 450], [643, 400], [641, 350], [639, 322], [637, 315], [640.4, 313], [640.4, 305], [630.4, 250], [622.6, 203.4],
  [607, 203.4], [597, 206], [589, 214.6], [579, 225], [569.6, 238], [560, 258], [557, 275], [555, 291], [552.4, 296], [550.4, 318], [555, 350], [560.6, 375], [563, 400], [568, 450], [571.4, 500], [575, 550], [578.4, 600], [582.4, 652], [500, 654], [440, 656], [400, 659], [360, 664.6], [330, 673], [300, 683.6], [275, 699], [255, 716], [240, 735], [215, 765], [198, 783], [172, 806], [150, 836], [129, 868], [113, 910], [102, 958], [97, 1000], [80, 1018], [62, 1030], [40, 1044], [18, 1060], [7, 1080], [0, 1080]],
  [[600.4, 231], [592, 248], [590, 262], [590.6, 295], [596, 326], [601.4, 352], [601, 300]], [[623.6, 608], [631.6, 640], [630.6, 648.6], [621.4, 649]], [[1163.4, 252], [1174, 263], [1175.6, 275], [1174, 297], [1168, 330], [1161.6, 356], [1162.4, 300]], [[1141, 609], [1141.6, 646], [1130.4, 646], [1136, 621]], [[1920, 206], [1909, 222], [1905.6, 236], [1908, 251], [1920, 272]]];
const FAR = HUD.deg * 180 / Math.PI, WAY = 180 / Math.PI;                    // pixels to a radian, straight ahead
const lines = (c, P) => { P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
/* the Tarawa, 820 by 106 ft, her deck 65 over the water. x is how far to the right of the jet her left edge lies, z how far ahead her stern, in ft */
const BLOCKS = [[78, 102, 330, 640, 65, 98], [81, 100, 350, 600, 98, 116], [84, 98, 380, 440, 116, 130], [88, 91, 420, 424, 130, 176], [88, 91, 520, 524, 116, 162]];
function ship(c, d) {
  const turn = d.dh / WAY, s = Math.sin(turn), k = Math.cos(turn), eye = d.alt + 10, to = ([x, y, z]) => [(d.x + x) * k - (d.z + z) * s, y - eye, (d.z + z) * k + (d.x + x) * s];
  const face = (ink, ...P) => {                                              // only what lies ahead of the eye
    const Q = P.map(to), out = []; Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; if (p[2] >= 6) out.push(p); if (p[2] >= 6 !== q[2] >= 6) { const t = (6 - p[2]) / (q[2] - p[2]); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 6]); } });
    if (out.length < 3) return; c.beginPath(); lines(c, out.map(([x, y, z]) => [x / z * FAR, -y / z * FAR])); c.fillStyle = ink; c.fill(); };
  const deck = (ink, x, X, z, Z) => face(ink, [x, 65, z], [X, 65, z], [X, 65, Z], [x, 65, Z]);
  if (d.x > 0) { face('rgba(214,224,226,.5)', [-14, 0, -260], [0, 0, -260], [0, 0, 790], [-9, 0, 740]); face('rgb(104,111,116)', [0, 0, 0], [0, 65, 0], [0, 65, 820], [0, 0, 780]); face('rgb(82,88,92)', [0, 46, 0], [0, 49, 0], [0, 49, 818], [0, 46, 815]); }
  face('rgba(214,224,226,.45)', [-10, 0, -700], [116, 0, -700], [106, 0, 0], [0, 0, 0]); face('rgb(78,84,89)', [0, 0, 0], [106, 0, 0], [106, 65, 0], [0, 65, 0]);
  deck('rgb(66,65,64)', 0, 106, 0, 820); for (let z = 0; z < 820; z += 40) deck(z % 80 ? 'rgba(0,0,0,.03)' : 'rgba(255,255,255,.015)', 0, 106, z, z + 40);
  deck('rgb(196,198,196)', 1, 2, 0, 818); deck('rgb(196,198,196)', 35, 41, 10, 800); deck('rgb(186,112,38)', 36, 40, 10, 800); for (let z = 20; z < 780; z += 24) deck('rgb(66,65,64)', 35, 36, z, z + 9), deck('rgb(66,65,64)', 40, 41, z, z + 9); for (let z = 10; z < 800; z += 30) deck('rgb(166,50,40)', 66, 67, z, z + 18);
  for (const [x, X, z, Z, y, Y] of BLOCKS) { face('rgb(112,118,123)', [x, y, z], [X, y, z], [X, Y, z], [x, Y, z]); face('rgb(142,148,152)', [x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]); for (let k = y + 12; k < Math.min(Y, 129); k += 11) face('rgba(38,44,50,.8)', [x, k, z + 4], [x, k + 2.4, z + 4], [x, k + 2.4, Z - 4], [x, k, Z - 4]); for (let k = z + 38; k < Z; k += 46) face('rgba(40,46,50,.35)', [x, y, k], [x, Y, k], [x, Y, k + 1.6], [x, y, k + 1.6]); if (eye > Y) face('rgb(126,131,134)', [x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]); }
}
const atSea = S => S.air.scene === 'ship', away = S => atSea(S) || own.height(S) > 100;
const outside = { id: 'out_hud', view, kind: 'inst', name: 'OUTSIDE', deco, art, x: 0, y: 0, w: 1920, h: 1080,
  data(S) {
    if (!away(S)) return { on: '' };
    const a = S.air, d = { on: atSea(S) ? 'sea' : 'land', y: noseAt({ mode: S.mode, up: own.height(S) > 1 }), pitch: Math.round(own.pitch(S) * 20) / 20, bank: Math.round(a.bank * 10) / 10 }, dh = ((a.hdg - own.BRC + 540) % 360 + 360) % 360 - 180;
    return d.on === 'sea' && S.gear === 1 && a.ias < 150 && Math.abs(dh) < 60 ? { ...d, ship: 1, dh: Math.round(dh * 10) / 10, alt: Math.round(a.alt * 2) / 2, x: a.ground ? -38 : 55, z: Math.round((a.ias - 20) * 25 - 350) } : d;
  },
  smooth: { pitch: 6, bank: 6, y: 5, x: 1.1 },
  draw(c, d, A) {
    if (!d.on) return;
    c.beginPath(); VIEW.forEach(P => lines(c, P)); c.clip();
    c.save(); c.translate(HUD.x, d.y + d.pitch * HUD.deg); c.rotate(-d.bank * Math.PI / 180);
    c.fillStyle = 'rgb(118,160,190)'; c.fillRect(-2300, -2300, 4600, 2300); c.fillStyle = d.on === 'sea' ? 'rgb(40,66,76)' : 'rgb(84,87,64)'; c.fillRect(-2300, 0, 4600, 2300);
    const at = art.sprites[d.on]; if (at) A.put(d.on, { dx: -at[6], dy: -at[7], sx: 1.75, sy: 1.75 });
    if (d.ship) ship(c, d);
    c.restore();
    /* the two sheets of glass, the upper part of the nearer one the darker */
    const sheet = (ink, P) => { c.beginPath(); lines(c, P); c.fillStyle = ink; c.fill(); }, rim = (P, w) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = 'rgba(28,40,46,.8)'; c.lineWidth = w; c.stroke(); };
    sheet('rgba(16,34,46,.34)', [[556.6, 226], [746, 114], [1023, 116.6], [1208, 231], [1201, 288], [1126, 347.5], [640, 347.5], [569, 285]]); sheet('rgba(16,34,46,.12)', [[640, 347.5], [1126, 347.5], [1110, 630], [654, 630]]); sheet('rgba(16,34,46,.12)', [[606, 165], [737, 81], [1034, 84], [1160, 178], [1160, 201], [1023, 116.6], [746, 114], [608, 196]]);
    rim([[610.6, 203], [606, 165], [737, 81], [1034, 84], [1160, 178], [1155.6, 209]], 1.7); rim([[569, 285], [556.6, 226], [608, 196], [746, 114], [1023, 116.6], [1160, 201], [1208, 231], [1200, 286]], 2);
  },
  read: S => away(S) ? atSea(S) ? 'the sea' : 'in the air' : 'the runway' };
/* with that behind it, the clean glass of the photo is only wanted where it lies over the frame */
const glass = hud({ id: 'hud', view, name: 'HUD', face: 'glass', art }), overIt = { ...glass, data: S => ({ ...glass.data(S), away: away(S) ? 1 : 0 }), draw(c, d, A) { glass.draw(c, d, d.away ? { ...A, face(f) { c.save(); c.beginPath(); c.rect(0, 0, 1920, 1080); VIEW.forEach(P => lines(c, P)); c.clip('evenodd'); A.face(f); c.restore(); } } : A); } };

export const gauges = [
  outside, overIt,
  ufc({ id: 'ufc_hud', view, deco, clean: true }), odu({ id: 'odu_hud', view, deco, clean: true }), channels({ id: 'chans_hud', view, deco, face: 'chans', art }),
  shaded(engPanel({ id: 'engP_hud', view, deco, face: 'eng', art }), .5, 'eng', 'engW'), edged(dark(mpcd({ id: 'mpcdL_hud', view, side: 'l', deco })), [[268.6, 1080], [268.6, 965], [546.5, 963], [547.5, 1080]]), dark(mpcd({ id: 'mpcdR_hud', view, side: 'r', deco })),
  warnLts({ id: 'warnR_hud', view, deco }), cautLts({ id: 'cautL_hud', view, deco }), modeLts({ id: 'modeLts_hud', view, deco }),
  other('mpcdLBrt', 396, 890, 52, 50), other('ufcBrt', 1030, 780, 58, 60), other('comm1Vol', 686, 924, 60, 70), other('comm2Vol', 1028, 920, 60, 70),
  other('mpcdRBrt', 1306, 894, 50, 50), other('rwrKnob', 1570, 978, 54, 54),
];
