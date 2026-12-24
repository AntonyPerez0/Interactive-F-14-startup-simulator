/* A PLACEHOLDER, for the logic tests only: written by sheet/mig21_contract.py. The real dials are cut out of the photo. */
import { LENS, lens } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  { id:'airG', view:'rcon', kind:'inst', name:"MAIN AIR PRESSURE", x:415, y:812, w:195, h:130, data: S => ({ t: (S.air13).toFixed(1).replace(/^-0$/,'0')+' kg/cm\u00b2'+' main, '+(S.aux13).toFixed(1).replace(/^-0$/,'0')+' spare' }), draw(c, d) { c.fillText(d.t, 415, 832); }, read: S => (S.air13).toFixed(1).replace(/^-0$/,'0')+' kg/cm\u00b2'+' main, '+(S.aux13).toFixed(1).replace(/^-0$/,'0')+' spare' },
  lens({ id:'iffLts', view:'rcon', name:'IFF LAMPS', items:LENS.iff_rcon }),
];
