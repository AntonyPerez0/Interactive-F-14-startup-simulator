/* ============================================================
   AV-8B N/A HARRIER II · THE JTAC ON THE RADIO
   The COMMS switch, and the man on the ground who is called with it. The order of the calls and their keys are from Chuck's AV-8B guide, pages 313 and 345: COMMS switch FORWARD, F9, and then F1 for each
   thing there is to say next. The rows are in `menus` of tools/jets/av8b.json; each is only there while it is its turn (`when`), so all of them can be F1, as in DCS.

   A drill has him with `jtac` in RUNS (plans.js):
     freq     what the UFC shows for COMM 1 with its channel knob at M. He only hears you there
     says     what is heard after each call, by its name below: a line, or a list of them. A call that is not named there is not made in this drill: jtacLaser only with one who has a laser, jtacRemarks only when he has some.
              The guide shows his answer to jtacLaser and not the row, so that has no key

   S.comm   the radio whose menu is up: 1 after COMMS FORWARD, 2 after AFT, 0 as long as nobody has touched it
   S.menuUp when FORWARD called up the menu, seconds: core/app.js opens it then
   S.jtac   null, or { freq, says, at }: at is how many of the calls have been made
   For a step: "call": "jtacIn", "when": "own.heard(s,'jtacIn')", "first": "own.radioNeeds(s,'jtacIn')".
   ============================================================ */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
/* in the order they are made */
const ORDER = ['jtacIn', 'jtacNine', 'jtacRemarks', 'jtacRead', 'jtacLaser'];
export const jtacStart = ({ freq = '', says = {} }) => ({ freq, says, at: 0 });
const calls = S => ORDER.filter(act => act in S.jtac.says);
export const jtacThere = S => !!S.jtac;
/* the call that is next */
export const jtacWants = (S, act) => !!S.jtac && calls(S)[S.jtac.at] === act;
/* it has been made */
export const heard = (S, act) => !!S.jtac && act in S.jtac.says && S.jtac.at > calls(S).indexOf(act);

const silent = (S, n) => S.sw.ufcBrt !== 'brt' ? 'ufcBrt' : S.sw[`comm${n}Vol`] !== 'up' ? `comm${n}Vol` : '';
const WHY = { ufcBrt: 'Nothing is heard: the up-front control is dark. Its BRT knob first.', comm1Vol: 'COMM 1 is off: its VOL knob on the UFC first.', comm2Vol: 'COMM 2 is off: its VOL knob on the UFC first.', comm1Ch: 'Nobody answers: he is not on this frequency. COMM 1 channel knob to M.',
  commSw: 'He does not hear you: COMMS switch FORWARD first, for COMM 1.' };
/* the switch that has to be put right before he hears you; '' when nothing has, or when the call has been made */
export const radioNeeds = (S, act) => heard(S, act) ? '' : silent(S, 1) || (S.jtac?.freq && S.sw.comm1Ch !== 'm' ? 'comm1Ch' : S.comm !== 1 ? 'commSw' : '');

/* for the steps of a talk: what is in the way of this call, or one before it that has not been made */
export const askFor = (S, act) => heard(S, act) ? '' : radioNeeds(S, act) || (jtacWants(S, act) ? '' : 'comms:ground');

export function comms(sim, n) { const S = sim.S, id = silent(S, n); if (id) return no(sim, WHY[id]); S.comm = n; if (n === 1 && S.jtac && S.jtac.at < calls(S).length) S.menuUp = S.t || .001; return true; }
/* the page the menu opens on: his, as long as you are talking to him */
export const menuPage = S => S.jtac && S.comm === 1 && S.jtac.at > 0 && S.jtac.at < calls(S).length ? 'jtac' : '';

const call = act => sim => {
  const S = sim.S, J = S.jtac; if (!J) return no(sim, 'Nobody answers: there is no JTAC in this checklist.'); if (heard(S, act)) return no(sim, 'You have told him that already.');
  const id = radioNeeds(S, act); if (id) return no(sim, WHY[id]); if (!jtacWants(S, act)) return no(sim, 'Not yet: something else comes before that. The menu has it.');
  J.at++; for (const line of [].concat(J.says[act])) sim.emit(line, 'radio'); return true;
};
export const CALLS = Object.fromEntries(ORDER.map(act => [act, call(act)]));
