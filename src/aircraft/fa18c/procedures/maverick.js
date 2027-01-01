/* ============================================================
   F/A-18C HORNET · THE MAVERICKS: AGM-65F BY ITS SEEKER, BY THE POD AND BY THE RADAR; AGM-65E ON THE JET'S LASER AND ON SOMEBODY ELSE'S

   Chuck's guide, PART 10, 2.7.1 (pages 440-443, with the page on 362-363), 2.7.2 (444-448), 2.7.3 (449-454), 2.8 (455-462) and its note on 463.
   The words say only what those pages print; the rest is the trainer's own and is said as that.
   What each step needs first is own.owes(), in the guide's order (gps.js, mav.js, plans.js).
   ============================================================ */
import { safe } from './ground.js';
import { ag, arm, aside, drill, hit, page, pod, press, run, sw } from './gps.js';
import * as own from '../gps.js';
import * as mav from '../mav.js';

const LEFT = ['hudDdiL'], RIGHT = ['hudDdiR'];
/* nothing to press while it waits; and which way the Sensor Control Switch goes */
const way = function(s) { if (this.wait && this.wait(s)) return ' '; const id = (this.first && this.first(s)) || (typeof this.tgt === 'function' ? this.tgt(s) : this.tgt); return id === 'sensorSel' ? mav.sensorWay(s) : ''; };
const waits = { wait: mav.mavWaits, way };
const act = (g, k, id, t, note, done, more) => sw(g, k, id, t, note, done, { ...waits, ...more });
/* one that the release does not hang on: the fuze of the IR Maverick and the field of view */
const extra = (g, k, id, t, note) => act(g, k, id, t, note, undefined, { first: s => own.owes(s, 'unc') });
const fly = (g, t, note, what, done, more) => run(g, t, note, what, done, { way, ...more });
const hold = (g, note) => ({ ...press(g, 'Weapon Release — <b>HOLD</b>', note), way });
const burns = (g, who) => ({ ...hit(g, `The <b>${who} burns</b>`, 'A picture from outside, here in the trainer.'), way });
const onPage = k => s => own.ok(s, k);

const STORES = '1 · Stores', SEEK = '2 · Seeker';
const choose = (name, about, g = STORES) => [
  act(g, 'sel', 'hpbL6', `STORES: <b>${name}</b> — PB 6`, about),
  act(g, 'mpage', 'hpbL6', `<b>${name}</b> — PB 6 again`, `The same button, beside the crossed-out ${name}, brings up the missile’s own page.`),
];
const timing = (name, t, note, g = STORES) => ({ g, t, note, tgt: 'hudDdiL', look: LEFT, done: s => mav.cooled(s), first: s => own.owes(s, 'cool'), ...waits });
/* the IR Maverick: chosen, cooled, and MASTER ARM */
const cooling = g => [
  ...choose('MAVF', 'A box goes round it. With it selected in the air the seeker starts to cool; on the ground, with weight on the wheels, it does not.', g),
  timing('MAVF', 'Wait until <b>TIMING</b> goes and the picture comes', 'The seeker cannot be used until it is cooled: about 3 minutes in DCS, and seconds here.', g),
];
const armed = g => ({ ...arm(g), ...waits });
const onAg = (g, note) => ({ ...ag(g, note), ...waits });
const toSeeker = g => act(g, 'mown', 'sensorSel', 'Sensor Control Switch — <b>LEFT</b>', 'Towards the display with the Maverick. A diamond at its top right corner says that it has the sensor switch and the TDC.');
const fuze = g => extra(g, 'inst', 'hpbL5', '<b>INST</b> — PB 5', 'The fuzing: INST, instantaneous, or DLY1 or DLY2, delayed.');
const cage = (g, note) => act(g, 'unc', 'uncage', 'CAGE/UNCAGE — <b>PRESS</b>', note, undefined, { key: 'C' });
/* the lock of a slaved seeker comes with the range: one step for both */
const inRange = g => fly(g, 'Wait for <b>IN RNG</b> and RDY', 'Within range, 7.5 miles: IN RNG stands on the HUD and the Maverick page. Once the Maverick has locked, the cross over <b>MAVF</b> disappears.', 'rng', s => mav.locked(s) && mav.far(s) <= own.plan(s).reach[2]);

/* ---------------- the seeker alone ---------------- */
const held = s => mav.mav(s).held || mav.locked(s);
const tdc = (t, note, id, done, more) => act(SEEK, 'lock', id, t, note, s => done(s), more);
export const agm65fSeeker = drill('agm65f-seeker', 'AGM-65F · seeker only',
  'An IR Maverick on a truck at an airfield, aimed with nothing but its own seeker. The AGM-65G is the same. The Maverick is most likely to get a good lock from 7.5 miles.',
  'Truck Destroyed', 'The Maverick found it by its heat.', [
    onAg(STORES), ...cooling(STORES), armed(STORES),
    toSeeker(SEEK), fuze(SEEK),
    extra(SEEK, 'fov', 'hpbL15', '<b>FOV</b> — PB 15', 'The field of view: the narrow one shows him larger. The corners go.'),
    cage(SEEK, 'Caged, the seeker looks straight ahead. Uncaged, it tries to lock on to what stands out in its middle.'),
    tdc('TDC — <b>DEPRESS</b>, and keep it in', 'You hold it while you slew. Here it stays in until you press it again.', 'tdcPress', held, { key: 'ENTER' }),
    tdc('<b>Slew</b> the seeker on to the truck with the TDC', 'Here one press takes it there. If the gimbal limit is reached the seeker cages itself, and you uncage again.', 'tdc', s => mav.mav(s).seek.id === 'truck' || mav.locked(s)),
    tdc('TDC — <b>LET GO</b>', 'Press it again here. The missile tries to lock: the cross over MAVF goes, RDY comes.', 'tdcPress', s => mav.locked(s), { key: 'ENTER' }),
    hold('3 · Shot', 'The red button on the stick. In DCS your thumb stays on it until the Maverick is gone; here hold it for a second. Within 7.5 miles.'),
    burns('3 · Shot', 'truck'),
    safe('4 · Safe'),
  ]);

/* ---------------- slaved to the targeting pod ---------------- */
const TGP = '1 · Targeting pod', ST = '2 · Stores', MF = '3 · Maverick', SH = '4 · Shot';
const onPod = (g, k, id, t, note, done, more) => ({ ...pod(k, id, t, note, done, more), g, way });
const flir = g => [
  page(g, 'flir', 'r', 'tac', 'hpbR18', 'Right display: <b>MENU</b> — PB 18', 'It brings up TAC.', ['tac', 'flir']),
  sw(g, 'flir', 'hpbR6', '<b>FLIR</b> — PB 6', 'The page of the targeting pod. In DCS its warm-up, with the FLIR switch at STBY, takes about 2 minutes.', undefined, { look: RIGHT }),
];
const podOn = g => aside(sw(g, 'pod', 'flirSw', 'FLIR switch — <b>ON</b>', 'On the SNSR panel of the right console. The page goes from STBY to OPR.', s => s.sw.flirSw === 'on'));
const unstow = g => [
  onPod(g, 'own', 'sensorSel', 'Sensor Control Switch — <b>RIGHT</b>', 'Towards the display with the pod. The diamond says that the TDC works there.'),
  onPod(g, 'vv', 'undesig', 'Undesignate — <b>PRESS</b> twice, quickly', 'VVSLV: the pod looks along the velocity vector. Here you have longer for the second press.', undefined, { key: 'S' }),
  onPod(g, 'snow', 'undesig', 'Undesignate — <b>PRESS</b> twice again', 'Snowplow: straight ahead and 8° down.', undefined, { key: 'S' }),
];
const slew = (g, who) => onPod(g, 'slew', 'tdc', `<b>Slew</b> the reticle on to the ${who} with the TDC`, `Here one press takes it there, and it stays on the ${who}.`, undefined, { first: s => own.owes(s, 'slew') || (s.gps.pod.track && !s.gps.dsg && !s.gps.pod.aimed ? 'undesig' : '') });
const narrow = g => onPod(g, 'nar', 'hpbR6', '<b>WIDE</b> — PB 6, to NAR', 'From the wide to the narrow field of view.');
const designate = (g, note = 'It designates the target: a diamond on the page and the HUD, TGT the range.') => onPod(g, 'dsg', 'tdcPress', 'TDC — <b>DEPRESS</b>', note, undefined, { key: 'ENTER' });

export const agm65fPod = drill('agm65f-pod', 'AGM-65F · slaved to the pod',
  'An IR Maverick on a truck that the targeting pod finds: once it is uncaged the missile looks where the pod has designated, which is much easier than to slew it. The pod is warm and in STBY.',
  'Truck Destroyed', 'The pod showed it where to look.', [
    onAg(TGP), podOn(TGP), ...flir(TGP), ...unstow(TGP), narrow(TGP), slew(TGP, 'truck'), designate(TGP),
    { ...onPod(TGP, 'dsg', 'sensorSel', 'Sensor Control Switch — <b>RIGHT</b>: a track', 'If you like, in DCS too: it goes from area track to point track and back.', s => !!s.gps.pod.track || !s.gps.pod.aimed || s.sw.flirSw !== 'on' || s.gps.dsg !== 'flir'), tgt: 'sensorSel', first: s => own.owes(s, 'sel') },
    ...cooling(ST), armed(ST),
    toSeeker(MF), fuze(MF), cage(MF, 'The seeker swings to the pod’s target and tries to lock on to what stands out there. With the diamond still on the FLIR page it does not: go LEFT first.'),
    inRange(SH),
    hold(SH, 'The red button on the stick. In DCS your thumb stays on it until the Maverick is gone; here hold it for a second.'),
    burns(SH, 'truck'),
    safe('5 · Safe'),
  ]);

/* ---------------- slaved to the radar, on one who drives ---------------- */
const RDR = '1 · Radar', GST = '2 · Stores', TRK = '3 · Track', GMF = '4 · Maverick', GSH = '5 · Shot';
export const agm65fGmt = drill('agm65f-gmt', 'AGM-65F · radar GMT, moving tank',
  'A tank that drives. The radar finds it as a moving target and tracks it, GMTT, and the IR Maverick looks where the radar does. GMTT is effective out to about 10 nautical miles.',
  'Tank Destroyed', 'The radar tracked it, and the Maverick locked.', [
    aside(act(RDR, 'radar', 'radarKnob', 'RADAR knob — <b>OPR</b>', 'On the SNSR panel of the right console.', onPage('radar'))),
    onAg(RDR, 'Air to ground. The right display goes to the radar’s ground map, STORES comes up on the left.'),
    ...cooling(GST), armed(GST),
    act(TRK, 'gmt', 'hpbR5', '<b>MAP</b> — PB 5, to GMT', 'From the ground map to ground moving target: only what moves is shown, as bricks. Once more would be SEA.', undefined, { look: RIGHT }),
    act(TRK, 'rown', 'sensorSel', 'Sensor Control Switch — <b>RIGHT</b>', 'Towards the radar page: it gets the TDC, and the diamond.', undefined, { look: RIGHT }),
    act(TRK, 'bars', 'tdc', '<b>Slew</b> the two yellow bars over the brick', 'The brick in the middle is the tank. Here one press takes the TDC there.', undefined, { look: RIGHT }),
    act(TRK, 'trk', 'sensorSel', 'Sensor Control Switch — <b>RIGHT</b>, and let go', 'It commands acquisition: when the switch is let go the radar tracks, GMTT. Speed and heading stand by the brick, a diamond on the HUD.', undefined, { look: RIGHT }),
    toSeeker(GMF), fuze(GMF), cage(GMF, 'Uncaged, the seeker looks at what the radar tracks and tries to lock.'),
    inRange(GSH),
    hold(GSH, 'The red button on the stick. In DCS your thumb stays on it until the Maverick is gone; here hold it for a second.'),
    burns(GSH, 'tank'),
    { g: GSH, t: 'Undesignate — <b>PRESS</b>', note: 'The radar leaves the track and goes back to GMT.', tgt: 'undesig', key: 'S', done: s => !s.gps.dsg, way },
    safe('6 · Safe'),
  ]);

/* ---------------- the laser Maverick ---------------- */
const CODE = '2 · Laser codes', LAS = '3 · Targeting pod', PODCODE = '4 · Pod code', SHOT = '5 · Shot';
const typed = (k, id, t, note, done) => act(CODE, k, id, t, note, done, { look: [id === 'hudKeypad' ? 'hudUfcPad' : 'hudUfcOpt3'] });
const eCodes = [
  typed('codes', 'hpbL14', 'MAV page: <b>UFC</b> — PB 14', 'All laser Maverick stations are selected, boxed, so that their codes can be changed at once. A second press would pick one station.', s => s.gps.u.box && s.gps.u.for === 'mcode' || own.ok(s, 'codes')),
  typed('codes', 'hudOpt3', 'UFC option button beside <b>CODE</b>', 'A colon comes up in front of it.', s => s.gps.u.opt === 'mcode' || own.ok(s, 'codes')),
  typed('codes', 'hudKeypad', 'UFC keypad — <b>1456</b>', 'The laser code the missile will look for. Here one press types it.', s => s.gps.u.typed === '1456' || own.ok(s, 'codes')),
  typed('codes', 'hudEnt', 'UFC — <b>ENT</b>', 'CODES on the MAV page say 1456.'),
];
const eStart = [
  ...choose('MAV', 'A box goes round it. The laser Maverick tests itself.'),
  timing('MAV', 'Wait until <b>TIMING</b> goes', 'The self-test takes about 30 seconds in DCS, and less here.'),
  act(STORES, 'inst', 'hpbL5', '<b>INST</b> — PB 5', 'Instantaneous fuzing.'),
  ...eCodes,
];
const ltd = (k, id, t, note, done) => sw(PODCODE, k, id, t, note, done, { look: [id === 'hudKeypad' ? 'hudUfcPad' : id.startsWith('hudOpt') ? 'hudUfcOpt1' : 'hudDdiR'] });

export const agm65e = drill('agm65e', 'AGM-65E · your own laser',
  'A laser Maverick on a BMP, guided by your own targeting pod. The pod is warm and in STBY. The missile is shot while MAV is still crossed out: the pod starts to lase by itself with the shot. To lase for another jet TRIG is boxed; here it stays unboxed.',
  'BMP Destroyed', 'It followed your laser.', [
    onAg(STORES), armed(STORES), ...eStart,
    ...flir(LAS), podOn(LAS), ...unstow(LAS),
    aside(sw(LAS, 'ltdr', 'ltdr', 'LTD/R switch — <b>ARM</b>', 'On the SNSR panel. It arms the laser: L ARM on the FLIR page and the HUD.', s => s.sw.ltdr === 'arm')),
    slew(LAS, 'BMP'), narrow(LAS),
    onPod(LAS, 'track', 'sensorSel', 'Sensor Control Switch — <b>RIGHT</b>: a track', 'PTRK, point track, is for a moving target; ATRK, area track, for a static one. The same press goes from one to the other.'),
    designate(LAS, 'It designates the target. TGT gives the range, and the HUD has a diamond on it.'),
    ltd('ltdc', 'hpbR14', 'Right display: <b>UFC</b> — PB 14', 'For the laser code of the pod.', s => s.gps.u.box && s.gps.u.for === 'ltdc' || own.ok(s, 'ltdc')),
    ltd('ltdc', 'hudOpt1', 'UFC option button beside <b>LTDC</b>', 'Laser Target Designator Code. A colon comes up in front of it.', s => s.gps.u.opt === 'ltdc' || own.ok(s, 'ltdc')),
    ltd('ltdc', 'hudKeypad', 'UFC keypad — <b>1456</b>', 'The same code as the Maverick’s: otherwise it does not see the spot.', s => s.gps.u.typed === '1456' || own.ok(s, 'ltdc')),
    ltd('ltdc', 'hudEnt', 'UFC — <b>ENT</b>', 'The pod will lase with 1456.'),
    toSeeker(SHOT),
    cage(SHOT, 'It goes to the pod’s diamond. MAV stays crossed out: the pod is not lasing yet. The TTMR counts the seconds until the Maverick is in range.'),
    fly(SHOT, '<b>TTMR</b> counts down to IN RNG', 'The seconds until you are within range to fire it. Then IN RNG.', 'ttmr', s => mav.far(s) <= own.plan(s).reach[2]),
    hold(SHOT, 'IN RNG: the red button on the stick. MAV is still crossed out, and that is right. In DCS your thumb stays on it; here hold it for a second.'),
    fly(SHOT, '<b>L ARM</b> becomes <b>LTD/R</b>', 'The pod fires its laser by itself and the missile follows it to the impact.', 'away', s => s.strike.laser.on || own.burnt(s, 1), { first: own.fires, done: s => own.sent(s) && (s.strike.laser.on || own.burnt(s, 1)) }),
    burns(SHOT, 'BMP'),
    safe('6 · Safe'),
  ]);

export const agm65eJtac = drill('agm65e-jtac', 'AGM-65E · somebody else’s laser',
  'A laser Maverick on a BMP that a JTAC lases, with code 1456. No pod is needed: uncaged, the missile searches for any laser with its code. The switches up to the codes are those of the drill with your own laser.',
  'BMP Destroyed', 'It followed the JTAC’s laser.', [
    onAg(STORES), armed(STORES), ...eStart,
    toSeeker('3 · Shot'),
    cage('3 · Shot', 'The missile looks for a laser with your code. The X moves about while it searches.'),
    fly('3 · Shot', 'Laser found: <b>MAV LKD</b>, RDY', 'The cross over MAV goes, RDY takes its place and the HUD says MAV LKD, locked on the laser.', 'found', s => mav.lased(s)),
    hold('3 · Shot', 'The red button on the stick. In DCS your thumb stays on it; here hold it for a second.'),
    burns('3 · Shot', 'BMP'),
    safe('4 · Safe'),
  ]);
