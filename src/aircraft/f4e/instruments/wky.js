/* ============================================================
   F-4E · INSTRUMENTS · THE RIGHT OF THE BACK SEAT'S PANEL
   The lower half of the radar warning scope, the g meter, turn and
   slip, the compass card with its two needles, the two speed counters,
   both RPM dials, three warning lights and the navigation switch, which
   is worked from the main panel. All of it is only there to look right:
   no checklist points at anything in this picture but the KY-28.

   Every angle was measured off the printed marks, clockwise from the
   top of the picture.
   ============================================================ */
import { art } from './wky.art.js';
import { needle } from '../../kit/needles.js';
import { rwrScope, captions, RED, AMBER } from './glass.js';
import * as own from '../systems.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const deco = g => ({ view: 'wky', kind: 'inst', deco: true, art, read: () => '', ...g });
/* f with everything turned `deg` about a point, in a plane that is seen `flat` times as high as it is wide */
function turned(c, [x, y], deg, flat, f) {
  c.save(); c.translate(x, y); c.scale(1, flat); c.rotate(deg * RAD); c.scale(1, 1 / flat); c.translate(-x, -y);
  f(); c.restore();
}
const inside = (c, [x, y, w, h], f) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); };

/* ---------------- RPM ---------------- */
/* the big needle has the whole of it, the small one goes round once in ten per cent */
const rpmDial = (id, k, name, x, scale, home) => needle({ id, view: 'wky', name, x, y: 414, w: 166, h: 176, art, face: 'rpm' + k,
  hands: [{ put: 'n' + k, home, scale, value: S => S.eng[k].n2 },
    { put: 'u' + k, home: 0, scale: [[0, 0], [110, 3960]], value: S => S.eng[k].n2 }],
  read: S => `${S.eng[k].n2.toFixed(0)} %` });
const rpmL = [[0, -1.3], [10, 25], [20, 51.7], [30, 78.6], [40, 106.4], [50, 134], [60, 161.5], [70, 188.5], [80, 216], [90, 243], [100, 269.7], [110, 296.4]];
const rpmR = [[0, -1.9], [10, 23.8], [20, 50.7], [30, 78.5], [40, 107.3], [50, 135.5], [60, 162.7], [70, 189.3], [80, 215.7], [90, 242.3], [100, 269.2], [110, 296]];

/* ---------------- the speed counters ----------------
   The figures are those of the RPM dial, which is lettered the same. The three higher wheels have the
   figure before and the one after just showing at the edges of their window; they turn over with the
   last ten of the wheel below. */
const carry = (v, p) => { const n = v / p, low = v % p; return Math.floor(n) + Math.max(0, low - p + 1); };
const counter = g => deco({ id: g.id, name: g.name, x: g.box[0], y: g.box[1], w: g.box[2], h: g.box[3],
  data: S => ({ v: Math.round(g.value(S) * 10) / 10 }), smooth: { v: 4 },
  draw(c, d, A) {
    A.face(g.face);
    const wheel = (v, x, y, pitch, sx, sy, alpha) => {
      const n = Math.floor(v), f = v - n;
      for (let k = -1; k <= 2; k++) {
        const q = 'd' + ((n + k) % 10 + 10) % 10, s = art.sprites[q];
        if (s) A.put(q, { dx: x - s[6], dy: y + (k - f) * pitch - s[7], sx, sy, alpha });
      }
    };
    inside(c, g.window, () => [1000, 100, 10].forEach((p, i) => wheel(carry(d.v, p), g.at[i], g.mid, 18.5, g.sx, g.sy, g.alpha)));
    inside(c, g.last, () => {
      wheel(d.v, g.at[3], g.mid, 17.2, g.sx * .95, g.sy * .97, g.alpha);
      const [x, y, w, h] = g.last, s = c.createLinearGradient(0, y, 0, y + h);
      s.addColorStop(0, `rgba(${g.dark},.75)`); s.addColorStop(.3, `rgba(${g.dark},.12)`); s.addColorStop(.75, `rgba(${g.dark},0)`); s.addColorStop(1, `rgba(${g.dark},.55)`);
      c.fillStyle = s; c.fillRect(x, y, w, h);
    });
  } });
const speeds = [
  counter({ id: 'gndSpd_wky', name: 'GROUND SPEED', face: 'gs', box: [652, 296, 96, 44], value: own.gndSpeed, at: [662.3, 689, 714.4, 734.6], mid: 318, sx: 1.16, sy: 1.26, alpha: .97, window: [655, 306.4, 70, 24.2], last: [725.5, 299.6, 18, 36.4], dark: '32,32,30' }),
  counter({ id: 'wTas_wky', name: 'TRUE AIRSPEED', face: 'tas', box: [840, 299, 74, 44], value: S => S.air.tas, at: [851.8, 869.9, 888, 905.4], mid: 319.8, sx: 1.03, sy: 1.2, alpha: .72, window: [842, 308.8, 57.5, 25], last: [899.5, 304, 13.5, 36.5], dark: '14,14,13' }),
];

/* ---------------- the compass card ----------------
   It lies a little deeper than the needles, so its middle is not quite theirs. 42.5 degrees was at the
   top when the picture was taken. Needle 1 points at the waypoint of the navigation computer and needle 2
   along the track; without them both lie along the dial, and the miles are covered, as in the parked jet. */
const CARD = [213.5, 430.7], HUB = [217.6, 430], FLAT = .966, WAYPOINT = 197;
const steers = S => S.rear && S.sw.wNavMode === 'navcomp' && S.sw.insPwr === 'nav';
const near = (a, b) => b + ((a - b) % 360 + 540) % 360 - 180;          // the same angle, the short way round
const compass = deco({ id: 'bdhi_wky', name: 'BEARING DISTANCE HEADING INDICATOR (BDHI)', x: 84, y: 300, w: 260, h: 262,
  data: S => { const on = steers(S), h = S.air.hdg; return { h: r1(h), a: r1(on ? near(WAYPOINT - h, 172) : 172), b: on ? 0 : 3, on: on ? 1 : 0 }; },
  smooth: { h: 5, a: 4, b: 4 },
  draw(c, d, A) {
    /* the marks first, dimmed where the shadow of the coaming falls, and the empty dial under them */
    turned(c, CARD, 42.5 - d.h, FLAT, () => {
      A.put('card'); A.put('t5');
      c.save(); c.translate(...CARD); c.rotate(-10 * RAD); c.translate(-CARD[0], -CARD[1]); A.put('t10'); c.restore();
      for (const a of [-10, -20.6]) { c.save(); c.translate(...CARD); c.rotate(a * RAD); c.translate(-CARD[0], -CARD[1]); A.put('t5'); c.restore(); }
      c.save(); c.translate(...CARD); c.rotate(28.7 * RAD); c.translate(-CARD[0], -CARD[1]); A.put('two'); c.restore();
    });
    c.save(); c.globalCompositeOperation = 'source-atop';
    const s = c.createLinearGradient(228, 316, 205, 396);
    s.addColorStop(0, 'rgba(24,25,25,.36)'); s.addColorStop(1, 'rgba(24,25,25,0)');
    c.fillStyle = s; c.fillRect(84, 300, 260, 262); c.restore();
    c.save(); c.globalCompositeOperation = 'destination-over'; A.face('bdhi'); c.restore();
    if (!d.on) {                                            // the shutter over the miles
      const g = c.createLinearGradient(247, 0, 260, 0);
      g.addColorStop(0, 'rgb(150,149,140)'); g.addColorStop(.3, 'rgb(205,203,193)'); g.addColorStop(1, 'rgb(214,212,202)');
      c.fillStyle = 'rgba(20,20,18,.55)'; c.fillRect(246.6, 391.4, 14.2, 59.2);
      c.fillStyle = g; c.fillRect(247.4, 392.2, 12.4, 57.4);
    }
    const shaft = (w, from, to, k) => { c.strokeStyle = `rgba(30,30,27,${k})`; c.lineWidth = w; c.beginPath(); c.moveTo(HUB[0], HUB[1] - from); c.lineTo(HUB[0], HUB[1] - to); c.stroke(); };
    turned(c, HUB, d.b, FLAT, () => A.put('b2'));
    turned(c, HUB, d.a, FLAT, () => { shaft(1.2, 5, 62, .45); shaft(1.2, -5, -66, .45); });
    turned(c, HUB, d.a - 153.6, FLAT, () => A.put('b1'));
    A.put('hub');
  } });

/* ---------------- g ----------------
   Three needles on one pivot. The two that stay at the most and the least so far were reset. */
const G = [[-4, 156.5], [-3, 179.3], [-2, 203.3], [-1, 227], [0, 249], [1, 271], [2, 293], [3, 314], [4, 335.5], [5, 358.5], [6, 382.3], [7, 406.5], [8, 430], [9, 452.5], [10, 473]];
const gMeter = { ...needle({ id: 'g_wky', view: 'wky', name: 'ACCELEROMETER', x: 0, y: 36, w: 142, h: 154, art, face: 'g',
  hands: [{ put: 'gN', home: 81.5, scale: G, value: () => 1 }, { put: 'gN', home: 81.5, scale: G, value: S => S.air.g }] }), deco: true };

/* ---------------- turn and slip ----------------
   A turn that takes four minutes puts the needle on the mark beside the middle. The ball stays in the middle. */
const turnRate = S => S.air.ias < 40 ? 0 : 1091 * Math.tan(clamp(S.air.bank, -75, 75) * RAD) / Math.max(S.air.tas, 80);
const turnSlip = deco({ id: 'turn_wky', name: 'TURN AND SLIP', x: 262, y: 40, w: 100, h: 144,
  data: S => ({ a: r1(S.rear ? clamp(turnRate(S) * 7.3, -14, 14) : 0) }), smooth: { a: 4 },
  draw(c, d, A) { A.face('turn'); inside(c, [262, 40, 100, 57], () => { c.translate(309.6, 48); c.scale(1, 1.06); c.translate(-309.6, -48); A.put('turnN', { rot: d.a + 13.7 }); }); A.put('ball', { dx: -7.4 }); } });

/* ---------------- the navigation switch ----------------
   Down in the photo. The lever leans out to the lower right even in the middle, because it stands up from the panel. */
const FOOT = [553, 295.5], KNOB = [565, 320.6];
const TIPS = { navcomp: 25.1, vortac: 5.6, adftac: -14 };
const navSwitch = deco({ id: 'navSw_wky', name: 'NAVIGATION MODE SWITCH', x: 526, y: 268, w: 58, h: 66,
  data: S => ({ y: TIPS[S.sw.wNavMode] ?? TIPS.vortac }), smooth: { y: 18 },
  draw(c, d, A) {
    A.face('nav');
    const [fx, fy] = FOOT, x = KNOB[0] - fx, y0 = KNOB[1] - fy, a0 = Math.atan2(y0, x), a = Math.atan2(d.y, x), k = Math.hypot(x, d.y) / Math.hypot(x, y0);
    c.save(); c.translate(fx, fy); c.rotate(a); c.scale(k, 1); c.rotate(-a0); c.translate(-fx, -fy); A.put('navS'); c.restore();
    A.put('navB', { dy: d.y - y0 });
  } });

export const gauges = [
  rwrScope({ id: 'wRwr_wky', view: 'wky', deco: true, name: 'RADAR WARNING SCOPE (RWR)', face: 'rwr', art }),
  gMeter, turnSlip, compass, navSwitch, ...speeds,
  { ...rpmDial('wRpmL_wky', 'L', 'LEFT RPM', 424, rpmL, 269.7), deco: true },
  { ...rpmDial('wRpmR_wky', 'R', 'RIGHT RPM', 617, rpmR, 269.2), deco: true },
  captions({ id: 'wCaps_wky', view: 'wky', deco: true, name: 'REAR WARNING LIGHTS', art, items: [
    { lamp: 'wCanopy', words: 'CANOPY|UNLOCKED', at: [926, 438.6], w: 104, h: 32, turn: -.6, px: 14.8, ink: RED },
    { lamp: 'wInsOut', words: 'INERTIAL|NAV SYS OUT', at: [924.6, 501], w: 104, h: 30, turn: -.6, px: 14.3, ink: RED },
    { lamp: 'wCool', words: 'RADAR CNI|COOL OFF', at: [927.6, 563.4], w: 104, h: 33, turn: -.6, px: 14.8, ink: AMBER },
  ] }),
];
