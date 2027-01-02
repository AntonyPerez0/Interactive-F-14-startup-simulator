/* F-14B · MK-82, the armament panel by hand, from the back seat: the guide's pages 358 and 362, with 94, 95 and 373. */
import { groundSetup } from '../systems.js';
import { GROUP, steps as held, first, still } from './ag-common.js';
import { owes, good, burns } from '../strike.js';

export const meta = {
  id: 'mk82-rio',
  phase: 'combat',
  group: GROUP,
  crew: 'rio',
  name: 'MK-82 · the armament panel (RIO)',
  brief: 'You set the panel by hand and the pilot flies. This is the CCIP setting. Only the settings differ for the other loads: the kneeboard has them.',
  view: 'rioC',
  fight: 'ground',
  ending: { title: 'Good hit', sub: 'Your panel, their bombs: the trucks burn.' },
};

export const setup = sim => groundSetup(sim, 'mk82-rio');

const set = (t, note, id, value, upTo, view = 'rioC', done) => ({ g:'2 · Armament panel', t, note, tgt:id, view, first:first(upTo), done:done || (s => s.sw[id] === value) });

export const steps = held([
  { g:'1 · Loadout', t:'Kneeboard — <b>INITIAL LOADOUT</b>', note:'It says what hangs where: MK-82 on 1B, 3, 4, 5, 6 and 8B. You will use 3 and 6, with four each.', key:'RSHIFT + K', tgt:'kb:loadout', view:'rioC', done:s=>s.kb.open&&s.kb.page===5 },
  { g:'1 · Loadout', t:'Close the kneeboard', note:'', tgt:'kb:close', view:'rioC', done:s=>!s.kb.open },
  set('WPN TYPE wheel — <b>MK 82 L</b>', 'L is low drag, H high drag. The line in the window is the one selected.', 'wpnType', 'mk82l', 'wpn', 'rioC', s => s.sw.wpnType === 'mk82l'),
  set('ATTK MODE — <b>CMPTR PLT</b>', 'Computer Pilot: the pilot gets the impact point on the HUD. For Computer Target it is CMPTR TGT.', 'attkMode', 'plt', 'attk', 'rioC', s => s.sw.attkMode === 'plt'),
  set('DLVY MODE, left switch — <b>STP</b>', 'Step: one release for a press. RPL releases several.', 'dlvyStp', 'stp', 'stp', 'rioC', s => s.sw.dlvyStp === 'stp'),
  set('DLVY MODE, right switch — <b>PRS</b>', 'Pairs. SGL is a single bomb.', 'dlvySgl', 'prs', 'pairs', 'rioC', s => s.sw.dlvySgl === 'prs'),
  set('MECH FUZE — <b>NOSE</b>', 'At SAFE the bombs do not go off.', 'mechFuze', 'nose', 'fuze', 'rioC', s => s.sw.mechFuze === 'nose'),
  set('ELEC FUZE — <b>INST</b>', 'Instantaneous.', 'elecFuze', 'inst', 'elec', 'rioC', s => s.sw.elecFuze === 'inst'),
  set('INTERVAL wheels — <b>01</b>', '010 MSEC: a 0 is printed after the two figures.', 'dlvyInt', '01', 'int', 'rioC', s => s.sw.dlvyInt === '01'),
  set('QTY wheels — <b>01</b>', '', 'dlvyQty', '01', 'qty', 'rioC', s => s.sw.dlvyQty === '01'),
  set('STA SEL 3 — <b>SEL</b> (up)', 'The pilot’s window 3 turns checkered when he has armed.', 'sta3', 'sel', 'sta3', 'rioC', s => s.sw.sta3 === 'sel'),
  set('STA SEL 6 — <b>SEL</b> (up)', 'Stations 3 and 6 only, and the others at SAFE.', 'sta6', 'sel', 'sta6', 'rioC', s => s.sw.sta6 === 'sel'),
  set('TID MODE — <b>TV</b>', 'The camera of the TCS comes up on the TID. It wants IR/TV POWER on, which it is.', 'tidMode', 'tv', 'tid', 'rioC', s => s.sw.tidMode === 'tv'),
  set('TCS FOV — <b>WIDE</b>', 'On the left console. NAR looks closer.', 'tcsFov', 'wide', 'fov', 'rioL', s => s.sw.tcsFov === 'wide'),
  { g:'3 · Attack', t:'Tell the pilot: <b>weapons set, cleared in</b>', note:'They arm, go to A/G, sweep the wings to 55° and dive.', tgt:'comms:pilot', view:'rioC', first:first('cleared'), done:s=>s.g.cleared },
  { g:'3 · Attack', t:'Call the heights from your <b>altimeter</b>', note:'Read them off as you come down the dive.', view:'rioC', look:['inAlt_rioC'], first:s=>good(s) ? '' : owes(s), done:s=>good(s) || s.air.alt < 8000, wait:s=>good(s) || s.air.alt < 8000 ? '' : 'The pilot rolls in.', way:still },
  { g:'3 · Attack', t:'<b>Bombs away</b>: see the impact', note:'On the TID, and in the small picture from outside.', view:'rioC', look:['scTid_rioC', 'rioHit'], first:s=>good(s) ? '' : owes(s), done:s=>burns(s), wait:s=>burns(s) ? '' : good(s) ? 'The bombs are falling.' : 'The pilot is flying the attack.', way:still },
]);
