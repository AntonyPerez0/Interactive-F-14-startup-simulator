/* ============================================================
   F/A-18C HORNET · AIM-9M SIDEWINDER
   Two drills: on the seeker alone, and with a boresight radar lock

   Chuck's guide, PART 10, 3.2.1 and 3.2.2 (pages 580-584), and the radar's BST on page 218.
   ============================================================ */
import { stamp, LIT, aloft, showing, downs, safe, toNav, radarBack, patient } from './_common.js';
import { need, holds, over, locked, steered, sel } from '../combat.js';

const COOL = { t:'IR COOL — <b>NORM</b>', note:'It cools the seekers, and a cold one sees much further. There is enough for three hours.', tgt:'hudIr', done:s=>s.sw.hudIr==='norm' };
const ARM = { t:'MASTER ARM — <b>ARM</b>', note:'Up. SAFE on the STORES page turns to ARM. Without it everything looks right and nothing leaves the jet.',
  tgt:'hudArm', done:s=>s.sw.hudArm==='arm' };
const PICK = note => ({ t:'Weapon Select Switch — <b>DOWN</b>', key:'LSHIFT + S', note, tgt:'weaponSel', done:s=>sel(s)==='M' });
/* he is still to be shot at */
const till = list => s => over(s) ? '' : need(s, list);
const fire = (g, list, note) => ({ g, t:'Trigger — <b>SQUEEZE</b>', key:'SPACE', note, tgt:'trigger', look:['hudSym'], done:s=>over(s), first:till(list) });

/* ---------------- no radar ---------------- */
export const aim9m = {
  meta: { id:'aim9m', crew:'pilot', phase:'combat', name:'AIM-9M · without radar', brief:'Cool it, uncage it, and shoot on the high tone.', view:'hud', keep:LIT,
          ending:{ title:'Splash One', sub:'Fox two, on tone alone.' } },
  setup: aloft('m9', { irCool:'off' }),
  steps: stamp([
    { g:'1 · Set up the missile', ...COOL },
    { g:'1 · Set up the missile', ...ARM },
    { g:'1 · Set up the missile', t:'RADAR knob — <b>OFF</b>', note:'On the right console. The seeker finds him by his heat, and nobody hears you coming.',
      tgt:'radarKnob', done:s=>s.sw.radarKnob==='off' },
    { g:'1 · Set up the missile', ...PICK('Press it in. A/A lights by itself. The HUD says 9M 6: six of them. You hear a low growl, and the circle in the middle is what the seeker sees.') },
    { g:'2 · Get the tone', t:'Cage/Uncage — <b>HOLD</b> it', key:'C', note:'On the throttle. Held, the seeker is loose and goes for the nearest heat it can see. Here the button stays held once you press HELD.',
      tgt:'uncage', look:['hudSym'], done:s=>s.sw.uncage==='held' || over(s), first:till('aa M cool') },
    { g:'2 · Get the tone', t:'Fly him <b>into the circle</b> until the <b>high tone</b>', note:'The growl turns into a high tone, and the circle stays on him by itself. Get behind him first: the tail pipes are what it wants. There is no range without the radar, so judge it by eye.',
      tgt:'hudSym', look:['hudSym'], done:s=>holds(s) && s.fight.foes[0].rng<1.6 || over(s), wait:s=>holds(s) || over(s) ? '' : 'Bringing him into the circle.', first:s=>over(s) ? '' : need(s,'aa arm M cool') || (s.sw.uncage==='held' ? '' : 'uncage') },
    fire('3 · Shoot', 'aa arm M cool hold', 'Fox two. In the Hornet the trigger fires the missiles too: whatever the Weapon Select Switch has up.'),
    { ...downs('3 · Shoot', 'Fire and forget: you are free to turn away. The HUD says 9M 5.', till('aa arm M cool hold')) },
    safe('4 · Safe'), radarBack('4 · Safe'), toNav('4 · Safe'),
  ].map(patient)),
};

/* ---------------- with a lock ---------------- */
export const aim9mRadar = {
  meta: { id:'aim9m-radar', crew:'pilot', phase:'combat', name:'AIM-9M · with radar lock', brief:'A boresight lock, the circle and the dot, and SHOOT.', view:'hud', keep:LIT,
          ending:{ title:'Splash One', sub:'The radar pointed it, the tone confirmed it.' } },
  setup: aloft('m9r', { irCool:'off', radarKnob:'off' }),
  steps: stamp([
    { g:'1 · Set up the missile', ...COOL },
    { g:'1 · Set up the missile', ...ARM },
    { g:'1 · Set up the missile', t:'RADAR knob — <b>OPR</b>', note:'On the right console: operate. The helmet display has to stay off, or the next switch makes the radar follow your head.',
      tgt:'radarKnob', done:s=>s.sw.radarKnob==='opr' },
    { g:'1 · Set up the missile', ...PICK('Press it in. A/A lights by itself, the HUD says 9M 6, and you hear the low growl. The radar page is in RWS, its search for far away.') },
    { g:'2 · Lock him', t:'Sensor Control Switch — <b>FWD</b>', note:'ACM, the close-in radar. It starts with boresight: a small dashed circle comes up round the seeker circle, and the radar page says ACM.',
      tgt:'sensorSel', look:['hudSym'], done:s=>s.r.acm==='bst' || over(s), first:till('opr aa M cool hmd') },
    { g:'2 · Lock him', t:'Fly him <b>into the dashed circle</b>: it locks by itself', note:'A diamond jumps on him, a square would be a friend. The big circle is the range, and at the right are the closing speed and his distance in miles. In DCS the LOCK light on the canopy bow comes on too, right of the mirror. The wrong man? Undesignate, « S », lets go of him.',
      tgt:'hudSym', look:['hudSym'], ctx:['undesig'], done:s=>locked(s) || over(s), wait:s=>locked(s) || over(s) ? '' : 'Bringing him into the circle.', first:till('opr aa M cool hmd bst') },
    { g:'3 · Tone and range', t:'Cage/Uncage — <b>HOLD</b> it', key:'C', note:'The small circle leaves the middle and goes on to him: now the seeker holds him by itself. Here the button stays held once you press HELD.',
      tgt:'uncage', look:['hudSym'], done:s=>s.sw.uncage==='held' && holds(s) || over(s), first:till('opr aa M cool hmd bst') },
    { g:'3 · Tone and range', t:'<b>Dot inside the big circle</b>, range short of the second mark', note:'He has slipped out of it, and the dot is where to steer. Read the big circle like a clock: its thick rim is his range. The first triangle is too near, the one at the foot is as far as it goes, and from the one between them he cannot get away. Best is just inside that one. SHOOT comes up over the diamond, and on the canopy bow.',
      tgt:'hudSym', look:['hudSym'], done:s=>steered(s), wait:s=>steered(s) ? '' : s.tac.set ? 'Steering for the dot.' : 'He slips out of the circle.', first:till('opr aa arm M cool hmd bst hold') },
    fire('4 · Shoot', 'opr aa arm M cool hmd bst hold', 'Fox two. It leaves with the trigger, like the gun.'),
    downs('4 · Shoot', 'It does not need the lock any more.', till('opr aa arm M cool hmd bst hold')),
    safe('5 · Safe'), toNav('5 · Safe'),
  ].map(patient)),
};
