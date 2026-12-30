/* The Harrier's stick and throttle: screenshots on pages 42 and 21 of Chuck's guide, cut by tools/make-grips.py.
   The trigger is on the front of the stick, under the hood: the ring is on the edge it is behind.
   The button that steers the nosewheel on the ground is the one that undesignates in the air. The sensor select switch is a hat that is also pressed in: short, held and twice are different things, so each is a control of its own, and only those are here that a drill asks for (its other sides: pages 170 and 171).
   The COMMS switch is the pale one low on the throttle grip, between two others of its size that nothing here asks for: the arrows of pages 21 and 345 end on it.
   What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/av8b/grip-stick.webp', crop:[850, 130, 1390, 780], at:{
    trigger: { x:1018, y:520, r:36, tag:'l' },
    aaSel:   { x:1140, y:600, r:48, tag:'r', to:{ fwd:'n', aft:'s', down:'c' } },
    nws:     { x:1006, y:665, r:42, tag:'b' },
    undes:   { x:1006, y:665, r:42, tag:'b', name:'Undesignate' },
    pickle:  { x:1053, y:448, r:36, tag:'l', name:'Bomb pickle' },
    wpInc:   { x:1212, y:362, r:34, tag:'r', name:'WP increment' },
    sss:     { x:1244, y:246, r:54, tag:'t', name:'Sensor select', with:{ sssFwd:['n', 'FWD'], sssFwdL:['nn', 'FWD \u00b7 held'], sssAft:['s', 'AFT'], sssLeft:['w', 'LEFT'], sssRightL:['e', 'RIGHT \u00b7 held'], sssDown2:['c', 'DOWN \u00b7 twice'] } } } },
  { name:'Throttle', src:'assets/av8b/grip-throttle.webp', crop:[70, 250, 650, 720], at:{
    ecmDisp: { x:210, y:398, r:42, tag:'b', to:{ fwd:'n', aft:'s', right:'e' } },
    cageBtn: { x:316, y:341, r:34, tag:'r' },
    tdc:     { x:327, y:450, r:62, tag:'r', name:'TDC', to:{ in:'c' }, with:{ tdcSlew:['n', 'SLEW'] } },
    commSw:  { x:290, y:592, r:36, tag:'r', name:'COMMS', to:{ fwd:'n', aft:'s' } } } },
];
