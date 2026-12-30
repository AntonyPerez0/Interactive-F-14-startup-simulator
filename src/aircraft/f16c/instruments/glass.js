/* ============================================================
   F-16C · THE GLASS
   The pages of the two MFDs and the lines of the data entry display, for every
   photo they can be seen in. A photo gives the corners of the glass; the page is
   drawn on a square of 480 (or lines of 25 letters) and laid into them. The radar and stores pages
   were measured on the pictures of pages 531 to 570 of Chuck's guide. `big` is how much larger the
   letters are where the glass is small.
   ============================================================ */
import { pageData, pageRead } from '../strike.js';
import { insStatus, mfd as mfdOn, ded as dedOn, mode, typeOf, left, station, round, armed, radarOn, target, zone, countdowns, steering, inbound, TYPES, GUN, seeker, fromBull } from '../systems.js';
import { azOf, elOf, aspect, closure } from '../../kit/fight.js';
import { tableLines } from '../harm.js';
import { placeLines } from '../jsow.js';
import { inPicture, mapPicture, podPicture, seekerPicture } from '../../kit/sensors.js';
import { text } from '../../../core/glyphs.js';

const RAD = Math.PI / 180, INK = '#e4e6ea', BLUE = '#2d74d6', CYAN = '#37c6dc', GOLD = '#e2cf56', GREEN = '#35b552', PINK = '#a02cb0';
const letters = px => `700 ${px}px "DejaVu Sans Mono","Roboto Mono",Menlo,Consolas,monospace`;
/* corners: top left, top right, bottom left, of the glass, in the photo */
const onto = (c, [[x, y], [rx, ry], [bx, by]], w, h) => c.transform((rx - x) / w, (ry - y) / w, (bx - x) / h, (by - y) / h, x, y);
const boxOf = ([[x, y], [rx, ry], [bx, by]]) => { const X = [x, rx, bx, rx + bx - x], Y = [y, ry, by, ry + by - y], x0 = Math.floor(Math.min(...X)), y0 = Math.floor(Math.min(...Y));
  return { x: x0, y: y0, w: Math.ceil(Math.max(...X)) - x0, h: Math.ceil(Math.max(...Y)) - y0 }; };
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
let BIG = 1;                                              // set for the page that is being drawn
/* x, y the middle of it, or of its left or right end */
function word(c, s, x, y, { h = 14.5, ink = INK, box = false, align = 'center', frame = false } = {}) {
  s = String(s).trim() ? String(s) : ''; if (!s) return;
  const H = h * BIG, w = H * (BIG > 1 ? .56 : .64), gap = H * (BIG > 1 ? .2 : .26), wide = s.length * (w + gap) - gap, x0 = align === 'left' ? x : align === 'right' ? x - wide : x - wide / 2;
  c.save(); if (box) { c.fillStyle = ink; c.fillRect(x0 - 3, y - H / 2 - 3, wide + 6, H + 6); }
  c.strokeStyle = box ? '#05060a' : ink; text(c, s, x0, y - H / 2, { h: H, w, gap, width: H * (BIG > 1 ? .135 : .115) });
  if (frame) { c.lineWidth = 1.6; c.strokeRect(x0 - 3.5, y - H / 2 - 3.5, wide + 7, H + 7); } c.restore();
}
/* the five words along the top and the bottom, where the buttons are */
const COL = [94, 167, 239, 311, 383];
const row = (c, y, list) => list.forEach((s, i) => s && word(c, s.replace('*', ''), COL[i], y, { box: s[0] === '*' }));
/* the frame round the page the stick works, broken where there is a word */
function frame(c, on) {
  c.strokeStyle = INK; c.lineWidth = 1.8;
  const L = [[19, 20, 66, 20], [122, 20, 140, 20], [195, 20, 208, 20], [270, 20, 282, 20], [340, 20, 356, 20], [412, 20, 459, 20], [459, 20, 459, 455], [19, 455, 66, 455], [122, 455, 144, 455], [188, 455, 208, 455], [268, 455, 280, 455], [338, 455, 354, 455], [412, 455, 459, 455], [19, 20, 19, 96], [19, 170, 19, 218], [19, 256, 19, 290], [19, 326, 19, 336], [19, 436, 19, 455]];
  if (on) L.forEach(([a, b, x, y]) => line(c, [a, b], [x, y]));
}
const tri = (c, x, y, w, h) => { c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x + w / 2, y + h / 2); c.lineTo(x - w / 2, y + h / 2); c.closePath(); c.stroke(); };

/* ---------------- the radar page ---------------- */
const X0 = 237, PER = 3.67, FOOT = 420, TALL = 363;        // straight ahead, a degree, no range, and the whole scale
function radarData(S) {
  const R = S.r, m = mode(S), acm = m === 'dgft', b = target(S), on = radarOn(S), z = zone(S), k = steering(S), scale = acm ? b && b.rng < 5 ? 5 : 10 : R.rng, one = v => Math.round(v * 10) / 10;
  const d = { live: on ? 1 : 0, off: S.sw.fcrPwr === 'on' ? 0 : 1, acm: acm ? { 20: '20', 60: '60', bore: 'BORE', norad: '20' }[R.sub] : '', mode: R.mode.toUpperCase(), rng: scale, az: R.stt || acm ? 6 : R.bug >= 0 && R.mode === 'tws' ? 2 : R.az, bar: R.bug >= 0 && R.mode === 'tws' && !R.stt ? 3 : acm && R.sub === 'bore' ? 1 : 4,
    bull: 0, soi: R.soi === 'fcr' || acm ? 1 : 0, bank: Math.round(S.air.bank), pitch: Math.round(S.air.pitch), rdy: armed(S) && m !== 'nav' ? 1 : 0, stt: R.stt ? 1 : 0, foes: [] };
  { const f = b ? fromBull(S, azOf(S, b), b.rng) : acm ? fromBull(S) : fromBull(S, R.cur.x, R.cur.r); d.bull = String(f.brg).padStart(3, '0') + ' ' + Math.round(f.nm); }      // where the cursor is from the bullseye, or he
  const lim = d.az === 2 ? 25 : d.az * 10, wave = Math.abs((S.t / 1.3 + 1) % 4 - 2) - 1;
  d.ant = !on ? 0 : b ? one(azOf(S, b)) : Math.round(wave * lim / 2) * 2; d.elev = b && on ? one(elOf(S, b) - 0) : 0; d.mid = b && R.mode === 'tws' && !R.stt ? Math.round(azOf(S, b)) : 0;
  if (!on) return d;
  if (!acm && !R.stt) { const up = Math.tan(5.4 * RAD) * R.cur.r * 6.076; d.cur = [one(R.cur.x), one(R.cur.r), Math.max(0, Math.round(S.air.alt / 1000 + up)), Math.round(S.air.alt / 1000 - up)]; }
  S.fight.foes.forEach((f, i) => {
    const p = R.p[i], bug = i === R.bug; if (f.gone !== null || !(p || bug)) return;
    d.foes.push({ x: one(bug ? azOf(S, f) : p.az), r: one(bug ? f.rng : p.r), a: Math.round((bug ? f.alt : p.alt) / 1000), k: bug ? 'bug' : R.mode === 'rws' || p.n < 2 ? 'hit' : p.sys ? 'sys' : 'track', shot: inbound(S, i) ? (inbound(S, i).t < inbound(S, i).go || Math.floor(S.t * 3) % 2 ? 1 : 0) : 0 });
  });
  if (b) { const hdg = ((b.hdg % 360) + 360) % 360; Object.assign(d, { say: [String(Math.round(aspect(S, b) / 10)), String(Math.round(hdg / 10) * 10 % 360).padStart(3, '0'), String(Math.round(b.v / 10) * 10), Math.round(closure(S, b)) + 'K'], close: Math.round(closure(S, b) / 10) * 10, at: one(b.rng) }); }
  if (z) d.zone = [z.aero, z.turn, z.pit || 0, z.min].map(one);
  if (k) d.steer = [k.big, Math.round(k.x * 20) / 20];
  d.left = countdowns(S);
  return d;
}
function fcr(c, d) {
  frame(c, d.soi);
  row(c, BIG > 1 ? 28 : 31, d.off ? ['OFF', '', 'NORM', 'OVRD', 'CNTL'] : [d.acm ? 'ACM' : 'CRM', d.acm || d.mode, 'NORM', 'OVRD', 'CNTL']);
  row(c, BIG > 1 ? 455 : 444, ['SWAP', '*FCR', 'FLCS', 'TEST', 'DCLT']);
  const G = BIG > 1 ? 11.5 : 8, lead = BIG > 1 ? 32 : 26;
  const cy = r => FOOT - Math.min(1, r / d.rng) * TALL, cx = a => X0 + a * PER;
  if (!d.acm) { c.strokeStyle = INK; c.lineWidth = 1.7; tri(c, 38, 110, 24, 15); c.save(); c.translate(0, 312); c.scale(1, -1); tri(c, 38, 156, 24, 15); c.restore(); }
  word(c, d.rng, 38, 133);
  c.strokeStyle = CYAN; c.lineWidth = 1.7;
  for (let i = 0; i < 6; i++) line(c, [63, 129 + i * 36.2], [i === 3 ? 84 : 77, 129 + i * 36.2]);
  const e = 238 - d.elev * 1.5; line(c, [57, e - 6], [57, e + 6]); line(c, [47, e], [57, e]);
  word(c, 'A', lead, 238 - G); word(c, d.az, lead, 238 + G); word(c, d.bar, lead, 308 - G); word(c, 'B', lead, 308 + G); word(c, d.bull, 24, 346, { align: 'left', h: BIG > 1 ? 11.5 : 13 }); word(c, 'M4', 24, 370, { align: 'left', h: 13 });
  word(c, 'CONT', 456, 119, { align: 'right' });
  c.strokeStyle = GREEN; c.lineWidth = 1.8; for (const y of [134, 242, 349]) line(c, [446, y], [457, y]);
  c.strokeStyle = CYAN; c.lineWidth = 1.7; for (let i = -3; i <= 3; i++) line(c, [cx(i * 10), 418], [cx(i * 10), 430]);
  line(c, [cx(d.ant) - 6, 433], [cx(d.ant) + 6, 433]); line(c, [cx(d.ant), 433], [cx(d.ant), 443]);
  line(c, [26, 425], [34, 425], [38, 434], [43, 419], [47, 434], [51, 425], [59, 425]); line(c, [38, 410], [38, 442]);
  word(c, 'ALL', 92, 426, { h: BIG > 1 ? 11.5 : 13 }); if (d.rdy) word(c, 'RDY', X0, BIG > 1 ? 421 : 423, { h: BIG > 1 ? 12.5 : 14.5 });
  /* the horizon, and the edges of the search */
  c.save(); c.translate(X0, 245 + d.pitch * .8); c.rotate(-d.bank * RAD); c.strokeStyle = BLUE; c.lineWidth = 1.8; line(c, [-110, 7], [-110, 0], [-20, 0]); line(c, [20, 0], [110, 0], [110, 7]); c.restore();
  if (!d.live) return;
  if (!d.stt && !d.acm && d.az < 6) { c.strokeStyle = CYAN; c.lineWidth = 1.8; for (const s of [-1, 1]) line(c, [cx(d.mid + s * (d.az === 2 ? 25 : d.az * 10)), 57], [cx(d.mid + s * (d.az === 2 ? 25 : d.az * 10)), 418]); }
  for (const f of d.foes) {
    const x = cx(f.x), y = cy(f.r);
    if (f.k === 'hit') { c.fillStyle = c.strokeStyle = '#f4f4f4'; c.fillRect(x - 5, y - 5, 10, 10); c.lineWidth = 2; line(c, [x, y], [x, y + 13]); continue; }
    c.strokeStyle = c.fillStyle = GOLD; c.lineWidth = 1.8;
    if (f.k === 'track') c.fillRect(x - 6, y - 6, 12, 12); else c.strokeRect(x - 6, y - 6, 12, 12);
    line(c, [x, y + (f.k === 'bug' ? 11 : 6)], [x, y + 17]);
    if (f.shot) c.fillRect(x - 6, y - 12, 12, 6);
    if (f.k === 'bug') { c.beginPath(); c.arc(x, y, 12, 0, 7); c.stroke(); c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { c.save(); c.translate(x, y); c.rotate(i * 90 * RAD); c.beginPath(); c.moveTo(0, 0); c.lineTo(-4.4, -7.5); c.lineTo(4.4, -7.5); c.closePath(); c.fill(); c.restore(); } }
    word(c, f.a, x, y + 26, { ink: GOLD });
  }
  if (d.cur) { const x = cx(d.cur[0]), y = cy(d.cur[1]); c.strokeStyle = INK; c.lineWidth = 1.8; line(c, [x - 14, y - 13], [x - 14, y + 13]); line(c, [x + 14, y - 13], [x + 14, y + 13]); word(c, String(d.cur[2]).padStart(2, '0'), x + 19, y - 12, { align: 'left', h: 13 }); word(c, String(Math.max(0, d.cur[3])).padStart(2, '0'), x + 19, y + 13, { align: 'left', h: 13, ink: CYAN }); }
  if (d.steer) { c.strokeStyle = INK; c.lineWidth = 1.8; const R = 56 * d.steer[0]; c.beginPath(); c.arc(X0, 241, R, 0, 7); c.stroke(); c.beginPath(); c.arc(X0 + d.steer[1] * 13, 247, 4.2, 0, 7); c.stroke(); }
  const Y2 = BIG > 1 ? 54 : 51;
  if (d.say) { word(c, d.say[0], 76, Y2, { align: 'right', h: 12.5 }); word(c, d.say[1], 94, Y2, { align: 'left', h: 12.5 }); word(c, d.say[2], 317, Y2, { h: 12.5 }); word(c, d.say[3], 440, Y2, { align: 'right', h: 12.5 }); }
  if (d.zone) {
    const [aero, turn, pit, min] = d.zone, y = r => 349 - Math.min(1, r / d.rng) * 215, x = 417; c.strokeStyle = INK; c.lineWidth = 1.8;
    line(c, [x, y(aero)], [x, y(turn)]); c.strokeRect(x, y(turn), 16, Math.max(1, y(min) - y(turn))); c.beginPath(); c.moveTo(x + 3, y(aero)); c.lineTo(x + 15, y(aero) - 5); c.lineTo(x + 15, y(aero) + 5); c.closePath(); c.stroke();
    if (pit) { c.beginPath(); c.arc(x, y(pit), 4.5, 0, 7); c.stroke(); }
    const v = y(d.at); line(c, [x - 11, v - 6], [x - 3, v], [x - 11, v + 6]); word(c, d.close, x - 15, v, { align: 'right', h: 12.5 });
    d.left.forEach((s, i) => word(c, s, x + 7, 364 + i * (BIG > 1 ? 21 : 17), { h: 13 }));
  }
}

/* ---------------- the stores page ---------------- */
function storesData(S) {
  const m = mode(S), k = typeOf(S), q = TYPES[k], n = station(S), w = S.w, gun = m === 'aam' && w.gun, side = L => L.map(i => w.load[i] ? w.load[i] === k ? i : 'M' : '-').join('');
  return { m: { aam: gun ? 'GUN' : 'AAM', dgft: 'DGFT', msl: 'MSL' }[m], gun: gun ? 1 : 0, eegs: gun || m === 'dgft' ? 1 : 0, rounds: String(Math.ceil((GUN - S.fight.gun.fired) / 10)).padStart(2, '0'), n: left(S).length, name: q.name, heat: q.group === 'MRM' ? 0 : 1,
    spot: w.spot.toUpperCase(), los: w.los.toUpperCase(), cool: w.cool ? 'COOL' : 'WARM', at: n, l: side([1, 2, 3]), r: side([7, 8, 9]), rdy: armed(S) ? 1 : 0 };
}
function sms(c, d) {
  row(c, 34, [d.m, d.eegs ? 'EEGS' : '', d.heat && !d.gun ? d.spot : '', 'INV', '']);
  row(c, 446, ['SWAP', '*SMS', d.m === 'DGFT' ? '' : 'HSD', '', 'S-J']);
  if (d.eegs) { word(c, 'SCOR', 26, 95, { align: 'left' }); word(c, 'OFF', 26, 95 + 19 * BIG, { align: 'left' }); word(c, d.rounds + 'GUN', 454, 100, { align: 'right' }); if (d.rdy) word(c, 'RDY', X0, d.gun ? 100 : 400); }
  if (d.gun) return;
  word(c, d.los, 26, 172, { align: 'left' });
  word(c, d.n + d.name, 454, 172, { align: 'right' });
  if (d.heat) word(c, d.cool, 454, 236, { align: 'right' });
  [...d.l].forEach((s, i) => word(c, s, 36 + i * 25 * (BIG > 1 ? 1.25 : 1), 376, { frame: d.at === i + 1 }));
  [...d.r].forEach((s, i) => word(c, s, 446 - (2 - i) * 25 * (BIG > 1 ? 1.25 : 1), 376, { frame: d.at === i + 7 }));
}

const PAGES = {
  fcr, sms,
  dte(c, d) {
    row(c, 34, ['', '', 'LOAD', '', '']);
    row(c, 446, ['SWAP', 'FCR', 'TEST', '*DTE', 'DCLT']);
    word(c, d.load ? 'LOAD COMPLETE' : 'DTC READY', 240, 100);
    ['MPD', 'COMM', 'INV', 'PROF', 'CMDS', 'STPT'].forEach((s, i) => word(c, s, i % 2 ? 330 : 150, 170 + Math.floor(i / 2) * 70, { box: d.load }));
  },
  hsd(c, d) {
    row(c, 31, ['DEP', 'DCPL', 'NORM', 'MSG', 'CNTL']);
    row(c, 446, ['SWAP', 'SMS', '*HSD', '', 'DCLT']);
    c.save(); c.translate(240, 322); c.lineWidth = 1.8; c.strokeStyle = PINK;
    c.save(); c.beginPath(); c.rect(-240, -270, 480, 412); c.clip(); for (const r of [94, 188, 282]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } c.restore();
    c.save(); c.rotate(-d.hdg * RAD); line(c, [0, -94], [0, -106]);
    const P = [[-20, 40], [60, -50], [-54, -94], [-26, -170]]; c.strokeStyle = c.fillStyle = INK; line(c, ...P); P.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }); c.restore();
    c.strokeStyle = CYAN; if (d.scan) { c.beginPath(); c.arc(0, 0, 188, (-90 - d.scan) * RAD, (-90 + d.scan) * RAD); c.stroke(); for (const s of [-1, 1]) line(c, [0, 0], [s * 188 * Math.sin(d.scan * RAD), -188 * Math.cos(d.scan * RAD)]); }
    line(c, [-11, 0], [11, 0]); line(c, [0, -8], [0, 22]); c.restore();
    c.strokeStyle = INK; c.lineWidth = 1.7; tri(c, 38, 112, 32, 17); c.save(); c.translate(0, 320); c.scale(1, -1); tri(c, 38, 160, 32, 17); c.restore(); word(c, '30', 38, 136);
    word(c, 'XMT', 454, 92, { align: 'right' }); word(c, d.tndl ? 'TNDL' : 'OFF', 454, 92 + 18 * BIG, { align: 'right' });
    word(c, 'FR', 454, 312, { align: 'right' }); word(c, 'ON', 454, 312 + 18 * BIG, { align: 'right' });
  },
};
/* ---------------- the pages of A-G ----------------
   strike.js has their words and where the stick is; what stands in the middle is here, by page: MIDDLE[page](c, d) */
const ROW = [98, 170, 241, 312, 383];
const beside = n => n < 6 ? [COL[n - 1], BIG > 1 ? 28 : 31] : n < 11 ? [456, ROW[n - 6], 'right'] : n < 16 ? [COL[15 - n], BIG > 1 ? 455 : 446] : [24, ROW[20 - n], 'left'];
/* What lies under everything else on a page: the video of the pod. Pages 347, 348 and 385: the arms of the cross are long as long as it follows the steerpoint and short with a track, the four corners show in WIDE
   what NARO will have, and the display makes it dark and blue */
const FILM = [19, 18, 440, 440];
const UNDER = {
  tgp(c, d) {
    if (!d.video) return; podPicture(c, FILM, d.video, { ink: '#ffffff', line: 2, cross: d.track || d.sp ? [.055, .2] : [.06, .4], brackets: d.wide ? .29 : 0, gate: false });
    c.fillStyle = 'rgba(8,12,50,.6)'; c.fillRect(...FILM);
  },
};
UNDER.fcr = (c, d) => { if (d.map) mapPicture(c, FILM, d.map, { tint: [150, 152, 156], ink: INK, line: 1.7, cursor: false, rings: 4, beam: false, blocks: d.set ? 0 : .011 }); };
/* the eye of a Maverick: an infrared one dark and blue, a camera grey. Pages 402 and 424 */
UNDER.wpn = (c, d) => { if (!d.film) return; seekerPicture(c, FILM, d.film, { cross: 0, marks: null, brackets: 0, pointer: null, grain: .7 }); c.fillStyle = d.tone ? 'rgba(5,9,34,.76)' : 'rgba(22,24,27,.5)'; c.fillRect(...FILM);
  /* whoever is hot is a bright dot in it, however small he is; and for the camera he is paler than the ground he stands on, or WB, which the guide has in every picture, could not hold him */
  for (const t of d.film.strike.things) { if (d.tone && !t.hot || t.gone !== null || ['field', 'runway'].includes(t.type)) continue; const p = inPicture(d.film, FILM, [t.n, t.e, d.film.strike.floor + 4]); if (!p) continue; const w = Math.max(d.wide ? 3.2 : 4.6, 13 * p.px), h = w * .55; c.save(); c.beginPath(); c.rect(...FILM); c.clip(); c.fillStyle = d.tone ? '#eef2f6' : '#dfe2e4'; if (d.tone) { c.shadowColor = '#cfd8e4'; c.shadowBlur = 3; } c.beginPath(); c.ellipse(p.x, p.y, w, h, 0, 0, 7); c.fill(); c.restore(); } };
/* the CBU-105, pages 370 and 371: what it has been given, one triangle for one bomb, and the two stations, the next one in a box */
function wcmd(c, d) {
  if (d.wakes) word(c, d.wakes, 303, ROW[0]); if (d.cntl) return;
  d.says.forEach((s, i) => word(c, s, 158, 148 + i * 23, { align: 'left', h: BIG > 1 ? 13 : 14.5 }));
  c.strokeStyle = INK; c.lineWidth = 1.7; tri(c, 38, 177, 33, 17);
  for (const n of d.all) word(c, n, n < 5 ? 31 : 450, n < 5 ? 382 : 376, { box: n === d.sta });
}
/* the JDAM, pages 496 to 498: what it is told, and the two stations, the next one in a box */
function jdamPage(c, d) {
  if (d.wakes) word(c, d.wakes, 303, ROW[0]); if (d.cntl) return;
  d.says.forEach((s, i) => word(c, s, 172, 147 + i * 45, { align: 'left' })); for (const n of d.sta.all) word(c, n, n < 5 ? 31 : 450, 385, { box: n === d.sta.at });
}
/* the JSOW, pages 510 and 511: one triangle, two one behind the other or two side by side; three lines that do nothing yet; and the stations */
function jsowPage(c, d) {
  if (d.wakes) { word(c, d.wakes, 303, ROW[0]); word(c, 'ALN', X0, BIG > 1 ? 421 : 415); }
  c.strokeStyle = INK; c.lineWidth = 1.7; const [w, h] = [26, 13]; for (const [x, y] of [[[40, 170]], [[40, 163.5], [40, 176.5]], [[34, 170], [60, 170]]][d.rip]) tri(c, x, y, w, h);
  ['ATK AZ 0\u00b0', 'EGEA 2000 FT', 'ROB 5.0 NM'].forEach((s, i) => word(c, s, 169, [240, 285, 329][i], { align: 'left' })); for (const n of d.sta.all) word(c, n, n < 5 ? 31 : 450, 385, { box: n === d.sta.at });
}
const MIDDLE = {
  /* page 340: rings 10 miles apart round your own jet, the way you go at the top, and the route */
  hsd(c, d) {
    const X = X0, Y = 318, per = 282 / d.out, at = ([, a, b]) => [X + b * per, Y - a * per]; c.save(); c.beginPath(); c.rect(66, 46, 330, 380); c.clip(); c.lineWidth = 1.8; c.strokeStyle = PINK; for (const r of [94, 188, 282]) { c.beginPath(); c.arc(X, Y, r, 0, 7); c.stroke(); }
    { const u = -d.hdg * RAD; line(c, [X + Math.sin(u) * 94, Y - Math.cos(u) * 94], [X + Math.sin(u) * 106, Y - Math.cos(u) * 106]); }
    c.strokeStyle = c.fillStyle = INK; if (d.route.length > 1) line(c, ...d.route.map(at)); for (const p of d.route) { const [x, y] = at(p); c.beginPath(); c.arc(x, y, 6, 0, 7); c.fillStyle = p[0] === d.at ? INK : '#07080a'; c.fill(); c.stroke(); if (p[0] === d.at && d.out > 30) { line(c, [x - 15, y], [x + 15, y]); line(c, [x, y - 15], [x, y + 15]); } }
    /* pages 449 and 456: how far a site shoots, with its number in the middle, or beside the steerpoint that is on it; and how far to the side the radar looks */
    for (const [a, b, r, s] of d.sites) { const [x, y] = at([0, a, b]); c.strokeStyle = GOLD; c.beginPath(); c.arc(x, y, r * per, 0, 7); c.stroke(); word(c, s, x - (d.route.some(q => Math.hypot(q[1] - a, q[2] - b) < 2) ? 22 : 0), y - 5, { ink: GOLD, h: 11.5 }); } if (d.out > 30) { c.strokeStyle = CYAN; for (const s of [-1, 1]) line(c, [X, Y], [X + s * 188 * Math.sin(60 * RAD), Y - 188 * Math.cos(60 * RAD)]); }
    c.restore(); c.strokeStyle = CYAN; c.lineWidth = 2; line(c, [X - 11, Y], [X + 11, Y]); line(c, [X, Y - 8], [X, Y + 22]);
    c.strokeStyle = INK; c.lineWidth = 1.7; tri(c, 38, 112, 32, 17); c.save(); c.translate(0, 320); c.scale(1, -1); tri(c, 38, 160, 32, 17); c.restore(); word(c, d.out, 38, 136);
  },
  sms(c, d) {
    if (d.pad) { const [title, v] = d.pad; word(c, 'ENTER', X0, 184); word(c, title, X0, 221); for (const x of [150, 324]) word(c, '*', x, 266, { box: true }); word(c, v, X0, 266, { box: true }); return; }
    if (d.rdy) { word(c, 'RDY', 303, ROW[0]); word(c, 'RDY', X0, BIG > 1 ? 421 : 415); } if (d.wc) wcmd(c, d.wc); if (d.jd) return jdamPage(c, d.jd); if (d.js) return jsowPage(c, d.js); if (d.sta) for (const n of d.sta.all) word(c, n, n < 5 ? 31 : 450, n < 5 ? 382 : 376, { box: n === d.sta.at }); if (d.note) word(c, d.note, 216, ROW[2], {});
  },
  /* the radar only measures: the horizon, where the beam meets the ground, and the time to the steerpoint. Page 369. With a map, pages 429 to 434: the crosshair right across it, and the T under it goes
     from side to side with the antenna; with the list of modes, page 232, neither */
  fcr(c, d) {
    if (!d.live) return; const G = BIG > 1 ? 11.5 : 8, lead = BIG > 1 ? 32 : 26, down = y => { c.save(); c.translate(0, 2 * y); c.scale(1, -1); tri(c, 38, y, 24, 15); c.restore(); };
    c.strokeStyle = INK; c.lineWidth = 1.7; if (!d.list) { tri(c, 38, 110, 24, 15); word(c, d.scale || '5', 38, 133); if (d.map) down(156); else { word(c, 'A', lead, 241 - G); word(c, '6', lead, 241 + G); } }
    c.strokeStyle = CYAN; for (let i = 0; i < 7; i++) { line(c, [60, 130 + i * 36.5], [i === 3 ? 81 : 75, 130 + i * 36.5]); line(c, [133 + i * 37, i === 3 ? 412 : 417], [133 + i * 37, 431]); }
    line(c, [42, 277], [56, 277]); line(c, [56, 271], [56, 283]); line(c, [26, 429], [34, 429], [38, 438], [43, 423], [47, 438], [51, 429], [59, 429]); line(c, [40, 412], [40, 448]);
    c.save(); c.translate(X0, 240 + Math.max(-60, Math.min(60, d.pitch * .8))); c.rotate(-d.bank * RAD); c.strokeStyle = BLUE; c.lineWidth = 1.8; line(c, [-106, 9], [-106, 0], [-14, 0]); line(c, [24, 0], [118, 0], [118, 4]); c.restore();
    word(c, d.time, d.map ? 429 : 440, BIG > 1 ? d.list ? 409 : 404 : 410, { align: 'right' }); if (d.map) return radarMap(c, d, down); if (d.list) return;
    c.fillStyle = INK; c.fillRect(X0 - 11, 275, 16, 6); c.fillRect(X0 - 6, 270, 6, 16);
    [...'BARO'].forEach((s, i) => word(c, s, 455, 72 + i * 16 * (BIG > 1 ? 1.12 : 1), { h: BIG > 1 ? 11.5 : 14 })); c.strokeStyle = INK; c.lineWidth = 1.7; for (const y of [125, 236, 355]) line(c, [424, y], [441, y]); c.beginPath(); c.moveTo(413, 117); c.lineTo(421, 125); c.lineTo(413, 133); c.lineTo(405, 125); c.fill();
  },
};
/* The crosshair, open in the middle, and closed on what is designated: a diamond. In EXP it has no ticks, and a thin cross shows where it will be on the whole map. At the left the gain of the ground under what
   moves, and under that where the crosshair is; designated: bearing, miles, and at the top right the place */
function radarMap(c, d, down) {
  const x = FILM[0] + d.map.cur.x * FILM[2], y = FILM[1] + d.map.cur.y * FILM[3], near = d.set ? 6 : 9, h = BIG > 1 ? 11.5 : 13.5, T = (s, X, Y, o) => word(c, s, X, Y, { h, align: 'left', ...o });
  c.strokeStyle = INK; c.lineWidth = 1.8; for (const s of [-1, 1]) { line(c, [x + s * near, y], [x + s * 460, y]); line(c, [x, y + s * near], [x, y + s * 460]); if (!d.thin) { line(c, [x + s * 52, y - 5], [x + s * 52, y + 5]); line(c, [x - 5, y + s * 52], [x + 5, y + s * 52]); } }
  line(c, [40, 33], [28, 33], [28, 85], [31, 85]); line(c, [41, 78], [32, 84], [41, 90]);
  { const X = X0 + d.map.beam * 190; c.strokeStyle = CYAN; c.lineWidth = 2.6; line(c, [X - 6, 432], [X + 6, 432]); line(c, [X, 432], [X, 440]); c.strokeStyle = INK; c.lineWidth = 1.7; }
  if (d.thin) { const [u, v] = [FILM[0] + d.thin[0] * FILM[2], FILM[1] + d.thin[1] * FILM[3]]; line(c, [u - 9, v], [u + 9, v]); line(c, [u, v - 9], [u, v + 9]); const y = d.yard || 7; line(c, [56, 70], [56, 62], [56 + y, 62], [56 + y, 70]); }
  if (d.gain) { tri(c, 38, 321, 24, 15); word(c, 'MAP', 40, 344, { h: BIG > 1 ? 12.5 : 14 }); down(368); } if (d.bull) T(d.bull, 25, d.gain ? 388 : 402);
  if (!d.set) return; c.fillStyle = INK; c.beginPath(); c.moveTo(x, y - 8.5); c.lineTo(x + 8.5, y); c.lineTo(x, y + 8.5); c.lineTo(x - 8.5, y); c.closePath(); c.fill();
  T(d.set.way, 32, 386); T(d.set.nm + ' NM', 32, 386 + 16.5 * (BIG > 1 ? 1.08 : 1)); d.set.at.forEach((s, i) => T(s, 434, 65 + i * 19 * (BIG > 1 ? 1.05 : 1), { align: 'right' }));
}
/* the pod: page 247 has the name of everything on it */
MIDDLE.tgp = (c, d) => {
  if (!d.video) { if (d.cold) word(c, 'NOT TIMED OUT', X0, 128); else { word(c, 'TGP', X0, 128, { h: 10 }); word(c, 'OFF', X0, 160, { h: 24 }); } return; }
  const h = BIG > 1 ? 10.5 : 12, T = (s, x, y, o) => word(c, s, x, y, { h, ...o }), step = BIG > 1 ? 15.5 : 13;
  d.at.forEach((s, i) => T(s, 181, 46 + i * (step - 2), { align: 'right', h: BIG > 1 ? 9 : 12 })); T(d.z + 'Z', 241, 58, { h: 14 }); if (d.high !== '') T(d.high, 436, 58, { align: 'right' });
  T(d.code2, 414, 142, { align: 'right' }); T('LSS', 414, 142 + step + 5, { align: 'right' }); T(d.yard, 348, 226, { ink: 'rgba(226,230,236,.75)' });
  /* with a Maverick up its stations stand in a line with the L, over the word for the track: page 401 */
  const m = !!d.sta; if (m) stationsAt(c, d.sta, 84, 412, 368, 368);
  if (d.how) T(d.how, 241, m ? 391 : 366, { h: 13 }); if (d.las) T('L', 291, m ? 368 : 366, { h: 13 }); if (d.rng && d.track) T(d.rng, 76, m ? 402 : 398, { align: 'left', h: 13 }); if (d.code) T(d.code, X0, 418, { h: 13 }); T(d.time, 430, 419, { align: 'right', h: 13 });
  c.strokeStyle = INK; c.lineWidth = 1.6; if (d.how === 'POINT') c.strokeRect(X0 + 2 - 11, 238 - 11, 22, 22);
  c.save(); c.translate(X0 + 2 + d.looks[0] * 220, 238 + d.looks[1] * 220); c.rotate(Math.PI / 4); c.strokeRect(-3.4, -3.4, 6.8, 6.8); c.restore();
  const [x, y] = [352, 92], [u, v] = d.north; line(c, [x - u * 29, y + v * 29], [x + u * 29, y - v * 29]); { const l = Math.hypot(u, v) || 1, a = u / l, b = -v / l; line(c, [x + u * 29 - a * 6 - b * 3.5, y - v * 29 - b * 6 + a * 3.5], [x + u * 29, y - v * 29], [x + u * 29 - a * 6 + b * 3.5, y - v * 29 - b * 6 - a * 3.5]); } T('N', x, y, { h: 13 });
  c.strokeStyle = CYAN; c.lineWidth = 1.7; line(c, [22, 423], [31, 423], [37, 433], [42, 418], [47, 433], [53, 423], [62, 423]); line(c, [42, 410], [42, 446]);
};
/* the numbers of the stations, the one that is up dark on a light box, and the letter of the handoff over it */
function stationsAt(c, { at, all, is }, x3, x7, y3, y7) { for (const n of all) { const [x, y] = n < 5 ? [x3, y3] : [x7, y7]; word(c, n, x, y, { box: n === at }); if (n === at && is) word(c, is, x, y - 14.5 * BIG - 4); } }
/* The Maverick, pages 402, 411 and 424. The long lines leave a gap in the middle that closes on him; the bars under it are 5, 10 and 15 degrees down, and the small cross is where the missile looks, on the same measure;
   in the wide field four corners show what the narrow one has */
MIDDLE.wpn = (c, d) => {
  if (d.harm) return harmPage(c, d.harm); if (!d.sta) return; const mx = FILM[0] + FILM[2] / 2, my = FILM[1] + FILM[3] / 2, u = FILM[2] / 2, per = u * .032;
  stationsAt(c, d.sta, BIG > 1 ? 52 : 48, 440, 388, 397);
  if (d.scale !== null) {                                                      // the range scale: nought at the lowest line
    const x = 445, y = nm => 374 - Math.min(20, nm) * 9.2; c.strokeStyle = INK; c.lineWidth = 1.8; line(c, [x + 13, y(9.5)], [x, y(9.5)], [x, y(.9)], [x + 13, y(.9)]); line(c, [x, y(0)], [x + 13, y(0)]);
    const v = y(d.scale); line(c, [x - 13, v - 6], [x - 3, v], [x - 13, v + 6]); word(c, Math.round(d.scale), x - 18, v, { align: 'right', h: 13 });
  }
  if (!d.film) { if (d.cools) word(c, 'NOT TIMED OUT', X0, 238, { h: BIG > 1 ? 17 : 20 }); return; }
  const g = d.lock ? .07 * d.shut * u : .07 * u; c.strokeStyle = INK; c.lineWidth = 2;
  line(c, [mx - u, my], [mx - g, my]); line(c, [mx + g, my], [mx + u, my]); line(c, [mx, my - u], [mx, my - g]); line(c, [mx, my + g], [mx, my + u]);
  for (const a of [5, 10, 15]) line(c, [mx - 11, my + a * per], [mx + 11, my + a * per]);
  if (d.wide) for (const s of [-1, 1]) for (const t of [-1, 1]) line(c, [mx + s * u * .44, my + t * u * .5], [mx + s * u * .5, my + t * u * .5], [mx + s * u * .5, my + t * u * .43]);
  if (!d.out) { const X = mx + Math.max(-.92 * u, Math.min(.92 * u, d.eye[0] * per)), Y = my + Math.max(-.92 * u, Math.min(.92 * u, -d.eye[1] * per)), a = u * .16; c.lineWidth = 1.6; line(c, [X - a, Y], [X + a, Y]); line(c, [X, Y - a], [X, Y + a]); }
  if (d.rdy) word(c, 'RDY', X0, BIG > 1 ? 421 : 415, { h: 16 }); word(c, d.time, 436, 422, { align: 'right', h: 12.5 });
  if (d.give) { word(c, 'HANDOFF IN PROGRESS', X0, 62, { h: 12.5 }); word(c, 'STATION ' + d.give, X0, 62 + 17 * BIG, { h: 12.5 }); }
};
/* The HARM. HAS, pages 446 to 451: the box for what is heard, the seconds of this look round, the field with its cross and the two bars of the cursor; handed over, a larger cross and nothing of the search.
   POS, pages 454 to 459: under the green line what the next one is sent to, over it the ones on their way, each in the column of its station */
/* The HAD, pages 474 to 493: rings 20 miles apart, the route, how far a HARM gets, and everybody the HTS pod has heard: yellow on the air, green when he has gone off it. Who is designated stands in a red box,
   and in a white one when he is off the air; and then there is a line under the words at the top */
MIDDLE.had = (c, { had: h }) => {
  if (!h || h.dark) return; const X = 238, Y = 336, small = BIG > 1 ? 12 : 13;
  c.save(); c.beginPath(); c.rect(21, h.line ? 64 : 42, 437, h.line ? 364 : 386); c.clip(); c.lineWidth = 1.8; c.strokeStyle = PINK; for (const r of [93, 186, 279]) { c.beginPath(); c.arc(X, Y, r, 0, 7); c.stroke(); }
  c.strokeStyle = c.fillStyle = INK; if (h.route.length > 1) line(c, ...h.route.map(p => [p[1], p[2]])); for (const [on, x, y] of h.route) { c.beginPath(); c.arc(x, y, 4.6, 0, 7); c.fillStyle = on ? INK : '#07080a'; c.fill(); c.stroke(); }
  if (h.foot) { if (h.wide) c.setLineDash([9, 7]); line(c, ...h.foot, h.foot[0]); c.setLineDash([]); }
  for (const [x, y, s, on, sel] of h.seen) { if (sel) { c.fillStyle = on ? RED : INK; c.strokeStyle = INK; const [a, b] = [14 * BIG, 10.5 * BIG]; c.fillRect(x - a, y - b, 2 * a, 2 * b); c.strokeRect(x - a, y - b, 2 * a, 2 * b); word(c, s, x, y, { ink: '#05060a', h: small }); } else word(c, s, x, y, { ink: on ? GOLD : GREEN, h: small }); }
  c.strokeStyle = CYAN; c.lineWidth = 2; line(c, [X - 9, Y], [X + 9, Y]); line(c, [X, Y - 7], [X, Y + 15]); line(c, [X - 4, Y + 11], [X + 4, Y + 11]);
  c.strokeStyle = INK; for (const s of [-1, 1]) line(c, [h.cur[0] - 10, h.cur[1] + s * 8], [h.cur[0] + 10, h.cur[1] + s * 8]); c.restore();
  if (h.line) h.line.forEach((s, i) => word(c, s, COL[i], BIG > 1 ? 51 : 50, { h: small }));
  c.strokeStyle = INK; c.lineWidth = 1.7; tri(c, 38, 112, 32, 17); c.save(); c.translate(0, 320); c.scale(1, -1); tri(c, 38, 160, 32, 17); c.restore(); word(c, 60, 38, 136);
  word(c, h.sub, 420, 414, { h: small, align: 'right' }); if (h.time) { const L = BIG > 1 ? 18 : 16; word(c, h.clock, 420, 414 - L, { h: small, align: 'right' }); word(c, h.time, 420, 414 - 2 * L, { h: small, align: 'right' }); }
};
const RED = '#d6353a';
function harmPage(c, h) {
  if (h.off || h.list) return; const low = BIG > 1 ? 421 : 417, small = BIG > 1 ? 12 : 13, T = (s, x, y, o) => word(c, s, x, y, { h: small, ...o });
  for (const n of h.sta.all) { const [x, y] = [n < 5 ? 94 : 385, low]; word(c, n, x, y, n !== h.sta.at ? {} : h.pos ? { box: true } : { frame: true }); } if (h.rdy) word(c, 'RDY', X0, low);
  if (h.pos) {
    const lead = n => n < 5 ? 82 : 356, mid = n => n < 5 ? 98 : 372, L = BIG > 1 ? 24 : 22; c.strokeStyle = GREEN; c.lineWidth = 2.2; line(c, [62, 203], [427, 203]);
    for (const w of h.ways) { word(c, w.name, mid(w.sta), 203 - L * .95); T(w.no, mid(w.sta), 203 - L * 2.05); if (w.time) word(c, w.time, lead(w.sta), 203 - L * 3.6, { align: 'left' }); }
    if (!h.sta.all.length) return; const n = h.sta.at; word(c, h.type, mid(n), 203 + L * .95, { box: true }); T(h.no, mid(n), 203 + L * 2.05); if (h.time) { word(c, h.time, lead(n), 203 + L * 4, { align: 'left' }); T(h.clock, lead(n), 203 + L * 5.05, { align: 'left' }); }
    return;
  }
  c.strokeStyle = GREEN; c.lineWidth = 2; c.strokeRect(89, 53, 304, 46); if (h.him) word(c, h.him[2].slice(0, -1), 172, 76);
  c.strokeStyle = INK; c.lineWidth = 1.8; const at = h.him && ((o) => word(c, h.him[2], h.him[0], h.him[1], { h: BIG > 1 ? 11 : 13, ...o }));
  if (h.lock) { line(c, [102, 264], [230, 264]); line(c, [250, 264], [378, 264]); line(c, [240, 127], [240, 254]); line(c, [240, 274], [240, 399]); for (const x of [102, 378]) line(c, [x, 252], [x, 276]); for (const y of [127, 399]) line(c, [228, y], [252, y]); if (at) at({ box: true }); return; }
  T(h.left, 199, 113); T('SCT-' + h.sct, 290, 113);
  const X = [240, 240, 406, 75][h.fov]; line(c, [75, 181], [406, 181]); for (let i = 0; i < 7; i++) if (i !== 3) line(c, [75 + i * 55.2, 170], [75 + i * 55.2, 192]); line(c, [X, 125], [X, 398]); for (const y of [235, 289, 344]) line(c, [Math.max(75, X - 12), y], [Math.min(406, X + 12), y]);
  c.strokeStyle = RED; c.setLineDash([19, 13]); c.strokeRect(75, 125, 331, 273); c.setLineDash([]);
  c.strokeStyle = INK; for (const s of [-1, 1]) line(c, [h.cur[0] + s * 9, h.cur[1] - 10], [h.cur[0] + s * 9, h.cur[1] + 10]); if (at) at({});
}
function ag(c, d) {
  UNDER[d.page]?.(c, d);
  if (d.hand) { frame(c, d.soi); if (!d.soi) word(c, 'NOT SOI', X0, ['fcr', 'tgp'].includes(d.page) ? 128 : d.page === 'wpn' ? 132 : 84); }
  MIDDLE[d.page]?.(c, d);
  for (const [n, w] of Object.entries(d.w)) {
    const s = String(w); if (s[0] === '~') continue; const box = s[0] === '*', [x, y, align] = beside(+n), L = (box ? s.slice(1) : s).split('|'), foot = +n > 10 && +n < 16, top = +n < 6;
    L.forEach((q, i) => word(c, q, x, y + (top ? i : foot ? i - L.length + 1 : i - (L.length - 1) / 2) * (L.length > 3 ? 15.5 : 19) * BIG, { box, align, ...(L.length > 3 ? { h: 12 } : {}) }));
  }
}
PAGES.ag = ag;
/* ---------------- a multifunction display ---------------- { id, view, side:'l'|'r', name, corners, big } */
const pageOf = (S, side) => side === 'l' ? S.did.osbDte !== undefined && !(S.did.osbFcr > S.did.osbDte) ? 'dte' : 'fcr' : mode(S) !== 'nav' ? 'sms' : 'hsd';
const says = {
  fcr(S) { const R = S.r, m = mode(S), b = target(S), n = S.fight.foes.filter((f, i) => R.p[i] && f.gone === null).length;
    return `FCR page, ${S.sw.fcrPwr !== 'on' ? 'off' : S.sw.rfSw === 'silent' ? 'silent' : m === 'dgft' ? 'ACM ' + { 20: '20', 60: '60', bore: 'BORE', norad: '20, not radiating' }[R.sub] : R.mode.toUpperCase() + `, ${R.rng} nm`}` + (b ? `, ${R.stt ? 'locked' : 'bugged'} at ${b.rng.toFixed(1)} nm` : n ? `, ${n} contact${n > 1 ? 's' : ''}` : ''); },
  sms(S) { const q = TYPES[typeOf(S)], g = mode(S) === 'aam' && S.w.gun; return g ? `SMS page, GUN, ${Math.ceil(GUN - S.fight.gun.fired)} rounds` : `SMS page, ${left(S).length} ${q.name}, station ${station(S)}, ${S.w.los.toUpperCase()}` + (seeker(S) ? `, ${S.w.spot.toUpperCase()}, ${S.w.cool ? 'COOL' : 'WARM'}` : ''); },
  dte: S => 'DTE page' + (S.load ? ', loaded' : ''),
  hsd: S => 'HSD page' + (S.tndl ? ', TNDL' : ''),
};
export const mfd = g => ({ id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...(g.near ? { near: g.near } : {}), ...boxOf(g.corners),
  data(S) {
    if (!mfdOn(S)) return { on: 0 };
    if (mode(S) === 'ag') { const d = pageData(S, g.side.toUpperCase()); return { on: 1, p: 'ag', ...d }; }
    const p = pageOf(S, g.side), d = { on: 1, p };
    if (p === 'fcr') Object.assign(d, radarData(S));
    if (p === 'dte') d.load = S.load ? 1 : 0;
    if (p === 'hsd') Object.assign(d, { hdg: Math.round(S.air.hdg), tndl: S.tndl ? 1 : 0, scan: radarOn(S) ? S.r.az * 10 : 0 });
    if (p === 'sms') Object.assign(d, storesData(S));
    return d;
  },
  draw(c, d) {
    c.save();
    onto(c, g.corners, 480, 480);
    c.beginPath(); c.roundRect(0, 0, 480, 480, g.round ?? 26); c.clip();
    const s = c.createLinearGradient(0, 0, 480, 480);
    s.addColorStop(0, d.on ? '#121633' : '#0d0f13'); s.addColorStop(1, d.on ? '#070918' : '#050607');
    c.fillStyle = g.ground || s; c.fillRect(0, 0, 480, 480);
    if (d.on) { BIG = g.big || 1; PAGES[d.p](c, d); BIG = 1; }
    c.restore();
  },
  read: S => !mfdOn(S) ? 'dark' : mode(S) === 'ag' ? pageRead(S, g.side.toUpperCase()) : says[pageOf(S, g.side)](S),
});

/* ---------------- the data entry display ----------------  { id, view, name, corners, rows } : five lines of 25, or the three of them that have anything on the first page */
const two = n => String(Math.floor(n)).padStart(2, '0');
const clock = S => { const t = 55800 + S.t; return `${two(t / 3600 % 24)}:${two(t / 60 % 60)}:${two(t % 60)}`; };
const LINES = {
  cni: S => [' UHF  305.00  STPT \u2195  ' + (S.nav.no || 1), '', ' VHF  121.00   ' + clock(S), '', ' M1 34C  7000    T   1X'],
  ins: S => [`  INS ${two(S.tm.align.t / 60)}.${Math.floor(S.tm.align.t % 60 / 6)}/${insStatus(S)} ${S.tm.align.ok ? 'RDY' : ''}`, '  LAT *N 41\u00b055.7\'*', '  LNG  E 41\u00b051.8\'', '  SALT     59FT', '  THDG  070.0\u00b0   G/S   0'],
  time: S => ['     TIME      ' + (S.tm.gps.ok ? 'GPS SYSTEM' : ''), ' SYSTEM   ' + clock(S), ' HACK     00:00:00', ' DELTA TOS 00:00:00', ' MM/DD/YY  06/01/16'],
  list: () => ['         LIST        1', ' 1DEST 2BNGO 3VIP  RINTG', ' 4NAV  5MAN  6INS  EDLNK', ' 7CMDS 8MODE 9VRP  0MISC', ''],
  man: S => ['     MAN          1 \u2195', ` WSPAN *${(S.w.key || String(S.w.wspan)).padStart(3)}FT*`, '     MBAL', '   RNG  12000FT', '   TOF   10.0SEC'],
  misc: () => ['         MISC        1', ' 1CORR 2MAGV 3OFP  R', ' 4INSM 5LASR 6GPS  E', ' 7DRNG 8BULL 9     0HARM', ''],
  harm: tableLines,
  /* a markpoint made with the pod, page 518, and a steerpoint typed in, page 704 */
  mark: S => { const p = placeLines(S, 29); return [' MARK *TGP *     29\u2195', '   LAT ' + p.lat, '   LNG ' + p.lng, ' ELEV    ' + p.elev, ' MGRS ' + p.grid]; },
  stpt: S => { const n = S.nav.no || 1, p = placeLines(S, n); return [`     STPT *${(S.w.key || String(n)).padStart(4)}*\u2195 MAN`, '  LAT  ' + p.lat, '  LNG  ' + p.lng, ' ELEV     ' + p.elev, '  TOS  00:00:00']; },
  lasr: S => ['         LASR', `  TGP CODE   *${(S.w.key || String(S.g.code)).padStart(4)}*`, '  LST CODE    1688', '', ''],
  dlnk: S => ['       NET STATUS     1', ` GPS TIME  ${S.gpsTime ? 'ON' : 'OFF'}`, ' NTR       OFF', ' MISSION CH    ', ` SYNC      ${S.gpsTime && S.tm.sync.ok ? 'FINE' : 'COARSE'}`],
  iff: S => [' IFF  ' + (S.sw.iffMaster === 'norm' ? 'ON  ' : 'STBY') + '  STAT', ' M1 :42  M4 :  (6)', ' M2 :6174 MC (5)  ', ' M3 :7000 OUT (7)', ''],
};
export const ded = g => ({ id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, ...(g.near ? { near: g.near } : {}), ...boxOf(g.corners),
  data: S => ({ s: dedOn(S) ? LINES[S.ded](S).join('\n') : null }),
  draw(c, d) {
    c.save();
    onto(c, g.corners, 500, 170);
    if (!g.bare) { c.fillStyle = d.s === null ? '#0a0c0d' : '#10160f'; c.fillRect(0, 0, 500, 170); }
    if (d.s !== null) d.s.split('\n').forEach((s, i) => { c.font = letters(30); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#c6e23c';
      [...s].forEach((ch, k) => ch !== ' ' && c.fillText(ch, 8 + k * 19.6, 20 + i * 33)); });
    c.restore();
  },
  read: S => dedOn(S) ? LINES[S.ded](S).filter(Boolean).map(s => s.replace(/\s+/g, ' ').trim()).join(', ') : 'dark',
});
