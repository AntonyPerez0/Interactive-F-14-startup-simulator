/* ============================================================
   A-10C II WARTHOG · THE JTAC, HIS MESSAGE AND THE WAYPOINT IT BECOMES
   The UHF radio and the talk with Axeman 1-1, the message he sends (NEW TASKING, the page MSG), and the page WAYPT of the CDU on which his grid is typed in. From Chuck's A-10C guide, pages 289-293. The rows of the radio menu are in `menus` of
   tools/jets/a10c2.json, each only there while it is its turn. You circle over the sea meanwhile, and nothing is fired. The keys themselves are in desk.js, the steerpoints in points.js; the painter of the page is PAGES.msg in instruments/glass.js.

   S.jtac   null, or
     at     how many of the calls have been made
     sent   his message has come; open: somebody has had the page MSG up since; ack: and has pressed ACK
     page   of the CDU: 'steer' the steerpoint, as before the WP key; 'menu' WP MENU; 'waypt' the page of waypoint `wp`; utm: with a grid instead of degrees and minutes
     from   where INIT POSIT is, [n, e, u]
   S.comm, S.cduPad   desk.js
   ============================================================ */
import { foesFrom, groundAt, groundTick } from '../kit/ground.js';
import { fly, need } from './combat.js';
import { RUNS } from './plans.js';
import { podFrame, podStart } from './pod.js';
import { onCdu } from './points.js';
import { cduOn, mfcdPage, noAc, quality, radio, screen } from './systems.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
const FEET = .3048, ORDER = ['jtacIn', 'jtacNine', 'jtacRemarks', 'jtacRead'], WAIT = 25;
/* The grid of his target, and where that is: the middle of the world. The guide's grid is to the hundred metres */
const GRID = 'DQ083998', EAST = 8300, NORTH = 99800, NAME = 'JTAC1', NEW = 4;

export function jtacStart(S) {
  const Q = RUNS[S.air.scene], [n, e] = Q.start; Object.assign(S.strike.me, { n, e }); foesFrom(S, ...Q.foes); podStart(S);
  S.jtac = { at: 0, sent: false, open: false, ack: false, page: 'steer', wp: 0, utm: false, from: [n, e, S.air.alt] };
}
/* round and round, over the water */
export function jtacTick(sim, dt, real) {
  const S = sim.S, J = S.jtac; fly(S, dt, -WAIT); groundTick(S, dt, real); podFrame(S, dt, real); if (J.sent && mfcdPage(S, 'R') === 'msg') J.open = true;
  if (cduOn(S) && S.tm.cdu.ok && S.cduPage === 'align') S.cduPage = 'waypt';                 // it was off, and on again
}

/* ---------------- the talk ---------------- */
export const freqOf = S => !S.jtac || S.sw.uhfSel === 'mnl' ? null : S.sw.uhfSel === 'grd' ? '243.000' : '251.000';      // with the knob at PRESET the set is on its channel, whatever the frequency knobs say
export const heard = (S, act) => !!S.jtac && S.jtac.at > ORDER.indexOf(act);
export const wants = (S, act) => !!S.jtac && ORDER[S.jtac.at] === act;
const set_ = S => !radio(S, 'uhfFunc') && noAc(S) || (!radio(S, 'uhfFunc') || S.sw.uhfFunc === 'adf' ? 'uhfFunc' : S.sw.uhfSel !== 'mnl' ? 'uhfSel' : S.sw.uhf10 !== '4' ? 'uhf10' : S.sw.uhf1 !== '5' ? 'uhf1' : '');
/* what is in the way of this call; '' when it has been made */
export const talkFirst = (S, act) => act && heard(S, act) ? '' : set_(S) || (S.comm !== 'uhf' ? 'micSw' : act ? 'comms:ground' : '');
export const talkWay = S => ({ uhfFunc: 'MAIN', uhfSel: 'MNL', uhf10: '4', uhf1: '5', micSw: 'DOWN' })[talkFirst(S, 'jtacRead')] || '';
/* the page the menu opens on: his, as long as you are talking to him */
export const menuPage = S => S.jtac && S.comm && S.jtac.at > 0 && S.jtac.at < ORDER.length ? 'jtac' : '';
const metres = S => { const { n, e } = S.strike.me; return [EAST + e * FEET, NORTH + n * FEET].map(v => String(Math.round(v)).padStart(5, '0')); };
const SAYS = {
  jtacIn: S => [`You: Axeman 1-1, this is Enfield 1-1, 1 x A-10, DQ${metres(S).map(v => v.slice(0, 2)).join('')} at 6000. I have: GBU-38, GBU-31, 1150 x gun. Time on station is 0 + 15. Available for tasking. What do you have for us?`, 'Axeman 1-1: Enfield 1-1, this is Axeman 1-1, type 3 in effect. Advise when ready for 9-line.'],
  jtacNine: () => ['Axeman 1-1: Line is as follows. 1, 2, 3 N/A. Elevation: 23 feet MSL. Target: truck. Coordinates: DQ083998.', 'Axeman 1-1: No mark. Friendlies: southeast 800. Egress west. Advise when ready for remarks and further talk-on.'],
  jtacRemarks: () => ['Axeman 1-1: Use GBU-38.'],
  jtacRead: () => ['You: 23, DQ083998.', 'Axeman 1-1: Readback correct. Enfield 1-1, standby data. Enfield 1-1, CLEARED TO ENGAGE.'],
};
const WHY = { uhfFunc: 'Nothing is heard: the UHF radio is not at MAIN.', uhfSel: 'He does not hear you: the UHF radio is on its preset channel. Its right knob to MNL.', uhf10: 'He does not hear you: he is on 245.000.', uhf1: 'He does not hear you: he is on 245.000.', micSw: 'He does not hear you: mic switch DOWN first, for the UHF radio.' };
const call = act => sim => {
  const S = sim.S, J = S.jtac; if (!J) return no(sim, 'Nobody answers: there is no JTAC in this checklist.'); if (heard(S, act)) return no(sim, 'You have told him that already.');
  const id = talkFirst(S, act); if (WHY[id]) return no(sim, WHY[id]); if (!wants(S, act)) return no(sim, 'Not yet: something else comes before that. The menu has it.');
  J.at++; for (const line of SAYS[act](S)) sim.emit(line, 'radio'); if (act === 'jtacRead') J.sent = true; return true;
};
export function calls() { return Object.fromEntries(['jtacIn', 'jtacNine', 'jtacRemarks', 'jtacRead'].map(act => [act, sim => call(act)(sim)])); }

/* ---------------- his message ---------------- on the right MFCD, whichever page is up */
export const ackLive = S => !!S.jtac && S.jtac.sent && !S.jtac.ack;
export function msgHere(S) { S.jtac.ack = true; }
/* box: NEW TASKING, over the page; small: NEW MSG in the corner, and ACK for DCLT */
export const msgMarks = S => !S.jtac ? null : { box: S.jtac.sent && !S.jtac.open && !S.jtac.ack && S.rPage !== 'msg' ? 1 : 0, small: ackLive(S) ? 1 : 0 };
export const msgLines = S => S.jtac && S.jtac.sent ? ['1: IP:', '2: HDG:', '3: DIST:', '4: ELEV:24', '5: DESC:TRUCKS', '6: N27 07.058 E056 04.495', '7: MARK:NOEE', '8: FRND:SE 789M', '9: EGRS:270'] : null;
export const msgSays = S => S.jtac.sent ? `the nine lines, target at N27 07.058 E056 04.495${ackLive(S) ? ', NEW MSG' : ''}` : 'no message';
export const msgAt = (S, k) => !!S.jtac && S.jtac.sent && (k === 'ack' ? S.jtac.ack : S.jtac.ack || S.rPage === 'msg');
export const msgFirst = (S, k) => msgAt(S, k) ? '' : talkFirst(S, 'jtacRead') || screen(S, 'R') || (k === 'ack' && (S.rPage === 'msg' || S.jtac.open) ? 'rOsb11' : 'rOsb12');
/* to be read: it has to be up there, whatever has been pressed */
export const msgUp = S => talkFirst(S, 'jtacRead') || screen(S, 'R') || (S.rPage === 'msg' ? '' : 'rOsb12');

/* ---------------- the CDU ---------------- */
const point = S => S.pts.list.find(p => p.n === NEW) || null, line = (...p) => p.reduce((s, [col, w]) => s.padEnd(col).slice(0, col) + w, '').padEnd(24).slice(0, 24);
const gridOf = p => 'DQ ' + [EAST + p.at[1] * FEET, NORTH + p.at[0] * FEET].map(v => String(Math.round(v)).padStart(5, '0')).join(' ');
export function waypointLines(S) {
  const J = S.jtac, sel = String(S.pts.sel.mission), pad = line([0, '[' + S.cduPad + '|'], [15, ']'], ...(J.page === 'menu' ? [] : [[18, 'P1/2']]));
  if (J.page === 'menu') return [line([1, 'WP MENU'], [14, sel], [19, quality(S)]), '', line([0, '\u2192STEERPOINT'], [15, 'WAYPOINT<']), '', line([0, '\u2192ANCHOR PT'], [16, 'FROM PT<']), '', '', '', line([19, 'WG84#']), pad];
  const w = J.wp ? S.pts.list.find(p => p.n === J.wp) : { n: 0, name: 'INIT POSIT', at: J.from }, c = onCdu(S, { n: w.at[0], e: w.at[1] }), next = '?' + (S.pts.list.length + 1) + '@';
  return [line([1, 'WAYPT'], [14, sel], [19, quality(S)]), '', line([0, '\u00b1' + w.n], [23 - w.name.length, w.name + '#']), line([20, 'UNK']), line([0, '#EL:' + Math.round(w.el ?? w.at[2])], [10, '********'], [19, 'DTOT#']), line([1, w.cr ? 'CR' : 'NO CR']),
    line([0, '#' + (J.utm ? '40R WG84' : c.lat)], [21, next]), line([12, 'WND'], [16, '180/'], [20, '000']), line([0, '#' + (J.utm ? gridOf(w) : c.lon)], [20, J.utm ? 'UTM~' : 'L/L~']), pad];
}
export const waypointSays = S => S.jtac.page === 'menu' ? 'WP MENU' : `WAYPT ${S.jtac.wp} ${S.jtac.wp ? S.pts.list.find(p => p.n === S.jtac.wp).name : 'INIT POSIT'}, ${S.jtac.utm ? 'UTM' : 'L/L'}${S.cduPad ? ', typed ' + S.cduPad : ''}`;
/* what the keys do, on the page that is up. In desk.js they are dead while the PAGE knob is not at OTHER */
export function cduHands() {
  const on = f => sim => { const S = sim.S, J = S.jtac; if (J.page !== 'waypt') return no(sim, J.page === 'steer' ? 'The WP key first: it opens the menu of the waypoints.' : 'Not needed in here.'); f(S, J, sim); };
  const mine = (sim, J, what) => J.wp === NEW || no(sim, `${what} the waypoint you make, and this is ${J.wp ? 'number ' + J.wp : 'INIT POSIT'}. The key beside the figure with the question mark first.`);
  return {
    cduWp: sim => { sim.S.jtac.page = 'menu'; },
    lskL1: sim => { const S = sim.S, J = S.jtac; if (J.page === 'menu') { J.page = 'waypt'; return; } on((s, j) => { const n = +s.cduPad; if (s.cduPad && (n === 0 || s.pts.list.some(p => p.n === n))) { j.wp = n; s.cduPad = ''; } else no(sim, 'It goes to another waypoint: type its number first.'); })(sim); },
    lskL2: on((S, J, sim) => no(sim, 'The elevation comes by itself, with the coordinates.')),
    lskL3: on((S, J, sim) => no(sim, J.utm ? 'That is the zone, 40R. The grid belongs into the line below, the one with DQ.' : 'That is a latitude. His grid goes in only when it says UTM at the lower right.')),
    lskL4: on((S, J, sim) => {
      if (!J.utm) return no(sim, 'That is a longitude. His grid goes in only when it says UTM: the key beside L/L first.'); if (!mine(sim, J, 'His grid is for')) return; const m = /^DQ(\d{3})(\d{3})$/.exec(S.cduPad); if (!m) return no(sim, S.cduPad ? `${S.cduPad} does not go in: two letters and six figures. CLR wipes it.` : 'Nothing goes in: type the grid first, then press this key.');
      const w = point(S), n = (m[2] * 100 - NORTH) / FEET, e = (m[1] * 100 - EAST) / FEET, u = groundAt(S, n, e); Object.assign(w, { at: [n, e, u], el: u, cr: true }); S.cduPad = '';
    }),
    lskR1: on((S, J, sim) => { if (!mine(sim, J, 'The name is for')) return; if (!/^[A-Z]/.test(S.cduPad)) return no(sim, S.cduPad ? `${S.cduPad} does not go in: a name begins with a letter. CLR wipes it.` : 'Nothing goes in: type the name first, then press this key.'); point(S).name = S.cduPad; S.cduPad = ''; }),
    lskR2: on((S, J, sim) => no(sim, 'Not needed in here.')),
    lskR3: on((S, J, sim) => { if (!point(S)) S.pts.list.push({ n: NEW, name: 'MSN004', at: [S.strike.me.n, S.strike.me.e, S.air.alt], el: Math.round(S.air.alt), cr: false }); else if (J.wp === NEW) no(sim, 'That would make a fifth waypoint. Yours is number 4, and it is up.'); J.wp = NEW; }),
    lskR4: on((S, J) => { J.utm = !J.utm; }),
  };
}

/* ---------------- the way there ---------------- for the steps, by name: is it that far, or further, and what has to be pressed for it */
const STEP = { wp: 0, steer: 1, add: 2, utm: 3, gridPad: 4, grid: 5, namePad: 6, name: 7 };
const types = (S, v, id, n) => S.cduPad === v ? [id, n + 1] : [v.startsWith(S.cduPad) ? 'cdu' + v[S.cduPad.length] : 'cduClr', n];
const there = w => !!w && w.cr && Math.hypot(w.at[0], w.at[1]) < 5;
function path(S) {
  const J = S.jtac, w = point(S); if (!J || there(w) && w.name === NAME) return null;
  if (J.page === 'steer') return ['cduWp', STEP.wp]; if (J.page === 'menu') return ['lskL1', STEP.steer]; if (!w || J.wp !== NEW) return ['lskR3', STEP.add];
  if (!there(w)) return !J.utm ? ['lskR4', STEP.utm] : types(S, GRID, 'lskL4', STEP.gridPad); return types(S, NAME, 'lskR1', STEP.namePad);
}
const knobs = S => noAc(S) || (S.sw.cduPwr !== 'on' ? 'cduPwr' : S.sw.aapPage !== 'other' ? 'aapPage' : '');
export const cduAt = (S, k) => { const p = path(S); return !p || p[1] > STEP[k]; };
export const cduFirst = (S, k) => { const p = path(S); return !p || k && p[1] > STEP[k] ? '' : knobs(S) || (S.tm.cdu.ok ? p[0] : ''); };
export const cduWait = S => path(S) && !knobs(S) && cduOn(S) && !S.tm.cdu.ok ? 'The CDU is starting up.' : '';
export const cduWay = S => ({ cduPwr: 'ON', aapPage: 'OTHER' })[knobs(S)] || '';
/* the last look: the map, with the new point on it */
export const mapFirst = S => cduFirst(S) || need(S, 'left') || (S.lPage === 'tad' ? '' : 'lOsb15');
