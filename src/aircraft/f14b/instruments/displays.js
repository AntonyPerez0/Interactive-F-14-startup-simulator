export const gauges = [
  { id:'scVdi', view:'front', kind:'screen', x:800, y:291, w:322, h:320,
    name:'VDI', lit: s => s.power && s.sw.vdiPower === 'on' },
  { id:'scHsd', view:'front', kind:'screen', x:804, y:714, w:326, h:332,
    name:'HSD', lit: s => s.power && s.sw.hsdPower === 'on', ins: true },
  { id:'scVdiC', view:'consoles', kind:'screen', x:800, y:291, w:322, h:320,
    name:'VDI', lit: s => s.power && s.sw.vdiPower === 'on' },
  { id:'scHsdC', view:'consoles', kind:'screen', x:804, y:714, w:326, h:332,
    name:'HSD', lit: s => s.power && s.sw.hsdPower === 'on', ins: true },
];
