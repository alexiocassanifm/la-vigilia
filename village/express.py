"""A three-car Christmas express and a narrow-gauge line through the square."""

from mill import *
from valley import tree, floor
from joinery import craft, eased, bolt, ring, drift, SASH, GNEISS
from grove import bow, garland, spire, wreath, parcels_under

scarlet = "b92c22"
forest = "16524a"
umber = "48261e"
trim = "e4ae50"
ebony = "201f28"
black = "2b292a"
copper = "b8733c"
gage = 0.248
radius = 3.01
cars = [
    ("Engine", 0.813, 0.110, [-0.212, 0.049, 0.289]),
    ("Tender", 0.516, 0.074, [-0.158, 0.158]),
    ("Coach", 0.746, 0.078, [-0.247, 0.247]),
    ("Presents", 0.608, 0.074, [-0.192, 0.192]),
]


def circlebed():
    b = Piece("Track", "Railway", True)
    angles = np.linspace(0, tau, 256, endpoint=False)
    headings = np.stack([np.sin(angles), -np.cos(angles)], -1)

    def elevation(r):
        xy = A(tree) + r * headings
        return floor(*xy.T)

    ground = np.maximum.reduce([elevation(radius + v) for v in [-0.19, -0.104, 0, 0.104, 0.19]])
    # Keep both rails co-planar. Ease each change of gradient over a wheelbase.
    highest = np.maximum.reduce([np.roll(ground, i) for i in range(-9, 10)])
    z = 0.086 + np.mean([np.roll(highest, i) for i in range(-7, 8)], axis=0)
    rail = dict(center=tree, radius=radius, profile=z.round(5), trucks=[])
    world["rail"] = rail

    def vertex(dist, off):
        u = A(tree) + (radius + dist) * headings
        return np.c_[u, z + off]

    bed = np.stack(
        [
            vertex(r, f)
            for r, f in (
                (-0.228, -0.216),
                (-0.176, -0.081),
                (-0.16, -0.063),
                (0.16, -0.063),
                (0.18, -0.086),
                (0.232, -0.216),
            )
        ]
    )
    b.grid(bed, "634839", GNEISS, True, True)
    for sign in (-1, 1):
        for off, w, th, c, k in [
            (-0.03, 0.026, 0.008, black, 7),
            (-0.018, 0.012, 0.026, "71503c", 7),
            (-0.005, 0.023, 0.011, "bb9468", 6),
        ]:
            center = gage * 0.5 * sign
            section = [
                vertex(center + a * w, off + d * th)
                for a, d in ((-0.5, -0.5), (-0.5, 0.5), (0.5, 0.5), (0.5, -0.5), (-0.5, -0.5))
            ]
            b.grid(np.stack(section), c, k, True, True)
    for j in range(128):
        p = vertex(0.0, -0.052)[j * 2]
        theta = angles[2 * j]
        R = rz(theta)
        eased(
            b, p, [0.093, 0.393, 0.036], pick(["70452f", "845138", "542f23", "644230"]), SASH, R, rad=0.005
        )
        for k in (-1, 1):
            b.lathe(
                p + R @ [0, 0.159 * k, 0.018], [(0.0, 0.008), (0.004, 0.008), (0.008, 0.002)], brass, 6, 6
            )
            if r.random() < 0.196:
                b.orb(
                    p + R @ [0.0, 0.182 * k, -0.013],
                    [rnd(0.088, 0.156), rnd(0.032, 0.067), rnd(0.024, 0.056)],
                    snow,
                    2,
                    10,
                    5,
                    R,
                )
        if j % 5 == 1:
            for k in (-1, 1):
                p0 = p + R @ [0, 0.22 * k, -0.122]
                p0[2] = min(p0[2], float(floor(*p0[:2])) + 0.014)
                b.orb(p0, [0.264, 0.122, 0.079], snow, 2, 12, 6, R)
    # A snow lip lies against the timber ballast on either side.
    for sign in (-1, 1):
        col = []
        for i, dist in enumerate([0.174, 0.189, 0.212, 0.254, 0.289, 0.344]):
            pos = vertex(dist * sign, 0.0)
            ground = floor(*pos[:, :2].T)
            cap = (
                pos[:, 2]
                - 0.083
                + 0.021 * np.cos(18.0 * angles + sign)
                + 0.013 * np.sin(33.0 * angles + 1.68 * sign)
            )
            pos[:, 2] = np.minimum(cap, np.maximum(cap - 0.034, ground + 0.061)) * (
                1.0 - i * 0.2
            ) + i * 0.2 * (ground - 0.015)
            if i == 0:
                pos[:, 2] -= 0.056
            col.append(pos)
        b.grid(np.stack(col), snow, 2, True, sign > 0)
    # A headlamp and an articulated wheelset per axle.
    offset = 0
    for i, (job, length, rad, axles) in enumerate(cars):
        if i:
            offset += 0.143 + 0.5 * (cars[i - 1][1] + length)
        rail["trucks"].append([job, round(offset, 4), rad, axles])


def moving(tag):
    name = "Express / " + tag
    part = Piece(name, "Railway", animated=True)
    place(name, (*tree, 0.4))
    return part


def wheels(name, rad):
    b = moving(name)
    b.tube([[0, -0.139, 0], [0, 0.139, 0]], 0.016, ebony, 7, 10)
    for s in (-1, 1):
        q = A([0, gage * 0.5 * s, 0.0])
        R = rx(-s * pi * 0.5)
        profile = [
            (-0.026, 0.68 * rad),
            (-0.021, 0.975 * rad),
            (-0.017, rad),
            (0.016, rad),
            (0.024, 0.91 * rad),
            (0.024, 0.74 * rad),
            (0.009, 0.69 * rad),
            (-0.026, 0.68 * rad),
        ]
        b.lathe(q, profile, "493831", 7, 28, R)
        b.lathe(q, [(0.014, 0.983 * rad), (0.022, 0.955 * rad), (0.026, 0.894 * rad)], trim, 6, 30, R)
        for i in range(10):
            angle = tau * i / 10.0
            end = A([cos(angle), 0, sin(angle)]) * rad * 0.858
            b.tube([q, q + end], 0.009, scarlet, 29, 6, cap=False)
        b.lathe(q, [(-0.021, 0.027), (0.024, 0.029), (0.037, 0.022), (0.041, 0.0)], scarlet, 29, 18, R)
        b.lathe(q, [(0.029, 0.014), (0.044, 0.014), (0.046, 0.001)], trim, 6, 12, R)
        if rad > 0.1:
            b.tube([q + [0.056, 0.012 * s, 0], q + [0.056, 0.054 * s, 0]], 0.014, "bd934f", 6, 10)
            b.orb(q + [0.056, 0.057 * s, 0], 0.017, ebony, 7)


def rounded_roof(b, cx, length, height, size, color):
    phi = np.linspace(-0.773, 0.773, 19)
    points = []
    for a in (-1, 1):
        points.append(
            np.stack(
                [
                    np.full(len(phi), cx + a * length * 0.5),
                    size * np.sin(phi),
                    height + size * (np.cos(phi) - 1.0),
                ],
                -1,
            )
        )
    v = A(points)
    b.grid(v, color, 29, False, True)
    b.grid(v - up * 0.023, umber, 1)
    for j in (-1, 0):
        b.tube(v[j] - up * 0.009, 0.014, trim, 6, 8)
        b.tube(v[:, j] - up * 0.008, 0.013, trim, 6, 8)
    drift(b, [cx, 0, height + 0.004], length * 0.961, size * 0.836, 0.051, 17, 9, cx)


def engine(b):
    h = 0.347
    # Boiler bands, domed smokebox door, whistle and flared stack.
    axis = ry(pi / 2)
    b.lathe(
        [0, 0, h], [(-0.231, 0.117), (-0.186, 0.146), (0.251, 0.145), (0.274, 0.133)], scarlet, 29, 36, axis
    )
    for x in (-0.123, -0.034, 0.112, 0.216):
        b.lathe(
            [x, 0, h], [(-0.009, 0.143), (-0.007, 0.149), (0.007, 0.149), (0.01, 0.143)], trim, 6, 36, axis
        )
    b.lathe(
        [0.232, 0, h],
        [
            (0.0, 0.143),
            (0.072, 0.144),
            (0.084, 0.153),
            (0.099, 0.148),
            (0.107, 0.126),
            (0.134, 0.097),
            (0.139, 0.052),
            (0.146, 0.001),
        ],
        ebony,
        7,
        36,
        axis,
    )
    b.lathe([0.35, 0, h], [(-0.013, 0.129), (0.003, 0.128), (0.011, 0.107)], gold, 6, 36, axis)
    b.lathe(
        [0.374, 0, h], [(0.0, 0.066), (0.011, 0.068), (0.029, 0.059), (0.036, 0.054)], brass, 6, 26, axis
    )
    b.orb([0.417, 0, h], [0.017, 0.055, 0.055], "ffeab0", 4, 20, 10)
    for a in np.linspace(0.0, tau, 12, endpoint=False):
        b.orb([0.354, 0.115 * cos(a), h + 0.115 * sin(a)], 0.009, brass, 6, 8, 4)
    for s in (-1, 1):
        b.tube(
            [[-0.17, s * 0.153, 0.347], [-0.062, s * 0.153, 0.363], [0.244, s * 0.153, 0.363]],
            0.009,
            trim,
            6,
            8,
        )
        for x in (-0.099, 0.15, 0.233):
            b.tube([[x, s * 0.133, 0.342], [x, s * 0.162, 0.365]], 0.007, brass, 6, 6)
        b.lathe(
            [0.284, 0.146 * s, 0.135],
            [(-0.08, 0.031), (-0.071, 0.04), (0.069, 0.04), (0.076, 0.03)],
            "5a5a58",
            7,
            16,
            axis,
        )
        eased(b, [0.373, 0.149 * s, 0.223], [0.063, 0.052, 0.091], copper, 6, rad=0.006)
        b.orb([0.408, 0.149 * s, 0.227], 0.019, "ffb355", 12, 9, 6)
    b.lathe(
        [0.19, 0.0, 0.453],
        [
            (0.0, 0.068),
            (0.047, 0.068),
            (0.058, 0.048),
            (0.107, 0.047),
            (0.19, 0.084),
            (0.213, 0.087),
            (0.236, 0.085),
            (0.236, 0.061),
            (0.144, 0.044),
        ],
        ebony,
        7,
        28,
    )
    for z, rad in [(0.515, 0.062), (0.649, 0.086), (0.676, 0.092)]:
        b.lathe([0.19, 0, z], [(-0.007, rad), (0.009, rad)], trim, 6, 24)
    b.lathe(
        [-0.017, 0, 0.483],
        [(0.0, 0.054), (0.016, 0.064), (0.071, 0.064), (0.089, 0.05), (0.098, 0.021), (0.1, 0.001)],
        trim,
        6,
        23,
    )
    b.lathe([-0.017, 0, 0.502], [(0.0, 0.065), (0.032, 0.065)], scarlet, 29, 20)
    b.lathe(
        [-0.101, -0.071, 0.459],
        [(0.0, 0.014), (0.059, 0.013), (0.072, 0.024), (0.089, 0.024), (0.1, 0.012)],
        trim,
        6,
        13,
    )
    for i in range(11):
        y = (i - 5) * 0.037
        b.beam([0.369, y, 0.192], [0.526 - 0.39 * abs(y), y, 0.042], 0.024, 0.019, scarlet, 29)
    for s in (-1, 1):
        b.tube([[0.533, 0, 0.046], [0.448, 0.201 * s, 0.046]], 0.014, trim, 6, 7)
    b.box([0.422, 0, 0.193], [0.041, 0.409, 0.046], "c23123", 29)
    b.box([-0.281, 0, 0.295], [0.254, 0.352, 0.183], forest, 29)
    for s in (-1, 1):
        for x in (-0.39, -0.169):
            b.box([x, s * 0.161, 0.47], [0.034, 0.038, 0.268], "833a2e", 29)
            b.box([x, s * 0.18, 0.466], [0.011, 0.019, 0.269], trim, 6)
        b.box([-0.279, 0.151 * s, 0.472], [0.189, 0.028, 0.138], "ffab41", 61)
        b.box([-0.281, 0.169 * s, 0.468], [0.016, 0.031, 0.184], trim, 6)
        b.box([-0.281, s * 0.177, 0.375], [0.256, 0.033, 0.024], trim, 6)
        b.box([-0.277, s * 0.177, 0.563], [0.26, 0.033, 0.021], trim, 6)
        b.orb([-0.281, 0.178 * s, 0.292], [0.062, 0.009, 0.062], brass, 6, 16, 8)
        b.orb([-0.281, 0.186 * s, 0.292], [0.053, 0.009, 0.053], scarlet, 29, 16, 8)
        spire(b, [-0.281, 0.199 * s, 0.292], 0.045, "ffd480", n=5, sz=0.457, depth=0.224, kind=6)
        passenger(b, -0.326, s, 0.399, 0.172, 0.962, 1)
        b.box([-0.402, 0.081 * s, 0.452], [0.027, 0.145, 0.181], "ffa53a", 61)
        b.box([-0.407, 0.0, 0.45], [0.03, 0.028, 0.188], gold, 6)
    rounded_roof(b, -0.28, 0.34, 0.633, 0.31, "256159")
    for s in (-1, 1):
        bar = moving("Rod " + str(s))
        eased(bar, [0.039, 0.176 * s, 0], [0.568, 0.011, 0.021], trim, 6, rad=0.004)
        for x in (-0.212, 0.049, 0.289):
            bar.lathe(
                [x, 0.176 * s, 0],
                [(-0.006, 0.023), (0.012, 0.023), (0.014, 0.012)],
                "e1ba7e",
                6,
                13,
                rx(-s * pi * 0.5),
            )


def passenger(b, x, side, z, inset, scale, pose):
    # A paper silhouette sits between the frosted pane and its sash.
    tint = ["783f27", "683820", "914827", "733421", "643922"][pose]
    y = side * inset

    def shape(dx, dz, w, h, color=tint):
        b.orb([x + dx * scale, y, z + dz * scale], [w * scale, 0.0039, h * scale], color, 61, 13, 8)

    shape(0.0, 0.006, 0.035, 0.038)
    shape(0.0, 0.058, 0.027, 0.028)
    shape(0.023, 0.055, 0.009, 0.007)
    shape(0.002, 0.076, 0.031, 0.011)
    if pose == 1:
        shape(-0.003, 0.089, 0.025, 0.014)
        shape(0.027, 0.074, 0.012, 0.004)
    elif pose == 2:
        for i in (-1, 1):
            shape(0.02 * i, 0.079, 0.011, 0.011)
    else:
        shape(-0.006, 0.084, 0.023, 0.014)
        shape(-0.014, 0.102, 0.008, 0.008, "a45b2d")
    if pose in (0, 3):
        q = A([x + 0.029 * scale, y, z + 0.019 * scale])
        b.tube([q, q + [0.012 * scale, 0, 0.033 * scale]], 0.005, tint, 61, 7)
        shape(0.041, 0.058, 0.008, 0.011)


def coaches():
    for k, (job, length, rad, axles) in enumerate(cars):
        b = moving(job)
        c = [scarlet, forest, scarlet, forest][k]
        top = 0.225 if k == 0 else 0.178
        for i, x in enumerate(axles):
            wheels(job + " axle " + str(i), rad)
        eased(b, [0, 0, top - 0.041], [length, 0.322, 0.07], ebony, 7, rad=0.014)
        for s in (-1, 1):
            b.box([0, s * 0.164, top - 0.021], [length + 0.017, 0.021, 0.037], c, 29)
            b.box([0, s * 0.174, top - 0.011], [length + 0.02, 0.011, 0.011], trim, 6)
            b.box([s * length * 0.5, 0, 0.147], [0.197, 0.038, 0.023], iron, 7)
            b.box([s * length * 0.5, 0, 0.148], [0.044, 0.394, 0.064], scarlet, 29)
            for x in axles:
                b.orb([x, 0.165 * s, top - 0.043], 0.012, trim, 6)
            for d in (-1, 1):
                b.lathe(
                    [s * length * 0.5, d * 0.129, 0.151],
                    [(0.0, 0.015), (0.034, 0.016), (0.042, 0.028), (0.054, 0.028), (0.054, 0.001)],
                    black,
                    7,
                    13,
                    ry(pi * 0.5 * s),
                )
        if k == 0:
            engine(b)
            continue
        base = top + 0.077
        eased(b, [0, 0, base], [length - 0.037, 0.34, 0.168], c, 29, rad=0.011)
        for sign in (-1, 1):
            for z in [top + 0.023, top + 0.141]:
                b.box([0, 0.172 * sign, z], [length - 0.026, 0.019, 0.016], trim, 6)
            for x in (-0.36 * length, 0, 0.36 * length):
                b.box([x, 0.174 * sign, base], [0.019, 0.024, 0.154], trim, 6)
            if k != 2:
                p = A([sign * (length / 2 - 0.021), 0.0, top + 0.173])
                b.box(p, [0.029, 0.36, 0.025], trim, 6)
        if k == 1:
            for i in range(42):
                x = rnd(-0.176, 0.176)
                y = rnd(-0.12, 0.12)
                b.orb(
                    [x, y, 0.349 + 0.041 * (1.0 - abs(x) / 0.194)],
                    rng.uniform(0.021, 0.056, 3),
                    lift("25232a", 0.6, 1.3),
                    7,
                    8,
                    5,
                    rz(rnd(0, tau)),
                )
            for sign in (-1, 1):
                b.box([-0.032, 0.181 * sign, 0.26], [0.17, 0.019, 0.094], "c49348", 6)
                b.box([-0.032, 0.197 * sign, 0.26], [0.141, 0.012, 0.071], "79231e", 29)
                b.orb([-0.033, 0.209 * sign, 0.26], [0.029, 0.006, 0.029], gold, 6, 10, 4)
        if k == 2:
            for side in (-1, 1):
                b.box([0, 0.15 * side, 0.426], [length - 0.151, 0.018, 0.193], "ffad4a", 61)
                for j in range(6):
                    x = -0.31 + 0.124 * j
                    b.box([x, 0.152 * side, 0.426], [0.024, 0.053, 0.213], forest, 29)
                    b.box([x, 0.183 * side, 0.426], [0.009, 0.007, 0.207], gold, 6)
                for j in range(5):
                    x = -0.248 + 0.124 * j
                    b.box([x, 0.167 * side, 0.467], [0.128, 0.024, 0.01], oak, SASH)
                    b.orb([x, 0.188 * side, 0.519], 0.015, "ffbe52", 12)
                    if j != 1 or side > 0:
                        passenger(b, x - 0.002, side, 0.344, 0.165, 0.76 + 0.113 * sin(j * 4.8 + side), j)
                    else:
                        spire(b, [x, 0.166 * side, 0.431], 0.028, "ffe6a0", n=6, sz=0.413, kind=61)
                    spire(b, [x, 0.19 * side, 0.255], 0.029, "f2c469", n=6, sz=0.311, kind=6)
                b.box([side * 0.312, 0, 0.435], [0.033, 0.336, 0.226], c, 29)
                b.box([side * 0.332, 0, 0.428], [0.017, 0.188, 0.113], "fda945", 61)
                b.box([0, side * 0.164, 0.531], [length, 0.065, 0.028], forest, 29)
            rounded_roof(b, 0, 0.795, 0.599, 0.312, "345854")
            for j in (-1, 1):
                b.lathe(
                    [j * 0.247, 0, 0.589],
                    [(0.0, 0.036), (0.031, 0.033), (0.044, 0.042), (0.053, 0.038), (0.06, 0.001)],
                    copper,
                    6,
                    13,
                )
        if k == 3:
            for j in range(3):
                x = (j - 1) * 0.172
                parcels_under(
                    b,
                    [x, 0.0, 0.342],
                    [0.16, 0.244, [0.132, 0.227, 0.153][j]],
                    ["ad2920", "df9a37", "2b5d46"][j],
                    [cream, red, trim][j],
                    0.05 * sin(3.9 * j),
                )
            for s in (-1, 1):
                b.orb([-0.317, s * 0.129, 0.287], 0.027, "ff4933", 4, 12, 6)


def railway():
    with craft(2441):
        circlebed()
        coaches()
