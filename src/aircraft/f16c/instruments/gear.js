/* ============================================================
   F-16C · THE LEFT AUXILIARY CONSOLE
   The countermeasures counters and the speed brake window. The figures and
   GO are the lit ones of the photo; behind them is the dark glass.
   ============================================================ */
import { art } from './gear.art.js';
import { text } from '../../../core/glyphs.js';

const live = S => !!S.power && S.sw.cmdsMode !== 'off';
/* a dispenser that is switched off shows nothing */
const loaded = (S, id) => live(S) && S.sw[id] === 'on';

const count = {
  id: 'cmdsCount', view: 'gear', kind: 'inst', name: 'CMDS CHAFF AND FLARE COUNTERS', x: 992, y: 494, w: 128, h: 86, art,
  data: S => ({ ch: loaded(S, 'cmdsChaff') ? S.cm.ch : -1, fl: loaded(S, 'cmdsFlare') ? S.cm.fl : -1 }),
  draw(c, d, A) {
    A.face('ch'); A.face('fl');
    const two = (x, y) => { A.put('six', { dx: x - 1028.5, dy: y - 525.3 }); A.put('zero', { dx: x + 19.8 - 879, dy: y + 9 - 452.6 }); };
    /* any other figure than the sixty it starts with is written, in the same light */
    const some = (v, x, y) => { c.save(); c.translate(x, y); c.rotate(24.5 * Math.PI / 180); c.strokeStyle = '#1cf52a'; [...String(v).padStart(2, '0')].forEach((s, i) => text(c, s, i * 21.7 - 4.5, -8.5, { h: 17, w: 9, width: 2.7 })); c.restore(); };
    if (d.ch >= 0) d.ch === 60 ? two(1008.7, 516.4) : some(d.ch, 1008.7, 516.4);
    if (d.fl >= 0) d.fl === 60 ? two(1086.6, 551.8) : some(d.fl, 1086.6, 551.8);
  },
  read: S => !live(S) ? 'off' : `chaff ${loaded(S, 'cmdsChaff') ? S.cm.ch : 'off'}, flares ${loaded(S, 'cmdsFlare') ? S.cm.fl : 'off'}`,
};

const status = {
  id: 'cmdsGo', view: 'gear', kind: 'inst', deco: true, name: 'CMDS STATUS', x: 862, y: 396, w: 108, h: 112, art,
  data: S => ({ on: live(S) ? 1 : 0, down: S.sw.gearHandle === 'down' ? 1 : 0 }),
  draw(c, d, A) {
    A.face('go'); A.face('o1'); A.face('o2');
    if (d.down) { A.put('goShade'); A.put('o1Shade'); A.put('o2Shade'); }     // the gear handle's shadow falls here
    if (!d.on) return;
    A.put('go');
    A.put('zero'); A.put('zero', { dx: 73.7, dy: 35.9 });
  },
};

/* S and LOW were lit on the threat warning buttons when the photo was taken. Nobody has pressed them here. */
const captions = {
  id: 'rwrCaptions', view: 'gear', kind: 'inst', deco: true, name: 'THREAT WARNING AUX', x: 452, y: 452, w: 62, h: 100, art,
  data: () => ({ on: 0 }),
  draw(c, d, A) { A.face('caps'); },
};

/* ---------------- the speed brake window ---------------- */
const MID = [638.6, 356.6], ACROSS = [12.1, 6.3], DOWN = [-7.2, 13.1];
const GLASS = [[627.5, 326.5], [664, 342], [656, 361], [646.5, 386.5], [612, 369.5]];
const brake = {
  id: 'speedBrakeInd', view: 'gear', kind: 'inst', name: 'SPEED BRAKE POSITION INDICATOR', x: 604, y: 318, w: 68, h: 76, art,
  data: S => ({ s: !S.power ? 'off' : S.sw.speedBrake === 'open' ? 'open' : 'closed' }),
  draw(c, d, A) {
    if (d.s === 'closed') return;                          // the word is in the photo
    A.face('sb');
    c.save();
    if (d.s === 'open') {
      for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
        const x = MID[0] + u * ACROSS[0] + v * DOWN[0], y = MID[1] + u * ACROSS[1] + v * DOWN[1];
        c.fillStyle = 'rgba(120,122,122,.55)'; c.beginPath(); c.ellipse(x, y, 4.5, 4.3, -.9, 0, 7); c.fill();
        c.fillStyle = '#9b9c98'; c.beginPath(); c.ellipse(x, y, 3.8, 3.6, -.9, 0, 7); c.fill();
      }
    } else {
      c.beginPath(); GLASS.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
      c.strokeStyle = '#8f908c'; c.lineWidth = 6.2;
      for (let k = -4; k <= 4; k++) {
        const x = MID[0] + k * 13.4, y = MID[1] + k * 5.4;
        c.beginPath(); c.moveTo(x - 6, y + 46); c.lineTo(x + 6, y - 46); c.stroke();
      }
    }
    c.restore();
  },
  read: S => !S.power ? 'striped, no power' : S.sw.speedBrake === 'open' ? 'dots, open' : 'CLOSED',
};

export const gauges = [count, status, captions, brake];
