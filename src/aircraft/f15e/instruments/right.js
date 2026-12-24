/* ============================================================
   F-15E · INSTRUMENTS · RIGHT CONSOLE
   Nothing here is read or worked: the engine and oxygen panels, the fuel gauge and the
   caution panel have pictures of their own. They only have to agree with them, so that a
   cold jet is cold here too.

   The photo was taken in the air: generators, engine control and starter on, the oxygen
   lever up, the needle of the fuel gauge at nought. A switch that stands as photographed is
   left to the photo; in any other position a cut-out of it is laid over.
   Both dials are seen from the side. X and Y are where a step to the right and a step
   up on the flat dial go in the photo, so a needle gets shorter as the printed marks do.
   ============================================================ */
import { art } from './right.art.js';
import { angleOf } from '../../kit/dials.js';
import { LENS, cautionPanel, fuelDrums, lens } from './glass.js';
import * as own from '../systems.js';

const RAD = Math.PI / 180;
const deco = (id, name, [x, y, w, h], data, draw, read, smooth) => ({ id: id + '_right', view: 'right', kind: 'inst', deco: true, name, x, y, w, h, art, data, draw, read, smooth });

/* ---------------- needles ----------------   p: where it turns; from, to: how far out it starts and ends; w: half its width */
const DIAL = {
  fuel: { p: [127.7, 132], X: [484, 83], Y: [143.6, -640.1], from: .0135, to: .0785, w: .0044, tip: .012,       // x1000 lb: the printed marks, one by one
    scale: [[0, -114.3], [1, -131.1], [2, -149.1], [3, -165.2], [4, -181], [8, -240.9], [9, -256.8], [10, -272.8], [11, -288.6], [12, -307.9], [13, -328.8], [14, -352.5]] },
  oxy: { p: [552.5, 635], X: [477.7, 240.1], Y: [315.8, -372.1], from: .013, to: .064, w: .0026, tip: .002,
    scale: [[0, 231.7], [25, 205.3], [50, 166.7], [75, 132.9], [100, 101], [200, 47.7]] },
};
function needle(c, { p, X, Y, from, to, w, tip }, deg, ink) {
  const a = deg * RAD, u = Math.cos(a), v = Math.sin(a), at = (r, s) => { const x = r * u - s * v, y = r * v + s * u; return [p[0] + x * X[0] + y * Y[0], p[1] + x * X[1] + y * Y[1]]; };
  c.beginPath(); [[from, -w], [to - tip, -w * .94], [to, -w * .12], [to, w * .12], [to - tip, w * .94], [from, w]].forEach((q, i) => i ? c.lineTo(...at(...q)) : c.moveTo(...at(...q))); c.closePath();
  c.fillStyle = ink; c.fill();
}

/* ---------------- the counters ----------------
   The flag hangs over the L of LEFT, as on page 177, its upper corner just behind the frame. */
const drums = fuelDrums({ id: 'fuelG_right', view: 'right', deco: true, left: [[98, 284], [134, 261], [104, 300.5], [141, 278.5]], right: [[181, 229.3], [218.5, 207.3], [187.5, 247.3], [224.8, 226]],
  flag: [[83, 219.5], [93.5, 213.2], [94.5, 251], [105, 244.7]] });
const WINDOW = [[85.6, 217.2], [108, 200], [170, 162], [184, 160], [229, 228], [226, 238], [106.4, 303], [103, 296]];

/* the switches of the ENGINE panel: [cut-out, control, where the photo has it]. The left ones stand in front of the right ones */
const LEVERS = [['genROff', 'genR', 'on'], ['genLOff', 'genL', 'on'], ['engROff', 'engCtlR', 'on'], ['engLOff', 'engCtlL', 'on'], ['starterOff', 'jfsSw', 'on'], ['masLOff', 'engMasterL', 'on'], ['masROff', 'engMasterR', 'on']];

export const gauges = [
  cautionPanel({ id: 'cautionP_right', view: 'right', deco: true }),
  lens({ id: 'readyLt_right', view: 'right', deco: true, items: LENS.ready_right }),

  deco('fuelN', 'FUEL QUANTITY', [66, 44, 126, 172],
    S => ({ a: Math.round(angleOf(DIAL.fuel.scale, own.fuelPicture(S).int / 1000) * 10) / 10, zero: S.sw.bingo === 'zero' ? 1 : 0 }),
    (c, d, A) => { A.face('fuel'); if (d.zero) A.put('bug'); needle(c, DIAL.fuel, d.a, '#e2e4e4'); },
    own.fuelSays, { a: 5 }),
  { ...drums, draw(c, d, A) { c.save(); c.beginPath(); WINDOW.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip(); drums.draw(c, d, A); c.restore(); } },
  deco('fuelSel', 'FUEL QUANTITY SELECTOR', [138, 262, 146, 136], S => ({ at: S.sw.fuelSel }), (c, d, A) => { if (d.at !== 'tank1') { A.face('sel'); A.put('sel_' + d.at); } }, S => S.sw.fuelSel),
  deco('brakeHold', 'BRAKEHOLD SWITCH', [276, 440, 108, 104], S => ({ on: S.sw.brakeHold === 'on' ? 1 : 0 }), (c, d, A) => { if (d.on) A.put('brakeOn'); }, S => S.sw.brakeHold),

  deco('oxyPsi', 'OXYGEN PRESSURE', [500, 592, 106, 78], S => ({ psi: own.oxyPsi(S) }),
    (c, d, A) => { if (d.psi < .5) return; A.face('oxy'); needle(c, DIAL.oxy, angleOf(DIAL.oxy.scale, d.psi), '#c9ccd2'); }, S => own.oxyPsi(S) + ' psi', { psi: 4 }),
  deco('oxyFlow', 'OXYGEN FLOW', [426, 728, 62, 52], S => ({ w: own.breath(S) }), (c, d, A) => { if (d.w) A.put('white'); }, S => own.breath(S) ? 'white' : 'black'),
  deco('engLevers', 'ENGINE PANEL', [544, 606, 382, 336], S => ({ off: LEVERS.map(([, id, home]) => S.sw[id] === home ? 0 : 1).join('') }),
    (c, d, A) => LEVERS.forEach(([k], i) => { if (d.off[i] === '1') A.put(k); }), S => LEVERS.map(([, id]) => id + ' ' + S.sw[id]).join(', ')),
  /* its knob stands in front of the ENGINE panel */
  deco('oxySupply', 'OXYGEN SUPPLY LEVER', [644, 574, 126, 114], S => ({ off: S.sw.oxySupply === 'off' ? 1 : 0 }), (c, d, A) => { if (d.off) A.put('oxyOff'); }, S => S.sw.oxySupply),
];
