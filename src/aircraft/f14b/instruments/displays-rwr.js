/* ============================================================
   F-14B · AN/ALR-67
   The little round threat scope. In its middle the status, and round
   it three bands (guide 430, 431): whoever only searches is in the inner
   one, who tracks you in the middle one, blinking if he flies, and a missile in
   flight in the outer one. The rings are printed on the glass; the tube
   only writes the symbols.
   ============================================================ */
import { text } from '../../../core/glyphs.js';
import { threats } from '../systems.js';

const RAD = Math.PI / 180;

export function rwrData(S) {
  if (!S.power || S.sw.alr67Power !== 'on') return { on: 0 };
  const on = Math.floor((S.t || 0) * 3) % 2 ? 0 : 1, seen = [];
  for (const t of threats(S)) { seen.push([t.id, Math.round(t.az), t.lock ? 1 : 0, t.lock && !t.sam ? on : 1]); if (t.launch) seen.push(['M', Math.round(t.az), 2, 1]); }
  return { on: 1, seen };
}

export function rwrRead(S) {
  const d = rwrData(S);
  if (!d.on) return S.power ? 'off, the switch is on the RIO’s right console' : 'off';
  if (!d.seen.length) return 'on, normal, no threats';
  return d.seen.map(([k, az, band]) => `${{ 29: 'MiG-29', 31: 'MiG-31', 21: 'MiG-21', 23: 'MiG-23', 6: 'SA-6', M: 'missile' }[k] || k} ${Math.abs(az)}° ${az < 0 ? 'left' : 'right'}, ` +
    ['searching', 'locked on you', 'in flight'][band]).join('; ');
}

/* cx, cy and r are the scope's; the tube sits well behind the glass, so from
   this seat what it writes is up and to the left of the rings. */
export function drawRwr(c, d, cx, cy, r, lean = [-6, -6.5]) {
  if (!d.on) return;
  const k = r / 86, x0 = cx + lean[0] * k, y0 = cy + lean[1] * k;
  c.save();
  c.strokeStyle = '#3fd863'; c.lineCap = c.lineJoin = 'round';
  const put = (s, x, y) => text(c, s, x - .3 * k, y - 5.75 * k, { h: 11.5 * k, w: 5.4 * k, gap: 1.9 * k, width: 1.45 * Math.max(k, 1), align: 'center' });
  put('N', x0, y0);
  for (const [s, az, band, lit] of d.seen) {
    const q = [29.5, 50.5, 71][band] * k;
    if (lit) put(s, cx + Math.sin(az * RAD) * q + lean[0] * .5 * k, cy - Math.cos(az * RAD) * q);
  }
  c.restore();
}
