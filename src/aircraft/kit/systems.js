/* ============================================================
   JET KIT · SYSTEMS
   What the drawn jets have in common: a battery and generators, one
   or two engines that crank, light and settle, hydraulics, things
   that take time (alignments, warm-ups, tests), warning lamps and
   springs. A jet's own systems.js says which switch does what, as
   small functions of the state, and calls makeSystems().

   makeSystems({
     power:   S => bool            anything alive on battery, ground power or a generator
     engines: [{ key:'L',          'L' and 'R', or one engine called 'E'
        crank: S => bool           is the starter turning it?
        fuel:  S => bool           throttle or fuel lever out of cut-off
        spark: S => bool           ignition, if it has a switch of its own
        lever: S => 0..1           0 idle, 1 full dry power        burner: S => bool
        motor, lightMin, idle, mil          % rpm; `full` turns % into the dial's own figure
        spool, toIdle              seconds to motoring speed, and from light-off to idle
        egt:[light-off peak, idle, full, burner]   ff:[idle, full, burner] lb/h (or kg/h)
        genAt                      % at which the generator picks up }]
     genOn:   (S, key) => bool     generator switch, if there is one
     latch:   { jfs:{ on: S => …, off: S => … } }      kept in S.on.jfs
     timers:  { align:{ need: 240, run: S => …, clear: S => … } }   kept in S.tm.align { t, need, ok }
     align:   'align'              which of the timers is the alignment, for the page's countdown
     hyd:     { a:['L', 3000], b:['R', 3000] }   pressure with that engine at idle
     lamps:   { id: S => bool }    warning lamps; warn: ids that are cautions, for the strip
     master:  { on:[ids], reset:'switch id' }
     springs: { id:{ to:'off', after: 2 } }     a held switch: back by itself. `to` may be a function of S
     stays:   { id: S => bool }    a push button that stays in for as long as this says, without a finger on it: a release that is held until the computer lets the bomb go
     quick:   (S, id) => bool      a push button that is pressed again while it is still in from the last press: where this says so that is a new press, for keypads and for what is pressed
                                   until something is up. Else the second press only lets it out
     gear:    S => bool   flaps: S => 0..1   gearTime
     fuel:    lb (or kg) on board. In the air no more than three tenths of it are burned, however long a drill is left alone (S.spare is what stays): nobody comes back to a jet whose engines stand
     on:      { switchId(sim, to) { … } }        anything else a switch sets off
     tick:    (sim, dt, dtReal) => …             and anything else that goes on
     radio:   { act(sim) { … } }                 the menus
     flight:  { switch: position }  running: { … }     how it is found in the air, or with engines running
     hear:    S => ({ … })          what the page cannot see for itself of what there is to hear: core/sound-state.js
     seeker:  S => 'growl' | 'lock' | 'held' | null       a heat seeker in the headset: looking, seeing something, uncaged on it if that sounds different, or not to be heard
     marks:   S => ({ box, pipper, sees })       where the HUD has its box, its gun pipper and its seeker circle, { x, y } degrees of the gun cross
                                                 as kit/fight.js counts, null for one that is not shown. The HUD draws from this, and tests/fight.mjs checks it
   })

   A push button that is not a `latch` lets itself out again after a second.
   When it was last pressed is in S.did[id].
   ============================================================ */
import { clamp, runDown } from '../../core/sim.js';
import { parked } from '../../core/flight.js';

const toward = (v, to, by) => v + clamp(to - v, -by, by);
const OUT_AFTER = 1.2;                       // real seconds a button stays in

export function makeSystems(cfg) {
  const keys = cfg.engines.map(e => e.key);
  const need = (t, S) => typeof t.need === 'function' ? t.need(S) : t.need;
  let buttons = [];                          // the jet's push buttons, told by index.js
  let own = false;                           // it is let out by itself, not by a second press

  function initState(S, sw) {
    const eng = {};
    for (const e of cfg.engines) eng[e.key] = { n2: 0, rpm: 0, egt: 15, ff: 0, oil: 0, lit: false, gen: false, started: false, ab: false };
    /* The page adds up a left and a right engine. A single one is both. */
    if (!eng.L) eng.L = eng.R = eng[keys[0]];
    Object.assign(S, {
      power: false, gen: false, eng,
      hyd: Object.fromEntries(Object.keys(cfg.hyd || {}).map(k => [k, 0])),
      on: Object.fromEntries(Object.keys(cfg.latch || {}).map(k => [k, false])),
      tm: Object.fromEntries(Object.entries(cfg.timers || {}).map(([k, t]) => [k, { t: 0, need: 1, ok: false }])),
      ins: { complete: false },
      did: {}, held: {}, call: {},
      fuel: cfg.fuel || 5000, spare: 0,
      gear: 1, flaps: 0, chocks: true,
      warn: {}, caution: { masterCaution: false }, ack: {},
      air: parked(cfg.air),
      ...(cfg.state ? cfg.state() : {}),
    });
    for (const id of Object.keys(cfg.lamps || {})) S.caution[id] = false;
    step({ S, set() {}, emit() {}, fault() {} }, 0, 0);
  }

  function onChange(sim, id, to) {
    const S = sim.S;
    if (to === 'out' && !own && cfg.quick && buttons.includes(id) && !cfg.stays?.[id]?.(S) && cfg.quick(S, id)) { cfg.on?.[id]?.(sim, to); sim.set(id, 'in'); return; }
    if (to === 'in') S.did[id] = S.t;
    S.held[id] = 0;
    if (cfg.master && id === cfg.master.reset && to === 'in') for (const k of cfg.master.on) S.ack[k] = !!S.caution[k];
    cfg.on?.[id]?.(sim, to);
  }

  function engine(S, e, dt) {
    const x = S.eng[e.key], { idle = 60, mil = 100, motor = 22, lightMin = 12, spool = 10, toIdle = 25 } = e;
    const turning = !!e.crank(S), fed = !!e.fuel(S) && S.fuel > 0;
    if (turning && x.n2 > lightMin * .8) x.started = true;
    /* Once it has been started it only wants its fuel and its spark. Shut a running engine
       off by mistake, open it again and it comes back by itself: a checklist trainer has
       to have a way back, and the page has said what to put back. */
    x.lit = fed && x.started && (x.lit || (x.n2 >= lightMin || !turning) && (!e.spark || !!e.spark(S)));
    const lever = clamp(e.lever ? e.lever(S) : 0, 0, 1);
    x.ab = x.lit && !!(e.burner && e.burner(S));
    const want = x.lit ? idle + (mil - idle) * lever : turning ? motor : 0;
    /* up at a steady pace and easing in at the end, down slowly by itself */
    const pace = x.lit ? (x.n2 < idle - .5 ? (idle - lightMin) / toIdle : 14) : turning ? motor / spool : 0;
    x.n2 = pace ? toward(x.n2, want, Math.min(pace, Math.max(.6, Math.abs(want - x.n2) * 1.2)) * dt) : runDown(x.n2, dt);
    x.rpm = x.n2 / 100 * (e.full || 100);
    const [peak, at, top, burn] = e.egt || [600, 400, 700, 750], [fi, fm, fb] = e.ff || [900, 7000, 24000];
    const up = clamp((x.n2 - idle) / Math.max(1, mil - idle), 0, 1);
    const hot = !x.lit ? 15 + x.n2 * .6 : x.n2 < idle - 2 ? peak * clamp(.45 + x.n2 / idle * .55, 0, 1) : x.ab ? burn ?? top : at + (top - at) * up;
    x.egt += (hot - x.egt) * Math.min(1, (x.lit ? .35 : .08) * dt);
    const flow = !x.lit ? 0 : x.ab ? fb ?? fm : x.n2 < idle ? fi * clamp(x.n2 / idle, .3, 1) : fi + (fm - fi) * up ** 1.6;
    x.ff = toward(x.ff, flow, fm * .5 * dt);
    x.oil = clamp(x.n2 / idle, 0, 1) * (e.oil || 40) * (1 + up * .3);
    x.gen = x.lit && x.n2 >= (e.genAt ?? idle * .85) && (!cfg.genOn || !!cfg.genOn(S, e.key));
    S.fuel = Math.max(S.fuel >= S.spare ? S.spare : 0, S.fuel - x.ff / 3600 * dt);
  }

  function step(sim, dt, real) {
    const S = sim.S, C = S.caution;
    for (const e of cfg.engines) engine(S, e, dt);
    S.gen = keys.some(k => S.eng[k].gen);
    S.power = !!cfg.power(S);
    for (const [k, [from, psi]] of Object.entries(cfg.hyd || {}))
      S.hyd[k] = toward(S.hyd[k], psi * clamp(S.eng[from].n2 / 45, 0, 1), psi * .5 * dt);
    for (const [k, l] of Object.entries(cfg.latch || {}))
      S.on[k] = l.off && l.off(S) ? false : S.on[k] || !!l.on(S);
    for (const [k, t] of Object.entries(cfg.timers || {})) {
      const m = S.tm[k];
      m.need = need(t, S);
      if (t.clear && t.clear(S)) { m.t = 0; m.ok = false; }
      else if (!m.ok && t.run(S)) { m.t += dt; if (m.t >= m.need) { m.t = m.need; m.ok = true; } }
      else if (!m.ok && t.starts) m.t = 0;                // one that has to be held without a break
    }
    if (cfg.align) S.ins.complete = S.tm[cfg.align].ok;
    S.gear = toward(S.gear, !cfg.gear || cfg.gear(S) ? 1 : 0, dt / (cfg.gearTime || 5));
    S.flaps = toward(S.flaps, cfg.flaps ? cfg.flaps(S) : 0, dt / 5);

    for (const [id, f] of Object.entries(cfg.lamps || {})) C[id] = !!f(S);
    for (const id of cfg.warn || []) S.warn[id] = C[id];
    if (cfg.master) {
      for (const k of cfg.master.on) if (!C[k]) S.ack[k] = false;
      C.masterCaution = S.power && cfg.master.on.some(k => C[k] && !S.ack[k]);
    }
    for (const [id, s] of Object.entries(cfg.springs || {})) {
      const to = typeof s.to === 'function' ? s.to(S) : s.to;
      if (S.sw[id] === to || s.when && !s.when(S)) { S.held[id] = 0; continue; }
      S.held[id] = (S.held[id] || 0) + real;
      if (S.held[id] >= s.after) { S.held[id] = 0; sim.set(id, to); }
    }
    for (const id of buttons) {
      if (S.sw[id] !== 'in') continue;
      if (cfg.stays?.[id]?.(S)) { S.held[id] = 0; continue; }                // held down for as long as this says, or until it is pressed again
      S.held[id] = (S.held[id] || 0) + real;
      if (S.held[id] >= OUT_AFTER) { S.held[id] = 0; own = true; try { sim.set(id, 'out'); } finally { own = false; } }
    }
    cfg.tick?.(sim, dt, real);
  }

  /* Hand the jet over in some other state than cold. `kind` is 'running' (on its wheels,
     engines at idle) or 'flight'; `over` puts switches elsewhere, `air` says where it is. */
  function ready(sim, kind, over = {}, air = {}) {
    const S = sim.S;
    Object.assign(S.sw, cfg.running, kind === 'flight' ? cfg.flight : {}, over);
    for (const e of cfg.engines) {
      const x = S.eng[e.key];
      Object.assign(x, { started: true, lit: true, n2: (e.idle || 60) + ((e.mil || 100) - (e.idle || 60)) * clamp(e.lever ? e.lever(S) : 0, 0, 1), egt: (e.egt || [0, 400])[1] });
      x.gen = !cfg.genOn || !!cfg.genOn(S, e.key);
    }
    for (const [k, [, psi]] of Object.entries(cfg.hyd || {})) S.hyd[k] = psi;
    for (const k in S.tm) { S.tm[k].need = need(cfg.timers[k], S); S.tm[k].t = S.tm[k].need; S.tm[k].ok = true; }
    S.chocks = kind === 'cold'; S.spare = kind === 'flight' ? S.fuel * .7 : 0;
    S.gear = !cfg.gear || cfg.gear(S) ? 1 : 0;
    S.flaps = cfg.flaps ? cfg.flaps(S) : 0;
    Object.assign(S.air, air);
    cfg.ready?.(sim, kind);
    for (let i = 0; i < 40; i++) step(sim, .25, 0);
    for (const k of cfg.master ? cfg.master.on : []) S.ack[k] = !!S.caution[k];
    step(sim, 0, 0);
    S.did = {}; S.held = {};
  }

  return {
    initState, onChange, tick: step, ready,
    know(controls) { buttons = controls.filter(c => c.kind === 'push' && c.states && c.states[1] === 'in' && !c.latch).map(c => c.id); },
    hear: S => ({ cranking: Object.fromEntries(cfg.engines.map(e => [e.key, S.eng[e.key].n2 < 55 && !!e.crank(S)])), ...(cfg.hear ? cfg.hear(S) : {}) }),
    seeker: cfg.seeker || null,
    marks: cfg.marks || null,
    insPct: S => cfg.align && !S.tm[cfg.align].ok ? clamp(S.tm[cfg.align].t / S.tm[cfg.align].need, 0, 1) : cfg.align ? 1 : 0,
    radio(sim, act) {
      const f = cfg.radio && cfg.radio[act];
      if (f) { sim.S.call[act] = true; f(sim); } else sim.emit('Nobody answers.', 'warn');
    },
  };
}

/* The first of these switches that is not yet where it should be. */
export function nextOf(S, pairs) {
  for (const [id, want] of pairs) if (S.sw[id] !== want) return id;
  return pairs[pairs.length - 1][0];
}
/* "Aligning: 42 s to go", or nothing once it is done. */
export const waitFor = (S, k, what) => S.tm[k].ok ? '' : `${what}: ${Math.max(1, Math.ceil(S.tm[k].need - S.tm[k].t))} s to go.`;
/* What a step waits for in the air. */
export const slowTo = (S, kt, show = v => Math.round(v) + ' kt') => S.air.ias > kt + 2 ? `Slowing: ${show(S.air.ias)}. Wait for ${show(kt)}.` : '';
