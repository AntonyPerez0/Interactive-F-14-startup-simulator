#!/usr/bin/env python3
"""Draw the cockpit of a jet we have no photos of, from its sheet in tools/jets/.

    python3 tools/draw-jet.py f16c                 the pictures, the moving switches, parts.js
    python3 tools/draw-jet.py f16c --look out.png  one picture, to look at: --view front
                                 [--state on]      with every switch in its last position
    python3 tools/draw-jet.py --check              fail if anything is out of date

These are our own drawings. Nothing in them comes from a DCS picture: a sheet says what
is on each panel and roughly where, and this paints it. The output has the same shape as
that of build-parts.py, so the page cannot tell the difference: a picture with every switch
where it starts, the bare panel behind each one, and the lever, knob or button to lay over it.

A sheet is described in tools/jets/README.md. Needs numpy, Pillow and opencv-python-headless.
"""
import argparse, hashlib, io, json, math, os, pathlib, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
try:
    import cv2, numpy as np
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit('needs: pip install numpy pillow opencv-python-headless')

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONT = str(ROOT / 'tools/jets/fonts/barlow-condensed-600.ttf')
W, H, SS = 1920, 1080, 4
cv2.setNumThreads(1)


# ------------------------------------------------------------------ colour and ink
def rgb(c):
    if isinstance(c, str):
        c = c.lstrip('#'); return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
    return np.array(c, np.float32)
def mix(a, b, k): return rgb(a) * (1 - k) + rgb(b) * k
def lift(c, k): return np.clip(rgb(c) * k, 0, 255)

_fonts = {}
def font(px):
    k = round(px * SS)
    if k not in _fonts: _fonts[k] = ImageFont.truetype(FONT, k)
    return _fonts[k]
def text_size(s, px):
    f = font(px); return max(f.getlength(l) for l in s.split('\n')) / SS, px * 1.02 * len(s.split('\n'))


class Tile:
    """A small canvas, painted at four times life size, that sits at x, y on the picture."""
    def __init__(self, x, y, w, h):
        self.x, self.y = math.floor(x), math.floor(y)
        self.w, self.h = math.ceil(x + w) - self.x, math.ceil(y + h) - self.y
        self.c = np.zeros((self.h * SS, self.w * SS, 3), np.float32); self.a = np.zeros(self.c.shape[:2], np.float32)

    # masks, 0..1, in picture coordinates
    def _p(self, pts): return np.round((np.asarray(pts, float) - [self.x, self.y]) * SS * 16).astype(np.int32)
    def poly(self, pts):
        m = np.zeros(self.a.shape, np.uint8); cv2.fillPoly(m, [self._p(pts)], 255, cv2.LINE_AA, 4); return m.astype(np.float32) / 255
    def disc(self, x, y, r, ry=None):
        t = np.linspace(0, 2 * math.pi, 96, endpoint=False); return self.poly(np.stack([x + r * np.cos(t), y + (ry or r) * np.sin(t)], 1))
    def box(self, x, y, w, h, r=0):
        r = min(r, w / 2, h / 2); pts = []
        for cx, cy, a in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
            for t in np.linspace(a, a + 90, 9 if r else 1): pts.append((cx + r * math.cos(math.radians(t)), cy + r * math.sin(math.radians(t))))
        return self.poly(pts)
    def bar(self, x0, y0, x1, y1, w0, w1=None):
        w1 = w0 if w1 is None else w1; a = math.atan2(y1 - y0, x1 - x0)
        t0, t1 = np.linspace(a + math.pi / 2, a + 3 * math.pi / 2, 14), np.linspace(a - math.pi / 2, a + math.pi / 2, 14)
        return self.poly(np.concatenate([np.stack([x0 + w0 / 2 * np.cos(t0), y0 + w0 / 2 * np.sin(t0)], 1), np.stack([x1 + w1 / 2 * np.cos(t1), y1 + w1 / 2 * np.sin(t1)], 1)]))
    def words(self, s, x, y, px, rot=0, align='c'):
        s = str(s); lines = s.split('\n'); f = font(px); tw, _ = text_size(s, px); pad = 8
        im = Image.new('L', (int(tw * SS) + pad * 2, int(px * SS * 1.05 * len(lines)) + pad * 2)); d = ImageDraw.Draw(im)
        for i, l in enumerate(lines): d.text((im.width / 2, pad + px * SS * (i + .52) * 1.02), l, 255, font=f, anchor='mm')
        if rot: im = im.rotate(-rot, expand=True, resample=Image.BICUBIC)
        m = np.zeros(self.a.shape, np.float32); a = np.asarray(im, np.float32) / 255
        dx = {'c': -im.width / 2, 'l': -pad, 'r': -im.width + pad}[align]
        X, Y = round((x - self.x) * SS + dx), round((y - self.y) * SS - im.height / 2)
        x0, y0, x1, y1 = max(0, X), max(0, Y), min(m.shape[1], X + im.width), min(m.shape[0], Y + im.height)
        if x1 > x0 and y1 > y0: m[y0:y1, x0:x1] = a[y0 - Y:y1 - Y, x0 - X:x1 - X]
        return m
    def blur(self, m, r): return cv2.GaussianBlur(m, (0, 0), r * SS)

    # paint
    def ink(self, m, col, k=1.0):
        m = np.clip(m * k, 0, 1); col = col if isinstance(col, np.ndarray) and col.ndim == 3 else rgb(col)[None, None]
        A = m + self.a * (1 - m); B = np.maximum(A, 1e-6)[..., None]
        self.c = (col * m[..., None] + self.c * (self.a * (1 - m))[..., None]) / B; self.a = A
    def ramp(self, a, b, x0, y0, x1, y1):
        """from colour a at x0,y0 to b at x1,y1"""
        yy, xx = np.mgrid[0:self.a.shape[0], 0:self.a.shape[1]].astype(np.float32); xx, yy = xx / SS + self.x, yy / SS + self.y
        t = np.clip(((xx - x0) * (x1 - x0) + (yy - y0) * (y1 - y0)) / max(1e-6, (x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)[..., None]
        return rgb(a) * (1 - t) + rgb(b) * t
    def ball(self, a, b, x, y, r):
        """from a at x,y out to b at r"""
        yy, xx = np.mgrid[0:self.a.shape[0], 0:self.a.shape[1]].astype(np.float32)
        t = np.clip(np.hypot(xx / SS + self.x - x, yy / SS + self.y - y) / r, 0, 1)[..., None]
        return rgb(a) * (1 - t) + rgb(b) * t
    def shadow(self, m, dx, dy, r, k=.55):
        M = np.float32([[1, 0, dx * SS], [0, 1, dy * SS]]); self.ink(self.blur(cv2.warpAffine(m, M, m.shape[::-1]), r), '#000000', k)

    def done(self):
        """down to life size, as uint8 rgba"""
        pre = cv2.resize(self.c * self.a[..., None], (self.w, self.h), interpolation=cv2.INTER_AREA); a = cv2.resize(self.a, (self.w, self.h), interpolation=cv2.INTER_AREA)
        return np.dstack([np.clip(pre / np.maximum(a, 1e-4)[..., None], 0, 255), a * 255]).round().astype(np.uint8)


def lay(pic, rgba, x, y):
    h, w = rgba.shape[:2]; x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return
    p = rgba[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32); a = p[..., 3:] / 255
    pic[y0:y1, x0:x1] = pic[y0:y1, x0:x1] * (1 - a) + p[..., :3] * a
def put(pic, t): lay(pic, t.done(), t.x, t.y)


# ------------------------------------------------------------------ the bare cockpit
def grain(seed, amount=2.2):
    r = np.random.default_rng(seed); n = r.normal(0, 1, (H, W)).astype(np.float32)
    big = cv2.resize(r.normal(0, 1, (H // 40, W // 40)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    streak = cv2.GaussianBlur(r.normal(0, 1, (H, W)).astype(np.float32), (0, 0), sigmaX=14, sigmaY=.6) * 5
    return (n * amount + big * amount * 1.1 + streak * amount * .35)[..., None]

def screw(t, x, y, r, tone, turn):
    t.ink(t.disc(x, y + .8, r + 1.2), '#000000', .5)
    t.ink(t.disc(x, y, r), t.ramp(lift(tone, 1.9) + 26, lift(tone, .8), x - r, y - r, x + r, y + r))
    dx, dy = math.cos(turn) * r * .75, math.sin(turn) * r * .75
    t.ink(t.bar(x - dx, y - dy, x + dx, y + dy, r * .34), '#0b0c0d', .85); t.ink(t.bar(x - dy, y + dx, x + dy, y - dx, r * .34), '#0b0c0d', .85)

def panel(pic, p, look, n):
    x, y, w, h = p['x'], p['y'], p['w'], p['h']; tone = p.get('tone', look['panel']); r = p.get('r', 7)
    t = Tile(x - 14, y - 14, w + 28, h + 30); m = t.box(x, y, w, h, r)
    t.shadow(m, 2, 5, 5, .6)
    t.ink(m, lift(tone, .45)); t.ink(t.box(x + 1, y + 1, w - 2, h - 2.4, r - 1), lift(tone, 1.75) + 8)
    t.ink(t.box(x + 2, y + 2.2, w - 4, h - 4.4, max(1, r - 2)), t.ramp(lift(tone, 1.16), lift(tone, .88), x, y, x + w * .25, y + h))
    if w > 70 and h > 50 and p.get('screws', True):
        k = 13
        for i, (sx, sy) in enumerate(((x + k, y + k), (x + w - k, y + k), (x + k, y + h - k), (x + w - k, y + h - k))): screw(t, sx, sy, 5, tone, (n * 1.7 + i * 2.3) % 3.1)
    if p.get('title'):
        px = p.get('titleSize', 20); tw, _ = text_size(p['title'], px); ty = y + 18 if p.get('titleAt', 'top') == 'top' else y + h - 18
        t.ink(t.words(p['title'], x + w / 2, ty, px), look['ink'], .95)
        if w > tw + 90:
            for a, b in ((x + 34, x + w / 2 - tw / 2 - 10), (x + w / 2 + tw / 2 + 10, x + w - 34)): t.ink(t.bar(a, ty, b, ty, 1.3), look['ink'], .5)
    put(pic, t)

def room(v, look):
    """what the panels are fixed to"""
    pic = np.zeros((H, W, 3), np.float32); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); wall = rgb(v.get('wall', look['wall']))
    shade = 1.12 - .5 * np.hypot((xx - W * .45) / W, (yy - H * .35) / H * .9)
    pic[:] = wall * shade[..., None]
    if v.get('window'):                                  # the front: sky over a dark glareshield
        top = v['window']; sky = np.clip(yy / max(1, top), 0, 1)[..., None]
        glare = (rgb('#7fa6c4') * (1 - sky) + rgb('#d5dfe2') * sky)
        edge = top + 34 * ((xx - W / 2) / (W / 2)) ** 2 * 2.2
        out = np.clip((edge - yy) / 2, 0, 1)[..., None]; pic = pic * (1 - out) + glare * out
        band = np.clip((yy - edge) / 2, 0, 1) * np.clip((edge + 54 - yy) / 10, 0, 1); pic = pic * (1 - band[..., None]) + (rgb('#17191a') * (1.25 - .5 * np.clip((yy - edge) / 54, 0, 1))[..., None]) * band[..., None]
        for s in (-1, 1):                                # the windscreen frame
            t = Tile(W / 2 + s * 700 - 170, 0, 340, top + 90); x0, x1 = W / 2 + s * 560, W / 2 + s * 800
            q = [(x0 - 17, -4), (x0 + 17, -4), (x1 + 22, top + 86), (x1 - 22, top + 86)]
            t.ink(t.poly(q), t.ramp(lift(wall, 1.2), lift(wall, .5), x0 - 20, 0, x0 + 40, 0)); put(pic, t)
    else:
        for x in range(60, W, 172):                      # a riveted wall behind the consoles
            for y in (26, H - 26):
                t = Tile(x - 8, y - 8, 16, 16); t.ink(t.disc(x, y + 1, 5.5), '#000000', .35); t.ink(t.disc(x, y, 4.6), t.ball(lift(wall, 1.5), lift(wall, .8), x - 1.5, y - 1.5, 6)); put(pic, t)
    return pic


# ------------------------------------------------------------------ switches. each gives (still, [layer])
# still: painted on the panel. A layer: { tile, o, at:{state:css}, show, press, lit }
STEEL, SKIRT = ('#f4f6f7', '#6c7378'), ('#4a4f53', '#1b1d1f')
def spot(i, n): return (i - (n - 1) / 2) / ((n - 1) / 2)      # -1 for the first state, 1 for the last

def toggle(c, b, look, guard=False):
    x, y, k = c['x'], c['y'], c.get('size', 1) * 1.4; side = c.get('axis') == 'x'; n = len(c['states']); reach = 27 * k
    if guard: y += 6 * k
    s = Tile(x - 30 * k, y - 30 * k, 60 * k, 60 * k)
    if guard:
        s = Tile(x - 34 * k, y - 60 * k, 68 * k, 112 * k); s.ink(s.box(x - 25 * k, y - 34 * k, 50 * k, 80 * k, 5), '#000000', .35); s.ink(s.box(x - 24 * k, y - 35 * k, 48 * k, 78 * k, 5), s.ramp('#3a1512', '#200b0a', x, y - 35 * k, x, y + 43 * k))
    s.ink(s.disc(x, y + 2 * k, 15.5 * k), '#000000', .5)
    hexa = [(x + 14 * k * math.cos(math.radians(a)), y + 14 * k * math.sin(math.radians(a))) for a in range(0, 360, 60)]
    s.ink(s.poly(hexa), s.ramp('#c9ced1', '#5a6064', x - 10 * k, y - 12 * k, x + 8 * k, y + 12 * k)); s.ink(s.disc(x, y, 10.5 * k), s.ramp('#8b9195', '#3a3f42', x - 8 * k, y - 8 * k, x + 8 * k, y + 8 * k)); s.ink(s.disc(x, y, 7.2 * k), '#0a0b0b')
    dx, dy = (1, 0) if side else (0, -1)                 # the way the last state lies
    r = 9.6 * k; at_shaft, at_cap = {}, {}
    for i, st in enumerate(c['states']):
        p = spot(i, n); q = p * reach
        # seen from in front and a little above, a lever standing straight up shows a stub
        sx, sy = (p if abs(p) > .1 else .1, 1) if side else (1, p if abs(p) > .1 else .1)
        at_shaft[st] = 'scale(%.3f,%.3f)' % (sx, sy); at_cap[st] = 'translate(%.2fpx,%.2fpx)' % ((q - reach) * dx, (q - reach) * dy if not side else 0)
    ex, ey = x + dx * reach, y + dy * reach
    a = Tile(min(x, ex) - 9 * k, min(y, ey) - 9 * k, abs(ex - x) + 18 * k, abs(ey - y) + 18 * k)
    a.ink(a.bar(x, y, ex, ey, 10 * k, 13 * k), a.ramp('#e3e7e9', '#565c60', x - 6 * k, y - 6 * k, x + 6 * k, y + 6 * k) if not side else a.ramp('#e3e7e9', '#565c60', x, y - 6 * k, x, y + 6 * k))
    cap = Tile(ex - r - 7, ey - r - 6, 2 * r + 14, 2 * r + 16); m = cap.disc(ex, ey, r); cap.shadow(m, 1.5, 4, 2.2, .6)
    cap.ink(m, cap.ball(c.get('tip', '#fbfcfc'), mix(c.get('tip', '#9aa1a5'), '#3d4347', .45), ex - r * .35, ey - r * .4, r * 1.45)); cap.ink(cap.disc(ex - r * .35, ey - r * .42, r * .26), '#ffffff', .75)
    out = [dict(tile=a, o=(x, y), at=at_shaft), dict(tile=cap, o=(ex, ey), at=at_cap)]
    if guard:
        shut = c.get('guard', c['states'][0]); red = c.get('cover', '#c4271c')
        g = Tile(x - 34 * k, y - 60 * k, 68 * k, 116 * k); m = g.box(x - 21 * k, y - 36 * k, 42 * k, 80 * k, 7 * k); g.shadow(m, 2, 5, 3, .6)
        g.ink(m, g.ramp(lift(red, 1.35), lift(red, .62), x - 20 * k, y - 36 * k, x + 24 * k, y + 44 * k)); g.ink(g.box(x - 15 * k, y - 28 * k, 30 * k, 60 * k, 5 * k), g.ramp(lift(red, .75), lift(red, 1.2), x, y - 28 * k, x, y + 32 * k)); g.ink(g.bar(x - 11 * k, y + 37 * k, x + 11 * k, y + 37 * k, 5 * k), lift(red, 1.5))
        u = Tile(x - 34 * k, y - 62 * k, 68 * k, 50 * k); m = u.box(x - 21 * k, y - 57 * k, 42 * k, 25 * k, 6 * k); u.shadow(m, 1, 5, 3, .6)
        u.ink(m, u.ramp(lift(red, 1.5), lift(red, .7), x, y - 57 * k, x, y - 32 * k)); u.ink(u.box(x - 14 * k, y - 52 * k, 28 * k, 12 * k, 3 * k), lift(red, .55))
        out += [dict(tile=g, show=[shut]), dict(tile=u, show=[q for q in c['states'] if q != shut])]
    return s, out

def knob(c, b, look, wheel=False):
    x, y, r = c['x'], c['y'], c.get('r', 44 if wheel else 34); tone = c.get('tone', '#7b858c' if not wheel else '#2a2d2f')
    s = Tile(x - r - 12, y - r - 12, 2 * r + 24, 2 * r + 28); m = s.disc(x, y, r + 1.5); s.shadow(m, 2, 6, 4, .65); s.ink(m, s.ramp(lift(tone, .75), lift(tone, .28), x - r, y - r, x + r, y + r))
    t = Tile(x - r - 3, y - r - 3, 2 * r + 6, 2 * r + 6)
    if wheel:
        pts = [(x + (r - 1.5 + 2.4 * math.cos(9 * a)) * math.sin(a), y - (r - 1.5 + 2.4 * math.cos(9 * a)) * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 180, endpoint=False)]
        t.ink(t.poly(pts), t.ball(lift(tone, 1.9), lift(tone, .7), x, y, r)); t.ink(t.disc(x, y, r * .62), lift(tone, .5))
        for a in (0, 120, 240): t.ink(t.bar(x, y, x + r * .7 * math.sin(math.radians(a)), y - r * .7 * math.cos(math.radians(a)), r * .2), lift(tone, 1.5))
        t.ink(t.disc(x, y, r * .2), lift(tone, 2)); t.ink(t.disc(x, y - r * .82, r * .1), look['ink'])
    else:
        pts = [(x + (r * .97 + 1.1 * math.cos(24 * a)) * math.sin(a), y - (r * .97 + 1.1 * math.cos(24 * a)) * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 288, endpoint=False)]
        t.ink(t.poly(pts), t.ball(lift(tone, .95), lift(tone, .55), x, y, r))
        g = [(x - r * .40, y + r * .86), (x - r * .46, y), (x - r * .25, y - r * .93), (x + r * .25, y - r * .93), (x + r * .46, y), (x + r * .40, y + r * .86)]
        t.shadow(t.poly(g), 0, 1.5, 1.4, .5); t.ink(t.poly(g), t.ramp(lift(tone, 1.7), lift(tone, .95), x - r * .4, y, x + r * .46, y)); t.ink(t.bar(x, y - r * .12, x, y - r * .82, max(2.6, r * .11)), '#ffffff')
    return s, [dict(tile=t, o=(x, y), at={q: 'rotate(%sdeg)' % a for q, a in zip(c['states'], c['angles'])})]

def push(c, b, look):
    x, y, w, h = c['x'], c['y'], b['w'] - 6, b['h'] - 6; disc = bool(c.get('r')); tone = c.get('tone', '#2b2f32'); px = min(c.get('capSize', 17), 40)
    shape = (lambda t, g=0: t.disc(x, y, w / 2 + g)) if disc else (lambda t, g=0: t.box(x - w / 2 - g, y - h / 2 - g, w + 2 * g, h + 2 * g, 4 + g))
    s = Tile(x - w / 2 - 9, y - h / 2 - 9, w + 18, h + 20); s.ink(shape(s, 3.4), s.ramp('#050505', '#5b6165', x, y - h / 2, x, y + h / 2)); s.ink(shape(s, 1.6), '#070808')
    t = Tile(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6); t.ink(shape(t), lift(tone, .5)); t.ink(shape(t, -1.2), t.ramp(lift(tone, 1.75) + 10, lift(tone, .95), x - w * .2, y - h / 2, x + w * .1, y + h / 2))
    if disc: t.ink(shape(t, -w * .14), t.ramp(lift(tone, 1.0), lift(tone, 1.5) + 6, x, y - h * .35, x, y + h * .35))
    cap = c.get('cap')
    if cap: t.ink(t.words(cap.replace('|', '\n'), x, y, px), c.get('capInk', look['ink']))
    out = [dict(tile=t, press=1)]
    if c.get('watch'):
        col = {'amber': '#ffb62e', 'red': '#ff4a36', 'green': '#62e586', 'white': '#f7f8f3', 'blue': '#79c0ff'}[c.get('color', 'green')]
        l = Tile(x - w / 2 - 12, y - h / 2 - 12, w + 24, h + 24); l.ink(l.blur(shape(l), 4), col, .45)
        if cap: l.ink(shape(l, -1), mix(col, '#101010', .72)); l.ink(l.blur(l.words(cap.replace('|', '\n'), x, y, px), 1.6), col, 1); l.ink(l.words(cap.replace('|', '\n'), x, y, px), mix(col, '#ffffff', .35))
        else: l.ink(shape(l, -2), l.ball(mix(col, '#ffffff', .6), col, x, y, max(w, h) * .6))
        out.append(dict(tile=l, lit=1))
    return s, out

def lamp(c, b, look):
    x, y, w, h = c['x'], c['y'], b['w'], b['h']; col = {'amber': '#ffb62e', 'red': '#ff4a36', 'green': '#62e586', 'white': '#f7f8f3', 'blue': '#79c0ff'}[c.get('color', 'amber')]
    cap = c.get('cap', '').replace('|', '\n'); disc = c.get('round'); px = c.get('capSize', 17)
    f = (lambda t, g=0: t.disc(x, y, h / 2 - 3 + g)) if disc else (lambda t, g=0: t.box(x - w / 2 + 2 - g, y - h / 2 + 2 - g, w - 4 + 2 * g, h - 4 + 2 * g, 3))
    s = Tile(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8); s.ink(f(s, 2), s.ramp('#050505', '#54595c', x, y - h / 2, x, y + h / 2)); s.ink(f(s), mix(col, '#15181a', .86) if disc else '#121415')
    if cap and not disc: s.ink(s.words(cap, x, y, px), '#565d60')
    l = Tile(x - w / 2 - 12, y - h / 2 - 12, w + 24, h + 24); l.ink(l.blur(f(l), 5), col, .5)
    if cap and not disc: l.ink(f(l), mix(col, '#100c06', .84)); l.ink(l.blur(l.words(cap, x, y, px), 1.8), col); l.ink(l.words(cap, x, y, px), mix(col, '#ffffff', .3))
    else: l.ink(f(l), l.ball(mix(col, '#ffffff', .75), col, x - h * .1, y - h * .12, h * .55))
    return s, [dict(tile=l, lit=1)]

def lever(c, b, look):
    x, y = c['x'], c['y']; side = c.get('axis') == 'x'; L = c.get('len', 120); G = c.get('grip', 48); w = c.get('w', 72); n = len(c['states']); style = c.get('style', 'block'); tone = c.get('tone', '#2c3033')
    dx, dy = (1, 0) if side else (0, -1); ax, ay, bx, by = x - dx * L / 2, y - dy * L / 2, x + dx * L / 2, y + dy * L / 2
    s = Tile(b['x'] - 6, b['y'] - 6, b['w'] + 12, b['h'] + 12); s.ink(s.bar(ax, ay, bx, by, 17), s.ramp('#000000', '#4e5458', x - 9, y - 9, x + 9, y + 9)); s.ink(s.bar(ax, ay, bx, by, 13), '#060707')
    for i in range(n):
        p = spot(i, n) * L / 2; px, py = x + dx * p, y + dy * p; q = (0, 14) if side else (14, 0); s.ink(s.bar(px - q[0], py - q[1], px + q[0], py + q[1], 1.6), look['ink'], .8)
    gw, gh = (G, w - 12) if side else (w - 12, G); t = Tile(bx - gw / 2 - 9, by - gh / 2 - 8, gw + 18, gh + 22)
    if style == 'wheel':
        m = t.disc(bx, by, min(gw, gh) / 2); t.shadow(m, 2, 6, 4, .6); t.ink(m, t.ball('#f2f2ee', '#8d918f', bx - 5, by - 6, min(gw, gh) * .7)); t.ink(t.disc(bx, by, min(gw, gh) * .27), t.ball(c.get('hub', '#d23a2c'), '#6e1711', bx - 3, by - 3, min(gw, gh) * .34))
    elif style == 'ball':
        m = t.disc(bx, by, min(gw, gh) / 2); t.shadow(m, 2, 6, 4, .6); t.ink(m, t.ball(lift(tone, 3) + 50, lift(tone, .7), bx - gw * .12, by - gh * .16, min(gw, gh) * .62))
    else:
        m = t.box(bx - gw / 2, by - gh / 2, gw, gh, 8); t.shadow(m, 2, 6, 4, .6)
        t.ink(m, t.ramp(lift(tone, 2) + 24, lift(tone, .7), bx - gw / 2, by - gh / 2, bx + gw * .3, by + gh / 2)); t.ink(t.box(bx - gw / 2 + 2, by - gh / 2 + 2, gw - 4, gh - 5, 7), t.ramp(lift(tone, 1.5) + 8, lift(tone, .95), bx, by - gh / 2, bx, by + gh / 2))
        if style == 'stripe':
            for i in range(-6, 8): q = t.poly([(bx + i * 14 - gh / 2, by + gh / 2), (bx + i * 14 + 7 - gh / 2, by + gh / 2), (bx + i * 14 + 7 + gh / 2, by - gh / 2), (bx + i * 14 + gh / 2, by - gh / 2)]) * t.box(bx - gw / 2 + 3, by - gh / 2 + 3, gw - 6, gh - 7, 6); t.ink(q, '#f3c623', .95)
        else:
            for i in (-1, 0, 1):
                q = (i * 7, 0) if side else (0, i * 7); e = (0, gh * .3) if side else (gw * .32, 0); t.ink(t.bar(bx + q[0] - e[0], by + q[1] - e[1], bx + q[0] + e[0], by + q[1] + e[1], 2.2), '#000000', .45)
    if c.get('cap'): t.ink(t.words(c['cap'].replace('|', '\n'), bx, by, c.get('capSize', 16)), look['ink'])
    return s, [dict(tile=t, o=(bx, by), at={q: 'translate(%.2fpx,%.2fpx)' % (dx * (spot(i, n) - 1) * L / 2, dy * (spot(i, n) - 1) * L / 2) for i, q in enumerate(c['states'])})]

def pull(c, b, look):
    x, y, w, h = c['x'], c['y'], b['w'] - 14, b['h'] - 14; tone = c.get('tone', '#d8a91c'); n = len(c['states'])
    s = Tile(b['x'] - 4, b['y'] - 4, b['w'] + 8, b['h'] + 8); s.ink(s.box(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 8), '#000000', .5); s.ink(s.box(x - w * .16, y - h * .22, w * .32, h * .44, 5), '#060707')
    t = Tile(x - w / 2 - 9, y - h / 2 - 9, w + 18, h + 24); m = t.box(x - w / 2, y - h / 2, w, h, h * .34); t.shadow(m, 2, 6, 4, .65); t.ink(m, t.ramp(lift(tone, 1.4), lift(tone, .55), x, y - h / 2, x, y + h / 2)); inner = t.box(x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 7, h * .28)
    t.ink(inner, t.ramp(lift(tone, 1.15), lift(tone, .85), x, y - h / 2, x, y + h / 2))
    if c.get('stripes', not c.get('cap')):
        for i in range(-8, 10): t.ink(t.poly([(x + i * 18 - h / 2, y + h / 2), (x + i * 18 + 9 - h / 2, y + h / 2), (x + i * 18 + 9 + h / 2, y - h / 2), (x + i * 18 + h / 2, y - h / 2)]) * inner, '#141414', .92)
    if c.get('cap'): t.ink(t.words(c['cap'].replace('|', '\n'), x, y, c.get('capSize', 19)), c.get('capInk', '#161616'))
    return s, [dict(tile=t, o=(x, y), at={q: 'translate(0px,%.1fpx) scale(%.3f)' % (i / (n - 1) * 7, 1 + i / (n - 1) * .13) for i, q in enumerate(c['states'])})]

KINDS = dict(toggle=toggle, guard=lambda c, b, l: toggle(c, b, l, True), knob=knob, wheel=lambda c, b, l: knob(c, b, l, True), push=push, lamp=lamp, lever=lever, pull=pull)


# ------------------------------------------------------------------ the lettering
def lettering(c, look):
    """[(text, x, y, size, align)] printed round a control"""
    b, x, y = c['box'], c['x'], c['y']; kind = b['look']; out = []; side = c.get('axis') == 'x'; px = c.get('markSize', 16)
    marks = c.get('marks'); lab = c.get('lab') or {}; show = marks is not False and c['kind'] != 'push' and c['kind'] != 'lamp' and kind != 'pull'
    word = lambda s: str((marks or {}).get(s, lab.get(s, s.upper()))).split(' \u00b7 ')[0] if isinstance(marks, dict) or marks is None else ''
    top = b['y'] - {'toggle': 9 * c.get('size', 1), 'guard': 10 * c.get('size', 1), 'lever': 16, 'pull': 12}.get(kind, 0)      # it stands up, and leans over what is above it
    if show:
        n = len(c['states'])
        for i, s in enumerate(c['states']):
            w = word(s)
            if not w: continue
            if kind in ('knob', 'wheel'):
                a = math.radians(c['angles'][i]); r = (b['w'] - 8) / 2 + 9; sx, sy = math.sin(a), -math.cos(a); X, Y = x + sx * r, y + sy * r
                out.append((w, X, Y + (sy * 4 if abs(sx) < .5 else 0), px, 'l' if sx > .35 else 'r' if sx < -.35 else 'c')); top = min(top, Y - px)
            else:
                L = c.get('len', 120) / 2 if kind == 'lever' else 27 * c.get('size', 1) * 1.4; p = spot(i, n)
                if side: out.append((w, x + p * L, top - 8, px, 'c'))
                else: out.append((w, b['x'] + b['w'] + 1, y - p * L + (6 * 1.4 * c.get('size', 1) if kind == 'guard' else 0), px, 'l'))
    if show and side: top -= 18
    plate = c.get('plate')
    if plate:
        size = c.get('plateSize', 18); lines = plate.replace('|', '\n'); th = size * 1.02 * len(lines.split('\n')); below = c.get('plateAt') == 'below'
        out.append((lines, x, (b['y'] + b['h'] + th / 2 + 4) if below else top - th / 2 - 3, size, 'c'))
    return out
def extent(l):
    s, x, y, px, al = l; w, h = text_size(s, px); return (x - (w / 2 if al == 'c' else 0 if al == 'l' else w), y - h * .42, w, h * .84)


def words_of(J, v, look):
    """everything printed on a picture"""
    out = [(l['s'].replace('|', '\n'), l['x'], l['y'], l.get('size', 15), 'c') for l in v.get('words', [])]
    for p in v.get('panels', []):
        if p.get('title'): out.append((p['title'], p['x'] + p['w'] / 2, p['y'] + 18 if p.get('titleAt', 'top') == 'top' else p['y'] + p['h'] - 18, p.get('titleSize', 20), 'c'))
    for g in J.get('gauges', []):
        if g['view'] != v['id'] or not g.get('plate'): continue
        round_ = 'r' in g and 'w' not in g
        out.append((g['plate'].replace('|', '\n'), g['x'] if round_ else g['x'] + g['w'] / 2, g['y'] + g['r'] + 17 if round_ else g['y'] + g['h'] + 17, g.get('plateSize', 18), 'c'))
    for c in J['controls']:
        if not c.get('tray') and c['view'] == v['id']: out += lettering(c, look)
    return out
def rules_of(v, mine):
    """and the lines: beside each title, at each stop of a lever. (x0, y0, x1, y1, strength)"""
    out = []
    for p in v.get('panels', []):
        if not p.get('title'): continue
        tw, _ = text_size(p['title'], p.get('titleSize', 20)); ty = p['y'] + 18 if p.get('titleAt', 'top') == 'top' else p['y'] + p['h'] - 18; m = p['x'] + p['w'] / 2
        if p['w'] > tw + 90: out += [(p['x'] + 34, ty, m - tw / 2 - 10, ty, .55), (m + tw / 2 + 10, ty, p['x'] + p['w'] - 34, ty, .55)]
    for c in mine:
        if c['box']['look'] == 'lever':
            n = len(c['states']); L = c.get('len', 120)
            for i in range(n):
                q = spot(i, n) * L / 2
                out.append((c['x'] + q, c['y'] - 21, c['x'] + q, c['y'] - 14, .8) if c.get('axis') == 'x' else (c['x'] + 14, c['y'] - q, c['x'] + 23, c['y'] - q, .8))
        if c['box']['look'] == 'knob' and c.get('marks') is not False:
            r = (c['box']['w'] - 8) / 2
            for a in c['angles']: k = math.radians(a); out.append((c['x'] + math.sin(k) * (r + 2), c['y'] - math.cos(k) * (r + 2), c['x'] + math.sin(k) * (r + 7), c['y'] - math.cos(k) * (r + 7), .8))
    return out


# ------------------------------------------------------------------ one picture
def compose(J, v):
    look = {'panel': '#2a2d2f', 'wall': '#454c50', 'ink': '#e4e6dd', **J.get('look', {})}
    mine = [c for c in J['controls'] if not c.get('tray') and c['view'] == v['id']]; dials = [g for g in J.get('gauges', []) if g['view'] == v['id']]
    pic = room(v, look)
    for i, p in enumerate(v.get('panels', [])): panel(pic, p, look, i)
    pic += grain(int(hashlib.sha256((J['id'] + v['id']).encode()).hexdigest()[:6], 16))
    faults, words = [], []
    for g in dials:                                      # what each instrument sits in
        if g['type'] == 'hud':
            t = Tile(g['x'] - 16, g['y'] - 16, g['w'] + 32, g['h'] + 32); m = t.box(g['x'] - 6, g['y'] - 6, g['w'] + 12, g['h'] + 12, 16); t.ink(m, '#20262a', .85); t.ink(t.box(g['x'], g['y'], g['w'], g['h'], 12), t.ramp('#5f7f78', '#3b5250', g['x'], g['y'], g['x'] + g['w'], g['y'] + g['h'])); put(pic, t); continue
        if 'r' in g and 'w' not in g:
            x, y, r = g['x'], g['y'], g['r']; t = Tile(x - r - 14, y - r - 14, 2 * r + 28, 2 * r + 32); m = t.disc(x, y, r + 7); t.shadow(m, 1, 4, 4, .6); t.ink(m, t.ramp('#5a6064', '#0c0d0e', x - r, y - r, x + r, y + r)); t.ink(t.disc(x, y, r + 3.5), t.ramp('#0a0a0b', '#474c50', x - r, y - r, x + r, y + r)); t.ink(t.disc(x, y, r + .5), '#0b0d0e')
            put(pic, t); below, wide = y + r + 17, x
        else:
            x, y, w, h = g['x'], g['y'], g['w'], g['h']; e = 7 if g['type'] in ('digits', 'captions') else 14; t = Tile(x - e - 8, y - e - 8, w + 2 * e + 16, h + 2 * e + 20); m = t.box(x - e, y - e, w + 2 * e, h + 2 * e, 7); t.shadow(m, 1, 4, 4, .55); t.ink(m, t.ramp('#565c60', '#141617', x, y - e, x + w * .2, y + h + e)); t.ink(t.box(x - e + 2, y - e + 2, w + 2 * e - 4, h + 2 * e - 4, 6), t.ramp('#2d3134', '#1c1f21', x, y, x, y + h)); t.ink(t.box(x - 1.5, y - 1.5, w + 3, h + 3, 2), '#050606')
            put(pic, t); below, wide = y + h + e + 10, x + w / 2
        if g.get('plate'): words.append((g['id'], (g['plate'].replace('|', '\n'), wide, below, g.get('plateSize', 18), 'c')))
    for l in v.get('words', []): words.append(('words', (l['s'].replace('|', '\n'), l['x'], l['y'], l.get('size', 15), 'c')))
    parts = {}
    for c in mine:
        still, layers = KINDS[c['box']['look']](c, c['box'], look); put(pic, still)
        parts[c['id']] = layers; words += [(c['id'], l) for l in lettering(c, look)]
    for _, l in words:
        x, y, w, h = extent(l); t = Tile(x - 4, y - 5, w + 8, h + 12); m = t.words(l[0], l[1], l[2], l[3], align=l[4]); t.ink(cv2.warpAffine(m, np.float32([[1, 0, SS], [0, 1, SS]]), m.shape[::-1]), '#000000', .5); t.ink(m, look['ink'], .96); put(pic, t)
    # does anything lie on anything else?
    solid = [(c['id'], (c['box']['x'], c['box']['y'], c['box']['w'], c['box']['h'])) for c in mine] + [(g['id'], (g['x'] - g['r'], g['y'] - g['r'], 2 * g['r'], 2 * g['r']) if 'r' in g and 'w' not in g else (g['x'], g['y'], g['w'], g['h'])) for g in dials]
    txt = [(i + ' "%s"' % l[0].replace('\n', ' '), extent(l), i) for i, l in words]
    def over(a, b, slack): return min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]) > slack and min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1]) > slack
    for i, (n, a) in enumerate(solid):
        for m, b in solid[i + 1:]:
            if over(a, b, 1): faults.append(f'{n} lies on {m}')
        for m, b, own in txt:
            if own != n and over(a, b, 2): faults.append(f'the words {m} run into {n}')
    for i, (n, a, _) in enumerate(txt):
        if a[0] < 4 or a[1] < 2 or a[0] + a[2] > W - 4 or a[1] + a[3] > H - 2: faults.append(f'the words {n} go off the picture')
        for m, b, _ in txt[i + 1:]:
            if over(a, b, 1.5): faults.append(f'the words {n} and {m} run together')
    return np.clip(pic, 0, 255), mine, parts, faults


def affine(l, s):
    """the css of a layer in state s, as a matrix"""
    import re
    M = np.eye(3)
    for f, a in re.findall(r'(\w+)\(([^)]*)\)', (l.get('at') or {}).get(s, '')):
        v = [float(re.sub(r'[a-z]+$', '', q.strip())) for q in a.split(',')]
        if f == 'translate': T = np.array([[1, 0, v[0]], [0, 1, v[1]], [0, 0, 1]])
        elif f == 'scale': T = np.diag([v[0], v[-1], 1.])
        else: k = math.radians(v[0]); T = np.array([[math.cos(k), -math.sin(k), 0], [math.sin(k), math.cos(k), 0], [0, 0, 1]])
        M = M @ T
    return M
def seen(l, s, lit): return not (l.get('show') and s not in l['show']) and not (l.get('lit') and not lit)
def dress(pic, mine, parts, state):
    """lay the switches over the bare panel"""
    out = pic.copy(); reach = {}
    for c in mine:
        s = state(c); box = [W, H, 0, 0]
        for l in parts[c['id']]:
            if not seen(l, s, state is not START): continue
            t = l['tile']; px = t.done()
            if l.get('at'):
                ox, oy = l['o'][0] - t.x, l['o'][1] - t.y; M = np.array([[1, 0, ox], [0, 1, oy], [0, 0, 1.]]) @ affine(l, s) @ np.array([[1, 0, -ox], [0, 1, -oy], [0, 0, 1.]])
                q = (M @ np.array([[0, t.w, t.w, 0], [0, 0, t.h, t.h], [1, 1, 1, 1.]]))[:2]; x0, y0 = np.floor(q.min(1)).astype(int) - 1; x1, y1 = np.ceil(q.max(1)).astype(int) + 1
                pm = px.astype(np.float32); pm[..., :3] *= pm[..., 3:] / 255
                S = np.array([[1, 0, -x0 - .5], [0, 1, -y0 - .5], [0, 0, 1.]]) @ M @ np.array([[1, 0, .5], [0, 1, .5], [0, 0, 1.]])
                pm = cv2.warpAffine(pm, S[:2], (int(x1 - x0), int(y1 - y0)), flags=cv2.INTER_LINEAR); al = pm[..., 3:]; px = np.dstack([np.clip(pm[..., :3] / np.maximum(al / 255, 1e-3), 0, 255), al]); X, Y = t.x + x0, t.y + y0
            else: X, Y = t.x, t.y
            lay(out, px.astype(np.uint8), X, Y); box = [min(box[0], X), min(box[1], Y), max(box[2], X + px.shape[1]), max(box[3], Y + px.shape[0])]
        reach[c['id']] = [max(0, box[0]), max(0, box[1]), min(W, box[2]), min(H, box[3])]
    return np.clip(out, 0, 255), reach
START = lambda c: c.get('init', (c.get('states') or [''])[0])
LAST = lambda c: (c.get('states') or [''])[-1]


# ------------------------------------------------------------------ files
def bits():
    import importlib.util as u
    s = u.spec_from_file_location('bp', ROOT / 'tools/build-parts.py'); m = u.module_from_spec(s); s.loader.exec_module(m); return m
def sheet_of(id): return json.loads(subprocess.check_output(['node', str(ROOT / 'tools/build-jet.mjs'), '--boxes', id]))
def one(q):
    J, v = q; bare, mine, parts, faults = compose(J, v); full, reach = dress(bare, mine, parts, START); pieces, slot, rows = [], {}, {}
    def add(p):
        k = p.tobytes()
        if k not in slot: slot[k] = len(pieces); pieces.append(p)
        return slot[k]
    for c in mine:
        e = {}; id = c['id']
        if c['kind'] != 'lamp':
            x0, y0, x1, y1 = reach[id]; b = np.dstack([bare[y0:y1, x0:x1], np.full((y1 - y0, x1 - x0), 255)]).round().astype(np.uint8); e['base'] = (add(b), x0, y0); e['home'] = START(c)
        e['move'] = [(add(l['tile'].done()), l) for l in parts[id]]; rows[id] = e
    pic = full.round().astype(np.uint8); return v['id'], pic, faults, pieces, rows

def build(id, check, pool):
    J = sheet_of(id); rev = {v['id']: v.get('rev', 1) for v in J['views']}; key = hashlib.sha256((json.dumps(J, sort_keys=True) + pathlib.Path(__file__).read_text()).encode()).hexdigest()[:12]
    dst = ROOT / f'src/aircraft/{id}/parts.js'; first = f'/* Written by tools/draw-jet.py from tools/jets/{id}.json. Do not edit. {key} */\n'
    if check:
        ok = dst.exists() and dst.read_text().startswith(first) and all((ROOT / f'assets/{id}/{v}-{r}.{x}').exists() for v, r in rev.items() for x in ('jpg', 'webp')); print(f"  {'PASS' if ok else 'FAIL'}  {id}: the drawings match their sheet"); return ok
    pack = bits().pack; out = ROOT / f'assets/{id}'; out.mkdir(parents=True, exist_ok=True); js = first + 'export const parts = {\n'; keep = set(); wrong = 0
    for vid, pic, faults, pieces, rows in pool.map(one, [(J, v) for v in J['views']]):
        for f in faults: print(f'          {id} {vid}: {f}')
        wrong += len(faults); stem = f'{vid}-{rev[vid]}'; im = Image.fromarray(pic)
        im.save(out / f'{stem}.jpg', quality=84, optimize=True, progressive=True); im.save(out / f'{stem}.webp', quality=80, method=6); keep |= {f'{stem}.jpg', f'{stem}.webp'}
        if not pieces: continue
        sheet, pos = pack(pieces); name = f'parts-{vid}-{hashlib.sha256(sheet.tobytes()).hexdigest()[:8]}.webp'; Image.fromarray(sheet).save(out / name, 'WEBP', quality=86, method=6, alpha_quality=92, exact=False); keep.add(name)
        js += f" '{vid}': {{\n  src:'assets/{id}/{name}', w:{sheet.shape[1]}, h:{sheet.shape[0]},\n  parts:{{\n"
        for cid, e in rows.items():
            q = {}
            if 'base' in e: i, x, y = e['base']; q['base'] = [*map(int, pos[i]), pieces[i].shape[1], pieces[i].shape[0], int(x), int(y)]; q['home'] = e['home']
            q['move'] = []
            for i, l in e['move']:
                t = l['tile']; d = {'box': [*map(int, pos[i]), pieces[i].shape[1], pieces[i].shape[0], t.x, t.y]}
                if l.get('press'): d['press'] = 1
                if l.get('at'): d['o'] = [round(l['o'][0] - t.x, 2), round(l['o'][1] - t.y, 2)]; d['at'] = l['at']
                if l.get('show'): d['show'] = l['show']
                if l.get('lit'): d['lit'] = 1
                q['move'].append(d)
            js += f"   {cid}: {json.dumps(q, separators=(',', ':'))},\n"
        js += '  } },\n'
    for f in out.iterdir():
        if f.name not in keep: f.unlink()
    dst.write_text(js + '};\n'); print(f"  {'FAIL' if wrong else 'PASS'}  {id}: {len(rev)} pictures, {sum((out / k).stat().st_size for k in keep) // 1024} KB" + (f', {wrong} things in the way of each other' if wrong else '')); return not wrong

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('ids', nargs='*'); ap.add_argument('--check', action='store_true'); ap.add_argument('--look'); ap.add_argument('--view'); ap.add_argument('--state')
    o = ap.parse_args(); ids = o.ids or sorted(p.stem for p in (ROOT / 'tools/jets').glob('*.json'))
    if o.look:
        J = sheet_of(ids[0]); v = next(v for v in J['views'] if v['id'] == (o.view or J['views'][0]['id'])); bare, mine, parts, faults = compose(J, v)
        Image.fromarray(dress(bare, mine, parts, LAST if o.state else START)[0].round().astype(np.uint8)).save(o.look); print(o.look); [print('  ', f) for f in faults]; sys.exit()
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as pool: good = [build(i, o.check, pool) for i in ids]
    sys.exit(0 if all(good) else 1)
