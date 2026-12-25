/* A PLACEHOLDER, for the logic tests only: written by sheet/m2000_contract.py. The real dials are cut out of the photo. */
import { cautPanel } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  cautPanel({ id:'cautP', view:'caut', name:'CAUTION PANEL' }),
  { id:'lox', view:'caut', kind:'inst', name:"OXYGEN", x:758, y:305, w:106, h:125, data: S => ({ t: own.oxygen(S)?own.oxygen(S).toFixed(1)+' liters':'no power' }), draw(c, d) { c.fillText(d.t, 758, 325); }, read: S => own.oxygen(S)?own.oxygen(S).toFixed(1)+' liters':'no power' },
];
