/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · CAUTION PANEL
   The caution panel and the oxygen. To look right only: the keypad of the inertial unit, the missile
   panel, the two bars of the feeder tanks with their window, a corner of the HSI, and the switches by
   the keypad that are worked in `nav`. The clean glass, the dark keys and those switches are the
   ones of the photos nav and engine, turned to fit this one: they were taken from the same seat.
   ============================================================ */
import { art } from './caut.art.js';
import { cautPanel, pcn, ppa } from './glass.js';
import * as own from '../systems.js';

const view = 'caut', RAD = Math.PI / 180, INK = 'rgb(214,216,212)';
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const inst = o => ({ view, kind: 'inst', art, ...o }), deco = o => inst({ deco: true, ...o });
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };

/* ---------------- oxygen ---------------- liters. A mark every quarter, from 0 in the red over the top to 5: the middle of each
   in photo pixels. The dial is seen from the side, so the needle is as long as its mark is far. Its root is under the plate in the middle */
const LOX = [803, 369], MARKS = [[769.2, 393.6], [767.6, 384.6], [766, 375.6], [766.4, 366.4], [768.4, 356.8], [771.6, 348.2], [775.6, 339.8], [781.4, 332.6], [787.6, 325.4], [795.2, 323.2], [802.7, 318], [810.2, 320], [818.2, 319.2], [824.6, 324.8], [831.8, 327.2], [835.4, 335.2], [841, 341.2], [841.6, 351], [844.4, 359.3], [842, 368.8], [841.6, 378.1]];
const WAY = MARKS.map(([x, y]) => [Math.atan2(x - LOX[0], LOX[1] - y) / RAD, Math.hypot(x - LOX[0], y - LOX[1])]), END = WAY[20];
const at = v => { const q = Math.max(0, Math.min(5, v)) * 4, i = Math.min(19, Math.floor(q)); return [0, 1].map(n => WAY[i][n] + (WAY[i + 1][n] - WAY[i][n]) * (q - i)); };
const lox = inst({ id: 'lox', name: 'OXYGEN', x: 752, y: 300, w: 114, h: 134, data: S => ({ v: r2(own.oxygen(S)) }), smooth: { v: 4 },
  draw(c, d, A) { const [a, far] = at(d.v), k = far / END[1]; A.face('lox'); A.put('ox', { rot: a - END[0], sx: k, sy: k }); },
  read: S => own.oxygen(S) ? own.oxygen(S).toFixed(1) + ' liters' : 'no power' });

/* ---------------- the feeder tanks ---------------- the photo has them full: what is gone is taken off from the top. Each line is a mark, from 0 to 6 */
const BARS = [['noBarL', 340, 388, [361.6, 325, 288, 251.5, 214.5, 176.8, 138.6]], ['noBarR', 526, 570, [322.6, 287, 252, 216.6, 181, 145, 108.6]]];
const bars = deco({ id: 'bars_caut', name: 'FEEDER TANKS', x: 338, y: 96, w: 236, h: 276, smooth: { b: 3 },
  data: S => { const { bar: b, v, av, rl } = own.fuelPicture(S); return { b, v, av, rl }; },
  draw(c, d, A) {
    if (d.b < 5.98) for (const [name, x, X, y] of BARS) {
      const i = Math.min(5, Math.floor(d.b)), top = y[i] + (y[i + 1] - y[i]) * (d.b - i) - .4; c.save(); path(c, [[x, 98], [X, 98], [X, top - 1.6], [x, top + 1.6]]); c.closePath(); c.clip(); A.put(name); c.restore();
    }
    for (const n of ['rl', 'av', 'v']) if (d[n]) A.put(n);
  } });

/* ---------------- a corner of the HSI ----------------
   DIAL lays a circle of radius 1, the outer end of the marks, into the photo; the card itself is the one of `engine`, 187.6 of its pixels
   to that circle. The thin needle keeps to north and lies across while the INS has nothing to say, the wide one shows the way to the point */
const DIAL = [167.5, -21.3, 31.5, 166.2, 10.3, 3.1], NORTH = 5, turn = v => ({ x: r3(Math.cos(v * RAD)), y: r3(Math.sin(v * RAD)) }), back = (x, y) => Math.atan2(y, x) / RAD;
const hsi = deco({ id: 'hsi_caut', name: 'HSI', x: 0, y: 0, w: 188, h: 184, smooth: { cx: 6, cy: 6, bx: 5, by: 5, tx: 6, ty: 6 },
  data: S => { const { card, brg } = own.hsiPicture(S), a = turn(card), b = turn(brg - card), t = turn(own.navOk(S) ? -card : 90); return { cx: a.x, cy: a.y, bx: b.x, by: b.y, tx: t.x, ty: t.y }; },
  draw(c, d, A) {
    A.face('hsi');
    const lie = f => { c.save(); c.transform(...DIAL); f(); c.restore(); }, [px, py] = art.sprites.card.slice(6);
    lie(() => { c.scale(1 / 187.6, 1 / 187.6); A.put('card', { rot: -back(d.cx, d.cy) - NORTH, dx: -px, dy: -py }); });
    c.strokeStyle = c.fillStyle = INK; c.lineCap = 'butt'; c.lineJoin = 'miter';
    lie(() => { c.rotate(back(d.tx, d.ty) * RAD); c.lineWidth = .022; path(c, [[0, .885], [0, -.72]]); c.stroke(); path(c, [[-.037, -.705], [.037, -.705], [0, -.84]]); c.fill(); });
    lie(() => { c.rotate(back(d.bx, d.by) * RAD); c.lineWidth = .016; c.beginPath(); c.moveTo(-.066, .67); c.lineTo(-.066, -.6); c.bezierCurveTo(-.062, -.68, .062, -.68, .066, -.6); c.lineTo(.066, .67); c.stroke(); path(c, [[-.112, -.69], [.112, -.69], [0, -.84]]); c.closePath(); c.stroke(); });
    A.put('lub');
  } });

/* ---------------- the keypad ---------------- its lamps are lit in the photo: without power the dark ones are laid over them */
const pad = pcn({ id: 'pcn_caut', view, deco: true, art, face: 'pcn' });
const keypad = { ...pad, draw(c, d, A) { if (!d.keys) A.put('keysDark'); pad.draw(c, d, A); } };

/* ---------------- worked in other pictures ---------------- `home` is what this photo has, `also` what its pointer covers there */
const as = (id, name, home, [x, y, w, h], also) => deco({ id: id + '_caut', name, x, y, w, h, data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (d.at !== home) { A.put(id + '_' + d.at); if (also) A.put(also); } } });

export const gauges = [
  cautPanel({ id: 'cautP', view, name: 'CAUTION PANEL' }), lox,
  bars, hsi, ppa({ id: 'ppa_caut', view, deco: true, art, face: 'ppa' }), keypad,
  as('epSw', 'EP SWITCH', 'on', [1290, 868, 90, 84]), as('avSon', 'AV SON SWITCH', 'on', [1356, 922, 100, 92]), as('pitotHeat', 'ANEMO SWITCH', 'on', [1424, 972, 164, 108]),
  as('iffPower', 'INTRG KNOB', 'off', [1268, 990, 132, 90]), as('pcnParam', 'PCN KNOB', 'drlt', [898, 996, 156, 84], 'pcnTop'),
];
