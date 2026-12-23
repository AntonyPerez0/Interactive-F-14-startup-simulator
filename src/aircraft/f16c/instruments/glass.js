/* ============================================================
   F-16C · THE GLASS
   The pages of the two MFDs and the lines of the data entry display, for every
   photo they can be seen in. A photo gives the corners of the glass; the page is
   drawn on a square of 480 (or lines of 25 letters) and laid into them.
   ============================================================ */
import { insStatus, mfd as mfdOn, ded as dedOn } from '../systems.js';

const RAD = Math.PI / 180, INK = '#dfe6f2', BLUE = '#4a63d8', CYAN = '#5ab4e6';
const letters = px => `700 ${px}px "DejaVu Sans Mono","Roboto Mono",Menlo,Consolas,monospace`;
/* corners: top left, top right, bottom left, of the glass, in the photo */
const onto = (c, [[x, y], [rx, ry], [bx, by]], w, h) => c.transform((rx - x) / w, (ry - y) / w, (bx - x) / h, (by - y) / h, x, y);
const boxOf = ([[x, y], [rx, ry], [bx, by]]) => { const X = [x, rx, bx, rx + bx - x], Y = [y, ry, by, ry + by - y], x0 = Math.floor(Math.min(...X)), y0 = Math.floor(Math.min(...Y));
  return { x: x0, y: y0, w: Math.ceil(Math.max(...X)) - x0, h: Math.ceil(Math.max(...Y)) - y0 }; };
function word(c, s, x, y, { px = 19, ink = INK, box = false, align = 'center' } = {}) {
  c.font = letters(px); c.textAlign = align; c.textBaseline = 'middle';
  if (box) { const w = c.measureText(s).width + 6; c.fillStyle = ink; c.fillRect(x - w / 2, y - px * .6, w, px * 1.15); c.fillStyle = '#05060d'; } else c.fillStyle = ink;
  c.fillText(s, x, y);
}
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
/* the five words along the top and the bottom, where the buttons are */
const COL = [96, 166, 236, 306, 376];
const row = (c, y, list) => list.forEach((s, i) => s && word(c, s.replace('*', ''), COL[i], y, { box: s[0] === '*' }));

const PAGES = {
  fcr(c, d) {
    row(c, 28, ['CRM', 'RWS', 'NORM', 'OVRD', 'CNTL']);
    row(c, 454, ['SWAP', '*FCR', 'TEST', 'DTE', 'DCLT']);
    c.strokeStyle = INK; c.lineWidth = 2;
    c.strokeRect(36, 44, 408, 392);
    [['\u25b3', 104], ['40', 128], ['\u25bd', 152], ['A', 226], ['3', 248], ['4', 300], ['B', 322]].forEach(([s, y]) => word(c, s, 20, y));
    const x = 60 + (d.sweep < 20 ? d.sweep : 40 - d.sweep) * 18;
    c.strokeStyle = CYAN; line(c, [x, 424], [x, 436]);
    if (d.rng) {
      const y = 436 - Math.min(1, d.rng / 40) * 392, tx = 262;
      c.fillStyle = INK; c.fillRect(tx - 7, y - 7, 14, 14);
      if (d.lock) { c.strokeStyle = INK; c.beginPath(); c.arc(tx, y, 17, 0, 7); c.stroke(); line(c, [tx, y - 17], [tx, y - 34]); word(c, '12', tx, y + 30, { px: 16 }); word(c, '450', 330, 62, { px: 17 }); }
    }
    c.strokeStyle = INK; line(c, [236, 240], [236, 252]); line(c, [244, 240], [244, 252]);
  },
  dte(c, d) {
    row(c, 28, ['', '', 'LOAD', '', '']);
    row(c, 454, ['SWAP', 'FCR', 'TEST', '*DTE', 'DCLT']);
    word(c, d.load ? 'LOAD COMPLETE' : 'DTC READY', 240, 100);
    ['MPD', 'COMM', 'INV', 'PROF', 'CMDS', 'STPT'].forEach((s, i) => word(c, s, i % 2 ? 330 : 150, 170 + Math.floor(i / 2) * 70, { box: d.load }));
  },
  hsd(c, d) {
    row(c, 28, ['DEP', 'DCPL', 'NORM', '', 'CNTL']);
    row(c, 454, ['SWAP', 'SMS', '*HSD', '', 'DCLT']);
    [['\u25b3', 104], ['60', 128], ['\u25bd', 152]].forEach(([s, y]) => word(c, s, 22, y));
    word(c, 'XMT', 446, 92, { px: 17 }); word(c, d.tndl ? 'TNDL' : 'OFF', 446, 112, { px: 17 });
    word(c, 'FR', 452, 300); word(c, 'ON', 452, 322);
    c.save(); c.translate(240, 300);
    c.strokeStyle = BLUE; c.lineWidth = 1.6;
    for (const r of [60, 120, 180]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
    c.rotate(-d.hdg * RAD);
    line(c, [0, -180], [0, -194]);
    const P = [[-20, 70], [70, -60], [-54, -104], [-26, -188]];
    c.strokeStyle = INK; c.lineWidth = 2; line(c, ...P);
    c.fillStyle = INK; P.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); });
    c.restore();
    c.strokeStyle = CYAN; c.lineWidth = 2; line(c, [240, 288], [240, 318]); line(c, [228, 300], [252, 300]);
    line(c, [240, 300], [66, 190]); line(c, [240, 300], [414, 190]);
  },
  sms(c, d) {
    row(c, 28, ['AAM', '', 'INV', '', 'CNTL']);
    row(c, 454, ['SWAP', '*SMS', 'HSD', '', 'DCLT']);
    word(c, 'SLAVE', 40, 200, { px: 17 }); word(c, d.wpn, 440, 200, { px: 17 }); word(c, (4 - d.shots) + ' ' + d.wpn, 420, 120, { px: 17 });
    word(c, d.arm ? 'RDY' : 'SAF', 240, 404, { box: d.arm });
    word(c, '51 GUN', 60, 100, { px: 17 });
    [[2, 110, 330], [8, 370, 330], [1, 70, 360], [9, 410, 360]].slice(0, Math.max(1, 4 - d.shots)).forEach(([n, x, y], i) => word(c, String(n), x, y, { box: i === 0 }));
  },
};
/* ---------------- a multifunction display ---------------- { id, view, side:'l'|'r', name, corners } */
export const mfd = g => ({ id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...boxOf(g.corners),
  data(S) {
    if (!mfdOn(S)) return { on: 0 };
    const dte = S.did.osbDte !== undefined && !(S.did.osbFcr > S.did.osbDte), p = g.side === 'l' ? dte ? 'dte' : 'fcr' : S.bogey ? 'sms' : 'hsd';
    const d = { on: 1, p };
    if (p === 'fcr') Object.assign(d, { sweep: Math.floor(S.t * 6) % 40, rng: S.bogey ? Math.round(S.bogey.rng * 5) / 5 : 0, lock: S.bogey && S.bogey.lock ? 1 : 0 });
    if (p === 'dte') d.load = S.load ? 1 : 0;
    if (p === 'hsd') Object.assign(d, { hdg: Math.round(S.air.hdg), tndl: S.tndl ? 1 : 0 });
    if (p === 'sms') Object.assign(d, { wpn: S.wpn, shots: S.shots, arm: S.sw.masterArm === 'arm' ? 1 : 0 });
    return d;
  },
  draw(c, d) {
    c.save();
    onto(c, g.corners, 480, 480);
    c.beginPath(); c.roundRect(0, 0, 480, 480, g.round ?? 26); c.clip();
    const s = c.createLinearGradient(0, 0, 480, 480);
    s.addColorStop(0, d.on ? '#121633' : '#0d0f13'); s.addColorStop(1, d.on ? '#070918' : '#050607');
    c.fillStyle = s; c.fillRect(0, 0, 480, 480);
    if (d.on) PAGES[d.p](c, d);
    c.restore();
  },
  read: S => !mfdOn(S) ? 'dark' : { l: S.did.osbDte !== undefined && !(S.did.osbFcr > S.did.osbDte) ? 'DTE page' + (S.load ? ', loaded' : '') : 'FCR page' + (S.bogey ? `, target at ${S.bogey.rng.toFixed(0)} nm${S.bogey.lock ? ', locked' : ''}` : ''), r: S.bogey ? `SMS page, ${S.wpn}` : 'HSD page' + (S.tndl ? ', TNDL' : '') }[g.side],
});

/* ---------------- the data entry display ----------------  { id, view, name, corners } : five lines of 25 */
const two = n => String(Math.floor(n)).padStart(2, '0');
const clock = S => { const t = 55800 + S.t; return `${two(t / 3600 % 24)}:${two(t / 60 % 60)}:${two(t % 60)}`; };
const LINES = {
  cni: S => [' UHF  305.00  STPT \u2195  1', '', ' VHF  121.00   ' + clock(S), '', ' M1 34C  7000    T   1X'],
  ins: S => [`  INS ${two(S.tm.align.t / 60)}.${Math.floor(S.tm.align.t % 60 / 6)}/${insStatus(S)} ${S.tm.align.ok ? 'RDY' : ''}`, '  LAT *N 41\u00b055.7\'*', '  LNG  E 41\u00b051.8\'', '  SALT     59FT', '  THDG  070.0\u00b0   G/S   0'],
  time: S => ['     TIME      ' + (S.tm.gps.ok ? 'GPS SYSTEM' : ''), ' SYSTEM   ' + clock(S), ' HACK     00:00:00', ' DELTA TOS 00:00:00', ' MM/DD/YY  06/01/16'],
  list: () => ['         LIST        1', ' 1DEST 2BNGO 3VIP  RINTG', ' 4NAV  5MAN  6INS  EDLNK', ' 7CMDS 8MODE 9VRP  0MISC', ''],
  dlnk: S => ['       NET STATUS     1', ` GPS TIME  ${S.gpsTime ? 'ON' : 'OFF'}`, ' NTR       OFF', ' MISSION CH    ', ` SYNC      ${S.gpsTime && S.tm.sync.ok ? 'FINE' : 'COARSE'}`],
  iff: S => [' IFF  ' + (S.sw.iffMaster === 'norm' ? 'ON  ' : 'STBY') + '  STAT', ' M1 :42  M4 :  (6)', ' M2 :6174 MC (5)  ', ' M3 :7000 OUT (7)', ''],
};
export const ded = g => ({ id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, ...boxOf(g.corners),
  data: S => ({ s: dedOn(S) ? LINES[S.ded](S).join('\n') : null }),
  draw(c, d) {
    c.save();
    onto(c, g.corners, 500, 170);
    c.fillStyle = d.s === null ? '#0a0c0d' : '#10160f'; c.fillRect(0, 0, 500, 170);
    if (d.s !== null) d.s.split('\n').forEach((s, i) => { c.font = letters(30); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#c6e23c';
      [...s].forEach((ch, k) => ch !== ' ' && c.fillText(ch, 8 + k * 19.6, 20 + i * 33)); });
    c.restore();
  },
  read: S => dedOn(S) ? LINES[S.ded](S).filter(Boolean).map(s => s.replace(/\s+/g, ' ').trim()).join(', ') : 'dark',
});
