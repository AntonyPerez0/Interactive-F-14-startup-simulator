#!/usr/bin/env python3
"""The photo of the HUD view, assets/f14b/hud-<rev>.jpg, from four DCS pictures of Chuck's F-14B guide (pages 407, 48 and 47) and the front panel's photo.

    python3 tools/instruments/f14b/hud-photo.py <page 407's picture> <page 48's second> <page 48's first> <page 47's> <out.jpg>

Page 407's has the glass, the armament panel and the whole VDI, large, but only 778 pixels of width: it is the middle. Both sides are page 48's
picture, the same cockpit from a little further back, bent so that it goes on where the middle ends: hud-joint.src.json says where each point of it is.
The dials come from the front panel's photo with their needles taken off, each laid where AT in instruments/hud.js has it, so that what is drawn on
them later fits; the armament panel's windows and legends too. Whatever the trainer draws itself is dark. What is outside is painted over by hud.js.
Beside the photo it writes what the switches are cut from, into tools/photos/f14b: hud-lit, every legend and lamp lit and MASTER ARM on,
and hud-open, MASTER ARM's guard open with no lever in it."""
import json, pathlib, re, sys
import cv2, numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]
MID, SIDE, LOW, NEAR, OUT = sys.argv[1:6]
W, H, X0 = 1920, 1080, 620                                                    # X0: where the middle begins
lift = lambda im, g=.7: ((im.astype(np.float32) / 255) ** g * 255).astype(np.float32)
read = lambda p: cv2.imread(str(p))
poly = lambda *p: cv2.fillPoly(np.zeros((H, W), np.uint8), [np.round(np.array(p, np.float32) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3).astype(np.float32) / 255
disc = lambda x, y, r: cv2.circle(np.zeros((H, W), np.uint8), (round(x * 8), round(y * 8)), round(r * 8), 255, -1, cv2.LINE_AA, 3).astype(np.float32) / 255
rect = lambda x0, y0, x1, y1: poly((x0, y0), (x1, y0), (x1, y1), (x0, y1))
soft = lambda m, s: cv2.GaussianBlur(m, (0, 0), s)


def lay(im, over, mask, s=.8): m = (soft(mask, s) if s else mask)[..., None]; im[:] = im * (1 - m) + over * m


# ---------------------------------------------------------------- the front panel's photo without its needles, and with every lamp lit
def atlas(js, img, names):
    s = (ROOT / js).read_text(); A = np.asarray(Image.open(ROOT / re.search(img, s).group(0)).convert('RGBA'), np.float32)[..., [2, 1, 0, 3]]
    return A, {n: [int(float(v)) for v in re.search(r'\b%s: \[([^\]]+)\]' % n, s).group(1).split(',')[:6]] for n in names}


def stick(im, A, b, dx=0):
    x, y, w, h, X, Y = b; p = A[y:y + h, x:x + w]; a = p[..., 3:] / 255; X += dx; im[Y:Y + h, X:X + w] = im[Y:Y + h, X:X + w] * (1 - a) + p[..., :3] * a


front = read(ROOT / 'assets/f14b/pilot-front.jpg').astype(np.float32)
for area, names in (('flight', 'vsi ralt alt asi bdhi sai g aoa sweep'), ('engine', 'rpm nozL nozR tit fuel fuelCtr w1 w2 w8 w9 ts vhf'), ('displays', 'rwr')):
    A, F = atlas(f'src/aircraft/f14b/instruments/{area}.art.js', r'assets/f14b/inst[^\']+', names.split())
    for b in F.values(): stick(front, A, b)
parts = (ROOT / 'src/aircraft/f14b/parts.js').read_text(); P = np.asarray(Image.open(ROOT / re.search(r'assets/f14b/parts-pilot-front[^\']+', parts).group(0)).convert('RGBA'), np.float32)[..., [2, 1, 0, 3]]
lit = None
for state in ('dark', 'lit'):
    if state == 'lit': lit = front.copy()
    for k in ('gunRate', 'swCool', 'mslPrep', 'modeStp', 'masterCaution'):
        spec = json.loads(re.search(r'\n   %s: (\{.*\})[,\n]' % k, parts).group(1).rstrip(','))
        if state == 'dark': stick(front, P, spec['base'])
        else:
            for m in spec['move']: stick(lit, P, m['box'])
A, F = atlas('src/aircraft/f14b/instruments/engine.art.js', r'assets/f14b/inst[^\']+', ['seamLock', 'hotTrig'])
for b in F.values(): stick(lit, A, b)

# ---------------------------------------------------------------- the sides
grid = np.array(json.loads((HERE / 'hud-joint.src.json').read_text())['grid'], np.float32)
x, y = np.meshgrid((np.arange(W, dtype=np.float32) + 30) / 30, (np.arange(H, dtype=np.float32) + 30) / 30)
at = cv2.remap(grid, x, y, cv2.INTER_LINEAR)
im = lift(cv2.remap(read(SIDE), at[..., 0], at[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT))
# the lower panel, left: the other picture of page 48 shows more of it
grid = np.array(json.loads((HERE / 'hud-joint.src.json').read_text())['low'], np.float32); x, y = np.meshgrid((np.arange(W, dtype=np.float32) - 120) / 30, (np.arange(H, dtype=np.float32) - 960) / 30)
at = cv2.remap(grid, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
lay(im, lift(cv2.remap(read(LOW), at[..., 0], at[..., 1], cv2.INTER_CUBIC), .8), poly((214, 1003), (300, 1003), (620, 1005.5), (640, 1005.5), (640, 1090), (160, 1090)), 1)
# the sun is on this panel's corner in one picture and not in the other
v = im.mean(2, keepdims=True); shade = np.where(v > 105, v * .30 + 72, v) * np.array([1.12, .98, .88], np.float32)
lay(im, np.minimum(im, shade), soft(poly((1380, 640), (1440, 680), (1500, 735), (1560, 860), (1620, 990), (1620, 1080), (1380, 1080)), 3), 1)

# ---------------------------------------------------------------- the middle
mid = lift(read(MID)); full = im.copy(); full[:, X0:X0 + mid.shape[1]] = mid
ramp = np.zeros((H, W), np.float32); r = np.clip(np.minimum(np.arange(W) - X0, X0 + mid.shape[1] - 1 - np.arange(W)) / 9, 0, 1); ramp[:] = r
lay(im, full, ramp, 0)

# ---------------------------------------------------------------- dials, from the front panel
told = lambda name: json.loads(re.search(r'export const %s = (\{.*?\n\});' % name, (ROOT / 'src/aircraft/f14b/instruments/hud.js').read_text(), re.S).group(1))
AT, SEEN = told('AT'), told('SEEN')


def dial(k, mask, gain=1., s=.7):
    a, b, c, d, e, f = AT[k]; M = np.float32([[a, c, e], [b, d, f]])
    over = cv2.warpAffine(lift(front, .8) * gain, M, (W, H), flags=cv2.INTER_AREA if 0 else cv2.INTER_LINEAR); lay(im, over, cv2.warpAffine(mask, M, (W, H)) * (poly(*SEEN[k]) if k in SEEN else 1), s)


dial('scUhfA', rect(1414, 264, 1609, 343)); dial('scVuhf', rect(1415, 345.5, 1610, 424))
dial('scRwr', rect(1457, 429, 1656, 626)); dial('inVsi', disc(369.5, 339, 66.5)); dial('inAsi', disc(550.8, 306.7, 88.5)); dial('ndRadalt', disc(325.5, 524.5, 90)); dial('inAlt', disc(535.2, 518.8, 87))
dial('inBdhi', disc(1357, 527, 87)); dial('inSai', disc(1333, 351.4, 59)); dial('inG', disc(1522.2, 781, 51))
dial('inAoa', rect(585, 14, 627, 178), .8); dial('inSweep', rect(1280, 8, 1352, 182), .62)
dial('dgGear', rect(163, 645, 300, 737)); dial('dgNoz', disc(373.9, 781.7, 26)); dial('dgNozR', disc(438.2, 779.4, 26))
below = rect(X0 + 2, 1010.5, 672, H)
a, b, c, d, e, f = AT['tapeRpm']; M = np.float32([[a, c, e], [b, d, f]]); lay(im, cv2.warpAffine(lift(front, .8), M, (W, H)), cv2.warpAffine(rect(484, 726, 532, 946), M, (W, H)) * below, .6)
dial('dgFuel', rect(1312, 759, 1378, 783)); dial('dgFuel', rect(1318, 818, 1372, 945))

# ---------------------------------------------------------------- the armament panel: a flat thing, so one projection does for all of it
PANEL = np.array([[0.9700415, 0.1371443, 46.27937], [0.005108891, 1.022309, 572.4525], [2.015298e-05, 0.0001413674, 1.0]])
dark, bright = (cv2.warpPerspective(lift(p, .8), PANEL, (W, H), flags=cv2.INTER_CUBIC) for p in (front, lit))
through = lambda m: cv2.warpPerspective(m, PANEL, (W, H))
on = im.copy(); buttons = rect(870, 47.5, 913, 91.5) + rect(937, 47.5, 981, 91.5) + rect(1005.5, 47.5, 1050, 91.5) + rect(1108, 131.5, 1151, 173.5)
lamps = rect(778.5, 84.5, 845, 158); caution = rect(918.5, 117.5, 1004, 140.5)
flags = sum(rect(x, y, x + 32, y + 24) for x, y in ((688.5, 194), (738.5, 194), (786.5, 194), (836, 194), (1052.5, 192.5), (1100.5, 192.5), (1149.5, 192.5), (1199.5, 192.5)))
for m in (buttons, lamps, caution, flags): lay(im, dark, through(m), .7)
lay(im, dark, through(rect(921, 170, 1002, 218)), .8)
for m in (buttons, lamps, caution): lay(on, bright, through(m), .7)

# ---------------------------------------------------------------- MASTER ARM: on in the middle's picture, off and guarded in page 47's
CLOSED = np.array([[0.7222535, 0.1172498, 330.93], [0.007053867, 0.8015435, -80.06582], [-2.11616e-05, 0.0001271431, 1.0]])
keep = im.copy()
G = poly((1140, 875), (1200, 875), (1201, 1006), (1195, 1025), (1175, 1029.5), (1157, 1026), (1143, 1008))
near = lift(read(NEAR)); near = cv2.warpPerspective(near, CLOSED, (W, H), flags=cv2.INTER_AREA)
sun = np.clip((np.arange(H) - 612) / 14, 0, 1)[:, None, None] * -.42 + 1                 # there the sun is on its foot, here it is not
lay(im, near * sun, cv2.warpPerspective(G, CLOSED, (W, H)), .8)
empty = keep.copy(); hole = poly((1163, 604), (1178, 600), (1199, 600), (1201, 634), (1184, 637), (1168, 642), (1159, 636))
for i in range(3): empty[..., i] = np.where(hole > 0, 27 + i * -1, empty[..., i])
empty = keep * (1 - soft(hole, 1.2)[..., None]) + empty * soft(hole, 1.2)[..., None]

# ---------------------------------------------------------------- what else is lit: the VDI, and two lamp boxes and a ladder with the sun on them
tube = poly((833.5, 780), (1084, 780), (1086, 900), (1088.5, 1012), (1078, 1027.5), (1060, 1029.5), (850, 1030.5), (832, 1019), (830.5, 1005), (832.5, 900))
lip = poly((800, 789.4), (890, 788.2), (1000, 786), (1110, 784), (1110, 1080), (800, 1080)); g = np.zeros((H, W, 3), np.float32); g[:] = (9, 11, 10)
for p in (im, on, empty):
    lay(p, g, tube * lip, .8)
    v = p.mean(2, keepdims=True); flat = np.where(v > 60, 34 + (v - 60) * .22, v * .6) * np.array([1.08, 1, .96], np.float32)
    lay(p, flat, poly((709, 796), (787, 794), (789, 819), (712, 821)) + poly((1134, 791), (1207, 787.5), (1208, 812), (1136, 815)), 1)
    lay(p, v * .5 * np.array([1.05, 1, 1.02], np.float32) + 8, poly((1115, 818), (1190, 813), (1191, 868), (1118, 873)), 1.2)

save = lambda p, a, q=93: cv2.imwrite(str(p), np.clip(a, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, q])
save(OUT, im); keepers = ROOT / 'tools/photos/f14b'; keepers.mkdir(exist_ok=True); save(keepers / 'hud-lit.jpg', on, 90); save(keepers / 'hud-open.jpg', empty, 90)
