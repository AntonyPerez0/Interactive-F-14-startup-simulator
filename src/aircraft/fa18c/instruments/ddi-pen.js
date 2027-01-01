/* ============================================================
   F/A-18C HORNET · DISPLAY LETTERING
   The strokes a DDI writes with. Its characters are not a font: they
   are drawn with a beam on a 4 by 6 grid, corners cut off, which is
   why an A has a flat top and a 1 stands on a foot.
   ============================================================ */

/* 4 wide, 6 high, origin top left; x,y pairs run together. */
const F = {
  A:['060110304146','0343'], B:['00304142334445360600','0333'], C:['4130100105163645'],
  D:['00304145360600'], E:['40000646','0333'], F:['400006','0333'], G:['41301001051636454323'],
  H:['0006','4046','0343'], I:['1030','2026','1636'], J:['4045361605'], K:['0006','400346'], L:['000646'],
  M:['0600234046'], N:['06004640'], O:['103041453616050110'], P:['06003041423303'], Q:['103041453616050110','2446'],
  R:['06003041423303','2346'], S:['413010010213334445361605'], T:['0040','2026'], U:['000516364540'], V:['002640'],
  W:['0006234640'], X:['0046','4006'], Y:['002340','2326'], Z:['00400646'],
  0:['103041453616050110'], 1:['012026','0646'], 2:['01103041420646'], 3:['0110304142334445361605','1333'],
  4:['36300444'], 5:['400002324345361605'], 6:['4130100105163645443303'], 7:['004016'],
  8:['103041423313020110','1304051636454433'], 9:['4313020110304145361605'],
  '-':['0343'], '/':['0640'], ',':['2516'], "'":['3021'], '"':['1011', '3031'],
  '<':['410345'], '>':['014305'], '|':['2026'],
};
/* and what does not sit on the grid */
const DEG = [1.2, 0, 2.2, 0, 3, .7, 3, 1.6, 2.2, 2.3, 1.2, 2.3, .4, 1.6, .4, .7, 1.2, 0];
const ALPHA = [5.2, .5, 2.7, 5, 1.3, 5.6, 0, 4.4, 0, 1.6, 1.3, .4, 2.7, 1, 5.2, 5.5];

const strokes = {};
for (const k in F) strokes[k] = F[k].map(s => [...s].map(Number));
strokes['\u00b0'] = [DEG];
strokes['.'] = [[2, 5.7, 2, 6]];
strokes[':'] = [[2, 1.7, 2, 2], [2, 4.5, 2, 4.8]];
strokes['\u03b1'] = [ALPHA];
strokes['\u2193'] = [[2, 0, 2, 6], [.6, 4.4, 2, 6, 3.4, 4.4]];
strokes['\u2191'] = [[2, 6, 2, 0], [.6, 1.6, 2, 0, 3.4, 1.6]];
strokes['\u2192'] = [[-.6, 3, 4.6, 3], [3, 1.6, 4.6, 3, 3, 4.4]];
strokes['\u2190'] = [[4.6, 3, -.6, 3], [1, 1.6, -.6, 3, 1, 4.4]];

/* The four sizes of character on a page: height, width, and from one to the next. */
export const SMALL = { h: 5.5, w: 3.25, p: 4.35 };
export const WIDE  = { h: 5.5, w: 3.6, p: 5.3 };
export const LARGE = { h: 6.7, w: 4.1, p: 5.45 };
export const FIG   = { h: 7.4, w: 4.9, p: 6 };
export const TITLE = { h: 8.6, w: 5.5, p: 7.4 };

/* A pen gathers a page's strokes and lays them down in one go: a soft wide pass
   and a sharp one, which is what a beam looks like on glass. Coordinates are
   photo pixels from the middle of the display (ox, oy). */
export function pen(c, ox, oy) {
  let path = [], T = null;
  const pt = (x, y) => T ? [ox + T.x + x * T.c - y * T.s, oy + T.y + x * T.s + y * T.c] : [ox + x, oy + y];
  const P = {
    /* turn everything that follows about a point, clockwise */
    turn(x, y, deg) { const a = deg * Math.PI / 180; T = { x, y, c: Math.cos(a), s: Math.sin(a) }; return P; },
    level() { T = null; return P; },
    line(...p) { const q = []; for (let i = 0; i < p.length; i += 2) q.push(pt(p[i], p[i + 1])); path.push(q); return P; },
    box(x, y, w, h) { return P.line(x, y, x + w, y, x + w, y + h, x, y + h, x, y); },
    ring(x, y, r, a0 = 0, a1 = 360) {
      const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 360 * Math.max(16, r * 1.6))), q = [];
      for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n - 90) * Math.PI / 180; q.push(pt(x + r * Math.cos(a), y + r * Math.sin(a))); }
      path.push(q); return P;
    },
    dot(x, y) { return P.line(x - .12, y, x + .12, y); },
    /* y is the middle of the line of text; x its left, centre or right */
    text(str, x, y, f = SMALL, align = 'left') {
      str = String(str);
      const w = (str.length - 1) * f.p + f.w;
      if (align === 'center') x -= w / 2; else if (align === 'right') x -= w;
      for (const ch of str) {
        for (const s of strokes[ch] || []) {
          const q = [];
          for (let i = 0; i < s.length; i += 2) q.push(pt(x + s[i] / 4 * f.w, y + (s[i + 1] / 6 - .5) * f.h));
          path.push(q);
        }
        x += f.p;
      }
      return P;
    },
    centre(str, x, y, f) { return P.text(str, x, y, f, 'center'); },
    right(str, x, y, f) { return P.text(str, x, y, f, 'right'); },
    /* a legend read downwards, centred on its pushbutton */
    down(str, x, y, step = 6.1, f = { h: 5, w: 3.2, p: 4 }) {
      [...str].forEach((ch, i) => P.text(ch, x, y + (i - (str.length - 1) / 2) * step, f, 'center'));
      return P;
    },
    ink(color, { alpha = 1, width = .76, halo = .34, mode = 'source-over' } = {}) {
      c.save();
      c.globalCompositeOperation = mode;
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = color;
      c.beginPath();
      for (const q of path) q.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
      for (const [w, a] of [[width * 2.4, halo], [width, 1]]) { c.lineWidth = w; c.globalAlpha = a * alpha; c.stroke(); }
      c.restore();
      path = [];
      return P;
    },
  };
  return P;
}
