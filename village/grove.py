from mill import *
import timberline
from joinery import wrap, craft, curl, gift_tag, eased, SATIN, drift
from valley import river, tree, parcels, floor, dirt, isopen, bankdist


def crown(a, seg=6):
    return np.stack((np.cos(a), np.sin(a), np.zeros_like(a)), -1)


def bough(b, root, heading, length, width, shade, idx, k=9, curl=0.06, beds=2, slope=0.0):
    h = norm(heading)
    side = norm(np.cross(h, up)) if abs(h[2]) < 0.98 else eye[0]
    if abs(slope) > 0.001:
        side = norm(side * cos(slope) + np.cross(h, side) * sin(slope))
    u = np.linspace(-0.5, 0.5, 3 if beds > 1 else 2)[None, :, None]
    v = np.linspace(0, 1, beds + 1)[:, None, None]
    p = root + side * (u * width) + h * (v * length) + up * (length * (v * v * curl - np.abs(u) * 0.139))
    p = p + up * (v * np.sin(v * 4.85) * 0.018) * length
    pr = (idx % 2) * 0.5 + 0.25
    ps = 0.5 * (1 - idx // 2)
    uv = np.concatenate([pr + u * 0.495 + v * 0, ps + 0.003 + v * 0.494 + u * 0], axis=2)
    col = np.broadcast_to(C(shade), p.shape) * (0.66 + 0.38 * v)
    n = norm(np.broadcast_to(h * 0.52 + up * 0.86, p.shape) + side * u * 0.94)
    b.grid(p, col, k, False, True, n, uv)


def spray(b, p, q, w, frac=1.0, seed=2):
    d = norm(q - p)
    side = norm(np.cross(up, d))
    other = np.cross(d, side)
    for a in range(seed):
        phi = tau * (a / seed) + 0.68
        direction = d + side * sin(phi) * 0.33 + other * cos(phi) * 0.29
        bough(b, p, direction, np.linalg.norm(q - p), w, "a8bbab", pick([0, 1, 1]), 21, 0.04, 1, phi)


def garland(b, path, width=0.23, balls=True, lighted=True):
    path = A(path)
    total = np.linalg.norm(np.diff(path, axis=0), axis=-1).sum()
    b.tube(path, width * 0.079, "1e362f", 3, 6, cap=False)
    steps = max(3, round(total / (width * 0.14)))
    curve = fcurve(path, np.linspace(0, 1, steps + 1))
    for j, (p, q) in enumerate(zip(curve, curve[1:])):
        d = norm(q - p)
        axis = norm(np.cross([0.13, 0.14, 1.0], d))
        n = norm(np.cross(d, axis))
        th = j * 2.39
        vec = n * cos(th) + axis * sin(th)
        bough(
            b, p, d + vec * 0.82, width * 1.25, width * 1.29, "acbfa4", pick([0, 0, 1, 2]), 21, 0.05, 1, th
        )
        if balls and j % 8 == 4:
            b.orb(p + front * width * 0.447, (width * 0.164,) * 3, pick([gold, red, "b72924"]), 6, 7, 5)
        if lighted and j % 5 == 1:
            b.orb(p + front * width * 0.439, [width * 0.082] * 3, "ffb555", 12, 6, 4)


def wreath(b, p, rad):
    a = np.linspace(0, tau, 28)
    q = p + np.stack([rad * np.sin(a), a * 0, rad * np.cos(a)], axis=-1)
    garland(b, q, 0.54 * rad, True)
    bow(b, A(p) + [0, -0.22 * rad, -rad + 0.058], rad * 0.79)


def bow(b, p, w, c="bd2928"):
    from joinery import satin

    satin(b, p, w, c)


def spire(b, p, ro, col="ffcb62", n=5, sz=0.27, depth=0.31, kind=16):
    p = A(p)
    aa = np.arange(n * 2) * tau / (2 * n)
    q = ro * np.where(np.arange(2 * n) % 2 == 0, 1.0, sz)
    edge = np.stack([q * np.sin(aa), aa * 0, q * np.cos(aa)], axis=-1)
    for sign in (-1, 1):
        for j in range(len(aa)):
            color = tint(col, 1.0 if j % 2 == 0 else 0.79)
            b.tri(p + edge[j - 1], p + edge[j], p + [0, ro * sign * depth, 0], color, kind)


def pine(name, h, width, many=1.0, ritual=False):
    b = Piece(name, "Winter forest")
    b.lathe(
        (0, 0, -0.14 * h),
        [(0, 0.029 * h), (0.61 * h, h * 0.022), (1.026 * h, h * 0.008), (1.119 * h, h * 0.0035)],
        "4c352d",
        1,
        12,
    )
    levels = 19 if ritual else (12 if many > 0.75 else 10)
    phase = rnd(0, tau)
    for j in range(levels):
        t = j / (levels - 0.25)
        radius = width * (1.0 - t) ** 0.77 * (1.0 - max(0.0, (0.14 - t) * 1.1))
        count = int((17 if ritual else 13) - 3 * t)
        zz = h * ((0.224 + 0.756 * t) if ritual else (0.127 + 0.842 * t))
        for i in range(count):
            ang = tau * i / count + phase + float(rnd(-0.07, 0.07))
            a = np.array([cos(ang), sin(ang), 0.0])
            side = np.array([-a[1], a[0], 0.0])
            length = radius * rnd(0.81, 1.073)
            start = A([0.0, 0.0, zz + rnd(-0.018, 0.018) * h])
            h1 = (0.41 if ritual else 0.31) + rnd(-0.19, 0.15) - 0.92 * t**3
            tip = start + a * length - up * length * h1
            mid = (start + tip) * 0.5 - up * length * 0.117
            timberline.load(b, start, tip, side, h, i, j, ritual)
            q = np.array([start, mid, tip])
            tint0 = rnd(0.82, 1.03) * (0.84 + 0.19 * t)
            if ritual or many >= 0.85:
                b.tube(q, [0.016 * h * 0.58, 0.011 * h * 0.4, 0.0032 * h], "302c23", 1, 4, cap=False)
            shade = tint("accbb7", tint0)
            idx = pick([0, 0, 1, 1, 1, 2]) if ritual else pick([1, 2, 2, 2, 3, 3])
            bough(
                b,
                start,
                tip - start - up * (0.2 * length),
                length * 1.19,
                (1.13 if ritual else 1.67) * length,
                shade,
                idx,
                9,
                0.17,
                3 if ritual else 2,
            )
            n = max(1, int((4.91 if ritual else (2.9 if many > 0.8 else 0.99)) * many * (1 - 0.37 * t)))
            for k in range(n):
                v = (k + 0.52) / n * 0.82 + 0.07
                root = fcurve(q, np.array([v]))[0]
                for s in [-1, 1]:
                    axis = norm(a * 1.07 + side * rnd(0.57, 1.25) * s + up * (-h1 + rnd(-0.31, 0.38)))
                    l = length * (1.0 - v * 0.75) * rnd(0.4, 0.8)
                    bough(
                        b,
                        root,
                        axis,
                        l,
                        l * 1.24,
                        shade,
                        pick([idx, idx, 1, 2, 3]),
                        9,
                        rnd(0.01, 0.26),
                        2 if ritual else 1,
                        s * rnd(0.38, 1.12),
                    )
                    if ritual and k % 2 == 0:
                        bough(
                            b,
                            root,
                            axis + [0, 0, -0.42],
                            l,
                            l * 0.81,
                            tint(shade, 0.86),
                            0,
                            9,
                            0.08,
                            1,
                            -0.28,
                        )
            if ritual:
                bough(
                    b,
                    mid,
                    a + up * rnd(-0.58, 0.08),
                    0.65 * length,
                    0.48 * length,
                    "b4c9ad",
                    idx,
                    9,
                    0.14,
                    2,
                    rnd(-0.8, 0.8),
                )
        phase += 1.732
    if not ritual:
        with craft(932 + int(width * 131.0)):
            for layer in range(4):
                for k in range(7):
                    theta = tau * (k + 0.23 * layer) / 7.0
                    start = up * (0.776 + 0.061 * layer)
                    length = 0.117 - 0.013 * layer
                    axis = A([cos(theta), sin(theta), 0.367 + layer * 0.213])
                    bough(b, start, axis, length, length * 1.142, "acc7ac", k % 3, 9, 0.096, 2, theta)
                    b.tube(
                        [start, start + norm(axis) * length * 0.72], [0.004, 0.0002], oak, 1, 4, cap=False
                    )
    for j in range(7):
        bough(
            b,
            [0, 0, h * 0.904],
            [0.17 * sin(j * 1.81), 0.17 * cos(j * 1.81), 1],
            h * 0.11,
            h * 0.068,
            "c0d2b9",
            pick([1, 2, 3]),
            9,
            0.0,
            2,
            j * 0.43,
        )
    b.consolidate()
    return b


def parcels_under(b, p, d, main, tape, yaw):
    h = d[2]
    w = d[0]
    depth = d[1]
    sub = Piece("Wrap")
    wrap(sub, [0, 0, h * 0.49], d, main)
    wrap(sub, [0, 0, h * 0.941], [w + 0.025, depth + 0.025, h * 0.16], tint(main, 1.13))
    eased(sub, [0, 0, h * 0.52], [w * 0.144, depth + 0.033, h * 1.048], tape, SATIN, rad=0.002)
    eased(sub, [0, 0, h * 0.52], [w + 0.033, depth * 0.14, h * 1.063], tape, SATIN, rad=0.002)
    with craft(int(w * 413 + h * 317)):
        for i in range(5):
            curl(sub, [0, 0, h * 1.075], min(w, depth) * rnd(0.79, 1.16), i * tau / 5, tape)
        sub.orb([0, 0, h * 1.079], min(w, depth) * 0.083, tape, SATIN, 10, 7)
        if min(w, depth) > 0.291:
            gift_tag(sub, [0, 0, h * 1.086], w, depth, h)
    sub.consolidate()
    b.include(sub, p, rz(yaw))
    pieces.pop("Wrap")


def christmas():
    h = 8.5
    width = 2.76
    pine("The star fir", h, width, 1.1, True)
    home = Site([*tree, 0.04])
    home.put("The star fir")
    circle(tree, 3.21)
    b = Piece("December", "Market square")
    home.put("December")
    s = Piece("Polaris", "Market square")
    home.put("Polaris")
    for j in range(3):
        spire(s, [0, 0, h + 0.34], 0.522, "ffd26f", 5, 0.432, 0.316, 26)
        if j == 0:
            for j0 in range(5):
                ang = tau * j0 / 5
                p = np.array([0.471 * sin(ang), 0, h + 0.34 + 0.471 * cos(ang)])
                s.orb(p, 0.047, "fff1aa", 16, 6, 4)
        if j == 0:
            break
    s.tube([[0, 0, h - 0.3], [0, 0, h + 0.13]], 0.038, brass, 6)
    glow(home.pt(0, 0, h + 0.34), 3.7, "ffcb55", 1.0)
    glow(home.pt(0, -0.01, h + 0.34), 1.4, "ffdf7b", 1.22)
    home.light([0, 0, h + 0.29], 1.3, 2.1)

    def spiral(u, delta=0):
        a = tau * (9.1 * u + 0.2) + delta
        z = h * (0.107 + 0.852 * u) + 0.094 * np.sin(5.2 * a)
        rad = width * (1.052 - u) ** 0.835 * (1 - 0.057 * np.cos(4 * a + u * 22))
        x = np.cos(a) * rad
        y = np.sin(a) * rad
        # The lowest turn passes behind the bell housing.
        y += (
            0.986
            * smooth((1.015 - np.abs(x)) / 0.689)
            * smooth((1.985 - z) / 0.486)
            * smooth((-y - 1.093) / 0.48)
        )
        return np.stack([x, y, z], axis=-1)

    strands = spiral(np.linspace(0, 1, 437))
    b.tube(strands, 0.0124, "5e4732", 1, 4, cap=False)
    bulbs = []
    for i, v in enumerate(np.linspace(0.002, 0.999, 517)):
        p = spiral(v)
        diameter = rnd(0.021, 0.036)
        glass = pick(["ffb145", "ffda79", "ffc760", "ffe7bb"])
        bulbs.append([*home.loc(p), diameter, *C(glass)])
        b.orb(p, diameter, glass, 12, 6, 4)
        if i % 7 == 0:
            glow(home.loc(p), 0.29, "ffad51", 0.37)
    world["baubles"] = []
    lights = A(bulbs)
    for i in range(146):
        u = (i + rnd(0, 0.62)) / 155
        p = spiral(u, 2.62)
        scale = rnd(0.048, 0.102) * (1 - 0.34 * u)
        anchor = p * [0.63, 0.63, 1] + [0, 0, 0.343 - 0.233 * u]
        hook = p + [0, 0, scale + 0.092]
        b.tube([anchor, hook, p + [0, 0, scale * 0.87]], [0.018, 0.012, 0.007], "553d28", 1, 5, cap=False)
        bough(b, anchor, hook - anchor, np.linalg.norm(hook - anchor) * 1.01, 0.22, "bdd0b1", 0, 9, 0.01, 2)
        if i % 11 == 0:
            spire(b, p, 0.141, "ffdd84", 6, 0.44, 0.36, 6)
        else:
            b.orb(p, scale, pick(["ba2125", "d33428", "912027", "eeae49", "e6ae56", "954325"]), 6, 19, 12)
            order = np.argsort(np.linalg.norm(lights[:, :3] - home.loc(p), axis=1))
            b.parts[-1][2][:] = [-10.0 - len(world["baubles"]), scale]
            world["baubles"].append(lights[order[:9]].round(4))
            b.tube([p + [0, 0, scale * 0.88], p + [0, 0, scale + 0.044]], scale * 0.23, "d0a669", 6, 6)
    for i in range(19):
        a = i * 2.39
        t = i / 20
        t0 = width * (1 - t * 0.88) * 0.856
        home.light([t0 * cos(a), t0 * sin(a), h * (0.113 + 0.81 * t)], 0.32, 2.61, "ffae3e")
    for j in range(23):
        a = j * tau / 23
        p = np.array([cos(a) * 2.01, sin(a) * 2.01, 0.087])
        w = rnd(0.25, 0.68)
        color = pick(["7e2f26", "22776a", "ac3432", "dda65a", "d6a762", "234a4d", "832328"])
        parcels_under(
            b,
            p,
            [w, rnd(0.32, 0.54), rnd(0.22, 0.53)],
            color,
            cream if color[0] != "d" else red,
            rnd(0, pi),
        )
    with craft(939):
        for j in range(7):
            a = tau * (j + 0.41) / 7
            home.light([2.17 * cos(a), 2.17 * sin(a), 0.936 + rnd(-0.147, 0.112)], 0.363, 2.411, "ffbe69")
            glow(home.pt(2.061 * cos(a), 2.061 * sin(a), 0.753), 0.675, "fcbd58", 0.114)
    # A brass bell on a fir-trimmed arch at hand level.
    p = A([0, -2.36, 0])
    for sign in [-1, 1]:
        b.box(p + [sign * 0.516, 0, 0.776], [0.105, 0.153, 1.552], tar)
        b.box(p + [sign * 0.516, 0, 0.203], [0.194, 0.229, 0.37], oak)
        b.box(p + [sign * 0.516, 0, 1.43], [0.134, 0.164, 0.042], gold, 6)
    b.box(p + [0, 0, 1.61], [1.37, 0.19, 0.15], oak)
    drift(b, p + [0, 0, 1.704], 1.46, 0.267, 0.117, 21, 11)
    garland(b, p + np.array([[-0.69, -0.118, 1.665], [0, -0.118, 1.57], [0.69, -0.118, 1.665]]), 0.145)
    bell = Piece("Calling bell", "Market square", False, True)
    home.put("Calling bell", p + [0, 0, 1.506])
    bell.lathe(
        (0, 0, 0),
        [
            (-0.398, 0.01),
            (-0.398, 0.211),
            (-0.384, 0.273),
            (-0.348, 0.269),
            (-0.325, 0.228),
            (-0.304, 0.219),
            (-0.245, 0.174),
            (-0.094, 0.14),
            (-0.068, 0.112),
            (-0.044, 0.051),
            (-0.001, 0.032),
        ],
        gold,
        6,
        42,
    )
    for z, rad in [(-0.354, 0.277), (-0.304, 0.222), (-0.218, 0.17), (-0.149, 0.159), (-0.104, 0.15)]:
        bell.lathe([0, 0, z], [(-0.011, rad * 0.94), (0, rad), (0.011, rad * 0.96)], brass, 6, 42)
    with craft(351):
        for j in range(27):
            alpha = j * tau / 27.0
            q = rz(alpha)
            center = q @ [0, -0.1805, -0.232]
            bell.orb(
                center, [0.012, 0.003, 0.018], tint("995520", rnd(0.796, 1.104)), 6, 7, 5, q @ rx(0.421)
            )
        bell.lathe(
            (0, 0, -0.38),
            [(-0.013, 0.002), (0.012, 0.223), (0.018, 0.218), (0.022, 0.001)],
            "4e2719",
            6,
            42,
        )
        bell.orb((0, 0, -0.413), 0.057, brass, 6, 14, 9)
    bell.tube([[0, 0, -0.346], [0, 0, -0.637]], 0.014, "bf4227", 22)
    bell.orb([0, 0, -0.622], 0.061, red, 22)
    home.light((0, -2.93, 1.74), 0.38, 1.86)
    home.hotspot("bell", (0, -2.43, 1.167), 3.29, (0.09, -5.27, 0.0))
    b.consolidate()


def forest():
    for i in range(3):
        pine("Spruce %d" % i, 1.0, [0.314, 0.249, 0.286][i], 0.75 if i == 0 else 0.95)
    for i in range(2):
        pine("Sapling %d" % i, 1.0, [0.273, 0.34][i], 0.48)
    for i in range(3):
        b = Piece("Timberline %d" % i, "Winter forest")
        for j in range(9):
            t = j / 9
            a = rnd(0, tau) + np.arange(19)[None, :] * tau / 19
            f = np.array([0.0, 0.62, 1.0])[:, None]
            rad = (
                (0.24 - 0.176 * t) * np.array([1.0, 0.51, 0.02])[:, None] * rng.uniform(0.68, 1.21, (3, 19))
            )
            z = -0.042 + t * 0.82 + f * (0.36 - t * 0.18) + rng.uniform(-0.041, 0.033, (3, 19))
            timberline.tier(b, j, a, rad, z, i, bough)
        b.consolidate()

    def plant(x, y, h, i=None):
        if i is None:
            i = r.randrange(3)
        s = "Spruce %d" % i if h > 4.1 else "Sapling %d" % (i % 2)
        place(s, (x, y, float(floor(x, y)) - 0.21), rnd(0, tau), h, 0, rnd(-0.042, 0.042))
        circle((x, y), 0.16 * h + 0.024)

    for x, y, h in [
        (-3.93, -13.68, 6.76),
        (4.16, -14.5, 6.23),
        (-6.07, -14.18, 4.2),
        (6.79, -13.93, 3.8),
        (-5.22, -2.524, 6.46),
        (5.16, -0.87, 4.2),
        (-5.75, 9.52, 4.9),
        (5.94, 15.77, 6.5),
        (7.22, 15.69, 3.1),
        (-9.8, 14.68, 7.92),
        (-11.0, 14.64, 4.0),
        (1.95, 19.0, 6.54),
        (15.44, 6.0, 5.1),
        (20.0, -2.0, 7.14),
        (-18.24, -1.0, 8.78),
        (2.58, -21.5, 5.3),
    ]:
        if isopen(x, y, 0.19 * h):
            plant(x, y, h)
    for i in range(390):
        x = rnd(-29, 29)
        y = rnd(-27, 29)
        h = rnd(3.21, 9.71)
        if abs(x) < 14 and y < 19 and y > -21:
            continue
        if (
            bankdist(x, y) < 1.17
            or dirt(x, y) < 1.41
            or not isopen(x, y, h * 0.203)
            or min((x - 17) ** 2, (x) ** 2) < 10
            and abs(y - river) < 10.0
        ):
            continue
        plant(x, y, h)
        if sum(len(g.copies) for n, g in pieces.items() if n.startswith(("Spruce ", "Sapling "))) > 54:
            break
    for i in range(410):
        a = tau * i / 410
        d = rnd(31.5, 55)
        x = cos(a) * d
        y = sin(a) * d
        if abs(y - river) < 4.4 and d < 40.0:
            continue
        h = rnd(4.5, 14.4)
        z = float(floor(x, y)) if max(abs(x), abs(y)) < 36 else (d - 36) * 0.144
        place("Timberline %d" % r.randrange(3), (x, y, z - 1.6), a, h, 0, rnd(-0.05, 0.05))
