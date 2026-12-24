/* ============================================================
   F-15E · INSTRUMENTS · ENGINE AND OXYGEN PANELS
   Read here: the starter's READY light and the two oxygen instruments. The rest only
   has to agree with the pictures it is worked or read in: the lower ends of the engine
   monitor and of the caution panel, and the switches of the panels around this one.

   The oxygen dial lies flat in the console, seen from behind and above. `E` turns a round
   dial into the oval in the photo: the needle is turned on the round one and seen through
   E, so it gets longer and shorter as the printed marks do. The scale is the marks
   themselves, one by one, as they are seen from where the needle turns.
   ============================================================ */
import { art } from './engpanel.art.js';
import { angleOf } from '../../kit/dials.js';
import { LENS, cautionPanel, lens } from './glass.js';
import * as own from '../systems.js';

const view = 'engpanel', RAD = Math.PI / 180;

/* ---------------- oxygen pressure ---------------- */
const PSI = { p: [1113.5, 538], E: [30.1, -14.4, 20, 24], home: -53.2,
  scale: [[0, -53.3], [5, -48.1], [10, -42.7], [15, -36.1], [20, -30.3], [25, -24.7], [30, -18.4], [35, -12], [40, -6], [45, -0.1], [50, 7.5], [75, 39.3], [100, 71.6], [125, 86], [150, 98.4], [175, 109.4], [200, 120.4], [225, 135.9], [250, 150.8], [275, 167.6], [300, 182.4], [400, 238]] };
const inv = ([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; };

/* ---------------- the lower end of the engine monitor ----------------
   Only the scales, OIL PSI and the two oil figures are in this picture. The scales and the words are the photo's own;
   the pointers and the figures are drawn on the display's flat sheet and seen through H, fitted to the photo's. */
const MON = { H: [1.249606, .234144, 86.861856, -.379877, 1.175025, -118.005485, .000136, .000181], dial: [29.59, 117.33], next: 166, from: -2.28, step: .893,
  glass: [[112.6, -1], [120.6, 40], [127, 80], [134.2, 120], [137.4, 149], [180.5, 166.3], [469, 71.8], [498, 30], [496.6, -1]],
  wipe: [[[193, 99], [244, 82], [255, 119], [201, 137]], [[384, 39], [433, 23], [441, 60], [391, 76]], [[161.6, 21.4], [167, 22.4], [203.2, 62.4], [199.4, 65.6], [160, 26]]] };
const on = (x, y) => { const h = MON.H, w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
const SEG = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1] };
const LIT = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'fabc', 'abcdefg', 'abcdfg'];
const shape = (c, q) => { c.beginPath(); q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fill(); };
const line = (c, a, b) => { c.beginPath(); c.moveTo(...on(...a)); c.lineTo(...on(...b)); c.stroke(); };
function monitor(c, d) {
  c.fillStyle = 'rgb(2,2,2)';
  if (d.on < 2) return shape(c, MON.glass);     // on the starter's power there is only RPM and TEMP, higher up
  MON.wipe.forEach(q => shape(c, q));
  c.strokeStyle = 'rgb(150,155,153)'; c.lineCap = 'butt';
  ['L', 'R'].forEach((k, i) => {
    const a = (MON.from + MON.step * d['noz' + k]) * RAD, [x, y] = MON.dial, far = i * MON.next;
    const side = (v, w) => on(x + far + v * Math.cos(a) - w * Math.sin(a), y + v * Math.sin(a) + w * Math.cos(a));   // v out from the middle, w to the side: the pointer widens outward
    c.fillStyle = c.strokeStyle; shape(c, [side(20.5, -.5), side(62, -1.35), side(67, -1.2), side(69, -.4), side(69, .4), side(67, 1.2), side(62, 1.35), side(20.5, .5)]);
    c.lineWidth = 3.3;
    [...String(d['oil' + k])].reverse().forEach((n, j) => { for (const s of LIT[n]) {
      const [a0, b0, a1, b1] = SEG[s], X = 80.9 + far - j * 22.87, Y = 211.4, gx = a0 === a1 ? 0 : .7, gy = b0 === b1 ? 0 : .8;      // a hair of dark between the bars
      line(c, [X + a0 * 14.4 + gx, Y + b0 * 12.3 + gy], [X + a1 * 14.4 - gx, Y + b1 * 12.3 - gy]);
    } });
  });
}

/* ---------------- what is worked elsewhere ----------------
   A piece of the panel with the switch in another position, laid over the photo. `face`
   says which piece a state needs; in the position of the photo there is none. */
const elsewhere = (id, name, box, key, face, read) => {
  const [x, y, w, h] = box;
  return { id: id + '_engpanel', view, kind: 'inst', name, deco: true, art, x, y, w, h,
    data: S => ({ f: face(S.sw[key]) }), draw(c, d, A) { if (d.f) A.face(d.f); }, read: S => read(S.sw[key]) };
};

export const gauges = [
  { ...lens({ id: 'readyLt', view, name: 'JFS READY LIGHT', items: LENS.ready_engpanel, art }), draw(c, d, A) { if (d.on === '1') A.face('ready'); } },   // the photo's own lens, in the green of a lit one
  { id: 'oxyFlow', view, kind: 'inst', name: 'OXYGEN FLOW', art, x: 888, y: 618, w: 84, h: 58,
    data: S => ({ v: own.breath(S) }), smooth: { v: 14 },
    draw(c, d) {                       // the blinker rolls a white plate up behind the slot; the slot's edge shades it
      if (d.v < .02) return;
      c.save();
      c.beginPath(); c.moveTo(896.4, 657.5); c.lineTo(929, 640.6); c.bezierCurveTo(940, 635.2, 951, 634.2, 964.4, 644.4);
      c.lineTo(963.6, 648.4); c.lineTo(957, 653); c.lineTo(939.5, 661.5); c.lineTo(924, 669);
      c.bezierCurveTo(914, 672.6, 902.4, 669.6, 896.4, 657.5); c.closePath(); c.clip();
      const g = c.createLinearGradient(921, 639, 932, 668);
      g.addColorStop(0, 'rgb(96,99,104)'); g.addColorStop(.3, 'rgb(156,159,161)'); g.addColorStop(1, 'rgb(188,190,189)');
      c.globalAlpha = d.v; c.fillStyle = g; c.translate(0, (1 - d.v) * 9); c.fillRect(890, 628, 80, 48);
      c.restore();
    },
    read: S => own.breath(S) ? 'white' : 'black' },
  { id: 'oxyPsiG', view, kind: 'inst', name: 'OXYGEN PRESSURE', art, x: 1034, y: 476, w: 148, h: 106,
    data: S => ({ v: own.oxyPsi(S) }), smooth: { v: 4 },
    draw(c, d, A) {
      const { p, E, home, scale } = PSI;
      A.face('dial');
      c.save();
      c.translate(...p); c.transform(...E, 0, 0); c.rotate((angleOf(scale, d.v) - home) * RAD); c.transform(...inv(E), 0, 0); c.translate(-p[0], -p[1]);
      A.put('needle');
      c.restore();
      A.put('rope');                   // the lanyard of the cap beside it hangs over the zero
    },
    read: S => own.oxyPsi(S) + ' psi' },

  { id: 'engMon_engpanel', view, kind: 'inst', name: 'ENGINE MONITOR', deco: true, art, x: 110, y: 0, w: 392, h: 170,
    data: S => { const { on, nozL = 0, nozR = 0, oilL = 0, oilR = 0 } = own.engPicture(S); return { on, nozL, nozR, oilL, oilR }; }, draw: monitor, read: own.engSays },
  cautionPanel({ id: 'cautionP_engpanel', view, deco: true }),
  elsewhere('brakeHold', 'BRAKEHOLD SWITCH', [812, 202, 120, 130], 'brakeHold', v => v === 'on' ? 'brakeOn' : '', v => v),
  elsewhere('fuelSel', 'FUEL QUANTITY SELECTOR', [680, 0, 140, 84], 'fuelSel', v => v === 'conf' ? 'knobConf' : '', v => v),
  elsewhere('pitotHeat', 'PITOT HEAT SWITCH', [1726, 500, 128, 154], 'pitotHeat', v => v === 'on' ? 'pitotOn' : '', v => v),
  elsewhere('airCond', 'AIR COND SWITCH', [1756, 694, 106, 120], 'airCond', v => ({ off: 'airOff', auto: 'airAuto' })[v] || '', v => v),
  elsewhere('canopyH', 'CANOPY HANDLE', [1694, 278, 226, 236], 'canopy', v => v === 'locked' ? '' : 'noHandle', v => v),
];
