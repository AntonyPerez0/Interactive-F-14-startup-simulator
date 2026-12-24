/* A PLACEHOLDER, for the logic tests only: written by sheet/mig21_contract.py. The real dials are cut out of the photo. */
import { LENS, lens, radar } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  { id:'asi', view:'main', kind:'inst', name:"AIRSPEED", x:360, y:320, w:240, h:230, data: S => ({ t: (own.kmh(S)).toFixed(0).replace(/^-0$/,'0')+' km/h' }), draw(c, d) { c.fillText(d.t, 360, 340); }, read: S => (own.kmh(S)).toFixed(0).replace(/^-0$/,'0')+' km/h' },
  { id:'alt', view:'main', kind:'inst', name:"ALTIMETER", x:405, y:580, w:220, h:190, data: S => ({ t: (own.metres(S)).toFixed(0).replace(/^-0$/,'0')+' m' }), draw(c, d) { c.fillText(d.t, 405, 600); }, read: S => (own.metres(S)).toFixed(0).replace(/^-0$/,'0')+' m' },
  { id:'ralt', view:'main', kind:'inst', name:"RADAR ALTIMETER", x:440, y:800, w:200, h:160, data: S => ({ t: !own.radAltOn(S)?'no power':own.height(S)>600?'over 600 m':(own.height(S)).toFixed(0).replace(/^-0$/,'0')+' m' }), draw(c, d) { c.fillText(d.t, 440, 820); }, read: S => !own.radAltOn(S)?'no power':own.height(S)>600?'over 600 m':(own.height(S)).toFixed(0).replace(/^-0$/,'0')+' m' },
  { id:'kpp', view:'main', kind:'inst', name:"ATTITUDE (KPP)", x:665, y:315, w:300, h:290, data: S => ({ t: Math.abs(own.kpp(S).pitch).toFixed(0)+'\u00b0 nose '+(own.kpp(S).pitch<0?'down':'up')+', '+Math.abs(own.kpp(S).bank).toFixed(0)+'\u00b0 '+(own.kpp(S).bank<0?'left':'right')+' bank'+(own.kppOk(S)?'':', still toppled') }), draw(c, d) { c.fillText(d.t, 665, 335); }, read: S => Math.abs(own.kpp(S).pitch).toFixed(0)+'\u00b0 nose '+(own.kpp(S).pitch<0?'down':'up')+', '+Math.abs(own.kpp(S).bank).toFixed(0)+'\u00b0 '+(own.kpp(S).bank<0?'left':'right')+' bank'+(own.kppOk(S)?'':', still toppled') },
  { id:'npp', view:'main', kind:'inst', name:"COURSE (NPP)", x:660, y:650, w:320, h:250, data: S => ({ t: own.nppSays(S) }), draw(c, d) { c.fillText(d.t, 660, 670); }, read: S => own.nppSays(S) },
  { id:'da200', view:'main', kind:'inst', name:"CLIMB AND TURN (DA-200)", x:1010, y:390, w:220, h:215, data: S => ({ t: (own.sink(S)).toFixed(0).replace(/^-0$/,'0')+' m/s'.replace(/^(\d)/,'+$1')+', '+(Math.abs(own.turnNeedle(S))<3?'no turn':own.turnNeedle(S)<0?'turning left':'turning right') }), draw(c, d) { c.fillText(d.t, 1010, 410); }, read: S => (own.sink(S)).toFixed(0).replace(/^-0$/,'0')+' m/s'.replace(/^(\d)/,'+$1')+', '+(Math.abs(own.turnNeedle(S))<3?'no turn':own.turnNeedle(S)<0?'turning left':'turning right') },
  { id:'tasM', view:'main', kind:'inst', name:"MACH AND TRUE AIRSPEED", x:1000, y:650, w:200, h:180, data: S => ({ t: (S.air.mach).toFixed(2).replace(/^-0$/,'0')+''+' M, '+(S.air.tas*1.852).toFixed(0)+' km/h' }), draw(c, d) { c.fillText(d.t, 1000, 670); }, read: S => (S.air.mach).toFixed(2).replace(/^-0$/,'0')+''+' M, '+(S.air.tas*1.852).toFixed(0)+' km/h' },
  radar({ id:'radar', view:'main', name:'RADAR SCREEN' }),
  lens({ id:'sorcLt', view:'main', name:'SORC (MASTER CAUTION)', items:LENS.sorc_main }),
  lens({ id:'gyroLt', view:'main', name:'GYRO LAMP', items:LENS.gyro_main }),
];
