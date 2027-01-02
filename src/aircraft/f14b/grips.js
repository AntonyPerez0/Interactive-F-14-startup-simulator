/* The Tomcat's stick and throttles: screenshots on pages 56 and 65 of Chuck's guide, cut by tools/make-grips.py.
   The DLC button is two controls here, one for the landing and one that throws chaff; no checklist has both.
   The trigger and CAGE/SEAM are on the front, away from you: the ring is on the edge they are behind.
   What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/f14b/grip-stick.webp', crop:[90, 0, 870, 960], at:{
    weaponSel: { x:368, y:270, r:62, tag:'r', name:'Weapon selector', to:{ ph:'nn', sp:'n', sw:'c', gun:'s', off:'ss' } },
    storeRel:  { x:712, y:96, r:46, tag:'l', name:'Store release' },
    trigger:   { x:345, y:425, r:46, tag:'l', name:'Trigger' },
    dlcBtn:    { x:472, y:738, r:56, tag:'b' },
    dlc:       { x:472, y:738, r:56, tag:'b', name:'DLC engage' } } },
  { name:'Throttles', src:'assets/f14b/grip-throttle.webp', crop:[690, 250, 1340, 880], at:{
    tgtDes:     { x:812, y:314, r:44, tag:'b', to:{ up:'n', down:'s', fwd:'e' } },
    cageSeam:   { x:1222, y:640, r:42, tag:'b' },
    speedBrake: { x:1115, y:640, r:46, tag:'t', name:'Speed brake' },
    sweepThumb: { x:1006, y:770, r:76, tag:'l', name:'Wing sweep', to:{ auto:'n', bomb:'s', aft:'w', fwd:'e' } } } },
];
