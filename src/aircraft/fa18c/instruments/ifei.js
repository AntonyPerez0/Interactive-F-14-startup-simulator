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
  { id:'scIfei', view:'front', kind:'screen', x:598, y:554, w:192, h:121,
    name:'IFEI', led: true, lit: s => s.power },
  { id:'dgRpmL', view:'front', kind:'chip', bare:true, x:602, y:557, w:26, h:14,
    name:'RPM % L', read: s => on(s) ? n0(s.eng.L.n2) : '' },
  { id:'dgRpmR', view:'front', kind:'chip', bare:true, x:648, y:557, w:26, h:14,
    name:'RPM % R', read: s => on(s) ? n0(s.eng.R.n2) : '' },
  { id:'dgEgtL', view:'front', kind:'chip', bare:true, x:600, y:572, w:28, h:14,
    name:'EGT °C L', read: s => on(s) ? n0(s.eng.L.egt) : '' },
  { id:'dgEgtR', view:'front', kind:'chip', bare:true, x:650, y:572, w:28, h:14,
    name:'EGT °C R', read: s => on(s) ? n0(s.eng.R.egt) : '' },
  { id:'dgFfL', view:'front', kind:'chip', bare:true, x:602, y:587, w:26, h:13,
    name:'FUEL FLOW L', read: s => on(s) ? n0(s.eng.L.ff / 100) : '' },
  { id:'dgFfR', view:'front', kind:'chip', bare:true, x:650, y:587, w:27, h:13,
    name:'FUEL FLOW R', read: s => on(s) ? n0(s.eng.R.ff / 100) : '' },
  { id:'dgOilL', view:'front', kind:'chip', bare:true, x:609, y:647, w:21, h:13,
    name:'OIL PRESS L', read: s => on(s) ? n0(oil(s.eng.L)) : '' },
  { id:'dgOilR', view:'front', kind:'chip', bare:true, x:652, y:647, w:21, h:13,
    name:'OIL PRESS R', read: s => on(s) ? n0(oil(s.eng.R)) : '' },
  { id:'dgFuelT', view:'front', kind:'chip', bare:true, x:726, y:559, w:46, h:14,
    name:'FUEL TOTAL', read: s => on(s) ? n0(s.fuel) : '' },
  { id:'dgFuelI', view:'front', kind:'chip', bare:true, x:726, y:577, w:46, h:14,
    name:'FUEL INTERNAL', read: s => on(s) ? n0(s.fuel) : '' },
  { id:'dgBingo', view:'front', kind:'chip', bare:true, x:745, y:603, w:28, h:14,
    name:'BINGO', read: s => on(s) ? n0(s.bingo) : '' },
  { id:'dgClock', view:'front', kind:'chip', bare:true, x:727, y:631, w:52, h:14,
    name:'CLOCK', read: s => on(s) ? clock(s) : '' },
  { id:'dgEt', view:'front', kind:'chip', bare:true, x:729, y:646, w:49, h:14,
    name:'ELAPSED TIME', read: s => on(s) ? et(s) : '' },
];
