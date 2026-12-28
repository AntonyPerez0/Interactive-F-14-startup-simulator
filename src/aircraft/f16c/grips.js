/* The Viper's stick and throttle: screenshots on pages 59 and 24 of Chuck's guide, cut by tools/make-grips.py.
   The NWS button is on the far side of the stick's head: the ring is on the edge it is behind.
   What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/f16c/grip-stick.webp', crop:[60, 40, 620, 660], at:{
    weaponRelease: { x:317, y:192, r:34, tag:'t' },
    dms:     { x:436, y:248, r:48, tag:'r', to:{ up:'n', down:'s' } },
    tms:     { x:362, y:288, r:46, tag:'r', nudge:[0, 26], name:'TMS hat', to:{ up:'n', upl:'nn', down:'s' }, with:{ tmsR:['e', 'RIGHT'], tmsRl:['ee', 'RIGHT \u00b7 held'] } },
    nwsBtn:  { x:128, y:262, r:32, tag:'b', name:'NWS / STEP' },
    trigger: { x:290, y:382, r:32, tag:'l', nudge:[0, 22] },
    cms:     { x:376, y:458, r:50, tag:'b', to:{ fwd:'n', aft:'s' } } } },
  { name:'Throttle', src:'assets/f16c/grip-throttle.webp', crop:[720, 340, 1340, 950], at:{
    uncageBtn:  { x:1165, y:535, r:66, tag:'l' },
    dgft:       { x:1088, y:745, r:54, tag:'l', to:{ dogfight:'w', centre:'c', msl:'e' } },
    speedBrake: { x:1046, y:836, r:48, tag:'r' },
    cursor:     { x:988, y:905, r:38, tag:'l', to:{ slew:'n', press:'c' } } } },
];
