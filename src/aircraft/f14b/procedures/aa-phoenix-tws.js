/* F-14B · AIM-54 PHOENIX, six shooter — Chuck's guide Part 10 section 3.8, pages 420 to 423; track while scan, pages 284 to 294.
   From the back seat: TWS AUTO, nobody locked, six targets and a missile for each. */
import { active, bvrSetup, inbound, launchTarget, picture, wrongOne, downed, warming, warmText, onPage, unseen } from '../systems.js';
import { guarded } from './aa-common.js';

export const setup = sim => Object.assign(bvrSetup(sim, 'six', 'ph').sw, { mslOptions:'phact', modeStp:'brsit' });
export const meta = { id:'aa-phoenix-tws', crew:'rio', phase:'combat',
                      name:'AIM-54 Phoenix · six shooter', view:'rioL', scramble:[], keep:['wcsMode'],
                      brief:'Track while scan from the back seat: six targets, and a missile for each.',
                      ending:{ title:'Six Shooter', sub:'Six missiles, six targets, and nobody was locked.' } };

/* ---------------- what is still wrong ----------------
   Not in the words of a done(): the front seat's switches have no place among the levers back here */
const front = s => wrongOne(s, [['masterArm','on'], ['weaponSel','ph'], ['modeStp','norm'], ['mslPrep','on']]) ? 'comms:pilot' : '';
const xmt = s => s.sw.wcsMode === 'xmt' ? '' : 'wcsMode', tws = s => /^tws/.test(s.sw.radarMode) ? '' : 'rm_twsauto', scale = s => s.sw.tidRange === '100' ? '' : 'tidRange';
const auto = s => s.sw.radarMode === 'twsauto';
const air = s => s.fight.foes.filter((f, i) => f.gone === null && !inbound(s, i + 1)).length;           // up, and nothing on its way to him
/* the tactical page, and not the one for the alignment; and in TWS MAN nobody moves the scan but you */
const page = s => onPage(s) ? '' : 'navMode', scan = s => unseen(s) && s.sw.radarMode === 'twsman' && s.sw.azScan === '20' ? 'azScan' : '';
const see = s => xmt(s) || page(s) || tws(s) || scale(s) || scan(s);
const up = s => s.rio.wcsUp ? '' : `The radar is coming back up: ${Math.max(1, Math.ceil(30 - s.rio.wcsT))} s.`;
/* somebody taken out of the order, which the levers of another checklist can do, comes back in with the same button */
const none = s => !picture(s).some(c => c.prio) && s.rio.wcsUp && s.bvr.shown > 0;
const shot = s => front(s) || see(s) || '', wait = s => shot(s) ? '' : up(s) || warmText(s) || (unseen(s) ? 'They are outside the scan. TWS AUTO and the front seat bring them back into it.' : '') || (launchTarget(s) || !air(s) || none(s) ? '' : 'Number 1 is still out of range. He is closing.');
const back = s => { const c = none(s) && s.bvr.contacts.find((c, i) => s.fight.foes[i].gone === null && !inbound(s, c.id) && (c.noAttack || c.iff === 'friendly')); return !c ? null : s.bvr.hooked !== c.id ? 'scTid_rioC' : c.noAttack ? 'noAttack' : 'designate'; };
const button = s => !s.bvr || shot(s) || warming(s) ? 'scTid_rioC' : launchTarget(s) ? 'launchBtn' : back(s) || 'scTid_rioC';
const press = n => ({ first:s=>s.bvr.fired >= n || !air(s) ? '' : shot(s), wait:s=>s.bvr.fired >= n || !air(s) ? '' : wait(s), tgt:button, look:['scTid_rioC'], view:'rioC', done:s=>s.bvr.fired >= n || !air(s) });
const hooked = s => s.bvr.contacts.find(c => c.id === s.bvr.hooked);
const mine = s => s.fight.shots.filter(k => !k.at_me && !k.blind && k.t < k.tof);
/* the seconds of the one that is there first */
const next = s => { const o = mine(s).sort((a, b) => a.tof - a.t - b.tof + b.t)[0]; return o ? `First impact: ${Math.max(1, Math.ceil(o.tof - o.t))} s.` + (s.rate > 1 || o.tof - o.t < 25 ? '' : ' Try 4×.') : ''; };
const flash = s => downed(s) > 0 || mine(s).some(o => active(s, o) && o.tof - o.t < 12);
/* what the seconds are read from, and what guides the ones that are not active yet */
const watch = s => page(s) || (['50', '100'].includes(s.sw.tidRange) ? '' : 'tidRange') || (mine(s).some(o => !active(s, o)) ? xmt(s) || tws(s) : '') || again(s);
/* a missile lost on the way is shot again */
const again = s => air(s) ? shot(s) || (launchTarget(s) ? 'launchBtn' : '') : '';

export const steps = guarded([
{ g:'1 · Set Up', t:'Liquid Cooling — <b>AWG-9 / AIM-54</b> (forward)', note:'It cools the radar and the Phoenixes. Aft is for the radar alone.', tgt:'liquidCool', view:'rioL', done:s=>s.sw.liquidCool==='awg9aim54' },
{ g:'1 · Set Up', t:'Ask the front seat for <b>Master Arm ON, MSL PREP ON, PH and NORM</b>',
  note:'All four are the pilot’s switches. With them PH comes up bright on the TID. The missiles then take about 2 minutes to get ready, and you do the rest meanwhile.',
  look:['scTid_rioL'], tgt:'comms:pilot', done:s=>!front(s) },
{ g:'1 · Set Up', t:'MSL SPD GATE — <b>NOSE QTR</b>', note:'In DCS this is the one position that does anything.', tgt:'mslGate', view:'rioC', done:s=>s.sw.mslGate==='noseqtr' },
{ g:'1 · Set Up', t:'MSL OPTIONS — <b>NORM</b>', note:'NORM: your radar guides the missile, and it goes active after a while. PH ACT: it is active as soon as it leaves.', tgt:'mslOptions', view:'rioC', done:s=>s.sw.mslOptions==='norm' },

{ g:'2 · The Picture', t:'WCS mode — <b>TWS AUTO</b>', note:'Track while scan. It keeps a file on everybody it sees, and it is the one mode that guides Phoenixes to more than one target. After 8 seconds it moves the scan by itself.',
  look:['scTid_rioL'], tgt:'rm_twsauto', view:'rioL', first:xmt, wait:up, done:s=>auto(s) },
{ g:'2 · The Picture', t:'On the TID: <b>six targets, in order</b>',
  note:'Right of each is his place in the order, 1 goes first. Left is his height in tens of thousands of feet: 0 is under 5,000, 1 is 5,000 to 14,999. The V is your scan, a dash is 20 miles.',
  look:['scTid_rioC'], view:'rioC', first:see, wait:up, done:s=>s.bvr.shown > 14 },
{ g:'2 · The Picture', t:'<b>Hook</b> one that is not number 1: click him', note:'In DCS you put the TID cursor on him with the hand control, and pull the second trigger. He goes bright, and his range and bearing stand at the top. That is no lock.',
  look:['scTid_rioC'], tgt:'scTid_rioC', view:'rioC', first:see, wait:up, done:s=>s.bvr.fired>0 || !!s.bvr.bump || !!hooked(s) && hooked(s).prio !== 1 },
{ g:'2 · The Picture', t:'<b>NEXT LAUNCH</b> — press', note:'It puts the one you have hooked at the head of the order. Look at the figures: he is 1 then, and those who were in front of him move down.',
  look:['scTid_rioC'], view:'rioC', first:see, wait:s=>up(s) || (s.bvr.bump && s.bvr.bumped < 6 && !s.bvr.fired ? 'He is number 1 now.' : ''), tgt:s=>!s.bvr || s.bvr.bump ? null : hooked(s) ? 'nextLaunch' : 'scTid_rioC', done:s=>!!s.bvr.bump || s.bvr.fired>0 },

{ g:'3 · Six Shooter', t:'A/A LAUNCH — hold it <b>3 to 4 seconds</b>', note:'It lights when the shot is there. You lock nobody: the missile goes to number 1. PH 6 on the TID says how many are ready.', ...press(1) },
{ g:'3 · Six Shooter', t:'Again, for the <b>next in order</b>', note:'Where the 1 was are seconds now: the TTI, time to impact. Everybody else has moved up by one, so the same button shoots at the next.', ...press(2) },
{ g:'3 · Six Shooter', t:'And again, until it says <b>PH 0</b>', note:'Four more, 3 to 4 seconds each. That is the six shooter: six targets under fire almost at the same time.', ...press(6) },
{ g:'4 · Guide Them In', t:'<b>Stay in TWS</b> until a TTI flashes', note:'Until then your radar guides them all. A figure that flashes says that this missile is active and looks for itself: pitbull.',
  look:['scTid_rioC'], view:'rioC', first:watch, wait:s=>flash(s) ? '' : next(s) || wait(s), tgt:s=>s.bvr && air(s) ? button(s) : 'scTid_rioC',
  done:flash },
{ g:'4 · Guide Them In', t:'All six <b>off the TID</b>', note:'Each of them goes when his missile gets there.', look:['scTid_rioC'], view:'rioC',
  first:watch, wait:s=>next(s) || (air(s) ? wait(s) : ''), tgt:s=>s.bvr && air(s) ? button(s) : 'scTid_rioC', done:s=>s.fight.foes.every(f => f.gone !== null && f.gone > 1.5) },
{ g:'4 · Guide Them In', t:'Ask the front seat for <b>Master Arm OFF</b>', note:'The fight is over. Make it safe before anything else.', tgt:'comms:pilot', view:'rioC', done:s=>s.sw.masterArm==='off' },
]);
