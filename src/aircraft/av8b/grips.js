/* The Harrier's stick and throttle: screenshots on pages 42 and 21 of Chuck's guide, cut by tools/make-grips.py.
   The trigger is on the front of the stick, under the hood: the ring is on the edge it is behind.
   What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/av8b/grip-stick.webp', crop:[850, 130, 1390, 780], at:{
    trigger: { x:1018, y:520, r:36, tag:'l' },
    aaSel:   { x:1140, y:600, r:48, tag:'r', to:{ fwd:'n', aft:'s', down:'c' } },
    nws:     { x:1006, y:665, r:42, tag:'b' } } },
  { name:'Throttle', src:'assets/av8b/grip-throttle.webp', crop:[70, 250, 650, 720], at:{
    ecmDisp: { x:210, y:398, r:42, tag:'b', to:{ fwd:'n', aft:'s', right:'e' } },
    cageBtn: { x:316, y:341, r:34, tag:'r' } } },
];
