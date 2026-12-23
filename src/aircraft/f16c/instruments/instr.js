/* ============================================================
   F-16C · THE CENTRE INSTRUMENTS
   Airspeed and Mach, altimeter, attitude ball, the angle of attack and climb tapes, and
   beside them the two displays, the engine dials, the fuel flow and the EHSI.

   Needles, numerals and faces come from tools/instruments/f16c/instr.json, the needles
   being the photographed ones. Every scale was measured off the printed marks, in photo
   pixels, and angles are clockwise from the top.

   The sun falls across these dials. A needle is painted in full light, the shadow is laid
   on it alone (source-atop), and only then does the dial go in behind (destination-over).
   ============================================================ */
import { art } from './instr.art.js';
import { mfd } from './glass.js';
import { angleOf } from '../../kit/dials.js';

const RAD = Math.PI / 180, WHITE = 'rgb(222,222,217)';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
/* a cut-out with its middle at x, y */
const put = (A, name, x, y, o) => { const s = art.sprites[name]; if (s) A.put(name, { ...o, dx: x - s[6], dy: y - s[7] }); };
const behind = (c, fn) => { c.globalCompositeOperation = 'destination-over'; fn(); c.globalCompositeOperation = 'source-over'; };
const shade = (c, A, name) => { c.globalCompositeOperation = 'source-atop'; A.put(name); c.globalCompositeOperation = 'source-over'; };
const path = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
const fade = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([y, s]) => g.addColorStop(clamp((y - y0) / (y1 - y0), 0, 1), `rgb(${s})`)); return g; };
const inst = o => ({ view: 'instr', kind: 'inst', art, ...o });
const eng = S => S.eng.E;

/* ---------------- airspeed ----------------
   The disc turns with the needle, and the Mach card shows through the window in it. */
const KTS = [[0, 0], [60, 15.9], [80, 26.6], [100, 36.6], [110, 46.7], [120, 56.6], [130, 68.3], [140, 79.1], [150, 89.3], [160, 100.8], [170, 110.3], [180, 120.3], [190, 129.7], [200, 137.8],
  [250, 165.4], [300, 191], [350, 212.8], [400, 230.4], [450, 247.1], [500, 262], [550, 276.2], [600, 289.8], [650, 302.3], [700, 313.9], [750, 325.3], [800, 336.4], [850, 345.9]];
const AX = 787.8, AY = 503.1, AH = 216.4;
const asi = inst({ id: 'asi', name: 'AIRSPEED', x: 688, y: 402, w: 200, h: 204,
  data: S => ({ a: r1(angleOf(KTS, S.air.ias)), m: r2(clamp(S.air.mach, .45, 2)) }), smooth: { a: 5, m: 5 },
  draw(c, d, A) {
    const window = () => { c.beginPath(); c.arc(0, 0, 22.3, -120 * RAD, -60 * RAD); c.arc(0, 0, 73, -60 * RAD, -120 * RAD, true); c.closePath(); };
    const turned = fn => { c.save(); c.translate(AX, AY); c.rotate(d.a * RAD); fn(); c.restore(); };
    turned(() => {
      window(); c.clip();
      c.rotate((.555 - d.m) * 27 * RAD);
      c.strokeStyle = WHITE;
      const tick = (at, r0, r, w) => { const x = Math.sin(at * RAD), y = -Math.cos(at * RAD); c.lineWidth = w; path(c, [x * r0, y * r0], [x * r, y * r]); c.stroke(); };
      tick(-17, 52.4, 68.6, 2.5); tick(-1.5, 61, 68.6, 2.3);
      [12.4, 25.2, 38].forEach(a => tick(a, 51.6, 68.6, 2.3)); [18.4, 31.4].forEach(a => tick(a, 58.6, 68.2, 2.3));
      for (const [n, at, r] of [['m5', -4.4, 54.4], ['m10', 12.2, 45.4]]) { c.save(); c.rotate(at * RAD); c.translate(0, -r); c.rotate(90 * RAD); put(A, n, 0, 0); c.restore(); }
    });
    A.put('asiIn', { rot: d.a - AH }); A.put('asiOut', { rot: d.a - AH });
    shade(c, A, 'asiShade');
    behind(c, () => {
      turned(() => { window(); c.strokeStyle = 'rgba(25,26,24,.24)'; c.lineWidth = 1.2; c.stroke(); c.fillStyle = 'rgba(20,20,18,.07)'; c.fill(); });
      A.face('asi');
    });
  },
  read: S => `${Math.round(S.air.ias)} kt` + (S.air.mach > .5 ? `, Mach ${S.air.mach.toFixed(2)}` : ''),
});

/* ---------------- altimeter ----------------
   The hand goes round once in a thousand feet; the drums give the thousands and hundreds. */
const LX = 1064.4, LY = 501;
/* a drum turns over while the hundreds go from nine to nought */
const carry = (v, unit) => Math.floor(v / unit) + clamp((v % unit - unit + 100) / 100, 0, 1);
const alt = inst({ id: 'alt', name: 'ALTIMETER', x: 950, y: 388, w: 230, h: 224,
  data: S => ({ alt: Math.round(Math.max(0, S.air.alt)) }), smooth: { alt: 6 },
  draw(c, d, A) {
    const v = d.alt, box = (x, y, w, h, fn) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore(); };
    const turn = v / 1000 * 360 - 202.6;
    A.put('altTail', { rot: turn }); A.put('altHand', { rot: turn });
    shade(c, A, 'altShade');
    /* what lies behind the hand, on its own: the drums, their shading, the shadow, then the dial */
    behind(c, () => {
      const rim = (x, y, w, h, k) => { const g = c.createLinearGradient(0, y, 0, y + h); [[0, k], [.1, k * .62], [.28, .14], [.5, 0], [.76, .1], [.9, k * .55], [1, k]].forEach(([p, a]) => g.addColorStop(p, `rgba(14,15,17,${a})`)); c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(14,15,17,.55)'; c.fillRect(x, y, .9, h); c.fillRect(x + w - .9, y, .9, h); };
      box(1033.9, 476.4, 17, 51.2, () => {
        A.put('altShade');
        rim(1033.9, 476.4, 17, 51.2, .85);
        const h = v / 100, y = 486;
        for (const k of [-1, 0, 1]) A.drum('d100', h + k, [1034.2, y + k * 26, 16.6, 26]);
      });
      box(1013.2, 486.8, 17.2, 28, () => { rim(1013.2, 486.8, 17.2, 28, .6); A.drum('d1000', carry(v, 1000), [1013.2, 486.7, 17.2, 28.2]); });
      const ten = carry(v, 10000);
      box(991.6, 486.8, 17.2, 28, () => {
        if (ten < 1) A.put('altHatch', { dy: ten * 28.2 });
        if (ten > 0) { rim(991.6, 486.8, 17.2, 28, .6); if (ten >= 1) A.drum('d1000', ten, [991.6, 486.7, 17.2, 28.2]); else A.drum('d1000', 1, [991.6, 486.7 - (1 - ten) * 28.2, 17.2, 28.2]); }
      });
      A.face('alt');
    });
  },
  read: S => `${Math.max(0, Math.round(S.air.alt / 10) * 10).toLocaleString('en-US')} ft`,
});

/* the red tab a dead instrument shows */
function tab(c, A, x0, x1, y) {
  c.fillStyle = 'rgb(204,58,64)'; c.fillRect(x0, y - 28, x1 - x0, 56);
  c.fillStyle = 'rgba(40,6,10,.25)'; c.fillRect(x0, y - 28, x1 - x0, 1); c.fillRect(x0, y + 27, x1 - x0, 1);
  const g = c.createLinearGradient(0, y - 28, 0, y + 28); [[0, .2], [.3, 0], [.7, 0], [1, .2]].forEach(([p, a]) => g.addColorStop(p, `rgba(30,6,10,${a})`)); c.fillStyle = g; c.fillRect(x0, y - 28, x1 - x0, 56);
  put(A, 'off', (x0 + x1) / 2, y - 1);
}

/* ---------------- angle of attack ---------------- 14 pixels a degree, past a white line at y = 780 */
const AOA = 14.05;
const aoa = inst({ id: 'aoa', name: 'ANGLE OF ATTACK', x: 694, y: 699, w: 53, h: 164,
  data: S => S.gen ? { off: 0, v: r2(clamp(S.air.aoa, -5, 19)) } : { off: 1, v: 0 }, smooth: { v: 6 },
  draw(c, d, A) {
    c.save();
    path(c, [695.8, 700.4], [746, 700.4], [745, 859], [742, 861.4], [696.4, 861.4], [694.3, 859]); c.closePath(); c.clip();
    c.fillStyle = fade(c, 700, 862, [[700, '52,53,54'], [704, '63,66,69'], [730, '71,75,79'], [755, '85,89,92'], [778, '92,96,97'], [800, '87,91,92'], [820, '76,79,81'], [845, '64,66,67'], [862, '52,54,56']]);
    c.fillRect(694, 700, 52, 162);
    if (d.off) tab(c, A, 695, 745, 780);
    else {
      const Y = u => { const n = u - d.v; return 780 - n * AOA + (n > 0 ? n * n * .072 : 0); },        // it curves away at the top
         bar = (x, y, w, h) => c.fillRect(x, y - h / 2, w, h);
      for (const [a, b, s] of [[8.65, 11.1, '212,211,69'], [11.1, 13.8, '66,180,90'], [13.8, 32, '204,58,64']]) { c.fillStyle = `rgb(${s})`; c.fillRect(728.4, Y(b), 16.6, Y(a) - Y(b)); }
      for (let u = -12; u <= 26; u++) {
        const y = Y(u);
        if (y < 690 || y > 872) continue;
        c.fillStyle = 'rgb(208,211,209)';
        if (u % 5 === 0) {
          if (u >= 0) { bar(697.6, y, 16.2, u ? 2 : 2.8); bar(727.4, y, 15.6, u ? 2 : 2.8); }
          put(A, 'a' + Math.abs(u), 720.4, y);
        } else if (u > 0) bar(712, y, 16.2, 1.7);
        else { bar(712, y, 6.6, 1.6); bar(721.4, y, 6.8, 1.6); }
      }
      put(A, 'aNeg', 736.6, Y(-2.6));
    }
    c.fillStyle = 'rgba(10,11,13,.55)'; c.fillRect(743.4, 700, 2, 162);            // the slot has an edge on this side
    c.fillStyle = 'rgba(12,12,13,.35)'; c.fillRect(694, 700, 52, 2.2);
    c.fillStyle = 'rgb(222,224,222)'; c.fillRect(690, 779.2, 60, 1.7);
    c.restore();
  },
  read: S => !S.gen ? 'OFF' : `${S.air.aoa.toFixed(1).replace('-0.0', '0.0')}\u00b0`,
});

/* ---------------- climb ---------------- 70 pixels a thousand feet a minute, pale for up and dark for down */
const VVI = 70.4;
const vvi = inst({ id: 'vvi', name: 'VERTICAL VELOCITY', x: 1108, y: 697, w: 58, h: 165,
  data: S => S.gen ? { off: 0, v: r2(clamp(S.air.vs / 1000, -6, 6)) } : { off: 1, v: 0 }, smooth: { v: 6 },
  draw(c, d, A) {
    c.save();
    path(c, [1110.7, 698.6], [1157.2, 698.6], [1159.2, 858.6], [1112.4, 859.2]); c.closePath(); c.clip();
    c.transform(1, 0, .0118, 1, -.0118 * 778, 0);                     // the slot leans a little
    c.fillStyle = fade(c, 698, 860, [[698, '76,83,88'], [710, '84,96,104'], [730, '99,112,119'], [750, '111,123,130'], [775, '120,129,134'], [800, '116,124,128'], [820, '95,107,113'], [840, '88,96,101'], [860, '64,72,79']]);
    c.fillRect(1108, 698, 56, 162);
    if (d.off) tab(c, A, 1109, 1161, 778);
    else {
      const Y = u => { const n = u - d.v; return 778 - n * VVI + (n > 0 ? n * n * 2 : 0); }, y0 = Y(0) + 7, pale = fade(c, 698, 860, [[698, '160,176,182'], [712, '172,187,193'], [740, '184,198,202'], [775, '190,202,206'], [805, '187,199,203'], [840, '177,191,194'], [860, '142,157,163']]);
      c.fillStyle = pale;
      c.fillRect(1108, 690, 56, y0 - 690); c.fillRect(1149.2, 690, 14, 180);
      for (let i = -60; i <= 60; i++) {
        const u = i / 10, y = Y(u), up = i > 0;
        if (y < 686 || y > 872) continue;
        const big = i % 5 === 0;
        c.fillStyle = up ? big ? 'rgb(58,68,76)' : 'rgb(120,134,141)' : big ? 'rgb(214,219,219)' : 'rgb(186,196,198)';
        if (i) { c.fillRect(1111.6, y - (big ? 1.5 : .9), big ? 15.8 : 10.4, big ? 3 : 1.8); }
        if (big && i) put(A, (up ? 'w' : 'v') + Math.abs(i / 5), Math.abs(i) === 5 ? 1137.6 : 1138.8, y);
        if (i < 0 && (i - 2) % 5 === 0 && i < -5) { c.fillStyle = 'rgb(92,107,114)'; c.fillRect(1149.2, Y(u - .05 + .1) - .6, 12, 1.2); }
      }
      /* nought sits in a black box of its own, half on the pale side */
      c.fillStyle = 'rgb(58,68,76)'; c.fillRect(1108, Y(0) - .6, 26, 1.2); c.fillRect(1144, Y(0) - .6, 18, 1.2);
      c.fillStyle = 'rgb(70,78,84)'; c.fillRect(1133.4, Y(0) - 9.6, 11, 17);
      put(A, 'v0', 1138.8, Y(0));
    }
    c.fillStyle = 'rgba(12,12,13,.3)'; c.fillRect(1108, 698, 56, 2);
    c.restore();
  },
  read: S => !S.gen ? 'OFF' : `${(Math.round(S.air.vs / 100) * 100 || 0).toLocaleString('en-US')} ft/min`,
});

/* ---------------- the attitude ball ---------------- */
const BX = 928.1, BY = 776, BR = 77.9, DEG = 2.02;
const SKY = 'rgb(40,54,64)', SOIL = 'rgb(228,211,207)';
const adi = inst({ id: 'adi', name: 'ATTITUDE', x: 806, y: 664, w: 246, h: 246,
  data: S => S.gen ? { off: 0, bank: r1(S.air.bank), pitch: r1(clamp(S.air.pitch, -80, 80)) } : { off: 1, bank: 0, pitch: 0 }, smooth: { bank: 6, pitch: 6 },
  draw(c, d, A) {
    c.save();
    c.beginPath(); c.ellipse(BX, BY, BR - .6, BR, 0, 0, 7); c.clip();
    c.save();
    c.translate(BX, BY); c.rotate(-d.bank * RAD);
    const y0 = d.pitch * DEG, sag = y => clamp(y, -80, 80) * .19;       // a line bends round the ball the further it is from its middle
    const bent = (y, x0, x1) => { c.beginPath(); for (let i = 0; i <= 8; i++) { const x = x0 + (x1 - x0) * i / 8, q = y - sag(y) * (x / BR) ** 2; i ? c.lineTo(x, q) : c.moveTo(x, q); } c.stroke(); };
    c.fillStyle = 'rgb(126,163,184)'; c.fillRect(-90, -90, 180, 180);
    c.fillStyle = 'rgb(106,86,86)'; c.beginPath();
    c.moveTo(-90, 200); for (let x = -90; x <= 90; x += 15) c.lineTo(x, y0 - sag(y0) * (x / BR) ** 2); c.lineTo(90, 200); c.fill();
    c.lineCap = 'butt';
    for (let p = -85; p <= 85; p += 5) {
      const y = y0 - p * DEG;
      if (!p || Math.abs(y) > BR + 6) continue;
      const up = p > 0, k = up ? 'k' : 'l', a = Math.abs(p);
      c.strokeStyle = up ? SKY : SOIL; c.lineWidth = up ? 1.15 : 1.35;
      if (a % 30 === 0) { bent(y, -51, -19.5); bent(y, 18.5, 50); bent(y, -9, 9); put(A, k + a / 10, -14.6, y); put(A, k + '0', 13.4, y); }
      else if (a % 10 === 0) bent(y, -50.5, 50.5);
      else bent(y, -8.8, 8.8);
      if (a === 15) { put(A, up ? 'kCLI' : 'lDI', up ? -18 : -16, y); put(A, up ? 'kMB' : 'lVE', up ? 17 : 15.6, y); }
    }
    c.lineWidth = 1.35;
    if (y0 > -62) { c.strokeStyle = SKY; path(c, [0, Math.min(62, y0)], [0, -62]); c.stroke(); }
    if (y0 < 62) { c.strokeStyle = SOIL; path(c, [0, Math.max(-62, y0)], [0, 64]); c.stroke(); }
    /* the marks that show the bank ride at the edge of the ball */
    const edge = (deg, r) => [Math.sin(deg * RAD) * r, -Math.cos(deg * RAD) * r];
    c.fillStyle = 'rgb(196,214,218)'; path(c, edge(-14.4, 80), edge(-6, 63.4), edge(6, 63.4), edge(14.4, 80), edge(0, 84)); c.fill();
    c.fillStyle = 'rgb(172,124,113)'; path(c, edge(165.6, 80), edge(174, 63.4), edge(186, 63.4), edge(194.4, 80), edge(180, 84)); c.fill();
    c.restore();
    /* light on a ball: brighter in the middle, dark round the rim, most of all bottom left */
    let g = c.createRadialGradient(BX + 9, BY - 5, 0, BX + 9, BY - 5, 46);
    g.addColorStop(0, 'rgba(235,228,232,.16)'); g.addColorStop(1, 'rgba(235,228,232,0)'); c.fillStyle = g; c.fillRect(BX - 80, BY - 80, 160, 160);
    g = c.createRadialGradient(BX + 5, BY - 6, 24, BX + 2, BY - 2, BR + 4);
    g.addColorStop(0, 'rgba(22,28,40,0)'); g.addColorStop(.55, 'rgba(22,26,36,.13)'); g.addColorStop(.86, 'rgba(18,20,30,.34)'); g.addColorStop(1, 'rgba(10,12,20,.66)');
    c.fillStyle = g; c.fillRect(BX - 80, BY - 80, 160, 160);
    c.save(); c.translate(BX, BY); c.rotate(-d.bank * RAD);
    c.fillStyle = 'rgb(222,228,228)'; c.strokeStyle = 'rgba(80,100,112,.8)'; c.lineWidth = .7; path(c, [-4.8, -62.4], [4.8, -62.4], [0, -74.6]); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgb(216,212,211)'; path(c, [-4.8, 64], [4.8, 64], [0, 75.6]); c.closePath(); c.fill();
    c.restore();
    /* fixed on the glass: the flag arms and the little jet */
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(84,85,90,.92)'; c.lineWidth = 2.6;
    path(c, [873.4, 778], [873.4, 787.6], [850, 803]); c.stroke(); path(c, [983.4, 778], [983.6, 788.2], [1006, 804]); c.stroke();
    const jet = () => { path(c, [861.6, 776.4], [901.6, 775.9]); c.stroke(); path(c, [954.6, 775.8], [994.4, 775.8]); c.stroke(); };
    const wing = () => { path(c, [894.6, 778.6], [907.4, 790.8], [912, 790.8], [923.6, 780.4]); c.stroke(); path(c, [932.8, 780.4], [944.6, 790.8], [948.6, 790.8], [961, 778.8]); c.stroke(); };
    c.strokeStyle = 'rgba(52,52,20,.6)'; c.lineWidth = 4.6; jet(); c.lineWidth = 3.8; wing();
    c.fillStyle = 'rgba(52,52,20,.6)'; c.beginPath(); c.arc(928.3, 775.8, 6, 0, 7); c.fill();
    c.strokeStyle = 'rgb(222,217,66)'; c.lineWidth = 2.4; wing(); c.lineWidth = 3; jet();
    c.fillStyle = 'rgb(228,222,70)'; c.beginPath(); c.arc(928.3, 775.8, 5.2, 0, 7); c.fill();
    c.restore();
    /* without power the OFF and AUX flags hang on the ends of the two arms */
    if (d.off) for (const [x, y, rot, w, colour, word] of [[846.8, 818, -62, 38.5, 'rgb(200,54,62)', 'fOff'], [1003.6, 816.8, 60, 37.5, 'rgb(196,188,62)', 'fAux']]) {
      c.save(); c.translate(x, y); c.rotate(rot * RAD);
      c.fillStyle = 'rgba(10,12,16,.35)'; c.fillRect(-w / 2 - .6, -5.6, w + 2.4, 13.4);
      c.fillStyle = colour; c.fillRect(-w / 2, -6.2, w, 12.4);
      put(A, word, 0, .2); c.restore();
    }
  },
  read(S) {
    if (!S.gen) return 'OFF flag';
    const say = (v, a, b) => Math.abs(v) < .5 ? '' : `${Math.round(Math.abs(v))}\u00b0 ${v > 0 ? a : b}`;
    return [say(S.air.bank, 'right bank', 'left bank'), say(S.air.pitch, 'nose up', 'nose down')].filter(Boolean).join(', ') || 'level';
  },
});

/* ---------------- the two displays ----------------
   Their glass is not quite square to the camera, so the page is kept inside its true outline. */
const glass = (g, outline) => { const m = mfd({ ...g, view: 'instr', deco: true, art, round: 0 }); return { ...m, draw(c, d, A) {
  c.save(); c.beginPath(); outline.forEach((p, i) => { const n = outline[(i + 1) % 4], l = outline[(i + 3) % 4], R = 27;
    const to = q => { const k = R / Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
    const a = to(l), b = to(n); i ? c.lineTo(...a) : c.moveTo(...a); c.quadraticCurveTo(...p, ...b); });
  c.closePath(); c.clip(); m.draw(c, d, A); c.restore(); } }; };
const mfds = [
  glass({ id: 'instrMfdL', side: 'l', name: 'LEFT MFD', corners: [[237, 187], [568, 187], [250, 511]] }, [[238.4, 189], [562.6, 189], [569.4, 509.4], [254.4, 509.4]]),
  glass({ id: 'instrMfdR', side: 'r', name: 'RIGHT MFD', corners: [[1288, 184], [1616, 184], [1283, 508]] }, [[1291, 185.6], [1613, 186.4], [1601.6, 505.6], [1287.4, 505.6]]),
];

/* ---------------- the engine dials ---------------- */
const dial = (id, name, [x, y, w, h], face, hand, home, scale, value, shadow) => inst({ id, name, x, y, w, h, deco: true,
  data: S => ({ a: r1(angleOf(scale, value(S))) }), smooth: { a: 4 },
  draw(c, d, A) { A.put(hand, { rot: d.a - home }); if (shadow) shade(c, A, shadow); behind(c, () => A.face(face)); } });
/* open at idle on the ground, nearly shut for the climb out, open again in afterburner */
const nozzle = S => { const e = eng(S); return !S.power || !e.lit ? 0 : e.ab ? 62 : S.gear > .5 ? clamp(96 - (e.n2 - 70) * 7.5, 5, 96) : 5; };
const engine = [
  dial('instrOil', 'OIL', [1720, 148, 96, 92], 'oil', 'oilN', 289.2, [[0, 113.4], [10, 145.6], [20, 178], [30, 210], [40, 242.4], [50, 270.6], [60, 296.7], [70, 325.7], [80, 360], [90, 394.7], [100, 431.4]], S => S.power ? eng(S).oil : 0),
  dial('instrNoz', 'NOZ POS', [1728, 250, 128, 126], 'noz', 'nozN', 69.8, [[0, 67.5], [20, 113.7], [40, 156.3], [60, 201], [80, 246.5], [100, 290]], nozzle),
  dial('instrRpm', 'RPM', [1732, 396, 160, 158], 'rpm', 'rpmN', 272, [[0, -9.4], [10, 9.8], [20, 28.6], [30, 47.6], [40, 70.2], [50, 89.3], [60, 107.5], [65, 119], [70, 134.5], [75, 155.9], [80, 177.8], [85, 200.3], [90, 222.9], [95, 246.2], [100, 272.3], [105, 296.4], [110, 318.3]], S => eng(S).n2, 'rpmShade'),
  dial('instrFtit', 'FTIT', [1770, 570, 150, 164], 'ftit', 'ftitN', 318.5, [[200, 106.6], [300, 126.2], [400, 146.4], [500, 166], [600, 187.4], [700, 208.8], [750, 242], [800, 271.9], [850, 300.6], [900, 328.3], [950, 355.7], [1000, 385.7], [1100, 406], [1200, 426.4]], S => S.power ? eng(S).egt : 0, 'ftitShade'),
];

/* ---------------- fuel flow ---------------- the last two noughts are painted on */
const flow = inst({ id: 'instrFf', name: 'FUEL FLOW', x: 1530, y: 30, w: 56, h: 48, deco: true,
  data: S => ({ ff: Math.round((S.power ? eng(S).ff : 0) / 10) * 10 }), smooth: { ff: 4 },
  draw(c, d, A) {
    const v = d.ff;
    A.face('ff');
    A.drum('dff', carry(v, 10000), [1530.6, 42.6, 15.6, 23.8]); A.drum('dff', carry(v, 1000), [1547.4, 42.6, 15.6, 23.8]);
    c.save(); c.beginPath(); c.rect(1564, 32, 18, 44.6); c.clip();
    for (const k of [-1, 0, 1]) A.drum('dff', v / 100 + k, [1564.4, 42.6 + k * 23.8, 15.6, 23.8]);
    c.restore();
  } });

/* ---------------- the EHSI ---------------- only its upper half is in the picture */
const HX = 927.4, HY = 1070.4, GREY = 'rgb(168,170,174)', BLUE = 'rgb(46,120,184)';
const ehsi = inst({ id: 'instrEhsi', name: 'EHSI', x: 820, y: 970, w: 213, h: 110, deco: true,
  data: S => S.power ? { on: 1, hdg: r1(S.air.hdg % 360), nm: S.air.rng === null ? 76 : Math.round(clamp(S.air.rng, 0, 999)), brg: S.air.brg === null ? 42 : Math.round(S.air.brg) } : { on: 0 },
  draw(c, d, A) {
    c.beginPath(); c.moveTo(822, 1080); c.lineTo(824.6, 979); c.quadraticCurveTo(824.8, 972.6, 831, 972.4); c.lineTo(1024, 971.4); c.quadraticCurveTo(1030.6, 971.4, 1030.8, 978); c.lineTo(1032.4, 1080); c.closePath(); c.clip();
    c.fillStyle = d.on ? 'rgb(31,32,37)' : 'rgb(20,21,24)'; c.fillRect(820, 970, 213, 110);
    if (!d.on) return;
    c.strokeStyle = c.fillStyle = GREY; c.lineWidth = 1.5;
    const ray = (deg, r0, r) => { const x = Math.sin(deg * RAD), y = -Math.cos(deg * RAD); path(c, [HX + x * r0, HY + y * r0], [HX + x * r, HY + y * r]); c.stroke(); };
    for (const a of [-90, -45, 0, 45, 90]) ray(a, 89, 97.6);
    for (let a = 0; a < 360; a += 5) ray(a - d.hdg, a % 10 ? 81 : 75.4, 86);
    for (let a = 0; a < 360; a += 30) {
      c.save(); c.translate(HX, HY); c.rotate((a - d.hdg) * RAD);
      put(A, 'h' + ({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] || a / 10), 0, -67.4); c.restore();
    }
    const arrow = (tip, tail, wide) => { path(c, [0, -tail], [0, -tip + 6]); c.stroke(); path(c, [0, -tip], [-wide, -tip + 9], [wide, -tip + 9]); c.fill(); };
    c.save(); c.translate(HX, HY); c.rotate(-d.hdg * RAD);                      // course 000, two dots off to the right
    for (const x of [-40, -20, 20, 40]) { c.beginPath(); c.arc(x, 0, 3.4, 0, 7); c.fill(); }
    c.fillStyle = 'rgb(176,176,160)'; c.fillRect(-7.5, -92, 6, 7); c.fillRect(1.5, -92, 6, 7);
    c.strokeStyle = c.fillStyle = BLUE; c.lineWidth = 2.6;
    arrow(61, 42, 4.6); path(c, [0, 42], [0, 62]); c.stroke(); path(c, [37, -41], [37, 41]); c.stroke();
    c.rotate(d.brg * RAD); c.lineWidth = 3.4; arrow(99, 79, 5.4); path(c, [0, 80], [0, 92]); c.stroke();
    c.restore();
    c.strokeStyle = GREY; c.lineWidth = 1.4;
    path(c, [HX, HY - 6], [HX, HY + 9]); c.stroke(); path(c, [HX - 8, HY], [HX + 8, HY]); c.stroke(); path(c, [HX - 4, HY + 7], [HX + 4, HY + 7]); c.stroke();
    [...String(d.nm).padStart(3, '0').slice(-3)].forEach((n, i) => put(A, 'n' + n, 831.6 + i * 7.6, 981.6));
    c.fillStyle = GREY; c.fillRect(852, 975, 9.8, 14.4); put(A, 'nInv', 857, 982);
    for (const x of [1007.6, 1015.2, 1022.8]) put(A, 'n0', x, 980.8);
    put(A, 'hNM', 833.4, 994.6); put(A, 'hCRS', 1018, 993.8);
  } });

/* ---------------- the standby horizon ---------------- a drum for pitch in a disc for bank; its top is out of the picture */
const sai = inst({ id: 'instrSai', name: 'STANDBY HORIZON', x: 1326, y: 0, w: 118, h: 72, deco: true,
  data: S => S.sw.saiCage === 'caged' ? { bank: 0, pitch: 0 } : { bank: r1(S.air.bank), pitch: r1(clamp(S.air.pitch, -60, 60)) }, smooth: { bank: 6, pitch: 6 },
  draw(c, d, A) {
    c.save();
    c.beginPath(); c.arc(1384.6, 13.6, 57, 0, 7); c.clip();
    c.save(); c.translate(1384.6, 13.6); c.rotate(-d.bank * RAD);
    c.fillStyle = 'rgb(24,26,31)'; c.fillRect(-60, -60, 120, 120);
    c.fillStyle = 'rgb(133,133,126)'; c.fillRect(-60, 40, 120, 22); c.fillRect(-60, -62, 120, 22);
    c.fillStyle = 'rgb(230,231,226)'; path(c, [-4.8, 43.4], [4.8, 43.4], [0, 57]); c.fill();
    c.save(); c.beginPath(); c.rect(-47, -40, 94, 80); c.clip();
    const y0 = d.pitch * 1.75, bar = (y, w, h = 1.3) => c.fillRect(-w, y - h / 2, 2 * w, h);
    c.fillStyle = 'rgb(134,164,180)'; c.fillRect(-60, -60, 120, 60 + Math.max(-60, y0));
    c.fillStyle = 'rgb(58,60,65)'; c.fillRect(-60, y0, 120, 130);
    for (let i = -3; i <= 3; i++) { c.fillStyle = 'rgb(200,206,206)'; c.fillRect(i * 16 - 5, y0 - 2.4, 9, 2.4); }
    for (let p = -80; p <= 80; p += 5) if (p) {
      const y = y0 - p * 1.75;
      if (Math.abs(y) > 44) continue;
      c.fillStyle = p > 0 ? 'rgb(50,62,72)' : 'rgb(172,174,174)';
      p % 10 ? bar(y, 6.4) : bar(y, p % 20 ? 35 : 33);
      if (Math.abs(p) === 15) { put(A, p > 0 ? 'kCLI' : 'lDI', -19, y, { alpha: .7 }); put(A, p > 0 ? 'kMB' : 'lVE', 18, y, { alpha: .7 }); }
    }
    c.restore();
    const g = c.createLinearGradient(-47, 0, 47, 0); [[0, .6], [.14, 0], [.86, 0], [1, .6]].forEach(([p, a]) => g.addColorStop(p, `rgba(8,9,12,${a})`)); c.fillStyle = g; c.fillRect(-47, -40, 94, 80);
    c.fillStyle = 'rgba(8,9,12,.8)'; c.fillRect(-60, 38.8, 120, 1.6); c.fillRect(-60, -40.4, 120, 1.6);
    c.restore();
    c.strokeStyle = c.fillStyle = 'rgb(214,216,214)'; c.lineWidth = 1.7;
    path(c, [1344, 14.2], [1368, 14.2]); c.stroke(); path(c, [1400, 14.2], [1424, 14.2]); c.stroke();
    path(c, [1367, 17.6], [1373, 22.8], [1375.4, 22.8], [1380, 18]); c.stroke(); path(c, [1389, 18], [1394, 22.8], [1396.4, 22.8], [1402, 17.6]); c.stroke();
    c.beginPath(); c.arc(1384.6, 14.3, 2.9, 0, 7); c.fill();
    shade(c, A, 'saiShade');
    c.restore();
  } });

/* the lights of the threat warning panel that the photo shows lit */
const rwr = inst({ id: 'instrRwr', name: 'THREAT WARNING', x: 286, y: 0, w: 218, h: 32, deco: true,
  data: S => ({ on: S.power && S.sw.rwrPower === 'on' ? 1 : 0 }), draw(c, d, A) { if (!d.on) A.face('rwrOut'); } });

export const gauges = [asi, alt, adi, aoa, vvi, ...mfds, ...engine, flow, ehsi, sai, rwr];
