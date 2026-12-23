/* F-14B · AIM-9M SIDEWINDER — Chuck's guide Part 10 sections 3.4 and 3.5. */
import { bvrSetup, wrongOne, cooling, coolText, seamLock } from '../systems.js';
import { KEEP, shot } from './aa-common.js';

export const setup = sim => Object.assign(bvrSetup(sim, 'sidewinder', 'sw').sw, { modeStp:'brsit' });

/* The seeker sees nothing until all of these are right. */
const seeker = s => wrongOne(s,[['weaponSel','sw'],['swCool','on'],['cageSeam','seam']]);
export const meta = { id:'aa-sidewinder', crew:'pilot', phase:'combat',
                      name:'AIM-9M Sidewinder', view:'front' , scramble:[], keep:KEEP,
                      ending:{ title:'Fox Two Away', sub:'Sidewinder off the rail.' } };

export const steps = [
{ g:'1 · Set Up', t:'Master Arm — <b>ON</b> (up)',
  tgt:'masterArm', view:'consoles', done:s=>s.sw.masterArm==='on' },
{ g:'1 · Set Up', t:'HUD display mode — <b>A/A</b>',
  tgt:'masterMode', view:'front', done:s=>s.sw.masterMode==='aa' },
{ g:'1 · Set Up', t:'SW COOL — <b>ON</b>, and wait for the seekers',
  note:'Cools the Sidewinder seeker heads. It runs from a limited supply, so it goes on when you expect to need it rather than at start-up.',
  wait:coolText, look:['flSta1A'],
  tgt:s=>cooling(s) ? null : 'swCool', view:'consoles', done:s=>!!s.bvr && s.bvr.cooled },
{ g:'1 · Set Up', t:'Weapon selector — hold it in and cycle to <b>SW</b>',
  tgt:'weaponSel', done:s=>s.sw.weaponSel==='sw' },
{ g:'1 · Set Up', t:'Missile mode — <b>NORM</b>',
  note:'NORM gives you SEAM, so the seeker can be uncaged to track off boresight.',
  tgt:'modeStp', view:'consoles', done:s=>s.sw.modeStp==='norm' },
{ g:'2 · Employ', t:'Get the seeker onto him — <b>ADL</b>, or slave it to a lock',
  note:'Boresight within 20° of the ADL works, but so does any radar acquisition: PLM, PAL, VSL, or the RIO locking him. The Sidewinder slaves to whatever the radar has. The trainer has put you behind two of them, inside its range of about 8 nm.',
  look:['scVdi','dgAcm'], ack:true, done:()=>false },
{ g:'2 · Employ', t:'<b>SEAM</b> to acquire the lock',
  note:'Use SEAM to get a seeker lock before firing, whichever way you pointed it at him. SEAM LOCK lights while the seeker is looking, and goes out again after a few seconds if it finds nobody.',
  look:['dgAcm'],
  tgt:'cageSeam', done:s=>s.sw.cageSeam==='seam' },
{ g:'2 · Employ', t:'Listen for the growl to turn <b>high-pitched</b>, and check <b>SEAM LOCK</b> stays lit',
  note:'The low growl is only the seeker searching. The loud, high tone is the seeker looking at something hot, and that is when you shoot. You need the sound on to hear it: key M.',
  look:['dgAcm'], ctx:['weaponSel','swCool','cageSeam'],
  first:seeker, wait:s=>coolText(s) || (seamLock(s) ? '' : 'SEAM LOCK is out: the seeker is not on him.'),
  ack:true, done:()=>false },
{ g:'2 · Employ', t:'<b>Trigger, second stage</b> — Fox 2',
  look:['dgAcm'], ctx:['weaponSel','masterArm','swCool','cageSeam'],
  ...shot(s=>wrongOne(s,[['weaponSel','sw'],['masterArm','on']]) || seeker(s), coolText),
  tgt:s=>cooling(s) ? null : 'trigger', done:s=>!!s.bvr && s.bvr.swFired },
];
