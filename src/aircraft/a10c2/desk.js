/* ============================================================
   A-10C II WARTHOG · THE HANDS IN THE GROUND DRILLS
   What the buttons round the two MFCDs do and say, the up-front control (UFC), the hats with their short and long pushes, the armament
   panel in its two photos, the radio and the keys of the CDU. From Chuck's A-10C guide: pages 8 and 9 (keys), 125-127 (the DSMS and the
   UFC), 151 and 224 (short and long, and which sensor is worked), 231 (the master modes), 288-293 (the JTAC and the CDU).
   Nothing in here works without a drill at the ground (ground(S)): every control that is only for that is dead before (`live` in the
   sheet), and so the other checklists are as they were.

   S.desk    the drill is worked from the photo `desk`, HUD, UFC, both screens and the armament panel in one: then the switches of that
             panel are pressed there, and those of the photo `left` only show the same. Set it where the drill begins, with its scene
   S.soi     the sensor of interest: '' none that is worked in here, 'hud', or a screen, 'L' or 'R'
   S.pad     what has been typed on the UFC and not been taken yet; the HUD has it in brackets. takePad() takes it
   S.sta     the station that is chosen on the stores page, 0 for none (the Sidewinder on 11 is S.wpn, as in the air)
   S.hung    what hangs under the wings in this drill, [[station, name, line under it, how many], …]; null: STATIONS of systems.js
   S.spi     whose the SPI is, the word at the lower left of the HUD: STPT, TDC or TGP
   S.hold    weapon release stays in, without a finger on it, for as long as this is true (`stays` of kit/systems.js); a second press lets it go
   S.fires   the laser is firing
   S.menu    null, or the IFFCC menu that is up on the HUD: iffcc.js. DATA on the UFC works only while there is one
   S.pro     null, or the profiles of the stores page: dsms.js, which then has its buttons
   S.tgp     null, or the targeting pod: pod.js. S.tdc, S.tdcAt, S.hat: ccrp.js
   S.mav     null, or the Maverick, with its page on the right MFCD: mav.js
   S.pts     null, or the steerpoints of the drill: points.js. The STEER rocker and the DMS step through them
   S.jtac    null, or a talk with the JTAC, his message and the page of the CDU: jtac.js. Then the radio, the PAGE knob and the keys of the CDU can be worked.  S.comm: 'uhf'
             once the mic switch has called up its menu.  S.cduPad: what has been typed on the CDU

   A PAGE of a screen is a line in KEYS (what its buttons do, by their numbers: 1 to 5 along the top, 6 to 10 down the right, 11 to 15
   along the bottom from the right, 16 to 20 up the left) and one in WORDS (what stands beside them, for the hint), a painter of the same
   name in PAGES of instruments/glass.js, and its name in SHOWS. A button without a line there is dead.
   ============================================================ */
import { hat, hatTick } from './ccrp.js';
import { storesKeys, storesWords } from './dsms.js';
import { mavHats, mavKeys, mavSays } from './mav.js';
import { podAt, podHats, podKeys, podSays, podSide } from './pod.js';
import { placeOf } from '../kit/ground.js';
import { ackLive, cduHands, msgHere } from './jtac.js';
import { stepPoint } from './points.js';
import { wayPoint } from './strike.js';
import { cduOn, cduPage, hudOn, hungUp, mfcdLit, mfcdPage } from './systems.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export const deskState = () => ({ desk: false, soi: '', pad: '', sta: 0, hung: null, spi: 'STPT', hold: false, fires: false, tgp: null, mav: null, tdc: null, tdcAt: null, hat: null, menu: null, pts: null, jtac: null, pro: null, comm: '', cduPad: '' });
export const ground = S => !!S.strike || !!S.jtac;
export const jtacOn = S => !!S.jtac;
export const atDesk = S => ground(S) && S.desk;

/* ---------------- one switch in two photos ----------------
   the one of `left`, the one of `desk`, and how they stand when nobody has touched them */
function twins() { return [['masterArm', 'deskArm', 'safe'], ['gunPac', 'deskGun', 'safe'], ['leftLaser', 'laserArm', 'safe'], ['leftTgp', 'tgpPwr', 'off']]; }
export const inStep = S => { for (const [a, b, rest] of twins()) S.sw[a] = S.sw[b] = S.sw[b] !== rest ? S.sw[b] : S.sw[a]; };
/* how a switch of that panel stands, for a need list: '' if the two are not alike. The checklist asks what would be if one of them stood elsewhere, and a list that reads only the other sees no difference:
   after a Skip the page would ask for ARM and SAFE by turns, for good */
export const bothAt = (S, id) => { const t = twins().find(q => q[0] === id); return !atDesk(S) || !t || S.sw[t[1]] === S.sw[id] ? S.sw[id] : ''; };
/* what a hint names: the one that can be pressed in this drill */
const THERE = () => ({ masterArm: 'deskArm', gunPac: 'deskGun', leftLaser: 'laserArm', leftTgp: 'tgpPwr', ufcEnt: 'deskEnt', ufcSel: 'deskSel', osbTad: 'lOsb15', osbDsms: 'lOsb14', osbAim9: 'lOsb10', mfcdLG: 'deskL', mfcdRG: 'deskR' });
export const here = (S, id) => atDesk(S) && THERE()[id] || id;
/* The words of a step whose hint, `id`, is a screen that has not come up yet: there is nothing to press meanwhile. In DCS it takes longer than in a drill at the ground: systems.js */
export const wakes = (S, id) => !['deskL', 'deskR'].includes(id) ? '' : S.tm.cicu.t > 0 && !S.tm.cicu.ok ? `The screens are starting up: ${Math.max(1, Math.ceil(S.tm.cicu.need - S.tm.cicu.t))} s.` : 'The screens have no power yet: a generator comes on with its engine.';

/* ---------------- the buttons round the screens ---------------- */
const TABS = () => ({ L: { 15: ['tad', 'TAD'], 14: ['dsms', 'DSMS'], 13: ['tgp', 'TGP'], 12: ['stat', 'STAT'] }, R: { 15: ['tgp', 'TGP'], 14: ['mav', 'MAV'], 13: ['cdu', 'CDU'], 12: ['msg', 'MSG'] } });
const SHOWS = (side, S) => side === 'L' ? ['tad', 'dsms', ...(podSide(S) === 'L' ? ['tgp'] : []), 'stat'] : [...(S.tgp ? ['tgp'] : []), ...(S.mav ? ['mav'] : []), 'cdu', ...(S.jtac ? ['msg'] : [])];
const put = (S, side, page) => { S[side === 'L' ? 'lPage' : 'rPage'] = page; };
/* the stores page: which station stands beside which button */
const STATION = () => ({ 20: 5, 19: 4, 18: 3, 17: 2, 16: 1, 6: 7, 7: 8, 8: 9, 9: 10, 10: 11 });
const load = (S, no_) => hungUp(S).find(q => q[0] === no_);
const KEYS = {
  dsms: S => S.pro ? storesKeys(S) : Object.fromEntries(Object.entries(STATION()).filter(([, n]) => load(S, n)?.[3]).map(([k, n]) => [k, () => { S.sta = n === 11 ? 0 : n; S.wpn = n === 11 ? 'AIM-9' : ''; }])),
  tgp: podKeys, mav: mavKeys, msg: () => ({}),
};
const WORDS = {
  dsms: S => S.pro ? storesWords(S) : Object.fromEntries(Object.entries(STATION()).map(([k, n]) => [k, 'station ' + n])),
  tgp: podSays, mav: mavSays, msg: () => ({ 1: 'NEW', 2: 'RCVD', 3: 'DEL', 19: 'MSG' }),
};
const page = (S, side) => { const p = mfcdPage(S, side); return p === 'dark' || p === 'blue' ? '' : p; };
const keys = (S, side) => {
  const p = page(S, side); if (!p) return {};
  return { ...(side === 'R' && ackLive(S) ? { 11: s => msgHere(s, 'ack') } : {}), ...Object.fromEntries(Object.entries(TABS()[side]).filter(([, [to]]) => to !== p && SHOWS(side, S).includes(to)).map(([k, [to]]) => [k, () => put(S, side, to)])), ...(KEYS[p] ? KEYS[p](S) : {}) };
};
export const osbLive = (S, side, n) => ground(S) && n in keys(S, side);
export const osbSays = (S, side, n) => !ground(S) || !page(S, side) ? '' : side === 'R' && n === 11 && ackLive(S) ? 'ACK' : (WORDS[page(S, side)]?.(S)[n] ?? TABS()[side][n]?.[1] ?? '');
export const osb = (sim, side, n) => { if (osbLive(sim.S, side, n)) keys(sim.S, side)[n](sim.S, sim); };
/* What the hats work: '' nothing, 'hud', 'tgp' or 'mav', by the screen that is the sensor of interest and the page on it (pages 154 and 155). A screen that has another page up just now stands for the one that belongs there, and that one says what is missing */
export function sensor(S) {
  if (S.soi !== 'L' && S.soi !== 'R') return S.soi; const p = page(S, S.soi);
  return S.mav && (p === 'mav' || S.soi === 'R' && p !== 'tgp') ? 'mav' : S.tgp && (p === 'tgp' || S.soi === podSide(S)) ? 'tgp' : '';
}
/* a short push of the coolie hat to the side: that screen goes one page on */
function turnPage(S, side) { const l = SHOWS(side, S), p = page(S, side); if (p) put(S, side, l[(l.indexOf(p) + 1) % l.length]); }

/* ---------------- the UFC ---------------- */
export const typing = S => ground(S) && hudOn(S) && S.sw.iffcc === 'on';
export const dataLive = S => ground(S) && !!S.menu;
export const steerLive = S => ground(S) && !!S.pts;
const MOST = 6;
function digit(sim, n) { const S = sim.S; if (!typing(S)) return; if (S.pad.length >= MOST) return no(sim, 'No more goes in. CLR wipes it.'); S.pad += n; }
/* what has been typed, and it is gone from the HUD: for a button beside a value. '' if there is nothing */
export function takePad(S) { const v = S.pad; S.pad = ''; return v; }

/* ---------------- the laser ----------------
   The nosewheel button fires it in the air. Press and it goes on, press again and it stops: with LATCH at ON (page 237) */
export const laserReady = S => mfcdLit(S, podAt(S)) && S.sw.tgpPwr === 'on' && S.sw.laserArm === 'arm';
/* and the head has to be out: not in STBY, and not while it warms up */
const blind = S => !!S.tgp && !S.tgp.ag;

/* ---------------- the CDU ---------------- its keys work with the PAGE knob at OTHER */
export const cduLive = S => jtacOn(S) && cduOn(S) && cduPage(S) === 'waypt' && S.sw.aapPage === 'other';
const PADWIDE = 13;

/* ---------------- what the hands do ---------------- each by the name of its control. `own` are those of the air: combat.js and systems.js */
export function deskHands(own) {
  const h = {}, press = (id, f) => { h[id] = (sim, to) => { if (to === 'in') f(sim); }; };
  for (const [a, b] of twins()) for (const [x, y] of [[a, b], [b, a]]) h[x] = (sim, to) => sim.set(y, to);
  for (const [s, side] of [['l', 'L'], ['r', 'R']]) for (let n = 1; n <= 20; n++) press(`${s}Osb${n}`, sim => osb(sim, side, n));
  for (let n = 0; n <= 9; n++) press('ufc' + n, sim => digit(sim, n));
  press('ufcClr', sim => { sim.S.pad = ''; });
  for (const c of 'ACDJQT01389') press('cdu' + c, sim => { const S = sim.S; if (cduLive(S) && S.cduPad.length < PADWIDE) S.cduPad += c; });
  for (const [id, f] of Object.entries(cduHands())) press(id, sim => { if (cduLive(sim.S)) f(sim); });
  h.ufcSteer = (sim, to) => { if (to !== 'centre' && steerLive(sim.S)) stepPoint(sim, to === 'up' ? 1 : -1); };
  press('cduClr', sim => { if (cduLive(sim.S)) sim.S.cduPad = ''; });
  h.deskEnt = own.ufcEnt; h.deskSel = own.ufcSel; h.ufcData = (sim, to) => { if (hudOn(sim.S)) own.data(sim, to); };

  h.coolieHat = (sim, to) => {
    const S = sim.S;
    if (to === 'centre') return; const say = hat(S, 'coolieHat');
    if (to === 'up') { if (hudOn(S)) S.soi = 'hud'; return; }
    if (!ground(S)) return to === 'left' ? own.coolieLeft(sim) : say('Not needed in here. Coolie hat up makes the HUD the sensor of interest.');
    if (to === 'down') return say('That is for the helmet sight. Not needed in here.');      // on the way to LEFT the page goes through it, and then it says nothing
    const side = to.startsWith('left') ? 'L' : 'R', name = side === 'L' ? 'left' : 'right';
    if (!page(S, side)) return say(`The ${name} MFCD is dark.`);
    if (to.endsWith('Long')) S.soi = side; else turnPage(S, side);
  };
  /* the field of view, and held: every sensor looks at the SPI. Aft: the TDC back into the velocity vector, and held: the pod to the steerpoint. Pages 164 and 224 */
  h.chinaHat = (sim, to) => {
    const S = sim.S; if (to === 'centre') return; const say = hat(S, 'chinaHat'), on = sensor(S); if (!S.tgp && !S.tdc && !S.mav) return say('Not needed in here.');
    if (to === 'fwd') {
      if (on === 'tgp') return podHats.field(S, say); if (on === 'mav') return mavHats.field(S, say);
      if (on === 'hud' && S.mav && page(S, 'R')) { put(S, 'R', 'mav'); S.soi = 'R'; return; }      // from the HUD that brings up the Maverick, and makes it the one of interest
      return say(S.mav ? `The field of view is that of the sensor of interest: ${S.tgp ? 'coolie hat LEFT, held, for the pod, or ' : 'coolie hat '}RIGHT, held, for the Maverick.` : 'The field of view is that of the sensor of interest, and the pod is not: coolie hat RIGHT, held.');
    }
    if (to === 'fwdLong') { if (S.tgp && S.tgp.on && S.spi === 'STPT') { podHats.steerpoint(S, placeOf(S, wayPoint(S)), say); if (S.pts) S.tgp.slaved = true; } else if (S.tgp) S.tgp.slaved = S.spi === 'TGP'; if (S.mav) mavHats.slave(S); return; }
    if (to === 'aft') { if (on === 'hud') S.tdc = null; else if (on === 'mav') mavHats.cage(S, say); else say('Not needed in here.'); return; }
    if (S.tgp) podHats.steerpoint(S, placeOf(S, wayPoint(S)), say); else say('There is no pod in this one.');
  };
  h.boat = (sim, to) => { if (sensor(sim.S) === 'mav') mavHats.boat(sim.S, to); else podHats.camera(sim.S, to); };                      // the camera of the pod with every other sensor of interest as well: page 155
  h.laser = (sim, to) => {
    const S = sim.S; S.fires = false; if (to !== 'on') return;
    if (laserReady(S) && !blind(S)) { S.fires = true; if (S.tgp && !S.tgp.latch) no(sim, 'LATCH is OFF: it fires only for as long as you hold the button. The control page of the pod has LATCH.'); return; }
    no(sim, S.sw.tgpPwr !== 'on' ? 'The laser does not fire: the pod has no power. TGP on the armament panel.' : S.sw.laserArm !== 'arm' ? 'The laser does not fire: LASER ARM is not at ARM.' : S.tgp && S.tgp.cold > 0 ? 'The laser does not fire: the pod is still warming up.' : !mfcdLit(S, podAt(S)) ? `The laser does not fire: the ${podAt(S) === 'L' ? 'left' : 'right'} MFCD is dark.` : 'The laser does not fire: the pod does not look. The button under A-G.'); sim.set('laser', 'off');
  };
  h.micSw = (sim, to) => {
    const S = sim.S; if (to === 'centre') return;
    if (to !== 'down') return no(sim, `That is the ${to === 'fwd' ? 'ARC-210' : 'VHF FM'}. The JTAC listens on UHF: mic switch DOWN.`);
    S.comm = 'uhf'; if (S.jtac) S.menuUp = S.t || .001;
  };
  return h;
}
/* a moment of it */
export function deskTick(sim) { const S = sim.S; hatTick(sim); if (S.sw.laser === 'on' && (!laserReady(S) || blind(S))) { S.fires = false; sim.set('laser', 'off'); } }
