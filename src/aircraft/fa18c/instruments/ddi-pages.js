/* ============================================================
   F/A-18C HORNET · DISPLAY PAGES
   What each page of the DDIs and the AMPCD looks like. Laid out from
   the DCS displays: x and y are photo pixels from the middle of the
   glass, legends sit on the pushbuttons (PB) round it.
   Each page is (p, d): the pen, and the plain values from ddi.js.
   ============================================================ */
import { SMALL, WIDE, LARGE, FIG, TITLE } from './ddi-pen.js';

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
  const b = Math.max(-47, Math.min(47, d.bank));     // the pointer rides the scale
  p.turn(0, -45, b).line(-2, 113.6, 2, 113.6, 0, 117, -2, 113.6).level();
  bottom(p, '', '', d.menu);
}

/* ---------------- STORES ---------------- */
export function stores(p, d) {
  const X = -36, tip = 30, on = f => X + tip * (f - 9.3) / 65.7;
  for (const s of [-1, 1]) {
    p.line(s * 7.6, X - 9, s * 9.3, X - 9, s * 9.3, X, s * 75, X + tip);
    const star = (x, y) => p.ring(x, y, 1.7).line(x - 3, y - 3, x - 1.2, y - 1.2).line(x + 3, y - 3, x + 1.2, y - 1.2)
      .line(x - 3, y + 3, x - 1.2, y + 1.2).line(x + 3, y + 3, x + 1.2, y + 1.2);
    star(s * 15.4, X - 9.4);
    s < 0 ? p.right('7M', -21.6, X - 9.4) : p.text('7M', 21.6, X - 9.4);
    star(s * 75, X + tip); p.centre('9M', s * 75, X + tip - 9.6);
    let x = s * 53.5, y = on(53.5);
    p.line(x, y, x, y + 2.8); star(x - 3.6, y + 7); star(x + 3.6, y + 7); p.centre('AC', x, y + 14.4);
    if (d.aa && s > 0) p.centre('SEL', x + 3, y + 21.4);
    x = s * 32; y = on(32);
    p.line(x, y, x, y + 2.8).line(x, y + 4, x + 2.8, y + 7.4, x, y + 10.8, x - 2.8, y + 7.4, x, y + 4);
    p.centre('2', x, y + 14.8);
    d.ag && s < 0 ? boxed(p, '82B', x, y + 23) : p.centre('82B', x, y + 21.4);
  }
  p.centre('578', 0, -63).centre('FUEL', 0, -30);
  p.centre(d.arm ? 'ARM' : 'SAFE', 0, 8, FIG);
  if (d.aa) {
    p.centre('SIZE', PBX[0], TOP).centre('MED', PBX[0], TOP + 10).centre('RCS', PBX[1], TOP).centre('MED', PBX[1], TOP + 10);
    p.down('AUTO', LEFT, PBY[0] + 3).down('MAN', LEFT, PBY[1] - 1).box(LEFT - 3.2, PBY[1] - 10.4, 6.4, 19);
    p.down('S MODE', LEFT + 8, (PBY[0] + PBY[1]) / 2 + 2);
    bottom(p, '', '', d.menu);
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

/* ---------------- RDR ATTK, air to air ---------------- */
const BX = [-83.4, 82], BY = [-86, 80], IN = -75;     // the tactical area, and the line under its top strip
export function radar(p, d) {
  top(p, '4B 4', 'SIL', 'ERASE');
  p.text(d.mode, -98.6, -92).text('C11', -98.6, -85.8);
  p.box(BX[0], BY[0], BX[1] - BX[0], BY[1] - BY[0]).line(BX[0], IN, BX[1], IN);
  for (const x of [-71, -35.5, 35.5, 71]) p.line(x, IN, x, IN + 11);
  for (const x of [-71, -35.5, 0, 35.5, 71]) p.line(x, BY[1], x, BY[1] - 9.4);
  for (const q of [.25, .5, .75]) {
    const y = BY[0] + (BY[1] - BY[0]) * q;
    p.line(BX[0] - 4.6, y, BX[0] + 11, y).line(BX[1], y, BX[1] - 11, y);
  }
  for (const y of [-30.4, -16.7, 11, 24.8]) p.line(BX[0] - 2.6, y, BX[0], y);
  p.line(BX[0] + 5, -6.2, BX[0] + .6, -3, BX[0] + 5, .2);          // where the antenna is looking
  p.centre(d.hdg, 0, -90).right(d.aa ? 'AC 4' : '', 80, -90);
  p.line(89, -96.4, 91.6, -93.6, 89, -90.8, 86.4, -93.6, 89, -96.4).dot(89, -93.6);
  p.text('40', 85, -84).text('0', 85, 79);
  p.text('RWS', -100.6, -71).text('\u2191', RIGHT - 4.6, PBY[0] + 2).text('\u2193', RIGHT - 4.6, PBY[1] - 2);
  p.down('SET', RIGHT - 3, PBY[2]).down('RSET', RIGHT - 3, PBY[3]).down('NCTR', RIGHT - 3, PBY[4] - 6)
   .box(RIGHT - 6.2, PBY[4] - 18.4, 6.4, 24.8);
  p.down('RDR', -100, PBY[3]).down('PRI', -92.6, PBY[3]).text('HI', -96, 58).text('INTL', -100.6, 64).text('7', -89, 79);
  p.text(d.ias, -79, 84.6, HAIR).text(d.mach, -83, 90.8, HAIR).right(d.alt, 81, 85.4, HAIR);
  bottom(p, 'MODE', '140\u00b0', d.menu, 'CHAN', 'DATA');
  if (d.look) {
    p.text('BRA ' + d.bra, -72, 70);
    p.line(d.sweep, BY[0], d.sweep, BY[1]);
  }
}
/* raw hits are bricks; the acquisition cursor is the yellow part of the page */
export function radarHits(p) { for (const [x, y] of [[-22, -50], [38, -34]]) for (const k of [-1, 0, 1]) p.line(x - 1.8, y + k, x + 1.8, y + k); }
export function radarTdc(p, d) {
  p.line(-6, -14, -6, -2).line(6, -14, 6, -2).centre('29', 0, -18.6).centre(d.floor, 0, 3.4);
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
  [d.pos, 'UPDT', 'SCL/40', 'MK1', 'DATA'].forEach((s, i) => t(s, MAPX[i], -94.6, H));
  /* On the left DDI the cautions take the foot of the page: what they would cut
     through is left out whole. */
  const foot = d.cautions ? cautionStrip(d)[1] : 99;
  const side = (s, x, y) => { if (y + s.length * 2.85 < foot) p.down(s, x, y, 5.7, H); };
  ['TCN', 'ILS', 'MODE', 'VEC', 'ACL'].forEach((s, i) => side(s, -96.6, [-59, -30, 6.6, 38.6, 71][i]));
  p.down('WYPT', 96.6, -60.6, 5.7, H).line(96.6, -20.6, 96.6, -33.4).line(94.8, -31, 96.6, -33.4, 98.4, -31).centre(d.wp, 96.6, -11.4, H)
   .line(96.6, -2, 96.6, 11).line(94.8, 8.6, 96.6, 11, 98.4, 8.6);
  side('WPDSG', 95.6, 37); side('SEQ1', 95.6, 71);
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
