/* ============================================================
   TESTS · KIT
   What the suites share: a page of instruments that remembers where each cut-out
   was painted, and somebody to work a checklist the way a student does.
   ============================================================ */
import { createSim } from '../src/core/sim.js';
import { createChecklist } from '../src/core/checklist.js';
import { createViews, OFF_PHOTO } from '../src/core/views.js';
import { holdOf, howTo, placard } from '../src/core/howto.js';

export function report() {
  let bad = 0;
  const ok = (m, cond, note = '') => {
    console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${m.padEnd(58)} ${note}`);
    if (!cond) bad++;
  };
  return { ok, get bad() { return bad; } };
}

/* ---------------- painting ----------------
   A canvas that draws nothing but keeps its transform and its clip boxes, so a point
   on a cut-out can be followed to where it lands on the photo. */
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

export function recorder() {
  let m = [1, 0, 0, 1, 0, 0], box = null, path = [];
  const kept = [], drawn = [];
  const own = {
    drawn, canvas: { width: 1, height: 1 }, globalAlpha: 1,
    save: () => kept.push([m, box]), restore: () => { [m, box] = kept.pop(); },
    setTransform: (...a) => { m = a; }, getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
    transform: (...a) => { m = mul(m, a); }, translate: (x, y) => { m = mul(m, [1, 0, 0, 1, x, y]); },
    scale: (x, y) => { m = mul(m, [x, 0, 0, y, 0, 0]); },
    rotate: a => { m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    beginPath: () => { path = []; }, rect: (x, y, w, h) => path.push([at(m, x, y), at(m, x + w, y + h)]),
    clip: () => { if (path.length === 1) { const [a, b] = path[0]; box = { x0: Math.max(a[0], box?.x0 ?? -1e9), y0: Math.max(a[1], box?.y0 ?? -1e9), x1: Math.min(b[0], box?.x1 ?? 1e9), y1: Math.min(b[1], box?.y1 ?? 1e9) }; } },
    drawImage: (img, sx, sy, sw, sh, x, y, w, h) => drawn.push({ img, sx, sy, sw, sh, x, y, w: w ?? sw, h: h ?? sh, m, box }),
    measureText: s => ({ width: String(s).length * 6 }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
  };
  return new Proxy(own, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
}

/* Just enough of a page for one instrument to be mounted on. */
export function fakePage() {
  const node = () => {
    let ctx = null;
    const cls = new Set();
    const n = { cls, kids: [], style: {}, dataset: {}, attrs: {}, textContent: '', width: 0, height: 0,
      set className(v) { v.split(' ').forEach(c => c && cls.add(c)); },
      classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c), toggle: (c, on) => on ? cls.add(c) : cls.delete(c) },
      setAttribute: (k, v) => { n.attrs[k] = v; }, appendChild: k => { n.kids.push(k); return k; }, insertBefore: k => { n.kids.unshift(k); return k; },
      querySelectorAll: () => [], getContext: () => ctx ??= recorder() };
    return n;
  };
  globalThis.document = { baseURI: 'http://x/', createElement: node, querySelector: node };
  globalThis.Image = class { set src(v) { this._src = v; queueMicrotask(() => this.onload && this.onload()); } get src() { return this._src; } };
}

/* An instrument as it would be on the page for this state of the jet. */
export async function painted(g, S) {
  const { mountInstrument } = await import('../src/core/instruments.js');
  const Z = 2;
  let it = mountInstrument(g);
  if (it.ready !== true) await new Promise(done => setTimeout(done, 0));
  it.render(S, Z);
  if (it.lost) throw new Error(g.id + ' did not draw');
  const drawn = it.node.kids[0].getContext().drawn;
  const photo = ([x, y]) => [x / Z + g.x, y / Z + g.y];
  const of = (name, kind = 'sprites') => {
    const s = g.art[kind][name];
    if (!s) throw new Error(g.id + ' has no cut-out called ' + name);
    return drawn.filter(d => d.sx === s[0] && d.sy === s[1] && d.sw === s[2] && d.sh === s[3]).map(d => ({ d, s }));
  };
  return {
    words: g.read ? g.read(S) : '',
    has: (name, kind) => of(name, kind).length > 0,
    /* where this point of a cut-out, given as it was in the photo, has gone to; `nth`
       for a needle that is used more than once, `kind` 'faces' for a piece of the dial */
    where(name, [x, y], nth = 0, kind) {
      const all = of(name, kind);
      if (!all.length) throw new Error(g.id + ' did not lay down ' + name);
      const { d, s } = all.at(nth);
      return photo(at(d.m, d.x + x - s[4], d.y + y - s[5]));
    },
    /* the top of what shows of a tape */
    top(name) {
      return Math.min(...of(name).map(({ d }) => photo([0, Math.max(at(d.m, d.x, d.y)[1], d.box ? d.box.y0 : -1e9)])[1]));
    },
  };
}
export const bearing = ([x0, y0], [x, y]) => Math.atan2(x - x0, y0 - y) * 180 / Math.PI;      // clockwise from the top
export const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

/* ---------------- working a checklist ----------------
   It knows only what the page shows a student: which control the step points at, and
   whether the step has ticked. Which way to move it is found by trying on a copy of
   the jet. Time runs in frames of `dt`, as it does in the browser. */
export function student(ac, proc, dt = 1 / 60) {
  const sim = createSim(ac), S = sim.S;
  S.rioSeat = proc.meta.crew === 'rio';
  proc.setup?.(sim);
  const K = createChecklist(sim, ac);
  K.procedure = proc;
  const done = () => K.sync();
  const said = [];
  sim.on((msg, kind) => said.push([kind, msg, S.t]));

  const frame = () => { sim.tick(dt); K.check(dt); };
  const target = (st, s) => {
    try { const pre = st.first && st.first(s); if (pre) return pre; return (typeof st.tgt === 'function' ? st.tgt(s) : st.tgt) || null; } catch (e) { return null; }
  };
  const met = (st, s) => { try { return !st.ack && !!st.done(s) && !(st.wait && st.wait(s)); } catch (e) { return false; } };

  /* what there is to press where the step points */
  function presses(t) {
    if (!t) return [];
    const [kind, id] = t.split(':');
    if (kind === 'comms') {
      const m = ac.menus[id], rows = Array.isArray(m) ? m : Object.values(m).flat();
      return rows.filter(r => r && r.act && (!r.when || r.when(S))).map(r => ({ say: t + ' ' + r.act, do: s => ac.radio(s, r.act) }));
    }
    if (kind === 'kb') return [{ say: t, do: s => {
      s.S.kb.open = id !== 'close';
      const n = ac.kneeboard ? ac.kneeboard.pages.findIndex(p => p.id === id) : -1;
      if (n >= 0) s.S.kb.page = n;
    } }];
    const c = ac.controls.find(x => x.id === t && x.states);
    if (c) {
      const fracs = c.stack === 'v' ? c.states.map((v, i) => (i + .5) / c.states.length) : [null];
      return fracs.flatMap(f => (f === null ? [1, -1] : [1]).map(d => ({ say: `${t} ${f === null ? d : 'cell ' + f.toFixed(2)}`, id: t, dir: d, do: s => s.click(t, d, f) })));
    }
    const g = ac.gauges.find(x => x.id === t);
    return g && g.hits ? g.hits(S).map(h => ({ say: t + ' track ' + h.id, do: s => ac.hook(s, h.id) })) : [];
  }

  /* On a copy of the jet: does this get the step any further within so many seconds? */
  function helps(st, act, seconds, tick) {
    const copy = createSim(ac);
    copy.S = structuredClone(S);
    const now = target(st, S), bad = S.faults.length;
    act?.(copy);
    const got = () => met(st, copy.S) || target(st, copy.S) !== now;
    if (got()) return copy.S.faults.length === bad;
    for (let t = 0; t < seconds; t += tick) {
      copy.tick(tick);
      if (copy.S.faults.length > bad) return false;           // too soon, and the note would have said so
      if (got()) return true;
    }
    return false;
  }
  /* the way to turn a switch, when one press is not enough to see it */
  function towards(st, id, secs, tick) {
    const c = ac.controls.find(x => x.id === id && x.states);
    if (!c) return null;
    const go = (d, n) => s => { while (n--) s.click(id, d); };
    for (let n = 1; n < c.states.length; n++)
      for (const d of [1, -1]) if (helps(st, go(d, n), secs, tick)) return d;
    return null;
  }
  const changes = act => {
    const copy = createSim(ac);
    copy.S = structuredClone(S);
    const was = JSON.stringify(copy.S);
    act(copy);
    return JSON.stringify(copy.S) !== was;
  };

  /* A switch that has to go back where it was, after a step that needed it elsewhere. */
  function putBack() {
    if (!K.astray()) return null;
    const id = K.target(), c = ac.controls.find(x => x.id === id);
    K._want = null;
    const w = K.wants(), d = w && w.dir || 1, f = c.stack && w ? (c.states.indexOf(w.to) + .5) / c.states.length : null;
    return { say: 'back: ' + id, do: s => s.click(id, d, f) };
  }
  function next(st, made) {
    const back = putBack();
    if (back) return back;
    const t = target(st, S), all = presses(t);
    if (helps(st, null, 1.5, .05)) return null;
    for (const p of all) if (helps(st, p.do, 1.5, .05)) return p;
    // the step says that there is nothing to press while it waits, and the page points at nothing
    if (K.rests(st)) return null;
    const turn = (secs, tick) => { const way = t && towards(st, t, secs, tick); return way && (all.find(p => p.dir === way) || all[0]); };
    let p = turn(1, .05);
    if (p) return p;
    if (helps(st, null, 200, .1)) return null;
    if (p = turn(90, .1)) return p;
    for (const p of all) if (helps(st, p.do, 200, .1)) return p;
    if (helps(st, null, 700, .25)) return null;
    // a call or two on the radio for one step: the ones that do something, once each
    const fresh = all.filter(p => /^comms/.test(p.say) && !made.has(p.say) && changes(p.do));
    if (fresh.length) return fresh.find(p => all.some(q => q !== p && helps(st, x => { p.do(x); q.do(x); }, 1.5, .05))) || fresh[0];
    // a key that is wanted twice running: pressing it changes nothing you can point at
    if (ac.controls.some(c => c.id === t && c.kind === 'push')) return all[0];
    // nor does a sprung hat that steps through a list, nor a switch the step has a `way` for: as the page says, again and again
    if (ac.controls.some(c => c.id === t && (c.spring || st.way) && c.states)) { K._want = null; const w = K.wants(); return w && w.dir ? all.find(p => p.dir === w.dir) : undefined; }
  }

  /* Run it to the end, or until nothing it points at does any good. `watch` sees every
     frame. Returns the steps, and how it went with each. */
  function run({ watch, limit = 2400, pause = .4 } = {}) {
    const log = proc.steps.map(() => ({ t: null, took: 0, presses: [], stuck: false }));
    const hints = [];                                       // where the page would have sent you the wrong way
    let wait = 0;
    K.check(0);
    while (!done().every(Boolean) && S.t < limit) {
      const i = K.curStep, st = proc.steps[i], l = log[i];
      if (l.t === null) { l.t = S.t; wait = pause; }
      if (wait <= 0) {
        const p = st.ack ? putBack() : next(st, new Set(l.presses));
        if (p) {
          // the page says which way a switch goes: is that the way that works?
          const c = p.dir && ac.controls.find(c => c.id === p.id);
          if (c && c.states.length > 2 && !c.stack && !/cycle|rotate|full turn/i.test(st.t + st.note)) {   // out and back is two ways
            K._want = null;                                 // it holds an answer for two real seconds
            const says = K.wants();
            if (!says) hints.push(`#${i + 1} ${p.id}: no hint`);
            else if (says.dir && says.dir !== p.dir && !helps(st, s => { for (let n = says.n; n--;) s.click(p.id, says.dir); }, 200, .1)) hints.push(`#${i + 1} ${p.id}: says ${says.dir > 0 ? 'up' : 'down'}`);
          }
          l.presses.push(p.say); p.do(sim); wait = pause;
        }
        else { if (st.hold === 0) K.confirm(); wait = p === undefined ? 5 : 1; }
        // nothing it points at has done any good for two minutes, or it is going round in circles
        l.lost = p === undefined ? (l.lost || 0) + 5 : 0;
        if (l.lost > 120 || l.presses.length > 60) { l.stuck = true; break; }
      }
      wait -= dt;
      frame();
      l.took = S.t - l.t;
      watch?.(S, K.curStep, proc.steps[K.curStep]);
    }
    return { ok: done().every(Boolean), at: K.curStep, log, said, hints };
  }
  return { sim, S, K, run, frame, target, said };
}

/* ---------------- somebody who can read ----------------
   Does what the line under the step says, word for word, and nothing else. */
const lever = (ac, c) => (c.place || (OFF_PHOTO[ac.id] || {})[c.id] || [])[2] || 'bat';
export function views(ac, sim) {
  const V = createViews(sim, ac);
  V.levers = ac.controls.filter(c => c.tray || c.peek).map(c => ({ c, kind: lever(ac, c), spots: [] }));
  return V;
}
/* `hand` is a mouse, or a finger with the way its taps go: { touch, tap }. Gives back what
   it was told, nothing if there was nothing to do yet, and `no` if it did not work. A page
   that is running has a frame between one click and the next: that is `beat`. */
export function obey(ac, K, V, hand, beat = () => {}) {
  const { sim } = K, S = sim.S, st = K.current(), id = K.target(), c = ac.controls.find(x => x.id === id);
  const kind = lever(ac, c), own = typeof st.how === 'function' ? st.how(S) : st.how;
  const says = howTo(K, { ...hand, knob: x => lever(ac, x) === 'press' }).replace(/^(You moved this|First, .+?)\. /, '');
  if (!says || /^(Not yet|It was at)/.test(says)) return {};
  const way = /^(?:(Left-click|Click|Tap)|(Right-click)|Press (Up|Down), then tap) it(?: (twice|(\d+) times))?(?: to (.+?))?( first)?\.$/.exec(says);
  if (says === own || holdOf(c, S) || says === 'Press it.') sim.click(id, 1);
  else if (way) {
    if (way[3]) hand.tap = way[3] === 'Up' ? 1 : -1;
    const d = way[2] ? -1 : hand.touch ? hand.tap : 1;
    for (let n = way[4] === 'twice' ? 2 : +way[5] || 1; n--;) { sim.click(id, d); if (n) beat(); }
    if (way[6] && placard(c, S.sw[id]) !== way[6]) return { says, no: `"${says}" leaves ${id} at ${placard(c, S.sw[id])}` };
  } else {
    const to = /^Press (.+)\.$/.exec(says)?.[1], k = c.states.findIndex(v => placard(c, v) === to);
    if (c.stack && k >= 0) sim.click(id, 1, (k + .5) / c.states.length);
    else if (c.tray && k >= 0) V.moveLever(id, c.states[k]);
    else if (to && (c.pb && to === c.says(S) || c.name.startsWith(to)) && c.kind === 'push') sim.click(id, 1);
    else return { says, no: `"${says}" names nothing on ${id}` };
    if ((c.stack || c.tray) && S.sw[id] !== c.states[k] && !c.spring && kind !== 'modes' && kind !== 'press') return { says, no: `"${says}" leaves ${id} at ${placard(c, S.sw[id])}` };
  }
  return { says };
}
/* Every position of a switch a student can click it to from here: the clicks, and the jet a
   moment after them. */
export function askew(ac, S, c, tick) {
  const out = [], had = new Set([S.sw[c.id]]);
  const tries = c.stack ? c.states.map((v, k) => [[1, (k + .5) / c.states.length]]) : [1, -1].flatMap(d => c.states.slice(1).map((v, k) => Array(k + 1).fill([d, null])));
  for (const clicks of tries) {
    const sim = createSim(ac);
    sim.S = structuredClone(S);
    clicks.forEach(([d, f]) => sim.click(c.id, d, f));
    const v = sim.S.sw[c.id];
    if (had.has(v)) continue;
    had.add(v);
    sim.tick(tick);
    out.push({ v, clicks, S: sim.S });
  }
  return out;
}
