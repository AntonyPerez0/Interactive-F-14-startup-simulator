/* ============================================================
   F-4E · THE LEFT CONSOLE
   The ANTI-SKID light, and what the photo shows of a jet in the air: the two lamps
   of the AN/ALE-40, the steps indicator, the VOR/ILS frequency, the two oxygen dials and
   the edge of the stabilator trim dial. Cut-outs from tools/instruments/f4e/lcon.json.
   Where the photo is already right nothing is drawn, so what is seen is the photo.

   The DRAG CHUTE handle is drawn here when it is pulled: it stands up over the console, in front of
   switches whose levers would else be laid on top of it. The rod under it and the bare
   rail behind are in tools/parts/f4e/lcon.json with the other switches.

   Angles are clockwise from the top of the picture, measured to the printed marks.
   ============================================================ */
import { art } from './lcon.art.js';
import { captions } from './glass.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';

const RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
const deco = o => ({ view: 'lcon', kind: 'inst', deco: true, art, ...o });

/* a dial with one needle: `long` stretches it where the mark it points at is nearer or further off */
const dial = ({ face, put, at: [x, y], home, scale, value, long = () => 1, ...o }) => deco({ ...o,
  data: S => ({ a: r1(angleOf(scale, value(S))) }), smooth: { a: 5 },
  draw(c, d, A) {
    A.face(face);
    c.save(); c.translate(x, y); c.rotate(d.a * RAD); c.scale(1, long(d.a)); c.rotate(-home * RAD); c.translate(-x, -y);
    A.put(put); c.restore();
  } });

/* the red lamp was dark in the photo: the light behind its glass, in the same sun as the green one beside it */
function redLamp(c, x, y, r) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  const s = c.createRadialGradient(x + 1, y + 1, 1, x, y, r);
  s.addColorStop(0, 'rgb(232,72,52)'); s.addColorStop(.55, 'rgb(196,40,30)'); s.addColorStop(.85, 'rgb(118,18,14)'); s.addColorStop(1, 'rgba(60,10,8,0)');
  c.fillStyle = s; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 3.4);
  g.addColorStop(0, 'rgba(255,214,190,.95)'); g.addColorStop(.4, 'rgba(255,190,165,.7)'); g.addColorStop(1, 'rgba(240,110,90,0)');
  c.translate(x + 2, y + 3.6); c.rotate(-.35); c.scale(1, .55); c.fillStyle = g; c.fillRect(-4, -4, 8, 8);
  c.restore();
}

export const gauges = [
  captions({ id: 'skidLt', view: 'lcon', name: 'ANTI-SKID INOPERATIVE LIGHT', none: 'out',
    items: [{ lamp: 'skidInop', words: 'ANTI-SKID|INOPERATIVE', at: [1763.8, 546.5], w: 74, h: 31, turn: 80.8 }] }),

  ({ view: 'lcon', kind: 'inst', art, id: 'aleLts', name: 'AN/ALE-40 LAMPS', x: 686, y: 302, w: 28, h: 64,
    data: S => ({ on: S.caution.aleOn ? 1 : 0, fl: S.caution.flaresLt ? 1 : 0 }),
    draw(c, d, A) { if (!d.on) A.face('aleOff'); if (d.fl) redLamp(c, 697.2, 354.8, 8.4); },
    read: S => [S.caution.aleOn && 'ON', S.caution.flaresLt && 'FLARES'].filter(Boolean).join(', ') || 'out' }),

  /* the pin stands out of its hole when the steps are up; with them down it is flush */
  deco({ id: 'steps_lcon', name: 'STEPS INDICATOR', x: 610, y: 600, w: 38, h: 34,
    data: S => ({ up: S.caution.stepsUp ? 1 : 0 }),
    draw(c, d, A) { if (d.up) return; A.face('pin'); A.put('pinTop', { dx: 5.9, dy: 2.6, sx: .93, sy: .93 }); },
    read: S => S.caution.stepsUp ? 'protruding' : 'flush' }),

  deco({ id: 'vor_lcon', name: 'VOR/ILS FREQUENCY', x: 1008, y: 588, w: 32, h: 70,
    data: S => ({ on: own.cni(S) && S.sw.navVol === 'on' ? 1 : 0 }),
    draw(c, d, A) { if (!d.on) A.face('vor'); },
    read: S => own.cni(S) && S.sw.navVol === 'on' ? '108.00' : 'dark' }),

  dial({ id: 'lox_lcon', name: 'LIQUID OXYGEN', x: 1782, y: 664, w: 112, h: 114, face: 'lox', put: 'loxN', at: [1839, 722], home: 148,
    scale: [[0, -36.1], [2, -2.2], [4, 44.2], [6, 88.7], [8, 122.2], [10, 152.6]], value: S => S.power ? 9 : 0, read: S => S.power ? '9 litres' : 'no power' }),
  dial({ id: 'supply_lcon', name: 'OXYGEN SUPPLY PRESSURE', x: 1646, y: 670, w: 82, h: 74, face: 'sup', put: 'supN', at: [1686.5, 711.9], home: 73.2,
    scale: [[0, -9.7], [80, 73.2]], value: S => S.sw.oxySup === 'on' ? 80 : 0, read: S => S.sw.oxySup === 'on' ? '80 psi' : '0 psi' }),
  /* only its left half is in the picture. The photo has it at 3 units nose down */
  dial({ id: 'trim_lcon', name: 'STABILATOR TRIM', x: 1858, y: 378, w: 62, h: 60, face: 'trim', put: 'trimN', at: [1909, 426.3], home: -69,
    scale: [[0, -24.7], [1, -40.2], [2, -55.7], [3, -69], [4, -79.9], [5, -90.5]], value: S => S.power ? S.trim : 0,
    long: a => Math.min(1, .89 + Math.max(0, -24.7 - a) * .0025), read: S => S.trim.toFixed(1) + ' units nose down' }),

  /* last, so that it covers the rest. Each half of the crooked handle has its own slant: measured on guide page 217 */
  deco({ id: 'chute_lcon', name: 'DRAG CHUTE HANDLE', x: 688, y: 558, w: 396, h: 272,
    data: S => ({ up: S.sw.dragChute === 'up' ? 1 : 0 }),
    draw(c, d, A) {
      if (!d.up) return;
      c.save(); c.transform(.3933, -.41, .2128, .7213, 223.76, 538.17); A.put('chuteArm'); c.restore();
      c.save(); c.transform(1.0654, -.4601, .2798, 1.2347, -521.06, 203.74); A.put('chuteGrip'); c.restore();
    },
    read: S => S.sw.dragChute === 'up' ? 'pulled' : 'stowed' }),
];
