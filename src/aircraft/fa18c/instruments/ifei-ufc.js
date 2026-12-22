/* ============================================================
   F/A-18C · THE UP FRONT CONTROL
   Eight windows of sixteen-bar characters, each bar a row of green dots.
   The words are the ones in the DCS guide and in NATOPS figures 23-2, 23-8,
   24-17 and 24-21. A colon marks the option that is selected.
   ============================================================ */
import { art } from './ifei.art.js';
import { soft, mains, memory } from './ifei-lcd.js';

/* ---------------- the characters ---------------- */
/* One bar each, as x0,y0,x1,y1 in a cell one wide and one high. The top, the
   bottom and the middle are two bars side by side. */
const BAR = {
  a: [.1, 0, .4, 0], A: [.6, 0, .9, 0], b: [1, .1, 1, .42], c: [1, .58, 1, .9], d: [.1, 1, .4, 1], D: [.6, 1, .9, 1],
  e: [0, .58, 0, .9], f: [0, .1, 0, .42], g: [.1, .5, .4, .5], G: [.6, .5, .9, .5],
  h: [.13, .14, .4, .38], i: [.5, .12, .5, .4], j: [.87, .14, .6, .38], k: [.13, .86, .4, .62], l: [.5, .6, .5, .88], m: [.87, .86, .6, .62],
};
const CHAR = {
  A:'aAbcefgG', B:'aAbcdDGil', C:'aAdDef', D:'aAbcdDil', E:'aAdDefgG', F:'aAefgG', G:'aAcdDefG', H:'bcefgG', I:'aAdDil',
  J:'bcdDe', K:'efgjm', L:'dDef', M:'bcefhj', N:'bcefhm', O:'aAbcdDef', P:'aAbefgG', Q:'aAbcdDefm', R:'aAbefgGm', S:'aAcdDfgG',
  T:'aAil', U:'bcdDef', V:'efjk', W:'bcefkm', X:'hjkm', Y:'hjl', Z:'aAdDjk', '/':'jk', '-':'gG', ' ':'',
};
/* The figures are seven bars, and narrower. 'o' is how the decimal point is shown. */
const BAR7 = { a: [.16, 0, .84, 0], b: [1, .1, 1, .42], c: [1, .58, 1, .9], d: [.16, 1, .84, 1], e: [0, .58, 0, .9], f: [0, .1, 0, .42], g: [.16, .5, .84, .5] };
const FIG = { 0:'abcdef', 1:'bc', 2:'abged', 3:'abgcd', 4:'fgbc', 5:'afgcd', 6:'fgedc', 7:'abc', 8:'abcdefg', 9:'abcfg', o:'cdeg', '-':'g' };

const H = 11, WIDE = 12.4, NARROW = 6.2, STEP = 1.45;

function glyph(c, set, map, ch, x, y, w) {
  for (const k of map[ch] || '') {
    const [x0, y0, x1, y1] = set[k], X = x + x0 * w, Y = y + y0 * H, dx = (x1 - x0) * w, dy = (y1 - y0) * H;
    const n = Math.max(1, Math.round(Math.hypot(dx, dy) / STEP));
    for (let i = 0; i <= n; i++) { c.moveTo(X + dx * i / n + .58, Y + dy * i / n); c.arc(X + dx * i / n, Y + dy * i / n, .58, 0, 7); }
  }
}
/* a letter fills its cell; a figure stands a little right of the middle */
const cell = (c, ch, x, y) => /[0-9]/.test(ch) ? glyph(c, BAR7, FIG, ch, x + 3.6, y, NARROW) : glyph(c, BAR, CHAR, ch, x, y, WIDE);

/* paint every dot twice: a dim green halo, then the dot itself */
function lit(c, bright, path) {
  c.beginPath(); path();
  c.globalAlpha = bright;
  c.strokeStyle = 'rgba(10,96,22,.5)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#84e476'; c.fill();
}

/* ---------------- what it is showing ---------------- */
/* Only one function at a time, and the last one asked for wins; asking for the
   same one again clears it. The switches cannot say which came last, so that is
   kept here, along with what has been typed and what has been turned on. */
const PAGES = { ufcAP: 'ap', ufcIFF: 'iff', ufcTCN: 'tcn', ufcILS: 'ils', ufcDL: 'dl', ufcBCN: 'bcn' };
const KEYS = ['ufcClr', 'ufcKeypad', 'ufcEnt'];
const TYPED = { comm1: '127500', comm2: '127500', tcn: '74', ils: '11', dl: '8' };
const pulled = (sw, id) => sw[id] === 'up';

const desk = memory(S => {
  const flying = S.air.ias > 60;                      // up here somebody has already set it all up
  return { was: null, page: null, typed: null, osb: null,
           on: { iff: flying, tcn: flying, ils: flying, dl: flying, bcn: false },
           value: { comm1: '305000', comm2: '305000', tcn: '1', ils: '1', dl: '' } };
});

function look(S) {
  const m = desk(S), sw = S.sw, was = m.was;
  const ids = [...Object.keys(PAGES), ...KEYS, 'comm1Vol', 'comm2Vol', 'ufcOnOff', 'ufcOsb'];
  const hit = id => was ? was[id] !== sw[id] : !['out', 'down'].includes(sw[id]);
  const show = p => { m.page = p; m.typed = null; };
  for (const id in PAGES) if (hit(id)) {
    const second = id === 'ufcDL' ? sw[id] === 'out' : m.page === PAGES[id];     // D/L steps through two links
    show(second ? null : PAGES[id]);
  }
  for (const k of ['comm1', 'comm2']) if (hit(k + 'Vol')) show(pulled(sw, k + 'Vol') ? k : m.page === k ? null : m.page);
  /* the D/L button lets go of ON/OFF by itself, which nobody pressed */
  if (hit('ufcOnOff') && !(was && hit('ufcDL')) && m.page in m.on) m.on[m.page] = !m.on[m.page];
  if (hit('ufcClr')) m.typed = '';
  if (hit('ufcKeypad') && TYPED[m.page]) m.typed = TYPED[m.page];
  if (hit('ufcEnt') && m.typed) { m.value[m.page] = m.typed; m.typed = null; }
  m.was = Object.fromEntries(ids.map(id => [id, sw[id]]));
  return m;
}

/* -> { pad: [two letters, seven figures], opts: five windows, ch: [comm 1, comm 2] } */
export function ufcShows(S) {
  if (!mains(S)) return null;
  const m = look(S), sw = S.sw, p = m.page;
  const out = { pad: ['', ''], opts: ['', '', '', '', ''], ch: [pulled(sw, 'comm1Vol') ? 'M' : '1', pulled(sw, 'comm2Vol') ? 'M' : '1'] };
  const val = m.typed ?? m.value[p] ?? '';
  if (sw.emcon === 'emcon') out.opts = [...'EMCON'];
  else if (p === 'comm1' || p === 'comm2') {
    const f = val.replace(/^(\d{3})(\d+)$/, '$1o$2');
    out.pad = [m.typed === '' ? '' : 'M-', f];
    const fm = m.value[p] !== '305000' && (sw.ufcOsb === 'in' || m.typed === null);
    out.opts = ['GRCV', ':SQCH', 'CPHR', fm ? ':FM' : ':AM', 'MENU'];
  } else if (p === 'ap') out.opts = ['ATTH', 'HSEL', 'BALT', 'RALT', ''];       // CPL only comes up once there is steering to couple to
  else if (p === 'iff') {
    if (m.on.iff) out.pad = ['XP', '3-1200'];
    out.opts = m.on.iff ? ['1', '2', ':3 C', ':4A', ''] : ['1', '2', '3 C', '4A', ''];
  } else if (p === 'tcn') {
    out.pad = [m.on.tcn ? 'ON' : '', val];
    out.opts = [':T/R', 'RCV', 'A/A', ':   X', '   Y'];
  } else if (p === 'ils') {
    if (sw.ufcSw === 'off') out.opts = ['M', 'A', 'N', '', ''];        // the ILS switch on the left console is in MAN
    else { out.pad = [m.on.ils ? 'ON' : '', val]; out.opts = [':CHNL', '', '', '', '']; }
  } else if (p === 'dl' && m.on.dl) {
    out.pad = ['ON', val];
    if (sw.ufcDL === 'link16') out.opts = ['AIC', 'F/F1', 'F/F2', 'VOCA', 'VOCB'];
  } else if (p === 'bcn' && m.on.bcn) out.pad = ['ON', ''];
  return out;
}

/* ---------------- the windows ---------------- */
const glow = S => S.sw.ufcBrt === 'set' ? 1 : .92;
const data = pick => S => { const u = ufcShows(S); return { s: u ? pick(u) : null, b: glow(S) }; };

const pad = {
  id:'dgUfcPad', view:'front', kind:'inst', x: 817, y: 125, w: 116, h: 27, name:'UFC scratchpad',
  data: data(u => u.pad),
  draw(c, d) {
    if (!d.s) return;
    soft(c, [817, 125, 116, 27], c => lit(c, d.b, () => {
      [...d.s[0]].forEach((ch, i) => cell(c, ch, 823.4 + i * 21, 133.2));
      const f = d.s[1];
      [...f].forEach((ch, i) => glyph(c, BAR7, FIG, ch, 925.2 - NARROW - (f.length - 1 - i) * 9.75, 133.2, NARROW));
    }));
  },
  read: S => { const u = ufcShows(S); return !u ? 'dark' : u.pad.join(' ').replace('o', '.').trim() || 'blank'; },
};

const TOPS = [136.6, 177, 216.7, 256.2, 296.1];
const option = i => ({
  id:'dgUfcOpt' + (i + 1), view:'front', kind:'inst', x: 971, y: TOPS[i] - 7.6, w: 92, h: 26, name:'UFC option window ' + (i + 1),
  data: data(u => u.opts[i]),
  draw(c, d) {
    if (!d.s) return;
    const x = [981.6, 981.4, 981.2, 981, 980.8][i], y = TOPS[i], sel = d.s[0] === ':', s = sel ? d.s.slice(1) : d.s;
    soft(c, [971, y - 7.6, 92, 26], c => lit(c, d.b, () => {
      [...s].forEach((ch, k) => cell(c, ch, x + k * 19, y));
      if (sel) for (const q of [.24, .36, .64, .76]) for (const X of [x - 5.6, x - 4.3]) { c.moveTo(X + .5, y + q * H); c.arc(X, y + q * H, .5, 0, 7); }
    }));
  },
  read: S => { const u = ufcShows(S); return !u ? 'dark' : !u.opts[i] ? 'blank' : u.opts[i][0] === ':' ? u.opts[i].slice(1).trim() + ', selected' : u.opts[i].trim(); },
});

/* where the figure's right hand bar stands, as photographed */
const comm = (n, x, right, y) => ({
  id:'dgUfcComm' + n, view:'front', kind:'inst', x, y: 288, w: 25, h: 26, name:`COMM ${n} channel`, art,
  data: data(u => u.ch[n - 1]),
  draw(c, d, A) {
    A.face('comm' + n);
    if (d.s) soft(c, [x, 288, 25, 26], c => lit(c, d.b, () =>
      /\d/.test(d.s) ? glyph(c, BAR7, FIG, d.s, right - NARROW, y, NARROW) : cell(c, d.s, right - WIDE + 1.4, y)));
  },
  read: S => { const u = ufcShows(S); return !u ? 'dark' : u.ch[n - 1] === 'M' ? 'M, manual frequency' : u.ch[n - 1]; },
});

export const gauges = [pad, ...[0, 1, 2, 3, 4].map(option), comm(1, 785, 804, 296.4), comm(2, 1072, 1090.4, 296)];
