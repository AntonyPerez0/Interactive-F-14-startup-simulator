/* ============================================================
   F/A-18C · the panel, the systems and where each checklist begins.
   That every checklist can be finished is tests/play.mjs.
   ============================================================ */
import { createSim } from '../src/core/sim.js';
import fa18c from '../src/aircraft/fa18c/index.js';

let bad = 0;
const ok = (m, cond, note = '') => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${m.padEnd(46)} ${note}`);
  if (!cond) bad++;
};

/* A step that waits for a position its switch does not have can never be finished. */
console.log('\nF/A-18C checklists');
console.log('------------------');
{
  const odd = [];
  for (const p of fa18c.procedures) p.steps.forEach((st, i) => {
    for (const [, id, v] of String(st.done).matchAll(/s\.sw\.(\w+)\s*===\s*['"]([^'"]+)['"]/g)) {
      const c = fa18c.controls.find(x => x.id === id);
      if (!c || !c.states.includes(v)) odd.push(`${p.meta.id} #${i + 1} ${id}=${v}`);
    }
  });
  ok('every step asks for positions its switches have', !odd.length, odd.join(', '));
}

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
  // tests/play.mjs checks that the steps then put them right
  const same = fa18c.procedures.flatMap(p => (p.meta.scramble || []).filter(id => {
    const v = fa18c.scramble[id], c = fa18c.controls.find(x => x.id === id);
    return !c || !c.states.includes(v) || begin(p).S.sw[id] === v;
  }).map(id => p.meta.id + ' ' + id));
  ok('scramble only ever sets a switch wrong', !same.length, same.join(', '));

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
  run(4);
  ok('FIRE TEST stays over long enough to see the lights', s.S.sw.fireTest === 'testa');
  run(2);
  ok('  then springs back to NORM', s.S.sw.fireTest === 'norm');
  ok('  and only then does the tape start to rewind', s.S.fireTest.tapeT > 8);
  run(10);
  ok('  and ten seconds is long enough', cycle.done(s.S));
  s.set('fireTest', 'testa'); s.set('battSw', 'off'); s.set('battSw', 'on');
  ok('  as is cycling the battery', cycle.done(s.S));

  s.click('bleedAir', 1);
  ok('BLEED AIR ends its full turn at NORM', s.S.sw.bleedAir === 'norm' && !s.S.bleedClosed);

  s.set('ltTest', 'test'); s.tick(0.25);
  ok('LT TEST does nothing on the battery', !s.S.caution.fcsHot);
  s.set('ltTest', 'off');
  s.set('apuSw', 'on'); run(20); s.set('engCrank', 'r'); run(25); s.set('throttleR', 'idle'); run(60);
  s.set('ltTest', 'test'); s.tick(0.25);
  ok('LT TEST lights every caption', fa18c.cautions.every(([k]) => s.S.caution[k]));
  run(10);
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
  const lamps = fa18c.controls.filter(c => c.kind === 'lamp' && c.watch);
  const dead = lamps.filter(c => !(c.watch in known));
  ok('every lamp watches something the model sets', lamps.length > 0 && dead.length === 0,
     dead.map(c => c.id).join(', ') || lamps.length + ' lamps');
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
