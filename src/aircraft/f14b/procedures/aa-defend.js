/* F-14B · DEFENCE against a radar missile — Chuck's guide Part 11, pages 427 to 437: the warning receiver, chaff, and the button on the pilot's stick.
   The guide gives no turn for it. What it has is that a doppler radar loses whoever flies across it (268, 281), said of the AWG-9. */
import { abeam, bvrSetup, missileAt, threats } from '../systems.js';
import { KEEP, guarded, wants } from './aa-common.js';

/* the switches as the guide's own start-up leaves them: the scope on, the ALE-39 at MAN, and FLARE MODE at PILOT (174) */
export const setup = sim => { const S = bvrSetup(sim, 'defend', 'none', false); Object.assign(S.sw, { masterMode:'aa', radarMode:'rws', flareMode:'pilot' }); };
export const meta = { id:'aa-defend', crew:'pilot', phase:'combat', fight:'defend',
                      name:'Defend · beat a radar missile', view:'hud', scramble:[], keep:KEEP,
                      brief:'The warning scope, chaff from the stick, and a turn across him.',
                      ending:{ title:'Missile Defeated', sub:'He shot first, and it did him no good.' } };

const D = s => s.bvr.D, lock = s => threats(s).some(t => t.lock), UP = 'gens flaps chaff', TRAY = { ctx:['dlcBtn'] }, look = ['hudRwr', 'hudAi'];
const calm = 'He is searching.', locked = 'He has you locked.';
export const steps = guarded([
{ g:'1 · Set Up', t:'On the scope: <b>29</b>, near the middle', note:'You are the middle, and ahead is up. 29 is a MiG-29, or one of the Su-27 family. The inner band is for radars that only search. How far out he stands is how dangerous he is, not how far away. The N in the smallest ring is nobody: it says that the scope is at NORM.',
  look:['hudRwr'], view:'hud', first:wants('gens'), wait:s=>s.t < 9 ? 'Take a look at it.' : '', done:s=>threats(s).length > 0 },
{ g:'1 · Set Up', t:'Ask Jester for FLARE MODE <b>NORM</b>', note:'The DLC Engage button on your stick lets chaff or flares go, as long as the flaps are up. FLARE MODE, in the back seat, says which: PILOT is flares, NORM is chaff. A radar missile wants chaff. So under FLARE MODE choose NORM.',
  key:'A, twice → LCTRL+6 → LCTRL+2', view:'hud', ...TRAY, first:wants('gens flaps'), tgt:'comms:jester', done:s=>s.sw.flareMode!=='pilot' },
{ g:'2 · Read the Scope', t:'29 <b>in the middle band</b>, blinking: he has locked you', note:'The red AI lamp right of the HUD is lit too: airborne interceptor, a fighter’s radar. The tone gets faster with the danger.',
  look, view:'hud', ...TRAY, first:wants(UP), wait:s=>lock(s) || D(s).beaten ? '' : calm, done:s=>lock(s) || D(s).beaten },
{ g:'2 · Read the Scope', t:'<b>M in the outer band</b>: a missile', note:'The outer band is for missiles in flight, and M is one with a radar of its own. A missile that sees heat gives no such warning.',
  look, view:'hud', ...TRAY, first:wants(UP), wait:s=>missileAt(s) || D(s).beaten ? '' : lock(s) ? locked : calm, done:s=>missileAt(s) || D(s).beaten },
{ g:'3 · Beat It', t:'DLC Engage button — press: <b>chaff</b>', note:'Bundles of metal foil. His radar sees them as well as you, and that makes it hard to hold on to you.',
  look, view:'hud', ...TRAY, first:wants(UP), tgt:'dlcBtn', done:s=>s.bvr.cm.out > 0 && missileAt(s) || D(s).beaten },
{ g:'3 · Beat It', t:'Turn left, until <b>29 is at 3 o’clock</b>', note:'You fly across him now, neither closer nor away. That is where a doppler radar loses you, as yours loses others. The trainer flies the turn.',
  look, view:'hud', ...TRAY, first:wants(UP), wait:s=>D(s).beaten || abeam(s) ? '' : lock(s) ? 'Turning.' : calm, done:s=>abeam(s) || D(s).beaten },
{ g:'3 · Beat It', t:'DLC Engage button — press again, until the <b>M is gone</b>', note:'Keep him at 3 o’clock and keep the chaff coming. If this one gets you, he shoots again, and so do you.',
  look, view:'hud', ...TRAY, first:wants(UP), wait:s=>D(s).beaten || missileAt(s) ? '' : locked, tgt:'dlcBtn', done:s=>D(s).beaten },
{ g:'4 · Back into the Fight', t:'Turn back in: <b>29 at 12 o’clock</b>', note:'He is back in the inner band, the AI lamp is out, and he has a missile less. Short of fuel or weapons? Then go on turning, and leave.',
  look, view:'hud', ...TRAY, first:wants('gens'), wait:s=>D(s).back ? '' : 'Turning.', done:s=>D(s).back > 2 },
{ g:'4 · Back into the Fight', t:'Ask Jester for FLARE MODE <b>PILOT</b>', note:'Flares are for missiles that see heat. Close in those come without a warning, so have flares under your thumb there. Under FLARE MODE choose PILOT.',
  key:'A, twice → LCTRL+6 → LCTRL+2', view:'hud', ...TRAY, first:wants('gens'), tgt:'comms:jester', done:s=>s.sw.flareMode==='pilot' },
]);
