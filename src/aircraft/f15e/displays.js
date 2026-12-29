/* ============================================================
   F-15E STRIKE EAGLE · WHICH PAGE IS ON WHICH DISPLAY
   The buttons round the seven displays, where they lead, and the way from one page to another. What a page shows is in
   systems.js and combat.js; this is a file of its own because both of them ask it.
   ============================================================ */
const on = (S, id) => S.sw[id] === 'on';

/* ---------------- the seven displays ----------------
   L, R and C in front, OL, IL, IR, OR in the back: outer and inner, left and right. Twenty buttons round each:
   l1 to l5 and r1 to r5 from the top down, t1 to t5 and b1 to b5 from the left. KEYS lists those that can be pressed here,
   GO where they lead. The lowest one on the right always goes back a page. */
export const PWR = { L: 'mpdLPwr', R: 'mpdRPwr', C: 'mpcdPwr', OL: 'wMpcdLPwr', IL: 'wMpdLPwr', IR: 'wMpdRPwr', OR: 'wMpcdRPwr' };
export const KEYS = { L: 'l2 l3 t1 t2 t3 t4 t5 r1 r2 r3 r4 r5 b1 b3 b5', R: 'l2 r3 r5', C: 'l5 r5', OL: 'l5 r5', IL: 'l1 t2 r2 r4 r5 b5', IR: 'l2 l3 t3 r5 b1 b2 b3', OR: 'l1 r5' };
/* The same buttons in the photo `fight`, which has the glass of the HUD over all three displays: there every one can be pressed that shows. Their ids begin with an f, fL_r1,
   and so do those of the switches in that photo. F says which switch of another photo each of them is: they are one switch, and each takes the other along. */
const FIVE = k => [1, 2, 3, 4, 5].map(n => k + n).join(' ');
export const F_KEYS = { L: ['t', 'b', 'l', 'r'].map(FIVE).join(' '), R: ['t', 'b', 'r'].map(FIVE).join(' ') + ' l3 l4 l5', C: ['t', 'l', 'r'].map(FIVE).join(' ') };
export const F = { masterArm: 'fArm', mpdLPwr: 'fPwrL', mpdRPwr: 'fPwrR', mpcdPwr: 'fPwrC', hudPwr: 'fHud' };
export const GO = {
  menu: { l1: 'adi', l2: 'armt', l3: 'hsi', l5: 'tsd', r1: 'aardr', r3: 'tews', r4: 'tpod' },
  armt: { l2: 'aacmbt', l3: 'agcmbt', b2: 'agload', b3: 'aaload', r5: 'menu' },
  aaload: { b3: 'agload', r5: 'armt' }, agload: { b3: 'aaload', r5: 'armt' },
  aacmbt: { r5: 'armt' }, agcmbt: { l2: 'aacmbt', r5: 'armt' },
};
const ways = (D, page, at) => Object.entries(GO[page] || { r5: 'menu' }).filter(([k]) => (at ? F_KEYS : KEYS)[D].split(' ').includes(k));
export const lit = (S, D) => S.power && on(S, PWR[D]);
export const page = (S, D) => lit(S, D) ? S.pg[D] : 'dark';
/* what to press next on the way to a page: the power rocker, a button, or nothing once it is there. `at` 'f': in the photo `fight` */
export function go(S, D, to, at = '') {
  if (!S.power) return '';
  if (!lit(S, D)) return at ? F[PWR[D]] : PWR[D];
  if (S.pg[D] === to) return '';
  if (D === 'L' && S.boxed) return at + 'L_b1';
  const seen = new Set([S.pg[D]]);
  let front = ways(D, S.pg[D], at);
  while (front.length) {
    const hit = front.find(([, p]) => p === to);
    if (hit) return `${at}${D}_${hit[0]}`;
    front = front.filter(([, p]) => !seen.has(p) && seen.add(p)).flatMap(([k, p]) => ways(D, p, at).map(([, q]) => [k, q]));
  }
  return at ? go(S, D, to) : '';                                          // the right one's first two buttons on the left stand behind the radio's knob in `fight`: then the other photo's
}
