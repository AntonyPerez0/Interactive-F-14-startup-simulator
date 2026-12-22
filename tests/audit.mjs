/* ============================================================
   REGRESSIONS · things the other suites passed straight over.

   Every check here is a fault that was live on the site while `npm test` was
   green: a procedure the menu never listed, a checklist that finished itself,
   a Scramble that solved steps, two controls sharing one patch of photo. They
   run on the real modules, for every aircraft, so the next jet is covered too.
   ============================================================ */
import { readFileSync } from 'node:fs';
import { createSim } from '../src/core/sim.js';
import { aircraft, catalogue } from '../src/aircraft/registry.js';
import { PHASES } from '../src/core/menu.js';
import { createChecklist } from '../src/core/checklist.js';

let bad = 0;
const ok = (m, cond, note = '') => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${m.padEnd(52)} ${note}`);
  if (!cond) bad++;
};
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

console.log('\nAudit regressions');
console.log('-----------------');

for (const ac of aircraft) {
  console.log('\n' + ac.name);

  const lost = ac.procedures.filter(p => !PHASES.some(ph => ph.id === p.meta.phase));
  ok('every procedure has a heading in the menu', !lost.length, lost.map(p => p.meta.id).join(', '));

  /* What a step points at has to exist, and Show me has to have somewhere to go. */
  const known = new Set([...ac.controls, ...ac.gauges].map(c => c.id));
  const lostTargets = [];
  for (const p of ac.procedures) {
    const sim = createSim(ac);
    p.setup?.(sim);
    p.steps.forEach((st, i) => {
      const t = typeof st.tgt === 'function' ? st.tgt(sim.S) : st.tgt;
      if (!t || t === 'kb:close') return;
      const [kind, id] = t.split(':');
      const there = kind === 'comms' ? !!ac.menus[id]
        : kind === 'kb' ? ac.kneeboard.pages.some(pg => pg.id === id)
        : known.has(t);
      if (!there) lostTargets.push(`${p.meta.id} #${i + 1} ${t}`);
    });
  }
  ok('every step points at something that exists', !lostTargets.length, lostTargets.join(', '));

  /* A checklist that opens mostly ticked was started from the wrong aeroplane. */
  const opened = ac.procedures.map(p => {
    const sim = createSim(ac);
    p.setup?.(sim);
    sim.tick(0.05);
    let n = 0;
    for (const st of p.steps) { if (st.ack || !st.done(sim.S)) break; n++; }
    return [p.meta.id, n];
  }).filter(([, n]) => n > 1);
  ok('no procedure opens with its work already done', !opened.length, opened.join(' · '));

  /* Scramble hands over a cockpit with mistakes in it. A value that is wrong
     for a cold start can be the right answer for a launch, so the button asks
     solvedBy() before it touches a switch. */
  const solves = [];
  const unusable = Object.entries(ac.scramble).filter(([id, v]) => {
    const c = ac.controls.find(x => x.id === id);
    return !c || !c.states.includes(v);
  });
  ok('Scramble only uses positions the switches have', !unusable.length, unusable.join(' · '));
  for (const p of ac.procedures) {
    const sim = createSim(ac);
    p.setup?.(sim);
    const K = createChecklist(sim, ac);
    K.procedure = p;
    const before = { ...sim.S.sw };
    for (const [id, v] of Object.entries(ac.scramble)) {
      if (K.solvedBy(id, v)) continue;               // the button leaves this one alone
      const first = p.steps.find(st => st.done && new RegExp(`s\\.sw\\.${id}\\b`).test(st.done.toString()));
      if (!first) continue;
      const s = { ...sim.S, sw: { ...sim.S.sw, [id]: v } };
      if (first.done(s)) solves.push(`${p.meta.id} ${id}`);
    }
    if (JSON.stringify(before) !== JSON.stringify(sim.S.sw)) solves.push(p.meta.id + ' moved a switch by asking');
  }
  ok('and never the one a step is asking for', !solves.length, solves.join(', '));

  /* Two boxes on the same patch of photo: the lower one cannot be clicked. A
     key inside its keypad is fine, so only a mostly hidden control counts. */
  const buried = [];
  for (const v of ac.views) {
    const on = ac.controls.filter(c => c.x != null && !c.tray && !c.peek && c.states &&
      (ac.sharedViews[c.view] || [c.view]).includes(v.id));
    on.forEach((a, i) => on.slice(i + 1).forEach(b => {      // later ones are drawn on top
      const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (w > 0 && h > 0 && w * h > 0.4 * a.w * a.h) buried.push(`${v.id}: ${a.id} under ${b.id}`);
    }));
    const out = on.filter(c => c.x + c.w < 8 || c.y + c.h < 8 || c.x > 1912 || c.y > 1072);
    out.forEach(c => buried.push(`${v.id}: ${c.id} off the photo`));
  }
  ok('no control is buried under another', !buried.length, buried.join(', '));

  /* One detent angle per state, or the pointer points nowhere. */
  const mis = ac.controls.filter(c => c.angles && c.angles.length !== c.states.length);
  ok('every knob has an angle for every position', !mis.length, mis.map(c => c.id).join(', '));

  /* Rows that share a key cannot both be picked with it. */
  const twice = [];
  for (const [id, m] of Object.entries(ac.menus))
    for (const [page, rows] of Object.entries(m)) {
      if (!Array.isArray(rows)) continue;
      const keys = rows.map(r => r.k);
      if (new Set(keys).size !== keys.length) twice.push(`${id}.${page}`);
    }
  ok('no radio menu prints the same key twice', !twice.length, twice.join(', '));
}

console.log('\nThe two alignments');
{
  const f14 = aircraft.find(a => a.id === 'f14b');
  const sim = createSim(f14);
  const step = f14.procedures.find(p => p.meta.id === 'rio-shore').steps.find(s => /OWN A\/C/.test(s.t));
  sim.set('capCategory', 'nav');
  sim.click('msgMagVar', 1);                          // out of order
  sim.click('msgOwnAC', 1);
  ok('MAG VAR pressed early does not block OWN A/C', step.done(sim.S));
}
{
  const f18 = aircraft.find(a => a.id === 'fa18c');
  const sim = createSim(f18);
  const run = s => { for (let i = 0; i < s * 4; i++) sim.tick(0.25); };
  sim.set('battSw', 'on'); sim.set('apuSw', 'on'); run(20);
  for (const [k, side] of [['r', 'R'], ['l', 'L']]) {
    sim.set('engCrank', k); run(20);
    sim.set('throttle' + side, 'idle'); run(60);
    ok(`Hornet ${side} engine lights, and the crank switch lets go`,
       sim.S.eng[side].n2 > 60 && sim.S.sw.engCrank === 'off');
  }
}

console.log('\nThe page');
{
  const html = read('index.html'), app = read('src/core/app.js');
  const count = re => (html.match(re) || []).length;
  ok('index.html closes every div it opens and no more',
     count(/<div\b/g) === count(/<\/div>/g), `${count(/<div\b/g)} / ${count(/<\/div>/g)}`);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  ok('no id is used twice', !dup.length, dup.join(', '));
  ok('the radio menu has a way to close it by touch', /id="commsClose"/.test(html));
  const keydown = app.slice(app.lastIndexOf("addEventListener('keydown'"));
  ok('M mutes and does not also open the menu', !/k === 'm'/.test(keydown));
  ok('every built aircraft is in the hangar', aircraft.every(a => catalogue.some(c => c.module === a)));
}

console.log(bad ? `\n${bad} FAILURE(S)\n` : '\nAudit regressions passed\n');
process.exit(bad ? 1 : 0);
