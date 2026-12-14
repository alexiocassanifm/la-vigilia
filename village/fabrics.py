"""Upholstery, wool and fringed throws in furniture coordinates."""

from mill import *
from joinery import craft, PILLOW, HERRINGBONE, CHENILLE


def blanket(b, s):
    # The long axis follows the bend at the end of the wooden armrest.
    with craft(2243):
        path = A(
            [
                [0.331, 0.993],
                [0.217, 0.951],
                [0.011, 0.928],
                [-0.217, 0.924],
                [-0.389, 0.922],
                [-0.481, 0.901],
                [-0.522, 0.844],
                [-0.534, 0.721],
                [-0.529, 0.587],
                [-0.561, 0.428],
                [-0.543, 0.301],
                [-0.574, 0.216],
            ]
        )
        t = np.linspace(0, 1, 73)
        yz = fcurve(path, t)
        arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(yz, axis=0), axis=1))]
        u, v = np.meshgrid(np.linspace(-0.19, 0.19, 43), arc)
        flat = 1 - np.clip((v - 0.674) * 4.12, 0, 1)
        fringe = (1 - flat) ** 2
        y, z = yz[:, 0, None], yz[:, 1, None]
        phase = u * 54 + 0.613 * np.sin(u * 19 - v * 6.37) + 1.971 * v
        wave = (
            0.0131 * np.cos(phase)
            + 0.014 * np.cos(31.3 * u - 1.17 * v)
            + 0.0041 * np.sin(111.7 * u + v * 5)
        )
        bow = np.maximum(0.0, abs(u) - 0.071)
        x = s * (0.415 + 0.019 * np.cos(3.2 * v)) + u + 0.016 * u * np.sin(v * 4.6)
        drop = flat * np.maximum(0.0, bow**1.592 * 2.52)
        pz = z + flat * (0.0337 + wave * 0.684) + 0.0137 * np.sin(u * 14 + v * 1.72) - drop
        py = y - fringe * (wave * 1.137 + 0.029) - 0.029 * u * np.cos(v * 5.243)
        px = x - 0.319 * np.sign(u) * bow * flat
        pts = np.stack([px, py, pz], 2)
        b.grid(pts, "a81e24", HERRINGBONE, rev=True, uv=np.stack([u, v], 2))
        edge = "e7bb83"
        for j in (0, -1):
            b.tube(pts[:, j], 0.0042, edge, CHENILLE, 7)
        b.tube(pts[-1], 0.0049, edge, CHENILLE, 8)
        for i, k in enumerate(pts[-1]):
            side = 0.005 * np.cos(i * 1.9)
            length = rnd(0.056, 0.097)
            for strand in range(3):
                t = np.linspace(0.0, 1.0, 7)
                cord = np.stack(
                    [
                        0.0021 * (strand - 1) + side * t * t + 0.0043 * t * np.sin(t * 5.36 + i + strand),
                        -0.005 * t + 0.0053 * t * np.cos(t * 7.91 + i),
                        -length * t,
                    ],
                    1,
                )
                b.tube(k + cord, 0.00189 * (1 - 0.41 * t), lift(edge, 0.737, 1.273), CHENILLE, 4)
            if i % 2 == 0:
                b.orb(k + [0, 0, -0.013], 0.00574, edge, CHENILLE, 7, 5)


def soutache(b, q, colour, kind, seat):
    # Welt cord with discrete stitches just inside the rolled edge.
    M, N = q.shape[:2]
    band = q[M // 2]
    if kind == PILLOW:
        band = np.vstack([q[:, 0], q[::-1, N // 2]])
    elif seat:
        band = q[int(0.69 * M)]
    p = np.vstack([band, band[0]])
    b.tube(p, 0.006 if seat else 0.0045, tint(colour, 1.717), CHENILLE, 7)
    if not seat and kind != PILLOW:
        return
    q0 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    lengths = np.arange(0, q0[-1] - 0.015, 0.0145)

    def along(s):
        return np.stack([np.interp(s, q0, p[:, j]) for j in range(3)], 1)

    below = A([0, 0, -0.009]) if seat else A([0.0, -0.008, 0])
    for a, c in zip(along(lengths) + below, along(lengths + 0.0079) + below):
        b.tube([a, c], 0.00116, "a49562" if seat else "e6bb7c", CHENILLE, 4, cap=False)


def embroidery(b):
    # Embroidered snow star, slightly raised from the cushion face.
    for j in range(8):
        a = j * tau / 8
        l = 0.119 if j % 2 == 0 else 0.091
        x = A([cos(a), 0, sin(a)])
        y = A([-sin(a), 0, cos(a)])
        p = A([0, -0.141, 0])

        def seam(o, end, r=0.003):
            v = np.linspace(o, end, 9)
            altitude = np.abs(v[:, 0] / 0.261) ** 3.21
            altitude += np.abs(v[:, 2] / 0.229) ** 3.21
            v[:, 1] += 0.039 * altitude
            b.tube(v, r, "ffcc84", CHENILLE, 7)

        seam(p, p + x * l, 0.0037)
        for k in (-1, 1):
            seam(p + 0.44 * x * l, p + x * 0.74 * l + k * y * 0.23 * l)
            seam(p + 0.277 * x * l, p + x * 0.374 * l + k * y * 0.112 * l, 0.00244)
        b.orb(p + x * l + [0, 0.004, 0], 0.0071, "e8ac63", CHENILLE, 8, 4)
    b.orb([0, -0.144, 0], [0.016, 0.0057, 0.016], "ffdb88", CHENILLE, 14, 7)


def trimming(b, x, y, z, s):
    from grove import bough, spire

    with craft(613 + int(s * 91)):
        o = A([x, y, z])
        b.lathe(
            o,
            [
                (0.0, 0.079),
                (0.015, 0.085),
                (0.126, 0.096),
                (0.131, 0.107),
                (0.143, 0.107),
                (0.16, 0.103),
                (0.16, 0.001),
            ],
            "992e21",
            1,
            27,
            scale=s,
        )
        b.tube([o + up * 0.16 * s, o + up * 0.868 * s], 0.021 * s, "5d3727", 1, 9)
        for k in range(10):
            t = k / 10
            count = round(14 - t * 7)
            h = 0.266 + 0.059 * k
            r0 = 0.211 * (1.0 - t) ** 0.836 + 0.017
            for i in range(count):
                a = tau * (i + rnd(-0.19, 0.19)) / count + 1.732 * k
                d = A([cos(a), sin(a), 0])
                v = A([-sin(a), cos(a), 0])
                tilt = rnd(-0.068, 0.022) + t * 0.061
                reach = r0 * rnd(0.889, 1.14)
                p = o + up * h * s
                tip = p + s * (reach * d + tilt * up)
                b.tube([p, tip], [0.007 * s, 0.0012 * s], "4d3323", 1, 5, cap=False)
                for j in range(7):
                    q = 0.072 + 0.109 * j
                    base = p + q * (tip - p)
                    length = (0.051 + 0.057 * (1 - q)) * (1.0 - 0.336 * t)
                    for sign in (-1, 1):
                        heading = d + sign * (0.83 - 0.41 * q) * v + up * (rnd(-0.284, 0.526) + 0.16 * q)
                        bough(
                            b,
                            base,
                            heading,
                            length * s,
                            length * s * 0.754,
                            lift("8bb18a", 0.787, 1.176),
                            pick([0, 1, 1]),
                            21,
                            0.136,
                            2,
                            rnd(-0.665, 0.517),
                        )
                if i % 2 == 1:
                    col = pick(["c32416", "ba2912", "c99036", "daaa51", "eee8d6"])
                    pos = tip + up * s * 0.011
                    size = rnd(0.012, 0.021) * s
                    b.orb(pos, size, col, 6, 14, 9)
                    b.tube([pos + up * size * 0.86, pos + up * size * 1.164], size * 0.34, "bf9457", 6, 7)
            for i in range(9):
                f = i / 9
                a = tau * f + k * 1.763
                p = o + A([cos(a) * r0, sin(a) * r0, h + 0.016 + 0.023 * sin(a * 3 + 1.17 * k)]) * s
                b.orb(p, rnd(0.0052, 0.0087) * s, pick(["ffd995", "ffcd82", "ffc880"]), 52, 8, 4)
        spire(b, o + up * 0.92 * s, 0.069 * s, "ffcb58", 5, 0.416, 0.186, 52)
