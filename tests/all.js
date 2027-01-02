/* npm test — runs the logic suite, works every instrument, checks what the dials
   read, plays every checklist through, does what every hint says to the letter, shoots somebody down with everything each jet has, lets go of everything that falls, knocks switches out and follows the way back,
   measures what each jet sounds like, tries the offline worker, then boots the app against a fake DOM, for each jet
   from cold and from the air.

   Every suite is a process of its own, and those that go jet by jet are one for each jet, as many at a time
   as there are cores. What each says is printed whole, in this order, when it is done.

   node tests/all.js [aircraft]     only what concerns one jet */
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { aircraft } from '../src/aircraft/registry.js';
const here = dirname(fileURLToPath(import.meta.url)), only = process.argv[2];
const jets = aircraft.filter(a => !only || a.id === only), each = (f, ...more) => jets.map(a => [f, a.id, ...more]);
const flown = a => (a.procedures.find(p => /carrier|case1/.test(p.meta.id) && p.meta.phase === 'landing') || a.procedures.find(p => p.meta.phase === 'landing')).meta.id;
const jobs = [
  ...(only ? [] : [['run.js'], ['sound.mjs'], ['readings.mjs'], ['worker.mjs'], ['ground.mjs']]),
  ...each('instruments.mjs'), ...each('drawn.mjs').filter(([, id]) => aircraft.find(a => a.id === id).kit),
  ...(jets.some(a => a.grips) ? [['grips.mjs', ...(only ? [only] : [])]] : []),
  ...each('play.mjs'), ...each('hints.mjs'),
  ...(jets.some(a => a.id === 'f14b') ? ['mk82-ccip', 'mk82-ccrp', 'mk82-rio', 'zuni', 'gun-ag', 'tald'].map(id => ['f14b.mjs', id]) : []),      // the Tomcat at the ground: nobody gets stuck
  ...jets.flatMap(a => a.procedures.filter(p => p.meta.phase === 'combat').map(p => ['fight.mjs', a.id, p.meta.id])),      // one for each drill: the A-10C's together take a quarter of an hour
  ...jets.flatMap(a => a.procedures.map(p => ['undo.mjs', a.id, p.meta.id, '--some'])),
  ...each('dom-smoke.js'), ...jets.map(a => ['dom-smoke.js', a.id, flown(a)]),
];
let bad = [], next = 0, shown = 0;
const out = [];
await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, async () => {
  while (next < jobs.length) {
    const n = next++, [f, ...args] = jobs[n];
    await new Promise(done => {
      const kid = spawn(process.execPath, [join(here, f), ...args]);
      let said = '';
      kid.stdout.on('data', d => said += d); kid.stderr.on('data', d => said += d);
      kid.on('close', code => { if (code) bad.push(jobs[n].join(' ')); out[n] = said; done(); });
    });
    while (out[shown] !== undefined) process.stdout.write(out[shown++]);
  }
}));
console.log(bad.length ? `\n${bad.length} OF ${jobs.length} SUITES FAILED\n  ${bad.join('\n  ')}\n` : `\nAll ${jobs.length} suites passed\n`);
process.exit(bad.length ? 1 : 0);
