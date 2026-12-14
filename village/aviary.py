"""Two winter songbirds, the seed tray and a knitted mitten. Metres, Z up."""

from mill import *
from joinery import craft, eased
from valley import river

DOWN = 80
FLIGHT = 81
KNIT = 82
anchor = A([2.103, river + 1.75, 1.687])


def seed(b, center, size, yaw):
    R = rz(yaw) @ ry(rnd(-0.19, 0.16))
    b.orb(
        center,
        [0.0052 * size, 0.00225 * size, 0.0018 * size],
        pick(["855033", "d5ad72", "98552f", "4c2b21", "372726"]),
        0,
        9,
        5,
        R,
    )
    b.orb(
        A(center) + up * 0.00147 * size,
        [0.004 * size, 0.00048 * size, 0.00037 * size],
        "e4c594",
        0,
        6,
        4,
        R,
    )


def feeder():
    b = Piece("Seed dish", "Star bridge", True)
    p = anchor
    b.lathe(
        p,
        [
            (-0.252, 0.032),
            (-0.173, 0.042),
            (-0.137, 0.045),
            (-0.123, 0.042),
            (-0.079, 0.024),
            (-0.056, 0.053),
            (-0.048, 0.052),
            (-0.044, 0.088),
            (-0.029, 0.146),
        ],
        "a06b38",
        6,
        32,
    )
    b.lathe(
        p,
        [
            (-0.037, 0.001),
            (-0.032, 0.104),
            (-0.029, 0.147),
            (-0.025, 0.156),
            (-0.007, 0.161),
            (0.0, 0.158),
            (0.001, 0.144),
            (-0.004, 0.139),
            (-0.013, 0.126),
            (-0.013, 0.0001),
        ],
        "af2421",
        29,
        64,
    )
    for z, rad in [(-0.005, 0.161), (-0.022, 0.158), (-0.033, 0.129), (-0.119, 0.043)]:
        b.lathe(p, [(z - 0.002, rad - 0.001), (z, rad + 0.001), (z + 0.002, rad - 0.001)], "ebbd71", 6, 61)
    b.lathe(p, [(-0.017, 0.13), (-0.004, 0.12), (0.003, 0.051), (0.0, 0.001)], "c79765", 1, 35)
    for j in range(32):
        a = j * tau / 32
        d = A([0.159 * cos(a), 0.159 * sin(a), -0.014])
        b.orb(p + d, [0.0015, 0.0029, 0.0042], "fee6c2", 0, 6, 4, rz(a))
    for j in range(146):
        a = rnd(0, tau)
        r0 = rnd(0.0001, 0.115) ** 0.77 * 0.606
        u = r0 * cos(a)
        v = r0 * sin(a)
        z = 0.005 - 0.008 * smooth((r0 - 0.043) / 0.08)
        seed(b, p + A([u, v, z + rnd(0.0, 0.0024)]), rnd(0.763, 1.294), rnd(-pi, pi))
    for sg in (-1, 1):
        a = np.linspace(0, pi * 0.5, 19)
        path = np.stack([a * 0.0, 0.031 * sg + sg * 0.102 * np.sin(a), -0.023 - 0.115 * np.cos(a)], axis=-1)
        b.tube(p + path, 0.0057, brass, 6, 9, axis=[1.0, 0.0, 0.0])
        for where in (0, -1):
            b.orb(p + path[where], [0.009, 0.013, 0.012], "c68243", 6, 9, 6)
    b.lathe(
        p,
        [(-0.177, 0.066), (-0.171, 0.066), (-0.162, 0.061), (-0.149, 0.048), (-0.145, 0.044)],
        "ba6636",
        1,
        35,
    )


def chaff(b, p, q, width, depth, base, light, tilt, shape=0, steps=11):
    axis = norm(q - p)
    v = norm(np.cross(axis, tilt))
    u = np.cross(v, axis)
    y, t = np.meshgrid(np.array([-1.0, -0.76, -0.312, 0.0, 0.278, 0.723, 1.0]), np.linspace(0, 1, steps))
    taper = np.maximum(0.00064, np.sin(t * pi)) ** (0.37 if shape else 0.554)
    taper *= 1.0 + 0.173 * np.sin(4.627 * t)
    xx = width * taper * y
    zz = depth * (0.816 - 0.481 * y * y) * taper
    xx += width * 1.04 * t * (1.0 - t)
    pos = p + t[:, :, None] * (q - p) + xx[:, :, None] * v + zz[:, :, None] * u
    col = ramp(base, light, (0.143 + 0.468 * np.abs(y) ** 4 + 0.311 * t**3)[:, :, None].clip(0, 1))
    col[:, 3] = ramp(base, light, 0.59)
    if shape == 2:
        col[-4:-2] = C(light)
    tangent = np.gradient(pos, axis=0)
    width_axis = np.gradient(pos, axis=1)
    normal = norm(np.cross(width_axis, tangent))
    normal[[0, -1]] = normal[[1, -2]]
    normal = np.where(np.linalg.norm(normal, axis=-1, keepdims=True) < 0.51, u, normal)
    if steps < 7:
        normal = norm(0.296 * normal + 0.704 * u)
    b.grid(pos, col, FLIGHT, False, False, n=normal, uv=np.stack([y, t + float(steps < 7) * 2.0], -1))


def plumage(b, p, head, bunting):
    x, z, w0, h0 = [np.array(a)[:, None] for a in zip(*p)]
    m = 56
    v = np.arange(m)[None, :] * tau / m
    a = np.cos(v)
    d = np.sin(v)
    tuft = rng.uniform(-1, 1, (len(x), m))
    curve = 1.0 + tuft * 0.006 + np.sin(13 * v + x * 48.0) * 0.0037
    surface = np.stack([x + a * 0, w0 * a * curve, z + h0 * d * curve], -1)
    if head:
        # The robin's orange chin runs through its face up to a short eyebrow.
        face = smooth((x * 0.986 + 0.006 - 0.014 * d + 0.00193 * tuft) / 0.0067)
        band = smooth((x * 0.986 + 0.014 - 0.013 * d + 0.0012 * tuft) / 0.0071) - face
        if bunting:
            col = ramp("f8eccb", "3a7696", smooth((d - 0.438) * 11.0)[:, :, None])
            stripe = smooth((0.145 - abs(d - 0.037 - x * 3.1)) / 0.067)
            col = ramp(col, "16202e", stripe[:, :, None])
            col = ramp(col, "193043", smooth((-d - 0.648) * 7.76)[:, :, None])
        else:
            col = ramp("725749", "ed6623", face[:, :, None])
            col = ramp(col, "92908b", (0.886 * band)[:, :, None])
            col = ramp(col, "ffb65b", (0.419 * face * smooth((x - 0.006) * 46.0))[:, :, None])
    else:
        belly = smooth((0.029 - x * 0.616 - d * 0.046 - 0.041 + tuft * 0.0025) / 0.013)
        mantle = smooth((d - 0.193 + 0.096 * tuft) * 1.944)
        chin = smooth((x + 0.017 - 0.023 * d + 0.0021 * tuft) / 0.028)
        if bunting:
            col = ramp("f2c343", "84864a", mantle[:, :, None])
            col = ramp(col, "41403c", smooth((-d - 0.929) * 24.0)[:, :, None])
        else:
            col = ramp("a99d88", "6e563c", mantle[:, :, None])
            col = ramp(col, "e9dfc6", (0.93 * belly)[:, :, None])
            breast = smooth((x - 0.015 - 0.006 * d + 0.003 * tuft) / 0.019) * smooth((0.59 - d) * 3.52)
            chest = ramp("ee852f", "de4a19", smooth((x + 0.009 * d - 0.019) * 25.0)[:, :, None])
            col = ramp(col, chest, breast[:, :, None])
            col = ramp(col, "a15a24", (0.32 * chin * mantle)[:, :, None])
    col *= np.clip(0.967 + 0.103 * tuft + 0.036 * np.sin(37.0 * v + 0.45), 0.821, 1.02)[:, :, None]
    uv = np.stack(
        [
            np.broadcast_to(v / tau, x.shape[:1] + (m,)),
            np.broadcast_to(np.linspace(0, 1, len(x))[:, None], (len(x), m)),
        ],
        -1,
    )
    b.grid(surface, col, DOWN, True, uv=uv)
    # Random lengths and broken rows of plumes prevent a regular scale pattern.
    for j in range(2, len(x) - 2):
        for k in range(j % 3, m, 4 if head else 3):
            if d[0, k] < -0.76 and not head:
                continue
            u0 = surface[j, k]
            u1 = surface[j - 2, k]
            if head and abs(u0[0] - 0.011) < 0.0088 and abs(u0[2] - 0.0048) < 0.009 and abs(u0[1]) > 0.019:
                continue
            side = norm(A([-0.217, a[0, k], d[0, k]]))
            tangent = norm(np.cross(side, A([1.0, 0.0, 0.0])))
            s0 = u0 + side * 0.000084 + tangent * rnd(-0.00127, 0.00127)
            s1 = (
                u0
                + (u1 - u0) * rnd(0.64, 1.31)
                + side * rnd(0.000634, 0.00179)
                + tangent * rnd(-0.00183, 0.00183)
            )
            da = col[j, k]
            chaff(
                b,
                s0,
                s1,
                rnd(0.00128, 0.00224) if head else rnd(0.00142, 0.003174),
                0.000284,
                da,
                da * 1.042,
                side,
                1,
                5,
            )
            colors = b.parts[-1][3][:, :3].reshape(5, 7, 3)
            target = col[j - 2, k]
            colors[:] = (
                colors * (1.0 - np.linspace(0, 0.847, 5)[:, None, None])
                + target * np.linspace(0, 0.847, 5)[:, None, None]
            )
            # Delicate tips at the contour. A narrow taper keeps the down soft in silhouette.
            if rnd(0, 1) < 0.47:
                end = s1 + side * 0.00113 + (u1 - u0) * 0.417
                start = s0 + tangent * 0.0014
                v = norm(end - start)
                axis = norm(np.cross(v, side))
                b.add(
                    np.stack([start - axis * 0.00038, start + axis * 0.00038, end]),
                    A([[0, 1, 2]]),
                    0.497 * (da + target),
                    DOWN,
                    side,
                    uv=(0.53, 0.29),
                )


def head(name, blue):
    b = Piece(name + "Crown", "Winter birds", True, True)
    t = np.linspace(-pi / 2 + 0.001, pi / 2 - 0.001, 27)
    contour = [
        (
            0.0314 * sin(a),
            0.0025 - 0.0032 * sin(a),
            0.0291 * cos(a),
            0.0285 * cos(a) * (1.0 - 0.145 * sin(a)),
        )
        for a in t
    ]
    plumage(b, contour, True, blue)
    lids = Piece(name + "Iris", "Winter birds", True, True)
    for s in (-1, 1):
        p = A([0.01194, s * 0.02621, 0.00483])
        d = norm(A([0.437, 0.906 * s, 0.121]))
        rot = rz(atan2(d[1], d[0]) - pi / 2)
        b.orb(p, [0.00722, 0.00154, 0.0069], "40251d" if not blue else "24313b", 0, 20, 10, rot)
        # Thin pale orbital ring and a sharp highlight inside the dark cornea.
        a = np.linspace(0, tau, 28)
        ring = p + np.stack([0.0061 * np.sin(a), a * 0 + 0.00084, 0.00591 * np.cos(a)], axis=-1) @ rot.T
        b.tube(ring, 0.00043, "98765a", 0, 6, axis=d, cap=False)
        lids.orb(p + d * 0.00103, [0.00575, 0.00201, 0.00556], "201b1a", 13, 23, 11, rot)
        lids.orb(p + d * 0.00148, [0.00488, 0.00183, 0.00491], "0d1114", 13, 19, 10, rot)
        lids.orb(p + d * 0.00312 + [0.00105, 0, 0.00119], 0.00103, "fff6ce", 34, 9, 7)
        lids.orb(p + d * 0.00298 + [-0.00213, 0, -0.00089], 0.00062, "cecde1", 34, 7, 5)
    lower = Piece(name + "Call", "Winter birds", True, True)
    for b0, s in [(b, 1.0), (lower, -1.0)]:
        v = (
            np.linspace(-pi * 0.986, -0.014 * pi, 13)[None, :]
            if s < 0
            else np.linspace(0.014 * pi, 0.986 * pi, 13)[None, :]
        )
        t = np.linspace(0, 1, 11)[:, None]
        width = 0.00595 * (1.0 - t) ** 1.37 + 0.00012
        z = -0.00481 - 0.00135 * t * t
        p = np.stack(
            [
                0.0253 + 0.021 * t + np.zeros_like(v),
                width * np.cos(v),
                z + 0.00036 * s + np.sin(v) * width * 0.61,
            ],
            -1,
        )
        b0.grid(
            p,
            ramp("755038", "251e21", smooth(0.271 + t)[:, :, None] + np.zeros_like(v)[:, :, None]),
            0,
            False,
            False,
        )
        b0.tube(
            [[0.027, 0, -0.00473 + s * 0.00044], [0.0401, 0, -0.0056 + s * 0.00021], [0.0462, 0, -0.00644]],
            [0.00131, 0.0009, 0.00015],
            "342825",
            0,
            8,
        )


def bird(name, blue=False):
    a = Piece(name + "Breast", "Winter birds", True, True)
    t = np.linspace(-pi / 2 + 0.001, pi / 2 - 0.001, 35)
    body = [
        (
            -0.00031 + 0.063 * sin(v),
            0.068 + 0.0056 * sin(v) ** 2 + 0.002 * sin(v),
            0.039 * cos(v) * (1.0 + 0.136 * sin(v)),
            0.041 * cos(v) * (1.0 - 0.039 * sin(v)),
        )
        for v in t
    ]
    plumage(a, body, False, blue)
    head(name, blue)
    for side in (-1, 1):
        b = Piece(name + ("Left" if side == 1 else "Right"), "Winter birds", True, True)
        color = "405d72" if blue else "604334"
        bar = "a7d1d9" if blue else "c19969"
        for k in range(10):
            base = A([-0.008, side * 0.0011 * k, -0.004 + 0.0008 * k])
            tip = A(
                [
                    -0.092 + 0.042 * (k / 9) ** 1.856,
                    side * (-0.0051 + 0.00163 * k),
                    -0.021 + 0.0036 * k - 0.00284 * cos(0.667 * k),
                ]
            )
            chaff(b, base, tip, 0.0061, 0.0039, tint(color, rnd(0.831, 1.094)), bar, A([0, side, 0.29]), 1)
        for k in range(9):
            base = A([0.0085, -side * 0.006, 0.006])
            tip = A([-0.049 + 0.0042 * k, side * (0.0038 + 0.0071 * sin(k / 8 * pi)), -0.021 + 0.0048 * k])
            chaff(
                b,
                base,
                tip,
                0.0069,
                0.0045,
                "536c76" if blue else "775339",
                bar,
                A([0.13, side, 0.29]),
                2 if blue else 0,
            )
        b.orb([-0.013, side * 0.0013, 0.0009], [0.0231, 0.0058, 0.0127], color, DOWN, 21, 11)
        for k in range(10):
            a = k / 9
            p0 = A([0.007, -0.0017 * side, 0.0102])
            p1 = A([-0.027 + 0.023 * a, side * (0.0042 + 0.0069 * sin(a * pi)), -0.009 + 0.027 * a])
            chaff(
                b,
                p0,
                p1,
                0.0044,
                0.0032,
                "6893a2" if blue else "7e6043",
                "adc4cf" if blue else "a08366",
                A([0.29, side, 0.183]),
                0,
                8,
            )
        # The feet flex up to the belly during the power stroke.
        p = Piece(name + ("Port" if side == 1 else "Starboard"), "Winter birds", True, True)
        path = np.array(
            [
                [0.0, 0.0, 0.0],
                [-0.016, 0.002 * side, -0.013],
                [-0.017, 0.002 * side, -0.016],
                [0.001, 0.001 * side, -0.039],
            ]
        )
        p.tube(path, [0.0053, 0.0021, 0.00183, 0.00113], "7f523e", 0, 9)
        p.orb(path[1], 0.00256, "805844", 0, 9, 6)
        for dx, dy in [(-0.011, 0.0), (0.013, -0.0063), (0.019, 0.0001), (0.012, 0.0061)]:
            p0 = path[-1]
            p1 = p0 + A([dx, dy, -0.00083])
            p.tube(
                [p0, p0 + [dx * 0.552, dy * 0.711, 0.00055], p1],
                [0.00103, 0.000911, 0.00071],
                "9a6948",
                0,
                7,
            )
            p.tube(
                [p1, p1 + [dx * 0.213, 0.0, -0.00127], p1 + [dx * 0.221, 0.0, -0.0034]],
                [0.000693, 0.00052, 0.00016],
                "291c1e",
                0,
                7,
            )
    a = Piece(name + "Tail", "Winter birds", True, True)
    for i in range(-4, 5):
        chaff(
            a,
            A([0.0, i * 0.002, 0.0]),
            A([-0.0667 + 0.00232 * abs(i), i * 0.0048, 0.0022 * abs(i)]),
            0.0037,
            0.00174,
            "344c61" if blue else "5a3e33",
            "94b4c6" if blue else "987351",
            up,
            1,
            9,
        )


def gauntlet(b=None):
    feed = b is None
    if feed:
        b = Piece("Offering", "Winter birds", True, True)
    ruby = "a22025"
    ivory = "f6e2b9"
    pine = "194343"
    # Local +Y toward the fingertips, +X toward the thumb.
    profile = [
        [-0.614, 0.273, -0.586, 0.097, 0.096],
        [-0.303, 0.092, -0.198, 0.091, 0.073],
        [-0.217, 0.061, -0.133, 0.077, 0.068],
        [-0.191, 0.046, -0.108, 0.066, 0.059],
        [-0.179, 0.036, -0.089, 0.066, 0.049],
        [-0.158, 0.022, -0.076, 0.068, 0.054],
        [-0.147, 0.017, -0.064, 0.067, 0.053],
        [-0.116, 0.007, -0.048, 0.062, 0.047],
        [-0.108, 0.005, -0.044, 0.059, 0.046],
        [-0.103, 0.004, -0.043, 0.05, 0.038],
        [-0.087, 0.001, -0.04, 0.05, 0.032],
        [-0.063, 0.0, -0.037, 0.048, 0.03],
        [-0.047, 0.0, -0.036, 0.051, 0.033],
        [-0.016, 0.0, -0.034, 0.058, 0.034],
        [0.016, -0.001, -0.032, 0.059, 0.033],
        [0.043, -0.004, -0.029, 0.056, 0.03],
        [0.072, -0.009, -0.022, 0.051, 0.028],
        [0.087, -0.011, -0.014, 0.042, 0.022],
        [0.098, -0.013, -0.009, 0.028, 0.016],
        [0.104, -0.014, -0.006, 0.013, 0.009],
        [0.107, -0.014, -0.004, 0.0002, 0.0002],
    ]
    n = 48
    a = np.arange(n) * tau / n
    x = np.cos(a)
    z = np.sin(a)
    rings = np.array(
        [[cx + rx * x, np.full(n, y), cz + rz * z] for y, cx, cz, rx, rz in profile]
    ).transpose(0, 2, 1)
    su = np.linspace(0.0, 1.0, n, endpoint=False)
    for j, k, c in [(0, 4, pine), (4, 5, "822322"), (5, 9, ivory), (9, 20, ruby)]:
        area = rings[j : k + 1]
        uv = np.stack([su + np.zeros_like(area[:, :, 1]), area[:, :, 1] * 3.22], axis=-1)
        b.grid(area, c, KNIT, True, n=None, uv=uv)
    for j in [3, 5, 7, 9]:
        r = rings[j]
        b.tube(
            np.concatenate([r, r[:1]]),
            0.00262,
            gold if j == 3 else ruby if j == 7 else ivory,
            KNIT,
            8,
            axis=[0, 1, 0],
            cap=False,
        )
    for k in range(n):
        b.tube(rings[5:9, k], 0.00228, tint(ivory, rnd(0.827, 1.018)), KNIT, 7, axis=[1, 0, 0], cap=False)
    # A ribbed thumb with a raised welt at the seam.
    b.tube(
        [
            [0.032, -0.061, -0.047],
            [0.041, -0.044, -0.038],
            [0.057, -0.018, -0.024],
            [0.072, 0.009, -0.017],
            [0.081, 0.028, -0.005],
            [0.082, 0.04, 0.003],
            [0.081, 0.045, 0.009],
        ],
        [0.018, 0.0243, 0.0236, 0.022, 0.0217, 0.0143, 0.0027],
        ruby,
        KNIT,
        24,
    )
    for sg in (-1, 1):
        centers = rings[9:, 0 if sg == 1 else n // 2]
        b.tube(centers, np.linspace(0.00191, 0.00061, len(centers)), "c74235", KNIT, 7)
        for k in range(13):
            point = (k + 0.5) / 13 * (len(centers) - 1)
            lo = int(point)
            v = point - lo
            pos = centers[lo] * (1 - v) + centers[lo + 1] * v
            b.tube(
                [pos + [sg * 0.00117, -0.00154, -0.00089], pos + [sg * 0.00127, 0.00169, 0.00087]],
                0.00074,
                ivory,
                KNIT,
                5,
            )
    if not feed:
        return
    for j in range(14):
        y = rnd(-0.003, 0.053)
        x = rnd(-0.023, 0.022)
        z = 0.00255 + (y * 0.051) - 0.0047 * (x / 0.026) ** 2
        seed(b, [x, y, z], rnd(0.672, 1.047), rnd(-pi, pi))


def create():
    with craft(4758):
        feeder()
        bird("Robin / ")
        bird("Tit / ", True)
        gauntlet()
    world["birds"] = {"tray": list(anchor)}
