"""Furnished recesses behind the crown glass."""

from mill import *
from joinery import *
from grove import spire

reeds = ["773727", "20473e", "824737", "b08a53", "3d2c20", "5f3827", "633031", "2a404e", "ab684f"]
ivory = "ffe5ac"
chestnut = "513325"
blue = "304859"
honey = "b26b30"
gilt = "dfa346"


def bookcase(b, x, y, z, width, count=8):
    spans = rng.uniform(0.44, 1.22, count)
    spans *= width / spans.sum()
    for delta in spans:
        px = x + delta * 0.5
        hi = rnd(0.095, 0.182)
        py = y + rnd(-0.021, 0.021)
        col = pick(reeds)
        b.box([px, py, z + hi * 0.5], [delta - 0.002, 0.109, hi], col, CABINET)
        for t in [0.026, hi - 0.019]:
            b.box([px, py - 0.055, z + t], [delta * 0.92, 0.003, 0.0037], lift(gilt, 0.6, 1.06), VITREOUS)
        x += delta


def box_set(b, x, y, z, sz=1.0):
    for j in range(pick([2, 3])):
        s = sz * (1.0 - 0.135 * j)
        h = 0.084 * s
        a = rnd(-0.31, 0.31)
        o = np.array([x + rnd(-0.019, 0.019), y, z + h * 0.5])
        col = pick(["7d261c", "31564b", "b17942", "863732", "7c4c32", "a95327"])
        ribbon = pick([gilt, cream, "8f2423"])
        R = rz(a)
        b.box(o, np.array([0.193, 0.146, 0.084]) * s, col, CABINET, R)
        b.box(o + [0, 0, 0.033 * s], np.array([0.202, 0.154, 0.018]) * s, tint(col, 1.18), CABINET, R)
        b.box(o, np.array([0.025, 0.156, 0.087]) * s, ribbon, VITREOUS, R)
        b.box(o + [0, 0, 0.031 * s], np.array([0.203, 0.023, 0.024]) * s, ribbon, VITREOUS, R)
        z += h + 0.001
    for side in (-1, 1):
        a = np.linspace(0, tau, 13)
        p = np.stack(
            [
                side * 0.026 * (1.0 - np.cos(a)),
                0.009 * np.sin(a),
                0.017 * np.sin(a) + 0.012 * (1.0 - np.cos(a)),
            ],
            -1,
        )
        b.tube(o + up * h * 0.5 + p @ sized(R, s), 0.005 * s, gilt, VITREOUS, 5, cap=False)


def sized(rotation, s):
    return rotation.T * s


def candle(b, x, y, z, s=1.0, height=0.185):
    floor = b.name.startswith("Hall / ")
    b.lathe(
        [x, y, z],
        [
            (0, 0.048),
            (0.012, 0.049),
            (0.017, 0.041),
            (0.025, 0.025),
            (0.032, 0.014),
            (0.074, 0.011),
            (0.081, 0.021),
            (0.092, 0.021),
            (0.097, 0.014),
            (0.104, 0.018),
            (0.117, 0.044),
            (0.124, 0.041),
            (0.108, 0.029),
        ],
        gilt,
        6 if floor else VITREOUS,
        14,
        scale=s,
    )
    q = A([x, y, z + (0.11 + height) * s])
    world["showrooms"][b.name].append([x, y, q[2] + 0.031 * s, 0.151 * s, 0.026 * s])
    if not floor:
        b.lathe(
            q,
            [(-height - 0.001, 0.021), (0, 0.020), (0.005, 0.017), (0, 0.012), (-0.003, 0.001)],
            ivory,
            LINEN,
            12,
            scale=s,
        )
        b.tube([q, q + A([-0.001, 0, 0.017]) * s], 0.002, "33211a", CABINET, 5)
        b.lathe(
            q,
            [
                (0.008, 0.001),
                (0.013, 0.006),
                (0.019, 0.0098),
                (0.024, 0.0096),
                (0.033, 0.0071),
                (0.043, 0.0041),
                (0.05, 0.0019),
                (0.057, 0.0001),
            ],
            "ffcd66",
            WICK,
            9,
            ry(-0.126),
            s,
        )
        return
    with craft(int(abs(y * 327 + x * 784 + z * 1199))):
        # The skin of the wax has a low irregular lip and a hollow reservoir.
        phase = rnd(0, tau)
        steps = 44
        v = np.arange(steps) * tau / steps
        profile = np.array(
            [
                [-height - 0.006, 0.0207],
                [-height * 0.259, 0.0201],
                [-0.012, 0.0203],
                [-0.004, 0.0207],
                [0.003, 0.0209],
                [0.005, 0.0202],
                [0.0059, 0.0187],
                [0.004, 0.0164],
                [-0.0005, 0.0147],
                [-0.0019, 0.0115],
                [-0.0027, 0.006],
                [-0.0029, 0.0001],
            ]
        )
        h, rad = profile.T
        lip = (
            np.sin(3.0 * v + phase) * 0.0019
            + 0.00161 * np.sin(5 * v - 2 * phase)
            + 0.00092 * np.sin(12 * v + 0.764)
        )
        seam = np.sin(v * 3 - phase) * 0.00046 + 0.000213 * np.sin(12 * v + 1.24)
        limit = smooth((h + 0.017) / 0.017) * smooth((rad - 0.006) / 0.011)
        f = rad[:, None] + limit[:, None] * seam
        z1 = h[:, None] + lip * limit[:, None]
        shape = np.stack([f * np.cos(v), f * np.sin(v), z1], -1)
        stream = np.broadcast_to(smooth((z1 + 0.064) / 0.069), z1.shape)
        wet = smooth((0.0171 - f) / 0.006)
        uv = np.stack([stream, wet], -1)
        b.grid(q + s * shape, ivory, BEESWAX, True, uv=uv)
        for j in range(10):
            a = phase + j * tau / 10 + rnd(-0.198, 0.271)
            side = A([cos(a), sin(a), 0])
            along = norm(np.cross(up, side))
            d = rnd(0.009, 0.051) * (1 + 0.46 * sin(j))
            w = rnd(0.00093, 0.00241)
            t = np.array([0, 0.058, 0.116, 0.281, 0.744, 0.871, 0.948, 1.0])[:, None]
            path = q + s * (
                side * (0.0181 + 0.00241 * smooth(t * 6.71))
                + up * (0.0047 - d * t)
                + along * 0.00117 * np.sin(t * rnd(3.12, 5.86))
            )
            breadth = w * s * A([1.66, 1.49, 1.26, 0.837, 0.539, 0.623, 0.795, 0.239])
            b.tube(path, breadth, "fbe5ae", BEESWAX, 8)
            b.parts[-3][2][:, 0] = smooth((b.parts[-3][0][:, 2] - q[2] + s * 0.054) / (0.061 * s))
        b.tube(
            [q - up * 0.003 * s, q + up * 0.005 * s, q + A([-0.0013, 0, 0.017]) * s],
            0.00132 * s,
            "2a1c17",
            CABINET,
            9,
        )
        b.orb(q + A([-0.0013, 0, 0.0128]) * s, 0.00157 * s, "dd5612", 61, 9, 6)
        profile = [
            (0.005, 0.0001),
            (0.0061, 0.0038),
            (0.008, 0.0062),
            (0.012, 0.0082),
            (0.017, 0.0091),
            (0.022, 0.0082),
            (0.028, 0.00661),
            (0.038, 0.00412),
            (0.047, 0.0024),
            (0.054, 0.00088),
            (0.058, 0.0001),
        ]
        b.lathe(q, profile, "ffcd66", TAPER, 19, ry(-0.061), s)
        b.parts[-1][2][:, 0] = (b.parts[-1][0][:, 2] - q[2]) / (0.058 * s)
        b.parts[-1][2][:, 1] = phase


def bottle(b, x, y, z, s=1.0, c="ac613a", shape=0):
    profile = [
        [
            (0.0, 0.047),
            (0.012, 0.052),
            (0.116, 0.055),
            (0.131, 0.047),
            (0.136, 0.032),
            (0.151, 0.034),
            (0.159, 0.033),
        ],
        [
            (0.0, 0.038),
            (0.012, 0.041),
            (0.092, 0.043),
            (0.113, 0.035),
            (0.138, 0.017),
            (0.181, 0.013),
            (0.185, 0.018),
            (0.196, 0.017),
        ],
        [
            (0.0, 0.039),
            (0.007, 0.042),
            (0.036, 0.054),
            (0.063, 0.053),
            (0.082, 0.045),
            (0.093, 0.042),
            (0.1, 0.049),
            (0.105, 0.047),
        ],
    ][shape]
    b.lathe([x, y, z], profile, c, VITREOUS, 13, scale=s)
    h, r0 = profile[-1]
    if shape != 2:
        b.lathe(
            [x, y, z],
            [(h - 0.003, r0 * 1.12), (h + 0.013, r0 * 1.12), (h + 0.014, 0.0)],
            pick([chestnut, gilt, "975134"]),
            CABINET,
            12,
            scale=s,
        )
        rb = profile[2][1] + 0.002
        b.lathe([x, y, z], [(0.041, rb), (0.085, rb)], lift(cream, 0.71, 0.95), LINEN, 15, scale=s)
        for zz in (0.043, 0.081):
            b.lathe(
                [x, y, z], [(zz, rb + 0.0004), (zz + 0.0027, rb + 0.0004)], "93472b", CABINET, 15, scale=s
            )
        b.orb(
            [x, y - (rb + 0.0004) * s, z + 0.063 * s], A([0.012, 0.003, 0.013]) * s, "942d1a", CABINET, 9, 5
        )
        b.orb(
            [x, y - (rb + 0.003) * s, z + 0.063 * s],
            A([0.004, 0.0009, 0.006]) * s,
            "ffc972",
            VITREOUS,
            7,
            5,
        )
    else:
        a = np.linspace(-2.0, 2.0, 11)
        b.tube(
            np.stack([0.048 + 0.025 * np.cos(a), a * 0, 0.057 + 0.024 * np.sin(a)], -1) * s + [x, y, z],
            0.005 * s,
            c,
            VITREOUS,
            6,
        )
        b.lathe([x, y, z], [(0.087, 0.041), (0.102, 0.0492)], gilt, VITREOUS, 13, scale=s)


def train(b):
    def wheel(x, y, z, r):
        b.lathe(
            [x, y, z],
            [(-0.011, 0.0), (-0.011, r), (0.008, r), (0.011, r * 0.925), (0.011, 0.0)],
            "512419",
            CABINET,
            22,
            rx(pi * 0.5),
        )
        b.lathe(
            [x, y - 0.012, z],
            [(0.0, r * 0.91), (0.002, r * 0.91), (0.002, r * 0.8), (0.0, r * 0.78)],
            gilt,
            VITREOUS,
            22,
            rx(pi * 0.5),
        )
        for a in range(8):
            angle = pi * 0.25 * a
            u = np.array([cos(angle), 0, sin(angle)])
            o = np.array([x, y - 0.014, z])
            b.tube([o + 0.11 * r * u, o + 0.817 * r * u], 0.078 * r, "b86230", CABINET, 7, cap=False)
        b.lathe(
            [x, y - 0.014, z],
            [(0.0, r * 0.39), (0.004, r * 0.34), (0.004, 0.0)],
            gilt,
            VITREOUS,
            16,
            rx(pi * 0.5),
        )
        b.orb([x, y - 0.018, z], 0.007, "412315", VITREOUS, 9, 6)

    o = np.array([0.026, 0.108, -0.426])
    b.box(o, [0.408, 0.124, 0.038], honey, CABINET)
    b.lathe(
        o + [0.019, 0, 0.09],
        [(-0.088, 0.0), (-0.088, 0.068), (0.123, 0.068), (0.128, 0.061), (0.128, 0.0)],
        "26564e",
        VITREOUS,
        17,
        ry(pi / 2),
    )
    for j in [-0.042, 0.019, 0.079, 0.139]:
        b.lathe(o + [j, 0, 0.09], [(0, 0.071), (0.01, 0.071)], gilt, VITREOUS, 17, ry(pi / 2))
    b.lathe(
        o + [0.095, 0, 0.154],
        [(0, 0.017), (0.046, 0.025), (0.054, 0.034), (0.069, 0.034), (0.07, 0.0)],
        "412924",
        CABINET,
        12,
    )
    b.box(o + [-0.124, 0, 0.074], [0.135, 0.121, 0.121], "962d23", CABINET)
    for x in [-0.18, -0.071]:
        for y in [-0.051, 0.051]:
            b.box(o + [x, y, 0.176], [0.016, 0.016, 0.095], "a24b2e", CABINET)
    b.box(o + [-0.124, 0, 0.227], [0.169, 0.167, 0.022], blue, CABINET)
    b.box(o + [-0.124, 0, 0.214], [0.157, 0.151, 0.009], gilt, VITREOUS)
    for x, rad in [(-0.109, 0.061), (0.026, 0.048), (0.124, 0.048)]:
        wheel(o[0] + x, 0.049, -0.494 + rad, rad)
    b.box(o + [-0.342, 0, 0], [0.197, 0.126, 0.041], "316059", CABINET)
    with craft(314):
        for j in [0.0, 0.04]:
            b.lathe(o + [0.095, 0, 0.154 + j], [(0.0, 0.023), (0.005, 0.024)], gilt, VITREOUS, 16)
        b.lathe(
            o + [-0.018, 0, 0.153],
            [(0.0, 0.029), (0.009, 0.026), (0.024, 0.024), (0.031, 0.011), (0.034, 0.0)],
            gilt,
            VITREOUS,
            16,
        )
        for t in [-0.166, -0.082]:
            b.orb(o + [t, -0.062, 0.083], 0.0042, gilt, VITREOUS, 8, 4)
        b.lathe(
            o + [-0.126, -0.063, 0.078],
            [(0.0, 0.042), (0.003, 0.041), (0.006, 0.036), (0.006, 0.0)],
            gilt,
            VITREOUS,
            16,
            rx(pi * 0.5),
        )
        b.lathe(
            o + [-0.126, -0.07, 0.078],
            [(0.0, 0.034), (0.003, 0.033), (0.003, 0.0)],
            "245140",
            CABINET,
            17,
            rx(pi * 0.5),
        )
        spire(b, o + [-0.126, -0.074, 0.078], 0.029, gilt, 5, 0.46, 0.115, VITREOUS)
        for x in (-0.026, 0.071, 0.169):
            b.orb([x, 0.026, -0.426], 0.006, gilt, VITREOUS, 9, 5)
        link = np.array([[-0.083, 0.022, -0.438], [0.052, 0.022, -0.454], [0.15, 0.022, -0.454]])
        b.tube(link, 0.0064, "b05630", VITREOUS, 8)
        for P in link:
            b.orb(P, 0.009, gilt, VITREOUS, 9, 5)
        for dz in (0.042, 0.126):
            b.box(o + [-0.127, -0.063, dz], [0.141, 0.007, 0.006], gilt, VITREOUS)
        b.box(o + [0.221, 0, 0.02], [0.037, 0.134, 0.023], "7c2517", CABINET)
        b.lathe(
            o + [0.184, 0, 0.093],
            [(0.0, 0.031), (0.009, 0.029), (0.01, 0.0)],
            gilt,
            VITREOUS,
            16,
            ry(pi * 0.5),
        )
        b.orb(o + [0.198, 0, 0.093], [0.012, 0.019, 0.019], "ffe69c", WICK, 10, 7)
    box_set(b, o[0] - 0.342, o[1], o[2] + 0.021, 0.79)
    for x in [-0.40, -0.287]:
        wheel(o[0] + x, 0.049, -0.453, 0.041)
    for x in [-0.342, 0.022]:
        b.box([x, 0.11, -0.493], [0.608 if x > 0 else 0.222, 0.112, 0.012], chestnut, CABINET)
    with craft(155):
        for y in (0.054, 0.159):
            b.box([-0.053, y, -0.492], [0.819, 0.008, 0.011], gilt, VITREOUS)


def sapling(b, x, y, z, s):
    if b.name.startswith("Hall / ") and s > 1.5:
        import fabrics

        return fabrics.trimming(b, x, y, z, s)
    o = A([x, y, z])
    b.lathe(
        o,
        [(0.0, 0.083), (0.021, 0.111), (0.136, 0.124), (0.158, 0.133), (0.166, 0.0)],
        "962722",
        CABINET,
        14,
        scale=s,
    )
    b.tube([o + up * 0.159 * s, o + up * 0.732 * s], 0.026 * s, oak, CABINET, 7)
    for j in range(7):
        a = np.arange(19) * tau / 19
        t = j / 7.0
        rr = (1.0 - t) * 0.17 + 0.035
        w = rr * (1.0 + 0.059 * np.sin(7 * a + j))
        for k in range(2):
            r1 = w * (0.95 - 0.067 * k)
            h = 0.236 + 0.081 * j + 0.025 * k
            v = np.stack(
                [
                    r1 * np.cos(a),
                    r1 * np.sin(a),
                    h + 0.024 * np.sin(a * 7 + j * 0.084 + 4.0 * k) + 0.015 * np.sin(a * 4.8 + k),
                ],
                -1,
            )
            p0 = v * 0.18 + [0, 0, h * 0.82 + 0.129]
            p1 = v * 0.79 + [0, 0, h * 0.21 + 0.047]
            b.grid(o + np.stack([v, p1, p0]) * s, lift("315434", 0.73, 1.12), CABINET, True)
        for a1 in np.linspace(0.0, tau, 8, endpoint=False) + j * 0.861:
            pos = o + s * np.array(
                [rr * np.cos(a1), rr * np.sin(a1), 0.259 + 0.081 * j + 0.043 * np.sin(a1 + j)]
            )
            lamp = r.random() < 0.54
            b.orb(
                pos,
                (0.01 if lamp else 0.019) * s,
                "ffbb58" if lamp else pick([gilt, "b62e1e"]),
                WICK if lamp else VITREOUS,
                7,
                4,
            )
    spire(b, o + up * 0.89 * s, 0.088 * s, "ffce72", 5, 0.44, 0.16, WICK)


def cloth(b, sign, color, sweep=1.0):
    """Pleats meet at the tie and open again over a turned sill."""
    v = np.linspace(0.0, 1.0, 27)[:, None]
    u = np.linspace(0.0, 1.0, 51)[None, :]
    gather = np.exp(-(((v - 0.39) / 0.157) ** 2))
    height = 0.979 * v - 0.49 - (1.0 - v) ** 6 * (0.009 + 0.004 * np.sin(21 * u))
    hem = 0.15 + 0.19 * v**2 + 0.039 * np.cos(v * 5.4)
    w = hem * sweep * (1.0 - 0.49 * gather)
    x = sign * (0.517 - u * w)
    pleat = np.sin(30.4 * u + 0.52 * np.cos(5.8 * v + u * 5) + 0.46 * np.cos(2.2 * v + 3.0 * u)) * 0.5 + 0.5
    dep = (
        0.136
        + (0.046 * pleat + 0.007 * np.cos(22 * u + 4 * v)) * (1.0 - 0.64 * gather)
        + 0.051 * v
        - 0.033 * v**2
    )
    pos = np.stack([x, dep, height], axis=2)
    dye = 0.632 + 0.412 * pleat + 0.053 * np.sin(v * 5)
    weave = (1.0 - 0.52 * smooth((u - 0.936) / 0.026)) * (0.84 + 0.16 * smooth(v / 0.02))
    b.grid(
        pos,
        C(color) * (dye * weave)[..., None],
        LINEN,
        False,
        sign < 0,
        uv=np.stack([u + 0 * v, height], -1),
    )
    b.tube(pos[:, -1], 0.004, honey, VITREOUS, 5, cap=False)
    anchor = pos[10, -1]
    b.tube([anchor + [0.02 * sign, -0.023, 0.013], [0.523 * sign, 0.105, -0.054]], 0.008, gilt, VITREOUS, 7)
    b.lathe(
        anchor + [0.026 * sign, -0.023, 0.014],
        [(-0.112, 0.018), (-0.058, 0.01), (-0.044, 0.009), (-0.036, 0.013), (-0.024, 0.007), (0.0, 0.004)],
        gilt,
        VITREOUS,
        8,
    )


def pendant(b, x, y, z, sz=1.0):
    world["showrooms"][b.name].insert(0, [x, y, z - 0.041 * sz, 1.0, 0.079 * sz])
    b.tube([[x, y, z + 0.055], [x, y, 0.525]], 0.004, chestnut, CABINET, 6)
    b.lathe(
        [x, y, z],
        [
            (-0.013, 0.127),
            (0.012, 0.093),
            (0.024, 0.058),
            (0.03, 0.036),
            (0.031, 0.031),
            (0.064, 0.021),
            (0.069, 0.0),
        ],
        pick([chestnut, "8d5130", "385449"]),
        VITREOUS,
        19,
        scale=sz,
    )
    b.lathe([x, y, z], [(-0.017, 0.127), (-0.014, 0.129), (-0.009, 0.122)], gilt, VITREOUS, 19, scale=sz)
    b.orb([x, y, z - 0.041 * sz], [0.036 * sz, 0.036 * sz, 0.053 * sz], "ffe39e", WICK, 14, 9)


def stock(b, style):
    world.setdefault("showrooms", {})[b.name] = []
    narrow = style.startswith("Dormer")
    color = pick(["a66738", "834935", "9b5b39", "795133"])
    if style == "Oven":
        color = "b57a44"
    for k in range(13):
        b.box([-0.48 + k * 0.08, 0.974, 0], [0.079, 0.062, 1.08], lift(color, 0.79, 1.1), CABINET)
    for s in (-1, 1):
        b.box([s * 0.539, 0.499, 0], [0.064, 1.062, 1.113], chestnut, CABINET)
        b.box([0, 0.508, s * 0.539], [1.086, 1.061, 0.078], chestnut, CABINET)
        b.box([s * 0.495, 0.894, 0], [0.041, 0.133, 1.03], honey, CABINET)
    if style != "Mail":
        for z in [-0.363, -0.105, 0.161]:
            b.box([0, 0.846, z], [1.004, 0.243, 0.036], lift(oak, 1.0, 1.3), CABINET)
            b.box([0, 0.718, z - 0.012], [0.995, 0.019, 0.019], gilt, VITREOUS)
            book = style not in ("Oven", "Inn", "Pantry") and (r.random() > 0.43 or style == "Library")
            if book:
                bookcase(b, -0.476, 0.838, z + 0.018, 0.665, 10)
                bottle(b, 0.261, 0.854, z + 0.018, 1.1, pick(["e6ce9d", green, honey]), 1)
                bottle(b, 0.386, 0.817, z + 0.018, 0.967, pick([cream, green]), 0)
            else:
                for k in range(7):
                    bottle(
                        b,
                        (k - 3) * 0.131,
                        rnd(0.797, 0.872),
                        z + 0.018,
                        rnd(0.747, 1.165),
                        pick([cream, green, "a73a24", "b89461", "5f3921"]),
                        pick([0, 0, 1, 2]),
                    )
        if style in ("Toys", "Gifts", "Tree"):
            b.box([0, 0.566, -0.247], [1.052, 0.178, 0.044], oak, CABINET)
            box_set(b, -0.325, 0.568, -0.223, 0.762)
            box_set(b, 0.309, 0.574, -0.223, 0.896)
    if style == "Mail":
        for i in range(6):
            b.box([-0.425 + 0.17 * i, 0.787, -0.006], [0.019, 0.299, 0.878], oak, CABINET)
        for k in range(5):
            z = -0.43 + 0.164 * k
            b.box([0, 0.787, z], [0.935, 0.321, 0.023], oak, CABINET)
            for i in range(5):
                if r.random() < 0.17:
                    continue
                px = (i - 2) * 0.17
                for a in range(r.randint(1, 6)):
                    b.box(
                        [px, rnd(0.691, 0.729), z + 0.018 + a * 0.013],
                        [0.128, 0.134, 0.012],
                        lift("f3d9b3", 0.66, 1.07),
                        LINEN,
                        rz(rnd(-0.19, 0.19)),
                    )
                b.box([px, 0.624, z], [0.063, 0.008, 0.017], gilt, VITREOUS)
        for k in range(8):
            b.box(
                [-0.204, 0.135, -0.491 + k * 0.019],
                [0.298, 0.146, 0.018],
                lift(cream, 0.7, 1.05),
                LINEN,
                rz(rnd(-0.071, 0.124)),
            )
        b.box([-0.244, 0.135, -0.423], [0.037, 0.186, 0.155], "a52c1a", CABINET)
        candle(b, 0.183, 0.131, -0.5, 1.15, 0.22)
    if style == "Toys":
        train(b)
        candle(b, 0.34, 0.141, -0.5, 0.931, 0.273)
    if style in ("Gifts", "Tree"):
        sapling(b, -0.084 if style == "Gifts" else 0.161, 0.264, -0.5, 0.761 if style == "Gifts" else 0.886)
        box_set(b, 0.236 if style == "Gifts" else -0.194, 0.162, -0.5, 0.972)
        candle(b, -0.34, 0.116, -0.5, 0.704, 0.195)
    if style in ("Library", "Inn", "Pantry", "Oven"):
        for i in range(3):
            z = -0.5 if i != 1 else -0.234
            x = -0.25 + 0.25 * i
            if i == 1:
                b.box([0, 0.238, -0.258], [0.84, 0.26, 0.048], oak, CABINET)
                continue
            if style == "Library":
                bookcase(b, x - 0.118, 0.172, z, 0.239, 5)
            else:
                bottle(b, x, 0.179, z, 1.39, pick(["a9bec1", cream, "88633f"]), pick([0, 1, 2]))
        if style == "Oven":
            for i in range(4):
                p = A([-0.277 + i * 0.185, 0.156, -0.177])
                b.orb(p, [0.089, 0.061, 0.061], "c07832", CABINET, 12, 8)
                for u in [-0.036, 0, 0.036]:
                    b.orb(p + [u, -0.024, 0.047], [0.008, 0.029, 0.012], ivory, LINEN, 9, 4, rz(-0.336))
            for i in range(3):
                b.orb(
                    [-0.032 + 0.047 * i, 0.097, -0.418],
                    [0.026, 0.03, 0.113],
                    honey,
                    CABINET,
                    10,
                    7,
                    ry(-0.38 + 0.361 * i),
                )
        else:
            candle(b, -0.172, 0.169, -0.233, 0.89, 0.158)
            candle(b, -0.046, 0.182, -0.233, 0.666, 0.104)
            bottle(b, 0.139, 0.191, -0.233, 1.12, ivory, 2)
    if narrow or style == "Night":
        for j in range(3):
            candle(
                b,
                (j - 1) * 0.142,
                0.127 + rnd(-0.035, 0.037),
                -0.5,
                1.11 if j == 1 else 0.91,
                rnd(0.131, 0.268),
            )
    if style == "Night":
        for j in range(12):
            b.box(
                [0.0, 0.061, -0.49 + j * 0.067],
                [1.07, 0.018, 0.062],
                lift("a17b5a", 0.7, 1.0),
                CABINET,
                rx(0.493),
            )
    hues = {
        "Dormer A": "e7cc99",
        "Dormer B": "d0904e",
        "Tree": "943b26",
        "Mail": "b88a55",
        "Library": "b25631",
        "Inn": "d0ac72",
        "Night": "513529",
        "Gifts": "dabc89",
        "Toys": "b14e2e",
        "Oven": "f6cc92",
        "Pantry": "d57c49",
    }
    for sign in (-1, 1):
        cloth(
            b,
            sign,
            hues[style],
            (0.697 if style in ("Toys", "Gifts", "Oven", "Mail") else 1.07) * rnd(0.908, 1.16),
        )
    x = rnd(-0.124, 0.142)
    pendant(b, x, 0.434, 0.311 if not narrow else 0.22, 0.97 if not narrow else 1.259)
    if style in ("Toys", "Gifts", "Mail", "Oven"):
        for j, (xx, zz, diam) in enumerate(
            [(-0.219, 0.274, 0.071), (0.269, 0.204, 0.062), (-0.319, 0.166, 0.052)]
        ):
            b.tube([[xx, 0.081, 0.52], [xx, 0.081, zz]], 0.0024, gilt, VITREOUS, 4)
            if j == 1:
                b.orb([xx, 0.081, zz], diam * 0.74, "a12e21", VITREOUS, 12, 8)
                b.lathe([xx, 0.081, zz], [(diam * 0.66, 0.011), (diam * 0.81, 0.011)], gilt, VITREOUS, 10)
            else:
                spire(b, [xx, 0.081, zz], diam, gilt, 6, 0.47, 0.21, VITREOUS)


def set_case(site, origin, yaw, w, h, panes, lit, style=None, deep=False):
    key = int(abs(site.p[0] * 1371 + site.p[1] * 453 + origin[0] * 361 + origin[1] * 731 + origin[2] * 397))
    if style is None:
        style = (
            "Night" if lit < 0.32 else ["Dormer A", "Dormer B", "Library", "Pantry", "Tree", "Inn"][key % 6]
        )
    name = "Recess • " + style
    if name not in pieces:
        display = Piece(name, "Shop windows")
        with craft(sum(i * ord(c) for i, c in enumerate(style))):
            stock(display, style)
            display.consolidate()
    site.put(name, origin, yaw, [w, ((1.523 if abs(site.p[0]) > 11 else 1.097) if deep else 0.153), h])
    g = "Crown glass"
    glass = pieces.get(g) or Piece(g, "Shop windows", True, False, False)
    orientation = site.r @ rz(yaw)
    center = site.loc(origin)
    world.setdefault("windows", []).append([*center, float(site.a + yaw), w, h, panes, lit, style, deep])
    corners = np.array([[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5]]) * [w, 0.0, h]
    glass.add(
        corners @ orientation.T + center + orientation @ np.array([0.0, -0.015, 0]),
        qface,
        [lit, panes * 0.25, 0.23 + (key % 63) * 0.011],
        GLASS,
        orientation @ front,
        uvrect,
    )
