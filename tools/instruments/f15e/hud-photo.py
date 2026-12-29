#!/usr/bin/env python3
"""The photo of the view `fight`, assets/f15e/fight-<rev>.jpg, from two DCS pictures of Chuck's F-15E guide (pages 39 and 63).

    python3 -I tools/instruments/f15e/hud-photo.py <page 39's picture> <page 63's picture> <out.jpg>

Page 39 is the whole cockpit from the pilot's seat: the part from the top of the HUD to under MASTER ARM is laid out 1920 wide, 1.2934 times as
big as it was. Page 63 is the same panel in the same flight from closer by and has nearly twice the detail, so each piece of the panel (the frame
of a display, the upfront control, a group of dials) is laid over its place here, one homography for each, brought to this picture's own light. The
eye was not in quite the same place, so what stands out from the panel, the radios' white knobs, stays page 39's.

Then what the trainer draws itself is taken off: the pages, the letters, the HUD's symbols, lamps and needles. The faces of the dials without their
needles come from the view `front`.."""
import pathlib, re, sys
import cv2, numpy as np

A, B, OUT = sys.argv[1:4]
R = pathlib.Path(__file__).resolve().parents[3]; W, H, K, X0, Y0 = 1920, 1080, 1.2934, 250, 208
lift = lambda p: ((cv2.imread(p).astype(np.float32) / 255) ** .8 * 255).astype(np.uint8)          # the panel lay in the shadow
near = lift(B)
raw = cv2.warpAffine(lift(A), np.array([[K, 0, -X0 * K + (K - 1) / 2], [0, K, -Y0 * K + (K - 1) / 2]]), (W, H), flags=cv2.INTER_LANCZOS4).astype(np.float32); im = raw.copy()

# page 63 to this picture, found by the marks on each piece and then fitted to a tenth of a pixel or so
NEAR = {
 'L': [[0.573874, -0.124331, 345.716], [-0.0168597, 0.542685, 424.154], [-5.5275e-05, -0.000118365, 1.0]],
 'R': [[0.581298, -0.117573, 340.525], [-0.0153276, 0.552267, 422.844], [-5.32611e-05, -0.00010973, 1.0]],
 'U': [[0.581982, -0.108647, 325.345], [-0.0160042, 0.494839, 463.841], [-4.91713e-05, -0.000123626, 1.0]],
 'H': [[0.622525, -0.0963733, 309.691], [0.00744979, 0.52679, 442.831], [-2.59935e-05, -0.000110953, 1.0]],
 'low': [[0.580432, -0.116711, 348.206], [-0.0139677, 0.563812, 405.273], [-5.55167e-05, -0.000104115, 1.0]],
 'lowR': [[0.561848, -0.100061, 353.932], [-0.0258074, 0.572516, 406.891], [-6.59619e-05, -9.33674e-05, 1.0]],
 'C': [[0.577616, -0.124722, 345.711], [-0.0141747, 0.545891, 422.596], [-5.2677e-05, -0.000115921, 1.0]],
 'hyd': [[0.625876, -0.0891615, 289.463], [-0.0320978, 0.579049, 454.383], [-4.3898e-05, -9.1819e-05, 1.0]],
 'fire': [[0.570359, -0.0849478, 341.343], [-0.0605789, 0.627983, 413.964], [-0.000112986, -2.94143e-05, 1.0]],
 'lampL': [[0.554813, -0.176378, 352.999], [-0.0219697, 0.501034, 420.295], [-6.85284e-05, -0.000194935, 1.0]],
 'lampR': [[0.935119, -0.496794, 132.633], [0.0689817, 0.530313, 401.827], [0.000107512, -0.00038719, 1.0]] }
# the view `front` to this picture: src/aircraft/f15e/instruments/fight.js has the same three
FRONT = {
 'low': [[0.564747, -0.109154, 412.301], [-0.00100435, 0.49277, 466.656], [-7.2494e-06, -0.000111821, 1.0]],
 'lowR': [[0.575987, -0.124603, 415.875], [0.00768499, 0.48897, 462.565], [2.91942e-06, -0.000120283, 1.0]],
 'hyd': [[0.441081, -0.0888308, 515.447], [-0.0600828, 0.451922, 544.715], [-5.3818e-05, -8.97636e-05, 1.0]] }
WHERE = {
 'L': [(482, 555), (505, 546), (780, 546), (796, 562), (788, 628), (780, 632), (780, 694), (790, 700), (796, 840), (782, 852), (484, 852)], 'R': [(1162, 553), (1400, 553), (1424, 575), (1424, 850), (1404, 858), (1118, 852), (1118, 690), (1152, 684), (1162, 600)],
 'hyd': [(1412, 612), (1470, 612), (1524, 725), (1524, 843), (1412, 843)], 'fire': [(384, 640), (400, 640), (482, 620), (482, 836), (384, 836)], 'lampL': [(580, 480), (752, 480), (752, 538), (580, 538)], 'lampR': [(1150, 474), (1300, 474), (1300, 540), (1150, 540)],
 'low': [(425, 860), (520, 860), (800, 860), (800, 1060), (520, 1060), (425, 1060)], 'lowR': [(1100, 864), (1424, 864), (1424, 905), (1476, 915), (1476, 960), (1470, 1070), (1205, 1070), (1205, 1026), (1100, 1022)], 'C': [(826, 844), (1076, 850), (1079, 1028), (1052, 1030), (1000, 1078), (822, 1078)],
 'H': [(806, 767), (1104, 777), (1100, 836), (1050, 846), (865, 846), (806, 818)],
 'U': [(797, 475), (1143, 475), (1135, 560), (1131, 628), (1106, 628), (1104, 690), (1112, 700), (1118, 778), (802, 778), (808, 700), (822, 690), (822, 628), (794, 628), (795, 560)] }

# the glass of the three displays, a sheet of 480 by 480 (glass.js), its corners top left, top right, bottom left, bottom right, and how round they are
SCREEN = { 'L': ([[519.3, 580.1], [756.4, 581.7], [518.6, 816.0], [755.8, 817.9]], 56), 'R': ([[1150.6, 583.4], [1387.6, 585.6], [1152.1, 820.1], [1389.3, 822.2]], 56), 'C': ([[852.8, 877.2], [1051.6, 878.5], [851.8, 1075.7], [1051.0, 1077.3]], 82) }
# the six windows of the upfront control: those of the view `ufc`, brought here
UFC = [[[836.7, 471.7], [1094.6, 473.9], [837.2, 490.0], [1093.2, 490.7]], [[837.9, 505.8], [1092.0, 507.7], [837.7, 522.9], [1090.4, 524.2]], [[838.7, 538.3], [1088.9, 540.2], [839.3, 555.1], [1087.5, 555.8]], [[839.8, 570.8], [1085.9, 572.0], [839.6, 585.6], [1084.9, 586.7]], [[840.4, 601.8], [1083.1, 601.7], [840.4, 616.1], [1081.6, 616.3]], [[840.9, 631.3], [1080.7, 632.2], [841.2, 645.2], [1079.6, 646.1]]]


def poly(*p): return cv2.fillPoly(np.zeros((H, W), np.uint8), [np.round(np.array(p, np.float32) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
def lay(over, mask, soft=1.):
    global im
    m = (cv2.GaussianBlur(mask, (0, 0), soft) if soft else mask)[..., None].astype(np.float32) / 255; im = im * (1 - m) + over * m
def fine(src, M):
    """seen from here, and calmly: painted twice as big and brought down"""
    b = cv2.warpPerspective(src, np.diag([2, 2, 1.]) @ np.array([[1, 0, .25], [0, 1, .25], [0, 0, 1.]]) @ np.array(M), (2 * W, 2 * H), flags=cv2.INTER_CUBIC); return cv2.resize(b, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
def at(M, p): return cv2.perspectiveTransform(np.float64([p]), np.array(M))[0]
def sheet(q, r):
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [480, 0], [0, 480], [480, 480]]), np.float32(q)); a = np.radians(np.arange(0, 91, 6))
    return poly(*at(M, [(x + np.cos(b) * r, y + np.sin(b) * r) for x, y, t in ((r, r, 180), (480 - r, r, 270), (480 - r, 480 - r, 0), (r, 480 - r, 90)) for b in a + np.radians(t)]))
def flat(mask, top, foot, soft=.7):
    ys = np.nonzero(mask.max(1))[0]; t = np.clip((np.arange(H)[:, None, None] - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1); lay((np.array(top)[::-1] * (1 - t) + np.array(foot)[::-1] * t) * np.ones((H, W, 1)), mask, soft)


lit = np.zeros((H, W), np.uint8)                                              # what glows differently in the two is no measure of the light
for q, r in SCREEN.values(): lit |= sheet(q, r)
for a, b, c, d in UFC: lit |= poly(a, b, d, c)
lit = cv2.dilate(lit, np.ones((5, 5), np.uint8)); calm = lambda v, w: cv2.GaussianBlur(v * w, (0, 0), 9) / np.maximum(cv2.GaussianBlur(np.broadcast_to(w, v.shape).copy(), (0, 0), 9), .02)
free = (lit < 9)[..., None].astype(np.float32)
for k in ('L', 'R', 'hyd', 'fire', 'lampL', 'lampR', 'low', 'lowR', 'C', 'U', 'H'):
    got = fine(near, NEAR[k]); lay(got * np.clip((calm(raw, free) + 4) / (calm(got, free) + 4), .6, 1.5), poly(*WHERE[k]), 1.2)

# the displays, the upfront control and the engine monitor: dark glass
for k, (q, r) in SCREEN.items(): flat(sheet(q, r) & (poly((1153.5, 560), (1400, 560), (1400, 830), (1153.5, 830)) if k == 'R' else 255), (17, 19, 19), (10, 11, 11))      # the frame hides a little of the right one
for (a, b, c, d), ink in zip(UFC, ((8, 9, 9), (22, 11, 9), (22, 11, 9), (30, 7, 6), (7, 8, 8), (7, 8, 8))): flat(poly(a, b, d, c), ink, ink, .5)
flat(poly(*at(FRONT['lowR'], [(1389, 780), (1538, 780), (1555, 797), (1549, 920), (1530, 937), (1380, 936), (1363, 920), (1370, 797)])), (4, 4, 4), (4, 4, 4), .5)

# the dials without their needles. Their light is that of the dial they are laid on
art = (R / 'src/aircraft/f15e/instruments/front.art.js').read_text(); atlas = cv2.imread(str(R / re.search(r"src:'([^']+)'", art)[1]), cv2.IMREAD_UNCHANGED)
def face(name, k):
    sx, sy, w, h, x, y = map(int, re.search(rf"\n    {name}: \[([\d, ]+)\]", art)[1].split(',')); cut = atlas[sy:sy + h, sx:sx + w]; full = np.zeros((H, W, 4), np.uint8); full[y:y + h, x:x + w] = cut
    m = np.clip(fine(full[..., 3], FRONT[k]), 0, 255).astype(np.uint8); full[..., :3][full[..., 3] == 0] = 14; got = fine(full[..., :3], FRONT[k]); sure = m > 250
    a = [np.percentile(v.mean(2)[sure], (40, 95)) for v in (got, im)]; g = min(1.7, (a[1][1] - a[1][0]) / max(20, a[0][1] - a[0][0])); dark = [np.percentile(v[sure], 40, axis=0) for v in (got, im)]; lay(np.clip((got - dark[0]) * g + dark[1], 4, 235), m, 0)
for n in ('asi', 'alt', 'aoa', 'vvi'): face(n, 'low')
for n in ('cabin', 'fuel'): face(n, 'lowR')
for n in ('util', 'pc1', 'pc2'): face(n, 'hyd')
# LASER ARMED and A/A were lit
flat(poly((1435.5, 684.5), (1456, 684.5), (1456, 703), (1435.5, 703)), (7, 7, 7), (6, 6, 6), .6)
s = im[830:842, 927:950].copy(); full = im.copy(); full[830:842, 885:908] = s; lay(full, poly((887, 831.5), (906.5, 831.5), (906.5, 840), (887, 840)), .7)

# the HUD's symbols. The sky of this picture is painted over anyway, but nothing of them may show before that
b, g, r = [raw[..., i] for i in range(3)]; green = g - (r + b) / 2; m = ((green - cv2.GaussianBlur(green, (0, 0), 14)) > 7).astype(np.uint8) * 255; m &= poly((694, 66), (852, 24), (1096, 25), (1210, 56), (1246, 70), (1210, 240), (1192, 345), (1120, 384), (984, 400), (978, 360), (934, 360), (928, 400), (850, 400), (740, 358), (716, 330), (706, 240))
im = cv2.inpaint(np.clip(im, 0, 255).astype(np.uint8), cv2.dilate(m, np.ones((5, 5), np.uint8)), 5, cv2.INPAINT_TELEA)
cv2.imwrite(OUT, im, [cv2.IMWRITE_JPEG_QUALITY, 86])
