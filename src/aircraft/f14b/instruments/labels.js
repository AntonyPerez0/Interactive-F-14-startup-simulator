/* ============================================================
   F-14B · THE PAGE LABELS, PAINTED OUT
   The photos came with seven red page buttons on them (LEFT, BOTTOM,
   PILOT, RIGHT, NAV, ABOUT, RIO). They belong to somebody's touch
   screen and do nothing here, so each view gets the panel put back
   over them: tools/instruments/f14b/labels-plates.py takes the red off.
   The consoles photo has none: its middle, where they were, is the seat now.
   `deco` says it is part of the picture: nothing to point at or name.
   ============================================================ */
import { art } from './labels.art.js';

export const gauges = ['front', 'rioL', 'rioC', 'rioR'].map(view => ({
  id: 'noLabels_' + view, view, kind: 'inst', deco: true, name: '', art,
  x: 706, y: 918, w: 536, h: 156,
  data: () => ({}),
  draw(c, d, A) { A.face(view + '_l'); A.face(view + '_r'); },
}));
gauges.push(
  /* one word somebody left behind: Label */
  { id: 'noWord_consoles', view: 'consoles', kind: 'inst', deco: true, name: '', art, x: 1800, y: 676, w: 45, h: 25,
    data: () => ({}), draw(c, d, A) { A.face('consoles_word'); } },
  /* The captions on the ACM panel buttons and TACAN CMD are lamps. The photos were
     taken with the power on, so without it they are covered. */
  { id: 'noTacanCmd_consoles', view: 'consoles', kind: 'inst', deco: true, name: '', art, x: 290, y: 914, w: 40, h: 24,
    data: S => ({ dark: !S.power }), draw(c, d, A) { if (d.dark) A.face('tacanCmd'); } },
  { id: 'noAcm_front', view: 'front', kind: 'inst', deco: true, name: '', art, x: 868, y: 44, w: 286, h: 132,
    data: S => ({ dark: !S.power }), draw(c, d, A) { if (d.dark) A.face('acmLegends'); } });
