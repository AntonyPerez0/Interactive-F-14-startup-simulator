/* A PLACEHOLDER, for the logic tests only: written by sheet/mig21_contract.py. The real dials are cut out of the photo. */
import { LENS, fuelLts, leftLts, lens, warnLts } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  { id:'rpm', view:'engine', kind:'inst', name:"R.P.M.", x:1100, y:45, w:285, h:295, data: S => ({ t: (own.n1(S)).toFixed(0).replace(/^-0$/,'0')+''+' / '+(own.n2(S)).toFixed(0).replace(/^-0$/,'0')+' %' }), draw(c, d) { c.fillText(d.t, 1100, 65); }, read: S => (own.n1(S)).toFixed(0).replace(/^-0$/,'0')+''+' / '+(own.n2(S)).toFixed(0).replace(/^-0$/,'0')+' %' },
  { id:'egt', view:'engine', kind:'inst', name:"EGT", x:1130, y:390, w:245, h:245, data: S => ({ t: !S.power?'no power':own.egt(S)<300?'under 300 \u00b0C':(own.egt(S)).toFixed(0).replace(/^-0$/,'0')+' \u00b0C' }), draw(c, d) { c.fillText(d.t, 1130, 410); }, read: S => !S.power?'no power':own.egt(S)<300?'under 300 \u00b0C':(own.egt(S)).toFixed(0).replace(/^-0$/,'0')+' \u00b0C' },
  { id:'hyd', view:'engine', kind:'inst', name:"HYDRAULIC PRESSURE", x:900, y:755, w:185, h:170, data: S => ({ t: !S.power?'no power':(own.boosterP(S)).toFixed(0).replace(/^-0$/,'0')+''+' booster, '+(own.mainP(S)).toFixed(0).replace(/^-0$/,'0')+' main, kg/cm\u00b2' }), draw(c, d) { c.fillText(d.t, 900, 775); }, read: S => !S.power?'no power':(own.boosterP(S)).toFixed(0).replace(/^-0$/,'0')+''+' booster, '+(own.mainP(S)).toFixed(0).replace(/^-0$/,'0')+' main, kg/cm\u00b2' },
  { id:'fuelG', view:'engine', kind:'inst', name:"FUEL QUANTITY", x:1110, y:675, w:240, h:220, data: S => ({ t: (Math.round(own.fuelShown(S)/10)*10).toFixed(0)+' L' }), draw(c, d) { c.fillText(d.t, 1110, 695); }, read: S => (Math.round(own.fuelShown(S)/10)*10).toFixed(0)+' L' },
  warnLts({ id:'warnL', view:'engine', name:'WARNING LIGHTS' }),
  leftLts({ id:'leftL', view:'engine', name:'LIGHTS LEFT OF THE EGT DIAL' }),
  fuelLts({ id:'fuelL', view:'engine', name:'FUEL LIGHTS' }),
  lens({ id:'oilLt', view:'engine', name:'OIL LAMP', items:LENS.oil_engine }),
];
