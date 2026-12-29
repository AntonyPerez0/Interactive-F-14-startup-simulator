#!/usr/bin/env python3
"""The photo of the view `fight`, assets/m2000/fight-<rev>.jpg, and what is cut from others, tools/photos/m2000/fight-moved.jpg, -bare and -frame.

    python3 -I tools/instruments/m2000/hud-photo.py <page 19's picture> <out.jpg> [<out.webp>]

The glass and the weapon panels are in no one picture of Chuck's guide at a size that can be read. They were all taken from the same seat, so
one is a flat projection of the other:
  - page 40, the glass and the upper half of the panel (tools/photos/m2000/hud-clean.jpg: its needles are off already), is laid out .92 as big;
  - page 38, the main panel (main-clean.jpg, and the lever of ARME from the view `main`), goes on below it, by one homography found on 78 marks
    of the panel, within half a pixel. It has twice the detail;
  - page 19, the whole cockpit, fills what neither shows: the ends of the canopy bow and the two corners below.
HUD and MAIN below are what glass.js and fight.js take their own places by (`SEAT` there): one change means both.

Page 40 lay in the shade: it is lifted, and where it meets the main panel it is brought to that one's light, less and less further up. What is outside is painted
over by outside(); the displays are dark, the lamps out, the needles off."""
import pathlib, sys
import cv2, numpy as np

WIDE, OUT = sys.argv[1:3]
R = pathlib.Path(__file__).resolve().parents[3]; W, H = 1920, 1080; T = R / 'tools/photos/m2000'
K, Y0 = .92, 54
HUD = np.array([[K, 0, 960 - 960 * K], [0, K, -Y0 * K], [0, 0, 1.]])         # the view `hud` to this one
MAIN = np.array([[.514843, -.0867454, 457.389], [.00543073, .39623, 736.046], [1.692e-05, -9.71147e-05, 1]])
FAR = np.array([[1.67498, -.0031908, -602.257], [.0150507, 1.69271, -394.626], [2.06124e-05, 1.52218e-05, 1]])
load = lambda p: cv2.imread(str(p)).astype(np.float32)
lift = lambda im, g: (im / 255) ** g * 255


def fine(src, M, border=None):
    """seen from here, and calmly: painted twice as big and brought down"""
    b = cv2.warpPerspective(src, np.diag([2, 2, 1.]) @ np.array([[1, 0, .25], [0, 1, .25], [0, 0, 1.]]) @ M, (2 * W, 2 * H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
    return np.clip(cv2.resize(b, (W, H), interpolation=cv2.INTER_AREA), 0, 255)
def poly(*p): return cv2.fillPoly(np.zeros((H, W), np.uint8), [np.round(np.array(p, np.float32) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
def soft(m, s): return (cv2.GaussianBlur(m, (0, 0), s) if s else m)[..., None].astype(np.float32) / 255
def lay(im, over, m, s=1.): a = soft(m, s); return im * (1 - a) + over * a
calm = lambda v, w, s=9: cv2.GaussianBlur(v * w, (0, 0), s) / np.maximum(cv2.GaussianBlur(np.broadcast_to(w, v.shape).copy(), (0, 0), s), 1e-3)


# ---- the three, seen from here
top = load(T / 'hud-clean.jpg'); levers = top[1080:].copy(); top = lift(top[:1080], .74); levers = lift(levers, .74)
hud = fine(top, HUD); hud_there = fine(np.full_like(top, 255), HUD)[..., 0] > 250
taken = load(R / 'assets/m2000/main-1.jpg'); bare = load(T / 'main-clean.jpg'); moved = load(T / 'main-moved.jpg')
panel = fine(bare, MAIN)
wide = fine(lift(load(WIDE), .62), FAR)

# ---- where each is. What stands out from the panel, the HUD's box and the one under it, is the first one's
JOIN = [(481.2, 762.7), (793.1, 762.7), (793.1, 865.5), (1149.7, 865.5), (1149.7, 789), (1303.7, 789), (1303.7, 729.9), (1410.9, 729.9), (1413.9, 856), (1425.8, 869), (1425.8, 1084.5), (495.2, 1084.5), (492.2, 943.4), (481.2, 895.8)]
main_m = np.minimum(poly(*JOIN), cv2.erode((fine(np.full_like(bare, 255), MAIN)[..., 0] > 252).astype(np.uint8), np.ones((5, 5), np.uint8)) * 255)
FRONT = poly((746.4, 438.9), (1188.4, 438.9), (1188.4, 689.2), (1152.7, 697.1), (1152.7, 868), (789.2, 868), (789.2, 697.1), (746.4, 689.2))
SHELF = cv2.bitwise_and(poly((753.4, 478.6), (439.5, 786.5), (395.8, 846.1), (399.8, 955.4), (1496.4, 955.4), (1476.5, 875.9), (1297.7, 637.5), (1188.4, 498.5)), 255 - FRONT)      # the panel under its hood

# ---- light: the panel of the first picture gets that of the second where they meet
w = (main_m > 250).astype(np.float32)[..., None] * hud_there[..., None] * (SHELF > 250)[..., None]
ratio = np.log((cv2.GaussianBlur(panel.mean(2), (0, 0), 6) + 6) / (cv2.GaussianBlur(hud.mean(2), (0, 0), 6) + 6)); ratio = np.clip(ratio, -.2, .75)
num = cv2.GaussianBlur(ratio * w[..., 0], (0, 0), 70); den = cv2.GaussianBlur(w[..., 0], (0, 0), 70)
gain = np.exp(num / np.maximum(den, .06) * soft(SHELF, 5)[..., 0])[..., None]
hud = np.clip(hud * gain, 0, 255)

# the ends of the canopy bow: it is near the eye, and that was not in the same place on page 19. So it goes on as it is at the edge, along its own lines, as in a mirror
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); LEFT, RIGHT = 84, 1836; there = cv2.erode(hud_there.astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
def whole(im, src):
    for side, SLOPE in ((LEFT, ((0, -.62), (120, -.78), (227, -.95), (365, -1.36), (1080, -1.36))), (RIGHT, ((0, .52), (100, .62), (290, .98), (350, 1.3), (1080, 1.3)))):
        d = (side - xx) if side == LEFT else (xx - side); y0 = yy.copy(); s = 1 if side == RIGHT else -1
        for _ in range(4): y0 = yy - d * s * np.interp(y0, *zip(*SLOPE)).astype(np.float32) * (1 + d / 900)      # the height at which its line crosses the edge
        sl = np.interp(y0, *zip(*SLOPE)).astype(np.float32); got = cv2.remap(src.astype(np.float32), xx + (2 * d if side == LEFT else -2 * d), y0 - d * s * sl, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
        im = lay(im, got, ((d > -3) & (y0 < 700)).astype(np.uint8) * 255, 0)
    return lay(im, src, there, 1.5)
im = whole(wide, hud)

# ---- the edge of all that stands before the sky, with how solid it is under it: that of the view `hud`. fight.js lays it over the sky
frame = load(T / 'hud-frame.jpg'); ink = np.clip(fine(lift(frame[:1080], .74), HUD) * gain, 0, 255); solid = fine(frame[1080:], HUD)
cv2.imwrite(str(T / 'fight-frame.jpg'), np.clip(np.vstack([whole(np.zeros_like(im), ink), whole(np.zeros_like(im), solid)]), 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93])

def with_main(im, src): return lay(im, src, main_m, 1.2)
clean = with_main(im, panel)
# the lever of ARME as the view `main` has it, down
arm = np.zeros(bare.shape[:2], np.uint8); cv2.fillPoly(arm, [np.int32([(148, 486), (152, 480), (168, 483), (171, 493), (168, 516), (161, 535), (152, 546), (136, 547), (124, 541), (123, 524), (130, 507), (147, 490)])], 255)
photo = with_main(im, fine(lay(bare, taken, arm, 1.2), MAIN))


def flat(im, q, top, foot):
    m = poly(*q); ys = np.nonzero(m.max(1))[0]; t = np.clip((np.arange(H)[:, None, None] - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1); return lay(im, (np.array(top)[::-1] * (1 - t) + np.array(foot)[::-1] * t) * np.ones((H, W, 1)), m, .5)


here = lambda x, y: (HUD[0, 0] * x + HUD[0, 2], HUD[1, 1] * y + HUD[1, 2])
def tidy(im):
    # what glows: the radio repeater, the fuel flow, the BINGO drums, which are all drawn
    im = flat(im, [here(*p) for p in ((657.5, 738.5), (727.5, 738.5), (727.5, 779), (657.5, 779))], (17, 20, 19), (14, 17, 16))
    im = flat(im, [here(*p) for p in ((1458, 905.5), (1495, 905.5), (1495, 927.5), (1458, 927.5))], (18, 24, 21), (14, 18, 16))
    return im


photo, clean = tidy(photo), tidy(clean)

# ---- the knob ENV. Its white mark runs along its side, from the panel (`foot`) to its face, which leans down to us and hides what is behind it
FOOT, FACE, MARK = (818.2, 927.2, 14.2), (815.3, 941.3, 11), {'7': -92, '11': -62, '15': -28, '25': 50, '33': 112, '40': 178}
on = lambda c, a, r=0: here(c[0] + (c[2] + r) * np.sin(np.radians(a)), c[1] - (c[2] + r) * np.cos(np.radians(a)))
def stroke(a, b, w): m = np.zeros((H * 4, W * 4), np.uint8); cv2.line(m, *[tuple(int(round((v + .5) * 4 * 16)) for v in p) for p in (a, b)], 255, round(w * 4), cv2.LINE_AA, 4); return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA)
def env(im): m = stroke(on(FOOT, -36.5), on(FACE, -40), 5); return cv2.inpaint(np.clip(im, 0, 255).astype(np.uint8), (m > 90).astype(np.uint8), 3, cv2.INPAINT_TELEA).astype(np.float32)


photo, clean = env(photo), env(clean)
out = np.clip(np.round(photo), 0, 255).astype(np.uint8); cv2.imwrite(OUT, out, [cv2.IMWRITE_JPEG_QUALITY, 90])
if len(sys.argv) > 3: cv2.imwrite(sys.argv[3], out, [cv2.IMWRITE_WEBP_QUALITY, 84])

# ---- the other positions. fight-moved: this photo with ARME up, and in the place of the levers those of page 40's other pictures. fight-bare: without the lever of ARME, and the lowest positions
over = clean.copy(); up = np.zeros(bare.shape[:2], np.uint8); cv2.rectangle(up, (117, 455), (182, 552), 255, -1); m = fine(np.repeat(up[..., None], 3, 2).astype(np.float32), MAIN)[..., 0]
over = lay(over, fine(moved, MAIN), np.clip(m, 0, 255).astype(np.uint8), 0)
def lever(to, frm, r=22, light=1):                                                           # `frm` in the lower half of hud-clean, `to` on page 40: its ring's middle
    global over
    s = np.zeros_like(levers); x, y = frm; m = cv2.circle(np.zeros((H, W), np.uint8), (round(x * 8), round(y * 8)), r * 8, 255, -1, cv2.LINE_AA, 3)
    M = HUD @ np.array([[1, 0, to[0] - x], [0, 1, to[1] - y], [0, 0, 1.]]); a = fine(np.repeat(m[..., None], 3, 2).astype(np.float32), M)[..., :1] / 255; over = over * (1 - a) + np.clip(fine(levers, M) * light, 0, 255) * a
lever((878, 928.5), (1212.6, 930))                                            # CCLT / PRED, down
lever((1063.3, 852.6), (1063.3, 852.6)); lever((1062.6, 930), (1162.6, 930))
lever((578.6, 861), (778.6, 861), 9, gain)                                     # NORM / VRILLE, down
low = clean.copy()
for to, frm in (((1063.3, 852.6), (1113.3, 852.6)), ((1062.6, 930), (1212.6, 930))):
    keep, over = over, low; lever(to, frm); low, over = over, keep
for n, (k, a) in enumerate(MARK.items()):                                       # and the knob six times, side by side from 40, 40, sixty apart; its foot in the middle
    m = stroke(on(FOOT, a), on(FACE, a), 1.7) if a < 170 else stroke(on(FACE, a), on(FACE, a, -4.5), 1.7); got = lay(clean, np.full_like(clean, 226), m, 0)
    x, y = (int(round(v)) for v in here(*FOOT[:2])); low[10:80, 10 + 60 * n:70 + 60 * n] = got[y - 30:y + 40, x - 30:x + 30]
print('ENV: the middle of its foot', [int(round(v)) for v in here(*FOOT[:2])])
for name, im in (('moved', over), ('bare', low)): cv2.imwrite(str(T / f'fight-{name}.jpg'), np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
