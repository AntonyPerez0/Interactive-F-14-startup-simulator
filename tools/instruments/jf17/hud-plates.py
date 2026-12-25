#!/usr/bin/env python3
"""Cut what the HUD of the JF-17 looks out on from the DCS pictures of Chuck's guides: tools/photos/jf17/hud-*.jpg.

    python3 -I tools/instruments/jf17/hud-plates.py <folder with the guides' pdfs> [plates frame] [--look <folder>]
    half a minute; then tools/build-instruments.py --only jf17/hud. `frame` prints VIEW, the outline that hud.js has too.

The photo hud-1 flies at 10,430 ft, and the same photo is used parked, on the runway and on the approach. So hud.js lays other pictures behind the frame,
their horizon where the HUD has its own. They come from the photo itself, AJS-37_Viggen.pdf (picture 2247), AV-8B_Harrier.pdf (1069), L-39ZA_Albatros.pdf (936),
MiG-15bis.pdf (487, 539), and from plates made before: av8b/hud-plain (the plain of the Harrier) and m2000/hud-ground (concrete from close by).

- far: the photo's own sky and plain, without glass, frame and words. The clouds behind the glass were lost under them; the ones beside it stand there instead.
- land: fields, woods and villages from about 1650 ft. low: hills, a town and woods from 400 ft, and the edge of the woods as it is from the ground.
- ground: runway, grass, taxiway, concrete and the whole airfield as they are from straight above, so that hud.js can lay them down again as they look from any
  height and place. The number of the runway was 27: its 2 turned upside down makes the 5 of ours.
- frame: the edge of the frame, of the panel's cover and of the two sheets of glass, cut out of the photo, and the box behind the glass without the words on it.

`heal`, `strokes` and the rest that fills what was hidden are those of av8b/hud-plates.py. A plate is measured in pixels of hud-1, of which 29.2 are a degree.
"""
import importlib.util, json, pathlib, sys
import numpy as np, cv2

HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; PHOTOS = ROOT / 'tools/photos/jf17'; SPRITES, PICS, KEPT = {}, {}, {}
_s = importlib.util.spec_from_file_location('av', HERE.parent / 'av8b/hud-plates.py'); av = importlib.util.module_from_spec(_s); _s.loader.exec_module(av)
heal, strokes, poly, lay, thin = av.heal, av.strokes, av.poly, av.lay, av.thin
LUM = np.array([.3, .59, .11], np.float32); FULL = (1080, 1920, 3)
rd = lambda p: cv2.imread(str(p))[..., ::-1].astype(np.float32)
st = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1))
ones = lambda c: np.ones(c.shape[:2], np.float32)
up = lambda n, a, b: st((np.arange(n, dtype=np.float32) - a) / (b - a))
blur = lambda a, s, t=None: cv2.GaussianBlur(a.astype(np.float32), (0, 0), sigmaX=s, sigmaY=t or s)


def load(guide, number):
    """a picture of a guide, by its number in the pdf"""
    if (guide, number) not in PICS:
        d = pymupdf.open(str(pathlib.Path(sys.argv[1]) / f'{guide}.pdf')); p = pymupdf.Pixmap(d, number); p = pymupdf.Pixmap(pymupdf.csRGB, p) if p.colorspace.n != 3 or p.alpha else p
        PICS[guide, number] = np.frombuffer(p.samples, np.uint8).reshape(p.h, p.w, p.n)[..., :3].astype(np.float32)
    return PICS[guide, number].copy()


# ---------------------------------------------------------------- the photo itself
P0 = lambda: rd(ROOT / 'assets/jf17/hud-1.jpg')
# the two sheets of glass: the near one is all of it, the far one ends at y 376. How much of each colour comes through
NEAR = [(570, 100), (729, 35), (1206, 35), (1367, 100), (1346, 225), (1240, 380), (1226, 716), (728, 716), (695, 380), (598, 225)]
FAR = [(640, 119), (773, 66), (1165, 66), (1301, 119), (1291, 175), (1252, 376), (693, 376), (650, 175)]
T1, T2 = np.array([.79, .845, .925], np.float32), np.array([.87, .905, .97], np.float32)
RIMS = [([(566, 98), (728, 32.2), (1207, 32.2), (1370, 98)], 8), ([(638, 118), (772.5, 64), (1166, 64), (1303, 118)], 6), ([(567, 97), (600, 222)], 9), ([(1370, 97), (1340, 222)], 9), ([(638, 117), (652, 175)], 6), ([(1303, 117), (1291, 175)], 6)]
HARD = [(706, 625), (735, 632), (775, 660), (795, 676), (950, 676), (950, 640), (955, 618), (975, 606), (995, 618), (1002, 640), (1002, 676), (1052, 676), (1056, 660), (1070, 656), (1086, 664), (1090, 676), (1115, 676), (1115, 664), (1138, 664), (1138, 676), (1160, 680), (1185, 650), (1210, 634), (1236, 636), (1240, 770), (700, 770)]


COVER_L = [(-9, 882), (0, 876.6), (17, 862.5), (50, 840), (80, 824.5), (128, 798.6), (146, 793.6), (165, 791.6), (190, 792.4), (205, 790.6), (240, 779.4), (270, 768), (310, 748.6), (350, 734.4), (376, 726.8), (400, 725.6), (560, 724), (646, 727), (648, 733), (643, 736), (647, 752), (643, 775), (560, 1080), (-9, 1080)]
COVER_R = [(1929, 868), (1919, 862), (1890, 843), (1850, 819), (1815, 802), (1795, 796.4), (1770, 795.4), (1745, 794.4), (1700, 772), (1640, 751.6), (1585, 733.4), (1568, 731), (1540, 730.4), (1352, 729.6), (1298.6, 729), (1299, 734), (1311, 742), (1312, 775), (1400, 1080), (1929, 1080)]


def curve(pts, w, shape=FULL):
    m = np.zeros(shape[:2], np.uint8); cv2.polylines(m, [np.round(np.array(pts, float) * 16).astype(np.int32)], False, 255, w, cv2.LINE_AA, 4); return m.astype(np.float32) / 255


def outside():
    """how much of each pixel is what lies outside: all that is light, but for the top of the panel's cover"""
    if 'W' in KEPT: return KEPT['W']
    P = P0(); L = P @ LUM; cover = poly(FULL, COVER_L, COVER_R, [(1299, 742), (1316, 742), (1316, 775), (1299, 775)]) > .5
    dark = np.where((np.arange(1920) < 960)[None], cv2.GaussianBlur(P[..., 2] - P[..., 0], (0, 0), 1.2) < 9, cv2.GaussianBlur(L, (0, 0), .6) < 62); inner = cv2.erode(cover.astype(np.uint8), np.ones((13, 13)), borderValue=1) > 0; yx = np.mgrid[0:1080, 0:1920]; cover = inner | cover & (dark | (yx[1] < 212) & (yx[0] > 784) | (yx[1] > 600) & (yx[1] < 1352))      # at its edge the picture says where it ends, but for the light on its left rim
    m = ((L > 76) & ~cover).astype(np.uint8); n, lab, s, _ = cv2.connectedComponentsWithStats(m, connectivity=4)
    keep = np.isin(lab, [i for i in range(1, n) if s[i, 4] > 1500 and s[i, 1] < 700]); keep |= poly(FULL, [(660, 28), (1300, 28), (1360, 95), (1300, 130), (1296, 160), (1210, 640), (730, 640), (645, 160), (640, 130), (575, 95)]) > .5
    struts = poly(FULL, [(632, 155), (667, 155), (694, 318), (694, 366), (704, 378), (696, 380), (706, 594), (712, 614), (706, 620), (706, 775), (555, 775), (550, 290), (567, 172), (617, 172), (629, 180)], [(1276, 154), (1310, 154), (1318, 180), (1326, 170), (1362, 170), (1390, 290), (1350, 775), (1232, 775), (1232, 612), (1236, 596), (1243, 378), (1238, 376), (1249, 362), (1248, 318)]) > .5
    keep &= ~(struts & (L < 76)); keep &= ~(poly(FULL, HARD) > .5) | (L > 76); rim = np.zeros(FULL[:2], np.float32)
    for pts, w in RIMS: rim = np.maximum(rim, curve(pts, w))
    keep |= (rim > .1) & ((np.arange(1080) < 154)[:, None] | (np.arange(1080) < 172)[:, None] & (np.abs(np.arange(1920) - 968) > 350)[None])
    keep &= ~(poly(FULL, [(578.5, 172), (617, 172), (622, 184), (640, 225), (565, 225)], [(1326, 170), (1362, 170), (1374, 225), (1310, 225), (1319, 184)]) > .5)
    keep[660:677, 888:948] = keep[660:677, 1004:1050] = True; keep[677:692, 880:958] = keep[677:692, 1002:1056] = False; keep = cv2.morphologyEx(keep.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3))); KEPT['W0'] = keep; KEPT['W'] = blur(keep, .6); return KEPT['W']


def words(P):
    """the green on the glass"""
    ex = P[..., 1] - (P[..., 0] * .35 + P[..., 2] * .65); l = np.stack([cv2.medianBlur(np.clip(ex + 128, 0, 255).astype(np.uint8), 31)], -1)[..., 0].astype(np.float32) - 128
    s = ((ex - l) > 6).astype(np.uint8) * (poly(FULL, [(735, 78), (1230, 78), (1230, 700), (735, 700)]) > .5); s = cv2.morphologyEx(s, cv2.MORPH_OPEN, np.ones((2, 2)))
    return cv2.dilate(s, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))).astype(np.float32)


def tint():
    t = np.ones(FULL, np.float32); a, b = poly(FULL, NEAR), poly(FULL, FAR); return t * (1 - a[..., None] * (1 - T1)) * (1 - b[..., None] * (1 - T2))


def clear():
    """the photo without glass, frame and words, down to y 800"""
    if 'clear' in KEPT: return KEPT['clear']
    P = P0(); W = outside(); g = words(P); a = P / tint(); yy, xx = np.mgrid[0:1080, 0:1920].astype(np.float32); glass = poly(FULL, NEAR) > .5
    rim = np.zeros(FULL[:2], np.float32)
    for pts, w in RIMS: rim = np.maximum(rim, curve(pts, w + 5))
    rim = np.maximum(rim, poly(FULL, [(684, 300), (704, 300), (707, 360), (716, 360), (716, 386), (708, 386), (722, 580), (722, 640), (690, 640)], [(1262, 300), (1238, 300), (1234, 360), (1232, 386), (1234, 390), (1222, 580), (1222, 640), (1262, 640)])); rim *= yy < 720
    frame = cv2.dilate((W < .97).astype(np.float32), np.ones((9, 9))); free = (frame < .02) & (rim < .02)
    # the words: their strokes from what is round them, and the colour of a wider patch from further out, as the jpeg has let it run
    g = cv2.dilate(g, np.ones((3, 3))) * free; wide = g * (yy > 262); a = thin(a, g * (yy <= 262), 4); near = cv2.dilate(g, np.ones((21, 21))); y = (a @ LUM)[..., None]; c = a - y; k = (free & (near < .02)).astype(np.float32); c = lay(c, (blur(c * k[..., None], 9) + .05 * blur(c * k[..., None], 40)) / np.maximum(blur(k, 9) + .05 * blur(k, 40), 1e-3)[..., None], blur(near, 3) * glass); a = y + c
    box = np.s_[250:700, 716:1240]; a[box] = av.flat(a[box], wide[box], ban=(1 - free[box]).astype(np.float32), sx=24, sy=6, b=12, reach=(110, 4), seed=7, least=.35, seam=3)
    a = a + blur(np.random.default_rng(2).normal(0, 2.6, FULL[:2]), .8)[..., None] * (g * (yy <= 262))[..., None]
    # the glass is greener in its middle than at its sides, and what is beside it says how light it has to be
    ok = glass & free; low = av.level(a, ok, 60, 14); side = (frame < .02) & ~cv2.dilate(glass.astype(np.uint8), np.ones((9, 9))).astype(bool); ref = av.level(a, side, 260, 7); f = blur((ref + 6) / (low + 6), 30, 9)
    m = cv2.erode(glass.astype(np.float32), np.ones((3, 3))) * np.clip((yy - 196) / 34, 0, 1); mean = f.mean(2, keepdims=True); a = lay(a, a * (f / mean) * (1 + (mean - 1) * .85), m)
    # the corners behind the canopy's bow: a clear sky, row by row what it is beside them. And the same sky says what colour it has through the glass, where it is not cloud
    bow = frame * (yy < 300) * ((xx < 540) | (xx > 1400)); clean = a.copy()
    lft = blur(np.median(a[:300, 430:545], 1)[:, None], .01, 4)[:, 0]; at = lambda y, x0, x1: np.median(a[y - 3:y + 4, x0:x1].reshape(-1, 3), 0) - lft[y]; t = np.clip((np.arange(300) - 84) / 156, 0, 1)[:, None]; right = lft + at(84, 1560, 1660) * (1 - t) + at(240, 1400, 1800) * t      # the sky at the right as it would be without its clouds: it gets lighter as on the left
    for y in range(0, 300):
        l, r = np.flatnonzero(bow[y, :540] > .02), np.flatnonzero(bow[y, 1400:] > .02)
        if len(l): clean[y, :l[-1] + 40] = np.median(a[y, l[-1] + 40:l[-1] + 90], 0)
        if len(r): clean[y, 1400 + r[0] - 40:] = np.median(a[y, 1400 + r[0] - 90:1400 + r[0] - 40], 0) if y < 84 else right[y]
    a = lay(a, blur(clean, 1.5, 9), np.clip(blur(cv2.dilate(bow, np.ones((61, 61))), 22) * 1.15, 0, 1)); frame = frame * (1 - bow)
    blue = np.median(a[:, 420:545], 1) * .5 + np.median(a[:, 1230:1290], 1) * .5; blue = blur(np.where((np.arange(1080) < 250)[:, None], blue, blue[249]), .01, 6)[:, None]; n = blur(a, 2.5); L = (a @ LUM)[..., None]; L = np.where((L > 200) & glass[..., None], 200 + (L - 200) * .35, L)
    q = np.clip((n[..., 2:] - n[..., :1]) / np.maximum(blue[..., 2:] - blue[..., :1], 14), 0, 1) ** 1.3; hue = blue / (blue @ LUM)[..., None] * q + np.array([.99, .998, 1.035], np.float32) * (1 - q); a = lay(a, L * hue / (hue @ LUM)[..., None], blur(glass, 1.5) * np.clip((268 - yy) / 26, 0, 1))
    hole = np.maximum(frame, rim); hole[1000:] = 1; big = hole * ((yy > 636) & (xx > 700) & (xx < 1240) | (yy > 720)); narrow = hole * (big < .02); top = narrow * (yy < 247); fill = av.level(a, hole < .02, 26, 6) + blur(np.random.default_rng(4).normal(0, 2, FULL[:2]), .8)[..., None]; a = lay(a, fill, np.clip(blur(cv2.dilate(top, np.ones((5, 5))), 2) * 1.3, 0, 1)); narrow = narrow * (yy >= 247)
    s = .5; dn = lambda v: cv2.resize(v, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); k = 1 - np.maximum(narrow, big); sm = dn(a * k[..., None]) / np.maximum(dn(k), .01)[..., None]; hn, hb = (dn(narrow) > .02).astype(np.float32), (dn(big) > .02).astype(np.float32)
    sm = av.flat(sm, hn, ban=hb, sx=60, sy=6, b=22, reach=(230, 4), seed=3, least=.4); do = hb.copy(); do[430:] = 0; sm = av.flat(sm, do, ban=hb * (1 - do), sx=80, sy=10, b=30, reach=(420, 22), seed=5, least=.4)
    fine = cv2.resize(sm, (1920, 1080), interpolation=cv2.INTER_CUBIC); h = np.maximum(narrow, big); a = lay(a, fine, np.clip(blur(cv2.dilate(h, np.ones((3, 3))), 1.6) * 1.5, 0, 1)); # what is left of the clouds behind the glass is smeared; the ones beside it, turned over and larger, stand there instead
    sky = [np.median(a[:262, 430:545], 1)]; t = np.clip((xx[:262] - 487) / 774, 0, 1)[..., None]; S = blur(sky[0][:, None], .01, 5) * (1 - t) + blur(right[:262, None], .01, 5) * t; S = S + blur(np.random.default_rng(9).normal(0, 1.4, (262, 1920)), .8)[..., None]
    cover = st((xx[:262] - 556) / 40) * st((1262 - xx[:262]) / 40) * st((253 - yy[:262]) / 12); o = lay(a[:262], S, cover.astype(np.float32))
    for (x0, x1, y0, y1), zoom, flip, X, Yb in (((1524, 1836, 84, 240), .95, 1, 640, 212), ((1524, 1836, 84, 240), .62, 0, 1010, 236)):
        q = a[y0:y1, x0:x1]; h, w = q.shape[:2]; bl = q[..., 2] - q[..., 0]; base = right[y0:y1, None]; d = base[..., 2] - base[..., 0]; al = st((d - blur(bl, 1)) / np.maximum(d * .5, 7) - .1)      # only what is whiter than the sky in its row
        e = st(np.minimum(np.arange(w), np.arange(w)[::-1]) / 74)[None] * st(np.minimum(np.arange(h), np.arange(h)[::-1]) / 26)[:, None]; q = (q - base) * (al * e)[..., None]; q = cv2.resize((q[:, ::-1] if flip else q).astype(np.float32), None, fx=zoom, fy=zoom, interpolation=cv2.INTER_CUBIC); top = Yb - q.shape[0]; o[top:Yb, X:X + q.shape[1]] += q
    a[:262] = o; m = np.maximum(near * glass, (xx > 600) & (xx < 716) | (xx > 1236) & (xx < 1330)) * st((yy - 240) / 8) * st((306 - yy) / 14); a = lay(a, blur(a, 24, 1.1), np.clip(blur(m, 5), 0, 1).astype(np.float32)); KEPT['clear'] = a; return a


# ---------------------------------------------------------------- the land. A plate is measured in pixels of hud-1, of which 29.2 are a degree, from straight ahead on the horizon; `per` of them go to one of the file
def warp(a, x0, y0, w, h, per, cx, cy, zoom=1., turn=0.):
    """a picture laid into a plate that begins at x0, y0: its point cx, cy comes to 0, 0, zoomed and turned"""
    y, x = np.mgrid[0:round(h * per), 0:round(w * per)].astype(np.float32); x, y = (x + .5) / per + x0, (y + .5) / per + y0; c, q = np.cos(np.radians(turn)) / zoom, np.sin(np.radians(turn)) / zoom
    if zoom * per < .8: a = blur(a, .4 / (zoom * per))
    return cv2.remap(a, (x * c - y * q + cx).astype(np.float32), (x * q + y * c + cy).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def land():
    """fields, trees and villages from 1650 ft: AJS-37 page 312, and what lies far off, from the plain of the AV-8B's own HUD (its page 458)"""
    per, W, Y0, Y1 = .7, 2628, -40, 640; H = Y1 - Y0; 
    v = load('AJS-37_Viggen', 2247); jet = poly(v.shape, [(880, 600), (900, 500), (930, 430), (1090, 430), (1250, 340), (1330, 0), (1480, 0), (1500, 250), (1590, 250), (1600, 420), (1870, 440), (1870, 480), (1770, 500), (1780, 545), (1610, 560), (1590, 600), (1350, 612), (1330, 595), (1270, 600), (1280, 650), (1200, 668), (1030, 672), (1010, 640), (900, 636)])
    v = av.flat(v, jet * (np.arange(v.shape[0])[:, None] > 440), ban=jet * (np.arange(v.shape[0])[:, None] <= 440), sx=90, sy=10, b=44, reach=(900, 26), seed=4, least=.4)
    A = warp(v, 0, Y0, W, H, per, 575, 392, turn=-2.5)
    b = rd(ROOT / 'tools/photos/av8b/hud-plain.jpg')[8:767, 8:1456]; B = warp(b, 0, Y0, W, H, per, 1325 - 2628 / 1.232, 198, zoom=1.232); F = warp(b, 0, Y0, W, H, per, 60, 198, zoom=1.232)
    h, w = A.shape[:2]; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); px = lambda y: round((y - Y0) * per); e = 704
    B[:, :e] = B[:, 2 * e - 1:e - 1:-1]                                      # what is further left is the same again, turned over; mostly it is hidden by the other picture
    wob = blur(np.random.default_rng(8).normal(0, 1, (h, w)), 16); wob = wob / wob.std()
    ra, rb = np.median(A[:, 10:880], 1), np.median(B[:, 780:], 1); f = lambda v: blur(v[:, None], .01, 14)[:, 0]; k = up(h, px(70), px(150))[:, None]; mid = f(ra) * .62 + f(rb) * .38; A = A + ((mid - f(ra)) * k)[:, None]; B = B + ((mid - f(rb)) * k)[:, None]
    B = lay(B, (B - mid[:, None]) * .86 + mid[:, None], k * np.ones((1, w), np.float32))
    m = st((yy - px(96) - wob * 7 - np.abs(xx - 450) * .02) / 34) ; cost = np.abs(blur(A - B, 1.5)).sum(2) + np.abs(np.arange(w) - 800)[None] * .25; x0, x1 = 716, 890; c = cost[:, x0:x1].copy()       # where the one passes into the other: the way along which they differ least
    for y in range(1, h): p = np.pad(c[y - 1], 2, constant_values=1e9); c[y] += np.min([p[i:i + x1 - x0] for i in range(5)], 0)
    way = np.zeros(h, int); way[-1] = c[-1].argmin()
    for y in range(h - 2, -1, -1): l = max(0, way[y + 1] - 2); way[y] = l + c[y, l:way[y + 1] + 3].argmin()
    m = m * np.clip((way[:, None] + x0 - xx) / 9 + .5, 0, 1); o = lay(B, A, m.astype(np.float32)); mist = 1 - up(h, px(0), px(120))[:, None, None]; l = (o @ LUM)[..., None]; o = o * (1 - mist) + ((l - 200) * .8 + np.array([146, 165, 178], np.float32)) * mist; al = (up(h, px(-4), px(26)) * (1 - up(h, h - 34, h - 2)))[:, None] * ones(o); KEPT['land'] = o
    return ('land', o, al, (W / 2 * per, -Y0 * per))


HY, HC = 150, 130.                                                            # the horizon of the low picture, and how many metres up it was taken


def low():
    """hills, a town, woods and fields as they are from 400 ft: AV-8B page 103, over the airplane in it"""
    a = load('AV-8B_Harrier', 1069); per, Y0, Y1 = .8, -146, 112; W = 2628; H, w = a.shape[:2]
    sky = np.median(a[2:20, 420:1000].reshape(-1, 3), 0); hill = (a[..., 2] < 194) & (a[..., 2] - a[..., 0] > 40)
    ridge = np.interp(np.arange(w), [0, 60, 150, 200, 260, 300, 380, 500, 575, 660, 760, 840, 880, 905, 930, 952, 1000, 1040, 1070, 1110, 1190, 1215, 1255, 1330, 1400, 1520, 1600, 1640, 1690, 1760, 1830, 1880, 1919], [138, 141, 150, 146, 148, 138, 127, 118, 125, 113, 107, 98, 95.5, 97, 94.5, 97, 88.5, 82.5, 83, 74, 57, 63, 60, 54, 41, 34, 19, 17, 29, 20, 10, 13, 10])
    lum = blur(a @ LUM, 1.6); g = lum[1:] - lum[:-1]                          # where it gets dark from one row to the next, near that line
    for x in [*range(880), *range(1070, w)]: r = int(ridge[x]); y0 = max(1, r - 7); ridge[x] = y0 + np.argmin(g[y0:r + 8, x])
    ridge = cv2.GaussianBlur(cv2.medianBlur(ridge.astype(np.float32)[None], 5), (0, 0), 1.2)[0]; yy, xx = np.mgrid[0:H, 0:w].astype(np.float32); m = np.clip(yy - ridge[None] - .4, 0, 1)
    jet = poly(a.shape, [(1200, 330), (1300, 262), (1370, 252), (1440, 262), (1540, 330)], [(790, 300), (880, 300), (880, 420), (790, 420)]); a = heal(a, jet, ban=(yy > 330).astype(np.float32), b=26, reach=(420, 8), seed=3, least=.4)
    A, M = warp(a, 0, Y0, W, Y1 - Y0, per, 0, HY), warp(np.repeat(m[..., None], 3, 2).astype(np.float32), 0, Y0, W, Y1 - Y0, per, 0, HY)[..., 0]; e = round(1918 * per); n = A.shape[1] - e
    for v in (A, M): v[:, e:] = v[:, e - 1:e - 1 - n:-1]
    h = A.shape[0]; yl = np.arange(h, dtype=np.float32)[:, None]; wb = blur(np.random.default_rng(12).normal(0, 1, A.shape[:2]), 14, 5); wb = wb / wb.std(); al = np.clip(M, 0, 1) * (1 - st((yl - (h - 40) - wb * 9) / 34)); KEPT['low'] = A * al[..., None] + (1 - al[..., None]) * 255
    return ('low', A, al.astype(np.float32), (W / 2 * per, -Y0 * per))


# ---------------------------------------------------------------- the ground from straight above: X metres right of the middle of the runway, Z on from its beginning
GREY = np.array([146, 147, 143], np.float32); GRASS = np.array([112, 113, 66], np.float32)


def above(a, xv, yh, h, X0, X1, Z0, Z1, kx, kz, f=1660, ss=3, lean=0., mid=0.):
    """flat ground as it looks from straight above, Z1 at the top: the lines along the runway meet at xv, yh, and the camera is h metres up. `lean`: how much the lines across go up to the right, for it does not look quite along it"""
    w, H = round((X1 - X0) * kx), round((Z1 - Z0) * kz); X, Z = X0 + (np.arange(w * ss) + .5) / kx / ss, Z1 - (np.arange(H * ss) + .5) / kz / ss; y = f * h / (Z[:, None] + lean * (X[None] - mid)); u = xv + X[None] * (y / h); v = yh + y
    o = cv2.remap(a, u.astype(np.float32), v.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); ok = ((u > 1) & (u < a.shape[1] - 2) & (v < a.shape[0] - 2)).astype(np.float32)
    return cv2.resize(o, (w, H), interpolation=cv2.INTER_AREA), cv2.resize(ok, (w, H), interpolation=cv2.INTER_AREA) > .99


def even(a, s, keep=None):
    """slow changes of light out of it"""
    m = ones(a) if keep is None else keep.astype(np.float32); b = lambda v: cv2.GaussianBlur(v, (0, 0), s, borderType=cv2.BORDER_REFLECT); l = b(a * m[..., None]) / np.maximum(b(m), 1e-3)[..., None]; return a * (np.median(l, (0, 1)) / np.maximum(l, 1))


def loop(a, n):
    """its first n rows go over into what follows the last ones, so that it can be laid end to end"""
    h = a.shape[0] - n; t = st(np.linspace(0, 1, n, dtype=np.float32))[:, None, None]; o = a[:h].copy(); o[:n] = a[h:h + n] * (1 - t) + a[:n] * t; return o


def quilt(a, ok, H, W, radii, seed, into):
    """a piece that can be laid side by side for ever, of round scraps of `a` from where it is `ok`"""
    d = cv2.distanceTransform(cv2.copyMakeBorder(ok.astype(np.uint8), 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.DIST_L2, 5)[1:-1, 1:-1]; r = np.random.default_rng(seed); o = np.zeros((H, W, 3), np.float32) + into
    for R in radii:
        at = np.argwhere(d > R + 1); step = R * .95; g = [(y + r.uniform(-.3, .3) * step, x + r.uniform(-.3, .3) * step) for y in np.arange(0, H, step) for x in np.arange(0, W, step)]; r.shuffle(g); yy, xx = np.mgrid[-R:R, -R:R].astype(np.float32); th = np.arctan2(yy, xx)
        for y, x in g:
            cy, cx = at[r.integers(len(at))]; p = a[cy - R:cy + R, cx - R:cx + R]; p = p[:, ::-1] if r.random() < .5 else p; q = R * (.8 + .12 * np.sin(3 * th + r.uniform(0, 6)) + .06 * np.sin(7 * th + r.uniform(0, 6))); ix = np.ix_((np.arange(-R, R) + int(y)) % H, (np.arange(-R, R) + int(x)) % W); o[ix] = lay(o[ix], p, st((q - np.hypot(xx, yy)) / (R * .18)).astype(np.float32))
    return o


LEAN = .165


def ground():
    n = load('AV-8B_Harrier', 1069); b = load('MiG-15bis', 539); C = -14.35                                       # C: where the middle of the first one's runway is
    # ---- grass: from the air, and close by
    a, _ = above(n, 354.9, 137, 130, -70, 90, 229, 420, 5, 3); ok = np.zeros(a.shape[:2], bool); ok[260:395, 40:138] = True; ok[330:560, 90:138] = True; ok[10:170, 5:138] = True; ok[215:560, 422:560] = True; ok[355:548, 422:712] = True
    g = even(a, 40, ok); m = np.median(g[ok], 0); g = GRASS + (g - m) * np.array([.9, .9, .9], np.float32); turf = quilt(g, ok, 480, 560, (40, 40, 30), 5, GRASS); turf = turf * (GRASS / cv2.GaussianBlur(np.tile(turf, (3, 3, 1)), (0, 0), 60)[480:960, 560:1120])
    a, _ = above(b, 690, 718, 5.2, -13, 13, 24.2, 31, 30, 44, ss=2); ok = poly(a.shape, [(12, 12), (768, 12), (700, 288), (80, 288)]) > .5; g = even(a, 40, ok); m = np.median(g[ok], 0); g = GRASS + (g - m) * 1.15; blade = quilt(g, ok, 320, 420, (46, 46, 36), 7, GRASS); blade = blade * (GRASS / cv2.GaussianBlur(np.tile(blade, (3, 3, 1)), (0, 0), 50)[320:640, 420:840])
    # ---- fifty metres of the runway, without its paint in the middle, to be laid end to end; and the marks of the tyres by themselves
    a, _ = above(n, 354.9, 137, 130, C - 29, C + 29, 229, 283.5, 7, 4, lean=LEAN, mid=C); w = a.shape[1]; mid = w // 2; lane = round(9.2 * 7); d = a.copy(); d[:44, mid - 62:mid + 63] = a[:44, mid - 62 + 109:mid + 63 + 109]; d[44:, mid - 8:mid + 9] = a[44:, mid - 8 - lane:mid + 9 - lane]; dash = np.clip((a.min(2) - 178) / 40, 0, 1)[:, mid - 8:mid + 9]
    keep = np.zeros(a.shape[:2], bool); keep[:, 40:w - 40] = True; m = np.median(d[keep], 0); c = even(d, 60); c = np.where((np.abs(np.arange(w) - mid) < 163)[None, :, None], c, d); c = GREY + (c - m) * 1.05; c = loop(c, 18); T = c.shape[0]; al = np.minimum(up(w, 13, 19), up(w, 13, 19)[::-1])[None].repeat(T, 0)
    f, _ = above(n, 354.9, 137, 130, C - 11, C + 11, 262, 404, 5, 3); e, _ = above(n, 354.9, 137, 130, C - 11 + 13.8, C + 11 + 13.8, 262, 404, 5, 3); base = np.median(e @ LUM); mk = np.clip((base * .93 - f @ LUM) / (base - 38), 0, 1); mk = mk * np.minimum(up(110, 2, 14), up(110, 2, 14)[::-1])[None] * np.minimum(up(mk.shape[0], 0, 60), 1)[:, None]
    # ---- the paint at its beginning: bars, a number, dashes. The guide's runway is 27 and ours 25: a 2 on its head makes the 5
    q, _ = above(b, 690, 718, 10.7, 8.3 - 17, 8.3 + 17, 89.3, 244.3, 9, 4.5, lean=-.055, mid=8.3); lq = q.min(2); pt = np.clip((lq - blur(lq, 14) - 16) / 46, 0, 1); far = np.clip((lq - 128) / 60, 0, 1); hb = q.shape[0]; pt = np.maximum(pt, far); Y = lambda z: round((155 - z) * 4.5)
    two = pt[Y(55):Y(43), :].copy(); nz = np.flatnonzero(two[:, 90:153].max(0) > .4) + 90; x0, x1 = nz[0] - 3, nz[-1] + 4; glyph = two[:, x0:x1]; pt[Y(55):Y(43)] = 0; pt[Y(43) - 0:Y(43) + 2] = 0; gx = 34 * 9 // 2
    for k, gl in ((-1, glyph), (1, glyph[::-1])): r = gx + k * 26 - glyph.shape[1] // 2; pt[Y(55):Y(43), r:r + glyph.shape[1]] = gl
    pt[:, :6] = pt[:, -6:] = 0; pt[Y(3):] = 0; pt = np.where(pt < .12, 0, pt)
    # ---- a narrow taxiway that crosses the grass, straightened
    a, _ = above(n, 354.9, 137, 130, 12.6, 58, 338, 366, 6, 6, lean=.165, mid=12.6); a = a[2:89]; a = GREY + (a - np.median(a.reshape(-1, 3), 0)); lane = np.swapaxes(loop(np.swapaxes(a, 0, 1), 20), 0, 1); hl = lane.shape[0]; la = np.minimum(up(hl, 0, 5), up(hl, 0, 5)[::-1])[:, None] * ones(lane)
    # ---- concrete from close by: the Mirage's (tools/photos/m2000/hud-ground.jpg), its slabs as big as these and its light grey
    k = rd(ROOT / 'tools/photos/m2000/hud-ground.jpg')[6:606, 3342:3754]; con = np.median(k.reshape(-1, 3), 0); l = (k @ LUM)[..., None]; k = GREY + (l - con @ LUM) * 1.12 + (k - l - (con - con @ LUM)) * .35; k = cv2.resize(k, (330, 800), interpolation=cv2.INTER_AREA)
    pr = lambda v, H: (lambda q: q - blur(q[:, None], .01, H / 40)[:, 0])(cv2.resize((v @ LUM).mean(1)[:, None], (1, 800), interpolation=cv2.INTER_LINEAR)[:, 0]); u, v = pr(k, 800), pr(c[:, 60:180], 800); at = int(np.argmax([(np.roll(u, r) * v).sum() for r in range(800)])); k = np.roll(k, at, 0); k = k + blur(np.random.default_rng(3).normal(0, 5, k.shape[:2]), .7)[..., None]
    ds = cv2.resize(dash, (17, T + 18))[18:]; ds = np.where(ds < .15, 0, ds); white = lambda m: np.zeros((*m.shape, 3), np.float32) + np.array([226, 227, 222], np.float32); black = lambda m: np.zeros((*m.shape, 3), np.float32) + np.array([38, 37, 40], np.float32)
    # ---- the grain of the concrete right before the wheels, and what is lighter and darker over a whole field: both grey, laid over the rest
    g, _ = above(load('L-39ZA_Albatros', 936), 1040, 545, 3., -2.95, -.45, 9.45, 11.9, 130, 70, ss=2); g = g[:, 6:-6]; ok = np.ones(g.shape[:2], bool); g1 = g @ LUM; g1 = g1 - blur(g1, 9); grit = quilt(np.repeat(g1[..., None], 3, 2), ok, 200, 340, (30, 30, 24), 11, 0.) * 1.5 + 128
    a, _ = above(n, 354.9, 137, 130, 14, 42, 229, 330, 5, 3); l = blur(a @ LUM, 4); l = np.concatenate([l, l[:, ::-1]], 1); l = np.concatenate([l, l[::-1]], 0); mottle = np.repeat(np.clip((cv2.resize(l, (200, 200), interpolation=cv2.INTER_AREA) - l.mean()) / l.std() * 16 + 128, 60, 196)[..., None], 3, 2).astype(np.float32); KEPT.update(grit=grit, mottle=mottle)
    # ---- the whole airfield from further off, from the same picture of the AJS-37 as the land
    v = load('AJS-37_Viggen', 2247); R = cv2.getRotationMatrix2D((575, 392), -2.5, 1); v = cv2.warpAffine(v, R, (1893, 1080), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); hv, sl, yv = 634.6, .52016, 360; m = 330.1
    a, ok = above(v, 80.9, yv, hv, m - 340, m + 340, 1660 * hv / 596.5 - 330, 1660 * hv / 596.5 + 2300, .7, .3, lean=.37, mid=m); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); wb = blur(np.random.default_rng(21).normal(0, 1, (h, w)), 10); wb = wb / wb.std() * 9
    gr = (a[..., 1] > a[..., 2] + 14) & (a[..., 1] > a[..., 0] - 6) & (np.abs(x - w / 2) < 150); mean = np.median(a[gr], 0); a = a + (GRASS * .75 + mean * .25 - mean) * .9; fa = st((np.minimum(x, w - 1 - x) + wb - 14) / 60) * st((np.minimum(y * 1., h - 1 - y) + wb - 12) / 50) * ok; KEPT['field'] = a * fa[..., None] + 90 * (1 - fa[..., None])
    return [('field', a, blur(fa, 1), (0, 0)), ('grit', grit, ones(grit), (0, 0)), ('mottle', mottle, ones(mottle), (0, 0)), ('turf', turf, ones(turf), (0, 0)), ('blade', blade, ones(blade), (0, 0)), ('tile', c, al, (0, 0)), ('slab', k, ones(k), (0, 0)), ('lane', lane, la, (0, 0)), ('paint', white(pt), pt, (0, 0)), ('marks', black(mk), mk * .92, (0, 0)), ('dash', white(ds), ds, (0, 0))]


def trees():
    """the edge of the woods as it is from the ground: L-39 page 141 and MiG-15 page 65, beside the airplanes"""
    k = .46; a, b = load('L-39ZA_Albatros', 936), load('MiG-15bis', 487); out = []
    for im, x0, x1, y0, base in ((a, 8, 700, 380, 540), (b, 1240, 1912, 230, 418), (a, 1330, 1912, 380, 541), (b, 8, 748, 330, 418)):
        p = im[y0:base + 12, x0:x1]; l = p @ LUM; sky = cv2.GaussianBlur(p[:18].mean(0)[None], (0, 0), 30); m = np.clip((sky @ LUM - l - 26) / 34, 0, 1); m[-34:] = np.maximum(m[-34:], up(34, 0, 14)[:, None]); m = m * (1 - up(m.shape[0], m.shape[0] - 9, m.shape[0] - 1))[:, None]
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3))); c = np.where((m < .5)[..., None], thin(p, (m < .5) * (cv2.dilate((m > .5).astype(np.float32), np.ones((7, 7))) > 0), 3), p); s = (round(p.shape[1] * k), 74); h = round(p.shape[0] * k)
        c, m = cv2.resize(c, (s[0], h), interpolation=cv2.INTER_AREA), cv2.resize(m, (s[0], h), interpolation=cv2.INTER_AREA); c = cv2.copyMakeBorder(c, 100 - h, 0, 0, 0, cv2.BORDER_REPLICATE); m = cv2.copyMakeBorder(m, 100 - h, 0, 0, 0, cv2.BORDER_CONSTANT); g = c[m > .9].mean(0); out.append((c * (np.array([72, 82, 62], np.float32) / g) ** .7, m))
    C, M = out[0]
    for c, m in out[1:]:
        e = 7; t = np.linspace(0, 1, e, dtype=np.float32)[None]; m2 = M[:, -e:] * (1 - t) + m[:, :e] * t; c2 = (C[:, -e:] * (M[:, -e:] * (1 - t))[..., None] + c[:, :e] * (m[:, :e] * t)[..., None]) / np.maximum(m2, 1e-3)[..., None]; C, M = np.concatenate([C[:, :-e], c2, c[:, e:]], 1), np.concatenate([M[:, :-e], m2, m[:, e:]], 1)
    KEPT['trees'] = C * M[..., None] + 200 * (1 - M[..., None]); return ('trees', C, M.astype(np.float32), (C.shape[1] / 2, 94.5))


def high():
    """the photo's own land and clouds, and more of them past its edges"""
    a = clear()[:806]; per, W, Y0, Y1 = .7, 2628, -500, 560; hy = 242; H = a.shape[0]; w = round(W * per); h = round((Y1 - Y0) * per)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); x, y = (x + .5) / per - W / 2 + 960, (y + .5) / per + Y0 + hy; b = blur(a, .57); x = np.where(x < 3, 6 - x, np.where(x > 1916, 3832 - x, x)); g = lambda u, v: cv2.remap(b, u.astype(np.float32), v.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    mir = np.where(y < 2, 4 - y * .8, y); top = g(x, mir); sky = blur(np.median(a[:262, 380:560], 1)[:, None], .01, 5)[:, 0]; rows = np.clip(mir[:, 0], 0, 250).astype(int); above_ = np.clip(-y[:, :1] / 480, 0, 1); want = np.where(y[:, :1] < 2, sky[2] + (np.array([68, 122, 168], np.float32) - sky[2]) * st(above_ * .5) * 2, sky[rows])
    plain = want[:, None] * ones(o := top)[..., None]; top = top + (want - sky[rows])[:, None] * (y < 2)[..., None]; edge = blur(top[(y[:, 0] > 2) & (y[:, 0] < 7)].mean(0)[None], 40)[0] - sky[2]; plain = plain + edge[None] * (1 - st(-y / 300))[..., None]; o = lay(top, plain, st((9 - y) / 8).astype(np.float32))      # over the photo there are no clouds, and the blue gets deeper
    low = g(960 + (x - 960) / 1.6, hy + (y - hy) / 1.6); i = int((730 - hy - Y0) * per); q = blur(o[i - 40:i].mean(0)[None], 60)[0]; low = low * (q[None] / np.maximum(blur(low, 60), 1)); o = lay(o, low, st((y - 738) / 60).astype(np.float32)); o = lay(np.zeros_like(o) + np.array([92, 142, 180], np.float32), o, up(h, 0, 90)[:, None] * np.ones((1, w), np.float32)); KEPT['high'] = o; return ('high', o, ones(o), (W / 2 * per, -Y0 * per))


def write(name, a, q): cv2.imwrite(str(PHOTOS / f'{name}.jpg'), np.clip(a, 0, 255).round().astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])


def sheet(name, pieces, q=90):
    """pieces: (sprite, colours, how solid 0..1, its pivot): colours above, how solid they are below, side by side. Four pixels more than it is all round, or in the WebP its edge takes on the colour of its neighbour"""
    H = max(p[1].shape[0] for p in pieces) + 12; o = np.zeros((2 * H, sum(p[1].shape[1] + 12 for p in pieces), 3), np.float32); x = 6
    for n, c, m, pv in pieces:
        h, w = c.shape[:2]; o[:h + 12, x - 6:x + w + 6] = cv2.copyMakeBorder(np.clip(c, 0, 255), 6, 6, 6, 6, cv2.BORDER_REPLICATE); o[H + 2:H + 10 + h, x - 4:x + w + 4] = cv2.copyMakeBorder((m * 255).astype(np.float32), 4, 4, 4, 4, cv2.BORDER_REPLICATE)[..., None]
        SPRITES[n] = {'photo': name, 'mask': {'rect': [x - 4, 2, w + 8, h + 8]}, 'feather': 0, 'matte': [0, H], 'pivot': [round(x + pv[0], 2), round(6 + pv[1], 2)]}; x += w + 12
    write(name, o, q)


def frame():
    """the edge of the frame, of the panel's cover and of the two sheets of glass, cut out to lie over what is outside; and the hardware behind the glass, without the words on it"""
    P = P0(); W0 = outside(); seg = KEPT['W0'].astype(np.uint8); g = words(P); hard = (seg == 0) & (poly(FULL, [(860, 640), (1110, 640), (1110, 700), (860, 700)]) > .5)
    n = P.copy(); m = np.zeros(FULL[:2], np.float32); q = blur(np.random.default_rng(6).normal(0, 1.5, FULL[:2]), .7)[..., None]
    for x0, x1 in ((888, 958), (1002, 1056)): n[674:685, x0:x1] = P[685:688, x0:x1].mean(0)[None] * np.linspace(1.16, 1, 11, dtype=np.float32)[:, None, None]       # the top of the box: under the dashes it is as it is a little nearer
    yy, xx = np.mgrid[0:1080, 0:1920]; ball = (np.hypot(xx - 1070.5, yy - 679.5) < 17.5) & (xx < 1071); n = np.where(ball[..., None], P[yy, np.clip(2141 - xx, 0, 1919)], n); n = np.where((hard & (P[..., 1] > np.maximum(P[..., 0], P[..., 2]) + 5))[..., None], (n @ LUM)[..., None] + np.array([-1.5, 1.2, -.5]), n) + np.where((n != P).any(-1)[..., None], q, 0)
    seg[ball & (xx > 1052)] = 0; hard = hard | (ball & (xx > 1052)); W0 = np.where(ball, 0, W0)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)); inn, out = cv2.erode(seg, k, borderValue=1), 1 - cv2.dilate(seg, k, borderValue=0); mean = lambda ok, a: cv2.GaussianBlur(a * ok[..., None].astype(np.float32), (0, 0), 2.2) / np.maximum(cv2.GaussianBlur(ok.astype(np.float32), (0, 0), 2.2), 1e-4)[..., None]
    Bg, Fg = mean(inn * (g == 0), P), mean(out, n); d = Bg - Fg; c = (d ** 2).sum(-1); al = np.clip((np.clip(((P - Fg) * d).sum(-1) / np.maximum(c, 1), 0, 1) - .08) / .84, 0, 1); conf = np.clip((np.sqrt(c) - 40) / 40, 0, 1) * (g == 0); al = np.where(inn > 0, 1, np.where(out > 0, 0, al * conf + W0 * (1 - conf))).astype(np.float32)
    F = np.where((al > .5)[..., None], Fg, np.where((al > .03)[..., None], np.clip((n - al[..., None] * Bg) / np.maximum(1 - al[..., None], .3), 0, 255), n)); o1 = (al > .01).astype(np.uint8); near = cv2.dilate(o1, np.ones((3, 3), np.uint8), iterations=6); A = (1 - al) * np.maximum(near, hard)
    rim = np.zeros(FULL[:2], np.float32)
    for pts, w in RIMS: rim = np.maximum(rim, curve(pts, {8: 6, 6: 4, 9: 7}[w]))
    rim = blur(rim, .5) * al * .96; C = P.copy()
    for pts, w in RIMS[:2]: core = curve(pts, 3 if w > 6 else 2); own = curve(pts, w + 3) * (yy < 97 if w > 6 else yy < 117); C = lay(C, blur(P * core[..., None], 1.6) / np.maximum(blur(core, 1.6), 1e-3)[..., None], (own > .02).astype(np.float32))      # their colour is that of their middle, or some of the cloud behind comes along
    tot = A + rim * (1 - A); col = (F * A[..., None] + C * (rim * (1 - A))[..., None]) / np.maximum(tot, 1e-3)[..., None]; col = np.where((tot < .02)[..., None], n, col)
    R = dict(bowL=(0, 0, 372, 268), bowR=(1584, 0, 336, 232), glassF=(548, 18, 842, 758), dashL=(0, 716, 548, 176), dashR=(1390, 716, 530, 176)); H = 1080; o = np.zeros((2160, 1920, 3), np.float32); o[:H] = col; o[H:] = (tot * 255)[..., None]; write('hud-frame', o, 93)
    for q, r in R.items(): SPRITES[q] = {'photo': 'hud-frame', 'mask': {'rect': list(r)}, 'feather': 0, 'matte': [0, H], 'pivot': [0, 0]}
    # the outline for hud.js: all that is not frame, a pixel or two inside it
    clip = (cv2.GaussianBlur(cv2.dilate(o1, np.ones((3, 3), np.uint8), iterations=2) * 255, (0, 0), 1.5) > 110).astype(np.uint8); cs, _ = cv2.findContours(clip, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE); out = []
    for q in cs:
        if cv2.contourArea(q) > 60: out.append([[x + 3 * (x > 1917) - 3 * (x < 2), y - 3 * (y < 2)] for x, y in cv2.approxPolyDP(q, .7, True)[:, 0].tolist()])
    print('VIEW =', json.dumps(out, separators=(',', ':'))); KEPT['frame'] = np.array([200, 60, 200]) * (1 - tot[..., None]) + col * tot[..., None]


def plates():
    """all of what is outside, one file for the far and one for the near"""
    sheet('hud-far', [high()], 88); l = land(); sheet('hud-land', [l], 88); sheet('hud-low', [low(), trees()], 90); sheet('hud-ground', ground(), 90)


if __name__ == '__main__':
    import pymupdf
    what = [a for a in sys.argv[2:] if a in ('plates', 'frame')] or ['plates', 'frame']
    for n in what: globals()[n](); print(n, flush=True)
    f = HERE / 'hud.json'; j = json.loads(f.read_text()) if f.exists() else {'faces': {}, 'sprites': {}}; j['sprites'].update(SPRITES); rows = lambda d: ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in d.items())
    f.write_text('{\n "photo": "hud-1", "quality": %d,\n "faces": {\n%s\n },\n "sprites": {\n%s\n }\n}\n' % (j.get('quality', 80), rows(j['faces']), rows(j['sprites'])))
    if '--look' in sys.argv:
        for n, k in KEPT.items(): cv2.imwrite(f'{sys.argv[sys.argv.index("--look") + 1]}/{n}.png', np.clip(k * (255 if n in ('W', 'W0') else 1), 0, 255).astype(np.uint8)[..., ::-1] if k.ndim > 2 else np.clip(k * 255, 0, 255).astype(np.uint8))
