/* ============================================================
   F/A-18C HORNET · AIM-120 AMRAAM
   Two drills: one man locked, and two of them in track while scan

   Chuck's guide, PART 10, 3.5 (pages 593-598), and the radar's TWS on pages 206 to 211.
   ============================================================ */
import { stamp, LIT, aloft, showing, downs, safe, toNav, patient, toSee, toLock, till, again, closing, RADAR, ARM, RIGHT } from './_common.js';
import { need, over, gone, locked, seen, under, shoot, inbound, active, target, second, alive, sel } from '../combat.js';

const G1 = '1 · Set up the missile', G2 = '2 · Find him', G3 = '3 · Shoot', SET = 'opr aa C';
const PICK = note => ({ t:'Weapon Select Switch — <b>RIGHT</b>', key:'LSHIFT + D', note, tgt:'weaponSel', done:s=>sel(s)==='C' });

/* ---------------- one, locked ---------------- */
const past = s => locked(s) || over(s), on = s => past(s) ? '' : need(s, SET) || showing(s, 'r', 'radar') || (s.r.acm ? 'undesig' : s.r.mode === 'rws' ? '' : 'hpbR5');
export const aim120 = {
  meta: { id:'aim120', crew:'pilot', phase:'combat', name:'AIM-120C · one target', brief:'Lock him, shoot, and hold it until the missile is active.', view:'hud', keep:LIT,
          ending:{ title:'Splash One', sub:'Fox three, active, and home.' } },
  setup: aloft('fox3', { radarKnob:'off' }, { ias:350, alt:20000 }),
  steps: stamp([
    { g:G1, ...RADAR }, { g:G1, ...ARM },
    { g:G1, ...PICK('The AMRAAM. A/A lights by itself, with STORES on the left and RDR ATTK on the right. On the HUD: AC 8, a big dashed circle, and VISUAL. That means no lock: a shot now takes the first thing it finds in the circle, friends too.') },
    { g:G2, ...RIGHT, first:on },
    { g:G2, t:'Button beside the lower arrow — press until <b>40</b>', note:'The scale stands at the top right corner. On 80 he sits low on the page, on 40 there is room to see him come.',
      tgt:s=>s.r.rng<40?'hpbR11':'hpbR12', look:['hudDdiR'], done:s=>s.r.rng===40 || past(s), first:on },
    { g:G2, t:'A small <b>green bar</b>: a contact', note:'The two numbers at the TDC are the heights the beam covers there, in thousands of feet. He has to be between them, and Antenna Elevation on the throttle moves them. Here he is.',
      tgt:'hudDdiR', look:['hudDdiR'], done:s=>seen(s).length>0 || past(s), wait:s=>seen(s).length || past(s) ? '' : 'The radar is sweeping.', first:s=>on(s) || (past(s) ? '' : toSee(s)) },
    { g:G2, t:'TDC — <b>SLEW</b> it over him', note:'Bring the two yellow bars over the contact, one on each side of him.',
      tgt:'tdc', look:['hudDdiR'], done:s=>under(s)>=0 || past(s), first:s=>on(s) || (past(s) ? '' : s.r.mine ? toSee(s) : 'sensorSel') },
    { g:G2, t:'TDC DEPRESS — <b>PRESS</b>', key:'ENTER', note:'Locked: a star in his mark, and a line down the page with three bars across it. That is the launch zone: as far as the missile goes, no escape, and too near. In DCS the LOCK light on the canopy bow comes on too, right of the mirror.',
      tgt:'tdcPress', look:['hudDdiR'], ctx:['undesig'], done:s=>past(s), first:s=>past(s) ? '' : need(s,SET) || toLock(s) },
    { g:G3, t:'<b>Dot inside the circle</b>, SHOOT, and closer than <b>16 miles</b>', note:'SHOOT comes far out, where he can still turn and run. The surest shot is much nearer, just inside the middle triangle on the circle: from there he cannot get away. This one is taken earlier, so that you see the missile go active on its way. ACT at the lower right is how many seconds the missile would need your radar.',
      tgt:'hudSym', look:['hudSym'], done:s=>shoot(s) && target(s).rng<16 || over(s), wait:s=>over(s) ? '' : closing(s,16), first:till('C') },
    { g:G3, t:'Trigger — <b>SQUEEZE</b>', key:'SPACE', note:'Fox three. In DCS hold it a moment until the missile is off.', view:'hud', tgt:s=>shoot(s) || over(s) ? 'trigger' : 'hudSym', look:['hudSym'], done:s=>over(s), wait:s=>shoot(s) || over(s) ? '' : closing(s), first:till('C') },
    { g:G3, t:'Keep the lock until <b>ACT turns to TTG</b>', note:'Until then your radar steers it. At TTG the missile has its own radar on: Pitbull. From then on it needs nobody. Let go of him too soon and it flies on blind.',
      tgt:'hudSym', look:['hudSym','hudDdiR'], done:s=>gone(s) || !!inbound(s,0) && active(s), wait:s=>gone(s) || !!inbound(s,0) && active(s) ? '' : inbound(s,0) ? 'Not active yet: keep him in front of you.' : closing(s), first:again('C') },
    { ...downs(G3, 'TTG is the seconds to the hit. You may turn away now, or lock somebody else.', again('C')), t:'<b>TTG</b> runs out, and he burns', wait:s=>gone(s) ? '' : inbound(s,0) ? 'On its way.' : closing(s) },
    safe('4 · Safe'), toNav('4 · Safe'),
  ].map(patient)),
};

/* ---------------- two, and neither of them locked ----------------
   `shotAt` counts those who are down or have one coming, `fresh` is an L&S who has not. */
const shotAt = s => [0, 1].filter(i => over(s, i)).length, fresh = s => alive(target(s)) && !over(s, s.r.ls), free = s => [0, 1].find(i => !over(s, i));
const tracked = s => Object.keys(s.r.p).filter(i => s.r.p[i].n > 1 && alive(s.fight.foes[i])).length;
/* back to track while scan with everybody who still flies in view, whatever was pressed */
function toTws(s) {
  const page = need(s, shotAt(s) < 2 ? SET : 'opr aa') || showing(s, 'r', 'radar'); if (page) return page;
  if (s.r.stt) return 'hpbR10';
  if (s.r.acm) return 'undesig';
  if (s.r.mode !== 'tws') return 'hpbR5';
  for (const i of [0, 1]) if (!over(s, i) || inbound(s, i)?.t < inbound(s, i)?.go) { const id = toSee(s, i); if (id) return id; }
  return '';
}
const other = s => under(s) >= 0 && under(s) !== s.r.ls, two = s => tracked(s) > 1 || shotAt(s) > 0;
const marked = s => shotAt(s) > 0 || s.r.mode === 'tws' && !s.r.stt && alive(target(s)) && alive(second(s));
/* for the first shot, and for the second one: the other man has to be the L&S */
const toShoot = n => s => shotAt(s) >= n ? '' : toTws(s) || need(s, 'arm') || (alive(target(s)) && !fresh(s) ? 'undesig' : '');
const steer = n => ({ done:s=>shotAt(s)>=n || fresh(s) && shoot(s) && target(s).rng<16, wait:s=>shotAt(s)>=n ? '' : fresh(s) ? closing(s,16) : 'Give the radar two sweeps.', first:toShoot(n) });
const pull = n => ({ t:'Trigger — <b>SQUEEZE</b>', key:'SPACE', view:'hud', tgt:s=>shotAt(s)>=n || fresh(s) && shoot(s) ? 'trigger' : 'hudSym', look:['hudSym'], done:s=>shotAt(s)>=n, wait:s=>shotAt(s)>=n || fresh(s) && shoot(s) ? '' : fresh(s) ? closing(s) : 'Give the radar two sweeps.', first:toShoot(n) });
const settled = s => shotAt(s) === 2 && [0, 1].every(i => gone(s, i) || inbound(s, i).t >= inbound(s, i).go), dead = s => gone(s, 0) && gone(s, 1);
/* somebody was missed: get him back, and shoot again */
const mend = s => dead(s) || settled(s) ? '' : toShoot(2)(s) || toTws(s) || (free(s) !== undefined && fresh(s) && shoot(s) ? 'trigger' : '');

export const aim120tws = {
  meta: { id:'aim120-tws', crew:'pilot', phase:'combat', name:'AIM-120C · two targets', brief:'Track while scan: two of them, two missiles, and no lock.', view:'hud', keep:LIT,
          ending:{ title:'Splash Two', sub:'Both down, and neither was ever locked.' } },
  setup: aloft('tws', { radarKnob:'off' }, { ias:350, alt:20000 }),
  steps: stamp([
    { g:G1, ...RADAR }, { g:G1, ...ARM },
    { g:G1, ...PICK('The AMRAAM. A/A lights by itself, with STORES on the left and RDR ATTK on the right. The HUD says AC 8.') },
    { g:'2 · Track both', t:'Button beside RWS — <b>TWS</b>', note:'Track while scan. It follows several at once and locks nobody, so nobody gets a warning before the missile is active. The price is a narrow search: 80° with 2 bars, 40° with 4.',
      tgt:'hpbR5', look:['hudDdiR'], done:s=>s.r.mode==='tws' || shotAt(s)>0, first:s=>need(s,SET) || showing(s,'r','radar') || (s.r.stt || s.r.acm ? 'undesig' : '') },
    { g:'2 · Track both', ...RIGHT, first:toTws },
    { g:'2 · Track both', t:'<b>Two red marks</b> on the page', note:'Seen twice, a contact becomes a track, with a short line for where he goes. One of them has a star: the L&amp;S, the one the next missile is for. In TWS there always is one. It is not a lock.',
      tgt:'hudDdiR', look:['hudDdiR'], done:two, wait:s=>two(s) ? '' : 'Give the radar two sweeps.', first:toTws },
    { g:'2 · Track both', t:'TDC — <b>SLEW</b> it over the one without the star', note:'The two yellow bars. The star stays where it is.',
      tgt:'tdc', look:['hudDdiR'], done:s=>marked(s) || other(s), wait:s=>two(s) ? '' : 'Give the radar two sweeps.', first:s=>shotAt(s) ? '' : toTws(s) || (s.r.mine ? '' : 'sensorSel') },
    { g:'2 · Track both', t:'TDC DEPRESS — <b>PRESS</b>', key:'ENTER', note:'He becomes the DT2, the second target: a small diamond on the page, and in DCS an X on the HUD once he is in front of you. Pressed over the star it would lock that one, and the other would be gone.',
      view:'hud', tgt:s=>marked(s) || other(s) ? 'tdcPress' : 'hudDdiR', look:['hudDdiR','hudSym'], done:marked, wait:s=>two(s) ? '' : 'Give the radar two sweeps.', first:s=>shotAt(s) ? '' : toTws(s) || (!s.r.mine ? 'sensorSel' : two(s) && !marked(s) && !other(s) ? 'tdc' : '') },
    { g:'3 · The first', t:'<b>Dot inside the circle</b>, SHOOT, and closer than <b>16 miles</b>', note:'The diamond on the HUD is the L&amp;S. Circle, dot and range are all for him. The other one is off to the side, outside the glass. As before, this is a longer shot than the surest one, inside the middle triangle.',
      tgt:'hudSym', look:['hudSym'], ...steer(1) },
    { g:'3 · The first', note:'Fox three, at the L&amp;S. It says AC 7.', ...pull(1) },
    { g:'4 · The second', t:'Undesignate — <b>PRESS</b>', key:'S', note:'L&amp;S and DT2 change places: the star, the diamond and the circle are now on the other one. The first missile keeps going, because TWS still follows its man.',
      tgt:'undesig', look:['hudSym','hudDdiR'], done:s=>shotAt(s)>1 || shotAt(s)>0 && fresh(s), wait:s=>shotAt(s)>1 || fresh(s) || seen(s).length>1 || shotAt(s)<1 ? '' : 'Give the radar two sweeps.', first:s=>shotAt(s)>1 ? '' : toTws(s) || need(s,'arm') || (shotAt(s) ? '' : shoot(s) ? 'trigger' : '') },
    { g:'4 · The second', t:'<b>Dot inside the circle</b> again, and SHOOT', note:'He is well off to the side, so the jet turns towards him. Read the range once more: it is his now.', tgt:'hudSym', look:['hudSym'], ...steer(2) },
    { g:'4 · The second', note:'The second one leaves from the other wing.', ...pull(2) },
    { g:'5 · Until they are active', t:'Keep <b>both on the page</b> until the missiles are active', note:'Do not turn away yet: your radar steers both of them. ACT counts for the L&amp;S. When it turns to TTG that missile is on its own.',
      tgt:'hudDdiR', look:['hudDdiR','hudSym'], done:s=>settled(s) || dead(s), wait:s=>settled(s) || dead(s) ? '' : shotAt(s)>1 ? 'Not active yet: keep them in front of you.' : fresh(s) ? closing(s) : 'Give the radar two sweeps.', first:mend },
    { g:'5 · Until they are active', t:'<b>Both burn</b>', note:'Two flashes far ahead, and the red marks go from the page.', tgt:'hudSym', look:['hudSym'], done:dead, wait:s=>dead(s) ? '' : 'On their way.', first:mend },
    safe('6 · Safe'), toNav('6 · Safe'),
  ].map(patient)),
};
