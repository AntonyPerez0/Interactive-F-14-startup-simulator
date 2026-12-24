/* ============================================================
   CORE · ENGINE SOUND
   The jet itself: engines, starter, air conditioning, wind, wheels, and what
   moves by itself. All of it synthesised, nothing to download.

     createEngineSound(ctx, out, profile) -> { set(state), stop(), nodes }

   `profile` is a jet's sound in figures: see core/engine-profile.js. `state` is
   what core/sound-state.js reads off the jet, as often as you like. Each voice is
   a loop (core/engine-loops.js) with a speed and a loudness, and the state only
   ever moves those two.

     run       any value that changes when the jet is suddenly another one: a
               procedure picked from the menu. It is faded over, not played as a siren
     clock     how fast time runs, 1, 4 or 16
     eng       { L: { n2 %, lit, ab, cranking }, R: … } or { E: … }. The fan's speed comes
               from the profile's table. Pumps and gears ride on N2: pressures are not used
     power     true with any electricity, avionics 0 to 1 how much of it is switched on
     air       0 to 1, conditioned air. cart, apu, starter: 0 to 1, the small turbine that
               this jet's profile names in turbine.from
     canopy    0 shut to 1 open; gear 1 down; flaps, brake, sweep 0 to 1. Any may also
               jump, as the switches do: it is given the time the real thing takes. null for
               what has nothing to move it, as a lever with no hydraulics: it stays where it is
     ias kt, onGround, speed kt on the wheels

   set(null) is a jet that does not run, as while you are in the menu: everything
   sinks away, and the next state comes up gently out of silence.

   SAFETY: no gain ever jumps, and a voice that is not wanted is stopped, so a cold
   jet is a true zero and costs nothing. Everything outside goes through the canopy and
   all of it through a helmet, which is where the 2-5 kHz band is taken down: no level
   in a profile can bring a hiss back. Whatever is high, the compressor's whine too, comes
   from outside: what went round the canopy would be the one thing left to hear in a shut one.
   ============================================================ */
import { curve, dice, drawLoops } from './engine-loops.js';

const LOOK = .04;                                // the state is looked at this often, in seconds
const GONE = .6;                                 // and this long is what falls silent given to do so
const PACE = 32;                                 // most per cent rpm a second that is heard: an engine can do half of that, a fast clock ten times

const db = v => v <= -90 ? 0 : 10 ** (v / 20);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const num = v => v === true ? 1 : +v || 0;
const toward = (v, to, by) => v + clamp(to - v, -by, by);

export function createEngineSound(ctx, out, profile, draw = drawLoops) {
  const P = profile, T = P.turbine, ST = T && P.starter;
  let t = 0, dead = false;

  const gainNode = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const filter = (type, f, q, g) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (g != null) b.gain.value = g; return b; };

  /* ---------- the way to the ear ---------- */
  const H = P.helmet, K = P.canopy;
  const outer = filter('lowpass', K.open[0], .6);             // through, or past, the canopy
  const outerG = gainNode(1);
  const body = filter('peaking', K.room[0], K.room[1], 0);    // the closed cockpit as a small room
  const deep = filter('highpass', 32, .6);
  const shell = filter('highshelf', H.shelf[0], null, H.shelf[1]);
  const cup = filter('lowpass', H.low[0], H.low[1]);
  const cup2 = filter('lowpass', H.low2[0], H.low2[1]);
  const two = n => { n.channelCount = 2; n.channelCountMode = 'explicit'; };        // always two channels: where voices of one and of two come and go it would change with them, and that is a click, or 3 dB
  two(outer); two(body);
  const TRIM = db(P.trim);                                    // on every voice, not in a node
  outer.connect(outerG).connect(body);
  body.connect(deep).connect(shell).connect(cup).connect(cup2).connect(out);
  const chain = [outer, outerG, body, deep, shell, cup, cup2];

  /* Where a voice goes to: a node, or one side of it, which is there from the first time it is asked for */
  function way(into) {
    if (into.connect) return into;
    if (!into.node) {
      const p = into.node = ctx.createStereoPanner ? ctx.createStereoPanner() : gainNode(1);     // an old Safari has none, and hears both in the middle
      if (p.pan) p.pan.value = into.pan;
      two(p);
      p.connect(into.to); chain.push(p);
    }
    return into.node;
  }

  /* ---------- voices: a loop, its speed and its loudness ----------
     One that has been silent for a while lets go of its nodes, and gets new ones when
     it is wanted again. */
  const loops = {}, voices = [];
  const voice = (into, loop, at = 0) => { const v = { into, loop, at, src: null, g: null, rate: 1, level: 0, rest: 0 }; voices.push(v); return v; };
  let snap = false;                                           // put in its place, not moved there

  function wake(v) {
    const b = loops[v.loop];
    if (!b) return false;                                     // not drawn yet: it comes in when it is
    v.src = ctx.createBufferSource(); v.src.buffer = b; v.src.loop = true; v.src.playbackRate.value = v.rate;
    v.g = gainNode(0);
    v.src.connect(v.g).connect(way(v.into));
    v.src.start(t, v.at * b.duration);
    v.level = 0;
    return true;
  }
  /* away in half a second, and gone */
  function release(v) {
    if (!v.src) return;
    const { src, g } = v;
    v.src = v.g = null; v.level = v.rest = 0;
    g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, GONE / 10);
    src.onended = () => g.disconnect();
    src.stop(t + GONE);
  }
  function speed(v, to, tau = .09) {
    if (Math.abs(to - v.rate) <= .0004 * to) return;
    v.rate = to;
    if (v.src) snap ? v.src.playbackRate.setValueAtTime(to, t) : v.src.playbackRate.setTargetAtTime(to, t, tau);
  }
  function loud(v, to, tau = .14) {
    to *= TRIM;
    if (to < 1e-5) to = 0;
    if (!v.src && (!to || !wake(v))) return;
    if (to) v.rest = 0; else if (!v.level && t > v.rest) return release(v);
    if (Math.abs(to - v.level) <= .012 * Math.max(to, v.level)) return;
    v.level = to; v.rest = t + tau * 9;                        // by then it is 80 dB down
    v.g.gain.setTargetAtTime(to, t, tau);
  }

  /* a knock or a thud: up in no time, away in a moment, on nodes of its own */
  let puffs = 0;
  function puff(loop, into, level, { rate = 1, up = .03, down = .2, after = 0 } = {}) {
    if (!loops[loop] || puffs > 2 || snap || level < -80) return;
    const src = ctx.createBufferSource(), g = gainNode(0), at = t + after;
    src.buffer = loops[loop]; src.loop = true; src.playbackRate.value = rate;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(db(level) * TRIM, at + up); g.gain.setTargetAtTime(0, at + up, down);
    src.connect(g).connect(way(into));
    src.start(at, u() * src.buffer.duration * .8); src.stop(at + up + down * 9);
    puffs++; src.onended = () => { puffs--; g.disconnect(); };
  }

  const u = dice(P.seed + 99);
  /* No shaft and no wind is ever quite steady. -1 to 1, slowly, never the same twice. */
  const drift = k => { const a = k * 1.7; return .5 * Math.sin(t * (.83 + a % .2) + a * 3) + .3 * Math.sin(t * (1.9 + a % .3) + a * 5) + .2 * Math.sin(t * .29 + a * 7); };

  const eng = Object.entries(P.engines).map(([k, d], i) => {
    /* each on its own side, twice over: what comes through the canopy, and what the airframe carries */
    const side = { to: outer, pan: d.pan || 0 }, frame = { to: body, pan: d.pan || 0 };
    return { k, d, i, side, frame, fan: voice(side, 'fan', .37 * i), buzz: voice(side, 'buzz', .53 * i), roar: voice(side, 'roar', .47 * i), whine: voice(side, 'whine', .61 * i),
      core: voice(frame, 'core', .43 * i), burn: voice(frame, 'low', .13 + .41 * i), ab: P.burner && voice(frame, 'low', .57 + .3 * i), n2: 0, rush: 0, lit: false, burning: false };
  });
  /* two of the same noise at different speeds, or its pattern would come round every few seconds */
  const pair = loop => [[voice(body, loop, 0), .93, 1], [voice(body, loop, .5), 1.09, 2]];
  const air = P.air ? pair('air') : [], wind = pair('wind');
  const fans = voice(body, 'fans'), hum = voice(body, 'hum'), roll = voice(body, 'low', .77);
  const turbine = T && voice(outer, 'turbine'), rush = T && voice(outer, 'rush'), starter = ST && voice(outer, 'starter');
  const moves = Object.entries(P.moves).map(([k, m], i) => ({ k, m, v: voice(body, 'works', .21 * i), at: null, on: false }));

  const callOff = draw(P, ({ name, rate, data }) => {
    const b = ctx.createBuffer(data.length, data[0].length, rate);
    data.forEach((d, i) => b.getChannelData(i).set(d));       // copyToChannel came to Safari no sooner than the panner
    loops[name] = b;
  });

  const knob = (param, now, fine) => to => {
    if (Math.abs(to - now) <= fine) return;
    now = to;
    snap ? param.setValueAtTime(to, t) : param.setTargetAtTime(to, t, .12);
  };
  const cut = knob(outer.frequency, K.open[0], 25), through = knob(outerG.gain, 1, .01), room = knob(body.gain, 0, .1), lift = knob(shell.gain, H.shelf[1], .1);

  let when = -1, first = true, run, hold = 0, resting = false;
  let spin = 0, kick = 0, power = false, down = null, driftAt = -1, wobble;

  function apply(s, dt) {
    const E = s.eng || {}, clock = Math.max(1, s.clock || 1);
    if (t > driftAt) { driftAt = t + .2; wobble = { eng: eng.map(e => drift(e.i + 1)), noise: [drift(3), drift(4), drift(5)] }; }

    /* ---------- what moves by itself ---------- */
    for (const x of moves) {
      const to = s[x.k] == null ? x.at ?? (x.m.rest || 0) : clamp(num(s[x.k]), 0, 1);
      const was = x.at;
      x.at = snap || was == null ? to : toward(was, to, dt * clock / x.m.secs * 1.2);
      const on = !snap && Math.abs(x.at - was) > 1e-4;
      speed(x.v, x.m.rate * (.94 + .06 * drift(9)));
      loud(x.v, on ? db(x.m.level) : 0, on ? .12 : .08);
      if (on && !x.on) puff('low', body, x.m.stop - 5, { rate: 2.4, up: .008, down: .05 });
      if (!on && x.on) {
        puff('low', body, x.m.stop, { rate: 2, up: .006, down: .07 });
        if (x.k === 'gear') puff('low', body, x.m.stop - 3, { rate: 2.3, up: .006, down: .07, after: .19 });       // the legs do not lock together
      }
      x.on = on;
    }
    const at = k => moves.find(x => x.k === k)?.at ?? 0, shut = 1 - at('canopy'), gear = at('gear');

    /* ---------- the engines ---------- */
    let load = 0, cranked = 0, cranking = null;
    for (const e of eng) {
      const x = E[e.k] || E.L || {}, d = e.d, V = P.levels, was = e.n2;
      const n2 = e.n2 = snap ? clamp(+x.n2 || 0, 0, 115) : toward(was, clamp(+x.n2 || 0, 0, 115), PACE * dt);
      const lit = !!x.lit, ab = !!x.ab && lit && !!P.burner, slow = 1 + .0028 * wobble.eng[e.i];
      const n1 = curve(P.n1, n2) * (1 + (d.off || 0)) * slow, core = n2 / 100 * P.n2Full * (1 + (d.coreOff || 0)) * slow;
      const level = (c, less = 0) => n2 > .25 ? db(curve(c, n2) + (d.gain || 0) - less) : 0;
      /* with the clock running fast the whine would go by like a siren: it steps back while it races */
      e.rush = dt ? e.rush + (clamp((Math.abs(n2 - was) / dt - 16) / 14, 0, 1) - e.rush) * .3 : 0;
      speed(e.fan, Math.max(.002, n1 / P.fan.rpm)); loud(e.fan, level(V.fan, 9 * e.rush));
      speed(e.buzz, Math.max(.002, n1 / P.buzz.rpm)); loud(e.buzz, level(V.buzz, 6 * e.rush));
      speed(e.core, Math.max(.002, core / P.core.rpm)); loud(e.core, level(V.core, 6 * e.rush));
      speed(e.whine, Math.max(.002, core / P.whine.rpm)); loud(e.whine, level(V.whine, 9 * e.rush));
      speed(e.roar, curve(V.roarRate, n2) * (ab ? .86 : 1) * (1 + .04 * wobble.eng[e.i]), .2);
      loud(e.roar, lit ? level(V.roar) * (ab ? db(P.burner.roar) : 1) : 0, lit ? .22 : .5);
      speed(e.burn, curve(V.burnRate, n2) * (1 + .05 * wobble.noise[e.i]), .2);
      loud(e.burn, lit ? level(V.burn) : 0, lit ? .45 : .22);
      if (e.ab) { speed(e.ab, P.burner.rate * (1 + .05 * wobble.noise[e.i]), .2); loud(e.ab, ab ? db(P.burner.level) : 0, ab ? .3 : .22); }
      if (lit && !e.lit) puff('low', e.frame, P.thump.light, { rate: 1.5, up: .12, down: .45 });
      if (ab && !e.burning) puff('low', e.frame, P.thump.burner, { up: .06, down: .3 });
      e.lit = lit; e.burning = ab;
      if (x.cranking) { cranking = e; cranked = Math.max(cranked, n2); }
    }

    /* ---------- the small turbine, and the starter it turns ---------- */
    if (T) {
      const want = clamp(num(s[T.from]), 0, 1);
      spin = snap ? want : toward(spin, want, dt * clock / (want > spin ? T.up : T.down));
      load = cranking ? clamp(1 - cranked / 50, 0, 1) : 0;
      const v = spin ** .8 * (1 - .025 * load);
      /* a jet fuel starter labours while it takes the load, never in a rhythm */
      const labour = T.labour && spin > .6 && cranked < 40 ? load * T.labour : 0;
      kick += (u() * 2 - 1 - kick) * .3;
      speed(turbine, Math.max(.002, v * (1 + .03 * labour * kick))); speed(rush, .55 + .45 * v);
      loud(turbine, spin > .01 ? db(curve(T.level, spin * 100) + 2.5 * load) : 0);
      loud(rush, spin > .01 ? db(curve(T.rush, spin * 100) + 3 * load) * (1 + labour * kick) : 0, labour ? .07 : .14);
      if (starter) {                                                      // it hangs on the engine it turns
        if (cranking && starter.into !== cranking.side) { release(starter); starter.into = cranking.side; }
        speed(starter, Math.max(.002, cranked / 50), .15);
        loud(starter, cranking ? db(curve(ST.level, cranked)) : 0, cranking ? .3 : .16);
      }
    }

    /* ---------- electricity: the relays, then fans and gyros winding up ---------- */
    const live = !!num(s.power);
    if (live && !power) { puff('roar', body, -30, { rate: 1.6, up: .003, down: .018 }); puff('low', body, -31, { rate: 3.2, up: .004, down: .03, after: .05 }); }
    power = live;
    speed(fans, live ? 1 + .008 * wobble.noise[1] : .15, live ? 1.3 : 1.6);
    loud(fans, live ? db(P.fans.power) + num(s.avionics) * db(P.fans.avionics) : 0, live ? .7 : .8);
    loud(hum, live ? db(P.hum.level) : 0, .06);

    /* ---------- air ---------- */
    const cool = clamp(num(s.air), 0, 1), ias = Math.max(0, +s.ias || 0);
    for (const [v, k, n] of air) { speed(v, (.8 + .2 * cool) * k * (1 + .05 * wobble.noise[n]), .8); loud(v, cool > .01 ? .707 * db(P.air.level) * cool : 0, cool ? .9 : .6); }
    const over = ias > 45 ? db(P.wind.level + Math.min(5, 40 * Math.log10(ias / 350))) : 0;                          // with speed squared
    for (const [v, k, n] of wind) { speed(v, clamp(.72 + ias / 1250, .72, 1.15) * k * (P.wind.rate || 1) * (1 + .05 * wobble.noise[n]), .4); loud(v, .707 * over, .4); }

    /* ---------- wheels on concrete, or legs and speed brake in the wind ---------- */
    const wheels = s.onGround ? Math.max(0, +s.speed || 0) : 0;
    const legs = ias > 60 ? db(P.roll.legs + 40 * Math.log10(Math.min(ias, 300) / 180)) : 0;
    const rough = wheels > 1 ? db(P.roll.level + 20 * Math.log10(Math.min(wheels, 130) / 60)) : s.onGround ? 0 : legs * Math.max(gear, .8 * at('brake'));
    loud(roll, Math.min(rough, db(-22)), .3);
    speed(roll, s.onGround ? clamp(.6 + wheels / 160, .6, 1.3) : 1.15, .3);
    if (s.onGround && down === false && ias > 50) {                                       // touchdown: the wheels spin up, and the struts take it
      puff('roar', body, -25, { rate: 1.5, up: .01, down: .05 });
      puff('low', body, -17, { rate: 1.5, up: .02, down: .13, after: .03 });
    }
    down = !!s.onGround;

    /* ---------- the canopy ---------- */
    cut(K.open[0] * (K.shut[0] / K.open[0]) ** shut); through(db(K.open[1] + (K.shut[1] - K.open[1]) * shut));
    room(K.room[2] * shut); lift(H.shelf[1] + K.lift * (1 - shut));
  }

  function set(s) {
    if (dead) return;
    t = ctx.currentTime;
    if (!s) {
      if (!resting) { resting = true; voices.forEach(release); hold = t + GONE; }
      return;
    }
    if (!first && !resting && s.run !== run) { voices.forEach(release); hold = t + GONE; resting = true; }
    if (t < hold || !resting && !first && t - when < LOOK - .001) return;
    if (s.run !== run) for (const x of moves) x.at = null;
    run = s.run;
    if (first || resting) { snap = true; apply(s, 0); snap = first = resting = false; }                     // silent just now: put everything in its place
    else apply(s, Math.min(.3, t - when));
    when = t;
  }

  function stop() {
    if (dead) return;
    dead = true; t = ctx.currentTime;
    callOff && callOff();
    voices.forEach(release);
    setTimeout(() => chain.forEach(n => n.disconnect()), GONE * 1500);
  }

  return { set, stop, get nodes() { return chain.length + 2 * (voices.filter(v => v.src).length + puffs); }, get ready() { return Object.keys(loops).length; } };
}
