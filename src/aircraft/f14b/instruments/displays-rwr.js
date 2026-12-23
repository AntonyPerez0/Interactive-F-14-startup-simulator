/* ============================================================
   F-14B · AN/ALR-67
   The little round threat scope. Three bands: anything that cannot
   reach you sits near the middle, anything that could is in the ring
   round it, and whatever has a track on you is outside them all. The
   rings are printed on the glass; the tube only writes the symbols.
   ============================================================ */
import { text } from '../../../core/glyphs.js';

const RAD = Math.PI / 180;

/* what the bandits fly, by contact */
const TYPE = { 1: '29', 4: '31' };

export function rwrData(S) {
  if (!S.power || S.sw.alr67Power !== 'on') return { on: 0 };
  const seen = [];
  for (const c of S.bvr ? S.bvr.contacts : []) {
    if (!TYPE[c.id]) continue;
    const band = c.rng < 12 ? 2 : c.rng < 40 ? 1 : 0;
    seen.push([TYPE[c.id], Math.round(c.az), band, band === 2 && Math.floor((S.t || 0) * 3) % 2 ? 0 : 1]);
  }
  return { on: 1, seen };
}

export function rwrRead(S) {
  const d = rwrData(S);
  if (!d.on) return S.power ? 'off, the switch is on the RIO’s right console' : 'off';
  if (!d.seen.length) return 'on, normal, no threats';
  return d.seen.map(([k, az, band]) => `${{ 29: 'MiG-29', 31: 'MiG-31' }[k]} ${Math.abs(az)}° ${az < 0 ? 'left' : 'right'}, ` +
    ['not a threat yet', 'in range', 'tracking you'][band]).join('; ');
}

/* cx, cy and r are the scope's; the tube sits well behind the glass, so from
   this seat what it writes is up and to the left of the rings. */
export function drawRwr(c, d, cx, cy, r, lean = [-6, -6.5]) {
  if (!d.on) return;
  const k = r / 86, x0 = cx + lean[0] * k, y0 = cy + lean[1] * k;
  c.save();
  c.strokeStyle = '#2b8a3a'; c.lineCap = c.lineJoin = 'round';
  const put = (s, x, y) => text(c, s, x - .3 * k, y - 5 * k, { h: 10 * k, w: 5.1 * k, gap: 1.8 * k, width: 1.2 * Math.max(k, 1), align: 'center' });
  put('N', x0, y0);
  for (const [s, az, band, lit] of d.seen) {
    const q = [38, 55, 74][band] * k;
    if (lit) put(s, cx + Math.sin(az * RAD) * q + lean[0] * .5 * k, cy - Math.cos(az * RAD) * q);
  }
  c.restore();
}
