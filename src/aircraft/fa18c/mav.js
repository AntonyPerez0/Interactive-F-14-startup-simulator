/* ============================================================
   F/A-18C HORNET · AT THE GROUND: THE MAVERICKS
   The AGM-65F (IR) on its own seeker, on the targeting pod and on the radar's ground moving target mode, pages 440 to 454 of Chuck's guide, and the
   AGM-65E (laser) on the jet's own laser and on somebody else's, pages 455 to 463. The flight, the pod and the release button are those of gps.js, which
   asks this file whatever a Maverick has of its own.

     S.gps.mav   cool      seconds since it was chosen in the air: 180 of them and the seeker is cold (E: tested)
                 fuze      'DLY1', 'INST' or 'DLY2'; narrow: the field of view; code: of the laser Maverick
                 own       the TDC is on the Maverick page; rown: on the radar page
                 unc       uncaged; held: TDC Depress is kept in (seeker alone); go: a cursor is on its way
                 map       the radar's mode; cur: its TDC, miles north and east of the tank
                 seek      the seeker, seekerState() of kit/sensors.js
   The ranges, the speeds and how fast the clocks run are the trainer's own.
   ============================================================ */
import { find, FT, onGlass, placeOf, range, refuse } from '../kit/ground.js';
import { seekerData, seekerLock, seekerState, seekerTick, slave, slewTo, unlock } from '../kit/sensors.js';
import { radarOn } from './combat.js';
import { busy, burnt, fires, flies, laserNeed, ok, onTarget, owes, plan, podUp, sent, toLeft, toRight } from './gps.js';
import { onLine } from './pushbuttons.js';

const COOL = 180, LOCK = 8, GMTT = 10, SLAVE = 'truck';
const laserOne = S => ['laser', 'jtac'].includes(plan(S).mav);
export const mav = S => (S.gps && S.gps.mav) || null;
export const far = S => range(S, SLAVE).x / FT;
const inRange = S => far(S) <= plan(S).reach[2] && far(S) >= plan(S).reach[0];
export const cooled = S => S.gps.mav.cool >= COOL;
/* it has the laser: for one of somebody else, once it is near enough to see the spot */
export const lased = S => { const m = mav(S), L = S.strike.laser; return !!m && m.unc && L.on && L.code === +m.code && far(S) <= plan(S).reach[2]; };
/* MAVF or MAV without its cross */
export const locked = S => laserOne(S) ? lased(S) : mav(S).seek.lock && mav(S).seek.id === SLAVE;

export function mavState(Q) {
  return { cool: 0, fuze: 'DLY1', narrow: false, code: '1111', own: false, rown: false, unc: false, held: false, go: false, map: 'MAP', cur: { n: 9000, e: -8000 },
    seek: seekerState({ fov: 3, reach: LOCK, least: .004, limit: { off: 40, up: 30, down: 54 } }) };
}
/* another run: the missile is caged again */
export function mavAgain(S) { const m = mav(S); Object.assign(m, { unc: false, held: false, go: false }); unlock(m.seek); }

/* ---------------- what is still to be pressed ---------------- */
/* the Maverick page on the left display: STORES, the weapon boxed, and its button once more */
const toMav = S => S.sw.ddiLBright === 'off' ? 'hudNightL' : S.ddiPage.l === 'mav' && onLine(S) ? '' : toLeft(S, 'stores') || 'hpbL6';
const code = S => { const u = S.gps.u; return toMav(S) || (!(u.box && u.for === 'mcode') ? 'hpbL14' : u.opt !== 'mcode' ? 'hudOpt3' : u.typed ? 'hudEnt' : 'hudKeypad'); };
const slaved = S => mav(S).seek.id === SLAVE;
const barsOn = S => Math.hypot(mav(S).cur.n, mav(S).cur.e) < 300;
const KEYS = {
  mpage: [S => !toMav(S), toMav],
  cool: [S => cooled(S), () => ''],
  inst: [S => mav(S).fuze === 'INST', S => toMav(S) || 'hpbL5'],
  fov: [S => mav(S).narrow, S => toMav(S) || 'hpbL15'],
  codes: [S => mav(S).code === '1456', code],
  mown: [S => mav(S).own, S => toMav(S) || 'sensorSel'],
  unc: [S => mav(S).unc, S => toMav(S) || 'uncage'],
  radar: [S => radarOn(S), () => 'radarKnob'],
  gmt: [S => mav(S).map === 'GMT', S => toRight(S, 'radar') || 'hpbR5'],
  rown: [S => mav(S).rown || S.gps.dsg === 'rdr', S => toRight(S, 'radar') || 'sensorSel'],
  bars: [S => S.gps.dsg === 'rdr' || barsOn(S), S => toRight(S, 'radar') || (mav(S).go ? '' : 'tdc')],
  trk: [S => S.gps.dsg === 'rdr', S => toRight(S, 'radar') || (far(S) > GMTT ? '' : 'sensorSel')],
  /* the seeker alone: TDC Depress held, slewed on to him, let go */
  lock: [S => locked(S), S => { const m = mav(S); return toMav(S) || (!m.held ? 'tdcPress' : !slaved(S) ? m.go ? '' : 'tdc' : far(S) > plan(S).reach[2] ? '' : 'tdcPress'); }],
};
export const mavKeys = () => KEYS;
/* which way the Sensor Control Switch goes for the first thing that is wrong */
export const sensorWay = S => (mav(S) && plan(S).order.find(k => !ok(S, k)) === 'mown' ? 'LEFT' : 'RIGHT');
/* what the words are while there is nothing to press for the step that is up */
export function mavWaits(S) {
  const m = mav(S); if (!m || burnt(S) || !S.gps.sel) return '';
  const first = plan(S).order.find(k => !ok(S, k));
  if (first === 'cool') return `${laserOne(S) ? 'It tests itself' : 'The seeker is cooling'}: TIMING ${timing(S)}.`;
  if (first === 'trk' && far(S) > GMTT) return 'GMTT is effective out to about 10 nm: closing.';
  if (first === 'bars' && m.go) return 'The TDC is going to the brick.';
  if (first === 'lock' && m.held && slaved(S)) return far(S) > plan(S).reach[2] ? 'Too far for a lock yet: closing.' : '';
  if (first === 'lock' && m.go) return 'The seeker is going on to him.';
  return '';
}

/* ---------------- the stick and the throttle ---------------- */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
/* true: it was for the Maverick or the radar, and the pod need not hear of it */
export function mavSense(sim, to) {
  const S = sim.S, m = mav(S), P = S.gps.pod;
  if (to === 'left') {
    if (S.ddiPage.l !== 'mav') { no(sim, 'The Maverick page is not on the left display yet.'); return true; }
    m.own = true; m.rown = false; if (P) P.own = false; return true;
  }
  if (to !== 'right') return false;
  if (plan(S).mav === 'gmt') {
    if (S.ddiPage.r !== 'radar') no(sim, 'The radar page is not on the right display.');
    else if (!radarOn(S)) no(sim, 'The radar is not on: RADAR knob to OPR, on the right console.');
    else if (m.map !== 'GMT') no(sim, 'The radar is not in GMT: the button beside MAP.');
    else if (!m.rown) { m.rown = true; m.own = false; }
    else if (S.gps.dsg) return true;
    else if (!barsOn(S)) no(sim, 'The TDC is not on the brick yet: slew it there first.');
    else if (far(S) > GMTT) no(sim, 'Not yet: GMTT is effective out to about 10 nm.');
    else { S.gps.dsg = 'rdr'; S.strike.mark = { ...placeOf(S, SLAVE), id: SLAVE }; }
    return true;
  }
  if (S.ddiPage.r === 'flir') m.own = false;
  return false;
}
export function mavTdc(sim, what) {
  const S = sim.S, m = mav(S), kind = plan(S).mav;
  if (kind === 'gmt') {
    if (!m.rown) no(sim, 'The TDC is not on the radar page yet: Sensor Control Switch RIGHT first.');
    else if (what !== 'slew') no(sim, 'TDC Depress would designate the ground there, and he drives on. Sensor Control Switch RIGHT tracks him.');
    else if (S.gps.dsg) no(sim, 'He is tracked: leave the TDC.');
    else m.go = true;
    return true;
  }
  if (!m.own) return false;                                                    // the pod's
  if (kind !== 'seeker') { no(sim, 'The Maverick follows the target by itself here: there is nothing to slew.'); return true; }
  if (!m.unc) no(sim, 'The seeker is caged: press Cage/Uncage first.');
  else if (what === 'press') { m.held = true; m.go = false; unlock(m.seek); }
  else if (!m.held) no(sim, 'Hold TDC Depress while you slew.');
  else if (!slaved(S)) m.go = true;
  return true;
}
export function mavCage(sim) {
  const S = sim.S, m = mav(S), P = S.gps.pod;
  if (!S.gps.sel) return no(sim, `No Maverick is chosen: the button over ${plan(S).bomb} on STORES.`);
  if (!cooled(S)) return no(sim, laserOne(S) ? 'It is still testing itself: wait until TIMING is gone.' : 'The seeker is still cooling: wait until TIMING is gone.');
  if (P && P.own) return no(sim, 'The diamond is on the FLIR page: Sensor Control Switch LEFT, to the Maverick page, first.');
  if (!m.own) return no(sim, 'The TDC is not on the Maverick page: Sensor Control Switch LEFT first.');
  if (m.unc) { mavAgain(S); sim.emit('Caged again.', 'info'); return; }
  m.unc = true;
  if (plan(S).mav === 'seeker') seekerLock(S, m.seek);                          // it takes what is in the middle, if there is anything
}

/* ---------------- letting go ---------------- */
export function mavWrong(S) {
  const g = S.gps, m = g.mav, Q = plan(S), kind = Q.mav, e = laserOne(S);
  const why = refuse(S, [[!sent(S), burnt(S) ? 'It burns already.' : 'It is on its way already.'], [onLine(S), 'No generator is on the line.'], [ok(S, 'arm'), 'MASTER ARM is at SAFE.'], [ok(S, 'ag'), 'Not in A/G: press the A/G master mode button.'],
    [g.sel, `No Maverick is chosen: the button over ${Q.bomb} on STORES.`], [cooled(S), e ? 'It is still testing itself: TIMING.' : 'The seeker is still cooling: TIMING.'],
    [!e || m.fuze === 'INST', 'The fuzing is not INST.'], [!e || m.code === '1456', 'The Maverick\u2019s code is not 1456: CODE on the Maverick page.'],
    [kind !== 'laser' || podUp(S), 'The targeting pod is not on: FLIR switch to ON, on the right console.'], [kind !== 'laser' || ok(S, 'ltdr'), 'The laser is not armed: LTD/R switch to ARM, on the right console.'],
    [kind !== 'laser' || g.dsg === 'flir', `Nothing is designated: the pod on the ${Q.who}, then TDC DEPRESS.`], [kind !== 'laser' || g.ltdc, 'The pod\u2019s laser code, LTDC, is not entered: UFC on the FLIR page.'],
    [kind !== 'pod' || g.dsg === 'flir', `Nothing is designated: the pod on the ${Q.who}, then TDC DEPRESS.`], [kind !== 'gmt' || g.dsg === 'rdr', 'The radar does not track him: Sensor Control Switch RIGHT on the brick.'],
    [m.unc, 'The Maverick is caged: press Cage/Uncage.'],
    [kind !== 'jtac' || lased(S), 'MAV is still crossed out: it has not found the laser.'],
    [e || locked(S), `${Q.bomb} is still crossed out: the seeker has no lock on the ${Q.who}.`],
    [Q.steps.some(n => S.w.load[n][1] > 0), 'None is left. The trainer hangs new ones on.']]);
  if (why) return why;
  if (g.leg !== 'in') return 'This pass is over: another one comes.';
  if (far(S) > Q.reach[2]) return kind === 'seeker' || kind === 'pod' || kind === 'gmt' ? 'Too far: wait until the Maverick is within 7.5 miles.' : 'Too far: wait until IN RNG.';
  return Math.abs(range(S, SLAVE).az) < 20 ? '' : 'The nose is too far beside the target: steer on to it.';
}
export const mayGo = S => inRange(S) && (plan(S).mav === 'jtac' ? lased(S) : laserOne(S) ? mav(S).unc : locked(S));

/* ---------------- a moment of it ---------------- */
/* a cursor that is on its way over the ground of the radar picture */
export function mavTick(sim, real) {
  const S = sim.S, m = mav(S), Q = plan(S), g = S.gps, Z = m.seek;
  if (g.sel && S.air.ias > 60) m.cool += real * 12;
  if (m.go && Q.mav === 'gmt') { const d = Math.hypot(m.cur.n, m.cur.e), step = Math.min(d, Math.max(1500, d * 2) * real); if (d < 60) m.go = false; else { m.cur.n -= m.cur.n / d * step; m.cur.e -= m.cur.e / d * step; } }
  if (m.held && S.sw.tdcPress !== 'in') {                                       // let go: it tries to lock
    m.held = m.go = false;
    const why = seekerLock(S, Z); if (why) sim.emit(why, 'warn'); else if (!slaved(S)) sim.emit(`It has locked on to something beside the ${Q.who}: hold TDC Depress and slew on to him.`, 'warn');
  }
  if (!m.unc) { unlock(Z); Z.at = Z.id = null; Z.az = 0; Z.el = -1.9; }
  else if (Z.blind > .6 && !busy(S) && !sent(S)) { mavAgain(S); sim.emit('Gimbal limit: the seeker caged itself. Press Cage/Uncage again.', 'warn'); }
  let hand = null;
  if (m.go && Q.mav === 'seeker') { hand = slewTo(S, Z, SLAVE); if (!hand) { m.go = false; slave(S, Z, SLAVE); } }
  Z.fov = m.narrow ? 1.5 : 3; Z.rate = 1.5 / Z.fov;
  /* on a designation it goes to it by itself, and locks once it is near enough to see him */
  if (m.unc && !laserOne(S) && Q.mav !== 'seeker' && (g.dsg === 'flir' || g.dsg === 'rdr') && !Z.lock) { slave(S, Z, SLAVE); if (far(S) <= Q.reach[2]) seekerLock(S, Z); }
  if (m.unc && Q.mav === 'laser' && g.dsg === 'flir' && !slaved(S)) slave(S, Z, SLAVE);
  seekerTick(S, Z, real, { ...(hand || {}), real });
}
/* The world never stands still: slower while something is still to be pressed near the place to shoot from */
export function mavPace(S, set) {
  const Q = plan(S), d = far(S), R = Q.reach[2];
  if (busy(S)) return laserOne(S) ? (laserNeed(S) ? .5 : 2) : flies(S) > 4 ? 3 : 1;
  if (sent(S) || S.gps.held) return 1;
  if (!set) return Math.max(.02, Math.min(1, (d - R - 1.5) / 4));
  if (Math.abs(range(S, SLAVE).az) > 3) return d > R ? 2.5 : .5;                 // the way round takes time of the world
  if (d > R + .8) return d > R + 3 ? 6 : 2.5;
  if (d > R) return 1;
  return fires(S) === 'wpnRel' ? .08 : .03;
}
export function mavAwaits(S, what) {
  if (burnt(S)) return '';
  if (sent(S)) return laserNeed(S) ? '' : what === 'hit' || what === 'away' ? `On the way: ${flies(S)} s.` : '';
  if (owes(S)) return '';
  if (S.gps.held) return 'Held: in DCS your thumb stays on the button.';
  if (mavWaits(S)) return mavWaits(S);
  if (what === 'nose') return onTarget(S) ? '' : 'Turning on to the target.';
  if (Math.abs(range(S, SLAVE).az) > 3 && S.fight.stick.idle > 3) return 'Turning on to the target.';
  const d = far(S), R = plan(S).reach[2];
  if (what === 'found') return lased(S) ? '' : 'Searching for the laser: closing.';
  if (d > R) return what === 'ttmr' ? '' : `${ttmr(S)} s until the Maverick is in range.`;
  return '';
}

/* ---------------- the HUD and the pages ---------------- */
const ttmr = S => Math.max(0, Math.ceil((far(S) - plan(S).reach[2]) * FT / Math.max(100, S.air.tas * 1.69)));
const timing = S => { const t = Math.ceil(COOL - mav(S).cool); const q = laserOne(S) ? Math.ceil(t / 6) : t; return laserOne(S) ? String(q) : `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`; };
const r2 = v => Math.round(v * 100) / 100;
/* what goes on the HUD beside what every drill has: the words under the altitude box, and the triangle of the seeker */
export function mavMarks(S, d, id) {
  const m = mav(S), g = S.gps, Q = plan(S), rows = [], designated = g.dsg === 'flir' || g.dsg === 'rdr';
  if (!g.sel) return;
  if (designated && inRange(S) && cooled(S)) rows.push([1.6, 'IN RNG']);
  if (designated) rows.push([2.4, g.dsg === 'flir' ? 'FLIR' : 'RDR']);
  rows.push([3.05, laserOne(S) && lased(S) ? 'MAV LKD' : Q.bomb, locked(S) ? 0 : 1]);
  if (Q.mav === 'laser' && designated && far(S) > Q.reach[2]) rows.push([3.7, `${Math.min(99, ttmr(S))} TTMR`]);
  if (designated) rows.push([5.9, `${(range(S, id).x / FT).toFixed(1)} TGT`]);
  d.rows = rows;
  if (sent(S)) return;
  const p = m.unc && onGlass(S, m.seek.id || m.seek.at || id || SLAVE), at = m.unc && (m.seek.id || designated) && p ? [Math.max(-7.5, Math.min(7.5, p.x)), Math.max(-11, Math.min(3.5, p.y))] : [d.fpm[0], d.fpm[1] - 1.9];
  d.tri = at.map(r2);
}
export function mavData(S) {
  const m = mav(S), Z = m.seek, Q = plan(S), e = laserOne(S), found = lased(S);
  const wander = m.unc && e && !found ? [Math.sin(S.t * 3) * 24, Math.sin(S.t * 2.1) * 18] : [0, 0];
  const off = m.unc && (Z.id || Z.at) ? [Math.max(-70, Math.min(70, Z.az * 8)), Math.max(-55, Math.min(55, -(Z.el + 1.9) * 8))] : wander;
  return { mav: e ? 'e' : 'f', bomb: Q.bomb, sta: S.gps.sta, sel: S.gps.sel ? 1 : 0, cool: cooled(S) ? 1 : 0, timing: cooled(S) ? '' : timing(S), lock: locked(S) ? 1 : 0, caged: m.unc ? 0 : 1,
    rng: (S.gps.dsg === 'flir' || S.gps.dsg === 'rdr') && inRange(S) ? 1 : 0, ttmr: (S.gps.dsg === 'flir' || S.gps.dsg === 'rdr') && far(S) > Q.reach[2] ? ttmr(S) : null, own: m.own ? 1 : 0, fuze: m.fuze, narrow: m.narrow ? 1 : 0,
    x: r2(off[0]), y: r2(off[1]), found: found ? 1 : 0, code: m.code, box: S.gps.u.box && S.gps.u.for === 'mcode' ? 1 : 0, stations: Q.steps.filter(n => S.w.load[n][1] > 0).sort() };
}
export const mavVideo = S => (!laserOne(S) && cooled(S) ? seekerData(S, mav(S).seek) : null);
export function mavWords(S) {
  const d = mavData(S), o = d.cool && !laserOne(S) && mav(S).seek.lock && find(S, mav(S).seek.id);
  return [`${d.bomb} station ${d.sta}`, d.timing && `TIMING ${d.timing}`, d.caged ? 'CAGED' : 'UNCAGED', d.lock ? 'RDY' : `${d.bomb} crossed out`, d.rng && 'IN RNG', d.ttmr !== null && `${d.ttmr} TTMR`, o && (o.id === SLAVE ? `on the ${plan(S).who}` : 'on something else'), d.fuze, d.narrow && 'narrow field', d.mav === 'e' && `code ${d.code}`, d.own && 'TDC here'].filter(Boolean).join(', ');
}
/* the radar's ground moving target page: where the bricks are, in miles from you and degrees off the nose */
export function mavRadar(S) {
  const m = mav(S); if (!m || plan(S).mav !== 'gmt' || m.map === 'MAP' || !radarOn(S)) return null;
  const movers = m.map === 'GMT' ? S.strike.things.filter(o => o.v > 0 && o.gone === null) : [], at = q => { const r = range(S, q); return [r2(Math.round(r.x / FT * 10) / 10), Math.round(r.az)]; };
  const him = find(S, SLAVE), tracked = S.gps.dsg === 'rdr';
  return { mode: m.map, track: tracked ? 1 : 0, own: m.rown ? 1 : 0, bricks: tracked ? [at(him)] : movers.map(at), speed: Math.round(him.v), hdg: Math.round(him.hdg), lean: Math.round(him.hdg - S.air.hdg), scale: 20,
    tdc: tracked ? null : at({ n: him.n + m.cur.n, e: him.e + m.cur.e, u: S.strike.floor }), sweep: r2((S.t % 3) / 3) };
}

/* ---------------- what stands beside the buttons ---------------- */
const act = (page, n, says, can, f) => ({ page, n, says, can: S => !!mav(S) && can(S), act: f });
const mine = S => S.sw.masterModeAA !== 'aa';
const FUZES = [['INST', 5], ['DLY1', 4], ['DLY2', 3]];
const ACTS = [
  /* the first press boxes it and starts the cooling, the next one is its page */
  act('stores', 6, S => plan(S).bomb, mine, (S, sim, d) => { if (!S.gps.sel) S.gps.sel = true; else S.ddiPage[d] = 'mav'; }),
  ...FUZES.map(([v, n]) => act('mav', n, v, () => true, S => { mav(S).fuze = v; })),
  act('mav', 13, 'STEP', S => !sent(S), S => { const l = plan(S).steps.filter(n => S.w.load[n][1] > 0), i = l.indexOf(S.gps.sta); S.gps.sta = l[(i + 1) % l.length] ?? S.gps.sta; }),
  act('mav', 15, 'FOV', S => !laserOne(S), S => { mav(S).narrow = !mav(S).narrow; }),
  act('mav', 14, 'UFC', laserOne, S => { S.gps.u = S.gps.u.box && S.gps.u.for === 'mcode' ? { box: false, menu: 'main', opt: '', typed: '' } : { box: true, menu: 'main', opt: '', typed: '', for: 'mcode' }; }),
  act('radar', 5, S => mav(S).map, S => mine(S) && S.sw.masterModeAG === 'ag' && plan(S).mav === 'gmt' && radarOn(S) && S.gps.dsg !== 'rdr', S => { const m = mav(S); m.map = { MAP: 'GMT', GMT: 'SEA', SEA: 'MAP' }[m.map]; m.rown = false; }),
];
export const mavActs = () => ACTS;
