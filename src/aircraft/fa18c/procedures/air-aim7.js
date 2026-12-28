/* ============================================================
   F/A-18C HORNET · AIM-7M SPARROW
   Find him, lock him, and hold the lock until it hits

   Chuck's guide, PART 10, 3.4 (pages 589-592), and the radar's RWS and STT on pages 202, 224 and 225.
   ============================================================ */
import { stamp, LIT, aloft, showing, downs, safe, toNav, patient, toSee, toLock, till, again, closing, RADAR, ARM, RIGHT } from './_common.js';
import { need, over, gone, locked, seen, under, shoot, inbound, sel, covers } from '../combat.js';

const HIGH = 26000, up = s => { const [lo, hi] = covers(s, s.r.tdc.r), [l2, h2] = covers(s, s.fight.foes[0].rng); return hi >= HIGH + 500 && lo < HIGH && h2 > HIGH && l2 < HIGH; };
const past = s => locked(s) || over(s), on = list => s => past(s) ? '' : need(s, list) || showing(s, 'r', 'radar') || (s.r.acm ? 'undesig' : s.r.mode === 'rws' ? '' : 'hpbR5');
const stores = s => need(s, 'aa S') || showing(s, 'l', 'stores'), level = s => { const [lo, hi] = covers(s, s.r.tdc.r); return (lo + hi) / 2 < HIGH ? 'UP' : 'DOWN'; };
const SET = 'opr aa S', G1 = '1 · Set up the missile', G2 = '2 · Set up the radar', G3 = '3 · Lock him', G4 = '4 · Shoot';

export const aim7 = {
  meta: { id:'aim7', crew:'pilot', phase:'combat', name:'AIM-7M · hold the lock', brief:'Search, lock, steer, shoot, and light him up until it hits.', view:'hud', keep:LIT,
          ending:{ title:'Splash One', sub:'Fox one, and you held the lock to the end.' } },
  setup: aloft('fox1', { radarKnob:'off' }, { ias:350, alt:20000 }),
  steps: stamp([
    { g:G1, ...RADAR }, { g:G1, ...ARM },
    { g:G1, t:'Weapon Select Switch — <b>FWD</b>', key:'LSHIFT + W', note:'The Sparrow. A/A lights by itself, STORES comes up on the left and RDR ATTK on the right. The HUD says 7M 2, with a big whole circle: nobody is locked.',
      tgt:'weaponSel', done:s=>sel(s)==='S' },
    { g:G1, t:'Button over MODE — <b>PRESS</b>', note:'MODE says LOFT, and so does the HUD under 7M 2: the missile takes a higher way through thinner air, for more reach. The three choices come up along the top. SIZE beside it is how big he is.',
      tgt:'hpbL7', look:['hudDdiL'], done:s=>s.w.row || s.w.mode==='NORM', first:stores },
    { g:G1, t:'Button over NORM — <b>PRESS</b>', note:'The normal launch. HELO is for helicopters. The three go away, and MODE says NORM.',
      tgt:'hpbL7', look:['hudDdiL'], done:s=>s.w.mode==='NORM', first:stores },
    { g:G2, ...RIGHT, first:on(SET) },
    { g:G2, t:'Button beside the lower arrow — press until <b>40</b>', note:'The scale stands at the top right corner. Up on the page is range, 40 miles at the top.',
      tgt:s=>s.r.rng<40?'hpbR11':'hpbR12', look:['hudDdiR'], done:s=>s.r.rng===40 || past(s), first:on(SET) },
    { g:G2, t:'Button under the azimuth — press until <b>140°</b>', note:'How wide it searches: as wide as it goes. A narrow search is quicker, but he has to be in it. The button at the top left is for the bars, how many lines it sweeps: 4B is right here.',
      tgt:'hpbR19', look:['hudDdiR'], done:s=>s.r.az===140 || past(s), first:on(SET) },
    { g:G2, t:'Antenna Elevation — <b>UP</b>, until <b>26</b> is between the two numbers', note:'They told you on the radio that he is at 26,000 ft. The numbers over and under the TDC, the two yellow bars, are the heights the beam covers there, in thousands of feet. Now it looks too low and would never find him.',
      tgt:'antElev', look:['hudDdiR'], done:s=>up(s) && s.r.rng>=40 || past(s), way:level, first:s=>on(SET)(s) || (past(s) || s.r.rng>=40 ? '' : 'hpbR11') },
    { g:G3, t:'A small <b>green bar</b>: a contact', note:'The radar paints him each time the beam comes by, so he jumps a little. Sideways is where he is from your nose, up is how far.',
      tgt:'hudDdiR', look:['hudDdiR'], done:s=>seen(s).length>0 || past(s), wait:s=>seen(s).length || past(s) ? '' : 'The radar is sweeping.', first:s=>on(SET)(s) || (past(s) ? '' : toSee(s)) },
    { g:G3, t:'TDC — <b>SLEW</b> it over him', note:'On the throttle. Bring the two yellow bars over the contact, one on each side of him.',
      tgt:'tdc', look:['hudDdiR'], done:s=>under(s)>=0 || past(s), first:s=>on(SET)(s) || (past(s) ? '' : s.r.mine ? toSee(s) : 'sensorSel') },
    { g:G3, t:'TDC DEPRESS — <b>PRESS</b>', key:'ENTER', note:'Single target track: the radar now looks at nobody else. In DCS the LOCK light on the canopy bow comes on too, right of the mirror. The wrong man? Undesignate, « S », lets go of him.',
      tgt:'tdcPress', look:['hudDdiR'], ctx:['undesig'], done:s=>past(s), first:s=>past(s) ? '' : need(s,SET) || toLock(s) },
    { g:G4, t:'<b>Dot inside the circle</b>, and wait for <b>SHOOT</b>', note:'Diamond: him. Dot: where to steer. The big circle is a clock of his range: the triangle at the foot is as far as the missile goes, and inside the middle one he cannot get away. SHOOT comes over the diamond once he is in reach, and in DCS on the canopy bow as well.',
      tgt:'hudSym', look:['hudSym'], done:s=>shoot(s) || over(s), wait:s=>shoot(s) || over(s) ? '' : closing(s), first:till('S') },
    { g:G4, t:'Trigger — <b>SQUEEZE</b>', key:'SPACE', note:'Fox one. It drops clear, lights and climbs away.', view:'hud', tgt:s=>shoot(s) || over(s) ? 'trigger' : 'hudSym', look:['hudSym'], done:s=>over(s), wait:s=>shoot(s) || over(s) ? '' : closing(s), first:till('S') },
    { ...downs(G4, 'TTG counts the seconds to the hit. <b>Keep him locked until then</b>: a Sparrow has no radar of its own, it follows yours. Turn away or let go of him and it misses.', again('S')), t:'<b>Hold the lock</b> until he burns',
      wait:s=>gone(s) ? '' : inbound(s,0) ? 'On its way: keep him in front of you.' : closing(s) },
    safe('5 · Safe'), toNav('5 · Safe'),
  ].map(patient)),
};
