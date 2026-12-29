#!/usr/bin/env python3
"""
The ground of kit/terrain.js, cut from the pictures in Chuck's A-10C guide: a tile of desert (page 273), a tile of dry
grass and an irrigated round field seen from straight above (page 255). The tiles have no seam: they are laid
from many soft patches that go round the edges.

    pdfimages -j -f 255 -l 255 a10c2.pdf p255;  pdfimages -j -f 273 -l 273 a10c2.pdf p273
    python3 tools/make-ground.py <folder>          -> assets/ground/{sand,grass,crop}.webp
"""
import pathlib, sys
import cv2
import numpy as np

SRC, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'ground'
rnd = np.random.default_rng(7)
load = lambda n: cv2.imread(str(SRC / n)).astype(np.float32)


def even(p, size):
    """without what is light or dark over more than `size` pixels: that would be seen again in every tile"""
    return p - cv2.GaussianBlur(p, (0, 0), size) + p.mean((0, 1))


def sharp(p):
    return p + .6 * (p - cv2.GaussianBlur(p, (0, 0), 1.6))


def tile(places, n, patch, count):
    """a tile of n pixels laid from soft round patches out of `places`; its spread of light is that of the picture"""
    y, x = np.mgrid[0:patch, 0:patch] - (patch - 1) / 2
    soft = np.clip(1.25 - np.hypot(x, y) / patch * 2.5, 0, 1)[..., None] ** .8
    out = None
    for i in range(count):
        p = places[rnd.integers(len(places))]
        a, b = rnd.integers(p.shape[0] - patch + 1), rnd.integers(p.shape[1] - patch + 1)
        q = p[a:a + patch, b:b + patch]
        q = q[:, ::-1] if rnd.random() < .5 else q
        r, c = np.arange(patch) + rnd.integers(n), np.arange(patch) + rnd.integers(n)
        at = np.ix_(r % n, c % n)
        if out is None:
            out = np.zeros((n, n, 3), np.float32) + p.mean((0, 1))
        out[at] = out[at] * (1 - soft) + q * soft                                   # laid over, not averaged: it stays sharp
    return out


def save(name, img, q, alpha=None):
    img = np.clip(img, 0, 255).astype(np.uint8)
    if alpha is not None:
        img = np.dstack([img, np.clip(alpha * 255, 0, 255).astype(np.uint8)])
    cv2.imwrite(str(OUT / name), img, [cv2.IMWRITE_WEBP_QUALITY, q])
    print(name, img.shape, (OUT / name).stat().st_size // 1024, 'KB')


OUT.mkdir(parents=True, exist_ok=True)
# the desert, seen 35 degrees from above: pulled to its true length
d = load('p273-005.jpg')
sand = [cv2.resize(d[345:495, 500:830], None, fx=1, fy=1.65, interpolation=cv2.INTER_CUBIC)]
save('sand.webp', tile([sharp(even(p, 28)) for p in sand], 512, 128, 420), 78)
g = load('p255-004.jpg')
grass = [cv2.resize(g[36:236, 0:118], None, fx=1, fy=1.37, interpolation=cv2.INTER_CUBIC), cv2.resize(g[996:1078, 1300:1500], None, fx=1, fy=1.37, interpolation=cv2.INTER_CUBIC)]
save('grass.webp', tile([sharp(even(p, 40)) for p in grass], 512, 108, 420), 72)

# the field: an ellipse in the picture, a circle on the ground. The burst in its middle goes: the same rings from further round
n, (cx, cy), (rx, ry) = 640, (755.5, 519), (704, 521)
y, x = (np.mgrid[0:n, 0:n].astype(np.float32) - (n - 1) / 2) / (n / 2)
# the picture is taken 42 degrees off the vertical: near rows are larger
at = lambda u, v: cv2.remap(g, cx + u * rx * (1 + .045 * v), cy + (v * ry - 18 * (1 - v * v)), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
r, a = np.hypot(x, y), np.arctan2(y, x)
f = at(x, y)
soft = np.clip((.16 - r) / .03, 0, 1)[..., None]
f = f * (1 - soft) + at(.33 + x * .6, .235 + y * .6) * soft
save('crop.webp', f, 62, np.clip((1 - r) * n / 2, 0, 1))
