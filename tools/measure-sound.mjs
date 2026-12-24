#!/usr/bin/env node
/* Records what the real page really plays, and measures it. For a jet's sound, after any change to it:

     node tools/measure-sound.mjs                    every jet
     node tools/measure-sound.mjs f16c a10c2         just these
     node tools/measure-sound.mjs f16c --wav out     and keep the recordings, out/f16c.wav
     node tools/measure-sound.mjs f16c --rate 4      the clock at 4 instead of 16
     node tools/measure-sound.mjs f16c --file dist/trainer.html      the single-file build, straight off the disk

   Chromium opens the page with sound on, works the cold start through the checklist and is
   recorded at the very end of the chain, after the limiter and the volume. Then the loudest line
   within a semitone of where the fan's whine belongs is followed against the rpm. The page
   is served with the site's own headers, so what those forbid is forbidden here too.
   Wants playwright, which the repo does not need for anything else: npm i -g playwright. */
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { extname, join, resolve } from 'node:path';
import { aircraft } from '../src/aircraft/registry.js';
import { curve } from '../src/core/engine-loops.js';
import { profileOf } from '../src/core/engine-profile.js';
import { student } from '../tests/kit.mjs';

const root = new URL('..', import.meta.url).pathname, args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; };
const wav = opt('wav'), rate = +opt('rate', 16), file = opt('file'), jets = aircraft.filter(a => !args.length || args.includes(a.id));
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');

const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(root, '_headers'), 'utf8'))[1];
const HOOK = 'window.__trainer = { sim, K, ac, A };';       // the page keeps these to itself: they are let out here only
/* The recorder: a worklet, because a ScriptProcessor tears when the page is busy, and that looks like a click. */
const TAP = `registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.n = 0; this.b = [new Float32Array(4096), new Float32Array(4096)]; }
  process([i]) { for (const c of [0, 1]) if (i[c] || i[0]) this.b[c].set(i[c] || i[0], this.n); else this.b[c].fill(0, this.n, this.n + 128);
    if ((this.n += 128) === 4096) { this.port.postMessage(this.b); this.n = 0; } return true; } });`;
const server = createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  try {
    if (p === '/tap.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(TAP); }
    let body = readFileSync(join(root, resolve('/', p)));
    if (p === '/src/core/app.js') body += '\n' + HOOK;
    r.writeHead(200, { 'content-type': TYPE[extname(p)] || 'application/octet-stream', 'content-security-policy': csp }); r.end(body);
  } catch (e) { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1');
await new Promise(done => server.once('listening', done));

/* the presses of a student, step by step, and how long into the step: what the page's own checklist is then worked with */
function presses(ac, proc) {
  const list = proc.steps.map(() => []), it = { ...ac, radio(sim, act) { if (sim === me.sim) note({ act }); return ac.radio(sim, act); } }, me = student(it, proc), { click } = me.sim;
  let step = 0, from = 0;
  const note = p => list[me.K.curStep].push({ ...p, after: me.S.t - from > 1 ? me.S.t - from + 1 : 0 });         // one that was waited for, waited for a little longer
  me.sim.click = function (id, dir, frac) { note({ id, dir, frac }); return click.call(this, id, dir, frac); };
  me.run({ watch(S, i) { if (i !== step) { step = i; from = S.t; } } });
  return list;
}

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
for (const ac of jets) {
  const proc = ac.procedures.find(p => p.meta.phase === 'startup'), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/\/api\//.test(m.location().url)) errors.push(m.text()); });       // nobody counts the visitors here
  let worker = false;
  page.on('worker', w => { if (/engine-loops/.test(w.url())) worker = true; });
  /* everything that goes to the loudspeaker goes to a recorder too */
  await page.addInitScript(tap => {
    const connect = AudioNode.prototype.connect, tape = window.__tape = { chunks: [], log: [], ctx: null };
    AudioNode.prototype.connect = function (to, ...more) {
      if (to === this.context.destination && !tape.ctx) {
        const c = tape.ctx = this.context;
        c.audioWorklet.addModule(location.protocol === 'file:' ? 'data:text/javascript,' + encodeURIComponent(tap) : '/tap.js').then(() => {
          const rec = new AudioWorkletNode(c, 'tap');
          rec.port.onmessage = e => { const T = window.__trainer; tape.chunks.push(e.data); tape.log.push([Object.values(T.sim.S.eng).map(x => x.n2), T.K.curStep]); };
          connect.call(this, rec); connect.call(rec, to);
        });
      }
      return connect.call(this, to, ...more);
    };
  }, TAP);
  const q = `?aircraft=${ac.id}&proc=${proc.meta.id}`;
  if (file) {                                             // off the disk there is nobody to let the page's own things out, so a copy does
    const html = readFileSync(join(root, file), 'utf8'), i = html.lastIndexOf('</script>'), j = html.lastIndexOf('return {', i), copy = join(tmpdir(), `measure-sound-${process.pid}.html`);
    writeFileSync(copy, html.slice(0, j) + HOOK + '\n' + html.slice(j)); await page.goto('file://' + copy + q); unlinkSync(copy);
  } else await page.goto(`http://127.0.0.1:${server.address().port}/${q}`);
  await page.waitForFunction(() => window.__trainer);
  await page.keyboard.press('m');
  await page.waitForTimeout(1500);
  const cold = await page.evaluate(() => window.__tape.chunks.reduce((m, c) => Math.max(m, ...c[0].map(Math.abs), ...c[1].map(Math.abs)), 0));
  await page.click(`#speed button[data-rate="${rate === 4 ? 4 : rate === 1 ? 1 : 16}"]`);
  const ends = await page.evaluate(list => new Promise(done => {
    const { sim, K, ac } = window.__trainer, made = list.map(() => 0), from = performance.now();
    let last = -9, step = -1, since = 0;
    const id = setInterval(() => {
      const i = K.curStep, S = sim.S, up = K.completed || performance.now() - from > 150000;
      if (up) { clearInterval(id); setTimeout(() => done({ done: K.completed, step: i + 1, faults: S.faults }), 2500); return; }
      if (i !== step) { step = i; since = S.t; }
      if (S.t - last < .4) return;
      const p = (list[i] || [])[made[i]];
      if (!p) {                                            // one that went by while the clock ran: what the page itself says is wanted
        if (S.t - last < 3) return;
        const w = K.wants(), id = K.target(); last = S.t;
        if (id && id.startsWith('kb:')) Object.assign(S.kb, { open: true, page: Math.max(0, ac.kneeboard.pages.findIndex(p => p.id === id.slice(3))) });
        else if (w && id) sim.click(id, w.dir || 1, null); else K.confirm();     // a push button has no way to turn
        return;
      }
      if (S.t - since < p.after) return;
      made[i]++; last = S.t;
      if (p.act) ac.radio(sim, p.act); else sim.click(p.id, p.dir, p.frac);
    }, 30);
  }), presses(ac, proc));
  const { b64, log, sr, live } = await page.evaluate(() => {
    const { chunks, log, ctx } = window.__tape, n = chunks.length * 4096, f = new Float32Array(n * 2);
    chunks.forEach((c, i) => { for (let k = 0; k < 4096; k++) { f[2 * (i * 4096 + k)] = c[0][k]; f[2 * (i * 4096 + k) + 1] = c[1][k]; } });
    const u = new Uint8Array(f.buffer), parts = [];
    for (let i = 0; i < u.length; i += 24576) parts.push(btoa(String.fromCharCode(...u.subarray(i, i + 24576))));
    return { b64: parts, log, sr: ctx.sampleRate, live: window.__trainer.A.live };
  });
  await page.close();
  const raw = Buffer.concat(b64.map(p => Buffer.from(p, 'base64'))), x = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4), n = x.length / 2;
  if (wav) { mkdirSync(wav, { recursive: true }); writeFileSync(join(wav, ac.id + '.wav'), riff(x, sr)); writeFileSync(join(wav, ac.id + '.json'), JSON.stringify({ sr, step: 4096, log })); }

  /* ---------- the measuring ---------- */
  const P = profileOf(ac.sound, ac.sound && Object.keys(ac.sound.engines || { L: 0, R: 0 })), blades = P.fan.lines[0][0], W = 8192;
  const secs = [];
  let hits = 0, looks = 0, peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  for (let at = 0; at + sr <= n; at += sr) { let e = 0; for (let i = 2 * at; i < 2 * (at + sr); i++) e += x[i] ** 2; secs.push(10 * Math.log10(e / sr / 2 + 1e-20)); }
  const loud = secs.sort((a, b) => a - b)[Math.floor(secs.length * .9)];         // a warning or a call on the radio is louder for a moment
  for (let i = 3; i + 2 < log.length; i++) {
    if (!log[i] || !log[i - 2]) continue;
    const n2 = Math.max(...log[i][0]), was = Math.max(...log[i - 2][0]);
    if (n2 < 40 || Math.abs(n2 - was) > .6) continue;                      // where it stands still long enough to be measured
    const f0 = blades * curve(P.n1, n2) / 60, p = power(x, (i - 1) * 4096, W), bin = f => Math.round(f * W / sr);
    let best = 0, k0 = 0, all = 0, c = 0;
    for (let k = bin(f0 * .93); k <= bin(f0 * 1.07); k++) { all += p[k]; c++; if (p[k] > best) { best = p[k]; k0 = k; } }
    if (best < 6 * all / c) continue;                                      // no line to speak of
    looks++; if (Math.abs(k0 * sr / W / f0 - 1) < .02) hits++;
  }
  const fine = ends.done && !ends.faults.length && !errors.length && live && cold === 0 && looks > 3 && hits / looks > .85 && loud > -45 && loud < -22;
  if (!fine) bad++;
  console.log(`  ${fine ? 'PASS' : 'FAIL'}  ${ac.id.padEnd(6)} ${(n / sr).toFixed(0)} s recorded; loops drawn by ${worker ? 'the worker' : 'the page'}; cold: ${cold === 0 ? 'silent' : 'NOT silent, ' + cold}; checklist ${ends.done ? 'done' : 'stuck at ' + ends.step}; whine where the rpm says in ${hits} of ${looks} looks; nine seconds in ten under ${loud.toFixed(1)} dB RMS, peak ${(20 * Math.log10(peak)).toFixed(1)} dB; ` +
    (errors.length ? 'PAGE ERRORS: ' + errors.slice(0, 3).join(' | ') : 'no page errors') + (ends.faults.length ? '; faults: ' + ends.faults.join(', ') : ''));
}
await browser.close();
server.close();
process.exit(bad ? 1 : 0);

/* power by frequency of W samples of both ears together, from sample `at` */
function power(x, at, W) {
  const re = new Float64Array(W), im = new Float64Array(W);
  for (let i = 0; i < W; i++) re[i] = (x[2 * (at + i)] + x[2 * (at + i) + 1]) * (.5 - .5 * Math.cos(2 * Math.PI * i / W));
  for (let i = 1, j = 0; i < W; i++) { let k = W >> 1; for (; j & k; k >>= 1) j ^= k; j ^= k; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
  for (let len = 2; len <= W; len <<= 1) for (let k = 0, h = len >> 1; k < h; k++) {
    const c = Math.cos(2 * Math.PI * k / len), s = -Math.sin(2 * Math.PI * k / len);
    for (let a = k; a < W; a += len) { const b = a + h, u = re[b] * c - im[b] * s, v = re[b] * s + im[b] * c; re[b] = re[a] - u; im[b] = im[a] - v; re[a] += u; im[a] += v; }
  }
  return re.map((v, i) => v * v + im[i] * im[i]);
}
function riff(x, sr) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + 2 * i);
  return b;
}
