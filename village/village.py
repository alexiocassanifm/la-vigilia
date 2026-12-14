from mill import *
from joinery import *
from displays import set_case
import frontages, alpine
from valley import parcels, floor, river, spans, crossing
from grove import garland, wreath, bow, spire, parcels_under


def sign(b, x, y, z, width, idx, lit=False, diameter=0.0):
    # V runs upwards in the runtime and in Blender.
    u = idx % 2
    v = idx // 2
    if not diameter:
        h = width * 304 / 1024
        b.box([x, y + 0.045, z], [width + 0.085, 0.098, h + 0.084], "432719", 1)
        b.box([x, y + 0.022, z], [width + 0.045, 0.055, h + 0.039], brass, 6)
        b.quad(
            (x - width / 2, y - 0.008, z - h / 2),
            (x + width / 2, y - 0.008, z - h / 2),
            (x + width / 2, y - 0.008, z + h / 2),
            (x - width / 2, y - 0.008, z + h / 2),
            "ffffff",
            10,
            rect(0.5 * u + 0.001, 1 - (v + 1) / 8 + 0.001, 0.498, 1 / 8 - 0.002),
        )
        drift(b, [x, y + 0.041, z + h * 0.5 + 0.068], width + 0.135, 0.198, 0.102, 18, 8, x + z)
    else:
        a = np.arange(64) * tau / 64
        pts = np.stack([np.cos(a), np.sin(a)], axis=-1)
        p = np.c_[x + pts[:, 0] * diameter / 2, np.full(64, y), z + pts[:, 1] * diameter / 2]
        f = np.stack([np.zeros(62, int), np.arange(1, 63), np.arange(2, 64)], -1)
        uv = [0.25, 3.0 / 8] + pts * [0.143, 0.12075]
        b.add(p, f, "ffffff", 10, front, uv)


def snowedge(b, points, width=0.14, thickness=0.1, sections=21):
    p = fcurve(points, np.linspace(0, 1, sections)) if len(points) > 2 else np.linspace(*points, sections)
    s = np.linspace(0, 1.0, sections)
    w = (
        0.92
        + 0.113 * np.sin(23 * s + rnd(2, 9))
        + 0.059 * np.cos(s * 14.24)
        + 0.036 * rng.normal(size=sections)
    )
    b.tube(p + up * (thickness * (w - 0.94))[:, None], w * width * 0.5, snow, 2, 11)


def pitched(b, x, y, w, d, h, liftz, stem, site=None, detail=1):
    a = atan2(liftz * 2, w)
    length = 0.5 * w / cos(a)
    peak = h + liftz
    for sg in (-1, 1):
        R = ry(a * sg)
        center = np.array([x + sg * w / 4, y, peak - liftz / 2])
        b.box(center, (length + 0.08, d, 0.208), tar, 1, R)
        for off in [-1, 1]:
            b.box(center + [0, off * (d / 2 - 0.022), -0.061], (length + 0.122, 0.19, 0.316), stem, 1, R)
            b.box(
                center + [0, off * (d / 2 + 0.084), -0.098],
                (length + 0.163, 0.033, 0.059),
                tint(cream, 0.77),
                1,
                R,
            )
        b.beam(
            (x + sg * w / 2, y - d / 2 - 0.11, h - 0.04),
            (x + sg * w / 2, y + d / 2 + 0.08, h - 0.04),
            0.21,
            0.26,
            stem,
        )
        if detail:
            for j in np.arange(-d / 2 + 0.27, d / 2, 0.67):
                b.box(center + [0, j, -0.15], [length + 0.17, 0.115, 0.126], oak, 1, R)
        # A continuous rounded snow cornice blends into a smooth mass on the roof.
        iu = np.linspace(0.0, 1.0, max(13, int(w * (3.46 if detail else 1.52))))
        iv = np.linspace(-0.5, 0.5, max(16, int(d * (5.57 if detail else 3))))
        tu = np.r_[0, iu, 1][None, :]
        tv = np.r_[-0.5, iv, 0.5][:, None]
        th = rnd(0, pi)
        du = 0.078 * np.sin(17 * tv + th) * tu + 0.052 * np.cos(tv * 32 + th) * tu + 0.025 * np.cos(tv * 71)
        dv = 0.056 * np.cos(18 * tu + th) + 0.06 * np.sin(tu * 9 + th)
        xx = sg * (tu * (w * 0.5 + 0.19 + du) - 0.084)
        yy = tv * (d + 0.411 + dv)
        zz = (
            peak
            - tu * liftz
            + 0.37
            + 0.025 * np.sin(5.27 * xx + th + tv * 5)
            + 0.043 * np.cos(yy * 2.39 + th + tu * 2)
            + 0.052 * np.cos(tu * 11 + tv * 4.2)
        )
        # Wind crosses the ridge, scouring the crown and heaping loose snow at the verge.
        if detail:
            ripples = 0.038 * np.cos(1.34 * yy + xx * 0.78 + th) + 0.044 * np.cos(
                3.21 * xx + 0.84 * yy + th * 4
            )
            pocket = np.exp(-(((tu - 0.9 + 0.068 * np.cos(yy * 1.74 + th)) / 0.132) ** 2))
            zz += 0.079 + ripples + 0.176 * pocket * (0.81 + 0.62 * np.sin(0.862 * yy + th))
            zz += (
                0.14
                * np.exp(-(((tv + 0.43 + 0.024 * np.sin(xx * 2 + th)) / 0.09) ** 2))
                * (0.6 + 0.386 * np.cos(xx * 1.414))
            )
        zz[:, [0, -1]] -= 0.174
        zz[[0, -1], :] -= 0.202
        xx[:, 0] -= 0.036 * sg
        xx[:, -1] += 0.024 * sg
        yy[0, :] -= 0.034
        yy[-1, :] += 0.034
        b.grid(np.stack([x + xx, y + yy, zz], -1), snow, 2, False, sg < 0)
        for off in [-1, 1]:
            t0 = np.linspace(0.02, 1.05, 19)
            path = np.stack(
                [
                    x + sg * w * 0.5 * t0,
                    np.zeros_like(t0) + y + off * (d / 2 + 0.139),
                    peak - liftz * t0 + 0.132,
                ],
                -1,
            )
            snowedge(b, path, 0.225, 0.1, 28)
        if detail:
            for j in range(int(d * 1.7)):
                v = pick([-1, 1])
                u = rnd(0.16, 1.012)
                z0 = peak - liftz * u + 0.121
                x0 = x + u * sg * w * 0.5
                dep = y + v * (d / 2 + 0.139)
                length0 = rnd(0.053, 0.44) ** 1.23
                b.lathe(
                    (x0, dep, z0),
                    [(-length0, 0.001), (-length0 * 0.58, 0.011), (-0.029, 0.026), (0.046, 0.044)],
                    ice,
                    FROZEN,
                    7,
                )
            for j in range(int(d * 2.5)):
                b.lathe(
                    (x + sg * (w / 2 + 0.115), y + rnd(-d / 2, d / 2), h + 0.131),
                    [(-rnd(0.08, 0.38), 0.001), (-0.074, 0.023), (0.014, 0.036), (0.074, 0.042)],
                    ice,
                    FROZEN,
                    7,
                )
        if site:
            for idx, u in enumerate(np.linspace(0.047, 0.97, max(4, round(length * 3.3)))):
                pos = np.array([x + sg * u * w * 0.5, y - d / 2 - 0.135, peak - liftz * u - 0.195])
                b.tube([pos, pos - up * 0.098], 0.009, iron, 7, 4, cap=False)
                b.orb(
                    pos - up * 0.109, [0.037, 0.037, 0.048], pick(["ffbe57", "ffc476", "ffdb82"]), 4, 7, 4
                )
                if idx % 3 == 0:
                    glow(site.loc(pos - up * 0.109), 0.318, "ffc863", 0.38)


def timberwall(b, y, a, c, z0, z1, tone, sg=-1):
    if c - a < 0.02 or z1 - z0 < 0.02:
        return
    b.box([(a + c) * 0.5, y - sg * 0.111, (z0 + z1) * 0.5], [c - a, 0.181, z1 - z0], tint(tone, 0.34))
    n = max(1, int(round((c - a) / 0.19)))
    for u, v in zip(np.linspace(a, c, n + 1), np.linspace(a, c, n + 1)[1:]):
        b.box(
            [0.5 * (u + v), y, (z0 + z1) * 0.5],
            [v - u - 0.009, 0.073 + rnd(-0.003, 0.009), z1 - z0],
            lift(tone, 0.81, 1.18),
        )
        if r.random() < 0.54:
            b.box([u, y + sg * 0.031, (z0 + z1) * 0.5], [0.025, 0.052, z1 - z0], tint(tone, 0.81))


def window(
    b,
    x,
    y,
    z,
    w=1.19,
    h=1.39,
    trim=cream,
    site=None,
    glaze="ffbc62",
    lit=1.0,
    facing=None,
    style=None,
    deep=False,
):
    # The opening, its mouldings and the removable display case use a common datum.
    eased(b, [x, y - 0.117, z + 0.5 * h + 0.036], (w + 0.21, 0.174, 0.114), tar)
    eased(b, [x, y - 0.161, z - 0.5 * h - 0.03], (w + 0.114, 0.104, 0.104), tint(trim, 0.85))
    eased(b, [x, y - 0.194, z + 0.5 * h + 0.043], (w, 0.063, 0.078), dark)
    panes = 3 if w >= 1.26 else 2
    stain = 0.0
    for u in range(panes):
        stain += sum(rnd(0.8, 1.04) for j in range(3))
        if u > 0:
            eased(
                b,
                [x - w / 2 + w * u / panes, y - 0.246, z],
                [0.039, 0.061, h + 0.03],
                tint(trim, 0.647),
                SASH,
                rad=0.005,
            )
    if facing is None:
        project = site
        origin = [x, y - 0.216, z]
        yaw = 0.0
    else:
        project, base, yaw = facing
        origin = A(base) + rz(yaw) @ A([x, y - 0.216, z])
    set_case(project, origin, yaw, w, h, panes, min(1.0, lit * (0.69 + 0.112 * stain / panes)), style, deep)
    for j in [-1, 1]:
        eased(b, [x, y - 0.246, z + j * h / 6], [w, 0.052, 0.034], tint(trim, 0.63), SASH, rad=0.005)
        eased(b, [x + j * w * 0.5, y - 0.23, z], [0.075, 0.099, h + 0.11], trim, SASH)
        eased(b, [x, y - 0.205, z + j * (h / 2 + 0.07)], [w + 0.294, 0.335, 0.106], tint(trim, 0.87), SASH)
        eased(b, [x, y - 0.324, z + j * (h / 2 + 0.05)], [w + 0.214, 0.14, 0.044], tar, SASH)
        snowedge(
            b,
            [
                (x - 0.5 * w - 0.15, y - 0.319, z + j * (h / 2 + 0.07) + 0.077),
                (x + 0.5 * w + 0.15, y - 0.319, z + j * (h / 2 + 0.07) + 0.077),
            ],
            0.137,
            0.086,
            13,
        )
    with craft(int(abs(z) * 211 + w * 156)):
        for j in (-1, 1):
            eased(
                b, [x + j * (w / 2 + 0.039), y - 0.081, z], [0.127, 0.235, h + 0.08], tint(trim, 0.45), SASH
            )
            eased(
                b,
                [x + j * (w / 2 + 0.062), y - 0.178, z],
                [0.136, 0.069, h + 0.137],
                tint(trim, 0.76),
                SASH,
            )
            eased(
                b,
                [x + j * (w / 2 - 0.032), y - 0.243, z],
                [0.015, 0.026, h],
                tint(trim, 0.753),
                SASH,
                rad=0.002,
            )
            eased(
                b,
                [x, y - 0.257, z + j * (h / 2 - 0.011)],
                [w + 0.066, 0.067, 0.052],
                tint(trim, 0.675),
                SASH,
                rad=0.005,
            )
            if site:
                eased(
                    b,
                    [x + j * (w / 2 + 0.111), y - 0.138, z],
                    [0.035, 0.059, h + 0.159],
                    tint(trim, 0.43),
                    SASH,
                )
                for t in (-1, 1):
                    b.orb([x + j * w * 0.5, y - 0.279, z + 0.402 * h * t], 0.011, "50342b", 7, 7, 5)
                b.box([x + 0.357 * w * j, y - 0.124, z - h * 0.5 - 0.182], [0.115, 0.214, 0.161], tar)
                b.beam(
                    [x + 0.357 * w * j, y - 0.138, z - h * 0.5 - 0.314],
                    [x + 0.357 * w * j, y - 0.324, z - h * 0.5 - 0.134],
                    0.061,
                    0.078,
                    tint(trim, 0.688),
                )
    if site is not None:
        site.light([x, y - 0.775, z], 1.18 * lit, 4.52, "ffac52")
        if lit > 0.4:
            glow(site.pt(x, y - 0.391, z), max(w * 1.81, 2.24), "ff9639", 0.22)


def door(b, leaf, x, y, w, h, tone, trim, detail=1):
    y -= 0.051
    leaf.box([x, y - 0.025, h / 2 + 0.065], [w - 0.036, 0.114, h - 0.141], tar)
    for i in range(8):
        eased(
            leaf,
            [x + w * ((i + 0.5) / 8 - 0.5), y - 0.107, h * 0.49],
            [w / 8 - 0.008, 0.067, h * 0.984],
            lift(tone, 0.89, 1.12),
            SASH,
            rad=0.007,
        )
    for s in [-1, 1]:
        b.box([x + s * (w / 2 + 0.054), y - 0.124, h * 0.505], [0.129, 0.204, h * 1.033], trim)
        b.box([x + s * (w / 2 + 0.114), y - 0.188, h * 0.499], [0.058, 0.18, h], tint(trim, 0.59))
    for z in [0.28, h - 0.29]:
        leaf.box((x, y - 0.164, z), [w - 0.08, 0.101, 0.137], tint(tone, 0.81))
        eased(leaf, [x - 0.303 * w, y - 0.22, z], [w * 0.283, 0.019, 0.058], iron, 7, rad=0.004)
        for i in range(3):
            leaf.orb([x - w * 0.412 + i * 0.134, y - 0.229, z], 0.012, brass, 6, 6, 4)
    b.box((x, y - 0.114, h + 0.035), [w + 0.42, 0.29, 0.145], trim)
    b.box((x, y - 0.207, h + 0.075), [w + 0.54, 0.31, 0.069], oak)
    leaf.box((x + w * 0.335, y - 0.179, 0.94), [0.095, 0.055, 0.259], iron, 7)

    if detail:
        wreath(leaf, np.array([x, y - 0.228, h * 0.648]), 0.317)
    eased(b, (x, y - 0.237, 0.064), [w + 0.4, 0.63, 0.181], "80665c", GNEISS, rad=0.015)


def tower(b, x, y, h, site):
    # Clock turret and patinated copper spire.
    t = h + 3.33
    for j in range(4):
        R = rz(pi * 0.5 * j)

        def tr(p):
            return (R @ p) + A([x, y, 0.0])

        b.box(tr([0, -1.121, h + 1.246]), [2.26, 0.265, 4.674], "76342e", 1, R)
        for dx in [-0.976, 0.976]:
            b.box(tr([dx, -1.272, h + 1.246]), [0.178, 0.21, 4.74], "c49458", 1, R)
            b.box(tr([dx, -1.397, h + 1.25]), [0.066, 0.045, 4.46], tar, 1, R)
        b.tube([tr([0, -1.22, t - 1.144]), tr([0, -1.375, t - 1.144])], 0.908, tar, 1, 32, up, True)
        b.tube([tr([0, -1.365, t - 1.144]), tr([0, -1.404, t - 1.144])], 0.861, gold, 6, 54, up, True)
        face = Piece("Clock dial")
        sign(face, 0, -1.411, t - 1.144, 0, 8, True, 1.582)
        b.include(face, (x, y, 0), R)
        pieces.pop("Clock dial")
        site.light(tr([0, -1.807, t - 1.34]), 0.6, 2.75)
    for z, w, d, c in [
        (t - 2.27, 2.85, 0.221, tar),
        (t - 2.153, 2.81, 0.105, snow),
        (t - 0.148, 2.62, 0.166, oak),
        (t, 3.184, 0.21, tar),
        (t + 0.136, 3.315, 0.17, snow),
    ]:
        b.box((x, y, z), [w, w, d], c, 2 if c == snow else 1)
    b.lathe(
        (x, y, t),
        [
            (0.15, 1.623),
            (0.29, 1.613),
            (0.48, 1.23),
            (0.96, 0.888),
            (1.54, 0.668),
            (2.21, 0.418),
            (2.83, 0.148),
            (3.34, 0.054),
        ],
        "497377",
        6,
        8,
        rz(pi / 8),
    )
    for j in range(8):
        a = tau * j / 8 + pi / 8
        pts = [
            [x + cos(a) * rad, y + sin(a) * rad, t + h1]
            for h1, rad in [
                (0.22, 1.645),
                (0.53, 1.224),
                (0.978, 0.90),
                (1.59, 0.66),
                (2.23, 0.414),
                (2.90, 0.153),
                (3.42, 0.056),
            ]
        ]
        b.tube(pts, 0.05, snow, 2, 5)
    b.orb((x, y, t + 3.46), 0.173, gold, 6, 12, 8)
    b.tube([(x, y, t + 3.45), (x, y, t + 4.38)], 0.032, brass, 6)
    spire(b, [x, y, t + 4.13], 0.462, gold, 8, 0.35, 0.19, 16)
    glow(site.pt(x, y, t + 4.13), 1.32, "ffcd69", 0.8)


def chimney(b, x, y, h, site):
    b.box((x, y, h - 1.4), (0.676, 0.647, 2.95), "4a3938", 14)
    for j in range(11):
        for k in range(2):
            b.box(
                (x + (k - 0.5) * 0.352, y, h - j * 0.144),
                (0.341, 0.694, 0.133),
                lift("813f32", 0.81, 1.11),
                14,
            )
    b.box((x, y, h), (0.88, 0.85, 0.176), iron, 7)
    b.box((x, y, h + 0.121), (0.936, 0.925, 0.143), snow, 2)
    b.box((x, y, h + 0.174), (0.44, 0.427, 0.088), "211819", 0)
    world["smoke"].append([*site.pt(x, y, h + 0.254), rnd(0.776, 1.46)])
    with craft(int(x * 197 + y * 71)):
        frontages.chimney_top(b, x, y, h)


def halfwall(b, x, y, w, z, tone):
    b.box([x, y + 0.107, z / 2], [w, 0.176, z], tar)
    for dx in np.arange(x - w / 2 + 0.088, x + w / 2, 0.176):
        b.box([dx, y, z / 2], [0.163, 0.075, z], lift(tone, 0.78, 1.08))
    for v in [0.22, z - 0.19]:
        b.box([x, y - 0.053, v], [w, 0.087, 0.139], oak)
    b.beam((x - 0.46 * w, y - 0.114, 0.21), (x + 0.46 * w, y - 0.114, z - 0.185), 0.083, 0.113, oak)
    b.box([x, y - 0.026, z], [w + 0.08, 0.27, 0.12], tar)
    snowedge(b, [(x - 0.48 * w, y - 0.116, z + 0.068), (x + 0.48 * w, y - 0.116, z + 0.068)], 0.106)


def bakery(b, site, x):
    site.put("stove", [x, -0.12, 0], 0, [1.44, 0.88, 1.01])
    # A bay window exposes shelves and a row of cardamom buns behind the mullions.
    for k in range(2):
        b.box([x, 0.142, 1.027 + 0.407 * k], [1.206, 0.33, 0.041], oak)
        for t in range(5):
            p = A([x + (t - 2) * 0.225, 0.059, 1.085 + 0.414 * k])
            b.orb(p, [0.092, 0.106, 0.064], "e0994d", 17, 12, 6)
            for i in [-1, 0, 1]:
                b.orb(p + [0.03 * i, -0.041, 0.041], [0.012, 0.051, 0.022], cream, 17, 7, 4, rz(-0.28))
    b.quad(
        (x - 0.48, -0.17, 1.042),
        (x + 0.48, -0.17, 1.042),
        (x + 0.48, -0.17, 2.088),
        (x - 0.48, -0.17, 2.088),
        cream,
        18,
    )
    site.light([x, -0.44, 1.57], 1.3, 4.0)
    glow(site.pt(x, -0.25, 1.57), 1.94, "ffb54d", 0.29)


def stable(b, site):
    x = -0.74
    # The stall doors conceal the lower part of the neck as in an open stable.
    b.box([0, 2.52, 1.81], [6.68, 0.37, 4.01], "412321")
    with craft(2231):
        frontages.stalls(b, site)
    for xx in [-3.02, 3.02]:
        b.box([xx, 1.46, 1.62], [0.15, 3.12, 3.22], tar)
    b.box([0, 1.14, 3.13], [7.38, 3.1, 0.19], oak)
    b.box([0, 1.01, 0.013], [6.14, 3.0, 0.077], "8a6030")
    for j in range(65):
        xx = rnd(-2.87, 2.87)
        z = rnd(0.99, 1.41)
        yy = rnd(0.58, 2.03)
        b.beam(
            (xx, yy, 0.81),
            (xx + rnd(-0.07, 0.08), yy - 0.08, z),
            0.011,
            0.011,
            lift("d7a348", 0.58, 1.02),
            17,
        )
    for xx in [-3.02, -1.0, 1.0, 3.02]:
        b.box([xx, 0, 1.5], [0.13, 0.33, 3.072], oak)
    for xx in [-2.0, 0, 2.0]:
        halfwall(b, xx, 0, 1.91, 1.172, "825333")
        if xx != 0:
            for j in [-1, 1]:
                b.tube([[xx + j * 0.797, 0, 1.188], [xx + j * 0.797, 0, 2.97]], 0.024, "684d3e", 7, 8)
                b.beam(
                    [xx + j * 0.84, -0.083, 2.45],
                    [xx + j * 0.326, -0.083, 3.012],
                    0.146,
                    0.137,
                    tint(oak, 0.84),
                )
        else:
            for s in [-1, 1]:
                b.beam([s * 0.93, -0.079, 2.23], [s * 0.269, -0.079, 3.0], 0.213, 0.176, oak)
    b.box([0, -0.076, 3.02], [6.42, 0.332, 0.213], tar)
    # Reuse the film muzzle, antlers, halter, ears, eyes and neck in their original coordinate space.
    base = (0, -0.107, 1.762)
    for n in ["nose", "chest", "eyes", "earA", "earB"]:
        site.put(n, base, 0, 1.396)
    for sign in (-1, 1):
        site.lamp((sign * 2.0, 1.617, 2.34), 1.3, 3.33, 0.79, 0.69)
    site.light([-0.37, -1.34, 2.54], 1.02, 3.72, "ffbf7e")
    site.light([0.6, 0.64, 2.21], 1.02, 2.75, "ffaf66")
    site.hotspot("deer", (0.0, -0.453, 1.566), 2.95, (0.07, -3.96, 0.0))
    site.wall(0, -0.19, 1.76, 0.87)
    for s in [-1, 1]:
        y = -1.52
        site.put("fence", [s * 3.18, y, 0], 0, [0.84, 0.77, 0.708])
        site.wall(s * 3.18, y, 3.73, 0.19)
    world["effects"].append(["breath", *site.loc((0, -0.466, 1.52)), site.a])
    world["herd"] = [["", *site.loc(base), site.a, 1.396]]
    with craft(11053):
        for offset, name, z, size in [(-2.0, "Fallow ", 1.694, 1.19), (2.0, "Rime ", 1.711, 1.242)]:
            world["herd"].append([name, *site.pt(offset, -0.093, z), site.a, size])
        from fauna import feeders

        feeders(b)


def letterbox(b, site):
    p = A([-1.405, -0.995, 0.0])
    for dx in [-0.146, 0.146]:
        b.box(p + [dx, 0, 0.443], [0.108, 0.155, 0.893], tar)
    b.box(p + [0, 0, 0.334], [0.554, 0.347, 0.116], oak)
    eased(b, p + [0, 0, 0.994], [0.743, 0.53, 0.849], "9b2923", 29, rad=0.037)
    b.box(p + [0, 0, 0.575], [0.794, 0.569, 0.074], gold, 6)
    b.box(p + [0, 0, 0.643], [0.76, 0.547, 0.045], "6c241d", 29)
    for s in [-1, 1]:
        b.box(p + [s * 0.289, -0.281, 0.995], [0.028, 0.037, 0.668], tint(gold, 0.84), 6)
    for z in [0.724, 1.317]:
        b.box(p + [0, -0.281, z], [0.59, 0.033, 0.026], gold, 6)
    b.box(p + [0, -0.297, 1.174], [0.488, 0.038, 0.091], dark, 0)
    b.box(p + [0, -0.338, 1.237], [0.56, 0.127, 0.039], gold, 6, rx(0.21))
    sign(b, p[0], p[1] - 0.33, 0.922, 0.462, 9)
    for j, (sx, sy, sz) in enumerate([(0.845, 0.676, 0.142), (0.722, 0.547, 0.052)]):
        b.box(p + [0, 0, 1.417 + j * 0.094], [sx, sy, sz], ["921b1a", brass][j], 6)
    frontages.dispatch(b, p, site)
    site.light(p + [0.13, -0.82, 1.86], 0.352, 2.1)
    site.wall(p[0], p[1], 0.81, 0.68)
    site.hotspot("mail", p + [0, -0.366, 1.172], 2.42, p + [0, -3.39, 0.0])


def building(spec):
    name, (x, y), theta, w, d, h, peak, col, trim, idx = spec
    home = Site([x, y, 0], radians(theta))
    b = Piece(name, "Houses")
    home.put(name)
    home.wall(0, d * 0.5 - 0.159, w + 0.18, d + 0.37)
    W = w / 2
    who = {"Weavers": 6, "Potters": 7, "Tavern": 9}.get(name, idx)
    details = idx >= 0
    work = idx == 0
    stableyard = idx == 3
    oven = idx == 1
    hh = 3.12 if stableyard else (2.43 if work else 2.26)
    doorW = 1.88 if work else 1.37
    tone = pick(["713021", "74282a", "284642", "3b584b", "683927"])
    if work:
        tone = "85302a"
    b.box((0, d * 0.5, -0.116), (w + 0.184, d + 0.134, 0.66), "504347", 14)
    for z in [0.113 if who in (0, 1, 2, 4, 5, 6, 7, 9) else 0.289, h - 0.075]:
        b.box((0, d * 0.5, z), (w + 0.14, d + 0.16, 0.174), tint(tar, 0.92))
    for sg in (-1, 1):
        b.box([sg * (W - 0.074), d * 0.5, h * 0.5], [0.148, d, h], tint(col, 0.44))
        for j in range(round(h / 0.226)):
            z = (j + 0.5) * h / round(h / 0.226)
            b.box(
                [sg * W, d * 0.5, z], [0.107, d + 0.21, h / round(h / 0.226) - 0.013], lift(col, 0.78, 1.05)
            )
        for q in [0.0, d]:
            b.box([sg * W, q, h / 2], [0.268, 0.294, h + 0.068], tar)
            b.box([sg * W, q - 0.158, h / 2], [0.123, 0.057, h - 0.018], tint(trim, 0.85))
            for z in [0.31, 0.411, h - 0.24, h - 0.14]:
                b.box([sg * W, q, z], [0.29, 0.328, 0.04], trim)
        for j in range(0, 3 if details else 2):
            yy = 0.24 * d + (j * 0.265 * d if details else j * 0.48 * d)
            sub = Piece("Side sash")
            lit = pick([0.37, 0.68, 0.94, 0.18])
            window(
                sub,
                0,
                0,
                1.623,
                1.044,
                1.239,
                trim,
                None,
                "ffb965",
                lit,
                facing=(home, (sg * W, yy, 0), sg * pi / 2),
            )
            sub.consolidate()
            b.include(sub, (sg * W, yy, 0), rz(sg * pi / 2))
            pieces.pop("Side sash")
            home.light((sg * (W + 0.75), yy, 1.62), lit * 0.93, 3.83)
        gableY = 0 if sg < 0 else d
        for j in range(19):
            u = -W + w * j / 19
            v = u + w / 19
            z1 = h + (1 - abs(u / W)) * peak
            z2 = h + (1 - abs(v / W)) * peak
            y2 = gableY + sg * 0.043
            b.quad(
                (u + 0.004, y2, h - 0.043),
                (v - 0.004, y2, h - 0.043),
                (v - 0.004, y2, z2 + 0.01),
                (u + 0.004, y2, z1 + 0.01),
                lift(col, 0.7, 1.14),
                1,
                np.array([[0, 0], [0, 0.14], [(z2 - h) * 0.47, 0.14], [(z1 - h) * 0.47, 0]]),
            )
        b.box([0, gableY + sg * 0.1, h - 0.098], [w + 0.42, 0.251, 0.25], tar)
        b.box([0, gableY + sg * 0.205, h - 0.036], [w + 0.42, 0.075, 0.089], trim)
        for j in [-1, 1]:
            b.beam(
                (0, gableY + sg * 0.156, h + 0.225),
                (j * W * 0.76, gableY + sg * 0.156, h + 0.192 * peak),
                0.104,
                0.126,
                oak,
            )
            b.beam(
                (j * W * 0.85, gableY + sg * 0.166, h + 0.017),
                (j * W * 0.378, gableY + sg * 0.166, h + 0.53 * peak),
                0.127,
                0.18,
                tint(trim, 0.74),
            )
    timberwall(b, d, -W, W, 0.183, h, col, 1)
    firstPlank = len(b.parts)
    if stableyard:
        timberwall(b, 0, -W, -3.1, 0.19, h, col)
        timberwall(b, 0, 3.1, W, 0.19, h, col)
        timberwall(b, 0, -3.1, 3.1, 2.986, h, col)
    elif oven:
        wx = -2.428
        timberwall(b, 0, -W, wx - 0.55, 0.16, h, col)
        timberwall(b, 0, wx + 0.55, W, 0.16, h, col)
        timberwall(b, 0, wx - 0.55, wx + 0.55, 0.16, 1.022, col)
        timberwall(b, 0, wx - 0.55, wx + 0.55, 2.106, h, col)
        home.hotspot("bakery", (wx, -0.28, 1.524), 2.31, (wx, -2.30, 0))
    else:
        timberwall(b, 0, -W, W, 0.158, h, col)
    case_x = W * (0.795 if stableyard else 0.664 if work else 0.592)
    case_w = 1.01 if stableyard else 1.636 if work else 1.321
    fronts = [(case_x * s, 1.643, case_w, 1.471) for s in (-1, 1) if not (oven and s == -1)]
    moving = who in (0, 1, 2, 4, 5, 6, 7, 9)
    leaf = Piece("Door / " + name, "Entrances", animated=True) if moving else b
    if moving:
        fronts.append((0, hh * 0.5, doorW - 0.076, hh - 0.04))
    mill_wall(b, firstPlank, fronts, int(775 * x + 119 * y))
    if stableyard:
        stable(b, home)
    if oven:
        bakery(b, home, -2.428)
    if not stableyard:
        door(b, leaf, 0, 0, doorW, hh, tone, trim, details)
    if idx == 2:
        letterbox(b, home)
    if work:
        # A brass letter plate under the wreath.
        leaf.box((0, -0.214, 1.016), [0.482, 0.042, 0.149], brass, 6)
        leaf.box((0, -0.238, 1.016), [0.401, 0.017, 0.071], dark, 0)
        leaf.box((0, -0.253, 1.067), [0.428, 0.046, 0.026], gold, 6, rx(0.215))
        for j in [-1, 1]:
            leaf.orb((j * 0.217, -0.241, 1.016), 0.011, gold, 6, 8, 6)
        home.hotspot("workshop", (0, -0.357, 1.62), 3.21, (0.35, -4.32, 0))

    for s in [-1, 1]:
        if not (oven and s == -1):
            wx = case_x * s
            styles = {
                0: ("Toys", "Gifts"),
                1: ("Oven", "Oven"),
                2: ("Mail", "Library"),
                3: ("Pantry", "Inn"),
                4: ("Inn", "Tree"),
                5: ("Tree", "Pantry"),
            }
            style = styles[idx][int(s > 0)] if idx in styles else None
            window(
                b,
                wx,
                0,
                1.643,
                case_w,
                1.471,
                trim,
                home,
                "ffb456",
                0.98 if details else pick([0.61, 0.71, 0.24, 0.87]),
                style=style,
                deep=True,
            )
            if work:
                for side in (-1.0, 1.0):
                    b.box([wx + side * 1.164, -0.1, 1.633], [0.348, 0.078, 1.573], tint(tone, 0.83))
                    for z in [1.041, 2.19]:
                        b.box([wx + side * 1.161, -0.172, z], [0.36, 0.1, 0.079], tar)
            if details and not stableyard:
                x0 = wx - 0.987
                x1 = wx + 0.987
                garland(b, [[x0, -0.387, 1.041], [wx, -0.54, 0.795], [x1, -0.387, 1.041]], 0.176)
        if work or idx == 4:
            window(b, s * W * 0.663, 0, h - 0.84, 1.13, 0.84, trim, home, "ffc876", 0.72)
    if who in (6, 7, 9):
        with craft(1785 + who):
            sign(b, 0, -0.496, 2.823, 2.119, 6 + who)
            home.light((0, -1.052, 2.87), 0.919, 2.697, "ffdaa4")
            garland(b, [(-1.3, -0.456, 3.126), (0, -0.537, 3.246), (1.3, -0.456, 3.126)], 0.166)
    if idx >= 0:
        level = 3.454 if stableyard else (2.876 if not work else 3.09)
        sign(b, 0.0, -0.38, level, 2.77 if work else 2.21, idx)
        home.light((0, -1.0, level + 0.217), 0.74, 2.41, "ffd38f")
        if not stableyard:
            garland(
                b,
                [(-1.6, -0.297, level + 0.34), (0, -0.433, level + 0.462), (1.6, -0.297, level + 0.34)],
                0.26,
            )
    for s in [-1, 1]:
        if details or s == 1:
            px = s * (3.092 if stableyard else 1.497 if work else 1.141)
            zc = 2.09
            eased(b, [px, -0.269, zc + 0.454], [0.063, 0.615, 0.068], iron, 7)
            b.tube([[px, -0.427, zc + 0.184], [px, -0.427, zc + 0.468]], 0.018, iron, 7, 6)
            home.lamp([px, -0.427, zc], 1.1 if details else 0.55, 3.92, 0.915, 0.885)
    if details:
        garland(
            b,
            [
                [-W, -0.333, h - 0.26],
                [-W * 0.59, -0.378, h - 0.568],
                [0, -0.411, h - 0.117],
                [W * 0.59, -0.378, h - 0.568],
                [W, -0.333, h - 0.26],
            ],
            0.255,
        )
    if not work:
        window(b, 0, 0, h + 0.836, 1.012, 1.1, trim, home, "ffd17a", 0.78)
        if details:
            for s in [-1, 1]:
                b.box([s * 0.74, -0.191, h + 0.826], [0.225, 0.07, 1.044], tone)
        if idx == 4:
            b.box([0, -0.627, h - 0.13], [3.281, 1.421, 0.184], tar)
            b.box([0, -1.244, h + 0.622], [3.318, 0.165, 0.141], oak)
            for j in range(14):
                b.box([-1.539 + j * 0.233, -1.244, h + 0.264], [0.067, 0.087, 0.739], trim)
            snowedge(b, [[-1.714, -1.24, h + 0.684], [1.714, -1.24, h + 0.684]], 0.168)
    else:
        tower(b, 0, 1.592, h + peak - 0.441, home)
        wreath(b, np.array([0, -0.246, h + 1.543]), 1.008)
        spire(b, [0, -0.238, h + 1.571], 0.694, gold, 8, 0.35, 0.32, 16)
        source(home.pt(0, -1.2, h + 1.46), 1.454, 3.41)
        glow(home.pt(0, -0.448, h + 1.55), 2.46, "ffba42", 0.58)
        for s in [-1, 1]:
            window(b, s * 2.15, 0, h + 0.945, 0.933, 1.172, trim, home, "ffc35e", 0.76)
    for s in [-1, 1]:
        sub = Piece("Rear sash")
        window(
            sub,
            W * s * 0.487,
            0,
            1.63,
            1.227,
            1.375,
            trim,
            None,
            "ffb764",
            0.67,
            facing=(home, [0, d, 0], pi),
        )
        sub.consolidate()
        b.include(sub, [0, d, 0], rz(pi))
        pieces.pop("Rear sash")
        home.light([W * s * 0.487, d + 0.68, 1.59], 0.84, 3.52)
    slope = peak / W
    pitched(
        b,
        0,
        d * 0.5,
        w + 1.16,
        d + 1.27,
        h - 0.58 * slope,
        peak + 0.58 * slope,
        trim,
        home if details else None,
        details,
    )
    chimney(b, W * pick([-0.53, 0.58]), d * 0.723, h + peak * 0.78 + 0.924, home)
    if work or idx == 4:
        for s in [-1, 1]:
            ww = 1.33
            for j in (0.0, 1.0):
                b.box((s * W * 0.981, -0.551 - j * 0.055, 3.24 + j * 0.51), (0.164, 0.232, 0.21), oak)
            b.beam((s * W * 0.981, -0.13, h - 0.91), (s * W * 0.981, -0.62, h - 0.261), 0.174, 0.165, tar)
    frontages.details(b, home, spec, doorW, hh, tone, leaf)
    alpine.exterior(b, home, spec)
    if moving:
        alpine.entrance(b, leaf, home, doorW, hh, who)
    frontages.street_trades(b, home, idx)
    b.consolidate()


def houses():
    for recipe in parcels:
        building(recipe)
