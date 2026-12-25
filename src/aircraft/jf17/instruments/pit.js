/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · THE WHOLE COCKPIT
   The opening picture, everything in it small, and nothing here is worked. It was taken on the stand, on battery, with a good deal
   alight and the canopy open. Every screen, lamp and word of it was wiped off the photo itself (tools/photos/jf17/pit-clean.jpg); what is lit now is glass.js.

   WHAT IS OUTSIDE is the photo while the jet stands where it parks. As soon as it moves, the same place is painted afresh through the same
   camera: `outlook` below, in WebGL, a pixel at a time, so that it fits at any height, pitch, bank and heading, and its horizon is the one the HUD draws.
   All of it is DCS: the hills, the trees and the slabs are cut out of this very photo and laid flat, the runway comes from the Harrier's plate, the fields are
   made of pieces of pages 125, 126 and 128, and the clouds over which the missiles are shot are those of page 12, without the cockpit in front of them.
   When the canopy is shut its bow with the mirrors is there, from page 12 too, laid over this photo by the edge of the windshield both of them show.
   ============================================================ */
import { art } from './pit.art.js';
import { altTape, clock, gearLights, hud, master, mfcd, noseAt, speedTape, status, ufcp, ufcpDots, warnings } from './glass.js';
import * as own from '../systems.js';

const view = 'pit', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const off180 = v => ((v + 540) % 360 + 360) % 360 - 180;
const inst = o => ({ view, kind: 'inst', art, deco: true, read: () => '', ...o });
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const sheetOf = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };

/* ============================================================
   WHERE THE JET IS      metres: x right of the middle of runway 25, z along it from its beginning
   ============================================================ */
const EYE = 2.47;                                    // from the slabs of the stand, 2 by 6 m
const STAND = off180(own.STAND - own.RUNWAY), SIDE = 26, PARK = { x: 118, z: -128 }, AIM = 300, LONG = 2500, ROUND = 1400;
const gone = { t: -1, scene: '', x: 0, z: 0, u: 0, v: 0, turned: false };
/* u, v: how far the fields are from the runway's own place. They go by at the speed of the jet; the runway is where the lesson needs it */
function along(S) {
  const a = S.air, h = own.height(S), dt = S.t - gone.t, up = own.airborne(S), d = off180(a.hdg - own.RUNWAY), sc = a.scene || '';
  if (sc !== gone.scene || dt < 0 || dt > 120) Object.assign(gone, { scene: sc, x: up ? 0 : PARK.x, z: up ? -1500 : PARK.z, u: 0, v: 0, turned: false }); gone.t = S.t;
  const v = (up ? a.tas || a.ias : a.ias) * .5144 * clamp(dt, 0, 20), dx = Math.sin(d * RAD) * v, dz = Math.cos(d * RAD) * v, g = gone;
  if (!up) {
    g.z += dz;
    if (d < -.2 && sc === 'to') { g.x = Math.max(SIDE * Math.sin(-d * RAD) / Math.sin(-STAND * RAD), g.x + dx * (d < STAND + 1 ? 1 : 0)); if (d > STAND + 1) g.x = Math.min(g.x, SIDE * Math.sin(-d * RAD) / Math.sin(-STAND * RAD)); if (d < -2 && g.z > 4) { g.v += g.z - 4; g.z = 4; } if (g.z > 1900) { g.z -= 50; g.v += 50; } }
    else { g.x = 0; if (g.z > 1900) { g.z -= 50; g.v += 50; } }                  // the same every fifty metres: however long you take, you do not run off its end
    return g;
  }
  if (sc === 'lnd' && Math.abs(d) > 100) g.turned = true;
  if (sc === 'lnd' && g.turned) {                                                 // left again, round to the end of the runway, and down a beam of 3 degrees
    const e = d < 0 && d > -100 ? 0 : (d + 360) % 360, x = d < 0 && d > -100 ? 0 : -ROUND * (1 - Math.cos(e * RAD)), z = AIM - (h * .3048 + EYE) / Math.tan(3 * RAD) - ROUND * Math.sin(e * RAD), near = Math.abs(d) < 30;
    if (!near) { g.u += g.x + dx - x; g.v += g.z + dz - z; }
    g.x = x; g.z = z; return g;
  }
  g.x += dx; g.z += dz; return g;
}
const parked = S => !own.airborne(S) && S.air.ias <= 1.2 && Math.abs(off180(S.air.hdg - own.STAND)) < 4;

/* ============================================================
   THE CAMERA      the middle of the photo, its focal length, and what the HUD says is level
   ============================================================ */
const CAM = { x: 960, y: 540, f: 1061 }, BOX = { x: 0, y: 0, w: 1920, h: 944 };
/* Three directions as the camera has them: down, ahead along the ground, and right. The horizon is the line the HUD draws: turned by the bank round the flight path marker */
function level(d) {
  const N = noseAt(view), b = d.bank * RAD, rel = d.path, all = rel + d.pitch, sit = 10 * d.low;                          // on its wheels it hangs its nose a little: half a degree
  const y0 = N.y - rel * N.degY, px = N.x + Math.sin(b) * all * N.degX, py = y0 + Math.cos(b) * all * N.degY - sit, A = Math.sin(b) * N.degY, B = Math.cos(b) * N.degX;
  const unit = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const n = unit([A, B, -(A * (px - CAM.x) + B * (py - CAM.y)) / CAM.f]), nose = [N.x - CAM.x, N.y - CAM.y, CAM.f], k = dot(nose, n), f = unit(nose.map((q, i) => q - n[i] * k));
  return { n, f, r: [n[1] * f[2] - n[2] * f[1], n[2] * f[0] - n[0] * f[2], n[0] * f[1] - n[1] * f[0]] };
}
const looks = S => {
  const a = S.air, h = own.height(S), g = along(S), high = a.alt > 9000, path = a.ias < 30 ? 0 : Math.atan2(a.vs, a.ias * 101) / RAD - a.pitch, wrap = v => r2(v % 40960);
  return { stand: parked(S) ? 1 : 0, high: high ? 1 : 0, pitch: r2(a.pitch), bank: r2(a.bank), path: r2(path), hdg: r2(a.hdg), h: h < 60 ? r2(h) : r1(h), low: r3(1 - ramp(h, 2, 60)), x: high ? 0 : r2(g.x), z: high ? 0 : r2(g.z), u: high ? 0 : wrap(g.u), v: high ? 0 : wrap(g.v), base: a.scene === 'sd10' ? 300 : 20 };
};

/* ============================================================
   THE OUTLOOK      a few flat panes, and what every pixel of them sees
   ============================================================ */
/* only where there is a window: rows of 59 pixels, from where to where */
const PANES = [[[0,468],[542,1374],[1458,1920]],[[0,402],[484,1432],[1513,1920]],[[0,358],[438,785],[821,1095],[1130,1478],[1557,1920]],[[0,323],[402,790],[825,1090],[1125,1514],[1593,1920]],[[0,294],[373,1542],[1622,1920]],[[0,271],[352,1565],[1645,1920]],[[0,253],[337,781],[1132,1579],[1662,1920]],[[0,241],[327,523],[1385,1581],[1675,1920]],[[0,234],[323,458],[1457,1472],[1565,1593],[1682,1920]],[[0,234],[322,414],[1512,1594],[1682,1920]],[[0,238],[324,389],[1526,1588],[1677,1920]],[[0,239],[1676,1920]],[[0,197],[1718,1920]],[[0,150],[1766,1920]],[[0,102],[1814,1920]],[[0,48],[1868,1920]]].flatMap((row, i) => row.map(([a, b]) => [a - 2, i * 59, b - a + 4, 59]));
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec4 box; uniform float q, f, H, turn, hdg, high, base; uniform vec2 mid, pos, off; uniform vec3 N, A, R;
uniform sampler2D fields, runway, slabs, grass, hills, trees, sky, no; out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p){ vec2 i = floor(p), u = fract(p); u = u*u*(3.-2.*u); return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
/* how much of this pixel lies between a and b */
float band(float v, float a, float b, float w){ w = max(w, .02); return clamp((v-a)/w+.5, 0., 1.) - clamp((v-b)/w+.5, 0., 1.); }
vec3 above(float el, float az){
  float w = .5+.5*cos(radians(az-319.)); return mix(mix(vec3(.72,.85,.905), vec3(.90,.935,.945), w*w), mix(vec3(.33,.54,.75), vec3(.44,.63,.80), w), 1.-exp(-max(el-5.,0.)/23.)); }
void main(){
  vec2 px = vec2(gl_FragCoord.x/q + box.x, box.y + box.w - gl_FragCoord.y/q); vec3 r = vec3(px - mid, f);
  float a = dot(r,A), b = dot(r,R), c = dot(r,N), l = length(vec2(a,b)), el = degrees(atan(-c,l)), az = hdg + degrees(atan(b,a));
  if (high > .5) { vec2 w = vec2((az-base)/120.+.5, (35.-el)/75.); o = vec4(textureGrad(sky, w, dFdx(w), dFdy(w)).rgb, 1.); return; }
  float ha = mod(az - 49., 360.) + 49.;
  vec3 far = textureLod(hills, vec2((ha-229.)/90.+.5, .86), 4.).rgb;                       // the haze at the foot of the hills
  vec3 col = textureLod(hills, vec2((ha-229.)/90.+.5, (6.05-el)*20./151.), 0.).rgb;
  col = mix(col, above(el, ha), smoothstep(4.0, 5.6, el)); col = mix(col, far, smoothstep(1.7, .15, el)*.9);
  float D = 1e5, cc = max(c, l*1e-5), t = H/cc; D = l*t;
  float cs = cos(turn), sn = sin(turn); vec2 g = vec2(b,a)*t, W = pos + vec2(g.x*cs + g.y*sn, -g.x*sn + g.y*cs);
  vec2 dx = dFdx(W), dy = dFdy(W);
  if (c > 0.) {
    float wide = length(vec2(length(dx), length(dy))), foot = wide*.7;
    vec2 L = W + off, u = L/2048., m = mat2(.8,.6,-.6,.8)*L/7300.;
    vec3 land = textureGrad(fields, u, dx/2048., dy/2048.).rgb, big = textureGrad(fields, m, dx/7300., dy/7300.).rgb;
    land *= mix(vec3(1.), big/vec3(.459,.462,.323), .42); land = mix(land, big, .45*smoothstep(2500., 9000., D));
    float near = 1.-smoothstep(150., 900., D); if (near > 0.) { vec3 s = textureGrad(grass, L/23., dx/23., dy/23.).rgb; land *= mix(1., s.g/.612, near); }
    /* the airfield */
    vec2 e = W + 60.*(vec2(noise(L/90.), noise(L/90.+7.))-.5); float field = smoothstep(700., 560., abs(e.x-60.))*smoothstep(-560., -400., e.y)*smoothstep(3300., 3100., e.y);
    if (field > 0.) {
      vec3 s = textureGrad(grass, L/31., dx/31., dy/31.).rgb, s2 = textureGrad(grass, L.yx/210., dx.yx/210., dy.yx/210.).rgb, s3 = textureGrad(grass, L/3.7, dx/3.7, dy/3.7).rgb;
      vec3 G = s*mix(vec3(1.), s2/vec3(.612,.612,.439), .8)*mix(1., s3.g/.612, .6*(1.-smoothstep(10.,60.,D)))*vec3(.98,1.,.96); land = mix(land, G*(.9+.2*noise(L/55.)), field);
      float ax = abs(W.x), zz = W.y; float wx = length(vec2(dx.x,dy.x)), wz = length(vec2(dx.y,dy.y));
      /* concrete: where it parks, and the ways to the runway */
      float slab = band(W.x, 27., 330., wx)*band(zz, -190., 26., wz) + band(W.x, 220., 420., wx)*band(zz, 500., 1300., wz) + band(W.x, 170., 188., wx)*band(zz, 25.5, 2480., wz) + band(W.x, 27., 221., wx)*(band(zz, 890., 912., wz)+band(zz, 1700., 1722., wz)+band(zz, 2460., 2482., wz)) + band(W.x, -90., -27., wx)*band(zz, 2., 24., wz);
      slab = clamp(slab, 0., 1.);
      if (slab > 0.) {
        vec2 p = W - vec2(118., -128.); float k = radians(-25.); p = vec2(p.x*cos(k) - p.y*sin(k), p.x*sin(k) + p.y*cos(k)); vec2 w = vec2((p.x-3.42)/4., 1.-(p.y-12.95)/11.98);
        vec2 gx = vec2(dx.x*cos(k)-dx.y*sin(k), -(dx.x*sin(k)+dx.y*cos(k)))/vec2(4.,11.98), gy = vec2(dy.x*cos(k)-dy.y*sin(k), -(dy.x*sin(k)+dy.y*cos(k)))/vec2(4.,11.98);
        vec3 C = textureGrad(slabs, w, gx, gy).rgb; C *= .90 + .10*noise(p/7.) + .07*noise(p/vec2(1.7,23.)) + .06*noise(p/vec2(.35,.9)); land = mix(land, C, slab);
      }
      float run = band(W.x, -29., 29., wx)*band(zz, -190., 2560., wz);
      if (run > 0.) {
        vec2 w = vec2(W.x/60.+.5, -zz/70.); vec3 C = textureGrad(runway, w, dx*vec2(1./60.,-1./70.), dy*vec2(1./60.,-1./70.)).rgb; C *= (.93 + .09*noise(vec2(W.x/3., zz/31.)) + .07*noise(W/vec2(.9, 5.)));
        float ez = min(zz, 2500.-zz), paint = 0.;
        paint += band(ax, 23.2, 24.2, wx);
        paint += band(ez, 5., 34., wz)*band(abs(mod(ax, 5.4)-2.7), -1., 1.35, wx)*step(ax, 21.6);
        float dash = mod(zz-78., 50.); paint += band(ax, -1., .45, wx)*band(dash, 0., 30., wz)*step(62., ez);
        vec2 num = zz < 1250. ? vec2(W.x, zz) : vec2(-W.x, 2500.-zz); if (num.y > 42. && num.y < 53. && abs(num.x) < 8.) paint += textureGrad(no, vec2(num.x/16.+.5, (53.-num.y)/11.*.5 + (zz < 1250. ? 0. : .5)), dx/vec2(16.,-22.), dy/vec2(16.,-22.)).r;
        float wear = .62 + .3*noise(W*vec2(2.3,.6)) ; C = mix(C, vec3(.86,.86,.83), clamp(paint,0.,1.)*wear);
        float rub = smoothstep(9., 3., ax + 3.*noise(vec2(W.x, zz/9.)))*(smoothstep(110., 190., ez)*smoothstep(560., 330., ez)); C *= 1. - rub*(.38 + .3*noise(vec2(W.x*2.6, zz/38.)));
        land = mix(land, C, run);
      }
    }
    float thick = 1.-exp(-pow(D/11500., 1.15)); land = mix(land, far, clamp(thick, 0., 1.)); col = mix(col, land, clamp(c/l*1200., 0., 1.));
  }
  /* the trees round the field: a kilometer away, as they are seen from the ground. From higher up they are in the fields */
  float show = 1.-smoothstep(40., 110., H); if (show > 0.) { float foot = -degrees(atan(H, 980.)), v = .87-(el-foot)/2.02; if (v > .01 && v < .99) { vec4 T = textureLod(trees, vec2((ha-229.)/76.8+.5, v), 0.); col = mix(col, mix(T.rgb, far, .06), T.a*show); } }
  o = vec4(col, 1.);
}`;
const MAPS = { fields: [1024, 1024], runway: [512, 512], slabs: [256, 512], grass: [256, 256], hills: [1555, 151, 2048, 256, 1], trees: [1536, 42, 2048, 64, 1], sky: [1920, 1200, 2048, 1024, 1] };
let glass = null;                                    // the one canvas all of this is painted on, and what belongs to it
const canGL = () => typeof document !== 'undefined' && typeof WebGL2RenderingContext !== 'undefined';
/* a cut-out taken off the sheet, by way of the canvas that is about to be painted */
function taken(c, A, id, w, h) {
  const v = sheetOf(w, h), k = v.getContext('2d'), p = art.sprites[id], wide = Math.max(300, c.canvas.width), high = Math.max(300, c.canvas.height); if (!p) return v;
  for (let y = 0; y < h; y += high) for (let x = 0; x < w; x += wide) { const n = Math.min(wide, w - x), m = Math.min(high, h - y); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, m); A.put(id, { dx: -p[4] - x, dy: -p[5] - y }); k.drawImage(c.canvas, 0, 0, n, m, x, y, n, m); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
  return v;
}
/* a piece of ground or sky, without the last pixel all round, which is half gone */
const flat = {}, piece = (c, A, id) => flat[id] ||= (() => { const [w, h] = MAPS[id], v = sheetOf(w, h); v.getContext('2d').drawImage(taken(c, A, id, w, h), 1.5, 1.5, w - 3, h - 3, 0, 0, w, h); return v; })();
function start(c, A) {
  const canvas = sheetOf(16, 16), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) return { gl: null };
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('outlook: ' + gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); const at = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const fine = gl.getExtension('EXT_texture_filter_anisotropic'), u = {}; let unit = 0;
  for (const n of ['box', 'q', 'f', 'H', 'turn', 'hdg', 'high', 'base', 'mid', 'pos', 'off', 'N', 'A', 'R', 'no', ...Object.keys(MAPS)]) u[n] = gl.getUniformLocation(p, n);
  const load = (name, img, mirror) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mirror ? gl.MIRRORED_REPEAT : gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, mirror ? gl.CLAMP_TO_EDGE : gl.REPEAT);
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(fine.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); gl.uniform1i(u[name], unit++);
  };
  for (const id in MAPS) { const [w, h, W, H, m] = MAPS[id], v = piece(c, A, id); if (!W) { load(id, v, m); continue; } const s = sheetOf(W, H); s.getContext('2d').drawImage(v, 0, 0, w, h, 0, 0, W, H); load(id, s, m); }
  /* the two numbers of the runway, 25 and 07 */
  const no = sheetOf(256, 256), k = no.getContext('2d'); k.fillStyle = '#000'; k.fillRect(0, 0, 256, 256); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = 'bold 118px Arial, sans-serif'; [['25', 64], ['07', 192]].forEach(([t, y]) => { k.save(); k.translate(128, y + 5); k.scale(1.05, 1.32); k.fillText(t, 0, 0); k.restore(); }); load('no', no, 1);
  canvas.addEventListener('webglcontextlost', () => { glass = null; });
  return { gl, canvas, u, q: 1, slow: 0, n: 0, cost: 0, at: 0, key: '', panes: null };
}
/* What is outside, painted into c as the camera of a photo sees it. `box` the part of the photo, `cam` its camera, `way` its three directions, `d` where the jet is. `from` is the canvas A paints on, still empty */
export function outlook(c, A, d, { box = BOX, cam = CAM, way = level(d), from = c, panes = PANES } = {}) {
  if (canGL() && !glass) glass = start(from, A); const G = glass;
  if (!G || !G.gl) return plain(c, A, d, box, cam, way, from);
  const now = performance.now(), key = JSON.stringify([d, box, cam]), show = () => c.drawImage(G.canvas, box.x, box.y, box.w, box.h); if (key === G.key || G.slow > 2 && panes === G.panes && now - G.at < 3 * G.cost) return show();      // without a graphics card not every moment gets a picture of its own
  const { gl, u, canvas } = G, w = Math.round(box.w * G.q), h = Math.round(box.h * G.q); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  if (panes !== G.panes) { G.panes = panes; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(panes.flatMap(([x, y, a, b]) => { const l = (x - box.x) / box.w * 2 - 1, r = (x + a - box.x) / box.w * 2 - 1, t = 1 - (y - box.y) / box.h * 2, f = 1 - (y + b - box.y) / box.h * 2; return [l, t, r, t, l, f, l, f, r, t, r, f]; })), gl.STATIC_DRAW); }
  gl.viewport(0, 0, w, h); gl.uniform4f(u.box, box.x, box.y, box.w, box.h); gl.uniform1f(u.q, G.q); gl.uniform1f(u.f, cam.f); gl.uniform2f(u.mid, cam.x, cam.y);
  gl.uniform1f(u.H, Math.max(0, d.h) * .3048 + EYE); gl.uniform1f(u.turn, off180(d.hdg - own.RUNWAY) * RAD); gl.uniform1f(u.hdg, d.hdg); gl.uniform1f(u.high, d.high); gl.uniform1f(u.base, d.base); gl.uniform2f(u.pos, d.x, d.z); gl.uniform2f(u.off, d.u, d.v);
  gl.uniform3f(u.N, ...way.n); gl.uniform3f(u.A, ...way.f); gl.uniform3f(u.R, ...way.r); gl.drawArrays(gl.TRIANGLES, 0, panes.length * 6);
  if (G.n < 12 || G.slow > 2) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); G.cost = performance.now() - now; if (++G.n > 1 && G.cost > 250) { G.slow = 9; G.q = .5; } if (G.n > 2 && G.n < 12 && G.cost > 24 && ++G.slow > 2) G.q = .5; }
  G.at = performance.now(); G.key = key; show();
}
/* where there is no WebGL: the hills or the clouds in one piece, turned with the horizon, and one color of ground */
function plain(c, A, d, box, cam, { n }, from) {
  const lean = Math.atan2(n[0], n[1]), up = Math.asin(clamp(n[2], -1, 1)), id = d.high ? 'sky' : 'hills', v = piece(from, A, id), k = d.high ? 18.5 / 16 : 19 / 20, [w, h] = MAPS[id], zero = d.high ? 560 : 121;
  c.save(); c.beginPath(); c.rect(box.x, box.y, box.w, box.h); c.clip(); c.fillStyle = 'rgb(176,203,222)'; c.fillRect(box.x, box.y, box.w, box.h);
  c.translate(cam.x, cam.y); c.rotate(-lean); c.translate(-off180(d.hdg - (d.high ? d.base : own.STAND)) * 19 % (w * k), -cam.f * Math.tan(up));
  if (!d.high) { const g = c.createLinearGradient(0, 0, 0, 500); g.addColorStop(0, 'rgb(178,196,190)'); g.addColorStop(1, 'rgb(118,128,92)'); c.fillStyle = g; c.fillRect(-6000, 0, 12000, 3000); }
  for (let i = -2; i <= 2; i++) { c.save(); c.scale(i % 2 ? -1 : 1, 1); c.beginPath(); c.rect(-w * k / 2 + (i % 2 ? -1 : 1) * i * w * k, -zero * k, w * k, (d.high ? h : zero) * k); c.clip(); c.drawImage(v, -w * k / 2 + (i % 2 ? -1 : 1) * i * w * k, -zero * k, w * k, h * k); c.restore(); }
  c.restore();
}

/* the two sheets of the HUD and what they leave of the light, measured on both sides of their edges */
const OUTER = [[792, 98], [782.4, 42.6], [853.5, 12.8], [1061, 12.8], [1132.8, 42.4], [1124, 98], [1121, 347], [796, 347]], INNER = [[805.4, 68], [803.8, 50], [865.5, 24], [1049, 24], [1111.8, 49.6], [1109.4, 68], [1084, 300], [1082, 347], [833, 347], [832, 300]];
let layer = null;
const outside = inst({
  id: 'outside_pit', name: 'OUTSIDE', ...BOX, smooth: { stand: 3 },
  data(S) {
    const d = looks(S); if (d.stand) return { stand: 1, high: 0, pitch: 0, bank: 0, path: 0, hdg: d.hdg, h: 0, low: 1, x: d.x, z: d.z, u: 0, v: 0, base: 20 };
    const p = own.hudPicture(S), b = S.bogey; if (d.high && b) { const q = off180(b.brg - S.air.hdg), e = Math.atan2(b.alt - S.air.alt, b.rng * 6076) / RAD - S.air.pitch; Object.assign(d, { bx: r2(q), by: r2(e), big: r2(clamp(4 / b.rng, .2, 4)), shot: S.fly ? p.shot || 1 : 0, hit: S.gone ? 1 : 0 }); }
    return d;
  },
  draw(c, d, A) {
    if (d.stand < .995) {
      layer ||= sheetOf(BOX.w, BOX.h); const k = layer.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, BOX.w, BOX.h);
      /* what is taken off the sheet comes by way of the canvas: before anything is on it */
      if (!flat.win) { flat.win = taken(c, A, 'win', 1920, 944); }
      outlook(k, A, d, { from: c }); if (d.high) him(k, d);
      k.globalCompositeOperation = 'multiply'; k.fillStyle = 'rgb(217,229,242)'; k.beginPath(); for (const P of [OUTER, INNER]) { P.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.closePath(); } k.fill('evenodd');
      const f = k.createLinearGradient(0, 110, 0, 148); f.addColorStop(0, 'rgb(186,199,234)'); f.addColorStop(1, 'rgb(214,221,232)'); k.fillStyle = f; path(k, INNER); k.fill();
      k.globalCompositeOperation = 'destination-in'; k.drawImage(flat.win, 0, 0); k.globalCompositeOperation = 'source-over';
      if (d.stand > .005) A.face('stand'); c.save(); c.globalAlpha *= 1 - d.stand; A.put('rim'); c.drawImage(layer, 0, 0); A.put('edges'); c.restore();       // for a moment one goes over into the other
    } else A.face('stand');
  },
  read: S => parked(S) ? 'the stand' : S.air.alt > 9000 ? 'over the clouds' : own.airborne(S) ? 'the land around the field' : 'the airfield',
});
/* The one the missiles are for: a jet far away, the smoke of the missile, the hit */
function him(k, d) {
  if (d.bx === undefined || Math.abs(d.bx) > 40) return; const N = noseAt(view), x = N.x + d.bx * N.degX, y = N.y - d.by * N.degY, s = Math.max(.9, d.big * 1.05);
  k.save(); k.translate(x, y); k.rotate(-d.bank * RAD); k.fillStyle = 'rgba(52,58,66,.85)'; k.beginPath(); k.ellipse(0, 0, s * .32, s * .3, 0, 0, 7); k.fill(); k.fillRect(-s, -s * .06, 2 * s, s * .16); k.fillRect(-s * .07, -s * .6, s * .14, s * .6);
  if (d.hit) { const g = k.createRadialGradient(0, 0, 0, 0, 0, 9); g.addColorStop(0, 'rgba(255,226,150,.95)'); g.addColorStop(.35, 'rgba(250,140,40,.8)'); g.addColorStop(1, 'rgba(60,50,48,0)'); k.fillStyle = g; k.fillRect(-9, -9, 18, 18); const m = k.createLinearGradient(0, 0, 10, 60); m.addColorStop(0, 'rgba(52,48,50,.7)'); m.addColorStop(1, 'rgba(70,68,72,0)'); k.strokeStyle = m; k.lineWidth = 3; k.lineCap = 'round'; line(k, [0, 2], [3, 20], [9, 60]); }
  k.restore();
  if (d.shot) { const g = k.createLinearGradient(N.x, 330, x, y); g.addColorStop(0, 'rgba(236,236,240,0)'); g.addColorStop(.5, 'rgba(236,236,240,.35)'); g.addColorStop(1, 'rgba(240,240,244,.7)'); const p = clamp(d.shot / 100, .05, 1), u = v => v * (1 - (1 - p) ** 2); k.strokeStyle = g; k.lineWidth = 1.6; line(k, [N.x + 60, 345], [N.x + 60 + (x - N.x - 60) * u(.6), 345 + (y - 345) * u(.75)], [N.x + 60 + (x - N.x - 60) * u(1), 345 + (y - 345) * u(1)]); }
}

/* ============================================================
   THE CANOPY      open in the photo. Its bow comes down from above and behind; shut, it lies on the sill. The mirrors show where the jet is
   ============================================================ */
const MIRRORS = [['L', 130, 170, [[182.9, 190], [211.7, 194.7], [241.9, 210.7], [257.8, 235.3], [259.4, 263.2], [253.1, 392], [238.1, 520.7], [226.3, 551.9], [204.5, 558.4], [173.3, 546.5], [153.2, 515.6], [143.6, 465], [136.4, 380.3], [142.7, 312.9], [153.6, 250.6], [164.5, 208.1]]],
  ['R', 1635, 160, [[1692.5, 171], [1711, 169.2], [1732, 174.2], [1746.5, 196.5], [1761.2, 258.9], [1767.8, 323.3], [1765.7, 406.8], [1755.1, 474.3], [1734.5, 514.1], [1708, 530.8], [1676.8, 535.8], [1658.7, 521.7], [1652, 455.8], [1646.9, 353.1], [1642.9, 260.4], [1646.9, 208.9], [1665.3, 182.6]]]];
const canopy = inst({
  id: 'canopy_pit', name: 'CANOPY', x: 0, y: 0, w: 1920, h: 980, data: S => ({ up: r3(S.canopy), on: S.air.alt > 9000 ? 2 : own.airborne(S) ? 1 : 0 }), smooth: { up: 9 },
  draw(c, d, A) {
    if (d.up > .985) return; c.save(); c.translate(960, -1250 * d.up); const k = 1 + .5 * d.up; c.scale(k, k); c.translate(-960, 0); A.put('bowL'); A.put('bowR');
    if (d.on !== 1) for (const [s, x, y, P] of MIRRORS) { const id = (d.on ? 'cloud' : 'mir') + s, p = art.sprites[id]; if (!p) continue; c.save(); path(c, P); c.clip(); A.put(id, { dx: x - p[4], dy: y - p[5] }); c.restore(); }
    c.restore();
  },
  read: S => S.canopy > .98 ? 'open' : S.canopy < .02 ? 'shut' : 'on its way',
});

/* ============================================================
   SWITCHES THAT ARE WORKED IN OTHER PICTURES      a few pixels each, but they must not say something else
   ============================================================ */
const gear = inst({ id: 'gearLever_pit', name: 'LANDING GEAR LEVER', x: 474, y: 910, w: 94, h: 162, data: S => ({ up: S.sw.gearLever === 'up' ? 1 : 0 }), draw(c, d, A) { if (d.up) A.face('gearUp'); }, read: S => S.sw.gearLever === 'up' ? 'UP' : 'DN' });
/* the photo has them turned up, pointer to the right; left is off, up is the middle */
const KNOB = { min: 270, off: 270, mid: 0, max: 90 };
const knob = (id, face, x, name) => inst({ id: id + '_pit', name, x: x - 20, y: 610, w: 40, h: 30, data: S => ({ a: KNOB[S.sw[id]] ?? 90 }), smooth: { a: 14 },
  draw(c, d, A) { if (Math.abs(d.a - 90) < .5) return; A.face(face); const s = Math.sin((d.a - 0) * RAD), k = Math.cos(d.a * RAD), y = 625.2, at = r => [x + s * r * 14.2, y - k * r * 9.6]; c.lineCap = 'butt'; c.strokeStyle = 'rgba(24,26,31,.85)'; c.lineWidth = 4.6; line(c, at(-.18), at(.98)); c.strokeStyle = 'rgb(206,206,200)'; c.lineWidth = 1.9; line(c, at(-.06), at(.97)); },
  read: S => ({ min: 'LEFT', off: 'OFF', mid: 'MIDDLE', max: 'RIGHT' })[S.sw[id]] || '' });
const chute = inst({ id: 'dragChute_pit', name: 'D/CH SWITCH', x: 494, y: 652, w: 44, h: 42, data: S => ({ t: { deploy: -1, mid: 0, jett: 1 }[S.sw.dragChute] ?? 0 }), smooth: { t: 22 },
  draw(c, d, A) { if (Math.abs(d.t) < .02) return; A.face('dch'); const x = 509.5 + (d.t > 0 ? 1.4 : -.8) * Math.abs(d.t), y = 675 + d.t * (d.t < 0 ? 9.5 : 7); c.lineCap = 'round'; c.strokeStyle = 'rgba(12,13,15,.6)'; c.lineWidth = 6; line(c, [518, 669], [x + 1.2, y + 1.4]); c.strokeStyle = 'rgb(104,110,116)'; c.lineWidth = 3.4; line(c, [518, 668.6], [x, y]); c.fillStyle = 'rgb(168,168,160)'; c.beginPath(); c.arc(x, y, 2.8, 0, 7); c.fill(); },
  read: S => ({ deploy: 'DEPLOY', mid: 'MIDDLE', jett: 'JETT' })[S.sw.dragChute] || '' });
/* off in the photo, the lever down to the right */
const clockSw = inst({ id: 'clockSw_pit', name: 'CLOCK SWITCH', x: 1392, y: 744, w: 24, h: 26, data: S => ({ on: S.sw.clockSw === 'on' ? 1 : 0 }),
  draw(c, d) { if (!d.on) return; c.fillStyle = 'rgb(33,33,32)'; path(c, [[1401.6, 760.4], [1409, 760], [1409, 767.4], [1402, 767.4]]); c.fill(); c.lineCap = 'round'; c.strokeStyle = 'rgb(128,124,120)'; c.lineWidth = 2.6; line(c, [1403.4, 756.6], [1407.2, 752.2]); }, read: S => S.sw.clockSw === 'on' ? 'ON' : 'OFF' });

/* The magnetic compass: a card that floats round, its figures in tens of degrees growing to the left. Read off the photo: 30 degrees are 17 pixels in the middle, and the line stands 17 degrees right of it */
const compass = inst({ id: 'compass_pit', name: 'COMPASS', x: 1500, y: 500, w: 70, h: 40, data: S => { const m = off180(S.air.hdg - 6) * RAD; return { s: r3(Math.sin(m)), k: r3(Math.cos(m)) }; }, smooth: { s: 3, k: 3 },
  draw(c, d, A) {
    A.face('card'); const h = Math.atan2(d.s, d.k) / RAD; c.save(); path(c, [[1505.5, 509], [1535, 511.5], [1564, 509], [1561, 533.5], [1535, 536], [1503.5, 533.5]]); c.clip(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 8.4px Arial, sans-serif';
    for (let v = 0; v < 360; v += 5) { const a = (17 + off180(h - v)) * RAD; if (Math.abs(a) > 1.25) continue; const k = Math.cos(a), x = 1536.5 + 33 * Math.sin(a), y = 511 + 2.6 * k; c.strokeStyle = `rgba(150,152,146,${r2(.15 + .5 * k)})`; c.lineWidth = .9; line(c, [x, y], [x - .4, y + (v % 10 ? 4 : 6.4)]); if (v % 30) continue; c.save(); c.translate(x - .8, y + 11.6); c.scale(Math.max(.35, k), 1); c.fillStyle = `rgba(186,188,182,${r2(.25 + .55 * k)})`; c.fillText(String(v / 10), 0, 0); c.restore(); }
    c.restore(); c.strokeStyle = 'rgba(222,220,212,.9)'; c.lineWidth = 1.2; line(c, [1548.2, 506], [1547.4, 512], [1543.6, 533]);
  },
  read: S => `${Math.round((S.air.hdg - 6 + 720) % 360)}\u00b0 magnetic` });

/* What the lamps threw on the panels round them, wiped off: wider than the canvas of the lamps themselves */
const wiped = (id, face, x, y, w, h) => inst({ id, name: 'PANEL', x, y, w, h, data: () => ({ on: 1 }), draw(c, d, A) { A.face(face); } });

/* ---------------- with light in it ---------------- */
const lit = { view, deco: true, art };
export const gauges = [
  outside, canopy, wiped('panelW_pit', 'warnP', 1338, 904, 264, 174), wiped('panelG_pit', 'gearP', 334, 884, 244, 194), wiped('panelM_pit', 'master', 632, 372, 168, 94),
  hud({ ...lit, id: 'hud_pit' }), speedTape({ ...lit, id: 'asi_pit' }), altTape({ ...lit, id: 'alt_pit' }),
  mfcd({ ...lit, id: 'mfcdL_pit', side: 'l', face: 'mfcdL' }), mfcd({ ...lit, id: 'mfcdC_pit', side: 'c', face: 'mfcdC' }), mfcd({ ...lit, id: 'mfcdR_pit', side: 'r', face: 'mfcdR' }),
  ufcp({ ...lit, id: 'ufcpG_pit', face: 'ufcp' }), ufcpDots({ ...lit, id: 'hnsG_pit' }), status({ ...lit, id: 'statG_pit', face: 'stat' }), master({ ...lit, id: 'masterW_pit', face: 'master' }), warnings({ ...lit, id: 'warnP_pit', face: 'warnP' }),
  compass, gearLights({ ...lit, id: 'gearLts_pit', face: 'gearP' }), gear, clock({ ...lit, id: 'clock_pit' }),
  knob('hudCont', 'contK', 844, 'HUD CONT'), knob('hudBrt', 'brtK', 900.5, 'HUD BRT'), knob('ufcpBrt', 'ufK', 1071, 'UFCP BRT'), chute, clockSw,
];
