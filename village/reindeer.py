"""Reindeer on the river path. Each shape has a local origin at a joint."""

from mill import *
from joinery import craft, PELT


def piece(name, part):
    return Piece(name + " / " + part, "River crossing", here=True, animated=True)


def hairs(b, flow, count, width=0.004, extent=0.027):
    v, n, uv, rgbk, faces = b.parts[-1]
    tri = faces - b.count + len(v)
    a, d, e = v[tri].transpose(1, 0, 2)
    area = np.linalg.norm(np.cross(d - a, e - a), axis=1)
    ids = tri[rng.choice(len(tri), count, p=area / area.sum())]
    f = rng.uniform(size=(count, 2))
    f[f.sum(1) > 1] = 1 - f[f.sum(1) > 1]
    weights = np.column_stack([1 - f.sum(1), f])[:, :, None]
    interp = lambda x: (x[ids] * weights).sum(1)
    t = interp(uv)
    root = interp(v)
    right = norm(interp(n))
    direction = norm(A(flow) + rng.normal(0, 0.162, (count, 3)))
    side = norm(np.cross(direction, right))
    pointing = norm(0.47 * right + np.cross(right, side))
    tip = root + pointing * rng.uniform(0.27 * extent, 1.22 * extent, (count, 1))
    w = width * rng.uniform(0.52, 1.19, (count, 1))
    col = interp(rgbk)[:, :3] * rng.uniform(0.942, 1.057, (count, 1))
    points = np.stack((root - side * w, root + side * w, tip), axis=1)
    b.add(
        points,
        np.arange(count * 3).reshape(-1, 3),
        np.repeat(col, 3, axis=0),
        PELT,
        np.repeat(right, 3, axis=0),
        np.repeat(t, 3, axis=0),
    )


def section(b, stations, colors, flow=None, num=0, steps=32, rays=26, axis=1, guard=0.028):
    # Sections give the axial distance, centreline offset and the two radii.
    h = fcurve(stations, np.linspace(0, 1, steps))
    t = np.arange(rays)[None, :] * (tau / rays)
    u, c, w, r = [arr[:, None] for arr in h.T]
    x = np.maximum(0.0003, w) * np.cos(t)
    z = np.maximum(0.0003, r) * np.sin(t) + c
    d = u + 0 * t
    v = np.stack([x, d, z] if axis == 1 else [x, z, -d], axis=2)
    uv = np.stack([t * 0.116 + d * 0.038, d], axis=2)
    color = colors(d, x, np.sin(t) + 0 * d) if callable(colors) else colors
    b.grid(v, color, PELT, True, True, uv=uv)
    if num:
        hairs(b, flow, num, guard * 0.089, guard)


def ruff(b, calf):
    cocoa, shadow, biscuit, white = (
        ("c58a60", "714434", "e4b07d", "ffeed2") if calf else ("956446", "472e2c", "d4a875", "f3e5cd")
    )

    def coat(y, x, h):
        flow = 0.036 * np.sin(y * 18) + 0.017 * np.sin(y * 54 + x * 3) + 0.085 * y
        side = ramp(cocoa, biscuit, smooth((h - 0.206 + flow) * -2.3)[..., None] * 0.727)
        rim = smooth((0.29 - np.abs(x)) / 0.244) * smooth((h - 0.49) * 2.0)
        side = ramp(side, shadow, (0.858 * rim)[..., None])
        tummy = smooth((-h - 0.446 + flow) * 4.67)
        tail = smooth((y - 0.439 - 0.212 * np.abs(h + 0.15)) * 8.6)
        side = ramp(side, white, np.maximum(tummy, tail)[..., None])
        if calf:
            for j in range(17):
                xx, zz = rnd(-0.3, 0.46), rnd(0.102, 0.707)
                spot = smooth(2.0 - ((y - xx) / 0.029) ** 2 - ((h - zz) / 0.084) ** 2)
                side = ramp(side, white, spot[..., None] * 0.821)
        return side

    section(
        b,
        [
            [-0.602, -0.042, 0.002, 0.006],
            [-0.551, -0.028, 0.138, 0.178],
            [-0.447, 0.014, 0.219, 0.292],
            [-0.314, 0.018, 0.254, 0.344],
            [-0.072, -0.007, 0.267, 0.335],
            [0.212, 0.003, 0.239, 0.282],
            [0.382, 0.021, 0.236, 0.277],
            [0.529, 0.01, 0.198, 0.238],
            [0.615, -0.031, 0.126, 0.151],
            [0.649, -0.065, 0.001, 0.005],
        ],
        coat,
        [0, 0.82, -0.43],
        1719,
        57,
        38,
    )
    return cocoa, shadow, biscuit, white


def throat(b, colors, ribbon):
    cocoa, shadow, biscuit, white = colors

    def pelage(y, x, h):
        frill = 0.085 * np.sin(y * 53 + x * 27) + 0.149 * np.sin(y * 24)
        shade = ramp(white, biscuit, smooth((h + 0.44 + frill) * 1.87)[..., None] * 0.9)
        return ramp(shade, cocoa, smooth((h - 0.057 + frill * 0.58) * 1.82)[..., None])

    section(
        b,
        [
            [-0.646, 0.016, 0.079, 0.102],
            [-0.538, 0.014, 0.122, 0.153],
            [-0.418, 0.018, 0.139, 0.174],
            [-0.264, 0.011, 0.158, 0.196],
            [-0.076, -0.032, 0.201, 0.242],
            [0.069, -0.041, 0.19, 0.201],
            [0.174, 0, 0.011, 0.02],
        ],
        pelage,
        [0, 0.97, -0.45],
        1305,
        34,
        32,
        guard=0.052,
    )
    # The upper and lower saddle stitches are spaced independently of the studs.
    profile = [
        [-0.408, 0.017, 0.145, 0.179],
        [-0.405, 0.017, 0.152, 0.188],
        [-0.316, 0.012, 0.162, 0.204],
        [-0.31, 0.012, 0.154, 0.197],
    ]
    section(b, profile, ribbon, steps=7, rays=47)
    b.parts[-1][3][:, 3] = 30
    for y in [-0.394, -0.323]:
        a = np.linspace(0, tau, 49)
        r = (y + 0.408) / 0.097
        p = np.stack(
            [np.cos(a) * (0.157 + r * 0.009), a * 0 + y, 0.014 + np.sin(a) * (0.19 + r * 0.016)], 1
        )
        b.tube(p, 0.00299, cream, 6, 6, eye[1], False)
        for i in range(0, 48, 2):
            b.tube([p[i], p[i + 1]], 0.0014, white, 0, 4)
    for a in -pi / 2 + np.arange(14) * tau / 14:
        b.orb([0.16 * cos(a), -0.358, 0.013 + 0.201 * sin(a)], [0.01, 0.012, 0.01], gold, 6, 8, 6)


def bell(b):
    arc = np.linspace(0, tau, 17)
    b.tube(
        np.stack([arc * 0, np.sin(arc) * 0.018, np.cos(arc) * 0.019 - 0.011], 1),
        0.0037,
        gold,
        6,
        7,
        eye[0],
        False,
    )
    b.lathe(
        [0, 0, 0],
        [
            (-0.105, 0.056),
            (-0.097, 0.056),
            (-0.089, 0.046),
            (-0.066, 0.038),
            (-0.042, 0.032),
            (-0.029, 0.023),
            (-0.025, 0.001),
        ],
        "dea951",
        6,
        23,
    )
    b.orb([0, 0, -0.099], [0.051, 0.051, 0.003], tar, 7, 17, 5)
    b.orb([0, 0, -0.111], 0.012, brass, 6, 11, 7)
    for radius, z in [(0.056, -0.1), (0.038, -0.06)]:
        b.tube(
            np.stack([np.cos(arc) * radius, np.sin(arc) * radius, arc * 0 + z], 1),
            0.0025,
            "ffdd86",
            6,
            6,
            up,
            False,
        )


def rack(b, side, calf):
    def horn(points, radii):
        u = np.linspace(0, 1, 3 * len(points) + 1)
        pos = fcurve(points, u)
        pos[:, 0] *= side
        pos[:, 2] *= 1 + 0.031 * side
        rad = np.maximum(0.0007, fcurve(A(radii).reshape(-1, 1), u)[:, 0])
        b.tube(pos, rad, "ceac7e", PELT, 10, eye[0], False)
        part = b.parts[-1][3]
        part[:, :3] = np.repeat(
            ramp("865338", "ffe9bb", smooth((pos[:, 2] - 0.157) * 1.624 + 0.281 * u)[:, None]), 10, axis=0
        )

    if calf:
        horn(
            [[0.07, 0.028, 0.092], [0.107, 0.046, 0.179], [0.119, 0.061, 0.243], [0.125, 0.03, 0.286]],
            [0.018, 0.017, 0.011, 0.001],
        )
        horn([[0.113, 0.04, 0.196], [0.097, 0.004, 0.219], [0.079, -0.014, 0.235]], [0.012, 0.01, 0.001])
        return
    horn(
        [
            [0.076, 0.019, 0.106],
            [0.104, 0.032, 0.205],
            [0.197, 0.113, 0.296],
            [0.296, 0.219, 0.354],
            [0.344, 0.257, 0.445],
            [0.348, 0.238, 0.547],
            [0.315, 0.177, 0.66],
            [0.267, 0.098, 0.718],
            [0.218, 0.031, 0.746],
        ],
        [0.036, 0.032, 0.029, 0.026, 0.023, 0.023, 0.021, 0.013, 0.001],
    )
    horn(
        [[0.111, 0.042, 0.203], [0.133, -0.047, 0.236], [0.117, -0.167, 0.269], [0.096, -0.194, 0.337]],
        [0.026, 0.018, 0.011, 0.001],
    )
    horn([[0.115, -0.137, 0.263], [0.128, -0.206, 0.273], [0.138, -0.251, 0.305]], [0.014, 0.01, 0.001])
    horn(
        [[0.162, 0.082, 0.268], [0.197, 0.029, 0.303], [0.24, -0.064, 0.372], [0.266, -0.084, 0.433]],
        [0.025, 0.021, 0.015, 0.001],
    )
    horn([[0.229, -0.041, 0.35], [0.237, -0.096, 0.372], [0.226, -0.156, 0.39]], [0.016, 0.01, 0.001])
    horn([[0.34, 0.244, 0.518], [0.381, 0.273, 0.592], [0.408, 0.233, 0.677]], [0.016, 0.012, 0.001])
    horn([[0.316, 0.182, 0.651], [0.321, 0.152, 0.728], [0.302, 0.086, 0.801]], [0.017, 0.012, 0.001])
    horn([[0.281, 0.118, 0.695], [0.259, 0.094, 0.747], [0.221, 0.056, 0.798]], [0.013, 0.01, 0.001])
    # Corrugated coronet at the base of each antler.
    for i in range(9):
        a = tau * i / 9
        b.orb([side * (0.087 + 0.03 * cos(a)), 0.024 + 0.027 * sin(a), 0.145], 0.011, "a5784a", PELT, 8, 5)


def features(head, eyeGroup, calf, colors):
    cocoa, shadow, biscuit, white = colors

    def mask(y, x, h):
        muzzle = smooth((-y - 0.209 - 0.055 * (h - 0.15)) * 19)
        streak = smooth((0.038 - abs(x)) / 0.045) * smooth((y + 0.22) * 13) * smooth((0.03 - y) * 11)
        blush = ramp(cocoa, shadow, (0.49 * smooth((h - 0.063) * 2))[..., None])
        blush = ramp(blush, biscuit, streak[..., None])
        return ramp(blush, white, np.maximum(muzzle, smooth((-h - 0.379) * 3.49))[..., None])

    section(
        head,
        [
            [-0.32, -0.113, 0.013, 0.005],
            [-0.305, -0.126, 0.077, 0.064],
            [-0.273, -0.114, 0.09, 0.078],
            [-0.221, -0.093, 0.082, 0.085],
            [-0.163, -0.071, 0.095, 0.102],
            [-0.085, -0.024, 0.122, 0.139],
            [-0.011, -0.006, 0.142, 0.159],
            [0.083, -0.008, 0.124, 0.141],
            [0.15, -0.023, 0.072, 0.089],
            [0.174, -0.027, 0.001, 0.006],
        ],
        mask,
        [0, 0.86, -0.38],
        504,
        36,
        26,
        guard=0.018,
    )
    head.orb([0, -0.32, -0.104], [0.076, 0.046, 0.044], "38212a", 13, 24, 16, rx(0.123))
    head.tube([[0, -0.354, -0.123], [0, -0.34, -0.143], [0, -0.312, -0.163]], 0.0026, tar, 0, 5)
    for side in (-1, 1):
        head.orb(
            [side * 0.045, -0.355, -0.096],
            [0.016, 0.007, 0.01],
            "190e16",
            0,
            13,
            9,
            rz(0.571 * side) @ ry(-0.353 * side),
        )
        lip = fcurve(
            [
                [0, -0.311, -0.161],
                [side * 0.054, -0.3, -0.167],
                [side * 0.077, -0.273, -0.155],
                [side * 0.076, -0.229, -0.136],
            ],
            np.linspace(0, 1, 13),
        )
        head.tube(lip, np.linspace(0.0028, 0.0032, len(lip)), "47262c", 0, 5)
        for j in range(7):
            p = [side * rnd(0.078, 0.087), rnd(-0.288, -0.237), rnd(-0.147, -0.103)]
            head.orb(p, 0.0017, "8b6052", 0, 6, 4)
        g = A([side * 0.106, -0.102, 0.015])
        a = rz(side * 0.789)
        head.orb(g, [0.047, 0.023, 0.048], biscuit, PELT, 18, 11, a)
        head.orb(g + [side * 0.002, -0.004, 0], [0.041, 0.024, 0.041], shadow, PELT, 18, 11, a)
        for offs, w, h, col, mat in [
            (-0.012, 0.033, 0.036, "f2d6a8", 32),
            (-0.016, 0.031, 0.032, "4b2b24", 13),
            (-0.022, 0.025, 0.027, "21131a", 13),
        ]:
            eyeGroup.orb(g + [0, 0, -0.015] + a @ [0, offs, 0], [w, 0.018, h], col, mat, 18, 11, a)
        for dx, dy, dz, r in [(-0.006, -0.04, 0.011, 0.0056), (0.01, -0.039, -0.005, 0.0027)]:
            eyeGroup.orb(g + [0, 0, -0.015] + a @ [dx, dy, dz], r, "fff5cc", 34, 10, 7)
        brow = fcurve(
            [
                [side * 0.052, -0.127, 0.072],
                [side * 0.077, -0.112, 0.079],
                [side * 0.104, -0.091, 0.081],
                [side * 0.125, -0.072, 0.075],
            ],
            np.linspace(0, 1, 10),
        )
        head.tube(brow, np.linspace(0.009, 0.001, len(brow)), shadow, PELT, 7)
        rack(head, side, calf)


def ear(b, colors):
    cocoa, shadow, biscuit, white = colors

    def pinna(y, x, h):
        col = ramp(cocoa, shadow, smooth((-y - 0.131) * 17)[..., None])
        return ramp(col, "e0a486", smooth((-h - 0.32) * 3.3)[..., None])

    section(
        b,
        [
            [-0.215, 0.034, 0.002, 0.001],
            [-0.182, 0.026, 0.032, 0.016],
            [-0.119, 0.013, 0.055, 0.021],
            [-0.072, 0, 0.052, 0.025],
            [0, 0, 0.02, 0.02],
            [0.021, 0, 0.004, 0.002],
        ],
        pinna,
        [0, -1, 0.12],
        92,
        16,
        15,
        guard=0.012,
    )
    # Construct with the long axis initially vertical on the skull.
    rot = rx(-pi / 2)
    for v, n, *_ in b.parts:
        v[:] = v @ rot.T
        n[:] = n @ rot.T


def joint(b, kind, rear, colors):
    cocoa, shadow, biscuit, white = colors
    if kind == "Haunch":
        goal = 0.36 if rear else 0.309
        profile = [
            [-0.149, 0, 0.006, 0.003],
            [-0.085, 0, 0.081, 0.113],
            [0.012, 0, 0.11, 0.158],
            [0.114, 0, 0.11, 0.171],
            [0.208, 0.006, 0.091, 0.122],
            [goal - 0.05, 0.002, 0.063, 0.071],
            [goal, 0, 0.058, 0.06],
            [goal + 0.038, 0.003, 0.035, 0.038],
            [goal + 0.059, 0, 0.002, 0.002],
        ]
        if not rear:
            profile = [[d, y, w * 0.826, h * 0.784] for d, y, w, h in profile]

        def shade(d, x, h):
            return ramp(cocoa, shadow, smooth((d - 0.047) * 3.83)[..., None] * 0.844)

    elif kind == "Shank":
        goal = 0.354 if rear else 0.319
        profile = [
            [-0.048, 0, 0.002, 0.001],
            [0, 0, 0.06, 0.062],
            [0.063, 0, 0.057, 0.074],
            [goal * 0.531, 0.008, 0.044, 0.058],
            [goal - 0.067, 0.002, 0.031, 0.04],
            [goal, 0, 0.041, 0.046],
            [goal + 0.033, 0, 0.028, 0.034],
            [goal + 0.048, 0, 0.001, 0.001],
        ]

        def shade(d, x, h):
            return ramp(shadow, biscuit, (0.319 * smooth(h + 0.21) * smooth(d * 17))[..., None])

    elif kind == "Cannon":
        goal = 0.338 if rear else 0.303
        profile = [
            [-0.041, 0, 0.002, 0.001],
            [0, 0, 0.039, 0.043],
            [0.069, -0.002, 0.027, 0.039],
            [goal - 0.084, 0.003, 0.022, 0.031],
            [goal - 0.034, 0.003, 0.033, 0.039],
            [goal, 0.002, 0.039, 0.039],
            [goal + 0.022, 0, 0.027, 0.024],
            [goal + 0.037, 0, 0.003, 0.001],
        ]

        def shade(d, x, h):
            return ramp(shadow, white, (0.866 * smooth((d - 0.178 + 0.017 * h) * 20))[..., None])

    else:
        section(
            b,
            [
                [-0.048, 0.001, 0.002, 0.003],
                [-0.011, 0, 0.037, 0.039],
                [0.021, -0.006, 0.045, 0.052],
                [0.058, -0.024, 0.049, 0.043],
                [0.067, -0.019, 0.001, 0.003],
            ],
            white,
            [0, 0.36, -1],
            81,
            14,
            12,
            axis=2,
            guard=0.012,
        )
        for side in (-1, 1):
            b.lathe(
                [side * 0.03, -0.035, -0.09],
                [
                    (0.001, 0.001),
                    (0.003, 0.028),
                    (0.014, 0.029),
                    (0.034, 0.026),
                    (0.048, 0.019),
                    (0.051, 0.001),
                ],
                "3d2927",
                7,
                14,
                rz(side * 0.141),
                [1, 2.24, 1],
            )
            b.orb([side * 0.027, 0.049, -0.038], [0.016, 0.025, 0.02], shadow, 7, 9, 6)
        return
    section(b, profile, shade, [0, 0.09, -1], 147 if kind == "Haunch" else 49, 19, 14, axis=2, guard=0.013)


def make():
    with craft(2324):
        snack(piece("Crossing", "Carrot"))
    for idx, name in enumerate(("Cinnamon", "Frost")):
        with craft(5491 + idx):
            calf = idx == 1
            color = ruff(piece(name, "Body"), calf)
            neck = piece(name, "Neck")
            throat(neck, color, "126767" if calf else "ae2434")
            bell(piece(name, "Bell"))
            features(piece(name, "Head"), piece(name, "Eyes"), calf, color)
            tail = piece(name, "Tail")
            section(
                tail,
                [
                    [-0.04, 0, 0.016, 0.029],
                    [0.03, -0.008, 0.061, 0.053],
                    [0.103, -0.012, 0.045, 0.047],
                    [0.156, -0.02, 0.002, 0.001],
                ],
                color[-1],
                [0, 1, -0.38],
                171,
                14,
                16,
                guard=0.032,
            )
            for s in (-1, 1):
                ear(piece(name, "Ear " + str(s)), color)
                for back in (False, True):
                    for key in ("Haunch", "Shank", "Cannon", "Hoof"):
                        joint(
                            piece(name, key + (" hind " if back else " fore ") + str(s)), key, back, color
                        )


def snack(b):
    h = np.linspace(0, 1, 18)
    profile = [[0.249 * t, 0.0038 + 0.024 * (1 - (1 - t) ** 3) * smooth((1.018 - t) * 7)] for t in h]
    b.lathe([0, 0, 0], profile, "f68024", 0, 18, rx(pi / 2))
    for j in range(8):
        t = rnd(0.24, 0.91)
        r = 0.0038 + 0.024 * (1 - (1 - t) ** 3) * smooth((1.018 - t) * 7)
        a = np.linspace(0, rnd(0.5, 1.8), 6) + rnd(0, tau)
        points = np.stack([r * np.cos(a), -0.249 * t + 0.0014 * np.sin(a * 6), r * np.sin(a)], axis=1)
        b.tube(points, 0.00136, pick(["ef5920", "ffb138"]), 0, 4)
    for k in range(7):
        a = tau * k / 7
        root = A([0, -0.238, 0])
        tip = root + [0.057 * cos(a), rnd(-0.11, -0.066), 0.064 * sin(a)]
        b.tube([root, tip], [0.0036, 0.0014], "709739", 0, 6)
        for t in (0.35, 0.61, 0.8, 1):
            b.orb(
                root + (tip - root) * t,
                [0.013, 0.018, 0.006],
                pick(["529043", "7d9c2a", "99b546"]),
                0,
                8,
                5,
                ry(a),
            )
