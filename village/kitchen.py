"""Hand-thrown ware, a chocolate meniscus, rye loaves and piped icing."""

from mill import *
from joinery import craft, CRUST, ICING, CREAM, COCOA, STONEWARE
from residents import torus, spline


def cup(b, paint, seed):
    with craft(seed):
        rim = "f4dfb8"
        brass = "d3a454"
        # The body has a foot ring, a thick rolled lip and fine throwing marks.
        b.lathe(
            [0, 0, 0],
            [
                (-0.009, 0.011),
                (-0.009, 0.05),
                (-0.008, 0.054),
                (-0.006, 0.055),
                (-0.002, 0.054),
                (0.001, 0.05),
                (0.006, 0.061),
                (0.013, 0.068),
                (0.031, 0.076),
                (0.053, 0.081),
                (0.106, 0.0813),
                (0.126, 0.082),
                (0.138, 0.083),
                (0.143, 0.0816),
                (0.144, 0.079),
            ],
            paint,
            STONEWARE,
            57,
        )
        b.lathe(
            [0, 0, 0],
            [(0.144, 0.079), (0.142, 0.075), (0.139, 0.074), (0.111, 0.074), (0.084, 0.072)],
            rim,
            STONEWARE,
            57,
        )
        b.lathe(
            [0, 0, 0],
            [(0.136, 0.0832), (0.14, 0.08294), (0.143, 0.0819), (0.1446, 0.0799), (0.1445, 0.0789)],
            brass,
            6,
            57,
        )
        t = np.linspace(-1.713, 1.73, 37)
        rad = 0.012 + 0.0024 * np.cos(2 * t + 0.2)
        b.tube(
            np.stack([0.079 + 0.058 * np.cos(t), -0.002 * np.sin(2 * t), 0.076 + 0.045 * np.sin(t)], -1),
            rad,
            rim,
            STONEWARE,
            14,
        )
        for side in (-1, 1):
            b.orb([0.079, 0, 0.076 + side * 0.044], [0.011, 0.016, 0.018], rim, STONEWARE, 15, 7)
        b.tube(
            np.stack([0.08 + 0.072 * np.cos(t), t * 0, 0.076 + 0.055 * np.sin(t)], -1), 0.0014, brass, 6, 6
        )
        for z, r0, width in [(0.031, 0.0766, 0.0019), (0.038, 0.0786, 0.00077), (0.118, 0.0818, 0.00081)]:
            torus(b, 0, 0, z, r0, r0, width, brass, 6, 64)

        # Gilded snowflake following the curvature of the ceramic.
        def surface(v):
            u, z = v
            return [0.082 * sin(u / 0.082), -0.082 * cos(u / 0.082), 0.078 + z]

        def line(a, c, r, color):
            b.tube([surface(v) for v in np.linspace(a, c, 8)], r, color, 6, 6)

        for j in range(6):
            a = j * tau / 6
            w = A([cos(a), sin(a)])
            v = A([-sin(a), cos(a)])
            line(-w * 0.001, w * 0.033, 0.00158, brass)
            for s in (-1, 1):
                line(w * 0.014, w * 0.025 + s * v * 0.009, 0.00121, rim)
            b.orb(surface(0.033 * w), 0.00211, rim, 6, 7, 5)
        for j in (-1, 1):
            for i in range(4):
                v = [j * (0.041 + 0.015 * i), 0.005 * (-1) ** i]
                b.orb(surface(v), 0.0023 if i % 2 else 0.0033, rim, STONEWARE, 7, 5)
        # Hot chocolate, with a foam ring and scattered bubbles clinging to the glaze.
        b.lathe(
            [0, 0, 0],
            [(0.128, 0.0747), (0.123, 0.071), (0.122, 0.061), (0.121, 0.0001)],
            "582819",
            COCOA,
            58,
        )
        for j in range(88):
            a = rnd(0.0, tau)
            r0 = rnd(0.059, 0.071)
            size = rnd(0.00046, 0.00246) * (1 + 0.37 * cos(a * 7))
            p = [r0 * cos(a), r0 * sin(a), 0.1222 + 0.0008 * (r0 - 0.06) / 0.011]
            b.orb(p, [size, size, size * 0.424], lift("c88855", 0.719, 1.062), ICING, 6, 4)
        for j, (x, y) in enumerate([(-0.021, -0.021), (0.018, -0.003), (-0.011, 0.026), (0.029, 0.031)]):
            p = A([x, y, 0.126 + rnd(0.0, 0.004)])
            # Cylindrical marshmallows with soft edges and flecks of cocoa.
            R = rz(j * 1.72) @ rx(rnd(-0.41, 0.4)) @ ry(rnd(-0.483, 0.431))
            b.lathe(
                p,
                [
                    (-0.011, 0.001),
                    (-0.011, 0.011),
                    (-0.008, 0.015),
                    (0.007, 0.0156),
                    (0.012, 0.0139),
                    (0.0128, 0.011),
                    (0.013, 0.0001),
                ],
                "ffebd4",
                CREAM,
                15,
                R,
            )
            for _ in range(9):
                a = rnd(0.0, tau)
                d = rnd(0.0, 0.012)
                b.orb(
                    p + R @ A([d * cos(a), d * sin(a), 0.01297]),
                    rnd(0.00019, 0.00084),
                    "643515",
                    CRUST,
                    5,
                    3,
                )


def loaf(b, xr, yr, h, pigment, seed):
    with craft(seed):
        n = 48
        m = 26
        a = np.linspace(0, tau, n, endpoint=False)[None, :]
        elev = np.linspace(-pi / 2 + 0.001, pi / 2 - 0.001, m)[:, None]
        shape = np.cos(elev) ** 0.743 * (
            1 + 0.022 * np.cos(3 * a + 1.57 * np.sin(elev)) + 0.009 * np.sin(11 * a - 6 * elev)
        )
        x = shape * np.cos(a)
        y = shape * np.sin(a)
        top = norm(np.stack([x, y, np.sin(elev) + x * 0], -1))[:, :, 2]
        z = (
            0.716
            + 0.954 * np.sin(elev)
            + 0.021 * np.sin(7.5 * x + 8 * y)
            + 0.011 * np.cos(14.1 * y + 9.32 * x)
        )
        q = np.full_like(x, 3.0)
        for k in (-1, 0, 1):
            radius = ((x - k * 0.461 - 0.226 * y) * xr / 0.02) ** 2 + (y / 0.59) ** 2
            q = np.minimum(q, radius)
        cut = np.clip(1.0 - q, 0, 1) * smooth(top * 3)
        z = np.maximum(-0.002, z - 0.113 * cut + 0.021 * np.exp(-((q - 1) ** 2) * 2.7))
        cols = ramp(pigment, "ffd596", cut[:, :, None] ** 0.66)
        cols *= 0.835 + 0.233 * np.maximum(top[:, :, None], 0.0)
        pts = np.stack([x * xr, y * yr, z * h], 2)
        b.grid(pts, cols, CRUST, True)
        for k in range(31):
            j = r.randint(0, n - 1)
            i = r.randint(17, 24)
            if cut[i, j] > 0.25:
                continue
            b.orb(
                pts[i, j] + [0, 0, 0.0004],
                [0.0036, 0.00174, 0.00126],
                lift("f5dea3", 0.546, 1.097),
                CREAM,
                6,
                4,
                rz(rnd(-pi, pi)),
            )


def glaze(b, center, angle, width):
    # A thin ribbon of icing follows the local tangent and flows over the outside.
    l = len(angle)
    points = center.copy()
    points[:, 2] += width * 0.841
    points[:, :2] *= (1.0 + 0.034 * np.sin(angle * 5.43))[:, None]
    thick = 0.0058 + 0.00156 * np.sin(4.44 * angle) + 0.00104 * np.cos(9.43 * angle)
    b.tube(points, thick, "ffe4ba", ICING, 10)
    for i in [3, 65, 88, 103]:
        b.orb(points[i], [0.008, 0.009, 0.006], "f6dac4", ICING, 8, 5)
    for i, dz in zip([-32, -23, -16, -8, -4, -1], [0.014, 0.028, 0.021, 0.013, 0.036, 0.021]):
        f = angle[i]
        e = A([cos(f), sin(f), 0])
        across = A([-sin(f), cos(f), 0])
        p = points[i]
        z = p[2]
        over = A(
            [
                p,
                0.083 * e + [0, 0, z + 0.0009],
                0.089 * e + [0, 0, z - 0.009],
                0.092 * e + across * 0.004 + [0, 0, z - 0.012 - dz * 0.53],
                0.092 * e + across * 0.005 + [0, 0, z - 0.012 - dz],
            ]
        )
        spline(b, over, [0.006, 0.0053, 0.0045, 0.0039, 0.0047], "f1d0a6", ICING, 16, 8)
        b.orb(over[-1], [0.0042, 0.0049, 0.0053], "fbd7ae", ICING, 9, 5)


def plate(b, p, index):
    # A decorated band is thrown just inside the rim.
    b.lathe(
        p,
        [
            (0.0, 0.061),
            (0.001, 0.073),
            (0.005, 0.079),
            (0.006, 0.117),
            (0.014, 0.144),
            (0.025, 0.16),
            (0.031, 0.169),
            (0.033, 0.168),
            (0.032, 0.163),
            (0.027, 0.151),
            (0.014, 0.126),
            (0.013, 0.114),
            (0.012, 0.0),
        ],
        "efdbb8",
        STONEWARE,
        64,
    )
    for radius, z, width, color in [
        (0.141, 0.022, 0.00118, "a67a3a"),
        (0.145, 0.0241, 0.0011, "345247"),
        (0.117, 0.0132, 0.00077, "997743"),
    ]:
        torus(b, *p[:2], p[2] + z, radius, radius, width, color, 6 if color != "345247" else STONEWARE, 65)
    for i in range(32):
        a = tau * i / 32
        center = A(p) + A([0.131 * cos(a), 0.131 * sin(a), 0.01699])
        b.orb(center, [0.0029, 0.00131, 0.0009], "74552f", 6, 6, 4, rz(a) @ ry(-0.37))


def spoon(b):
    # Forged stem with a concave bowl and engraved shadow line.
    t = np.linspace(0, 1, 29)[:, None]
    a = np.linspace(0, tau, 13, endpoint=False)[None, :]
    width = 0.004 + 0.005 * (1 - t) ** 3 + 0.003 * t**6 + 0.0031 * np.exp(-(((t - 0.12) * 21) ** 2))
    width[0] = 0.0013
    x = width * np.cos(a)
    y = -0.094 + 0.132 * t + np.zeros_like(x)
    z = 0.011 + 0.018 * t**2 + 0.00291 * np.sin(a) * (1 - 0.3 * t)
    b.grid(np.stack([x, y, z], 2), "ebce95", 6, True)
    rad = np.linspace(0, 1, 10)[:, None]
    angle = np.linspace(0, tau, 33, endpoint=False)[None, :]
    p = np.stack(
        [
            0.0268 * rad * np.cos(angle),
            0.063 + 0.041 * rad * np.sin(angle),
            0.014 + 0.014 * rad**2 + 0.0031 * rad * np.sin(angle),
        ],
        2,
    )
    b.grid(p, "d6c5a5", 6, True, rev=True)
    b.grid(p - [0, 0, 0.00161], "d1b284", 6, True)
    b.tube(np.vstack([p[-1], p[-1, 0]]), 0.0014, "edddb8", 6, 6)
    b.tube([[0.0, -0.077, 0.0147], [0.0, -0.031, 0.0176], [0.0, -0.011, 0.0203]], 0.00074, "785030", 6, 5)
    b.orb([0, -0.081, 0.014], [0.0032, 0.0052, 0.0014], "e9cb8b", 6, 8, 4)


def top(b, x, y, z, r):
    # Five circular cuts expose separate boards and a turned brass perimeter.
    for i in range(-2, 3):
        v = np.linspace(
            max(-r + 0.0009, (i - 0.5) * 0.4 * r + 0.00052),
            min(r - 0.0009, (i + 0.5) * 0.4 * r - 0.00052),
            31,
        )[:, None]
        u = np.linspace(-1, 1, 19)[None, :] * np.sqrt(np.maximum(0.00001, r * r - v * v))
        offset = np.sin(21.3 * v) * 0.00044 + np.cos(u * 6.86) * 0.00026
        p = np.stack([u, v + u * 0, z + offset], 2)
        uv = np.stack([0.647 * u + 1.31 * i, 0.921 * v + 0.721 * i + u * 0.026], 2)
        color = lift("925330", 0.84, 1.083)
        b.grid(p + [x, y, 0], color, 1, uv=uv)
        for j in (0, -1):
            b.grid(np.stack([p[j], p[j] - [0, 0, 0.005]]) + [x, y, 0], tint(color, 0.426), 1)
    for k in (0.024, 0.03):
        torus(b, x, y, z - 0.0007, r - k, r - k, 0.0018, "d49455", 6, 118)
