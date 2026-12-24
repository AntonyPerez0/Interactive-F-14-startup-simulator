/* A PLACEHOLDER, for the logic tests only: written by sheet/mig21_contract.py. The real dials are cut out of the photo. */
import { LENS, lens, sight } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  sight({ id:'asp', view:'sight', name:'SIGHT GLASS' }),
  lens({ id:'sightLts', view:'sight', name:'SIGHT LAMPS', items:LENS.sight_sight, says:own.sightLampsSay }),
  lens({ id:'lt62', view:'sight', name:'R-60 LAMP (62)', items:LENS.r60_sight }),
  { id:'aspRng', view:'sight', kind:'inst', name:"MISSILE RANGE", x:930, y:515, w:180, h:70, data: S => ({ t: own.aspKm(S)?(own.aspKm(S)).toFixed(1).replace(/^-0$/,'0')+' km':'no range' }), draw(c, d) { c.fillText(d.t, 930, 535); }, read: S => own.aspKm(S)?(own.aspKm(S)).toFixed(1).replace(/^-0$/,'0')+' km':'no range' },
  { id:'aoaG', view:'sight', kind:'inst', name:"ANGLE OF ATTACK", x:1668, y:820, w:185, h:180, data: S => ({ t: (S.air.aoa).toFixed(0).replace(/^-0$/,'0')+'\u00b0' }), draw(c, d) { c.fillText(d.t, 1668, 840); }, read: S => (S.air.aoa).toFixed(0).replace(/^-0$/,'0')+'\u00b0' },
  { id:'gG', view:'sight', kind:'inst', name:"ACCELERATION", x:1445, y:815, w:185, h:185, data: S => ({ t: (S.air.g).toFixed(1).replace(/^-0$/,'0')+' g' }), draw(c, d) { c.fillText(d.t, 1445, 835); }, read: S => (S.air.g).toFixed(1).replace(/^-0$/,'0')+' g' },
  { id:'aru', view:'sight', kind:'inst', name:"STABILIZER ARM (ARU)", x:440, y:845, w:150, h:150, data: S => ({ t: (S.aru).toFixed(0).replace(/^-0$/,'0')+' km/h' }), draw(c, d) { c.fillText(d.t, 440, 865); }, read: S => (S.aru).toFixed(0).replace(/^-0$/,'0')+' km/h' },
  { id:'coneG', view:'sight', kind:'inst', name:"INLET CONE", x:418, y:630, w:160, h:155, data: S => ({ t: (S.cone).toFixed(0).replace(/^-0$/,'0')+' %' }), draw(c, d) { c.fillText(d.t, 418, 650); }, read: S => (S.cone).toFixed(0).replace(/^-0$/,'0')+' %' },
];
