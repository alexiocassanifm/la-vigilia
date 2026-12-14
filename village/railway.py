"""The Northbound line. Distances refer to the centreline at rail height."""

from mill import *
from functools import lru_cache

# Narrow gauge curves are joined with a periodic cubic spline.
# A common distance coordinate is used by the sleepers, drive gear and bogies.
route = [
    (-18.138, 2.4, 0.613),
    (-17.166, 8.336, 0.909),
    (-20.114, 12.591, 1.591),
    (-25.29, 13.474, 2.671),
    (-28.706, 17.101, 3.703),
    (-30.118, 22.654, 4.896),
    (-29.611, 27.427, 6.009),
    (-23.741, 31.493, 7.394),
    (-15.27, 34.019, 8.601),
    (-7.503, 34.069, 9.221),
    (-0.42, 33.861, 9.424),
    (7.22, 34.35, 9.167),
    (14.33, 32.226, 8.707),
    (21.64, 30.403, 8.121),
    (28.119, 26.213, 7.443),
    (29.419, 20.777, 6.491),
    (26.215, 15.284, 5.475),
    (21.123, 10.712, 4.739),
    (18.738, 6.039, 4.314),
    (18.844, 1.026, 4.189),
    (19.926, -3.326, 4.017),
    (23.362, -8.554, 3.733),
    (26.428, -13.798, 3.928),
    (28.122, -19.742, 4.773),
    (27.614, -25.118, 5.839),
    (22.216, -29.112, 6.972),
    (15.324, -30.457, 7.889),
    (10.13, -32.786, 8.263),
    (5.09, -34.533, 8.144),
    (-1.36, -34.514, 7.58),
    (-7.53, -33.278, 6.656),
    (-13.714, -31.64, 5.464),
    (-18.942, -27.91, 4.104),
    (-23.257, -23.233, 2.828),
    (-24.084, -16.68, 1.864),
    (-21.526, -11.72, 1.293),
    (-18.371, -7.296, 0.877),
    (-18.071, -3.45, 0.617),
]


@lru_cache(maxsize=1)
def path():
    p = A(route)
    a = np.roll(p, 1, axis=0)
    b = p
    c = np.roll(p, -1, axis=0)
    d = np.roll(p, -2, axis=0)
    t = np.arange(128)[None, :, None] / 128
    q = (
        ((1 - t) ** 3) * a[:, None]
        + (4 - 6 * t * t + 3 * t**3) * b[:, None]
        + (1 + 3 * t + 3 * t * t - 3 * t**3) * c[:, None]
        + (t**3) * d[:, None]
    ) / 6
    q = q.reshape(-1, 3)
    q = np.concatenate([q, q[:1]])
    u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    return q, u


def length():
    return path()[1][-1]


def pos(s):
    q, u = path()
    s = np.mod(s, u[-1])
    return np.stack([np.interp(s, u, a) for a in q.T], axis=-1)


def frame(s):
    o = pos(s)
    f = norm(pos(A(s) + 0.128) - pos(A(s) - 0.128))
    left = norm(np.cross(up, f))
    top = np.cross(f, left)
    return o, f, left, top


def line(s, side=0, z=0):
    p, f, l, t = frame(s)
    return p + l * A(side)[..., None] + t * A(z)[..., None]


from valley import floor as ground
from joinery import craft, eased, bolt, ring, drift, SASH, GNEISS
from grove import bow, garland, wreath, spire, parcels_under

group = "Alpine railway"
pine = "15534b"
ruby = "a22224"
creamwood = "edc77e"
chestnut = "783e26"
slate = "383840"
wheelrim = "a69e8a"
motor = "1e222b"
width = 0.842
duration = 62
prefix = "Northbound / "


def cuttings():
    # Keep the trunk, its collision hull and the snow shed by the branches together.
    center = pos(np.arange(0, length(), 0.175))
    debris = A(world["dust"])
    lost = []
    for name, p in pieces.items():
        if not name.startswith(("Spruce ", "Sapling ", "Timberline ")):
            continue
        keep = []
        for entry in p.copies:
            x, y, z, yaw, sx, sy, h, pitch, roll = entry
            delta = np.sum((center[:, :2] - [x, y]) ** 2, axis=1)
            near = delta.argmin()
            limit = max(0.0, 1.0 - max(0.0, center[near, 2] - 0.56 - z) / h)
            if (
                delta[near] < (1.28 + h * (0.357 * limit**0.72 + 0.038)) ** 2
                and center[near, 2] - z < 1.17 * h + 0.5
            ):
                lost.append((x, y, h))
            else:
                keep.append(entry)
        p.copies = keep
    for x, y, h in lost:
        world["circles"] = [c for c in world["circles"] if hypot(c[0] - x, c[1] - y) > 0.006]
        debris = debris[np.sum((debris[:, :2] - [x, y]) ** 2, axis=1) > (h * 0.378) ** 2]
    world["dust"] = debris


def section(b, P, L, T, profile, c, k, rev=False):
    a, d = A(profile).T
    v = P[:, None] + L[:, None] * a[None, :, None] + T[:, None] * d[None, :, None]
    u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1))]
    y = np.r_[0, np.cumsum(np.hypot(np.diff(a), np.diff(d)))]
    b.grid(v, c, k, rev=rev, uv=np.stack(np.broadcast_arrays(u[:, None] * 0.51, y[None, :] * 0.81), -1))


def causeway():
    # The railhead, web and foot have separate edges for their highlights.
    count = 522
    for portion in range(18):
        b = Piece(prefix + "Way %02d" % portion, group, True)
        start = length() * portion / 18
        end = length() * (portion + 1) / 18
        u = np.linspace(start, end, 53)
        p, f, l, t = frame(u)
        section(
            b,
            p,
            l,
            t,
            [(1.031, -0.423), (1.031, -0.177), (-1.031, -0.177), (-1.031, -0.423), (1.031, -0.423)],
            "392c2b",
            1,
        )
        for side in (-1, 1):
            n = l * side

            def extrude(profile, c, k):
                section(b, p, n, t, profile, c, k, side < 0)

            x = width * 0.5
            extrude(
                [
                    (x + 0.068, -0.087),
                    (x + 0.062, -0.069),
                    (x + 0.018, -0.064),
                    (x + 0.018, -0.044),
                    (x + 0.041, -0.039),
                    (x + 0.041, -0.014),
                    (x - 0.041, -0.014),
                    (x - 0.041, -0.039),
                    (x - 0.018, -0.044),
                    (x - 0.018, -0.064),
                    (x - 0.061, -0.069),
                    (x - 0.068, -0.087),
                ],
                "605457",
                7,
            )
            extrude(
                [
                    (x + 0.041, -0.02),
                    (x + 0.038, -0.004),
                    (x + 0.031, 0),
                    (x - 0.031, 0),
                    (x - 0.039, -0.005),
                    (x - 0.041, -0.02),
                ],
                "c2c0b9",
                7,
            )
            extrude([(1.057, -0.403), (1.057, -0.339), (1.011, -0.339)], "ac7953", 6)
            extrude([(1.072, -0.272), (1.072, -0.114), (0.848, -0.114), (0.848, -0.227)], "574138", 1)
            q = np.stack(
                [
                    p
                    + n * d
                    + t
                    * (a + (0.017 * np.sin(3.1 * u + side) + 0.013 * np.sin(6.11 * u + side))[:, None] * m)
                    for d, a, m in [
                        (1.088, -0.192, 0.21),
                        (1.102, -0.108, 0.63),
                        (1.039, -0.052, 1.0),
                        (0.881, -0.037, 1.0),
                        (0.721, -0.091, 0.75),
                        (0.68, -0.19, 0.28),
                    ]
                ],
                axis=1,
            )
            b.grid(q, snow, 2, rev=side < 0)
        increments = (np.arange(29) + 29 * portion + 0.5) * length() / count
        pp, ff, ll, tt = frame(increments)
        for center, direction, side, top in zip(pp, ff, ll, tt):
            basis = np.stack([direction, side, top], 1)
            b.box(center - top * 0.137, [rnd(0.187, 0.211), 1.54, 0.103], lift(oak, 0.76, 1.18), 1, basis)
            for sign in (-1, 1):
                b.box(center + side * sign * 0.516 - top * 0.074, [0.067, 0.06, 0.044], "915a36", 7, basis)
        for j, k in enumerate(u[2:-1:6]):
            o, fd, lf, tp = frame(k)
            if o[2] - float(ground(*o[:2])) < 2.8 and abs(o[0]) < 25 and abs(o[1]) < 26:
                wall(o, 1.64, 2.127, atan2(fd[1], fd[0]))
            if not (7.5 < k < 223):
                continue
            for sign in (-1, 1):
                # Waist-high cast iron parapets on both river crossings.
                height = 0.677 if 120 < k < 138 or 211 < k < 223 else 0.358
                a = line(k, 1.018 * sign, -0.124)
                c = a + up * (height + 0.11)
                b.beam(a, c, 0.086, 0.084, "482e28")
                b.box(c, [0.122, 0.12, 0.064], brass, 6)
                b.drop(c + up * 0.037, 0.169, 0.153, 0.079, seg=6)
        for sign in (-1, 1):
            seg = u[(u > 7.6) & (u < 222.9)]
            if len(seg) < 2:
                continue
            height = 0.318 + 0.326 * (
                smooth((seg - 118) / 3) * (1 - smooth((seg - 137) / 3)) + smooth((seg - 209) / 3)
            )
            rail = line(seg, 1.018 * sign) + height[:, None] * up
            b.tube(rail, 0.037, "614632", 1, 5, cap=False)
            b.tube(rail + 0.034 * up, 0.022, snow, 2, 5, cap=False)


def abutment(b, u, height=None):
    p, f, l, t = frame(u)
    q = p - up * 0.402
    a = atan2(f[1], f[0])
    h = q[2] - min(-0.122, float(ground(*q[:2])) - 0.489)
    if height is not None:
        h = height
    roof = q - up * 0.067
    b.box(roof, [0.967, 2.137, 0.225], "787071", GNEISS, rz(a))
    b.box(q - up * (h / 2), [0.658, 1.87, h], "545258", GNEISS, rz(a))
    foot = q - up * h
    for z in np.arange(0.281, h - 0.126, 0.327):
        b.box(q - up * z, [0.704, 1.909, 0.287], lift("716866", 0.78, 1.02), GNEISS, rz(a))
    b.box(foot + up * 0.411, [1.011, 2.11, 0.726], "686365", GNEISS, rz(a))
    if abs(q[0]) < 24 and abs(q[1]) < 25:
        wall(q, 0.958, 2.147, a)


def viaduct(points, label):
    b = Piece(prefix + label, group, True)
    for k in points:
        abutment(b, k)
    for a, d in zip(points, points[1:]):
        top = np.linspace(a, d, 39)
        frac = (top - a) / (d - a)
        sag = 1 - np.sqrt(np.maximum(0.0, 1 - (2 * frac - 1) ** 2))
        scale = min(1.42 if a == 111 else 2.61, 0.417 * (d - a), min(pos(a)[2], pos(d)[2]) - 0.27)
        low = -0.78 - sag * scale
        q = line(top, 0, low)
        for s in (-1, 1):
            m = line(top, 0.91 * s, low)
            r = line(top, 0.91 * s, -0.39)
            b.grid(np.stack([m, r], 1), "7d726a", GNEISS, rev=s < 0)
            for k in range(0, len(top) - 1, 2):
                t = top[k : k + 3]
                q1 = line(t, s * 0.96, low[k : k + 3] - 0.03)
                keystone = 0.061 if k == 18 else 0
                q2 = line(t, s * 0.96, low[k : k + 3] + 0.246 + keystone)
                color = lift("988372", 0.82, 1.13) if not keystone else creamwood
                b.grid(np.stack([q1, q2], 1), color, GNEISS, rev=s < 0)
                b.grid(
                    np.stack([line(t, s * 0.89, low[k : k + 3] - 0.031), q1], 1), color, GNEISS, rev=s < 0
                )
            lamp = line((a + d) * 0.5, s * 0.966, -0.618)
            b.orb(lamp, 0.072, "ffeac1", 12, 7, 5)
            glow(lamp + up * 0.044, 0.438, "ffb65c", 0.36)
        b.grid(np.stack([line(top, -0.911, low), line(top, 0.911, low)], 1), "574742", GNEISS)
        source(q[len(q) // 2] - up * 0.28, 1.38, 4.22, "ffac55")


def trestles():
    for k, (a, c, n) in enumerate(
        [
            (6.5, 26, 6),
            (26, 60, 8),
            (60, 101, 9),
            (101, 111, 3),
            (140, 168, 7),
            (168, 197, 7),
            (197, 211, 4),
            (211, length() - 6.995, 4),
        ]
    ):
        b = Piece(prefix + "Trestles %02d" % k, group, True)
        prev = None
        for u in np.linspace(a, c, n + 1):
            p, f, l, t = frame(u)
            angle = atan2(f[1], f[0])
            r = rz(angle)
            q = p - 0.433 * up
            h = q[2] - min(-0.18, float(ground(*q[:2])) - 0.54)
            # Piled rock footings and cross-braced A-frames.
            b.box(q, [0.53, 2.182, 0.226], "5e382d", 1, r)
            for s in (-1, 1):
                foot = q - h * up + l * s * 0.881
                tip = q + l * s * 0.653
                b.box(foot + up * 0.137, [0.784, 0.613, 0.637], "736865", GNEISS, r)
                b.beam(foot, tip, 0.244, 0.268, "522e21", 1, f)
                b.beam(foot, tip - 1.304 * s * l, 0.133, 0.122, "784130", 1, f)
                b.box(tip - up * 0.178, [0.294, 0.346, 0.163], "4e5357", 7, r)
                if h > 2.34:
                    b.beam(tip - up * (h * 0.473), tip + 1.411 * f, 0.211, 0.207, "75402e")
                    b.beam(tip - up * (h * 0.473), tip - 1.411 * f, 0.211, 0.207, "75402e")
                if prev is not None:
                    pp, pl, ph = prev
                    b.beam(tip - 0.036 * up, pp + pl * s * 0.653 - 0.036 * up, 0.22, 0.266, "51352d")
                    if min(ph, h) > 1.65:
                        b.beam(
                            tip - 0.214 * up, pp + pl * s * 0.881 - up * (ph - 0.27), 0.184, 0.176, "653b2c"
                        )
                        b.beam(foot + 0.27 * up, pp + pl * s * 0.653 - up * 0.214, 0.184, 0.176, "754230")
                if abs(q[0]) < 24 and abs(q[1]) < 25:
                    circle(foot, 0.363)
            prev = (q, l, h)
    viaduct([111, 121.43, 124.51, 129.36, 134.11, 140], "Stone arches")
    for a, d in [(-7.09, 6.51)]:
        u = np.linspace(a, d, 24)
        p, f, l, t = frame(u)
        b = Piece(prefix + "Embankment", group, True)
        for sign in (-1, 1):
            q = line(u, 0.968 * sign, -0.403)
            b.grid(np.stack([q - up * 1.16, q], 1), "735c51", GNEISS, rev=sign < 0)
            for j in range(len(u) - 1):
                b.beam(
                    q[j] - 0.127 * up,
                    q[j + 1] - 0.127 * up,
                    0.082,
                    0.199,
                    lift("856b59", 0.68, 1.06),
                    GNEISS,
                )


def lamps():
    b = Piece(prefix + "Lanterns", group, True)
    for k in [
        10.68,
        17.4,
        26.8,
        36,
        47,
        56.2,
        66.1,
        74.9,
        85.2,
        95.3,
        104.7,
        111,
        116.3,
        122.4,
        127.6,
        134.11,
        140,
        151,
        160,
        169,
        179,
        187.5,
        204,
        211,
        217.2,
        224.93,
    ]:
        side = (
            1
            if (k in {10.68, 17.4, 26.8, 47, 66.1, 85.2, 111, 122.4, 151, 169, 187.5, 204, 217.2, 224.93})
            else -1
        )
        o, f, l, t = frame(k)
        a = atan2(f[1], f[0])
        base = o + l * side * 1.105
        b.box(base - up * 0.27, [0.24, 0.381, 0.176], tar, 1, rz(a))
        b.lathe(
            base,
            [(-0.33, 0.092), (0.06, 0.099), (0.21, 0.054), (1.19, 0.041), (1.25, 0.094), (1.32, 0.104)],
            iron,
            7,
            9,
        )
        for z, radius in [(0.05, 0.103), (0.228, 0.072), (1.13, 0.061), (1.226, 0.115)]:
            b.lathe(base, [(z - 0.017, radius), (z + 0.026, radius)], brass, 6, 9)
        point = base + up * 1.419
        b.lathe(point, [(-0.151, 0.131), (0.131, 0.178)], "ffcd7a", 4, 6)
        for a1 in np.arange(6) * tau / 6:
            v = A([cos(a1), sin(a1), 0])
            b.beam(point + 0.131 * v - 0.154 * up, point + 0.179 * v + 0.131 * up, 0.022, 0.021, iron, 7)
        b.lathe(
            point, [(0.127, 0.211), (0.16, 0.211), (0.258, 0.065), (0.306, 0.047), (0.308, 0.0)], iron, 7, 6
        )
        b.drop(point + up * 0.215, 0.498, 0.459, 0.164, seg=9)
        glow(point, 0.625, "ffad4a", 0.64)
        source(point - up * 0.07, 1.58, 4.24, "ffbf70")


def gallery():
    # A two-bay avalanche gallery opens onto the moonlit side of the valley.
    b = Piece(prefix + "Snow shed", group, True)
    u = np.linspace(190.8, 201.6, 57)
    p, f, l, t = frame(u)
    for sg in (-1, 1):

        def run(points, c, k):
            section(b, p, l * sg, t, points, c, k, sg == -1)

        run([(1.611, 2.833), (1.611, 2.966), (0.016, 3.717), (-0.009, 3.596)], "452728", 1)
        run([(1.611, 2.833), (-0.009, 3.596)], "8f4e2c", 1)
        run([(1.683, 2.919), (1.696, 3.011), (1.62, 3.13), (0.214, 3.801), (-0.019, 3.869)], snow, 2)
        run([(1.29, 2.803), (1.29, 3.28), (1.131, 3.207), (1.131, 2.803), (1.29, 2.803)], "95392b", 1)
        run([(1.306, -0.423), (1.306, -0.111), (0.914, -0.111), (0.914, -0.423), (1.306, -0.423)], tar, 1)
    for j, d in enumerate(u[::8]):
        o, v, lf, top = frame(d)
        R = np.stack([v, lf, top], 1)

        def local(a, h):
            return o + lf * a + top * h

        b.box(local(0, 2.952), [0.198, 2.811, 0.214], chestnut, 1, R)
        for sg in (-1, 1):
            b.box(local(sg * 1.219, 1.411), [0.184, 0.198, 3.241], ruby, 1, R)
            for h in (0.18, 0.287, 2.398, 2.57):
                b.box(local(sg * 1.219, h), [0.222, 0.235, 0.058], brass, 6, R)
            b.beam(local(sg * 1.26, 2.38), local(sg * 0.647, 2.915), 0.126, 0.113, oak)
            b.beam(local(sg * 1.664, 2.896), local(0, 3.681), 0.242, 0.119, tar)
        if j in (0, 7):
            b.box(local(0, 3.214), [0.158, 1.424, 0.436], "4c291f", 1, R)
            p0 = local(0, 3.217) + v * (-0.098 if not j else 0.098)
            sub = Piece("Gallery rosette")
            spire(sub, [0, 0, 0], 0.335, "ffdf99", 8, 0.37, 0.11)
            b.include(sub, p0, R @ rz(pi / 2))
            pieces.pop(sub.name)
            glow(p0, 0.91, "ffaa55", 0.47)
        if j % 2 == 0:
            source(local(0, 2.674), 2.0, 3.721, "ffc37e")
    for sg in (-1, 1):
        m = np.linspace(190.8, 201.6, 57)
        curve = line(m, sg * 1.131, 2.771 - 0.191 * np.abs(np.sin((m - 190.8) / 10.8 * pi * 7)))
        b.tube(curve, 0.013, tar, 1, 5, cap=False)
        for i, point in enumerate(curve):
            b.orb(point - up * 0.046, 0.044, "ffbd5e" if i % 2 else "ffedb7", 12, 6, 4)
            if i % 3 == 0:
                glow(point, 0.22, "ffbe5e", 0.36)


def suitcase(b, p, w, d, h, c, yaw):
    local = Piece("Valise")
    eased(local, [0, 0, h * 0.5], [w, d, h], c, 1, rad=0.032)
    eased(local, [0, 0, h * 0.799], [w + 0.012, d + 0.016, 0.041], "481f1f", 1, rad=0.009)
    for s in (-1, 1):
        x = w * 0.336 * s
        eased(local, [x, 0, h * 0.511], [0.048, d + 0.031, h + 0.011], "4e2d24", 1, rad=0.008)
        eased(local, [x, -0.521 * d - 0.014, h * 0.762], [0.069, 0.023, 0.082], gold, 6, rad=0.006)
        for z in [0.023, h - 0.023]:
            eased(local, [w * 0.463 * s, 0, z], [0.054, d + 0.023, 0.058], "c58536", 6, rad=0.014)
    local.tube(
        [[-0.082, 0, h], [-0.074, 0, h + 0.053], [0.073, 0, h + 0.053], [0.082, 0, h]],
        0.016,
        "372725",
        1,
        9,
    )
    b.include(local, p, rz(yaw))
    pieces.pop(local.name)


def timepiece(b, p, radius):
    scale = radius / 0.313
    face = Piece("Station clock")
    face.lathe(
        (0, 0, 0),
        [(-0.033, 0.001), (-0.033, 0.312), (0.036, 0.325), (0.057, 0.296), (0.057, 0.012)],
        "635349",
        7,
        48,
        rx(pi * 0.5),
    )
    ring(face, [0, -0.045, 0], 0.304, 0.027, gold, 6, 48)
    face.lathe(
        (0, -0.063, 0), [(-0.006, 0.288), (0.003, 0.289), (0.003, 0)], "ead2a3", 61, 44, rx(pi * 0.5)
    )
    for j in range(60):
        d = A([sin(j * tau / 60), 0, cos(j * tau / 60)])
        face.beam(
            0.269 * d + front * 0.069,
            (0.211 if j % 5 == 0 else 0.253) * d + front * 0.069,
            0.013 if j % 5 == 0 else 0.005,
            0.005,
            iron,
            7,
            eye[1],
        )
    for h, v in [(0.176, -0.091), (0.234, -0.837)]:
        d = norm([sin(v), 0, cos(v)])
        face.beam(front * 0.073 - d * 0.045, front * 0.073 + h * d, 0.023, 0.009, iron, 7, eye[1])
    face.orb(front * 0.081, [0.021, 0.013, 0.021], brass, 6)
    b.include(face, p, scale=scale)
    pieces.pop(face.name)


def depot():
    from village import sign

    site = Site([-15.954, 4.736, 0.34], 1.487)
    b = Piece(prefix + "Station", group)
    site.put(b.name)
    site.wall(0, 0, 4.942, 1.047)
    # Platform and stone fascia.
    z = 0.44
    b.box([0, 0, -0.052], [4.91, 0.982, 0.872], "695a54", GNEISS)
    for i, x in enumerate(np.linspace(-2.328, 2.328, 23)):
        b.box([x, 0, 0.382], [0.209, 1.033, 0.116], lift("9b603f", 0.78, 1.11), 1)
    eased(b, [0, -0.53, 0.333], [4.997, 0.113, 0.141], oak, 1, rad=0.013)
    eased(b, [0, -0.587, 0.36], [4.997, 0.016, 0.047], brass, 6, rad=0.006)
    drift(b, [-1.064, -0.467, 0.449], 2.667, 0.28, 0.124)
    drift(b, [2.061, -0.491, 0.445], 0.842, 0.215, 0.091)
    for i in [0, 1]:
        h = (i + 1) * 0.144
        x = 1.301
        b.box([x, -0.726 + i * 0.116, h - 0.104], [1.028, 0.511 - i * 0.192, 0.204], chestnut, 1)
        eased(b, [x, -0.728 + i * 0.116, h], [1.081, 0.524 - i * 0.181, 0.06], oak, 1, rad=0.013)
    site.wall(1.301, -0.751, 1.063, 0.388)
    for x in (-2.137, 2.137):
        for y in (-0.36, 0.39):
            b.box([x, y, 1.433], [0.138, 0.134, 2.178], pine, 1)
            for h in (0.552, 0.806, 2.211, 2.382):
                eased(
                    b,
                    [x, y, h],
                    [0.196, 0.195, 0.063],
                    brass if h in (0.806, 2.211) else ruby,
                    6 if h in (0.806, 2.211) else 29,
                    rad=0.006,
                )
            b.beam([x, y, 1.982], [x - 0.446 * copysign(1, x), y, 2.463], 0.095, 0.109, oak)
        b.box([x, 0, 2.482], [0.168, 1.299, 0.181], oak)
    for y in [-0.381, 0.39]:
        eased(b, [0, y, 2.512], [4.932, 0.131, 0.211], "0d3835", 1, rad=0.016)
        eased(b, [0, y, 2.411], [4.962, 0.162, 0.044], gold, 6, rad=0.005)
    for signum in (-1, 1):
        R = rx(-signum * 0.521)
        b.box([0, 0.319 * signum, 2.757], [5.227, 0.776, 0.139], ruby, 1, R)
        b.box([0, 0.339 * signum, 2.856], [5.304, 0.856, 0.186], snow, 2, R)
        drift(b, [0, 0.729 * signum, 2.646], 5.358, 0.202, 0.193, 25, 11)
        b.box([0, 0.675 * signum, 2.501], [5.282, 0.097, 0.192], pine)
        b.box([0, 0.682 * signum, 2.467], [5.283, 0.122, 0.041], brass, 6)
        for x in (-2.54, 2.54):
            b.beam([x, 0.754 * signum, 2.535], [x, 0, 2.977], 0.136, 0.16, "9f3522")
    drift(b, [0, 0, 3.057], 5.341, 0.49, 0.224, 25, 10)
    path = np.stack(
        [
            np.linspace(-2.192, 2.192, 31),
            np.full(31, -0.744),
            2.431 - 0.22 * np.abs(np.sin(np.linspace(0, pi * 3, 31))),
        ],
        1,
    )
    garland(b, path, 0.147)
    for i in [-2.129, 2.129]:
        bow(b, [i, -0.741, 2.331], 0.268)
    sign(b, 0, -0.819, 2.646, 1.944, 14)
    # End nameboard over the approach from the Weavers.
    sub = Piece("Enamel")
    sign(sub, 0, 0, 0, 1.638, 14)
    for y in (-0.331, 0.331):
        b.box([2.614, y, 2.701], [0.152, 0.061, 0.118], oak)
    b.include(sub, [2.741, -0.015, 2.667], rz(pi * 0.5))
    pieces.pop(sub.name)
    for x in [-1.745, 1.709]:
        b.tube([[x, -0.211, 2.556], [x, -0.211, 2.308]], 0.017, iron, 7)
        site.lamp([x, -0.211, 2.089], 1.92, 4.75, 0.752, 0.808)
    # Oak bench, two hatboxes and suitcases on a wheeled luggage stand.
    for j in range(4):
        eased(b, [-0.799, 0.301 - j * 0.113, 0.906], [2.042, 0.105, 0.069], "9c502a", SASH, rad=0.009)
    for j in range(3):
        eased(
            b,
            [-0.799, 0.329 + j * 0.024, 1.031 + j * 0.139],
            [2.107, 0.065, 0.132],
            lift("964327", 0.83, 1.017),
            SASH,
            rad=0.011,
        )
    for s in (-1, 1):
        x = -0.8 + s * 0.833
        b.box([x, 0.194, 0.675], [0.11, 0.079, 0.468], iron, 7)
        b.box([x, 0.162, 0.831], [0.116, 0.56, 0.117], iron, 7)
        b.tube(
            [[x, -0.096, 0.811], [x, -0.112, 1.083], [x, 0.25, 1.086], [x, 0.348, 1.372]], 0.031, brass, 6
        )
    suitcase(b, [-1.321, 0.052, 0.947], 0.673, 0.388, 0.246, "a9452c", -0.163)
    suitcase(b, [-1.292, 0.038, 1.216], 0.525, 0.311, 0.201, "97582c", 0.057)
    suitcase(b, [-0.511, -0.322, 0.443], 0.636, 0.348, 0.491, pine, -0.104)
    for j in range(2):
        x = 0.341
        h = 0.45 + j * 0.247
        radius = 0.25 - j * 0.038
        p = [x, 0.012, h]
        b.lathe(p, [(0, radius), (0.236, radius), (0.238, 0)], ruby if j else pine, 29, 25)
        b.lathe(p, [(0.19, radius + 0.01), (0.241, radius + 0.011), (0.241, 0)], "c3893e", 6, 25)
        b.lathe(p, [(0.027, radius + 0.006), (0.059, radius + 0.006)], "ebc386", 6, 25)
    for j, x in enumerate([-0.583, 0.636, 1.641]):
        b.box([x, 0.389, 1.401], [0.081, 0.091, 1.983], pine)
    for z in (0.621, 1.636, 2.18):
        b.box([0, 0.408, z], [4.421, 0.09, 0.089], pine)
    timepiece(b, [0.022, 0.315, 1.887], 0.39)
    back = Piece("Platform dial")
    timepiece(back, [0, 0, 0], 0.387)
    b.include(back, [0.022, 0.543, 1.887], rz(pi))
    pieces.pop(back.name)
    wreath(b, [-1.245, 0.294, 1.804], 0.29)
    site.light([0.28, 0.898, 2.18], 0.289, 2.59, "ffaf6b")
    site.light([0.6, -0.93, 2.633], 0.87, 3.91, "ffb15e")
    site.light([3.42, -0.664, 3.073], 0.807, 3.27, "ffaf59")
    activity("station", [-15.792, 6.239, 1.52], 4.74, [-13.339, 9.276, 0.339], 2.354)


def build():
    with craft(645):
        cuttings()
        causeway()
        trestles()
        lamps()
        gallery()
        depot()
        rolling_stock()


# The large driving wheels make an integer number of turns in a complete
# revolution. This also keeps the coupling rods periodic in the film timeline.
consist = [
    ("No 24", 2.842, [(-0.743, 101), (0.102, 101), (0.967, 153)]),
    ("Coal", 1.886, [(-0.556, 144), (0.556, 144)]),
    ("Vista", 3.092, [(-1.037, 142), (1.037, 142)]),
    ("Mail", 2.296, [(-0.731, 144), (0.731, 144)]),
    ("Lantern", 2.711, [(-0.87, 142), (0.87, 142)]),
]


def moving(name):
    b = Piece(prefix + name, group, animated=True)
    place(b.name, [-17.85, 4.52, 0.766])
    return b


def wheelset(name, index, rad, drives):
    b = moving(name + " axle " + str(index))
    b.tube([[0, -0.496, 0], [0, 0.496, 0]], 0.057, iron, 7, 10)
    for s in (-1, 1):
        p = A([0, width * 0.5 * s, 0])
        R = rx(-s * pi * 0.5)
        b.lathe(
            p,
            [
                (-0.086, rad * 0.667),
                (-0.079, rad + 0.026),
                (-0.055, rad + 0.031),
                (-0.039, rad),
                (0.042, rad),
                (0.062, rad * 0.91),
                (0.062, rad * 0.698),
                (0.034, rad * 0.647),
                (-0.086, rad * 0.667),
            ],
            motor,
            7,
            32,
            R,
        )
        b.lathe(
            p,
            [(-0.035, rad + 0.002), (0.041, rad + 0.002), (0.066, rad * 0.94), (0.066, rad * 0.846)],
            wheelrim,
            7,
            32,
            R,
        )
        b.lathe(
            p,
            [(0.065, rad * 0.857), (0.068, rad * 0.839), (0.068, rad * 0.748), (0.065, rad * 0.704)],
            ruby,
            29,
            32,
            R,
        )
        b.lathe(p, [(0.061, rad * 0.83), (0.07, rad * 0.806), (0.07, rad * 0.78)], creamwood, 6, 32, R)
        for i in range(12):
            a = i * tau / 12
            d = rad * 0.773 * A([cos(a), 0, sin(a)])
            b.beam(p, d + p, 0.047, 0.051, ruby, 29, eye[1])
        b.lathe(p, [(-0.052, 0.101), (0.049, 0.103), (0.091, 0.078), (0.092, 0.012)], "831b1b", 29, 18, R)
        b.lathe(p, [(0.072, 0.061), (0.114, 0.05), (0.119, 0.003)], gold, 6, 16, R)
        if drives:
            b.lathe(
                p + [0.164, 0, 0],
                [(0.008, 0.044), (0.163, 0.041), (0.172, 0.028), (0.172, 0.001)],
                brass,
                6,
                12,
                R,
            )
            b.lathe(p + [0.164, 0, 0], [(0.113, 0.036), (0.185, 0.031), (0.185, 0.0)], iron, 7, 7, R)


def shaft(name, d):
    b = moving(name)
    h = 0.467
    b.box([d * 0.5, 0, h], [d, 0.079, 0.084], iron, 7)
    for a in range(4):
        b.box([d * (0.29 + 0.144 * a), 0, h], [0.026, 0.091, 0.101], brass, 6)
    return b


def undercarriage(b, wagon, span, axles):
    drive = wagon == "No 24"
    l = span / 2
    toe = 0.72 if drive else 0.576
    color = pine if wagon in ["No 24", "Vista", "Coal"] else ruby
    eased(b, [0, 0, toe - 0.116], [span, 1.076, 0.224], motor, 7, rad=0.027)
    b.box([0, 0, toe - 0.031], [span + 0.063, 1.223, 0.074], chestnut, 1)
    for s in (-1, 1):
        eased(b, [s * l, 0, 0.47], [0.122, 1.256, 0.223], ruby, 29, rad=0.021)
        b.box([0, s * 0.556, toe - 0.075], [span, 0.066, 0.132], color, 29)
        b.box([0, s * 0.587, toe - 0.042], [span, 0.031, 0.023], gold, 6)
        for i in range(int(span * 5)):
            b.orb([-0.434 * span + i * 0.195, s * 0.589, toe - 0.093], 0.017, brass, 6, 7, 4)
        for v in (-1, 1):
            b.lathe(
                [s * l, 0.428 * v, 0.47],
                [(0.024, 0.059), (0.128, 0.072), (0.128, 0.093), (0.164, 0.093), (0.167, 0)],
                slate,
                7,
                16,
                ry(s * pi * 0.5),
            )
        if not drive:
            for a, r in axles:
                b.box([a, s * 0.559, 0.341], [0.15, 0.095, 0.168], "514634", 7)
                b.box([a, s * 0.575, 0.418], [0.497, 0.092, 0.057], iron, 7)
                for k in range(3):
                    b.box([a, s * 0.578, 0.37 - k * 0.032], [0.36 - 0.064 * k, 0.068, 0.018], wheelrim, 7)
    for j, (x, turns) in enumerate(axles):
        wheelset(wagon, j, length() / turns / tau, drive and j < 2)


def locomotive(b):
    h = 1.162
    axis = ry(pi / 2)

    def turned(x, z, profile, color, k=7, m=32):
        b.lathe([x, 0, z], profile, color, k, m, axis)

    turned(0.09, h, [(-0.776, 0), (-0.764, 0.432), (0.584, 0.44), (0.722, 0.406)], pine, 29, 40)
    for x in [-0.477, -0.151, 0.179, 0.541]:
        turned(x, h, [(-0.024, 0.433), (-0.019, 0.453), (0.019, 0.453), (0.024, 0.432)], "eabc63", 6, 40)
    turned(
        0.76,
        h,
        [
            (-0.152, 0.429),
            (-0.114, 0.462),
            (0.246, 0.463),
            (0.309, 0.434),
            (0.341, 0.349),
            (0.389, 0.235),
            (0.401, 0.01),
        ],
        motor,
        7,
        40,
    )
    for x, rad in [(0.69, 0.466), (1.023, 0.464), (1.094, 0.388)]:
        turned(
            x,
            h,
            [(-0.018, rad), (-0.014, rad + 0.015), (0.021, rad + 0.015), (0.024, rad - 0.001)],
            brass,
            6,
            40,
        )
    for a in np.arange(22) * tau / 22:
        b.orb([1.104, 0.356 * sin(a), h + 0.356 * cos(a)], 0.019, "ac8b5a", 6, 8, 5)
    turned(1.126, h, [(0, 0.251), (0.043, 0.251), (0.072, 0.197), (0.133, 0)], iron, 7, 24)
    turned(1.225, h, [(0, 0.087), (0.061, 0.098), (0.068, 0.002)], brass, 6, 13)
    for i in range(6):
        a = tau * i / 6
        b.tube([[1.227, 0, h], [1.206, 0.184 * cos(a), h + 0.184 * sin(a)]], 0.013, wheelrim, 6, 8)
    # Prismatic headlamp with a short hood over the glass.
    turned(
        1.12,
        h + 0.536,
        [(-0.094, 0.012), (-0.094, 0.178), (0.149, 0.192), (0.163, 0.188), (0.169, 0.146)],
        brass,
        6,
        24,
    )
    turned(
        1.243, h + 0.536, [(0.016, 0.138), (0.052, 0.15), (0.099, 0.109), (0.111, 0.001)], "ffe09a", 4, 24
    )
    b.box([1.111, 0, 1.51], [0.255, 0.196, 0.24], iron, 7)
    # Copper chimney, pressure dome, bell, lengthwise handrails.
    b.lathe(
        [0.681, 0, 1.558],
        [
            (0, 0.219),
            (0.081, 0.209),
            (0.133, 0.153),
            (0.303, 0.151),
            (0.451, 0.25),
            (0.541, 0.253),
            (0.557, 0.201),
            (0.245, 0.128),
        ],
        motor,
        7,
        34,
    )
    for z, rad in [(1.638, 0.213), (1.748, 0.163), (2.015, 0.254), (2.096, 0.263)]:
        b.lathe([0.681, 0, z], [(-0.019, rad), (0.022, rad)], gold, 6, 35)
    b.lathe([0.681, 0, 1.843], [(0, 0.135), (0.011, 0.002)], "221821", 7, 24)
    b.lathe(
        [-0.12, 0, 1.534],
        [
            (0, 0.212),
            (0.076, 0.224),
            (0.103, 0.201),
            (0.268, 0.196),
            (0.313, 0.162),
            (0.347, 0.097),
            (0.352, 0.036),
            (0.369, 0.003),
        ],
        "d89c4c",
        6,
        28,
    )
    b.lathe([-0.12, 0, 1.62], [(0, 0.225), (0.053, 0.229)], ruby, 29, 28)
    for s in (-1, 1):
        b.lathe(
            [-0.46, s * 0.211, 1.493],
            [
                (0, 0.062),
                (0.111, 0.044),
                (0.171, 0.066),
                (0.202, 0.068),
                (0.211, 0.043),
                (0.36, 0.043),
                (0.363, 0.009),
            ],
            brass,
            6,
            12,
        )
        b.tube(
            [
                [-0.62, 0.49 * s, 1.138],
                [-0.445, 0.516 * s, 1.298],
                [0.81, 0.517 * s, 1.296],
                [0.878, 0.48 * s, 1.079],
            ],
            0.023,
            gold,
            6,
            9,
        )
        for x in [-0.409, -0.035, 0.307, 0.81]:
            b.tube([[x, 0.397 * s, 1.224], [x, 0.514 * s, 1.296]], 0.021, brass, 6, 8)
        b.tube(
            [
                [-0.843, 0.571 * s, 0.917],
                [-0.281, 0.563 * s, 0.826],
                [0.743, 0.53 * s, 0.822],
                [0.933, 0.506 * s, 0.588],
            ],
            0.047,
            "bb773a",
            6,
            10,
        )
        b.lathe(
            [0.701, 0.505 * s, 0.457],
            [(-0.224, 0.117), (-0.191, 0.136), (0.211, 0.136), (0.236, 0.089), (0.236, 0.012)],
            "605962",
            7,
            21,
            axis,
        )
        eased(b, [1.347, 0.509 * s, 0.782], [0.184, 0.157, 0.246], brass, 6, rad=0.013)
        b.orb([1.446, 0.509 * s, 0.791], [0.031, 0.066, 0.072], "ffc261", 12, 9, 7)
        b.beam([1.346, 0.64 * s, 0.291], [1.719, 0, 0.095], 0.054, 0.051, brass, 6)
    b.tube(
        [[0.238, -0.144, 1.56], [0.238, -0.134, 1.883], [0.238, 0.134, 1.883], [0.238, 0.144, 1.56]],
        0.017,
        ruby,
        29,
        8,
    )
    b.lathe(
        [0.238, 0, 1.684],
        [(0, 0.11), (0.026, 0.11), (0.06, 0.069), (0.151, 0.05), (0.174, 0.019), (0.209, 0.011)],
        gold,
        6,
        24,
    )
    for v in np.arange(-6, 7) * 0.09:
        b.beam([1.4, v, 0.456], [1.73 - 0.512 * abs(v), v, 0.126], 0.049, 0.042, ruby, 29)
    # Cab. Brass frame, deep green enamel and a cut-paper silhouette.
    eased(b, [-1.001, 0, 1.113], [0.842, 1.234, 0.808], pine, 29, rad=0.023)
    for s in (-1, 1):
        for x in (-1.382, -0.616):
            b.box([x, s * 0.552, 1.713], [0.083, 0.112, 0.946], oak)
            b.box([x, s * 0.616, 1.714], [0.031, 0.047, 0.926], brass, 6)
        b.box([-1.0, s * 0.537, 1.747], [0.789, 0.073, 0.561], "ffad49", 61)
        b.box([-1.0, s * 0.607, 1.749], [0.054, 0.041, 0.593], pine, 29)
        b.box([-1.0, s * 0.601, 1.472], [0.911, 0.119, 0.078], ruby, 29)
        b.box([-1.0, s * 0.61, 2.018], [0.919, 0.108, 0.122], ruby, 29)
        b.box([-1.0, s * 0.645, 1.494], [0.904, 0.055, 0.028], brass, 6)
        b.orb([-1.0, s * 0.623, 1.087], [0.233, 0.026, 0.229], gold, 6, 23, 11)
        b.orb([-1.0, s * 0.648, 1.087], [0.211, 0.022, 0.211], ruby, 29, 22, 10)
        spire(b, [-1.0, s * 0.668, 1.084], 0.183, "f2bc61", 8, 0.429, 0.1, 6)
        b.orb([-0.837, s * 0.574, 1.726], [0.088, 0.009, 0.099], "6f3420", 61, 11, 7)
        b.orb([-0.877, s * 0.575, 1.545], [0.157, 0.01, 0.145], "6f3420", 61, 14, 7)
        b.box([-0.823, s * 0.574, 1.813], [0.247, 0.018, 0.041], "652e24", 61)
        b.box([-0.858, s * 0.583, 1.857], [0.146, 0.018, 0.086], "652e24", 61)
        b.box([-1.405, 0.28 * s, 1.739], [0.047, 0.521, 0.496], "ffc462", 61)
    hood(b, -1.0, 1.166, 2.29, ruby)
    for side in (-1, 1):
        rod = moving("Valve gear " + str(side))
        eased(rod, [0.5, 0, 0], [1, 0.051, 0.079], "dac28d", 6, rad=0.013)
        for u in (0, 1):
            rod.lathe(
                [u, 0, 0],
                [(-0.034, 0.093), (0.038, 0.093), (0.041, 0.045)],
                brass,
                6,
                18,
                rx(-side * pi * 0.5),
            )
            rod.lathe(
                [u, 0, 0],
                [(0.024, 0.05), (0.051, 0.046), (0.051, 0.001)],
                motor,
                7,
                9,
                rx(-side * pi * 0.5),
            )


def hood(b, x, span, z, c):
    a = np.linspace(-0.75, 0.75, 17)
    y, zs = np.sin(a) * 1.115, z + 1.115 * (np.cos(a) - 1)
    v = np.stack([np.stack([y * 0 + x + s * span * 0.5, y, zs], 1) for s in (-1, 1)])
    b.grid(v, c, 29, rev=True)
    b.grid(v - up * 0.061, "583125", 1)
    for j in (0, 1):
        b.tube(v[j] - up * 0.031, 0.041, gold, 6, 9)
    for j in (0, -1):
        b.tube(v[:, j] - up * 0.024, 0.042, brass, 6, 9)
        b.tube(v[:, j] - 0.063 * up, 0.036, c, 29, 8)
    drift(b, [x, 0, z + 0.009], span * 0.979, 1.081, 0.132, 22, 9, x)


def wagons(b, name, span):
    palette = {"Coal": pine, "Vista": "263e36", "Mail": "843126", "Lantern": "8a2126"}
    tone = palette[name]
    height = {"Coal": 1.249, "Vista": 1.038, "Mail": 0.901, "Lantern": 1.185}[name]
    xend = span * 0.5 - 0.087
    for s in (-1, 1):
        for i, z in enumerate(np.linspace(0.634, height - 0.057, round((height - 0.59) / 0.092))):
            b.box([0, 0.573 * s, z], [span - 0.054, 0.069, 0.096], lift(tone, 0.92, 1.121), 1)
        for z in [0.63, height]:
            eased(b, [0, s * 0.608, z], [span, 0.066, 0.059], gold, 6, rad=0.012)
        for x in [-xend, -0.456 * xend, 0.456 * xend, xend]:
            b.box([x, s * 0.617, 0.5 * (height + 0.612)], [0.061, 0.069, height - 0.632], "92422b", 1)
            for z in [0.697, height - 0.077]:
                b.orb([x, s * 0.651, z], 0.016, gold, 6, 7, 5)
        b.orb([0, s * 0.614, (height + 0.614) * 0.5], [0.134, 0.032, 0.136], brass, 6, 13, 9)
        spire(b, [0, s * 0.651, (height + 0.614) * 0.5], 0.119, "ffdf99", 6, 0.442, 0.165, 6)
        for x in [-xend, xend]:
            b.box([x, 0.282 * s, 0.5 * (height + 0.611)], [0.119, 0.574, height - 0.605], tone, 1)
    if name == "Coal":
        for i in range(89):
            x = rnd(-0.776, 0.776)
            y = rnd(-0.493, 0.493)
            r = rnd(0.096, 0.144)
            b.orb(
                [x, y, 0.985 + 0.393 * sqrt(max(0, 1.48 - 1.42 * x * x - 3.1 * y * y))],
                [r * 1.231, r, r * 0.79],
                lift("343039", 0.435, 1.286),
                7,
                8,
                4,
                rz(rnd(0, tau)),
            )
        b.box([0, 0, 0.931], [span - 0.211, 1.073, 0.624], motor, 7)
        for i in [-1, 1]:
            b.tube(
                [
                    [-0.721, i * 0.511, 1.237],
                    [-0.721, i * 0.511, 1.481],
                    [0.674, i * 0.511, 1.481],
                    [0.674, i * 0.511, 1.237],
                ],
                0.031,
                brass,
                6,
                7,
            )
        return
    if name == "Mail":
        b.box([0, 0, 0.712], [span - 0.161, 1.143, 0.263], "6c4b35", 1)
        for y in (-0.287, 0.284):
            for i, x in enumerate([-0.692, -0.031, 0.666]):
                z = 0.847
                for j in range(1 + (i == 1 or y > 0)):
                    h = rnd(0.349, 0.687)
                    parcels_under(
                        b,
                        [x, y, z],
                        [rnd(0.457, 0.534), 0.393, h],
                        pick(["c1301e", "efd0a0", "194c44", "316577", "8e3523"]),
                        pick(["e6b353", "c7382b", "ffe8bd"]),
                        rnd(-0.19, 0.19),
                    )
                    z += h + 0.071
        return
    # In the Vista carriage leave the window bays open to the snow.
    vista = name == "Vista"
    for s in (-1, 1):
        hoodz = 2.444 if vista else 2.371
        posts = [-xend, -xend + 0.348, xend - 0.345, xend] if vista else np.linspace(-xend, xend, 6)
        for x in posts:
            b.box(
                [x, s * 0.563, (height + 2.202) * 0.5],
                [0.071, 0.079, 2.218 - height],
                chestnut if vista else pine,
            )
            b.box([x, s * 0.607, (height + 2.202) * 0.5], [0.038, 0.017, 2.218 - height], brass, 6)
            for z in [height + 0.08, 2.046]:
                b.box([x, s * 0.563, z], [0.089, 0.092, 0.057], brass, 6)
        for z, a, c, k in [
            (height + 0.066, 0.067, oak, 1),
            (2.103, 0.112, ruby, 1),
            (2.161, 0.041, gold, 6),
        ]:
            eased(b, [0, s * 0.551, z], [span, 0.145, a], c, k, rad=0.011)
        if vista:
            # Turned reading lamps on the narrow window mullions.
            for j in (-1, 1):
                post = [j * (xend - 0.307), s * 0.463, 1.814]
                b.lathe(
                    post,
                    [(-0.135, 0.045), (-0.125, 0.061), (-0.027, 0.023), (0.012, 0.019), (0.09, 0.013)],
                    "c8863a",
                    6,
                    15,
                )
                b.lathe(post, [(0.012, 0.094), (0.124, 0.049), (0.138, 0.049)], "ffd69a", 61, 16)
                for z, rad in [(0.014, 0.096), (0.131, 0.053)]:
                    b.lathe(post, [(z - 0.009, rad), (z, rad)], gold, 6, 16)
            b.tube([[-xend, 0.497 * s, 1.144], [xend, 0.497 * s, 1.144]], 0.022, brass, 6, 9)
            # Padded leather bench with brass studs.
            eased(b, [xend * s * 0.802, 0, 0.826], [0.416, 0.963, 0.44], tone, 1, rad=0.052)
            eased(b, [xend * s * 0.802, 0, 1.053], [0.438, 1.046, 0.094], ruby, 11, rad=0.027)
            eased(
                b, [xend * s * 0.915, 0, 1.268], [0.113, 1.032, 0.426], ruby, 11, ry(-s * 0.166), rad=0.033
            )
            for y in np.linspace(-0.421, 0.421, 8):
                b.orb([xend * s * 0.874, y, 1.387], 0.016, brass, 6, 8, 5)
            b.box([xend * s, 0, 1.749], [0.073, 0.084, 0.945], oak)
            b.box([xend * s, 0, 2.123], [0.072, 1.177, 0.122], tone)
            # A row of amber bulbs along the inside of the cornice.
            for x in np.linspace(-xend + 0.11, xend - 0.11, 14):
                b.orb([x, s * 0.475, 2.129], 0.028, "ffe08f", 4, 7, 5)
            b.lathe([s * 1.042, 0, 2.177], [(0, 0.095), (0.142, 0.088), (0.192, 0.055)], brass, 6, 14)
            b.orb([s * 1.042, 0, 2.119], [0.131, 0.129, 0.114], "ffdc85", 4, 14, 9)
        else:
            b.box([0, s * 0.523, 1.596], [span - 0.194, 0.033, 0.877], "ffac47", 61)
            b.box([s * xend, 0, 1.596], [0.041, 1.13, 0.862], "ffb04e", 61)
            b.box([s * xend, 0, 1.631], [0.081, 0.087, 0.917], pine)
            b.box([0, s * 0.581, 1.839], [span - 0.166, 0.056, 0.049], brass, 6)
            for j in range(5):
                x = (j - 2) * xend * 0.4
                if j == 3:
                    continue
                h = 1.469 + 0.04 * j
                b.orb([x + 0.065, s * 0.541, h], [0.121, 0.012, 0.121], "803926", 61, 13, 8)
                b.orb([x + 0.027, s * 0.55, h - 0.238], [0.167, 0.013, 0.198], "803926", 61, 13, 6)
                b.box([x + 0.04, s * 0.552, h + 0.112], [0.26, 0.009, 0.071], "853627", 61)
                if j % 2 == 0:
                    b.orb([x + 0.06, s * 0.559, h + 0.119], [0.121, 0.011, 0.13], "862618", 61)
                    b.orb([x + 0.073, s * 0.561, h + 0.253], 0.042, "87311b", 61)
            b.orb([-xend - 0.067, s * 0.443, 0.877], 0.077, "fe360d", 12, 11, 6)
    if vista:
        for i in range(18):
            eased(
                b,
                [-1.402 + i * 0.165, 0, 0.596],
                [0.162, 1.083, 0.062],
                lift("a36539", 0.761, 1.051),
                1,
                rad=0.006,
            )
    else:
        sub = Piece("Mail wreath")
        wreath(sub, A([0, 0, 0]), 0.276)
        b.include(sub, [-xend - 0.082, 0, 1.426], rz(-pi * 0.5))
        pieces.pop(sub.name)
    hood(b, 0, span + 0.092, hoodz, tone)


def rolling_stock():
    trucks = []
    center = 0
    for i, (name, span, axles) in enumerate(consist):
        if i:
            center += 0.5 * (consist[i - 1][1] + span) + 0.449
            shaft("Screw coupling " + str(i), 0.45)
        trucks.append([name, span, round(center, 4), axles])
        car = moving(name)
        undercarriage(car, name, span, axles)
        if i == 0:
            locomotive(car)
        else:
            wagons(car, name, span)
    world["line"] = dict(
        points=np.round(pos(np.arange(2304) * length() / 2304), 6),
        length=float(length()),
        duration=duration,
        trucks=trucks,
        station=trucks[2][2] + 2.21,
    )
