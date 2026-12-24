/* A PLACEHOLDER, for the logic tests only: written by sheet/av8b_contract.py. The real dials are cut out of the photo. */
import * as own from '../systems.js';

export const gauges = [
  { id:'volt', view:'elec', kind:'inst', name:"BATTERY", x:596, y:512, w:130, h:100, data: S => ({ t: S.volts<1?'0 V':S.volts.toFixed(1)+' V' }), draw(c, d) { c.fillText(d.t, 596, 532); }, read: S => S.volts<1?'0 V':S.volts.toFixed(1)+' V' },
];
