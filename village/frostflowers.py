"""Fern ice, thaw beads and weathering fields for the winter village."""

import math
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
import workbench as m


def blooms():
    m.domain(1536, 1536, 630951)
    X, Y, W, H, n = m.X, m.Y, m.W, m.H, m.nr
    rnd = n.uniform
    im = Image.new("L", (W, H))
    brush = ImageDraw.Draw(im)

    # Crystals follow the same six lattice directions within a colony.
    def stem(x, y, theta, L, depth, value, side, wide=1.0):
        if L < 3.8 or min(x, y, W - x, H - y) < -3:
            return
        dr = rnd(-0.032, 0.032)
        if L < 9.0:
            steps = 2
        else:
            steps = max(3, min(19, int(L / 9.0)))
        stride = L / steps
        ct = math.cos(theta)
        st = math.sin(theta)
        for k in range(steps):
            t = (k + 0.5) / steps
            a = theta + dr * t
            x1 = x + stride * math.cos(a)
            y1 = y + stride * math.sin(a)
            if min(x1, y1, W - x1, H - y1) < -1:
                break
            c = max(2, min(255, int(value * (1.0 - t * 0.26) * rnd(0.79, 1.1))))
            width = max(1, int(0.9 + L * 0.024 * (1.0 - 0.73 * t) * wide))
            brush.line([x, y, x1, y1], width=width, fill=c)
            if depth and k and k != steps - 1:
                for s in (-1, 1):
                    if (side == 0 or side == s or n.random() < 0.58) and n.random() < 0.875:
                        angle = theta + s * (math.pi / 3.0 + rnd(-0.033, 0.033))
                        dist = L * rnd(0.25, 0.493) * (1.0 - t) ** 0.82
                        stem(x1, y1, angle, dist, depth - 1, c * rnd(0.87, 1.18), s, wide * 0.74)
            x, y = x1, y1

    for side in range(4):
        for j in range(49):
            a = rnd(0, W)
            x, y = [(1.0, a), (a, 1.0), (W - 1.0, a), (a, H - 1.0)][side]
            theta = side * math.pi / 2 + rnd(-0.93, 0.93)
            length = (math.pow(n.random(), 2.13) * 181 + 41) * (1.12 if side == 3 else 0.85)
            strength = rnd(154, 251)
            for k in (-1, 0, 1):
                stem(x, y, theta + k * math.pi / 3, length * (1.0 if k == 0 else 0.58), 3, strength, 0)
    # Large leaves originate at discreet nucleation points near the putty.
    for u, v, phi, l in (
        (0.09, 0.86, -0.68, 372),
        (0.86, 0.917, -1.47, 316),
        (0.82, 0.93, -1.85, 244),
        (0.025, 0.451, 0.19, 241),
        (0.949, 0.277, 2.4, 286),
        (0.216, 0.084, 0.832, 251),
        (0.56, 0.968, -1.373, 231),
        (0.932, 0.683, 3.456, 182),
    ):
        for j in range(6):
            stem(
                u * W,
                v * H,
                phi + j * math.pi / 3,
                l * (1 if not j else rnd(0.27, 0.673)),
                4,
                rnd(198, 267),
                0,
                0.951,
            )
    branch = np.array(im, dtype="f") / 255.0
    u = np.minimum(X, 1 - X)
    v = np.minimum(Y, 1 - Y)
    d = np.minimum(u, v)
    cloud = m.noise(11, 14)
    rim = m.noise(54, 48)
    crystals = m.noise(249, 326) + m.rough(0.74)
    edge = 1 - m.ramp(0.002, 0.123, d - 0.024 * cloud - 0.009 * rim - 0.014 * (Y - 0.5))
    haze = nd.gaussian_filter(branch, 5.84, mode="wrap")
    form = nd.gaussian_filter(branch, 0.596, mode="wrap")
    ice = np.clip(form * 1.04 + haze * 0.684 + edge * (0.311 + 0.097 * rim + 0.09 * crystals), 0, 1)
    # Air bubbles and coalescing drops have a rounded meniscus and a thin descending tail.
    drops = np.zeros_like(d)
    for k in range(1993):
        x = rnd(0, W)
        y = rnd(0, H)
        if n.random() < 0.411 and min(x, y, W - x, H - y) > 181:
            continue
        r = rnd(1.05, 3.72) if k > 120 else rnd(3.49, 9.12)
        long = r * rnd(1.04, 1.54)
        tail = long * rnd(0.4, 6.9) if r > 5.23 and n.random() < 0.44 else 0.0
        iy = np.arange(int(y - long - tail - 2), int(y + long + 2))
        ix = np.arange(int(x - r - 3), int(x + r + 3))
        dy = (iy[:, None] - y) / long
        dx = (ix[None, :] - x) / r
        dy2 = dy + np.maximum(-dy, 0.0) * (0.241 + (0.643 if tail else 0.0))
        dx = dx + 0.046 * np.sin(3.18 * dy)
        z = np.sqrt(np.clip(1.0 - (dy2**2 + dx**2 * (1.0 + np.maximum(0.0, -dy) * 0.51)), 0.0, 1.0))
        if tail:
            z = np.maximum(z, 0.24 * np.exp(-25.8 * dx**2) * (dy < 0) * m.ramp(-tail / long, -1.0, dy))
        key = np.ix_(iy % H, ix % W)
        drops[key] = np.maximum(drops[key], z * min(1.0, r * 0.31))
    drops = nd.gaussian_filter(drops, 0.55, mode="wrap")
    dx, dy = m.slope(nd.gaussian_filter(ice, 0.77, mode="wrap") * 0.7 + drops * 1.51)
    m.store("rime", ice, 0.5 + 0.853 * dx, 0.5 + 0.853 * dy, 0.53 + 0.464 * drops)


def ageing():
    m.domain(1280, 1280, 94201)
    x, y, n = m.X, m.Y, m.nr
    # Scratches along the path of a tool with occasional catches across the grain.
    splinter = Image.new("L", (m.W, m.H))
    draw = ImageDraw.Draw(splinter)
    for j in range(918):
        x0 = n.uniform(-0.135, 1.1)
        y0 = n.uniform(0.0, 1.0)
        angle = n.normal(0.0, 0.096) if j % 5 else n.uniform(-1.17, 1.17)
        steps = n.integers(3, 14)
        L = n.uniform(0.006, 0.078) / steps
        line = [(x0 * m.W, y0 * m.H)]
        value = n.uniform(0.16, 0.88)
        for k in range(steps):
            q = angle + n.normal(0, 0.026)
            x0 += math.cos(q) * L
            y0 += math.sin(q) * L
            line.append((x0 * m.W, y0 * m.H))
            for shift in (-m.W, 0, m.W):
                pts = [(x + shift, y) for x, y in line[-2:]]
                draw.line(
                    pts,
                    fill=int(249 * value * (1.0 - k * 0.54 / steps)),
                    width=2 if k < steps // 3 and j % 4 == 0 else 1,
                )
    cuts = nd.gaussian_filter(np.array(splinter, dtype="f") / 255, 0.454, mode="wrap")
    grain = m.noise(11, 199)
    knots = m.noise(16, 54)
    fine = m.rough()
    stains = (
        m.noise(8, 6) * 0.49 + m.noise(23, 28) * 0.29 + 0.195 * m.noise(83, 92) + 0.109 * m.noise(246, 269)
    )
    dust = m.noise(257, 241) * 0.66 + 0.44 * fine
    chip = m.ramp(0.28, 1.616, 0.886 * stains + 0.385 * knots + 0.206 * grain + 0.166 * dust)
    brush = m.ramp(
        -1.3, 1.3, 0.715 * m.noise(159, 12) + 0.415 * m.noise(552, 31) + stains * 0.365 + fine * 0.159
    )
    m.store(
        "aging",
        0.027 + 0.84 * chip + 0.101 * cuts,
        0.054 + cuts * 1.04 + 0.029 * dust,
        0.459 + 0.216 * stains + 0.149 * dust,
        0.454 + 0.54 * brush,
    )


if __name__ == "__main__":
    blooms()
    ageing()
