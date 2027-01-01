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
import * as gps from '../src/aircraft/fa18c/gps.js';
import * as maverick from '../src/aircraft/fa18c/mav.js';
import { hudMarks, smsData } from '../src/aircraft/fa18c/strike.js';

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

/* ---------------- bombs ----------------
   That the three drills can be worked to the end is tests/fight.mjs. Here: the menu, a release that is refused says why,
   and the words say nothing the guide's pages do not print. */
console.log('\nF/A-18C bombs');
console.log('-------------');
{
  const { rounds } = C, ids = ['mk82-ccip', 'mk82-auto', 'mk20-ccip'], mine = fa18c.procedures.filter(p => ids.includes(p.meta.id));
  ok('the three are in the group Air to ground', mine.length === 3 && mine.every(p => p.meta.group === 'Air to ground' && p.meta.fight === 'ground'), mine.map(p => p.meta.id).join(', '));
  const words = mine.flatMap(p => p.steps.map(s => s.t + ' ' + (s.note || ''))).filter(t => /do not open|milliseconds/i.test(t));
  ok('no word of what happens under the burst height, or of MAN', !words.length, words.join(' | '));
  const jet = id => { const sim = createSim(fa18c), said = []; fa18c.procedures.find(p => p.meta.id === id).setup(sim); sim.on(m => said.push(m)); sim.tick(.05);
    return { sim, S: sim.S, said, press: (c, n = 1) => { while (n--) { sim.click(c, 1); sim.tick(.05); } return said.at(-1); }, set: () => { sim.set('hudArm', 'arm'); sim.click('hudAG'); sim.tick(.05); } }; };
  let m = jet('mk82-ccip');
  ok('release with MASTER ARM at SAFE says so', /MASTER ARM is at SAFE/.test(m.press('wpnRel')) && !m.S.strike.falling.length, m.said.at(-1));
  m.set();
  ok('  with no bomb chosen too', /No bomb is chosen/.test(m.press('wpnRel', 2)) && !m.S.strike.falling.length, m.said.at(-1));
  m.press('hpbL6'); m.press('hpbL5'); m.press('hpbL3');
  ok('PB 5 and PB 3 take CCIP off the list', m.S.sms.progs[1].mode === 'CCIP' && !m.S.sms.menu);
  ok('the trigger drops nothing, and does not ask for A/A', /release button/.test(m.press('trigger')) && !/A\/A/.test(m.said.at(-1)), m.said.at(-1));
  m.press('hpbL4'); m.press('hpbL4'); m.press('hpbL14'); m.press('hudOpt1'); m.press('hudKeypad');
  ok('the keypad types into the option chosen, and nothing changes before ENT', m.S.sms.typed === '2' && m.S.sms.progs[1].qty === 1);
  m.press('hudEnt');
  ok('  and ENT enters it', m.S.sms.progs[1].qty === 2);
  m.press('ufcAP');
  ok('another function on the UFC takes it back from STORES', !m.S.sms.ufc);
  m = jet('mk20-ccip'); m.set(); m.press('hpbL6'); m.press('hpbL4');
  ok('a Rockeye has PRI and VT, and no HT before VT', m.press('hpbL1') === m.said.at(-1) && m.S.sms.progs[1].ht === 300);
  m.press('hpbL3'); m.press('hpbL1');
  ok('  after VT one press makes it 1500', m.S.sms.progs[1].mfuz === 'VT' && m.S.sms.progs[1].ht === 1500);
  m = jet('mk82-auto'); m.set();
  ok('the TDC before the sensor switch says what is missing', /Sensor Control Switch FWD/.test((m.press('tdcPress'), m.said.at(-1))) && !m.S.strike.mark, m.said.at(-1));

  /* rockets and the gun: pages 390 to 393 */
  console.log('\nF/A-18C rockets and gun'); console.log('-----------------------');
  const two = ['rockets-ccip', 'gun-strafe'].map(id => fa18c.procedures.find(p => p.meta.id === id)), text = two.flatMap(p => [p.meta.brief, ...p.steps.map(s => s.t + ' ' + (s.note || ''))]).join(' ');
  ok('both are in the group Air to ground', two.every(p => p && p.meta.group === 'Air to ground' && p.meta.fight === 'ground'));
  ok('no angle, no distance and no unwinding ring in their words: those pages do not print them', !/\d\s*°|\d\s*(ft|nm|feet|miles)|o.clock|unwind/i.test(text));
  ok('the keys of the guide', two[0].steps.filter(s => s.key).map(s => s.key).join() === 'RALT + SPACE' && two[1].steps.filter(s => s.key).map(s => s.key).join() === 'SPACE');
  const lit = (m, n) => { const c = fa18c.controls.find(c => c.id === 'hpbL' + n); return c.live(m.S) ? c.says(m.S) : ''; }, glass = m => hudMarks(m.S), stores = m => smsData(m.S);
  const dive = (m, until, limit = 120) => { for (let t = 0; t < limit && !until(m.S); t += 1 / 30) m.sim.tick(1 / 30); return until(m.S); }, aiming = S => S.strike.run?.leg === 'aim';
  m = jet('rockets-ccip');
  ok('a rocket with MASTER ARM at SAFE: refused, and why', /MASTER ARM is at SAFE/.test(m.press('wpnRel')) && !m.S.strike.falling.length, m.said.at(-1));
  m.set(); m.press('hpbL2'); m.press('hpbL20');
  ok('before 68R is chosen nothing stands beside the left buttons', [5, 4, 3, 2, 20].every(n => !lit(m, n)) && stores(m).fire === 'SAL' && stores(m).mtr === 'M4' && !glass(m).mode);
  for (const [n, why] of [[6, /68R/], [3, /SGL/], [20, /M66/], [5, /CCIP/]]) { m.sim.set('wpnRel', 'out'); const said = m.press('wpnRel'); ok(`without PB ${n}: refused, and why`, why.test(said) && !m.S.strike.falling.length, said); m.press('hpbL' + n); }
  ok('68R, SGL, M66, CCIP are boxed, and station 2 is up', JSON.stringify([stores(m).sta, stores(m).fire, stores(m).mtr, stores(m).rkt, stores(m).at]) === '[1,"SGL","M66","CCIP",2]');
  ok('the HUD says CCIP and RKT 42, with the ring', glass(m).mode === 'CCIP' && glass(m).left === 'RKT  42' && !!glass(m).ring);
  m.press('hpbL4'); ok('MAN takes the ring away', glass(m).mode === 'MAN' && !glass(m).ring); m.press('hpbL5');
  m.press('hpbL2'); ok('SAL is boxed by PB 2', stores(m).fire === 'SAL'); m.press('hpbL3');
  m.sim.set('wpnRel', 'out'); ok('level still: refused', /dive has not begun/.test(m.press('wpnRel')), m.said.at(-1));
  ok('the trigger: that is the gun', /trigger is for the gun/.test(m.press('trigger')), m.said.at(-1));
  ok('into the dive', dive(m, aiming)); m.sim.set('wpnRel', 'out');
  ok('before IN RNG: refused, and why', !glass(m).rng && /wait for IN RNG/.test(m.press('wpnRel')) && !m.S.strike.falling.length, m.said.at(-1));
  ok('IN RNG comes up, without the X', dive(m, S => hudMarks(S).rng) && !glass(m).x); m.sim.set('wpnRel', 'out'); m.press('wpnRel');
  ok('one press, one rocket, from station 2', m.S.strike.falling.length === 1 && glass(m).left === 'RKT  41' && m.S.w.load[2][1] === 13);
  m.sim.set('wpnRel', 'out'); m.press('wpnRel'); ok('and one more with the next', glass(m).left === 'RKT  40');
  ok('he burns, and the X comes up', dive(m, S => hudMarks(S).x) && dive(m, S => S.strike.things[1].gone !== null));
  m = jet('rockets-ccip'); m.set(); for (const n of [6, 3, 20, 5]) m.press('hpbL' + n); for (const n of [2, 3, 7, 8]) m.S.w.load[n][1] = 0;
  ok('with the pods empty it says so', /pods are empty/.test(m.press('wpnRel')), m.said.at(-1)); ok('  and they are filled again, with one word', dive(m, S => S.w.load[2][1] === 14, 5) && m.said.filter(w => /hangs new ones/.test(w)).length === 1);
  m = jet('gun-strafe'); m.set();
  ok('the gun drill begins with 68R boxed, M50, LO and MAN', JSON.stringify([stores(m).sta, stores(m).gun, stores(m).shot, stores(m).rate, stores(m).cannon]) === '[1,0,"m50","lo","MAN"]');
  for (const [n, why] of [[11, /GUN on STORES/], [1, /PGU/], [20, /HI/], [5, /CCIP/]]) { m.sim.set('trigger', 'out'); const said = m.press('trigger'); ok(`without PB ${n}: no burst, and why`, why.test(said) && !m.S.fight.gun.on, said); m.press('hpbL' + n); }
  ok('GUN, PGU, HI, CCIP are boxed and 68R is not', JSON.stringify([stores(m).sta, stores(m).gun, stores(m).shot, stores(m).rate, stores(m).cannon]) === '[0,1,"pgu","hi","CCIP"]');
  ok('M50 is PB 2 and PGU is PB 1', lit(m, 2) === 'M50' && lit(m, 1) === 'PGU' && lit(m, 3) === '');
  m.press('hpbL2'); ok('  PB 2 takes M50', stores(m).shot === 'm50'); m.press('hpbL1');
  ok('the HUD says CCIP and GUN 578', glass(m).mode === 'CCIP' && glass(m).left === 'GUN 578');
  ok('the release button: that is not the gun', /gun has its trigger/.test(m.press('wpnRel')), m.said.at(-1));
  ok('IN RNG in the dive', dive(m, S => hudMarks(S).rng)); m.sim.set('trigger', 'out'); m.press('trigger'); dive(m, S => S.strike.things[1].gone !== null, 15);
  const hit = fa18c.gauges.find(g => g.id === 'hudHit'); ok('and the picture from outside is there for the gun too', hit.data(m.S).on === 1 && /burning/.test(hit.read(m.S)), hit.read(m.S));
  ok('one squeeze is a burst, and the truck burns', rounds(m.S) < 530 && rounds(m.S) > 480 && m.S.strike.things[1].gone !== null, rounds(m.S) + ' left');
  m = jet('gun-strafe'); m.set(); for (const n of [11, 1, 20, 5]) m.press('hpbL' + n); m.S.fight.gun.fired = 578;
  ok('with the drum empty it says so', /drum is empty/.test(m.press('trigger')) && glass(m).left === 'GUN XXX', m.said.at(-1)); ok('  and it is filled again', dive(m, S => rounds(S) === 578, 5));
  m.press('hpbL6'); ok('68R takes the box from GUN', stores(m).sta === 1 && stores(m).gun === 0);
  /* the nose held up after something has gone, and before: nobody flies on for a minute with nothing to do, and another dive comes */
  for (const [id, set, fire] of [['rockets-ccip', [6, 3, 20, 5], 'wpnRel'], ['gun-strafe', [11, 1, 20, 5], 'trigger']]) for (const shot of [true, false]) {
    m = jet(id); m.set(); for (const n of set) m.press('hpbL' + n); m.S.strike.things[1].hard = 1e6; dive(m, S => hudMarks(S).rng); if (shot) m.press(fire); let t = 0, up = false;
    for (; t < 60 && !(up && aiming(m.S)); t += 1 / 30) { if (!up) { m.S.fight.stick.y = 1; m.S.fight.stick.idle = 0; } else m.S.fight.stick.y = 0; if (m.S.strike.run.leg === 'up') up = true; m.sim.tick(1 / 30); }
    ok(`${id}: the nose held up ${shot ? 'after' : 'without'} a shot: another dive`, up && t < 45, `${t.toFixed(0)} s`);
  }
  ok('in the drills with bombs PB 11 does nothing', (m = jet('mk82-ccip'), m.set(), lit(m, 11)) === '');
}

/* ---------------- GPS weapons ---------------- pages 395 to 431 and 264 to 284 */
console.log('\nF/A-18C GPS weapons');
console.log('-------------------');
{
  const ids = ['gbu38-load', 'gbu38-pp', 'gbu38-too', 'agm154-too'], mine = fa18c.procedures.filter(p => ids.includes(p.meta.id)), by = id => mine.find(p => p.meta.id === id), bare = t => t.replace(/<.*?>/g, '');
  ok('the four are in the group Air to ground', mine.map(p => p.meta.id).join() === ids.join() && mine.every(p => p.meta.group === 'Air to ground' && p.meta.phase === 'combat'));
  const keys = id => by(id).steps.filter(s => s.key).map(s => s.key).join();
  ok('the keys the guide prints, and no others', keys('gbu38-load') === '' && keys('gbu38-pp') === 'RALT + SPACE' && keys('gbu38-too') === 'S,S,ENTER,RALT + SPACE' && keys('agm154-too') === 'RALT + SPACE,RALT + SPACE', ids.map(keys).join(' | '));
  const jet = id => { const sim = createSim(fa18c), said = []; by(id).setup(sim); sim.on(m => said.push(m)); const run = (secs, until) => { for (let t = 0; t < secs && !until?.(sim.S); t += 1 / 30) sim.tick(1 / 30); return until ? until(sim.S) : undefined; }; run(.05);
    return { sim, S: sim.S, G: sim.S.gps, said, run, press: (...l) => { for (const c of l) { sim.click(c, 1); run(.05); } return said.at(-1) || ''; } }; };
  const read = (m, id) => fa18c.gauges.find(g => g.id === id).read(m.S), glass = m => (hudMarks(m.S).rows || []).map(r => r[1]), lit = (m, id) => { const c = fa18c.controls.find(c => c.id === id); return c.live(m.S) ? c.says(m.S) : ''; };
  /* on the ramp */
  let m = jet('gbu38-load'); m.press('pbL18', 'pbL5'); ok('J-82 stands over PB 6, and aligns only once it is chosen', lit(m, 'pbL6') === 'J-82' && m.G.al === 0);
  m.press('pbL6'); ok('10 UNST first, with TIMING', /10 UNST, TIMING 9:5/.test(read(m, 'scDdiL')), read(m, 'scDdiL')); const seen = new Set(); m.run(20, S => { seen.add(/ALN QUAL (\d\d \w+)/.exec(read(m, 'scDdiL'))[1]); return S.gps.al > 181; });
  ok('over 06 MARG to 01 GOOD, and TIMING goes', [...seen].join() === '10 UNST,06 MARG,03 GOOD,01 GOOD' && !/TIMING/.test(read(m, 'scDdiL')), [...seen].join());
  m.press('pbL3'); ok('EFUZ: OFF, INST and VT1', lit(m, 'pbL5') === 'OFF' && lit(m, 'pbL4') === '' && lit(m, 'pbL3') === 'INST' && lit(m, 'pbL2') === 'VT1'); m.press('pbL3', 'pbL11', 'pbL3');
  ok('REL TYPE: MAN, AUTO LOFT and FD', lit(m, 'pbL5') === 'MAN' && lit(m, 'pbL4') === 'AUTO LOFT' && lit(m, 'pbL3') === 'FD'); m.press('pbL5'); ok('no STEP with one station', lit(m, 'pbL13') === '');
  m.press('pbL15'); ok('QTY: the four stations and RTN', [11, 12, 13, 14, 15].map(n => lit(m, 'pbL' + n)).join() === 'STA2,STA3,STA7,STA8,RTN'); m.press('pbL12', 'pbL13', 'pbL14', 'pbL15'); ok('QTY 4, and STEP is there', /QTY 4/.test(read(m, 'scDdiL')) && lit(m, 'pbL13') === 'STEP');
  m.press('pbL4', 'pbL14'); const windows = () => [1, 2, 3, 4, 5].map(i => read(m, 'dgUfcOpt' + i)).join('/'); ok('TGT UFC: TERM, POSN, ELEV', windows() === 'TERM/blank/POSN/ELEV/blank', windows());
  m.press('ufcOsb'); ok('ELEV: FEET and MTRS', windows() === 'blank/blank/FEET/MTRS/blank', windows()); m.press('ufcKeypad'); ok('without an option chosen nothing is typed', read(m, 'dgUfcPad') === 'blank');
  m.press('ufcOsb', 'ufcKeypad', 'ufcEnt'); ok('in MTRS it is the wrong height, and the hint goes back to FEET', m.G.tgt.elev === '5745 MTR' && gps.need(m.S, 'elev') === 'hudOpt3', m.G.tgt.elev);
  m.press('ufcOpt3', 'ufcKeypad', 'ufcEnt', 'pbL14', 'pbL14', 'ufcOpt3', 'ufcOpt1', 'ufcKeypad'); ok('the latitude in two halves', read(m, 'dgUfcPad') === "N 30\u00b017'15" && windows() === 'LAT, selected/blank/LON/blank/blank', read(m, 'dgUfcPad')); m.press('ufcEnt'); ok('  and the scratchpad resets', read(m, 'dgUfcPad') === 'blank');
  m.press('ufcKeypad', 'ufcEnt', 'ufcOpt3', 'ufcKeypad', 'ufcEnt'); ok('half a longitude is no target yet', /no coordinates/.test(read(m, 'scDdiL'))); m.press('ufcKeypad', 'ufcEnt');
  ok('target 1 of page 396', read(m, 'scDdiL').includes('N 30\u00b0 17\' 15.33" E 56\u00b0 57\' 49.29" ELEV 5745 FT WGS'), read(m, 'scDdiL')); const order = []; for (let i = 0; i < 4; i++) { m.press('pbL13'); order.push(m.G.sta); } ok('STEP goes 3, 8, 7, 2', order.join() === '3,8,7,2', order.join());
  m.press('pbL13'); ok('station 3 has its own', /15\.83" E 56. 57' 45\.54"/.test(read(m, 'scDdiL')), read(m, 'scDdiL'));
  /* every refusal has its reason, the deepest one first */
  const refused = (m, why, what) => { m.sim.set('wpnRel', 'out'); const n = m.S.strike.count, said = m.press('wpnRel'); ok(`refused: ${what}`, why.test(said) && m.S.strike.count === n && !m.G.held, said); };
  m = jet('gbu38-pp'); refused(m, /MASTER ARM is at SAFE/, 'MASTER ARM'); m.press('hudArm'); refused(m, /Not in A\/G/, 'A/G'); m.press('hudAG', 'hpbL6'); refused(m, /No weapon is chosen/, 'J-82 not boxed'); m.press('hpbL6', 'hpbL5'); refused(m, /MODE is not PP/, 'TOO'); m.press('hpbL5', 'hpbL3', 'hpbL5'); refused(m, /EFUZ/, 'fuze off'); m.press('hpbL3', 'hpbL3', 'hpbL11', 'hpbL3', 'hpbL3'); refused(m, /release type/, 'FD'); m.press('hpbL3', 'hpbL5', 'hpbL15', 'hpbL11', 'hpbL15'); refused(m, /QTY/, 'three stations'); m.press('hpbL15', 'hpbL11', 'hpbL15', 'hpbL4', 'hpbL7'); refused(m, /wrong point/, 'PP2'); m.press('hpbL6', 'hpbL19');
  refused(m, /Too early: \d+ s to go/, 'out of range'); m.press('hpbR18', 'hpbR18', 'hpbR2'); ok('the HUD has TMR, MAN and J-82 PP', /TMR/.test(glass(m).join()) && glass(m).includes('MAN') && glass(m).includes('J-82 PP'), glass(m).join());
  ok('IN RNG, on both', m.run(60, S => gps.inRng(S)) && glass(m).includes('IN RNG') && /IN RNG/.test(read(m, 'hudDdiL')) && /launch circles/.test(read(m, 'hudDdiR'))); refused(m, /not IN ZONE yet/, 'IN RNG only'); ok('IN ZONE, with TOF, and the circles go', m.run(60, S => gps.inZone(S)) && glass(m).includes('IN ZONE') && /TOF 01:/.test(read(m, 'hudDdiL')) && /in zone/.test(read(m, 'hudDdiR')), read(m, 'hudDdiL'));
  m.sim.set('wpnRel', 'out'); m.press('wpnRel'); m.run(.7); m.press('wpnRel'); ok('let go of after one: one has gone, and three are left', m.S.strike.count === 1 && !gps.sent(m.S) && gps.fires(m.S) === 'wpnRel'); m.run(1); m.press('wpnRel'); m.run(4); ok('held: the other three, in the order of STEP from station 3 on (2 was taken out and put back)', gps.sent(m.S) && m.said.filter(s => /Bomb gone/.test(s)).map(s => s.match(/\d/)[0]).join() === '3,8,7,2', m.said.filter(w => /gone/.test(w)).join(' ')); ok('FLT counts, and each finds its own truck', /FLT 01:/.test(read(m, 'hudDdiL')) && m.run(60, S => gps.burnt(S)) && m.S.strike.things.filter(o => o.gone !== null).length === 4);
  /* far off the line, or nothing pressed: another run, and never past him for good */
  m = jet('gbu38-pp'); m.press('hudArm', 'hudAG', 'hpbR18', 'hpbR18', 'hpbR2', 'hpbL11'); m.run(700, () => m.said.some(w => /another run/.test(w))); ok('nothing let go: another run, and it says so', /Too close now/.test(m.said.at(-1)) && m.run(90, S => gps.inZone(S)), m.said.at(-1));
  for (const x of [-1, 1]) { m = jet('gbu38-pp'); m.press('hudArm', 'hudAG', 'hpbR18', 'hpbR18', 'hpbR2', 'hpbL11'); for (let t = 0; t < 30; t += 1 / 30) { Object.assign(m.S.fight.stick, { x, idle: 0 }); m.sim.tick(1 / 30); } m.S.fight.stick.x = 0; m.S.fight.stick.idle = 99; let t = 0; while (t < 90 && !gps.inZone(m.S)) { m.sim.tick(1 / 30); t += 1 / 30; } m.run(40, S => gps.lined(S)); ok(`the nose held ${x < 0 ? 'left' : 'right'} for half a minute, and let go: he comes back on to it`, t < 75 && gps.lined(m.S), t.toFixed(0) + ' s'); }
  /* the pod */
  m = jet('gbu38-too'); m.press('hudAG', 'hpbL6', 'hpbR18', 'hpbR6'); ok('the pod in STBY is stowed', /STBY, stowed/.test(read(m, 'hudDdiR')), read(m, 'hudDdiR')); m.press('undesig'); ok('  and says what it wants', /FLIR switch to ON/.test(m.said.at(-1)), m.said.at(-1));
  m.sim.set('flirSw', 'on'); m.run(.1); m.sim.set('sensorSel', 'right'); m.run(1); ok('RIGHT gives it the TDC', m.G.pod.own && /OPR/.test(read(m, 'hudDdiR')) && /TDC here/.test(read(m, 'hudDdiR')));
  m.press('undesig'); ok('one press does nothing yet', m.G.pod.look === 'stow'); m.press('undesig'); ok('two: VVSLV', m.G.pod.look === 'vv' && lit(m, 'hpbR13') === 'VVSLV'); m.run(1); m.press('undesig', 'undesig'); ok('two more: snowplow, 0 and -8', m.G.pod.look === 'snow' && Math.abs(m.G.pod.az) < .1 && Math.abs(m.G.pod.el + 8) < .1);
  m.press('tdcPress'); ok('nothing is designated beside the truck', !m.G.dsg && /not on the truck/.test(m.said.at(-1)), m.said.at(-1)); m.run(1); m.sim.set('sensorSel', 'right'); m.run(1); ok('  nor tracked, for then it could not be slewed', !m.G.pod.track && /no longer be slewed/.test(m.said.at(-1)), m.said.at(-1));
  m.press('tdc'); ok('one press slews it on', m.run(15, S => S.gps.pod.aimed)); m.sim.set('sensorSel', 'right'); m.run(1); ok('ATRK', /ATRK/.test(read(m, 'hudDdiR'))); m.press('tdcPress'); ok('designated: TGT on both, FLIR on the HUD', m.G.dsg === 'flir' && /TGT/.test(read(m, 'hudDdiR')));
  m.press('hpbL11', 'hpbL4'); ok('in PP the bomb does not take it', /MISSION PP1/.test(read(m, 'hudDdiL'))); m.press('hpbL5'); ok('in TOO it has the coordinates of page 412', read(m, 'hudDdiL').includes('N 30\u00b0 17\' 15.22" E 56\u00b0 57\' 49.02" ELEV 1751 MTR WGS'), read(m, 'hudDdiL'));
  m.run(1); m.press('undesig'); ok('Undesignate, once, lets go of it again', !m.G.dsg && !m.S.strike.mark && m.G.pod.look === 'snow'); m.sim.set('flirSw', 'off'); m.run(.5); m.sim.set('flirSw', 'on'); m.run(.1); ok('switched off it has to warm up again, and no press is asked for meanwhile', /warms up/.test(gps.podWaits(m.S)) && m.run(10, S => gps.podUp(S)), gps.podWaits(m.S));
  m = jet('gbu38-too'); m.press('hudAG', 'hpbR18', 'hpbR6'); m.sim.set('flirSw', 'on'); m.run(.1); m.sim.set('sensorSel', 'right'); m.run(1); m.press('hpbR6', 'hpbR5', 'hpbR5', 'hpbR5', 'hpbR5', 'undesig', 'undesig'); m.run(1); m.press('undesig', 'undesig', 'tdc'); ok('zoomed in first, the slew takes no longer', m.run(10, S => S.gps.pod.aimed), 'within 10 s');
  /* the JSOW */
  m = jet('agm154-too'); m.press('hudAG', 'hpbL6', 'hpbL5', 'hpbL3', 'hpbL3', 'hpbL11', 'hpbL4', 'hpbL14'); ok('TOO UFC: HDG, HT, VEL', windows() === 'HDG/blank/HT/blank/VEL', windows()); ok('HT is 1500 as it comes', /HT 1500/.test(read(m, 'hudDdiL'))); m.press('hudOpt3', 'hudKeypad', 'hudEnt', 'hpbL19', 'hudArm', 'hpbR18', 'hpbR18', 'hpbR2'); ok('and 100 after ENT', m.G.ht === 100);
  ok('waypoint 0 cannot be designated', lit(m, 'hpbR14') === ''); refused(m, /Nothing is designated/, 'no waypoint'); m.press('hpbR12', 'hpbR14'); ok('WPDSG: TGT 1', /TGT 1/.test(read(m, 'hudDdiR')) && lit(m, 'hpbR14') === '', read(m, 'hudDdiR')); ok('IN RNG', m.run(60, S => gps.inRng(S))); m.sim.set('wpnRel', 'out'); m.press('wpnRel'); m.run(1); ok('the first one goes from station 8', gps.stage(m.S) === 1 && /station 8/.test(m.said.at(-1)), m.said.at(-1));
  refused(m, /on its way there already/, 'the next one at the same waypoint'); m.press('hpbR12'); ok('waypoint 2 is WYPT again', /WYPT 2/.test(read(m, 'hudDdiR'))); m.press('hpbR14'); m.run(.5); m.sim.set('wpnRel', 'out'); m.press('wpnRel'); m.run(1); ok('the second one, and both groups burn', gps.sent(m.S) && m.run(60, S => gps.burnt(S)) && m.said.filter(w => /^Hit/.test(w)).length === 2, m.said.slice(-2).join(' '));
  /* the laser-guided bomb: pages 432 to 438 */
  {
    const p = fa18c.procedures.find(q => q.meta.id === 'gbu12');
    ok('GBU-12 is in the group Air to ground, with the keys of the guide', p.meta.group === 'Air to ground' && p.meta.phase === 'combat' && p.steps.filter(x => x.key).map(x => x.key).join() === 'S,S,ENTER,RALT + SPACE', p.steps.filter(x => x.key).map(x => x.key).join());
    const ready = () => { const sim = createSim(fa18c), said = []; p.setup(sim); sim.on(w => said.push(w)); const run = (secs, until) => { for (let t = 0; t < secs && !until?.(sim.S); t += 1 / 30) sim.tick(1 / 30); return until ? until(sim.S) : undefined; }; run(.05);
      const m = { sim, S: sim.S, G: sim.S.gps, said, run, press: (...l) => { for (const c of l) { sim.click(c, 1); run(.05); } return said.at(-1) || ''; } }; return m; };
    const lasing = m => { m.press('hudArm', 'hudAG', 'hpbL6', 'hpbL5', 'hpbL5', 'hpbL3', 'hpbL3', 'hpbR18', 'hpbR6'); m.sim.set('flirSw', 'on'); m.run(.1); m.sim.set('sensorSel', 'right'); m.run(1); m.press('undesig', 'undesig'); m.run(1); m.press('undesig', 'undesig'); m.sim.set('ltdr', 'arm'); m.press('tdc'); m.run(20, S => S.gps.pod.aimed);
      m.press('hpbR6', 'hpbR5', 'hpbR5', 'hpbR5', 'hpbR5'); m.run(2); m.press('sensorSel'); m.run(2); m.press('sensorSel'); m.run(2); m.press('tdcPress'); };
    const shown = m => [1, 2, 3, 4, 5].map(i => read(m, 'dgUfcOpt' + i)).join('/');
    const codes = m => m.press('hpbR14', 'hudOpt1', 'hudKeypad', 'hudEnt', 'hpbL1', 'hudOpt5', 'hudKeypad', 'hudEnt');
    const hold = m => { m.run(200, S => gps.cued(S) && gps.lined(S)); m.sim.set('wpnRel', 'out'); m.press('wpnRel'); return m.run(30, () => m.said.some(w => /Bomb gone/.test(w))); };
    const refused = (m, re, what) => { m.sim.set('wpnRel', 'out'); const w = m.press('wpnRel'); ok(`GBU-12: refused, ${what}, and it says why`, re.test(w) && m.S.sw.wpnRel === 'out' && !m.S.strike.count, w); };
    let m = ready(); lasing(m); ok('GBU-12: the pod point-tracks and designates the BMP', m.G.pod.track === 'point' && m.G.dsg === 'flir' && /BMP/.test(read(m, 'hudDdiR')), read(m, 'hudDdiR'));
    ok('GBU-12: XXXX and no RDY until the code is in', /CODE XXXX/.test(read(m, 'hudDdiL')) && !/RDY/.test(read(m, 'hudDdiL')), read(m, 'hudDdiL'));
    refused(m, /LTDC/, 'no code for the pod'); m.press('hpbR14'); ok('GBU-12: the pod UFC has LTDC and LSTC', shown(m) === 'LTDC/LSTC/blank/blank/blank', shown(m)); m.press('hpbR14', 'hpbL1'); ok('GBU-12: CODE is the fifth window', shown(m) === 'blank/blank/blank/blank/CODE', shown(m)); m.press('hpbL1'); codes(m);
    m.press('hpbL3', 'hpbL2'); ok('GBU-12: DLY1 is as good as INST', /EFUZ DLY1/.test(read(m, 'hudDdiL')) && gps.owes(m.S) === '', gps.owes(m.S));
    ok('GBU-12: only the station that is up shows its code', fa18c.gauges.find(g => g.id === 'hudDdiL').data(m.S).gps.code === '1688');
    ok('GBU-12: 1688 entered, and RDY', /CODE 1688, RDY/.test(read(m, 'hudDdiL')), read(m, 'hudDdiL'));
    refused(m, /Too early/, 'before the cue'); m.sim.set('ltdr', 'safe'); refused(m, /laser is not armed/, 'LTD/R at SAFE'); m.sim.set('ltdr', 'arm');
    const hsi = gps.gpsHsi(m.S); ok('GBU-12: the HSI has its scale, and no launch zone of a GPS weapon', hsi.scl === 20 && hsi.lar === null, `SCL ${hsi.scl}`);
    ok('GBU-12: L ARM on the HUD', hudMarks(m.S).laser === 'L ARM');
    ok('GBU-12: held, it goes at 0 REL', hold(m) && m.S.strike.count === 1);
    m.run(.5); ok('GBU-12: LASER counts, and CODE flashes for the next', glass(m).some(t => /\d+ LASER/.test(t)) && hudMarks(m.S).code > 0 && !m.S.strike.laser.on, glass(m).join(' '));
    ok('GBU-12: the laser fires late in the fall: LTD/R and TTI', m.run(60, S => S.strike.laser.on) && hudMarks(m.S).laser === 'LTD/R' && glass(m).some(t => /\d+ TTI/.test(t)), glass(m).join(' '));
    ok('GBU-12: the BMP burns, and LTD/R goes back to SAFE', m.run(60, S => gps.burnt(S, 1)) && m.S.sw.ltdr === 'safe', m.said.at(-1));
    /* the laser safed under the bomb: it misses, and the hints arm it, code the next one and let it go */
    m = ready(); lasing(m); codes(m); hold(m); m.sim.set('ltdr', 'safe'); ok('GBU-12: with the laser safed while it falls, the switch is what is asked for', gps.fires(m.S) === 'ltdr', gps.fires(m.S));
    m.run(90, () => m.said.some(w => /another run/.test(w))); ok('GBU-12: without the laser it misses, and says so', m.S.fight.foes[0].gone === null && m.said.some(w => /never saw the laser/.test(w)), m.said.slice(-3).join(' '));
    ok('GBU-12: on the next run the laser, then the code, are asked for again', gps.owes(m.S) === 'ltdr' && (m.sim.set('ltdr', 'arm'), gps.owes(m.S) === 'hudKeypad'), gps.owes(m.S));
    m.press('hudKeypad', 'hudEnt'); ok('GBU-12: and the second bomb hits', hold(m) && m.run(90, S => gps.burnt(S)), m.said.at(-1));
  }
  /* real clicks: any live button, and a Skip or none, now and then one after the other, and after them only the hints */
  for (const id of [...ids, 'gbu12']) { let seed = 11; const rnd = n => { seed = seed * 48271 % 2147483647; return seed % n; }, wrong = []; const all = fa18c.controls.filter(c => /^hpb[LR]/.test(c.id) || ['lGen', 'hudArm', 'hudAG', 'hudAA', 'flirSw', 'sensorSel', 'tdc', 'tdcPress', 'undesig', 'wpnRel', 'hudKeypad', 'hudEnt', 'hudOpt1', 'hudOpt3', 'hudOpt4', 'hudOpt5', 'ltdr', 'weaponSel'].includes(c.id));
    for (let i = 0; i < 40; i++) { const proc = fa18c.procedures.find(p => p.meta.id === id), me = student(fa18c, proc, 1 / 12), { K, S, sim } = me, V = views(fa18c, sim), at = rnd(proc.steps.length), hands = Array.from({ length: 1 + rnd(4) }, () => all[rnd(all.length)].id), skips = rnd(3); let done = false, wait = .6, n = 0; K.check(0);
      for (let t = 0; t < 400 && !K.sync().every(Boolean) && n < 110; t += 1 / 12) { if (!done && K.curStep >= at) { done = true; for (const c of hands) { sim.click(c, rnd(2) ? 1 : -1); me.frame(); me.frame(); } for (let k = skips; k-- && !K.sync().every(Boolean);) { K.sync()[K.curStep] = K.skipped()[K.curStep] = true; K.out = {}; K.kept = {}; K.check(0); } }
        if (wait <= 0) { wait = .6; K._want = null; if (!K.already && fa18c.controls.some(c => c.id === K.target() && c.states) && !K.idle() && obey(fa18c, K, V, {}, me.frame).says) n++; } wait -= 1 / 12; me.frame(); }
      if (!K.sync().every(Boolean)) wrong.push(`#${at + 1} ${hands} and ${skips} Skips: at #${K.curStep + 1}, ${K.target()}`); }
    ok(`${id}: 40 tangles of real clicks, and the hints lead to the end`, !wrong.length, wrong.slice(0, 3).join(' | ')); }
}

console.log('\nF/A-18C Mavericks');
console.log('-----------------');
{
  const ids = ['agm65f-seeker', 'agm65f-pod', 'agm65f-gmt', 'agm65e', 'agm65e-jtac'], by = id => fa18c.procedures.find(p => p.meta.id === id);
  ok('the five are in the group Air to ground', ids.every(id => by(id) && by(id).meta.group === 'Air to ground' && by(id).meta.phase === 'combat' && by(id).meta.fight === 'ground'));
  const keys = id => by(id).steps.filter(s => s.key).map(s => s.key).join();
  ok('the keys the guide prints, and no others', keys('agm65f-seeker') === 'C,ENTER,ENTER,RALT + SPACE' && keys('agm65f-pod') === 'S,S,ENTER,C,RALT + SPACE' && keys('agm65f-gmt') === 'C,RALT + SPACE,S' && keys('agm65e') === 'S,S,ENTER,C,RALT + SPACE' && keys('agm65e-jtac') === 'C,RALT + SPACE', ids.map(keys).join(' | '));
  const jet = id => { const sim = createSim(fa18c), said = []; by(id).setup(sim); sim.on(w => said.push(w)); const run = (secs, until) => { for (let t = 0; t < secs && !until?.(sim.S); t += 1 / 30) sim.tick(1 / 30); return until ? until(sim.S) : undefined; }; run(.05);
    return { sim, S: sim.S, G: sim.S.gps, said, run, press: (...l) => { for (const c of l) { sim.click(c, 1); run(.6); } return said.at(-1) || ''; } }; };
  const read = (m, id) => fa18c.gauges.find(g => g.id === id).read(m.S), page = (m, id) => fa18c.gauges.find(g => g.id === id).data(m.S), rows = m => (hudMarks(m.S).rows || []).map(r => (r[2] ? 'X ' : '') + r[1]).join(', ');
  const refused = (m, why, what) => { m.sim.set('wpnRel', 'out'); const n = m.S.strike.count, said = m.press('wpnRel'); ok(`refused: ${what}, and it says why`, why.test(said) && m.S.strike.count === n && m.S.sw.wpnRel === 'out', said); };
  const shoot = (m, what) => { m.sim.set('wpnRel', 'out'); m.press('wpnRel'); m.run(2); ok(what, m.S.strike.count === 1 && m.run(120, S => gps.burnt(S)), m.said.slice(-2).join(' ')); };

  /* the hints ask for things in the order of the steps: nothing is done before its step comes up */
  for (const id of ids) { const me = student(fa18c, by(id)), early = []; me.run({ watch() { const K = me.K; if (K.already && fa18c.controls.some(c => c.id === K.target() && c.states) && !early.includes(K.curStep + 1)) early.push(K.curStep + 1); } }); ok(`${id}: no step is done before it comes up`, !early.length, early.join()); }

  /* the seeker alone */
  let m = jet('agm65f-seeker'); refused(m, /MASTER ARM/, 'MASTER ARM at SAFE'); m.press('hudArm', 'hudAG'); refused(m, /No Maverick is chosen/, 'MAVF not boxed'); m.press('uncage'); ok('  Cage/Uncage says so too', /No Maverick/.test(m.said.at(-1)), m.said.at(-1));
  m.press('hpbL6'); ok('MAVF boxed and crossed out, and it cools', /MAVF station 7, TIMING/.test(read(m, 'hudDdiL')) && /MAVF crossed out/.test(read(m, 'hudDdiL')), read(m, 'hudDdiL')); m.press('hpbL6'); ok('the button again: the Maverick page', m.S.ddiPage.l === 'mav'); refused(m, /still cooling/, 'before it is cold');
  ok('TIMING goes', m.run(20, S => S.gps.mav.cool >= 180) && !/TIMING/.test(read(m, 'hudDdiL')), read(m, 'hudDdiL')); refused(m, /caged/, 'caged');
  m.press('uncage'); ok('without the diamond on the page it stays caged', !m.G.mav.unc && /LEFT first/.test(m.said.at(-1)), m.said.at(-1)); m.press('sensorSel'); m.sim.set('sensorSel', 'left'); m.run(.6); ok('LEFT gives it the TDC', m.G.mav.own);
  m.press('uncage'); ok('one press uncages, and the lever falls back', m.G.mav.unc && m.S.sw.uncage === 'out'); m.press('uncage'); ok('  the next cages it again', !m.G.mav.unc); m.press('uncage');
  refused(m, /still crossed out/, 'no lock'); m.press('tdc'); ok('slewing without holding TDC Depress is refused', /Hold TDC Depress/.test(m.said.at(-1)), m.said.at(-1));
  ok('no IN RNG and no range without a designation', !/IN RNG|TGT/.test(rows(m)) && /X MAVF/.test(rows(m)), rows(m));
  m.run(10); m.press('tdcPress'); m.run(2); ok('held, it stays in', m.S.sw.tdcPress === 'in' && m.G.mav.held); m.press('tdc'); ok('one press slews it on to the truck', m.run(20, S => !S.gps.mav.go) && m.G.mav.seek.id === 'truck');
  ok('and only at 7.5 miles is he to be locked', m.run(200, S => gps.fires(S) === 'tdcPress') && maverick.far(m.S) <= 7.5, maverick.far(m.S).toFixed(1)); m.press('tdcPress'); ok('let go: locked, the cross goes, RDY', maverick.locked(m.S) && /RDY/.test(read(m, 'hudDdiL')) && !/X MAVF/.test(rows(m)), read(m, 'hudDdiL'));
  shoot(m, 'one press of the release button: it hits');
  ok('the next station is up, and one more goes after a miss', m.G.sta === 3 && !m.said.some(w => /Those were the last/.test(w)), String(m.G.sta));
  m = jet('agm65f-seeker'); m.press('hudAG', 'hudArm', 'hpbL6', 'hpbL6'); m.sim.set('sensorSel', 'left'); m.run(20); m.press('uncage', 'tdcPress', 'tdc'); m.run(200, S => gps.fires(S) === 'tdcPress'); m.press('tdcPress'); m.S.strike.things.find(o => o.id === 'truck').hard = 1e6; m.sim.set('wpnRel', 'out'); m.press('wpnRel'); m.run(200, () => m.said.some(w => /another run/.test(w)));
  ok('one that does not kill him: another run, caged again, from the other station', !m.G.mav.unc && m.G.sta === 3 && m.said.some(w => /another run/.test(w)), m.said.slice(-2).join(' '));

  /* slaved to the pod, and to the radar */
  const cooled = m => { m.press('hpbL6', 'hpbL6'); m.run(16); m.press('hudArm'); m.sim.set('sensorSel', 'left'); m.run(.6); };
  m = jet('agm65f-pod'); m.press('hudAG'); m.sim.set('flirSw', 'on'); m.press('hpbR18', 'hpbR6'); m.sim.set('sensorSel', 'right'); m.run(1); m.press('undesig'); m.press('undesig'); m.press('undesig'); m.press('undesig'); m.press('tdc'); m.run(20, S => S.gps.pod.aimed); m.press('tdcPress'); ok('the pod designates the truck', m.G.dsg === 'flir');
  m.press('hpbL6', 'hpbL6'); m.run(16); m.press('hudArm', 'uncage'); ok('with the diamond on the FLIR page, uncaging is refused', !m.G.mav.unc && /FLIR page/.test(m.said.at(-1)), m.said.at(-1));
  m.sim.set('sensorSel', 'left'); m.run(.6); m.press('uncage'); ok('uncaged it goes to the pod\u2019s target and locks in range', m.run(200, S => maverick.locked(S) && gps.fires(S) === 'wpnRel') && /IN RNG/.test(rows(m)) && /FLIR/.test(rows(m)), rows(m)); shoot(m, 'and hits');
  m = jet('agm65f-gmt'); refused(m, /MASTER ARM/, 'GMT, MASTER ARM'); m.press('radarKnob'); ok('the radar is on', m.S.sw.radarKnob === 'opr'); m.press('hudAG'); cooled(m); ok('MAP shows no bricks', !/moving/.test(read(m, 'hudDdiR')), read(m, 'hudDdiR'));
  m.press('hpbR5'); ok('PB 5: GMT, three bricks', /GMT, 3 moving/.test(read(m, 'hudDdiR')), read(m, 'hudDdiR')); m.sim.set('sensorSel', 'right'); m.run(1); m.press('tdcPress'); ok('TDC Depress designates nothing', !m.G.dsg && /drives on/.test(m.said.at(-1)), m.said.at(-1));
  m.sim.set('sensorSel', 'right'); m.run(1); ok('no track with the bars beside him', !m.G.dsg && /not on the brick/.test(m.said.at(-1)), m.said.at(-1)); m.press('tdc'); m.run(15, S => !S.gps.mav.go); m.run(30); m.sim.set('sensorSel', 'right'); m.run(1); ok('GMTT, with his speed', m.G.dsg === 'rdr' && /GMTT on 11 kt heading 22/.test(read(m, 'hudDdiR')), read(m, 'hudDdiR')); { const q = page(m, 'hudDdiR').rdr; ok('  his motion is drawn off your nose', Math.abs(q.lean - (22 - m.S.air.hdg)) < 1, q.lean); }
  m.press('undesig'); ok('Undesignate goes back to GMT', !m.G.dsg && /3 moving/.test(read(m, 'hudDdiR'))); m.press('tdc'); m.run(15, S => !S.gps.mav.go); m.sim.set('sensorSel', 'right'); m.run(1); m.sim.set('sensorSel', 'left'); m.run(.6); m.press('uncage'); ok('locked on him', m.run(200, S => maverick.locked(S) && gps.fires(S) === 'wpnRel') && /RDR/.test(rows(m)), rows(m)); shoot(m, 'and it hits him on the move');

  /* the laser one */
  const coded = m => { m.press('hudAG', 'hudArm', 'hpbL6', 'hpbL6'); m.run(16); };
  m = jet('agm65e-jtac'); coded(m); refused(m, /fuzing is not INST/, 'DLY1'); m.press('hpbL5'); refused(m, /code is not 1456/, '1111'); ok('CODES say 1111 as it comes', /code 1111/.test(read(m, 'hudDdiL')), read(m, 'hudDdiL'));
  m.press('hpbL14', 'hudOpt3', 'hudKeypad', 'hudEnt'); ok('1456 typed on the UFC', m.G.mav.code === '1456', read(m, 'hudDdiL')); m.sim.set('sensorSel', 'left'); m.run(.6); m.press('uncage'); refused(m, /not found the laser/, 'searching');
  ok('the laser is found: MAV LKD, no TGT, no IN RNG', m.run(200, S => maverick.lased(S)) && /MAV LKD/.test(rows(m)) && !/TGT|IN RNG/.test(rows(m)), rows(m)); shoot(m, 'and it hits');
  const laserSet = m => { coded(m); m.press('hpbL5', 'hpbL14', 'hudOpt3', 'hudKeypad', 'hudEnt', 'hpbR18', 'hpbR6'); m.sim.set('flirSw', 'on'); m.run(.5); m.sim.set('sensorSel', 'right'); m.run(1); m.press('undesig'); m.press('undesig'); m.press('undesig'); m.press('undesig'); m.sim.set('ltdr', 'arm'); m.press('tdc'); m.run(20, S => S.gps.pod.aimed); m.press('tdcPress'); };
  m = jet('agm65e'); laserSet(m); m.sim.set('sensorSel', 'left'); m.run(.6); m.press('uncage'); refused(m, /LTDC/, 'pod code not entered'); { const q = page(m, 'hudDdiL').mav; ok('the Maverick page counts TTMR, without IN RNG', q.ttmr > 0 && !q.rng, `${q.ttmr} ${q.rng}`); } ok('the HUD counts TTMR and L ARM, MAV crossed out', /TTMR/.test(rows(m)) && /X MAV/.test(rows(m)) && hudMarks(m.S).laser === 'L ARM', rows(m));
  m.sim.set('sensorSel', 'right'); m.run(1); m.press('hpbR14', 'hudOpt1', 'hudKeypad', 'hudEnt'); ok('the pod lases with 1456', m.G.pod.code === 1456, String(m.G.pod.code)); ok('  and the pod page says so', page(m, 'hudDdiR').pod.code === '1456', page(m, 'hudDdiR').pod.code); m.sim.set('sensorSel', 'left'); m.run(.6); refused(m, /Too far: wait until IN RNG/, 'out of range');
  ok('IN RNG while MAV is still crossed out', m.run(300, S => gps.fires(S) === 'wpnRel') && /IN RNG/.test(rows(m)) && /X MAV/.test(rows(m)), rows(m)); ok('  on the Maverick page too', page(m, 'hudDdiL').mav.rng === 1 && page(m, 'hudDdiL').mav.ttmr === null); m.sim.set('ltdr', 'safe'); refused(m, /laser is not armed/, 'LTD/R at SAFE'); m.sim.set('ltdr', 'arm');
  m.sim.set('wpnRel', 'out'); m.press('wpnRel'); m.run(2); ok('the pod starts to lase with the shot', m.S.strike.laser.on && hudMarks(m.S).laser === 'LTD/R', hudMarks(m.S).laser); m.sim.set('ltdr', 'safe'); m.run(.3); ok('safed under the missile, the switch is asked for', gps.fires(m.S) === 'ltdr', gps.fires(m.S)); m.sim.set('ltdr', 'arm');
  ok('the BMP burns and LTD/R goes back to SAFE', m.run(120, S => gps.burnt(S, 1)) && m.S.sw.ltdr === 'safe', m.said.at(-1));

  /* real clicks, as for the GPS weapons */
  for (const id of ids) { let seed = 23; const rnd = n => { seed = seed * 48271 % 2147483647; return seed % n; }, wrong = []; const all = fa18c.controls.filter(c => /^hpb[LR]/.test(c.id) || ['lGen', 'hudArm', 'hudAG', 'hudAA', 'flirSw', 'sensorSel', 'tdc', 'tdcPress', 'undesig', 'uncage', 'wpnRel', 'hudKeypad', 'hudEnt', 'hudOpt1', 'hudOpt3', 'ltdr', 'radarKnob', 'weaponSel'].includes(c.id));
    for (let i = 0; i < 40; i++) { const proc = by(id), me = student(fa18c, proc, 1 / 12), { K, S, sim } = me, V = views(fa18c, sim), at = rnd(proc.steps.length), hands = Array.from({ length: 1 + rnd(5) }, () => all[rnd(all.length)].id), skips = rnd(3); let done = false, wait = .6, n = 0; K.check(0);
      for (let t = 0; t < 500 && !K.sync().every(Boolean) && n < 130; t += 1 / 12) { if (!done && K.curStep >= at) { done = true; for (const c of hands) { sim.click(c, rnd(2) ? 1 : -1); me.frame(); me.frame(); } for (let k = skips; k-- && !K.sync().every(Boolean);) { K.sync()[K.curStep] = K.skipped()[K.curStep] = true; K.out = {}; K.kept = {}; K.check(0); } }
        if (wait <= 0) { wait = .6; K._want = null; if (!K.already && fa18c.controls.some(c => c.id === K.target() && c.states) && !K.idle() && obey(fa18c, K, V, {}, me.frame).says) n++; } wait -= 1 / 12; me.frame(); }
      if (!K.sync().every(Boolean)) wrong.push(`#${at + 1} ${hands} and ${skips} Skips: at #${K.curStep + 1}, ${K.target()}`); }
    ok(`${id}: 40 tangles of real clicks, and the hints lead to the end`, !wrong.length, wrong.slice(0, 3).join(' | ')); }
}

console.log(bad ? `\n${bad} FAILURE(S)\n` : '\nF/A-18C checks passed\n');
process.exit(bad ? 1 : 0);
