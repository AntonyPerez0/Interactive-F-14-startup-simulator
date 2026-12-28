/* The stick and the throttle as they are in the page, on a desk and on a phone: does every name fit, does
   any cover another, can each ring and each place it opens be hit where it stands? With pictures to look at.

   node tools/look-grips.mjs <aircraft> <folder>          wants playwright */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { byId } from '../src/aircraft/registry.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url)), [jet, dir] = process.argv.slice(2), ac = byId(jet);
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
/* one button can be two controls, for two checklists: the first will do */
const ids = ac.grips.flatMap(g => Object.entries(g.at).filter(([, a], i, l) => l.findIndex(([, b]) => b.x === a.x && b.y === a.y && b.r === a.r) === i).flatMap(([k, a]) => [k, ...Object.keys(a.with || {})]));
/* a checklist whose seat has them, and one that has as many of them as there are */
const proc = ac.procedures.filter(p => p.meta.phase === 'combat')[0] || ac.procedures[0];
const browser = await chromium.launch();
let failed = 0;
for (const [W, H] of [[1600, 900], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
  page.on('pageerror', e => { failed++; console.error('page:', e.message); });
  await page.goto(`http://localhost:${server.address().port}/?aircraft=${jet}&proc=${proc.meta.id}`);
  await page.waitForFunction(() => window.__t);
  await page.waitForTimeout(1000);
  await page.evaluate(ids => { const { V, sim, K } = window.__t; sim.S.running = false; K.target = () => null; V.buildTray(new Set(ids)); V.shutTray(false); V.shutTray = () => {}; }, ids);     // and it stays out
  await page.waitForTimeout(500);
  const n = await page.locator('.gpic').count();
  for (let g = 0; g < n; g++) {
    await page.locator('.gpic').nth(g).evaluate(p => { window.__t.V.showTab(p); p.scrollIntoView({ inline: 'center', block: 'center' }); });
    await page.waitForTimeout(200);
    const shot = async name => page.locator('.gpic').nth(g).screenshot({ path: join(dir, `${W}-${g}-${name}.png`) });
    const look = () => page.evaluate(g => {
      const pic = document.querySelectorAll('.gpic')[g], P = pic.getBoundingClientRect(), bad = [], R = n => n.getBoundingClientRect(), open = pic.querySelector('.open');
      const across = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const say = n => (n.querySelector('.cap') || n).textContent.trim(), things = open ? [...open.querySelectorAll('.petals .det')] : [...pic.querySelectorAll('.cap')];
      things.forEach((n, i) => {
        const r = R(n);
        if (r.left < P.left || r.right > P.right || r.top < P.top || r.bottom > P.bottom) bad.push(say(n) + ' sticks out');
        things.slice(i + 1).forEach(m => { if (across(r, R(m))) bad.push(say(n) + ' over ' + say(m)); });
        if (!open) [...pic.querySelectorAll('.handle')].filter(h => !h.contains(n)).forEach(h => { const q = R(h), c = { left: q.left + q.width * .3, right: q.right - q.width * .3, top: q.top + q.height * .3, bottom: q.bottom - q.height * .3 }; if (across(r, c)) bad.push(say(n) + ' covers the switch ' + say(h)); });
      });
      const hit = (n, x, y) => { const e = document.elementFromPoint(x, y); return e && n.contains(e); };
      (open ? things : [...pic.querySelectorAll('.handle')]).forEach(n => { const r = R(n);
        if (![[.5, .5], [.5, .08], [.92, .5], [.5, .92]].some(([a, b]) => hit(n, r.left + r.width * a, r.top + r.height * b))) bad.push(say(n) + ' cannot be hit'); if (Math.min(r.width, r.height) < (innerWidth < 500 ? 24 : 18)) bad.push(say(n) + ' is small: ' + Math.round(r.width)); });
      return bad;
    }, g);
    const told = (what, bad) => { if (bad.length) failed += bad.length; console.log(`  ${bad.length ? 'FAIL' : 'PASS'}  ${W}  ${what}  ${bad.join('; ')}`); };
    told(ac.grips[g].name, await look()); await shot('names');
    const hats = await page.locator('.gpic').nth(g).locator('button[data-hat]').count();
    for (let h = 0; h < hats; h++) {
      const ring = page.locator('.gpic').nth(g).locator('button[data-hat]').nth(h), key = await ring.getAttribute('data-hat');
      await ring.evaluate(b => window.__t.V.grips.open(b)); await page.waitForTimeout(80);
      told(ac.grips[g].name + ', ' + key, await look()); await shot(key);
      await page.evaluate(() => window.__t.V.grips.open(null));
    }
  }
  await page.close();
}
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
