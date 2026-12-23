#!/usr/bin/env python3
"""Cut the moving part of every switch out of its own cockpit photo.

    python3 tools/build-parts.py                      build every atlas
    python3 tools/build-parts.py --check              fail if the output is stale
    python3 tools/build-parts.py --sheet out.png --ac fa18c --ids lGen,battSw

The trainer never draws a switch. It moves the real one: the pixels of the
lever, knob or handle are cut out of the photo, the panel behind them is
repaired, and the page puts the cut-out back at whatever angle or position the
switch is in. In the position it was photographed in, the result is the photo.

Input   tools/parts/<aircraft>/*.json     one entry per control, see README there
Output  assets/<aircraft>/parts-<photo>-<hash>.webp    all the cut-outs of a photo
        src/aircraft/<aircraft>/parts.js               where each one goes

/assets/* is served with an immutable cache header, hence the hash in the name.
Needs numpy, Pillow and opencv-python-headless. The site itself needs none of it.
"""
import argparse, hashlib, io, json, math, os, pathlib, subprocess, sys
from concurrent.futures import ProcessPoolExecutor

try:
    import cv2
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit('needs: pip install numpy pillow opencv-python-headless')

ROOT = pathlib.Path(__file__).resolve().parent.parent
SPECS = SPECS_HOME = ROOT / 'tools/parts'
FONT = SPECS / 'legend.otf'
SS = 4                                   # masks are drawn this much bigger


# ------------------------------------------------------------------ the site
def site():
    for d in SPECS_HOME.iterdir():           # the aircraft import what this writes
        out = ROOT / 'src/aircraft' / d.name / 'parts.js'
        if d.is_dir() and out.parent.is_dir() and not out.exists():
            out.write_text('export const parts = {};\n')
    js = ("import(%s).then(({aircraft})=>console.log(JSON.stringify(aircraft.map(a=>({id:a.id,"
          "views:a.views,shared:a.sharedViews||{},controls:a.controls})))))"
          % json.dumps(str(ROOT / 'src/aircraft/registry.js')))
    out = subprocess.check_output(['node', '--input-type=module', '-e', js])
    return {a['id']: a for a in json.loads(out)}


def where(ac, name):
    """A photo by its name. One that is no longer shown as it was taken is kept in tools/photos."""
    kept = f'tools/photos/{ac}/{name}.jpg'
    return kept if (ROOT / kept).exists() else f'assets/{ac}/{name}.jpg'


def photo_of(ac, c):
    """The photo a control is on. A control shared by two views gets both."""
    ids = ac['shared'].get(c['view'], [c['view']])
    vs = {v['id']: v for v in ac['views']}
    return [vs[i]['altSrc'] if c.get('peek') else vs[i]['src'] for i in ids]


# ------------------------------------------------------------------- shapes
def shape_mask(shape, hw, feather=0.8, grow=0):
    """0..1 mask. A shape is one of these, or a list of them (their union):
       {"circle":[x,y,r]} {"ellipse":[x,y,rx,ry,deg]} {"poly":[[x,y],...]}
       {"rect":[x,y,w,h]} or [x,y,w,h,radius]
       {"line":[x0,y0,x1,y1,width]}  a capsule; add a 6th number for the far width"""
    H, W = hw
    out = np.zeros((H, W), np.float32)
    for s in (shape if isinstance(shape, list) else [shape]):
        pts = None
        if 'circle' in s:
            x, y, r = s['circle']; pts = ell(x, y, r, r, 0)
        elif 'ellipse' in s:
            x, y, rx, ry, *d = s['ellipse']; pts = ell(x, y, rx, ry, d[0] if d else 0)
        elif 'poly' in s:
            pts = np.array(s['poly'], float)
        elif 'rect' in s:
            x, y, w, h, *r = s['rect']; pts = rrect(x, y, w, h, r[0] if r else 0)
        elif 'line' in s:
            x0, y0, x1, y1, w0, *w1 = s['line']; pts = capsule(x0, y0, x1, y1, w0, w1[0] if w1 else w0)
        else:
            raise ValueError('unknown shape %r' % s)
        x0 = max(0, int(pts[:, 0].min()) - 8); y0 = max(0, int(pts[:, 1].min()) - 8)
        x1 = min(W, int(pts[:, 0].max()) + 9); y1 = min(H, int(pts[:, 1].max()) + 9)
        if x1 <= x0 or y1 <= y0:
            continue
        im = np.zeros(((y1 - y0) * SS, (x1 - x0) * SS), np.uint8)
        q = np.round((pts - [x0, y0]) * SS * 16).astype(np.int32)
        cv2.fillPoly(im, [q], 255, cv2.LINE_AA, 4)
        g = s.get('grow', 0) + grow
        if g:
            k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(abs(g) * SS) + 1,) * 2)
            im = (cv2.dilate if g > 0 else cv2.erode)(im, k)
        m = cv2.resize(im, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        out[y0:y1, x0:x1] = np.maximum(out[y0:y1, x0:x1], m)
    if feather:
        out = cv2.GaussianBlur(out, (0, 0), feather)
    return np.clip(out, 0, 1)


def ell(x, y, rx, ry, deg):
    t = np.linspace(0, 2 * math.pi, 72, endpoint=False); a = math.radians(deg)
    u, v = rx * np.cos(t), ry * np.sin(t)
    return np.stack([x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)], 1)


def rrect(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    if not r:
        return np.array([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], float)
    out = []
    for cx, cy, a in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        for t in np.radians(np.linspace(a, a + 90, 9)):
            out.append([cx + r * math.cos(t), cy + r * math.sin(t)])
    return np.array(out)


def capsule(x0, y0, x1, y1, w0, w1):
    a = math.atan2(y1 - y0, x1 - x0); out = []
    for x, y, w, s in ((x1, y1, w1, a - math.pi / 2), (x0, y0, w0, a + math.pi / 2)):
        for t in np.linspace(s, s + math.pi, 19):
            out.append([x + w / 2 * math.cos(t), y + w / 2 * math.sin(t)])
    return np.array(out)


# --------------------------------------------------------- repairing the panel
def legend(hw, t):
    """A printed legend: {"s":"NORM","at":[cx,cy],"size":px,"rot":deg cw,"color":[r,g,b],
       "wide":1.0,"blur":0.5,"glow":0} -> (rgb, alpha)"""
    H, W = hw
    size = t['size'] * SS
    f = ImageFont.truetype(str(FONT), max(1, round(size)))
    pad = int(size)
    lines = t['s'].split('\n')
    w = int(max(f.getlength(l) for l in lines)) + 2 * pad
    lead = round(size * t.get('lead', 1.05))
    im = Image.new('L', (w, lead * len(lines) + 2 * pad), 0)
    d = ImageDraw.Draw(im)
    for i, l in enumerate(lines):
        d.text((w / 2, pad + lead * (i + .5)), l, 255, font=f, anchor='mm',
               stroke_width=round(t.get('bold', 0) * SS))
    a = np.asarray(im, np.float32) / 255
    M = (translate(*t['at']) @ rot(t.get('rot', 0)) @ scale(t.get('wide', 1) / SS, 1 / SS)
         @ translate(-a.shape[1] / 2, -a.shape[0] / 2))
    a = cv2.GaussianBlur(a, (0, 0), SS * .45)
    a = cv2.warpAffine(a, M[:2], (W, H), flags=cv2.INTER_LINEAR)
    if t.get('blur', .5):
        a = cv2.GaussianBlur(a, (0, 0), t.get('blur', .5))
    a *= t.get('alpha', 1)
    if t.get('glow'):
        a = np.clip(a + cv2.GaussianBlur(a, (0, 0), t['glow']) * .55, 0, 1)
    rgb = np.broadcast_to(np.array(t.get('color', [190, 190, 185]), np.float32), (H, W, 3))
    return rgb, a


def paste(work, touched, fill, m, mark, gain=None):
    b = bbox(np.maximum(m, mark), 0)
    if not b: return
    at = np.s_[b[1]:b[3], b[0]:b[2]]
    f, a = fill[at], m[at][..., None]
    if gain is not None: f = np.clip(f, 0, 255) * gain
    work[at] = work[at] * (1 - a) + f * a
    touched[at] = np.maximum(touched[at], mark[at])


def repair(work, touched, ops, orig, photos):
    """Ops run in order on the working copy of the photo:
       {"op":"inpaint","mask":S,"r":4}       grow the surroundings in, for small flat areas
       {"op":"mirror","mask":S,"c":[x,y]}    fill from the opposite side of a point (switch bushings)
       {"op":"flip","mask":S,"c":[x,y],"deg":0}  fill by reflection in the line through c at deg
       {"op":"clone","mask":S,"from":[dx,dy],"photo":"...","rot":0,"about":[x,y],"gain":1}
                                             fill with what is at (x+dx, y+dy), i.e. a clean bit nearby
       {"op":"blend",...as clone}            the same, seamless (Poisson): matches light and colour
       {"op":"fill","mask":S,"color":[r,g,b],"alpha":1}   {"op":"shade","mask":S,"gain":0.6}
       {"op":"text", ...legend}              reprint a legend the lever was hiding
       "feather" softens the edge of any of them."""
    H, W = work.shape[:2]
    for o in ops:
        k, gain = o['op'], None
        if k == 'text':
            rgb, a = legend((H, W), o)
            paste(work, touched, rgb, a, np.clip(cv2.GaussianBlur(a, (0, 0), 1.2) * 4, 0, 1))
            continue
        m = shape_mask(o['mask'], (H, W), o.get('feather', 1.0))
        if k == 'inpaint':
            hard = (m > .02).astype(np.uint8) * 255
            ys, xs = np.nonzero(hard)
            y0, y1, x0, x1 = max(0, ys.min() - 24), ys.max() + 25, max(0, xs.min() - 24), xs.max() + 25
            sub = np.clip(work[y0:y1, x0:x1], 0, 255).astype(np.uint8)
            fill = work.copy()
            fill[y0:y1, x0:x1] = cv2.inpaint(sub, hard[y0:y1, x0:x1], o.get('r', 4),
                                             cv2.INPAINT_NS if o.get('ns') else cv2.INPAINT_TELEA)
            if o.get('grain', 1.2):            # the photo has texture; a smooth patch shows
                rng = np.random.default_rng(int(xs.min()) * 7919 + int(ys.min()))
                n = cv2.GaussianBlur(rng.normal(0, 1, (y1 - y0, x1 - x0)).astype(np.float32), (0, 0), .8) * 2
                fill[y0:y1, x0:x1] += (n * o.get('grain', 1.2))[:sub.shape[0], :sub.shape[1], None]
        elif k in ('mirror', 'flip', 'clone', 'blend'):
            src = photos(o['photo']) if o.get('photo') else (orig if o.get('original') else work)
            if k == 'mirror':
                cx, cy = o['c']; M = translate(cx, cy) @ rot(180) @ translate(-cx, -cy)
            elif k == 'flip':
                cx, cy = o['c']; d = o.get('deg', 0)
                M = translate(cx, cy) @ rot(d) @ scale(1, -1) @ rot(-d) @ translate(-cx, -cy)
            else:
                dx, dy = o['from']; ax, ay = o.get('about', [0, 0])
                M = translate(dx, dy) @ translate(ax, ay) @ rot(o.get('rot', 0)) @ \
                    scale(*o.get('scale', [1, 1])) @ translate(-ax, -ay)
            fill = cv2.warpAffine(src.astype(np.float32), M[:2], (W, H),
                                  flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
            if k == 'blend':
                fill = np.clip(fill, 0, 255) * np.array(o.get('gain', 1), np.float32)
                hard = (m > .02).astype(np.uint8) * 255
                ys, xs = np.nonzero(hard)
                y0, y1, x0, x1 = max(1, ys.min() - 3), min(H - 1, ys.max() + 4), max(1, xs.min() - 3), min(W - 1, xs.max() + 4)
                s8 = np.clip(fill[y0:y1, x0:x1], 0, 255).astype(np.uint8)
                d8 = np.clip(work[y0 - 1:y1 + 1, x0 - 1:x1 + 1], 0, 255).astype(np.uint8)
                h8 = hard[y0:y1, x0:x1].copy(); h8[[0, -1]] = 0; h8[:, [0, -1]] = 0
                by, bx = np.nonzero(h8)
                centre = (int((bx.min() + bx.max() + 1) // 2) + 1, int((by.min() + by.max() + 1) // 2) + 1)
                r = cv2.seamlessClone(s8, d8, h8, centre, cv2.NORMAL_CLONE)
                fill = work.copy(); fill[y0 - 1:y1 + 1, x0 - 1:x1 + 1] = r
            else:
                gain = np.array(o.get('gain', 1), np.float32)
        elif k == 'fill':
            fill = np.broadcast_to(np.array(o['color'], np.float32), work.shape); m = m * o.get('alpha', 1)
        elif k == 'shade':
            fill, gain = work, np.array(o['gain'], np.float32)
        else:
            raise ValueError('unknown op ' + k)
        paste(work, touched, fill, m, np.clip(m * 3, 0, 1), gain)


# --------------------------------------------------------------- transforms
def translate(x, y): return np.array([[1, 0, x], [0, 1, y], [0, 0, 1]], float)
def scale(x, y): return np.array([[x, 0, 0], [0, y, 0], [0, 0, 1]], float)
def rot(d):
    a = math.radians(d); c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)


def matrix(ts):
    """The CSS transform list as a matrix (about the layer's origin)."""
    M = np.eye(3)
    for t in ts:
        k, v = t[0], t[1:]
        M = M @ (translate(*v) if k == 't' else rot(v[0]) if k == 'r' else scale(*v) if k == 's' else
                 np.array([[v[0], v[2], 0], [v[1], v[3], 0], [0, 0, 1]], float))
    return M


def css(ts):
    n = lambda v: ('%.4f' % v).rstrip('0').rstrip('.')
    out = []
    for t in ts:
        k, v = t[0], [n(0 if abs(x) < 5e-4 else x) for x in t[1:]]
        out.append({'t': lambda: 'translate(%spx,%spx)' % tuple(v), 'r': lambda: 'rotate(%sdeg)' % v[0],
                    's': lambda: 'scale(%s,%s)' % tuple(v), 'm': lambda: 'matrix(%s,0,0)' % ','.join(v)}[k]())
    return ' '.join(out)


# ------------------------------------------------------------ kinds of switch
def expand(c, spec):
    """Turn the shorthand kinds into layers. Every layer is
       {"mask":S, "o":[x,y] origin, "at":{state:[transforms]}, "show":[states], ...}"""
    layers = []
    states = c.get('states') or []
    if 'toggle' in spec:
        """A lever on a pivot. The shaft stays on the pivot and stretches to wherever
           the tip goes, the cap travels with the tip and keeps its shape."""
        t = spec['toggle']
        P, T = np.array(t['pivot'], float), np.array(t['tip'], float)
        v0 = T - P; L0 = max(1e-6, float(np.hypot(*v0))); a0 = math.degrees(math.atan2(v0[1], v0[0]))
        shaft, cap = {}, {}
        for s in states:
            v = np.array(t['tips'].get(s, t['tip']), float) - P; L = float(np.hypot(*v))
            d = 0 if L < 1e-6 else (math.degrees(math.atan2(v[1], v[0])) - a0 + 180) % 360 - 180
            k = L / L0
            if abs(d) > 90 and not t.get('swing'):
                d -= math.copysign(180, d); k = -k          # goes over the top, not round the side
            shaft[s] = [['r', a0 + d], ['s', k if abs(k) > .02 else .02, 1], ['r', -a0]]
            z = t.get('capScale', {}).get(s, 1)
            flip = -1 if k < 0 and t.get('cone') else 1
            cap[s] = [['t', *(v - v0)], ['r', a0 + (d if t.get('cone') else 0)], ['s', z * flip, z], ['r', -a0]]
        if t.get('shaft'):
            layers.append({'mask': t['shaft'], 'o': t['pivot'], 'at': shaft, 'feather': t.get('feather', .7)})
        layers.append({'mask': t['cap'], 'o': t['tip'], 'at': cap, 'feather': t.get('feather', .7)})
    if 'knob' in spec:
        """Turned in the plane it was photographed in: rim [x,y,rx,ry,deg] is the ellipse
           the round face makes in the photo, `home` the printed angle it points at there."""
        k = spec['knob']
        x, y, rx, ry, *deg = k['rim']; deg = deg[0] if deg else 0
        E = (rot(deg) @ scale(1, ry / rx) @ rot(-deg))[:2, :2]; Ei = np.linalg.inv(E)
        def flat(a):                                        # screen angle -> angle on the round face
            d = Ei @ np.array([math.sin(math.radians(a)), -math.cos(math.radians(a))])
            return math.degrees(math.atan2(d[0], -d[1]))
        angles = k.get('angles') or dict(zip(states, c.get('angles') or [-50, 50]))
        at, prev = {}, None
        for s in states:
            d = (flat(angles[s]) - flat(k['home']) + 180) % 360 - 180
            if prev is not None:                            # turn the way the printed angles run
                want = angles[s] - angles[prev[0]]
                while d - prev[1] < 0 < want: d += 360
                while d - prev[1] > 0 > want: d -= 360
            prev = (s, d)
            at[s] = [['m', E[0, 0], E[1, 0], E[0, 1], E[1, 1]], ['r', d], ['m', Ei[0, 0], Ei[1, 0], Ei[0, 1], Ei[1, 1]]]
        layers.append({'mask': k.get('mask', {'ellipse': k['rim']}), 'o': [x, y], 'at': at, 'feather': k.get('feather', .7)})
    if 'push' in spec:
        cells = spec['push'] if isinstance(spec['push'], list) else [spec['push']]
        for m in cells:
            layers.append({'mask': m, 'press': 1, 'feather': .6})
    layers += spec.get('layers', [])
    return layers


def pixels(layer, photo, photos):
    """rgb + alpha of a layer, in photo space, before it moves."""
    hw = photo.shape[:2]
    if 'text' in layer:
        rgb, a = legend(hw, layer['text'])
    else:
        rgb = photos(layer['photo']) if layer.get('photo') else photo
        a = shape_mask(layer['mask'], hw, layer.get('feather', .7))
        if layer.get('cut'):
            a = a * (1 - shape_mask(layer['cut'], hw, layer.get('feather', .7)))
        if layer.get('from'):                               # a sibling's lever, photographed in this position
            dx, dy = layer['from']
            M = np.array([[1, 0, dx], [0, 1, dy]], np.float32)
            f = cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP
            rgb = cv2.warpAffine(rgb.astype(np.float32), M, hw[::-1], flags=f)
            a = cv2.warpAffine(a, M, hw[::-1], flags=f)
        if layer.get('flip'):                               # mirrored left to right, in place
            x0, y0, x1, y1 = bbox(a, .02)
            rgb = rgb.copy(); rgb[:, x0:x1] = rgb[:, x0:x1][:, ::-1]
            a = a.copy(); a[:, x0:x1] = a[:, x0:x1][:, ::-1]
        if layer.get('fill'):
            rgb = np.broadcast_to(np.array(layer['fill'], np.float32), rgb.shape)
    if layer.get('gain') is not None:
        rgb = np.clip(rgb * np.array(layer['gain'], np.float32), 0, 255)
    return rgb, a * layer.get('alpha', 1)


def bbox(a, t=.004):
    m = a > t
    xs, ys = np.flatnonzero(m.any(0)), np.flatnonzero(m.any(1))
    return (int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1) if len(xs) else None


# -------------------------------------------------------------------- build
class Aircraft:
    def __init__(self, ac):
        self.ac, self.cache = ac, {}
        self.controls = {c['id']: c for c in ac['controls']}
        self.specs = {}
        for f in sorted((SPECS / ac['id']).glob('*.json')):
            for k, v in json.loads(f.read_text()).items():
                if k in self.specs: sys.exit(f'{f.name}: {k} is in two files')
                if k not in self.controls: sys.exit(f'{f.name}: no such control {k}')
                self.specs[k] = v

    def photo(self, src):
        if '/' not in src: src = where(self.ac['id'], src)
        if src not in self.cache:
            self.cache[src] = np.asarray(Image.open(ROOT / src).convert('RGB'), np.float32)
        return self.cache[src]

    def by_photo(self):
        out = {}
        for id, s in self.specs.items():
            if s.get('skip'): continue
            for p in photo_of(self.ac, self.controls[id]):
                if s.get('photo') and s['photo'] not in p: continue
                out.setdefault(p, []).append(id)
        return out

    def plate(self, src, ids):
        """The photo with every moving part taken off it."""
        orig = self.photo(src); work = orig.copy()
        soft = cv2.GaussianBlur(orig, (0, 0), 5) * .22
        touched = {}
        for id in ids:
            t = np.zeros(orig.shape[:2], np.float32)
            repair(work, t, self.specs[id].get('clean', []), orig, self.photo)
            for l in expand(self.controls[id], self.specs[id]):
                if l.get('press'):                          # the well a button sinks into
                    m = shape_mask(l['mask'], t.shape, .6)
                    paste(work, t, soft, m, m)
            touched[id] = t
        return orig, work, touched

    def art(self, src, ids):
        """[(id, base, [layer])] with every piece as (rgba, x, y)."""
        orig, work, touched = self.plate(src, ids)
        def cut(rgb, a):
            b = bbox(a)
            if not b: return None
            x0, y0, x1, y1 = b
            return np.dstack([np.clip(rgb[y0:y1, x0:x1], 0, 255), a[y0:y1, x0:x1] * 255]).round().astype(np.uint8), x0, y0
        out = []
        for id in ids:
            layers = []
            for l in expand(self.controls[id], self.specs[id]):
                p = cut(*pixels(l, orig, self.photo))
                if p: layers.append((l, p))
            out.append((id, cut(work, touched[id]), layers))
        return out


def pack(pieces):
    """Shelf packing, one pixel apart."""
    W = 1024; x = y = h = 0; pos = {}
    for i in sorted(range(len(pieces)), key=lambda i: (-pieces[i].shape[0], i)):
        ph, pw = pieces[i].shape[:2]
        W = max(W, pw)
        if x + pw > W: x, y, h = 0, y + h + 1, 0
        pos[i] = (x, y); x += pw + 1; h = max(h, ph)
    sheet = np.zeros((max(1, y + h), W, 4), np.uint8)
    for i, (px, py) in pos.items():
        ph, pw = pieces[i].shape[:2]; sheet[py:py + ph, px:px + pw] = pieces[i]
    return sheet, pos


def hits(c, layers):
    """Where to click in each state, for a handle that travels out of its own box."""
    out = {}
    box = np.array([c['x'], c['y'], c['x'] + c['w'], c['y'] + c['h']], float)
    for s in c.get('states') or []:
        lo, hi = np.full(2, 1e9), np.full(2, -1e9)
        for l, (px, bx, by) in layers:
            if not l.get('at') or 'text' in l or l.get('lit') or (l.get('show') and s not in l['show']): continue
            x0, y0, x1, y1 = bbox(px[..., 3], 90) or (0, 0, 1, 1)
            ox, oy = l['o']; M = translate(ox, oy) @ matrix(l['at'].get(s, [])) @ translate(bx - ox, by - oy)
            p = (M @ np.array([[x0, x1, x1, x0], [y0, y0, y1, y1], [1, 1, 1, 1]], float))[:2]
            lo, hi = np.minimum(lo, p.min(1)), np.maximum(hi, p.max(1))
        if lo[0] > 1e8: continue
        mid = (lo + hi) / 2
        out_by = np.maximum(box[:2] - lo, 0) + np.maximum(hi - box[2:], 0)
        if (mid < box[:2]).any() or (mid > box[2:]).any() or c['kind'] == 'lever' and (out_by > .25 * (hi - lo)).any():
            if np.prod(hi - lo) < .6 * np.prod(box[2:] - box[:2]) or c['kind'] != 'lever':
                lo, hi = np.minimum(lo, box[:2]), np.maximum(hi, box[2:])       # a toggle: its bushing counts too
            lo, hi = np.clip(lo, 0, [1920, 1080]), np.clip(hi, 0, [1920, 1080])
            out[s] = [round(float(v)) for v in (*lo, *(hi - lo))]
    return out


def job(q):
    a, src, ids = q
    return src, a.art(src, ids)


def build(a, check, pool):
    ac = a.ac['id']; views = {}; files = {}
    for src, art in pool.map(job, [(a, src, ids) for src, ids in a.by_photo().items()]):
        pieces, slot = [], {}
        def put(p):
            key = p[0].tobytes()
            if key not in slot: slot[key] = len(pieces); pieces.append(p[0])
            return slot[key], p
        rows = [(id, base and put(base), [(l, put(p)) for l, p in layers]) for id, base, layers in art]
        sheet, pos = pack(pieces)
        buf = io.BytesIO()
        Image.fromarray(sheet).save(buf, 'WEBP', quality=88, method=6, alpha_quality=95, exact=True)
        # hashed from what went in, not the bytes: another Pillow may encode it a little differently
        name = 'assets/%s/parts-%s-%s.webp' % (ac, pathlib.Path(src).stem, hashlib.sha256(sheet.tobytes()).hexdigest()[:8])
        files[name] = buf.getvalue()
        box = lambda q: [*pos[q[0]], q[1][0].shape[1], q[1][0].shape[0], q[1][1], q[1][2]]
        parts = {}
        for id, base, layers in rows:
            e = {}
            if base: e['base'] = box(base)
            if a.specs[id].get('home'): e['home'] = a.specs[id]['home']
            e['move'] = []
            for l, q in layers:
                b = box(q); d = {'box': b}
                if l.get('press') or l.get('sink'): d['press'] = 1
                moves = list((l.get('at') or {}).values())
                if moves and len(moves[0]) < 2 and all(m == moves[0] for m in moves) and [t[0] for t in moves[0]] in ([], ['t']):
                    dx, dy = (moves[0] or [['t', 0, 0]])[0][1:]         # never moves: it just lives there
                    b[4], b[5] = round(b[4] + dx, 2), round(b[5] + dy, 2)
                elif moves:
                    d['o'] = [round(l['o'][0] - b[4], 2), round(l['o'][1] - b[5], 2)]
                    d['at'] = {s: css(t) for s, t in l['at'].items()}
                if l.get('show'): d['show'] = l['show']
                if l.get('lit'): d['lit'] = l['lit']
                if l.get('under'): d['under'] = 1
                e['move'].append(d)
            h = hits(a.controls[id], [(l, q[1]) for l, q in layers])
            if h: e['hit'] = h
            parts[id] = e
        views[src] = {'src': name, 'w': sheet.shape[1], 'h': sheet.shape[0], 'parts': parts}
    js = '/* Written by tools/build-parts.py. Do not edit. */\nexport const parts = {\n'
    key = {v['src']: v['id'] for v in a.ac['views']}
    key |= {v['altSrc']: v['id'] + ':alt' for v in a.ac['views'] if v.get('altSrc')}
    for src, v in views.items():
        js += " '%s': {\n  src:'%s', w:%d, h:%d,\n  parts:{\n" % (key[src], v['src'], v['w'], v['h'])
        js += ''.join('   %s: %s,\n' % (k, json.dumps(e, separators=(',', ':'))) for k, e in v['parts'].items()) + '  } },\n'
    js += '};\n'
    dst = ROOT / f'src/aircraft/{ac}/parts.js'
    old = set((ROOT / f'assets/{ac}').glob('parts-*.webp'))
    want = {ROOT / n for n in files}
    if check:
        return dst.exists() and dst.read_text() == js and old == want
    for f in old - want: f.unlink()
    for n, b in files.items():
        (ROOT / n).write_bytes(b); print('  %-46s %4d KB' % (n, len(b) // 1024))
    dst.write_text(js)
    print('  %-46s %4d KB, %d controls' % (dst.relative_to(ROOT), len(js) // 1024, sum(len(v['parts']) for v in views.values())))
    return True


# ------------------------------------------------------------------ preview
def sheet(a, ids, out, zoom, pad):
    """Every position of the named controls, as the page will show them."""
    rows = []
    for src, all_ids in a.by_photo().items():
        want = [i for i in all_ids if i in ids]
        if not want: continue
        art = {i: (b, l) for i, b, l in a.art(src, all_ids)}
        orig = a.photo(src)
        for id in want:
            c = a.controls[id]; cells = []
            x0, y0 = max(0, c['x'] - pad), max(0, c['y'] - pad)
            x1, y1 = min(1920, c['x'] + c['w'] + pad), min(1080, c['y'] + c['h'] + pad)
            z = zoom or max(1, min(6, 230 / max(x1 - x0, y1 - y0)))
            for s in [None] + (c.get('states') or ['dark', 'LIT']):
                im = orig[y0:y1, x0:x1].copy()
                im = cv2.resize(im, None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC)
                if s is not None and s != a.specs[id].get('home'):
                    base, layers = art[id]
                    todo = ([(None, base)] if base else []) + sorted(layers, key=lambda q: not q[0].get('under'))
                    for l, (px, bx, by) in todo:
                        if l and l.get('show') and s not in l['show']: continue
                        if l and l.get('lit') and s in ('dark', (c.get('states') or [0])[0]): continue
                        M = np.eye(3)
                        if l and l.get('at'):
                            ox, oy = l['o']; M = translate(ox, oy) @ matrix(l['at'].get(s, [])) @ translate(-ox, -oy)
                        if l and l.get('press') and c['states'].index(s) > 0:
                            cx, cy = bx + px.shape[1] / 2, by + px.shape[0] / 2
                            M = translate(cx, cy + .6) @ scale(.93, .93) @ translate(-cx, -cy)
                        M = translate(-.5, -.5) @ scale(z, z) @ translate(-x0, -y0) @ M @ translate(bx + .5, by + .5)
                        p = px.astype(np.float32); al = p[..., 3:] / 255; pm = np.dstack([p[..., :3] * al, al])
                        pm = cv2.copyMakeBorder(pm, 1, 1, 1, 1, cv2.BORDER_CONSTANT)
                        w = cv2.warpAffine(pm, (M @ translate(-1, -1))[:2], (im.shape[1], im.shape[0]), flags=cv2.INTER_LINEAR)
                        im = im * (1 - w[..., 3:]) + w[..., :3]
                cells.append(('PHOTO' if s is None else s, np.clip(im, 0, 255).astype(np.uint8)))
            rows.append((id, cells))
    if not rows: sys.exit('nothing to show: no spec for ' + ','.join(ids))
    W = max(sum(im.shape[1] + 6 for _, im in r) for _, r in rows)
    H = sum(max(im.shape[0] for _, im in r) + 20 for _, r in rows)
    page = Image.new('RGB', (max(W, 300), H), (40, 40, 60)); d = ImageDraw.Draw(page); y = 0
    for id, r in rows:
        x = 0
        for n, im in r:
            d.text((x + 2, y + 3), f'{id}: {n}' if n == 'PHOTO' else n, fill=(255, 255, 0))
            page.paste(Image.fromarray(im), (x, y + 16)); x += im.shape[1] + 6
        y += max(im.shape[0] for _, im in r) + 20
    page.save(out); print(out, page.size)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true'); ap.add_argument('--ac'); ap.add_argument('--ids', default='')
    ap.add_argument('--sheet'); ap.add_argument('--zoom', type=float); ap.add_argument('--pad', type=int, default=22)
    ap.add_argument('--specs', help='read specs from here instead of tools/parts')
    o = ap.parse_args()
    if o.specs: SPECS = pathlib.Path(o.specs).resolve()
    jets = [Aircraft(a) for id, a in site().items() if (not o.ac or id == o.ac) and (SPECS_HOME / id).is_dir()]      # the rest are rendered, see render-jet.py
    if o.sheet:
        sheet(jets[0], [i for i in o.ids.split(',') if i], o.sheet, o.zoom, o.pad)
    else:
        with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as pool:       # one photo each
            stale = [a.ac['id'] for a in jets if not build(a, o.check, pool)]
        if stale: sys.exit('  FAIL  out of date: ' + ', '.join(stale) + '  (python3 tools/build-parts.py)')
        if o.check: print('  PASS  the switch cut-outs match their specs')
