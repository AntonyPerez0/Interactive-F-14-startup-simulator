/* ============================================================
   MIG-21BIS · INSTRUMENTS · THE RIGHT WALL
   The gauge of the air bottles, the three lamps of the IFF, and its code. To look right only: the lamps and
   the channel at the left, and the switches there that are worked in the picture before this one.

   The gauge lies flat on the ledge, seen from the side: its needles turn in the plane of the dial, which `LIE`
   lays into the photo, fitted to the sixteen printed marks that can be seen (within two pixels). They stand above it on
   their hub, so each mark is taken where it shows from there: a needle on 13 points at the 13 one sees.
   ============================================================ */
import { art } from './rcon.art.js';
import { LENS, lens, figures } from './glass.js';
import { burning, wheel } from './rfront.js';
import { angleOf } from '../../kit/dials.js';

const view = 'rcon', RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;

/* ---------------- the air ---------------- */
const HUB = [513.57, 891.43], LIE = [80.75, 8.98, -26.76, 53.27], det = LIE[0] * LIE[3] - LIE[1] * LIE[2];
const BACK = [LIE[3] / det, -LIE[1] / det, -LIE[2] / det, LIE[0] / det];
/* the angle in the dial's own plane at which a point of the photo is seen from the hub */
const seen = ([x, y]) => { const u = x - HUB[0], v = y - HUB[1]; return Math.atan2(BACK[1] * u + BACK[3] * v, BACK[0] * u + BACK[2] * v) / RAD; };
/* 0 to 15 round the lower half for MAIN, round the upper one for AUX; both have the same 0 and the same 15 */
const MAIN = [[582.5, 901.8], [579, 915.5], [568.5, 924.2], [555.9, 931.5], [541.9, 937.2], [526.9, 941.2], [511.6, 943.3], [496.5, 943.6], [482.1, 942], [468.8, 938.6], [457.1, 933.5], [447.5, 926.8], [440.3, 918.7], [435.9, 909.5], [434.7, 899.5], [436.8, 889.1]];
const AUX = [[582.5, 901.8], [592, 895.3], [593.6, 884.5], [591.4, 873.9], [585.5, 864.1], [576, 855.6], [563.2, 848.9], [547.8, 844.4], [530.6, 842.5], [512.6, 843.2], [494.7, 846.4], [478.1, 852], [463.4, 859.6], [451.3, 868.6], [442.4, 878.6], [436.8, 889.1]];
const scaleOf = marks => { let last = null; return marks.map((p, i) => { let a = seen(p); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [i, a]; }); };
const HANDS = { main: { scale: scaleOf(MAIN), home: seen([440, 906.3]) }, aux: { scale: scaleOf(AUX), home: seen([452.3, 873.6]) } };
const say = v => v.toFixed(1).replace(/^-0$/, '0');
const airG = { id: 'airG', view, kind: 'inst', name: 'MAIN AIR PRESSURE', x: 410, y: 809, w: 201, h: 137, art,
  data: S => ({ main: r1(angleOf(HANDS.main.scale, S.air13)), aux: r1(angleOf(HANDS.aux.scale, S.aux13)) }), smooth: { main: 5, aux: 5 },
  draw(c, d, A) {
    A.face('air');
    for (const k of ['main', 'aux']) {
      c.save(); c.translate(...HUB); c.transform(...LIE, 0, 0); c.rotate((d[k] - HANDS[k].home) * RAD); c.transform(...BACK, 0, 0); c.translate(-HUB[0], -HUB[1]);
      A.put(k); c.restore();
    }
    A.put('cap');
  },
  read: S => say(S.air13) + ' kg/cm\u00b2 main, ' + say(S.aux13) + ' spare' };

/* ---------------- the lamps ----------------
   TRANSP burns in the photo. Out, it is the glass of COD under it, which is dark there; the others burn as it does */
const all = lens({ id: 'iffLts', view, name: 'IFF LAMPS', items: LENS.iff_rcon, art }), two = burning(all, LENS.iff_rcon, art, { iffDec: [1035.2, 761.2, 17.2, 14.6, 22] });
const iffLts = { ...two, draw(c, d, A) { if (d.on[0] !== '1') A.face('transp'); two.draw(c, d, A); } };

/* ---------------- what others work ---------------- */
/* the photo has code 2 and channel 0: those stay as they are. The 1 is a real one */
const code = { ...figures({ id: 'code_rcon', view, what: 'code', deco: true }), art, x: 1250, y: 658, w: 44, h: 46, data: S => ({ n: S.sw.iffCode }), draw(c, d, A) { if (d.n !== 'c2') A.face('one'); } };
const ch = figures({ id: 'channel_rcon', view, what: 'channel', deco: true, face: 'channel', art }), channel = { ...ch, draw(c, d, A) { if (d.n !== '0') { A.face('channel'); wheel(A, +d.n, [1.053, .023]); } } };
/* The cross of the channel knob goes on by 36 degrees a channel, clockwise, two turns for the twenty of them: the scratched end
   of one arm shows it in the guide's pictures of channels 0, 1, 2 and 16. So 10 looks like 0, and only the figure tells them apart */
const cross = { id: 'cross_rcon', view, kind: 'inst', name: 'CHANNEL', deco: true, art, x: 545, y: 645, w: 145, h: 140, data: S => ({ n: +S.sw.radioCh % 10 }), draw(c, d, A) { if (d.n) { A.face('plate'); A.put('cross' + d.n); } }, read: S => 'channel ' + S.sw.radioCh };
const volume = { id: 'vol_rcon', view, kind: 'inst', name: 'VOL', deco: true, art, x: 590, y: 335, w: 95, h: 100, data: S => ({ at: S.sw.radioVol }), draw(c, d, A) { if (d.at !== 'min') A.put('vol_' + d.at); }, read: S => S.sw.radioVol };
/* switches of the picture before this one, each in the position the photo has unless it is moved */
const other = (id, home, x, y, w, h) => ({ id: id + '_rcon', view, kind: 'inst', name: id, deco: true, art, x, y, w, h, data: S => ({ at: S.sw[id] }), draw(c, d, A) { if (d.at !== home) A.face(id + '_' + d.at); }, read: S => S.sw[id] });

export const gauges = [
  airG, iffLts, code, channel,
  cross, volume,
  burning(lens({ id: 'rad_rcon', view, name: 'RADAR LAMPS', items: LENS.rad_rcon, deco: true }), LENS.rad_rcon, art, { radLow: [202.4, 643.6, 15.4, 11.8, 12], radBeam: [304.8, 637.3, 15.4, 11.8, 12] }),
  other('atcPwr', 'on', 0, 165, 52, 125), other('atcWave', 'w3', 66, 160, 96, 135), other('typ81', 'on', 215, 178, 66, 104), other('rwrPwr', 'off', 292, 160, 64, 122),
  other('radarMode', 'stby', 92, 692, 70, 100), other('radarLow', 'off', 190, 690, 70, 96), other('lockBeam', 'off', 286, 686, 62, 90),
];
