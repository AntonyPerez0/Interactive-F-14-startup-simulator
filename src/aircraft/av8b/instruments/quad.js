/* ============================================================
   AV-8B N/A HARRIER II · INSTRUMENTS · NOZZLES
   Nothing to read here: the five levers of this picture are switches. What is drawn is what is
   worked elsewhere and seen here as well: the throttle grip, the fuel switches behind the
   quadrant, the SAAHS switches and the two of the gear panel before it.

   The photo has the grip forward. At OFF and IDLE it is taken away, with the corner behind it
   laid down in its place, and put back aft; two switches of SAAHS stand in that corner.
   Each cut-out is a piece of the picture with that switch in another position, and in the position
   of the photo nothing is laid over it. The black ball of the nozzle lever stands before ROLL.
   ============================================================ */
import { art } from './quad.art.js';

const view = 'quad';
/* outlines in photo pixels: the grip where it stands forward, and the nozzle lever at 0 and 10 degrees */
const GRIP = [[1284.4, 238.4], [1281.2, 232.9], [1270.1, 219.6], [1253.1, 209.8], [1236.6, 205.6], [1222.4, 206.6], [1207.6, 211.6], [1205.4, 211.6], [1200.9, 213.8], [1165.9, 238.8], [1154.1, 251.6], [1151.1, 253.4], [1093.6, 271.6], [1085.1, 267.8], [1082.4, 267.6], [1059.9, 274.8], [1031.9, 293.8], [1014.1, 309.4], [999.4, 311.6], [990.9, 314.8], [977.9, 322.6], [961.6, 338.9], [954.8, 351.9], [954.6, 357.6], [953.6, 359.4], [953.6, 365.6], [957.8, 381.1], [966.8, 399.1], [982.9, 414.2], [1004.1, 420.6], [1034.4, 432.4], [1052.9, 424.6], [1061.1, 428.1], [1064.9, 421.8], [1074.1, 426.2], [1084.1, 421.2], [1085.6, 414.9], [1087.4, 413.4], [1103.1, 413.6], [1114.9, 422.2], [1123.9, 426.2], [1142.9, 416.8], [1149.9, 423.2], [1169.4, 416.4], [1182.6, 417.4], [1198.9, 400.6], [1203.6, 400.4], [1205.4, 399.4], [1210.6, 399.4], [1226.1, 405.6], [1233.1, 409.6], [1243.9, 418.2], [1255.4, 421.4], [1267.4, 417.4], [1274.1, 416.2], [1289.2, 401.1], [1298.2, 386.1], [1303.4, 370.6], [1304.4, 344.4], [1308.4, 330.6], [1306.4, 309.4], [1300.2, 288.9], [1292.4, 273.6], [1290.4, 254.4]];
const LEVER = { aft: [[1288.8, 532.9], [1267.9, 532.6], [1266.2, 533.6], [1257.9, 533.6], [1256.2, 534.6], [1249.2, 534.6], [1248.1, 535.6], [1241.9, 535.6], [1241.1, 536.6], [1235.9, 536.6], [1235.1, 537.6], [1230.9, 537.6], [1230.1, 538.6], [1226.9, 538.6], [1223.9, 539.6], [1221.6, 543.4], [1219.6, 549.2], [1218.6, 554.6], [1218.6, 563.6], [1220.9, 573.2], [1227.2, 585.1], [1148.9, 686.9], [1147.6, 685.6], [1135.4, 666.8], [1117.9, 668.6], [1105.9, 680.1], [1141.9, 740.6], [1162.1, 737.6], [1172.2, 725.2], [1159.2, 703.9], [1159.4, 702.6], [1241.2, 596.8], [1242.6, 595.9], [1249.6, 598.2], [1256.6, 599.2], [1262.4, 599.1], [1270.8, 597.4], [1276.6, 595.1], [1282.6, 591.4], [1288.4, 586.2], [1292.1, 581.6], [1297.2, 570.9], [1298.4, 565.9], [1298.8, 556.4], [1297.2, 547.6], [1295.4, 542.8]],
  10: [[1244.4, 539.9], [1242.1, 538.6], [1230.6, 538.6], [1229.1, 539.6], [1219.9, 539.6], [1219.1, 540.6], [1212.6, 540.6], [1211.1, 541.6], [1205.9, 541.6], [1205.1, 542.6], [1199.9, 542.6], [1199.1, 543.6], [1194.9, 543.6], [1194.1, 544.6], [1190.9, 544.6], [1189.2, 545.6], [1182.9, 546.6], [1182.1, 547.6], [1178.6, 548.8], [1174.8, 557.9], [1173.8, 564.1], [1173.8, 570.6], [1176.8, 582.9], [1179.8, 588.8], [1183.8, 593.9], [1183.9, 595.1], [1117.4, 691.9], [1115.6, 692.2], [1105.2, 675.1], [1103.2, 673.1], [1085.1, 675.8], [1073.8, 686.9], [1073.6, 688.1], [1108.9, 748.9], [1130.9, 744.6], [1140.2, 732.1], [1126.8, 709.9], [1198.4, 606.8], [1200.6, 605.4], [1207.1, 607.4], [1215.2, 608.1], [1221.9, 607.4], [1229.1, 605.4], [1238.4, 600.4], [1244.4, 595.1], [1249.1, 589.1], [1252.2, 583.1], [1254.2, 576.9], [1255.2, 570.9], [1255.2, 563.9], [1252.2, 551.9], [1248.4, 544.8]] };

/* draw with a hole left where something stands in front */
const behind = (c, box, P, fn) => {
  if (!P) return fn();
  c.save(); c.beginPath(); c.rect(...box);
  P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  c.clip('evenodd'); fn(); c.restore();
};
const deco = o => ({ view, kind: 'inst', deco: true, art, ...o });
/* a switch of another picture: the cut-out for each position but the one in the photo */
const elsewhere = (key, name, [x, y, w, h], pieces) => deco({ id: key + '_quad', name, x, y, w, h,
  data: S => ({ p: pieces[S.sw[key]] || '' }), draw(c, d, A) { if (d.p) A.put(d.p); }, read: S => S.sw[key] });

/* From here the grip, once it is aft, hides the parking brake lever, and that has to be seen when
   it is worked. So the grip goes to glass while the checklist asks for the lever, while you point
   at it, and a moment longer. The lever itself is a switch: it lies under this canvas, and the
   corner is laid round it. */
const LEVERS = [[916, 363], [956, 347], [997, 349], [1019, 440], [1009, 458], [975, 468], [950, 455], [921, 461]];
let glassTill = 0, stood = null;
const glass = S => {
  const now = performance.now(), at = S.sw.parkBrake;
  if (stood !== null && stood !== at || globalThis.document?.querySelector?.('.hs[data-id="parkBrake"]:is(.cue,:hover)')) glassTill = now + 1200;
  stood = at;
  return now < glassTill ? 1 : 0;
};

const CORNER = [540, 170, 830, 500];
const grip = deco({ id: 'throttle_quad', name: 'THROTTLE', x: 540, y: 170, w: 830, h: 500, smooth: { glass: 9 },
  data: S => ({ at: { off: 'Off', idle: 'Idle' }[S.sw.throttle] || '', yaw: S.sw.sasYaw, feel: S.sw.qFeel, glass: glass(S) }),
  draw(c, d, A) {
    if (!d.at) {                       // forward, as in the photo, and in front of the brake lever
      A.put('gripFwd');
      if (d.yaw === 'off') { A.put('gripLow'); behind(c, CORNER, GRIP, () => A.put('yawOff')); }
      if (d.feel === 'off') behind(c, CORNER, GRIP, () => A.put('feelOff'));
      return;
    }
    behind(c, CORNER, LEVERS, () => A.put('bare'));
    A.put(d.yaw === 'off' ? 'yawOff' : 'yawOn');
    A.put(d.feel === 'off' ? 'feelOff' : 'feelOn');
    A.put('gripShade' + d.at, { alpha: 1 - .85 * d.glass });
    A.put('grip' + d.at, { alpha: 1 - .78 * d.glass });
  },
  read: S => S.sw.throttle });

const ROLL = [1210, 465, 135, 130];
const roll = deco({ id: 'sasRoll_quad', name: 'SAAHS ROLL SWITCH', x: 1210, y: 465, w: 135, h: 130,
  data: S => ({ off: S.sw.sasRoll === 'off' ? 1 : 0, lever: LEVER[S.sw.nozzle] ? S.sw.nozzle : '' }),
  draw(c, d, A) { if (d.off) behind(c, ROLL, LEVER[d.lever], () => A.put('rollOff')); },
  read: S => S.sw.sasRoll });

export const gauges = [
  elsewhere('sasPitch', 'SAAHS PITCH SWITCH', [1295, 565, 120, 120], { off: 'pitchOff' }),
  roll,
  elsewhere('rpsYaw', 'RPS/YAW SWITCH', [1390, 345, 105, 100], { off: 'rpsOff', test: 'rpsTest' }),
  elsewhere('antiSkid', 'ANTISKID SWITCH', [1605, 185, 90, 90], { on: 'askOn', test: 'askTest' }),
  elsewhere('gear', 'LANDING GEAR LEVER', [1540, 255, 340, 330], { down: 'gearDown' }),
  elsewhere('fuelProp', 'FUEL PROP SWITCH', [285, 655, 165, 150], { off: 'propOff' }),
  elsewhere('lPump', 'LEFT FUEL PUMP SWITCH', [325, 760, 150, 135], { off: 'lpOff', dcopr: 'lpDc' }),
  elsewhere('rPump', 'RIGHT FUEL PUMP SWITCH', [370, 855, 150, 150], { off: 'rpOff', dcopr: 'rpDc' }),
  grip,
];
