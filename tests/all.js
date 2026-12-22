/* npm test — runs the logic suite, works every instrument, then boots the app
   against a fake DOM, once for each jet. */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
let bad = 0;
for (const [f, ...args] of [['run.js'], ['instruments.mjs'], ['dom-smoke.js', 'f14b'], ['dom-smoke.js', 'fa18c']]) {
  const r = spawnSync(process.execPath, [join(here, f), ...args], { stdio: 'inherit' });
  if (r.status !== 0) bad++;
}
process.exit(bad ? 1 : 0);
