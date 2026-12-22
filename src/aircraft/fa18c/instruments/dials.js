const TAPE_CH = { l: 0, r: 0, w: 0 };   // no vertical tapes on this jet

const n0 = v => Math.round(v);
const pad = (v, n) => String(n0(v)).padStart(n, '0');

/* Zulu-ish clock, driven by the sim's own elapsed time so it ticks while you
   sit there and resets with the procedure. */
function clock(s) {
  const t = Math.floor(s.t);
  return `${pad((8 + Math.floor(t / 3600)) % 24, 2)}:${pad(Math.floor(t / 60) % 60, 2)}:${pad(t % 60, 2)}`;
}

/* The IFEI is dead until the battery is on: every window reads blank, which is
   what the drawing now shows underneath. */
const on = s => !!s.power;

/* Elapsed time, the second line under TIME — what the ET button runs. */
function et(s) {
  const t = Math.floor(s.t);
  return `${pad(Math.floor(t / 60) % 60, 2)}:${pad(t % 60, 2)}`;
}

/* Oil pressure is not separately modelled — it is a function of engine speed on
   a real one too, roughly 40 psi at motoring and a little over 100 at idle, and
   a window reading a live number that tracks the engine teaches more than a
   window reading nothing. */
const oil = e => (e.n2 <= 0 ? 0 : 38 + e.n2 * 1.05);

export const gauges = [
  { id:'dgStbyAlt', view:'front', kind:'chip', solid:true, x:1195, y:664, w:44, h:16, name:'STANDBY ALTIMETER',
    read: s => `${n0(s.air.alt)} FT` },
  { id:'dgStbyAsi', view:'front', kind:'chip', x:1110, y:677, w:44, h:15, name:'STANDBY AIRSPEED',
    read: s => `${n0(s.air.ias)} KT` },
  { id:'ndBrake', view:'front', kind:'needle', x:287, y:999, w:80, h:80,
    name:'BRAKE PRESSURE NEEDLE',
    read: s => s.brakePsi, min: 0, max: 4000, a0: -54, a1: 32 },
  { id:'ndHyd', view:'front', kind:'needle', x:1388, y:945, w:72, h:74,
    name:'HYDRAULIC PRESSURE NEEDLE',
    read: s => (s.hyd.a + s.hyd.b) / 2, min: 0, max: 5000, a0: 80, a1: 388 },
];
