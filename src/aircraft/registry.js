/* ============================================================
   AIRCRAFT REGISTRY
   `aircraft` holds the modules that are actually built. `catalogue`
   is what the hangar screen lists — everything else is in the
   fold-out list of aircraft that are not built yet.

   To bring one to life: create src/aircraft/<id>/index.js, import it
   here, and hang it on the matching catalogue entry as `module`.
   Nothing else needs to change.
   ============================================================ */
import f14b from './f14b/index.js';
import fa18c from './fa18c/index.js';
import f16c from './f16c/index.js';
import f4e from './f4e/index.js';
import a10c2 from './a10c2/index.js';
import f15e from './f15e/index.js';
import mig21 from './mig21/index.js';
import av8b from './av8b/index.js';
import m2000 from './m2000/index.js';
import jf17 from './jf17/index.js';

export const aircraft = [f14b, fa18c, f16c, f4e, a10c2, f15e, mig21, av8b, m2000, jf17];

export const catalogue = [
  /* ---------------- modern jets ---------------- */
  { id:'f14b',  cat:'Modern jets', name:'F-14A/B Tomcat',       maker:'Heatblur', module:f14b },
  { id:'fa18c', cat:'Modern jets', name:'F/A-18C Hornet',       maker:'Eagle Dynamics', module:fa18c },
  { id:'f16c',  cat:'Modern jets', name:'F-16C Viper',          maker:'Eagle Dynamics', module:f16c },
  { id:'a10c2', cat:'Modern jets', name:'A-10C II Warthog',     maker:'Eagle Dynamics', module:a10c2 },
  { id:'f15e',  cat:'Modern jets', name:'F-15E Strike Eagle',   maker:'RAZBAM', module:f15e },
  { id:'av8b',  cat:'Modern jets', name:'AV-8B Harrier II', maker:'RAZBAM', module:av8b },
  { id:'m2000', cat:'Modern jets', name:'Mirage 2000C',         maker:'RAZBAM', module:m2000 },
  { id:'jf17',  cat:'Modern jets', name:'JF-17 Thunder',        maker:'Deka Ironwork', module:jf17 },
  { id:'mirf1', cat:'Cold War jets', name:'Mirage F1',          maker:'Aerges' },
  { id:'f4e',   cat:'Cold War jets', name:'F-4E Phantom II',      maker:'Heatblur', module:f4e },
  { id:'aj37',  cat:'Modern jets', name:'AJS-37 Viggen',        maker:'Heatblur' },

  /* ---------------- cold war jets ---------------- */
  { id:'mig21', cat:'Cold War jets', name:'MiG-21bis Fishbed',         maker:'Magnitude 3', module:mig21 },
  { id:'f5e',   cat:'Cold War jets', name:'F-5E Tiger II',      maker:'Eagle Dynamics' },
  { id:'mig19', cat:'Cold War jets', name:'MiG-19P Farmer',     maker:'RAZBAM' },
  { id:'f86f',  cat:'Cold War jets', name:'F-86F Sabre',        maker:'Eagle Dynamics' },
  { id:'mig15', cat:'Cold War jets', name:'MiG-15bis',          maker:'Eagle Dynamics' },
  { id:'l39',   cat:'Cold War jets', name:'L-39 Albatros',      maker:'Eagle Dynamics' },
  { id:'c101',  cat:'Cold War jets', name:'C-101 Aviojet',      maker:'AvioDev' }
];

export const byId = id => aircraft.find(a => a.id === id) || aircraft[0];
