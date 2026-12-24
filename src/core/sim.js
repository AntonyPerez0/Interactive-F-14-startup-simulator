/* ============================================================
   CORE · SIM
   Aircraft-agnostic. Owns the switch state machine, the event
   bus and the tick driver; everything physical lives in the
   aircraft module it is handed.
   ============================================================ */

import { parked, flyTick } from './flight.js';

export function createSim(aircraft) {
  const sim = {
    aircraft,
    S: null,
    listeners: [],

    on(fn) { this.listeners.push(fn); },
    emit(msg, kind) { this.listeners.forEach(f => f(msg, kind)); },
    fault(name) {
      const F = this.S.faults;
      if (!F.includes(name)) F.push(name);
    },

    /* ---------- state ---------- */
    reset() {
      const sw = {};
      aircraft.controls.forEach(c => { if (c.states) sw[c.id] = c.init; });
      this.S = {
        t: 0, rate: 1, running: true,
        sw, touched: {}, faults: [],
        hand: {},                          // the switches just moved by hand and where to, for the checklist to look at
        kb: { open: false, page: 0 },      // the pilot's kneeboard
        air: parked(),                     // what the flight instruments read
      };
      aircraft.initState(this.S, sw);
      /* The state gets copied, to try a switch out where nobody can see. Only its
         numbers can be: a function kept on it for the displays is left out. */
      for (const [k, v] of Object.entries(this.S))
        if (typeof v === 'function') Object.defineProperty(this.S, k, { value: v, enumerable: false });
      return this.S;
    },

    /* ---------- switch interaction ----------
       dir  >0 left-click  (up / forward / clockwise)
       dir  <0 right-click (down / aft / anticlockwise)
       frac      where inside a stacked pushbutton column you clicked
    */
    click(id, dir = 1, frac = null) {
      const S = this.S;
      const c = aircraft.controls.find(c => c.id === id);
      if (!c || !c.states) return;
      S.touched[id] = true;
      this.turn(c, dir, frac);
      const moved = c.sets ? c.sets.id : id;
      S.hand[moved] = S.sw[moved];
    },
    turn(c, dir, frac) {
      const S = this.S, id = c.id;
      if (aircraft.beforeChange && aircraft.beforeChange(this, c, dir, frac) === false) return;

      // a mode button: momentary, and what it does is select a state elsewhere
      if (c.sets) { this.set(c.sets.id, c.sets.value); return; }

      if (c.reverse) dir = -dir;
      const cur = c.states.indexOf(S.sw[id]);
      let next;

      if (c.stack === 'v' && frac != null) {
        next = clamp(Math.floor(frac * c.states.length), 0, c.states.length - 1);
      } else if (c.states.length === 2) {
        next = 1 - cur;                                   // a two-position switch just flips
      } else {
        next = clamp(cur + (dir > 0 ? 1 : -1), 0, c.states.length - 1);
      }
      if (next === cur) return;

      const to = c.states[next];
      S.sw[id] = to;
      if (aircraft.onChange) aircraft.onChange(this, id, to);
    },

    set(id, value) {
      const S = this.S;
      if (S.sw[id] === value) return;
      S.sw[id] = value;
      if (aircraft.onChange) aircraft.onChange(this, id, value);
    },

    /* ---------- time ---------- */
    tick(dtReal) {
      const S = this.S;
      if (!S || !S.running) return;
      const real = Math.min(0.25, dtReal);
      const dt = real * S.rate;
      /* At 16x a slow frame is several seconds of aircraft time, which is more
         than the first-order lags in the systems can take in one go: they
         overshoot and run away. So a long tick is taken in short steps. */
      const n = Math.max(1, Math.ceil(dt / 0.25));
      for (let i = 0; i < n; i++) {
        S.t += dt / n;
        // real seconds passed too, for anything that should not be sped up
        aircraft.tick(this, dt / n, real / n);
        flyTick(S, dt / n);
      }
    },
  };

  sim.reset();
  return sim;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const approach = (v, target, rate, dt) => v + (target - v) * rate * dt;
/* An engine shut off, in % rpm. The air it still pumps brakes it at first and its bearings at the end, so it
   falls ever more slowly: half gone after 9 or 10 seconds, as in NASA's recordings of F/A-18s, still after 28. */
export const runDown = (n2, dt) => Math.max(0, n2 - (1 + .055 * n2) * dt);
