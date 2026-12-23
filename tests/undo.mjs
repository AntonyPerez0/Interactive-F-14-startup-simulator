/* ============================================================
   UNDO · a switch knocked out by mistake, at any step.

   Every step of every checklist is reached as a student reaches it. Then one of the
   switches the checklist has to do with is moved to each place it can be moved to, a
   few seconds go by, and the student does what the page says and nothing else, or after
   one go at it the wrong way. The step has to get done, and the switch has to be back where it was, or where a later
   step wants it.

   node tests/undo.mjs [aircraft [procedure [step]]]    one, and every way of breaking it
   node tests/undo.mjs --all                            the lot (minutes)
   Without either it takes one case in five, a different fifth for each step.
   ============================================================ */
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { aircraft } from '../src/aircraft/registry.js';
import { createSim } from '../src/core/sim.js';
import { asks, createChecklist } from '../src/core/checklist.js';
import { askew, obey, report, student, views } from './kit.mjs';

const TICK = .1, PRESSES = 30, LIMIT = 700, LATER = 6;
const args = process.argv.slice(2), all = args.includes('--all');
const [onlyJet, onlyProc, onlyStep] = args.filter(a => a[0] !== '-');

/* one process for each checklist, as many at a time as there are cores */
if (!onlyProc) {
  const jobs = aircraft.filter(a => !onlyJet || a.id === onlyJet).flatMap(a => a.procedures.map(p => [a.id, p.meta.id]));
  const size = ([a, p]) => aircraft.find(x => x.id === a).procedures.find(x => x.meta.id === p).steps.length;
  jobs.sort((a, b) => size(b) - size(a));
  let bad = 0;
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, async () => {
    for (let j; j = jobs.shift();) await new Promise(done => {
      const kid = spawn(process.execPath, [fileURLToPath(import.meta.url), ...j, all ? '--all' : '--some']);
      let out = '';
      kid.stdout.on('data', d => out += d); kid.stderr.on('data', d => out += d);
      kid.on('close', code => { if (code) bad++; process.stdout.write(out); done(); });
    });
  }));
  console.log(bad ? `\n${bad} CHECKLIST(S) WITH A DEAD END\n` : '\nThere is a way back from every switch\n');
  process.exit(bad ? 1 : 0);
}

const T = report(), some = args.includes('--some');
const ac = aircraft.find(a => a.id === onlyJet), proc = ac.procedures.find(p => p.meta.id === onlyProc);
const met = [], me = student(ac, proc);
const note = i => { met[i] ??= { S: structuredClone(me.S), kept: { ...me.K.kept } }; };
note(0);
me.run({ watch: (S, i) => note(i) });

const mine = ac.controls.filter(c => c.states && c.states.length > 1 && !c.pb && me.K.touches().has(c.id));
const wrong = new Map();
let ways = 0, nth = 0;
proc.steps.forEach((st, i) => {
  if (!met[i] || onlyStep && +onlyStep !== i + 1) return;
  mine.filter(c => !(c.live && !c.live(met[i].S))).forEach(c => askew(ac, met[i].S, c, TICK).forEach(x => {
    if (some && (nth++ + i) % 5) return;
    ways++;
    const no = back(i, c, x);
    if (!no) return;
    const k = `${c.id} to ${x.v}: ${no}`;
    wrong.set(k, [...(wrong.get(k) || []), i + 1]);
  }));
});
T.ok(`${ac.name}, ${proc.meta.name}${proc.meta.crew === 'rio' ? ', RIO' : ''}`, !wrong.size, wrong.size ? `${wrong.size} dead ends` : `${ways} switches moved`);
[...wrong].forEach(([k, at]) => console.log(`          at ${at.join(', ')} · ${k}`));
process.exit(T.bad ? 1 : 0);

function back(i, c, x) {
  const sim = createSim(ac);
  sim.S = structuredClone(met[i].S);
  const S = sim.S, K = createChecklist(sim, ac);
  K.procedure = proc;
  K.sync().fill(true, 0, i);
  K.kept = { ...met[i].kept };
  K.curStep = i;
  const frame = () => { sim.tick(TICK); K.check(TICK); };
  K.check(TICK);
  if (K.curStep !== i) return '';                          // over before you could
  const V = views(ac, sim), hand = ways % 3 ? { touch: true, tap: ways % 3 === 1 ? 1 : -1 } : {};
  x.clicks.forEach(([d, f]) => sim.click(c.id, d, f));
  for (let t = 0; t < LATER; t += TICK) frame();
  let presses = 0, last = '', fumbled = ways % 2;
  for (let t = 0; t < LIMIT;) {
    if (K.curStep > i || K.sync().every(Boolean)) {
      const away = K.out[c.id] !== undefined && S.sw[c.id] !== K.kept[c.id];
      return away && !K.moved() && !proc.steps.slice(K.curStep).some(q => asks(q).has(c.id)) ? 'left there' : '';
    }
    K._want = null;
    const id = K.target(), ctl = ac.controls.find(q => q.id === id && q.states), g = ac.gauges.find(q => q.id === id);
    if (id && !ctl && !(g && !g.hits)) return '';          // a call, a page or a track to hook: the page is leading on
    // every other time the first go at putting it back is the wrong way
    if (ctl && !fumbled && K.astray()) { const w = K.wants(); if (w && w.dir) { fumbled = 1; sim.click(id, -w.dir); frame(); K._want = null; } }
    if (K.target() !== id) continue;
    const did = ctl ? obey(ac, K, V, hand, frame) : {};
    if (did.no) return did.no;
    if (K.current().hold === 0 && !K.moved()) K.confirm();  // it says Done, and waits for you
    if (did.says) {
      last = did.says + ' (' + id + ')';
      if (++presses > PRESSES) return `goes round in circles, "${last}"`;
      for (let n = 4; n--; t += TICK) frame();
    } else { frame(); t += TICK; }
  }
  return `stuck, pointing at ${K.target()}` + (last ? `, after "${last}"` : '');
}
