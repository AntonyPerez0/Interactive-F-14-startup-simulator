#!/usr/bin/env python3
"""Cut the needles, pointers and counter wheels out of the cockpit photos.

    python3 tools/build-instruments.py                     build everything
    python3 tools/build-instruments.py --only f14b/engine  just one area
    python3 tools/build-instruments.py --check             fail if the output is stale
    python3 tools/build-instruments.py --only f14b/engine --sheet out.png --zoom 4

Same idea as build-parts.py, and the same masks and repairs (see
tools/parts/README.md), for the things that move by themselves:

Input   tools/instruments/<aircraft>/<area>.json
          { "photo": "pilot-front",
            "faces":   { name: { "clean":[ops…] } },          the dial, needle taken off
            "sprites": { name: { "mask":S, "pivot":[x,y] },   the needle, as photographed
                         name: { "strip":{…} } } }            a column of printed digits
        "photo" can be given on any one of them instead. A sprite also takes
        cut, feather, gain, fill, alpha, text, from and flip, as a layer does in
        build-parts.py. A face takes "whole":S to bring a region along as it is.
        "matte":[dx,dy] on a sprite: how solid it is lies in the same picture, in
        grey, that far from it. "quality" for the area: that of the WebP, or 90.
        strip: {"s":"0123456789","cell":[w,h],"size":px,"color":[..],"bg":[..],
                "wide":1,"bold":0,"lead":..}  one cell per character
Output  assets/<aircraft>/inst-<area>-<hash>.webp
        src/aircraft/<aircraft>/instruments/<area>.art.js     where each one goes
"""
import argparse, hashlib, importlib.util, io, json, os, pathlib, sys
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache

HERE = pathlib.Path(__file__).resolve().parent
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('build_parts', HERE / 'build-parts.py')
P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
np, cv2, Image, ROOT = P.np, P.cv2, P.Image, P.ROOT
from PIL import ImageDraw, ImageFont
SPECS = HERE / 'instruments'


@lru_cache(None)
def photo(ac, name):
    src = name if '/' in name else P.where(ac, name)
    return np.asarray(Image.open(ROOT / src).convert('RGB'), np.float32)


def cut(rgb, a):
    b = P.bbox(a)
    if not b: return None
    x0, y0, x1, y1 = b
    return np.dstack([np.clip(rgb[y0:y1, x0:x1], 0, 255), a[y0:y1, x0:x1] * 255]).round().astype(np.uint8), x0, y0


def strip(t):
    """A counter wheel unrolled: one cell a character, drawn twice as big as it is shown."""
    w, h = t['cell']; k = 2; n = len(t['s'])
    f = ImageFont.truetype(str(P.FONT), round(t['size'] * k * P.SS))
    im = Image.new('RGB', (round(w * k * P.SS), round(h * k * P.SS) * n), tuple(t.get('bg', [12, 12, 12])))
    d = ImageDraw.Draw(im); W, H = im.size[0], im.size[1] // n
    wide = t.get('wide', 1)
    for i, ch in enumerate(t['s']):
        g = Image.new('L', (round(W / wide), H), 0)
        ImageDraw.Draw(g).text((g.size[0] / 2, H / 2 + t.get('dy', 0) * k * P.SS), ch, 255, font=f, anchor='mm',
                               stroke_width=round(t.get('bold', 0) * k * P.SS))
        g = g.resize((W, H))
        im.paste(tuple(t.get('color', [205, 205, 200])), (0, i * H), g)
    im = im.resize((round(w * k), round(h * k) * n), Image.LANCZOS)
    a = np.dstack([np.asarray(im), np.full(im.size[::-1], 255, np.uint8)]).astype(np.uint8)
    return a


def area(ac, f):
    s = json.loads(f.read_text()); faces, sprites = {}, {}
    get = lambda e: photo(ac, e.get('photo') or s['photo'])
    ph = lambda n: photo(ac, n)
    for name, e in s.get('faces', {}).items():
        orig = get(e); work = orig.copy(); t = np.zeros(orig.shape[:2], np.float32)
        if e.get('whole'): t = np.maximum(t, P.shape_mask(e['whole'], t.shape, e.get('feather', .7)))
        P.repair(work, t, e.get('clean', []), orig, ph)
        faces[name] = cut(work, t)
    for name, e in s.get('sprites', {}).items():
        if 'strip' in e:
            sprites[name] = (strip(e['strip']), 0, 0), (0, 0)
        else:
            rgb, a = P.pixels(e, get(e), ph)
            if e.get('matte'): dx, dy = e['matte']; a = a * np.roll(get(e)[..., 1], (-dy, -dx), (0, 1)) / 255
            p = cut(rgb, a)
            sprites[name] = p, e.get('pivot') or (p[1] + p[0].shape[1] / 2, p[2] + p[0].shape[0] / 2)
    return faces, sprites


def build(job):
    ac, f, check = job; f = pathlib.Path(f); name = f.stem
    faces, sprites = area(ac, f)
    pieces, slot = [], {}
    def put(px):
        k = px.tobytes() + bytes(str(px.shape), 'ascii')
        if k not in slot: slot[k] = len(pieces); pieces.append(px)
        return slot[k]
    rows = [(k, put(v[0]), v) for k, v in faces.items()], [(k, put(v[0][0]), v) for k, v in sprites.items()]
    r = lambda v: round(float(v), 2)
    out = ROOT / f'src/aircraft/{ac}/instruments/{name}.art.js'
    old = set(p for p in (ROOT / f'assets/{ac}').glob(f'inst-{name}-*.webp') if p.stem.count('-') == f'inst-{name}-x'.count('-'))
    if not pieces:
        js, img, data = "export const art = { src:'', faces:{}, sprites:{} };\n", None, b''
    else:
        sheet, pos = P.pack(pieces)
        buf = io.BytesIO(); Image.fromarray(sheet).save(buf, 'WEBP', quality=json.loads(f.read_text()).get('quality', 90), method=6, alpha_quality=95, exact=True)
        data = buf.getvalue()
        img = f'assets/{ac}/inst-{name}-{hashlib.sha256(sheet.tobytes()).hexdigest()[:8]}.webp'
        size = lambda i: [*pos[i], pieces[i].shape[1], pieces[i].shape[0]]
        js = '/* Written by tools/build-instruments.py. Do not edit. */\n' + f"export const art = {{\n  src:'{img}',\n  faces:{{\n"
        js += ''.join(f'    {k}: {json.dumps(size(i) + [p[1], p[2]])},\n' for k, i, p in rows[0]) + '  },\n  sprites:{\n'
        js += ''.join(f'    {k}: {json.dumps(size(i) + [p[1], p[2], r(o[0]), r(o[1])])},\n' for k, i, (p, o) in rows[1]) + '  },\n};\n'
    want = {ROOT / img} if img else set()
    if check: return f'{ac}/{name}', out.exists() and out.read_text() == js and old == want, 0
    for p in old - want: p.unlink()
    if img: (ROOT / img).write_bytes(data)
    if not out.exists() or out.read_text() != js: out.write_text(js)
    return f'{ac}/{name}', True, len(data)


def preview(ac, f, out, zoom):
    """Each photo region, the face with its needle gone, and the cut-outs, side by side."""
    s = json.loads(f.read_text()); faces, sprites = area(ac, f); rows = []
    big = lambda a: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((round(a.shape[1] * zoom), round(a.shape[0] * zoom)), Image.BICUBIC)
    over = lambda bg, px: bg * (1 - px[..., 3:] / 255.) + px[..., :3] * (px[..., 3:] / 255.)
    for k, (px, x, y) in faces.items():
        o = photo(ac, s['faces'][k].get('photo') or s['photo']); p = 12; h, w = px.shape[:2]
        x0, y0, x1, y1 = max(0, x - p), max(0, y - p), min(1920, x + w + p), min(1080, y + h + p)
        a = o[y0:y1, x0:x1].copy(); b = a.copy(); b[y - y0:y - y0 + h, x - x0:x - x0 + w] = over(b[y - y0:y - y0 + h, x - x0:x - x0 + w], px)
        rows.append((k, [big(a), big(b)]))
    row = []
    for k, ((px, x, y), _) in sprites.items():
        row.append(big(over(np.full(px.shape[:2] + (3,), [150., 40., 150.]), px)))
        if len(row) == 8: rows.append(('cut-outs', row)); row = []
    if row: rows.append(('cut-outs', row))
    W = max(sum(i.size[0] + 6 for i in r) for _, r in rows); H = sum(max(i.size[1] for i in r) + 18 for _, r in rows)
    page = Image.new('RGB', (W, H), (40, 40, 60)); d = ImageDraw.Draw(page); y = 0
    for k, r in rows:
        d.text((2, y + 3), k, fill=(255, 255, 0)); x = 0
        for i in r: page.paste(i, (x, y + 16)); x += i.size[0] + 6
        y += max(i.size[1] for i in r) + 18
    page.save(out); print(out, page.size)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true'); ap.add_argument('--only', help='aircraft/area')
    ap.add_argument('--sheet'); ap.add_argument('--zoom', type=float, default=3)
    o = ap.parse_args()
    files = [(f.parent.name, f) for f in sorted(SPECS.glob('*/*.json')) if not f.name.endswith('.src.json') and (not o.only or f'{f.parent.name}/{f.stem}' == o.only)]      # win-*.src.json are for make-windows.py
    if not files: sys.exit('no such area')
    if o.sheet: preview(*files[0], o.sheet, o.zoom); sys.exit()
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1, len(files))) as pool:
        done = list(pool.map(build, [(ac, str(f), o.check) for ac, f in files]))
    if o.check:
        bad = [n for n, ok, _ in done if not ok]
        if bad: sys.exit('  FAIL  out of date: ' + ', '.join(bad) + '  (python3 tools/build-instruments.py)')
        print('  PASS  the instrument cut-outs match their specs')
    else:
        for n, _, k in done: print('  %-24s %4d KB' % (n, k // 1024))
