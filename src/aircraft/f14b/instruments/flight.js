import { art } from './flight.art.js';
export const gauges = [
  { id:'inVsi', view:'front', kind:'inst', x:300, y:270, w:140, h:140, name:'VSI', art,
    data: s => ({ vs: s.air.vs }), smooth:{ vs:4 }, read: s => Math.round(s.air.vs) + ' ft/min',
    draw(c, d, A) { A.face('vsi'); A.put('vsiNeedle', { rot: d.vs / 6000 * 170 - 190 }); } },
  { id:'dgRadalt', view:'front', kind:'chip', x:280, y:498, w:112, h:20, name:'RADAR ALTIMETER',
    read: s => 'RALT ' + Math.round(s.radalt.value) + ' FT' },
  { id:'ndRadalt', view:'front', kind:'needle', x:247, y:444, w:160, h:160,
    name:'RADAR ALTIMETER NEEDLE',
    lit: s => s.power && s.sw.radAltKnob === 'on',
    read: s => s.radalt.value, min: 0, max: 5000, a0: 0, a1: 317 },
];
