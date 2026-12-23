/* ============================================================
   THE OFFLINE WORKER · sw.js, run against a server that can be made to fail.

   What it keeps is served for good, so it matters that it never keeps an error: one
   bad answer for a sheet of needles once left the dials dead until the next build.
   ============================================================ */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { report } from './kit.mjs';

const T = report(), ok = T.ok;
const root = new URL('../', import.meta.url), src = readFileSync(new URL('sw.js', root), 'utf8');
const HOME = 'http://trainer.test/';

/* a browser's worth of cache, and a server */
function worker() {
  const on = {}, store = new Map(), asked = [], server = { down: null };
  const full = u => new URL(typeof u === 'string' ? u : u.url, HOME).href;
  const res = status => ({ status, ok: status >= 200 && status < 300, clone: () => res(status) });
  const how = {};
  const fetch = async (u, o) => { asked.push(full(u)); how[full(u)] = (o && o.cache) || u.cache; if (server.down === 'gone') throw new Error('no network'); return res(server.down && server.down.test(full(u)) ? 503 : 200); };
  const cache = {
    match: async u => store.get(full(u)), put: async (u, r) => { store.set(full(u), r); },
    add: async u => { const r = await fetch(u); if (!r.ok) throw new TypeError('bad'); store.set(full(u), r); },
    addAll: async list => { for (const u of list) await cache.add(u); },
  };
  const box = { URL, Promise, console, fetch, Request: class { constructor(u, o) { this.url = full(u); Object.assign(this, o); } }, location: new URL(HOME),
    caches: { open: async () => cache, match: cache.match, keys: async () => ['dcs-trainer-old'], delete: async k => { box.dropped = k; } },
    self: { addEventListener: (t, f) => { on[t] = f; }, skipWaiting() {}, clients: { claim() {} } } };
  vm.runInNewContext(src + ';globalThis.list = SHELL;', box);
  const send = async (type, e = {}) => {
    const later = [];
    let answer = null;
    on[type]({ ...e, waitUntil: p => later.push(p), respondWith: p => { answer = p; } });
    const r = await answer;
    await Promise.all(later);
    await new Promise(r => setTimeout(r, 0));
    return r;
  };
  return { store, asked, how, server, box, send, get: (path, method = 'GET') => send('fetch', { request: { url: HOME + path, method } }) };
}

console.log('\nThe offline worker');
console.log('------------------');
const list = worker().box.list.map(f => f.slice(2));
const needles = list.find(f => /inst-.*\.webp$/.test(f)), code = 'src/core/app.js';
{
  const w = worker();
  w.server.down = /inst-/;
  const bad = await w.get(needles);
  w.server.down = null;
  const good = await w.get(needles);
  ok('a sheet of needles that failed once is asked for again', bad.status === 503 && good.status === 200, `${bad.status}, then ${good.status}`);
  const n = w.asked.length, again = await w.get(needles);
  ok('and once it has come it is not', again.status === 200 && w.asked.length === n);
}
{
  const w = worker();
  await w.get(code);
  w.server.down = /./;
  await w.get(code);
  w.server.down = 'gone';
  const r = await w.get(code);
  ok('an error does not replace the code kept for offline', r && r.status === 200, r && String(r.status));
}
{
  const w = worker();
  await w.send('install');
  ok('a new version is installed from the server and not from what the browser held on to', w.how[HOME + code] === 'reload', w.how[HOME + code]);
  await w.get(code);
  ok('and after that code is asked for afresh each time', w.how[HOME + code] === 'no-cache', w.how[HOME + code]);
  const photos = [...w.store.keys()].filter(k => /\.(jpg|webp)$/.test(k));
  ok('installing fetches the code and leaves the photos', w.store.size > 40 && !photos.length, w.store.size + ' files');
  const want = list.filter(f => /\.webp$/.test(f));
  await w.send('message', { data: { warm: want.concat('../secrets.webp', 'nothing.webp') } });
  ok('then the page has it fetch those, and nothing else', want.every(f => w.store.has(HOME + f)) && ![...w.store.keys()].some(k => /secrets|nothing/.test(k)), want.length + ' of them');
  w.server.down = 'gone';
  const r = await w.get(needles), page = await w.get('?aircraft=f14b');
  ok('after which it all works with no network', r && r.ok && page && page.ok);
  await w.send('activate');
  ok('an older build\u2019s files are cleared out', w.box.dropped === 'dcs-trainer-old');
}
{
  const w = worker();
  const r = await w.get('api/presence', 'POST');
  ok('anything that is not a plain fetch is left alone', r === null && !w.asked.length);
}
{
  /* a file left out is missing offline, and one that has gone stops the worker installing at all */
  const have = [];
  const walk = d => { for (const e of readdirSync(new URL(d, root), { withFileTypes: true })) e.isDirectory() ? walk(d + e.name + '/') : have.push(d + e.name); };
  ['src/', 'assets/'].forEach(walk);
  const out = have.filter(f => /\.(js|css|jpg|png|webp)$/.test(f) && !list.includes(f)), gone = list.filter(f => !existsSync(new URL(f, root)));
  ok('its list is what is on the disk', !out.length && !gone.length,
    out.length || gone.length ? 'run tools/build-sw.py: ' + out.concat(gone.map(f => f + ' (gone)')).slice(0, 4).join(', ') : list.length + ' files');
}

console.log(T.bad ? `\n${T.bad} FAILURE(S)\n` : '\nThe worker behaves\n');
process.exit(T.bad ? 1 : 0);
