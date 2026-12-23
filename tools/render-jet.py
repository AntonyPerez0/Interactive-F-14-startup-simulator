#!/usr/bin/env python3
"""Render the cockpit of a jet we have no photos of, as a 3D model, from its sheet in tools/jets/.

    pip install bpy numpy pillow opencv-python-headless    (Blender as a module, about 430 MB)
    python3 tools/render-jet.py f16c                       every picture, its moving switches, parts.js
    python3 tools/render-jet.py f16c --view left --look a.png [--samples 8]     one picture, to look at
    python3 tools/render-jet.py --check                    fail if anything is out of date

The models are made here, from scratch: nothing in them comes from the game or a photograph.
A sheet says what is on each panel and where (tools/jets/README.md); tools/draw-jet.py makes a
flat sketch of the same sheet in seconds and says what is in the way of what, so use that first.

How it is seen: straight on, leaning back by TILT, with everything stretched up the picture to
make up for that. So a point on a panel lands exactly on its x and y in the sheet, and
whatever stands up from the panel shows its side, as it does from a pilot's eye.

What comes out has the shape tools/build-parts.py gives: the picture with every switch where
it starts, the bare panel behind each, and a cut-out of each switch in each position. A cut-out
knows where the others stood, so it slides out of the old position into the new one.
"""
import argparse, hashlib, importlib.util, json, math, os, pathlib, random, sys, tempfile
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
W, H, TILT = 1920, 1080, math.radians(24)
def tool(name):
    s = importlib.util.spec_from_file_location(name.replace('-', '_'), ROOT / f'tools/{name}.py'); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
flat = tool('draw-jet')
key_of = lambda J: hashlib.sha256((json.dumps(J, sort_keys=True) + pathlib.Path(__file__).read_text() + (ROOT / 'tools/draw-jet.py').read_text()).encode()).hexdigest()[:12]
U = .01                                                   # a pixel, in Blender's units


def scene_of(J, v, samples, size=1.0):
    """build the view; gives back what is needed to pose it and take its picture"""
    import bpy, bmesh
    from mathutils import Matrix, Vector
    look = {'panel': '#2a2d2f', 'wall': '#454c50', 'ink': '#e4e6dd', **J.get('look', {})}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene; D = bpy.data; col = S.collection; rnd = random.Random(J['id'] + v['id'])
    stretch = 1 / math.cos(TILT)
    P = lambda x, y, z=0: Vector(((x - W / 2) * U, (H / 2 - y) * U * stretch, z * U))
    rise = math.tan(TILT)                                 # how far up the picture a pixel of height shows

    # ------------------------------------------------ paint
    def lin(c):
        c = flat.rgb(c) / 255; return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)) + (1,)
    mats = {}
    def mat(name, colour, rough=.5, metal=0., bump=0., scale=60, wear=0., dirt=.25, coat=0., emit=0.):
        k = (name, str(colour), rough, metal, bump, wear)
        if k in mats: return mats[k]
        m = D.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; geo = n.new('ShaderNodeNewGeometry')
        b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
        c = lin(colour); big = n.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value = 1.6; big.inputs['Detail'].default_value = 8; big.inputs['Roughness'].default_value = .68; l.new(geo.outputs['Position'], big.inputs['Vector'])
        ramp = n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = .34; ramp.color_ramp.elements[1].position = .68
        ramp.color_ramp.elements[0].color = (*[q * (1 - dirt) for q in c[:3]], 1); ramp.color_ramp.elements[1].color = (*[min(1, q * (1 + dirt * .5)) for q in c[:3]], 1); l.new(big.outputs['Fac'], ramp.inputs['Fac']); out = ramp.outputs['Color']
        if wear:                                          # paint rubbed off the edges
            bev = n.new('ShaderNodeBevel'); bev.samples = 4; bev.inputs['Radius'].default_value = .035
            dot = n.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; l.new(bev.outputs['Normal'], dot.inputs[0]); l.new(geo.outputs['Normal'], dot.inputs[1])
            grit = n.new('ShaderNodeTexNoise'); grit.inputs['Scale'].default_value = 9; grit.inputs['Detail'].default_value = 9; l.new(geo.outputs['Position'], grit.inputs['Vector'])
            e = n.new('ShaderNodeMath'); e.operation = 'SUBTRACT'; e.inputs[0].default_value = 1; l.new(dot.outputs['Value'], e.inputs[1])
            g = n.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; l.new(e.outputs[0], g.inputs[0]); l.new(grit.outputs['Fac'], g.inputs[1])
            f = n.new('ShaderNodeMapRange'); f.inputs['From Min'].default_value = .035; f.inputs['From Max'].default_value = .12; f.inputs['To Max'].default_value = wear; l.new(g.outputs[0], f.inputs['Value'])
            x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(f.outputs['Result'], x.inputs['Factor']); l.new(out, x.inputs[6]); x.inputs[7].default_value = lin('#9a9d98'); out = x.outputs[2]
        if name == 'panel':                               # the lettering, one sheet for the whole picture
            tc = n.new('ShaderNodeMapping'); tc.inputs['Location'].default_value = (.5, .5, 0); tc.inputs['Scale'].default_value = (1 / (W * U), 1 / (H * U * stretch), 1); l.new(geo.outputs['Position'], tc.inputs['Vector'])
            im = n.new('ShaderNodeTexImage'); im.image = inkmap; im.extension = 'CLIP'; im.interpolation = 'Cubic'; l.new(tc.outputs['Vector'], im.inputs['Vector'])
            worn = n.new('ShaderNodeMapRange'); worn.inputs['From Min'].default_value = .3; worn.inputs['From Max'].default_value = .42; worn.inputs['To Min'].default_value = .78
            fine = n.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 26; fine.inputs['Detail'].default_value = 6; l.new(geo.outputs['Position'], fine.inputs['Vector']); l.new(fine.outputs['Fac'], worn.inputs['Value'])
            k_ = n.new('ShaderNodeMath'); k_.operation = 'MULTIPLY'; l.new(im.outputs['Color'], k_.inputs[0]); l.new(worn.outputs['Result'], k_.inputs[1])
            x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(k_.outputs[0], x.inputs['Factor']); l.new(out, x.inputs[6]); x.inputs[7].default_value = lin(look['ink']); out = x.outputs[2]
            l.new(im.outputs['Color'], b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value = tuple(q * .16 for q in lin(look['ink'])[:3]) + (1,)
        l.new(out, b.inputs['Base Color'])
        if bump:
            t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 5; l.new(geo.outputs['Position'], t.inputs['Vector'])
            q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .012; l.new(t.outputs['Fac'], q.inputs['Height']); l.new(q.outputs['Normal'], b.inputs['Normal'])
        if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
        mats[k] = m; return m

    # the lettering, on its own sheet
    mine = [c for c in J['controls'] if not c.get('tray') and c['view'] == v['id']]; dials = [g for g in J.get('gauges', []) if g['view'] == v['id']]
    words = flat.words_of(J, v, look); K = 2; ink = np.zeros((H * K, W * K), np.float32)
    for w in words:
        x, y, ww, hh = flat.extent(w); t = flat.Tile(x - 4, y - 5, ww + 8, hh + 10); m = t.words(w[0], w[1], w[2], w[3], align=w[4]); m = flat.cv2.resize(m, (t.w * K, t.h * K), interpolation=flat.cv2.INTER_AREA)
        x0, y0 = max(0, t.x * K), max(0, t.y * K); x1, y1 = min(W * K, (t.x + t.w) * K), min(H * K, (t.y + t.h) * K)
        if x1 > x0 and y1 > y0: ink[y0:y1, x0:x1] = np.maximum(ink[y0:y1, x0:x1], m[y0 - t.y * K:y1 - t.y * K, x0 - t.x * K:x1 - t.x * K])
    for a, b_, c_, d_, q in flat.rules_of(v, mine):       # the lines beside a title and at each detent
        flat.cv2.line(ink, (round(a * K), round(b_ * K)), (round(c_ * K), round(d_ * K)), q, max(2, round(1.3 * K)), flat.cv2.LINE_AA)
    inkmap = D.images.new('ink', W * K, H * K, float_buffer=False, is_data=True); inkmap.pixels.foreach_set(np.repeat(ink[::-1, :, None], 4, 2).ravel().astype(np.float32)); inkmap.update()

    PANEL = lambda tone: mat('panel', tone, .52, 0, .22, 70, .5, .22); STEEL = mat('steel', '#c9ced2', .26, 1., .05, 40, 0, .18); DARK = mat('dark', '#0c0d0e', .45, 0, .1, 60, .25); IRON = mat('iron', '#5b6166', .38, 1., .12, 50); BLACK = mat('black', '#030303', .9)
    WALL = mat('wall', v.get('wall', look['wall']), .6, 0, .3, 45, .45, .35)

    # ------------------------------------------------ shapes
    def obj(name, me, m, at=(0, 0, 0), smooth=True):
        o = D.objects.new(name, me); col.objects.link(o); o.location = at
        if m: me.materials.append(m) if not me.materials else None
        if smooth: me.shade_smooth() if hasattr(me, 'shade_smooth') else None
        return o
    def outline(pts, z0, z1, bevel=0., seg=2, name='slab'):
        """a flat shape in picture units about 0,0, standing from z0 to z1, its upper edge rounded"""
        bm = bmesh.new(); vs = [bm.verts.new((x * U, -y * U * stretch, z0 * U)) for x, y in pts]
        f = bm.faces.new(vs); bmesh.ops.recalc_face_normals(bm, faces=[f])
        if f.normal.z < 0: f.normal_flip()
        r = bmesh.ops.extrude_face_region(bm, geom=[f]); up = [q for q in r['geom'] if isinstance(q, bmesh.types.BMVert)]
        for q in up: q.co.z = z1 * U
        bm.faces.ensure_lookup_table()
        if bevel:
            top = [e for e in bm.edges if all(abs(q.co.z - z1 * U) < 1e-6 for q in e.verts)]; bmesh.ops.bevel(bm, geom=top, offset=bevel * U, segments=seg, affect='EDGES', profile=.5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = D.meshes.new(name); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = False
        return me
    def rrect(w, h, r, n=5):
        r = min(r, w / 2 - .01, h / 2 - .01); out = []
        for cx, cy, a in ((w / 2 - r, -h / 2 + r, -90), (w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180)):
            for t in np.linspace(a, a + 90, n if r > .2 else 1): out.append((cx + r * math.cos(math.radians(t)), cy + r * math.sin(math.radians(t))))
        return out
    ring = lambda r, n=48, ry=None: [(r * math.cos(t), (ry or r) * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    def lathe(profile, n=40, name='turned', wave=None):
        """turn (radius, height) pairs about the z axis; wave(angle, radius) → radius for a fluted grip"""
        bm = bmesh.new(); rows = []
        for r, z in profile:
            rows.append([bm.verts.new(((wave(t, r, z) if wave else r) * math.cos(t) * U, (wave(t, r, z) if wave else r) * math.sin(t) * U * stretch, z * U)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)] if r > 1e-6 else [bm.verts.new((0, 0, z * U))])
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                j = (i + 1) % n; q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]; q = list(dict.fromkeys(q))
                if len(q) > 2: bm.faces.new(q)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = D.meshes.new(name); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = True
        return me
    def rod(name, m, x, y, p0, p1, r0, r1, ball=0):
        """a round bar from p0 to p1, each (across, up the picture, height) from x, y; ball is the radius of its knob"""
        L = math.dist(p0, p1); prof = [(0, 0), (r0, 0), (r1, L)] + ([] if ball else [(r1 * .8, L + r1 * .35), (0, L + r1 * .45)])
        me = lathe_round(prof, 24) if True else None; o = obj(name, me, m); d = Vector((p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])).normalized()
        o.matrix_world = Matrix.Translation(P(x, y)) @ Matrix.Diagonal((1, stretch, 1, 1)) @ Matrix.Translation(Vector(p0) * U) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); return o
    def lathe_round(profile, n):
        nonlocal stretch
        was, stretch = stretch, 1
        try: return lathe(profile, n)
        finally: stretch = was
    def ball_at(name, m, x, y, p, r, flatten=1.):
        prof = [(r * math.sin(t), -r * math.cos(t) * flatten) for t in np.linspace(0, math.pi, 17)]; prof[0] = (0, prof[0][1]); prof[-1] = (0, prof[-1][1]); o = obj(name, lathe_round(prof, 32), m); o.matrix_world = Matrix.Translation(P(x, y)) @ Matrix.Diagonal((1, stretch, 1, 1)) @ Matrix.Translation(Vector(p) * U); return o

    # ------------------------------------------------ the bare cockpit
    screwhead = lathe([(0, 2.4), (3.6, 2.4), (5.2, 1.4), (5.6, 0)], 20, 'screw'); slot = outline(rrect(8.4, 1.7, .3), 2.2, 2.55, 0); cross = outline(rrect(1.7, 8.4, .3), 2.2, 2.55, 0)
    def screw(x, y, z):
        a = rnd.random() * 3; o = obj('screw', screwhead, IRON, P(x, y, z)); s = [obj('slot', slot, BLACK, P(x, y, z), False), obj('slot', cross, BLACK, P(x, y, z), False)]
        for q in s: q.rotation_euler.z = a
    top = {}                                              # the height of the panel under each point asked for
    def ground(x, y):
        for p in reversed(v.get('panels', [])):
            if p['x'] <= x <= p['x'] + p['w'] and p['y'] <= y <= p['y'] + p['h']: return 0
        return -16
    # The top of every panel is at height 0, so that what is on it lands where the sheet says.
    back = obj('wall', outline([(-W, -H), (W, -H), (W, H), (-W, H)], -60, -34), WALL, P(W / 2, H / 2), False)
    for i, p in enumerate(v.get('panels', [])):
        x, y, w, h = p['x'] + p['w'] / 2, p['y'] + p['h'] / 2, p['w'], p['h']; tone = p.get('tone', look['panel'])
        obj('tray', outline(rrect(w + 9, h + 9, 9), -34, -7, 2), DARK, P(x, y), False)
        obj('panel', outline(rrect(w, h, p.get('r', 7)), -14, 0, 2.2, 3), PANEL(tone), P(x, y), False)
        if w > 70 and h > 50 and p.get('screws', True):
            for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)): screw(x + sx * (w / 2 - 13), y + sy * (h / 2 - 13), 0)
    if v.get('window'):
        t0 = v['window']; n = 40; xs = np.linspace(-W / 2 - 40, W / 2 + 40, n); edge = lambda x: 74 * (x / (W / 2)) ** 2
        hood = [(x, edge(x) - 6) for x in xs] + [(x, edge(x) + 58) for x in xs[::-1]]
        obj('hood', outline(hood, -40, 46, 14, 4), mat('hood', '#141617', .85, 0, .5, 120, 0, .3), P(W / 2, t0), False)
        sky = D.materials.new('sky'); sky.use_nodes = True; n_, l_ = sky.node_tree.nodes, sky.node_tree.links; n_.clear(); o_ = n_.new('ShaderNodeOutputMaterial'); e_ = n_.new('ShaderNodeEmission'); g_ = n_.new('ShaderNodeNewGeometry'); s_ = n_.new('ShaderNodeSeparateXYZ'); m_ = n_.new('ShaderNodeMapRange'); r_ = n_.new('ShaderNodeValToRGB')
        l_.new(g_.outputs['Position'], s_.inputs[0]); l_.new(s_.outputs['Y'], m_.inputs['Value']); m_.inputs['From Min'].default_value = P(0, t0 + 70).y; m_.inputs['From Max'].default_value = P(0, -20).y; l_.new(m_.outputs['Result'], r_.inputs['Fac'])
        c_ = n_.new('ShaderNodeTexNoise'); c_.inputs['Scale'].default_value = .5; c_.inputs['Detail'].default_value = 9; c_.inputs['Roughness'].default_value = .6; sc = n_.new('ShaderNodeMapping'); sc.inputs['Scale'].default_value = (1, 3.4, 1); l_.new(g_.outputs['Position'], sc.inputs['Vector']); l_.new(sc.outputs['Vector'], c_.inputs['Vector'])
        r_.color_ramp.elements[0].color = lin('#cfd9de'); r_.color_ramp.elements[1].color = lin('#5f8fb8'); mx = n_.new('ShaderNodeMix'); mx.data_type = 'RGBA'; fr = n_.new('ShaderNodeMapRange'); fr.inputs['From Min'].default_value = .5; fr.inputs['From Max'].default_value = .72; fr.inputs['To Max'].default_value = .75
        l_.new(c_.outputs['Fac'], fr.inputs['Value']); l_.new(fr.outputs['Result'], mx.inputs['Factor']); l_.new(r_.outputs['Color'], mx.inputs[6]); mx.inputs[7].default_value = lin('#f3f5f5'); l_.new(mx.outputs[2], e_.inputs['Color']); e_.inputs['Strength'].default_value = 1.05; l_.new(e_.outputs[0], o_.inputs['Surface'])
        obj('sky', outline([(x, -t0 - 60) for x in (-W, W)] + [(x, edge(min(W / 2, abs(x))) + 4) for x in (*np.linspace(W, W / 2, 3), *xs[::-1], *np.linspace(-W / 2, -W, 3))], -33, -31), sky, P(W / 2, t0), False)
        for s in (-1, 1):
            a, b = (s * 560, -t0 - 40), (s * 830, 130)
            q = rod('bow', WALL, W / 2, t0, (a[0], -a[1], 60), (b[0], -b[1], 30), 19, 23)
    else:
        for x in range(60, W, 172):
            for y in (24, H - 24): obj('rivet', lathe([(0, 4), (3.6, 3.2), (5.6, 0)], 18, 'rivet'), WALL, P(x, y, -34))
        for y in (0, H): obj('rail', outline(rrect(W + 80, 30, 8), -34, -20, 5, 3), WALL, P(W / 2, y), False)
    for g in dials:
        if 'r' in g and 'w' not in g:
            r = g['r']; o = obj('bezel', lathe([(r + .5, -4), (r + .5, 3), (r + 3, 7), (r + 6.5, 7), (r + 8.5, 5), (r + 9, 0)], 64, 'bezel'), DARK, P(g['x'], g['y'])); obj('face', outline(ring(r + 1), .2, .9), BLACK, P(g['x'], g['y']), False)
            for a in (45, 135, 225, 315) if r > 40 else (): screw(g['x'] + (r + 14) * math.cos(math.radians(a)), g['y'] + (r + 14) * math.sin(math.radians(a)), 0)
        elif g['type'] == 'hud':
            x, y, w, h = g['x'] + g['w'] / 2, g['y'] + g['h'] / 2, g['w'], g['h']
            fr = mat('hudframe', '#1b1e20', .5, 0, .2, 60, .5)
            for q, (dx, dy, a, b) in enumerate(((-w / 2 - 5, 0, 10, h + 20), (w / 2 + 5, 0, 10, h + 20), (0, h / 2 + 8, w + 20, 16))): obj('hud', outline(rrect(a, b, 4), -20, 52, 2, 2), fr, P(x + dx, y + dy), False)
        else:
            x, y, w, h = g['x'] + g['w'] / 2, g['y'] + g['h'] / 2, g['w'], g['h']; e = 7 if g['type'] in ('digits', 'captions') else 13; tall = 4 if e == 7 else 9
            for dx, dy, a, b in ((0, -h / 2 - e / 2, w + 2 * e, e), (0, h / 2 + e / 2, w + 2 * e, e), (-w / 2 - e / 2, 0, e, h), (w / 2 + e / 2, 0, e, h)): obj('frame', outline(rrect(a, b, 2), -8, tall, 1.6, 2), DARK, P(x + dx, y + dy), False)
            obj('glass', outline(rrect(w, h, 1), .2, .9), BLACK, P(x, y), False)

    # ------------------------------------------------ things that are only there to be seen
    for d in v.get('deco', []):
        x, y, w, h, kind = d['x'] + d['w'] / 2, d['y'] + d['h'] / 2, d['w'], d['h'], d['type']
        if kind == 'blank':
            obj('blank', outline(rrect(w, h, 5), 0, 3, 1.4, 2), PANEL(d.get('tone', look['panel'])), P(x, y), False)
            for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)): screw(x + sx * (w / 2 - 11), y + sy * (h / 2 - 11), 3)
        elif kind == 'vent':
            obj('blank', outline(rrect(w, h, 6), 0, 3, 1.4, 2), DARK, P(x, y), False)
            for i in range(max(2, int(h // 16))):
                q = obj('fin', outline(rrect(w - 22, 7, 2), 0, 9, 2, 2), mat('fin', '#33383b', .5, 0, .1, 60, .5), P(x, y - h / 2 + 16 + i * (h - 24) / max(1, int(h // 16) - 1) * .98, 3), False)
        elif kind == 'throttle':                          # one or two levers in their slots, set at idle
            n = d.get('n', 1); grip = mat('grip', d.get('tone', '#191b1d'), .55, 0, .35, 90, .35, .25)
            obj('quadrant', outline(rrect(w, h, 12), 0, 7, 3, 3), DARK, P(x, y), False)
            for i in range(n):
                yy = y + (i - (n - 1) / 2) * min(74, h / (n + .6)); obj('slot', outline(rrect(w - 50, 15, 7), 6.5, 7.6), BLACK, P(x, yy), False)
                gx = x - w * .24; rod('arm', IRON, gx, yy, (0, 0, 0), (0, 0, 70), 9, 9)
                bm = bmesh.new(); r_ = bmesh.ops.create_cube(bm, size=1)
                for q in r_['verts']: q.co = (q.co.x * 132 * U * (1.08 if q.co.y > 0 else 1), q.co.y * min(58, h / (n + 1)) * U * stretch, q.co.z * 46 * U)
                bmesh.ops.bevel(bm, geom=list(bm.edges), offset=17 * U, segments=6, affect='EDGES', profile=.55); me = D.meshes.new('grip'); bm.to_mesh(me); bm.free(); obj('hand', me, grip, P(gx + 14, yy, 84))
                for k in range(3): obj('thumb', lathe([(0, 9), (5.4, 8), (7.5, 5), (8, 0)], 24), IRON if k else mat('thumb', '#7d1d15', .45), P(gx - 26 + k * 32, yy - 4, 107))
        elif kind == 'stick':
            grip = mat('grip', d.get('tone', '#191b1d'), .55, 0, .35, 90, .35, .25); boot = lathe([(w * .5, 0), (w * .46, 12), (w * .38, 14), (w * .36, 24), (w * .28, 26), (w * .26, 36), (w * .16, 40), (0, 42)], 60)
            obj('boot', boot, mat('boot', '#101112', .8, 0, .5, 90), P(x, y)); rod('stem', grip, x, y, (0, 0, 40), (0, 26, 190), 15, 19); ball_at('head', grip, x, y, (0, 30, 205), 34, .8)
            for dx, dy, c__ in ((-13, 14, '#8a1f16'), (12, 16, '#5b6166'), (0, -8, '#2f3437')): ball_at('hat', mat('hat' + c__, c__, .4), x, y, (dx, 30 + dy, 236), 8, .6)

    # ------------------------------------------------ what moves. pose(state) moves it; tip(state) is where its end shows, for the slide
    moving = {}
    def keep(c, objs, pose, slide, fixed=()):
        moving[c['id']] = dict(c=c, objs=objs, pose=pose, slide=slide, n=len(c.get('states') or [1]))
    COL = {'amber': '#ffb62e', 'red': '#ff4a36', 'green': '#62e586', 'white': '#f7f8f3', 'blue': '#79c0ff'}
    def toggle(c, guard=False):
        k = c.get('size', 1) * 1.4; x, y = c['x'], c['y'] + (6 * k if guard else 0); side = c.get('axis') == 'x'; n = len(c['states'])
        obj('nut', outline([(13.5 * k * math.cos(a), 13.5 * k * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)], 0, 4.5 * k, 1 * k), IRON, P(x, y), False); obj('collar', lathe([(6.2 * k, 3), (6.2 * k, 9 * k), (9 * k, 9 * k), (10 * k, 7.5 * k), (10 * k, 3)], 32), STEEL, P(x, y)); obj('hole', outline(ring(6.4 * k), 4, 5), BLACK, P(x, y), False)
        L = 40 * k; objs = []
        tipm = mat('tip', c['tip'], .35, 0, .05) if c.get('tip') else STEEL
        def end(i): a = math.radians(33) * flat.spot(i, n); return (L * math.sin(a), 0, 6 * k + L * math.cos(a)) if side else (0, L * math.sin(a), 6 * k + L * math.cos(a))
        shaft = rod('shaft', STEEL, x, y, (0, 0, 5 * k), end(0), 4.3 * k, 5.4 * k); cap = ball_at('cap', tipm, x, y, end(0), 8.6 * k, 1.0); objs = [shaft, cap]
        def pose(i):
            nonlocal shaft
            e = end(i); d = (Vector(e) - Vector((0, 0, 5 * k))).normalized(); shaft.matrix_world = Matrix.Translation(P(x, y)) @ Matrix.Diagonal((1, stretch, 1, 1)) @ Matrix.Translation(Vector((0, 0, 5 * k)) * U) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
            cap.matrix_world = Matrix.Translation(P(x, y)) @ Matrix.Diagonal((1, stretch, 1, 1)) @ Matrix.Translation(Vector(e) * U)
            if guard:
                shut = c['states'][i] == c.get('guard', c['states'][0])
                lid.matrix_world = Matrix.Translation(P(x, y - 30 * k, 6 * k)) @ Matrix.Diagonal((1, stretch, 1, 1)) @ Matrix.Rotation(0 if shut else math.radians(98), 4, 'X') @ Matrix.Diagonal((1, 1 / stretch, 1, 1))
        if guard:
            red = mat('guard', c.get('cover', '#b3190f'), .38, 0, .06, 40, .55, .2, .2); obj('plate', outline(rrect(46 * k, 78 * k, 5), 0, 2.5, 1), DARK, P(x, y + 2 * k), False)
            bm = bmesh.new(); lidme = D.meshes.new('lid'); w, d, hgt, t = 40 * k, 74 * k, 44 * k, 2.6 * k
            def boxy(x0, x1, y0, y1, z0, z1):
                r = bmesh.ops.create_cube(bm, size=1)
                for q in r['verts']: q.co = ((x0 + (q.co.x + .5) * (x1 - x0)) * U, -(y0 + (q.co.y + .5) * (y1 - y0)) * U * stretch, (z0 + (q.co.z + .5) * (z1 - z0)) * U)
            boxy(-w / 2, w / 2, 0, d, hgt - t, hgt); boxy(-w / 2, -w / 2 + t, 0, d, 0, hgt); boxy(w / 2 - t, w / 2, 0, d, 0, hgt); boxy(-w / 2, w / 2, d - t, d, hgt * .35, hgt)
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=1.1 * k * U, segments=2, affect='EDGES'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(lidme); bm.free(); lid = obj('lid', lidme, red, smooth=False); objs.append(lid)
        def slide(i, j):                                  # from where it stands in state i to where it stood in j
            a, b = end(i), end(j); return f'translate({b[0] - a[0]:.1f}px,{-(b[1] - a[1]) - (b[2] - a[2]) * rise * math.cos(TILT):.1f}px)'
        keep(c, objs, pose, slide)
    def knob(c, wheel=False):
        x, y, r = c['x'], c['y'], c.get('r', 44 if wheel else 34); m = mat('knob', c.get('tone', '#59626a' if not wheel else '#1d2022'), .42, 0, .14, 60, .55, .2); hgt = r * .62
        if wheel: parts = [obj('wheel', lathe([(r * .55, 5), (r * .6, 9), (r * .8, 10), (r, 7), (r, 2), (r * .8, 0), (r * .55, 2)], 90, 'wheel', lambda t, q, z: q + (q > r * .9) * 1.8 * math.cos(9 * t)), m), obj('boss', lathe([(0, 9), (r * .2, 8), (r * .24, 0)], 30), m)] + [obj('spoke', outline(rrect(r * .18, r * .72, 2), 2, 6, 1), m, smooth=False) for _ in range(3)]; line = obj('dot', outline(ring(r * .08, 20), 9.6, 10.6, .3), mat('white', '#eceee8', .5), smooth=False); parts.append(line)
        else:
            obj('skirt', lathe([(0, 3), (r * 1.0, 3), (r * 1.04, 1.5), (r * 1.04, 0)], 64), DARK, P(x, y))
            body = obj('body', lathe([(0, hgt * .5), (r * .82, hgt * .5), (r * .94, hgt * .42), (r * .98, 3)], 120, 'body', lambda t, q, z: q + (q > r * .9) * .8 * math.cos(30 * t)), m)
            g = [(-r * .30, r * .80), (r * .30, r * .80), (r * .36, r * .1), (r * .22, -r * .84), (-r * .22, -r * .84), (-r * .36, r * .1)]; grip = obj('grip', outline(g, hgt * .45, hgt * 1.25, r * .09, 3), m, smooth=False); line = obj('line', outline([(-r * .05, -r * .80), (r * .05, -r * .80), (r * .05, -r * .05), (-r * .05, -r * .05)], hgt * 1.25, hgt * 1.25 + .5), mat('white', '#f2f3ee', .5, emit=.12), smooth=False); parts = [body, grip, line]
        def pose(i):
            a = math.radians(c['angles'][i])
            for q, o in enumerate(parts):
                o.matrix_world = Matrix.Translation(P(x, y)) @ Matrix.Diagonal((1, stretch, 1, 1)) @ Matrix.Rotation(-a - (math.radians(120 * (q - 2)) if o.name.startswith('spoke') else 0), 4, 'Z') @ Matrix.Translation(Vector((0, r * .4 * U, 0)) if o.name.startswith('spoke') else Vector((0, -r * .82 * U * -1, 0)) if o.name.startswith('dot') else Vector()) @ Matrix.Diagonal((1, 1 / stretch, 1, 1))
        keep(c, parts, pose, lambda i, j: f'rotate({c["angles"][j] - c["angles"][i]}deg)')
    def face_map(c, w, h, colour=None):                   # a caption as a picture on a button
        t = flat.Tile(0, 0, w, h); cap = c.get('cap'); px = min(c.get('capSize', 17), 40); m = t.words(cap.replace('|', '\n'), w / 2, h / 2, px) if cap else np.zeros(t.a.shape, np.float32); im = D.images.new('cap', m.shape[1], m.shape[0], is_data=True); im.pixels.foreach_set(np.repeat(m[::-1, :, None], 4, 2).ravel()); im.update(); return im
    def capped(c, x, y, w, h, tone, inkc, rough=.45):
        m = mat('button' + c['id'], tone, rough, 0, .1, 60, .35, .15); n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; src = b.inputs['Base Color'].links[0].from_socket; geo = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); q = P(x, y)
        mp.vector_type = 'POINT'; mp.inputs['Scale'].default_value = (1 / (w * U), 1 / (h * U * stretch), 1); off = n.new('ShaderNodeVectorMath'); off.operation = 'SUBTRACT'; off.inputs[1].default_value = (q.x - w * U / 2, q.y - h * U * stretch / 2, 0); l.new(geo.outputs['Position'], off.inputs[0]); l.new(off.outputs[0], mp.inputs['Vector'])
        im = n.new('ShaderNodeTexImage'); im.image = face_map(c, w, h); im.extension = 'CLIP'; l.new(mp.outputs['Vector'], im.inputs['Vector']); x_ = n.new('ShaderNodeMix'); x_.data_type = 'RGBA'; l.new(im.outputs['Color'], x_.inputs['Factor']); l.new(src, x_.inputs[6]); x_.inputs[7].default_value = lin(inkc); l.new(x_.outputs[2], b.inputs['Base Color']); return m
    def push(c):
        b = c['box']; x, y, w, h = c['x'], c['y'], b['w'] - 6, b['h'] - 6; disc = bool(c.get('r')); shape = ring(w / 2, 40) if disc else rrect(w, h, 4); rim = ring(w / 2 + 3.6, 40) if disc else rrect(w + 7, h + 7, 6)
        obj('rim', outline(rim, 0, 3.4, 1.2, 2), DARK, P(x, y), False); obj('well', outline(ring(w / 2 + 1, 40) if disc else rrect(w + 2, h + 2, 4), 3.0, 3.5), BLACK, P(x, y), False)
        o = obj('button', outline(shape, 0, 10, 2.6, 4), capped(c, x, y, w, h, c.get('tone', '#24282a'), c.get('capInk', look['ink'])) if c.get('cap') else mat('button', c.get('tone', '#24282a'), .45, 0, .1, 60, .35, .15), P(x, y), False); keep(c, [o], lambda i: None, None)
    def lamp(c):
        b = c['box']; x, y, w, h = c['x'], c['y'], b['w'] - 6, b['h'] - 6; disc = c.get('round'); w = h if disc else w
        obj('rim', outline(ring(w / 2 + 3, 40) if disc else rrect(w + 6, h + 6, 5), 0, 4, 1.2, 2), DARK, P(x, y), False); tone = flat.mix(COL[c.get('color', 'amber')], '#141617', .86 if not disc else .72)
        obj('lens', outline(ring(w / 2, 40) if disc else rrect(w, h, 3), 0, 6, 1.6, 3), capped(c, x, y, w, h, tone, '#5a6164', .25) if c.get('cap') and not disc else mat('lens', tone, .2, 0, .05, 60, 0, .1, .3), P(x, y), False)
    def lever(c):
        x, y = c['x'], c['y']; side = c.get('axis') == 'x'; L = c.get('len', 120); G = c.get('grip', 48); w = c.get('w', 72); n = len(c['states']); style = c.get('style', 'block'); m = mat('lever', c.get('tone', '#24282b'), .42, 0, .12, 60, .6, .2); gw, gh = (G, w - 12) if side else (w - 12, G)
        obj('gate', outline(rrect(*((L + 26, 22) if side else (22, L + 26)), 8), 0, 3, 1), DARK, P(x, y), False); obj('slot', outline(rrect(*((L + 14, 11) if side else (11, L + 14)), 5), 2.6, 3.3), BLACK, P(x, y), False); hgt = 26
        stem = rod('stem', STEEL, x, y, (0, 0, 0), (0, 0, hgt), 5, 5); objs = [stem]
        if style == 'wheel':
            R = min(gw, gh) / 2; objs += [obj('tyre', lathe([(0, 6), (R * .5, 6), (R * .55, 9), (R * .8, 12), (R * .97, 8), (R, 3), (R * .97, -2), (R * .7, -6), (0, -6)], 60), mat('tyre', '#e7e5dc', .45, 0, .1, 60, .3, .25)), obj('hub', lathe([(0, 8.5), (R * .3, 8), (R * .42, 6)], 40), mat('hub', c.get('hub', '#b8301f'), .4, 0, .05, 60, 0, .2))]
        elif style == 'ball': R = min(gw, gh) / 2; objs += [obj('ball', lathe([(R * math.sin(t), -R * .8 * math.cos(t)) for t in np.linspace(0, math.pi, 18)], 48), m)]
        else:
            grip = obj('grip', outline(rrect(gw, gh, 8), -7, 12, 4, 4), striped() if style == 'stripe' else m, smooth=False); objs.append(grip)
            if style != 'stripe': objs += [obj('rib', outline(rrect(*((2.4, gh * .62) if side else (gw * .66, 2.4)), 1), 11.5, 14, .8), m, smooth=False) for _ in range(3)]
        def pose(i):
            p = flat.spot(i, n) * L / 2; q = P(x + (p if side else 0), y - (0 if side else p), hgt); ribs = 0
            for o in objs:
                if o is stem: o.matrix_world = Matrix.Translation(q - Vector((0, 0, hgt * U))); continue
                o.location = q
                if o.name.startswith('rib'): d = (ribs - 1) * 8 * U; ribs += 1; o.location = q + (Vector((d, 0, 0)) if side else Vector((0, d * stretch, 0)))
        keep(c, objs, pose, lambda i, j: (lambda d: f'translate({d if side else 0:.1f}px,{0 if side else -d:.1f}px)')((flat.spot(j, n) - flat.spot(i, n)) * L / 2))
    def striped(a='#e8b81a', b='#0e0e0e', w=.105):
        k = ('striped', a, b)
        if k in mats: return mats[k]
        m = D.materials.new('striped'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; p.inputs['Roughness'].default_value = .42; t = n.new('ShaderNodeTexCoord'); r = n.new('ShaderNodeMapping'); r.inputs['Rotation'].default_value = (0, 0, math.radians(45)); wv = n.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 3.1; g = n.new('ShaderNodeValToRGB'); g.color_ramp.interpolation = 'CONSTANT'; g.color_ramp.elements[0].color = lin(b); g.color_ramp.elements[1].position = .5; g.color_ramp.elements[1].color = lin(a)
        l.new(t.outputs['Object'], r.inputs['Vector']); l.new(r.outputs['Vector'], wv.inputs['Vector']); l.new(wv.outputs['Color'], g.inputs['Fac']); l.new(g.outputs['Color'], p.inputs['Base Color']); mats[k] = m; return m
    def pull(c):
        b = c['box']; x, y, w, h = c['x'], c['y'], b['w'] - 14, b['h'] - 14; n = len(c['states']); obj('seat', outline(rrect(w * .36, h * .8, 6), 0, 5, 1.5), DARK, P(x, y), False); m = capped(c, x, y, w, h, c.get('tone', '#d8a91c'), c.get('capInk', '#161616')) if c.get('cap') else striped(c.get('tone', '#e8b81a'))
        stem = obj('stem', outline(ring(6, 24), 0, 20), STEEL, P(x, y), False); o = obj('handle', outline(rrect(w, h, h * .34), 14, 30, 5, 5), m, smooth=False)
        def pose(i): o.location = P(x, y, i / (n - 1) * 26); stem.scale = (1, 1, 1 + i / (n - 1) * 1.2)
        keep(c, [stem, o], pose, lambda i, j: f'translate(0px,{(i - j) / (n - 1) * 26 * rise * math.cos(TILT):.1f}px)')
    KINDS = dict(toggle=toggle, guard=lambda c: toggle(c, True), knob=knob, wheel=lambda c: knob(c, True), push=push, lamp=lamp, lever=lever, pull=pull)
    still = None
    for c in mine: KINDS[c['box']['look']](c)

    # ------------------------------------------------ light and camera
    w_ = D.worlds.new('w'); S.world = w_; w_.use_nodes = True; bg = w_.node_tree.nodes['Background']; bg.inputs['Color'].default_value = lin('#9fb6c8'); bg.inputs['Strength'].default_value = v.get('ambient', .8)
    sun = D.lights.new('sun', 'SUN'); sun.energy = v.get('sun', 3.4); sun.angle = math.radians(2.2); sun.color = (1, .955, .88); so = D.objects.new('sun', sun); col.objects.link(so); so.rotation_euler = (math.radians(-34), math.radians(-38), 0)
    ar = D.lights.new('fill', 'AREA'); ar.energy = 900; ar.size = 14; ar.color = (.8, .9, 1); ao = D.objects.new('fill', ar); col.objects.link(ao); ao.location = (6, 9, 13); ao.rotation_euler = (Vector((0, 0, 0)) - ao.location).to_track_quat('-Z', 'Y').to_euler()
    if v.get('shade', True):                              # the canopy frame, throwing its shadow across
        sh = D.objects.new('frame', outline(rrect(5200, 210, 20), 0, 6)); col.objects.link(sh); sh.location = P(W * .52, H * .30, 1200) + Vector((-7.6, 7.2 * stretch, 0)); sh.rotation_euler.z = math.radians(rnd.uniform(-34, -22)); sh.visible_camera = False
    cam = D.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = W * U; cam.clip_end = 200; co = D.objects.new('cam', cam); col.objects.link(co); S.camera = co; co.rotation_euler = (TILT, 0, 0); co.location = Vector((0, -math.sin(TILT) * 60, math.cos(TILT) * 60))
    S.render.engine = 'CYCLES'; cy = S.cycles; cy.device = 'CPU'; cy.samples = samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.caustics_reflective = cy.caustics_refractive = False
    S.render.resolution_x, S.render.resolution_y = round(W * size), round(H * size); S.render.resolution_percentage = 100; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = v.get('exposure', .1); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.use_persistent_data = True; S.render.threads_mode = 'AUTO'
    movers = {o.name for q in moving.values() for o in q['objs']}; rest = [o for o in col.objects if o.type == 'MESH' and o.name not in movers]

    def shoot(clear=False, only=None):
        """only: the part of the picture to work on, as x0, y0, x1, y1; the rest comes back empty"""
        S.render.use_border = only is not None; S.render.use_crop_to_border = False; cy.samples = max(8, samples // 2) if clear else samples
        if only: S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = only[0] / W, only[2] / W, 1 - only[3] / H, 1 - only[1] / H
        S.render.film_transparent = clear; f = tempfile.mktemp(suffix='.png'); S.render.filepath = f; bpy.ops.render.render(write_still=True); im = np.asarray(Image.open(f).convert('RGBA'), np.float32); os.unlink(f); return im
    def set_all(which):
        for q in moving.values(): q['pose'](which(q))
    def show(on):
        for q in moving.values():
            for o in q['objs']: o.hide_render = not on
    def catch(on):
        for o in rest: o.is_shadow_catcher = on
        for o in rest:
            if o.name.startswith(('sky', 'bow')): o.hide_render = on
    return dict(moving=moving, mine=mine, shoot=shoot, set_all=set_all, show=show, catch=catch)


START = lambda q: q['c'].get('states', [0]).index(q['c'].get('init', q['c'].get('states', [0])[0])) if q['c'].get('states') else 0
def picture(J, v, samples, size=1.0, last=False):
    s = scene_of(J, v, samples, size); s['set_all']((lambda q: q['n'] - 1) if last else START); return s['shoot']()

def regions(mine):
    """the part of the picture each control may use: its box and some way round it, as far as half way to the next"""
    B = {c['id']: [c['box']['x'], c['box']['y'], c['box']['x'] + c['box']['w'], c['box']['y'] + c['box']['h']] for c in mine}; out = {}
    for i, b in B.items():
        r = [b[0] - 34, b[1] - 46, b[2] + 62, b[3] + 62]
        for j, q in B.items():
            if i == j: continue
            gx, gy = max(q[0] - b[2], b[0] - q[2]), max(q[1] - b[3], b[1] - q[3])         # the gap across and down; the wider one parts them
            if gx >= gy:
                if q[0] >= b[2]: r[2] = min(r[2], (b[2] + q[0]) // 2)
                else: r[0] = max(r[0], (q[2] + b[0] + 1) // 2)
            else:
                if q[1] >= b[3]: r[3] = min(r[3], (b[3] + q[1]) // 2)
                else: r[1] = max(r[1], (q[3] + b[1] + 1) // 2)
        out[i] = [max(0, int(r[0])), max(0, int(r[1])), min(W, int(r[2])), min(H, int(r[3]))]
    return out
def cut(im, r):
    """a switch and its shadow out of a clear render, fading out at the edge of what is its own"""
    x0, y0, x1, y1 = r; p = im[y0:y1, x0:x1].copy(); h, w = p.shape[:2]
    e = np.minimum(np.minimum.outer(np.minimum(np.arange(h), h - 1 - np.arange(h)), np.full(w, 99)), np.minimum(np.arange(w), w - 1 - np.arange(w))[None]); p[..., 3] *= np.clip((e + 1) / 6, 0, 1)
    p[p[..., 3] < 3] = 0; ys, xs = np.nonzero(p[..., 3])
    if not len(xs): return None
    a, b, c, d = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1; return p[b:d, a:c].round().astype(np.uint8), int(x0 + a), int(y0 + b)

def bands(ids, reg):
    """groups of controls that lie in rows, as long as that saves work"""
    size = lambda g: (max(reg[k][2] for k in g) - min(reg[k][0] for k in g)) * (max(reg[k][3] for k in g) - min(reg[k][1] for k in g)); g = [[k] for k in ids]
    while len(g) > 1:                                     # two are done together if that takes less than one more start (some 150,000 pixels)
        c, a, b = min((size(g[a] + g[b]) - size(g[a]) - size(g[b]), a, b) for a in range(len(g)) for b in range(a))
        if c > 150000: break
        g[b] += g.pop(a)
    return g

def render_view(J, v, samples):
    s = scene_of(J, v, samples); mv = s['moving']; reg = regions([c for c in s['mine']]); shots = {k: [None] * q['n'] for k, q in mv.items()}
    s['show'](False); bare = s['shoot']()[..., :3]; s['show'](True); s['catch'](True)
    for i in range(max([q['n'] if q['slide'] else 1 for q in mv.values()] or [0])):
        busy = [k for k, q in mv.items() if i < (q['n'] if q['slide'] else 1)]
        # the few with many positions are taken in bands, so that no time goes on the bare panel between them
        for band in bands(busy, reg):
            for k, q in mv.items():
                for o in q['objs']: o.hide_render = k not in band
                if k in band: q['pose'](i)
            r = [reg[k] for k in band]; im = s['shoot'](True, [min(q[0] for q in r), min(q[1] for q in r), max(q[2] for q in r), max(q[3] for q in r)])
            for k in band: shots[k][i] = cut(im, reg[k])
    pic = bare.copy(); pieces, slot, rows = [], {}, {}
    def add(p):
        k = p.tobytes() + str(p.shape).encode()
        if k not in slot: slot[k] = len(pieces); pieces.append(p)
        return slot[k]
    for c in s['mine']:
        e = {'move': []}; id = c['id']
        if id in mv:
            q = mv[id]; h = START(q) if q['slide'] else 0; home = shots[id][h]
            flat.lay(pic, home[0], home[1], home[2]); x0, y0 = home[1], home[2]; y1, x1 = y0 + home[0].shape[0], x0 + home[0].shape[1]
            b = np.dstack([bare[y0:y1, x0:x1], np.full((y1 - y0, x1 - x0), 255)]).round().astype(np.uint8); e['base'] = (add(b), x0, y0); e['home'] = c.get('init', c['states'][0])
            if q['slide']:
                for i, st in enumerate(c['states']):
                    p, x, y = shots[id][i]; o = [round(c['x'] - x, 2), round(c['y'] - y, 2)]
                    e['move'].append((add(p), dict(box=[x, y], show=[st], o=o, at={t: '' if j == i else q['slide'](i, j) for j, t in enumerate(c['states'])})))
            else: e['move'].append((add(home[0]), dict(box=[home[1], home[2]], press=1)))
        if c['kind'] == 'lamp' or c.get('watch'):         # its light: a glow laid over it
            lit = next(l for l in flat.KINDS[c['box']['look']](c, c['box'], {'ink': '#e4e6dd'})[1] if l.get('lit'))['tile']; e['move'].append((add(lit.done()), dict(box=[lit.x, lit.y - 3], lit=1)))
        rows[id] = e
    return pic, pieces, rows

def job(id, vid, samples, out):
    import pickle
    J = flat.sheet_of(id); v = next(v for v in J['views'] if v['id'] == vid); pathlib.Path(out).write_bytes(pickle.dumps(render_view(J, v, samples)))

def build(id, samples, only=None):
    """each view in a process of its own, kept in the cache folder: a sheet that changed in one view renders only that one"""
    import pickle, subprocess
    J = flat.sheet_of(id); cache = pathlib.Path(os.environ.get('JET_CACHE', tempfile.gettempdir())) / 'jets'; cache.mkdir(parents=True, exist_ok=True); shown = {}
    for v in J['views']:
        body = json.dumps([J.get('look'), v, [c for c in J['controls'] if c.get('view') == v['id'] and not c.get('tray')], [{k: q for k, q in g.items() if k in ('id', 'type', 'x', 'y', 'w', 'h', 'r', 'plate', 'plateSize')} for g in J.get('gauges', []) if g['view'] == v['id']], samples], sort_keys=True)
        f = cache / f"{id}-{v['id']}-{hashlib.sha256((body + pathlib.Path(__file__).read_text()).encode()).hexdigest()[:12]}.pkl"
        if not f.exists(): subprocess.run([sys.executable, '-W', 'ignore', __file__, id, '--job', v['id'], '--samples', str(samples), '--out', str(f)], check=True, stdout=subprocess.DEVNULL); print('    rendered', id, v['id'], flush=True)
        shown[v['id']] = pickle.loads(f.read_bytes())
    pack = flat.bits().pack; out = ROOT / f'assets/{id}'; out.mkdir(parents=True, exist_ok=True); js = f'/* Written by tools/render-jet.py from tools/jets/{id}.json. Do not edit. {key_of(J)} */\nexport const parts = {{\n'; keep = set()
    for v in J['views']:
        pic, pieces, rows = shown[v['id']]; stem = f"{v['id']}-{v.get('rev', 1)}"; im = Image.fromarray(np.clip(pic, 0, 255).round().astype(np.uint8)); im.save(out / f'{stem}.jpg', quality=86, optimize=True, progressive=True); im.save(out / f'{stem}.webp', quality=82, method=6); keep |= {f'{stem}.jpg', f'{stem}.webp'}
        sheet, pos = pack(pieces); name = f"parts-{v['id']}-{hashlib.sha256(sheet.tobytes()).hexdigest()[:8]}.webp"; Image.fromarray(sheet).save(out / name, 'WEBP', quality=84, method=6, alpha_quality=90, exact=False); keep.add(name)
        js += f" '{v['id']}': {{\n  src:'assets/{id}/{name}', w:{sheet.shape[1]}, h:{sheet.shape[0]},\n  parts:{{\n"
        box = lambda i, x, y: [*map(int, pos[i]), int(pieces[i].shape[1]), int(pieces[i].shape[0]), int(x), int(y)]
        for cid, e in rows.items():
            q = {}
            if 'base' in e: q['base'] = box(*e['base']); q['home'] = e['home']
            q['move'] = [{**d, 'box': box(i, *d['box'])} for i, d in e['move']]; js += f"   {cid}: {json.dumps(q, separators=(',', ':'))},\n"
        js += '  } },\n'
    for f in out.iterdir():
        if f.name not in keep: f.unlink()
    (ROOT / f'src/aircraft/{id}/parts.js').write_text(js + '};\n'); print(f"  PASS  {id}: {len(J['views'])} pictures, {sum((out / k).stat().st_size for k in keep) // 1024} KB", flush=True)

def check(id):
    J = flat.sheet_of(id); p = ROOT / f'src/aircraft/{id}/parts.js'; ok = p.exists() and f' {key_of(J)} */' in p.read_text().split('\n')[0] and all((ROOT / f"assets/{id}/{v['id']}-{v.get('rev', 1)}.{x}").exists() for v in J['views'] for x in ('jpg', 'webp'))
    print(f"  {'PASS' if ok else 'FAIL'}  {id}: the pictures match their sheet"); return ok

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('ids', nargs='*'); ap.add_argument('--look'); ap.add_argument('--view'); ap.add_argument('--samples', type=int, default=32); ap.add_argument('--size', type=float, default=1); ap.add_argument('--last', action='store_true'); ap.add_argument('--check', action='store_true'); ap.add_argument('--job'); ap.add_argument('--out')
    o = ap.parse_args(); ids = o.ids or sorted(p.stem for p in (ROOT / 'tools/jets').glob('*.json') if not json.loads(p.read_text()).get('photo'))
    if o.job: job(o.ids[0], o.job, o.samples, o.out); sys.exit()
    if o.check: sys.exit(0 if all([check(i) for i in ids]) else 1)
    if o.look:
        J = flat.sheet_of(o.ids[0]); v = next(v for v in J['views'] if v['id'] == (o.view or J['views'][0]['id'])); Image.fromarray(picture(J, v, o.samples, o.size, o.last).round().astype(np.uint8)).convert('RGB').save(o.look); print(o.look); sys.exit()
    for i in ids: build(i, o.samples)
