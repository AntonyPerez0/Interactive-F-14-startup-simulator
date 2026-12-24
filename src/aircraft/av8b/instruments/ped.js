/* ============================================================
   AV-8B · INSTRUMENTS · THE PEDESTAL
   Turn and slip, and the feet of three dials that belong to the picture above: angle
   of attack, vertical speed and the altimeter. All only to look right: they are read there.

   The needles of the three are cut from that picture, instr. Both show the same panel, so what is there
   can be laid over this one: M is how a step on the panel there comes out here, near each dial. E is what
   makes a round dial, a unit across, into the oval of the photo. A needle is
   turned on the round dial and seen through E and M, so it shortens and leans the way the printed marks do.
   `scale` is the marks, measured one by one, in degrees clockwise from the top of the round dial.
   ============================================================ */
import { art } from './ped.art.js';
import { angleOf } from '../../kit/dials.js';

const view = 'ped', RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
const E = [77.71, .12, -4.09, 69.52], Ei = (([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; })(E);
/* where the dial's middle is there, and here; the angle its needle had there; and M */
const foot = g => {
  const [x, y] = [g.tip[0] - g.from[0], g.tip[1] - g.from[1]], home = Math.atan2(Ei[0] * x + Ei[2] * y, -(Ei[1] * x + Ei[3] * y)) / RAD;
  return { id: g.id, view, kind: 'inst', name: g.name, deco: true, art, ...g.box,
    data: S => ({ a: r1(angleOf(g.scale, g.value(S))), ...(g.also ? g.also(S) : {}) }), smooth: { a: 5 },
    draw(c, d, A) {
      if (d.set) A.face('set67');
      c.save();
      c.translate(...g.to); c.transform(...g.M, 0, 0); c.transform(...E, 0, 0); c.rotate((d.a - home) * RAD); c.transform(...Ei, 0, 0); c.translate(-g.from[0], -g.from[1]);
      A.put(g.put);
      c.restore();
    } };
};

export const gauges = [
  /* The blade leans to the side the jet turns to, a whole block for 30 degrees. The ball stays in the middle: nobody slips here */
  { id: 'turn_ped', view, kind: 'inst', name: 'TURN AND SLIP', deco: true, x: 584, y: 236, w: 134, h: 88, art,
    data: S => ({ b: S.power ? r1(Math.max(-40, Math.min(40, S.air.bank))) : 0 }), smooth: { b: 4 },
    draw(c, d, A) { const x = 17.6 + d.b / 30 * 32; A.face('turn'); A.put('blade', { dx: x, dy: x * .13 }); } },
  foot({ id: 'aoaG_ped', name: 'ANGLE OF ATTACK', box: { x: 530, y: 0, w: 208, h: 66 }, put: 'aoaN', from: [789.8, 715.6], tip: [846.4, 729.3], to: [641.3, -27], M: [1.4561, .1542, -.1252, 1.4846],
    scale: [[-5, 215], [-4, 206.4], [-3, 198.6], [-2, 190.5], [-1, 182.9], [0, 174.6], [1, 167.1], [2, 159.1], [3, 151.6], [4, 143.6], [5, 136.6], [6, 129], [10, 90.8], [20, 11.5], [25, -25]], value: S => S.air.aoa }),
  foot({ id: 'vsi_ped', name: 'VERTICAL SPEED', box: { x: 872, y: 0, w: 222, h: 96 }, put: 'vsiN', from: [1023.9, 712.2], tip: [998.2, 662], to: [987.1, 3.6], M: [1.5137, .1599, -.0546, 1.5197],
    scale: [[-6, 98], [-5, 111.7], [-4, 129.8], [-3, 149.6], [-2, 176.2], [-1.5, 195], [-1, 211.7], [-.5, 237.1], [0, 271], [.5, 304.5], [1, 328], [2, 358], [4, 406.7], [5, 425.9], [6, 438.2]], value: S => S.air.vs / 1000 }),
  foot({ id: 'alt_ped', name: 'ALTIMETER', box: { x: 1252, y: 0, w: 226, h: 66 }, put: 'altN', from: [1272.4, 653.6], tip: [1335, 629], to: [1367.4, -46.3], M: [1.56, .1571, .0261, 1.5227],
    scale: [[0, 0], [1e5, 36000]], value: S => S.air.alt, also: S => ({ set: S.sw.baroKnob === 'set' ? 1 : 0 }) }),
];
