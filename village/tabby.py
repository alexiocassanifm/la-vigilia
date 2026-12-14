"""A curled tabby in chair coordinates. Distances are in metres."""

from mill import *
from joinery import craft, PELT

ginger = "da7739"
apricot = "f8b461"
oak = "94431e"
auburn = "703317"
cream = "fbe5be"
milk = "fff2da"
kohl = "351b17"
pink = "ea8070"
warm = "be6360"


def fluff(b, count, flow, extent=0.012, width=0.0016, guard=None):
    v, n, uv, dye, f = b.parts[-1]
    tri = f - b.count + len(v)
    a, d, e = v[tri].transpose(1, 0, 2)
    area = np.linalg.norm(np.cross(d - a, e - a), axis=1)
    if guard is not None:
        area *= guard((a + d + e) / 3)
    ids = tri[rng.choice(len(tri), count, p=area / area.sum())]
    h = rng.uniform(size=(count, 2))
    h[h.sum(1) > 1] = 1 - h[h.sum(1) > 1]
    weights = np.column_stack([1 - h.sum(1), h])[:, :, None]
    interp = lambda x: (x[ids] * weights).sum(1)
    root = interp(v)
    right = norm(interp(n))
    direction = flow(root) if callable(flow) else A(flow)
    laying = norm(direction + rng.normal(0, 0.149, (count, 3)))
    side = norm(np.cross(laying, right))
    pointing = norm(0.423 * right + np.cross(right, side))
    tip = root + pointing * rng.uniform(0.31 * extent, 1.18 * extent, (count, 1))
    w = width * rng.uniform(0.41, 1.17, (count, 1))
    roots = root - 0.00074 * right
    col = interp(dye)[:, :3] * np.clip(rng.normal(1.0, 0.108, (count, 1)), 0.734, 1.273)
    points = np.stack((roots - side * w, roots + side * w, tip), axis=1)
    strands = np.stack((col * 0.907, col * 0.973, col * 1.126), 1)
    vectors = np.stack(
        (norm(right - 0.103 * side), norm(right + 0.103 * side), norm(right + 0.214 * pointing)), axis=1
    )
    b.add(
        points,
        np.arange(count * 3).reshape(-1, 3),
        strands,
        PELT,
        vectors,
        np.repeat(interp(uv), 3, axis=0),
    )


def coat(b, at, radii, shade, samples=60, rings=36, R=eye):
    unit, faces = sphere(samples, rings)
    v = (unit * radii) @ R.T + A(at)
    n = norm((unit / radii) @ R.T)
    c = shade(*unit.T) if callable(shade) else shade
    b.add(v, faces, c, PELT, n, np.stack([v[:, 0] + 0.37 * v[:, 1], v[:, 2] + 0.57 * v[:, 1]], 1))


def cinnamon(x, y, z):
    front = smooth(-y * 2.7 + 0.17)
    xx = np.abs(x)
    w = 0.021 * np.cos(y * 33.0 + z * 16.0) + 0.011 * np.sin(x * 63.0 - z * 4.0)
    flame = np.cos(26 * x + 1.452 * np.sin(4.361 * z) + 1.01 * y + 0.59 * np.sin(2.42 * x + 11.87 * y))
    bands = smooth((flame - 0.238) * 2.1) * smooth((z + 0.36) * 2.91)
    color = ramp(ginger, apricot, (0.269 - 0.283 * z)[:, None])
    color = ramp(color, oak, (bands * 0.836)[:, None])
    color = ramp(color, cream, (smooth((-z - 0.192 + w) * 3.54) * front)[:, None])
    return color * (0.941 + 0.081 * z + w)[:, None]


def mask(x, y, z):
    h = np.abs(x)
    bristle = 0.014 * np.sin(91 * x - 68 * z) + 0.011 * np.cos(74 * y + 52 * z)
    front = smooth((-y - 0.014) * 2.42)
    brow = smooth((z - 0.176) * 7.1)
    path = h + 0.19 * z + 0.119 * np.sin(3.43 * z) - 0.26
    scar = smooth((0.078 - np.abs(path - 0.261)) * 24.0) * smooth((0.829 - z) * 6.7)
    line = smooth((0.064 - h + 0.041 * z) * 17.1)
    third = smooth((0.085 - np.abs(h + 0.218 * z - 0.613)) * 20.0) * smooth((z - 0.217) * 6.71)
    w = np.maximum(np.maximum(0.902 * scar, line), third) * brow
    w = np.maximum(
        w, smooth((np.cos(21.3 * z + 3.031 * y + 4.57 * h) - 0.156) * 1.76) * smooth((h - 0.603) * 5.851)
    )
    w = np.maximum(
        w, 0.714 * smooth((np.cos(21.2 * x + 2.142 * y - 0.73 * z) - 0.197) * 2.16) * (1.0 - front)
    )
    w = np.clip(w + bristle, 0.0, 1.0)
    dye = ramp(ginger, oak, w[:, None])
    cheek = smooth((-z - 0.097 + bristle - 0.32 * h) * 5.967)
    stripe = smooth((0.147 - h - 0.304 * z + bristle) * 14.93) * smooth((0.374 - z) * 4.41)
    eye = np.exp(-(((h - 0.393) / 0.291) ** 2) - ((z - 0.112) / 0.229) ** 2)
    light = np.maximum(cheek * 0.939, front * stripe)
    dye = ramp(dye, apricot, (front * (0.188 + 0.417 * eye))[:, None])
    dye = ramp(dye, milk, np.clip(light, 0.0, 1.0)[:, None])
    return dye * (0.97 + 0.026 * z + bristle)[:, None]


def streak(b, points, width, c, k=PELT, n=17, sides=6):
    p = fcurve(points, np.linspace(0, 1, n))
    radii = np.maximum(
        0.000083, width * (0.158 + 0.842 * np.sin(np.linspace(0.041, pi - 0.067, n)) ** 0.61)
    )
    b.tube(p, radii, c, k, sides)


def ear(b, side):
    # Outer curve and recessed, velvet-lined pinna.
    boundary = A(
        [
            [-0.046, 0, 0],
            [-0.027, 0.001, 0.038],
            [0.021, 0.001, 0.077],
            [0.043, 0.014, 0.086],
            [0.048, 0.019, 0.079],
            [0.055, 0.019, 0.032],
            [0.051, 0.02, -0.018],
            [0.022, 0.012, -0.038],
            [-0.013, 0.003, -0.03],
            [-0.042, 0, -0.013],
            [-0.046, 0, 0],
        ]
    )
    edge = fcurve(boundary, np.linspace(0, 1, 55, endpoint=False))
    hub = A([0.014, 0.014, 0.013])
    samples = [
        (0.014, 0.019, ginger),
        (0.467, 0.019, ginger),
        (0.841, 0.013, oak),
        (0.963, 0.004, ginger),
        (1.0, -0.003, apricot),
        (0.946, -0.009, cream),
        (0.884, -0.014, cream),
        (0.812, -0.014, apricot),
        (0.73, -0.009, pink),
        (0.6, 0.001, warm),
        (0.321, 0.006, "823e3f"),
        (0.013, 0.009, "6d3936"),
    ]
    p = np.stack([hub + (edge - hub) * q + [0, y, 0] for q, y, c in samples], 0)
    p[..., 0] *= side
    col = np.repeat([C(c) for _, _, c in samples], len(edge), axis=0)
    b.grid(p, col, PELT, True, rev=side < 0)
    fluff(b, 593, [0.121 * side, -0.329, 1], 0.008, 0.000863)
    for k in range(146):
        # Sparse inner hair follows the concha. Shadowed roots flare outwards.
        if k % 4 == 0:
            z = rnd(-0.003, 0.061)
            a = 0.036 + 0.013 * cos(z * 29.31)
            w = rnd(-0.021, -0.009)
        else:
            a = rnd(-0.038, 0.017)
            z = 0.025 + (a + 0.031) * 0.821 + rnd(-0.005, 0.004)
            w = rnd(0.004, 0.023)
        lean = rnd(0.37, 1.14)
        x = side * a
        y = rnd(-0.012, 0.003)
        p0 = [x, y, z]
        p2 = [x + side * w, y - rnd(0.008, 0.015), z - abs(w) * lean + 0.003]
        b.tri(p0, [x + 0.00093 * side, y - 0.001, z + 0.00091], p2, tint(cream, rnd(0.499, 0.953)), PELT)


def face(b):
    def flow(p):
        return np.c_[p[:, 0] * 8.33, p[:, 1] + 0.31, p[:, 2] * 10.68]

    coat(b, [0, 0, 0], [0.115, 0.103, 0.101], mask, 110, 66)
    fluff(
        b,
        14288,
        flow,
        0.00931,
        0.000918,
        lambda p: (p[:, 1] > -0.084) | (abs(p[:, 0]) > 0.081) | (p[:, 2] > 0.052),
    )
    coat(b, [0, -0.065, -0.047], [0.063, 0.043, 0.039], cream, 40, 25)
    for side in (-1, 1):
        a = side
        R = rz(a * 0.169)
        coat(b, [a * 0.029, -0.088, -0.032], [0.038, 0.029, 0.028], milk, 36, 23, R)
        fluff(b, 756, [a * 0.86, -0.11, -0.36], 0.0051, 0.00069)
        for k in range(10):
            x = 0.019 + 0.011 * (k % 3) + 0.004 * (k // 3)
            z = -0.019 - 0.0061 * (k // 3)
            y = -0.088 - 0.029 * sqrt(
                max(0.02, 1 - ((x - 0.029) / 0.038) ** 2 - ((z + 0.032) / 0.028) ** 2)
            )
            b.orb([a * x, y - 0.00073, z], 0.00116, "a07754", 38, 6, 5)
        for k in range(11):
            x = rnd(0.025, 0.051)
            z = -0.018 - 0.00233 * k
            extend = rnd(0.115, 0.184)
            dz = 0.036 - 0.0062 * k
            points = [
                [a * x, -0.108, z],
                [a * (x + 0.032), -0.124, z + 0.0071],
                [a * extend * 0.676, -0.126 + rnd(-0.016, 0.005), z + 0.009 + dz * 0.47],
                [a * extend, -0.115 + rnd(-0.021, 0.021), z + dz],
            ]
            u = np.linspace(0, 1, 15)
            b.tube(fcurve(points, u), (0.000517 * (1.0 - u**1.8)) + 0.000086, "ffeed0", 38, 5)
        for k in range(4):
            points = [
                [a * 0.052, -0.074, 0.042],
                [a * 0.072, -0.091, 0.056],
                [a * rnd(0.081, 0.118), -0.096, 0.083 + 0.008 * k],
            ]
            streak(b, points, 0.000361, cream, n=12, sides=4)
        streak(
            b,
            [
                [0, -0.115, -0.041],
                [0.016 * a, -0.115, -0.046],
                [0.033 * a, -0.113, -0.043],
                [0.045 * a, -0.111, -0.037],
            ],
            0.00196,
            "67342b",
        )
        for k in range(103):
            q = rnd(0.0, 1.0)
            f = sin(pi * q)
            x = 0.011 + 0.062 * q
            z = 0.024 + 0.016 * f + 0.004 * q + rnd(-0.004, 0.003) * f
            y = -0.103 * sqrt(max(0.02, 1.0 - (x / 0.115) ** 2 - (z / 0.101) ** 2)) - 0.00165
            b.tri(
                [a * x, y, z],
                [a * x, y - 0.00038, z + 0.00183],
                [a * (x + 0.0047 + 0.0078 * q), y + 0.001 + 0.0071 * q, z + 0.0051 - 0.004 * q],
                tint("ffc187", rnd(0.821, 1.014)),
                PELT,
            )
        streak(
            b,
            [[0.018 * a, -0.098, 0.023], [0.041 * a, -0.091, 0.036], [0.068 * a, -0.079, 0.03]],
            0.00171,
            "a95322",
        )
    # The nose leather has two rolled nostrils and a vertical groove.
    for a in (-1, 1):
        b.orb([a * 0.0092, -0.119, -0.011], [0.0094, 0.0044, 0.0057], warm, 38, 19, 12)
        streak(
            b,
            [[a * 0.005, -0.1233, -0.011], [a * 0.011, -0.1236, -0.012], [a * 0.014, -0.1221, -0.016]],
            0.00152,
            "71362e",
        )
    b.orb([0, -0.118, -0.016], [0.0127, 0.008, 0.0092], pink, 38, 27, 19)
    b.orb([0, -0.125, -0.014], [0.0053, 0.0017, 0.0021], "ffc1a8", 38, 15, 8)
    streak(b, [[0, -0.119, -0.021], [0, -0.118, -0.032], [0, -0.116, -0.042]], 0.00162, "74362b")


def gaze(eyes, lash):
    for a in (-1, 1):

        def surface(x, z, y=0):
            return np.stack(
                (a * x, -0.103 * np.sqrt(np.maximum(0.01, 1.0 - (x / 0.115) ** 2)) - 0.0025 + y, z), -1
            )

        p = np.linspace(-1, 1, 54)
        x = 0.045 + 0.027 * p
        # The curved lid remains visible during a long blink.
        z = 0.0027 + 0.00473 * p - 0.0056 * (1.0 - p * p)
        lash.tube(surface(x, z, -0.0021), 0.00042 + 0.0016 * np.sqrt(1.0 - p * p), kohl, 7, 7)
        t = np.linspace(-1, 1, 37)[:, None]
        h = np.sqrt(np.maximum(0.0003, 1.0 - p * p))
        zz = t * h * 0.021 + 0.005 * p + 0.0011
        xx = x + t * 0.0
        v = surface(xx, zz, -0.00095 - 0.00183 * (1.0 - t * t) * h)
        q = (xx - 0.0435) / 0.0225
        rho = np.hypot(q, (zz - 0.0011) / 0.021)
        phi = np.arctan2(zz - 0.0011, xx - 0.0435)
        flecks = (0.526 + 0.46 * np.cos(62.0 * phi + 4.618 * np.sin(phi * 19.0))) * 0.223
        iris = ramp("3e7245", "b98e39", np.clip(0.584 - 0.341 * t + flecks, 0.0, 1.0)[..., None])
        iris = ramp(iris, "130f12", smooth((rho - 0.862) * 6.87)[..., None])
        pupil = np.hypot(q / 0.68, (zz - 0.0011) / 0.0181)
        color = ramp(iris, "0d0e0e", smooth((1.015 - pupil) * 12.0)[..., None])
        color = ramp(color, "180f0d", smooth((np.abs(t) - 0.866) * 9.72)[..., None])
        eyes.grid(
            v, color, 13, rev=a < 0, n=norm(np.stack((xx * a / 0.109, -1.0 + rho * 0.21, zz / 0.069), -1))
        )
        for dx, z, sz in [(-0.0084, 0.0087, 0.00386), (-0.0038, 0.0122, 0.00189), (0.009, -0.007, 0.00137)]:
            p0 = surface(A(0.045 + dx * a), A(z), -0.0053)
            eyes.orb(p0, [sz, sz * 0.49, sz], milk, 16, 11, 7)


def toes(b):
    for j in range(2):
        x = 0.078 + j * 0.093
        z = 0.032 + 0.001 * j
        p = A([x, -0.329 + j * 0.009, z])
        R = rz(0.14 - 0.351 * j)
        coat(b, p, [0.0463, 0.068, 0.035], cream, 33, 21, R)
        fluff(b, 1369, [0.146, 0.21, -0.91], 0.0079, 0.000891)
        for i in (-1, 0, 1):
            o = p + R @ A([0.022 * i, -0.046 - 0.0068 * cos(i * 1.461), -0.015 + 0.001 * (1 - j)])
            coat(b, o, [0.0185, 0.031, 0.0234], milk, 23, 14, R)
            fluff(b, 346, [0.144, 0.386, -0.91], 0.0051, 0.000763)
    coat(b, [0.176, -0.216, 0.061], [0.048, 0.126, 0.055], cinnamon, 42, 27, rz(-0.18))
    fluff(b, 1180, [0.4, -0.83, -0.46], 0.0092, 0.0014)
    coat(b, [0.071, -0.228, 0.058], [0.046, 0.102, 0.049], cream, 37, 22, rz(0.039))
    fluff(b, 1100, [0.4, -0.83, -0.46], 0.0092, 0.0014)


def body(b):
    coat(b, [0.001, -0.137, 0.113], [0.244, 0.137, 0.117], cinnamon, 94, 58, rz(-0.021))
    fluff(b, 15277, [-0.77, -0.216, -0.39], 0.0147, 0.00155)
    coat(b, [-0.146, -0.194, 0.091], [0.126, 0.133, 0.097], cinnamon, 72, 37, rz(0.515))
    fluff(b, 7612, [-0.38, -0.16, -0.914], 0.014, 0.00146)
    coat(b, [0.127, -0.172, 0.104], [0.111, 0.102, 0.136], cinnamon, 61, 34, rz(0.954))
    fluff(b, 2381, [0.71, -0.464, -0.434], 0.0127, 0.00171)
    coat(b, [0.119, -0.241, 0.105], [0.091, 0.071, 0.089], cream, 44, 28)
    fluff(b, 2371, [0.35, -0.181, -1.0], 0.0146, 0.00167)


def tail(b):
    path = [
        [-0.202, -0.116, 0.132],
        [-0.245, -0.183, 0.097],
        [-0.243, -0.267, 0.067],
        [-0.187, -0.334, 0.048],
        [-0.113, -0.369, 0.036],
        [-0.047, -0.374, 0.033],
        [0.017, -0.352, 0.04],
        [0.051, -0.336, 0.04],
    ]
    u = np.linspace(0, 1, 68)
    p = fcurve(path, u)
    rad = 0.0424 - 0.0147 * u - 0.0277 * smooth((u - 0.868) / 0.132)
    v = norm(np.gradient(p, axis=0))
    x = norm(np.cross(up, v))
    y = np.cross(v, x)
    theta = np.arange(21)[None, :, None] * tau / 21
    q = x[:, None, :] * np.cos(theta) + y[:, None, :] * np.sin(theta)
    color = ramp(apricot, oak, smooth((np.sin(u * 29.31) - 0.18) * 3.11)[:, None])
    color = ramp(color, milk, smooth((u - 0.692) * 24.74)[:, None])
    b.grid(p[:, None, :] + rad[:, None, None] * q, np.repeat(color, 21, 0), PELT, True, n=q)
    fluff(
        b,
        3511,
        lambda v: np.c_[v[:, 1] * -2.37 - 0.346, v[:, 0] * 2.68 - 0.066, 0.0 * v[:, 0] - 0.19],
        0.01121,
        0.00151,
    )


def make(rec):
    with craft(73116):
        rec["cat"] = [1.307, 3.328, 0.744, -1.117]

        def joint(label):
            name = "Ginger / " + label
            o = Piece(name, "Ginger", animated=True)
            x, y, z, a = rec["cat"]
            loc = A([*rec["center"], 0]) + rz(rec["theta"]) @ A([x, y, z])
            place(name, loc, rec["theta"] + a)
            rec.setdefault("devices", []).append([name, "cat", [x, y, z], 0, 0])
            return o

        body(joint("Coat"))
        toes(joint("Socks"))
        tail(joint("Tail"))
        face(joint("Head"))
        ear(joint("Left ear"), -1)
        ear(joint("Right ear"), 1)
        gaze(joint("Eyes"), joint("Lashes"))
        from aviary import gauntlet

        gauntlet(joint("Mitten"))
