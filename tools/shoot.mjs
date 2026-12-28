/* Pictures of a checklist, one for each step, as the page shows it. For looking at, not a test.

   node tools/shoot.mjs <aircraft> <procedure> <folder> [--steps 3,7,12] [--size 1600x900] [--at end] [--bare]

   A student works the checklist without a browser (tests/kit.mjs). The state of the jet at each step
   is then put on the real page and photographed. `--at end` takes the last moment of each step instead of
   the first, `--mid` one in the middle, `--every 2` one every two seconds of the whole run: a film.
   `--bare` leaves out the checklist, for the photo only. Wants playwright. */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { byId } from '../src/aircraft/registry.js';
import { student } from '../tests/kit.mjs';

const require = createRequire(import.meta.url), { chromium } = require('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2), [jet, procId, dir] = args;
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const [W, H] = opt('size', '1600x900').split('x').map(Number), only = opt('steps', '').split(',').filter(Boolean).map(Number);
const every = +opt('every', 0), when = args.includes('--mid') ? 'mid' : opt('at', 'start');
const ac = byId(jet), proc = ac.procedures.find(p => p.meta.id === procId);
if (!proc) { console.error(`${jet} has: ${ac.procedures.map(p => p.meta.id).join(' ')}`); process.exit(1); }

/* the run: what the jet was like at every step */
const me = student(ac, proc), snaps = [], steps = proc.steps.map(() => []);
let at = -1, tick = -1;
const keep = (S, i) => ({ S: JSON.stringify(S), i, t: S.t });
const r = me.run({ watch(S, i) {
  if (every) { const n = Math.floor(S.t / every); if (n !== tick) { tick = n; snaps.push(keep(S, i)); } return; }
  const k = Math.floor(S.t * 2);
  if (i !== at || k !== tick) { at = i; tick = k; steps[i].push(keep(S, i)); }
} });
if (!r.ok) console.error(`stuck at ${r.at + 1}`);
if (!every) steps.forEach(l => { if (l.length) snaps.push(when === 'end' ? l.at(-1) : when === 'mid' ? l[l.length >> 1] : l[Math.min(1, l.length - 1)]); });
const want = snaps.filter(s => !only.length || only.includes(s.i + 1));

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (q, a) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  try {
    let b = await readFile(join(root, p === '/' ? 'index.html' : p));
    if (p === '/src/core/app.js') b = b + '\n;window.__t={sim,K,V,ac};';
    a.writeHead(200, { 'content-type': types[extname(p) || '.html'] || 'application/octet-stream' }); a.end(b);
  } catch { a.writeHead(404); a.end(); }
}).listen(0);
await mkdir(dir, { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
page.on('pageerror', e => console.error('page:', e.message)); page.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && console.error('console:', m.text()));
await page.goto(`http://localhost:${server.address().port}/?aircraft=${jet}&proc=${procId}`);
await page.waitForFunction(() => window.__t);
await page.waitForTimeout(1200);
if (args.includes('--bare')) await page.addStyleTag({ content: '#rail,#toast,.toast,header{visibility:hidden!important}' });
let n = 0;
for (const s of want) {
  await page.evaluate(({ S, i }) => {
    const { sim, K } = window.__t, was = JSON.parse(S), now = sim.S;
    for (const k of Object.keys(now)) if (!(k in was)) delete now[k];
    Object.assign(now, was); now.running = false;
    if (now.eng && now.eng.E) now.eng.L = now.eng.R = now.eng.E;
    K.sync().fill(false).fill(true, 0, i); K.curStep = i; K.ackT = 0;
  }, s);
  await page.waitForTimeout(n ? 900 : 1800);
  const f = join(dir, `${String(every ? n : s.i + 1).padStart(2, '0')}.png`);
  await page.screenshot({ path: f });
  n++;
}
console.log(`${jet} ${procId}: ${n} pictures in ${dir}`);
await browser.close(); server.close();
