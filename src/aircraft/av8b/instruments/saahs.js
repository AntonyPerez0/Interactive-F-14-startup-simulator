/* ============================================================
   AV-8B · INSTRUMENTS · THE LEFT CONSOLE, SAAHS
   Nothing here is read. It is what this photo shows of the switches worked in other
   pictures: the throttle grip, the parking brake, the nozzle lever and STO STOP, JPTL, the
   gear wheel, ANTISKID, the two FLAPS switches, and the foot of a figure in the FLAPS window,
   which is painted dark.

   The photo was taken in flight: nozzles aft, gear up, ANTISKID and FLAPS power ON, FLAPS AUTO,
   JPTL ON. In those places nothing is drawn. The others are worked out in space: seven of the
   guide's pictures of this corner, laid over each other, give where every camera stood, how long a
   lever is and what it turns about. So the nozzle lever goes round the middle of its own quadrant
   and stops at the figures printed there: 45 between 40 and 50. From the hover stop back it is out
   of the picture. So are the throttle grip at OFF and IDLE, the parking brake lever at AFT, and STO
   STOP behind 65. The gear wheel, down, is the one of guide page 71 seen from here.
   ============================================================ */
import { art } from './saahs.art.js';

const view = 'saahs';
const deco = (id, name, [x, y, w, h], data, draw, read) => ({ id: id + '_saahs', view, kind: 'inst', deco: true, name, x, y, w, h, art, data, draw, read });
/* a switch that is somewhere else than in the photo: a piece of the picture with it there */
const moved = (id, name, box, faces) => deco(id, name, box, S => ({ at: S.sw[id] }), (c, d, A) => { if (faces[d.at]) A.face(faces[d.at]); }, S => S.sw[id]);

const SEEN = ['10', '25', '45', '60'], STO = ['65', '60', '55', '50', '45', '40', '35'];

export const gauges = [
  deco('flapW', 'FLAPS WINDOW', [1726, 0, 34, 14], () => ({}), (c, d, A) => A.face('flapWin'), () => ''),
  moved('gear', 'LANDING GEAR LEVER', [1230, 285, 325, 432], { down: 'gearDown' }),
  moved('antiSkid', 'ANTISKID SWITCH', [1270, 155, 90, 110], { nws: 'antiSkidNws', test: 'antiSkidTest' }),
  moved('flapPwr', 'FLAPS POWER SWITCH', [1615, 180, 160, 125], { reset: 'flapPwrReset', off: 'flapPwrOff' }),
  moved('flapMode', 'FLAPS MODE SWITCH', [1690, 0, 155, 165], { stol: 'flapModeStol', cruise: 'flapModeCruise' }),
  moved('jptl', 'JPTL SWITCH', [390, 600, 120, 110], { off: 'jptlOff' }),
  moved('parkBrake', 'PARKING BRAKE LEVER', [234, 422, 185, 188], { aft: 'brakeAft' }),
  moved('throttle', 'THROTTLE', [0, 325, 155, 505], { off: 'noGrip', idle: 'noGrip' }),
  /* last: its ball stands in front of JPTL at 10. STO STOP is behind it, on the same rail */
  deco('nozzle', 'NOZZLE LEVER', [0, 660, 690, 420], S => ({ at: S.sw.nozzle, sto: S.sw.stoStop }), (c, d, A) => {
    if (d.at !== 'aft') A.face('nozBare');
    if (STO.includes(d.sto)) { A.put('stoShade' + d.sto); A.put('sto' + d.sto); }
    if (SEEN.includes(d.at)) { A.put('shade' + d.at); A.put('noz' + d.at); }
  }, S => S.sw.nozzle),
];
