/* ============================================================
   F/A-18C HORNET · AIM-9X SIDEWINDER
   Shot with the helmet, far off the nose

   Chuck's guide, PART 10, 3.3 (pages 585-588), and the helmet on pages 338 to 345.
   ============================================================ */
import { stamp, LIT, aloft, downs, safe, toNav, patient, ARM } from './_common.js';
import { need, holds, over, looked, sel } from '../combat.js';

const till = list => s => over(s) ? '' : need(s, list), SEE = ['hudHelmet'];

export const aim9x = {
  meta: { id:'aim9x', crew:'pilot', phase:'combat', name:'AIM-9X · with the helmet', brief:'Look at him, uncage, and shoot him far off the nose.', view:'hud', keep:LIT,
          ending:{ title:'Splash One', sub:'Twenty degrees off the nose, and you only turned your head.' } },
  setup: aloft('m9x', { irCool:'off', hmdKnob:'off' }),
  steps: stamp([
    { g:'1 · Set up the missile', t:'IR COOL — <b>NORM</b>', note:'It cools the seekers, and a cold one sees much further. There is enough for three hours.', tgt:'hudIr', done:s=>s.sw.hudIr==='norm' },
    { g:'1 · Set up the missile', t:'HMD knob — <b>BRT</b>', note:'All the way to the right: the helmet display. It stays dark while you look through the HUD, and lights when you look away from it.',
      tgt:'hudHmd', done:s=>s.sw.hudHmd==='brt' },
    { g:'1 · Set up the missile', ...ARM },
    { g:'1 · Set up the missile', t:'Weapon Select Switch — <b>DOWN</b>', key:'LSHIFT + S', note:'Press it in. A/A lights by itself, and 9X 6 says that there are six of them.',
      tgt:'weaponSel', done:s=>sel(s)==='X' },
    { g:'2 · Look at him', t:'Turn your head: the <b>cross and the big circle on him</b>', note:'He is out to the left. Do not bring the nose round, look at him. The cross is the DAC, and the big circle is what the seeker sees: it goes where your head goes. Here your head turns by itself.',
      tgt:'hudHelmet', look:SEE, done:s=>looked(s) || holds(s) || over(s), wait:s=>looked(s) || holds(s) || over(s) ? '' : 'Turning your head to him.', first:till('aa X cool helm') },
    { g:'2 · Look at him', t:'Cage/Uncage — <b>HOLD</b> it', key:'C', note:'On the throttle. The circle shrinks and jumps on him, and the tone goes high: the seeker has him, and keeps him when you look away. Here the button stays held once you press HELD.',
      tgt:'uncage', look:SEE, done:s=>holds(s) || over(s), wait:s=>holds(s) || over(s) || s.sw.uncage!=='held' ? '' : 'Keep looking at him.', first:till('aa X cool helm') },
    { g:'3 · Shoot', t:'Trigger — <b>SQUEEZE</b>', key:'SPACE', note:'Fox two. It comes off the rail and turns hard after him, up to 80 degrees off your nose. The radar has nothing to do with it.',
      tgt:'trigger', look:SEE, done:s=>over(s), first:till('aa arm X cool helm hold') },
    { ...downs('3 · Shoot', 'Fire and forget. The nose never moved, and it says 9X 5.', till('aa arm X cool helm hold')), tgt:'hudHelmet', look:SEE },
    safe('4 · Safe'), toNav('4 · Safe'),
  ].map(patient)),
};
