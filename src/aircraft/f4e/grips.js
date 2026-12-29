/* The Phantom's stick and throttles, and the back seat's hand control: screenshots on pages 68, 72 and 92 of Chuck's guide, cut by
   tools/make-grips.py. The throttles are there twice: from the front, where the thumb and finger switches are, and from behind,
   where the ignition buttons are. FWD is up on a hat and AFT is down, whichever way the picture looks.
   The microphone switch under the speed brakes, the bomb button and the quick release lever do nothing in the trainer: they have no ring.
   What the entries mean: src/core/grips.js. */
export const grips = [
  { name:'Control stick', src:'assets/f4e/grip-stick.webp', crop:[880, 80, 1300, 570], at:{
    pitchTrim: { x:1196, y:184, r:36, tag:'b', name:'Trim hat', to:{ nosedown:'n', noseup:'s' }, with:{ rollTrim:{ lwd:'w', rwd:'e' } } },
    trig:      { x:982, y:282, r:30, tag:'l', name:'Trigger', with:{ trigger1:['n', 'FIRST STOP'], trigger:['s', 'SQUEEZE \u00b7 2nd stop'] } },
    refuelBtn: { x:1056, y:405, r:32, tag:'t', name:'Air refueling release' },
    nwsBtn:    { x:959, y:494, r:28, tag:'b', name:'Auto acquisition' } } },
  { name:'Throttles', src:'assets/f4e/grip-throttle.webp', crop:[80, 130, 530, 660], at:{
    pinky:      { x:428, y:222, r:34, tag:'l', name:'Pinky switch', to:{ radar:'n', heat:'c', gun:'s' }, with:{ rejectBtn:['e', 'REJECT \u00b7 UP'] } },
    dispBtn:    { x:437, y:366, r:32, tag:'b', name:'Dispense' },
    cageBtn:    { x:357, y:512, r:32, tag:'b', name:'CAGE' },
    speedBrake: { x:158, y:524, r:38, tag:'b', name:'Speed brakes', to:{ in:'n', stop:'c', out:'s' } } } },
  { name:'Throttles, from behind', src:'assets/f4e/grip-ignition.webp', crop:[170, 90, 680, 680], at:{
    ignL: { x:241, y:407, r:34, tag:'t', name:'Left ignition' },
    ignR: { x:332, y:579, r:34, tag:'b', name:'Right ignition' } } },
  { name:'Antenna hand control', src:'assets/f4e/grip-hand.webp', crop:[990, 90, 1370, 570], at:{
    wTrigger: { x:1112, y:394, r:30, tag:'b', name:'Action switch', with:{ wTrig1:['n', 'HALF ACTION'], wTrig:['s', 'FULL ACTION'] } },
    wChal:  { x:1064, y:212, r:28, tag:'t', name:'Challenge' },
    wElev:  { x:1130, y:305, r:36, tag:'t', nudge:[58, 0], name:'Elevation wheel' },
    wSlew:  { x:1238, y:330, r:40, tag:'b', name:'Stick: cursor' } } },
];
