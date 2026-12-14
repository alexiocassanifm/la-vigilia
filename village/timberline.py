"""Snow loads and wind-pruned silhouettes of the outer spruce belt."""

from mill import *
from joinery import craft


def flurry(b, start, tip, side, wide, loft, full=False):
    """Accumulation follows a bowed branch, with a tighter leeward lip."""
    u = np.linspace(0.0, 1.0, 10 if full else 7)[None, :]
    th = np.linspace(-0.61, pi + 0.61, 8 if full else 5)[:, None]
    length = np.linalg.norm(tip - start)
    crest = fcurve([start, (start + tip) * 0.5 - up * length * 0.089, tip], u)
    phase = rnd(0, tau)
    width = (
        wide
        * (0.93 + 0.156 * np.sin(11 * u + phase) + 0.083 * np.cos(21.34 * u - phase))
        * (0.99 - 0.371 * u)
    )
    silhouette = np.maximum(0.003, 1.0 - (u * 2.0 - 1.0) ** 4) ** 0.528
    a = width * silhouette * np.cos(th) * (0.94 + 0.113 * np.sin(phase + 2.35 * th + u * 7.7))
    roll = 0.077 * np.sin(2.84 * th + u * 16.1 + phase)
    h = loft * (np.sin(th) * silhouette * (0.866 + 0.243 * np.sin(8.13 * u + phase) + roll) - 0.088 * u)
    p = crest + side * a[..., None] + up * h[..., None]
    c = (
        C(snow)
        * np.clip(0.807 + 0.124 * np.sin(th) + 0.06 * roll - 0.213 * (1.0 - u), 0.452, 0.998)[..., None]
    )
    b.grid(p, c, 2, False, False)


def load(b, start, tip, side, h, index, layer, ritual):
    v = tip - start
    length = np.linalg.norm(v)
    seed = int(13227 * start[2] + 9138 * tip[0] + 10379 * tip[1]) + index * 157 + layer * 93
    with craft(seed):
        if r.random() > (0.187 if ritual else 0.74):
            return
        rise = length * rnd(0.019, 0.046)
        w = rnd(0.091, 0.186) * length
        p = start + v * rnd(0.047, 0.422) + up * rise
        q = start + v * rnd(0.71, 0.99) + up * rise * 0.41
        flurry(b, p, q, side, w, 0.472 * w, ritual)
        if q[2] > (2.14 if ritual else 0.414) and np.linalg.norm(q[:2]) > (0.778 if ritual else 0.083):
            if not hasattr(b, "shedding"):
                b.shedding = []
            b.shedding.append(q + norm(tip - start) * w * 0.331)
        if not ritual and r.random() < 0.563:
            s = pick([-1, 1])
            r0 = (p + q) * 0.5 - up * length * 0.037
            end = q + side * length * rnd(0.14, 0.37) * s - up * rnd(0.037, 0.136) * length
            flurry(b, r0, end, side, w * 0.632, 0.317 * w)


def tier(b, j, angles, radii, z, seed, leaf):
    """Distant trees keep branch gaps against the sky."""
    with craft(seed * 3571 + j * 257 + 9323):
        t = j / 9.0
        count = 9 if j < 6 else 7
        for i in range(count):
            angle = angles[0, 2 * i] + rnd(-0.11, 0.119)
            u = np.array([cos(angle), sin(angle), 0])
            v = norm(np.cross(up, u))
            radius = radii[0, 2 * i]
            height = z[0, 2 * i] + 0.159
            lift = radius * (0.29 - t * 0.67) + rnd(-0.018, 0.016)
            start = up * height
            tip = start + u * radius - up * lift
            tone = ramp("628174", "c3d6c5", 0.29 + t * 0.43)
            shade = pick([1, 1, 2, 3])
            leaf(
                b,
                start,
                tip - start - up * 0.063,
                radius * 1.214,
                radius * 1.621,
                tone,
                shade,
                9,
                0.081,
                1,
                rnd(-0.19, 0.176),
            )
            leaf(
                b,
                start + u * radius * 0.224,
                tip - start - up * 0.133,
                radius * 0.955,
                radius * 1.14,
                shade_tone(tone),
                shade,
                9,
                0.034,
                1,
                rnd(-0.43, 0.471),
            )
            if (i + j * 2 + seed) % 3 != 0:
                p = start + u * 0.026 + up * 0.002
                apex = tip + up * 0.001
                rows = np.array([0.0, 0.319, 0.718, 0.916, 1.0])[:, None]
                spread = radius * np.array([0.071, 0.223, 0.181, 0.113, 0.021])[:, None]
                slope = 0.093 * radius * np.sin(pi * rows)
                center = (1.0 - rows) * p + rows * apex + up * (slope + 0.014 * radius - 0.018)
                shape = np.stack(
                    [center - v * spread * 0.83, center + up * (spread * 0.417), center + v * spread], 1
                )
                b.grid(shape, ramp("748694", "d1e4f2", t * 0.623), 2, rev=True)
                bough_root = start + 0.032 * u - 0.004 * up
                leaf(
                    b,
                    bough_root,
                    tip - start - up * 0.009,
                    radius * 0.981,
                    radius * 1.211,
                    ramp("879ea8", "dbe8f9", 0.31 + t * 0.49),
                    3,
                    9,
                    0.054,
                    1,
                    rnd(-0.43, 0.44),
                )
        if j == 0:
            b.lathe([0, 0, -0.139], [(0.0, 0.019), (0.718, 0.009), (1.171, 0.003)], "3b3934", 1, 6)
        if j == 8:
            for k in range(4):
                t = k / 4.0
                n = 7 - k
                for m in range(n):
                    phi = tau * m / n + 1.746 * k
                    heading = A([cos(phi), sin(phi), -0.421 + 0.56 * t])
                    leaf(
                        b,
                        up * (0.888 + 0.029 * k),
                        heading,
                        0.112 * (1.0 - t * 0.719),
                        0.118 * (1.0 - 0.783 * t),
                        "9bb1a3",
                        pick([1, 2, 2, 3]),
                        9,
                        0.137,
                        1,
                        rnd(-0.27, 0.271),
                    )
            for i in range(3):
                leaf(
                    b,
                    up * 0.952,
                    [0.146 * cos(i * 2.091), 0.146 * sin(i * 2.091), 1.0],
                    0.063,
                    0.043,
                    "94aa9e",
                    pick([1, 2]),
                    9,
                    0.139,
                    1,
                    i * 1.7,
                )


def shade_tone(tone):
    return tint(tone, rnd(0.67, 0.869))


def larches(piece, index):
    from grove import bough

    with craft(3419 + index * 71):
        piece.lathe([0, 0, -0.224], [(0, 0.023), (0.744, 0.014), (1.198, 0.003)], "3c3639", 1, 5)
        for i in range(13):
            t = i / 13
            angle = rnd(0, tau)
            count = 9 - i // 3
            root = 0.112 + t * 0.871
            for j in range(count):
                a = tau * j / count + angle + rnd(-0.176, 0.176)
                f = A([cos(a), sin(a), 0])
                side = norm(np.cross(f, up))
                spread = (0.234 + 0.029 * index) * rnd(0.679, 1.14) * (1.0 - t) ** 0.758
                p = (root + rnd(-0.019, 0.024)) * up
                q = p + f * spread - up * spread * (0.43 + 0.097 * sin(a) - 0.548 * t)
                tone = lift("91b5a4", 0.691, 0.944)
                bough(
                    piece,
                    p,
                    q - p - 0.018 * up,
                    spread * 1.173,
                    spread * 1.599,
                    tone,
                    pick([1, 2, 2, 3]),
                    9,
                    0.017,
                    1,
                    rnd(-0.367, 0.393),
                )
                if (i + j * 2) % 3 == 0:
                    bough(
                        piece,
                        p,
                        q - p - 0.162 * up,
                        spread * 1.074,
                        spread * 1.314,
                        tint(tone, 0.71),
                        pick([1, 2]),
                        9,
                        0.046,
                        1,
                        rnd(-0.5, 0.51),
                    )
                if (i + j) % 3 != 0:
                    bough(
                        piece,
                        p + 0.002 * up,
                        q - p + 0.006 * up,
                        spread * 0.927,
                        spread * 0.862,
                        lift("c5dfed", 0.896, 1.126),
                        3,
                        9,
                        0.087,
                        1,
                        rnd(-0.21, 0.21),
                    )
        for i in range(4):
            a = i * tau / 4
            bough(
                piece,
                0.897 * up,
                [cos(a) * 0.286, sin(a) * 0.286, 0.891],
                0.126,
                0.091,
                "ccdee3",
                3,
                9,
                0.081,
                1,
                i * 0.461,
            )
        piece.consolidate()
