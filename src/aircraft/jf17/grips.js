/* The Thunder's stick, from behind and from its left, and the throttle: screenshots on pages 59 and 52 of Chuck's guide, cut by
   tools/make-grips.py. S5 is on the right cheek of the stick's head: from behind it is seen from the side, at the edge.
   Not here, for nothing in the trainer asks for them: the autopilot button S7, the video button S9, the radio switch T4 and the antenna wheel T6.
   What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/jf17/grip-stick.webp', crop:[30, 40, 630, 650], at:{
    wpnRel:  { x:190, y:239, r:38, tag:'t', name:'S3 weapon release' },
    s6:      { x:373, y:324, r:56, tag:'t', name:'S6 trim', with:{ trimPitch:{ up:'n', down:'s' }, trimRoll:{ left:'w', right:'e' } } },
    mslType: { x:552, y:398, r:36, tag:'b', name:'S8 missile type' },
    scHat:   { x:131, y:371, r:52, tag:'b', name:'S2 sensor control', to:{ fwd:'n', aft:'s', left:'w', right:'e' }, with:{ scSw:['c', 'PRESS'] } },
    ssSw:    { x:192, y:565, r:42, tag:'r', name:'S1 sensor selection', to:{ fwd:'n', aft:'s', left:'w', right:'e' } },
    nwsBtn:  { x:572, y:108, r:32, tag:'l', name:'S5 step / nosewheel' } } },
  { name:'Stick, from the left', src:'assets/jf17/grip-front.webp', crop:[130, 200, 560, 620], at:{
    trigger: { x:226, y:390, r:44, tag:'t', name:'S4 trigger' } } },
  { name:'Throttle', src:'assets/jf17/grip-throttle.webp', crop:[190, 380, 830, 890], at:{
    mms:        { x:438, y:576, r:50, tag:'t', name:'T1 master mode', to:{ aa:'n', nav:'c', ag:'s' }, with:{ mmsUp:['nn', 'UP AGAIN'] } },
    cms:        { x:696, y:516, r:50, tag:'b', name:'T2 countermeasures', to:{ fwd:'n', aft:'s' }, with:{ cage:['c', 'PRESS'] } },
    speedBrake: { x:370, y:642, r:30, tag:'l', name:'T3 brakes' },
    t5:         { x:338, y:708, r:36, tag:'b', name:'T5 radar marker', with:{ tdcSlew:['n', 'ONTO HIM'], tdc:['c', 'PRESS'] } } } },
];
