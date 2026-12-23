#!/usr/bin/env python3
"""The seat between the consoles of the F-14B: a model of it, and the photo it goes in.

    python3.11 -m venv v && v/bin/pip install bpy pillow       (Blender as a module, about 400 MB)
    v/bin/python tools/f14b-seat.py seat.png 2 96              the picture, some minutes
    v/bin/python tools/f14b-seat.py --join seat.png            into assets/f14b/pilot-consoles-seat.jpg

The Consoles photo came with a second copy of the front panel in the middle, where the
pilot sits. This is a GRU-7A seat modelled from scratch, with nothing taken from the game
or from a photograph, seen from over the pilot's head with forward at the top, as the
consoles are. The photo as it came is in tools/photos/f14b, and the switches are still
cut from that where it is the better source. /assets is cached for good, so a new picture
needs a new name: change it here and in src/aircraft/f14b/index.js.

In the model a unit is an inch: x right, y forward, z up, the top of the seat pan at 0.
"""
import pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
X0, X1 = 677, 1277                       # from one console to the other, in the photo


def join(png):
    import numpy as np
    from PIL import Image
    im = np.asarray(Image.open(ROOT / 'tools/photos/f14b/pilot-consoles.jpg').convert('RGB')).astype(float) / 255
    s = np.asarray(Image.open(png).convert('RGB').resize((X1 - X0, 1080), Image.LANCZOS)).astype(float) / 255
    s = s ** 1.12 * np.array([.97, .98, 1.0]) * .92
    h, w = s.shape[:2]; x = np.arange(w)
    s *= (.35 + .65 * np.clip(np.minimum(x, w - 1 - x) / 26, 0, 1) ** .8)[None, :, None]        # in the shadow of the consoles
    s *= (1 - .25 * np.clip((90 - np.arange(h)) / 90, 0, 1))[:, None, None]
    s += (np.random.default_rng(3).normal(0, 1, (h, w)) * .008)[..., None]                      # the grain of the photo
    im[:, X0:X1] = np.clip(s, 0, 1)
    out = ROOT / 'assets/f14b/pilot-consoles-seat.jpg'
    Image.fromarray((im * 255 + .5).astype('uint8')).save(out, quality=90, subsampling=1, optimize=True)
    print(out.relative_to(ROOT), out.stat().st_size // 1024, 'KB; now python3 tools/make-webp.py')


if len(sys.argv) != 4 and sys.argv[1:2] != ['--join']: sys.exit(__doc__)
if sys.argv[1] == '--join': join(sys.argv[2]); sys.exit()
import bpy, math, random
from mathutils import Vector, noise
out, SC, SAMP = sys.argv[1], float(sys.argv[2]), int(sys.argv[3])
W, H = 596, 1080
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; D = bpy.data
col = S.collection

# ---------------------------------------------------------------- materials
def mat(name, rgb, rough=.7, metal=0, bump=None, dirt=.35, spec=.3, wear=0):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    tc = n.new('ShaderNodeTexCoord')
    def tex(scale, detail=6, rough_=.6):
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; t.inputs['Roughness'].default_value = rough_; l.new(tc.outputs['Object'], t.inputs['Vector']); return t
    big, fine = tex(.35), tex(3.5, 8, .7)
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7
    c = rgb; k = 1 - dirt
    r.color_ramp.elements[0].color = (c[0]*k, c[1]*k, c[2]*k*.95, 1); r.color_ramp.elements[1].color = (min(1, c[0]*1.12), min(1, c[1]*1.12), min(1, c[2]*1.12), 1)
    l.new(big.outputs['Fac'], r.inputs['Fac']); colr = r.outputs['Color']
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .45
    r2 = n.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position = .35; r2.color_ramp.elements[1].position = .62; r2.color_ramp.elements[0].color = (.35, .33, .3, 1)
    l.new(fine.outputs['Fac'], r2.inputs['Fac']); l.new(colr, mx.inputs[6]); l.new(r2.outputs['Color'], mx.inputs[7]); colr = mx.outputs[2]
    if wear:                                        # bare metal where edges have been rubbed
        g = n.new('ShaderNodeNewGeometry'); wr = n.new('ShaderNodeValToRGB'); wr.color_ramp.elements[0].position = .52; wr.color_ramp.elements[1].position = .6
        l.new(g.outputs['Pointiness'], wr.inputs['Fac']); mw = n.new('ShaderNodeMath'); mw.operation = 'MULTIPLY'; l.new(wr.outputs['Color'], mw.inputs[0]); l.new(fine.outputs['Fac'], mw.inputs[1])
        m2 = n.new('ShaderNodeMix'); m2.data_type = 'RGBA'; l.new(mw.outputs[0], m2.inputs[0]); l.new(colr, m2.inputs[6]); m2.inputs[7].default_value = (.42, .43, .44, 1); colr = m2.outputs[2]
    l.new(colr, b.inputs['Base Color'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .05; l.new(fine.outputs['Fac'], bp.inputs['Height']); last = bp
    if bump == 'waffle':                            # the open knit of the cushion covers
        sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs[0])
        def wv(sock, f, ph=0):
            a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; a.inputs[1].default_value = f; l.new(sock, a.inputs[0])
            s = n.new('ShaderNodeMath'); s.operation = 'SINE'; l.new(a.outputs[0], s.inputs[0]); q = n.new('ShaderNodeMath'); q.operation = 'ABSOLUTE'; l.new(s.outputs[0], q.inputs[0]); return q
        ad0 = n.new('ShaderNodeMath'); ad0.operation = 'ADD'; l.new(sep.outputs['Y'], ad0.inputs[0]); l.new(sep.outputs['Z'], ad0.inputs[1])
        p = n.new('ShaderNodeMath'); p.operation = 'MINIMUM'; l.new(wv(sep.outputs['X'], 15).outputs[0], p.inputs[0]); l.new(wv(ad0.outputs[0], 15).outputs[0], p.inputs[1])
        b2 = n.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .85; b2.inputs['Distance'].default_value = .12; l.new(p.outputs[0], b2.inputs['Height']); l.new(bp.outputs[0], b2.inputs['Normal']); last = b2
        rr = n.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].color = (.42, .42, .42, 1); rr.color_ramp.elements[1].position = .55; l.new(p.outputs[0], rr.inputs['Fac'])
        m3 = n.new('ShaderNodeMix'); m3.data_type = 'RGBA'; m3.blend_type = 'MULTIPLY'; m3.inputs[0].default_value = .8; l.new(colr, m3.inputs[6]); l.new(rr.outputs['Color'], m3.inputs[7]); l.new(m3.outputs[2], b.inputs['Base Color'])
        b.inputs['Sheen Weight'].default_value = .25
    if bump == 'web':                               # herringbone of a strap, across its uv
        uv = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['UV'], uv.inputs[0])
        a = n.new('ShaderNodeMath'); a.operation = 'PINGPONG'; a.inputs[1].default_value = .125; l.new(uv.outputs['X'], a.inputs[0])
        ad = n.new('ShaderNodeMath'); ad.operation = 'ADD'; l.new(a.outputs[0], ad.inputs[0]); mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = .5; l.new(uv.outputs['Y'], mu.inputs[0]); l.new(mu.outputs[0], ad.inputs[1])
        f = n.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; f.inputs[1].default_value = 75; l.new(ad.outputs[0], f.inputs[0]); s = n.new('ShaderNodeMath'); s.operation = 'SINE'; l.new(f.outputs[0], s.inputs[0])
        b2 = n.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .5; b2.inputs['Distance'].default_value = .03; l.new(s.outputs[0], b2.inputs['Height']); l.new(bp.outputs[0], b2.inputs['Normal']); last = b2
    l.new(last.outputs[0], b.inputs['Normal'])
    return m
OLIVE = mat('knit', (.135, .125, .062), .95, bump='waffle', dirt=.3, spec=.1)
OLIVE2 = mat('canvas', (.10, .10, .055), .9, dirt=.4, spec=.1)
STRAP = mat('strap', (.085, .115, .125), .8, bump='web', dirt=.3, spec=.15)
BELT = mat('belt', (.12, .125, .085), .8, bump='web', dirt=.3, spec=.15)
BLACK = mat('black', (.018, .019, .021), .5, dirt=.4, wear=1)
FRAME = mat('frame', (.034, .036, .04), .55, dirt=.4, wear=1)
FLOOR = mat('floor', (.028, .031, .036), .7, dirt=.6)
STEEL = mat('steel', (.36, .37, .38), .35, 1, dirt=.4)
RUBBER = mat('rubber', (.012, .012, .013), .75, dirt=.3)
YEL = mat('yellow', (.50, .31, .02), .6, dirt=.3)
RED = mat('red', (.30, .02, .015), .5, dirt=.3)
TAN = mat('tan', (.30, .24, .12), .6, dirt=.3)
WHITE = mat('white', (.5, .5, .47), .6, dirt=.3)

# ---------------------------------------------------------------- shapes
def obj(name, me, m):
    o = D.objects.new(name, me); col.objects.link(o)
    for x in (m if isinstance(m, list) else [m]): me.materials.append(x)
    return o
def box(cx, cy, cz, w, d, h, m, r=.3, rot=(0, 0, 0), seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, cy, cz), rotation=[math.radians(a) for a in rot]); o = bpy.context.object; o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = min(r, .49*min(w, d, h)); b.segments = seg; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def cushion(cx, cy, cz, w, d, h, m=OLIVE, r=.9, rot=(0, 0, 0), puff=.35, sag=.25, seed=0, drop=None, e=7):
    """a stuffed cover: full in the middle, soft at the corners, creased here and there"""
    import bmesh
    me = D.meshes.new('c'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=26, use_grid_fill=True)
    for v in bm.verts:
        p = v.co*2; q = Vector((p.x, p.y, p.z))
        n_ = (abs(q.x)**e+abs(q.y)**e+abs(q.z)**e)**(1/e); q /= max(n_, .001); q *= max(abs(p.x), abs(p.y), abs(p.z))
        x, y, z = q.x*w/2, q.y*d/2, q.z*h/2
        mid = max(0, (1-q.x**2))*max(0, (1-q.y**2)); z += (puff*mid if q.z > 0 else 0)
        nn = noise.noise(Vector((x*.28+seed, y*.28, z*.28)))*sag + noise.noise(Vector((x*.9+seed, y*.9, z*.9)))*sag*.35
        k = Vector((x/w, y/d, z/h)).normalized()*nn
        x, y, z = x+k.x, y+k.y, z+k.z
        if drop and y > drop[0]: t = (y-drop[0]); a = min(t/drop[1], 1.35); y = drop[0]+math.sin(a)*(drop[1]+z*.6); z = z-(1-math.cos(a))*(drop[1]+z*.3)-max(0, t-drop[1]*1.35)
        v.co = (x, y, z)
    bm.to_mesh(me); bm.free(); o = obj('cushion', me, m); o.location = (cx, cy, cz); o.rotation_euler = [math.radians(a) for a in rot]
    for p in me.polygons: p.use_smooth = True
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; return o
def smooth(pts, n=14):
    P = [Vector(p) for p in pts]; P = [P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; r = []
    for i in range(1, len(P)-2):
        for k in range(n):
            t = k/n; a, b, c, d = P[i-1:i+3]; r.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return r+[P[-2]]
def strap(pts, w, m, up=(0, 0, 1), th=.09, twist=0, n=14):
    p = smooth(pts, n); me = D.meshes.new('s'); vs, fs, uvs = [], [], []; L = 0; cols = 6
    for i, q in enumerate(p):
        t = (p[min(i+1, len(p)-1)]-p[max(i-1, 0)]).normalized(); u = Vector(up); s = t.cross(u).normalized()
        if i: L += (q-p[i-1]).length
        a = math.radians(twist)*i/len(p); s = (s*math.cos(a)+t.cross(s)*math.sin(a)).normalized(); nrm = s.cross(t)
        for c in range(cols+1): f = c/cols; vs.append(q+s*w*(f-.5)+nrm*(.05*math.sin(f*math.pi)+.03*noise.noise(Vector((L*.5, f*2, w))))); uvs.append((f, L/w*.5))
    for i in range(len(p)-1):
        for c in range(cols): a = i*(cols+1)+c; fs.append((a, a+1, a+cols+2, a+cols+1))
    me.from_pydata(vs, [], fs); uv = me.uv_layers.new()
    for lp in me.loops: uv.data[lp.index].uv = uvs[lp.vertex_index]
    o = obj('strap', me, m)
    for f in me.polygons: f.use_smooth = True
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = th; s.offset = 0; b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 2; return o
def tube(pts, r, m, n=10, stripes=0, sides=16, taper=None):
    p = smooth(pts, n); me = D.meshes.new('t'); vs, fs, mi = [], [], []; L = 0; ref = Vector((0.13, .21, 1)).normalized()
    for i, q in enumerate(p):
        t = (p[min(i+1, len(p)-1)]-p[max(i-1, 0)]).normalized(); a = t.cross(ref).normalized(); b = t.cross(a); 
        if i: L += (q-p[i-1]).length
        R = r if taper is None else r+(taper-r)*i/(len(p)-1)
        for k in range(sides): an = 2*math.pi*k/sides; vs.append(q+(a*math.cos(an)+b*math.sin(an))*R)
        if i:
            for k in range(sides):
                x, y = (i-1)*sides+k, (i-1)*sides+(k+1) % sides; fs.append((x, y, y+sides, x+sides)); mi.append(int(((L+(k/sides)*stripes*.9) / stripes) % 2) if stripes else 0)
    c0, c1 = len(vs), len(vs)+1; vs += [p[0], p[-1]]
    for k in range(sides): fs.append((c0, (k+1) % sides, k)); mi.append(0); z = (len(p)-1)*sides; fs.append((c1, z+k, z+(k+1) % sides)); mi.append(0)
    me.from_pydata(vs, [], fs); o = obj('tube', me, m)
    for f, i in zip(me.polygons, mi): f.use_smooth = True; f.material_index = i
    return o
def cyl(x, y, z, r, h, m, rot=(0, 0, 0), bev=.06, v=40):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=(x, y, z), rotation=[math.radians(a) for a in rot], vertices=v); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth()
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'; return o
def buckle(x, y, z, yaw, w=2.3, d=1.7, tilt=0):
    box(x, y, z, w, d, .5, BLACK, .16, (tilt, 0, yaw)); box(x, y, z+.27, w*.62, d*.5, .12, STEEL, .05, (tilt, 0, yaw))
def screws(ps, z):
    for x, y in ps: cyl(x, y, z, .2, .12, STEEL, bev=.04, v=20)

# ---------------------------------------------------------------- the tub it sits in
box(0, 14, -13, 40, 70, 1, FLOOR, .1)
for s in (-1, 1):
    box(s*12.3, 8, -6, 2.2, 60, 16, FRAME, .3)                         # console side walls
    for k in range(7): cyl(s*11.15, -12+k*7.3, -1+(k % 2)*-4, .22, .2, STEEL, (0, 90, 0), v=16)
    box(s*6.2, 23, -12.3, 5.4, 15, .5, RUBBER, .2)                     # heel plates
    for k in range(9): box(s*6.2, 17.5+k*1.4, -12, 5, .35, .3, FRAME, .1)
    box(s*6.4, 31.5, -8.5, 5.6, 1.4, 5, FRAME, .4, (28, 0, 0))    # rudder pedals
    for k in range(4): box(s*6.4, 30.9-k*.5, -6.8-k*1.05, 4.9, .3, .35, STEEL, .1, (28, 0, 0))
box(0, 24, -9.5, 4.2, 22, 6, FRAME, .8)                                 # the pedestal the stick comes out of
screws([(-1.6, 16.5), (1.6, 16.5), (-1.6, 30), (1.6, 30)], -6.45)
# ---------------------------------------------------------------- the bucket
for s in (-1, 1):
    box(s*9.55, 1.5, -2.2, .7, 21, 6.6, BLACK, .25)
    box(s*9.6, 1.5, 1.2, 1.1, 20, .35, FRAME, .12); screws([(s*9.6, y) for y in (-7, -3.2, 3.2, 10.6)], 1.42)
    # thigh guards, curving out ahead of it
    g = box(s*10.1, 13.2, -2.6, .3, 5.4, 6.4, BLACK, .12, (0, 0, -s*9))
box(0, 1.5, -5.6, 19.4, 21, .6, BLACK, .2)
box(0, 11.9, -4.2, 18.4, .5, 4, BLACK, .2)
# ---------------------------------------------------------------- the cushions
cushion(0, -2.6, -1.3, 18.2, 12.6, 3.6, seed=1, puff=.5)
for s in (-1, 1): cushion(s*5.95, 7.3, -1.3, 6.3, 12.6, 3.3, seed=5+s, puff=.45, drop=(3.4, 2.6))
box(0, 6.6, -3.4, 5.2, 7.5, 2.6, BLACK, .3)                             # the well between them
screws([(-1.9, 4), (1.9, 4)], -2.05)
box(-1.1, 5.0, -1.9, 1.1, 1.9, .7, RED, .15, (0, 0, 8)); cyl(1.3, 4.7, -1.8, .55, .7, STEEL)
# the lower firing handle: a striped loop standing up at the front of the well
hp = [(-1.75, 8.6, -2.6), (-1.95, 9.2, -.6), (-1.75, 9.9, 1.0), (-.9, 10.4, 1.75), (0, 10.5, 1.9), (.9, 10.4, 1.75), (1.75, 9.9, 1.0), (1.95, 9.2, -.6), (1.75, 8.6, -2.6)]
tube(hp, .47, [YEL, BLACK], stripes=1.0, n=60, sides=40)
box(0, 8.6, -2.3, 5, 1.2, .8, FRAME, .2)
# ---------------------------------------------------------------- the back, leaning away from you
cushion(0, -10.3, 4.2, 12.4, 3.2, 6.5, seed=12, puff=.0, rot=(-14, 0, 0))
cushion(0, -11.9, 13.5, 17.4, 3.4, 13.5, seed=17, puff=0, rot=(-14, 0, 0), sag=.35)
cushion(0, -15.4, 20.6, 18.0, 6.4, 4.6, OLIVE2, seed=22, puff=.5, rot=(-10, 0, 0), sag=.4)      # the parachute container
for s in (-1, 1): box(s*9.4, -13.4, 10, .8, 4.8, 22, BLACK, .3, (-14, 0, 0))
# ---------------------------------------------------------------- straps
for s in (-1, 1):
    strap([(s*2.5, -17.5, 23.6), (s*2.9, -14.2, 23.6), (s*3.5, -11.6, 21.6), (s*4.2, -9.3, 15.5), (s*4.7, -7.4, 8.5), (s*4.9, -5.2, 3.0), (s*4.3, -2.7, 1.35), (s*3.4, .1, 1.35)], 1.75, STRAP, up=(0, .55, .85), twist=s*10)
    buckle(s*3.25, 1.0, 1.55, s*-16, 2.4, 1.7)
    strap([(s*3.05, 1.6, 1.4), (s*2.5, 2.9, 1.45), (s*2.9, 4.0, 1.2)], 1.5, STRAP, n=8)
    # lap belts, let go and lying across
    strap([(s*9.0, -7.0, .3), (s*8.4, -6.2, 1.2), (s*6.9, -4.9, 1.6), (s*5.2, -4.0, 1.62), (s*3.2, -3.6, 1.75), (s*1.5, -2.6+s*.7, 1.8)], 1.9, BELT, twist=s*-14)
    buckle(s*7.5, -5.4, 1.75, s*36, 2.3, 2.0); box(s*1.25, -2.5+s*.75, 1.95, 1.5, 2.1, .3, STEEL, .1, (0, 0, s*-62))
    # leg restraint lines, down the front
    strap([(s*1.9, 11.8, -3.0), (s*2.3, 13.2, -4.6), (s*3.6, 14.4, -7.6), (s*4.4, 15.8, -11.4), (s*3.9, 17.8, -11.9)], .8, STRAP, n=10)
    box(s*1.9, 12.1, -2.8, 1.2, .5, .7, STEEL, .12)
# ---------------------------------------------------------------- the levers either side
box(-10.4, -3.4, 1.7, .9, 4.4, .8, FRAME, .2); tube([(-10.5, -2.2, 1.9), (-10.5, -.6, 2.5), (-10.4, .6, 2.6)], .28, STEEL); cyl(-10.4, 1.0, 2.65, .55, 1.1, BLACK, (90, 0, 0), bev=.2)
box(10.4, -4.4, 1.7, .9, 5.2, .8, FRAME, .2); tube([(10.45, -3.2, 2), (10.45, -1.2, 2.7), (10.45, 1.0, 2.9), (10.2, 2.0, 2.9)], .42, [YEL, BLACK], stripes=.8, n=60, sides=40)
for s, y in ((1, 4.8), (-1, 5.2)): box(s*10.35, y, 1.7, .8, 2.2, .6, TAN, .15)
tube([(9.9, -8.5, 6), (10.6, -6.4, 3.6), (10.7, -4.8, 1.2), (10.4, -4.4, -2)], .5, RUBBER, n=14); tube([(9.2, -9.5, 8), (10.9, -7.8, 5.6), (11.0, -6.6, 2), (10.8, -6.2, -3)], .32, RUBBER, n=14)
# ---------------------------------------------------------------- the stick
tube([(0, 21.5, -7), (0, 20.8, -4.2), (0, 19.0, -1.2), (0, 17.9, 2.4)], .72, BLACK, n=16)
for k in range(6): cyl(0, 21.3-k*.12, -6.4+k*.36, 1.55-k*.13, .3, RUBBER, (12, 0, 0), bev=.12)     # its boot
cyl(0, 17.9, 2.6, .95, .5, STEEL, (14, 0, 0))
cushion(0, 17.5, 5.2, 2.0, 2.7, 6.4, RUBBER, seed=31, puff=0, sag=.1, rot=(16, 0, 0), e=2.6)
cushion(0, 16.2, 8.7, 2.7, 3.7, 2.9, RUBBER, seed=33, puff=.0, sag=.12, rot=(22, 0, 0), e=3.0)      # the head, leaning back to your thumb
cushion(-.95, 15.6, 9.0, 1.5, 2.2, 1.7, RUBBER, seed=35, puff=0, sag=.1, rot=(22, 0, 14), e=2.6)
cyl(.1, 16.9, 10.25, .52, .35, FRAME, (14, 0, 0), bev=.1); cyl(.1, 16.9, 10.5, .3, .5, STEEL, (14, 0, 0), bev=.14)       # trim, on its base
cyl(.72, 15.7, 10.0, .3, .5, RED, (20, 12, 0), bev=.12); cyl(-1.0, 15.4, 9.95, .3, .45, STEEL, (18, -14, 0), bev=.12); cyl(-.1, 15.2, 10.0, .24, .3, WHITE, (24, 0, 0), bev=.08)
tube([(0, 18.5, 8.4), (0, 19.3, 7.6), (0, 19.2, 6.4)], .34, RED, n=12, taper=.22)                    # the trigger, on the far side

# ---------------------------------------------------------------- light and camera
w = D.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .63, .75, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
def sun(rot, e, ang, c): l = D.lights.new('s', 'SUN'); l.energy = e; l.angle = math.radians(ang); l.color = c; o = D.objects.new('s', l); o.rotation_euler = [math.radians(a) for a in rot]; col.objects.link(o)
sun((28, -24, 0), 3.4, 16, (1, .96, .9)); sun((-30, 30, 0), .8, 40, (.8, .9, 1))
cam = D.cameras.new('c'); co = D.objects.new('c', cam); col.objects.link(co); S.camera = co
eye, aim = Vector((0, -21, 112)), Vector((0, 5.6, 0)); co.location = eye
f = (aim-eye).normalized(); r = f.cross(Vector((0, 1, 0))).normalized(); u = r.cross(f)
from mathutils import Matrix
co.rotation_euler = Matrix((r, u, -f)).transposed().to_euler()
cam.clip_end = 1000; cam.sensor_fit = 'VERTICAL'; cam.angle = 2*math.atan(20.6/(aim-eye).length)
R = S.render; R.engine = 'CYCLES'; R.resolution_x, R.resolution_y = round(W*SC), round(H*SC); R.resolution_percentage = 100; R.filepath = out; R.image_settings.file_format = 'PNG'
S.cycles.samples = SAMP; S.cycles.use_denoising = True; S.cycles.device = 'CPU'; S.cycles.max_bounces = 5
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = -.2
bpy.ops.render.render(write_still=True)
