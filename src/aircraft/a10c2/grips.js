/* The Hog's stick, from behind and from its left, and the throttles: screenshots on pages 60 and 67 of
   Chuck's guide, cut by tools/make-grips.py. What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/a10c2/grip-stick.webp', crop:[170, 40, 750, 660], at:{
    weaponRelease: { x:326, y:172, r:38, tag:'t' },
    tms:        { x:320, y:268, r:46, tag:'l', to:{ forward:'n', aft:'s' } },
    dms:        { x:432, y:334, r:52, tag:'r', to:{ left:'w', right:'e' } },
    cmsHat:     { x:305, y:378, r:46, tag:'b', name:'CMS hat', to:{ forward:'n', aft:'s' }, with:{ cmsPress:{ short:'e', held:'ee' } } },
    masterMode: { x:674, y:137, r:36, tag:'b', to:{ short:'n', held:'s' } } } },
  { name:'Stick, front', src:'assets/a10c2/grip-side.webp', crop:[60, 90, 580, 660], at:{
    trigger:    { x:248, y:400, r:40, tag:'l', to:{ first:'s', second:'ss' } },
    nws:        { x:290, y:590, r:36, tag:'l' } } },
  { name:'Throttles', src:'assets/a10c2/grip-throttle.webp', crop:[50, 60, 740, 740], at:{
    slew:         { x:466, y:355, r:54, tag:'r' },
    coolieHat:    { x:364, y:399, r:46, tag:'b', nudge:[40, 0], to:{ left:'w', up:'n' } },
    speedBrakeSw: { x:222, y:532, r:46, tag:'l', to:{ retract:'n', extend:'s' } } } },
];
