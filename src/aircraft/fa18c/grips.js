/* The Hornet's stick and throttles: screenshots on pages 43 and 26 of Chuck's guide, cut by tools/make-grips.py.
   What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/fa18c/grip-stick.webp', crop:[280, 60, 698, 640], at:{
    sensorSel: { x:565, y:222, r:52, tag:'l', to:{ fwd:'n', aft:'s', left:'w', right:'e' } },
    trigger:   { x:412, y:382, r:30, tag:'l' },
    wpnRel:    { x:508, y:300, r:28, tag:'l' },
    weaponSel: { x:548, y:470, r:46, tag:'t', to:{ fwd:'n', aft:'s', right:'e', down:'c' } },
    undesig:   { x:404, y:572, r:30, tag:'r' } } },
  { name:'Throttles', src:'assets/fa18c/grip-throttle.webp', crop:[375, 25, 845, 440], at:{
    dispenseSw: { x:466, y:115, r:34, tag:'b', to:{ fwd:'n', aft:'s' } },
    uncage:     { x:424, y:360, r:30, tag:'r' },
    tdc:        { x:664, y:131, r:44, tag:'t', name:'TDC slew' },
    tdcPress:   { x:664, y:131, r:20, tag:'l', name:'TDC press', over:true },
    antElev:    { x:714, y:159, r:20, tag:'b', over:true, to:{ up:'n', down:'s' } } } },
];
