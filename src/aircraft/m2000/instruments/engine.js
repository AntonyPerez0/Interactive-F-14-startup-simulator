/* A PLACEHOLDER, for the logic tests only: written by sheet/m2000_contract.py. The real dials are cut out of the photo. */
import { engLts, fuelFlow, fuelPanel, rwr } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  rwr({ id:'rwr', view:'engine', name:'RADAR WARNING' }),
  engLts({ id:'engLts', view:'engine', name:'PC AND DEMAR' }),
  { id:'n1', view:'engine', kind:'inst', name:"N", x:810, y:230, w:165, h:160, data: S => ({ t: own.n1(S).toFixed(0)+' %' }), draw(c, d) { c.fillText(d.t, 810, 250); }, read: S => own.n1(S).toFixed(0)+' %' },
  { id:'tt7', view:'engine', kind:'inst', name:"Tt7", x:810, y:398, w:165, h:130, data: S => ({ t: own.tt7(S).toFixed(0)+' °C' }), draw(c, d) { c.fillText(d.t, 810, 418); }, read: S => own.tt7(S).toFixed(0)+' °C' },
  fuelFlow({ id:'ff', view:'engine', name:'FUEL FLOW' }),
  fuelPanel({ id:'fuelQ', view:'engine', name:'JAUG AND DETOT' }),
];
