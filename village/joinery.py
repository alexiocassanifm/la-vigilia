"""Carpentry in local building coordinates. Dimensions are in metres."""

from mill import *
from contextlib import contextmanager
from itertools import combinations

GLASS, CABINET, LINEN, WICK, VITREOUS, SASH, GNEISS, FROZEN, SATIN, BURNISHED, ENDGRAIN = range(49, 60)
NAMES = [
    "Crown glass",
    "Cabinetry",
    "Curtain",
    "Window candle",
    "Stoneware",
    "Worn timber",
    "Fieldstone",
    "Clear ice",
    "Silk",
    "Lantern lens",
    "Crosscut",
]


@contextmanager
def craft(seed):
    a = r.getstate()
    b = rng.bit_generator.state
    r.seed(71933 + int(seed))
    rng.bit_generator.state = np.random.default_rng((907 + int(seed)) % 4294967296).bit_generator.state
    try:
        yield
    finally:
        r.setstate(a)
        rng.bit_generator.state = b


def bevel_layout():
    """Each corner has three tangent points. The wide faces stay planar."""
    f = list(bf)
    for i, j in combinations(range(6), 2):
        u, v = cubemap[i], cubemap[j]
        both = sorted(set(u).intersection(v))
        if len(both) != 2:
            continue
        t = [np.where(a == k)[0][0] + offset for a, offset in ((u, 4 * i), (v, 4 * j)) for k in both]
        f.extend([[t[0], t[1], t[2]], [t[2], t[1], t[3]]])
    f.extend([np.where(cubemap.ravel() == i)[0].tolist() for i in range(8)])
    f = np.array(f, dtype="i")
    p = bp - (2 * bp - bn) * 0.142
    a, b, c = p[f].transpose(1, 0, 2)
    rev = (np.cross(b - a, c - a) * a).sum(-1) < 0
    f[rev] = f[rev, ::-1]
    return f


bevel_faces = bevel_layout()


def eased(b, p, d, c, k=1, R=None, rad=0.012, grain=None):
    d = A(d)
    cut = min(rad, np.min(d) * 0.306)
    v = bp * d - cut * (bp * 2 - bn)
    i = d.argmax() if grain is None else grain
    uv = np.c_[
        v[:, i] * 0.443 + rnd(-0.3, 0.7), v[:, (i + 1) % 3] * 0.71 + v[:, (i + 2) % 3] * 0.53 + rnd(0, 1.0)
    ]
    if R is None:
        b.add(v + p, bevel_faces, c, k, bn, uv)
    else:
        b.add(v @ R.T + p, bevel_faces, c, k, bn @ R.T, uv)


def molding(b, a, c, w, h, col, k=SASH, rad=0.011):
    d = A(c) - A(a)
    direction = norm(d)
    other = norm(np.cross(up if abs(direction[2]) < 0.976 else [0, 1.0, 0], direction))
    eased(
        b,
        (A(c) + A(a)) * 0.5,
        [np.linalg.norm(d), w, h],
        col,
        k,
        np.stack([direction, other, np.cross(direction, other)], axis=1),
        rad=rad,
    )


def mill_wall(b, start, openings, seed):
    """Split the siding and sheathing around the actual lights of the shopfront."""
    keep = b.parts[:start]
    parts = b.parts[start:]
    b.parts = keep
    b.count = sum(len(m[0]) for m in keep)
    with craft(seed):
        for v, n, uv, col, faces in parts:
            x, y, z = v.min(0)
            x1, y1, z1 = v.max(0)
            spans = [(x, x1, z, z1)]
            for ox, oz, w, h in openings:
                left, right = ox - w * 0.5 - 0.017, ox + w * 0.5 + 0.017
                low, high = oz - h * 0.5 - 0.016, oz + h * 0.5 + 0.016
                split = []
                for l, r, bot, top in spans:
                    if l >= right or r <= left or bot >= high or top <= low:
                        split.append((l, r, bot, top))
                        continue
                    u, t = max(l, left), min(r, right)
                    if u - l > 0.003:
                        split.append((l, u, bot, top))
                    if r - t > 0.003:
                        split.append((t, r, bot, top))
                    if low - bot > 0.003:
                        split.append((u, t, bot, low))
                    if top - high > 0.003:
                        split.append((u, t, high, top))
                spans = split
            grainOffset = rnd(-0.4, 0.46)
            for l, r, bot, top in spans:
                if top <= bot or r <= l:
                    continue
                d = A([r - l, y1 - y, top - bot])
                center = A([0.5 * (l + r), 0.5 * (y + y1), 0.5 * (bot + top)])
                visible = y < 0.0
                if visible:
                    center[1] += rnd(-0.0038, 0.0038)
                    eased(b, center, d, col[0, :3], SASH, rad=0.006 if r - l < 0.1 else 0.008, grain=2)
                    u = b.parts[-1][2]
                    u[:, 0] = b.parts[-1][0][:, 2] * 0.443 + grainOffset
                    u[:, 1] = b.parts[-1][0][:, 0] * 0.787 + grainOffset
                    from alpine import pegs

                    if b.name in ("Workshop", "Bakery", "Post", "Inn", "Stables", "Harbour"):
                        pegs(b, l, r, center[1] - 0.5 * d[1], bot, top, col[0, :3])
                else:
                    b.box(center, d, col[0, :3], 1, grain=2)


def finish_materials():
    assert len(MAT) == 49
    MAT.extend(NAMES)


GLOBE, HAUNCH, CUT_STEEL = range(60, 63)
NAMES.extend(["Lamp chimney", "Threshold light", "Blued steel"])


def drift(b, p, w, d, h, sections=15, layers=10, phase=0.0):
    """Bank with a low wind lip and no planar silhouette."""
    u = np.sin(np.linspace(-pi / 2, pi / 2, sections))[None, :]
    a = np.arange(layers)[:, None] * tau / layers
    dy = np.cos(a)
    dz = np.sin(a)
    t = np.sqrt(np.maximum(0.001, 1.0 - u**4))
    x = w * 0.5 * (u + 0.036 * t * np.sin(3.1 * a + u * 5 + phase))
    y = (
        d
        * 0.5
        * (
            dy * t * (1.0 + 0.077 * np.cos(8.7 * u + phase) + 0.083 * np.sin(17.1 * u + phase))
            + 0.043 * t * np.cos(6.7 * u + phase)
        )
    )
    z = (
        h
        * 0.5
        * (
            dz * t * (0.998 + 0.117 * np.sin(7.7 * u + phase) + 0.062 * np.sin(18.9 * u + phase + a))
            + 0.092 * t * np.sin(4.86 * u + phase)
        )
        - 0.056 * h * u * u
    )
    pts = np.stack([x, y, z], -1).transpose(1, 0, 2) + p
    tint = np.clip(0.905 + 0.122 * dz + 0.034 * np.cos(a * 2 + phase + u * 3.1), 0.756, 1.0)
    b.grid(pts, C(snow) * tint.T[..., None], 2, True)


def ring(b, p, radius, wire, col=brass, k=6, seg=22, R=eye):
    ang = np.linspace(0, tau, seg + 1)
    curve = A(p) + np.stack([radius * np.cos(ang), 0 * ang, radius * np.sin(ang)], axis=1) @ R.T
    b.tube(curve, wire, col, k, 7, axis=R @ eye[1], cap=False)


def bolt(b, p, radius=0.016, col="594635", k=6):
    b.lathe(
        p,
        [(0.0, radius), (0.38 * radius, radius), (0.62 * radius, radius * 0.61), (0.69 * radius, 0.0)],
        col,
        k,
        8,
        rx(pi * 0.5),
    )


def hurricane():
    b = Piece("fixture", "Street furniture")
    glass = Piece("Lantern panes", "Street furniture", False, False, False)
    black = "27282b"
    copper = "a66c36"
    trim = "bd8a4c"

    def turned(profile, c, k=7, s=24):
        b.lathe([0, 0, 0], profile, c, k, s)

    turned(
        [
            (-0.314, 0.001),
            (-0.308, 0.034),
            (-0.291, 0.049),
            (-0.269, 0.032),
            (-0.252, 0.029),
            (-0.237, 0.072),
            (-0.216, 0.099),
            (-0.209, 0.151),
            (-0.179, 0.136),
            (-0.179, 0.0),
        ],
        black,
    )
    turned([(-0.286, 0.039), (-0.279, 0.043), (-0.269, 0.039), (-0.246, 0.039), (-0.237, 0.071)], copper, 6)
    turned(
        [
            (-0.174, 0.001),
            (-0.174, 0.083),
            (-0.163, 0.086),
            (-0.157, 0.056),
            (-0.146, 0.053),
            (-0.134, 0.064),
            (-0.119, 0.061),
            (-0.107, 0.046),
            (-0.104, 0.036),
        ],
        trim,
        6,
    )
    turned(
        [
            (-0.125, 0.023),
            (-0.117, 0.058),
            (-0.084, 0.07),
            (-0.046, 0.072),
            (-0.022, 0.066),
            (0.013, 0.052),
            (0.089, 0.043),
            (0.127, 0.047),
            (0.148, 0.042),
            (0.152, 0.028),
            (0.156, 0.0),
        ],
        "ffd78c",
        GLOBE,
        24,
    )
    turned(
        [(0.132, 0.037), (0.14, 0.049), (0.147, 0.061), (0.156, 0.061), (0.164, 0.07), (0.177, 0.083)],
        copper,
        6,
    )
    # A folded copper hood with a chimney, air holes and a turned top.
    for z, side, th, c, k in [
        (-0.189, 0.278, 0.029, black, 7),
        (-0.167, 0.256, 0.013, copper, 6),
        (0.166, 0.344, 0.024, black, 7),
        (0.18, 0.37, 0.017, trim, 6),
        (0.196, 0.367, 0.022, black, 7),
    ]:
        eased(b, [0, 0, z], [side, side, th], c, k, rad=0.005)
    for i in range(4):
        R = rz(i * pi / 2.0)

        def q(x, y, z):
            return R @ A([x, y, z])

        a = q(-0.113, -0.113, -0.166)
        c = q(-0.151, -0.151, 0.159)
        b.tube([a, c], 0.012, black, 7, 8)
        b.tube([a + q(-0.004, -0.009, 0.0), c + q(-0.004, -0.009, 0.0)], 0.0042, copper, 6, 6)
        glass.quad(a, q(0.113, -0.113, -0.166), q(0.151, -0.151, 0.159), c, "df9d41", BURNISHED)
        for t in (0.0, 0.913):
            p = a + (c - a) * t
            b.tube([p, p + (c - a) * 0.084], 0.0151, trim, 6, 9)
        for s in (-1, 1):
            b.tube([q(s * 0.121, -0.124, -0.089), q(s * 0.046, -0.115, -0.153)], 0.005, "714822", 6, 6)
            b.tube([q(s * 0.147, -0.151, 0.071), q(s * 0.057, -0.154, 0.159)], 0.006, black, 7, 6)
        b.quad(
            q(-0.186, -0.186, 0.202),
            q(0.186, -0.186, 0.202),
            q(0.065, -0.065, 0.284),
            q(-0.065, -0.065, 0.284),
            "434443",
            7,
        )
        b.tube([q(0.184, -0.184, 0.205), q(0.064, -0.064, 0.286)], 0.0061, trim, 6, 6)
        b.orb(q(0, -0.183, 0.192), 0.009, trim, 6, 7, 5)
    turned(
        [
            (0.269, 0.09),
            (0.281, 0.105),
            (0.294, 0.099),
            (0.302, 0.074),
            (0.338, 0.071),
            (0.349, 0.081),
            (0.362, 0.076),
            (0.371, 0.047),
            (0.389, 0.03),
            (0.4, 0.014),
        ],
        black,
    )
    turned([(0.286, 0.102), (0.29, 0.103), (0.298, 0.096), (0.299, 0.089)], trim, 6)
    turned([(0.338, 0.073), (0.344, 0.084), (0.354, 0.082), (0.355, 0.074)], trim, 6)
    b.orb([0, 0, 0.395], 0.029, trim, 6, 13, 9)
    for i in range(12):
        angle = i * tau / 12
        b.orb(
            [cos(angle) * 0.072, sin(angle) * 0.072, 0.318],
            [0.009, 0.012, 0.014],
            "e99440",
            GLOBE,
            7,
            4,
            rz(angle),
        )
    b.consolidate()
    glass.consolidate()


def satin(b, p, w, c):
    """A velvet bow with folded lobes, hems, a centre knot and cut tails."""
    p = A(p)
    for s in (-1, 1):
        a = np.linspace(0, tau, 25, endpoint=False)[None, :]
        v = np.linspace(-1.0, 1.0, 9)[:, None]
        length = 0.483 - 0.451 * np.cos(a)
        fold = 0.12 + 0.21 * length
        x = s * (length * (1.0 - 0.092 * v**2) + 0.052 * v * np.sin(a))
        y = (
            0.18 * np.sin(a)
            - 0.082 * np.sin(6.5 * v + 0.63 * np.sin(a)) * (1.0 - length) ** 1.5
            + 0.026 * v * v
            - 0.037
        )
        z = (
            0.166 * length
            + 0.086 * length * length
            + fold * v
            + 0.069 * np.sin(a) * v
            + 0.043 * np.cos(a * 2.0) * length
        )
        pts = np.stack([x, y, z], axis=-1) * w + p
        col = C(c) * (0.726 + 0.232 * length + 0.145 * np.cos(v * 3.2 - 0.305))[..., None]
        b.grid(pts, col, SATIN, True, s > 0)
        for edge in [0, -1]:
            b.tube(
                np.concatenate([pts[edge], pts[edge, :1]]),
                w * 0.0092,
                tint("e7b97e", 0.824),
                6,
                4,
                cap=False,
            )
        t = np.linspace(0, 1.0, 15)[:, None]
        k = np.linspace(-1, 1, 7)[None, :]
        xx = s * (0.098 + 0.482 * t**1.41 + 0.183 * k * (0.53 + 0.47 * t) + 0.06 * np.sin(t * 5.7))
        yy = -0.051 + 0.095 * np.sin(6.123 * t) + 0.039 * np.sin(3.04 * k + 4.3 * t)
        zz = -(0.981 + 0.086 * s) * t - 0.064 * k * t + 0.193 * t**7 * (1.0 - abs(k))
        tail = np.stack([xx, yy, zz], axis=-1) * w + p
        b.grid(tail, tint(c, 0.86), SATIN)
        for i in [0, -1]:
            b.tube(tail[:, i], w * 0.009, tint("dca663", 0.896), 6, 4, cap=False)
    b.orb(
        p + [0.0, -w * 0.124, 0],
        w * np.array([0.205, 0.161, 0.236]),
        tint(c, 0.94),
        SATIN,
        13,
        9,
        ry(-0.12),
    )
    for j in (-1, 1):
        b.tube(
            [
                p + w * np.array([0.099 * j, -0.19, -0.168]),
                p + w * np.array([0.107 * j, -0.264, 0.0]),
                p + w * np.array([0.082 * j, -0.193, 0.173]),
            ],
            0.011 * w,
            gold,
            6,
            5,
            cap=False,
        )


PAPER = 63
NAMES.extend(["Printed wrapping", "Charred beech", "Cinders", "Firebrick"])
CRUST, ICING, PILLOW, HERRINGBONE, CREAM, COCOA, STONEWARE, CHENILLE = range(67, 75)
NAMES.extend(
    [
        "Baked crust",
        "Icing",
        "Plaid",
        "Herringbone",
        "Milk froth",
        "Hot chocolate",
        "Salt glaze",
        "Chenille",
    ]
)


def wrap(b, p, d, col, rotation=None):
    """Align the same print scale to all six faces, irrespective of parcel size."""
    eased(b, p, d, col, PAPER, rotation, rad=0.007)
    tex = b.parts[-1][2]
    dim = A(d)
    for i, axis in enumerate([(0, 2), (1, 2), (0, 2), (1, 2), (0, 1), (0, 1)]):
        tex[4 * i : 4 * i + 4] = uvrect * dim[list(axis)]


def curl(b, o, width, a, c):
    t = np.linspace(0, tau, 22)[:, None]
    u = np.array([[-0.5, 0, 0.5]])
    x = (1.0 - np.cos(t)) * 0.179
    y = 0.083 * u + 0.012 * np.sin(2 * t)
    z = 0.091 * (1.0 - np.cos(t)) + 0.142 * np.sin(t * 0.5) ** 4 + 0.069 * np.sin(t) + 0.031 * u * np.sin(t)
    shape = np.stack([x + 0.019 * u * np.cos(t), y, z], -1)
    curve = A(o) + (shape @ rz(a).T) * width
    b.grid(curve, c, SATIN)
    for i in [0, -1]:
        b.tube(curve[:, i], width * 0.0036, tint(c, 0.73), SATIN, 4, cap=False)


def gift_tag(b, o, w, d, h):
    p = A([w * 0.143, -0.512 * d, h * 0.764])
    eased(b, p, [0.073, 0.0032, 0.101], "e7c68e", 0, ry(0.297), rad=0.001)
    b.orb(p + [0.011, -0.003, 0.027], 0.0066, oak, 0, 7, 5)
    b.tube(
        [
            A(o),
            [w * 0.124, -d * 0.36, h * 1.073],
            [w * 0.156, -d * 0.502, h * 0.979],
            p + [0.011, -0.003, 0.027],
        ],
        0.0021,
        gold,
        6,
        5,
    )
    b.orb(p + [-0.002, -0.004, -0.012], [0.014, 0.003, 0.014], "a53124", 29, 10, 6)


BEESWAX, TAPER = 75, 76
NAMES.extend(["Beeswax", "Taper"])
PELT = 77
NAMES.extend(
    ["Guard hair", "Slip glaze", "Talus", "Contour feathers", "Remiges", "Winter mittens", "Reading glass"]
)
