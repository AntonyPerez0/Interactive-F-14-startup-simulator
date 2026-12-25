#!/usr/bin/env python3
"""Cut the pictures of the jets in the air (assets/ext/) from full screenshots.

    python3 tools/make-ext.py <folder with the screenshots> [jet ...]

Each jet gets up to four, for the places src/core/exteriors.js names:

    sky    16:9, the whole picture, for a wide screen
    near   about square, close in: beside the procedures, and the card at the end
    tall   the first thing a phone shows, with sky above the jet for the title
    band   a low wide strip, for the other jets in the hangar of a phone

A crop is (file, left, top, right, bottom). Where it reaches past the edge of the
screenshot the sky or the ground there is carried on, getting darker
(the last number: how dark, or how dark in red, green and blue). Everything under
/assets is cached for good, so a picture that changes once it is on the site needs a new
name.
"""
import pathlib, sys
import numpy as np
from PIL import Image, ImageFilter

OUT = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'ext'
CUTS = {
    'f14b':  {'tall': ('f14b-1', 452, -700, 1222, 1080, .78), 'band': ('f14b-1', 0, -60, 1670, 1020, .9)},
    'fa18c': {'tall': ('fa18c-1', 560, -740, 1400, 1080, .42), 'band': ('fa18c-3', 0, 40, 1900, 1267)},
    'f16c':  {'tall': ('f16c-1', 640, -760, 1500, 1080, (.33, .26, .33)), 'near': ('f16c-1', 440, -60, 1730, 1300, .5), 'band': ('f16c-1', 170, -20, 1920, 1110, .8)},
    'a10c2': {'tall': ('a10c2-2', 430, -900, 1790, 2000, .62), 'band': ('a10c2-3', 60, 30, 1760, 1127)},
    'f15e':  {'tall': ('f15e-1', 320, -640, 1180, 1190, .6), 'band': ('f15e-1', 0, 60, 1660, 1131)},
    'f4e':   {'tall': ('f4e-1', 750, -860, 1740, 1255, (.38, .22, .2)), 'near': ('f4e-1', 690, -30, 1790, 1135, .7), 'band': ('f4e-1', 120, -20, 1920, 1140, .8)},
    'mig21': {'sky': ('mig21-2', 0, 0, 1920, 1080), 'near': ('mig21-1', 260, 0, 1280, 1080),
              'tall': ('mig21-2', 390, -640, 1270, 1235, .4), 'band': ('mig21-2', 160, -20, 1840, 1064, .9)},
    'av8b':  {'sky': ('av8b-1', 0, 0, 1920, 1080), 'near': ('av8b-2', 60, 30, 1050, 1078),
              'tall': ('av8b-1', 440, -840, 1440, 1291, .75), 'band': ('av8b-1', 170, 20, 1870, 1117)},
    'm2000': {'sky': ('m2000-1', 0, 0, 1920, 1080), 'near': ('m2000-2', 60, 0, 1080, 1080),
              'tall': ('m2000-1', 520, -560, 1440, 1400, .8), 'band': ('m2000-3', 150, 60, 1750, 1092)},
    'jf17':  {'sky': ('jf17-1', 0, 0, 1920, 1080), 'near': ('jf17-2', 640, 0, 1720, 1080),
              'tall': ('jf17-3', 860, -640, 1780, 1320, .75), 'band': ('jf17-4', 90, -10, 1800, 1080)},
}
SIZE = {'sky': 1920, 'near': 1020, 'tall': 780, 'band': 1080}
QUALITY = {'sky': 86, 'near': 84, 'tall': 80, 'band': 80}


def smooth(row, r):
    k = np.exp(-np.linspace(-3, 3, 2 * r + 1) ** 2 / 2)
    k /= k.sum()
    return np.stack([np.convolve(np.pad(row[:, c], r, mode='edge'), k, 'valid') for c in range(3)], 1)


def carry_on(a, n, dark, r=220, b=70):
    """`n` more rows above `a`: its first rows, smoothed out and fading to `dark` of their colour."""
    row = smooth(a[:16].mean(0), r)
    t = np.linspace(0, 1, n)[:, None, None] ** .8            # 1 at the join
    far = row.mean(0) * dark
    more = far * (1 - t) + row[None] * t
    more += np.random.default_rng(3).normal(0, 1.2, more.shape[:2])[:, :, None]
    w = np.linspace(0, 1, b)[:, None, None]                  # the clouds come in slowly
    a = a.copy()
    a[:b] = a[:b] * w + row[None] * (1 - w)
    return np.concatenate([more, a], 0)


def cut(src, name, x0, y0, x1, y1, dark=.8):
    im = Image.open(src / (name + '.jpg')).convert('RGB')
    a = np.asarray(im.crop((x0, max(0, y0), x1, min(im.height, y1)))).astype(float)
    if y0 < 0:
        a = carry_on(a, -y0, np.array([1, 1.02, 1.08]) * np.array(dark))
    if y1 > im.height:
        a = carry_on(a[::-1], y1 - im.height, np.array([.5, .5, .52]), 460, 200)[::-1]
    return Image.fromarray(a.clip(0, 255).astype('uint8'))


def main():
    src, only = pathlib.Path(sys.argv[1]), sys.argv[2:]
    for jet, cuts in CUTS.items():
        if only and jet not in only:
            continue
        for kind, spec in cuts.items():
            im = cut(src, *spec)
            im = im.resize((SIZE[kind], round(im.height * SIZE[kind] / im.width)), Image.LANCZOS)
            name = '%s-%s' % (jet, kind)
            q = QUALITY[kind]
            im.save(OUT / (name + '.jpg'), quality=q - 4, optimize=True, progressive=True)
            im.save(OUT / (name + '.webp'), 'WEBP', quality=q, method=6)
            print(name, im.size, *((OUT / (name + e)).stat().st_size // 1024 for e in ('.jpg', '.webp')), 'KB')


if __name__ == '__main__':
    main()
