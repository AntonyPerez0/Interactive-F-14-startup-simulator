/* ============================================================
   F/A-18C HORNET · THE GUN
   Two drills: the funnel with the radar off, and the reticle with a radar lock

   Chuck's guide, PART 10, 3.1.1 and 3.1.2 (pages 576-579), and GACQ on page 223.
   ============================================================ */
import { stamp, LIT, aloft, showing, downs, safe, toNav, radarBack, patient } from './_common.js';
import { need, framed, locked, gone, shoot, gunUp } from '../combat.js';

const FEET = s => Math.round(s.fight.foes[0].rng * 60.76) * 100;
const ARM = { t:'MASTER ARM — <b>ARM</b>', note:'Up. SAFE on the STORES page turns to ARM. Without it everything looks right and nothing leaves the jet.',
  tgt:'hudArm', done:s=>s.sw.hudArm==='arm' };
const fire = (g, first, note) => ({ g, t:'Trigger — <b>SQUEEZE</b>, short bursts', key:'SPACE', note, tgt:'trigger', look:['hudSym'], done:s=>gone(s), first });

/* ---------------- no radar ---------------- */
export const gun = {
  meta: { id:'gun', crew:'pilot', phase:'combat', name:'Gun · without radar', brief:'The funnel, the 1000 ft dot, and a short burst.', view:'hud', keep:LIT,
          ending:{ title:'Guns, Guns, Guns', sub:'He is down, and the gun is safe.' } },
  setup: aloft('gun'),
  steps: stamp([
    { g:'1 · Bring up the gun', ...ARM },
    { g:'1 · Bring up the gun', t:'RADAR knob — <b>OFF</b>', note:'On the right console. The gun does not need it, and nobody hears you coming.',
      tgt:'radarKnob', done:s=>s.sw.radarKnob==='off' },
    { g:'1 · Bring up the gun', t:'Weapon Select Switch — <b>AFT</b>', key:'LSHIFT + X', note:'The gun. A/A lights by itself, STORES comes up on the left display and RDR ATTK on the right.',
      tgt:'weaponSel', done:s=>gunUp(s) },
    { g:'1 · Bring up the gun', t:'Button beside M50 — <b>PRESS</b>', note:'It tells the sight which rounds are in the drum: MK-50, or PGU-28. The box is round the one it reckons with.',
      tgt:'hpbL2', look:['hudDdiL'], done:s=>s.w.round==='m50', first:s=>need(s,'aa G') || showing(s,'l','stores') },
    { g:'1 · Bring up the gun', t:'Button under HI LO — press until <b>HI</b> is boxed', note:'HI is 6000 rounds a minute and LO is 4000. With 578 rounds, HI is just under six seconds of fire.',
      tgt:'hpbL20', look:['hudDdiL'], done:s=>s.w.rate==='hi', first:s=>need(s,'aa G') || showing(s,'l','stores') },
    { g:'2 · Track and shoot', t:'Pull until the <b>upper dot</b> is on him and his wings fit the funnel', note:'He breaks, you follow. The upper dot is 1000 ft and the lower one 2000. With a dot on him and his wing tips touching both lines, he is at that range and the rounds go through him. Too small for the lines: too far.',
      tgt:'hudSym', look:['hudSym'], done:s=>framed(s), wait:s=>framed(s) ? '' : `Closing: ${FEET(s)} ft. Get inside 1200.`, first:s=>gone(s) ? '' : need(s,'aa arm G') },
    fire('2 · Track and shoot', s=>gone(s) ? '' : need(s,'aa arm G'), 'The rounds need a moment to get there. If you miss, he is off the dot: line him up again, then squeeze. The number under GUN is what is left.'),
    downs('2 · Track and shoot', 'Let go of the trigger and fly clear of the pieces.'),
    safe('3 · Safe'), radarBack('3 · Safe'), toNav('3 · Safe'),
  ].map(patient)),
};

/* ---------------- with a lock ---------------- */
export const gunRadar = {
  meta: { id:'gun-radar', crew:'pilot', phase:'combat', name:'Gun · with radar lock', brief:'The radar locks by itself, and SHOOT says when.', view:'hud', keep:LIT,
          ending:{ title:'Guns, Guns, Guns', sub:'One switch, one lock, one burst.' } },
  setup: aloft('gunr', { radarKnob:'off' }),
  steps: stamp([
    { g:'1 · Bring up the gun', t:'RADAR knob — <b>OPR</b>', note:'On the right console: operate. The helmet display has to stay off, or the radar follows your head.',
      tgt:'radarKnob', done:s=>s.sw.radarKnob==='opr' },
    { g:'1 · Bring up the gun', ...ARM },
    { g:'1 · Bring up the gun', t:'Weapon Select Switch — <b>AFT</b>', key:'LSHIFT + X', note:'The gun. A/A lights by itself, and the radar goes to its close-in mode for the gun, GACQ.',
      tgt:'weaponSel', done:s=>gunUp(s) },
    { g:'1 · Bring up the gun', t:'Read the right display: <b>ACM</b> and <b>GUN</b>', note:'ACM is at the top of RDR ATTK, GUN and a scale of 5 miles at the right. STORES, on the left display, says ARM, with M50 and HI boxed.',
      look:['hudDdiR','hudDdiL'], done:s=>gone(s) || locked(s) || gunUp(s) && s.r.acm==='gacq', first:s=>gone(s) ? '' : need(s,'opr aa arm G gacq') || showing(s,'l','stores') || showing(s,'r','radar') },
    { g:'2 · Lock him', t:'Fly him <b>into the dashed circle</b>: it locks by itself', note:'The circle is so big that from this seat you see only pieces of it round the glass. Whoever is in it within 5 miles gets locked. No other button. The wrong man? Undesignate, « S », lets go of him.',
      tgt:'hudSym', look:['hudSym'], ctx:['undesig'], done:s=>locked(s) || gone(s), wait:s=>locked(s) || gone(s) ? '' : 'Bringing him into the circle.', first:s=>gone(s) ? '' : need(s,'opr aa G gacq') },
    { g:'3 · Track and shoot', t:'Pull until the <b>dot in the reticle</b> is on him and it says <b>SHOOT</b>', note:'The funnel is gone. A diamond is round him, a square would be a friend. The reticle is where the rounds will be at his range, and the thick part of its rim is that range: a quarter of the way round is 3000 ft. At the right are the closing speed and the range in feet. Nearer than SHOOT asks for is surer still.',
      tgt:'hudSym', look:['hudSym'], done:s=>gone(s) || shoot(s), wait:s=>gone(s) || shoot(s) ? '' : `Closing: ${FEET(s)} ft.`, first:s=>gone(s) ? '' : need(s,'opr aa arm G gacq') },
    fire('3 · Track and shoot', s=>gone(s) ? '' : need(s,'opr aa arm G gacq'), 'Fire while the dot sits on him, not while it swings through him. SHOOT goes when you are off him. The lock lost: put him back into the dashed circle.'),
    downs('3 · Track and shoot', 'The lock drops by itself, and the radar goes back to GACQ.'),
    safe('4 · Safe'), toNav('4 · Safe'),
  ].map(patient)),
};
