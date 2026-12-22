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
  { id:'scDdiL', view:'front', kind:'screen', x:517, y:235, w:222, h:221,
    name:'LEFT DDI',  lit: s => s.power && s.sw.ddiLBright !== 'off' },
  { id:'scDdiR', view:'front', kind:'screen', x:1143, y:234, w:220, h:217,
    name:'RIGHT DDI', lit: s => s.power && s.sw.ddiRBright !== 'off' },
  { id:'scAmpcd', view:'front', kind:'screen', x:839, y:588, w:209, h:209,
    name:'AMPCD', lit: s => s.power && s.sw.ampcdBright !== 'off' },
  { id:'dgIns', view:'front', kind:'chip', x:841, y:779, w:205, h:17, name:'INS ALIGNMENT',
    read: s => !s.power ? ''
             : !s.ins.mode ? 'INS  OFF'
             : s.ins.complete ? 'GRND QUAL   OK'
             : `GRND QUAL   ${Math.max(0, n0(s.insLeft(s)))}` },
];
