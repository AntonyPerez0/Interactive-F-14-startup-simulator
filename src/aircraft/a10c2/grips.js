/* The Hog's stick, from behind and from its left, and the throttles: screenshots on pages 60 and 67 of
   Chuck's guide, cut by tools/make-grips.py. What the entries mean: src/core/grips.js.
   The further place on a hat is the long push, held for a second or more: another thing than the short one (guide, pages 151 and 224).
   The button low on the stick is two controls, `nws` on the ground and `laser` in the air: a checklist has one of them. Pushed down, the mic
   switch goes in under the grip, away from you: its place is drawn at its side. */
export const grips = [
  { name:'Control stick', src:'assets/a10c2/grip-stick.webp', crop:[170, 40, 750, 660], at:{
    weaponRelease: { x:326, y:172, r:38, tag:'t' },
    tms:        { x:320, y:268, r:46, tag:'l', to:{ forward:'n', fwdLong:'nn', aft:'s', aftLong:'ss', right:'e', rightLong:'ee' } },
    dms:        { x:432, y:334, r:52, tag:'r', to:{ up:'n', down:'s', left:'w', right:'e' } },
    cmsHat:     { x:305, y:378, r:46, tag:'b', name:'CMS hat', to:{ forward:'n', aft:'s' }, with:{ cmsPress:{ short:'e', held:'ee' } } },
    masterMode: { x:674, y:137, r:36, tag:'b', to:{ short:'n', held:'s' } } } },
  { name:'Stick, front', src:'assets/a10c2/grip-side.webp', crop:[60, 90, 580, 660], at:{
    trigger:    { x:248, y:400, r:40, tag:'l', to:{ first:'s', second:'ss' } },
    nws:        { x:290, y:590, r:36, tag:'l' },
    laser:      { x:290, y:590, r:36, tag:'l' } } },
  { name:'Throttles', src:'assets/a10c2/grip-throttles.webp', crop:[50, 166, 800, 740], at:{
    slew:         { x:466, y:355, r:54, tag:'r' },
    coolieHat:    { x:364, y:399, r:44, tag:'t', nudge:[-20, -22], to:{ up:'n', down:'s', left:'w', leftLong:'ww', right:'e', rightLong:'ee' } },
    micSw:        { x:116, y:440, r:44, tag:'t', nudge:[-10, 0], to:{ fwd:'n', aft:'s', down:'e' } },
    speedBrakeSw: { x:226, y:528, r:34, tag:'r', to:{ retract:'n', extend:'s' } },
    boat:         { x:222, y:592, r:34, tag:'l', nudge:[-14, 6], to:{ fwd:'n', centre:'c', aft:'s' } },
    chinaHat:     { x:288, y:660, r:36, tag:'r', to:{ fwd:'n', fwdLong:'nn', aft:'s', aftLong:'ss' } } } },
];
