/* ============================================================
   JET KIT · NEEDLES
   A dial in a cockpit photo: its face with the needle taken off, and the needle
   turned to today's reading, both cut out by tools/build-instruments.py.

   needle({ id, view, name, x, y, w, h, art,
     face:'rpm', hands:[{ put:'rpmN', home:-88, scale:[[0,-20],[110,240]], value: S => S.eng.E.n2 }],
     on: S => S.power, rest: 0, unit:'%', dp:0, read })

   `home` is the angle the needle has in the photo and `scale` the angles of the printed marks,
   all clockwise from the top of the picture. Without power it goes to `rest`, a value.
   ============================================================ */
import { angleOf } from './dials.js';

export const needle = g => {
  const live = S => !g.on || !!g.on(S);
  const val = (h, S) => live(S) ? h.value(S) : h.rest ?? g.rest ?? h.scale[0][0];
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, x: g.x, y: g.y, w: g.w, h: g.h, art: g.art,
    data: S => Object.fromEntries(g.hands.map((h, i) => ['a' + i, Math.round(angleOf(h.scale, val(h, S)) * 10) / 10])),
    smooth: Object.fromEntries(g.hands.map((h, i) => ['a' + i, 5])),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      g.hands.forEach((h, i) => A.put(h.put, { rot: d['a' + i] - h.home }));
      if (g.over) g.over(c, d, A);
    },
    read: g.read || (S => live(S) ? g.hands.map(h => h.value(S).toFixed(g.dp || 0).replace(/^-0$/, '0')).join(' / ') + (g.unit ? ' ' + g.unit : '') : 'no power'),
  };
};
