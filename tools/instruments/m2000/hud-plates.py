#!/usr/bin/env python3
"""Cut what the HUD of the Mirage 2000C looks out on from the DCS pictures of Chuck's guides: tools/photos/m2000/hud-*.jpg.

    python3 -I tools/instruments/m2000/hud-plates.py <folder with the guides' pdfs> [ground apron plain high frame dials] [--look <folder>]
    two minutes; then tools/build-instruments.py --only m2000/hud

The photo hud-1 flies over clouds, and the same photo is used parked, on the runway and on the approach. So hud.js lays other pictures behind the frame,
their horizon where the HUD has its own. They come from F-15E_Strike_Eagle.pdf (pages 192, 193, 204) and F-16C_Viper.pdf (98, 526) and from the photo itself:

- ground: the runway, its shoulders and the field, turned until they are seen from straight above, so that hud.js can lay them down again as they look
  from any height and any place. Three pictures of one airfield; the paint on its runway says where the camera stood. Jets, numbers and bushes are taken out.
- apron: what is behind the concrete where it parks, down to the edge of it. Its sky is left out: the mountains and clouds are those of `plain`.
- plain: the desert from the air, and some clouds of it by themselves. high: the photo's own clouds, without glass, frame and words.
- frame: the edge of the frame and of the two sheets of glass, cut out of the photo. dials: the faces under it without their hands, and switches in the positions
  the photo does not have, from the photo ftop.

`heal`, `strokes` and the rest that fills what was hidden are those of av8b/hud-plates.py. A plate is measured in pixels of hud-1, of which 22 are a degree.
"""
import importlib.util, json, pathlib, sys
import numpy as np, cv2

HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; PHOTOS = ROOT / 'tools/photos/m2000'; SPRITES, PICS, KEPT = {}, {}, {}
_s = importlib.util.spec_from_file_location('av', HERE.parent / 'av8b/hud-plates.py'); av = importlib.util.module_from_spec(_s); _s.loader.exec_module(av)
heal, strokes, poly, lay = av.heal, av.strokes, av.poly, av.lay
F15, F16 = 'F-15E_Strike_Eagle', 'F-16C_Viper'
LUM = np.array([.3, .59, .11], np.float32)
rd = lambda p: cv2.imread(str(p))[..., ::-1].astype(np.float32)
st = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1))
ones = lambda c: np.ones(c.shape[:2], np.float32)
up = lambda n, a, b: st((np.arange(n, dtype=np.float32) - a) / (b - a))


def load(guide, number):
    """a picture of a guide, by its number in the pdf"""
    if (guide, number) not in PICS:
        d = pymupdf.open(str(pathlib.Path(sys.argv[1]) / f'{guide}.pdf')); p = pymupdf.Pixmap(d, number); p = pymupdf.Pixmap(pymupdf.csRGB, p) if p.colorspace.n != 3 else p
        PICS[guide, number] = np.frombuffer(p.samples, np.uint8).reshape(p.h, p.w, p.n)[..., :3].astype(np.float32)
    return PICS[guide, number].copy()


def write(name, a, q): cv2.imwrite(str(PHOTOS / f'{name}.jpg'), np.clip(a, 0, 255).round().astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])


def sheet(name, pieces, q=88):
    """pieces: (sprite, colours, how solid 0..1, its pivot): colours above, how solid they are below, side by side"""
    H = max(p[1].shape[0] for p in pieces) + 12; o = np.zeros((2 * H, sum(p[1].shape[1] + 12 for p in pieces), 3), np.float32); x = 6
    for n, c, m, pv in pieces:
        h, w = c.shape[:2]; o[:h + 12, x - 6:x + w + 6] = cv2.copyMakeBorder(np.clip(c, 0, 255), 6, 6, 6, 6, cv2.BORDER_REPLICATE); o[H + 6:H + 6 + h, x:x + w] = (m * 255)[..., None]
        SPRITES[n] = {'photo': name, 'mask': {'rect': [x, 6, w, h]}, 'feather': 0, 'matte': [0, H], 'pivot': [round(x + pv[0], 2), round(6 + pv[1], 2)]}; x += w + 12
    write(name, o, q)


def curve(shape, pts, w):
    m = np.zeros(shape[:2], np.uint8); cv2.polylines(m, [np.round(np.array(pts, float) * 16).astype(np.int32)], False, 255, w, cv2.LINE_AA, 4); return m.astype(np.float32) / 255


def light(a, g=1.35, k=.01): return 255 * (np.clip(a, 0, 255) / 255) ** (1 / g) * np.array([1 + k, 1 + k * .25, 1 - k], np.float32)


def layout(a, vp, zoom, left, right, above, below, per, k=1.9, feather=10, c=0):
    """a plate, measured in pixels of hud-1 from straight ahead on the horizon; what lies nearer than the picture goes is the same again, k times as big"""
    H, W = a.shape[:2]; nw, nh = round((left + right) * per), round((above + below) * per); oy, ox = np.mgrid[0:nh, 0:nw].astype(np.float32); U, V = (ox / per - left) / zoom, (oy / per - above) / zoom
    if zoom * per < .8: a = cv2.GaussianBlur(a, (0, 0), .35 / (zoom * per))
    get = lambda u, v: cv2.remap(a, (u + vp[0]).astype(np.float32), (v + vp[1]).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    f = lambda u, v: np.clip(np.minimum(np.minimum(u + vp[0] - 2, W - 3 - u - vp[0]), H - 3 - v - vp[1]) / feather, 0, 1)
    out = get(U, V); w = f(U, V); acc = out * w[..., None]
    for q in (k, k * k, k ** 3):
        u, v = (U - c) / q + c, V / q; s = f(u, v) * (1 - w); acc += get(u, v) * s[..., None]; w = w + s
    return np.where((V > 2)[..., None], acc / np.maximum(w, 1e-3)[..., None], out)


# ---------------------------------------------------------------- the ground from above
# where a point of the ground is in the picture: X metres right of the middle line, Z metres on from the first of its dashes, the runway 60 wide and a dash every 50. Solved from its paint, 1 to 2 pixels out
SEEN = {1997: 0, 2002: 0, 2068: 0}
CON, SAND = np.array([153, 140, 118], np.float32), np.array([184, 161, 119], np.float32)
PAINT = {
    1997: dict(L=[(498, 157), (440, 181.4), (32.5, 333.5), (271, 245.5)], R=[(624, 155), (720, 180.5), (930, 231.5)], C=[(584, 177.5), (590.5, 186), (601.5, 198.7), (621.5, 221.8), (667.5, 273.5)],
        across=[[(400, 216), (505, 216), (725, 214), (842, 213.5)], [(342, 232.5), (500, 231.5), (755, 228.5), (885, 228)], [(0, 713), (200, 700), (325, 688), (535, 673), (1700, 577), (1785, 572), (1920, 560)]],
        dash=[(273.5, 0), (221.8, 1), (198.7, 2), (186, 3), (177.5, 4)]),
    2002: dict(L=[(0, 302.3), (65, 259)], R=[(413.3, 281.7), (555, 363.3)], C=[(221, 279), (225.7, 296), (233, 320), (243.3, 355.3), (260, 411.7), (329, 650.5), (405.5, 936)],
        across=[[(33, 415.7), (230, 415.7), (295.7, 414.7), (413, 414.3)], [(106, 297.3), (340, 297.3)]], dash=[(411.7, 0), (355.3, 1), (320, 2), (296, 3), (279, 4), (768.25, -2)]),
    2068: None}
_z = lambda L: [(x / 3.3 + 20, y / 3.3 + 90) for x, y in L]
PAINT[2068] = dict(L=_z([(541, 320), (570, 205), (505, 418)]), R=_z([(1190, 303), (1000, 175), (1330, 388)]), C=_z([(855, 293), (834, 260), (816, 232), (800, 208), (787, 188), (898, 366)]),
    across=[_z(p) for p in ([(617, 259), (700, 257.5), (972, 248), (1065, 247)], [(528, 360), (1245, 336)], [(520, 396), (1285, 369)], [(400, 826), (1850, 752)])], dash=[(y / 3.3 + 90, i) for i, y in enumerate((293, 260, 232, 208, 188))])
START = {1997: ((960, 540), 1395, -.2885, .282, -.021, 10.1, -6.5), 2002: ((960, 540), 2000, -.175, .366, -.0255, 19, -4.4), 2068: ((609, 342), 1060, -.25, .35, 0, 40, 0)}      # middle, focal length, down, aside, bank, height, how far from the middle line: about


def to(h, X, Z): X, Z = np.broadcast_arrays(np.asarray(X, float), np.asarray(Z, float)); w = h[2, 0] * X + h[2, 1] * Z + h[2, 2]; return (h[0, 0] * X + h[0, 1] * Z + h[0, 2]) / w, (h[1, 0] * X + h[1, 1] * Z + h[1, 2]) / w


def stand(n):
    """the homography of picture n"""
    from scipy.optimize import least_squares
    (cx, cy), f, p, y, r, H, x0 = START[n]; P = PAINT[n]; c, s = np.cos, np.sin
    M = np.array([[c(r), s(r), 0], [-s(r), c(r), 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, c(p), s(p)], [0, -s(p), c(p)]]) @ np.array([[c(y), 0, -s(y)], [0, 1, 0], [s(y), 0, c(y)]])
    h0 = np.array([[f, 0, cx], [0, f, cy], [0, 0, 1.]]) @ np.stack([M[:, 0], M[:, 2], M @ np.array([-x0, H, 0.])], 1)
    first = next(q for q in P['C'] if abs(q[1] - P['dash'][0][0]) < .1); T = np.eye(3); T[1, 2] = to(np.linalg.inv(h0), *first)[1]; h0 = h0 @ T; h0 /= h0[2, 2]
    def off(v):
        h = np.append(v, 1).reshape(3, 3) * h0; i = np.linalg.inv(h); o = []
        for k, X in (('L', -30), ('C', 0), ('R', 30)): q = np.array(P[k], float); o += list((to(h, X, to(i, q[:, 0], q[:, 1])[1])[0] - q[:, 0]) * .7)
        for a in P['across']: a = np.array(a, float); x, z = to(i, a[:, 0], a[:, 1]); o += list((to(h, x, z.mean())[1] - a[:, 1]) * 2)
        return np.array(o + [(to(h, 0, k * 50.)[1] - v0) * 2 for v0, k in P['dash']])
    a = least_squares(off, np.ones(8), x_scale=.1, max_nfev=4000); print(n, 'pixels out', np.sqrt((a.fun ** 2).mean()).round(2)); return np.append(a.x, 1).reshape(3, 3) * h0


def above(n, X0, X1, Z0, Z1, kx, kz, ss=4):
    """a piece of the ground from above, Z1 at the top; kx, kz pixels to the metre"""
    if not isinstance(SEEN[n], np.ndarray): SEEN[n] = stand(n)
    im = load(F15, n); w, h = round((X1 - X0) * kx), round((Z1 - Z0) * kz); u, v = to(SEEN[n], (X0 + (np.arange(w * ss) + .5) / kx / ss)[None], (Z1 - (np.arange(h * ss) + .5) / kz / ss)[:, None])
    o = cv2.remap(im, u.astype(np.float32), v.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); ok = ((u > 1) & (u < im.shape[1] - 2) & (v < im.shape[0] - 2) & (v > 0)).astype(np.float32)
    return cv2.resize(o, (w, h), interpolation=cv2.INTER_AREA), cv2.resize(ok, (w, h), interpolation=cv2.INTER_AREA) > .99


def grade(a, mean, into=CON):
    """the concrete into the light of the desert: `mean` becomes `into`, and white paint stays under white"""
    a = np.clip(a, 0, 255); mean = np.asarray(mean, np.float32); return np.where(a < mean, a * into / mean, into + (a - mean) * (236 * np.array([1., .985, .94], np.float32) - into) / (232 - mean))


def calm(a, mean, k=.45):
    """the stains of the picture's compression out of the concrete: its shade stays, its colour is one"""
    l = a @ LUM; mean = np.asarray(mean, np.float32); g = l[..., None] * (mean / (mean @ LUM)); return g + (a - g) * k


def even(a, s, keep=None):
    """slow changes of light out of it"""
    m = ones(a) if keep is None else keep.astype(np.float32); b = lambda v: cv2.GaussianBlur(v, (0, 0), s, borderType=cv2.BORDER_REFLECT); l = b(a * m[..., None]) / np.maximum(b(m), 1e-3)[..., None]; return a * (np.median(l, (0, 1)) / np.maximum(l, 1))


def loop(a, n):
    """its first n rows go over into what follows the last ones, so that it can be laid end to end"""
    h = a.shape[0] - n; t = st(np.linspace(0, 1, n, dtype=np.float32))[:, None, None]; o = a[:h].copy(); o[:n] = a[h:h + n] * (1 - t) + a[:n] * t; return o


def rect(shape, x0, y0, x1, y1, soft):
    y, x = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32); f = lambda v: np.clip(v / max(soft, .01) + .5, 0, 1); return f(x - x0) * f(x1 - x) * f(y - y0) * f(y1 - y)


def slabs():
    """17 m by 50 of concrete, close by, and the same with the dash of the middle line: from left of the jet on page 193"""
    a, _ = above(2002, -8.6, .8, -126, -66, 40, 16); w = 344; c = a[37:868, :w].copy(); keep = np.ones(c.shape[:2], bool); keep[:, w - 26:] = False
    c[:, w - 28:] = np.roll(c, 30, 1)[:, w - 28:]; c = loop(even(c, 45), 104); c = cv2.resize(c, (w, 800), interpolation=cv2.INTER_AREA); mean = np.median(c.reshape(-1, 3), 0); c = calm(c, mean); o = np.concatenate([c, np.roll(c, 343, 0)[:, ::-1]], 1)      # seven slabs long; on the right three further on
    p = a[258:798, w - 28:w + 28]; p = cv2.resize(p, (56, 545), interpolation=cv2.INTER_AREA); m = st((p.min(2) - 105) / 70).astype(np.float32); d = o.copy(); ix = np.ix_((np.arange(545) + 279) % 800, np.arange(w - 28, w + 28)); d[ix] = lay(d[ix], p, m)
    return grade(o, mean), grade(d, mean), np.minimum(up(2 * w, 0, 44), up(2 * w, 0, 44)[::-1])[None].repeat(800, 0)


def tile():
    """fifty metres of the runway, 92 across, that can be laid end to end: from the left half of it on page 192"""
    a, ok = above(1997, -46, .8, -14, 38, 10, 6); w = 460; s, k = a[:, :156].copy(), ok[:, :156].copy()
    for y in range(a.shape[0]):                                              # the shoulder: three of its yellow lines to fifty metres; what the picture does not show, from one line further on
        for d in (85, 170, 255):
            x = ~k[y]
            if y >= d and x.any(): s[y, x] = s[y - d, x]; k[y, x] = k[y - d, x]
    T = cv2.resize(loop(s[10:277], 12), (156, 300), interpolation=cv2.INTER_CUBIC); c = loop(a[:312], 12); keep = np.ones(c.shape[:2], bool); keep[:, :166] = False; keep[:, w - 14:] = False; c[:, 166:] = even(c, 30, keep)[:, 166:]
    mean = np.median(c[:, 170:440].reshape(-1, 3), 0); c[:, 166:] = calm(c[:, 166:], mean); c = grade(c, mean); T = grade(T, np.median(a[:, 170:440].reshape(-1, 3), 0)) * 1.05; c[:, :156] = lay(c[:, :156], T, rect((300, 156), -9, -9, 150.5, 999, 2))
    L = c[:, :w]; R = lay(L[:, ::-1], np.roll(L, 150, 0)[:, ::-1], rect(L.shape, 30, -9, 999, 999, 30)); al = up(920, 25, 53); return np.concatenate([L, R], 1), np.minimum(al, al[::-1])[None].repeat(300, 0)


def field():
    """a hundred metres by a hundred and fifty of sand, laid together from the piece of field under the left wing on page 204"""
    a, _ = above(2068, -80, 0, -430, -250, 8, 6, 2); ok = poly(a.shape, [(322, 196), (700, 196), (690, 250), (560, 470), (545, 520), (590, 600), (610, 690), (400, 690), (385, 640), (352, 440)]) > .5
    l = a @ LUM; bush = cv2.dilate((l < cv2.GaussianBlur(l, (0, 0), 12) * .6).astype(np.float32), np.ones((7, 7))); a = av.thin(a, bush); m = np.median(a.reshape(-1, 3), 0); l = a @ LUM
    a = SAND * np.clip(l / np.median(l), .3, 1.8)[..., None] ** .5 + (a - l[..., None] * (m / (m @ LUM))) * np.array([.35, .2, .35], np.float32); a, ok = a[180:700, 320:710], ok[180:700, 320:710]      # grass to sand: its shade stays
    a = cv2.resize(even(a, 60, ok), None, fx=5 / 8, fy=5 / 6, interpolation=cv2.INTER_AREA); ok = (cv2.resize(ok.astype(np.float32), (a.shape[1], a.shape[0])) > .99).astype(np.uint8); d = cv2.distanceTransform(cv2.copyMakeBorder(ok, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.DIST_L2, 5)[1:-1, 1:-1]
    r = np.random.default_rng(5); H, W = 750, 500; o = np.zeros((H, W, 3), np.float32) + SAND
    for R in (58, 58, 44):
        at = np.argwhere(d > R + 1); step = R * .95; g = [(y + r.uniform(-.3, .3) * step, x + r.uniform(-.3, .3) * step) for y in np.arange(0, H, step) for x in np.arange(0, W, step)]; r.shuffle(g); yy, xx = np.mgrid[-R:R, -R:R].astype(np.float32); th = np.arctan2(yy, xx)
        for y, x in g:
            cy, cx = at[r.integers(len(at))]; p = a[cy - R:cy + R, cx - R:cx + R]; p = p[:, ::-1] if r.random() < .5 else p; q = R * (.8 + .12 * np.sin(3 * th + r.uniform(0, 6)) + .06 * np.sin(7 * th + r.uniform(0, 6)))
            ix = np.ix_((np.arange(-R, R) + int(y)) % H, (np.arange(-R, R) + int(x)) % W); o[ix] = lay(o[ix], p, st((q - np.hypot(xx, yy)) / 9).astype(np.float32))
    return o * (SAND / cv2.GaussianBlur(np.tile(o, (3, 3, 1)), (0, 0), 50)[H:2 * H, W:2 * W])


def begin():
    """the first 330 m of the runway and the 277 before them, 92 across: page 204, and over it, nearer and sharper, page 192"""
    k, Z0, Z1 = 8, -277, 330; a, _ = above(2068, -46, 46, Z0, Z1, k, 3, 2); H, w = a.shape[:2]; X = lambda x: (x + 46) * k; Y = lambda z: (Z1 - z) * 3; yy, xx = np.mgrid[0:H, 0:w].astype(np.float32); x_, z_ = (xx + .5) / k - 46, Z1 - yy / 3
    a = grade(lay(a, a[:, ::-1], cv2.GaussianBlur((((x_ > 24) & (z_ < -170)) | ((x_ > 38) & (z_ < -118))).astype(np.float32), (0, 0), 3)), (143, 129, 109))      # what is under the jet, from the other side
    b, ok = above(1997, -46, 46, -70, 240, k, 3); b = grade(b, (106, 96, 83)); y0 = round(Y(240)); n = b.shape[0]; z, x = z_[y0:y0 + n], x_[y0:y0 + n]; far = st((236 - z) / 60)
    g = ok & (x < 0) & ~((x > -7.5) & (z < -27)) & ~((z < -50) & (x > -15)) & (z > -57); g = np.maximum(cv2.GaussianBlur(cv2.erode(g.astype(np.float32), np.ones((9, 9))), (0, 0), 3) * far, np.where(np.abs(x) < 1.2, st((z + 24) / 4) * far, 0)).astype(np.float32)
    a[y0:y0 + n] = lay(lay(a[y0:y0 + n], b[:, ::-1], g[:, ::-1] * (x > 0)), b, g * (x < 1.2)); lane = round(8.62 * k)
    for x0, x1, d in ((-7, 0, lane), (0, 7, -lane)): a = lay(a, np.roll(a, d, 1), rect(a.shape, X(x0), Y(-25.5), X(x1), Y(-46), 1.5))      # its number is not ours: the lanes beside it
    a = av.thin(a, poly(a.shape, [(42, 1300), (66, 1300), (62, 1340), (42, 1340)])); sat = (a.max(2) - a.min(2)) / np.maximum(a.max(2), 1); c = calm(a, CON, .4); a = lay(a, c, (st((.42 - sat) / .14) * st((190 - a.min(2)) / 25)).astype(np.float32))
    cross = st((z_ + 101) / 3) * st((-12 - np.clip(np.abs(x_) - 34, 0, 99) * 1.9 - z_) / 3); al = st((43 - np.abs(x_)) / 2.4) * (1 - cross) + cross; return a, (al * st((yy - 2) / 100) * st((H - 3 - yy) / 3)).astype(np.float32)


def taxiway():
    """54 m of the one that comes in from the right, page 204; on the left hud.js lays the same"""
    a, _ = above(2068, 46, 100, -104, -12, 8, 5, 2); a = grade(a, (143, 129, 109)); P = [((x - 736) * 2 - 48, (y / 3 - 342) * 5) for x, y in [(700, 1050), (745, 1092), (790, 1148), (830, 1176), (880, 1194), (960, 1207), (1100, 1211), (1100, 1328), (700, 1328)]]
    m = poly(a.shape, P, soft=2.2); a = av.thin(a, poly(a.shape, [(212, 262), (258, 262), (240, 334), (212, 334)], [(196, 436), (236, 436), (236, 462), (196, 462)]))
    return calm(a, CON, .4), m


def ground():
    s, d, da = slabs(); t, ta = tile(); b, ba = begin(); x, xa = taxiway(); f = field(); s = cv2.resize(s, (412, 600), interpolation=cv2.INTER_AREA)
    sheet('hud-ground', [('core', d, da, (0, 0)), ('tile', t, ta, (0, 0)), ('begin', b, ba, (0, 0)), ('taxi', x, xa, (0, 0)), ('field', f, ones(f), (0, 0)), ('slabs', s, ones(s), (0, 0))], 90)



# ---------------------------------------------------------------- pictures as they are
def join(a, x, y0, y1, reach=170):
    """two halves that meet at the column x in different light: row by row the step between them, spread over both sides"""
    l, r = np.median(a[:, x - 34:x - 6], 1), np.median(a[:, x + 6:x + 34], 1); d = cv2.GaussianBlur((r - l).astype(np.float32), (1, 25), sigmaX=.01, sigmaY=4); d[:y0] = d[y1:] = 0; t = np.arange(a.shape[1], dtype=np.float32) - x
    w = np.where(t < 0, st(1 + t / reach), -st(1 - t / reach)) / 2; return a + (d[:, None] * w[None, :, None]).astype(np.float32)


def apron():
    """what is behind the concrete where it parks, F-16C page 98: hills, a fence, a taxiway, sand. The sky over it is left out"""
    T = 260; a = light(load(F16, 1334)); a = cv2.copyMakeBorder(a, T, 0, 0, 0, cv2.BORDER_REPLICATE); H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); sh = lambda *P: [[(x, y + T) for x, y in p] for p in P]
    rim = [(150, 104), (200, 82), (280, 58), (380, 40), (480, 30), (585, 25), (690, 30), (800, 46), (900, 68), (960, 86), (996, 104)]
    F = np.maximum(poly(a.shape, *sh([(126, 100), (208, 100), (222, 130), (282, 700), (284, 800), (150, 800), (140, 300)], [(946, 100), (1020, 100), (1022, 140), (990, 800), (876, 800), (880, 680), (930, 140)])), curve(a.shape, sh(rim)[0], 13))
    S = strokes(a, poly(a.shape, sh([(200, 150), (950, 150), (900, 700), (270, 700)])[0]), 7, 2); S = np.maximum(S, poly(a.shape, *sh([(590, 196), (604, 196), (604, 254), (590, 254)], [(206, 235), (562, 234), (562, 243), (206, 244)], [(632, 234), (946, 234), (946, 243), (632, 243)], [(572, 268), (624, 268), (624, 300), (572, 300)])))
    M = np.maximum(F, S); G = poly(a.shape, sh(rim + [(945, 300), (890, 790), (272, 790), (210, 300)])[0]); new = yy < T + 1
    o = (M < .02) & ~new; i = o & (G > .98) & (yy > T + 50) & (yy < T + 115); e = o & (G < .02) & (yy > T + 50) & (yy < T + 115) & (((xx > 20) & (xx < 125)) | ((xx > 1022) & (xx < 1140))); a = lay(a, a * (a[e].mean(0) / a[i].mean(0)), G * np.clip((T + 150 - yy) / 20, 0, 1))
    q = lambda y0, y1: (a[(M < .02) & (G > .98) & (yy > T + y0) & (yy < T + y1)].mean(0), a[(M < .02) & (G < .02) & (yy > T + y0) & (yy < T + y1)].mean(0)); g = q(255, 295); a = lay(a, a * (g[1] / g[0]), G * np.clip((yy - T - 150) / 20, 0, 1))      # the glass darkens: its light back
    ok = (M < .02) & (yy < T + 112) & ~new; sky = av.skyfit(a, ok, 597, T + 239, None, T + 20, deg=(2, 2)); w = cv2.GaussianBlur(ok.astype(np.float32), (0, 0), 25); r = cv2.GaussianBlur((a - sky) * ok[..., None].astype(np.float32), (0, 0), 25) / np.maximum(w, .01)[..., None] * np.clip(w * 3, 0, 1)[..., None]
    h = ((M > .02) & (yy < T + 112)) | new; a = lay(a, sky + r, np.clip(cv2.GaussianBlur(h.astype(np.float32), (0, 0), 1.5) * 1.6, 0, 1) * (yy < T + 114)); M = np.where(yy < T + 112, 0, M)
    a = heal(a, M * (yy < T + 306), ban=np.where(yy >= T + 306, M, 0), b=18, reach=(260, 0), seed=4, least=.45); a = heal(a, poly(a.shape, sh([(970, 120), (1002, 120), (1002, 156), (970, 156)])[0]), b=14, reach=(120, 8), seed=1, least=.4)
    a = heal(a, poly(a.shape, sh([(994, 112), (1034, 112), (1034, 158), (994, 158)])[0]), b=16, reach=(160, 0), seed=2, least=.4)
    for x in (199, 987): a = join(a, x, T + 110, T + 312); a = heal(a, rect(a.shape, x - 9, T + 100, x + 9, T + 306, .01), b=16, reach=(200, 0), seed=x, least=.4, colour=10)
    over = poly(a.shape, sh([(928, 60), (1040, 60), (1040, 150), (1020, 148), (980, 146.5), (944, 143.4), (928, 140)])[0], soft=.8)      # behind the right post the hill goes on as low as it is on both sides
    a = lay(a, np.array([120, 170, 200], np.float32), over); KEPT['apron'] = a; zoom, per, left, right, over, under = 1.5, .72, 890, 1145, 230, 100; o = layout(a[:T + 716], (597, 239 + T), zoom, left, right, over, under, per, c=-22); hz = round(over * per); h, w = o.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); s = .45 + .55 * np.minimum(up(w, 0, 230), up(w, 0, 230)[::-1])[None]; o = cv2.remap(o, x, np.clip(np.where(y < hz, hz - (hz - y) / s, y), 0, None).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)      # its hills run out towards both ends
    blue = cv2.GaussianBlur((o[..., 2] - o[..., 0]).astype(np.float32), (0, 0), 1); land = (blue < -14).astype(np.uint8); land = np.maximum.accumulate(cv2.morphologyEx(land, cv2.MORPH_OPEN, np.ones((3, 3))), 0); m = cv2.GaussianBlur(cv2.erode(land, np.ones((3, 3))).astype(np.float32), (0, 0), .8)
    m = m * np.minimum(up(w, 0, 150), up(w, 0, 150)[::-1])[None] * (1 - up(h, hz + 63 * zoom * per - 1.5, hz + 63 * zoom * per + 1.5))[:, None]; sheet('hud-apron', [('apron', o, m, (left * per, hz))])


def plain():
    """the desert from the air, F-16C page 526"""
    a = light(load(F16, 3705), 1.12, 0); H, W = a.shape[:2]
    B=[(640,166),(699,199),(707,208),(717,230),(765,261),(838,206),(630,228),(618,267),(541,343),(400,383),(769,395),(710,421),(740,454),(895,457),(516,486),(590,525),(790,541),(864,574),(400,593),(228,650),(1025,581),(959,628),(638,694),(524,741),(762,757),(864,748),(706,475),(686,510),(724,491),(648,549),(666,541),(749,544),(818,540),(613,575),(786,617),(826,609),(740,629),(801,649),(491,676),(592,674),(696,675),(760,674),(628,709),(694,756),(631,682),(850,752)]
    M=poly(a.shape,[(538,96),(575,82),(640,66),(700,62),(748,66),(746,120),(600,142),(540,138)],[(606,490),(680,446),(702,450),(702,474),(622,508),(606,504)],[(1156,506),(1186,506),(1186,520),(1156,520)],[(680,740),(716,740),(716,763),(680,763)])
    for x,y in B: M=np.maximum(M,poly(a.shape,[(x-13,y-9),(x+13,y-9),(x+13,y+9),(x-13,y+9)]))
    # the horizon of the picture hangs a little to the right
    a=heal(a,M,b=22,reach=(170,3),seed=2,least=.45); R=cv2.getRotationMatrix2D((W/2,285),2.35,1.0); a=cv2.warpAffine(a,R,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    KEPT['plain'] = a; b = a[:735, 22:1355]; zoom, per = 1.55, .72; L, R = (690 - 22) * zoom - 14, (1355 - 690) * zoom - 14; o = layout(b, (668, 262), zoom, L, R, 400, 1300, per, feather=5)
    h1 = round(250 * per); q = o[:h1]; Rs = np.percentile(q, 12, axis=1); Rs = cv2.GaussianBlur(Rs.astype(np.float32)[:, None], (1, 61), 0); al = np.clip((q[..., 0] - Rs[..., 0] - 10) / (200 - Rs[..., 0]), 0, 1); al = cv2.GaussianBlur(al, (0, 0), 1.2); w = q.shape[1]
    n, lab = cv2.connectedComponents((al > .1).astype(np.uint8)); cut = [i for i in range(1, n) if (lab[:, :70] == i).any() or (lab[:, -70:] == i).any() or (lab[:3] == i).any()]; gone = cv2.GaussianBlur(cv2.dilate(np.isin(lab, cut).astype(np.float32), np.ones((15, 15))), (0, 0), 3); al = al * (1 - gone)      # a cloud that the edge of the picture cuts through would end in a straight line
    cc = np.clip((q - (1 - al[..., None]) * Rs) / np.maximum(al, .25)[..., None], 0, 235); ed = np.minimum(up(w, 0, 60), up(w, 0, 60)[::-1])[None] * np.minimum(up(h1, 0, 40), up(h1, 0, 46)[::-1])[:, None]      # the puffs of its sky by themselves, to go on above it
    sheet('hud-plain', [('plain', o, ones(o) * up(o.shape[0], 0, 80)[:, None], (L * per, 400 * per)), ('puffs', cc, (al * ed * .95).astype(np.float32), (L * per, h1 / 2))], 86)


# ---------------------------------------------------------------- the photo itself
P0 = lambda: rd(ROOT / 'assets/m2000/hud-1.jpg')
sh = (1080, 1920, 3)
# the glass: the two sheets, and how much of each colour comes through
RA=[(745.5,110),(830,75),(870,68),(905,61.5),(956,57),(1010,57.5),(1050,61.5),(1080,69),(1106,75),(1189.5,110)]; RI=[(751,122),(855,75.5),(872,70),(905,65.8),(956,64.6),(1010,65),(1050,67.5),(1070,70.5),(1184,123)]
RB=[(773,133),(845,101.5),(880,96.5),(905,93.5),(956,91),(1010,91.5),(1040,94),(1060,97.5),(1090,101.5),(1158.5,132.5)]; RJ=[(779,139.5),(870,100.5),(905,98.3),(956,96.5),(1010,96.5),(1040,98),(1060,100.5),(1072,105.5),(1154,140)]
A=RI+[(1180,190),(1180,300),(757,300),(756,190)]; Bp=RJ+[(1152,172),(1130,300),(800,300),(781,170)]
T1,T2,T3=np.array([.8,.81,.88]),np.array([.67,.71,.81]),np.array([.79,.815,.865])
FOOT=295.6      # the edge where they overlap
def tint():
    t=np.ones(sh,np.float32); a=poly(sh,A); b=poly(sh,Bp); up=poly(sh,[(0,0),(1920,0),(1920,FOOT),(0,FOOT)]); low=poly(sh,[(790,FOOT),(1140,FOOT),(1125,520),(805,520)])
    for m,c in ((a*(1-b)*up,T1),(b*up,T2),(low,T3)): t=t*(1-m[...,None])+c*m[...,None]
    return t.astype(np.float32)
bandA=np.clip(poly(sh,RA+RI[::-1])+poly(sh,RB+RJ[::-1]),0,1)
posts=poly(sh,[(742,118),(749.4,118),(758.4,192),(757,206),(752,206),(750.6,190)],[(772.6,133),(778.4,133),(782.4,172),(780,180),(777,172)],[(1154.6,132),(1160.4,132),(1157.6,172),(1155,178),(1152.4,172)],[(1184.4,120),(1191.2,120),(1186,192),(1182,206),(1179.4,192)])


def outside():
    """how much of each pixel is what lies outside, and the frame's own colour where it is not all of it"""
    if 'W' in KEPT: return KEPT['W'], KEPT['F']
    P=P0(); H,W=P.shape[:2]; L=P@LUM
    # the whole of what can be seen outside, glass and all; generous where the frame is dark
    A=[(-9,462),(0,452),(40,398),(92,335),(112,306),(180,250),(300,157),(385,100),(470,52),(530,30),(600,10),(660,-9),(1217,-9),(1220,2),(1228,34),(1240,38),(1330,72),(1400,96),(1432,112),(1455,113),(1516,94),(1560,112),(1700,206),(1800,290),(1850,332),(1929,432),(1929,1090),(1727,1090),(1722,1052),(1500,846),(1386,739),(1369,723),(1392,700),(1395.5,694),(1395,688),(1389,681),(1352,650),(1285,583),(1280,578.5),(1268,571),(1247,558.5),(1212,558.5),(1206,562),(1194,556),(1190,557),(1183,552.5),(1174,549),(1170,530),(1167.5,520),(1166.5,500),(1168,488),(1172,475),(1180,443),(1188,405),(1198,360),(1212,300),(1221,262),(1227,235),(1230,228.5),(1234,224),(1235,218),(1231,214),(1226,213),(1215,205),(1205,202),(1187,201.5),(1184,199),(1183,189),(1161,188.5),(1161,185),(1159,176),(1157.5,170),(1138.4,169.6),(1137.4,176),(1134,200),(1130,238),(1126.4,274),(1125.6,300),(1125,330),(1125,400),(1124.4,440),(1121,470),(1117.6,509),(1114,508.6),(1088,508.6),(1078,509.4),(1072,511.4),(1066,515),(1006,513.6),(1002.6,509),(1001,503.8),(933.4,503.8),(932,513),(862,515),(858,511),(854,509),(842,508),(813,507.8),(812,505),(806,470),(805.6,440),(805,330),(804.4,290),(804.4,274),(801.4,240),(797.6,200),(794.2,170),(774.6,169.4),(772,183),(771,189),(751.6,189),(745,212),(746,225),(750.6,253),(751,293),(757,330),(763.4,378),(763.4,470),(764.6,500),(763,528),(759,548),(757,553),(747,561),(743,562),(741,561),(738.6,557),(720,576),(690,605),(650,643.5),(647,642),(640,647),(633,653),(628,660),(622,659.5),(616,653),(611,651),(605,655),(607,659),(613,668),(611,671),(603,666),(585,645),(585,640),(605,620),(626,598.5),(622,595),(606,594.5),(598,602),(585,616),(577,627),(530,670),(520,680),(470,731),(456,743),(430,768),(404,796),(408,801),(414,798),(445,769),(450,765),(456,765),(460,767),(470,777),(486,793),(483,794),(477,792),(470,786),(466,788),(466,794),(473,801),(474,808),(462,818),(430,850),(400,878),(392,884),(386,888),(300,980),(236,1062),(232,1090),(-9,1090)]
    B=[(528,683),(541,696),(546,697.4),(557,698),(552,700),(541,701),(532,706),(520,716.5),(517,718.6),(512,716),(507.5,709),(508,703),(514,696)]     # through the bracket
    C=[(1182,253.4),(1191,253.4),(1183.4,286),(1181.6,288)]
    poly0=poly(P.shape,A,B,C)
    # where the frame is dark let the picture say where it ends
    near=cv2.dilate((poly0>.5).astype(np.uint8),np.ones((9,9)))>0; far=cv2.erode((poly0>.5).astype(np.uint8),np.ones((9,9)))>0
    D=poly(P.shape,[(-9,-9),(664,-9),(664,20),(700,60),(0,520),(-9,520)],[(1214,-9),(1929,-9),(1929,500),(1240,130),(1210,40)],[(1380,725),(1929,1000),(1929,1090),(1500,1090)],[(-9,1090),(-9,700),(400,860),(420,870),(300,1090)],[(650,640),(735,558),(745,640),(660,680)],[(400,900),(480,815),(470,800),(440,790),(380,850)])>.5
    K=poly(P.shape,[(395,810),(395,785),(505,682),(527,676),(560,704),(545,720),(520,735),(470,775),(452,775),(420,808)])>.5
    seg=np.where(D&near&~far,(L>72),np.where(K&near&~far,L>104,poly0>.5)); seg[552:575,730:743]=(poly0>.5)[552:575,730:743]
    seg[726:739,452:466]=(poly0>.5)[726:739,452:466]; seg=cv2.morphologyEx(seg.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)))
    seg=cv2.morphologyEx(seg,cv2.MORPH_CLOSE,np.ones((3,3)))
    # alpha in the band round the edge, from the colours on either side
    def spread(ok,s=3.):
        w=cv2.GaussianBlur(ok.astype(np.float32),(0,0),s)[...,None]; return cv2.GaussianBlur(P*ok[...,None],(0,0),s)/np.maximum(w,1e-4),w[...,0]
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)); inn=cv2.erode(seg,k,borderValue=1); out=1-cv2.dilate(seg,k,borderValue=0)
    Bg,wb=spread(inn.astype(np.float32),2.2); Fg,wf=spread(out.astype(np.float32),2.2)
    d=Bg-Fg; c=(d**2).sum(-1); al=((P-Fg)*d).sum(-1)/np.maximum(c,1)
    soft=cv2.GaussianBlur(np.where(D|K,seg,poly0).astype(np.float32),(0,0),.7)
    conf=np.clip((np.sqrt(c)-40)/40,0,1)*(wb>.02)*(wf>.02); al=np.clip((np.clip(al,0,1)-.06)/.88,0,1)
    al=np.where((inn>0),1,np.where(out>0,0,al*conf+soft*(1-conf))).astype(np.float32)
    F=np.where((al<.98)[...,None]&(al>.02)[...,None],np.clip((P-al[...,None]*Bg)/np.maximum(1-al[...,None],.25),0,255),P); F=np.where((al>.6)[...,None],Fg,F)
    KEPT['W'], KEPT['F']=al,F.astype(np.float32); return KEPT['W'], KEPT['F']


def clean():
    """the sky and the clouds of the photo without glass, frame and words"""
    P=P0(); W0=outside()[0]; out=(W0<.97).astype(np.float32); out=cv2.dilate(out,np.ones((9,9))); rim=cv2.dilate(((bandA+posts)>.02).astype(np.float32),np.ones((5,5)))
    a=P/tint(); g=strokes(P,poly(sh,[(780,130),(1155,130),(1125,512),(805,512)]),7,2); g=np.maximum(g,poly(sh,[(800,274.6),(1132,274.6),(1132,281),(800,281)])); g=np.maximum(g,poly(sh,[(800,FOOT-2.5),(1132,FOOT-2.5),(1132,FOOT+2.5),(800,FOOT+2.5)]))
    return a,out,rim,g
def GLASS(a,out):
    '''the band at the horizon, inside the glass as it is beside it'''
    yy=np.arange(1080); i=np.median(a[:,812:1118],1); o=(np.median(a[:,620:738],1)+np.median(a[:,1245:1360],1))/2; f=cv2.GaussianBlur(np.clip(o/np.maximum(i,1),.8,1.2).astype(np.float32),(1,37),sigmaX=.01,sigmaY=6); r=np.clip(np.minimum((yy-236)/22,(345-yy)/28),0,1)[:,None]; f=1+(f-1)*r
    m=poly(sh,[(772,100),(1160,100),(1135,300),(1135,520),(800,520),(800,300)])[...,None]; return 1+(f[:,None]-1)*m
def clouds():
    P=P0(); a,out,rim,g=clean(); In=poly(sh,[(780,130),(1155,130),(1125,512),(805,512)])
    e=P[...,1]-(P[...,0]+P[...,2])/2; e=e-cv2.medianBlur(np.clip(e+128,0,255).astype(np.uint8),31).astype(np.float32)+128; g=np.maximum(g,cv2.dilate(((e>7)*(In>.5)).astype(np.float32),np.ones((5,5)))); g=np.maximum(g,poly(sh,[(900,212),(1012,212),(1012,222),(900,222)])); g=np.maximum(g,poly(sh,[(952,218),(967,218),(967,232),(952,232)]))
    g=cv2.dilate((g>.02).astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    f=cv2.inpaint(np.clip(a,0,255).astype(np.uint8),(g>.02).astype(np.uint8),3,cv2.INPAINT_NS).astype(np.float32); f=cv2.GaussianBlur(f,(0,0),1.6); a=lay(a,f,cv2.GaussianBlur(g,(0,0),1.))
    # the colour round a stroke is spoilt by the jpeg for some pixels more
    near=cv2.dilate(g,np.ones((17,17))); y=a@np.array([.3,.59,.11],np.float32); c=a-y[...,None]; k=(1-g)*(1-np.maximum(out,rim)); far=np.where(near>0,0,k); q=lambda m,s:cv2.GaussianBlur(c*m[...,None],(0,0),s)/np.maximum(cv2.GaussianBlur(m,(0,0),s),1e-3)[...,None]
    a=lay(a,y[...,None]+q(np.clip(far+.02*k,0,1),7),cv2.GaussianBlur(near,(0,0),4)*In)
    a=a*GLASS(a,out)
    big=cv2.dilate(out,np.ones((11,11)))*(1-poly(sh,[(735,30),(1240,30),(1240,480),(1125,512),(805,512),(735,480)])); h=(np.maximum(np.maximum(out,rim),big)>.02).astype(np.float32); s=.5; k=1-h; sm=cv2.resize(a*k[...,None],None,fx=s,fy=s,interpolation=cv2.INTER_AREA)/np.maximum(cv2.resize(k,None,fx=s,fy=s,interpolation=cv2.INTER_AREA),.01)[...,None]; hs=(cv2.resize(h,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)>.5).astype(np.float32)
    narrow=hs*poly(hs.shape,[(360,20),(610,20),(625,285),(362,285)]); sm=heal(sm,narrow,ban=hs*(1-narrow),b=14,reach=(90,4),seed=3,least=.45)
    sm=heal(sm,hs*(1-narrow),b=64,reach=(700,24),seed=4,least=.5,colour=16,seam=30,step=30,spread=1.02,keep=2)
    big=cv2.resize(sm,(1920,1080),interpolation=cv2.INTER_CUBIC); B=poly(sh,[(735,30),(1240,30),(1240,480),(1125,512),(805,512),(735,480)],soft=2); m1=np.clip(cv2.GaussianBlur(cv2.dilate(h,np.ones((3,3))),(0,0),1.5)*1.5,0,1); m2=np.clip(cv2.GaussianBlur(cv2.dilate(h,np.ones((17,17))),(0,0),8)*1.6,0,1); return lay(a,big,np.maximum(m1,m2*(1-B)))


def high(X0=-430,X1=2340,Y0=-200,Y1=1470,per=.84):
    """the clouds the photo flies over, and more of them past its edges"""
    a=clouds(); # the haze at the horizon: its colour as beside the glass, row by row, for the green words spoilt it
    lum=np.array([.3,.59,.11],np.float32); y=a@lum; ch=a-y[...,None]; o=(np.median(ch[:,600:735],1)+np.median(ch[:,1245:1380],1))/2; o=cv2.GaussianBlur(o.astype(np.float32),(1,19),sigmaX=.01,sigmaY=3); rr=np.arange(1080); w=np.clip(np.minimum((rr-238)/14,(338-rr)/18),0,1)[:,None]*poly(sh,[(765,200),(1195,200),(1195,360),(765,360)],soft=14)*.85; a=lay(a,y[...,None]+o[:,None],w.astype(np.float32))
    # and its light evened out across, or the edges of the frame that was there show
    b=a.copy(); q=cv2.GaussianBlur(a,(0,0),sigmaX=45,sigmaY=1.2); f=np.clip(np.minimum((rr-250)/10,(326-rr)/14),0,1)[:,None]*poly(sh,[(765,200),(1215,200),(1215,360),(765,360)],soft=16)*.75; a=lay(a,q,f.astype(np.float32))
    a[0:12,625:690]=a[12:13,625:690]
    E=lambda x,y,rx,ry,s:poly(sh,np.stack([x+rx*np.cos(np.linspace(0,2*np.pi,40)),y+ry*np.sin(np.linspace(0,2*np.pi,40))],1),soft=s)
    for (x,y,rx,ry,dx,dy,s) in ((1185,740,80,140,300,20,34),(1000,560,70,40,300,30,16),(1010,840,230,70,560,-90,40),(620,600,70,50,-200,60,22),(1180,440,62,105,190,-6,24),(1240,960,330,130,330,-190,60),(560,960,300,110,900,-240,60)): a=lay(a,np.roll(a,(-dy,-dx),(0,1)),E(x,y,rx,ry,s))
    # past the edges of the photo: more of its clouds, from another side of it
    oy,ox=np.mgrid[Y0:Y1,X0:X1].astype(np.float32); G=lambda x,y:cv2.remap(a,np.clip(x,2,1917).astype(np.float32),np.clip(y,3,1076).astype(np.float32),cv2.INTER_LINEAR); st=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1)); wob=cv2.resize(np.random.default_rng(3).normal(0,1,(14,22)).astype(np.float32),(X1-X0,Y1-Y0),interpolation=cv2.INTER_CUBIC)*45
    fold=lambda v,l:l-np.abs(np.mod(v,2*l)-l); y1=np.maximum(oy,3); x1=np.where(ox<2,4-ox,ox)
    mid=G(x1,y1); w0=st((60+wob*.6-oy)/110)*0; left=G(ox+1920-70,np.maximum(y1,3)); right=G(ox-560,y1)
    out=lay(mid,left,st((-20+wob*.6-ox)/110)); out=lay(out,right,st((ox-1850+wob)/140)); low=G(1270+fold(ox*.8+300,620),1000-np.abs(fold(oy-1000,760)-0)*.5); low=G(1270+fold(ox*.8+300,620),1010-fold((oy-1000)*.8,400)); out=lay(out,low,st((oy-1010+wob)/140))
    top=G(fold(ox+640,1900)+8,30+np.abs(oy-34)/1.2); out=lay(out,top,st((66+wob*.5-oy)/66)) 
    KEPT['high']=out=cv2.resize(out,(round((X1-X0)*per),round((Y1-Y0)*per)),interpolation=cv2.INTER_AREA); sheet('hud-high',[('high',out,ones(out),((957-X0)*per,(278-Y0)*per))],86)


def frame():
    """the edge of the frame and the rims of the glass, to lie over what is outside"""
    P=P0(); W0,F=outside(); F=F.copy()
    F[272:283,797:808]=F[284:285,797:808]; F[272:283,1123:1134]=F[284:285,1123:1134]
    o1=(W0>.01).astype(np.uint8); k=np.ones((3,3),np.uint8); clip=cv2.GaussianBlur((cv2.dilate(o1,k,iterations=2)*255),(0,0),1.5); clip=(clip>110).astype(np.uint8); near=cv2.dilate(o1,k,iterations=6)
    A=(1-W0)*near
    bg=clouds(); x=np.arange(1920); thinTop=np.clip(np.minimum((x-872)/20,(1062-x)/20),0,1)[None]; al=np.clip(bandA*(.55+.33*thinTop),0,1); al=np.maximum(al,posts*.86); al=cv2.GaussianBlur(al.astype(np.float32),(0,0),.45)*W0
    C=np.clip((P-(1-al[...,None])*bg)/np.maximum(al,.2)[...,None],0,255); tot=A+al*(1-A); col=(F*A[...,None]+C*(al*(1-A))[...,None])/np.maximum(tot,1e-3)[...,None]; col=np.where((tot<.02)[...,None],P,col)
    R=dict(canL=(0,0,680,470),canR=(1205,0,715,445),glassF=(735,50,505,525),dashL=(225,545,510,535),dashR=(1240,545,495,535)); H=1080; o=np.zeros((2160,1920,3),np.float32); o[:H]=col; o[H:]=(tot*255)[...,None]; write('hud-frame',o,93)
    for n,r in R.items(): SPRITES[n]={'photo':'hud-frame','mask':{'rect':list(r)},'feather':0,'matte':[0,H],'pivot':[0,0]}


def dials():
    """the faces under it with their hands and figures taken off, and below them the switches in the positions the photo does not have, brought over from the photo ftop"""
    P=P0(); a=P.copy()
    def fill(m,ink,noise=1.2):
        nonlocal a; r=np.random.default_rng(1).normal(0,noise,sh[:2]).astype(np.float32)[...,None]; a=lay(a,np.array(ink,np.float32)+cv2.GaussianBlur(r,(0,0),.7)[...,None],cv2.GaussianBlur(m,(0,0),.6))
    R=lambda x,y,w,h:poly(sh,[(x,y),(x+w,y),(x+w,y+h),(x,y+h)])
    E_=lambda x,y,rx,ry:poly(sh,np.stack([x+rx*np.cos(np.linspace(0,2*np.pi,60)),y+ry*np.sin(np.linspace(0,2*np.pi,60))],1))
    # airspeed
    BK=(17,15,15)
    def line(p,w,ink,al=1.):
        nonlocal a; a=lay(a,np.zeros(sh,np.float32)+np.array(ink,np.float32),curve(sh,p,1 if w<=1 else 2)*al)
    fill(np.maximum(curve(sh,[(503.4,1009),(496.6,1037)],7),curve(sh,[(495,1042),(491.8,1058)],6)),BK); line([(488.9,1053),(487.8,1057.6)],1,(165,163,155)); line([(492.6,1053.6),(491.8,1058.2)],1,(165,163,155))
    # altimeter: the hand and the figures
    fill(curve(sh,[(622.6,1038.6),(622.4,1056)],7),BK); fill(R(597.5,1000,51.5,11.4),(20,17,16))
    # climb, N, Tt7
    fill(curve(sh,[(598.4,922),(598.8,935)],6),BK); fill(R(604.6,906.6,7.2,26),BK); fill(curve(sh,[(1381,878.3),(1407,876.5)],5),BK); fill(R(1366.4,898.4,22.4,14.2),(17,16,15)); fill(R(1387,898,4.6,3.6),(17,16,15)); fill(curve(sh,[(1368,973.5),(1392,947.2)],6),BK); line([(1376.4,951.8),(1381,951.8),(1378.4,958.6)],1,(120,118,114),.9)
    # the main horizon: the triangle at its foot
    fill(poly(sh,[(715,924.6),(727,924.6),(723,933),(719,933)]),(19,18,20))
    # HSI: compass card, hands, figures, flags
    x,y=1221.5,1026; ring=np.clip(E_(x,y,67.5,63.2)-E_(x,y,41.5,38.6),0,1); fill(ring,(20,17,17)); need=np.maximum.reduce([curve(sh,[(1236.5,984),(1203,1062)],25),R(1165,1023.6,112,7.5),R(1184,992,66,15.5),R(1184,1010,50,4),R(1185,1026,24,7),R(1229,1026,20,7),R(1210,1035.5,18,9.5)]); fill(need*E_(x,y,46,43),(19,18,18))
    top=poly(sh,[(1205,960),(1238,960),(1232,972),(1212,972)]); a=lay(a,P,cv2.GaussianBlur(poly(sh,[(1210.5,960.4),(1234,960.4),(1226.5,966),(1224.6,971.4),(1219.6,971.4),(1217.4,966)]),(0,0),.6))
    # the ring and the cross of the warning scope: the glass round them, carried on across
    x,y=1232.3,824.5; far=(E_(x,y,58,57)-E_(x,y,40,39))>.99; far[:,:1192]=False; far[780:812,:1204]=False; g=av.skyfit(a,far,x,y,None,y-60,deg=(2,2)); g=g+cv2.GaussianBlur(np.random.default_rng(2).normal(0,1.2,sh[:2]).astype(np.float32),(0,0),.8)[...,None]; a=lay(a,g,cv2.GaussianBlur(E_(x,y,37.5,36.7),(0,0),1.2))
    # the red word on the decoy box is dark
    m=E_(1312,642,12.5,12.5); L=(a@np.array([.3,.59,.11],np.float32))[...,None]; dark=np.array([25,22,20],np.float32)+np.clip(L-60,0,60)*np.array([.2,.09,.07],np.float32); a=lay(a,dark,cv2.GaussianBlur(m,(0,0),1.5))
    # the switches in their other positions, from the photo ftop's own (tools/photos/m2000/ftop-levers.jpg), laid over this one
    V=rd(PHOTOS/'ftop-levers.jpg'); F=rd(ROOT/'assets/m2000/ftop-1.jpg')
    def fit(box,boxF):
        s=cv2.SIFT_create(4000,contrastThreshold=.01); u=lambda im:np.clip(im@np.array([.3,.59,.11]),0,255).astype(np.uint8); m1=np.zeros(sh[:2],np.uint8); m1[box[1]:box[3],box[0]:box[2]]=255; m2=np.zeros(sh[:2],np.uint8); m2[boxF[1]:boxF[3],boxF[0]:boxF[2]]=255
        k1,d1=s.detectAndCompute(cv2.createCLAHE(3).apply(u(P)),m1); k2,d2=s.detectAndCompute(cv2.createCLAHE(3).apply(u(F)),m2); q=[p for p,n in cv2.BFMatcher().knnMatch(d2,d1,k=2) if p.distance<.8*n.distance]
        A=np.float32([k2[p.queryIdx].pt for p in q]); B=np.float32([k1[p.trainIdx].pt for p in q]); M,i=cv2.estimateAffine2D(A,B,ransacReprojThreshold=1.5); return M
    M=fit((1025,815,1165,960),(1190,540,1430,800)); N=fit((550,825,640,960),(400,740,530,960))
    def piece(M,shift,box,centre):
        """one state of a switch: the photo ftop's, moved over this one and made as light as this photo is there"""
        T=np.vstack([M,[0,0,1]])@np.array([[1,0,0],[0,1,shift],[0,0,1.]]); w=cv2.warpAffine(V,T[:2],(1920,1080),flags=cv2.INTER_AREA); f=cv2.warpAffine(F,M,(1920,1080),flags=cv2.INTER_AREA); x,y,r=centre; n=(E_(x,y,r+5,r+5)-E_(x,y,r-1,r-1))>.5; gain=P[n].mean(0)/f[n].mean(0); return w*gain
    low=np.zeros(sh,np.float32); SP={}
    for id,M_,sf,(x,y,r),dx in (('hudAlt_zb',M,0,(1063.3,852.6,19),0),('hudAlt_selh',M,300,(1063.3,852.6,19),50),('radAltPower_test',M,0,(1062.6,930,19),100),('radAltPower_off',M,300,(1062.6,930,19),150),('spinSw_vrille',N,0,(578.6,861,11),200)):
        w=piece(M_,sf,None,(x,y,r)); q=np.roll(w,dx,1) if dx else w; b=R(x-26+dx,y-26,50,60)>.5; low[b]=q[b]; SP[id]=(x+dx,y,r,dx)
    write('hud-clean',np.vstack([a,low]),94)


if __name__ == '__main__':
    import pymupdf
    what = [a for a in sys.argv[2:] if a in ('ground', 'apron', 'plain', 'high', 'frame', 'dials')] or ['ground', 'apron', 'plain', 'high', 'frame', 'dials']
    for n in what: globals()[n](); print(n, flush=True)
    f = HERE / 'hud.json'; j = json.loads(f.read_text()); j['sprites'].update(SPRITES); rows = lambda d: ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in d.items())
    f.write_text('{\n "photo": "hud-1", "quality": %d,\n "faces": {\n%s\n },\n "sprites": {\n%s\n }\n}\n' % (j['quality'], rows(j['faces']), rows(j['sprites'])))
    if '--look' in sys.argv:
        for n, k in KEPT.items(): cv2.imwrite(f'{sys.argv[sys.argv.index("--look") + 1]}/{n}.png', np.clip(k * (255 if n == 'W' else 1), 0, 255).astype(np.uint8)[..., ::-1] if k.ndim > 2 else np.clip(k * 255, 0, 255).astype(np.uint8))
