from mill import *
from joinery import eased, craft
import woodshop
from residents import spline, torus, profile
from grove import spire, wreath, garland, bow, bough

# Local workshop coordinates. North is the window wall, +Z is up.
wool, skin, blush, felt, sclera, wick = range(30, 36)
(
    hair,
    fleece,
    velvet,
    glass,
    skyglass,
    flame,
    feltpad,
    twinkle,
    china,
    parchment,
    flameCore,
    spark,
    backdrop,
) = range(36, 49)
MAT.extend(
    [
        "Silver locks",
        "Shearling",
        "Velvet",
        "Polished glass",
        "Night through glass",
        "Flame",
        "Needlework",
        "Tree candle",
        "Glazed ceramic",
        "Writing paper",
        "Flame heart",
        "Embers",
        "Painted distance",
    ]
)
cabin = world["cabin"] = {"parts": {}, "lamps": []}
honey = "db9744"
leaf = "297463"
suit = "bb2434"
plum = "6e1730"
scarlet = "db2d36"
linen = "f5e9d4"
umber = "6b3924"
leather = "421f1f"


def piece(name, parent=None, pos=(0, 0, 0), rot=(0, 0, 0), moves=False):
    cabin["parts"][name] = [parent, list(pos), list(rot)]
    return Piece(
        "Bottega / " + name,
        "Babbo Natale" if parent or name == "Coat" else "La Bottega",
        True,
        moves or parent is not None,
        False,
    )


def oval(b, p, rs, c, k, R=None, n=18, m=12):
    b.orb(p, rs, c, k, n, m, R)


def arc(b, xyz, rx0, rz0, rad, c=gold, k=6, n=44, interval=(0, tau), lean=0):
    a = np.linspace(interval[0], interval[1], n)
    q = np.stack([rx0 * np.cos(a), np.sin(a) * lean, rz0 * np.sin(a)], -1)
    b.tube(A(xyz) + q, rad, c, k, 7, axis=front, cap=False)


def band(b, pts, rs, col, k, aspect=0.5, samples=17, sides=10, detail=0, ripple=0.0, shadow=0.78):
    # A tapered lock with its long axis in the plane of the face.
    t = np.linspace(0, 1, samples)
    path = fcurve(pts, t)
    direction = norm(np.gradient(path, axis=0))
    p = norm(np.cross(direction, front))
    q = np.cross(direction, p)
    a = np.linspace(0, tau, sides, endpoint=False)[None, :, None]
    rr = np.interp(t, np.linspace(0, 1, len(rs)), rs)
    r = rr[:, None, None] * (1 + ripple * np.sin(5 * a + 3 * t[:, None, None]))
    off = (np.cos(a) * p[:, None, :] + aspect * np.sin(a) * q[:, None, :]) * r
    v = path[:, None, :] + off
    paint = np.broadcast_to(C(col), v.shape) * (
        (shadow + (1 - shadow) * np.sin(0.41 + t * 2.35))[:, None, None]
        + 0.017 * np.cos(5 * a + t[:, None, None] * 2)
    )
    uv = np.stack(
        [np.broadcast_to(a[:, :, 0] / tau, v.shape[:2]), np.broadcast_to(t[:, None], v.shape[:2])], -1
    )
    b.grid(v, paint, k, True, uv=uv)
    if k == hair:
        from portrait import strands

        strands(b, path, p, q, rr, aspect, col, detail, ripple)
    for i in range(detail):
        phase = rnd(-0.9, 0.9)
        l = phase + 0.058 * np.sin(t * rnd(2, 7) + rnd(0, 5))
        edge = path + rr[:, None] * (p * l[:, None] - q * (np.sqrt(1 - l * l) * aspect)[:, None])
        b.tube(
            edge,
            np.maximum(0.00011, rr * rnd(0.012, 0.035) * np.sin(t * pi) ** 0.48),
            tint(col, rnd(0.86, 1.12)),
            k,
            4,
            axis=front,
            cap=False,
        )


def whiskers(b):
    jaw = piece("Beard", "Head", [0, 0, 0.045])
    for s in (-1, 1):
        tuft = piece("Curl " + ("L" if s == 1 else "R"), "Head", [0, -0.232, 0.105])
        guide = A(
            [
                [0, -0.006, 0.002],
                [0.028, -0.02, 0.007],
                [0.064, -0.018, 0.002],
                [0.106, -0.003, -0.012],
                [0.147, 0.017, -0.008],
                [0.173, 0.037, 0.015],
                [0.179, 0.053, 0.041],
            ]
        ) * [s, 1, 1]
        band(
            tuft,
            guide,
            [0.003, 0.022, 0.031, 0.032, 0.024, 0.012, 0.001],
            "f5e8d6",
            hair,
            0.78,
            40,
            22,
            10,
            0.045,
        )
        band(
            tuft,
            guide + [0, -0.0012, -0.009],
            [0.001, 0.016, 0.028, 0.03, 0.021, 0.009, 0.0001],
            "e8d8c2",
            hair,
            0.7,
            33,
            16,
            6,
            0.067,
        )
        band(
            tuft,
            guide + [0, 0.002, 0.0135],
            [0.0005, 0.008, 0.016, 0.018, 0.012, 0.005, 0.0001],
            "f7e9d8",
            hair,
            0.88,
            31,
            16,
            4,
            0.07,
        )
        line = A(
            [
                [0.193, -0.061, 0.252],
                [0.201, -0.088, 0.192],
                [0.193, -0.107, 0.11],
                [0.168, -0.142, 0.059],
                [0.149, -0.169, -0.012],
                [0.14, -0.113, -0.114],
            ]
        ) * [s, 1, 1]
        band(b, line, [0.013, 0.028, 0.04, 0.05, 0.083, 0.01], "ded2c1", hair, 1.3, 25, 14, 4, 0.033)
    oval(b, [0, 0.097, 0.171], [0.226, 0.168, 0.218], "e7dbcc", hair, n=32, m=22)
    for i in range(19):
        q = -0.33 + (pi + 0.66) * i / 18
        p = A([cos(q), sin(q), 0])
        t = A([-sin(q), cos(q), 0])
        trace = (
            A(
                [
                    [0, 0.018, 0.321],
                    [0, 0.027, 0.207],
                    [0, 0.036, 0.093],
                    [0, 0.039, -0.005],
                    [0, 0.032, -0.083],
                ]
            )
            + np.outer([0.173, 0.209, 0.204, 0.186, 0.157], p)
            + np.outer([0, 0.008, -0.012, 0.017, 0.024], t)
        )
        trace[-1, 2] += rnd(-0.048, 0.03)
        band(
            b,
            trace,
            [0.023, 0.052, 0.059, 0.047, 0.001],
            lift("e2d4c1", 0.88, 1.065),
            hair,
            0.98,
            19,
            10,
            1,
            0.067,
        )
    rows = [
        [-0.348, 0.002, 0.005, -0.214],
        [-0.308, 0.086, 0.061, -0.19],
        [-0.234, 0.151, 0.093, -0.159],
        [-0.126, 0.196, 0.134, -0.126],
        [-0.04, 0.201, 0.121, -0.113],
        [0.012, 0.165, 0.099, -0.129],
        [0.022, 0.121, 0.064, -0.156],
    ]
    profile(jaw, 0, 0, rows, "ccbead", hair, 38, 33)
    for layer, count in enumerate([13, 15, 12]):
        for i in range(count):
            u = (i + rnd(-0.16, 0.16)) / (count - 1) * 2 - 1
            g = abs(u)
            x = u * (0.199 - 0.013 * layer)
            z = 0.044 + g**1.67 * 0.114 - 0.047 * layer
            y = -0.186 + g * g * 0.086 - 0.028 * layer
            foot = -0.36 + g**1.6 * 0.187 + 0.04 * layer + rnd(-0.022, 0.018)
            w = rnd(0.031, 0.054) * (1.0 - 0.076 * layer)
            d = rnd(-0.018, 0.018)
            wave = rnd(-0.015, 0.014)
            coords = [
                [x * 0.89, y, z],
                [x * 0.984, y - 0.007, z - 0.073],
                [x + d * 1.39, y - 0.02, z * 0.57 + foot * 0.43],
                [x * 0.858 + wave * 1.72, y - 0.037, z * 0.28 + foot * 0.72],
                [x * 0.655 + wave, y - 0.048, foot + 0.027],
                [x * 0.595 - d, y - 0.028, foot],
            ]
            if g < 0.44 and layer == 2:
                coords[0][2] = 0.004
            band(
                jaw,
                coords,
                [0.009, 0.76 * w, w, 0.88 * w, 0.51 * w, 0.0005],
                lift(["c9bdae", "e5d9c7", "f1e4d4"][layer], 0.925, 1.07),
                hair,
                0.78,
                23,
                11,
                3 if layer == 2 else 1,
                0.074,
            )
    for s in (-1, 1):
        for i in range(6):
            x = 0.052 + i * 0.022
            c = A(
                [
                    [x, -0.20 + 0.01 * i, 0.024 + 0.008 * i],
                    [x + 0.016, -0.242 + 0.012 * i, -0.041],
                    [x + 0.025, -0.262 + 0.012 * i, -0.115],
                    [x + 0.007, -0.253 + 0.009 * i, -0.184],
                    [x - 0.03, -0.254 + 0.008 * i, -0.26 + 0.016 * i],
                ]
            ) * [s, 1, 1]
            band(
                jaw,
                c,
                [0.008, 0.033, 0.037, 0.023, 0.001],
                lift("eee2cf", 0.907, 1.036),
                hair,
                0.80,
                22,
                10,
                3,
                0.043,
            )
    for x in [-0.022, 0.021]:
        band(
            jaw,
            [
                [x, -0.214, 0.018],
                [x, -0.235, 0.004],
                [x * 0.65, -0.255, -0.051],
                [x - 0.014, -0.27, -0.093],
            ],
            [0.003, 0.022, 0.022, 0.001],
            "f7eddf",
            hair,
            0.62,
            20,
            11,
            3,
        )


def hat(b):
    brim = piece("Cap", "Head", [0, -0.003, 0.329], [0.04, -0.05, -0.012])
    # Bent velvet cap with stitched ridges and ring-shaped fleece.
    controls = [
        [0, 0, 0, 0.206],
        [0.003, 0.005, 0.083, 0.209],
        [-0.019, 0.001, 0.145, 0.182],
        [-0.083, -0.007, 0.188, 0.14],
        [-0.169, -0.032, 0.184, 0.117],
        [-0.239, -0.065, 0.151, 0.093],
        [-0.273, -0.099, 0.105, 0.067],
        [-0.289, -0.122, 0.049, 0.036],
        [-0.29, -0.13, -0.018, 0.01],
    ]
    u = np.linspace(0, 1, 51)
    data = fcurve(controls, u)
    path = data[:, :3]
    direction = norm(np.gradient(path, axis=0))
    side = norm(np.cross(direction, front))
    alt = np.cross(direction, side)
    a = np.linspace(0, tau, 64, endpoint=False)[None, :, None]
    t = u[:, None, None]
    r = data[:, 3, None, None] * (
        1
        + 0.043 * np.sin(a * 7 - t * 1.6)
        + 0.025 * np.sin(10 * a + 9 * t)
        + 0.023 * np.sin(24 * t + 6 * a)
    )
    q = path[:, None] + (np.cos(a) * side[:, None] + 0.995 * np.sin(a) * alt[:, None]) * r
    col = rgb(suit) * (0.86 + 0.13 * np.sin(7 * a - 1.6 * t) + 0.04 * np.sin(10 * a + 9 * t))
    brim.grid(q, col, velvet, True)
    oval(brim, [-0.123, -0.012, 0.098], [0.141, 0.135, 0.108], "9a1425", velvet, ry(0.111), 34, 22)
    from portrait import trimming

    bobble = piece("Tassel", "Cap", [-0.29, -0.132, -0.003])
    trimming(brim, bobble)
    oval(bobble, [0, 0.006, 0.011], [0.032, 0.031, 0.027], brass, 6)
    torus(bobble, 0, 0.005, 0.014, 0.032, 0.032, 0.0047, gold, 6, 22)


def coat():
    b = piece("Coat", None, [0, 0.552, 0.95], moves=True)
    profile(
        b,
        0,
        0,
        [
            [-0.38, 0.336, 0.327, 0.04],
            [-0.26, 0.432, 0.398, 0.028],
            [-0.088, 0.438, 0.424, 0.012],
            [0.048, 0.434, 0.427, 0],
            [0.198, 0.417, 0.403, 0],
            [0.354, 0.404, 0.37, 0.017],
            [0.449, 0.392, 0.303, 0.025],
            [0.513, 0.303, 0.246, 0.029],
            [0.548, 0.173, 0.166, 0],
            [0.555, 0.025, 0.013, 0],
        ],
        suit,
        velvet,
        52,
        43,
    )
    oval(b, [0, 0, 0.527], [0.216, 0.201, 0.188], "ce8967", skin)
    for s in (-1, 1):
        trace = A(
            [
                [0.1, 0.154, 0.53],
                [0.247, 0.018, 0.525],
                [0.291, -0.139, 0.471],
                [0.244, -0.282, 0.376],
                [0.113, -0.368, 0.24],
                [0.0, -0.419, 0.184],
            ]
        ) * [s, 1, 1]
        spline(b, trace, [0.062, 0.087, 0.078, 0.066, 0.059, 0.048], linen, fleece, 24, 14)
        for p in fcurve(trace, np.linspace(0.06, 0.98, 22)):
            oval(
                b,
                p + [0, -0.036, 0.022],
                [0.044, 0.049, 0.058],
                lift(linen, 0.88, 1.037),
                fleece,
                rz(rnd(-0.29, 0.29)),
                9,
                6,
            )
        spline(b, trace + [0.061 * s, -0.013, -0.009], 0.006, gold, 6, 26, 7)
        spline(
            b,
            A([[0.03, -0.425, -0.257], [0.033, -0.433, 0.062], [0.04, -0.421, 0.187]]) * [s, 1, 1],
            0.005,
            gold,
            6,
            13,
            6,
        )
        oval(b, [s * 0.377, -0.037, 0.361], [0.15, 0.167, 0.155], suit, velvet, n=27, m=16)
    for z in [0.02, 0.155, 0.29]:
        y = -0.414 + max(0, z - 0.16) * 0.266
        oval(b, [0, y - 0.023, z], [0.034, 0.018, 0.034], brass, 6)
        arc(b, [0, y - 0.038, z], 0.024, 0.024, 0.0025, gold)
        spire(b, [0, y - 0.041, z], 0.018, gold, 5, 0.51, 0.31, 6)
    h = piece("Head", "Coat", [0, -0.072, 0.584])
    import portrait

    with craft(82156):
        portrait.face(h)
        portrait.eyes(h, piece, band)
        portrait.mouth(piece)
        portrait.spectacles(piece)
        whiskers(h)
        hat(h)
    for s in (-1, 1):
        side = "L" if s == 1 else "R"
        sleeve = A(
            [
                [0.351, -0.017, 0.405],
                [0.437, -0.084, 0.358],
                [0.496, -0.166, 0.259],
                [0.478, -0.246, 0.218],
                [0.443, -0.303, 0.209],
            ]
        ) * [s, 1, 1]
        spline(b, sleeve, [0.105, 0.139, 0.135, 0.112, 0.087], "b41e30", velvet, 28, 21)
        oval(b, sleeve[-1], [0.116, 0.114, 0.111], "a21c2f", velvet, n=21, m=16)
        fore = piece("Forearm " + side, "Coat", sleeve[-1], [0.01, 0, -s * 0.44])
        spline(
            fore,
            [[0, 0.039, 0.006], [0, -0.09, 0.009], [0, -0.181, 0.009], [0, -0.266, 0.006]],
            [0.102, 0.108, 0.103, 0.071],
            "bf2130",
            velvet,
            18,
            24,
        )
        for y in [-0.163, -0.179]:
            arc(fore, [0, y, 0.009], 0.115, 0.115, 0.0035, gold, 6, 40)
        cuff = len(fore.parts)
        oval(fore, [0, -0.243, 0.004], [0.116, 0.071, 0.11], linen, fleece, n=25, m=17)
        for i in range(24):
            a = i * tau / 24
            oval(
                fore,
                [0.094 * cos(a), -0.244, 0.085 * sin(a) + 0.002],
                [0.029, 0.073, 0.031],
                lift(linen, 0.95, 1.027),
                fleece,
                ry(-a),
                11,
                7,
            )
        for pos, n, uv, col, faces in fore.parts[cuff:]:
            sideZ = pos[:, 2] < -0.037
            pos[sideZ, 2] = -0.037 + (pos[sideZ, 2] + 0.037) * 0.591
            n[sideZ, 2] /= 0.591
            n[:] = norm(n)
        glove = piece("Glove " + side, "Forearm " + side, [0, -0.296, -0.002], [0.203, 0.05 * s, 0])
        hand = "f2dcba"
        oval(glove, [0, -0.052, 0], [0.073, 0.089, 0.045], hand, wool, n=21, m=17)
        for i in range(4):
            x = s * (i - 1.5) * 0.032
            lng = [0.064, 0.079, 0.072, 0.054][i]
            r0 = [0.018, 0.018, 0.017, 0.015][i]
            trace = [
                [x * 0.86, -0.083, 0],
                [x, -0.12, 0.001],
                [x * 1.049, -0.12 - lng * 0.48, -0.009],
                [x * 1.143, -0.12 - lng, -0.028],
            ]
            spline(glove, trace, [r0 * 1.15, r0 * 1.08, r0, r0 * 0.88], hand, wool, 12, 10)
            oval(glove, trace[-1], r0 * 0.874, hand, wool, n=12, m=8)
        thumb = A(
            [
                [-0.037, -0.037, -0.013],
                [-0.069, -0.066, -0.017],
                [-0.088, -0.099, -0.025],
                [-0.087, -0.121, -0.032],
            ]
        ) * [s, 1, 1]
        spline(glove, thumb, [0.03, 0.026, 0.022, 0.019], hand, wool, 14, 11)
        oval(glove, thumb[-1], 0.0189, hand, wool)
        for i in range(-1, 2):
            x = 0.022 * i
            spline(
                glove,
                [
                    [x * 0.64, -0.013, 0.038],
                    [x, -0.058, 0.044 - 0.002 * abs(i)],
                    [x * 1.27, -0.106, 0.035 - 0.004 * abs(i)],
                ],
                [0.0003, 0.0018, 0.0006],
                "c79458",
                felt,
                12,
                5,
            )


def shell():
    b = piece("Carpentry")
    for j in range(34):
        x = -4.25 + (j + 0.5) * 0.25
        for y in [-3.35, 0.4]:
            eased(b, [x, y, 0.0], [0.248, 3.745, 0.076], lift("9c5e3a", 0.72, 1.08), 1)
    for y in [2.78, -4.73]:
        for j in range(19):
            z = 0.129 + j * 0.23
            eased(b, [0, y, z], [8.6, 0.176, 0.228], lift("75412d", 0.87, 1.15))
        for x in [-4, -3.65, -1.47, 1.43, 3.7, 4.0]:
            b.box([x, y - 0.16 * copysign(1, y), 2], [0.163, 0.165, 4.55], umber)
    for s in (-1, 1):
        for j in range(19):
            z = 0.129 + j * 0.23
            eased(b, [4.25 * s, -1.0, z], [0.19, 7.61, 0.226], lift("874c31", 0.88, 1.16))
    for y in np.arange(-4.84, 2.77, 0.27):
        b.box([0, y, 3.91], [8.57, 0.268, 0.096], lift(umber, 0.87, 1.24))
    for y in [-4.46, -2.73, -1.11, 0.47, 2.45]:
        b.box([0, y, 3.73], [8.61, 0.21, 0.27], leather)
        for s in (-1, 1):
            b.box([s * 4.06, y, 1.92], [0.21, 0.205, 3.89], umber)
            b.beam([s * 4.09, y, 2.78], [s * 3.12, y, 3.66], 0.18, 0.16, leather)
    for z, sz in [(0.114, 0.162), (0.224, 0.035), (1.054, 0.123), (3.36, 0.1), (3.47, 0.065)]:
        for s in (-1, 1):
            b.box([s * 4.132, -1, z], [0.136, 7.48, sz], leather)
        for y in [2.64, -4.59]:
            b.box([0, y, z], [8.33, 0.119, sz], leather)


def counter():
    b = piece("Writing desk")
    with craft(7471):
        woodshop.writing(b)
    b.box([0, -0.099, 0.488], [3.24, 0.759, 0.92], "763b25")
    for z, h, d, c in [
        (0.122, 0.157, 0.821, leather),
        (0.223, 0.028, 0.82, brass),
        (0.797, 0.097, 0.823, leather),
        (0.868, 0.018, 0.848, gold),
        (0.925, 0.081, 0.922, "a55c34"),
        (0.976, 0.028, 0.895, "c2884d"),
    ]:
        eased(b, [0, -0.1, z], [3.35 + d - 0.75, d, h], c, 6 if c in [brass, gold] else 1)
    for i in range(-2, 3):
        x = i * 0.632
        b.box([x, -0.493, 0.49], [0.559, 0.044, 0.46], leather)
        b.box([x, -0.52, 0.49], [0.516, 0.014, 0.405], "87472d")
        arc(b, [x, -0.539, 0.49], 0.142, 0.142, 0.006, brass)
        spire(b, [x, -0.54, 0.49], 0.121, gold, 8, 0.35, 0.17, 6)
    b.box([0, -0.151, 0.994], [1.693, 0.731, 0.011], "215748", feltpad)
    for s in (-1, 1):
        b.box([0.820 * s, -0.151, 1.0], [0.004, 0.69, 0.002], gold, 6)
        b.box([0.0, -0.151 + 0.344 * s, 1.0], [1.64, 0.004, 0.002], gold, 6)


def make():
    shell()
    counter()
    coat()
    from toys import correspondence
    from hearth import hearth, window

    correspondence()
    hearth()
    window()
    from sitting import cheval, cupboard

    cupboard()
    cheval()
    from sitting import stables

    stables()
