/* ============================================================
   F/A-18C · the panel, the systems and where each checklist begins.
   That every checklist can be finished is tests/play.mjs.
   ============================================================ */
import { createSim } from '../src/core/sim.js';
import fa18c from '../src/aircraft/fa18c/index.js';
import { ufcNow } from '../src/aircraft/fa18c/ufc.js';
import { createChecklist } from '../src/core/checklist.js';
import { obey, student, views } from './kit.mjs';
import * as C from '../src/aircraft/fa18c/combat.js';
import { aloft } from '../src/aircraft/fa18c/procedures/_common.js';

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

/* ---------------- mistakes, and the way back ----------------
   Each step is reached as a student reaches it. Then something goes wrong, and only what
   the page says is done about it. tests/undo.mjs does this to every switch; these are the
   ones where the switch being back is not the end of it. */
console.log('\nF/A-18C mistakes');
console.log('----------------');
{
  const stood = {};
  function at(id, re) {
    const proc = fa18c.procedures.find(p => p.meta.id === id), i = proc.steps.findIndex(x => re.test(x.t));
    if (!stood[id]) {
      const me = student(fa18c, proc), met = stood[id] = [];
      const note = k => { met[k] ??= { S: structuredClone(me.S), kept: { ...me.K.kept } }; };
      note(0);
      me.run({ watch: (S, k) => note(k) });
    }
    const sim = createSim(fa18c), K = createChecklist(sim, fa18c), V = views(fa18c, sim);
    sim.S = structuredClone(stood[id][i].S);
    K.procedure = proc; K.sync().fill(true, 0, i); K.kept = { ...stood[id][i].kept }; K.curStep = i;
    const run = secs => { for (let t = 0; t < secs; t += .1) { sim.tick(.1); K.check(.1); } };
    K.check(.1);
    /* does as it is told until the step is over; gives back what it was told */
    const follow = (secs = 300) => {
      const told = [];
      for (let t = 0; t < secs && K.curStep === i && !K.completed && !K.sync().every(Boolean); t += .4) {
        K._want = null;
        const c = !K.waiting(K.current()) && fa18c.controls.find(q => q.id === K.target() && q.states), did = c ? obey(fa18c, K, V, {}) : {};
        if (did.no) { told.push(did.no); break; }
        if (did.says) told.push(did.says);
        run(.4);
      }
      return told;
    };
    return { sim, K, S: sim.S, i, run, follow, over: () => K.curStep > i || K.sync().every(Boolean), click: (c, d = 1, n = 1) => { while (n--) sim.click(c, d); } };
  }

  /* the fire test */
  let m = at('cold-start', /hold to TEST A/);
  m.click('fireTest', -1);
  m.run(.5);
  ok('the wrong fire test says so and waits', m.S.sw.fireTest === 'testb' && /TEST B.*TEST A/.test(m.K.waiting(m.K.current())), m.K.waiting(m.K.current()));
  m.follow(); ok('  and the right one follows', m.over() && m.S.fireTest.doneA);

  /* the throttles */
  for (const [k, re] of [['throttleR', /right throttle OFF to IDLE/], ['throttleL', /left throttle OFF to IDLE/]]) {
    m = at('cold-start', re); m.run(3); m.click(k, 1, 2); m.run(20);
    ok(`${k} lit at HALF is not done`, m.S.sw[k] === 'half' && !m.over());
    m.follow(); ok('  until it is at IDLE', m.over() && m.S.sw[k] === 'idle');
  }
  m = at('cold-start', /Parking brake — RELEASE/); m.K.kept = {}; m.S.sw.throttleL = 'mil'; m.click('parkBrake'); m.run(2);
  ok('the brake is not off with a throttle up', !m.over() && m.K.target() === 'throttleL');
  m = at('cold-start', /OBOGS/); m.click('parkBrake'); m.run(2);
  ok('nor let go before its time', m.K.target() === 'parkBrake'); m.follow(); ok('  and it goes back on', m.S.sw.parkBrake === 'engaged');
  m = at('cold-start', /OBOGS/); m.click('fingerLifts'); m.S.sw.rGen = 'off'; m.run(1); m.click('throttleR', -1);
  ok('a running engine stays lit with its generator off', m.S.sw.throttleR === 'idle' && m.S.eng.R.lit);

  /* the alignment */
  m = at('cold-start', /IFA once aligned/); m.click('insKnob', -1); m.run(1);
  ok('INS to OFF loses the alignment', m.S.sw.insKnob === 'off' && !m.S.ins.complete);
  m.click('insKnob', 1, 4); m.run(1);
  ok('  and IFA does not bring it back', m.S.sw.insKnob === 'ifa' && !m.over());
  const told = m.follow();
  ok('  but CV or GND, STD HDG and the wait do', m.over() && m.S.ins.aligned && m.S.sw.insKnob === 'ifa' && told.some(t => /STD HDG/.test(t)), told.join(' '));
  m = at('cold-start', /OBOGS/); m.click('insKnob', -1, 6);
  ok('one in use is not thrown away', m.S.sw.insKnob === 'cv' && m.S.ins.aligned);

  /* BINGO */
  m = at('cold-start', /BINGO/);
  ok('BINGO says how many presses', /8 times/.test(m.follow(.4)[0])); m.follow();
  ok('  and is 8,000 lb', m.over() && m.S.bingo === 8000);
  m = at('cold-start', /BINGO/); m.click('ifeiUp', 1, 11); m.run(1);
  ok('  gone past, it comes back down', m.K.target() === 'ifeiDown' && (m.follow(), m.over() && m.S.bingo === 8000));
  m = at('cold-start', /BINGO/); m.click('ifeiUp', 1, 8); m.run(.5); m.click('ifeiUp'); m.run(1);
  ok('  also by one press too many', !m.over() && m.K.target() === 'ifeiDown' && (m.follow(), m.over() && m.S.bingo === 8000));

  /* the generators, and the UFC functions that have to be turned on */
  for (const g of ['lGen', 'rGen']) {
    m = at('cold-start', /BINGO/); m.click(g, -1); m.run(1);
    ok(`${g} switched off is asked back on`, m.S.sw[g] === 'off' && m.K.target() === g && (m.follow(), m.S.sw[g] === 'norm'), m.K.target());
  }
  for (const [re, fn, keys] of [[/UFC — IFF/, 'iff', ['ufcOnOff', 'ufcTCN', 'ufcIFF']], [/UFC — D\/L/, 'dl', ['ufcOnOff', 'ufcDL', 'ufcDL']]]) {
    m = at('cold-start', re); const was = m.over();
    keys.forEach(k => { m.click(k); m.run(.3); });
    const early = m.over() && !m.S.ufc.on[fn];
    m.follow(); ok(`${fn} is only done when it is on`, !was && !early && m.over() && m.S.ufc.on[fn] && m.S.ufc.page === fn, JSON.stringify(m.S.ufc.on));
  }

  /* the catapult */
  for (const [to, n] of [['mil', 1], ['half', 2], ['idle', 3]]) {
    m = at('carrier-launch', /SALUTE/); m.click('throttleL', -1, n); m.run(15); m.K.confirm(); m.run(10);
    ok(`no salute with a throttle at ${to}`, m.S.sw.throttleL === to && !m.over() && m.S.air.ias < 5 && m.K.target() === 'throttleL');
    m.follow(); ok('  and MAX puts it right', m.over() && m.S.sw.throttleL === 'max');
  }
  m = at('carrier-launch', /GEAR UP/); m.click('throttleR', -1, 2); m.run(20);
  ok('nor a shot', m.S.air.ias < 5 && m.K.target() === 'throttleR');
  m.follow(); ok('  until it is back', m.over() && m.S.air.ias > 120 && m.S.sw.gearHandle === 'up');
  m = at('carrier-launch', /SALUTE/); m.click('flapSw', 1); m.run(9);
  ok('nor with the flaps up', !m.over() && m.K.target() === 'flapSw');
  for (const [k, d] of [['gearHandle', 1], ['flapSw', -1]]) {
    m = at('carrier-launch', /Hold 500 ft/); m.click(k, d); m.run(1);
    ok(`${k} moved back late is put right`, m.K.target() === k && (m.follow(), !['down', 'half', 'full'].includes(m.S.sw[k])));
  }
  m = at('carrier-launch', /throttles out of burner/); m.click('throttleL', -1, 9); m.click('throttleR', -1, 9);
  ok('the lifts are up and still no engine is cut', m.S.sw.throttleL === 'idle' && m.S.eng.L.lit && (m.follow(), m.over()));

  /* the approach */
  for (const re of [/Trim to on-speed/, /Wing on the rounddown/, /call the ball/, /Fly the ball/, /At touchdown/])
    for (const [k, d] of [['hookLever', 1], ['flapSw', 1], ['gearHandle', 1]]) {
      m = at('case1-landing', re); m.click(k, d); m.run(1);
      const shown = m.K.target(); m.follow();
      ok(`${k} up at "${m.K.procedure.steps[m.i].t.slice(0, 18)}"`, shown === k && m.over() && m.S.sw[k] === (k === 'flapSw' ? 'full' : 'down'));
    }
  m = at('case1-landing', /Stopped by the wire/); m.click('hookLever'); m.run(.5);
  ok('the hook stays down until she has stopped', m.S.air.ias > 3 && m.K.target() === 'hookLever' && (m.follow(), m.over() && m.S.sw.hookLever === 'down'));

  for (const k of ['ddiLBright', 'rGen', 'battSw']) {
    m = at('case1-landing', /Hold the turn/); const was = m.S.sw[k]; m.click(k, -1); if (m.S.sw[k] === was) m.click(k, 1); m.run(1);
    ok(`${k} off on the way round goes back on`, m.S.sw[k] !== was && m.K.target() === k && (m.follow(), m.over() && m.S.sw[k] === was));
  }

  /* the frequency */
  for (const keys of ['ufcEnt ufcKeypad ufcOsb ufcClr', 'ufcKeypad ufcClr ufcOsb ufcEnt', 'ufcOsb ufcIFF ufcKeypad ufcEnt', 'ufcOsb ufcClr ufcKeypad ufcClr ufcEnt']) {
    m = at('case1-landing', /127500/);
    keys.split(' ').forEach(k => { m.click(k); m.run(.3); m.K._want = null; m.K.wants(); });      // looking for a hint must type nothing
    const early = m.over(); m.follow();
    ok(`UFC: ${keys.replace(/ufc/g, '')}`, !early && m.over() && ufcNow(m.S).value.comm1 === '127500');
  }

  /* the weight */
  m = at('case1-landing', /Weight/); m.run(3);
  ok('the weight stays up to be read', !m.over() && m.K.target() === 'scDdiR'); m.run(8); ok('  and moves on by itself', m.over());
  m = at('carrier-launch', /Trim — SET/);
  while (!/A\/C WT/.test(m.K.waiting(m.K.current())) && !m.over()) m.follow(.4);
  ok('the trim step gives the weight first', /A\/C WT: 4\d,\d{3} lb, so 16/.test(m.K.waiting(m.K.current())), m.K.waiting(m.K.current()));
}

/* ---------------- the HUD view: the same switches in a second picture ---------------- */
console.log('\nF/A-18C HUD view');
console.log('----------------');
{
  const again = fa18c.controls.filter(c => c.twin), of = id => fa18c.controls.find(c => c.id === id);
  ok('every switch of it is one of the front panel', again.length > 0 && fa18c.controls.every(c => c.view !== 'hud' || c.pb || of(c.twin)?.view === 'front'), again.length + ' of them');
  const s = createSim(fa18c), S = s.S, apart = () => again.filter(c => S.sw[c.id] !== S.sw[c.twin]).map(c => c.id).join(', ');
  fa18c.procedures.find(p => p.meta.id === 'combat').setup(s); s.tick(.1);
  ok('the two are the same to begin with', !apart(), apart());
  const bad2 = [];
  for (const c of again) for (const [moved, other] of [[c.id, c.twin], [c.twin, c.id]]) for (let n = 0; n < 6; n++) {
    s.click(moved, n < 3 ? 1 : -1);
    if (S.sw[moved] !== S.sw[other] || apart()) bad2.push(moved);
  }
  ok('and whichever is moved, the other follows at once', !bad2.length, [...new Set(bad2)].join(', '));
  s.set('ddiLBright', 'day'); s.set('ddiRBright', 'day');
  for (const id of ['masterModeAA', 'masterModeAG']) s.set(id, 'off');
  s.click('hudAA'); ok('A/A in the HUD view does what A/A does', S.sw.masterModeAA === 'aa' && S.ddiPage.l === 'stores' && S.ddiPage.r === 'radar');
  s.click('hudAG'); ok('  and A/G puts it out in both pictures', S.sw.hudAA === 'off' && S.sw.masterModeAA === 'off');
  s.click('hpbL18'); ok('a pushbutton there changes the page', S.ddiPage.l === 'tac');
  const hud = fa18c.gauges.find(g => g.id === 'hudSym'), page = fa18c.gauges.find(g => g.id === 'scDdiL');
  s.set('hudBright', 'on'); s.set('masterModeAG', 'off'); S.ddiPage.l = 'hud';
  const a = hud.data(S), b = page.data(S);
  ok('the HUD and the HUD page read the same', a.m === 'nav' && ['ias', 'alt', 'hdg', 'mach', 'g', 'alpha'].every(k => a[k] === b[k]), `${a.ias} kt, ${a.alt} ft`);
  for (const bank of [0, 45, 60]) {                        // level flight, whatever the bank: the velocity vector lies on the horizon line
    Object.assign(S.air, { bank, aoa: 5, vs: 0, pitch: 5 });
    const d = hud.data(S), el = d.vv * Math.cos(bank * Math.PI / 180) + S.air.pitch;
    ok(`level at ${bank} degrees of bank, the velocity vector is on the horizon`, Math.abs(el) < .05, el.toFixed(2));
  }
  s.click('hudBrt'); ok('BRT to OFF puts the HUD out', S.sw.hudBright === 'off' && !hud.data(S).on);
}

/* ---------------- the fight: what each weapon needs before it goes ---------------- */
console.log('\nF/A-18C stores and radar');
console.log('------------------------');
{
  const get = id => fa18c.gauges.find(g => g.id === id), hudOf = S => get('hudSym').data(S).arms || {}, page = (S, d) => get(d === 'l' ? 'hudDdiL' : 'hudDdiR').data(S);
  function up(scene, weapon, sw = {}) {
    const s = createSim(fa18c), said = []; aloft(scene, { masterArm:'arm', ...sw }, /fox|tws/.test(scene) ? { ias:350, alt:20000 } : {})(s); s.on(m => said.push(m));
    const run = t => { for (let i = 0; i < t * 30; i++) s.tick(1 / 30); }, until = (f, most = 200) => { for (let t = 0; t < most && !f(s.S); t += .5) run(.5); return f(s.S); };
    run(.3); s.set('weaponSel', weapon); run(.2);
    return { s, S: s.S, run, until, said, press: (id, to) => { s.set(id, to); run(.7); }, fire: () => { const n = s.S.fight.shots.length; s.set('trigger', 'in'); run(.7); return s.S.fight.shots.length > n; } };
  }
  let m = up('gun', 'aft', { radarKnob:'off' });
  ok('Weapon Select goes to A/A, STORES and RDR ATTK', m.S.sw.hudAA === 'aa' && m.S.ddiPage.l === 'stores' && m.S.ddiPage.r === 'radar' && C.gunUp(m.S));
  m.run(1); ok('  and the hat goes back by itself', m.S.sw.weaponSel === 'centre');
  ok('no radar: a funnel and no lock circle', !!hudOf(m.S).funnel && !hudOf(m.S).acm);
  m.press('radarKnob', 'opr'); ok('the radar on: the gun takes it to GACQ', m.S.r.acm === 'gacq' && page(m.S, 'r').acm === 'gacq' && page(m.S, 'r').scale === 5);
  ok('  and it locks him in the circle', m.until(C.locked, 10) && !hudOf(m.S).funnel && !!hudOf(m.S).pip);
  m.press('undesig', 'in'); ok('  Undesignate goes back to GACQ, never to search', m.S.r.acm === 'gacq');
  m.s.set('masterArm', 'safe'); m.fire(); ok('SAFE: nothing fires, and it says why', !m.S.fight.gun.fired && /MASTER ARM/.test(m.said.at(-1)), m.said.at(-1));

  m = up('m9r', 'down'); ok('a caged Sidewinder stays on the rail', !m.fire() && /caged/.test(m.said.at(-1)));
  ok('  and growls', fa18c.seeker(m.S) === 'growl' && C.left(m.S) === 6);
  m.s.set('sensorSel', 'fwd'); m.run(.2); ok('Sensor Control FWD is boresight', m.S.r.acm === 'bst' && hudOf(m.S).acm === 'bst');
  m.until(C.locked, 20); m.s.set('uncage', 'held'); m.run(.3); ok('locked and uncaged: the high tone, and it goes', m.until(C.inside, 40) && fa18c.seeker(m.S) === 'lock' && m.fire() && C.left(m.S) === 5);
  m.run(1); ok('  and the cage button is let go', m.S.sw.uncage === 'out');
  m = up('m9r', 'down', { hudHmd:'brt' }); m.press('sensorSel', 'fwd'); ok('with the helmet on it is HACQ instead', m.S.r.acm === 'hacq');

  const lock = m => { m.press('sensorSel', 'right'); while (m.S.r.el < 0) m.press('antElev', 'up'); m.run(6); m.press('tdc', 'in'); m.run(1); m.press('tdcPress', 'in'); return C.locked(m.S); };
  m = up('fox1', 'fwd', {}); ok('a Sparrow needs a lock', !m.fire() && /Lock him/.test(m.said.at(-1)));
  m.run(6); m.press('tdc', 'in'); ok('  the TDC does nothing before it is on the page', /RIGHT first/.test(m.said.at(-1))); ok('  and a beam that looks too low finds nobody', !C.seen(m.S).length);
  ok('  the TDC gives it one from RWS', lock(m) && page(m.S, 'r').stt === 1);
  ok('  SHOOT comes inside RMAX', m.until(C.shoot) && C.target(m.S).rng <= C.zone(m.S).max && hudOf(m.S).shoot === 1, C.target(m.S)?.rng.toFixed(1) + ' nm');
  m.fire(); m.run(4); ok('  and the time to go counts', /TTG$/.test(hudOf(m.S).time), hudOf(m.S).time); m.press('undesig', 'in'); m.run(30);
  ok('  the lock dropped: it misses', m.S.fight.foes[0].gone === null && /Sparrow/.test(m.said.join(' ')));
  m = up('fox1', 'fwd'); lock(m); m.until(C.shoot); m.fire(); ok('  the lock kept: it hits', m.until(S => S.fight.foes[0].gone !== null, 60));
  m = up('fox3', 'right'); lock(m); m.until(C.shoot); m.fire(); ok('an AMRAAM counts to active first', /ACT$/.test(hudOf(m.S).time), hudOf(m.S).time);
  m.until(C.active, 60); m.press('undesig', 'in'); ok('  and after that it needs nobody', m.until(S => S.fight.foes[0].gone !== null, 60));
  m = up('tws', 'right'); m.s.click('hpbR5'); m.run(7); ok('TWS picks an L+S by itself, and narrows the scan', m.S.r.mode === 'tws' && m.S.r.ls >= 0 && m.S.r.az <= 80);
  m.press('sensorSel', 'right'); m.press('tdc', 'in'); m.run(1); m.press('tdcPress', 'in'); const [a, b] = [m.S.r.ls, m.S.r.dt2]; ok('  the TDC makes the other one DT2', b >= 0 && a !== b && page(m.S, 'r').track.some(t => t.dt2));
  m.press('undesig', 'in'); ok('  and Undesignate swaps them', m.S.r.ls === b && m.S.r.dt2 === a);

  /* the helmet */
  m = up('m9x', 'down'); ok('a 9X with the helmet dark sees only what is in front', !get('hudHelmet').data(m.S).on && (m.s.set('uncage', 'held'), m.run(6), !C.holds(m.S)));
  m.s.set('hudHmd', 'brt'); m.run(8); const h = get('hudHelmet').data(m.S), g = m.S.look;
  ok('  lit, it looks where your head looks, and the circle shrinks on him', h.on === 1 && g.x < -15 && C.holds(m.S) && h.nine[2] === .8 && Math.abs(h.nine[0] - h.at[0]) < 1.5, h.nine.join(', '));
  ok('  and goes, far off the nose', m.fire() && m.until(S => S.fight.foes[0].gone !== null, 30));

  /* the warning receiver, the EW page and the dispenser */
  m = up('fox1', 'fwd', { alr67Power:'on' }); m.s.click('hpbL18'); m.s.click('hpbL17'); m.s.set('dispenser', 'on'); m.run(.5);
  const ew = () => page(m.S, 'l');
  ok('EW is on the TAC menu, and shows him in the outer ring', ew().page === 'ew' && ew().heard[0][0] === '29' && ew().heard[0][2] === 'non-lethal' && ew().ale === 'SF TEST');
  ok('  the ALR-67 has the same, in both pictures', ['dgAlr67', 'hudAlr67'].every(id => JSON.stringify(get(id).data(m.S).seen[0].slice(0, 3)) === JSON.stringify(ew().heard[0].slice(0, 3))));
  m.press('dispenseSw', 'aft'); ok('  nothing comes out while it tests itself', m.S.cm.chaff === 60 && /testing/.test(m.said.at(-1)));
  m.run(7); ok('  then STBY, and still nothing', ew().ale === 'STBY' && (m.press('dispenseSw', 'aft'), m.S.cm.chaff === 60) && /STBY/.test(m.said.at(-1)));
  m.s.click('hpbL19'); ok('  MODE does nothing before ALE-47 is boxed', m.S.cm.mode === 'STBY'); m.s.click('hpbL8'); m.s.click('hpbL19');
  m.press('dispenseSw', 'aft'); m.run(6); ok('  MAN 1: program 1 is 30 chaff and 20 flares in all', ew().ale === 'MAN 1' && m.S.cm.chaff === 30 && m.S.cm.flare === 10, `${m.S.cm.chaff}, ${m.S.cm.flare}`);
  m.s.set('masterArm', 'safe'); m.press('dispenseSw', 'aft'); m.run(2); ok('  and nothing at SAFE', m.S.cm.chaff === 30 && /MASTER ARM/.test(m.said.at(-1)));
  m.s.click('hpbL14'); ok('  HUD puts him on the HUD as well', get('hudSym').data(m.S).rwr.length === 1);
  /* what beats a missile is the beam and chaff, and neither alone */
  for (const [chaff, says] of [[true, 'beaten'], [false, 'hit']]) {
    m = up('defend', 'right', { alr67Power:'on', dispenser:'on' }); m.run(7); m.S.cm.box = m.S.cm.hud = true; m.S.cm.mode = 'MAN 1';
    ok('he shoots, and the ring says so', m.until(S => S.fight.foes[0].radar === 'launch', 60) && C.threats(m.S)[0].ring === 'critical' && C.warning(m.S) === 'guides');
    m.until(C.abeam, 30); if (chaff) m.press('dispenseSw', 'aft'); m.until(S => S.tac.beaten || !C.missileAt(S), 60);
    ok(`  on the beam ${chaff ? 'with chaff he loses you' : 'without chaff he does not, and shoots again'}`, m.S.tac.beaten === chaff && (chaff || m.until(C.missileAt, 30)), says);
  }
}

/* ---------------- what the stores page and the switches are held to ---------------- */
{
  const go = (scene, sw = {}) => { const s = createSim(fa18c), said = []; aloft(scene, { masterArm:'arm', ...sw }, /fox|tws/.test(scene) ? { ias:350, alt:20000 } : {})(s); s.on(m => said.push(m));
    const run = t => { for (let i = 0; i < t * 30; i++) s.tick(1 / 30); }; run(.3); return { s, S: s.S, said, run, put: (id, to) => { s.set(id, to); run(.7); } }; };
  const stores = S => fa18c.gauges.find(g => g.id === 'hudDdiL').data(S), says = (S, n) => fa18c.controls.find(c => c.id === 'hpbL' + n).says(S);
  let m = go('fox1'); m.put('weaponSel', 'fwd');
  ok('MODE opens LOFT, NORM and HELO over its own buttons', says(m.S, 7) === 'MODE' && !stores(m.S).row && (m.s.click('hpbL7'), [6, 7, 8].map(n => says(m.S, n)).join() === 'LOFT,NORM,HELO') && stores(m.S).row === 1 && m.S.w.mode === 'LOFT');
  m.s.click('hpbL7'); ok('  and NORM is chosen there', m.S.w.mode === 'NORM' && !stores(m.S).row && says(m.S, 7) === 'MODE');
  const first = (scene, to) => { const m = go(scene); m.put('weaponSel', to); const d = stores(m.S); return d.at + ' of ' + d.load[d.at][2]; };
  ok('the first Sidewinder is on station 2, the first AMRAAM on 8', first('m9', 'down') === '2 of 2' && first('m9x', 'down') === '2 of 2' && first('fox3', 'right') === '8 of 2', first('m9', 'down') + ', ' + first('fox3', 'right'));
  m = go('m9', { irCool:'off' }); m.put('weaponSel', 'down'); m.s.set('uncage', 'held'); m.run(12); ok('a warm Sidewinder has nobody at drill range', !C.holds(m.S) && C.tone(m.S) === 'growl'); m.s.set('trigger', 'in'); ok('  and says what is missing', /IR COOL/.test(m.said.at(-1)), m.said.at(-1));
  m.s.set('irCool', 'norm'); m.run(6); ok('  cooled, it has', C.holds(m.S));
  m = go('gun'); m.put('hudAA', 'aa'); m.s.click('hudAA'); m.run(2); m.put('weaponSel', 'right'); m.run(3); ok('a weapon the drill has not got is said once', m.said.length === 1 && /no AMRAAM/.test(m.said[0]), m.said.join(' | '));
  const far = go('tws'), [f, g] = far.S.fight.foes, apart = Math.abs(f.brg - g.brg); ok('the two of the TWS drill can be told apart, and are in one search', apart > 20 && apart < 38, apart + '\u00b0');
}

/* ---------------- nobody gets stuck ----------------
   Somebody who only does what the line under the step says, after one thing has gone wrong at each step of a drill. */
console.log('\nF/A-18C drills, gone wrong');
console.log('--------------------------');
{
  const drill = id => fa18c.procedures.find(p => p.meta.id === id), KEEP = ['done', 'passed', 'curStep', 'kept', 'out', 'aim', 'back', 'detour', 'seen', 'dwell', 'already', 'flush'];
  const starts = p => { const me = student(fa18c, p, 1 / 20), out = []; let last = -1; me.run({ watch(S, i) { if (i !== last && !me.K.sync().every(Boolean)) { last = i; out.push([i, structuredClone(S), Object.fromEntries(KEEP.map(k => [k, structuredClone(me.K[k])]))]); } } }); return out; };
  function after(p, [, S, K], harm) {
    const me = student(fa18c, p, 1 / 20); for (const k of Object.keys(me.S)) delete me.S[k]; Object.assign(me.S, structuredClone(S)); Object.assign(me.K, structuredClone(K));
    harm(me); const V = views(fa18c, me.sim), t0 = me.S.t; let w = .6, mute = 0;
    while (!me.K.sync().every(Boolean)) {
      if (me.S.t - t0 > 500) return `#${me.K.curStep + 1} at ${me.K.target()}, after 500 s`;
      if ((w -= .05) <= 0) { w = .6; const c = fa18c.controls.find(c => c.id === me.K.target()); if (c && !me.K.already) { me.K._want = null; const r = obey(fa18c, me.K, V, {}, () => me.frame()); if (r.no) return r.no; mute = r.says || me.K.waiting(me.K.current()) ? 0 : mute + .6; if (mute > 40) return `#${me.K.curStep + 1} points at ${c.id} without a word`; } }
      me.frame();
    }
    const n = {}; for (const [, m] of me.said) if ((n[m] = (n[m] || 0) + 1) > 8) return 'says over and over: ' + m;
    return '';
  }
  const wait = (me, t) => { for (let i = 0; i < t * 20; i++) me.frame(); }, put = (me, id, v) => { me.S.touched[id] = true; me.sim.set(id, v); me.S.hand[id] = me.S.sw[id]; wait(me, .7); };
  const HARM = {
    'the drum emptied off him': [['gun', 'gun-radar'], me => { for (let t = 0; t < 30 && C.gunHot(me.S); t += .05) { me.S.fight.stick.x = 1; me.sim.set('trigger', 'in'); me.frame(); } me.S.fight.stick.x = 0; }],
    'both generators off': [['gun-radar', 'aim9m-radar', 'aim7', 'aim120-tws', 'defend'], me => { put(me, 'rGen', 'off'); put(me, 'lGen', 'off'); }],
    'both engines out': [['aim7', 'defend'], me => { put(me, 'throttleL', 'off'); put(me, 'throttleR', 'off'); }],
    'another weapon, then a generator': [['aim9m-radar', 'aim7', 'aim120', 'aim120-tws'], (me, id) => { put(me, 'weaponSel', id === 'aim7' ? 'right' : 'fwd'); put(me, 'rGen', 'off'); }],
    'the antenna at its lowest': [['aim7', 'aim120', 'aim120-tws'], me => { if (me.S.r.stt) return; me.S.r.el = -20; wait(me, 8); }],
    'and at its highest': [['aim7', 'aim120', 'aim120-tws'], me => { if (me.S.r.stt) return; me.S.r.el = 20; wait(me, 8); }],
    'IR COOL off': [['aim9m', 'aim9m-radar', 'aim9x'], me => put(me, 'irCool', 'off')],
    'the pages gone': [['gun', 'aim7', 'aim120-tws', 'defend'], me => { me.sim.click('hpbL18'); me.sim.click('hpbR18'); }],
  };
  const from = new Map();
  for (const [name, [ids, harm]] of Object.entries(HARM)) {
    const odd = []; let n = 0;
    for (const id of ids) { const p = drill(id); if (!from.has(id)) from.set(id, starts(p)); for (const at of from.get(id)) { n++; const no = after(p, at, me => harm(me, id)); if (no) odd.push(`${id} from #${at[0] + 1}: ${no}`); } }
    ok(name, !odd.length, odd.slice(0, 3).join('; ') || n + ' starts');
  }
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
