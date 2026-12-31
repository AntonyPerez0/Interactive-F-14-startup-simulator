/* ============================================================
   JET KIT · SEEN FROM OUTSIDE
   Whoever has let a bomb go pulls up, and then the target is behind and under him: no window shows whether it hit. In the game you
   change to the outside view for that. This is that view, as a small picture laid over the photo: it comes when something falls, stays
   until the smoke stands, and is not there at any other time.

     spotter({ id, view, box:[x, y, w, h], far, up, mid, fov, stay, when, words })      one of the photo's instruments, after the window and the HUD

   box      where it lies in the photo, over a part of it that nobody needs just then
   far, up  how many feet from the target it is seen, along the ground and over it: 900 and 210. A number or a function of S, for a jet that drops one bomb in one drill and a carpet in the next
   mid      how many feet over him the middle of the picture is, a fifth of `up` if left out: higher, and further off, for what opens far over him
   fov      degrees across, 38. stay: seconds it stays after the last hit, 12. when: S => is there room for it yet: not while the nose is still on the target. words: what is written over it
   It looks at the thing S.strike.at names, across the line the run is flown on, so that a bomb comes in from the left. Rounds of a gun do not bring it up: those are seen over the nose.
            `guns: true` for a jet that has to pull up as soon as it has fired: then somebody they have set on fire is seen as well, from the moment he burns
   ============================================================ */
import { find, groundAt, KINDS, nameOf, RAD } from './ground.js';
import { groundData, paintGround, paintThings } from './terrain.js';

const val = (v, S) => typeof v === 'function' ? v(S) : v;
/* is there something to see: a bomb on its way, or one that has come down a moment ago */
export function falls(S, stay = 12, guns = false) {
  const T = S.strike; if (!T) return false;
  if (guns && T.salvo && find(S, T.at)?.gone != null) return true;                      // the burst goes on over him, and nothing has been said of it yet
  return T.falling.some(f => f.over === null) || !!T.last && (guns && T.last.hit || (KINDS[T.last.kind] || {}).how !== 'round') && T.now - T.last.t < stay;
}
/* where it is seen from: { at:[n, e, u], hdg, pitch } */
export function stand(S, far = 900, up = 210, mid = up * .2) {
  const o = find(S, S.strike.at) || S.strike.things[0], h = ((S.strike.run && S.strike.run.line) || 0) - 70, n = o.n - far * Math.cos(h * RAD), e = o.e - far * Math.sin(h * RAD);
  return { at: [n, e, Math.max(groundAt(S, o.n, o.e) + up, groundAt(S, n, e) + 40)], hdg: h, pitch: -Math.atan2(up - mid, far) / RAD };
}
export const spotter = ({ id = 'spotter', view, box, far = 900, up = 210, mid, fov = 38, stay = 12, guns = false, when = () => true, words = 'SEEN FROM OUTSIDE' }) => {
  const [x, y, w, h] = box, cam = { x: x + w / 2, y: y + h / 2, deg: w / 2 / Math.tan(fov / 2 * RAD) * RAD }, size = Math.round(h / 17);
  return { id, view, kind: 'inst', name: 'OUTSIDE VIEW', x, y, w, h,
    data: S => falls(S, stay, guns) && when(S) ? { on: 1, land: groundData(S, stand(S, val(far, S), val(up, S), val(mid, S))) } : { on: 0 },
    draw(c, d) {
      if (!d.on) return;
      c.save(); c.save(); c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, h - 4, 14); c.clip(); paintGround(c, d.land, cam, box); paintThings(c, d.land, cam, box);
      c.fillStyle = 'rgba(6,9,12,.62)'; c.fillRect(x, y, w, size * 1.9); c.fillStyle = '#eef1f3'; c.font = `600 ${size}px Archivo,system-ui,sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(words, x + size, y + size * 1.02); c.restore();
      c.strokeStyle = 'rgba(238,241,243,.75)'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, h - 4, 14); c.stroke(); c.restore();
    },
    read(S) {
      const T = S.strike, o = T && find(S, T.at), burns = !!o && o.gone !== null; if (!T) return 'nothing falls';
      if (T.falling.some(f => f.over === null)) return `on its way to the ${nameOf(o)}`;
      if (guns && (T.salvo || T.rounds.length)) return burns ? `the ${nameOf(o)} is burning` : `on their way to the ${nameOf(o)}`;
      return falls(S, stay, guns) && when(S) ? T.last.why : 'nothing falls';
    } };
};
