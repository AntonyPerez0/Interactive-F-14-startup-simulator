#!/usr/bin/env python3
"""Draw what the HUD of the AV-8B looks out on in the air: tools/photos/av8b/hud-out.jpg.

    python3 tools/instruments/av8b/hud-plates.py

The photo hud-1 stands on a runway. In flight that would be wrong at every step, and it cannot tilt, so hud.js lays this behind
the frame, with its horizon where the HUD has its own. Two strips one over the other, land and sea, 1400 by 520, the horizon 200
from the top of each. A pixel here is 1.75 of the photo, where 32 are a degree. The colors of the sky are those of hud-1. At the upper and lower
edge a strip is one plain color, SKY and LAND or SEA in hud.js, which goes on from there.
"""
import pathlib
import numpy as np, cv2

W, H, TOP, F = 1400, 520, 200, 32 * 180 / np.pi / 1.75                     # F: pixels to a radian
SKY, HAZE = np.array([118, 160, 190.]), np.array([196, 206, 212.])


def fbm(x, y, octaves=6, seed=0):
    g = np.random.default_rng(seed).random((256, 256)); out = 0; a = .5; n = 0
    for _ in range(octaves):
        i, j = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
        at = lambda p, q: g[q & 255, p & 255]
        out = out + a * ((at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v); n += a; a *= .5; x, y = x * 2.03 + 17.1, y * 2.03 + 5.7
    return out / n


step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
S = 2                                                           # drawn twice as big, for smooth edges
yy, xx = np.mgrid[0:H * S, 0:W * S].astype(np.float64); xx = (xx + .5) / S - W / 2; yy = (yy + .5) / S - TOP


def sky(seed):
    up = np.maximum(-yy, .3); c = mix(HAZE, SKY, 1 - np.exp(-up / 95)); Z = 5200 * F / up; X = xx * Z / F
    n = fbm(X / 5200, Z / 7800, 7, seed); d = step(.53, .7, n) * np.exp(-Z / 150000) * step(0, 60, 194 - up)
    c = mix(c, mix(np.array([176, 184, 192.]), np.array([236, 234, 230.]), step(.5, .72, fbm(X / 5200 + .16, Z / 7800 + .1, 7, seed))), d * .8)
    return mix(c, SKY, step(120, 195, up))


def land():
    low = np.maximum(yy, .3); Z = 2600 * F / low; X = xx * Z / F; a = fbm(X / 9000, Z / 9000, 6, 3); b = fbm(X / 1500 + 7, Z / 1500, 5, 5)
    t = 24 * np.pi / 180; u, v = X * np.cos(t) + Z * np.sin(t), Z * np.cos(t) - X * np.sin(t)                # fields: long plots, each its own shade
    f = np.random.default_rng(4).random((512, 512)); k = np.floor(v / 900).astype(np.int64); plot = f[k & 511, (np.floor(u / 520 + k * .37).astype(np.int64)) & 511]
    c = mix(np.array([98, 98, 72.]), np.array([122, 113, 84.]), plot * .6 + b * .5); c = mix(c, np.array([88, 97, 66.]), .6 * step(.62, .7, f[(k + 99) & 511, (np.floor(u / 520 + k * .37).astype(np.int64)) & 511]))
    c = mix(c, np.array([57, 66, 47.]), step(.5, .56, a * .62 + b * .38)) * (.86 + .28 * fbm(X / 260, Z / 260, 4, 8))[..., None]
    c = mix(c, FAR, 1 - np.exp(-Z / 60000)); ridge = 2.2 + 11 * np.clip(fbm(xx / 210 + 3, 0 * xx, 6, 6) - .3, 0, 1) * 1.7
    m = mix(np.array([136, 151, 163.]), FAR, step(-9, 1, yy)); s = sky(21)
    out = np.where((yy > 0)[..., None], c, np.where((-yy < ridge)[..., None], m, s))
    return mix(out, LAND, step(250, 314, yy))


def sea():
    low = np.maximum(yy, .3); Z = 700 * F / low; X = xx * Z / F; n = fbm(X / 60, Z / 26, 5, 11); big = fbm(X / 900, Z / 600, 4, 12)
    c = mix(np.array([28, 52, 62.]), np.array([62, 92, 102.]), step(.3, .72, n * .75 + big * .25)); c = mix(c, np.array([196, 206, 208.]), step(.735, .78, n) * np.exp(-Z / 9000) * .8)
    c = mix(c, np.array([128, 152, 164.]), (1 - np.exp(-Z / 30000)) * .85); out = np.where((yy > 0)[..., None], c, sky(33))
    return mix(out, SEA, step(250, 314, yy))


FAR, LAND, SEA = np.array([163, 175, 183.]), np.array([84, 87, 64.]), np.array([40, 66, 76.])
if __name__ == '__main__':
    a = np.vstack([land(), sea()]); a = cv2.resize(a, (W, H * 2), interpolation=cv2.INTER_AREA); page = np.zeros((1080, 1920, 3)); page[:H * 2, :W] = a
    out = pathlib.Path(__file__).resolve().parents[2] / 'photos/av8b/hud-out.jpg'
    cv2.imwrite(str(out), np.clip(page[..., ::-1], 0, 255).round().astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92]); print(out, out.stat().st_size // 1024, 'KB')
