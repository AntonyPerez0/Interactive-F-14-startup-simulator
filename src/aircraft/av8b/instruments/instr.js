/* A PLACEHOLDER, for the logic tests only: written by sheet/av8b_contract.py. The real dials are cut out of the photo. */
import { fuelPanel } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  { id:'asi', view:'instr', kind:'inst', name:"AIRSPEED", x:680, y:430, w:192, h:182, data: S => ({ t: S.air.ias.toFixed(0)+' kt' }), draw(c, d) { c.fillText(d.t, 680, 450); }, read: S => S.air.ias.toFixed(0)+' kt' },
  { id:'adi', view:'instr', kind:'inst', name:"STANDBY ATTITUDE", x:918, y:375, w:205, h:200, data: S => ({ t: own.adiSays(S) }), draw(c, d) { c.fillText(d.t, 918, 395); }, read: S => own.adiSays(S) },
  { id:'alt', view:'instr', kind:'inst', name:"ALTIMETER", x:1180, y:560, w:198, h:190, data: S => ({ t: Math.round(S.air.alt).toLocaleString('en-US')+' ft, '+(S.sw.baroKnob==='set'?'29.67':'29.92') }), draw(c, d) { c.fillText(d.t, 1180, 580); }, read: S => Math.round(S.air.alt).toLocaleString('en-US')+' ft, '+(S.sw.baroKnob==='set'?'29.67':'29.92') },
  { id:'aoaG', view:'instr', kind:'inst', name:"ANGLE OF ATTACK", x:690, y:625, w:186, h:175, data: S => ({ t: S.air.aoa.toFixed(0).replace('-0','0')+' units' }), draw(c, d) { c.fillText(d.t, 690, 645); }, read: S => S.air.aoa.toFixed(0).replace('-0','0')+' units' },
  { id:'vsi', view:'instr', kind:'inst', name:"VERTICAL SPEED", x:930, y:625, w:188, h:175, data: S => ({ t: (Math.round(S.air.vs/50)*50||0)+' ft/min' }), draw(c, d) { c.fillText(d.t, 930, 645); }, read: S => (Math.round(S.air.vs/50)*50||0)+' ft/min' },
  fuelPanel({ id:'fuelQ', view:'instr', name:'FUEL QUANTITY' }),
];
