/* The Strike Eagle's stick and throttles, and the left hand controller of the back seat: screenshots on pages 241, 242 and 245 of
   Chuck's guide, cut by tools/make-grips.py. Two views of the throttles, for no picture shows all that is on them.
   The CMD switch is on the far side of the left throttle, and the trigger of the hand controller behind its head: their rings are on the edge they are behind.
   What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/f15e/grip-stick.webp', crop:[200, 50, 680, 500], at:{
    pickle:   { x:371, y:226, r:24, tag:'l' },
    castle:   { x:452, y:180, r:36, tag:'l', to:{ left:'w', right:'e' }, with:{ castleAft:['s', 'AFT'] } },
    trimDown: { x:540, y:140, r:32, tag:'r' },
    trigger:  { x:420, y:262, r:22, tag:'r' },
    autoAcq:  { x:414, y:354, r:34, tag:'r', name:'Auto acquisition', to:{ fwd:'n', aft:'s' }, with:{ autoAcqIn:['c', 'PRESS'], autoAcqL:['nn', 'FORWARD \u00b7 held'] } },
    nwsBtn:   { x:417, y:437, r:22, tag:'b' } } },
  { name:'Throttles, front', src:'assets/f15e/grip-throttle.webp', crop:[110, 270, 470, 540], at:{
    tdc:   { x:262, y:384, r:20, tag:'l', nudge:[-6, -22], name:'TDC', with:{ tdcSlew:['n', 'SLEW'], tdcPress:['c', 'PRESS'] } },
    coolie:{ x:252, y:436, r:20, tag:'l', to:{ up:'n', down:'s' } },
    liftL: { x:301, y:362, r:20, tag:'r' },
    liftR: { x:301, y:456, r:20, tag:'r' } } },
  { name:'Throttles, end', src:'assets/f15e/grip-throttle-end.webp', crop:[80, 60, 660, 560], at:{
    cms:        { x:143, y:153, r:30, tag:'b', to:{ up:'n', down:'s' } },
    speedBrake: { x:505, y:403, r:25, tag:'r', to:{ in:'n', hold:'c', out:'s' } },
    boat:       { x:476, y:451, r:23, tag:'r', to:{ fwd:'n', aft:'s' } },
    wpnSel:     { x:448, y:493, r:24, tag:'l', to:{ mrm:'n', srm:'c', guns:'s' } } } },
  { name:'Left hand controller', src:'assets/f15e/grip-lhc.webp', crop:[540, 240, 900, 680], at:{
    lhcCoolie: { x:695, y:321, r:23, tag:'l' },
    lhcSlew:   { x:752, y:424, r:32, tag:'r' },
    lhcTrigger:{ x:768, y:493, r:20, tag:'r', name:'Trigger', with:{ lhcHalf:['e', 'HALF'], lhcFull:['ee', 'FULL'] } },
    lhcAcq:    { x:683, y:544, r:26, tag:'l', name:'Auto acquisition', with:{ lhcZoom:['n', 'FORWARD'], lhcPlow:['nn', 'FORWARD \u00b7 held'] } },
    lhcLaser:  { x:651, y:636, r:23, tag:'l' } } },
];
