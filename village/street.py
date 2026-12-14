from mill import *
from joinery import drift, eased, bolt, craft
from valley import river, spans, crossing, floor, tree
from grove import bow, garland, wreath, spire, parcels_under
from village import snowedge, sign


def bridge(x, w, l, num):
    b = Piece(["Star bridge", "Post bridge"][num], "Wharves", True)

    def h(t):
        return 0.036 + 0.405 * (1 - (t / l) ** 2)

    n = int(2 * l / 0.235)
    grid = np.linspace(-l, l, n + 1)
    for t, s in zip(grid, grid[1:]):
        y = (t + s) / 2
        ang = atan((h(s) - h(t)) / (s - t))
        eased(
            b,
            [x, river + y, h(y) - 0.063],
            (2 * w + 0.104, (s - t) / cos(ang) - 0.006, 0.126),
            lift("89624c", 0.68, 1.14),
            28,
            rx(ang),
            rad=0.004,
        )
        for sg in (-1, 1):
            b.tube(
                [
                    [x + (w - 0.227) * sg, river + y, h(y) - 0.006],
                    [x + (w - 0.227) * sg, river + y, h(y) + 0.002],
                ],
                0.019,
                iron,
                7,
                6,
            )
    for sg in [-1, 1]:
        xc = x + (w - 0.047) * sg
        u = np.linspace(-l, l, 48)
        a = np.stack([u * 0 + xc, river + u, h(u)], -1)
        for off in [-0.201, 0.261, 0.914]:
            b.tube(a + [0, 0, off], 0.098 if off > 0.4 else 0.081, oak, 1, 6)
        snowedge(b, a + [0, 0, 1.013], 0.141, 0.088, 66)
        snowedge(b, a + [-sg * 0.19, 0, 0.019], 0.294, 0.211, 73)
        for row in np.linspace(-l, l, 7):
            z = h(row)
            p = A([xc, river + row, z])
            eased(b, p + [0, 0, 0.005], [0.208, 0.224, 2.088], lift(oak, 0.79, 1.12), rad=0.013)
            eased(b, p + [0, 0, 0.074], [0.286, 0.321, 0.18], iron, 7, rad=0.010)
            eased(b, p + [0, 0, 0.917], [0.267, 0.285, 0.134], tar, rad=0.013)
            if abs(row) < 0.01 or abs(row) > l - 0.05:
                eased(b, p + [0, 0, 1.201], [0.205, 0.203, 1.041], tar, rad=0.011)
                for dz, wh in [
                    (1.072, 0.243),
                    (1.144, 0.261),
                    (1.565, 0.25),
                    (1.599, 0.277),
                    (1.674, 0.366),
                ]:
                    eased(
                        b,
                        p + [0, 0, dz],
                        [wh, wh, 0.054],
                        brass if dz in (1.072, 1.565) else iron,
                        6 if dz in (1.072, 1.565) else 7,
                        rad=0.0046,
                    )
                with craft(700 + int(107 * row + xc * 99)):
                    for dz, wh in [(1.112, 0.239), (1.54, 0.231), (1.607, 0.282), (1.631, 0.315)]:
                        eased(
                            b,
                            p + [0, 0, dz],
                            [wh, wh, 0.018],
                            brass if dz == 1.607 else tar,
                            6 if dz == 1.607 else 1,
                            rad=0.004,
                        )
                    for side in (-1, 1):
                        for dz, step in [(1.152, 0.129), (1.67, 0.184), (0.098, 0.156)]:
                            bolt(b, p + [side * 0.079, -step, dz], 0.012, "bb8949", 6)
                    for side in (-1, 1):
                        eased(
                            b, p + [0.091 * side, 0, 1.357], [0.013, 0.216, 0.318], "442c26", 1, rad=0.003
                        )
                    drift(b, p + [0.058 * sg, -0.082, 1.031], 0.128, 0.237, 0.081, 9, 7, row)
                site = Site(p)
                site.lamp((0, 0, 2.034), 2.68 if not num else 1.971, 5.45, 1.341, 1.237)
                drift(b, p + [0, 0, 2.396], 0.54, 0.532, 0.207, 25, 20, phase=sg * 0.719 + row)
                drift(
                    b, p + [-0.041 * sg, 0.036, 2.448], 0.377, 0.342, 0.178, 21, 15, phase=sg * 1.17 + row
                )
                b.orb(p + [0, 0, 2.541], 0.032, brass, 6, 12, 8)
                bow(b, p + [0, -0.116, 1.375], 0.204)
            else:
                drift(b, p + [0, 0, 1.031], 0.346, 0.344, 0.153, 12, 9, phase=row + sg)
        for t1, t2 in zip(np.linspace(-l, l, 7), np.linspace(-l, l, 7)[1:]):
            z1 = h(t1)
            z2 = h(t2)
            for k in (-1, 1):
                b.beam(
                    [xc, river + t1, z1 + 0.583 + 0.324 * k],
                    [xc, river + t2, z2 + 0.583 - 0.324 * k],
                    0.072,
                    0.084,
                    tar,
                )
            coords = [
                [xc - sg * 0.071, river + t, h(t) + 0.938 - 0.392 * sin(pi * (t - t1) / (t2 - t1))]
                for t in np.linspace(t1, t2, 9)
            ]
            if num == 0:
                start = b.count
                garland(b, coords, 0.228)
                # Trim the needles inside the post tenons.
                for pos, nor, uv, col, faces in reversed(b.parts):
                    if faces[0].min() < start:
                        break
                    if col[0, 3] == 21:
                        pos[:, 1] = np.clip(pos[:, 1], river + t1 + 0.057, river + t2 - 0.057)
                        atPost = np.minimum(pos[:, 1] - river - t1, river + t2 - pos[:, 1])
                        pos[:, 2] -= np.clip(1.0 - atPost / 0.251, 0.0, 1.0) * 0.067
            else:
                b.tube(coords, 0.022, iron, 7, 6)
        wall([xc, river], 0.256, l * 2 + 0.3)
        for t in (-l * 0.72, l * 0.72):
            b.box([xc, river + t, -0.431], [0.341, 0.401, 1.253], tar)
        b.tube(a + [0, 0, -0.271], 0.143, tar, 1, 7)


def lantern():
    b = Piece("Lamplighter", "Street furniture")
    b.lathe(
        [0, 0, -0.204],
        [
            (-0.1, 0.273),
            (0.47, 0.273),
            (0.521, 0.184),
            (0.55, 0.18),
            (0.566, 0.133),
            (0.654, 0.121),
            (0.701, 0.097),
            (2.222, 0.064),
            (2.342, 0.078),
            (2.391, 0.166),
            (2.442, 0.159),
            (2.485, 0.232),
            (2.524, 0.219),
        ],
        "374049",
        7,
        12,
    )
    for h, d in [(0.57, 0.154), (0.75, 0.11), (1.778, 0.102), (2.336, 0.099)]:
        b.lathe(
            [0, 0, h - 0.204],
            [(-0.055, d * 0.76), (-0.052, d), (-0.034, d), (-0.022, d * 0.84), (0.015, d), (0.032, d)],
            brass,
            6,
            12,
        )
    drift(b, [0, 0, 0.078], 1.031, 0.941, 0.421, 22, 14)
    drift(b, [0, 0, 3.138], 0.615, 0.562, 0.313, 23, 17)
    b.orb([0, 0, 3.241], 0.051, gold, 6, 13, 9)
    garland(b, [[0.13 * cos(t), 0.13 * sin(t), 1 + 0.087 * t] for t in np.linspace(0, 4 * pi, 32)], 0.166)
    bow(b, [0, -0.191, 1.903], 0.226)
    b.consolidate()
    for x, y, a in [
        (-3.76, -3.18, -0.21),
        (4.0, -3.1, 0.67),
        (-4.69, 4.809, 0.1),
        (5.91, 8.981, 0.38),
        (-8.76, 9.42, 0.3),
        (-7.421, 12.41, 0.7),
        (1.393, 12.8, -1.16),
        (17.96, 5.578, -0.36),
        (4.32, -16.381, 0.0),
        (-3.931, -16.921, 2.71),
        (-13.09, -2.62, -1.47),
        (-12.824, -12.88, 2.07),
        (14.612, -15.302, 0.38),
        (16.0, -2.0, 0.13),
        (3.86, 19.5, -0.88),
        (-10.0, 20.0, 2.15),
        (-15.94, 8.52, 1.12),
    ]:
        z = crossing(x, y) - 0.073
        s = Site([x, y, z], a)
        s.put("Lamplighter")
        s.lamp([0, 0, 2.698], 3.24, 6.1, 1.629, 1.331)
        circle([x, y], 0.294)


def cord(b, start, end, sag, n, lights=True, scale=1.0):
    d = np.linspace(0, 1, n + 1)[:, None]
    path = (1 - d) * A(start) + d * A(end) - up * (4 * d * sag * (1 - d))
    axis = norm(A(end)[:2] - A(start)[:2])
    ux, uy = axis
    strings = world.setdefault("festoons", [])
    cable = dict(normal=[-uy, ux], sag=sag, first=b.count, intervals=n, beads=[])
    strings.append(cable)
    b.tube(path, 0.016 * scale, "312e2a", 7, 5, cap=False)
    for i, p in enumerate(path[1:-1]):
        first = b.count
        l = rnd(0.07, 0.184) * scale
        q = p - up * l
        b.tube([p, q], 0.014 * scale, iron, 7, 5, cap=False)
        b.tube([q, q - up * 0.042], 0.032 * scale, tar, 7, 7, cap=False)
        q -= up * 0.065 * scale
        col = pick(["ffd48c", "ffdb8d", "ffb956", "ffcf79"])
        is_star = i + 1 in (round(n * 0.253), round(n * 0.519), round(n * 0.764)) and n >= 20
        if is_star:
            q -= up * 0.081
            from interiors import move

            with craft(74 + i):
                with move(b, q, atan2(uy, ux)):
                    b.tube([[0.0, 0.0, 0.019], [0.0, 0.0, 0.149]], 0.011, "b18047", 6, 6)
                    spire(b, [0.0, 0.0, 0.0], 0.137, "ffd686", 6, 0.44, 0.183, 16)
                    for sign in (-1, 1):
                        spire(b, [0, sign * 0.022, 0], 0.081, "b48231", 6, 0.43, 0.188, 6)
                        b.orb([0.0, sign * 0.037, 0.0], 0.026, "ffe0a7", 4, 9, 6)
        else:
            b.orb(q, A([0.044, 0.044, 0.059]) * scale, col, 4, 9, 6)
        halo = -1
        if i % 2 == 1 or is_star:
            halo = len(world["halos"])
            glow(q, (0.69 if is_star else 0.54) * scale, "ffb668", 0.391 if is_star else 0.36)
        if i % 5 == 1 and lights:
            source(q, 0.26, 2.927, "ffab4a")
        cable["beads"].append([first, b.count - first, float(p[2]), halo])


def festoons():
    b = Piece("Strings of light", "Street furniture", True)
    # Each line curves between actual posts or fascias.
    for p in [
        [-6.055, -2.971, 6.08],
        [5.87, -2.93, 6.12],
        [-8.26, 9.64, 5.827],
        [17.02, 6.47, 5.617],
        [-1.661, 10.38, 4.927],
        [-6.626, -14.5, 5.92],
        [6.68, -14.4, 6.985],
        [15.226, -2.92, 5.026],
    ]:
        x, y, h = p
        b.tube([[x, y, -0.132], [x, y, h + 0.18]], [0.093, 0.055], oak, 1, 9)
        b.box([x, y, h + 0.125], [0.189, 0.189, 0.124], brass, 6)
        b.drop([x, y, h + 0.218], 0.328, 0.359, 0.176)
        circle([x, y], 0.164)
    wires = [
        ((-6.055, -2.971, 6.08), (5.87, -2.93, 6.12), 1.482, 25),
        ((-6.055, -2.971, 5.941), (-8.26, 9.64, 5.827), 1.273, 26),
        ((5.87, -2.93, 6.12), (8.2, 12.9, 4.937), 1.234, 31),
        ((-8.26, 9.64, 5.827), (-1.661, 10.38, 4.927), 1.074, 14),
        ((-1.661, 10.38, 4.927), (8.2, 12.9, 4.826), 0.807, 21),
        ((-6.626, -14.5, 5.92), (6.68, -14.4, 6.985), 1.478, 22),
        ((15.226, -2.92, 5.026), (5.87, -2.93, 6.12), 1.196, 22),
        ((15.226, -2.92, 5.026), (17.02, 6.47, 5.617), 1.083, 23),
        ((6.68, -14.4, 6.985), (15.226, -2.92, 5.026), 1.57, 27),
    ]
    for a, z, h, n in wires:
        cord(b, a, z, h, n)
    b.consolidate()


def rough_fence(b, a, d, posts=8):
    a = np.array(a, dtype="f")
    d = np.array(d, dtype="f")
    length = np.linalg.norm(d - a)
    t = np.linspace(0, 1, posts + 1)[:, None]
    p = (1 - t) * a + t * d
    z = floor(p[:, 0], p[:, 1])
    for i in range(len(p)):
        q = np.r_[p[i], z[i]]
        b.box(q + up * 0.439, [0.165, 0.167, 1.323], tar)
        drift(b, q + up * 1.155, 0.264, 0.247, 0.165, 9, 7, phase=i)
        if i > 0:
            for zz in [0.439, 0.893]:
                b.beam(last + up * zz, q + up * zz, 0.114, 0.095, oak)
            snowedge(b, [last + up * 0.983, q + up * 0.983], 0.143, 0.107, 12)
        last = q
    cp = (a + d) * 0.5
    wall(cp, length, 0.155, atan2(*(d - a)[::-1]))


def barriers():
    b = Piece("River rails", "Wharves", True)
    for a in [-1, 1]:
        y = river + 4.704 * a
        west = [(-24, -19.63), (-16.86, -2.25)] if a > 0 else [(-21.21, -2.25)]
        for x0, x1 in west + [(2.256, 15.433), (18.588, 25.837)]:
            rough_fence(b, [x0, y], [x1, y], ceil((x1 - x0) / 2.82))
    for x in [-23.64, 23.64]:
        if x > 0:
            rough_fence(b, [x, -21.975], [x, -12.698], 6)
        rough_fence(b, [x, -5.24], [x, 25.21], 13)
    rough_fence(b, [-24.0, 25.21], [24.0, 25.21], 19)
    # Each rail terminates at the wall of the adjacent building.
    rough_fence(b, [-20.737, -23.8], [-10.486, -23.8], 5)
    with craft(9943):
        rough_fence(b, [-3.71, -23.8], [9.18, -23.8], 6)
        rough_fence(b, [14.46, -23.8], [17.42, -23.8], 2)
    for x, y, yaw, idx in [(-2.87, -2.16, -0.15, 6), (15.06, -2.76, 0.18, 7)]:
        post = Piece(["Fir square", "Wish bridge"][idx - 6], "Wharves")
        post.box([0, 0, 1.023], [0.135, 0.121, 2.66], oak)
        post.drop([0, 0, 2.384], 0.239, 0.234, 0.123)
        sign(post, 0, -0.132, 1.883, 1.442, idx)
        place(post.name, (x, y, float(floor(x, y)) - 0.036), yaw)
        circle([x, y], 0.163)
    b.consolidate()


def street():
    for j, (x, w, l) in enumerate(spans):
        bridge(x, w, l, j)
    lantern()
    festoons()
    barriers()
