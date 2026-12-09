#!/usr/bin/env python3
"""Write a WebP twin next to every cockpit JPEG, and the 1x VWA insignia.

    python3 tools/make-webp.py

The trainer asks for the .webp through <picture> and the browser falls back to
the JPEG if it cannot decode it, so the two must always exist as a pair. A test
fails if one is missing.

Only files that do not exist yet are written. /assets/* is served with an
immutable cache header, so replacing a file under the same name would leave
anyone who already has it on the old copy for a year. To change an image, give
it a new name.

Quality 80 at method 6: at 2x zoom the panel lettering is indistinguishable
from the JPEG, and the files come out about 45% smaller overall.
"""
import pathlib, sys

try:
    from PIL import Image
except ImportError:
    sys.exit('needs Pillow: pip install pillow')

ROOT = pathlib.Path(__file__).resolve().parent.parent
QUALITY = 80

made = 0
for jpg in sorted(ROOT.glob('assets/**/*.jpg')):
    out = jpg.with_suffix('.webp')
    if out.exists():
        continue
    with Image.open(jpg) as im:
        im.convert('RGB').save(out, 'WEBP', quality=QUALITY, method=6)
    print('  %-34s %4d KB -> %4d KB' % (jpg.relative_to(ROOT), jpg.stat().st_size // 1024,
                                        out.stat().st_size // 1024))
    made += 1

# The insignia is drawn 72 CSS px wide (52 on a phone), so the 144 px file is
# the 2x source and this is the 1x one.
src, small = ROOT / 'assets/brand/vwa-144.png', ROOT / 'assets/brand/vwa-72.png'
if src.exists() and not small.exists():
    with Image.open(src) as im:
        w, h = im.size
        im.resize((72, round(h * 72 / w)), Image.LANCZOS).save(small, optimize=True)
    print('  %-34s %4d KB' % (small.relative_to(ROOT), small.stat().st_size // 1024))
    made += 1

print('%d file(s) written' % made)
