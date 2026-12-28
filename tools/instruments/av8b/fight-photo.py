#!/usr/bin/env python3
"""Put together the photo of the view `fight` of the Harrier: the HUD, both displays and MASTER ARM in one picture.

    python3 -I tools/instruments/av8b/fight-photo.py [--look <folder>]

Chuck's guide has them together in a picture that is 1475 pixels wide (page 167, tools/photos/av8b/fight-panel.jpg). It stands here as large as it is, `DX` from the left. What is
missing at the sides is mostly sky, which the page paints (win-fight.src.json); the canopy's bow in the two upper corners, with its mirrors, is that of the picture of the whole
cockpit (page 11, fight-wide.jpg), made larger until it goes on from what page 167 shows of it. A/G is dark as it is in fight-nav.jpg (page 166). All that was alight, in the HUD, on the
displays and in the windows, is taken out: this is the cockpit in the dark."""
import pathlib, sys
import cv2, numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[3]; PHOTOS = ROOT / 'tools/photos/av8b'; W, H, DX = 1920, 1080, 249
rd = lambda n: cv2.imread(str(PHOTOS / n)); one = rd('fight-panel.jpg'); w = one.shape[1]
K, TX, TY = 1.66, -671.2, -492.4                                            # where a pixel of fight-wide lands
wide = cv2.warpAffine(cv2.bilateralFilter(rd('fight-wide.jpg'), 5, 14, 2), np.float32([[K, 0, TX], [0, K, TY]]), (W, H), flags=cv2.INTER_CUBIC)


def area(*P, soft=0):
    m = np.zeros((H, W), np.uint8)
    for p in P: cv2.fillPoly(m, [np.round(np.float32(p) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    m = m.astype(np.float32) / 255
    return (cv2.GaussianBlur(m, (0, 0), soft) if soft else m)[..., None]


box = lambda x, y, X, Y: [[x, y], [X, y], [X, Y], [x, Y]]
o = cv2.copyMakeBorder(one, 0, 0, DX, W - DX - w, cv2.BORDER_REFLECT).astype(np.float32)
# the mirrors show a sky that stands still, so there is not much to be seen in them
glassy = cv2.GaussianBlur(wide, (0, 0), 9).astype(np.float32) * .55 + cv2.GaussianBlur(wide, (0, 0), 60).astype(np.float32) * .27
m = area([[-20, 30], [30, 41], [70, 58], [94, 78], [100, 92], [98, 108], [92, 124], [-20, 332]], [[1802, 96], [1803, 82], [1812, 72], [1870, 42], [1892, 38], [1940, 50], [1940, 334], [1808, 122]], soft=1.6)
wide = wide * (1 - m) + glassy * m
m = area([[58, 193], [62, 190], [38, 231], [-6, 296], [-6, 283], [30, 231]], soft=.7); wide = wide * (1 - m) + np.array([18, 21, 23]) * m      # the lower edge of the left one's frame is lost against the ground
s = np.clip((np.abs(np.arange(W) - (DX + w / 2)) - (w / 2 - 14)) / 12, 0, 1)[None, :, None]; o = o * (1 - s) + wide * s
# the box under the left window goes on for a hand's breadth
k = o[1066:1078, 250:262].reshape(-1, 3).mean(0); m = area([[252, 1056], [236, 1061], [160, 1082], [252, 1082]], soft=.8); m[:, 252:] = 0; o = o * (1 - m) + k * m
# lights out
nav = rd('fight-nav.jpg').astype(np.float32); m = np.zeros((H, W, 1), np.float32); x, y, a, b = 383, 762, 44, 24; p = nav[y - 8:y - 8 + b, x - DX - 13:x - DX - 13 + a]; m[y:y + b, x:x + a] = 1; m = cv2.GaussianBlur(m, (0, 0), 1.2)[..., None]
q = o.copy(); q[y - 6:y + b + 6, x - 6:x + a + 6] = nav[y - 14:y - 2 + b, x - DX - 19:x - DX - 7 + a]; o = o * (1 - m) + q * m
hud = area([[765, 30], [1130, 30], [1190, 110], [1150, 478], [780, 445], [735, 110]])[..., 0] > 0
b, g, r = [o[..., i] for i in range(3)]; ink = hud & (g - np.maximum(r, b * .97) > 14); ink = cv2.dilate(ink.astype(np.uint8), np.ones((5, 5), np.uint8)); ink[436:500, 806:882] = 0
o = cv2.inpaint(np.clip(o, 0, 255).astype(np.uint8), ink, 5, cv2.INPAINT_TELEA).astype(np.float32)
for P in ([[483, 757.5], [692.5, 757.5], [696, 891.5], [743.5, 891.5], [746, 995], [743, 999], [491, 1000.5]], [[1210.5, 763], [1437, 763], [1430, 995], [1425, 1000], [1181, 1002.5], [1180, 943.5], [1208.5, 943.5]]):       # the displays
    m = area(P, soft=.5); o = o * (1 - m) + np.array([9, 7, 6]) * m
for P in (box(818, 776, 848.5, 799), box(1102, 774, 1137, 798)): m = area(P, soft=.8); o = o * (1 - m) + np.array([5, 7, 6]) * m
for P in (box(445, 1076.5, 471, 1090), box(488, 1076.5, 526, 1090), box(545, 1076.5, 582, 1090), box(611, 1076.5, 629, 1090), box(658, 1076.5, 713, 1090)): m = area(P); o = o * (1 - m) + np.array([12, 13, 14]) * m
o = np.clip(o, 0, 255).round().astype(np.uint8)
out = pathlib.Path(sys.argv[sys.argv.index('--look') + 1]) / 'fight-1.jpg' if '--look' in sys.argv else ROOT / 'assets/av8b/fight-1.jpg'
cv2.imwrite(str(out), o, [cv2.IMWRITE_JPEG_QUALITY, 93, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
# MASTER ARM the other way, from the picture of an approach (page 169), as bright as the sun makes this one: for the switch's cut-outs (tools/parts/av8b/fight.json)
if '--look' not in sys.argv:
    x, y, a, b = 358, 946, 86, 99; to = one[y:y + b, x - DX:x - DX + a].astype(np.float32); HERE = [[361.5, 949], [436.5, 949], [366.5, 1043.5], [441.5, 1043]]; THERE = [[120, 944], [194, 944], [124.5, 1037], [198.5, 1037]]      # the corners of its striped plate
    m = cv2.getPerspectiveTransform(np.float32(THERE), np.float32(HERE) - np.float32([x, y])); fit = cv2.warpPerspective(rd('fight-off.jpg'), m, (a, b), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    ok = np.zeros((b, a), bool); ok[5:95, 6:78] = True; ok[44:88, 8:70] = False
    raw = np.clip(fit * [1.25, 1.42, 1.5] + 14, 0, 255)
    for i in range(3): g, c = np.polyfit(fit[..., i][ok], to[..., i][ok], 1); fit[..., i] = fit[..., i] * g + c
    alt = o.astype(np.float32); put = lambda p, *P, soft=.7: (lambda m: alt[y:y + b, x:x + a] * (1 - m) + p * m)(area(*P, soft=soft)[y:y + b, x:x + a])
    ball = [[382.5, 1008], [387, 1002], [393, 1000], [396, 1005], [394.5, 1012], [397, 1019], [398, 1023], [391, 1023], [388, 1019]]; back = np.zeros_like(fit); back[:] = o[y:y + b, 2 * 407 - np.arange(x, x + a)]      # the plate under the lever, and the other half of its collar turned round
    alt[y:y + b, x:x + a] = put(fit, ball); alt[y:y + b, x:x + a] = put(back, [[394, 1003], [400, 998], [407, 998], [407, 1016], [400, 1016], [396, 1013]]); alt[y:y + b, x:x + a] = put(raw, [[404, 997], [411, 1003], [404, 1023], [400, 1032], [393, 1037], [388, 1034], [389, 1024], [396, 1008]])
    cv2.imwrite(str(PHOTOS / 'fight-alt.jpg'), np.clip(alt, 0, 255).round().astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 94])
