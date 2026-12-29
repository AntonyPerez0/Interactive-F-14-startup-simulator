/* ============================================================
   F-4E · INSTRUMENTS · THE GUNSIGHT AND THE SCOPES
   What is outside, the sight's glass before it, both scopes, the lights that say what is armed, and
   the panel under them, in one picture. tools/instruments/f4e/hud-photo.py makes the photo, and takes
   off it whatever is drawn here.

   CAM is the radar boresight line, where a caged sight has its pipper: on guide page 638 the reticle
   stands there with 35 mils set, and the caged ones of pages 648, 667 and 670 fall on it when their
   pictures are laid over this one. The ring of 50 mils is 75.2 pixels across, so a degree is 26.2.

   The dials with a ball, a card or a drum are those of the front panel, laid on this photo: MAP has
   where, found by matching the two pictures. The small ones have needles of their own.
   ============================================================ */
import { art } from './fight.art.js';
import { gauges as front } from './front.js';
import { reticle } from './sight.js';
import { radarScope, rwrScope, rwrKeys, captions, AMBER, RED, GREEN } from './glass.js';
import { radarPicture, egt, flow } from '../systems.js';
import { outside } from '../../kit/outside.js';
import { angleOf } from '../../kit/dials.js';
import { text } from '../../../core/glyphs.js';

const view = 'fight', RAD = Math.PI / 180, LIT = '#7fd2ee', BONE = 'rgb(196,202,202)', DARK = 'rgb(40,40,43)';
const CAM = { x: 861, y: 134, deg: 26.2 };
const r1 = v => Math.round(v * 10) / 10;
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const inst = o => ({ view, kind: 'inst', art, ...o });

/* ---------------- outside ---------------- the combining glass is a little grey */
const PANE = [[660, 73], [684, 71], [808, 17], [984, 17], [1108, 68], [1130, 70], [1120, 216], [1073, 216], [986, 248], [804, 248], [719, 218], [670, 214]];     // its sides are behind the posts
/* The burst on guide page 660: one pale streak out of the left foot of the glass, up to him, and flashes on him */
const GUN = { from: [-1.2, -2.5], vm: 3380, rate: 100, colour: [214, 226, 222], near: .006, smoke: .55, flashes: true };
const window_ = outside({ id: 'outside_fight', view, cam: CAM, art, gun: GUN, sky: S => S.air.scene || S.air.alt > 6000 ? 'land' : 'low', glass: [{ poly: PANE, fill: 'rgba(52,60,58,.17)' }] });

/* ---------------- the reticle ---------------- seen in the glass only, so it goes where the glass ends */
const sight = reticle({ id: 'fReticle', view, art, name: 'GUNSIGHT RETICLE', box: [660, 8, 474, 244], at: [CAM.x, CAM.y], deg: CAM.deg, pane: PANE });

/* ---------------- words that light up ---------------- */
const glow = { turn: -1, ink: LIT };
const wpn = captions({ id: 'fWpnLts', view, name: 'WEAPON LIGHTS', none: 'all dark', items: [
  { lamp: 'selRadar', words: 'RADAR', at: [505.4, 559], w: 50, h: 19, px: 13.5, ...glow }, { lamp: 'selHeat', words: 'HEAT', at: [505.4, 582], w: 50, h: 19, px: 14, ...glow },
  { lamp: 'selGun', words: 'GUN', at: [505.2, 605.4], w: 50, h: 19, px: 14.5, ...glow }, { lamp: 'armLt', words: 'ARM', at: [505, 628.4], w: 50, h: 19, px: 14.5, ...glow, ink: AMBER }] });
const inRange = captions({ id: 'fInRange', view, name: 'IN RANGE LIGHT', none: 'dark', items: [{ lamp: 'inRange', words: 'IN|R|A|N|G|E', at: [726.4, 428], w: 34, h: 80, px: 13.5, ink: LIT }] });
const msl = captions({ id: 'fMsl', view, name: 'MISSILE STATUS LIGHTS', none: 'all dark', items: [
  ...[[1, 628.4, 978], [2, 648.4, 977.4], [3, 754.4, 973.6], [4, 772, 973]].map(([n, x, y]) => ({ lamp: 'heat' + n, words: 'H|E|A|T', at: [x, y], w: 13, h: 31, px: 8.6, ink: LIT })),
  { lamp: 'rdr4', words: 'RDR', at: [678.4, 967.4], w: 32, h: 13, px: 9.8, ink: LIT }, { lamp: 'rdr3', words: 'RDR', at: [678.8, 984], w: 32, h: 13, px: 9.8, ink: LIT },
  { lamp: 'rdr6', words: 'RDR', at: [720.8, 966.4], w: 32, h: 13, px: 9.8, ink: LIT }, { lamp: 'rdr7', words: 'RDR', at: [720.8, 983.2], w: 32, h: 13, px: 9.8, ink: LIT },
  { lamp: 'clTk', words: 'CL||TK', at: [697.6, 1045], w: 24, h: 42, px: 10.5, ink: LIT }] });
msl.read = S => ['heat1', 'heat2', 'rdr4', 'rdr3', 'rdr6', 'rdr7', 'heat3', 'heat4', 'clTk'].filter(k => S.caution[k]).map(k => k === 'clTk' ? 'CL TK' : k.startsWith('heat') ? 'HEAT ' + k[4] : 'RDR').join(', ') || 'all dark';
const others = captions({ id: 'cautions_fight', view, name: 'WARNING LIGHTS', deco: true, items: [
  { lamp: 'wheels', words: 'WHEELS', at: [611, 336.4], w: 62, h: 20, px: 13, ink: RED },
  { lamp: 'masterCaution', words: 'MASTER|CAUTION', at: [1259.6, 662], w: 58, h: 26, px: 10.5 },
  { lamp: 'fireL', words: 'FIRE|OVERHT', at: [1229.6, 709.6], w: 58, h: 38, px: 13, ink: RED }, { lamp: 'fireR', words: 'FIRE|OVERHT', at: [1295.4, 708], w: 58, h: 38, px: 13, ink: RED }] });

/* the range the scopes are set to, over the front one */
const range = S => { const p = radarPicture(S, 'front'); return p.on ? p.range : 0; };
const rangeLts = { ...captions({ id: 'fRangeLts', view, name: 'SCOPE RANGE LIGHTS', items: [[5, 1131, 333.4], [10, 1162, 331.6], [25, 1200, 329.4], [50, 1233, 327.4]].map(([nm, x, y]) => ({ lamp: S => range(S) === nm, words: String(nm), at: [x, y], w: 30, h: 21, px: 21, turn: -3, ink: GREEN })) }),
  read: S => { const r = range(S); return !r ? 'dark' : r > 50 ? `dark: ${r} nm has no light` : r + ' nm'; } };

/* SHOOT: on either side of the glass, S H O O T under each other in red and white (guide page 711), and the big lamp on the right of the canopy frame. The one over the
   windscreen is above the edge of the picture */
const frame = (id, x, y, more) => inst({ id, name: 'SHOOT LIGHT', x: x - 15, y: y - 32, w: 30, h: 64, ...more, data: S => ({ on: S.power && S.caution.shoot ? 1 : 0 }),
  draw(c, d) {
    if (!d.on) return;
    c.save(); c.translate(x, y); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 11.6px Arial,Helvetica,sans-serif'; c.shadowBlur = 4;
    [...'SHOOT'].forEach((s, i) => { c.fillStyle = c.shadowColor = i % 2 ? '#fff' : 'rgb(248,70,84)'; c.fillText(s, 0, (i - 2) * 10.2); }); c.restore();
  },
  read: S => S.power && S.caution.shoot ? 'lit' : 'dark' });
const shoot = inst({ id: 'shootRail_fight', deco: true, name: 'SHOOT LIGHT', x: 1782, y: 338, w: 106, h: 102, data: S => ({ on: S.power && S.caution.shoot ? 1 : 0 }),
  draw(c, d) {
    if (!d.on) return;
    c.save(); c.shadowColor = 'rgba(150,255,190,.95)'; c.shadowBlur = 16; const g = c.createLinearGradient(1815, 356, 1840, 424); g.addColorStop(0, '#d9ffe6'); g.addColorStop(1, '#a6f3c2');
    c.fillStyle = g; path(c, [[1801, 363], [1831, 354], [1868, 416], [1840, 422.6]]); c.fill(); c.restore();
  },
  read: S => S.power && S.caution.shoot ? 'lit' : 'dark' });

/* a station that is picked is lit from behind, and says ARM below when MASTER ARM is up. Guide page 646 */
const sta = inst({ id: 'fSta', name: 'STATION LIGHTS', x: 448, y: 855, w: 44, h: 40, data: S => { const on = S.power && S.sw.gunSta === 'on'; return { on: on ? 1 : 0, arm: on && S.sw.masterArm === 'arm' ? 1 : 0 }; },
  draw(c, d) {
    if (!d.on) return;
    c.save(); c.translate(468.6, 0); c.rotate(-.004);
    c.fillStyle = 'rgba(150,240,150,.72)'; c.shadowColor = 'rgba(130,240,140,.8)'; c.shadowBlur = 5; c.fillRect(-17.4, 859.4, 34.8, 16); c.shadowBlur = 0;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 13px Arial,Helvetica,sans-serif'; c.fillStyle = 'rgb(20,34,22)'; c.fillText('GUN', 0, 868);
    if (d.arm) { c.font = '700 12.5px Arial,Helvetica,sans-serif'; c.fillStyle = AMBER; c.shadowColor = AMBER; c.shadowBlur = 3; c.fillText('ARM', 0, 884.6); }
    c.restore();
  },
  read: S => S.power && S.sw.gunSta === 'on' ? 'GUN' + (S.sw.masterArm === 'arm' ? ', ARM' : '') : 'none' });

/* ============================================================
   THE FRONT PANEL'S OWN DIALS, LAID ON THIS PHOTO
   [a, c, e, b, d, f] turns a place on the photo "front" into one on this. Its faces stay behind (they are in this
   photo, clean), but for the ones named; `clip` keeps to the glass of the dial, and it is in the shade here.
   ============================================================ */
const MAP = {
  asi: [.6462, .0196, 89.66, -.0153, .6249, 573.37], adi: [.5935, .0423, 137.03, -.0505, .6602, 588.74], alt: [.5165, .0461, 249.05, -.0228, .5573, 601.19], aoaG: [.6497, .0232, 85.15, -.044, .6351, 597.15],
  hsi: [.6279, .0686, 65.78, -.0806, .6432, 645.22], vvi: [.5295, .0277, 237.51, -.0535, .5758, 648.5], sai: [.5523, .052, 183.52, -.0868, .6141, 677.27], radAltG: [.7103, .006, 39.25, -.0257, .6409, 576.45] };
function laid(id, name, { faces = [], clip, dim = .27, under, over, ...more } = {}) {
  const g = front.find(f => f.id === id), [a, c1, e, b, d1, f] = MAP[id], at = (x, y) => [a * x + c1 * y + e, b * x + d1 * y + f];
  const P = [at(g.x, g.y), at(g.x + g.w, g.y), at(g.x, g.y + g.h), at(g.x + g.w, g.y + g.h)], X = P.map(p => p[0]), Y = P.map(p => p[1]), x = Math.floor(Math.min(...X)), y = Math.floor(Math.min(...Y));
  const box = { x, y, w: Math.min(1920, Math.ceil(Math.max(...X))) - x, h: Math.min(1080, Math.ceil(Math.max(...Y))) - y };
  return { ...g, view, id: name, ...box, ...more,
    draw(c, d, A) {
      const B = Object.create(A, { face: { value: k => faces.includes(k) && A.face(k) } });
      c.save(); if (clip) { path(c, clip); c.clip(); }
      c.transform(a, b, c1, d1, e, f); g.draw(c, d, B); if (over) over(c); c.restore();
      c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(38,44,54,${dim})`; c.fillRect(box.x, box.y, box.w, box.h);
      c.globalCompositeOperation = 'destination-over'; if (under) under(c, d); c.restore();
    } };
}
const round = (x, y, r, ry = r) => Array.from({ length: 48 }, (_, i) => [x + r * Math.cos(i * 7.5 * RAD), y + ry * Math.sin(i * 7.5 * RAD)]);
/* the card of the HSI was photographed in the sun: darker, with its figures as they are */
const card = c => { c.beginPath(); c.ellipse(1252, 769, 112.8, 110, 0, 0, 7); c.moveTo(1337.2, 769); c.ellipse(1252, 769, 85.2, 83.2, 0, 0, 7); c.clip('evenodd'); c.globalCompositeOperation = 'color-burn'; c.fillStyle = 'rgb(214,214,228)'; c.fillRect(1130, 650, 244, 240); };
/* the radar altimeter shows its OFF flag in the photo */
const noFlag = (c, d) => { if (d.on) { c.fillStyle = DARK; c.fillRect(522.6, 783, 19, 9.4); } };

/* ---------------- the engine dials, true airspeed and fuel ---------------- */
const FF = { L: [[0, -1.2], [1000, 78.5], [2000, 159.6], [3000, 237], [5000, 257.7], [8000, 288.8], [12000, 329.4]], R: [[0, -.6], [1000, 78], [2000, 160], [3000, 237], [5000, 258], [8000, 289.5], [12000, 330.2]] };
const RPM = [[0, -2.8], [10, 22.5], [20, 49], [30, 76.5], [40, 105.3], [50, 134], [60, 162], [70, 188.8], [80, 215], [90, 240], [100, 264.8], [108, 285]];
const EGT = [[0, 103], [200, 155], [400, 203], [600, 249], [800, 299], [1000, 350], [1200, 396]];
const hand = (c, x, y, a, r0, r, w = 2.6) => { c.save(); c.translate(x, y); c.rotate(a * RAD); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 2; c.fillStyle = BONE; path(c, [[-w, -r0], [w, -r0], [.8, -r], [-.8, -r]]); c.fill(); c.restore(); };
const small = (id, name, [x, y], value, scale, sub) => inst({ id, name, deco: true, x: x - 48, y: y - 48, w: 96, h: 96, data: S => { const v = value(S); return { a: r1(angleOf(scale, v)), u: sub ? r1(v % 10 * 36) : 0 }; }, smooth: { a: 5 },
  draw(c, d) { if (sub) hand(c, ...sub, d.u, -2, 7, 1); hand(c, x, y, d.a, 13, 33); } });
const engine = ['L', 'R'].flatMap((k, i) => { const side = ['LEFT', 'RIGHT'][i];
  return [small('ff' + k + '_fight', side + ' FUEL FLOW', [[1251, 790.5], [1361.5, 787.5]][i], S => flow(S, k), FF[k]),
    small('rpm' + k + '_fight', side + ' RPM', [[1253, 888.5], [1364.5, 884]][i], S => S.eng[k].n2, RPM, [[1234, 873.4], [1344.4, 869]][i]),
    small('egt' + k + '_fight', side + ' EGT', [[1256.5, 1000.5], [1367, 994]][i], S => egt(S, k), EGT)]; });
const figures = (c, s, X, y, h) => [...s].forEach((n, i) => text(c, n, X[i], y, { h, align: 'center', color: 'rgb(132,137,138)', width: 1.1 }));
const tas = inst({ id: 'tas_fight', name: 'TRUE AIRSPEED', deco: true, x: 392, y: 636, w: 48, h: 22, data: S => ({ v: S.power ? Math.round(S.air.tas || 0) : 0 }), draw(c, d) { figures(c, String(d.v).padStart(4, '0').slice(-4), [399.6, 410.6, 421.4, 431.4], 647, 8.6); } });
const TAPE = [[0, -90], [1000, -74], [2000, -58], [3000, -41], [4000, -24.6], [5000, -6], [6000, 11.6], [7000, 30.6], [8000, 50]];
const fuel = inst({ id: 'fuel_fight', name: 'FUEL QUANTITY', deco: true, x: 1324, y: 636, w: 94, h: 62, data: S => ({ t: S.power ? Math.round(S.fuel / 10) : 0 }), smooth: { t: 3 },
  draw(c, d) {
    const at = a => (a - 90) * RAD, end = angleOf(TAPE, Math.min(8000, d.t * 6.17)), O = [1370.5, 680];
    c.strokeStyle = 'rgb(112,117,119)'; c.lineWidth = 1; c.lineCap = 'butt';
    for (let v = 0; v <= 7000; v += 200) { const a = at(angleOf(TAPE, v)), r0 = v % 1000 ? 36 : 34.6; c.beginPath(); c.moveTo(O[0] + r0 * Math.cos(a), O[1] + r0 * Math.sin(a)); c.lineTo(O[0] + 38.6 * Math.cos(a), O[1] + 38.6 * Math.sin(a)); c.stroke(); }
    if (end > -89) { c.strokeStyle = 'rgb(158,163,164)'; c.lineWidth = 3.6; c.beginPath(); c.arc(...O, 37, at(-90), at(end)); c.stroke(); }
    figures(c, String(Math.round(d.t)).padStart(4, '0').slice(-4), [1351, 1362.4, 1374.2, 1385.6], 685.6, 8.8);
  } });

export const gauges = [
  window_, sight,
  radarScope({ id: 'fScope', view, seat: 'front', name: 'RADAR SCOPE' }), rwrScope({ id: 'fRwr', view, name: 'RADAR WARNING SCOPE (RWR)' }), rwrKeys({ id: 'fRwrKeys', view, name: 'RWR BUTTON LIGHTS' }),
  wpn, inRange, shoot, frame('fShoot', 1244.6, 184.4), frame('shootL_fight', 544, 186, { deco: true }), msl, sta, rangeLts, others,
  laid('asi', 'fAsi', { clip: round(697, 741, 67, 66) }), laid('alt', 'fAlt'), laid('aoaG', 'fAoa'), laid('adi', 'fAdi'),
  laid('hsi', 'fHsi', { faces: ['hsiRing'], dim: .2, over: card }), laid('vvi', 'vvi_fight', { deco: true }), laid('sai', 'sai_fight', { deco: true }), laid('radAltG', 'radAlt_fight', { deco: true, under: noFlag }),
  ...engine, tas, fuel,
];
