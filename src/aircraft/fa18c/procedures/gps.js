/* ============================================================
   F/A-18C HORNET · GPS WEAPONS: JDAM PRE-PLANNED, JDAM WITH THE POD, JSOW ON WAYPOINTS

   Chuck's guide, PART 10, 2.5.1 (pages 395-402 and 403-408), 2.5.2 (409-419, with the pod on 264-284) and 2.5.3 (420-431).
   The words say only what those pages print; the rest is the trainer's own and is said as that.
   What each step needs first is own.owes(), in the guide's order (gps.js, plans.js).
   ============================================================ */
import { stamp, patient } from './_common.js';
import { ready, safe } from './ground.js';
import { setRunning } from '../systems.js';
import { TWINS } from '../controls.js';
import * as own from '../gps.js';
import { RUNS } from '../plans.js';

export const HUD = ['hudSym'], LEFT = ['hudDdiL'], RIGHT = ['hudDdiR'];
/* nothing to press while it waits; and the way the one switch goes that no try can find out */
export const still = function(s) { return this.wait && this.wait(s) ? ' ' : this.first && this.first(s) === 'sensorSel' ? 'RIGHT' : ''; };
export const ok = k => s => own.ok(s, k);

/* ---------------- what a step is made of ---------------- */
/* one press towards what k wants; `done` if there is more than one on the way */
export const sw = (g, k, id, t, note, done = ok(k), more) => ({ g, t, note, ctx: [id], tgt: s => own.need(s, k) || id, done, first: s => own.owes(s, k), look: LEFT, ...more });
/* one towards a page. `past`: it is up, or what comes after it */
export const page = (g, before, side, name, id, t, note, past, more) => ({ g, t, note, ctx: [id], tgt: s => (side === 'l' ? own.toLeft : own.toRight)(s, name) || id, done: s => past.includes(s.ddiPage[side]), first: s => own.owes(s, before), look: side === 'l' ? LEFT : RIGHT, ...more });
/* something to read on a page that has to be up for it */
export const reads = (g, before, name, t, note, more) => ({ g, t, note, tgt: 'hudDdiL', look: LEFT, ack: true, done: () => true, first: s => own.owes(s, before) || own.toLeft(s, name), ...more });
export const run = (g, t, note, what, done, more) => ({ g, t, note, tgt: 'hudSym', look: HUD, done: s => done(s) || own.sent(s), wait: s => own.awaits(s, what), first: own.toFire, way: still, ...more });
export const press = (g, t, note, done = own.sent) => ({ ...run(g, t, note, 'shot', done), key: 'RALT + SPACE', done, tgt: s => own.fires(s) === 'wpnRel' || s.gps.held ? 'wpnRel' : 'hudSym' });
export const hit = (g, t, note) => run(g, t, note, 'hit', () => false, { done: s => own.burnt(s, 3), tgt: 'hudHit', look: ['hudHit'], first: own.fires });
const flies = (g, note) => run(g, '<b>FLT</b> counts on the left display', note, 'away', () => false, { done: s => own.sent(s) && (s.gps.gone > 4 || !own.busy(s)), first: own.fires, tgt: 'hudDdiL', look: LEFT });

const SEL = '1 · Stores', PAGE = '2 · DSPLY page';
export const arm = g => sw(g, 'arm', 'hudArm', 'MASTER ARM — <b>ARM</b>', 'Up, left of the left display.');
export const ag = (g, note = 'Air to ground. Here STORES comes up on the left display by itself.') => sw(g, 'ag', 'hudAG', 'A/G master mode — <b>PRESS</b>', note);
const fuze = [
  sw(SEL, 'efuz', 'hpbL3', 'EFUZ — PB 3', 'The electronic fuze: OFF, INST or VT1.', s => s.gps.menu === 'efuz' || own.ok(s, 'efuz')),
  sw(SEL, 'efuz', 'hpbL3', '<b>INST</b> — PB 3', 'Instantaneous.'),
];
const choose = (bomb, note) => sw(SEL, 'sel', 'hpbL6', `STORES: <b>${bomb}</b> — PB 6`, note);
const too = note => sw(SEL, 'mode', 'hpbL5', 'MODE — PB 5, to <b>TOO</b>', note);
const dsply = (name, before, note) => page(PAGE, before, 'l', 'jdam', 'hpbL11', `<b>${name} DSPLY</b> — PB 11`, note, ['jdam', 'msn']);
const mission = (before, note, g = PAGE) => page(g, before, 'l', 'msn', 'hpbL4', '<b>MSN</b> — PB 4', note, ['msn']);
const back = (g, note) => sw(g, 'disp', 'hpbL19', '<b>RETURN</b> — PB 19', note);
const hsi = (g, note) => [
  page(g, 'hsi', 'r', 'tac', 'hpbR18', 'Right display: <b>MENU</b> — PB 18', 'The middle button at the foot of the display brings up TAC.', ['tac', 'supt', 'hsi']),
  page(g, 'hsi', 'r', 'supt', 'hpbR18', '<b>MENU</b> — PB 18 again', 'From TAC it goes on to SUPT.', ['supt', 'hsi']),
  sw(g, 'hsi', 'hpbR2', '<b>HSI</b> — PB 2', note, undefined, { look: RIGHT }),
];

/* ---------------- the way there ---------------- */
const RUN = '4 · Attack';
const way = [
  run(RUN, 'Steer to the target: the <b>steering cue</b> over the caret', 'The cue is a small diamond under the heading scale. The big diamond below marks the target. Here you are turned, or you turn with the stick; the height is held for you.', 'steer', own.lined),
  run(RUN, '<b>TMR</b> counts down', 'The time to the launch acceptable region. TGT is the distance to the target in nautical miles.', 'tmr', s => own.lined(s) && own.tmr(s) < 12),
  run(RUN, 'Wait for <b>IN RNG</b>', 'In range. It takes the place of TMR once you are between the greatest and the least range: on the HSI, between the two circles.', 'rng', own.inRng),
];
const zone = run(RUN, 'Wait for <b>IN ZONE</b>', 'On the HSI the two circles go, and only the IZLAR is left, the In Zone Launch Acceptable Region. The JDAM page now gives TOF, the expected time of flight.', 'zone', own.inZone);

/* On the ramp it is the front panel: the same switches have other names there (the twins of controls.js) */
const FRONT = { hudDdiL: 'scDdiL', hudDdiR: 'scDdiR', hudUfcPad: 'dgUfcPad', ...TWINS };
const front = id => id && (FRONT[id] || id.replace(/^hpb/, 'pb').replace(/^hudUfcOpt/, 'dgUfcOpt'));
const onRamp = st => ({ ...st, view: 'front', ctx: (st.ctx || []).map(front), look: st.look && st.look.map(front), first: s => front(st.first(s)), tgt: typeof st.tgt === 'function' ? s => front(st.tgt(s)) : front(st.tgt) });

export const drill = (id, name, brief, title, sub, steps) => {
  const q = RUNS[id], s = q.start;
  return {
    meta: { id, crew: 'pilot', phase: 'combat', name, brief, view: s ? 'hud' : 'front', fight: 'ground', group: 'Air to ground', ending: { title, sub } },
    setup: s ? ready(id, s.ias, q.strike.floor + s.up, s.hdg) : sim => { setRunning(sim, { masterArm: 'safe', parkBrake: 'engaged', wingFold: 'spreadlocked' }); own.gpsArrive(sim.S, id); },
    steps: stamp(steps.map(x => ({ way: still, ...(s ? { view: 'hud', ...x } : onRamp(x)) }))).map(patient),
  };
};

/* ---------------- a JDAM gets its target, on the ground ---------------- */
const QTY = '3 · Quantity', ALT = '4 · Elevation', POS = '5 · Position', STEP = '6 · Next station';
const box = (n, pb) => sw(QTY, 'qty', 'hpbL' + pb, `<b>STA${n}</b> — PB ${pb}`, 'A box round it: it is selected.', s => s.gps.qty.includes(n));
const option = (g, k, n, name, note, done) => sw(g, k, 'hudOpt' + n, `UFC option button beside <b>${name}</b>`, note, s => done(s.gps.u) || own.ok(s, k), { look: ['hudUfcOpt' + n] });
const keys = (g, k, t, note, done) => sw(g, k, 'hudKeypad', t, note, s => done(s.gps) || own.ok(s, k), { look: ['hudUfcPad'] });
const again = (g, k, note, done) => sw(g, k, 'hpbL14', '<b>TGT UFC</b> — PB 14, twice', note, done, { tgt: s => own.toLeft(s, 'msn') || 'hpbL14' });
const half = (k, a) => g => g.tgt[k] === a;
const angle = (k, n, name, letter, [a, b], t) => [
  option(POS, k, n, name, `${{ LAT: 'Latitude', LON: 'Longitude' }[name]}. A colon comes up in front of it.`, u => u.opt === k),
  keys(POS, k, t, `${letter}, then degrees, minutes and seconds. Here one press types all of it.`, g => g.u.typed === a || half(k, a)(g)),
  sw(POS, k, 'hudEnt', 'UFC — <b>ENT</b>', 'The scratchpad resets for the rest.', s => half(k, a)(s.gps) || own.ok(s, k)),
  keys(POS, k, `UFC keypad — <b>${b}</b>`, 'The decimals of the seconds are entered by themselves.', g => half(k, a)(g) && g.u.typed === b),
  sw(POS, k, 'hudEnt', 'UFC — <b>ENT</b>', `${{ LAT: 'The latitude', LON: 'The longitude' }[name]} stands on the MSN page.`),
];
export const gbu38Load = drill('gbu38-load', 'GBU-38 · load coordinates',
  'On the ground: the JDAM is aligned, set up, and given its target. Pre-planned mode, PP: you type the coordinates yourself. Target 1 is N 30°17\'15.33" E 56°57\'49.29", elevation 5745 ft, for station 2.',
  'Target Loaded', 'Station 2 has its coordinates.', [
    page(SEL, 'sel', 'l', 'tac', 'hpbL18', '<b>MENU</b> — PB 18', 'The middle button at the foot of the left display brings up TAC.', ['tac', 'stores', 'jdam', 'msn']),
    page(SEL, 'sel', 'l', 'stores', 'hpbL5', '<b>STORES</b> — PB 5', 'The page of the Stores Management System, SMS.', ['stores', 'jdam', 'msn']),
    choose('J-82', 'J-82 is the GBU-38. Once it is selected it begins to align.'),
    { g: SEL, t: 'Wait for ALN QUAL <b>01 GOOD</b>', note: 'From 10 UNST over 06 MARG to 01 GOOD; when it is complete, TIMING disappears. It takes about 3 minutes in DCS, and seconds here. MODE is at PP already, pre-planned.', tgt: 'hudDdiL', look: LEFT,
      done: own.aligned, wait: s => own.aligned(s) ? '' : 'It is aligning.', first: s => own.owes(s, 'efuz'), way: still },
    ...fuze,
    dsply('JDAM', 'rel', 'The display page of the JDAM.'),
    sw(PAGE, 'rel', 'hpbL3', '<b>REL TYPE</b> — PB 3', 'The release type: MAN, AUTO LOFT or FD.', s => s.gps.menu === 'rel' || own.ok(s, 'rel')),
    sw(PAGE, 'rel', 'hpbL5', '<b>MAN</b> — PB 5', 'Manual release.'),
    sw(QTY, 'qty', 'hpbL15', '<b>QTY</b> — PB 15', 'Which stations are used for this mission.', s => s.gps.menu === 'qty' || own.ok(s, 'qty')),
    box(3, 12), box(7, 13), box(8, 14),
    sw(QTY, 'qty', 'hpbL15', '<b>RTN</b> — PB 15', 'Return. The page now says QTY 4.'),
    mission('sta', 'The mission page. A PP point that is crossed out has no valid coordinates yet. PP1 is selected: it has the box.', ALT),
    sw(ALT, 'elev', 'hpbL14', '<b>TGT UFC</b> — PB 14', 'The up front controller now takes the figures for the target.', s => s.gps.u.box || own.ok(s, 'elev')),
    option(ALT, 'elev', 4, 'ELEV', 'Elevation.', u => u.menu === 'elev'),
    option(ALT, 'elev', 3, 'FEET', 'A colon comes up in front of it. MTRS below it is for metres.', u => u.opt === 'feet'),
    keys(ALT, 'elev', 'UFC keypad — <b>5745</b>', 'Here one press types the whole figure.', g => g.u.typed === '5745' && g.u.opt === 'feet'),
    sw(ALT, 'elev', 'hudEnt', 'UFC — <b>ENT</b>', 'ELEV 5745 FT stands on the MSN page.'),
    again(ALT, 'lat', 'Out and in again: back to the main menu of the UFC.', s => s.gps.u.box && s.gps.u.menu !== 'elev' || own.ok(s, 'lat')),
    option(POS, 'lat', 3, 'POSN', 'Position.', u => u.menu === 'posn'),
    ...angle('lat', 1, 'LAT', '2 is N, North', ['N301715', '33'], 'UFC keypad — <b>2</b> (N), then <b>301715</b>'),
    ...angle('lon', 3, 'LON', '6 is E, East', ['E565749', '29'], 'UFC keypad — <b>6</b> (E), then <b>565749</b>'),
    again(POS, undefined, 'Out and in again, as after the elevation.', s => s.gps.u.box && s.gps.u.menu === 'main' || s.gps.sta !== 2),
    reads(POS, undefined, 'msn', '<b>PP1</b> is boxed and no longer crossed out', 'Latitude, longitude and elevation are in: it has a valid target.'),
    { g: STEP, t: '<b>STEP</b> — PB 13', note: 'It goes to the next station, 3.', ctx: ['hpbL13'], tgt: s => own.toLeft(s, 'msn') || 'hpbL13', done: s => s.gps.sta !== 2, first: s => own.owes(s), look: LEFT },
    reads(STEP, undefined, 'msn', 'Each station has <b>its own target</b>', 'The other three were loaded before the flight here, as the mission editor can do it. By hand it is the same again for stations 3, 8 and 7.'),
  ]);

/* ---------------- four of them on four targets ---------------- */
export const gbu38Pp = drill('gbu38-pp', 'GBU-38 · pre-planned',
  'Four JDAMs on four trucks, with one hold of the button. They are aligned and have their coordinates: that is the drill before this one. The bombs find their own way by GPS.',
  'Four Trucks Destroyed', 'Each bomb went to its own coordinates.', [
    arm(SEL), ag(SEL),
    reads(SEL, 'hsi', 'stores', 'Verify: <b>J-82</b> is boxed, with RDY', 'MODE PP, EFUZ INST and ALN QUAL 01 GOOD stand from the set-up on the ground.'),
    ...hsi(SEL, 'The circles round the target are the greatest and the least launch range. The LAR, the Launch Acceptable Region, lies between them, and the wedge is the IZLAR.'),
    dsply('JDAM', 'disp', 'RELEASE says MAN and QTY 4.'),
    mission('disp', 'Each station has one point here: PP1.'),
    reads(PAGE, 'disp', 'msn', 'Verify: <b>STA 2, PP1</b> and its target', 'The station, the pre-planned point and the coordinates.'),
    back(PAGE, 'The JDAM page shows the time to the launch region, and later the time of flight.'),
    ...way, zone,
    press(RUN, 'Weapon Release — <b>HOLD</b> until all four are gone', 'The red button on the stick. Station after station lets go. In DCS your thumb stays on the button; here hold it for a second, and it stays in.'),
    flies(RUN, 'The time of flight that is left. There is nothing more to do for them. Here you are turned away.'),
    hit(RUN, '<b>Four trucks burn</b>', 'A picture from outside, here in the trainer.'),
    safe('5 · Safe'),
  ]);

/* ---------------- the pod finds the target ---------------- */
const TGP = '3 · Targeting pod', CONF = '4 · Target', R5 = '5 · Attack';
export const pod = (k, id, t, note, done, more) => sw(TGP, k, id, t, note, done, { look: RIGHT, wait: own.podWaits, way: still, ...more });
const moved = (l, g) => l.map(x => ({ ...x, g }));
export const gbu38Too = drill('gbu38-too', 'GBU-38 · pod, TOO',
  'A JDAM on a truck that the targeting pod finds. In TOO mode, target of opportunity, the bomb takes the coordinates of whatever is designated. No laser is needed.',
  'Truck Destroyed', 'The pod gave the coordinates.', [
    page(SEL, 'sel', 'l', 'tac', 'hpbL18', '<b>MENU</b> — PB 18', 'The middle button at the foot of the left display brings up TAC.', ['tac', 'stores', 'jdam', 'msn']),
    page(SEL, 'sel', 'l', 'stores', 'hpbL5', '<b>STORES</b> — PB 5', 'The page of the Stores Management System, SMS.', ['stores', 'jdam', 'msn']),
    choose('J-82', 'The bomb was aligned on the ground.'),
    too('From PP, pre-planned, to target of opportunity: it uses the target you designate.'),
    ...fuze,
    dsply('JDAM', 'ag', 'RELEASE is at MAN already, and QTY at 1. The guide suggests just one station for this.'),
    mission('ag', 'TOO1 is selected. ORP has no coordinates, since no target is designated yet.'),
    ag(TGP),
    page(TGP, 'flir', 'r', 'tac', 'hpbR18', 'Right display: <b>MENU</b> — PB 18', 'It brings up TAC.', ['tac', 'flir']),
    sw(TGP, 'flir', 'hpbR6', '<b>FLIR</b> — PB 6', 'The page of the targeting pod. It is warm and in STBY here: in DCS the warm-up takes about 2 minutes, with the FLIR switch at STBY.', undefined, { look: RIGHT }),
    { ...sw(TGP, 'pod', 'flirSw', 'FLIR switch — <b>ON</b>', 'On the SNSR panel of the right console. The page goes from STBY to OPR, operate.', s => s.sw.flirSw === 'on'), view: 'rcon', look: undefined },
    pod('own', 'sensorSel', 'Sensor Control Switch — <b>RIGHT</b>', 'Towards the display with the pod. A diamond at its top right corner says that the TDC works there.'),
    pod('vv', 'undesig', 'Undesignate — <b>PRESS</b> twice, quickly', 'The camera unstows, and the pod looks along the velocity vector: VVSLV is boxed. In DCS both presses come within a second; here you have longer.', undefined, { key: 'S' }),
    pod('snow', 'undesig', 'Undesignate — <b>PRESS</b> twice again', 'Snowplow: the pod looks straight ahead and 8° down. VVSLV loses its box.', undefined, { key: 'S' }),
    pod('slew', 'tdc', '<b>Slew</b> the reticle on to the truck with the TDC', 'Here one press takes it there, and it stays on the truck.', undefined, { first: s => own.owes(s, 'slew') || (s.gps.pod.track && !s.gps.dsg && !s.gps.pod.aimed ? 'undesig' : '') }),
    pod('nar', 'hpbR6', '<b>WIDE</b> — PB 6, to NAR', 'From the wide to the narrow field of view.'),
    pod('zoom', 'hpbR5', 'ZOOM — PB 5, until <b>Z8</b>', 'The button beside the arrow that points up. Zoom in until you can identify the target.'),
    pod('track', 'sensorSel', 'Sensor Control Switch — <b>RIGHT</b> again', 'ATRK, area track, is for a static target. PTRK, point track, is for a moving one: the same press goes from one to the other.'),
    pod('dsg', 'tdcPress', 'TDC — <b>DEPRESS</b>', 'It designates the target. TGT gives the range, and the HUD has a diamond on it.', undefined, { key: 'ENTER' }),
    page(CONF, 'arm', 'l', 'jdam', 'hpbL11', '<b>JDAM DSPLY</b> — PB 11', 'A/G had brought STORES up again.', ['jdam', 'msn']),
    mission('arm', 'The mission page again.', CONF),
    reads(CONF, 'arm', 'msn', 'Confirm: <b>ORP</b> has coordinates', 'They came from the pod by themselves, since the JDAM is in TOO mode.'),
    arm(CONF), back(CONF, 'The JDAM page, for the run.'),
    ...moved([...way, zone,
      press(R5, 'Weapon Release — <b>HOLD</b>', 'The red button on the stick. In DCS your thumb stays on it until the bomb is gone; here hold it for a second. TOO holds one target: for another bomb you designate again.'),
      flies(R5, 'The time of flight that is left. Here you are turned away.'),
      hit(R5, 'The <b>truck burns</b>', 'A picture from outside, here in the trainer. The pod on the right display watches too.')], R5),
    safe('6 · Safe'),
  ]);

/* ---------------- a laser-guided bomb ---------------- */
const STORES = '1 · Stores', CODES = '3 · Laser codes', LG = '4 · Attack';
const figure = (k, note) => sw(CODES, k, 'hudKeypad', 'UFC keypad — <b>1688</b>', note, s => s.gps.u.typed === '1688' && s.gps.u.for === k || own.ok(s, k), { look: ['hudUfcPad'] });
const chosen = (k, n, name, note) => sw(CODES, k, 'hudOpt' + n, `UFC option button beside <b>${name}</b>`, note, s => s.gps.u.opt === k || own.ok(s, k), { look: ['hudUfcOpt' + n] });
const falling = (g, t, note, what, done) => run(g, t, note, what, () => false, { done: s => own.sent(s) && done(s), first: own.fires });
export const aside = s => ({ ...s, view: 'rcon', look: undefined });
export const gbu12 = drill('gbu12', 'GBU-12 · laser-guided',
  'A laser-guided bomb on a BMP, with the targeting pod. The computer lets it go in level flight, and late in its fall the pod’s laser fires and steers it in. The pod is warm and in STBY, and the ground crew has set the bombs to laser code 1688. The GBU-10 and GBU-16 are dropped with the same presses. To lase for another jet, buddy lasing, TRIG is boxed and the gun trigger fires the laser; here it stays unboxed.',
  'BMP Destroyed', 'It rode the laser down.', [
    arm(STORES), ag(STORES, 'Air to ground, which also lets the laser be armed. Here STORES comes up on the left display by itself.'),
    choose('82LG', '82LG is the GBU-12. The stations show XXXX: no laser code yet.'),
    sw(STORES, 'mode', 'hpbL5', 'MODE — PB 5', 'The delivery mode: AUTO, FD, CCIP or MAN.', s => s.gps.menu === 'mode' || own.ok(s, 'mode')),
    sw(STORES, 'mode', 'hpbL5', '<b>AUTO</b> — PB 5', 'The computer lets it go: CCRP.'),
    sw(STORES, 'efuz', 'hpbL3', 'EFUZ — PB 3', 'The electronic fuze: OFF, INST, DLY1 or DLY2. MFUZ stays OFF.', s => s.gps.menu === 'efuz' || own.ok(s, 'efuz')),
    sw(STORES, 'efuz', 'hpbL3', '<b>INST</b> — PB 3', 'Instantaneous. DLY1 instead if you want a delay.'),
    page(TGP, 'flir', 'r', 'tac', 'hpbR18', 'Right display: <b>MENU</b> — PB 18', 'It brings up TAC.', ['tac', 'flir']),
    sw(TGP, 'flir', 'hpbR6', '<b>FLIR</b> — PB 6', 'The page of the targeting pod. In DCS its warm-up, with the FLIR switch at STBY, takes about 2 minutes.', undefined, { look: RIGHT }),
    aside(sw(TGP, 'pod', 'flirSw', 'FLIR switch — <b>ON</b>', 'On the SNSR panel of the right console. The page goes from STBY to OPR.', s => s.sw.flirSw === 'on')),
    pod('own', 'sensorSel', 'Sensor Control Switch — <b>RIGHT</b>', 'Towards the display with the pod. The diamond says that the TDC works there.'),
    pod('vv', 'undesig', 'Undesignate — <b>PRESS</b> twice, quickly', 'The camera unstows and looks along the velocity vector: VVSLV. Here you have longer for the second press.', undefined, { key: 'S' }),
    pod('snow', 'undesig', 'Undesignate — <b>PRESS</b> twice again', 'Snowplow: straight ahead and 8° down.', undefined, { key: 'S' }),
    aside(sw(TGP, 'ltdr', 'ltdr', 'LTD/R switch — <b>ARM</b>', 'On the SNSR panel. It arms the laser: L ARM on the FLIR page and the HUD.', s => s.sw.ltdr === 'arm')),
    pod('slew', 'tdc', '<b>Slew</b> the reticle on to the BMP with the TDC', 'Here one press takes it there, and it stays on the BMP.', undefined, { first: s => own.owes(s, 'slew') || (s.gps.pod.track && !s.gps.dsg && !s.gps.pod.aimed ? 'undesig' : '') }),
    pod('nar', 'hpbR6', '<b>WIDE</b> — PB 6, to NAR', 'From the wide to the narrow field of view.'),
    pod('zoom', 'hpbR5', 'ZOOM — PB 5, until <b>Z9</b>', 'The button beside the arrow that points up. Zoom in until you can identify the target.'),
    pod('track', 'sensorSel', 'Sensor Control Switch — <b>RIGHT</b>, until PTRK', 'The first press gives ATRK, area track; the next PTRK, point track.'),
    pod('dsg', 'tdcPress', 'TDC — <b>DEPRESS</b>', 'It designates the target: a diamond on the HUD, TGT the range, REL the seconds to the release.', undefined, { key: 'ENTER' }),
    sw(CODES, 'ltdc', 'hpbR14', 'Right display: <b>UFC</b> — PB 14', 'For the laser code of the pod.', s => s.gps.u.box && s.gps.u.for === 'ltdc' || own.ok(s, 'ltdc'), { look: RIGHT }),
    chosen('ltdc', 1, 'LTDC', 'Laser Target Designator Code: the code the pod lases with. A colon says it is chosen.'),
    figure('ltdc', 'The default code. Here one press types all of it.'),
    sw(CODES, 'ltdc', 'hudEnt', 'UFC — <b>ENT</b>', 'The pod page shows CODE 1688.'),
    sw(CODES, 'code', 'hpbL1', 'Left display: <b>CODE</b> — PB 1', 'Now the jet is told which code the bomb was given on the ground. It does not change the bomb.', s => s.gps.u.box && s.gps.u.for === 'code' || own.ok(s, 'code')),
    chosen('code', 5, 'CODE', 'The guided bomb’s laser code. The fifth button.'),
    figure('code', 'What the ground crew set.'),
    sw(CODES, 'code', 'hudEnt', 'UFC — <b>ENT</b>', '1688 in the box under the station, and RDY.'),
    reads(CODES, undefined, 'stores', 'Verify: <b>82LG</b> with RDY', 'AUTO and INST, and the code 1688.'),
    run(LG, 'Level: the velocity vector on the <b>steering line</b>', 'The ASL, Azimuth Steering Line. Keep the velocity vector on it and above the PULL UP cue. Here you are turned on to it.', 'steer', own.lined),
    run(LG, 'The <b>release cue</b> comes down the line', 'REL counts the seconds to the release, TGT the miles to the target.', 'cue', own.cued),
    press(LG, 'Weapon Release — <b>HOLD</b> until the bomb is gone', 'Hold it when the release cue appears. In DCS your thumb stays on the button until the bomb has been released; here hold it for a second, and it stays in.'),
    falling(LG, '<b>LASER</b> counts down', 'The seconds until the laser fires by itself. Here you are turned a little, never away: the pod has to keep him. CODE flashes: the next bomb has no code yet.', 'laser', s => s.gps.lased || own.burnt(s)),
    falling(LG, 'L ARM turns into <b>LTD/R</b>', 'The laser is firing, and TTI counts the seconds to impact. The bomb follows it as long as it shines.', 'away', s => s.gps.lased && own.flies(s) < 7 || own.burnt(s)),
    hit(LG, 'The <b>BMP burns</b>', 'The LTD/R switch goes back to SAFE by itself: ARM it again for another target. A picture from outside, here in the trainer.'),
    safe('5 · Safe'),
  ]);

/* ---------------- two waypoints, two JSOWs ---------------- */
const HT = '3 · Burst height', WP = '4 · Waypoint 1', WP2 = '6 · Waypoint 2';
const first = s => own.stage(s) > 0;
const up = (g, n, note) => ({ g, t: `Arrow up — PB 12, to <b>waypoint ${n}</b>`, note, ctx: ['hpbR12'], tgt: s => own.need(s, 'wp') || 'hpbR12', look: RIGHT });
const desig = (g, n, note) => ({ g, t: '<b>WPDSG</b> — PB 14', note, ctx: ['hpbR14'], tgt: s => own.need(s, 'dsg') || 'hpbR14', look: RIGHT });
/* in the second half the first one has to be gone before anything of the second is asked for */
const second = (k, x, done) => ({ ...x, done: s => own.sent(s) || first(s) && done(s), wait: s => first(s) ? '' : own.awaits(s, 'shot'), way: still, first: s => own.sent(s) ? '' : first(s) ? own.owes(s, k) : own.fires(s) });
export const agm154Too = drill('agm154-too', 'AGM-154A JSOW · waypoints',
  'Two glide bombs on two groups of vehicles, from much further out than a JDAM. In TOO mode each takes the waypoint that is designated when it leaves. Pre-planned coordinates are typed as for the JDAM; HT is then under TERM.',
  'Both Groups Destroyed', 'Each JSOW had its own waypoint.', [
    ag(SEL),
    choose('JSA', 'JSA is the AGM-154A, and it was aligned on the ground. JSC beside it is the AGM-154C, which has no HT setting.'),
    too('Target of opportunity: it uses the target you designate.'),
    ...fuze,
    dsply('JSOW', 'ht', 'RELEASE is at MAN and QTY at 1 here: station 8, with two of them on its rack. With more stations in QTY, STEP brings up the next one, and it is set up the same way.'),
    mission('ht', 'TOO1 is selected.'),
    sw(HT, 'ht', 'hpbL14', '<b>TOO UFC</b> — PB 14', 'The up front controller now takes the figures for this page.', s => s.gps.u.box || own.ok(s, 'ht')),
    option(HT, 'ht', 3, 'HT', 'The height above the target at which it opens. A colon comes up in front of it.', u => u.opt === 'ht'),
    keys(HT, 'ht', 'UFC keypad — <b>100</b>', 'Feet: the guide’s example. The greater HT, the wider it spreads.', g => g.u.typed === '100'),
    sw(HT, 'ht', 'hudEnt', 'UFC — <b>ENT</b>', 'HT 100 FT stands on the page.'),
    back(HT, 'The JSOW page, for the run. It takes the UFC off this page too.'),
    arm(WP),
    ...hsi(WP, 'The guide checks the coordinates of the waypoints on its DATA page beforehand.'),
    { ...up(WP, 1, 'The number between the arrows is the waypoint.'), done: s => s.gps.wp === 1 || first(s), first: s => first(s) ? '' : own.owes(s, 'wp') },
    { ...desig(WP, 1, 'Waypoint Designate. WYPT turns into TGT, and the circles are the greatest and the least launch range round it.'), done: s => s.gps.dsg === 1 || first(s), first: s => first(s) ? '' : own.owes(s, 'dsg') },
    ...moved(way.map(x => ({ ...x, done: s => first(s) || x.done(s), first: s => first(s) ? '' : x.first(s), wait: s => first(s) ? '' : x.wait(s) })), '5 · First JSOW'),
    { ...press('5 · First JSOW', 'Weapon Release — <b>HOLD</b>', 'The red button on the stick. In DCS your thumb stays on it until the JSOW is gone; here hold it for a second.', first), first: s => first(s) ? '' : own.owes(s), wait: s => first(s) ? '' : own.awaits(s, 'shot') },
    second('wp', up(WP2, 2, 'The next JSOW is still meant for waypoint 1. TGT turns back into WYPT.'), s => s.gps.wp === 2),
    second('dsg', desig(WP2, 2, 'WYPT turns into TGT again: the second target.'), s => s.gps.dsg === 2),
    press(WP2, 'IN RNG: Weapon Release — <b>HOLD</b>', 'The second one leaves from the same station.'),
    flies(WP2, 'The time of flight that is left. Here you are turned away.'),
    hit(WP2, 'They open, and <b>both groups burn</b>', 'A picture from outside, here in the trainer.'),
    safe('7 · Safe'),
  ]);
