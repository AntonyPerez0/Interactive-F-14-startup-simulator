#!/usr/bin/env python3
"""The Tomcat's flight dials with their moving parts taken off.

    python3 tools/instruments/f14b/flight-plates.py      then build-instruments.py --only f14b/flight

A needle on a plain dial can be lifted with the repairs in flight.json's own
language. These dials need more: the compass card, the Mach ring and the
attitude ball turn as a whole under fixed reflections, so their lettering has
to come off the glass and be kept apart from it. This writes four pictures the
size of the cockpit photos, which flight.json cuts its faces and sprites from:

  flight-front.png  flight-rio.png   the faces, and new solid pieces (drums, flags, the ball)
  flight-front-ink.png  -rio-ink.png lettering on black. The page ADDS it to the face
                                     ('lighter'), so ink + face = the photo.

What a needle hid is put back from the same dial (its opposite tick, the same
digit elsewhere) or from its twin in the other cockpit.
"""
import importlib.util, pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('build_parts', HERE.parents[1] / 'build-parts.py')
P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
np, cv2, Image, ROOT = P.np, P.cv2, P.Image, P.ROOT
from PIL import ImageDraw, ImageFont
T, R, S = P.translate, P.rot, P.scale
HW = (1080, 1920)

load = lambda n: np.asarray(Image.open(ROOT / f'assets/f14b/{n}.jpg').convert('RGB'), np.float32)
F, B = load('pilot-front'), load('rio-centre')
zero = lambda: np.zeros(HW + (3,), np.float32)
out = {'front': zero(), 'rio': zero(), 'front-ink': zero(), 'rio-ink': zero()}

mask = lambda s, f=.7, grow=0: P.shape_mask(s, HW, f, grow)
circle = lambda x, y, r: {'circle': [x, y, r]}
line = lambda x0, y0, x1, y1, w, w1=None: {'line': [x0, y0, x1, y1, w, w if w1 is None else w1]}
poly = lambda *p: {'poly': [list(p[i:i + 2]) for i in range(0, len(p), 2)]}
rect = lambda x, y, w, h, r=0: {'rect': [x, y, w, h, r]}
about = lambda M, x, y: T(x, y) @ M @ T(-x, -y)
def warp(a, M, blur=0):
    """the picture moved by M (where a point goes to)"""
    a = cv2.warpAffine(a, M[:2], HW[::-1], flags=cv2.INTER_CUBIC)
    return cv2.GaussianBlur(a, (0, 0), blur) if blur else a


def lift(a, region, k=9, th=9, extra=None, r=4, grow=2.4):
    """Take everything light and thin off a dark face. -> (face without it, the lettering on black)"""
    x0, y0, x1, y1 = P.bbox(mask(region, 0)); p = 14
    s = np.s_[max(0, y0 - p):y1 + p, max(0, x0 - p):x1 + p]
    sub = a[s]; L = cv2.GaussianBlur(sub.max(2), (0, 0), .5)
    e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    bg = cv2.GaussianBlur(cv2.morphologyEx(L, cv2.MORPH_OPEN, e), (0, 0), 2)
    m = ((L - bg) > th).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    if extra is not None: m |= (mask(extra, 0)[s] > .1).astype(np.uint8)
    g = 2 * round(grow * 2) + 1
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (g, g)))
    m &= (mask(region, 0)[s] > .5).astype(np.uint8)
    f = cv2.inpaint(np.clip(sub, 0, 255).round().astype(np.uint8), m, r, cv2.INPAINT_TELEA).astype(np.float32)
    # the filled parts are flat and streaky: soften them, then give them the photo's texture
    soft = cv2.GaussianBlur(f, (0, 0), 2.2)
    n = np.random.default_rng(x0 * 7919 + y0).normal(0, 1, m.shape).astype(np.float32)
    soft += (cv2.GaussianBlur(n, (0, 0), .8) * 2)[..., None]
    w = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7)[..., None]
    f = sub * (1 - w) + soft * w
    clean = a.copy(); clean[s] = f
    ink = zero(); ink[s] = np.clip(sub - f, 0, 255) * cv2.GaussianBlur(m.astype(np.float32), (0, 0), .5)[..., None]
    return clean, ink


def drawn(fn, blur=.62, k=8):
    """strokes the way the photo shows them: drawn eight times too big, shrunk and softened -> 0..1"""
    def go(box):
        x, y, w, h = box
        im = Image.new('L', (w * k, h * k), 0); fn(ImageDraw.Draw(im), lambda *p: [((p[i] - x) * k, (p[i + 1] - y) * k) for i in range(0, len(p), 2)], k)
        a = np.asarray(im.resize((w, h), Image.BOX), np.float32) / 255
        full = np.zeros(HW, np.float32); full[y:y + h, x:x + w] = a
        return cv2.GaussianBlur(full, (0, 0), blur)
    return go


def over(dst, a, colour):
    return dst * (1 - a[..., None]) + np.asarray(colour, np.float32) * a[..., None]


def sector(cx, cy, r0, r1, a0, a1, f=.5):
    """a slice of a ring, angles clockwise from the top"""
    t = np.radians(np.linspace(a0, a1, max(2, int((a1 - a0) / 2))))
    ring = [[cx + r1 * np.sin(q), cy - r1 * np.cos(q)] for q in t] + [[cx + r0 * np.sin(q), cy - r0 * np.cos(q)] for q in t[::-1]]
    return mask({'poly': ring}, f)


def put(name, region, a, f=.8):
    """leave a finished face (or piece) in one of the pictures"""
    m = mask(region, f)[..., None] if isinstance(region, (dict, list)) else region
    out[name] = out[name] * (1 - m) + a * m


# ==== build
# ------------------------------------------------------------- the digits
# The altimeter is numbered 0 to 9 in the lettering every counter here uses.
AF, AB = (535.2, 518.8), (528.7, 507.4)                       # the two altimeters' centres
altF, altFi = lift(F, circle(*AF, 89), 13, extra=[line(534.6, 433, 534.6, 505, 9, 5), rect(478, 475, 24, 14)])
altB, altBi = lift(B, circle(*AB, 76), 11, extra=line(543.3, 441, 530.5, 495, 8, 4))
B2F = T(*AF) @ S(1.172, 1.172) @ T(-AB[0], -AB[1])
zeroF = warp(altBi * mask(rect(522.5, 446, 14, 18))[..., None], B2F) * 1.1
boxes = {1: (570, 456, 7, 21), 2: (591, 491, 12, 20), 3: (593, 537, 12, 20), 4: (565, 560, 15, 20), 5: (529, 572, 14, 20),
         6: (494, 562, 14, 20), 7: (468, 538, 9, 14), 8: (467, 491, 12, 14), 9: (499, 454, 13, 20)}
for x, y, w, h in ((576, 580, 9, 9), (490, 579, 5, 9), (602, 537, 9, 4)): altFi[y:y + h, x:x + w] *= .02    # the ticks beside 4, 6 and 3
DIGIT = {}
for n in range(10):
    x, y, w, h = boxes.get(n, (526, 446, 18, 22))
    g = (zeroF if n == 0 else altFi).max(2)[y:y + h, x:x + w] * (1 if n else 1)
    g = np.clip((g - 22) / (np.percentile(g, 97) - 22), 0, 1)
    ys, xs = np.nonzero(g > .35); DIGIT[n] = np.pad(g[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 2), ys.max() - ys.min() + 1


def digit(n, cx, cy, h, wide=1, blur=0):
    """one numeral, h tall, centred there -> 0..1"""
    g, was = DIGIT[n]; k = h / was
    M = T(cx, cy) @ S(k * wide, k) @ T(-(g.shape[1] - 1) / 2, -(g.shape[0] - 1) / 2)
    a = cv2.warpAffine(g.astype(np.float32), M[:2], HW[::-1], flags=cv2.INTER_CUBIC if k > .9 else cv2.INTER_AREA)
    if k < .9: a = cv2.GaussianBlur(a, (0, 0), .35)
    return np.clip(cv2.GaussianBlur(a, (0, 0), blur) if blur else a, 0, 1)


def strip(name, digits, x, y, cell, h, colour, bg, wide=1, w=None, blur=0, soft=None):
    """a counter wheel unrolled: a column of numerals with its top left at x, y"""
    w = w or cell[0]; n = len(digits)
    a = sum(digit(d, x + cell[0] / 2, y + (i + .5) * cell[1], h, wide, blur) for i, d in enumerate(digits))
    face = np.broadcast_to(np.asarray(bg, np.float32), HW + (3,))
    put(name, np.pad(np.ones((cell[1] * n, cell[0]), np.float32), ((y, 1080 - y - cell[1] * n), (x, 1920 - x - cell[0])))[..., None],
        over(face, np.clip(a, 0, 1), colour))


WHEEL = [8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1]            # two spare at each end to roll into

# ------------------------------------------------------------- altimeters
altF, altFi = lift(F, circle(*AF, 89), 13, extra=[line(534.6, 433, 534.6, 505, 9, 5), rect(478, 475, 24, 14)])
needle = [line(534.6, 430, 534.6, 472, 13), line(534.6, 470, 534.6, 506, 5)]
f = altF + warp(altBi * mask([rect(523, 446, 11.5, 18), rect(524, 430, 8, 18)])[..., None], B2F) * .95
m = mask(needle, 1)[..., None]
f = F * (1 - m) + f * m
w = mask(rect(486, 507, 16, 5), .4)[..., None]; f = f * (1 - w) + warp(f, T(14, 0)) * w      # the rolling 3 cut into its frame
w = mask(rect(486, 527, 16, 4.5), .4)[..., None]; f = f * (1 - w) + warp(f, T(14, 0)) * w
m = mask([rect(470.3, 511.3, 32, 16)], .3)[..., None]; f = f * (1 - m) + np.array([3, 4, 8]) * m
put('front', circle(*AF, 87.5), f)
f = altB; m = mask([line(543.3, 441, 537.3, 466, 9, 9), line(538, 464, 530, 496, 5)], 1)[..., None]
f = B * (1 - m) + f * m
m = mask([rect(473.2, 500.2, 27, 14.6)], .3)[..., None]; f = f * (1 - m) + np.array([3, 4, 6]) * m
put('rio', circle(*AB, 74.5), f)

light, dark = (212, 217, 220), (33, 35, 42)
strip('front', WHEEL, 4, 4, (13, 16), 12, light, (3, 4, 8))
strip('front', WHEEL, 20, 4, (14, 16), 11.6, dark, (203, 207, 212), .92, blur=.3)
strip('rio', WHEEL, 4, 4, (12, 14), 11, (190, 190, 186), (3, 4, 6), .95)
strip('rio', WHEEL, 20, 4, (12, 14), 10.4, (30, 30, 32), (196, 196, 192), .92, blur=.3)


def flag(name, x, y, w, h, colour, s, size, ink, wide=1):
    a = np.broadcast_to(np.asarray(colour, np.float32), HW + (3,)) * np.linspace(1.12, .86, 1080 * 1)[:, None, None]
    yy = np.clip((np.arange(1080) - y) / h, 0, 1)[:, None, None]
    a = np.asarray(colour, np.float32) * (1.15 - .3 * yy) * np.ones(HW + (1,), np.float32)
    t = P.legend(HW, {'s': s, 'at': [x + w / 2, y + h / 2 + .3], 'size': size, 'wide': wide, 'blur': .45, 'bold': .12})[1]
    put(name, rect(x, y, w, h), over(a, np.clip(t * 1.15, 0, 1), ink), .4)


flag('front', 40, 4, 22, 12, (118, 24, 21), 'STBY', 9, (228, 222, 214), .92)
flag('rio', 40, 4, 19, 11, (100, 21, 18), 'STBY', 8, (205, 198, 188), .92)

# ------------------------------------------------------------- airspeed and Mach
VF, VB = (550.8, 306.7), (336.5, 508.0)
asiF, asiFi = lift(F, circle(*VF, 89), 11, extra=[poly(526, 222, 538, 222, 535, 239), poly(614, 334, 633, 337, 625, 348)])
asiB, asiBi = lift(B, circle(*VB, 76), 9, extra=[poly(328, 434, 346, 434, 340, 449, 335, 449), poly(363, 441, 384, 448, 379, 456, 367, 463, 363, 455), line(334, 513, 346, 486, 9), line(350, 474, 359.5, 451, 10, 8)])
for sh, turn in ((poly(327, 433, 347, 433, 341, 451, 334, 451), 14), (poly(361, 438, 386, 446, 381, 458, 366, 464, 361, 457), -19)):
    w = mask(sh, 2)[..., None]; asiB = asiB * (1 - w) + warp(asiB, about(R(-turn), *VB)) * w    # a bug's shadow, from the glass next to it
same = T(*VF) @ S(1.186, 1.186) @ T(-VB[0], -VB[1])            # what is printed is the same on both
back = np.linalg.inv(same)
ringF, ringB = T(*VF) @ R(83.5) @ T(-VF[0], -VF[1]) @ same, None
ringB = np.linalg.inv(ringF)
# MACH and the line that ends the fixed scale stay; everything after them is the ring
PLATE_B = [poly(377, 525, 380.5, 525, 398.5, 537.5, 397.5, 541.5, 377, 530), poly(357, 541, 375, 527, 380, 533, 362, 549)]
PLATE_F = [poly(577, 352, 602, 329, 607, 336, 602.5, 342.5, 592, 349, 583, 358), poly(600, 327.5, 604, 327.5, 616, 336, 612, 340)]
machB = asiBi * mask(PLATE_B, .5)[..., None]
machF = warp(machB * mask(poly(388, 531, 400, 538, 398, 543, 386, 535), .5)[..., None], same)
r = asiFi * (sector(*VF, 47, 90, 129.5, 326)[..., None] * (1 - mask([PLATE_F[0], circle(599, 350.5, 8.2), circle(541.5, 370.5, 7.6),
             poly(546, 350, 555.5, 350, 555.5, 380, 552, 383.6, 549.5, 383.6, 546, 380)], .5)[..., None])
             )
# the .4 was photographed half under the word MACH
four = P.rot(-131); a = digit(4, 598.2, 350.6, 12.2); a = warp(np.dstack([a] * 3), about(four, 598.2, 350.6))
six = P.rot(-76); b = digit(6, 541.2, 370.6, 12.6); b = warp(np.dstack([b] * 3), about(six, 541.2, 370.6))   # and the pointer clips the 6
r = np.maximum(r, np.maximum(a, b) * 165) + asiFi * mask(circle(606, 353.6, 1.7), .5)[..., None]
r += warp(asiBi, ringF) * sector(*VF, 47, 90, 326, 412)[..., None] * 1.05
put('front-ink', circle(*VF, 90), r)
r = asiBi * sector(*VB, 40, 76, 120.4, 330)[..., None] * (1 - mask(PLATE_B, .5))[..., None]
r += warp(out['front-ink'], ringB) * sector(*VB, 40, 76, 40, 120.4)[..., None] * .95
put('rio-ink', circle(*VB, 77), r)

# the faces: bare where the ring, the window or a pointer goes, the photo's own lettering elsewhere
def dial(photo, clean, c, r, bare, extra, bugs, keep):
    m = np.clip(sum(sector(*c, r, 200, a, b, f) for a, b, f in bare), 0, 1) * mask(circle(*c, r * 2.2), 0)
    m = np.maximum(m, mask(circle(*c, r), 2))
    m = np.maximum(m * (1 - mask(keep, .5)), mask(bugs, .6))[..., None]
    return photo * (1 - m) + (clean + extra) * m
under = warp(asiBi * mask(rect(388, 522, 18, 11))[..., None], same) * mask(poly(614, 326, 640, 330, 634, 338, 616, 338))[..., None]
put('front', circle(*VF, 88), dial(F, asiF, VF, 47, [(114.5, 200, .5), (199, 354, 2.5)], machF + under, [poly(612, 333.5, 634, 336, 626, 350), rect(539.5, 217, 7, 33)], PLATE_F))
under = warp(asiFi * mask([line(607.5, 230, 596, 249, 9), line(597, 229, 590.5, 239, 6), line(584, 223, 579.5, 243, 9), rect(575.5, 234, 10, 11)])[..., None], back)
put('rio', circle(*VB, 74.8), dial(B, asiB, VB, 40, [(118.6, 200, .5), (199, 331, 1.5)], under,
    [poly(329, 436, 345, 436, 338.5, 448.2, 335.5, 448.2), poly(364, 443, 382, 448, 379, 454, 368, 460, 364, 456), line(350.5, 474, 359.5, 451, 8, 6), rect(354.5, 445.5, 8, 10), line(363, 439, 359, 448, 5), line(370.5, 441, 365, 452, 7)], PLATE_B))

# the inner scale, 200 to 850 kt, seen only through the window that goes round with the pointer
KT = [(200, 116.5), (250, 155.5), (300, 190.5), (340, 212), (400, 235), (500, 266), (600, 291.7), (700, 313), (800, 332), (850, 340)]
ang = lambda v: np.interp(v, *zip(*KT))
def inner(d, at, k, c=VF, s=1.):
    for v in list(range(200, 400, 10)) + list(range(400, 851, 50)):
        t, big = np.radians(ang(v)), v % 50 == 0; r0, r1 = (35.6 if big else 37.2) * s, 42 * s
        d.line(at(c[0] + .5 + r0 * np.sin(t), c[1] + .5 - r0 * np.cos(t), c[0] + .5 + r1 * np.sin(t), c[1] + .5 - r1 * np.cos(t)), 255, round((1.75 if big else 1.05) * s * k))
box = lambda c: (int(c[0]) - 60, int(c[1]) - 60, 120, 120)
for name, c, s, lev in (('front-ink', VF, 1, 172), ('rio-ink', VB, 1 / 1.186, 150)):
    a = drawn(lambda d, at, k: inner(d, at, k, c, s), .5)(box(c))
    for v in range(200, 801, 100):
        t = np.radians(ang(v) + (-2.5 if v == 300 else 0)); x, y = c[0] + 26.5 * s * np.sin(t), c[1] - 30.5 * s * np.cos(t)
        a = np.maximum(a, np.maximum(digit(v // 100, x - 3.0 * s, y, 7.6 * s), digit(0, x + 3.0 * s, y, 7.6 * s)))
    out[name] = np.maximum(out[name], a[..., None] * np.array([lev * .97, lev, lev]))

# ------------------------------------------------------------- the compass cards
CF, CB = (1357.21, 527.9), (1473.05, 532.8)                    # and the headings they show, 98.67 and 300.6
bdF, bdFi = lift(F, circle(1356.5, 526, 88.5), 11, extra=[poly(1398, 508, 1445, 511, 1445, 519, 1432, 531, 1400, 533), rect(1274, 523, 28, 18), rect(1380, 505, 14, 66),
                 line(1300, 519, 1385, 508, 4), line(1300, 541, 1392, 528, 4)], grow=2)
bdB, bdBi = lift(B, circle(1469.5, 533.5, 78.5), 9, extra=[poly(1457, 458, 1463, 458, 1474, 480, 1473, 490, 1455, 490, 1454, 480), rect(1399, 530, 26, 8), rect(1518, 526, 32, 12), rect(1475, 584, 8, 12), rect(1492, 515, 18, 48)], grow=2)
card = T(*CF) @ R(300.6 - 98.67) @ S(1.1209 * 1, 1.1209) @ T(-CB[0], -CB[1])
card = T(1361.16, 528.65) @ R(201.93) @ S(1.1209, 1.1209) @ T(-1469.5, -533.5)
card = np.linalg.inv(card)
E = lambda *a: sector(1356.5, 526, 48, 90, *a)[..., None]
f = bdFi * E(98, 254) + bdFi * E(275, 432) + warp(bdBi, np.linalg.inv(card)) * (E(72, 98) + E(254, 275)) * 1.1
put('front-ink', circle(1356.5, 526, 89), f * sector(1356.5, 526, 48, 90, 0, 360)[..., None])
E = lambda *a: sector(1469.5, 533.5, 42, 80, *a)[..., None]
take = [(-13.5, 6.2), (83, 97.5), (143, 213), (262, 280)]; keep = [(6.2, 83), (97.5, 143), (213, 262), (280, 346.5)]
bdBi *= 1 - mask([line(1455, 480, 1459, 491, 5), poly(1490, 540, 1512, 540, 1512, 562, 1500, 575, 1490, 575)], .4)[..., None]
f = sum(bdBi * E(*a) for a in keep) + sum(warp(out['front-ink'] * mask(circle(1356.5, 526, 89))[..., None], card) * E(*a) for a in take) * .95
put('rio-ink', circle(1469.5, 533.5, 79), f)
m = mask(circle(1356.5, 525.3, 6), 1)[..., None]; put('front', circle(1356.5, 526, 87), bdF * (1 - m) + F * m)     # the hub stays
m = mask(circle(1470, 533, 6), 1)[..., None]; put('rio', circle(1469.5, 533.5, 77), bdB * (1 - m) + B * m)


# ------------------------------------------------------------- shapes laid out on the bench
def solid(name, shape, colour, down=0., across=0.):
    """a piece in one colour, painted past its edges: flight.json gives it the same outline.
       Shaded across its width and along its length, as the light falls on it."""
    x0, y0, x1, y1 = P.bbox(mask(shape, 0)); yy, xx = np.mgrid[:1080, :1920]
    k = 1 + across * (.5 - (xx - x0) / (x1 - x0)) + down * (.5 - (yy - y0) / (y1 - y0))
    out[name][y0 - 4:y1 + 4, x0 - 4:x1 + 4] = (np.asarray(colour, np.float32) * k[..., None])[y0 - 4:y1 + 4, x0 - 4:x1 + 4]


def blank(photo, clean, extra, shapes, f=1.):
    m = mask(shapes, f)[..., None]
    return photo * (1 - m) + (clean + extra) * m


# ------------------------------------------------------------- vertical speed
vc, vi = lift(F, circle(369, 339, 66), 9, extra=line(374, 340, 430.5, 351, 14, 9))
fold = about(R(-1.6) @ S(1, -1) @ R(1.6), 369.5, 338.4)          # climb and descent are printed alike
f = blank(F, vc, warp(vi, fold) * mask(poly(417, 344, 436, 344, 436, 356.5, 417, 353))[..., None], line(374, 340, 431, 351.2, 13, 7))
put('front', circle(369, 339, 64), f)

# ------------------------------------------------------------- radar altimeter
rc, ri = lift(F, circle(325.5, 524.5, 91), 9, extra=[line(320.5, 512, 308.5, 481, 9), poly(296, 461, 305, 463, 305, 476, 300, 476)])
m = lambda *r: mask(rect(*r), .5)[..., None]
e = warp(ri * m(341, 482.5, 7.6, 11), T(-31.8, 0))                                     # the R the needle hid, from the other end of the word
e = np.maximum(e, warp(ri * m(332, 482.5, 8.4, 11), T(-16, 0)) * m(313, 482.5, 5.6, 11))  # the foot of the A
e = np.maximum(e, warp(ri * m(326.6, 493.4, 6.6, 10.6), T(-10.8, 0)))                      # T
e = np.maximum(e, warp(ri * np.maximum(m(348.8, 493.4, 2.8, 10.6), m(348.8, 501.2, 5.2, 3.4)), T(-40.4, 0)))   # L, out of the E
e = np.maximum(e, warp(ri * m(287, 464, 6.6, 11), T(6.1, 0)) * m(296, 463, 8, 12))        # the last 0 of 5000
put('front', circle(325.5, 524.5, 89), blank(F, rc, e, [line(321, 513, 308, 480, 10), rect(308, 493.6, 15, 10.6), poly(296, 461, 305, 463, 305, 476, 300, 476)]))
solid('front', poly(76.7, 107.5, 83.3, 107.5, 83.3, 46, 80, 36, 76.7, 46), (214, 219, 222), .06, .08)
a = np.asarray((178, 190, 200), np.float32) * np.ones(HW + (1,), np.float32) * (1.12 - .22 * np.clip((np.arange(1080) - 4) / 15, 0, 1))[:, None, None]
put('front', rect(100, 4, 35, 15), over(a, P.legend(HW, {'s': 'OFF', 'at': [117.5, 11.9], 'size': 13.5, 'bold': .3, 'blur': .45})[1], (22, 24, 30)), .3)

# ------------------------------------------------------------- accelerometer: 22.5 degrees a g
GC = (1522.2, 780.9)
needles = [line(1517, 780, 1479, 759.5, 13, 9), line(1518, 782, 1470, 784, 13, 9), line(1518, 784, 1474, 794.5, 13, 9), rect(1512, 773.5, 38, 32, 9)]
gc, gi = lift(F, circle(1518.5, 781, 53), 9, extra=needles)
e = warp(gi * sector(*GC, 35, 56, 337, 398)[..., None], about(R(-90), *GC)) * sector(*GC, 39, 56, 248, 307)[..., None]
e = np.maximum(e, warp(gi * m(1506.5, 807.5, 11.5, 13), T(-22.9, -44.6)) * m(1481, 760, 14, 19))    # 2 and 0, from -2 and 10
e = np.maximum(e, warp(gi * m(1553.2, 786, 8.2, 13.6), T(-67.6, 3)) * m(1484, 788, 12, 15))
f = blank(F, gc, e, needles + [circle(1489, 769.5, 8.5), circle(1486.3, 768, 3.4), circle(1489.5, 795.5, 8)], 1.)
put('front', circle(1518.5, 781, 50), f)
solid('front', poly(77.1, 193.5, 82.9, 193.5, 82.6, 157, 80.4, 148.5, 79.6, 148.5, 77.4, 157), (206, 210, 219), .05, .1)
solid('front', [line(80, 204, 80, 219, 4.5, 7), circle(80, 220, 5.4)], (32, 33, 40), .1, .2)

# ------------------------------------------------------------- the clocks
KF, KB = (1516.7, 915.7), (1318.6, 390.9)
hands = [poly(1497, 903.5, 1507, 903.5, 1516, 911, 1514, 918, 1505, 915, 1499, 909), line(1517.3, 912, 1519.6, 884, 9, 6), line(1519.6, 884, 1522, 865, 6, 4), line(1514, 916, 1468.5, 910, 6, 4)]
kc, ki = lift(F, circle(*KF, 53), 9, extra=hands)
e = warp(ki * m(1540.5, 893.7, 11, 13.2), T(-26.7, -16.7))                                       # 2 of 12
e = np.maximum(e, warp(ki * m(1512, 942.5, 9.6, 12.4), T(-34.4, -33.4) @ about(R(180), 1516.8, 948.8)))    # 9 is a 6 upside down
e = np.maximum(e, warp(ki * m(1517.5, 959.5, 6.5, 8), T(-.3, -95.6)) * .8)                      # 0 of 60
e = np.maximum(e, warp(ki * sector(*KF, 40, 45, 277, 283)[..., None], about(R(-6), *KF)))
f = blank(F, kc, e, hands[:0] + [poly(1497, 903.5, 1507, 903.5, 1516, 911, 1514, 918, 1505, 916, 1499, 909), line(1517.3, 912, 1519.4, 884, 9, 5), rect(1513.7, 877, 11, 14, 3), line(1519.6, 884, 1522, 865, 4, 4),
                                 line(1514, 916, 1468.5, 910, 6, 3.4), circle(1482.4, 915.4, 6.5)], .8)
put('front', circle(*KF, 51), f)
faceF = blank(F * 0, kc * 0, ki * (1 - np.clip(sum(mask(h, .5) for h in hands), 0, 1))[..., None] + e, circle(*KF, 53))
hands = [poly(1319.5, 366, 1324, 380, 1323, 388, 1317.5, 388, 1315, 380), line(1321.5, 387, 1333, 360, 6, 5), line(1333, 361, 1341, 346, 4, 4.5), line(1316, 393.5, 1281, 417.5, 4, 3.5)]
kc, ki = lift(B, circle(*KB, 53), 9, extra=hands)
B2K = T(*KF) @ S(1.038, 1.038) @ T(-KB[0], -KB[1])
e = warp(faceF, np.linalg.inv(B2K))
lit = np.clip((np.arange(1080) - 345) / 62, .28, .82)[:, None, None]                            # the panel above throws a shadow
put('rio', circle(*KB, 51), blank(B, kc, e * lit, hands, .9))
for name, y, k in (('front', 200, 1.), ('rio', 200, 1 / 1.038)):
    for shape, c in ((poly(110 - 1.2, y - 5 * k, 110 - 3.6 * k, y - 11 * k, 110, y - 21 * k, 110 + 3.6 * k, y - 11 * k, 110 + 1.2, y - 5 * k), (214, 212, 208)),
                     (poly(127 - 1.7 * k, y - 4.5 * k, 127 + 1.7 * k, y - 4.5 * k, 127 + 1.35 * k, y - 31 * k, 127 + .75 * k, y - 34 * k, 127 + .7 * k, y - 47 * k, 127 - .7 * k, y - 47 * k, 127 - .75 * k, y - 34 * k, 127 - 1.35 * k, y - 31 * k), (212, 211, 208)),
                     (line(142, y - 3 * k, 142, y - 46 * k, 1.7 * k, 1.2 * k), (216, 214, 209))):
        solid(name, shape, c, 0, .06)

# ------------------------------------------------------------- angle of attack and wing sweep tapes
f = warp(F, T(0, 37)); w = mask(rect(602.9, 140.6, 5.2, 33), .4)[..., None]
put('front', rect(584, 20, 44, 156), F * (1 - w) + f * w)
sc, si = F.copy(), lift(F, rect(1283, 14, 24, 164), 13)[1]
grain = (cv2.GaussianBlur(np.random.default_rng(5).normal(0, 1, HW).astype(np.float32), (0, 0), .8) * 2)[..., None]
a, b = F[25:30, 1283:1300].mean(0), F[50:54, 1283:1300].mean(0); t = np.linspace(0, 1, 24)[:, None, None]
sc[28:52, 1283:1300] = a * (1 - t) + b * t
a = cv2.GaussianBlur(sc[:200, 1292:1296].mean(1)[:, None], (1, 31), sigmaX=1, sigmaY=5)             # the bar's slot, from the clean glass beside it
sc[14:180, 1296:1307] = a[14:180]
sc += grain
dots = [25, 40.2, 56.3, 72.1, 88, 103.3, 118.2, 132.6, 146.6, 156.7, 166.4]                     # every 5 degrees, then 64 and 68
e = zero()
for y in dots:
    e = np.maximum(e, warp(si * m(1287.6, 144, 6, 5.4), T(9.3, y - 146.6) @ about(S(1.05, .9), 1290.5, 146.6)) * np.interp(y, [20, 60, 110, 166], [.5, .7, .92, 1]))
e = np.maximum(e, warp(si * m(1287.6, 53.6, 6, 5.4), T(0, -16.1)))
e = np.maximum(e, si * mask(rect(1287, 14, 6.5, 14), .5)[..., None])
f = blank(F, sc, e, [rect(1296.6, 20, 9.6, 155.5), rect(1284, 31, 16, 18.5)], .8)
w = mask(rect(1336.5, 116.5, 11.6, 30.5, 1), .6)[..., None]; f = f * (1 - w) + warp(F, T(0, 73.6)) * w * .97    # the EMER flag drops out of its window
put('front', rect(1283, 14, 67, 166), f)
for i, word in enumerate(('OFF', 'AUTO', 'MAN', 'EMER', 'OVER')):
    a = P.legend(HW, {'s': '\n'.join(word), 'at': [367 + 16 * i, 20], 'size': 8, 'wide': 1.25, 'lead': 1.02, 'blur': .45, 'bold': .2})[1]
    put('front-ink', rect(360 + 16 * i, 2, 14, 36), a[..., None] * np.array([196, 198, 192]), .1)

# ------------------------------------------------------------- standby attitude indicators
AFC, ABC = (1333.6, 351.6), (407.2, 346.2)                      # where the little aeroplane sits; the drum turns about it
def ball(d, at, k, x, y, u, w, part):
    """an attitude drum unrolled, u pixels to 10 degrees, horizon at y"""
    bar = lambda X, Y, W, H: d.rectangle(sum(at(X - W / 2, Y - H / 2, X + W / 2, Y + H / 2), ()), 255)
    for n in range(1, 8 if part != 'line' else 0):
        for sg in (-1, 1):
            if (sg < 0) != (part == 'sky'): continue
            Y = y + sg * n * u; H = 1.5 if part == 'sky' else 1.9
            bar(x, Y, u * .84, H * u / 13.3); bar(x, Y - sg * u / 2, u * .27, 1.9 * u / 13.3)
            if part == 'land' and n % 2 == 0:
                for q in (-1, 1): bar(x + q * w * .285, Y + .1, w * .32, .55)
    if part == 'line':
        for i in range(-2, 3): bar(x + i * w * .253, y - u * .06, w * .121, u * .14)
for name, y, u, w, sky, land, s in (('front', 100, 13.25, 78, (205, 213, 222), (67, 71, 79), 1.), ('rio', 100, 11.62, 68.5, (214, 217, 221), (70, 77, 79), .87)):
    x = 250; b = (200, 0, 100, 200); yy = np.arange(1080)[:, None, None]
    edge = np.clip(yy - (y - .2 + .5), 0, 1); a = np.asarray(sky, np.float32) * (1 - edge) + np.asarray(land, np.float32) * edge
    a = np.broadcast_to(a, HW + (3,))
    n = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, HW).astype(np.float32), (0, 0), 1.1)[..., None] * 3
    a = a + n
    for part, c, al in (('sky', (22, 24, 28), .93), ('land', (226, 229, 232), .95), ('line', (24, 26, 30), .95)):
        g = drawn(lambda d, at, k: ball(d, at, k, x + .5, y + .5, u, w, part), .5)(b) * al
        if part == 'land': g = np.minimum(g, 1)
        a = over(a, g, c)
    for sg, c, al in ((-1, (60, 62, 68), .85), (1, (205, 208, 212), .8)):
        for t in (3, 6):
            for q, dg in ((-1, t), (1, 0)): a = over(a, digit(dg, x + q * u * .9, y + sg * t * u, 6.6 * s, .85) * al, c)
    put(name, rect(x - w / 2 - 3, y - 98, w + 6, 196), a, 0)
def sai(photo, c, r, hole):
    m = mask(circle(c[0], c[1], r), .8)[..., None]
    return photo * (1 - m) + np.asarray(hole, np.float32) * m
put('front', circle(1333, 352, 60), sai(F, (1332.6, 351.4), 48.6, (24, 28, 35)))
put('rio', circle(407, 346, 56), sai(B, (407.3, 345.8), 41.2, (15, 20, 21)))
for name, k, x, y in (('front', 1, 325, 30), ('rio', .86, 325, 30)):
    q = [(0, 1.5), (5, 0), (12.5, .4), (14.6, 2.2), (13, 5), (7, 9), (2.5, 16), (-3, 33), (-8.5, 54), (-11.5, 50), (-9, 36), (-5, 16)]
    solid(name, poly(*[v for a, b in q for v in (x + a * k, y + b * k)]), (196, 205, 206) if k == 1 else (170, 176, 176), .15)
    t = P.legend(HW, {'s': 'OFF', 'at': [x + 7.6 * k, y + 3.4 * k], 'size': 5.6 * k, 'rot': 4, 'wide': 1.15, 'bold': .12, 'blur': .35})[1]
    out[name][:] = over(out[name], t, (40, 44, 48))
    wing = [(-41, .9), (-14, .9), (-7.6, 13), (0, .2), (8, 13), (14.6, .9), (42.5, .9)]                # the aeroplane, painted white on the glass
    solid(name, [line(x + 60 + a[0] * k, y + 80 + a[1] * k, x + 60 + b_[0] * k, y + 80 + b_[1] * k, 3) for a, b_ in zip(wing, wing[1:])], (226, 229, 233) if k == 1 else (206, 210, 212))

# ------------------------------------------------------------- pointers for the other dials
HEAD = [(0, 74), (1, 70), (1.5, 62), (3, 56), (7.4, 51.5), (8, 47), (6.6, 42), (5.6, 46), (3.4, 49.6), (0, 51)]
for name, k in (('front', 1.13), ('rio', 1.)):
    pts = HEAD + [(-a, b) for a, b in HEAD[::-1]]
    solid(name, poly(*[v for a, b in pts for v in (170 + a * k, 120 - b * k)]), (206, 206, 201) if k > 1 else (200, 200, 195), .08, .08)
    solid(name, rect(170 - 2.1 * k, 120 + 53 * k, 4.2 * k, 17 * k), (208, 208, 203))
w = T(110, 60) @ S(1 / 1.186, 1 / 1.186) @ T(-VF[0], -VF[1])
put('rio', rect(100, 50, 20, 80), warp(F, w), 0)

strip('front-ink', WHEEL, 440, 4, (10, 15), 10.6, (165, 167, 165), (0, 0, 0), .95)
strip('rio-ink', WHEEL, 440, 4, (9, 13), 9.6, (165, 167, 165), (0, 0, 0), .95)

# ==== save
if __name__ == '__main__':
    for n, a in out.items():
        f = HERE / f'flight-{n}.png'
        Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(f, optimize=True)
        print(f.name, f.stat().st_size // 1024, 'KB')
