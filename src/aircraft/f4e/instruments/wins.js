/* F-4E · WSO'S INERTIAL NAVIGATOR
   The two lamps of the panel. Both were dark when the photo was taken. ALIGN is lit steadily when the
   alignment will do and flashes when it is as good as it gets: the systems file does the flashing. */
import { lens } from './glass.js';

/* middle, half width, half height and lean of each glass in the photo, and its light from the middle out.
   In the game the light stays inside the glass, strong in the middle and gone at the rim. */
const GLASS = [
  { lamp: 'alignLt', says: 'ALIGN', at: [1101.4, 504.8], rx: 12.2, ry: 8.8, lean: 4, ink: ['rgba(150,255,140,1)', 'rgba(52,222,66,1)', 'rgba(20,165,38,.92)', 'rgba(8,88,20,.6)', 'rgba(6,60,14,0)'] },
  { lamp: 'heatLt', says: 'HEAT', at: [1157.8, 539], rx: 12.4, ry: 10.6, lean: 8, ink: ['rgba(255,150,130,1)', 'rgba(255,62,56,1)', 'rgba(218,28,34,.92)', 'rgba(120,10,16,.6)', 'rgba(80,6,10,0)'] },
];
const STOPS = [0, .3, .62, .88, 1];
const lamps = lens({ id: 'insLts', view: 'wins', name: 'INS ALIGN AND HEAT LIGHTS', items: GLASS.map(g => ({ lamp: g.lamp, says: g.says, at: g.at, r: g.rx, photo: 'dark' })) });
const align = S => !S.rear || S.sw.insPwr !== 'align' || !S.tm.align.ok ? '' : S.tm.gyro.ok ? 'ALIGN flashing' : 'ALIGN steady';

export const gauges = [{
  ...lamps,
  draw(c, d) {
    GLASS.forEach(({ at, rx, ry, lean, ink }, i) => {
      if (d.on[i] !== '1') return;
      c.save(); c.translate(...at); c.rotate(lean * Math.PI / 180); c.scale(rx, ry);
      const g = c.createRadialGradient(-.04, .1, 0, 0, 0, 1);
      STOPS.forEach((s, k) => g.addColorStop(s, ink[k]));
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill();
      c.restore();
    });
  },
  read: S => [S.caution.heatLt && 'HEAT', align(S)].filter(Boolean).join(', ') || 'both out',
}];
