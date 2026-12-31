/* ============================================================
   CORE · HOW TO
   The line that says what to do to a switch: which click, how many of
   them, and where it ends up. It is meant to be done word for word, and
   tests/hints.mjs does just that.

   A step can say it better itself: `how` is a string, or a function of S
   that returns one or nothing. A plain string only speaks for the step's own
   target, not for a control that has to be put right first.
   ============================================================ */

/* What is printed at a position: 'SW · Sidewinder' is SW on the panel, and the
   rest is for the tooltip. A dash is a button at rest, which prints nothing. */
export const legend = (c, st) => String((c.lab && c.lab[st]) ?? st);
export const placard = (c, st) => legend(c, st).split(' \u00b7 ')[0];

/* A button the jet only answers to when it is held: for how many seconds. */
export const holdOf = (c, S) => (typeof c.holdFor === 'function' ? c.holdFor(S) : c.holdFor) || 0;

export const titled = c => c.name.replace(/\s*\([^)]*\)\s*$/, '');

/* `touch` is a finger, which has no right button: `tap` is the way its taps go
   now, 1 up or -1 down. `knob` is a lever under the photo with a button and no
   positions to press. */
export function howTo(K, { touch = false, tap = 1, knob = () => false } = {}) {
  const S = K.sim.S, st = K.current(), id = K.target();
  const c = K.ac.controls.find(x => x.id === id);
  if (K.already || !c || !c.states || K.rests(st)) return '';               // nothing is to be pressed while a step says that it waits
  const out = K.astray(), says = () => order(K, c, { touch, tap, knob });
  if (out) return 'You moved this. ' + (K.wants() || c.sets ? says() : 'It was at ' + placard(c, out.value) + '.');
  const pre = st.first && st.first(S);
  const own = typeof st.how === 'function' ? st.how(S) : pre ? '' : st.how;
  if (own) return own;
  // the step is about another switch, so this one is named
  const to = says(), it = titled(c), main = typeof st.tgt === 'function' ? st.tgt(S) : st.tgt;
  return to && pre && pre !== main && !to.includes(it) ? 'First, ' + it + '. ' + to : to;
}

function order(K, c, { touch, tap, knob }) {
  const S = K.sim.S;
  const held = holdOf(c, S);
  if (held) return 'Press and hold it for ' + (held === 1 ? '1 second.' : held + ' seconds.');
  const w = K.wants(), to = w ? placard(c, w.via) : '';
  const named = to && to !== '\u2014' && to !== '\u2013' && !w.stays;
  if (c.sets || c.kind === 'push' && c.states.length < 3) return 'Press ' + (c.pb && c.says(S) || titled(c) || 'it') + '.';
  if (!w) return K.tooSoon() ? 'Not yet. The step says when.' : '';
  if (c.tray) return knob(c) || !named ? 'Press it.' : 'Press ' + placard(c, w.to) + '.';
  if (c.stack) return 'Press ' + placard(c, w.to) + '.';
  // the way there may be round a corner: only the first part of it is said, then the next
  const end = (w.n > 1 ? ' ' + w.times : '') + (named ? ' to ' + to : '') + (w.via === w.to ? '.' : ' first.');
  if (!w.dir) return (touch ? 'Tap' : 'Click') + ' it' + end;
  if (!touch) return (w.dir > 0 ? 'Left-click' : 'Right-click') + ' it' + end;
  return (w.dir === tap ? 'Tap it' : 'Press ' + (w.dir > 0 ? 'Up' : 'Down') + ', then tap it') + end;
}
