/* F-14B · what the air to air drills share. */
import { warming, warmText, cooling, coolText, target, need, active, inRange, offNose, downed, closing, framed, gunWay, holds, radarText } from '../systems.js';

/* Right from the start, and to stay so: the radar is cooled by the bleed air and runs
   off the generators. */
export const KEEP = ['airSource', 'masterGenL', 'masterGenR'];

/* A step is done only while nothing has to come `first`: or it would tick itself off with a switch wrong. Which switches it
   asks about is read from the words of its done(), so those have to stay the same. Nor does it say that it waits for the jet
   while there is something to put right: the page would show those words and not what to press. */
export const guarded = steps => steps.map(st => {
  if (!st.first || st.ack) return st;
  const { first, done, wait } = st, both = s => !first(s) && done(s);
  both.toString = () => String(done);
  return { ...st, done: both, ...(wait && { wait: s => first(s) ? '' : wait(s) }) };
});

/* ---------------- the three gun drills ---------------- */
export const wants = list => s => need(s, list);
export const sel = { way: gunWay, ctx: ['weaponSel', 'cageSeam'] };
export const GUN = {
  arm: { g:'1 · Set Up', t:'Master Arm — <b>ON</b> (up)', note:'Under its striped guard, which goes up with it.', tgt:'masterArm', view:'front', done:s=>s.sw.masterArm==='on' },
  aa: { g:'1 · Set Up', t:'HUD display mode — <b>A/A</b>', note:'The third button of the column on the displays panel.', tgt:'masterMode', view:'front', done:s=>s.sw.masterMode==='aa' },
  rate: { g:'1 · Set Up', t:'Gun rate — <b>HIGH</b>', note:'HIGH is for air to air. The gun fires about 100 rounds a second, and there are 676.', tgt:'gunRate', view:'front', done:s=>s.sw.gunRate==='high' },
  select: (g, note) => ({ g, t:'Weapon selector — hold it in, cycle UP to <b>GUN</b>', note, look:['hudMain'], view:'hud', ...sel, tgt:'weaponSel', first:wants('arm aa'), done:s=>s.sw.weaponSel==='gun' }),
  air: { t:'Air source — <b>BOTH ENG</b>', tgt:'airSource', view:'consoles', done:s=>s.sw.airSource==='both' },
  aim: (t, note, list) => ({ g:'3 · Track and Shoot', t, note, look:['hudMain'], view:'hud', ...sel, first:wants(list), wait:closing, done:framed }),
  fire: (note, list) => ({ g:'3 · Track and Shoot', t:'<b>Trigger, second stage</b> — short bursts', note, key:'SPACE', look:['hudMain'], view:'hud', ...sel, first:wants(list), tgt:'trigger', done:s=>downed(s)>0 }),
  burns: { g:'3 · Track and Shoot', t:'He burns', note:'Let go of the trigger, and stay clear of the pieces.', look:['hudMain'], view:'hud', done:s=>s.fight.foes[0].gone>2.5 },
  safe: { g:'4 · Safe', t:'Master Arm — <b>OFF</b>', note:'The fight is over. Make it safe before anything else.', tgt:'hudArm', view:'hud', done:s=>s.sw.masterArm==='off' && s.sw.hudArm==='off' },
};

/* ---------------- the missiles ---------------- */
export const TRAY = { ctx: ['weaponSel', 'cageSeam', 'trigger'] };
const flying = s => s.fight.shots.find(k => !k.at_me && !k.blind && k.t < k.tof);
export const left = s => !!s.bvr && (s.bvr.fired > 0 || downed(s) > 0);
/* what a missile still waits for that is nobody's to press */
const ready = s => s.sw.weaponSel === 'sw' ? cooling(s) ? coolText(s) : holds(s) ? '' : 'The seeker is looking for him.'
  : warming(s) ? warmText(s) : !target(s) ? radarText(s) || 'No lock yet.' : inRange(s) ? '' : 'Out of range yet. He is closing.';
export const MSL = {
  arm: GUN.arm, aa: GUN.aa,
  cool: { g:'1 · Set Up', t:'SW COOL — <b>ON</b>', note:'It cools the seekers of the Sidewinders. Their windows, 1A and 8A, go white at once, but a seeker needs at least 60 seconds to be at its best.', look:['flSta1A', 'flSta8A'], tgt:'swCool', view:'front', done:s=>s.sw.swCool==='on' },
  sw: { g:'1 · Set Up', t:'Weapon selector — hold it in, cycle UP to <b>SW</b>', note:'It is on the stick. SW comes up on the HUD, with 2 under it: you have two. Window 1A is checkered now, so that one goes first.', look:['hudMain', 'hudSta1A'], view:'hud', ...TRAY, tgt:'weaponSel', first:wants('arm aa cool'), done:s=>s.sw.weaponSel==='sw' },
  norm: (note, list) => ({ g:'1 · Set Up', t:'MODE/STP — <b>NORM</b>', note, view:'hud', ...TRAY, tgt:'hudStp', first:wants(list), done:s=>s.sw.modeStp==='norm' }),
  /* the trigger, and after it the way in: whatever has gone wrong since, it says what to press for another one */
  fire: (note, list, t = '<b>Trigger, second stage</b> — press') => ({ g:'3 · Shoot', t, note, key:'SPACE', look:['hudMain', 'hudAcm'], view:'hud', ...TRAY,
    first:s=>left(s) ? '' : need(s, list), wait:s=>left(s) || need(s, list) ? '' : ready(s), tgt:s=>need(s, list) || !ready(s) ? 'trigger' : null, done:s=>s.bvr.fired>0 || downed(s)>0 }),
  /* the same, and you see it leave before the page goes on: `says` meanwhile */
  leave: (st, list, says) => ({ ...st, first:s=>flying(s) || downed(s) ? '' : need(s, list), wait:s=>flying(s) ? s.bvr.flew > 4 ? '' : says : downed(s) ? '' : ready(s),
    tgt:s=>flying(s) ? null : st.tgt(s), done:s=>s.bvr.flew > 4 || downed(s)>0 }),
  hit: (t, note, list) => ({ g:'3 · Shoot', t, note, look:['hudMain'], view:'hud', ...TRAY,
    first:s=>downed(s) || flying(s) ? '' : need(s, list) || (ready(s) ? '' : 'trigger'),
    wait:s=>{ const o = flying(s); return downed(s) ? '' : o ? `Time to impact: ${Math.max(1, Math.ceil(o.tof - o.t))} s.` : need(s, list) ? '' : ready(s); },
    done:s=>s.fight.foes.some(f => f.gone !== null && f.gone > 2.5) }),
  safe: GUN.safe,
};

/* ---------------- one target, locked by the back seat: the Sparrow and the Phoenix ---------------- `list` is all that the shot needs, as need() has it */
const once = list => s => left(s) ? '' : need(s, list), has = s => !!target(s) || downed(s) > 0;
export const BVR = {
  prep: { g:'1 · Set Up', t:'MSL PREP — <b>ON</b>', tgt:'mslPrep', view:'front', done:s=>s.sw.mslPrep==='on' },
  tid: { g:'1 · Set Up', t:'HSD mode — <b>TID</b>', tgt:'hsdMode', view:'front', done:s=>s.sw.hsdMode==='tid' },
  there: note => ({ g:'1 · Set Up', t:'On the HSD: <b>there he is</b>', note, look:['scHsd'], view:'front', first:wants('gens air tid'), wait:radarText, done:s=>s.bvr.contacts[0].tracked && s.bvr.seen > 8 || downed(s)>0 }),
  white: (note, look, list) => ({ g:'1 · Set Up', t:'Wait for the <b>white windows</b>', note, look, view:'hud', ...TRAY, first:wants(list), wait:warmText, done:s=>s.bvr.prepped }),
  /* `list` is the one the shot needs without the lock */
  lock: (note, list) => ({ g:'2 · Lock and Steer', t:'Ask Jester for an <b>STT lock</b> on the enemy ahead', note, key:'A, twice → LCTRL+2 → LCTRL+1 → LCTRL+2', look:['hudMain'], view:'hud', ...TRAY,
    first:wants(list), wait:radarText, tgt:'comms:jester', done:has }),
  adl: (note, list) => ({ g:'2 · Lock and Steer', t:'Bring him <b>within 20°</b> of the datum line', note, look:['hudMain'], view:'hud', ...TRAY,
    first:once(list), wait:s=>left(s) ? '' : radarText(s) || (offNose(s) > 12 ? 'Turning towards him.' : ''), done:s=>has(s) && offNose(s) <= 12 || left(s) }),
  tee: (note, list) => ({ g:'2 · Lock and Steer', t:'On the VDI: steer the <b>T into the dark circle</b>', note, look:['hudVdi'], view:'hud', ...TRAY,
    first:once(list + ' vdi'), wait:s=>left(s) || s.bvr.tuned ? '' : radarText(s) || 'Turning towards him.', done:s=>s.bvr.tuned > 1 || left(s) }),
  range: (note, list) => ({ g:'2 · Lock and Steer', t:'His mark <b>between the two</b>, and HOT TRIG', note, look:['hudVdi', 'hudAcm'], view:'hud', ...TRAY,
    first:once(list + ' vdi'), wait:s=>left(s) || inRange(s) ? '' : radarText(s) || `Closing: ${Math.ceil(target(s)?.rng || 0)} nm.`, done:s=>inRange(s) && s.bvr.tuned > 10 || left(s) }),
  /* A Phoenix on its way, on the HSD: `until` is what the step waits for. The lock has to stay until it is active */
  tti: (t, note, list, until) => ({ g:'3 · Shoot', t, note, look:['scHsd'], view:'front', ...TRAY,
    first:s=>{ const o = flying(s); return downed(s) ? '' : need(s, 'gens tid') || (o ? active(s, o) ? '' : need(s, 'air stt') : need(s, list) || (ready(s) ? '' : 'trigger')); },
    wait:s=>{ const o = flying(s); return downed(s) || until(s) ? '' : o ? `Time to impact: ${Math.max(1, Math.ceil(o.tof - o.t))} s.` + (s.rate > 1 || o.tof - o.t < 25 ? '' : ' Try 4×.') : need(s, list) ? '' : ready(s); }, done:until }),
};
