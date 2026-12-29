/* The Mirage's stick and throttle: screenshots on pages 61, 206 and 288 of Chuck's guide, cut by tools/make-grips.py.
   The trigger is on the far side of the stick's head: the ring is on the edge it is behind. The small button on the stick's foot is
   two things, the nosewheel on the ground and the question friend or foe in the air. The throttle has switches on both sides, so it is
   here twice. Of the weapon switch CNM the guide only says left, middle and right.
   What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/m2000/grip-stick.webp', crop:[2, 50, 342, 478], at:{
    trig:      { x:104, y:213, r:21, tag:'l', name:'Trigger', with:{ trigger1:['n', 'FIRST STOP'], trigger:['s', 'SQUEEZE \u00b7 2nd stop'] } },
    cmd:       { x:148, y:268, r:24, tag:'r', name:'CMD switch', with:{ cmdFwd:['w', 'FWD'], cmdAft:['e', 'AFT'], cmdIn:['c', 'PUSH IN'] } },
    decoyRel:  { x:148, y:160, r:20, tag:'r' },
    magSearch: { x:213, y:80, r:20, tag:'r' },
    sttTws:    { x:187, y:357, r:20.5, tag:'r' },
    iffBtn:    { x:179, y:419, r:20.5, tag:'r' },
    dirav:     { x:179, y:419, r:20.5, tag:'r' },
    apDisc:    { x:143, y:456, r:20.5, tag:'l' } } },
  { name:'Throttle', src:'assets/m2000/grip-throttle.webp', crop:[80, 10, 690, 560], at:{
    cnm:      { x:530, y:181, r:52, tag:'b', name:'CNM', to:{ can:'w', neutral:'c', mag:'e' } },
    marker:   { x:166, y:153, r:42, tag:'t', name:'Radar marker', with:{ tdc:['c', 'PUSH IN'], tdcSlew:['n', 'ONTO HIM'] } },
    airbrake: { x:168, y:282, r:42, tag:'b' },
    magSlave: { x:411, y:262, r:36, tag:'b' } } },
  { name:'Throttle, left side', src:'assets/m2000/grip-throttle-left.webp', crop:[86, 40, 289, 400], at:{
    jammerBtn: { x:113, y:205, r:20, tag:'r' },
    panicBtn:  { x:113, y:313, r:20, tag:'r' } } },
];
