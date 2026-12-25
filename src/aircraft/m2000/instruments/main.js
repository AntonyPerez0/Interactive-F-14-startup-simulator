/* A PLACEHOLDER, for the logic tests only: written by sheet/m2000_contract.py. The real dials are cut out of the photo. */
import { pca, ppa, vtb } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  { id:'asi', view:'main', kind:'inst', name:"AIRSPEED", x:80, y:222, w:195, h:190, data: S => ({ t: S.air.ias.toFixed(0)+' kt' }), draw(c, d) { c.fillText(d.t, 80, 242); }, read: S => S.air.ias.toFixed(0)+' kt' },
  { id:'alt', view:'main', kind:'inst', name:"ALTIMETER", x:297, y:222, w:197, h:192, data: S => ({ t: Math.round(S.air.alt).toLocaleString('en-US')+' ft' }), draw(c, d) { c.fillText(d.t, 297, 242); }, read: S => Math.round(S.air.alt).toLocaleString('en-US')+' ft' },
  { id:'vsi', view:'main', kind:'inst', name:"VERTICAL SPEED", x:272, y:62, w:138, h:140, data: S => ({ t: (Math.round(S.air.vs/50)*50||0).toLocaleString('en-US')+' ft/min' }), draw(c, d) { c.fillText(d.t, 272, 82); }, read: S => (Math.round(S.air.vs/50)*50||0).toLocaleString('en-US')+' ft/min' },
  { id:'sadi', view:'main', kind:'inst', name:"STANDBY HORIZON", x:517, y:228, w:196, h:190, data: S => ({ t: own.sadiSays(S) }), draw(c, d) { c.fillText(d.t, 517, 248); }, read: S => own.sadiSays(S) },
  { id:'hsi', view:'main', kind:'inst', name:"HSI", x:1338, y:220, w:285, h:270, data: S => ({ t: own.hsiSays(S) }), draw(c, d) { c.fillText(d.t, 1338, 240); }, read: S => own.hsiSays(S) },
  vtb({ id:'vtb', view:'main', name:'RADAR SCREEN' }),
  pca({ id:'pca', view:'main', name:'WEAPON PANEL' }),
  ppa({ id:'ppa', view:'main', name:'MISSILE PANEL' }),
];
