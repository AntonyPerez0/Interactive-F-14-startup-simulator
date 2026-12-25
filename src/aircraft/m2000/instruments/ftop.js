/* A PLACEHOLDER, for the logic tests only: written by sheet/m2000_contract.py. The real dials are cut out of the photo. */
import { aoaStrip } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  aoaStrip({ id:'aoaG', view:'ftop', name:'ANGLE OF ATTACK' }),
  { id:'adi', view:'ftop', kind:'inst', name:"MAIN HORIZON", x:548, y:738, w:232, h:232, data: S => ({ t: own.adiOn(S)?own.adiSays(S):'no attitude yet' }), draw(c, d) { c.fillText(d.t, 548, 758); }, read: S => own.adiOn(S)?own.adiSays(S):'no attitude yet' },
];
