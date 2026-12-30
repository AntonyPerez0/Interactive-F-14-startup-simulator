/* ============================================================
   F-16C VIPER · THE JDAM
   A bomb that flies by itself to a place it is given while weapon release is held: its page, its control page, and what lets it go. From Chuck's F-16C guide, pages 495-508.
   That it needs power, starts up and has PRE and VIS it shares with the CBU-105: kit(S) in strike.js. When it goes is release() of kit/ground.js, with `gives`. The marks on the HUD are in
   instruments/bombsight.js, the page is painted in instruments/glass.js.

   S.g.jd  on, t, mode, cntl   its power, seconds since, 'PRE' or 'VIS', and the control page is up
           ad, fuze, fd        seconds until the fuze is armed; 'AIR', 'GND' or 'GND DLY'; and the delay after the hit, by its place in DELAYS
           ang, az, vel        how it comes down on him, degrees and ft/s. They are kept and shown; in the trainer it always comes down steeply
           sta                 the station that goes next, if there is one on it
           hits                S.t when it hits, for the clock on the HUD
   ============================================================ */
import { find, FT, range, release } from '../kit/ground.js';
import { awake, countdown, kit, STORE_PAGES, type, wcMode } from './strike.js';

/* page 497 */
const ARMS = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 14, 21, 25], FUZES = ['AIR', 'GND', 'GND DLY'];
const DELAYS = { GND: [0, 5, 15, 25, 45, 60, 90, 180, 240], 'GND DLY': [.25, .5, .75, 1, 4, 8, 12, 16, 20, 24] };
const next = (L, v) => L[(L.indexOf(v) + 1) % L.length], delay = S => DELAYS[S.g.jd.fuze]?.[S.g.jd.fd] ?? 0, late = S => S.g.jd.fuze === 'GND DLY';
/* those that still have one, and the one that goes next: 3, unless the button on the stick has taken the other */
export const hung = S => S.stores.stations.filter(s => s.kind === S.stores.sel && s.left > 0).map(s => s.no);
export const station = S => { const L = hung(S); return L.includes(kit(S)?.sta) ? kit(S).sta : L[0] || 0; };
/* the button on the stick takes the other station: page 496 */
export const otherStation = S => { const L = hung(S); if (L.length) kit(S).sta = next(L, station(S)); };
/* it is off its station, and with more than one on it the other side is next. { no, side }, or null if none was left */
export function takeOne(S) { const s = S.stores.stations.find(q => q.kind === S.stores.sel && q.left > 0 && q.no === station(S)); if (!s) return null; s.left--; if (s.left) otherStation(S); return { no: s.no, side: s.side }; }

STORE_PAGES.jdam = {
  words(S) {
    const J = S.g.jd; if (J.cntl) return { 2: '', 5: '*CNTL', 6: 'IMP ANG|' + J.ang, 7: 'IMP AZ|' + J.az, 8: 'IMP VEL|' + J.vel, 17: J.fuze, 18: J.fuze === 'AIR' ? '' : `FD ${delay(S)}${late(S) ? 'HR' : 'MSEC'}`, 19: `AD ${J.ad}SEC`, 20: 'PROF|1' };
    return { 5: 'CNTL', 7: J.on ? 'PWR|ON' : 'PWR|OFF', 8: awake(S) ? '' : 'BIT', 20: 'PROF|1' };
  },
  keys(S) {
    const J = S.g.jd, turn = () => { J.cntl = !J.cntl; }; if (!J.cntl) return { 2: () => wcMode(S, J.mode === 'VIS' ? 'PRE' : 'VIS'), 5: turn, 7: () => { J.on = !J.on; J.t = 0; } };
    return { 5: turn, 6: type('ang', 'IMPACT ANGLE', 2), 7: type('az', 'IMPACT AZIMUTH', 3, '', true), 8: type('vel', 'IMPACT VELOCITY', 4), 17: () => { J.fuze = next(FUZES, J.fuze); J.fd = 0; }, 19: () => { J.ad = next(ARMS, J.ad); }, ...(J.fuze === 'AIR' ? {} : { 18: () => { J.fd = (J.fd + 1) % DELAYS[J.fuze].length; } }) };
  },
  step: otherStation,
  data(S) { const J = S.g.jd; return { jd: { cntl: J.cntl ? 1 : 0, wakes: countdown(S), sta: { at: station(S), all: hung(S) }, says: [`AD ${J.ad.toFixed(2)}SEC`, `FD ${delay(S).toFixed(2)}${J.fuze === 'AIR' ? '' : late(S) ? 'HR' : 'MSEC'}`, `IMP ANG ${J.ang}\u00b0`, `IMP AZ ${J.az}\u00b0`, 'IMP VEL ' + J.vel] } }; },
  read: S => `${S.g.jd.fuze}, IMP ANG ${S.g.jd.ang}, station ${station(S)}`,
};

/* The button is held for so long until it has been given its place. The seconds are the trainer's own */
const GIVES = 1.5, SLEEPS = 'The fuze was at GND DLY: it lies there, and goes off only hours later. Set GND.';
/* held: what holding() says. aim: the place. o: what drop() is to have besides. The number of the stick, once it has gone. A JSOW goes the same way, jsow.js */
export function letGps(S, dt, held, aim, zone, o) {
  const s = S.stores.stations.find(q => q.no === station(S)), q = release(S, dt, held, { kind: S.stores.sel, aim, zone, gives: GIVES, side: s ? s.side : 1, ...o }); if (!q || !q.went) return 0;
  for (let i = 0; i < (o.n || 1); i++) takeOne(S); kit(S).hits = S.t + q.fall; return q.went;
}
export function letJdam(S, dt, held, aim, zone) {
  const id = letGps(S, dt, held, aim, zone, { arm: S.g.jd.ad, ...(late(S) ? { fuze: 'safe' } : {}) }); if (id && late(S) && S.strike.sticks[id]) S.strike.sticks[id].but = SLEEPS; return !!id;
}
/* Why it cannot get there from here, whenever the button is pressed: '' if it can, or will. He himself may be far ahead still, with the wrong steerpoint up or another place designated */
export function outOf(S, aim, zone) {
  const r = aim && range(S, aim); if (!r || r.x / FT >= zone.min && r.along >= 0) return ''; const o = find(S, S.strike.at), t = range(S, o);
  if (Math.hypot(aim.n - o.n, aim.e - o.e) < 2 * FT || t.along < 0 || t.x / FT < zone.min) return 'Nothing leaves: he is too close now, and it cannot get down to him any more. You come round for another run.';
  return S.strike.mark ? 'Nothing leaves: the place that is designated lies behind you. TMS DOWN lets go of it.' : `Nothing leaves: steerpoint ${S.nav.no} is up, and it lies behind you. The arrows change it: look at the DED.`;
}
/* the switches of its page, for the list in runs.js: '' when it is right. `to`: as front() there, the way to that button from whatever the page shows */
export const JDAMNEED = { gnd: (S, to) => kit(S) !== S.g.jd || S.g.jd.fuze === 'GND' ? '' : S.g.jd.cntl ? to('osbR17') : to('osbR5') };
