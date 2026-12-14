from mill import *
from valley import floor, isopen
from grove import bow, garland, spire, parcels_under, spray
from village import snowedge


def trim(b, p, r=0.025, c=gold, k=6, n=33):
    path = fcurve(A(p), np.linspace(0, 1, n))
    b.tube(path, r, c, k, 9)
    return path


def sleigh():
    x = 5.61
    y = -19.41
    theta = 3.0
    site = Site([x, y, 0.046], theta)
    b = Piece("Sleigh", "North Pole Express", False, True, False)
    vermilion = "ae2022"
    claret = "741724"
    lacquer = "b52524"
    leather = "752633"
    horse = "461c26"
    site.put(b.name)
    site.wall(0.11, 0, 3.54, 1.51)
    site.hotspot("sleigh", (0.0, -0.741, 1.114), 3.76, (1.047, -4.08, 0.0))
    site.light((0.31, -1.7, 2.411), 1.9, 5.19, "ffc38e")
    # Ash runners, hot-rolled brass shoes, double curls and corner braces.
    for sign in (-1, 1):
        a = sign * 0.584
        line = [
            [-1.761, a, 0.154],
            [-1.531, a, 0.063],
            [-1.281, a, 0.046],
            [0.871, a, 0.046],
            [1.381, a, 0.153],
            [1.732, a, 0.434],
            [1.83, a, 0.717],
            [1.747, a, 0.971],
            [1.499, a, 1.096],
            [1.27, a, 0.962],
            [1.256, a, 0.76],
            [1.417, a, 0.721],
            [1.488, a, 0.812],
        ]
        p = trim(b, line, 0.061, "894729", 1, 59)
        b.tube(p + [0, sign * 0.044, -0.026], 0.032, gold, 6, 9)
        b.tube(p + [0, -sign * 0.044, -0.026], 0.031, brass, 6, 9)
        b.orb(line[-1], 0.072, gold, 6, 12, 8)
        for ax in [-1.22, -0.56, 0.63, 1.105]:
            c = 1 if ax < 0 else -1
            trim(
                b,
                [[ax, a, 0.07], [ax + c * 0.104, a, 0.116], [ax + c * 0.196, a, 0.308], [ax, a, 0.484]],
                0.039,
                brass,
                6,
                16,
            )
            b.orb([ax, a, 0.464], [0.097, 0.087, 0.042], gold, 6, 9, 6)
        ys = 0.678 * sign
        top = np.array(
            [
                [-1.511, ys, 1.51],
                [-1.36, ys, 1.372],
                [-0.88, ys, 1.303],
                [-0.573, ys, 1.35],
                [-0.29, ys, 1.196],
                [-0.11, ys, 0.873],
                [0.124, ys, 0.719],
                [0.438, ys, 0.746],
                [0.85, ys, 1.05],
                [1.181, ys, 1.185],
                [1.346, ys, 1.108],
            ]
        )
        top = fcurve(top, np.linspace(0, 1, 69))
        lower = top.copy()
        lower[:, 2] = 0.44 + 0.131 * (abs(lower[:, 0]) * 0.65) ** 4
        lower[:, 0] *= 0.882
        for side in (-1, 1):
            pts = np.stack([lower, top]) + [0, side * 0.039, 0]
            b.grid(pts, vermilion if side == sign else claret, 29, rev=side < 0)
        for p0 in [lower, top]:
            b.tube(p0, 0.059, claret, 29, 10)
            b.tube(p0 + [0, 0.046 * sign, 0], 0.024, gold, 6, 9)
        for i in [0, -1]:
            b.tube([top[i], lower[i]], 0.052, claret, 29, 9)
        b.tube(0.84 * top + 0.16 * lower + [0, sign * 0.044, 0], 0.012, cream, 6, 7)
        b.tube(0.83 * lower + 0.17 * top + [0, sign * 0.044, 0], 0.014, gold, 6, 7)
        ym = sign * 0.725
        # Hammered sunburst, gilt laurel and hand studs.
        for u, v, rad in [(-0.828, 0.91, 0.233), (0.939, 0.846, 0.089)]:
            spire(b, [u, ym, v], rad, gold, 8, 0.338, 0.18, 6)
            b.orb([u, ym + sign * 0.044, v], 0.038, cream, 16)
            if rad > 0.14:
                t = np.linspace(0, tau, 54)
                b.tube(
                    np.stack([u + 0.257 * np.cos(t), t * 0 + ym, v + 0.257 * np.sin(t)], -1),
                    0.012,
                    brass,
                    6,
                    7,
                )
        for u in [-1.25, -0.415, 0.641, 1.165]:
            for z in [0.63, 0.713, 0.788]:
                if u > 0.6 and z > 0.72 and u < 1.0:
                    continue
                b.orb([u, ym, z], [0.018, 0.016, 0.018], cream, 6, 8, 4)
        for end in (-1, 1):
            u = -0.811 + end * 0.438
            for a in range(3):
                b.orb(
                    [u - end * a * 0.036, ym, 0.89 + a * 0.041],
                    [0.064, 0.014, 0.019],
                    gold,
                    6,
                    9,
                    5,
                    ry((-0.68 + 0.53 * a) * end),
                )
        for q in [top[[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]], top[54:65]]:
            if len(q) > 0:
                b.drop(q[len(q) // 2] + [0, 0, 0.048], 0.211, 0.121, 0.052)
        # A pair of pierced brass lamps set into the prow.
        base = A([1.107, sign * 0.65, 1.168])
        b.lathe(
            base,
            [(0, 0.069), (0.024, 0.095), (0.043, 0.061), (0.084, 0.047), (0.134, 0.084), (0.151, 0.081)],
            gold,
            6,
            14,
        )
        b.lathe(base, [(0.15, 0.054), (0.172, 0.084), (0.321, 0.091), (0.344, 0.064)], "ffb349", 4, 14)
        b.lathe(
            base,
            [(0.323, 0.103), (0.352, 0.105), (0.392, 0.057), (0.419, 0.029), (0.428, 0.01)],
            brass,
            6,
            12,
        )
        b.orb(base + [0, 0, 0.429], 0.031, gold, 6)
        for t in np.arange(6) * pi / 3:
            d = A([0.087 * sin(t), 0.087 * cos(t), 0])
            b.tube([base + d + [0, 0, 0.14], base + d + [0, 0, 0.346]], 0.008, iron, 7, 5)
        b.tube([[1.1, a, 0.769], [0.22, a, 0.461]], 0.021, brass, 6)
    # Floorboards, back, curved front rail and padded bench.
    for i in range(-4, 5):
        b.box([-0.05, 0.141 * i, 0.474], [2.46, 0.136, 0.096], lift("783629", 0.79, 1.12))
    for u in [-1.331, -0.411, 0.991]:
        b.beam([u, -0.694, 0.4], [u, 0.694, 0.4], 0.103, 0.103, oak)

    def panel(points, c):
        p = fcurve(points, np.linspace(0, 1, 24))
        rim = p + [0.007, 0, 0.02]
        ys = np.linspace(-0.71, 0.71, 14)
        for k in range(len(ys) - 1):
            a = p + [0, ys[k], 0]
            q = p + [0, ys[k + 1] - 0.003, 0]
            b.grid(np.stack([a, q]), lift(c, 0.83, 1.067), 29)
        for i in [0, -1]:
            b.tube([rim[i] + [0, -0.69, 0], rim[i] + [0, 0.69, 0]], 0.04, gold, 6, 12)

    panel([[-1.318, 0, 0.495], [-1.388, 0, 0.974], [-1.61, 0, 1.457], [-1.487, 0, 1.505]], claret)
    panel([[1.093, 0, 0.436], [1.169, 0, 0.604], [1.345, 0, 1.053], [1.222, 0, 1.149]], lacquer)
    b.box([-0.202, 0, 0.672], [0.65, 1.31, 0.284], horse, 29)
    b.orb([-0.169, 0, 0.83], [0.431, 0.722, 0.159], leather, 22, 22, 15)
    b.orb([-0.475, 0, 1.127], [0.118, 0.707, 0.42], leather, 22, 21, 14, ry(-0.166))
    for j in range(2):
        for i in range(5):
            b.orb([-0.379 + j * 0.017, (i - 2) * 0.195, 1.261 - j * 0.198], 0.021, brass, 6)
    for x0 in [-1.281, 0.836]:
        b.tube([[x0, -0.646, 0.09], [x0, 0.646, 0.09]], 0.046, oak, 1, 9)
    t = np.linspace(-0.62, 0.62, 32)
    handle = np.stack([1.202 - 0.06 * np.cos(t * 2.7), t, 1.124 + 0.097 * np.cos(t * 3.0)], -1)
    b.tube(handle, 0.051, gold, 6, 13)
    b.tube(handle[10:22], 0.053, horse, 22, 13)
    b.orb([1.156, 0, 1.311], (0.067, 0.086, 0.080), gold, 6, 14, 9)
    for j in [-1, 1]:
        b.tube([[1.093, j * 0.6, 1.121], [1.093, j * 0.6, 1.209]], 0.019, brass, 6, 8)
        b.tube(
            [[1.136, j * 0.531, 0.964], [0.927, j * 0.327, 0.716], [0.875, j * 0.118, 0.776]],
            0.02,
            leather,
            22,
            7,
        )
    # Parcel rack and a gathered canvas sack.
    for p, d, c, k, angle in [
        ([-1.0, -0.381, 1.028], [0.62, 0.52, 0.62], "285950", gold, 0.21),
        ([-1.19, 0.309, 0.991], [0.523, 0.534, 0.67], red, gold, -0.23),
        ([-1.19, 0.271, 1.686], [0.362, 0.416, 0.245], "426379", cream, -0.036),
        ([-0.912, -0.374, 1.667], [0.463, 0.325, 0.247], "c58d42", red, 0.04),
    ]:
        parcels_under(b, p, d, c, k, angle)
    a = np.arange(21)[None, :] * tau / 21
    u = np.linspace(0, 1, 20)[:, None]
    r0 = (
        np.maximum(0.03, np.sin((u + 0.013) * pi)) ** 0.35
        * 0.466
        * (0.936 + 0.083 * np.sin(7 * a - 4 * u) + 0.064 * np.cos(5 * a + 5 * u))
    )
    r0 *= 1.0 - 0.75 * np.exp(-(((u - 0.849) / 0.121) ** 2))
    r0 += 0.104 * smooth((u - 0.873) * 9.0)
    pos = np.stack(
        [
            -0.78 + r0 * 0.768 * np.cos(a) - 0.11 * u,
            0.024 + r0 * np.sin(a),
            1.171 + u * 0.932 + 0.068 * np.cos(6 * a) * u**6,
        ],
        -1,
    )
    b.grid(pos, "8f2425", 11, True)
    b.tube(np.array([[-0.86, 0, 1.927], [-0.868, 0, 1.998]]), 0.115, gold, 6, 19)
    bow(b, [-0.872, -0.093, 1.965], 0.131, "e3b46b")
    b.drop([-1.525, 0, 1.532], 0.181, 1.431, 0.102)
    b.consolidate()
    # Parallel tracks in the snow.
    foot = Piece("Skid marks", "North Pole Express")
    site.put(foot.name)
    for j in (-1, 1):
        for k in (-1, 1):
            u = np.linspace(-1.6, 2.0, 41)
            pt = A([site.pt(i, j * 0.59 + k * 0.083, 0) for i in u])
            z = floor(pt[:, 0], pt[:, 1]) - site.p[2] - 0.008
            offset = np.linspace(-0.041, 0.041, 7)[None, :]
        v = np.stack(
            [
                u[:, None] + offset * 0,
                u[:, None] * 0 + j * 0.59 + k * 0.041 + offset,
                z[:, None] + 0.014 + offset * offset * 12.7,
            ],
            -1,
        )
        c = rgb("9baac0") + (rgb(snow) - rgb("9baac0")) * smooth(abs(offset[..., None] / 0.041))
        foot.grid(v, np.broadcast_to(c, v.shape), 2, False, True)


def objects():
    sleigh()
    carousel()


def carousel():
    from residents import envelope

    p = next(a for a in world["areas"] if a["id"] == "bakery")
    site = Site(p["p"], p["angle"])
    b = Piece("Clockwork", "Music box")
    site.put(b.name, (0, -0.309, -0.47))
    site.wall(0.0, -0.308, 1.076, 0.742)
    b.box([0, 0, -0.064], [0.997, 0.631, 0.118], oak)
    b.box([0, 0, -0.003], [1.042, 0.668, 0.058], tar)
    for i in [-1, 1]:
        for j in [-1, 1]:
            b.lathe(
                [i * 0.417, j * 0.229, -1.067],
                [
                    (0, 0.069),
                    (0.18, 0.059),
                    (0.217, 0.074),
                    (0.29, 0.048),
                    (0.79, 0.051),
                    (0.835, 0.074),
                    (0.926, 0.063),
                    (0.982, 0.07),
                ],
                oak,
                1,
                9,
            )
    for z in [-0.033, 0.0]:
        b.box([0, -0.334, z], [1.017, 0.017, 0.012], gold, 6)
    b.lathe(
        [0, 0, 0],
        [
            (0.017, 0.308),
            (0.038, 0.314),
            (0.047, 0.326),
            (0.066, 0.306),
            (0.099, 0.294),
            (0.165, 0.291),
            (0.173, 0.281),
            (0.221, 0.28),
            (0.222, 0.001),
        ],
        "992524",
        29,
        32,
    )
    for z, rad in [(0.063, 0.31), (0.081, 0.304), (0.162, 0.299), (0.175, 0.292)]:
        b.lathe([0, 0, z], [(-0.005, rad - 0.009), (-0.003, rad + 0.005), (0.011, rad)], gold, 6, 36)
    for i in range(-4, 5):
        ang = i * 0.319
        b.orb([0.294 * sin(ang), -0.294 * cos(ang), 0.13], 0.014, "ffcb74", 12, 8, 6)
    site.light([0, -0.837, 0.01], 0.327, 1.32, "ffd084")
    # Revolving striped tent with a trio of hand-carved firs.
    sub = Piece("Carousel", "Music box", False, True, False)
    site.put("Carousel", (0, -0.309, -0.264))
    sub.lathe([0, 0, 0], [(0, 0.281), (0.01, 0.316), (0.04, 0.299), (0.045, 0.004)], gold, 6, 32)
    sub.lathe(
        [0, 0, 0.033],
        [
            (0, 0.067),
            (0.063, 0.048),
            (0.078, 0.073),
            (0.141, 0.032),
            (0.259, 0.043),
            (0.33, 0.041),
            (0.352, 0.088),
        ],
        "653124",
        1,
        12,
    )
    for i in range(6):
        phi = tau * i / 6
        x, y = 0.195 * sin(phi), 0.195 * cos(phi)
        sub.lathe([x, y, 0.039], [(0, 0.027), (0.061, 0.014), (0.244, 0.009), (0.34, 0.023)], gold, 6, 9)
        if i % 2 == 0:
            for j in range(3):
                sub.lathe(
                    [x, y, 0.082 + j * 0.055],
                    [(0, 0.082 - j * 0.018), (0.097, 0.002)],
                    "205849" if i != 2 else "2b7161",
                    22,
                    9,
                )
            sub.orb([x, y, 0.304], 0.016, gold, 6, 7, 5)
        else:
            sub.orb([x, y, 0.139], [0.054, 0.058, 0.072], cream, 0, 12, 8)
            sub.orb([x, y, 0.217], 0.043, cream, 0, 12, 8)
            sub.lathe([x, y, 0.242], [(0, 0.054), (0.079, 0.001)], red, 22, 10)
            sub.orb([x, y, 0.322], 0.011, cream, 0, 7, 4)
            for j in (-1, 1):
                sub.orb(
                    [x + 0.043 * sin(phi + 0.39 * j), y + 0.043 * cos(phi + 0.39 * j), 0.221],
                    0.005,
                    tar,
                    0,
                    7,
                    5,
                )
            sub.orb([x + 0.044 * sin(phi), y + 0.044 * cos(phi), 0.205], 0.009, "d3813b", 22, 7, 5)
    for j in range(16):
        t0 = j * tau / 16
        t1 = (j + 1) * tau / 16
        col = red if j % 2 == 1 else cream
        u = np.linspace(t0, t1, 4)[None, :]
        v = np.array([0.351, 0.377, 0.411, 0.489, 0.548])[:, None]
        a = np.array([0.341, 0.343, 0.231, 0.1, 0.036])[:, None]
        sub.grid(np.stack([a * np.cos(u), a * np.sin(u), v + u * 0], -1), col, 22)
        sub.orb([0.313 * cos(t0), 0.313 * sin(t0), 0.351], 0.019, "ffb355", 12, 7, 5)
    sub.tube([[0, 0, 0.48], [0, 0, 0.611]], 0.014, gold, 6)
    spire(sub, [0, 0, 0.609], 0.062, gold, 5, 0.37, 0.31, 16)
    post = next(a for a in world["areas"] if a["id"] == "mail")
    p = Site(post["p"], post["angle"])
    letter = Piece("Wax seal", "Post", False, True, False)
    p.put(letter.name, [0, -0.029, 0], 0, 1, -1.56)
    envelope(letter, [0, 0, 0], 0.303)
