/* Shared helper for the F/A-18C procedure files.

   Stamps each step with the view its target lives on, so "show me" switches to
   the right tab instead of hunting on whichever one is open. A target can be a
   switch or an instrument to read. The test suite checks this agreement for the
   F-14B; doing it here keeps the two aircraft honest in the same way. */
import { controls } from '../controls.js';
import { gauges } from '../gauges.js';
import { setRunning } from '../systems.js';
import { toPage } from '../pushbuttons.js';
import { azOf } from '../../kit/fight.js';
import { need, over, gone, inbound, active, locked, target, shoot, seen, under, covers, zone, steering, spooling } from '../combat.js';

const VIEW = Object.fromEntries([...gauges, ...controls.filter(c => !c.tray)].map(c => [c.id, c.view]));

/* On from the start and needed all the way: what the displays run on, and the displays. */
export const LIT = ['battSw', 'lGen', 'rGen', 'ddiLBright', 'ddiRBright', 'ampcdBright'];

/* What a step waits for, in words, or nothing once the jet is there. */
export const slowTo = kt => s => s.air.ias > kt ? `Slowing: ${Math.round(s.air.ias)} kt. Wait for ${kt}.` : '';

export const stamp = steps => steps.map(s => ({
  ...s,
  view: s.view ?? (typeof s.tgt === 'string' ? VIEW[s.tgt] : undefined),
}));

/* ---------------- the air-to-air drills ----------------
   In the air at 15,000 ft with everything running, looking out through the HUD. `scene` is who is out
   there (combat.js), `sw` what is not yet as the drill wants it. */
export const aloft = (scene, sw = {}, air = {}) => sim => setRunning(sim, {
  gearHandle:'up', wingFold:'spreadlocked', parkBrake:'released', throttleL:'mil', throttleR:'mil', selectJett:'safe', volWpn:'up', antiSkid:'on', masterArm:'safe', irCool:'norm', radarKnob:'opr', ...sw,
}, { ias:400, alt:15000, hdg:90, scene, ...air });

/* What has to come first: the pushbutton that brings this page back on that display, or nothing while it is up. */
export const showing = (S, d, page) => { const at = toPage(S, d, page, 'hud'); return at === (d === 'l' ? 'hudDdiL' : 'hudDdiR') ? '' : at; };

/* A step is done, or waits, only while everything is as it needs it. With a switch wrong it is that switch's turn, and nothing to wait for.
   What it asks about is still read from its own done() (core/checklist.js). `way` is for the antenna, which goes a degree at a time. */
export const patient = st => {
  if (!st.first) return st;
  const done = s => !st.first(s) && !!st.done(s); done.toString = () => String(st.done);
  return { ...st, done, wait:s=>st.first(s) ? '' : spooling(s) || (st.wait ? st.wait(s) : ''), way: st.way || (s=>st.first(s)==='antElev' ? tilt(s) : '') };
};
/* which way the antenna has to go for the first one it misses */
const tilt = s => { for (const [i, f] of s.fight.foes.entries()) { const [lo, hi] = covers(s, f.rng); if (!over(s, i) && f.alt > hi) return 'UP'; if (!over(s, i) && f.alt < lo) return 'DOWN'; } return ''; };

/* How every one of them ends. */
export const downs = (g, note, first) => ({ g, t:'He burns', note, tgt:'hudSym', look:['hudSym'],
  done:s=>s.fight.foes[0].gone>2, wait:s=>s.fight.foes[0].gone===null ? 'On its way.' : '', first });
export const safe = g => ({ g, t:'MASTER ARM — <b>SAFE</b>', note:'The fight is over. Make it safe before anything else.', tgt:'hudArm', done:s=>s.sw.hudArm==='safe' });
export const toNav = g => ({ g, t:'A/A — <b>PRESS</b> again', note:'The light goes out, and with neither A/A nor A/G lit you are back in NAV.', tgt:'hudAA', done:s=>s.sw.hudAA==='off' });
export const radarBack = g => ({ g, t:'RADAR knob — <b>OPR</b>', note:'So that the radar works when you want it next.', tgt:'radarKnob', done:s=>s.sw.radarKnob==='opr' });

/* ---------------- finding him with the radar ----------------
   What has to come first, from wherever the radar and its page are now; '' when there is only to wait. */
const page = S => showing(S, 'r', 'radar');
/* the page, the scale, the width and the height of the search, so that this one of them can be painted */
export function toSee(S, i = 0) {
  const R = S.r, f = S.fight.foes[i], [lo, hi] = covers(S, f.rng);
  if (page(S) || R.acm) return page(S) || 'undesig';
  /* track while scan looks no wider than its bars allow: then it is the bars first */
  return f.rng > R.rng ? 'hpbR11' : Math.abs(azOf(S, f)) > R.az / 2 - 1 ? R.mode === 'tws' && R.bar > 2 ? 'hpbR6' : 'hpbR19' : f.alt < lo || f.alt > hi ? 'antElev' : '';
}
/* all the way to a lock from RWS */
export function toLock(S) {
  if (locked(S)) return '';
  if (page(S) || S.r.acm) return page(S) || 'undesig';
  return S.r.mode !== 'rws' ? 'hpbR5' : !S.r.mine ? 'sensorSel' : toSee(S) || (under(S) >= 0 ? 'tdcPress' : seen(S).length ? 'tdc' : '');
}
/* For a shot: the switches, the lock, and once it is on its way or he is down nothing at all.
   `again` for the time after it, when the first one may have gone astray: then a second is wanted. */
export const till = (k, lock = toLock) => S => over(S) ? '' : need(S, `opr aa arm ${k}`) || lock(S);
export const again = k => S => gone(S) ? '' : inbound(S, 0) ? (active(S) && k === 'C' ? '' : need(S, 'opr aa') || toLock(S)) : till(k)(S) || (shoot(S) ? 'trigger' : '');
/* how far off he still is, while it is too far; and near enough, but not in front yet */
export const closing = (S, nm = 99) => {
  const f = target(S), z = zone(S), s = steering(S); if (!f || shoot(S) && f.rng <= nm) return '';
  return z && s && !s.in && f.rng <= Math.min(nm, z.max) ? 'Turning towards him.' : `Closing: ${f.rng.toFixed(1)} nm.`;
};

/* ---------------- steps that two of them have ---------------- */
export const RADAR = { t:'RADAR knob — <b>OPR</b>', note:'On the right console: operate. Without it the page on the right stays empty.', tgt:'radarKnob', done:s=>s.sw.radarKnob==='opr' };
export const ARM = { t:'MASTER ARM — <b>ARM</b>', note:'Up. SAFE on the STORES page turns to ARM. Without it everything looks right and nothing leaves the jet.', tgt:'hudArm', done:s=>s.sw.hudArm==='arm' };
export const RIGHT = { t:'Sensor Control Switch — <b>RIGHT</b>, once', note:'It gives the TDC to the radar page: a small diamond with a dot comes up at its top right. Once is enough. With the diamond there, RIGHT again is AACQ, which locks the nearest by itself.',
  tgt:'sensorSel', look:['hudDdiR'], done:s=>s.r.mine || s.r.stt };
