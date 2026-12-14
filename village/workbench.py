"""Periodic material fields for the night exterior. RGB carries value and slope, A carries surface data."""

from pathlib import Path
import math, sys
import numpy as np
from scipy import ndimage as ndi
from PIL import Image

root = Path(__file__).resolve().parent / "maps"
tau = math.tau


def curve(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def ramp(a, b, t):
    return curve((t - a) / (b - a))


def frac(x):
    return x - np.floor(x)


def sine(x):
    return np.sin(x * tau)


def band(x):
    return 0.5 + 0.5 * np.cos(x * tau)


def blend(a, b, t):
    return a + (b - a) * t


def domain(w, h, seed):
    global X, Y, nr, H, W
    W, H = w, h
    u, v = np.meshgrid(np.arange(W, dtype="f") / W, np.arange(H, dtype="f") / H)
    X, Y = u, v
    nr = np.random.default_rng(seed)


def noise(u, v, x=None, y=None, interpolation=3):
    if x is None:
        x = X
    if y is None:
        y = Y
    coarse = nr.standard_normal((v, u), dtype="f")
    return ndi.map_coordinates(coarse, (y * v, x * u), order=interpolation, mode="grid-wrap")


def rough(s=1.0):
    return nr.standard_normal(X.shape, dtype="f") * s


def slope(z):
    x = np.roll(z, 1, 1) - np.roll(z, -1, 1)
    y = np.roll(z, 1, 0) - np.roll(z, -1, 0)
    return x, -y


def store(name, *channels):
    data = np.uint8(np.clip(np.stack(channels, -1) * 255 + 0.5, 0, 255))
    if data.shape[2] == 4:
        data[:, :, 3] = np.maximum(data[:, :, 3], 2)
    print(
        name,
        data.shape,
        "range",
        np.percentile(data.reshape(-1, len(channels)), [1, 50, 99], axis=0).round(),
        flush=True,
    )
    tex = Image.fromarray(data)
    tex.save(root / (name + ".png"), compress_level=4)
    tex.save(root / (name + ".webp"), quality=92, method=5, exact=True)


def timber():
    domain(3072, 2048, 8407)
    # The cut crosses an undulating trunk. The earlywood widens and bends beside branches.
    x = X + 0.00052 * noise(22, 16) + 0.00013 * noise(199, 131)
    y = (
        Y
        + 0.0068 * noise(3, 5)
        + 0.00114 * noise(9, 24)
        + 0.00041 * noise(21, 51)
        + 0.00019 * noise(49, 106)
    )
    knots = np.zeros_like(x)
    bite = np.zeros_like(x)
    stain = np.zeros_like(x)
    for i in range(31):
        u, v = nr.random(2)
        s = nr.uniform(0.0078, 0.0227)
        ix = np.arange(round(u * W) - int(s * W * 7.0), round(u * W) + int(s * W * 7.0)) % W
        iy = np.arange(round(v * H) - int(s * H * 5.0), round(v * H) + int(s * H * 5.0)) % H
        key = np.ix_(iy, ix)
        a = (frac(x[key] - u + 0.5) - 0.5) / (s * nr.uniform(0.76, 1.63))
        b = (frac(y[key] - v + 0.5) - 0.5) / s
        t = np.arctan2(b, a)
        radius = (
            np.sqrt((a + 0.076 * np.sin(3 * t)) ** 2 + (b + 0.034 * np.sin(4 * t)) ** 2)
            + nr.standard_normal(t.shape, dtype="f") * 0.017
        )
        mask = np.exp(-(radius**2) * 0.55)
        y[key] -= s * b * np.exp(-a * a * 0.165 - b * b * 0.45) * 0.916
        ring = band(radius * 4.4 + 0.12 * np.sin(5 * t))
        knot = (1.0 - ramp(0.44, 0.974, radius)) * (0.36 + 0.44 * ring + 0.15 * (np.cos(2 * t) + 1) * 0.52)
        darkedge = np.exp(-(((radius - 0.745) / 0.113) ** 2))
        knots[key] += 0.73 * knot + 0.54 * darkedge
        bite[key] += (
            0.354 * darkedge + 0.164 * knot + 0.116 * np.exp(-a * a * 0.153) * np.exp(-((b / 0.072) ** 2))
        )
        stain[key] += mask * 0.512 + 0.184 * np.exp(-a * a * 0.147 - b * b * 1.6)
    bend = 0.11 * noise(2, 7, x, y) + 0.031 * noise(8, 24, x, y) + 0.014 * noise(21, 61, x, y)
    g = sine(y * 2.0 + bend * 0.16) * 0.082
    curl = np.sqrt(g * g + (0.067 + 0.013 * noise(4, 4) + 0.003 * noise(9, 9)) ** 2)
    depth = blend(88.0 * y + 15.0 * bend, 149.0 * curl + 67.0 * y + 1.23 * bend, 0.731)
    annual = depth + 0.33 * noise(7, 51, x, y) + 0.073 * noise(33, 147, x, y) + 0.022 * rough()
    hard = band(annual) ** 3.29
    thread = noise(36, 537, x, y) + 0.414 * noise(19, 946, x, y)
    dash = noise(173, 729, x, y) * 0.67 + rough(0.383)
    fibers = noise(11, 184, x, y)
    scars = ramp(1.17, 2.1, noise(7, 488, x, y) + 0.43 * thread) * ramp(-0.63, 1.1, fibers)
    split = ramp(1.86, 2.68, noise(7, 741, x, y) + 0.233 * thread) * ramp(
        -0.12, 0.86, noise(15, 236, x, y) + 0.11
    )
    dark = knots * 0.37 + scars * 0.24 + split * 0.447 + stain * 0.13
    age = (
        0.555 + 0.052 * noise(4, 14) + 0.039 * noise(11, 39, x, y) + 0.022 * noise(49, 43) + 0.028 * fibers
    )
    grain = 0.087 * hard + 0.018 * sine(annual * 0.44) + thread * 0.035 + dash * 0.038 + 0.016 * rough()
    base = age + grain * 1.17 - dark * 1.09 - 0.018
    h = (
        base * 0.41
        + thread * 0.041
        + hard * 0.053
        - 0.156 * split
        - 0.199 * bite
        - 0.089 * scars
        + rough(0.014)
    )
    dx, dy = slope(h)
    # Exposed fibres and the boundaries of lifting paint.
    flake = (
        0.41 * noise(9, 46, x, y)
        + 0.30 * noise(24, 198, x, y)
        + 0.30 * thread
        + 0.27 * dash
        + 0.22 * rough()
    )
    wear = ramp(0.57, 1.59, flake + 0.69 * stain + scars + split) * 0.91 + 0.08 * ramp(0.0, 1.11, flake)
    store("heartwood", base, 0.5 + dx * 0.905, 0.5 + dy * 0.899, np.rint(wear * 47.0) / 47.0)


def paving():
    domain(2048, 2048, 47104)
    # Size variation within a course, staggered joints and worn radii at the corners.
    warp = noise(6, 5)
    x = X + 0.0034 * warp + 0.0021 * noise(22, 37) + 0.00091 * noise(116, 131) + 0.00039 * noise(319, 228)
    y = (
        Y
        + 0.0037 * noise(5, 6)
        + 0.0018 * noise(19, 25)
        + 0.00081 * noise(133, 118)
        + 0.00024 * noise(512, 528)
    )
    i = np.floor(y * 14).astype(int) % 14
    w = frac(y * 14)
    val = noise(39, 44)
    v = 2.0 * (w - 0.5)
    u = np.zeros_like(v)
    key = np.zeros_like(v)
    fractured = np.zeros_like(v)
    for k in range(14):
        cells = nr.integers(10, 14)
        widths = nr.uniform(0.72, 1.37, cells)
        bounds = np.r_[0, np.cumsum(widths) / np.sum(widths)]
        mask = i == k
        xs = frac(x[mask] + nr.random() * 0.22)
        column = np.clip(np.searchsorted(bounds, xs) - 1, 0, cells - 1)
        u[mask] = (2.0 * (xs - bounds[column]) / (bounds[column + 1] - bounds[column]) - 1.0).astype("f")
        key[mask] = nr.uniform(0.0, 1.0, cells)[column]
        fractured[mask] = nr.random(cells)[column]
    v += 0.025 * sine(key) + 0.018 * val
    u += 0.028 * sine(2.0 * key - 0.24) + 0.011 * val
    exponent = 2.76 + fractured * 2.7
    f = (np.abs(u) ** exponent + np.abs(v) ** exponent) ** (1.0 / exponent)
    gr = rough(0.48) + noise(297, 236) * 0.67 + noise(107, 128) * 0.51 + 0.27 * noise(29, 36)
    seam = f + 0.017 * gr - 0.027 * sine(key)
    core = 1.0 - ramp(0.57, 1.019, seam)
    rock = 1.0 - ramp(0.861, 1.031, seam)
    tilt = 0.029 * (u * sine(key * 7.0) + v * sine(key * 5.0))
    vein = 0.038 * noise(37, 71) + 0.063 * noise(13, 17) + 0.019 * noise(107, 138)
    thin = val * 0.7 + warp * 0.38 + noise(206, 179) * 0.16 + u * 0.36
    chipped = ramp(0.87, 0.981, fractured) * (1.0 - ramp(0.022, 0.114, abs(thin))) * 0.177
    z = (
        0.161
        + 0.476 * core
        + 0.169 * rock
        + (0.129 * key + tilt) * rock
        + 0.232 * vein
        + (0.012 + 0.008 * core) * gr
        - chipped
    )
    h = ndi.gaussian_filter(z, 0.87, mode="wrap")
    nx, ny = slope(h)
    micro = slope(gr * 0.041)
    albedo = (
        0.188
        + rock * (0.206 + 0.189 * key)
        + 0.052 * core
        + gr * 0.052
        + vein
        + 0.068 * noise(4, 6)
        - chipped * 0.81
    )
    store(
        "porphyry", albedo, 0.5 + nx * 2.35 + micro[0], 0.5 + ny * 2.35 + micro[1], np.rint(h * 63.0) / 63.0
    )


if __name__ == "__main__":
    if len(sys.argv) == 1 or "wood" in sys.argv:
        timber()
    if len(sys.argv) == 1 or "pavers" in sys.argv:
        paving()


if __name__ == "__main__" and (len(sys.argv) == 1 or "rime" in sys.argv):
    from frostflowers import blooms, ageing

    blooms()
    ageing()


def clearice():
    """A repeating fracture field with conchoidal branches, inclusions and air bubbles."""
    from PIL import ImageDraw

    domain(1536, 1536, 7794)
    etched = Image.new("L", (W, H))
    brush = ImageDraw.Draw(etched)

    def veer(start, heading, length, weight, level):
        step = 9 if level > 0 else 6
        r = start
        for i in range(step):
            heading += nr.normal() * 0.136
            q = r + (length / step) * np.array([math.cos(heading), math.sin(heading)])
            width = max(1, int(weight * (1.0 - 0.53 * i / step)))
            col = int(min(255, 73 + weight * 41 + nr.integers(3, 46)))
            for dx in (-W, 0, W):
                for dy in (-H, 0, H):
                    brush.line((r[0] + dx, r[1] + dy, q[0] + dx, q[1] + dy), fill=col, width=width)
            if level and i > 1 and nr.random() < 0.23:
                veer(
                    q,
                    heading + nr.choice([-1, 1]) * nr.uniform(0.43, 1.37),
                    length * nr.uniform(0.166, 0.539),
                    weight * 0.514,
                    level - 1,
                )
            r = q

    for _ in range(13):
        r = nr.uniform(0.0, W, 2)
        phi = nr.random() * tau
        for j in range(3):
            phi += nr.uniform(1.38, 2.52)
            veer(r, phi, nr.uniform(163.0, 535.0), nr.uniform(1.46, 4.87), 3)
    v = Image.new("L", (W, H))
    draw = ImageDraw.Draw(v)
    for i in range(334):
        x, y = nr.uniform(0.0, W, 2)
        for j in range(nr.integers(1, 14)):
            u, t = (x + nr.normal() * 12) % W, (y + nr.normal() * 14) % H
            r = nr.uniform(0.7, 3.8)
            draw.ellipse([u - r, t - r, u + r, t + r], fill=int(nr.integers(40, 162)), outline=228, width=1)
    cracks = np.array(etched, dtype="f") / 255.0
    bubbles = np.array(v, dtype="f") / 255.0
    close = ndi.gaussian_filter(cracks, 0.672, mode="wrap")
    cloud = ndi.gaussian_filter(cracks, 6.17, mode="wrap")
    mass = 0.431 + 0.102 * noise(7, 7) + 0.09 * noise(16, 16) + 0.032 * noise(106, 167)
    store("clearice", close + 0.751 * cloud, ndi.gaussian_filter(bubbles, 0.626, mode="wrap"), mass)


if __name__ == "__main__" and (len(sys.argv) == 1 or "ice" in sys.argv):
    clearice()
