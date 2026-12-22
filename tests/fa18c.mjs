/* ============================================================
   F/A-18C · every step of every checklist can actually be completed.

   The trainer confirms a step by evaluating done(S) against live aircraft
   state. That is a much better model than "tap to continue" and it has a
   matching failure: a step whose done() reads a switch the systems model never
   moves, or waits on a condition that never arrives, is a dead end. Nothing
   errors — the checklist simply stops, forever, and the only way past is SKIP.

   So this drives each procedure the way a pilot would. For a switch step it
   sets the switch the done() names; for anything else it lets the clock run.
   If a step cannot be satisfied within its budget, that is a failure and the
   step is named.
   ============================================================ */
import { createSim } from '../src/core/sim.js';
import fa18c from '../src/aircraft/fa18c/index.js';

let bad = 0;
const ok = (m, cond, note = '') => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${m.padEnd(46)} ${note}`);
  if (!cond) bad++;
};

/** The switch settings a done() is asking for, read off its source. */
function wants(step) {
  if (!step.done) return [];
  const src = step.done.toString();
  const out = [];
  for (const m of src.matchAll(/s\.sw\.(\w+)\s*===\s*['"]([^'"]+)['"]/g)) out.push([m[1], m[2]]);
  return out;
}

console.log('\nF/A-18C checklists');
console.log('------------------');

for (const proc of fa18c.procedures) {
  const sim = createSim(fa18c);
  const stuck = [];
  let acks = 0;

  for (const step of proc.steps) {
    if (step.ack) { acks++; continue; }

    // Do what the step asks.
    for (const [id, value] of wants(step)) {
      const c = fa18c.controls.find(x => x.id === id);
      if (!c) { stuck.push(`${step.n} names ${id}, which is not a control`); continue; }
      if (!c.states.includes(value)) { stuck.push(`${step.n} wants ${id}=${value}, not a position it has`); continue; }
      sim.set(id, value);
    }

    /* A step whose done() names no switch is asking for something a position
       cannot express — rotating the bleed air knob a full turn back to where it
       started, for one. Those are a CLICK, and a click is also the only path
       that runs beforeChange, so the harness has to make one rather than
       assigning state directly or it would never exercise that half of the
       model. */
    if (!wants(step).length && typeof step.tgt === 'string'
        && fa18c.controls.some(c => c.id === step.tgt && c.states)) {
      sim.click(step.tgt, 1);
    }

    // A step worked over the radio is a call to the ground crew, not a switch.
    if (step.tgt === 'comms:ground') fa18c.radio(sim, 'chocksOut');

    // Then let the aeroplane catch up. 20 simulated minutes is longer than the
    // slowest thing on the jet (an 8 minute alignment) by a wide margin.
    let done = false;
    for (let i = 0; i < 4800 && !done; i++) {
      sim.tick(0.25);
      try { done = !!step.done(sim.S); } catch (e) { stuck.push(`${step.n} threw: ${e.message}`); break; }
    }
    if (!done && !stuck.some(s => s.startsWith(String(step.n)))) {
      stuck.push(`${step.n} never completes: ${String(step.t).replace(/<[^>]+>/g, '').slice(0, 54)}`);
    }
  }

  ok(proc.meta.name, stuck.length === 0,
     stuck.length ? stuck.slice(0, 3).join(' | ') : `${proc.steps.length} steps, ${acks} acknowledged`);
}

/* ---------------- the start-up actually starts the aeroplane ---------------- */
/* ---------------- the panel geometry ---------------- */
console.log('\nF/A-18C panel');
console.log('-------------');
{
  const C = fa18c.controls;
  const bad = [];
  for (const c of C) {
    if (c.kind === 'lamp') continue;
    if (!c.states) { bad.push(`${c.id} has no positions but is a ${c.kind}`); continue; }
    if (!c.states.includes(c.init)) bad.push(`${c.id} starts in "${c.init}", which is not one of its positions`);
    if (c.lab) for (const st of c.states) if (!(st in c.lab)) bad.push(`${c.id} has no label for "${st}"`);
    if (c.axis && c.axis !== 'x') bad.push(`${c.id} has axis "${c.axis}"`);
  }
  ok('every control has positions, a valid start and a label for each', bad.length === 0, bad.slice(0, 3).join(' | '));

  /* tools/build-parts.py turns a knob's cut-out by these, so one without them
     cannot point at the printed detents. */
  const knobs = C.filter(c => c.kind === 'knob' && c.states);
  const noAngles = knobs.filter(c => !c.angles);
  ok('every knob names the angle of each printed detent', noAngles.length === 0,
     noAngles.length ? noAngles.slice(0, 4).map(c => c.id).join(', ') : `${knobs.length} knobs`);
  const wrongLen = knobs.filter(c => c.angles && c.angles.length !== c.states.length);
  ok('and has exactly one angle per position', wrongLen.length === 0,
     wrongLen.map(c => c.id).join(', '));

  /* Panels drawn rotated on this layout move their switches left and right.
     Nothing in the data can prove which those are — but a count that drops to
     zero means someone regenerated controls.js and lost them all, which is
     exactly what happened once. */
  const sideways = C.filter(c => c.axis === 'x');
  ok('the rotated panels still travel sideways', sideways.length >= 12,
     `${sideways.length} controls on the horizontal axis`);

  const views = new Set(fa18c.views.map(v => v.id));
  const stray = C.filter(c => !c.tray && !views.has(c.view));
  ok('every control is on a real view or in the tray', stray.length === 0,
     stray.map(c => c.id).join(', '));
}

console.log('\nF/A-18C systems');
console.log('---------------');
{
  const sim = createSim(fa18c);
  const S = sim.S;
  const run = (n) => { for (let i = 0; i < n * 4; i++) sim.tick(0.25); };

  ok('cold and dark', !S.power && S.eng.R.n2 === 0 && !S.apu.ready);

  sim.set('battSw', 'on'); run(1);
  ok('battery brings the bus up', S.power);

  sim.set('engCrank', 'r'); run(20);
  ok('cranking without the APU does nothing', S.eng.R.n2 === 0);
  sim.set('engCrank', 'off');

  sim.set('apuSw', 'on'); run(5);
  ok('APU ACC caution while it spools', S.caution.apuAcc);
  run(15);
  ok('APU reaches READY', S.apu.ready);

  sim.set('engCrank', 'r'); run(25);
  ok('right engine motors to 25%', S.eng.R.n2 >= 24 && S.eng.R.n2 < 30, S.eng.R.n2.toFixed(1) + '%');

  sim.set('throttleR', 'idle'); run(60);
  ok('and lights off to ground idle', S.eng.R.lit && S.eng.R.n2 >= 60, S.eng.R.n2.toFixed(1) + '%');
  ok('right generator online, caution out', S.eng.R.gen && !S.caution.rGen);
  ok('EGT stayed inside the limit', S.eng.R.egt < 750, Math.round(S.eng.R.egt) + ' °C');
  ok('and hydraulic B came up with it', S.hyd.b > 2500, Math.round(S.hyd.b) + ' psi');

  // The hung start: throttle out of OFF before the engine is turning.
  const s2 = createSim(fa18c);
  s2.set('battSw', 'on'); s2.set('throttleL', 'idle');
  for (let i = 0; i < 40; i++) s2.tick(0.25);
  ok('a throttle opened below 25% hangs the start',
     s2.S.eng.L.hung && s2.S.faults.some(f => /hung/i.test(f)));

  // The fire test closes the bleed air valves and leaves them closed.
  const s3 = createSim(fa18c);
  s3.set('battSw', 'on');
  s3.set('fireTest', 'testa');
  ok('the fire test closes the bleed air valves', s3.S.bleedClosed);
  s3.click('bleedAir', 1);
  ok('and rotating BLEED AIR re-opens them, even though it ends where it started',
     !s3.S.bleedClosed);

  /* The APU has to be DERIVED from both the battery and its own switch.
     Latching it in onChange produced a state the cockpit could not explain:
     battery ON, APU switch ON, APU dead, no caution, no way back — and the
     checklist asks you to cycle the battery two steps earlier, so it was easy
     to hit and impossible to diagnose. */
  const s5 = createSim(fa18c);
  s5.set('battSw', 'on');
  s5.click('battSw', -1);                       // battery OFF, as the tape-rewind step says
  s5.click('apuSw', 1);                         // APU switch up while dark
  s5.click('battSw', 1);                        // battery back ON, APU switch already up
  for (let i = 0; i < 40 * 4; i++) s5.tick(0.25);
  ok('the APU spools when the battery comes back, switch already up', s5.S.apu.ready);

  const s6 = createSim(fa18c);
  s6.set('battSw', 'on'); s6.set('apuSw', 'on');
  for (let i = 0; i < 40 * 4; i++) s6.tick(0.25);
  ok('and stops again the moment the bus goes', (() => {
    s6.set('battSw', 'off');
    for (let i = 0; i < 8; i++) s6.tick(0.25);
    return !s6.S.apu.ready && !s6.S.apu.on;
  })());

  const s7 = createSim(fa18c);
  const heard = [];
  s7.on(m => heard.push(m));
  s7.set('apuSw', 'on');
  for (let i = 0; i < 20; i++) s7.tick(0.25);
  ok('and says so rather than leaving you watching a dead light',
     heard.some(m => /battery is OFF/i.test(m)));

  /* The step that caused it must now refuse to tick with the battery off. */
  const cold = fa18c.procedures.find(p => p.meta.id === 'cold-start');
  const cycle = cold.steps.find(x => /cycle OFF and back ON/i.test(String(x.t)));
  ok('the battery-cycle step exists and checks the END state', !!cycle && !!cycle.done);
  if (cycle) {
    const s8 = createSim(fa18c);
    s8.set('battSw', 'off');
    ok('  it does not tick with the battery off', !cycle.done(s8.S));
    s8.set('battSw', 'on');
    ok('  and does once it is back on', cycle.done(s8.S));
  }

  // Alignment.
  const s4 = createSim(fa18c);
  s4.set('battSw', 'on'); s4.set('insKnob', 'cv');
  for (let i = 0; i < 4 * 60 * 4; i++) s4.tick(0.25);
  ok('a CV alignment is not finished at 4 minutes', !s4.S.ins.complete);
  for (let i = 0; i < 5 * 60 * 4; i++) s4.tick(0.25);
  ok('and is complete by 9', s4.S.ins.complete);
}

/* ---------------- where each procedure begins ---------------- */
console.log('\nF/A-18C starting states');
console.log('-----------------------');
{
  const get = id => fa18c.procedures.find(p => p.meta.id === id);
  const begin = p => { const s = createSim(fa18c); p.setup?.(s); s.tick(0.05); return s; };
  const step = (p, re) => p.steps.find(x => re.test(String(x.t)));

  /* A checklist that opens half ticked is one that was started from the wrong
     aeroplane. Launch step 1 is a "confirm", so one is allowed. */
  for (const p of fa18c.procedures) {
    const s = begin(p);
    let ticked = 0;
    for (const x of p.steps) { if (x.ack || !x.done(s.S)) break; ticked++; }
    ok(`${p.meta.name} opens with its work still to do`, ticked <= 1, `${ticked} ticked`);
    if (p.meta.id !== 'cold-start') {
      for (let i = 0; i < 40; i++) s.tick(0.25);
      ok('  with both engines turning and no faults',
         s.S.eng.L.n2 > 60 && s.S.eng.R.n2 > 60 && !s.S.faults.length);
    }
  }

  const cold = get('cold-start');
  const solved = Object.entries(fa18c.scramble).filter(([id, v]) => {
    const s = createSim(fa18c);
    const c = fa18c.controls.find(x => x.id === id);
    if (!c.states.includes(v) || v === c.init) return true;
    s.set(id, v);
    // the first step that asks for it; the parking brake is asked for twice
    return cold.steps.find(x => x.tgt === id).done(s.S);
  });
  ok('scramble only ever sets a switch wrong', solved.length === 0, solved.map(x => x[0]).join(', '));

  /* The crank steps wait for the RPM the throttle step needs. */
  const s = createSim(fa18c), run = n => { for (let i = 0; i < n * 4; i++) s.tick(0.25); };
  s.set('battSw', 'on'); s.set('apuSw', 'on'); run(15);
  s.set('engCrank', 'r'); s.tick(0.25);
  ok('ENG CRANK R waits for the engine to turn', !step(cold, /ENG CRANK — R/).done(s.S));
  run(20);
  ok('  and ticks at 25%', step(cold, /ENG CRANK — R/).done(s.S));

  /* TEST A starts the tape; it rewinds by itself or with the battery. */
  const cycle = step(cold, /cycle OFF and back ON/);
  s.set('fireTest', 'testa'); run(1);
  ok('the tape has to rewind after TEST A', !cycle.done(s.S));
  run(2);
  ok('FIRE TEST springs back to NORM', s.S.sw.fireTest === 'norm');
  run(9);
  ok('  and ten seconds is long enough', cycle.done(s.S));
  s.set('fireTest', 'testa'); s.set('battSw', 'off'); s.set('battSw', 'on');
  ok('  as is cycling the battery', cycle.done(s.S));

  s.click('bleedAir', 1);
  ok('BLEED AIR ends its full turn at NORM', s.S.sw.bleedAir === 'norm' && !s.S.bleedClosed);

  s.set('ltTest', 'test'); s.tick(0.25);
  ok('LT TEST lights every caption', fa18c.cautions.every(([k]) => s.S.caution[k]));
  run(4);
  ok('  and springs back', s.S.sw.ltTest === 'off' && !s.S.caution.fcsHot);

  s.set('masterCaution', 'in'); s.tick(0.25);
  ok('MASTER CAUTION goes out when pressed', !s.S.caution.masterCaution);
  s.set('ejectSeat', 'armed'); s.tick(0.25); s.set('ejectSeat', 'safe'); s.tick(0.25);
  ok('  and comes back for a new caption', s.S.caution.masterCaution);

  s.set('insKnob', 'cv'); run(9 * 60);
  for (let i = 0; i < 3; i++) s.click('insKnob', 1);          // through GND and NAV
  ok('IFA keeps the finished CV alignment', s.S.sw.insKnob === 'ifa' && s.S.ins.aligned && s.S.ins.mode === 'cv');

  s.set('masterModeAA', 'aa'); s.set('masterModeAG', 'ag');
  ok('A/A and A/G are alternatives', s.S.sw.masterModeAA === 'off' && s.S.sw.masterModeAG === 'ag');

  /* A lamp with nothing to watch can never light. */
  const known = createSim(fa18c).S.caution;
  const dead = fa18c.controls.filter(c => c.watch && !(c.watch in known));
  ok('every lamp watches something the model sets', dead.length === 0 &&
     ['apuReady', 'stbyCaution', 'hookLight'].every(id => fa18c.controls.find(c => c.id === id).watch),
     dead.map(c => c.id).join(', '));
}

/* The walk above takes quarter-second steps. A screen does not: at 60 frames a
   second the crank once added less than the engine rounded away, and it never
   turned. So start both engines at the frame rates people really have. */
for (const fps of [30, 60, 144]) {
  const s = createSim(fa18c), run = t => { for (let i = 0; i < t * fps; i++) s.tick(1 / fps); };
  s.set('battSw', 'on'); s.set('apuSw', 'on'); run(60);
  for (const [side, crank, thr] of [['R', 'r', 'throttleR'], ['L', 'l', 'throttleL']]) {
    s.set('engCrank', crank); run(30);
    s.set(thr, 'idle'); run(60);
    const e = s.S.eng[side];
    ok(`${side} engine starts at ${fps} frames a second`, e.lit && e.n2 > 60, 'N2 ' + e.n2.toFixed(1));
  }
}

console.log(bad ? `\n${bad} FAILURE(S)\n` : '\nF/A-18C checks passed\n');
process.exit(bad ? 1 : 0);
