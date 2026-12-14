"""Tileable material studies in linear values. Distances are in metres."""

import sys
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from pathlib import Path
from PIL import Image

dest = Path(__file__).parent / "maps"
rng = np.random.default_rng(413)
tau = np.pi * 2
clip = lambda q: np.clip(q, 0.0, 1.0)


def ease(lo, hi, x):
    a = clip((x - lo) / (hi - lo))
    return a * a * (3 - 2 * a)


def grid(n):
    v = np.arange(n, dtype="f") / n
    return np.meshgrid(v, v)


def noise(n, x, y=None):
    if y is None:
        y = x
    x, y = round(x), round(y)
    return ndi.zoom(
        rng.standard_normal((y, x), dtype="f"), (n / y, n / x), order=3, mode="grid-wrap", grid_mode=True
    )


def normal(h, intensity):
    x = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * intensity
    y = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * intensity
    q = 0.5 / np.sqrt(1 + x * x + y * y)
    return 0.5 + q * x, 0.5 + q * y


def cells(u, v, m, n):
    # A periodic Voronoi skeleton with jittered material boundaries.
    p = np.stack(grid_coords(m, n), axis=-1).reshape(-1, 2)
    p = p + 0.5 + 0.77 * (rng.random(p.shape) - 0.5)
    tree = cKDTree(p, boxsize=(m, n))
    d, k = tree.query(np.stack([(u * m) % m, (v * n) % n], 2), k=2, workers=3)
    return (d[:, :, 1] - d[:, :, 0]).astype("f"), rng.random(len(p), dtype="f")[k[:, :, 0]]


def grid_coords(m, n):
    return np.meshgrid(np.arange(m), np.arange(n))


def save(name, *channels):
    a = np.stack(channels, -1)
    Image.fromarray(np.uint8(clip(a) * 255 + 0.5)).save(dest / (name + ".png"))
    print(name, np.round(a.reshape(-1, len(channels)).mean(0), 3), flush=True)


def embers(n=1024):
    global rng
    rng = np.random.default_rng(5551)
    x, y = grid(n)
    dust = noise(n, 312, 498)
    s = noise(n, 25, 137)
    u = x + 0.0083 * noise(n, 11) + 0.0031 * noise(n, 41) + 0.00112 * noise(n, 103)
    v = y + 0.0064 * noise(n, 6) + 0.0023 * noise(n, 34) + 0.00092 * noise(n, 141)
    a, col = cells(u, v, 17, 19)
    b, sm = cells(u, v, 34, 41)
    veins = noise(n, 9, 142)
    thin = ease(1.37, 2.77, veins + 0.107 * dust)
    ash = clip(0.39 + 0.24 * col + 0.082 * s + 0.053 * dust + 0.116 * noise(n, 21))
    k = 0.031 + 0.058 * sm
    joint = 1 - ease(0.0, k * 2, a)
    hair = (1 - ease(0.0, 0.099, b)) * (0.44 + 0.56 * ease(-1.3, 1.3, s))
    depth = np.minimum(ease(0.0, 0.322, a), 0.825 + 0.175 * ease(0, 0.222, b))
    h = (
        0.39 * depth
        + 0.093 * ash
        + 0.029 * veins
        + 0.024 * s
        + 0.073 * col
        + 0.009 * dust
        + 0.022 * noise(n, 94, 241)
    )
    h -= 0.107 * joint + 0.051 * hair + 0.061 * thin
    fire = clip(joint**1.15 + 0.662 * hair + 0.493 * thin)
    fire *= clip(0.625 + 0.232 * noise(n, 9) + 0.279 * sm + 0.073 * s + 0.036 * dust)
    soot = clip(0.04 + 0.93 * ash - 0.271 * fire - 0.091 * hair + 0.04 * veins)
    save("embers", fire, *normal(h, 2.32), soot)


def twill(n=1024):
    # Alternating twill ridges. Each yarn carries several finer helical fibres.
    global rng
    rng = np.random.default_rng(491)
    x, y = grid(n)
    u = 80 * x + 0.063 * noise(n, 36, 13) + 0.012 * noise(n, 133)
    v = 80 * y + 0.046 * noise(n, 12, 26) + 0.017 * noise(n, 122)
    i, j = np.floor(u), np.floor(v)
    a, b = u - i - 0.5, v - j - 0.5
    warp = np.sqrt(clip(1 - 3.71 * a * a))
    weft = np.sqrt(clip(1 - 3.79 * b * b))
    stagger = np.where(((i // 20) % 2) == 0, i, 39 - i)
    over = ((stagger - j) % 4 < 2).astype("f")
    mask = ndi.gaussian_filter(over, 0.89, mode="wrap")
    warpColour = 0.5 + 0.62 * rng.random(80, dtype="f")[i.astype(int) % 80]
    weftColour = 0.45 + 0.576 * rng.random(80, dtype="f")[j.astype(int) % 80]
    twist = 0.5 + 0.5 * np.cos(tau * (3.61 * a + v * 0.45 + 0.083 * noise(n, 136)))
    twist2 = 0.5 + 0.5 * np.cos(tau * (3.44 * b - u * 0.535 + 0.068 * noise(n, 157)))
    thread = warp * (0.82 + 0.18 * twist) * mask + weft * (0.831 + 0.169 * twist2) * (1 - mask)
    fibres = noise(n, 591)
    cloth = (0.68 + 0.262 * thread) * (0.41 + 0.59 * (warpColour * mask + weftColour * (1 - mask)))
    cloth += 0.071 * fibres + 0.054 * noise(n, 41)
    lint = clip(
        0.51
        + 0.115 * noise(n, 8)
        + 0.102 * noise(n, 52)
        + 0.051 * noise(n, 241)
        + 0.182 * (twist * mask + twist2 * (1 - mask) - 0.5)
    )
    h = 0.67 * thread + 0.166 * lint + 0.059 * fibres
    save("twill", cloth * 0.692, *normal(h, 1.56), lint)


def alloy(n=1024):
    global rng
    rng = np.random.default_rng(133)
    x, y = grid(n)
    # A hammered surface and concentric tool marks with hairline gouges.
    dents = noise(n, 49) * 0.314 + noise(n, 11) * 0.413 + noise(n, 81) * 0.138
    stripe = noise(n, 7, 371)
    dark = noise(n, 11, 245)
    grain = noise(n, 257)
    hair = np.zeros((n, n), "f")
    for _ in range(808):
        radius = int(rng.uniform(4, 91))
        angle = rng.normal(0.0, 0.214) if rng.random() > 0.242 else rng.uniform(-np.pi, np.pi)
        t = np.linspace(-1, 1, radius * 3)
        xx = rng.uniform(0, n) + t * radius * np.cos(angle)
        yy = rng.uniform(0, n) + t * radius * np.sin(angle) + rng.uniform(-1.3, 1.3) * t * t
        hair[yy.astype(int) % n, xx.astype(int) % n] = ((1 - t * t) ** 0.872) * rng.uniform(0.26, 0.967)
    hair = ndi.gaussian_filter(hair, 0.58, mode="wrap")
    patina = ease(0.77, 2.4, 0.74 * noise(n, 7) + 0.63 * noise(n, 27) + 0.35 * noise(n, 116) + 0.15 * grain)
    line = ease(1.38, 1.9, dark) * 0.44 + hair
    h = 0.23 * dents + 0.031 * grain + 0.054 * stripe - 0.19 * line + 0.116 * patina
    rough = clip(0.42 + 0.167 * stripe + 0.086 * dents + 0.069 * grain - 0.446 * line + 0.33 * patina)
    save("alloy", rough, *normal(h, 1.79), clip(0.71 * patina + 0.47 * hair + 0.059 * grain + 0.17))


def glaze(n=768):
    global rng
    rng = np.random.default_rng(3162)
    x, y = grid(n)
    a, b = cells(
        x + 0.009 * noise(n, 13) + 0.002 * noise(n, 71),
        y + 0.011 * noise(n, 9) + 0.001 * noise(n, 47),
        19,
        19,
    )
    crack = (1 - ease(0.0, 0.057, a)) * ease(0.23, 1.38, noise(n, 8))
    dust = noise(n, 149)
    iron = ease(1.939, 2.894, dust + 0.317 * noise(n, 66))
    pinholes = ease(1.311, 2.163, noise(n, 377))
    rim = noise(n, 13, 72)
    sheen = 0.492 + 0.089 * rim + 0.106 * noise(n, 8) + 0.033 * dust
    h = (
        0.24 * noise(n, 9)
        + 0.091 * rim
        + 0.018 * noise(n, 135)
        - 0.157 * crack
        - 0.079 * iron
        - 0.086 * pinholes
    )
    save("glaze", sheen, *normal(h, 2.76), clip(0.143 + 0.851 * iron + 0.337 * crack + 0.566 * pinholes))


def shale(n=1024):
    global rng
    rng = np.random.default_rng(308)
    x, y = grid(n)
    a, b = cells(
        x + 0.027 * noise(n, 9) + 0.009 * noise(n, 36) + 0.004 * noise(n, 72),
        y + 0.019 * noise(n, 13) + 0.009 * noise(n, 33) + 0.003 * noise(n, 159),
        14,
        17,
    )
    grain = noise(n, 463)
    holes = ease(1.068, 1.941, noise(n, 96) + 0.322 * grain)
    band = y + 0.037 * noise(n, 5) + 0.011 * noise(n, 17) + 0.0017 * grain
    lines = noise(n, 9, 83)
    layer = ease(0.641, 0.993, np.cos(38 * tau * band)) * 0.14 + 0.776 * lines
    crumb = clip(0.54 + 0.17 * noise(n, 25) + 0.245 * holes + 0.21 * noise(n, 137))
    vein = (1 - ease(0, 0.154, a)) * ease(-0.315, 0.631, layer)
    flecks = ease(0.883, 1.853, noise(n, 247) + 0.42 * layer)
    tone = (
        0.52
        + 0.109 * noise(n, 7)
        + 0.11 * layer
        + 0.059 * grain
        + 0.129 * flecks
        - 0.189 * holes
        - 0.185 * vein
    )
    h = (
        0.226 * noise(n, 13)
        + 0.071 * noise(n, 47)
        + 0.049 * noise(n, 149)
        + 0.011 * grain
        - 0.052 * holes
        - 0.131 * vein
        + 0.056 * layer
    )
    save("shale", tone, *normal(h, 1.78), crumb)


def pastry(n=768):
    global rng
    rng = np.random.default_rng(587)
    x, y = grid(n)
    p = noise(n, 87) + 0.38 * noise(n, 152)
    seed = noise(n, 291)
    a, b = cells(
        x + 0.021 * noise(n, 9) + 0.003 * noise(n, 41),
        y + 0.013 * noise(n, 6) + 0.003 * noise(n, 51),
        11,
        22,
    )
    chip = (1 - ease(0.0, 0.127, a)) * ease(-0.74, 0.423, noise(n, 44))
    pores = ease(1.134, 2.1, p)
    flour = clip(0.29 + 0.291 * noise(n, 8) + 0.18 * noise(n, 34) + 0.17 * seed)
    h = 0.22 * noise(n, 8) + 0.065 * noise(n, 36) + 0.045 * p + 0.014 * seed - 0.186 * chip - 0.172 * pores
    honey = (
        0.476
        + 0.116 * noise(n, 13)
        + 0.066 * noise(n, 58)
        + 0.069 * p
        - 0.171 * pores
        - 0.154 * chip
        + 0.101 * seed
    )
    save("pastry", honey, *normal(h, 1.71), flour)


def sett(n=1024):
    # A seamless set of diagonal over-and-under tartan threads.
    x, y = grid(n)
    u, v = np.abs(x - 0.5), np.abs(y - 0.5)
    ink = np.empty((n, n, 3), "f")
    ink[:] = [0.699, 0.185, 0.126]

    def dye(mask, colour, factor):
        ink[:] = ink * (1 - factor * mask[:, :, None]) + np.asarray(colour) * factor * mask[:, :, None]

    for a in (u, v):
        dye(a < 0.159, [0.135, 0.19, 0.187], 0.517)
        dye(np.abs(a - 0.22) < 0.026, [0.116, 0.124, 0.091], 0.681)
        dye(np.abs(a - 0.397) < 0.043, [0.934, 0.819, 0.629], 0.374)
        dye((a < 0.009) | (np.abs(a - 0.312) < 0.012), [0.983, 0.696, 0.231], 0.781)
    save("sett", *ink.transpose(2, 0, 1))
    u = np.abs(((x * 4) + 0.5) % 1 - 0.5)
    v = np.abs((y - 0.5))
    ink[:] = [0.657, 0.118, 0.141]
    dye(v < 0.219, [0.216, 0.361, 0.322], 1.0)
    dye((np.abs(v - 0.291) < 0.024) | (np.abs(v - 0.376) < 0.01), [0.977, 0.816, 0.518], 0.834)
    r = u + v * 2.35
    mask = (
        (np.abs(r - 0.422) < 0.039)
        | (r < 0.153)
        | ((u < 0.03) & (np.abs(v * 2.35 - 0.32) < 0.121))
        | ((v * 2.35 < 0.032) & (np.abs(u - 0.32) < 0.118))
    )
    dye(mask, [0.952, 0.838, 0.639], 0.927)
    dye(np.abs(np.abs(x - 0.5) - 0.43) < 0.009, [0.849, 0.684, 0.412], 1.0)
    save("jacquard", *ink.transpose(2, 0, 1))


if __name__ == "__main__":
    for func in [embers, twill, alloy, glaze, shale, pastry, sett]:
        if not sys.argv[1:] or func.__name__ in sys.argv[1:]:
            func()
