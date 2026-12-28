/* ============================================================
   AV-8B · INSTRUMENTS · HEAD-UP DISPLAY
   The HUD is glass.js. Its face, tools/photos/av8b/hud-clean.jpg, is the photo itself with the green
   taken out of it: stroke by stroke, the runway and the trees grown together from what lies at the
   same height beside them. The rest is only to look right: the up-front control, the option display, the ENGINE
   panel, both displays, the lights, and the switches of other pictures that show here.

   The photo stands on a runway. Off the ground, and round the ship, `outside` lays other DCS pictures behind the frame, cut by
   tools/instruments/av8b/hud-plates.py, with the horizon where the HUD has it: the runway of the photo itself, one from 80 ft, the airfield and the
   plain; the open sea from low and from higher up, the Tarawa ahead, beside you and under you. They pass into each other by height and place.
   In a fight it is the sky of all the jets, with whoever is in it: `fightSky`, from kit/outside.js. The view `fight` uses both, in its own windows.
   ============================================================ */
import { art } from './hud.art.js';
import { CAM, HUD, cautLts, channels, engPanel, hud, modeLts, mpcd, noseAt, odu, ufc, warnLts } from './glass.js';
import * as own from '../systems.js';
import { outside as sky } from '../../kit/outside.js';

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
const WAY = 180 / Math.PI, FAR = HUD.deg * WAY, lines = (c, P) => { P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };       // FAR: pixels to a radian, straight ahead
/* the plates: how many of their pixels go to one of the photo. Their pivots are straight ahead, on the horizon */
const PER = { low: .75, sky: .05, plain: 1 / 1.35, run: .72, mid: .66, sea: .77, seaSky: .25, seaLow: .45, seaHi: .4, ship: .8, beside: .8, isle: .8, wall: .72, deckhi: .72, decklo: .62 };
const ROUND = 2420;                                                          // pixels, once round the sea: it is the same picture again before you have turned half way
const ramp = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const atSea = S => S.air.scene === 'ship', away = S => atSea(S) || own.height(S) > .5;
const NONE = { run: 0, mid: 0, runK: 1, treeK: 1, midK: 1, lowK: 1, plain: 0, turn: 0, ship: 0, away: 1, sink: 0, near: 0, over: 0, eye: 36, high: 0 };
/* `frame`, for another picture of the same HUD: where its pixels are, { s, x, y } and the windows. That one has no runway of its own, so there it is painted on the ground too */
export const painted = ({ id = 'out_hud', view: seen = view, frame = null } = {}) => ({ id, view: seen, kind: 'inst', name: 'OUTSIDE', deco, art, x: 0, y: 0, w: 1920, h: 1080,
  data(S) {
    if (own.fights(S) || !frame && !away(S)) return { on: '' };
    const a = S.air, h = own.height(S), d = { ...NONE, on: atSea(S) ? 'sea' : 'land', y: frame ? HUD.nose : noseAt({ mode: S.mode, up: h > 1 }), pitch: Math.round(own.pitch(S) * 20) / 20, bank: Math.round(a.bank * 10) / 10 };
    if (d.on === 'land') return { ...d, run: h < 34 ? 1 : 0, mid: h < 235 ? 1 : 0, runK: r2(1 + Math.min(1.1, h / 30)), treeK: r2(Math.max(.35, 1 - h / 60)), midK: r2(Math.max(.4, Math.min(1.75, h / 80))), lowK: r2(Math.max(.8, Math.min(1.14, .72 + h * .00088))), plain: h > 550 ? 1 : 0 };       // the ground lies the flatter the lower you are
    const dh = ((a.hdg - own.BRC + 540) % 360 + 360) % 360 - 180; d.turn = r2(a.hdg); d.high = r2(ramp(a.alt, 120, 300));       // the waves are lost from higher up
    const over = a.ground > 0 ? 1 : 0, z = (a.ias - 20) * 25 + 380;          // over her; ft to her stern
    if (!over && (S.gear !== 1 && a.ias > 60 || a.ias >= 150 || Math.abs(dh) > 62)) return d;
    return { ...d, ship: r3(1 - ramp(Math.abs(dh), 52, 62)), away: Math.round(z), sink: Math.round(a.alt - 150), near: r3(Math.max(0, Math.min(1, (1180 - z) / 780))), over, eye: r2(10 + Math.min(50, over ? h : 50) * .52), dh: r2(dh) };
  },
  smooth: { pitch: 6, bank: 6, y: 5, run: 3, mid: 2, plain: 3, over: .5, near: 3, high: 3, ship: 2 },
  draw(c, d, A) {
    if (!d.on) return;
    c.save(); c.beginPath(); (frame ? frame.windows : VIEW).forEach(P => lines(c, P)); c.clip('evenodd'); if (frame) { c.translate(frame.x, frame.y); c.scale(frame.s, frame.s); } if (Math.abs(d.bank) > .5) c.imageSmoothingQuality = 'low';       // in a turn it is drawn anew every frame, and nobody counts the waves
    const put = (id, o = {}) => { const p = art.sprites[id]; if (p) A.put(id, { ...o, dx: (o.dx || 0) - p[6], dy: (o.dy || 0) - p[7], sx: (o.sx || 1) / PER[id], sy: (o.sy || o.sx || 1) / PER[id] }); };
    const hz = d.y + d.pitch * HUD.deg, foot = frame ? 1250 : 1084; c.save(); c.translate(HUD.x, hz); c.rotate(-d.bank / WAY);
    if (d.on === 'land') {
      if (frame) c.scale(1.37, 1);                                           // it is as if from further back, so there is more at the sides
      c.fillStyle = 'rgb(128,132,96)'; c.fillRect(-1200, 0, 2400, 1400); put('sky');
      const deep = v => Math.max(1, (foot - hz) / v);                      // down to the lower corners, however low the nose
      const half = (id, up, down, alpha, sx = 1) => [[-900, 901, up], [0, 1500, down]].forEach(([y, h, sy]) => { if (!sy) return; c.save(); c.beginPath(); c.rect(-1500, y, 3000, h); c.clip(); put(id, { sx, sy, alpha }); c.restore(); }), solid = v => Math.min(1, v * 1.02);       // what stands up sinks to the horizon as you climb, while the ground under it opens
      if (d.mid < .99 && d.plain < .99) put('low', { sx: 1, sy: d.lowK * deep(984 * d.lowK) }); if (d.plain > .01) put('plain', { sx: 1, sy: deep(792), alpha: solid(d.plain) });
      // low down the runway from 80 ft does not reach the corners: under it lies the same, nearer
      if (d.mid > .01 && d.run < .99) { if (d.midK < deep(790)) half('mid', 0, d.midK * 2.4, solid(d.mid), 2.4); half('mid', Math.max(.65, Math.min(1, 1 / d.midK)), d.midK, solid(d.mid)); } if (d.run > .01) half('run', d.treeK, frame ? Math.max(d.runK, deep(870)) : d.runK, solid(d.run));
    } else {
      const from = ((-d.turn * HUD.deg % ROUND) + ROUND) % ROUND - 2 * ROUND, up = 1050 * Math.abs(Math.sin(d.bank / WAY)) + hz * Math.cos(d.bank / WAY), high = Math.max(1, up / 900), down = Math.max(1, (900 * Math.abs(Math.sin(d.bank / WAY)) + (foot - hz) * Math.cos(d.bank / WAY)) / 900), wide = Math.abs(d.bank) > .5 || frame ? 1300 : 1060;       // in the break the sky has to reach higher than it does
      for (const id of ['seaSky', ...d.high < .99 ? ['seaLow'] : [], 'sea', ...d.high > .01 ? ['seaHi'] : []]) for (let dx = from; dx < wide; dx += ROUND) if (dx + ROUND > -wide) put(id, id === 'seaSky' ? { dx, dy: 118 * (high - 1), sx: 1, sy: high } : id === 'seaHi' ? { dx, alpha: d.high, sx: 1, sy: down } : { dx });
      if (d.ship) her(c, d, put);
    }
    c.restore(); c.restore(); if (frame) frame.edges(c); else panes(c);
  },
  read: S => own.fights(S) ? '' : away(S) ? atSea(S) ? 'the sea' : 'in the air' : 'the runway' });
/* the two sheets of glass, the upper part of the nearer one the darker, and their edges */
const TINT = [[[[556.6, 226], [746, 114], [1023, 116.6], [1208, 231], [1201, 288], [1126, 347.5], [640, 347.5], [569, 285]], 'rgba(12,32,42,.4)'], [[[640, 347.5], [1126, 347.5], [1110, 630], [654, 630]], 'rgba(8,18,20,.3)'], [[[606, 165], [737, 81], [1034, 84], [1160, 178], [1160, 201], [1023, 116.6], [746, 114], [608, 196]], 'rgba(16,34,46,.12)']];
function panes(c, tint = true) {
  const rim = (P, w) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = 'rgba(28,40,46,.8)'; c.lineWidth = w; c.stroke(); };
  if (tint) TINT.forEach(([P, ink]) => { c.beginPath(); lines(c, P); c.fillStyle = ink; c.fill(); });
  c.save(); c.beginPath(); VIEW.forEach(P => lines(c, P)); c.clip();
  rim([[610.6, 203], [606, 165], [737, 81], [1034, 84], [1160, 178], [1155.6, 209]], 1.7); rim([[569, 285], [556.6, 226], [608, 196], [746, 114], [1023, 116.6], [1160, 201], [1208, 231], [1200, 286]], 2); c.restore();
}
/* in a fight: the sky of kit/outside.js, and its foes. Nothing at all in the other scenes */
export const fightSky = ({ edges = c => panes(c, false), ...o }) => { const g = sky({ sky: S => own.fights(S) ? own.skyIn(S) : null, gun: { from: [-3.4, -7], vm: own.VM }, ...o }); return { ...g, data: S => own.fights(S) ? g.data(S) : { off: 1 }, draw(c, d, A) { if (d.off) return; g.draw(c, d, A); edges(c); } }; };
/* The Tarawa. Astern of her she is one picture, taken 533 ft off and 150 up, that grows as you come nearer and lies lower the higher you are; as you draw level she goes by on the
   right, and you are alongside: hull and deck, and on it her island. Then you slide over her deck, and forward along it. All that lies flat, `edge` to the right of you, is drawn
   aslant about the horizon ahead, where her lines meet; her side is as wide as it is far away. Over her the deck flattens as the eye comes down to it, `eye` ft over it: from 36 ft,
   or from 10. The island is then a wall beside you, that stands on it. */
function her(c, d, put) {
  const x = -d.dh * HUD.deg, all = c.globalAlpha * d.ship, by = ramp(d.near, 0, .56), come = ramp(d.near, .37, 1), t = ramp(d.over, 0, 1), grow = 1 + 2.2 * t, edge = 1 - 1.21 * t, hi = ramp(d.eye, 15, 24);
  c.save(); c.translate(x, 0); c.globalAlpha = all;
  if (by < 1) put('ship', { dx: 1250 * by * by, sx: 533 / d.away, dy: d.sink * FAR / (d.away + 200) });
  if (come && t < .98) { const dx = (1 - come) * 850; if (edge > .02) put('beside', { dx, sx: grow * edge, sy: grow }); if (!t) put('isle', { dx }); }
  if (t) {
    const near = t < .98 ? grow / 3.2 : 1, slant = 5.17 * (1 - t);           // how much of the way to where you will be
    c.save(); c.transform(near, 0, slant * near, near, 0, 0); c.globalAlpha = all * ramp(t, 0, .1);
    if (t < .9) put('deckhi', { sx: 2.4, sy: d.eye / 36 * 2.4 }); if (hi < 1) put('decklo', { sx: 1, sy: d.eye / 10 }); if (hi) put('deckhi', { sx: 1, sy: d.eye / 36, alpha: hi }); c.restore();
    const far = 520 * grow - 1350 * t, w = ramp(t, .4, .49);                // the island's far corner
    if (w < 1) { c.globalAlpha = all; put('isle', { dx: -1350 * t, sx: grow }); }
    if (w) { const wide = near * Math.max(1, (990 - far) / 698 / near); c.globalAlpha = all * w; c.translate(60 + far - 313 * wide, 0); c.transform(wide, near * (d.eye - 30) / 31.6, 0, near, 0, 0); put('wall'); }
  }
  c.restore();
}
/* with that behind it, the clean glass of the photo is only wanted where it lies over the frame */
const glass = hud({ id: 'hud', view, name: 'HUD', face: 'glass', art }), overIt = { ...glass, data: S => ({ ...glass.data(S), away: away(S) ? 1 : 0 }), draw(c, d, A) { glass.draw(c, d, d.away ? { ...A, face(f) { c.save(); c.beginPath(); c.rect(0, 0, 1920, 1080); VIEW.forEach(P => lines(c, P)); c.clip('evenodd'); A.face(f); c.restore(); } } : A); } };

export const gauges = [
  painted(), fightSky({ id: 'sky_hud', view, cam: CAM.hud, windows: VIEW, glass: TINT.map(([poly, fill]) => ({ poly, fill })) }), overIt,
  ufc({ id: 'ufc_hud', view, deco, clean: true }), odu({ id: 'odu_hud', view, deco, clean: true }), channels({ id: 'chans_hud', view, deco, face: 'chans', art }),
  shaded(engPanel({ id: 'engP_hud', view, deco, face: 'eng', art }), .5, 'eng', 'engW'), edged(dark(mpcd({ id: 'mpcdL_hud', view, side: 'l', deco })), [[268.6, 1080], [268.6, 965], [546.5, 963], [547.5, 1080]]), dark(mpcd({ id: 'mpcdR_hud', view, side: 'r', deco })),
  warnLts({ id: 'warnR_hud', view, deco }), cautLts({ id: 'cautL_hud', view, deco }), modeLts({ id: 'modeLts_hud', view, deco }),
  other('mpcdLBrt', 396, 890, 52, 50), other('ufcBrt', 1030, 780, 58, 60), other('comm1Vol', 686, 924, 60, 70), other('comm2Vol', 1028, 920, 60, 70),
  other('mpcdRBrt', 1306, 894, 50, 50), other('rwrKnob', 1570, 978, 54, 54),
];
