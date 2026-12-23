/* F-14B · M61 GUN, air to air — Chuck's guide Part 10 sections 3.1 to 3.3. */
import { bvrSetup, wrongOne } from '../systems.js';
import { KEEP } from './aa-common.js';

// starts on Sparrow, so cycling the selector to GUN is something you have to do
export const setup = sim => { bvrSetup(sim, 'gun', 'gun'); Object.assign(sim.S.sw, { weaponSel:'sp', airSource:'off' }); };
export const meta = { id:'aa-gun', crew:'pilot', phase:'combat',
                      name:'Guns · M61 air to air', view:'front' , scramble:[], keep:KEEP.filter(id => id !== 'airSource'),
                      ending:{ title:'Rounds Away', sub:'Guns employed.' } };

export const steps = [
{ g:'1 · Set Up', t:'Master Arm — <b>ON</b> (up)',
  tgt:'masterArm', view:'consoles', done:s=>s.sw.masterArm==='on' },
{ g:'1 · Set Up', t:'HUD display mode — <b>A/A</b>',
  tgt:'masterMode', view:'front', done:s=>s.sw.masterMode==='aa' },
{ g:'1 · Set Up', t:'Gun rate — <b>HIGH</b> for air to air',
  note:'LOW is for strafing. HIGH gives you the rounds in the air when the pipper is on.',
  tgt:'gunRate', view:'consoles', done:s=>s.sw.gunRate==='high' },
{ g:'1 · Set Up', t:'AIR SOURCE — <b>BOTH ENG</b>',
  note:'The gun needs bleed air to purge the gun gas. Without it you can flame out an engine on a long burst.',
  tgt:'airSource', view:'consoles', done:s=>s.sw.airSource==='both' },
{ g:'1 · Set Up', t:'Gunsight elevation lead — <b>find it, then leave it</b>',
  note:'The knob is right of the display power switches, above the STEER CMD row, with the ELEV LEAD window above it. You do not need it for air to air: the default gun mode already leads, pipper at 1,000 ft and diamond at 2,000 ft. It is worth knowing where it lives.',
  tgt:'gunLead', view:'front', ack:true, done:()=>false },
{ g:'2 · Employ', t:'Weapon selector — hold it in and cycle to <b>GUN</b>',
  note:'It is on the control stick, so it is in the panel under the photo.',
  tgt:'weaponSel', done:s=>s.sw.weaponSel==='gun' },
{ g:'2 · Employ', t:'Put the <b>pipper on the target</b> and pull the lead',
  note:'In the jet both marks are on the HUD: the pipper is the 1,000 ft solution and the diamond the 2,000 ft one. The HUD is not drawn here, and the trainer holds him in front of you. So watch the panel under it: HOT TRIG is lit when he is close enough to shoot.',
  look:['dgAcm'], ack:true, done:()=>false },
{ g:'2 · Employ', t:'<b>Trigger, second stage</b>',
  look:['dgAcm','dgRounds'], ctx:['weaponSel','masterArm','masterMode'],
  first:s=>wrongOne(s,[['weaponSel','gun'],['masterArm','on'],['masterMode','aa']]),
  tgt:'trigger', done:s=>!!s.bvr && s.bvr.gunFired },
];
