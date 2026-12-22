/* npm test — runs the logic suite, works every instrument, checks what the dials
   read, plays every checklist through, does what every hint says to the letter, knocks switches out and follows the way back,
   tries the offline worker, then boots the app against a fake DOM, for each jet
   from cold and from the air. */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
let bad = 0;
for (const [f, ...args] of [['run.js'], ['instruments.mjs'], ['readings.mjs'], ['play.mjs'], ['hints.mjs'], ['undo.mjs'], ['worker.mjs'],
  ['dom-smoke.js', 'f14b'], ['dom-smoke.js', 'fa18c'], ['dom-smoke.js', 'f14b', 'landing-carrier'], ['dom-smoke.js', 'fa18c', 'case1-landing']]) {
  const r = spawnSync(process.execPath, [join(here, f), ...args], { stdio: 'inherit' });
  if (r.status !== 0) bad++;
}
process.exit(bad ? 1 : 0);
