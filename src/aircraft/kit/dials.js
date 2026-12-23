/* ============================================================
   JET KIT · DIALS
   The instruments of the drawn jets, face and all: these cockpits are
   drawings, so there is no photo to cut a needle from. Each function
   turns a few figures into a record for core/instruments.js.

   Scales are lists of [value, angle], angle in degrees clockwise from
   the top. `on` says whether the instrument has power; without it the
   needle rests and a display is dark.
   ============================================================ */
const RAD = Math.PI / 180, WHITE = '#e9ebe6', DIM = '#a9aea8', FACE = '#0d0f10';
const font = (px, w = 600) => `${w} ${px}px "Barlow Condensed","Roboto Condensed","Arial Narrow",sans-serif`;
const r1 = v => Math.round(v * 10) / 10;
const num = (v, dp = 0) => (dp ? v.toFixed(dp) : Math.round(v).toLocaleString('en-US')).replace('-0', '0');

/* where a value is on a scale, held at its ends */
export function angleOf(scale, v) {
  if (v <= scale[0][0]) return scale[0][1];
  for (let i = 1; i < scale.length; i++) {
    const [a, x] = scale[i - 1], [b, y] = scale[i];
    if (v <= b) return x + (y - x) * (v - a) / (b - a);
  }
  return scale[scale.length - 1][1];
}

const base = g => ({ kind: 'inst', id: g.id, view: g.view, name: g.name, x: g.x - g.r, y: g.y - g.r, w: g.r * 2, h: g.r * 2 });
function plate(c, g) {
  c.fillStyle = FACE;
  c.beginPath(); c.arc(g.x, g.y, g.r, 0, 7); c.fill();
}
function glass(c, g) {
  const s = c.createLinearGradient(g.x - g.r, g.y - g.r, g.x + g.r * .4, g.y + g.r * .6);
  s.addColorStop(0, 'rgba(255,255,255,.10)'); s.addColorStop(.45, 'rgba(255,255,255,.02)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = s;
  c.beginPath(); c.arc(g.x, g.y, g.r, 0, 7); c.fill();
}
const at = (g, deg, r) => [g.x + Math.sin(deg * RAD) * r, g.y - Math.cos(deg * RAD) * r];
function tick(c, g, deg, from, to, w, colour) {
  c.strokeStyle = colour || WHITE; c.lineWidth = w;
  c.beginPath(); c.moveTo(...at(g, deg, from)); c.lineTo(...at(g, deg, to)); c.stroke();
}
function hand(c, g, deg, len, w, colour = WHITE, tail = .22) {
  c.save();
  c.translate(g.x, g.y); c.rotate(deg * RAD);
  c.fillStyle = 'rgba(0,0,0,.45)';
  c.beginPath(); c.moveTo(-w + 1.5, g.r * tail + 2); c.lineTo(1.5, -len + 2); c.lineTo(w + 1.5, g.r * tail + 2); c.fill();
  c.fillStyle = colour;
  c.beginPath(); c.moveTo(-w, g.r * tail); c.lineTo(-w * .55, -len * .82); c.lineTo(0, -len); c.lineTo(w * .55, -len * .82); c.lineTo(w, g.r * tail); c.fill();
  c.restore();
}
const hub = (c, g, r = .11) => { c.fillStyle = '#23272a'; c.beginPath(); c.arc(g.x, g.y, g.r * r, 0, 7); c.fill(); };
const text = (c, s, x, y, px, colour = WHITE, align = 'center') => {
  c.fillStyle = colour; c.font = font(px); c.textAlign = align; c.textBaseline = 'middle'; c.fillText(String(s), x, y);
};

/* ---------------- a round gauge ----------------
   { id, view, x, y, r, name, scale, value: S => n  or  hands:[{ value, colour, len }],
     marks:[numbers printed], minor: how many small ticks between, unit, dp, by: what a mark is
     divided by when printed, title: the word on the dial, zones:[[from, to, colour]], on } */
export function dial(g) {
  const hands = g.hands || [{ value: g.value }], marks = g.marks || g.scale.map(p => p[0]);
  const live = S => !g.on || !!g.on(S), rest = g.scale[0][0];
  return { ...base(g),
    data: S => Object.fromEntries(hands.map((h, i) => ['a' + i, r1(angleOf(g.scale, live(S) ? h.value(S) : rest))])),
    smooth: Object.fromEntries(hands.map((h, i) => ['a' + i, 5])),
    draw(c, d) {
      plate(c, g);
      for (const [from, to, colour] of g.zones || []) {
        c.strokeStyle = colour; c.lineWidth = g.r * .07;
        c.beginPath(); c.arc(g.x, g.y, g.r * .89, (angleOf(g.scale, from) - 90) * RAD, (angleOf(g.scale, to) - 90) * RAD); c.stroke();
      }
      const n = g.minor ?? 1, px = g.size || Math.max(9, g.r * .24);
      marks.forEach((m, i) => {
        const a = angleOf(g.scale, m);
        tick(c, g, a, g.r * .78, g.r * .93, Math.max(1.4, g.r * .035));
        if (i + 1 < marks.length) for (let k = 1; k <= n; k++) tick(c, g, angleOf(g.scale, m + (marks[i + 1] - m) * k / (n + 1)), g.r * .85, g.r * .93, 1, DIM);
        const [x, y] = at(g, a, g.r * .60);
        text(c, g.by ? num(m / g.by, m / g.by % 1 ? 1 : 0) : num(m, m % 1 ? 1 : 0).replace(',', ''), x, y, px);
      });
      if (g.title) String(g.title).split('|').forEach((t, i, all) => text(c, t, g.x, g.y + g.r * (.33 + (i - (all.length - 1) / 2) * .2), Math.max(8, g.r * .17), DIM));
      hands.forEach((h, i) => hand(c, g, d['a' + i], g.r * (h.len || .8), g.r * .06, h.colour));
      hub(c, g); glass(c, g);
    },
    read: S => !live(S) ? 'no power' : hands.map(h => (h.name ? h.name + ' ' : '') + num(h.value(S), g.dp)).join(' / ') + (g.unit ? ' ' + g.unit : ''),
  };
}

/* An altimeter: a long hand for hundreds, a short one for thousands and a counter. `metric` in metres. */
export function altimeter(g) {
  const v = S => S.air.alt * (g.metric ? .3048 : 1);
  return { ...base(g),
    data: S => ({ alt: Math.round(v(S)) }), smooth: { alt: 6 },
    draw(c, d) {
      plate(c, g);
      for (let i = 0; i < 50; i++) tick(c, g, i * 7.2, g.r * (i % 5 ? .85 : .78), g.r * .93, i % 5 ? 1 : 2, i % 5 ? DIM : WHITE);
      for (let i = 0; i < 10; i++) { const [x, y] = at(g, i * 36, g.r * .62); text(c, i, x, y, g.r * .26); }
      c.fillStyle = '#050606'; c.fillRect(g.x - g.r * .42, g.y + g.r * .2, g.r * .84, g.r * .27);
      text(c, num(Math.max(0, d.alt)), g.x, g.y + g.r * .345, g.r * .25);
      text(c, g.metric ? 'METRES' : 'ALT', g.x, g.y - g.r * .3, g.r * .15, DIM);
      hand(c, g, d.alt / 10000 * 360, g.r * .5, g.r * .1);
      hand(c, g, d.alt % 1000 / 1000 * 360, g.r * .82, g.r * .055);
      hub(c, g); glass(c, g);
    },
    read: S => num(v(S)) + (g.metric ? ' m' : ' ft'),
  };
}

/* The climb needle. `metric` in metres a second. */
export function climb(g) {
  const top = g.top || (g.metric ? 30 : 6000), k = g.metric ? .00508 : 1;
  const where = v => -90 + Math.sign(v) * Math.sqrt(Math.min(1, Math.abs(v) / top)) * 165;
  const marks = g.marks || (g.metric ? [5, 10, 20, 30] : [500, 1000, 2000, 4000, 6000]);
  return { ...base(g),
    data: S => ({ a: r1(where(S.air.vs * k)) }), smooth: { a: 5 },
    draw(c, d) {
      plate(c, g);
      for (const m of [0, ...marks, ...marks.map(v => -v)]) {
        tick(c, g, where(m), g.r * .78, g.r * .93, 2);
        const [x, y] = at(g, where(m), g.r * .6);
        if (m > -top) text(c, num(Math.abs(m) / (g.metric ? 1 : 1000), !g.metric && m % 1000 ? 1 : 0), x, y, g.r * .22);
      }
      text(c, 'UP', g.x - g.r * .1, g.y - g.r * .3, g.r * .15, DIM); text(c, 'DOWN', g.x - g.r * .1, g.y + g.r * .32, g.r * .15, DIM);
      hand(c, g, d.a, g.r * .82, g.r * .055); hub(c, g); glass(c, g);
    },
    read: S => g.metric ? num(S.air.vs * k, 1) + ' m/s' : num(Math.round(S.air.vs / 50) * 50) + ' ft/min',
  };
}

/* The artificial horizon: the world tilts, the little jet stays. `red`: Soviet, where the jet tilts instead. */
export function horizon(g) {
  const live = S => !g.on || !!g.on(S);
  const lean = (v, a, b) => Math.abs(v) < .5 ? '' : `${Math.round(Math.abs(v))}\u00b0 ${v > 0 ? a : b}`;
  return { ...base(g),
    data: S => live(S) ? { bank: r1(S.air.bank), pitch: r1(S.air.pitch), off: 0 } : { bank: 24, pitch: -9, off: 1 },
    smooth: { bank: 6, pitch: 6 },
    draw(c, d) {
      const r = g.r * .86, k = r / 32;
      plate(c, g);
      c.save();
      c.beginPath(); c.arc(g.x, g.y, r, 0, 7); c.clip();
      c.translate(g.x, g.y);
      if (!g.red) c.rotate(-d.bank * RAD);
      const y = d.pitch * k;
      c.fillStyle = g.sky || '#4d86b0'; c.fillRect(-r * 2, -r * 5, r * 4, r * 5 + y);
      c.fillStyle = g.earth || '#5b4632'; c.fillRect(-r * 2, y, r * 4, r * 5);
      c.strokeStyle = WHITE; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-r * 2, y); c.lineTo(r * 2, y); c.stroke();
      c.lineWidth = 1.2;
      for (const p of [-30, -20, -10, 10, 20, 30]) {
        const w = p % 20 ? r * .2 : r * .34;
        c.beginPath(); c.moveTo(-w, y - p * k); c.lineTo(w, y - p * k); c.stroke();
        text(c, Math.abs(p), w + r * .13, y - p * k, r * .15);
      }
      c.restore();
      for (const a of [-60, -30, -20, -10, 0, 10, 20, 30, 60]) tick(c, g, a, g.r * .87, g.r * .97, a % 30 ? 1.2 : 2);
      c.save(); c.translate(g.x, g.y); c.rotate((g.red ? d.bank : 0) * RAD);
      c.strokeStyle = '#f2b43a'; c.lineWidth = Math.max(2, g.r * .05);
      c.beginPath(); c.moveTo(-r * .6, 0); c.lineTo(-r * .22, 0); c.lineTo(-r * .1, r * .13); c.moveTo(r * .6, 0); c.lineTo(r * .22, 0); c.lineTo(r * .1, r * .13); c.stroke();
      c.fillStyle = '#f2b43a'; c.beginPath(); c.arc(0, 0, g.r * .035, 0, 7); c.fill();
      c.restore();
      if (d.off) { c.fillStyle = '#c23322'; c.fillRect(g.x - g.r * .75, g.y - g.r * .12, g.r * .4, g.r * .24); text(c, 'OFF', g.x - g.r * .55, g.y, g.r * .2); }
      glass(c, g);
    },
    read: S => !live(S) ? 'OFF flag' : [lean(S.air.bank, 'right bank', 'left bank'), lean(S.air.pitch, 'nose up', 'nose down')].filter(Boolean).join(', ') || 'level',
  };
}

/* A compass card that turns under a fixed line. */
export function compass(g) {
  const live = S => !g.on || !!g.on(S);
  return { ...base(g),
    data: S => ({ hdg: live(S) ? r1(S.air.hdg) : 0, off: live(S) ? 0 : 1, brg: S.air.brg === null || !live(S) ? null : Math.round(S.air.brg) }),
    smooth: { hdg: 6 },
    draw(c, d) {
      plate(c, g);
      for (let a = 0; a < 360; a += 10) {
        const t = a - d.hdg;
        tick(c, g, t, g.r * (a % 30 ? .82 : .76), g.r * .92, a % 30 ? 1 : 2, a % 30 ? DIM : WHITE);
        if (a % 30) continue;
        const [x, y] = at(g, t, g.r * .6);
        c.save(); c.translate(x, y); c.rotate(t * RAD);
        text(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] || a / 10, 0, 0, g.r * .23);
        c.restore();
      }
      if (d.brg !== null) hand(c, g, d.brg - d.hdg, g.r * .55, g.r * .04, '#f2b43a', .5);
      c.fillStyle = '#f2b43a';
      c.beginPath(); c.moveTo(...at(g, 0, g.r * .8)); c.lineTo(...at(g, -6, g.r * .98)); c.lineTo(...at(g, 6, g.r * .98)); c.fill();
      c.strokeStyle = WHITE; c.lineWidth = 2;
      c.beginPath(); c.moveTo(g.x, g.y - g.r * .2); c.lineTo(g.x, g.y + g.r * .16); c.moveTo(g.x - g.r * .15, g.y); c.lineTo(g.x + g.r * .15, g.y); c.moveTo(g.x - g.r * .07, g.y + g.r * .14); c.lineTo(g.x + g.r * .07, g.y + g.r * .14); c.stroke();
      if (d.off) { c.fillStyle = '#c23322'; c.fillRect(g.x + g.r * .2, g.y - g.r * .5, g.r * .4, g.r * .22); text(c, 'OFF', g.x + g.r * .4, g.y - g.r * .39, g.r * .18); }
      glass(c, g);
    },
    read: S => live(S) ? String(Math.round((S.air.hdg % 360 + 360) % 360) || 360).padStart(3, '0') + '\u00b0' : 'OFF flag',
  };
}

/* Figures in a window. { x, y, w, h, value: S => text, colour, on } from its top left corner */
export function digits(g) {
  const live = S => !g.on || !!g.on(S);
  return { kind: 'inst', id: g.id, view: g.view, name: g.name, x: g.x, y: g.y, w: g.w, h: g.h,
    data: S => ({ s: live(S) ? String(g.value(S)) : '' }),
    draw(c, d) {
      c.fillStyle = '#070808'; c.fillRect(g.x, g.y, g.w, g.h);
      if (d.s) text(c, d.s, g.x + g.w / 2, g.y + g.h / 2 + 1, Math.min(g.h * .8, g.w / Math.max(1, d.s.length) * 2), g.colour || '#8be08a');
    },
    read: S => live(S) ? String(g.value(S)) + (g.unit ? ' ' + g.unit : '') : 'dark',
  };
}

/* A panel of captions, each lit by its lamp. { x, y, w, h, cols, items:[['id','CAPTION','red']], on }
   It reads S.caution, or is given `lit: (S, id) => bool`. */
export function captions(g) {
  const lit = g.lit || ((S, id) => !!S.caution[id]);
  const cols = g.cols || 2, rows = Math.ceil(g.items.length / cols), cw = g.w / cols, ch = g.h / rows;
  const INK = { red: '#ff5b45', amber: '#ffb62e', green: '#6fe08a', white: '#f1f3ee', blue: '#7fc3ff' };
  return { kind: 'inst', id: g.id, view: g.view, name: g.name, x: g.x, y: g.y, w: g.w, h: g.h,
    data: S => ({ on: g.items.map(([id]) => lit(S, id) ? 1 : 0).join('') }),
    draw(c, d) {
      c.fillStyle = '#0a0b0b'; c.fillRect(g.x, g.y, g.w, g.h);
      g.items.forEach(([, name, colour = 'amber'], i) => {
        const x = g.x + i % cols * cw, y = g.y + Math.floor(i / cols) * ch, on = d.on[i] === '1', ink = INK[colour];
        c.fillStyle = on ? '#2a1c08' : '#15181a'; c.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
        const lines = name.split('|'), px = Math.min(ch / lines.length * .72, cw * 1.95 / Math.max(...lines.map(l => l.length)), 19);
        if (on) { c.shadowColor = ink; c.shadowBlur = 8; }
        lines.forEach((l, k) => text(c, l, x + cw / 2, y + ch * (k + .5) / lines.length + 1, px, on ? ink : '#4c5355'));
        c.shadowBlur = 0;
      });
    },
    read: S => { const on = g.items.filter(([id]) => lit(S, id)).map(i => i[1].replace('|', ' ')); return on.length ? on.join(', ') : 'all out'; },
  };
}

/* ---------------- displays ----------------
   { x, y, w, h, on: S => bool, page: S => name, pages:{ name: { title, rows: S => [[label, value]…],
     picture: 'radar' | 'hsi' | 'stores' | 'map' | 'horizon', keys:[[where 0..1 across, 't'|'b', word]] } },
     colour, round: a round tube }
   Rows are read out as the display's words. */
export function screen(g) {
  const ink = g.colour || '#7dea8a', live = S => !g.on || !!g.on(S);
  const pageOf = S => g.pages[g.page ? g.page(S) : Object.keys(g.pages)[0]] || Object.values(g.pages)[0];
  const rowsOf = S => { const p = pageOf(S); return (p.rows ? p.rows(S) : []).filter(Boolean).map(r => r.map(String)); };
  return { kind: 'inst', id: g.id, view: g.view, name: g.name, x: g.x, y: g.y, w: g.w, h: g.h,
    data: S => !live(S) ? { on: 0 } : { on: 1, p: g.page ? g.page(S) : Object.keys(g.pages)[0], rows: rowsOf(S).map(r => r.join('\u0001')).join('\u0002'),
      sweep: pageOf(S).picture === 'radar' ? Math.round(S.t * 8) % 32 : 0, hdg: Math.round(S.air.hdg), bank: Math.round(S.air.bank), pitch: Math.round(S.air.pitch * 2) / 2,
      tgt: S.bogey ? r1(S.bogey.rng) + (S.bogey.lock ? 'L' : '') : '' },
    draw(c, d) {
      c.save();
      c.beginPath();
      if (g.round) c.ellipse(g.x + g.w / 2, g.y + g.h / 2, g.w / 2, g.h / 2, 0, 0, 7); else c.rect(g.x, g.y, g.w, g.h);
      c.clip();
      c.fillStyle = d.on ? g.back || '#06120a' : '#08090a'; c.fillRect(g.x, g.y, g.w, g.h);
      if (d.on) {
        const p = g.pages[d.p] || Object.values(g.pages)[0], cx = g.x + g.w / 2, cy = g.y + g.h / 2, m = Math.min(g.w, g.h);
        c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 1.4;
        if (p.picture) PICTURES[p.picture](c, { cx, cy, m, w: g.w, h: g.h, ink, d });
        const rows = d.rows ? d.rows.split('\u0002').map(r => r.split('\u0001')) : [];
        const wide = Math.max(8, ...rows.map(r => r.join('  ').length));
        const px = p.picture ? Math.min(g.size || 17, m * .075) : Math.min(g.size || 19, g.h / (rows.length + 1.9) * .78, g.w * .84 / wide * 2.1);
        const top = p.picture ? g.y + g.h - m * .07 - rows.length * px * 1.15 : g.y + px * 2.5;
        rows.forEach((r, i) => {
          const y = top + i * px * (p.picture ? 1.15 : 1.35);
          text(c, r[0], g.x + g.w * .1, y, px, ink, 'left');
          if (r[1] !== undefined) text(c, r[1], g.x + g.w * .9, y, px, ink, 'right');
        });
        if (p.title) text(c, p.title, cx, g.y + px * .95, px * 1.05, ink);
        for (const [k, side, word] of p.keys || []) text(c, word, g.x + g.w * k, side === 't' ? g.y + px * .7 : g.y + g.h - px * .6, px * .85, ink);
      }
      c.restore();
    },
    read: S => !live(S) ? 'dark' : [pageOf(S).title, ...rowsOf(S).map(r => r.join(' '))].filter(Boolean).join(', ') || 'on',
  };
}
const PICTURES = {
  radar(c, { cx, cy, m, ink, d }) {
    const r = m * .36;
    c.strokeRect(cx - r, cy - r, r * 2, r * 2);
    c.globalAlpha = .4;
    for (const k of [-.5, 0, .5]) { c.beginPath(); c.moveTo(cx + k * r, cy - r); c.lineTo(cx + k * r, cy + r); c.moveTo(cx - r, cy + k * r); c.lineTo(cx + r, cy + k * r); c.stroke(); }
    c.globalAlpha = .7;
    const s = (d.sweep < 16 ? d.sweep : 32 - d.sweep) / 16 * 2 - 1;
    c.beginPath(); c.moveTo(cx + s * r, cy - r); c.lineTo(cx + s * r, cy + r); c.stroke();
    c.globalAlpha = 1;
    if (d.tgt) {
      const y = cy + r - Math.min(1, parseFloat(d.tgt) / 40) * r * 2, x = cx + r * .12;
      c.fillStyle = ink; c.fillRect(x - 5, y - 3, 10, 6);
      if (/L/.test(d.tgt)) { c.beginPath(); c.arc(x, y, 12, 0, 7); c.stroke(); }
    }
  },
  hsi(c, { cx, cy, m, ink, d }) {
    const g = { x: cx, y: cy, r: m * .4 };
    for (let a = 0; a < 360; a += 10) {
      tick(c, g, a - d.hdg, g.r * (a % 30 ? .9 : .84), g.r * .97, 1.4, ink);
      if (a % 30) continue;
      const [x, y] = at(g, a - d.hdg, g.r * .7);
      text(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] || a / 10, x, y, m * .06, ink);
    }
    c.beginPath(); c.moveTo(cx, cy - g.r * .16); c.lineTo(cx, cy + g.r * .14); c.moveTo(cx - g.r * .12, cy); c.lineTo(cx + g.r * .12, cy); c.stroke();
  },
  map(c, o) { c.globalAlpha = .35; for (const k of [.18, .3, .42]) { c.beginPath(); c.arc(o.cx, o.cy, o.m * k, 0, 7); c.stroke(); } c.globalAlpha = 1; PICTURES.hsi(c, o); },
  stores(c, { cx, cy, m }) {
    c.beginPath(); c.moveTo(cx, cy - m * .3); c.lineTo(cx + m * .05, cy - m * .1); c.lineTo(cx + m * .34, cy + m * .08); c.lineTo(cx + m * .06, cy + m * .08); c.lineTo(cx + m * .12, cy + m * .2);
    c.lineTo(cx - m * .12, cy + m * .2); c.lineTo(cx - m * .06, cy + m * .08); c.lineTo(cx - m * .34, cy + m * .08); c.lineTo(cx - m * .05, cy - m * .1); c.closePath(); c.stroke();
  },
  horizon(c, { cx, cy, m, d }) {
    c.save(); c.translate(cx, cy); c.rotate(-d.bank * RAD);
    const y = d.pitch * m / 60;
    c.beginPath(); c.moveTo(-m * .4, y); c.lineTo(-m * .08, y); c.moveTo(m * .08, y); c.lineTo(m * .4, y); c.stroke();
    for (const p of [-20, -10, 10, 20]) { const q = y - p * m / 60; c.beginPath(); c.moveTo(-m * .16, q); c.lineTo(-m * .06, q); c.moveTo(m * .06, q); c.lineTo(m * .16, q); c.stroke(); }
    c.restore();
    c.beginPath(); c.arc(cx, cy, m * .02, 0, 7); c.moveTo(cx - m * .06, cy); c.lineTo(cx - m * .02, cy); c.moveTo(cx + m * .02, cy); c.lineTo(cx + m * .06, cy); c.stroke();
  },
};

/* The glass of a head-up display: speed, height, heading and the ladder, floating on what is behind. */
export function hud(g) {
  const ink = g.colour || '#6bff8f', live = S => !g.on || !!g.on(S), k = g.metric ? 1.852 : 1, m = g.metric ? .3048 : 1;
  return { kind: 'inst', id: g.id, view: g.view, name: g.name, x: g.x, y: g.y, w: g.w, h: g.h,
    data: S => live(S) ? { on: 1, ias: Math.round(S.air.ias * k), alt: Math.round(S.air.alt * m / 10) * 10, hdg: Math.round((S.air.hdg % 360 + 360) % 360), bank: r1(S.air.bank), pitch: r1(S.air.pitch), aoa: r1(S.air.aoa), note: g.note ? String(g.note(S) || '') : '' } : { on: 0 },
    draw(c, d) {
      if (!d.on) return;
      const cx = g.x + g.w / 2, cy = g.y + g.h * .5, u = Math.min(g.w, g.h);
      c.save(); c.beginPath(); c.rect(g.x, g.y, g.w, g.h); c.clip();
      c.strokeStyle = ink; c.lineWidth = 1.6;
      PICTURES.horizon(c, { cx, cy, m: u * .95, d });
      const px = u * .075;
      text(c, d.ias, g.x + g.w * .14, cy, px, ink); text(c, d.alt.toLocaleString('en-US'), g.x + g.w * .86, cy, px, ink);
      text(c, String(d.hdg).padStart(3, '0'), cx, g.y + px, px, ink);
      text(c, '\u03b1 ' + d.aoa.toFixed(1), g.x + g.w * .14, cy + px * 1.6, px * .8, ink);
      if (d.note) text(c, d.note, cx, g.y + g.h - px, px, ink);
      c.restore();
    },
    read: S => live(S) ? `${Math.round(S.air.ias * k)} ${g.metric ? 'km/h' : 'kt'}, ${num(Math.round(S.air.alt * m / 10) * 10)} ${g.metric ? 'm' : 'ft'}` + (g.note && g.note(S) ? ', ' + g.note(S) : '') : 'dark',
  };
}
