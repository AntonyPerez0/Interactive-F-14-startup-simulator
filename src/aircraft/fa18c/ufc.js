/* ============================================================
   F/A-18C · WHAT IS IN THE UP FRONT CONTROL
   Only one function at a time, and the last one asked for wins; asking for the
   same one again clears it. The switches cannot say which came last, so that is
   kept here, along with what has been typed, what has been entered and what has
   been turned on. The windows are drawn in instruments/ifei-ufc.js.
   ============================================================ */
const PAGES = { ufcAP: 'ap', ufcIFF: 'iff', ufcTCN: 'tcn', ufcILS: 'ils', ufcDL: 'dl', ufcBCN: 'bcn' };
const KEYS = ['ufcClr', 'ufcKeypad', 'ufcEnt'];
const TYPED = { comm1: '127500', comm2: '127500', tcn: '74', ils: '11', dl: '8' };
const IDS = [...Object.keys(PAGES), ...KEYS, 'comm1Vol', 'comm2Vol', 'ufcOnOff', 'ufcOsb'];
export const pulled = (sw, id) => sw[id] === 'up';

function fresh(S) {
  const flying = S.air.ias > 60;                      // up here somebody has already set it all up
  return { was: null, page: null, typed: null,
           on: { iff: flying, tcn: flying, ils: flying, dl: flying, bcn: false },
           value: { comm1: '305000', comm2: '305000', tcn: '1', ils: '1', dl: '' } };
}

/* For the checklists, which must only look: they try switches out on copies that share it. */
export const ufcNow = S => S.ufc || fresh(S);

/* Takes in whatever has been pressed since the last time. */
export function ufc(S) {
  const m = S.ufc || (S.ufc = fresh(S)), sw = S.sw, was = m.was;
  const hit = id => was ? was[id] !== sw[id] : !['out', 'down'].includes(sw[id]);
  const show = p => { m.page = p; m.typed = null; };
  for (const id in PAGES) if (hit(id)) {
    const second = id === 'ufcDL' ? sw[id] === 'out' : m.page === PAGES[id];     // D/L steps through two links
    show(second ? null : PAGES[id]);
  }
  for (const k of ['comm1', 'comm2']) if (hit(k + 'Vol')) show(pulled(sw, k + 'Vol') ? k : m.page === k ? null : m.page);
  /* the D/L button lets go of ON/OFF by itself, which nobody pressed */
  if (hit('ufcOnOff') && !(was && hit('ufcDL')) && m.page in m.on) m.on[m.page] = !m.on[m.page];
  if (hit('ufcClr')) m.typed = '';
  if (hit('ufcKeypad') && TYPED[m.page]) m.typed = TYPED[m.page];
  if (hit('ufcEnt') && m.typed) { m.value[m.page] = m.typed; m.typed = null; }
  m.was = Object.fromEntries(IDS.map(id => [id, sw[id]]));
  return m;
}
