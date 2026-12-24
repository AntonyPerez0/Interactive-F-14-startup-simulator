/* A PLACEHOLDER, for the logic tests only: written by sheet/av8b_contract.py. The real dials are cut out of the photo. */
import { cautPanel, hydPanel } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  cautPanel({ id:'cautP', view:'caut', name:'CAUTION PANEL' }),
  hydPanel({ id:'hyd', view:'caut', name:'HYDRAULIC PRESSURE' }),
  { id:'accu', view:'caut', kind:'inst', name:"ACCUMULATOR", x:115, y:435, w:185, h:180, data: S => ({ t: S.acc.toFixed(0)+' psi' }), draw(c, d) { c.fillText(d.t, 115, 455); }, read: S => S.acc.toFixed(0)+' psi' },
];
