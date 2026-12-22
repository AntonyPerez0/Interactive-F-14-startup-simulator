/* ============================================================
   CORE · GLYPHS
   The lettering of cockpit displays, as strokes rather than a web
   font: the character generators of these jets drew with a beam, and
   the numerals of an LCD or LED window are seven bars.
   ============================================================ */

/* 4 wide, 6 high, origin top left. Each polyline is x,y pairs run together. */
const F = {
  A:['0602204246','0444'], B:['0600304142330333','3344453606'], C:['4130100105163645'],
  D:['06002041442606'], E:['40000646','0333'], F:['400006','0333'],
  G:['41301001051636454323'], H:['0006','4046','0343'], I:['1030','2026','1636'],
  J:['4045361605'], K:['0006','400346'], L:['000646'], M:['0600234046'], N:['06004640'],
  O:['103041453616050110'], P:['06003041423303'], Q:['103041453616050110','2446'],
  R:['06003041423303','2346'], S:['413010010213334445361605'], T:['0040','2026'],
  U:['000516364540'], V:['002640'], W:['0016233640'], X:['0046','4006'], Y:['002340','2326'],
  Z:['00400646'],
  0:['103041453616050110'], 1:['112026','1636'], 2:['01103041420646'],
  3:['0110304142333445361605','1333'], 4:['36300444'], 5:['400002324345361605'],
  6:['4030010516364544331304'], 7:['004026'], 8:['103041423313020110','1304051636454433'],
  9:['06164541301001021343'],
  '-':['0343'], '+':['0343','2125'], '/':['0640'], '.':['2526'], ',':['2617'], ':':['2122','2425'],
  "'":['2022'], '"':['1012','3032'], '°':['1030321210'], '=':['0242','0444'], '(':['30121436'], ')':['10323416'],
  '<':['410345'], '>':['014305'], '^':['012041'], '_':['0646'], '*':['1135','3115','0343'], '%':['0640','0010110100','3545463635'],
  '?':['01103041422324','2626'], '#':['1016','3036','0242','0444'],
  '↑':['2026','022042'], '↓':['2026','042644'], '→':['0343','214325'], '←':['0343','210325'],
  'α':['4024160504132446'], '□':['0040460600'], '△':['20460620'], '◇':['2043260320'],
};

/* Draw a line of text. x, y is the top left corner of it (or top centre / top
   right with align). Returns its width, so things can be laid out after it. */
export function text(c, str, x, y, { h = 10, w = h * .62, gap = h * .3, align = 'left', color, width = h * .1,
                                     glow = 0, bold = 0 } = {}) {
  str = String(str).toUpperCase();
  const total = str.length * (w + gap) - gap;
  if (align === 'center') x -= total / 2;
  if (align === 'right') x -= total;
  c.save();
  if (color) c.strokeStyle = color;
  c.lineWidth = width + bold;
  c.lineCap = c.lineJoin = 'round';
  if (glow) { c.shadowColor = c.strokeStyle; c.shadowBlur = glow; }
  c.beginPath();
  for (const ch of str) {
    for (const s of F[ch] || []) {
      for (let i = 0; i + 1 < s.length; i += 2) {
        const px = x + s[i] / 4 * w, py = y + s[i + 1] / 6 * h;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
    }
    x += w + gap;
  }
  c.stroke();
  c.restore();
  return total;
}
export const textWidth = (str, { h = 10, w = h * .62, gap = h * .3 } = {}) => String(str).length * (w + gap) - gap;

/* Seven bars: a top, b/c right, d bottom, e/f left, g middle. */
const SEG = { 0:'abcdef', 1:'bc', 2:'abged', 3:'abgcd', 4:'fgbc', 5:'afgcd', 6:'afgedc', 7:'abc', 8:'abcdefg', 9:'abcdfg',
              '-':'g', ' ':'', A:'abcefg', C:'adef', E:'adefg', F:'aefg', H:'bcefg', L:'def', P:'abefg', U:'bcdef', _:'d' };

/* A window of numerals. '.' and ':' take no cell of their own. `off` faintly
   shows the bars that are not lit; slant leans them (LCDs do). */
export function digits(c, str, x, y, { h = 12, w = h * .55, gap = h * .22, t = h * .13, align = 'left', color = '#4f8',
                                       off = null, slant = 0, glow = 0 } = {}) {
  str = String(str);
  const cells = [...str].filter(k => k !== '.' && k !== ':').length;
  const total = cells * (w + gap) - gap + (str.match(/:/g) || []).length * gap;
  if (align === 'center') x -= total / 2;
  if (align === 'right') x -= total;
  c.save();
  c.translate(x, y);
  if (slant) c.transform(1, 0, -slant, 1, slant * h, 0);
  const m = h / 2, e = t * .16;           // e is the hairline between two bars
  const hor = (X, Y) => { c.beginPath(); c.moveTo(X + e, Y); c.lineTo(X + t / 2 + e, Y - t / 2); c.lineTo(X + w - t / 2 - e, Y - t / 2);
    c.lineTo(X + w - e, Y); c.lineTo(X + w - t / 2 - e, Y + t / 2); c.lineTo(X + t / 2 + e, Y + t / 2); c.closePath(); c.fill(); };
  const ver = (X, Y0, Y1) => { c.beginPath(); c.moveTo(X, Y0 + e); c.lineTo(X + t / 2, Y0 + t / 2 + e); c.lineTo(X + t / 2, Y1 - t / 2 - e);
    c.lineTo(X, Y1 - e); c.lineTo(X - t / 2, Y1 - t / 2 - e); c.lineTo(X - t / 2, Y0 + t / 2 + e); c.closePath(); c.fill(); };
  let X = 0;
  for (const ch of str) {
    if (ch === '.') { c.fillStyle = color; c.beginPath(); c.arc(X - gap / 2, h, t * .6, 0, 7); c.fill(); continue; }
    if (ch === ':') { c.fillStyle = color; for (const q of [.3, .7]) { c.beginPath(); c.arc(X, h * q, t * .6, 0, 7); c.fill(); } X += gap; continue; }
    const on = SEG[ch] ?? SEG[ch.toUpperCase()] ?? '';
    for (const lit of off ? [false, true] : [true]) for (const s of 'abcdefg') {
      if (on.includes(s) !== lit) continue;
      c.fillStyle = lit ? color : off;
      c.shadowColor = color; c.shadowBlur = lit ? glow : 0;
      const L = X, R = X + w;
      if (s === 'a') hor(L, 0); else if (s === 'g') hor(L, m); else if (s === 'd') hor(L, h);
      else if (s === 'b') ver(R, 0, m); else if (s === 'c') ver(R, m, h);
      else if (s === 'e') ver(L, m, h); else ver(L, 0, m);
    }
    X += w + gap;
  }
  c.restore();
  return total;
}

/* The one line everything on a display is drawn with. */
export function beam(c, color, width = 1, glow = 0) {
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  c.shadowColor = color; c.shadowBlur = glow;
}
export const line = (c, ...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[0], p[1]); c.stroke(); };
export const ring = (c, x, y, r, a0 = 0, a1 = 360) => { c.beginPath(); c.arc(x, y, r, (a0 - 90) * Math.PI / 180, (a1 - 90) * Math.PI / 180); c.stroke(); };

/* A reading to an angle through the printed marks of a scale that is not even:
   scale([[0, 0], [100, 40], [200, 95]])(150) -> 67.5. Held at both ends. */
export const scale = marks => v => {
  const n = marks.length;
  if (v <= marks[0][0]) return marks[0][1];
  for (let i = 1; i < n; i++) if (v <= marks[i][0]) {
    const [a, p] = marks[i - 1], [b, q] = marks[i];
    return p + (v - a) / (b - a) * (q - p);
  }
  return marks[n - 1][1];
};
