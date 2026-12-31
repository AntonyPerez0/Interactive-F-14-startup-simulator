/* The Fishbed's stick and throttle: screenshots on pages 70 and 60 of Chuck's guide, cut by tools/make-grips.py.
   The gun trigger is on the front of the stick's head, away from you: the ring is on the edge it is behind.
   The button for the tank under the belly is on the far side of the grip too, further down: the guide's arrow ends at the edge it is behind.
   The release button is under the red cover. What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/mig21/grip-stick.webp', crop:[590, 90, 1180, 640], at:{
    trigger:    { x:850, y:172, r:36, tag:'l' },
    tankDrop:   { x:893, y:560, r:34, tag:'l' },
    elevTrim:   { x:1058, y:235, r:50, tag:'t', to:{ nosedown:'n', noseup:'s' } },
    apOff:      { x:990, y:330, r:48, tag:'l', nudge:[0, -26] },
    radLock:    { x:1033, y:358, r:28, tag:'r', nudge:[0, 20] },
    wpnSafety:  { x:872, y:385, r:52, tag:'b' },
    wpnRel:     { x:880, y:392, r:28, tag:'l', nudge:[-24, 6], name:'Release', over:true },
    wheelBrake: { x:648, y:362, r:44, tag:'t' } } },
  { name:'Throttle', src:'assets/mig21/grip-throttle.webp', crop:[820, 180, 1280, 640], at:{
    twistGrip: { x:1030, y:352, r:84, tag:'t' },
    asoBtn:    { x:1023, y:570, r:36, tag:'l' } } },
];
