"""Maritime chart room, weaver's studio and pottery shed."""

from interiors import *
from joinery import CHENILLE, HERRINGBONE
import kitchen

midnight = "173245"
enamel = "1d5e68"
copper = "bd6936"
apricot = "db7945"
ochre = "e2ad45"
glazes = ["316292", "d6e0d1", "21787b", "ab3c2a", "ecc06a", "426a51"]
dyepots = [
    "b83c2e",
    "df8353",
    "d3a13f",
    "edca83",
    "f3dfb9",
    "c3b4a1",
    "71997a",
    "30666a",
    "27426b",
    "522e4e",
    "a14b66",
]


def axis(b, rec, origin, title, mode, rate=1, phase=0):
    name = b.name[7:] + " / " + title
    p = Piece(name, "Workshop mechanisms", animated=True)
    loc = A([*rec["center"], 0]) + rz(rec["theta"]) @ A(origin)
    place(name, loc, rec["theta"])
    rec.setdefault("devices", []).append([name, mode, list(origin), rate, phase])
    return p


def circle_line(b, p, r, width, c=gold, k=GILT, R=eye, n=48, frac=1, angle=0):
    a = angle + np.linspace(0, frac * tau, n + 1)
    pts = A(p) + np.stack([r * np.cos(a), r * np.sin(a), a * 0], 1) @ R.T
    b.tube(pts, width, c, k, 7, R[:, 2], False)


def disc(b, p, r, h, c=walnut, k=BOARD, sides=48, R=eye):
    v = min(0.0049, h * 0.19)
    b.lathe(
        p,
        [
            (-h * 0.499, 0.001),
            (-h * 0.5, r - v),
            (-h * 0.5 + v, r),
            (h * 0.5 - v, r),
            (h * 0.5, r - v),
            (h * 0.5, 0.001),
        ],
        c,
        k,
        sides,
        R,
    )


def cogwheel(b, r, n, spokes, c=brass):
    disc(b, [0, 0, 0], 0.179 * r, 0.033, c, GILT, 19)
    circle_line(b, [0, 0, 0], r * 0.816, r * 0.089, c, GILT, n=2 * n)
    for i in range(spokes):
        a = tau * i / spokes
        b.box([r * 0.451 * cos(a), r * 0.451 * sin(a), 0], [r * 0.741, r * 0.084, 0.019], c, GILT, rz(a))
    for j in range(n):
        a = tau * j / n
        b.box(
            [r * 0.931 * cos(a), r * 0.931 * sin(a), 0], [r * 0.169, r * (3.073 / n), 0.018], c, GILT, rz(a)
        )
    disc(b, [0, 0, 0.019], 0.116 * r, 0.019, midnight, CORD, 12)
    b.orb([0, 0, 0.033], 0.014, gold, GILT)


def stand(b, x, y, z, r, h, c=mahogany):
    b.lathe(
        [x, y, z],
        [
            (0, 0.001),
            (0, 0.91 * r),
            (0.038, r),
            (0.069, 0.979 * r),
            (0.076, 0.893 * r),
            (0.109, 0.86 * r),
            (0.13, 0.796 * r),
            (0.132, 0.313 * r),
            (0.168, 0.271 * r),
            (0.246, 0.219 * r),
            (0.267, 0.309 * r),
            (0.33, 0.31 * r),
            (0.356, 0.244 * r),
            (h - 0.167, 0.225 * r),
            (h - 0.115, 0.326 * r),
            (h - 0.067, 0.719 * r),
            (h - 0.038, r),
            (h, r * 0.989),
            (h, 0.001),
        ],
        c,
        BOARD,
        41,
    )
    for rr, zz in [(0.986, 0.061), (0.318, 0.305), (0.99, h - 0.019)]:
        circle_line(b, [x, y, z + zz], r * rr, 0.008, gold)


def wool(b, p, index, scale=1.0, loop=True):
    col = dyepots[index % len(dyepots)]
    with move(b, p, rnd(-0.913, 0.873), scale):
        b.orb([0, 0, 0.079], [0.096, 0.083, 0.086], col, WOOL, 20, 13)
        for i in range(10):
            a = rz(0.14 * i) @ rx(0.75 + 0.068 * i) @ ry(0.241 * i)
            t = np.linspace(0, tau, 22)
            q = np.stack([np.cos(t), np.sin(t), t * 0], 1) @ a.T
            b.tube(
                q * [0.095, 0.083, 0.086] + [0, 0, 0.079],
                0.0032,
                lift(col, 0.781, 1.173),
                WOOL,
                5,
                cap=False,
            )
        if loop:
            t = np.linspace(0, 1, 33)
            q = np.stack(
                [
                    t * 0.224 + 0.041 * np.sin(tau * t),
                    -0.08 - 0.027 * np.cos(17 * t),
                    0.013 + 0.062 * np.exp(-11.1 * t),
                ],
                1,
            )
            b.tube(q, 0.0029, col, WOOL, 5, cap=False)


vessels = [
    [
        [0, 0.042],
        [0.013, 0.064],
        [0.045, 0.089],
        [0.119, 0.101],
        [0.187, 0.076],
        [0.226, 0.042],
        [0.266, 0.039],
        [0.278, 0.054],
    ],
    [[0, 0.058], [0.017, 0.063], [0.04, 0.076], [0.106, 0.084], [0.143, 0.082], [0.152, 0.089]],
    [[0, 0.048], [0.016, 0.056], [0.03, 0.095], [0.067, 0.129], [0.091, 0.141], [0.107, 0.145]],
    [
        [0, 0.045],
        [0.021, 0.067],
        [0.084, 0.092],
        [0.108, 0.092],
        [0.168, 0.064],
        [0.223, 0.051],
        [0.303, 0.042],
        [0.334, 0.063],
    ],
    [[0, 0.056], [0.014, 0.06], [0.059, 0.118], [0.161, 0.118], [0.192, 0.076], [0.197, 0.069]],
]


def vase(b, p, index=0, paint=0, size=1, handle=False):
    col = glazes[paint % len(glazes)]
    form = vessels[index % len(vessels)]
    with move(b, p, rnd(-0.314, 0.77), size):
        curve = fcurve(form, np.linspace(0, 1, 25))
        h, r = form[-1]
        lining = curve[1:][::-1] - [0, 0.01]
        profile = np.vstack([[0, 0.001], curve, [h + 0.004, r - 0.005], lining, [0.021, 0.001]])
        b.lathe([0, 0, 0], profile, col, 73, 28)
        circle_line(b, [0, 0, h], r, 0.0034, "f9d170", GILT, n=27)
        cx = 9 if index % 5 != 2 else 13
        for j in [cx, cx + 3]:
            z, s = curve[j]
            circle_line(b, [0, 0, z], s, 0.0024, cream if paint % 2 == 0 else enamel, PORCELAIN, n=26)
        if handle:
            a = np.linspace(0, pi, 17)
            q = np.stack([0.068 + 0.069 * np.sin(a), a * 0, h * (0.578 + 0.316 * np.cos(a))], 1)
            b.tube(q, 0.013, col, 73, 9, eye[1])
        if index % 5 == 4:
            b.lathe(
                [0, 0, h],
                [(0, 0.075), (0.016, 0.09), (0.026, 0.078), (0.053, 0.038), (0.051, 0.001)],
                col,
                73,
                23,
            )
            b.orb([0, 0, h + 0.062], 0.017, brass, GILT)


def schooner(b, o, size, flag=red):
    # A bent keel, transom and three billowed canvas panels.
    with move(b, o, 0, size):
        u = np.linspace(-1, 1, 29)[:, None]
        v = np.linspace(-1, 1, 17)[None, :]
        w = 0.164 * np.maximum(0.04, 1 - abs(u + 0.009) ** 2) ** 0.531
        keel = np.stack(
            [
                u * 0.687 * (0.966 + 0.034 * v * v),
                w * np.sin(v * pi * 0.538),
                0.07 + 0.137 * v * v + 0.083 * u * u,
            ],
            2,
        )
        b.grid(keel, midnight, PAINT)
        b.grid(np.stack([u * 0.687 + 0 * v, w * v, 0.207 + 0.083 * u * u + v * 0], 2), pine, BOARD)
        for side in (-1, 1):
            b.tube(keel[:, 0 if side == -1 else -1], 0.011, gold, GILT, 7, cap=False)
            t = 0.734
            b.tube(
                np.stack([u[:, 0] * 0.674, w[:, 0] * side * 0.946, 0.143 + 0.086 * u[:, 0] ** 2], 1),
                0.0065,
                "bd3624",
                PAINT,
                6,
                cap=False,
            )
        for k in range(6):
            x = k * 0.151 - 0.363
            y = 0.164 * sqrt(1 - (x / 0.687) ** 2)
            b.orb([x, -y, 0.176 + 0.156 * x**2], [0.019, 0.005, 0.019], "fed278", SPARK, 12, 7)
        for x in (-0.413, 0.371):
            board(b, [x, 0, 0.075], [0.061, 0.193, 0.148], copper, GILT)
        board(b, [0, 0, 0.024], [1.192, 0.329, 0.046], walnut)
        for x, h in [(-0.247, 0.842), (0.187, 0.974)]:
            rod(b, [x, 0, 0.2], [x, 0, h], 0.012, walnut, BOARD)
            rod(b, [x - 0.212, 0, h - 0.108], [x + 0.174, 0, h - 0.108], 0.009, walnut, BOARD)
            a = np.linspace(0, 1, 13)[:, None]
            q = np.linspace(0, 1, 9)[None, :]
            velum = np.stack(
                [
                    x - 0.191 + 0.353 * q + 0.039 * a * q,
                    -0.03 - 0.048 * np.sin(a * pi) - 0.051 * np.sin(q * pi),
                    h - 0.109 - (h - 0.402) * a + 0.028 * np.sin(q * pi) * a,
                ],
                2,
            )
            b.grid(velum, "ffe0a6", CLOTH)
            b.tube(velum[-1], 0.0058, oak, BOARD, 6)
            for column in (0, -1):
                b.tube(velum[:, column], 0.0031, "8f673b", CLOTH, 5)
            b.tri([x, 0, h], [x + 0.179, -0.018, h - 0.041], [x, 0, h - 0.081], flag, 30)
            for point in (-0.661, 0.643):
                rod(b, [x, 0.023, h - 0.103], [point, 0, 0.296], 0.0024, ebony, CORD, 4)
        b.tri([-0.654, 0, 0.352], [-0.461, -0.011, 0.712], [-0.468, -0.016, 0.312], eggshell, CLOTH)
        b.tri([0.624, 0, 0.326], [0.371, -0.011, 0.81], [0.392, -0.016, 0.352], eggshell, CLOTH)


def display(b, kind, style, x, z):
    if style == "Stars":
        schooner(b, [x - 0.024, -0.008, z], 0.579)
    if style == "Charts":
        bookcase(b, x - 0.485, 0.026, z, 0.601, 6)
        for i in (0, 1):
            bottle(b, x + 0.219 + 0.107 * i, 0.023, z, 0.923 + 0.377 * i, "356573" if i else "a3803a", 1)
        circle_line(b, [x - 0.11, 0.037, z + 0.677], 0.279, 0.009, brass, GILT, rx(pi / 2))
        spire(b, [x - 0.11, 0.037, z + 0.677], 0.236, cream, 8, 0.35, 0.095, SPARK)
    if style == "Thread":
        for i in range(4):
            wool(b, [x - 0.297 + 0.19 * i, 0.01, z], i * 2, 0.88, False)
        wool(b, [x - 0.178, 0.011, z + 0.117], 3, 0.85)
    if style == "Linen":
        for i in range(6):
            a = dyepots[9 - i]
            b.lathe(
                [x - 0.37 + i * 0.141, 0.06, z],
                [
                    (0, 0.061),
                    (0.021, 0.068),
                    (0.036, 0.054),
                    (0.293, 0.054),
                    (0.311, 0.067),
                    (0.319, 0.001),
                ],
                a,
                WOOL,
                16,
                scale=[1, 1, 0.69 + 0.145 * i],
            )
        sapling(b, x - 0.446, 0.008, z, 0.694)
    if kind == "Potters":
        for i in range(3):
            vase(b, [x + (i - 1) * 0.321, -0.01, z], [3, 0, 4][i], i + (3 if style == "Clay" else 0), 1.341)


def compass(b, p, r, R=eye):
    with move(b, p, R, r):
        disc(b, [0, 0, 0], 1, 0.01, midnight, PAINT, 96)
        for radius in (0.99, 0.948, 0.851, 0.822, 0.512, 0.259):
            circle_line(b, [0, 0, 0.006], radius, 0.007, "dca453", GILT, n=88)
        for i in range(72):
            a = tau * i / 72
            dr = 0.086 if i % 3 == 0 else 0.039
            r0 = 0.936 - 0.5 * dr
            b.box(
                [r0 * cos(a), r0 * sin(a), 0.007],
                [dr, 0.012 if i % 3 == 0 else 0.006, 0.004],
                eggshell,
                PAINT,
                rz(a),
            )
        for i in range(16):
            p1 = [0, 0.796 if i % 4 == 0 else 0.604 if i % 2 == 0 else 0.494, 0.016]
            with move(b, [0, 0, 0.003 if i % 2 == 0 else 0], rz(tau * i / 16)):
                for s, c in [(-1, "c48140"), (1, eggshell)]:
                    b.tri(
                        [0, 0.093, 0.017],
                        [s * 0.076, 0.232, 0.017],
                        p1,
                        c if i % 2 == 0 else "947346",
                        PAINT,
                    )
        disc(b, [0, 0, 0.02], 0.139, 0.024, copper, GILT, 21)
        spire_xy(b, [0, 0, 0.034], 0.118, "ffe9a7")


def spire_xy(b, p, r, c):
    with move(b, p, rx(pi / 2)):
        spire(b, [0, 0, 0], r, c, 8, 0.27, 0.09, GILT)


def chart(b, p, w, h):
    with move(b, p):
        board(b, [0, 0, 0], [w + 0.094, 0.09, h + 0.109], mahogany)
        b.box([0, -0.061, 0], [w, 0.061, h], "102335", PLASTER)
        for s in (-1, 1):
            board(b, [s * (w * 0.5 - 0.011), -0.091, 0], [0.027, 0.023, h], brass, GILT)
            board(b, [0, -0.091, s * (h * 0.5 - 0.012)], [w, 0.024, 0.027], brass, GILT)
        for j in range(71):
            x = rnd(-0.467, 0.467) * w
            z = rnd(-0.445, 0.445) * h
            b.orb([x, -0.095, z], rnd(0.0019, 0.006), cream, SPARK, 6, 4)
        # Asterisms are laid out on the same board as the gilded ecliptic.
        for points in [
            [[-0.431, 0.09], [-0.365, 0.044], [-0.28, 0.116], [-0.219, 0.031], [-0.156, 0.109]],
            [
                [0.031, 0.134],
                [0.093, 0.167],
                [0.169, 0.087],
                [0.212, 0.163],
                [0.331, 0.228],
                [0.372, 0.144],
                [0.279, 0.024],
                [0.212, 0.163],
            ],
            [
                [-0.219, -0.316],
                [-0.122, -0.169],
                [-0.074, -0.25],
                [0.023, -0.318],
                [0.076, -0.131],
                [0.041, -0.204],
                [0.07, -0.263],
            ],
        ]:
            wire = A([[x * w, -0.108, z * h] for x, z in points])
            b.tube(wire, 0.0031, "8abeef", 43, 6, eye[1], False)
            for i, v in enumerate(wire):
                b.orb(v, 0.011 if i else 0.016, "ffe9aa", SPARK, 12, 8)
                if i % 3 == 0:
                    spire(b, v, 0.041, "ffe599", 8, 0.178, 0.1, SPARK)
        for j in range(2):
            t = np.linspace(-0.48, 0.48, 26)
            b.tube(
                np.stack(
                    [t * w, t * 0 - 0.103, (0.129 * np.sin(t * 7.31 + 0.381) + j * 0.021 - 0.071) * h], 1
                ),
                0.0025,
                brass,
                GILT,
                5,
                eye[1],
                False,
            )


def spyglass(b, p):
    x, y, z = p
    for j in range(3):
        q = A([x + 0.326 * cos(tau * j / 3), y + 0.326 * sin(tau * j / 3), FLOOR])
        rod(b, q, [x, y, z - 0.083], 0.021, walnut, BOARD)
        b.orb(q + [0, 0, 0.019], [0.028, 0.028, 0.05], brass, GILT)
    b.orb([x, y, z - 0.103], 0.078, brass, GILT)
    with move(b, p, rz(0.371) @ ry(1.206)):
        b.lathe(
            [0, 0, 0],
            [
                (-0.576, 0.03),
                (-0.55, 0.03),
                (-0.54, 0.024),
                (-0.31, 0.024),
                (-0.31, 0.049),
                (-0.218, 0.049),
                (-0.209, 0.057),
                (0.34, 0.075),
                (0.434, 0.081),
                (0.435, 0.019),
            ],
            brass,
            GILT,
            31,
        )
        b.lathe([0, 0, 0], [(-0.161, 0.06), (0.275, 0.077)], enamel, PAINT, 31)
        for z, r in [(-0.55, 0.03), (-0.21, 0.06), (-0.171, 0.063), (0.271, 0.078), (0.416, 0.082)]:
            circle_line(b, [0, 0, z], r, 0.007, cream)
        disc(b, [0, 0, 0.437], 0.073, 0.008, "386787", 73)
        b.orb([0.02, -0.023, 0.445], [0.017, 0.009, 0.005], "c6ffff", SPARK)


def orrery(b, rec, p):
    x, y, z = p
    reserve(rec, x, y, 1.832, 1.832)
    compass(b, [x, y, FLOOR + 0.008], 1.287)
    stand(b, x, y, FLOOR + 0.046, 0.786, z - 0.564 - FLOOR - 0.046)
    disc(b, [x, y, z - 0.547], 0.893, 0.087, midnight, PAINT, 84)
    disc(b, [x, y, z - 0.488], 0.872, 0.044, brass, GILT, 80)
    for i, r in enumerate([0.31, 0.533, 0.741, 0.862]):
        circle_line(b, [x, y, z - 0.464], r, 0.0064, midnight, CORD, n=85)
    for j in range(60):
        a = tau * j / 60
        b.box(
            [x + 0.812 * cos(a), y + 0.812 * sin(a), z - 0.459],
            [0.086 if j % 5 == 0 else 0.048, 0.009, 0.006],
            midnight,
            CORD,
            rz(a),
        )
    rod(b, [x, y, z - 0.491], [x, y, z], 0.05, brass, GILT, 24)
    for j in range(4):
        a = tau * j / 4 + pi / 4
        p0 = A([x + 0.727 * cos(a), y + 0.727 * sin(a), z - 0.453])
        rod(b, p0, p0 + [0, 0, 0.409], 0.019, brass, GILT)
        for dz in (0.031, 0.317, 0.412):
            b.orb(p0 + [0, 0, dz], 0.039, brass, GILT, 15, 7)
    for index, (radius, n, spd, dx) in enumerate(
        [
            (0.192, 36, 1.0, 0),
            (0.103, 19, -36 / 19, 0.28),
            (0.077, 14, 36 / 14, 0.453),
            (0.151, 29, -36 / 29, 0.666),
        ]
    ):
        a = 0.193
        pos = [x + dx * cos(a), y + dx * sin(a), z - 0.419]
        gear = axis(b, rec, pos, "Pinion " + str(index), "orbit", spd * 1.592, index * 0.131)
        cogwheel(gear, radius, n, 6, brass if index % 2 else copper)
    for r in (0.818, 0.842):
        circle_line(b, [x, y, z - 0.041], r, 0.009, brass, GILT, n=87)
    for a in [0, 1.354]:
        R = rz(a) @ rx(pi / 2)
        circle_line(b, [x, y, z - 0.041], 0.838, 0.012, gold, GILT, R, 75, 0.5)
        for j in range(1, 30):
            t = pi * j / 30
            q = A([x, y, z - 0.041]) + R @ [0.838 * cos(t), 0.838 * sin(t), 0]
            b.orb(
                q,
                0.019 if j % 5 == 0 else 0.0091,
                brass if j % 5 else "ffde9a",
                GILT if j % 5 else SPARK,
                8,
                6,
            )
    spire(b, [x, y, z + 0.923], 0.126, "ffce72", 8, 0.326, 0.22, SPARK)
    b.orb([x, y, z], 0.161, "ffd385", 52, 36, 19)
    for a in [-0.621, 0.641]:
        circle_line(b, [x, y, z], 0.174, 0.0044, copper, GILT, rx(a))
    light(rec, [x, y, z + 0.177], 0.813, 3.473, "ffbb46", 0.208, 0.279)
    light(rec, [x, y, z + 0.683], 1.112, 4.089, "609ff1", 0.337)
    for i, (r, h, radius, rate, phase, c) in enumerate(
        [
            (0.276, 0.173, 0.041, 1.431, -2.116, "d7844c"),
            (0.373, 0.062, 0.057, 1.093, 0.671, "ecc06b"),
            (0.522, 0.132, 0.093, 0.694, 3.912, "22557c"),
            (0.614, -0.021, 0.049, 0.491, 2.1, "ae492d"),
            (0.714, 0.103, 0.083, 0.301, -0.863, "e0b677"),
        ]
    ):
        planet = axis(b, rec, [x, y, z], "Planet " + str(i), "orbit", rate, phase)
        pivot = [r, 0, h]
        rod(planet, [0, 0, -0.34 + i * 0.046], [r, 0, -0.34 + i * 0.046], 0.009, brass, GILT, 7)
        rod(planet, [r, 0, -0.34 + i * 0.046], pivot, 0.008, brass, GILT, 8)
        planet.orb([r, 0, -0.34 + i * 0.046], 0.017, brass, GILT)
        disc(planet, [0, 0, -0.34 + i * 0.046], 0.081, 0.032, brass, GILT, 24)
        planet.orb(pivot, radius, c, 73, 28, 16)
        if i == 2:
            for k in range(11):
                a = tau * k / 11
                arc = rz(a) @ ry(rnd(0.32, 2.57))
                planet.orb(
                    A(pivot) + arc @ [0, 0, radius - 0.003],
                    [rnd(0.01, 0.048), rnd(0.021, 0.055), 0.007],
                    "80a869",
                    73,
                    12,
                    6,
                    arc,
                )
            rod(planet, pivot, [r, 0.139, h + 0.05], 0.0029, brass, GILT, 6)
            planet.orb([r, 0.139, h + 0.05], 0.027, eggshell, PORCELAIN, 17, 9)
        if i == 4:
            for k in range(5):
                circle_line(
                    planet, pivot, 0.106 + 0.007 * k, 0.0032, "d3985c", GILT, rx(0.306) @ ry(0.478), 39
                )
    rec["detail"] = [x, y, z]
    rec["use"] = ["planetarium", x, y, z, 2.794]


def harbour(b, rec):
    W, D, H = rec["bounds"]
    chart(b, [0, D - 0.064, 1.926], 3.756, 1.304)
    for sign in (-1, 1):
        with move(b, [sign * (W - 0.127), 3.343, 0], -sign * pi / 2):
            wardrobe(b, 0, 0, 3.441, FLOOR, 0.786, midnight, count=5)
            if sign < 0:
                for j in range(2):
                    shelf(b, 0, -0.079, 1.459 + j * 0.557, 3.356)
                    for k in range(3):
                        with move(
                            b, [-1.589 + k * 1.113, -0.103, 1.489 + j * 0.557], 0, [1.32, 1.33, 1.964]
                        ):
                            bookcase(b, 0, 0, 0, 0.701, 11)
                for k in range(4):
                    bottle(
                        b,
                        -1.521 + k * 0.168,
                        -0.09,
                        1.066,
                        rnd(0.93, 1.42),
                        pick([enamel, midnight, copper]),
                        k % 2,
                    )
                for k in range(3):
                    candle(b, 0.95 + k * 0.184, -0.129, 1.064, 1.13, 0.221 + k * 0.063)
            else:
                schooner(b, [0, -0.073, 1.061], 1.297)
                for k in (-1, 1):
                    compass(b, [k * 1.232, -0.097, 1.892], 0.398, rx(pi / 2))
                    candle(b, k * 1.244, -0.134, 1.063, 1.216, 0.268)
        reserve(rec, sign * (W - 0.251), 3.343, 0.558, 3.536)
        light(rec, [sign * (W - 0.79), 3.413, 1.94], 1.01, 2.932, "efba79", 0.212)
        for j in range(2):
            o = [sign * (W - 0.645), 1.348 + 3.719 * j, H - 0.353]
            rod(b, o, [o[0], o[1], H - 0.023], 0.007, brass, GILT)
            spire(b, o, 0.163, "ffe4a3", 8, 0.291, 0.129, SPARK)
    spyglass(b, [-2.544, D - 1.159, 1.697])
    reserve(rec, -2.544, D - 1.159, 1.05, 0.783)
    sapling(b, 2.614, 5.021, FLOOR, 2.21)
    reserve(rec, 2.614, 5.021, 1.169, 1.193)
    wardrobe(b, 0, D - 0.334, 3.49, FLOOR, 0.733, midnight, count=6)
    reserve(rec, 0, D - 0.381, 3.59, 0.738)
    for i in (-1, 1):
        for j in range(3):
            x = i * (1.094 + 0.194 * j)
            candle(b, x, D - 0.412, 1.009, 1.316, rnd(0.127, 0.296))
    light(rec, [0.313, D - 0.841, 2.086], 0.736, 3.2, "77b8ff", 0.241)
    # Alignment of the meridian and the long brass sighting tube.
    orrery(b, rec, [0, 3.432, 1.624])


def hanging(b, origin, width, drop, c, k=HERRINGBONE, wrinkle=0.028):
    # The free edge is heavier at the hem. Short alternating knots form a fringe.
    t = np.linspace(0, 1, 18)[:, None]
    u = np.linspace(-0.5, 0.5, 59)[None, :]
    x = width * u * (1 - 0.021 * t)
    y = (
        0.003 * np.cos(73 * u)
        + wrinkle * (0.65 + 0.35 * t) * np.sin(35 * u + t)
        + 0.014 * np.sin(87 * u + 4 * t)
        - 0.02 * t
    )
    z = 0.039 * np.cos(6.7 * u) * t - t * drop + 0.006 * np.sin(46 * u + t)
    v = A(origin) + np.stack([x, y, z], 2)
    uv = np.stack([x, 0.149 + z], 2)
    b.grid(v, c, k, rev=True, uv=uv)
    for j in (0, -1):
        b.tube(v[:, j], 0.0042, cream, WOOL, 6, cap=False)
    b.tube(v[-1], 0.008, cream, WOOL, 6)
    for i, base in enumerate(v[-1]):
        p = base + [rnd(-0.012, 0.013), rnd(-0.016, 0.005), rnd(-0.087, -0.048)]
        b.tube(
            [base, base + [0, 0, -0.021], p],
            [0.004, 0.003, 0.006],
            cream if i % 2 else c,
            WOOL,
            5,
            cap=False,
        )


def loom(b, rec, x, y):
    with move(b, [x, y, 0]):
        for s in (-1, 1):
            u = s * 0.961
            for v in (-0.503, 0.494):
                board(b, [u, v, 1.306], [0.122, 0.13, 2.146], walnut, r=0.013)
                b.lathe(
                    [u, v, 2.345],
                    [(0, 0.073), (0.046, 0.066), (0.077, 0.037), (0.102, 0.054), (0.133, 0.01)],
                    copper,
                    GILT,
                    14,
                )
            board(b, [u, 0, 0.319], [0.177, 1.337, 0.136], walnut)
            board(b, [u, 0, 2.318], [0.164, 1.34, 0.138], pine)
            b.beam([u, -0.489, 0.456], [u, 0.489, 1.225], 0.081, 0.084, pine, BOARD)
            for h in (0.344, 1.019, 2.304):
                b.orb([u, -0.571, h], 0.026, gold, GILT)
        for v, h in [(0.491, 2.24), (-0.498, 2.269), (0.513, 0.379), (-0.337, 0.406)]:
            board(b, [0, v, h], [2.074, 0.146, 0.11], pine)
            board(b, [0, v - 0.077, h], [2.002, 0.02, 0.021], brass, GILT)
        for v, h in [(0.512, 1.781), (-0.619, 1.161)]:
            rod(b, [-1.12, v, h], [1.121, v, h], 0.079, cedar, BOARD, 28)
            for s in (-1, 1):
                circle_line(b, [s * 1.064, v, h], 0.089, 0.024, brass, GILT, ry(pi / 2), 24)
                b.orb([s * 1.131, v, h], 0.063, brass, GILT, 16, 8)
        # Warp ends remain fixed on their beams. The heddles separate odd and even threads.
        for j in range(133):
            xx = (j - 66) * 0.0123
            col = dyepots[4 if j % 11 else 2] if (j // 7) % 3 else dyepots[6]
            pts = [
                [xx, -0.641, 1.244],
                [xx, -0.292, 1.284],
                [xx, 0.464, 1.821],
                [xx, 0.581, 1.791],
                [xx, 0.557, 0.759],
            ]
            b.tube(pts, 0.00296, col, WOOL, 4, eye[0], False)
        for i in (-1, 1):
            rod(b, [0.243 * i, -0.651, 0.324], [0.243 * i, 0.413, 0.556], 0.043, pine, BOARD)
        for i in range(9):
            spire(b, [(i - 4) * 0.207, -0.582, 2.275], 0.047, gold, 8, 0.433, 0.289, GILT)
        u = np.linspace(-0.821, 0.821, 59)[None, :]
        a = np.linspace(0, pi * 0.546, 19)[:, None]
        y0 = -0.617 - 0.106 * np.sin(a)
        z0 = 1.15 + 0.09 * np.cos(a)
        v = np.stack([u + a * 0, y0 + 0 * u, z0 + 0 * u], 2)
        b.grid(v, "a82329", HERRINGBONE, uv=np.stack([u + 0 * a, 0.156 + 0.085 * (1.576 - a) + 0 * u], 2))
        hanging(b, [0, -0.726, 1.163], 1.641, 0.646, "a82329", HERRINGBONE, 0.012)
    for side in (-1, 1):
        arm = axis(b, rec, [x, y + 0.071 * side, 1.496], "Heddle " + str(side), "heddle", side)
        for sign in (-1, 1):
            board(arm, [0, 0, 0.304 * sign], [1.833, 0.036, 0.048], mahogany)
            for s in (-1, 1):
                rod(arm, [s * 0.881, 0, -0.295], [s * 0.881, 0, 0.312], 0.0081, copper, GILT)
        for i in range(48):
            xx = (i - 23.5) * 0.034 + 0.004 * side
            rod(arm, [xx, 0, -0.289], [xx, 0, 0.289], 0.0031, thread_colour(i), WOOL, 4)
        for s in (-1, 1):
            rod(arm, [s * 0.726, 0, 0.304], [s * 0.726, 0, 0.611], 0.008, eggshell, WOOL, 5)
    batten = axis(b, rec, [x, y - 0.269, 2.315], "Reed", "reed")
    for s in (-1, 1):
        board(batten, [0.864 * s, 0, -0.548], [0.043, 0.056, 1.099], cedar)
        batten.orb([0.864 * s, -0.034, -1.067], 0.018, brass, GILT)
    board(batten, [0, 0, -1.073], [1.773, 0.046, 0.048], pine)
    board(batten, [0, 0, -0.818], [1.771, 0.04, 0.027], pine)
    for j in range(73):
        u = (j - 36) * 0.023
        rod(batten, [u, 0, -1.052], [u, 0, -0.828], 0.0021, gold, GILT, 4)
    dart = axis(b, rec, [x, y - 0.451, 1.308], "Shuttle", "shuttle")
    dart.orb([0, 0, 0], [0.202, 0.034, 0.033], copper, GILT, 24, 8)
    dart.orb([0, -0.022, 0.013], [0.111, 0.025, 0.023], "b02938", WOOL, 20, 9)
    for u in (-0.156, 0.156):
        dart.orb([u, -0.021, 0.014], 0.0145, gold, GILT)
    reserve(rec, x, y - 0.063, 2.276, 1.464)
    rec["detail"] = [x, y - 0.484, 1.348]
    rec["use"] = ["weave", x, y - 0.55, 1.286, 2.694]


def thread_colour(index):
    return "e8bd7d" if index % 5 == 1 else "f5e5bb"


def spinning(b, rec, x, y):
    r = 0.541
    z = 1.069
    pin = axis(b, rec, [x, y, z], "Spinning wheel", "spinner")
    for rad, w, c in [(0.545, 0.027, walnut), (0.511, 0.011, brass), (0.573, 0.0054, gold)]:
        circle_line(pin, [0, 0, 0], rad, w, c, GILT if c != walnut else BOARD, rx(pi / 2), 64)
    for i in range(12):
        a = tau * i / 12
        q = A([cos(a), 0, sin(a)])
        rod(pin, q * 0.05, q * 0.532, 0.013, pine, BOARD)
        for u, w in [(0.07, 0.033), (0.174, 0.022), (0.396, 0.029), (0.451, 0.021)]:
            pin.orb(
                q * u, [w, w, 0.976 * w], brass if u < 0.1 else mahogany, GILT if u < 0.1 else BOARD, 11, 7
            )
    disc(pin, [0, 0, 0], 0.076, 0.169, walnut, BOARD, 24, rx(pi / 2))
    disc(pin, [0, -0.092, 0], 0.058, 0.031, brass, GILT, 21, rx(pi / 2))
    board(b, [x, y, 0.304], [1.318, 0.433, 0.099], pine)
    for u in [-0.488, 0.488]:
        b.beam([x + u, y + 0.091, 0.328], [x, y + 0.091, z + 0.016], 0.07, 0.06, walnut, BOARD)
        b.orb([x + u, y, 0.364], 0.023, brass, GILT)
    rod(b, [x + 0.526, y + 0.092, 0.302], [x + 0.526, y + 0.092, 1.921], 0.034, mahogany, BOARD, 14)
    disc(b, [x + 0.526, y, 1.817], 0.073, 0.161, "dbcbb4", 42, 17, rx(pi / 2))
    for u in [0.531, -0.213]:
        rod(b, [x + u, y - 0.027, z + 0.424], [x + 0.505, y - 0.027, 1.814], 0.0032, cream, WOOL, 5)
    reserve(rec, x, y, 1.372, 0.533)


def textiles(b, rec):
    W, D, H = rec["bounds"]
    loom(b, rec, -0.337, 3.519)
    spinning(b, rec, 1.852, 2.435)
    for side in (-1, 1):
        x = side * (W - 0.281)
        with move(b, [x, 3.326, 0], -side * pi / 2):
            wardrobe(b, 0, 0, 3.522, FLOOR, 0.684, "572635" if side > 0 else enamel, count=5)
            if side < 0:
                for j in range(4):
                    shelf(b, 0, -0.014, 1.006 + j * 0.381, 3.471)
                    for i in range(11):
                        xx = (i - 5) * 0.303
                        n = (i + (3 - j) * 3) % len(dyepots)
                        for level in (0, 1) if i % 4 != 3 else (0,):
                            wool(
                                b,
                                [xx, -0.058, 1.033 + j * 0.381 + level * 0.155],
                                n,
                                0.974 + 0.017 * (i % 3),
                                False,
                            )
                for k in range(4):
                    board(b, [(k - 1.5) * 0.924, 0, 1.708], [0.052, 0.441, 1.554], cedar)
                board(b, [0, 0, 2.489], [3.56, 0.453, 0.078], pine)
            else:
                rod(b, [-1.619, -0.164, 2.552], [1.649, -0.164, 2.552], 0.028, brass, GILT)
                for i in [-1, 0, 1]:
                    hanging(
                        b,
                        [i * 1.064, -0.164, 2.543],
                        0.981,
                        1.16 + 0.19 * i,
                        ["9b2534", "275e71", "4e5436"][i + 1],
                        69 if i == 1 else 70,
                        0.061,
                    )
                for i in [-1, 1]:
                    candle(b, 1.458 * i, -0.127, 0.967, 1.298, 0.241)
        reserve(rec, x, 3.326, 0.636, 3.709)
        light(rec, [side * (W - 0.991), 3.149, 1.816], 1.241, 2.63, "ffd39c", 0.187)
    for k in (-1, 1):
        hanging(
            b,
            [k * 1.657, D - 0.181, 2.673],
            1.198,
            1.642,
            "a42328" if k < 0 else "234e50",
            69 if k < 0 else 70,
        )
        rod(
            b,
            [1.657 * k - 0.689, D - 0.143, 2.691],
            [1.657 * k + 0.689, D - 0.144, 2.691],
            0.025,
            copper,
            GILT,
        )
        reserve(rec, 1.657 * k, D - 0.161, 1.36, 0.326)
    clock(b, 0, D - 0.19, 2.163, 0.445)
    light(rec, [0, D - 1.104, 1.991], 0.889, 3.144, "f6a14c", 0.153)
    stool(b, -1.691, 2.282, 0.682, 0.213, mahogany)
    wool(b, [-1.691, 2.282, 0.713], 0, 1.413)
    reserve(rec, -1.691, 2.282, 0.482, 0.478)
    basket(b, 1.632, 4.389, FLOOR, 0.291, 0.291)
    for i in range(6):
        wool(
            b,
            [1.635 + 0.15 * sin(tau * i / 6), 4.389 + 0.15 * cos(tau * i / 6), FLOOR + 0.242],
            i,
            0.924,
            False,
        )
    wool(b, [1.635, 4.389, FLOOR + 0.393], 9, 1.009, False)
    for a in [-0.163, 0.231]:
        pin = A([1.54, 4.39, FLOOR + 0.356])
        tip = pin + [a, -0.06, 0.415]
        rod(b, pin, tip, 0.0085, brass, GILT)
        b.orb(tip, 0.016, pine, BOARD)
    reserve(rec, 1.632, 4.389, 0.643, 0.643)


def goblet(b):
    shape = [
        [0, 0.001],
        [0, 0.113],
        [0.016, 0.134],
        [0.04, 0.131],
        [0.049, 0.101],
        [0.069, 0.107],
        [0.131, 0.166],
        [0.231, 0.197],
        [0.299, 0.187],
        [0.351, 0.145],
        [0.419, 0.094],
        [0.461, 0.086],
        [0.493, 0.114],
        [0.502, 0.116],
        [0.511, 0.093],
        [0.516, 0.115],
        [0.524, 0.13],
        [0.541, 0.132],
        [0.548, 0.118],
        [0.54, 0.108],
        [0.486, 0.082],
        [0.438, 0.073],
        [0.333, 0.119],
        [0.251, 0.176],
        [0.187, 0.169],
        [0.127, 0.135],
        [0.081, 0.089],
        [0.072, 0.001],
    ]
    arr = fcurve(shape, np.linspace(0, 1, 69))
    z, r = arr[:, 0, None], arr[:, 1, None]
    a = np.linspace(0, tau, 59)[None, :]
    radii = np.maximum(0.0002, r) * (0.997 + 0.0025 * np.sin(a * 7 + z * 2)) + 0.0006 * np.sin(z * 581)
    xyz = np.stack([radii * np.cos(a), radii * np.sin(a), z + 0 * a], 2)
    uv = np.stack([xyz[:, :, 2] / 0.55, a / tau + 0 * z], 2)
    dye = ramp("277279", "e0d9b8", smooth((z - 0.463) * 15))
    b.grid(xyz, np.broadcast_to(dye[:, None], xyz.shape), 78, uv=uv)
    for z, r in [(0.036, 0.131), (0.121, 0.159), (0.347, 0.149), (0.517, 0.118), (0.538, 0.132)]:
        circle_line(b, [0, 0, z], r, 0.0037, gold, GILT, n=62)
    for j in range(18):
        a = tau * j / 18
        p = [0.192 * cos(a), 0.192 * sin(a), 0.247]
        with move(b, p, rz(pi / 2 + a)):
            spire(b, [0, 0, 0], 0.029 if j % 2 else 0.046, "ffdd84", 6, 0.367, 0.12, GILT)
    for sign in (-1, 1):
        wire = fcurve(
            [
                [sign * 0.106, 0, 0.412],
                [sign * 0.204, 0, 0.413],
                [sign * 0.238, 0, 0.349],
                [sign * 0.219, 0, 0.295],
                [sign * 0.187, 0, 0.278],
            ],
            np.linspace(0, 1, 22),
        )
        b.tube(wire, 0.018, "d9b16d", GILT, 11, eye[1])


def wheel(b, rec, x, y):
    stand(b, x, y, FLOOR, 0.451, 0.721, "884729")
    disc(b, [x, y, 0.994], 0.429, 0.103, ebony, BOARD, 56)
    cup = axis(b, rec, [x, y, 1.043], "Glazing wheel", "pot")
    disc(cup, [0, 0, 0.013], 0.399, 0.047, cedar, BOARD, 63)
    circle_line(cup, [0, 0, 0.039], 0.321, 0.007, brass, GILT, n=63)
    disc(cup, [0, 0, 0.055], 0.272, 0.057, "d8bb95", STONE, 57)
    for i in range(8):
        a = tau * i / 8
        cup.orb([0.364 * cos(a), 0.364 * sin(a), 0.036], 0.01, brass, GILT)
    with move(cup, [0, 0, 0.083]):
        goblet(cup)
    reserve(rec, x, y, 0.893, 0.886)
    rec["use"] = ["glazePot", x, y, 1.367, 2.419]
    rec["detail"] = [x, y, 1.341]
    light(rec, [x - 0.412, y - 0.386, 2.096], 1.316, 2.614, "ffdfaf", 0.267)


def tiles(b, x, y, z, width, height, spacing):
    nx = round(width / spacing)
    ny = round(height / spacing)
    for i in range(nx):
        for j in range(ny):
            u = x + (i - 0.5 * (nx - 1)) * spacing
            v = z + j * spacing
            dye = pick(["245572", "3b747a", "458486", "275c76"])
            board(b, [u, y, v], [spacing - 0.005, 0.048, spacing - 0.005], dye, 73, 0.006)
            if (i + j) % 2 == 0:
                spire(b, [u, y - 0.027, v], spacing * 0.371, "f6d293", 8, 0.40, 0.061, 73)
                b.orb([u, y - 0.032, v], 0.023, brass, GILT)
            else:
                board(
                    b,
                    [u, y - 0.026, v],
                    [spacing * 0.312, 0.006, spacing * 0.312],
                    "f6e5c4",
                    73,
                    0.002,
                    ry(pi / 4),
                )


def pottery(b, rec):
    W, D, H = rec["bounds"]
    furnace(b, rec, -0.513, D - 0.721, True)
    # The firebox rises into a course of hand decorated tiles.
    tiles(b, -0.513, D - 0.731, 2.323, 2.02, 0.531, 0.197)
    for s in (-1, 1):
        rod(
            b,
            [-0.513 - 0.99, D - 0.772, 2.41 + s * 0.21],
            [-0.513 + 0.99, D - 0.772, 2.41 + s * 0.21],
            0.021,
            brass,
            GILT,
        )
    for side in (-1, 1):
        x = side * (W - 0.27)
        with move(b, [x, 3.389, 0], -side * pi / 2):
            wardrobe(b, 0, 0, 3.53, FLOOR, 0.786, enamel, count=6)
            for k in range(3):
                if k:
                    shelf(b, 0, -0.038, 1.013 + 0.481 * k, 3.52)
                for j in range(9):
                    u = (j - 4) * 0.391
                    choice = (j + 5 * k + 2 * side) % 5
                    size = rnd(0.843, 1.187)
                    if choice == 2:
                        for i in range(3):
                            vase(
                                b,
                                [u, -0.093, 1.059 + k * 0.481 + i * 0.041],
                                choice,
                                j + k + side + i,
                                size,
                            )
                    else:
                        vase(b, [u, -0.076, 1.059 + k * 0.481], choice, j + side + k, size, j % 3 == 0)
            for s in (-1, 1):
                board(b, [s * 1.791, -0.003, 1.752], [0.072, 0.429, 1.531], walnut)
            board(b, [0, -0.017, 2.495], [3.716, 0.527, 0.131], pine)
            rod(b, [-1.819, -0.293, 2.488], [1.819, -0.293, 2.488], 0.018, brass, GILT)
        reserve(rec, x, 3.389, 0.642, 3.631)
        light(rec, [side * (W - 0.946), 3.051, 1.841], 1.212, 2.818, "ffdbb2", 0.209)
    wheel(b, rec, 0.27, 2.974)
    stool(b, 0.319, 3.913, 0.709, 0.226, walnut)
    reserve(rec, 0.319, 3.913, 0.454, 0.47)
    for i in (-1, 1):
        x = -0.871
        board(b, [x + 0.304 * i, 2.954, 0.543], [0.075, 0.387, 0.58], cedar)
    board(b, [-0.871, 2.951, 0.876], [0.778, 0.477, 0.094], pine)
    reserve(rec, -0.871, 2.951, 0.82, 0.487)
    for i in range(4):
        x = -1.145 + i * 0.18
        vase(b, [x, 2.956, 0.925], 1, i, 0.805)
        if i == 0:
            for j in range(6):
                tip = A([x, 2.956, 1.224]) + [rnd(-0.11, 0.07), rnd(-0.07, 0.06), rnd(-0.039, 0.098)]
                rod(b, [x, 2.956, 0.971], tip, 0.0075, cedar, BOARD, 7)
                b.orb(tip, [0.014, 0.016, 0.034], pick(glazes), CLOTH)
        else:
            disc(b, [x, 2.956, 1.028], 0.061, 0.014, glazes[i], 73, 21)
    for j in range(2):
        x = 1.311 + j * 0.493
        stand(b, x, 5.447, FLOOR, 0.211, 0.68 + j * 0.197, walnut)
        vase(b, [x, 5.447, FLOOR + 0.68 + j * 0.197], j * 3, 2 + j, 1.773)
    reserve(rec, 1.533, 5.447, 1.039, 0.578)
    picture(b, 1.42, D - 0.062, 1.937, 1.373, 0.814, 1)
    light(rec, [1.459, D - 0.982, 1.932], 0.702, 2.54, "ffb666", 0.259)
