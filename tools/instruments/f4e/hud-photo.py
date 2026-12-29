#!/usr/bin/env python3
"""The photo of the view "fight", assets/f4e/fight-<rev>.jpg: the sight's glass, both scopes and the weapon panel in one picture.

    python3 -I tools/instruments/f4e/hud-photo.py <folder with the guide's pictures> <out.jpg>

No picture in Chuck's F-4E guide has all of it, so it is joined from these (names as `pdfimages -j` gives them for the whole pdf, page and number):
    a-638-2392  the glass, the scopes and the panel down to MASTER ARM: everything is laid out on this one
    a-058-177   the armament panel under it          a-053-167   the HSI and the engine dials under it
    a-052-164, a-035-128   the lower corners, from farther back      a-435-1622   the same dials with their needles elsewhere
    a-667-2501  the sight's MODE knob at A/A
The panel is flat, so each goes on by a homography, fitted on what both show (the fit is good to a pixel). Then the top hundred rows go, the whole is made
.939 of its size, and the 280 pixels at either edge are drawn out a little to fill the width again.
The cockpit is lifted to daylight, and what the trainer draws itself is taken off: the pictures on both scopes, the lit words, the needles and the counters.
What is outside is painted over by fight.js and stays as it is."""
import sys
import cv2, numpy as np

DIR, OUT = sys.argv[1:3]
W, TALL, TOP, K, SIDE = 1920, 1260, 100, .939, 280
JOIN = {
  'a-058-177': [[.7268542165, -.0199652025, -54.6233270615], [.084364607, .5296881861, 917.7780749731], [.0001288638495, -.0000987718327, 1]],
  'a-053-167': [[.4556605296, -.0639614149, 681.3908878338], [-.1053372219, .5318518728, 693.0993178516], [-.0001009156526, -.0000498457093, 1]],
  'a-035-128': [[2.1677, -.2082, -1109.5163], [.0289, 1.9328, -348.0189], [.0001, -.0003, 1]],
  'a-052-164': [[2.059, -.0728, -1053.739], [.0038, 1.9783, -398.5025], [0, -.0001, 1]]}
OTHER = [[1.5741949, .2098037, -642.1813392], [.0041218, 1.5575996, -504.030668], [.0000665, .0001877, 1]]       # a-435-1622 on the finished picture, and a-667-2501
KNOB = [[.7823074, .075973, 224.1671609], [.0046248, .7880216, -105.5483955], [.0000291, .0000887, 1]]

lift = lambda p: ((cv2.imread(p).astype(np.float32) / 255) ** .68 * 255)
get = lambda n: lift(f'{DIR}/{n}.jpg')
yy, xx = np.mgrid[0:TALL, 0:W].astype(np.float32); ramp = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)

# ---------------- joined ----------------
base = get('a-638-2392')
def take(n, near):
    im = get(n)
    if near: im = cv2.GaussianBlur(im, (0, 0), .55)                      # it gets smaller: no moire
    return cv2.warpPerspective(im, np.array(JOIN[n], float), (W, TALL))
def like(w, x0, y0, x1, y1):                                            # as bright as the picture it joins, colour by colour
    a, b = (cv2.GaussianBlur(i[y0:y1, x0:x1], (0, 0), 4).reshape(-1, 3) for i in (base, w)); return w * np.median(a / np.maximum(b, 1), 0)
arms = like(take('a-058-177', 1), 380, 1000, 640, 1068); dials = like(take('a-053-167', 1), 1050, 960, 1440, 1068)
low = arms
def lay_over(w, a):
    global low
    low = low * (1 - a[..., None]) + w * a[..., None]
lay_over(dials, ramp(xx, 778, 786)); lay_over(take('a-035-128', 0) * .8, ramp(xx, 1478, 1500)); corner = take('a-052-164', 0); lay_over(corner, 1 - ramp(xx, 318, 326))
lay_over(np.roll(corner, -46, 1) * 1.25, 1 - ramp(xx - np.interp(yy, (1070, 1145), (122, 97)).astype(np.float32), -5, 5))                    # the yellow strap comes down farther left from this seat
seam = np.where((xx > 326) & (xx < 566), ramp(yy, 1046, 1052), ramp(yy, 1064, 1078))[..., None]
full = np.zeros((TALL, W, 3), np.float32); full[:1080] = base; full = full * (1 - seam) + low * seam
X = np.arange(W, dtype=np.float32) - 959.5; d = np.abs(X); inner = (960 - SIDE) * K; k = 960 * (1 - K) / SIDE ** 2
u = np.where(d <= inner, d / K, 960 - SIDE + (np.sqrt(K * K + 4 * k * np.maximum(d - inner, 0)) - K) / (2 * k))
im = cv2.remap(full, np.tile((959.5 + np.sign(X) * u).astype(np.float32), (1080, 1)), np.tile((np.arange(1080, dtype=np.float32) / K + TOP)[:, None], (1, W)), cv2.INTER_CUBIC)
im = np.clip(im, 0, 255).astype(np.uint8)

# ---------------- what the trainer draws comes off ----------------
other = np.clip(cv2.warpPerspective(get('a-435-1622'), np.array(OTHER), (W, 1080), flags=cv2.INTER_CUBIC), 0, 255).astype(np.uint8)
knob = np.clip(cv2.warpPerspective(get('a-667-2501'), np.array(KNOB), (W, 1080), flags=cv2.INTER_CUBIC), 0, 255).astype(np.uint8)
S = lambda *p: [np.round(np.array(p, np.float32) * 8).astype(np.int32)]
poly = lambda *p: cv2.fillPoly(np.zeros((1080, W), np.uint8), S(*p), 255, cv2.LINE_AA, 3)
box = lambda x0, y0, x1, y1: poly((x0, y0), (x1, y0), (x1, y1), (x0, y1))
disc = lambda x, y, r, ry=None: cv2.ellipse(np.zeros((1080, W), np.uint8), (round(x * 8), round(y * 8)), (round(r * 8), round((ry or r) * 8)), 0, 0, 360, 255, -1, cv2.LINE_AA, 3)
def rod(x0, y0, x1, y1, w):
    a = np.array([x1 - x0, y1 - y0], float); a /= np.hypot(*a); n = np.array([-a[1], a[0]]) * w / 2; p, q = np.array([x0, y0]) - a * w / 3, np.array([x1, y1]) + a * w / 3
    return poly(p + n, q + n, q - n, p - n)
def lay(over, mask, soft=.8):
    global im
    m = cv2.GaussianBlur(mask, (0, 0), soft)[..., None].astype(np.float32) / 255; im = np.clip(im * (1 - m) + over * m, 0, 255).astype(np.uint8)
def heal(mask, r=3, grow=1):
    global im
    m = cv2.dilate(mask, np.ones((2 * grow + 1,) * 2, np.uint8)) if grow else mask; im = cv2.inpaint(im, (m > 40).astype(np.uint8), r, cv2.INPAINT_TELEA)
flat = lambda mask, colour, soft=.7: lay(np.full_like(im, colour, np.uint8), mask, soft)
def plain(mask, r=9, dull=False):
    """dark dial and nothing on it: the darker half of what is round about, smoothed. `dull`: and the colour of the light that was in it goes too"""
    x, y, w, h = cv2.boundingRect(mask); x0, y0 = max(0, x - r), max(0, y - r); part = im[y0:y + h + r, x0:x + w + r]
    calm = cv2.GaussianBlur(cv2.erode(cv2.medianBlur(part, 5), np.ones((r, r), np.uint8)), (0, 0), 4)
    if dull: calm = np.repeat(calm.min(2, keepdims=True), 3, 2) * np.array([1.04, .98, .95])
    all_ = im.copy(); all_[y0:y + h + r, x0:x + w + r] = np.clip(calm.astype(int) + 3, 0, 255); lay(all_, mask)
def borrow(area, mask, start=None, other=other):
    """the same dial in the other picture, laid on this one"""
    x0, y0, x1, y1 = area; g, o = (cv2.cvtColor(i, cv2.COLOR_BGR2GRAY).astype(np.float32) for i in (im, other)); M = np.array(start or [[1, 0, x0], [0, 1, y0]], np.float32)
    keep = 255 - cv2.dilate(mask, np.ones((9, 9), np.uint8))[y0:y1, x0:x1]
    if not start: _, M = cv2.findTransformECC(g[y0:y1, x0:x1], o, M, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-6), None, 5)
    got = cv2.warpAffine(other, M, (x1 - x0, y1 - y0), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP).astype(np.float32)
    if '--fit' in sys.argv: print(area, M.round(3).tolist())
    a, b = (cv2.GaussianBlur(i, (0, 0), 9) for i in (im[y0:y1, x0:x1].astype(np.float32), got)); m = keep[..., None] / 255.
    got *= (a * m).sum((0, 1)) / (b * m).sum((0, 1)); all_ = im.astype(np.float32); all_[y0:y1, x0:x1] = got; lay(all_, mask)
def pen(ink, w, *p):
    global im
    big = cv2.polylines(np.zeros((1080, W), np.uint8), S(*p), False, 255, w, cv2.LINE_AA, 3); lay(np.full_like(im, ink, np.uint8), big, .45)
hsv = lambda: cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
green = lambda low=70: cv2.inRange(hsv(), (38, low, 40), (92, 255, 255))

# the sight's MODE knob, from a picture in which it is where the drills want it
borrow((1050, 470, 1190, 580), disc(1118.6, 526, 40.5), other=knob)

# the radar scope: the glass, black where the picture was
glass = disc(905, 447, 126, 126); glow = cv2.dilate(cv2.bitwise_and(green(55), glass), np.ones((7, 7), np.uint8)); heal(glow, 5, 1)
inner_ = box(828, 372, 988, 536); heal(cv2.bitwise_and(inner_, cv2.dilate(green(30), np.ones((5, 5), np.uint8))), 5, 1); lay(cv2.GaussianBlur(cv2.medianBlur(im, 9), (0, 0), 5), cv2.erode(inner_, np.ones((5, 5), np.uint8)), 6)

# the warning scope: its green off, the print under it back
g = cv2.bitwise_and(green(60), disc(1393.5, 356, 81)); heal(cv2.bitwise_or(g, cv2.bitwise_or(box(1378, 325, 1405, 349), cv2.bitwise_or(box(1382, 283, 1394, 297), box(1381, 420, 1412, 436)))), 4, 2)
grey = (150, 158, 154); ring = lambda r, a0, a1: [(1393.5 + r * np.cos(np.radians(a)), 356 + r * np.sin(np.radians(a))) for a in np.arange(a0, a1 + 1, 4)]
pen(grey, 1, (1390.2, 278), (1392.7, 342)); pen(grey, 1, (1394.4, 370), (1397.2, 433)); pen(grey, 1, (1372, 356.4), (1380, 356.3)); pen(grey, 1, (1407.4, 356.1), (1416, 356)); pen(grey, 1, *ring(13.9, 150, 392))

# the words that were alight: on the warning scope's buttons, the glare shield, the weapon lights and the panel
for b in ((1264, 551, 1293, 564), (1335, 548, 1369, 564), (1264, 601, 1296, 613), (1337, 601, 1373, 613), (1409, 580, 1444, 592), (1409, 599, 1444, 612)): plain(box(*b), dull=True)
plain(box(1215, 316, 1251, 338), dull=True); plain(box(480, 597, 531, 614), dull=True); plain(box(480, 619, 531, 637), dull=True)
for b in ((623, 963, 633, 993), (668, 961, 688, 973), (668, 978, 689, 990), (710, 960, 731, 972), (710, 977, 731, 989), (690, 1029, 704, 1062)): plain(box(*b), 7)
heal(cv2.bitwise_and(cv2.inRange(hsv(), (0, 60, 90), (18, 255, 255)), box(803, 988, 826, 1003)), 3, 2); plain(box(803, 988, 826, 1003), 7)
heal(cv2.bitwise_and(green(40), box(364, 898, 408, 918)), 3, 2)

# the dials
plain(box(394, 638, 436, 655), 7); plain(poly((516, 720), (523, 719), (526.5, 727), (520, 730)), 5)
rim = lambda r0, r1, a0, a1: poly(*[(697 + r * np.sin(np.radians(a)), 741 - r * .985 * np.cos(np.radians(a))) for r, A in ((r0, np.arange(a0, a1 + 1, 3)), (r1, np.arange(a1, a0 - 1, -3))) for a in A])
bare = np.median(im[752:768, 714:732].reshape(-1, 3), 0); flat(rim(41, 66.5, 163, 351), bare); flat(poly((706, 736), (706, 770), (668, 776), (652, 741), (668, 715), (690, 722)), bare, 1.5); flat(poly((636, 714), (634.5, 712), (639, 704), (643, 706)), bare); flat(poly((706, 779), (712, 774), (717, 800), (710, 803)), bare)      # the Mach card and the disc with its needle
borrow((1036, 662, 1182, 806), rod(1052, 745, 1108, 733, 11)); borrow((670, 826, 778, 932), rod(692, 908, 731, 871, 11)); plain(rod(717, 873.5, 736, 880, 10), 9); borrow((1066, 832, 1178, 930), rod(1134, 886, 1165, 890, 9))
borrow((1206, 744, 1296, 836), rod(1218, 792, 1237, 791, 8)); borrow((1316, 742, 1406, 832), rod(1327, 790, 1347, 788, 8)); plain(rod(1226, 787, 1237, 788, 4), 9); plain(rod(1339, 784, 1346, 784, 4), 9)
borrow((1208, 842, 1300, 934), rod(1219, 903, 1240, 893, 8), [[1, -.012, 1209], [0, .936, 838]]); borrow((1314, 740, 1412, 934), rod(1332, 898, 1352, 890, 8))
heal(rod(1223, 1009, 1243, 1005, 6), 3, 1); heal(rod(1335, 1003, 1353, 998, 6), 3, 1)
for x, y in ((1233.5, 876.5), (1234.6, 870.4), (1345, 872), (1343.8, 866)): heal(disc(x, y, 2.6), 3, 1)
plain(poly(*[(1370.5 + r * np.sin(np.radians(a)), 681 - r * np.cos(np.radians(a))) for r, A in ((33.6, range(-94, 40, 4)), (40.5, range(38, -95, -4))) for a in A]), 5)
plain(box(1347, 679, 1391, 692), 7)
for a in ((1066, 727, 1082, 744), (1077, 727, 1088, 744)): plain(box(*a), 5)
plain(box(1087, 717, 1099, 747), 5)
# the ball's index and the slip needle under it, the needles of the HSI: they are drawn on the moving dials of front.js
heal(poly((901.5, 704), (910, 702), (916, 713), (903, 714)), 3, 1); heal(poly((896, 838), (906.5, 838), (902.5, 850.5), (898, 848)), 3, 1); flat(poly((906.2, 848), (911.4, 856.4), (901.4, 856.4)), (196, 192, 186), .4); flat(box(884, 867, 932.5, 878), (30, 27, 26)); plain(poly((900, 880), (913, 880), (912, 889), (902, 889)), 7)
heal(rod(902.2, 948, 906, 1080, 7), 4, 1); heal(box(888, 1036, 916, 1056), 4, 1); heal(poly((845, 988), (853, 981), (858, 988), (850, 995)), 3, 1); heal(poly((888, 962), (896, 953), (902, 962), (900, 970), (891, 970)), 3, 1)
# the sight's depression reads 000 as on the jet's other picture, and the compass shows no heading
plain(box(1129, 403, 1161, 413), 5)
for x in (1135, 1145.3, 1155.6):
    big = np.zeros((1080, W), np.uint8); cv2.ellipse(big, (round(x * 8), round(408.2 * 8)), (round(2.5 * 8), round(4.1 * 8)), 0, 0, 360, 210, 1, cv2.LINE_AA, 3); lay(np.full_like(im, (190, 188, 184), np.uint8), big, .4)
flat(poly((1171, 0), (1261, 0), (1258, 11), (1176, 14)), (24, 21, 20), 1.2)
cv2.imwrite(OUT, im, [cv2.IMWRITE_JPEG_QUALITY, 92])
