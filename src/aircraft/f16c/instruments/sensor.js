/* ============================================================
   F-16C · INSTRUMENTS · SENSORS AND AIR
   The oxygen pressure dial on the right console. The marks are the ones in
   the photo, measured from the middle of the needle's hub.
   ============================================================ */
import { needle } from '../../kit/needles.js';
import { art } from './sensor.art.js';

const flowing = S => !!S.gen && !!S.sw.oxySupply && S.sw.oxySupply !== 'off';

export const gauges = [
  needle({ id: 'oxyPress', view: 'sensor', name: 'OXYGEN PRESSURE', x: 1640, y: 818, w: 117, h: 111, art,
    face: 'oxy',
    hands: [{ put: 'needle', home: 13.2, scale: [[0, -34.8], [25, -5.2], [50, 31.1], [100, 98.5]], value: S => flowing(S) ? 37.7 : 0 }],
    over: (c, d, A) => A.put('hub', { rot: 0 }),
    read: S => flowing(S) ? '38 psi' : '0 psi' }),
];
