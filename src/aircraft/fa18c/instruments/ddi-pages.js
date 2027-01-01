/* ============================================================
   F/A-18C HORNET · DISPLAY PAGES
   What each page of the DDIs and the AMPCD looks like. Laid out from
   the DCS displays: x and y are photo pixels from the middle of the
   glass, legends sit on the pushbuttons (PB) round it.
   Each page is (p, d): the pen, and the plain values from ddi.js.
   ============================================================ */
import { SMALL, WIDE, LARGE, FIG, TITLE } from './ddi-pen.js';
import { MENUS } from '../sms.js';
import { rackOf, storesOf, zones } from './gps-pages.js';

/* the pushbuttons: five along the top and bottom, five down each side */
export const PBX = [-68.5, -34.5, 0, 34.5, 68.5], PBY = [-72, -36, 0, 37, 74];
const TOP = -98, BOT = 99, LEFT = -101, RIGHT = 101;
const HAIR = { h: 5.2, w: 3.1, p: 4.1 };              // the close-set lettering of tables

const top = (p, ...t) => t.forEach((s, i) => s && p.centre(s, PBX[i], TOP));
const bottom = (p, ...t) => t.forEach((s, i) => s && p.centre(s, PBX[i], BOT));
const left = (p, ...t) => t.forEach((s, i) => s && p.down(s, LEFT, PBY[i]));
const right = (p, ...t) => t.forEach((s, i) => s && p.down(s, RIGHT, PBY[i]));
const boxed = (p, s, x, y, pad = 2) => {
  const w = (s.length - 1) * SMALL.p + SMALL.w + pad * 2;
  p.centre(s, x, y).box(x - w / 2, y - 4.6, w, 9.2);
};

/* ---------------- the two menus ---------------- */
export function tac(p, d) {
  if (d.flir) p.centre('FLIR', PBX[0], TOP);
  left(p, 'STORES', '', 'HUD', '', 'AZ/EL');
  p.down('RDR', LEFT, PBY[1]).down('ATTK', LEFT + 5, PBY[1] - 2);
  right(p, '', '', 'SA');
  boxed(p, 'TAC', 0, 89);
  bottom(p, '', '', d.menu, 'EW');
}
export function supt(p, d) {
  top(p, 'MIDS', '', 'BIT', '', 'MUMI');
  left(p, '', '', '', 'HSI', 'ADI');
  right(p, 'CHKLST', 'ENG', '', '', 'FCS');
  boxed(p, 'SUPT', 0, 89);
  bottom(p, 'FUEL', 'FPAS', d.menu, '', 'UFC BU');
}

/* ---------------- FCS ---------------- */
const arrow = (v, up, down) => (v > 0 ? up : v < 0 ? down : ' ');
export function fcs(p, d) {
  const Y = [-92.4, -82.4, -72.6, -63.2, -53.6, -43.8, -34.4, -24.6];
  const LX = [-66, -59.2, -52.6, -46, -39.4], RX = [36, 42.6, 49.2, 56, 62.6];
  const cell = (X, i, r) => p.box(X[i], Y[r], X[i + 1] - X[i], Y[r + 1] - Y[r]);
  const cross = (X, i, r) => p.line(X[i] + 1, Y[r] + 1.4, X[i + 1] - 1, Y[r + 1] - 1.4).line(X[i + 1] - 1, Y[r] + 1.4, X[i] + 1, Y[r + 1] - 1.4);
  /* the left surfaces hang on channels 1 and 4, the right ones on 2 and 3;
     the tail and the flaps have two servo valves with all four */
  for (const [X, only] of [[LX, [0, 3]], [RX, [1, 2]]]) {
    for (let r = 0; r < 7; r++) {
      const four = r === 1 || r === 2 || r === 5 || r === 6;
      for (const i of four ? [0, 1, 2, 3] : only) {
        cell(X, i, r);
        if (d.x && (r === 1 || r === 2 || r === 3)) cross(X, i, r);
      }
    }
    for (let i = 0; i < 4; i++) p.centre(i + 1, (X[i] + X[i + 1]) / 2, -19.4, HAIR);
  }
  for (const [r, s] of [[1, 'SV1'], [2, 'SV2'], [5, 'SV1'], [6, 'SV2']]) {
    const y = (Y[r] + Y[r + 1]) / 2;
    p.right(s, -69, y, WIDE).text(s, 65.2, y, WIDE);
  }
  const row = (name, y, l, r, up = '\u2191', down = '\u2193', up2 = up, down2 = down) => {
    p.centre(name, -2, y, WIDE);
    p.text(arrow(l, up, down) + String(Math.abs(l)).padStart(2), -34, y, WIDE)
     .text(arrow(r, up2, down2) + String(Math.abs(r)).padStart(2), 14.4, y, WIDE);
  };
  row('LEF', -86.6, -d.lef, -d.lef);
  row('TEF', -72.4, -d.tef, -d.tef);
  row('AIL', -58, -d.ail, -d.ail);
  row('RUD', -48.6, d.rud, d.rud, '\u2192', '\u2190', '\u2190', '\u2192');
  row('STAB', -34.2, d.stab, d.stab);
  for (const y of [Y[1], Y[3], Y[4], Y[5]]) p.line(-33.4, y, 30.8, y);

  p.text('G-LIM ' + d.glim + 'G', -88, -1.6, TITLE);
  const C = [36.8, 43.6, 50.2, 56.8, 63.2], T = i => -14.6 + i * 8.07;
  C.forEach(x => p.line(x, T(0), x, T(11)));
  for (let i = 0; i <= 11; i++) p.line(i >= 1 && i <= 4 ? (i > 3 ? 21 : 30) : 14.8, T(i), C[4], T(i));
  ['CAS P', 'R', 'Y', 'N ACC', 'L ACC'].forEach((s, i) => p.right(s, 35.6, T(i) + 4.2, HAIR));
  ['STICK', 'PEDAL', 'AOA', 'BADSA', 'PROC', 'DEGD'].forEach((s, i) => p.text(s, 15.6, T(i + 5) + 4.2, HAIR));

  p.text('L', -62.4, 84.6).right(d.aoaL, -39.4, 84.6).text('R', 35.2, 84.6).right(d.aoaR, 57.6, 84.6);
  p.box(-21, 80.4, 40, 8.4).centre('AOA ' + d.aoaBox, -1, 84.6, HAIR);
  p.down('BLIN', LEFT, PBY[3]);
  bottom(p, '', '', d.menu, '', 'AOA');
}

/* ---------------- BIT ---------------- */
const option = (p, x, y, name, state) => {
  const n = name.split('\n');
  n.forEach((s, i) => p.text(s, x, y - 5 - (n.length - 1 - i) * 6.4, HAIR));
  p.line(x, y, x + 41, y).text(state, x, y + 6, HAIR);
};
export function bit(p, d) {
  top(p, 'AUTO', 'CONFIG', 'SELBIT', 'MI', 'STOP');
  ['FCS-MC', 'SENSORS', 'STORES', 'COMM', 'NAV'].forEach((n, i) => option(p, -103, PBY[i], n, d.groups[i]));
  ['DISPLAYS', 'STATUS\nMONITOR', 'EW'].forEach((n, i) => option(p, 60, PBY[i], n, d.groups[5 + i]));
  p.centre('BIT FAILURES', -1, -45, TITLE);
  d.list.forEach((s, i) => { const [n, v] = s.split('='); p.text(n, -36, -31 + i * 7.4, HAIR).text(v, 6, -31 + i * 7.4, HAIR); });
  bottom(p, '', '', d.menu);
}
export function fcsmc(p, d) {
  top(p, 'ALL', '', 'BIT', 'MI', 'STOP');
  p.line(-103, PBY[0] - 3, -103, PBY[0] + 3).text('FCS', -95, PBY[0]);
  p.centre('FCS-MC', 0, -42, TITLE);
  [['MC1', 'GO'], ['MC2', 'GO'], ['FCSA', d.fcsBit], ['FCSB', d.fcsBit]]
    .forEach(([n, v], i) => p.text(n, -27, -27 + i * 7.4).text(v, 7, -27 + i * 7.4));
  bottom(p, '', '', d.menu);
  p.centre('FCS', PBX[3], BOT - 6.8).centre('MAINT', PBX[3], BOT).centre('FCS', PBX[4] - 3, BOT - 6.8).centre('OPTION', PBX[4] - 3, BOT);
}

/* ---------------- CHKLST ---------------- */
export function chklst(p, d) {
  const f = { h: 6.2, w: 3.8, p: 4.95 }, y = i => -80 + i * 9.1;
  p.text('LAND', -61.5, y(0), f).text('T.O.', 10.6, y(0), f);
  ['WHEELS', 'FLAPS', 'HOOK', 'ANTI SKID', 'HARNESS', 'DISPENSER'].forEach((s, i) => p.text(s, -56, y(i + 1), f));
  ['CONTROLS', 'WINGS', 'TRIM', 'FLAPS', 'HOOK', 'HARNESS', 'WARN LITES', 'NWS LO', 'SEAT ARM'].forEach((s, i) => p.text(s, 15.6, y(i + 1), f));
  p.text('A/C WT', -60, y(9), f).right(d.wt, 9, y(9), f);
  p.text('MAX NZ', -60, 30, f);
  const s = d.stab + '\u00b0 NU';
  p.right(s, -23.4, 47.5, f).centre('STAB POS', 1, 47.5, f).text(s, 25.6, 47.5, f);
  bottom(p, '', '', d.menu);
}

/* ---------------- HUD repeater ---------------- */
const DEG = 10.4;                                    // pixels a degree, in both directions
export function hud(p, d) {
  /* the nose is at -40; the velocity vector rides that much of alpha below it */
  const vv = Math.max(-46, Math.min(74, -40 + d.aoa * DEG)), k = d.bank * Math.PI / 180;
  p.turn(0, vv, -d.bank);
  const at = a => (d.gamma - a) * DEG;               // where that pitch is, from the velocity vector
  const seen = y => { const Y = vv + y * Math.cos(k); return Y > -104 && Y < 66 && Math.abs(y * Math.sin(k)) < 70; };
  /* a rung that would run through the heading scale is left out, or neither can be read */
  const clear = y => ![-36, -28, -13, 13, 28, 36].some(x => {
    const X = x * Math.cos(k) + y * Math.sin(k), Y = vv + y * Math.cos(k) - x * Math.sin(k);
    return Math.abs(X) < 62 && Y > -74 && Y < -50;
  });
  for (let a = Math.ceil((d.gamma - 20) / 5) * 5; a <= d.gamma + 20; a += 5) {
    const y = at(a);
    if (Math.abs(a) > 85 || !seen(y) || (a && !clear(y))) continue;
    if (!a) {                                         // the horizon runs right across
      p.line(-104.5, y + 7.4, -104.5, y, -3.4, y).line(3.4, y, 104.5, y, 104.5, y + 7.4);
      continue;
    }
    const t = a > 0 ? 4.6 : -4.6, n = Math.abs(a);
    for (const s of [-1, 1]) {
      if (a > 0) p.line(s * 13, y, s * 28.4, y, s * 28.4, y + t);
      else { p.line(s * 28.4, y + t, s * 28.4, y); for (let x = 13.4; x < 27; x += 3.6) p.line(s * x, y, s * (x + 2.2), y); }
      s < 0 ? p.right(n, -31, y + t * .2, HAIR) : p.text(n, 31, y + t * .2, HAIR);
    }
  }
  p.level();
  p.ring(0, vv, 3.4).line(0, vv - 3.4, 0, vv - 9).line(-3.4, vv, -9.2, vv).line(3.4, vv, 9.2, vv);
  if (d.gear) {
    p.line(-8.6, -40.6, -4.4, -40.6, -2.2, -35.6, 0, -40, 2.2, -35.6, 4.4, -40.6, 8.6, -40.6);
    /* on speed when the bracket is centred on the velocity vector */
    const e = Math.max(-104, Math.min(74, vv + (d.trueAoa - 8.1) * 4.5));
    p.line(-10, e - 6.2, -14, e - 6.2, -14, e + 6.2, -10, e + 6.2).line(-14, e, -11.4, e);
  }

  /* heading, thirty degrees of it */
  for (let h = Math.ceil((d.hdg - 15) / 5) * 5; h <= d.hdg + 15; h += 5) {
    const x = (h - d.hdg) * 3.45, big = h % 10 === 0;
    if (big) p.centre(String(((h % 360) + 360) % 360).padStart(3, '0'), x, -65.8, SMALL);
    p.line(x, big ? -62 : -61, x, -59.6);
  }
  p.line(-2.2, -54.8, 0, -59, 2.2, -54.8);

  p.box(-72, -41.2, 24.6, 9).right(d.ias, -48.6, -36.7, FIG);
  p.box(43, -41.2, 29.6, 9).right(d.alt, 71.4, -36.7, d.alt > 9999 ? { h: 7.2, w: 4.2, p: 5.4 } : FIG);
  if (d.from) p.text(d.from, 75.6, -36.7, FIG);
  p.right(d.vs, 70, -47.6);

  p.text('\u03b1', -76.6, -5.6, { h: 5.4, w: 6.2, p: 7 }).right(d.alpha, -46, -5.6);
  if (!d.gear) {
    p.text('M', -71, 4.6).right(d.mach, -46, 4.6).text('G', -71, 14.8).right(d.g, -46, 14.8);
  }
  if (d.nws) p.text('NWS', 56, 12.6);

  for (const a of [-45, -30, -15, -5, 0, 5, 15, 30, 45]) {
    const s = Math.sin(a * Math.PI / 180), q = Math.cos(a * Math.PI / 180), n = a === 0 ? 121.5 : Math.abs(a) === 5 ? 119.5 : 121;
    p.line(-s * 116.8, -45 + q * 116.8, -s * n, -45 + q * n);
  }
  const b = Math.max(-47, Math.min(47, d.bank));     // the pointer rides the scale, to the left in a left bank (guide page 132)
  p.turn(0, -45, -b).line(-2, 113.6, 2, 113.6, 0, 117, -2, 113.6).level();
  bottom(p, '', '', d.menu);
}

/* ---------------- STORES ----------------
   Measured on the guide's pictures (pages 371, 576, 589, 591, 594, 596), each straightened on to a square of 480:
   `at` puts a place on it into the pen's coordinates. */
const at = (x, y) => [(x - 240) / 2.15, (y - 240) / 2.15];
const TINY = { h: 4.5, w: 2.9, p: 3.75 };
const WING = x => 147 + (218.5 - x) * .469;          // the wing's line, left of the middle
/* a missile, end on */
const star = (p, x, y) => { [x, y] = at(x, y); p.ring(x, y, 1.7); for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.line(x + u * 2.7, y + v * 2.7, x + u * 1.2, y + v * 1.2); };
export function stores(p, d) {
  const T = (s, x, y, f) => p.centre(s, ...at(x, y), f), L = d.load || {}, side = s => x => s < 0 ? x : 477 - x, W = { h: 4.6, w: 3, p: 3.95 };
  const aa = d.sel, heat = d.sel === 'M' || d.sel === 'X', far = d.sel === 'S' || d.sel === 'C';
  for (const s of [-1, 1]) {
    const X = side(s), n = k => (s < 0 ? k : 10 - k);
    p.line(...at(X(221.5), 129), ...at(X(219), 127), ...at(X(218.5), 147), ...at(X(80), 212));
    /* on a rack for two it says which of them: the outer one first */
    const sold = (k, x, y) => { const [, c, holds] = L[n(k)] || []; return d.at === n(k) && T(holds > 1 ? (s < 0) === (c > 1) ? 'L SEL' : 'R SEL' : 'SEL', X(x), y, W); };
    let l = L[n(4)];
    if (l) { star(p, X(207), 127.5); s < 0 ? p.right(l[0], ...at(197, 127.5), W) : p.text(l[0], ...at(281, 127.5), W); }
    sold(4, 189, 140);
    l = L[n(1)];
    if (l) { star(p, X(80), 212); T(l[0], X(78), 188, W); }
    sold(1, 80, 227);
    for (const [k, x] of [[2, 127.5], [3, 172]]) {
      const y = WING(x); l = L[n(k)]; p.line(...at(X(x), y), ...at(X(x), y - 5));
      if (!l) { if (k === 3 && aa) T('FUEL', X(x), 181, W); continue; }
      if (l[0] === '82B' || l[0] === 'RE') {                   // a rack of bombs, and how many are on it
        const [u, v] = at(X(x), y); p.line(u, v, u, v + 2.8).line(u, v + 4, u + 2.8, v + 7.4, u, v + 10.8, u - 2.8, v + 7.4, u, v + 4).centre(l[1], u, v + 14.8);
        d.ag && s < 0 && (!d.sms || d.sms.sta) ? boxed(p, l[0], u, v + 23) : p.centre(l[0], u, v + 21.4);
        continue;
      }
      if (d.gps && /^J|LG$|^MAV/.test(l[0])) { rackOf(p, d.gps, n(k), l, ...at(X(x), y)); continue; }
      if (l[0] === '68R') {                                    // the two on a rack have its diamond, the single pods none
        const [u, v] = at(X(x), y), low = l[2] > 7 ? 14.8 : 8; if (l[2] > 7) p.line(u, v + 4, u + 2.8, v + 7.4, u, v + 10.8, u - 2.8, v + 7.4, u, v + 4);
        p.centre(l[1], u, v + low); d.sms && d.sms.at === n(k) ? boxed(p, '68R', u, v + low + 8) : p.centre('68R', u, v + low + 7); continue;
      }
      const w = y + 12; if (l[1] > 1) { star(p, X(x) - 6.5, w); star(p, X(x) + 6.5, w); } else star(p, l[2] > 1 ? X(x) - s * 6.5 : X(x), w);
      T(l[0], X(x), y + 25.5, W); sold(k, x, y + 38.5);
    }
  }
  T(d.rounds, 238.5, 90, W); if (!(d.sms && d.sms.shots)) T(d.gps && d.gps.pod ? 'FLIR' : 'FUEL', 238.5, 158, W);      // no tank under the belly on pages 390 and 392
  T(d.arm ? 'ARM' : 'SAFE', 238.5, 232.5, LARGE);
  if (d.sel === 'G') {
    const mark = (s, x, y) => { p.down(s, ...at(x, y)); const [u, v] = at(x, y), h = s.length * 3.05 + 1.2; p.box(u - 3.2, v - h, 6.4, h * 2); };
    d.shot === 'm50' ? mark('M50', 27, 317) : p.down('M50', ...at(27, 317));
    d.shot === 'pgu' ? mark('PGU', 27, 389) : p.down('PGU', ...at(27, 389));
    p.down('RND', ...at(41, 353)); p.down('UFC', ...at(451, 317)); T('WSPN', 402, 61); T('XXX', 454, 61);
    d.rate === 'hi' ? boxed(p, 'HI', ...at(76, 446)) : T('HI', 76, 446);
    d.rate === 'lo' ? boxed(p, 'LO', ...at(111.5, 446)) : T('LO', 111.5, 446);
    bottom(p, '', '', d.menu);
  } else if (aa) {
    if (d.row) ['LOFT', 'NORM', 'HELO'].forEach((m, i) => p.centre(m, PBX[i], at(0, 21.5)[1]));
    else if (far) { T('SIZE', 95, 21.5); T(d.size, 95, 52); T(d.sel === 'S' ? 'MODE' : 'RCS', 167, 21.5); T(d.sel === 'S' ? d.mode : 'MED', 167, 52); }
    if (d.sel === 'C') { p.down('AUTO', ...at(27, 103)).down('MAN', ...at(27, 172.5)); const [u, v] = at(27, 172.5); p.box(u - 3.2, v - 10.4, 6.4, 20.8); p.down('S MODE', ...at(48.5, 149)); }
    if (d.sel === 'S') { p.down('SP', ...at(429.5, 318)); T('7M', 96, 444); }
    if (far) p.down('TEST', ...at(451, 317));
    if (d.lock) {
      const q = d.lock, row = (y, ...c) => c.forEach(([s, x]) => p.text(s, ...at(x, y), { h: 5.2, w: 2.75, p: 3.5 }));
      p.line(...at(67, 276), ...at(411, 276));
      row(293.5, ['RNG', 75], [q.rng, 118], ['ALT', 238], [q.alt, 281], ['B', 322]); row(311, ['VC', 75], [q.vc, 118], ['TAS', 238], [q.tas, 281]);
      row(328, ['V', 75], ['M ' + q.v, 118], ['ASPCT', 238], [q.climb + '\u00b0', 281]); row(345.5, ['ALT', 82], [q.diff, 118], ['ROLL ' + (q.roll < 0 ? 'L' : 'R'), 238], [Math.abs(q.roll) + '\u00b0', 300]);
      row(362.5, ['ASPCT', 75], [q.aspect + '\u00b0', 118], ...(q.tof === undefined ? [] : [['TOF', 346], [Math.floor(q.tof / 60) + ':' + String(q.tof % 60).padStart(2, '0'), 381]]));
      row(380, ['RMAX', 75], [q.max.toFixed(1), 118], ['RNE', 217], [q.ne.toFixed(1), 249], ['RMIN', 315], [q.min.toFixed(1), 356]);
    }
    bottom(p, '', '', d.menu);
  } else if (d.gps) { storesOf(p, d.gps, d.menu, d.arm);
  } else if (d.sms && d.sms.shots) {                    // rockets and gun: pages 390 and 392
    const q = d.sms, put = (s, n, on) => { const x = n > 5 ? RIGHT : LEFT, y = PBY[n > 5 ? n - 11 : n - 1], h = s.length * 3.05 + 1.2; p.down(s, x, y); if (on) p.box(x - 3.2, y - h, 6.4, h * 2); };
    const two = (a, b, on, y) => { [a, b].forEach((s, i) => { const x = i ? -58 : -76; on === s ? boxed(p, s, x, y, 1.2) : p.centre(s, x, y); }); };
    q.sta ? boxed(p, '68R', PBX[0], TOP) : p.centre('68R', PBX[0], TOP); put('GUN', 11, q.gun);
    if (d.arm && q.sta) p.centre('RDY', PBX[0], TOP + 12); if (d.arm && q.gun) p.centre('RDY', RIGHT - 16, PBY[0]);
    bottom(p, '', q.gun ? '' : 'TONE', d.menu, 'DATA');
    if (q.sta) { for (const [s, n, on] of [['CCIP', 5, q.rkt], ['MAN', 4, q.rkt], ['SGL', 3, q.fire], ['SAL', 2, q.fire]]) put(s, 6 - n, on === s); p.down('STEP', RIGHT, PBY[2]); p.centre('MTR', -68, BOT - 7.4, TINY); two('M4', 'M66', q.mtr, BOT + 1.4); }
    if (q.gun) { put('CCIP', 1, q.cannon === 'CCIP'); put('MAN', 2, q.cannon === 'MAN'); put('M50', 4, q.shot === 'm50'); put('PGU', 5, q.shot === 'pgu'); p.down('RND', LEFT + 7, (PBY[3] + PBY[4]) / 2); two('HI', 'LO', q.rate.toUpperCase(), BOT); }
  } else if (d.sms) {                                   // the drills at the ground: pages 373 to 375 and 385
    const q = d.sms, re = q.bomb === 'RE', vt = re && q.mfuz === 'VT';
    q.sta ? boxed(p, q.bomb, PBX[0], TOP) : p.centre(q.bomb, PBX[0], TOP);
    p.down('GUN', RIGHT, PBY[0]);
    bottom(p, q.sta ? 'PROG' : '', 'TONE', d.menu, 'DATA');
    if (!q.sta) return;
    if (d.arm && (re || q.mfuz !== 'OFF' || q.efuz !== 'OFF')) p.centre('RDY', PBX[0], TOP + 12);
    p.down('STEP', RIGHT, PBY[2]).down('UFC', RIGHT, PBY[3]);
    if (q.ufc) p.box(RIGHT - 4, PBY[3] - 11, 8, 22);
    if (q.menu) Object.entries(MENUS[q.menu](q.bomb)).forEach(([v, n]) => p.down(v, LEFT, PBY[n - 1]));
    else left(p, 'MODE', 'MFUZ', re ? '' : 'EFUZ', re ? '' : 'DRAG', vt ? 'HT' : '');
    p.centre('PROG ' + q.prog, 0, 40).line(-13, 44, 13, 44);
    [['MODE', q.mode, 'QTY', q.qty], ['MFUZ', q.mfuz, 'MULT', q.mult], ['EFUZ', re ? '' : q.efuz, q.qty > 1 ? 'INT' : '', q.qty > 1 ? q.int + ' FT' : ''], ['DRAG', q.drag], [vt ? 'HT' : '', vt ? q.ht : '']].forEach((r, i) =>
      r.forEach((s, j) => s !== '' && p.text(s, [-48, -21, 6, 34][j], 51 + i * 6.8, HAIR)));
  } else if (d.ag) {
    boxed(p, '82B', PBX[0], TOP);
    if (d.arm) p.centre('RDY', PBX[0], TOP + 12);
    left(p, 'MODE', 'MFUZ', 'EFUZ', 'DRAG');
    right(p, 'GUN', '', 'STEP', 'UFC');
    p.centre('PROG 1', 0, 40).line(-13, 44, 13, 44);
    [['MODE', 'CCIP', 'QTY', '1'], ['MFUZ', 'NOSE', 'MULT', '1'], ['EFUZ', 'DLY1'], ['DRAG', 'FF']].forEach((r, i) =>
      r.forEach((s, j) => p.text(s, [-48, -21, 6, 34][j], 51 + i * 6.8, HAIR)));
    bottom(p, 'PROG', 'TONE', d.menu, 'DATA');
  } else {
    p.centre('82B', PBX[0], TOP);
    p.down('GUN', RIGHT, PBY[0]);
    bottom(p, '', 'TONE', d.menu, 'DATA');
  }
}

/* ---------------- RDR ATTK, air to air ----------------
   Pages 189, 210, 218, 223, 225, 590 and 595, measured the same way. Up is range and sideways is bearing, 2.54 to a degree. */
const BX = [-83.4, 82], BY = [-86, 80], IN = -75;     // the tactical area, and the line under its top strip
const azX = a => at(238.5 + a * 2.54, 0)[0], rngY = (r, d) => at(0, 412 - 357 * Math.min(1.02, r / d.scale))[1];
const T2 = (p, s, x, y) => p.centre(s, ...at(x, y));
export function radar(p, d) {
  const busy = d.stt || d.acm;                       // a lock or an ACM mode: nothing to choose for a search
  top(p, d.stt || d.acm === 'bst' ? '' : `${d.acm ? 5 : d.bars}B ${d.bar}`, d.acm ? '' : 'SIL', busy ? '' : d.mode === 'TWS' ? 'HITS' : 'ERASE', !busy && d.mode === 'TWS' ? 'RAID' : '', d.stt ? 'TWS' : '');
  const scan = !busy && d.mode === 'TWS';             // page 210
  if (scan) { p.line(...at(212, 21), ...at(212, 37.5), ...at(267, 37.5), ...at(267, 21)); T2(p, 'AUTO', 434, 236); boxed(p, 'MAN', ...at(440, 253), 1.2); }
  if (d.acm) { p.centre('ACM', PBX[1], TOP); p.line(...at(143, 21), ...at(143, 37.5), ...at(190, 37.5), ...at(190, 21)); }
  p.text(d.power, -98.6, -92).text('C11', -98.6, -85.8);
  p.box(BX[0], BY[0], BX[1] - BX[0], BY[1] - BY[0]).line(BX[0], IN, BX[1], IN);
  for (const x of [-71, -35.5, 0, 35.5, 71]) p.line(x, IN, x, IN + 11).line(x, BY[1], x, BY[1] - 11);
  const n = d.scale > 10 ? 4 : 5;
  for (let q = 1; q < n; q++) { const y = BY[0] + (BY[1] - BY[0]) * q / n; p.line(BX[0], y, BX[0] + 11, y).line(BX[1], y, BX[1] - 11, y); }
  for (const y of [-43.9, -3.2, 37.7]) p.line(BX[0] - 3.8, y, BX[0], y);
  for (const y of [-30.4, -16.7, 11, 24.8]) p.line(BX[0] - 1.6, y, BX[0], y);
  const e = -3 - Math.max(-28, Math.min(28, d.el)) * 1.35;                   // where the antenna is looking
  p.line(BX[0] + 5, e - 3.2, BX[0] + .4, e, BX[0] + 5, e + 3.2);
  p.centre(d.hdg, 0, scan ? -89.7 : -90.4).right(d.wpn, 79, -89.6, TINY);
  if (d.own) p.line(88, -96.4, 90.8, -93.6, 88, -90.8, 85.2, -93.6, 88, -96.4).dot(88, -93.6);
  p.text(d.scale, 84.4, -84.4).text('0', 88.6, 77.8);
  if (busy) p.text('RTS', -100.6, -75.6).text('RWS', -100.6, -69.6); else p.text(d.mode, -100.6, -69.6).text('\u2191', RIGHT - 7, -67.4).text('\u2193', RIGHT - 7, -41);
  if (!d.stt && !scan) p.down('SET', RIGHT - 5.4, -2.8);
  p.down('RSET', RIGHT - 5.4, 30.5).down('NCTR', RIGHT - 5.4, 63.7).box(RIGHT - 8.6, 51.2, 6.4, 25.3);
  if (!d.acm) p.down('RDR', -98.8, 30.7).down('PRI', -91.8, 30.7);
  p.text(busy ? 'MED' : 'HI', -100.6, 58.6).text(d.stt || d.acm === 'gacq' ? '' : 'INTL', -100.6, 65).text('7', -88.6, 77.2);
  p.text(d.ias, -79, 84.6, HAIR).text(d.mach, -83, 90.4, HAIR).right(d.alt, 79.6, 84.8, HAIR);
  bottom(p, d.stt || scan ? 'EXP' : 'MODE', busy ? '' : d.az + '\u00b0', d.menu, 'CHAN', 'DATA');
  if (!d.look) return;
  p.line(d.sweep, BY[0], d.sweep, BY[1]);
  if (!d.at) p.text('BRA ' + d.bra, -73.7, 65);
  if (d.word) p.centre(d.word, -30, 65);
  if (d.acm === 'bst') p.centre(d.ias, ...at(170, 145), FIG).centre(d.alt, ...at(299, 145), FIG);
  /* raw hits are bricks, and grow old */
  for (const h of d.hits) { const x = azX(h.x), y = rngY(h.r, d); for (const k of h.old > 1 ? [0] : [-.8, 0, .8]) p.line(x - 1.9, y + k, x + 1.9, y + k); }
  if (!d.at) return;
  const y = rngY(d.at.r, d), x = azX(d.at.x);
  p.line(BX[1] - 4.8, y - 3.4, BX[1], y, BX[1] - 4.8, y + 3.4); p.right(d.vc, 75.4, y, HAIR);
  p.centre(String(d.crs).padStart(3, '0') + '\u00b0', ...at(123, 90.5)); p.text(d.diff, ...at(99, 232), HAIR);
  if (d.dot) { const [u, v] = at(238.5, 233.5); p.ring(u, v, 28.6); for (const r of [.4, .9, 1.4]) p.ring(u + d.dot[0] * 28.6, v - d.dot[1] * 28.6, r); }
  const limits = (x, z) => { const y = z.map(r => Math.max(IN, rngY(r, d))); p.line(x, y[0], x, y[2]); for (const v of y) p.line(x - 5.6, v, x + 5.6, v); };
  if (d.zone) limits(x, d.zone);
  if (d.zone2) limits(azX(d.zone2[0]), d.zone2.slice(1));
  if (d.fly) { const v = rngY(d.fly, d); p.line(x - 5.6, v + 4.9, x, v - 4.9, x + 5.6, v + 4.9, x - 5.6, v + 4.9); }
  if (d.shoot) p.centre('SHOOT', ...at(229, 380), LARGE);
  if (d.foot) p.centre(d.foot[0], ...at(166, 420)).centre(d.foot[1], ...at(277, 420));
}
/* what the radar follows: a hat, because every one of them is hostile here. The L&S has a star in it, the DT2 a diamond, the rest their rank */
export function radarTracks(p, d) {
  for (const t of d.track) {
    const x = azX(t.x), y = rngY(t.r, d), a = t.crs * Math.PI / 180, r = 4.2;
    p.line(x - 4, y - 1.4, x, y - 5, x + 4, y - 1.4).line(x + Math.sin(a) * r, y - Math.cos(a) * r, x + Math.sin(a) * (r + 5.6), y - Math.cos(a) * (r + 5.6));
    if (t.ls) { const P = [...Array(6)].flatMap((_, i) => [x + Math.sin(i * .8 * Math.PI) * 2.6, y + .6 - Math.cos(i * .8 * Math.PI) * 2.6]); p.line(...P); }
    else if (t.dt2) p.line(x, y - 2, x + 2.3, y + .4, x, y + 2.8, x - 2.3, y + .4, x, y - 2); else p.centre(t.rank, x, y + 1.6, TINY);
    if (t.ls || t.dt2) p.right(t.mach, x - 5.4, y, TINY).text(t.alt, x + 5.4, y, TINY);
  }
}
/* the acquisition cursor, with the highest and the lowest the beam sees at its range, in thousands of feet */
export function radarTdc(p, d) {
  if (!d.tdc) return;
  const x = azX(d.tdc.x), y = rngY(d.tdc.r, d);
  p.line(x - 6, y - 5.4, x - 6, y + 5.4).line(x + 6, y - 5.4, x + 6, y + 5.4).centre(d.tdc.hi, x, y - 8.4, TINY).centre(d.tdc.lo, x, y + 8.8, TINY);
}

/* ---------------- EW ----------------
   Pages 604 to 616, measured the same way. The ring somebody stands in is how dangerous he is, never how far. */
const EW = [238.3, 233.5], RING = { 'non-lethal': 148, lethal: 111, critical: 65 };
export function ew(p, d) {
  const T = (s, x, y, f) => p.centre(s, ...at(x, y), f), [X, Y] = at(...EW), k = 1 / 2.15;
  T('ASPJ', 93, 22.5); T(d.ecm, 93, 35.5);
  if (d.rwr) { T('ALR-67', 165, 22.5); T('RCV', 165, 35.5); T('NORM', 87, 377); } else T('EW', 165, 22.5);
  d.box ? boxed(p, 'ALE-47', ...at(238.5, 22)) : T('ALE-47', 238.5, 22);
  T(d.ale, 238.5, 36.5);
  if (d.ale === 'OFF') p.line(...at(208, 14), ...at(269, 43)).line(...at(208, 43), ...at(269, 14));
  if (d.box) { T('ARM', 311, 22.5); T('C', 69, 54.5); T('F', 99, 54.5); p.right(d.chaff, ...at(81, 67.5)).right(d.flare, ...at(111, 67.5)); T('O2', 376, 54); T('O1', 405, 54); T('0', 384.5, 67); T('0', 414.5, 67); }
  p.down('HUD', ...at(450, 317)); if (d.hudOn) { const [u, v] = at(443.5, 296); p.box(u, v, 6, 19.6); }
  /* what the advisories need at the foot of the left display is left out of the outer ring */
  const cut = d.adv ? 158 : 180;
  p.ring(X, Y, 172 * k, -cut, cut).ring(X, Y, 96.5 * k).ring(X, Y, 30 * k);
  for (let a = 0; a < 360; a += 15) if (!d.adv || Math.abs(a - 180) !== 15) { const s = Math.sin(a * Math.PI / 180), q = Math.cos(a * Math.PI / 180), n = a % 180 === 90 ? 183 : 189; p.line(X + s * 180 * k, Y - q * 180 * k, X + s * n * k, Y - q * n * k); }
  for (const s of [-1, 1]) for (const y of [222, 245]) for (const w of [-.5, 0, .5]) { const v = at(0, y)[1] + w; p.line(X + s * 151.5 * k, v, X + s * 189.5 * k, v); }
  p.line(...at(221, 225), ...at(256, 225)).line(...at(238.3, 216), ...at(238.3, 222)).line(...at(238.3, 228), ...at(238.3, 250)).line(...at(234, 247), ...at(243, 247));
  /* an aircraft has a hat, somebody on the ground a house, and the arc under it says that he has locked you */
  for (const [s, rel, ring, air, lock] of d.heard) {
    const a = rel * Math.PI / 180, x = X + Math.sin(a) * RING[ring] * k, y = Y - Math.cos(a) * RING[ring] * k;
    p.centre(s, x, y);
    p.line(...(air ? [] : [x - 4.3, y + 4]), x - 4.3, y - 4, x, y - 8.2, x + 4.3, y - 4, ...(air ? [] : [x + 4.3, y + 4]));
    if (lock) p.ring(x, y + 3.1, 4.4, 97, 263);
  }
  bottom(p, d.box ? 'STEP' : '', d.box ? 'MODE' : '', d.menu);
}

/* ---------------- RDR ATTK, ground map ---------------- */
const APEX = [0, 84], REACH = 164, HALF = 33;
export function groundMap(p, d) {
  top(p, 'EXP1', 'EXP2', 'EXP3', 'PEN');
  boxed(p, 'FAN', 57, TOP, 1.4);
  p.text(d.mode, -99, -88).text('MAP', -101, -68);
  p.down('ECCM', LEFT + 1, PBY[1]).box(LEFT - 2.4, PBY[1] - 12.6, 6.8, 25.2).down('AIR', LEFT + 1, PBY[2] + 4);
  for (const f of [1, .75, .5, .25]) p.ring(APEX[0], APEX[1], REACH * f, -HALF, HALF);
  const s = Math.sin(HALF * Math.PI / 180), q = Math.cos(HALF * Math.PI / 180), n = REACH * .1;
  p.line(-s * n, APEX[1] - q * n, -s * REACH, APEX[1] - q * REACH).line(s * n, APEX[1] - q * n, s * REACH * 1, APEX[1] - q * REACH);
  p.line(0, APEX[1] - n, 0, APEX[1] - REACH);
  p.centre(d.hdg, 0, -84 - 5).text('20', 88, -84).text('0', 88, 79);
  p.text('\u2191', RIGHT - 4.6, PBY[0] + 2).text('\u2193', RIGHT - 4.6, PBY[1] - 2);
  p.down('FRZ', RIGHT - 3, PBY[2]).down('RSET', RIGHT - 3, PBY[3]).down('SIL', RIGHT - 3, PBY[4] - 6);
  p.centre('5', 0, 91.4).text(d.ias, -79, 84.6, HAIR).text(d.mach, -83, 90.8, HAIR).right(d.alt, 81, 85.4, HAIR);
  bottom(p, '', '120\u00b0', d.menu, 'CHAN', 'DATA');
}
/* the cursor, parked in the corner */
export function mapTdc(p) { p.line(-84, -78, -84, -68).line(-72, -78, -72, -68); }
/* The echo off the ground: streaks across the beam, thick on the high ground and
   none off the water or in the shadow behind a ridge. Always the same country. */
const LAND = (() => {
  let k = 18; const r = () => (k = k * 16807 % 2147483647) / 2147483647, out = [];
  for (let i = 0; i < 1500 && out.length < 460; i++) {
    const a = (r() * 2 - 1) * HALF, d = .12 + r() * .87;
    const x = Math.sin(a / 57.3) * d, y = Math.cos(a / 57.3) * d;
    const lake = Math.hypot((x - .16) / .17, (y - .42) / .13) < 1, shadow = Math.hypot((x + .3) / .16, (y - .3) / .2) < 1;
    const ridge = Math.sin(x * 9 + y * 5) + Math.sin(y * 13 - x * 4 + 1.7) * .8;
    if (lake || shadow || ridge + r() * 1.6 < .3) continue;
    out.push([a, d, .5 + r() * 2.4 / (d + .2), .7 + r() * 1.5, .16 + r() * r() * .7]);
  }
  return out;
})();
export function groundEcho(c, ox, oy, color, alpha) {
  c.save();
  c.globalCompositeOperation = 'screen';
  c.strokeStyle = color; c.lineCap = 'butt';
  for (const [a, d, len, w, b] of LAND) {
    c.globalAlpha = b * alpha; c.lineWidth = w;
    c.beginPath();
    c.arc(ox + APEX[0], oy + APEX[1], d * REACH, (Math.max(-HALF, a - len) - 90) / 57.3, (Math.min(HALF, a + len) - 90) / 57.3);
    c.stroke();
  }
  c.restore();
}

/* ---------------- cautions and advisories, at the foot of the left DDI ---------------- */
/* The strip they take up: whatever is under it is blanked. A line of the page is
   blanked whole, never through the middle of its letters. */
const LINES = {
  fcs: [...Array(11)].map((_, i) => [-14.6 + i * 8.07 - .6, -14.6 + (i + 1) * 8.07 - .6]),
  bit: [[28, 47], [64, 84]].concat([...Array(9)].map((_, i) => [-34.7 + i * 7.4, -27.3 + i * 7.4])),
  fcsmc: [[-31, 0]],
  chklst: [[25, 35], [42.4, 52.6]].concat([...Array(10)].map((_, i) => [-84.5 + i * 9.1, -75.4 + i * 9.1])),
  hsi: [[39.5, 46.2], [46.2, 53.4], [53.4, 61]],
  stores: [[35, 45.5]].concat([0, 1, 2, 3].map(i => [47.6 + i * 6.8, 54.4 + i * 6.8])),
};
export function cautionStrip(d) {
  const n = d.cautions.length;
  if (!n) return d.page === 'fcs' ? [-96.5, 71, 74.9, 9] : d.page === 'hsi' ? [-99, 79.5, 80, 8.5] : [-96.5, 78, 74.9, 11];
  let y = 79.6 - Math.ceil(n / 3) * 10.6;
  for (let k = 0; k < 3; k++) for (const [from, to] of LINES[d.page] || []) if (y > from && y < to) y = from;
  /* and as far left and down as the lines it runs into */
  const x = { bit: -105, hsi: -99 }[d.page] || -96.5, end = { fcs: 90.4, hsi: 88.4 }[d.page] || 84.2;
  return [x, y, (d.page === 'hsi' ? 99 : 87.5) - x, end - y];
}
export function cautions(p, d) {
  const n = d.cautions.length, first = n % 3;        // three to a row, the odd ones on top
  d.cautions.forEach((s, i) => {
    const r = i < first ? 0 : Math.floor((i - first) / 3) + (first ? 1 : 0), col = i < first ? i : (i - first) % 3;
    p.text(s, [-94, -34, 28][col], 73.4 - (Math.ceil(n / 3) - 1 - r) * 10.6, LARGE);
  });
  const y = n ? 81.4 : d.page === 'fcs' ? 75.4 : 82.4;      // clear of the AOA row on the FCS page
  if (d.adv) p.text('ADV-', -93, y).text(d.adv, -58.4, y);
  return p;
}

/* ---------------- HSI, on the AMPCD ---------------- */
const MAPX = [-66, -33.6, 0, 33.6, 66.6], MID = 4.5, ROSE = 76;   // the aircraft is a little below the middle
export function hsi(p, d) {
  const t = (s, x, y, f) => p.centre(s, x, y, f), H = { h: 5.3, w: 3.1, p: 4 };
  [d.pos, 'UPDT', d.scl ? 'SCL/' + d.scl : 'SCL/40', 'MK1', 'DATA'].forEach((s, i) => t(s, MAPX[i], -94.6, H));
  /* On the left DDI the cautions take the foot of the page: what they would cut
     through is left out whole. */
  const foot = d.cautions ? cautionStrip(d)[1] : 99;
  const side = (s, x, y) => { if (y + s.length * 2.85 < foot) p.down(s, x, y, 5.7, H); };
  ['TCN', 'ILS', 'MODE', 'VEC', 'ACL'].forEach((s, i) => side(s, -96.6, [-59, -30, 6.6, 38.6, 71][i]));
  if (d.dsg) p.down('TGT', 96.6, -60.6, 5.7, H).box(92.8, -71, 7.6, 20.8); else p.down('WYPT', 96.6, -60.6, 5.7, H);
  p.line(96.6, -20.6, 96.6, -33.4).line(94.8, -31, 96.6, -33.4, 98.4, -31).centre(d.wp, 96.6, -11.4, H)
   .line(96.6, -2, 96.6, 11).line(94.8, 8.6, 96.6, 11, 98.4, 8.6);
  if (!d.dsg) side('WPDSG', 95.6, 37); side('SEQ1', 95.6, 71);
  ['SENSORS', d.std ? 'STD HDG' : '', d.menu, d.align === 'CV CBL' ? 'MAN' : 'TIMEUFC', 'AUTO'].forEach((s, i) => s && t(s, MAPX[i], 95, H));
  if (d.std === 'boxed') p.box(MAPX[1] - 15.4, 91, 30.8, 8);
  if (foot === 99) p.text(d.clock + 'EI', -91, 76.6, { ...H, p: 4.2 }).text('HSEL', -94.4, 84.4, H).line(-94.4, 87.9, -79, 87.9).text('000\u00b0', -94.4, 91.4, H).text('CSEL', 79, 84.4, H);
  p.right(d.brg + '/' + d.rng.padStart(5), 89.6, -76.6, { h: 5.5, w: 3.3, p: 4.3 }).right(d.ete, 89.6, -70.2, { h: 5.3, w: 3.2, p: 4.2 });

  /* the compass: a mark every ten degrees, a number every thirty, the letters upright */
  for (let a = 0; a < 360; a += 10) {
    const b = (a - d.hdg) * Math.PI / 180, x = Math.sin(b) * ROSE, y = MID - Math.cos(b) * ROSE;
    if (a % 30) p.dot(x, y);
    else p.centre({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] || a / 10, x, y, { h: 5.6, w: 3.6, p: 4.4 });
  }
  p.line(0, MID - ROSE - 6.5, 0, MID - ROSE + 8.5);
  const by = (deg, r) => { const b = (deg - d.hdg) * Math.PI / 180; return [Math.sin(b) * r, MID - Math.cos(b) * r, deg - d.hdg]; };
  let q = by(0, ROSE + 6.8);                         // the heading you have selected: two boxes
  p.turn(...q).box(-3.6, -1.6, 3, 3.2).box(.6, -1.6, 3, 3.2).level();
  q = by(d.track, ROSE - 13);                        // where you are actually going
  p.turn(...q).line(0, -3.6, 1.9, 0, 0, 3.4, -1.9, 0, 0, -3.6).line(0, 3.4, 0, 6.4).level();
  if (d.wpt !== null) {                              // and the waypoint, head and tail
    q = by(d.wpt, ROSE - 9); p.turn(...q).line(-3.4, 2.8, 3.4, 2.8, 0, -3.4, -3.4, 2.8).ring(0, .8, .7).level();
    q = by(d.wpt + 180, ROSE - 9); p.turn(...q).box(-1.1, -4, 2.2, 8).level();
  }

  if (d.lar) zones(p, d.lar, d.scl, MID, ROSE);
  /* you, with true airspeed on the left wing and ground speed on the right */
  p.ring(0, MID, 1.9).line(-1.9, MID, -7.4, MID).line(1.9, MID, 7.4, MID).line(0, MID - 2, 0, MID + 10.6).line(-2, MID + 9, 2, MID + 9);
  p.right(d.tas + 'T', -9.2, MID, H).text(d.gs + 'G', 9.2, MID, H);

  if (d.align) {
    const T = { h: 5.3, w: 3.1, p: 4.05 }, y = MID + 29.5;
    if (d.align === 'GRND') {
      const L = { h: 6.4, w: 3.9, p: 4.8 };
      p.text('N 42\u00b010.91\'', -34, MID - 41, L).text('E 42\u00b027.85\'', -34, MID - 32.6, L);
    }
    p.centre(d.align, 0, y, T).line(-16, y + 4.4, 18, y + 4.4)
     .text('QUAL:' + d.qual, -22, y + 8.6, T).text('TIME:' + d.time, -22, y + 15.8, T);
    if (d.ok) p.text('OK', 25, y + 8.6, T);
    if (d.align === 'CV CBL') p.text('NO WYPTS', -22, y + 23, T);
  }
}
