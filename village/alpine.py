"""Snow guards, open galleries and copper drainage in a chalet's coordinate system."""

from mill import *
from joinery import *
from grove import bow, garland, spire


def pegs(b, x0, x1, y, z0, z1, tone):
    # Irregular countersunk nail heads and the end checks beside them.
    if x1 - x0 < 0.117 or z1 - z0 < 0.23:
        return
    with craft(int(12812 * x0 + 2147 * z0 + 1554 * y)):
        width = x1 - x0
        height = z1 - z0
        for end in (-1, 1):
            x = 0.5 * (x0 + x1) + rnd(-0.216, 0.216) * width
            margin = min(height * 0.296, rnd(0.114, 0.162) if z0 > 0.43 or end < 0 else rnd(0.346, 0.434))
            z = z0 + margin if end == 1 else z1 - margin
            radius = rnd(0.009, 0.014)
            center = A([x, y - 0.00086, z])
            axis = rx(pi * 0.5) @ rz(rnd(0.0, tau))
            # The dark socket is slightly elliptical where the wood has crushed.
            b.orb(center, [radius * 1.41, 0.0017, radius * 1.65], tint(tone, 0.438), 0, 9, 4)
            b.lathe(
                center,
                [(-0.0001, radius), (0.0024, radius * 1.017), (0.0043, 0.833 * radius), (0.0051, 0.001)],
                pick(["775d45", "725039", "8c7661", "473930"]),
                7,
                9,
                axis,
            )
            if r.random() < 0.54:
                b.box(center + front * 0.0053, [radius * 1.396, 0.0023, 0.0013], "342321", 7, axis)
            if r.random() > 0.435:
                continue
            u = np.linspace(0, 1, 16)
            length = min(0.61 * height, rnd(0.126, 0.414))
            jag = 0.0029 * np.sin(u * 11) + rnd(-0.018, 0.021) * u + rng.uniform(-0.0021, 0.0021, len(u))
            p = np.stack([x + jag, y - 0.0011 + 0.0 * u, z + end * u * length], -1)
            g = (0.00028 + 0.0044 * (1 - u) ** 1.39) * rng.uniform(0.572, 1.37, len(u))
            inner = p - g[:, None] * eye[0]
            outer = p + g[:, None] * eye[0]
            b.grid(np.stack([inner, outer]), tint(tone, 0.227), 0, n=front)
            lip = inner - np.sqrt(1 - u[:, None]) * (eye[0] * 0.00277 + eye[1] * 0.0011)
            b.grid(np.stack([inner, lip]), ramp(tone, "cb935d", 0.541), 0, n=norm(front + eye[0] * 0.721))
            if length > 0.198:
                t = np.linspace(0.0, 1.0, 10)
                branch = p[7] + np.stack(
                    [
                        t * rnd(0.017, 0.039) + rng.uniform(-0.0014, 0.0014, len(t)),
                        t * 0.00002,
                        end * t * length * 0.336,
                    ],
                    -1,
                )
                b.grid(
                    np.stack([branch, branch + 0.0022 * (1 - t[:, None]) * eye[0]]),
                    tint(tone, 0.274),
                    0,
                    n=front,
                )


def eaves(b, site, w, d, h, peak, idx):
    W = w * 0.5
    bottom = h - 0.58 * peak / W
    for s in (-1, 1):
        a = (W + 0.69) * s
        copper = pick(["946742", "976441", "876046", "567569"])
        # Rolled metal trough, beads, clips and a reinforced collector.
        line = np.linspace(-0.75, d + 0.74, 15)
        u = np.linspace(0.0, pi, 9)[:, None]
        gutter = np.stack(
            [
                a + 0.118 * np.cos(u) + 0.0 * line,
                line + 0.0 * u,
                bottom - 0.139 - 0.119 * np.sin(u) + line * 0.003,
            ],
            axis=-1,
        )
        b.grid(gutter, copper, 6)
        for k in (-1, 1):
            b.tube(gutter[(k + 1) * 4], 0.014, "bf935f", 6, 7)
        for t in np.arange(-0.491, d + 0.74, 1.16):
            p = gutter[:, 0, :] - [0, -0.75 - t, 0.009]
            b.tube(p, 0.021, "49372e", 7, 6)
            b.beam((a, t, bottom - 0.241), (s * (W + 0.037), t, bottom - 0.355), 0.054, 0.051, "654122", 1)
        for j in range(3):
            y = (d + 0.89) * (0.14 + 0.327 * j) - 0.48
            drift(
                b,
                [a, y, bottom - 0.128],
                0.232,
                (d + 0.89) * rnd(0.17, 0.37),
                rnd(0.102, 0.183),
                8,
                12,
                j * 1.72,
            )
        for y in [-0.747, d + 0.74]:
            b.lathe(
                [a, y, bottom - 0.141],
                [(0, 0.009), (0.0, 0.121), (0.019, 0.122), (0.027, 0.101), (0.027, 0.005)],
                copper,
                6,
                16,
                rx(pi * 0.5),
                [1, 1, 0.682],
            )
        base = A([s * (W + 0.127), 0.164, 0.0])
        b.lathe(
            (a, 0.164, bottom - 0.446),
            [(0, 0.058), (0.051, 0.063), (0.088, 0.103), (0.177, 0.133), (0.199, 0.142), (0.223, 0.148)],
            copper,
            6,
            14,
        )
        elbow = [
            base + [s * 0.14, -0.098, 0.131],
            base + [s * 0.023, -0.01, 0.227],
            base + up * 0.353,
            base + up * (bottom - 0.861),
            base + up * (bottom - 0.778),
            [a - 0.106 * s, 0.164, bottom - 0.567],
            [a - 0.024 * s, 0.164, bottom - 0.504],
            [a, 0.164, bottom - 0.389],
        ]
        b.tube(elbow, 0.064, copper, 6, 12)
        for j, z in enumerate([0.33, 0.719, bottom - 0.87]):
            b.lathe(
                base + up * z,
                [(-0.031, 0.066), (-0.024, 0.075), (0.024, 0.075), (0.033, 0.065)],
                "50362a" if j == 1 else "b17e4b",
                6,
                12,
            )
            b.box(base + [-s * 0.052, 0, z], [0.147, 0.044, 0.033], iron, 7)
        if idx < 0:
            continue
        for j in range(4):
            t = rnd(-0.683, 0.43 * d)
            for k in range(r.randint(2, 7)):
                y = t + 0.048 * k + rnd(-0.013, 0.014)
                L = rnd(0.081, 0.366) * (1.0 + 0.23 * cos(k))
                b.lathe(
                    [a + s * 0.11, y, bottom - 0.14],
                    [(-L, 0.0006), (-L * 0.79, 0.008), (-L * 0.38, 0.015), (-0.019, 0.029), (0.037, 0.038)],
                    "c7e1ef",
                    FROZEN,
                    8,
                    ry(rnd(-0.066, 0.066)),
                )
        # Sparse runs of translucent icicles at the exposed lip of the gable.
        for j in range(4):
            center = [0.23, 0.54, 0.75, 0.915][j] + rnd(-0.082, 0.041)
            for k in range(r.randint(3, 8)):
                t = center + 0.012 * k
                if t > 0.995:
                    continue
                centerZ = h + peak - t * (peak + 0.58 * peak / W) + 0.226
                L = rnd(0.083, 0.445) * (1.23 - 0.13 * k)
                rad = rnd(0.012, 0.036)
                b.lathe(
                    [s * t * (W + 0.622), -0.827, centerZ],
                    [
                        (-L, 0.001),
                        (-L * 0.65, 0.331 * rad),
                        (-L * 0.44, 0.529 * rad),
                        (-L * 0.12, 0.91 * rad),
                        (0.047, rad),
                        (0.112, rad * 1.3),
                    ],
                    "bfd7ea",
                    FROZEN,
                    8,
                    ry(0.012 * s),
                )


def gallery(b, site, x, z, width, depth, style):
    # Balusters are either pierced wood, turned larch, or bent strip iron.
    wood, trim, board = [
        ("724032", "f3cd93", "a13d30"),
        ("623a28", "d6a165", "3e6154"),
        ("5e3427", "d29f58", "293438"),
    ][style]
    W = width * 0.5
    y = -depth
    eased(b, [x, y * 0.51, z - 0.061], [width + 0.12, depth * 1.08, 0.129], wood, SASH, rad=0.012)
    eased(b, [x, y - 0.084, z - 0.094], [width + 0.11, 0.068, 0.091], trim, SASH)
    eased(b, [x, y - 0.076, z - 0.174], [width + 0.172, 0.082, 0.062], tar, SASH)
    drift(b, [x, y * 0.54, z + 0.012], width + 0.11, depth * 0.96, 0.095, 29, 9, width)
    top = 0.573 if style != 2 else 0.503
    for s in (-1, 1):
        xx = x + s * (W - 0.042)
        bracket = xx - 0.167 * s
        molding(b, [bracket, -0.087, z - 0.61], [bracket, y + 0.098, z - 0.129], 0.111, 0.126, wood)
        eased(b, [bracket, y * 0.5, z - 0.182], [0.189, depth + 0.26, 0.12], wood, SASH)
        bolt(b, [bracket, y - 0.137, z - 0.182], 0.026, brass)
        eased(b, [xx, y, z + 0.503 * top], [0.114, 0.122, top + 0.213], board, SASH)
        for off in (0.124, top - 0.084, top + 0.093):
            eased(b, [xx, y, z + off], [0.138, 0.147, 0.037], trim, SASH, rad=0.005)
        b.orb([xx, y, z + top + 0.172], 0.079, "c88a45", 6, 12, 8)
        b.drop([xx, y, z + top + 0.228], 0.183, 0.192, 0.118)
        for off in (0.073, top):
            eased(b, [xx, y * 0.534, z + off], [0.092, depth * 0.921, 0.092], wood, SASH)
        for f in (0.35, 0.55, 0.75):
            eased(b, [xx, f * y, z + top * 0.522], [0.058, 0.064, top - 0.065], trim, SASH)
        drift(b, [xx, y * 0.55, z + top + 0.084], 0.145, depth * 0.835, 0.11, 9, 7)
    for off in (0.067, top):
        eased(b, [x, y, z + off], [width + 0.033, 0.134, 0.093], wood, SASH)
        eased(b, [x, y - 0.071, z + off], [width - 0.087, 0.026, 0.031], trim, SASH, rad=0.004)
    drift(b, [x, y, z + top + 0.096], width + 0.085, 0.224, 0.165, 39, 11, x + 0.11)
    span = width - 0.276
    n = int(round(span / (0.276 if style != 1 else 0.185)))
    for i in range(n):
        xx = x + (i + 0.5 - n * 0.5) * span / n
        if style == 1:
            b.lathe(
                [xx, y, z],
                [
                    (0.083, 0.058),
                    (0.143, 0.054),
                    (0.169, 0.031),
                    (0.242, 0.062),
                    (0.347, 0.041),
                    (0.371, 0.047),
                    (0.402, 0.029),
                    (0.495, 0.032),
                    (0.51, 0.06),
                    (0.55, 0.061),
                ],
                trim,
                SASH,
                10,
            )
            b.lathe([xx, y, z], [(0.222, 0.064), (0.251, 0.063)], board, 29, 10)
        elif style == 2:
            for s in (-1, 1):
                a = np.linspace(0, pi, 13)
                pts = np.stack([xx + s * 0.133 * np.sin(a), y + 0.0 * a, z + 0.275 + 0.211 * np.cos(a)], -1)
                b.tube(pts, 0.014, "463934", 7, 6)
            b.tube([[xx, y, z + 0.061], [xx, y, z + top]], 0.011, "846346", 6, 5)
            b.orb([xx, y, z + 0.312], 0.047, trim, 6, 8, 5)
        else:
            dz = np.array([0.108, 0.178, 0.218, 0.268, 0.355, 0.403, 0.451, 0.512, 0.552])
            side = (
                np.array([0.119, 0.117, 0.071, 0.089, 0.123, 0.119, 0.074, 0.091, 0.114]) * span / n / 0.263
            )
            profile = np.stack([side, 0.0 * side, dz], -1)
            b.grid(
                A([x + (xx - x), y, z]) + np.stack([profile * [-1, 1, 1], profile]), board, SASH, n=front
            )
            for s in (-1, 1):
                b.tube(A([xx, y, z]) + profile * [s, 1, 1], 0.011, trim, SASH, 6)
            size = 0.094 if i % 2 else 0.081
            eased(b, [xx, y - 0.022, z + 0.342], [size, 0.022, size], trim, 29, ry(pi * 0.25), rad=0.004)
            bolt(b, [xx, y - 0.035, z + 0.342], 0.018, "b84b29")
    if style != 2:
        garland(
            b,
            [
                [x - W, y - 0.08, z + top],
                [x - W * 0.48, y - 0.142, z + top - 0.166],
                [x, y - 0.154, z + top - 0.217],
                [x + W * 0.48, y - 0.142, z + top - 0.166],
                [x + W, y - 0.08, z + top],
            ],
            0.162,
        )
        bow(b, [x, y - 0.274, z + top - 0.23], 0.425)
    else:
        for i in range(n):
            pos = [x + (i + 0.5 - n * 0.5) * span / n, y - 0.089, z + 0.311]
            b.orb(pos, 0.022, "ffd679", 12, 6, 5)
    site.light([x, y + 0.22, z + 0.491], 0.213, 1.571, "ffb454")


def exterior(b, site, spec):
    name, p, theta, w, d, h, peak, col, trim, idx = spec
    from frontages import shutter

    with craft(11193 + int(w * 201)):
        eaves(b, site, w, d, h, peak, idx)
        if idx == 0:
            for s in (-1, 1):
                gallery(b, site, s * 2.15, h + 0.131, 1.78, 0.601, 0)
        elif idx in (1, 2, 5) or name in ("Weavers", "Woodcutters", "Tavern"):
            style = 1 if idx == 1 else 2 if idx == 2 else 0
            gallery(b, site, 0, h + 0.125, 2.77 if idx != 2 else 2.138, 0.592 if idx != 2 else 0.476, style)
            for s in (-1, 1):
                shutter(
                    b,
                    s * 0.856,
                    h + 0.836,
                    0.369,
                    1.128,
                    s,
                    ["315150", "284639", "7c3d31"][style],
                    s * 0.154,
                )
        if idx in (0, 1, 2, 3, 4, 5):
            # Gilded incised stars in the shadow of the bargeboards.
            for s in (-1, 1):
                cx = s * w * 0.257
                cz = h + 0.611
                if idx != 0:
                    spire(b, [cx, -0.242, cz], 0.214 if idx == 3 else 0.197, "e1b065", 8, 0.197, 0.16, 6)
                    bolt(b, [cx, -0.289, cz], 0.045, "fff0c1", 16)
        if idx < 0:
            for side in (-1, 1):
                for s in (-1, 1):
                    x = side * w * 0.296 + s * 0.957
                    if abs(x) + 0.199 < w * 0.491:
                        shutter(
                            b,
                            x,
                            1.643,
                            0.331,
                            1.47,
                            s,
                            pick(["74412d", "40604d", "76452b", "774538"]),
                            s * 0.148,
                        )


def entrance(b, leaf, home, w, h, idx):
    # The hinge, lock plate and carved panels share a pivot at the jamb.
    pivot = A([-0.5 * w + 0.032, -0.194, 0.0])
    leaf.consolidate()[0][:] -= pivot
    home.put(leaf.name, pivot)
    world.setdefault("entries", []).append([leaf.name, *home.pt(0, -0.183, 0), home.a, w, h, idx])
    if idx in (0, 1, 2, 4, 5, 6, 7, 9):
        with craft(1173 + idx):
            for i in range(6):
                u = ((i + 0.5) / 6 - 0.5) * (w - 0.067)
                eased(
                    leaf,
                    A([u, -0.016, h * 0.486]) - pivot,
                    [w / 6 - 0.017, 0.018, h - 0.214],
                    lift("764331", 0.86, 1.115),
                    SASH,
                    rad=0.004,
                )
            for z in (0.295, h - 0.261):
                eased(leaf, A([0, 0.012, z]) - pivot, [w - 0.114, 0.037, 0.113], tar, SASH)
            eased(leaf, A([w * 0.36, 0.028, 1.19]) - pivot, [0.091, 0.038, 0.289], iron, 7)
            leaf.orb(A([w * 0.36, 0.09, 1.24]) - pivot, 0.066, brass, 6, 14, 10)
            glow(home.pt(0.047, -0.067, 1.959), 0.79, "ffbf6a", 0.431)
        return
    with craft(idx * 719 + 311):
        depth = 2.21
        for sign in (-1, 1):
            b.box(
                [sign * (w * 0.5 + 0.202), depth * 0.5, h * 0.5],
                [0.147, depth + 0.116, h + 0.061],
                "88533a",
                SASH,
            )
        b.box([0, depth * 0.5, h + 0.037], [w + 0.39, depth + 0.11, 0.099], oak)
        b.box([0, depth * 0.5, 0.126], [w + 0.39, depth + 0.11, 0.169], oak)
        b.box([0, depth, h * 0.5], [w + 0.417, 0.21, h + 0.37], "cc9561", SASH)
        for k in range(10):
            x = (k - 4.5) * (w + 0.33) * 0.1
            b.box(
                [x, depth - 0.152, h * 0.5],
                [0.095 * (w + 0.33), 0.104, h],
                lift("aa7350", 0.83, 1.12),
                SASH,
            )
        b.box([0.0, depth - 0.249, 1.441], [1.226, 0.112, 1.513], tar)
        b.box([0.0, depth - 0.315, 1.441], [1.109, 0.043, 1.393], "f9ae56", 61)
        for x in (-0.533, 0, 0.533):
            b.box([x, depth - 0.346, 1.441], [0.046, 0.043, 1.389], oak)
        for z in (0.772, 1.188, 1.627, 2.095):
            b.box([0, depth - 0.348, z], [1.109, 0.033, 0.039], oak)
        # Hanging enamel shade and a shelf with ribbon-bound parcels.
        b.tube([[0.161, 0.94, h], [0.161, 0.94, h - 0.337]], 0.013, iron, 7, 5)
        b.lathe(
            [0.161, 0.94, h - 0.372],
            [(0.0, 0.26), (0.027, 0.255), (0.116, 0.094), (0.159, 0.066)],
            "aa5130",
            6,
            18,
        )
        b.orb([0.161, 0.94, h - 0.407], 0.084, "ffe59b", 4, 12, 8)
        eased(b, [-0.063, depth - 0.617, 0.847], [1.401, 0.41, 0.091], oak)
        for s in (-1, 1):
            b.box([s * 0.569, depth - 0.61, 0.449], [0.076, 0.234, 0.79], tar)
        for j in range(3):
            p = A([-0.498 + j * 0.43, depth - 0.608, 0.893])
            u, v, t = rnd(0.191, 0.368), 0.29, rnd(0.143, 0.321)
            b.box(p + up * t * 0.5, [u, v, t], pick(["9c3630", "bf7e3a", "427460"]), 22)
            b.box(p + up * t * 0.5, [0.046, v + 0.01, t + 0.01], gold, 6)
            b.box(p + up * t * 0.5, [u + 0.01, 0.052, t + 0.01], gold, 6)
        home.light([0.184, 1.119, 1.836], 2.42, 2.65, "ffad51")
        glow(home.pt(0.161, 0.94, h - 0.407), 1.228, "ffb95a", 0.61)


def twigs(b, origin, scale, berry=False):
    for j in range(8):
        a = j * 2.399
        heading = np.array([cos(a), sin(a), 0.0])
        base = origin + heading * 0.067 * scale
        q = base + scale * (up * rnd(0.248, 0.549) + heading * rnd(0.088, 0.268))
        tip = q + scale * (up * rnd(0.144, 0.28) + heading * rnd(-0.032, 0.193))
        b.tube(
            [base, (base + q) * 0.5 - heading * 0.039 * scale, q, tip],
            A([0.009, 0.008, 0.006, 0.003]) * scale,
            "683a2b",
            1,
            5,
            cap=False,
        )
        for k in range(3):
            point = q + (tip - q) * (0.273 * k)
            end = point + scale * (
                up * rnd(0.041, 0.122) + rz(rnd(-1.86, 1.86)) @ heading * rnd(0.042, 0.129)
            )
            b.tube([point, end], A([0.005, 0.002]) * scale, "87452f", 1, 4, cap=False)
            if berry and j % 2 == 0:
                for n in range(4):
                    p = end + scale * rng.normal(0, 0.013, 3)
                    b.orb(p, 0.016 * scale, pick(["c53b28", "ad201b", "ed4625"]), 29, 6, 4)
                b.drop(end + up * 0.022 * scale, 0.056 * scale, 0.043 * scale, 0.032 * scale, seg=6)


def outdoors():
    from valley import floor, tree

    with craft(17714):
        b = Piece("Red winter berries", "Winter forest")
        twigs(b, np.zeros(3), 1.0, True)
        b = Piece("Osier", "Winter forest")
        twigs(b, np.zeros(3), 1.0)
        bank = Piece("Wind cornices", "Valley", True)
        for i, (x, y) in enumerate(
            [
                (-2.87, -14.921),
                (3.36, -14.7),
                (-3.29, -3.767),
                (3.71, -3.742),
                (5.27, -1.778),
                (-5.91, -2.059),
                (-5.319, 9.295),
                (-6.19, 10.06),
                (-8.57, 13.43),
                (6.042, 14.07),
                (13.576, 7.432),
                (-9.44, -17.413),
                (13.92, -3.927),
                (20.22, -2.618),
                (15.96, 9.0),
                (-11.416, 8.906),
                (1.282, 13.397),
                (5.776, -15.99),
            ]
        ):
            z = float(floor(x, y))
            place("Red winter berries", (x, y, z - 0.12), rnd(0, tau), rnd(0.763, 1.212))
            for k in range(3):
                u = x + rnd(-0.624, 0.624)
                v = y + rnd(-0.262, 0.262)
                z = float(floor(u, v))
                drift(
                    bank,
                    [u, v, z - 0.011],
                    rnd(0.82, 1.64),
                    rnd(0.46, 0.93),
                    rnd(0.196, 0.426),
                    15,
                    9,
                    i + k * 1.72,
                )
                if k == 1:
                    place("Osier", (u, v, z - 0.074), rnd(0, tau), rnd(0.493, 0.881))
        for sign in (-1, 1):
            for x in np.linspace(-22.0, 24.0, 32):
                if min(abs(x), abs(x - 17)) < 2.87:
                    continue
                y = -9.2 + sign * rnd(3.21, 4.087)
                z = float(floor(x, y))
                if z < -0.39:
                    continue
                drift(
                    bank,
                    [x, y, z - 0.059],
                    rnd(1.34, 2.861),
                    rnd(0.683, 1.61),
                    rnd(0.441, 0.76),
                    17,
                    11,
                    x * 1.6,
                )
                if r.random() < 0.473:
                    place("Osier", (x, y, z - 0.134), rnd(0, tau), rnd(0.812, 1.026))
        # Wind-deposited tongues of snow radiate away from obstacles.
        for key in ("Sapling 0", "Sapling 1", "Spruce 0", "Spruce 1", "Spruce 2"):
            for x, y, z, a, h, *other in pieces[key].copies:
                if x * x + y * y > 24**2:
                    continue
                for i in range(3):
                    f = 0.5 * h * (i + 1) / 3.0
                    v = 0.119 * h * sin(a + 1.93 * i)
                    x0 = x + f * 0.391
                    base = float(floor(x0, y + v))
                    drift(
                        bank,
                        [x0, y + v, base - 0.077],
                        f * 1.044 + 0.482,
                        0.201 * h,
                        0.257 + 0.049 * h,
                        16,
                        10,
                        i + a,
                    )
        for i in range(24):
            angle = tau * (i + rnd(-0.35, 0.35)) / 24.0
            p = A([tree[0] + 2.18 * cos(angle), tree[1] + 2.18 * sin(angle)])
            if abs(p[0] - tree[0]) < 0.801 and p[1] < tree[1]:
                continue
            drift(
                bank,
                [*p, float(floor(*p)) - 0.016],
                rnd(0.35, 0.823),
                rnd(0.41, 0.761),
                rnd(0.134, 0.29),
                13,
                8,
                i + 0.583,
            )


def forest_edge():
    from valley import floor, tree

    # Lower boughs along the river and in the gaps between isolated chalets.
    with craft(16272):
        for x, y, h in [
            (-7.431, -4.025, 3.618),
            (7.516, -4.119, 3.238),
            (6.675, -4.717, 1.746),
            (2.753, 13.853, 4.46),
            (0.27, 17.832, 6.99),
            (0.881, 18.436, 3.42),
            (-8.99, 10.05, 3.343),
            (-6.692, 8.489, 2.63),
            (-9.24, 10.622, 5.391),
            (3.172, -14.191, 3.832),
            (3.892, -14.077, 2.117),
            (-12.883, -4.317, 4.21),
            (13.408, -2.729, 2.017),
            (19.209, -4.42, 4.671),
            (17.107, 11.917, 5.88),
            (16.47, 12.28, 3.911),
            (5.679, 14.578, 5.42),
            (6.232, 14.54, 2.647),
        ]:
            k = "Spruce " + str(r.randrange(3)) if h > 4.1 else "Sapling " + str(r.randrange(2))
            place(k, (x, y, float(floor(x, y)) - 0.139), rnd(0.0, tau), h, 0, rnd(-0.045, 0.04))
            circle((x, y), 0.094 * h)
        seeds = []
        for key in ("The star fir", "Sapling 0", "Sapling 1", "Spruce 0", "Spruce 1", "Spruce 2"):
            ob = pieces[key]
            if not hasattr(ob, "shedding"):
                continue
            for x, y, z, yaw, sx, sy, sz, pitch, roll in ob.copies:
                if x * x + y * y > 25 * 25:
                    continue
                rot = rz(yaw) @ ry(roll) @ rx(pitch)
                candidates = r.sample(ob.shedding, min(9 if key == "The star fir" else 3, len(ob.shedding)))
                for pt in candidates:
                    q = A([x, y, z]) + rot @ (pt * [sx, sy, sz])
                    base = float(floor(*q[:2]))
                    if q[2] - base > 1.0:
                        seeds.append([*q, base])
        world["dust"] = np.round(seeds, 4)
        # A broken tree line on the middle slope gives parallax in sleigh flight.
        for k in range(3):
            piece = Piece("Larch skyline " + str(k), "Winter forest", False, False, False)
            import timberline

            timberline.larches(piece, k)
        for i in range(560):
            a = tau * (i + rnd(-0.21, 0.21)) / 560
            distance = rnd(53, 78)
            z = 0.764 + 1.316 * sin(a * 8.0) + 0.77 * cos(a * 14.113) + 0.114 * (distance - 54.0)
            height = rnd(4.667, 8.761) * (1.0 + 0.242 * cos(a * 11.7))
            place(
                "Larch skyline " + str(i % 3),
                (cos(a) * distance, sin(a) * distance, z),
                rnd(0.0, tau),
                height,
            )
