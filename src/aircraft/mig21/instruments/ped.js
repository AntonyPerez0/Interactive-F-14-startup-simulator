/* A PLACEHOLDER, for the logic tests only: written by sheet/mig21_contract.py. The real dials are cut out of the photo. */
import { storeLts } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  { id:'volt', view:'ped', kind:'inst', name:"VOLTMETER", x:870, y:115, w:130, h:115, data: S => ({ t: (S.volts).toFixed(1).replace(/^-0$/,'0')+' V' }), draw(c, d) { c.fillText(d.t, 870, 135); }, read: S => (S.volts).toFixed(1).replace(/^-0$/,'0')+' V' },
  { id:'oil', view:'ped', kind:'inst', name:"OIL PRESSURE", x:608, y:358, w:128, h:122, data: S => ({ t: (own.oil(S)).toFixed(1).replace(/^-0$/,'0')+' kg/cm\u00b2' }), draw(c, d) { c.fillText(d.t, 608, 378); }, read: S => (own.oil(S)).toFixed(1).replace(/^-0$/,'0')+' kg/cm\u00b2' },
  storeLts({ id:'stores', view:'ped', name:'PYLON AND TANK LIGHTS' }),
  { id:'brakeP', view:'ped', kind:'inst', name:"BRAKE PRESSURE", x:800, y:910, w:160, h:135, data: S => ({ t: (S.brake).toFixed(0).replace(/^-0$/,'0')+' kg/cm\u00b2' }), draw(c, d) { c.fillText(d.t, 800, 930); }, read: S => (S.brake).toFixed(0).replace(/^-0$/,'0')+' kg/cm\u00b2' },
];
