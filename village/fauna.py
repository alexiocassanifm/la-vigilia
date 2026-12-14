"""Winter hares, European red squirrels and feed boxes for the stable."""

from mill import *
from joinery import craft, eased, SASH, bolt


def feeders(b):
    for x in (-2.0, 0.0, 2.0):
        for s in (-1, 1):
            eased(b, [x + s * 0.378, -0.262, 1.07], [0.049, 0.366, 0.214], oak, SASH)
            b.beam([x + s * 0.311, -0.111, 0.864], [x + s * 0.311, -0.422, 1.029], 0.04, 0.054, tar)
        eased(b, [x, -0.418, 1.027], [0.81, 0.062, 0.105], "825033", SASH, rx(0.161), rad=0.008)
        eased(b, [x, -0.442, 1.124], [0.81, 0.069, 0.083], "99603a", SASH, rx(0.161), rad=0.008)
        for side in (-1, 1):
            for z in [1.035, 1.13]:
                bolt(b, [x + side * 0.356, -0.476, z], 0.013)
        b.orb([x, -0.298, 1.127], [0.361, 0.138, 0.093], "c39650", 1, 12, 6)
        for j in range(101):
            c = pick(["efca6b", "9c6a37", "ecc174", "dba648", "d29246", "c19248"])
            t = rnd(-0.349, 0.349)
            p0 = A([x + t, -0.297 + rnd(-0.081, 0.061), 1.061])
            p = p0 + [rnd(-0.041, 0.034), rnd(-0.049, 0.023), rnd(0.102, 0.161)]
            q = p + [rnd(-0.091, 0.103), rnd(-0.091, 0.039), rnd(-0.041, 0.068)]
            b.tube([p0, p, q], [0.006, 0.005, 0.001], c, 0, 4, cap=False)
        for j in range(3):
            p = A([x + rnd(-0.32, 0.32), -0.391 + rnd(-0.043, 0.044), 1.192 + rnd(-0.041, 0.029)])
            b.orb(p, [0.042, 0.039, 0.037], pick(["be4830", "b3ae41", "e7782b"]), 29, 11, 7)
            b.tube([p + up * 0.026, p + up * 0.054 + eye[0] * 0.013], 0.003, tar, 1, 5)


def part(g, word, p):
    key = g + " / " + word
    b = Piece(key, "Woodland visitors", animated=True)
    place(key, p)
    return b


def coat(b, centre, rad, col, shade, turn=eye, fur=132):
    # Taper the guard hairs in the direction in which the pelt lies.
    v, f = sphere(20, 14)
    rgb0 = ramp(shade, col, smooth(v[:, 2] + 0.82)[:, None])
    v0 = centre + (v * rad) @ turn.T
    normal = norm(v / rad) @ turn.T
    b.add(v0, f, rgb0, 33, normal)
    if fur:
        dirs = norm(rng.normal(size=(fur, 3)))
        origins = centre + (dirs * rad) @ turn.T
        n = norm(dirs / rad) @ turn.T
        side = norm(np.cross(n, [0.063, 1, -0.38]))
        length = rng.uniform(0.016, 0.047, (fur, 1))
        tip = origins + norm(n * 0.724 + [0, 1, -0.31]) * length * 0.64
        ends = np.stack([origins + side * 0.005, origins - side * 0.005, tip], axis=1)
        colors = C(col) * rng.uniform(0.74, 1.06, (fur, 1))
        b.add(
            ends,
            np.arange(fur * 3).reshape(-1, 3),
            np.repeat(colors, 3, axis=0),
            33,
            np.repeat(n, 3, axis=0),
        )


def creature(key, squirrel, xyz):
    with craft(7831 if squirrel else 3833):
        russet = "b75c2b" if squirrel else "e4e6df"
        belly = "f6d69d" if squirrel else "fff6e3"
        salt = "773418" if squirrel else "aab4bb"
        tip = "502717" if squirrel else "565052"
        ear = "de8a67" if squirrel else "e2ae98"
        g = key
        body = part(g, "Body", xyz)
        if squirrel:
            coat(body, [0, 0.029, 0.168], [0.092, 0.1, 0.152], russet, salt, rx(0.27))
            body.orb([0, -0.028, 0.168], [0.073, 0.065, 0.123], belly, 33, 17, 11, rx(0.228))
        else:
            coat(body, [0, 0.036, 0.16], [0.146, 0.178, 0.14], russet, salt, rx(-0.218), 229)
            coat(body, [0, -0.067, 0.193], [0.119, 0.119, 0.149], belly, russet, rx(0.121), 92)
        face = part(g, "Head", xyz)
        size = 0.089 if squirrel else 0.119
        coat(face, [0, -0.012, 0.003], [size, 0.993 * size, size * 0.987], russet, salt, rx(-0.216), 112)
        for s in (-1, 1):
            face.orb(
                [s * size * 0.212, -size * 0.87, -size * 0.234],
                [size * 0.387, size * 0.411, size * 0.379],
                belly,
                33,
                14,
                9,
            )
            x = size * 0.646 * s
            origin = A([x, -size * 0.832, size * 0.095])
            face.orb(origin, [size * 0.219, size * 0.139, size * 0.234], salt, 33, 14, 10, rz(s * 0.57))
            face.orb(
                origin + [s * 0.003, -0.004, 0.0002],
                [size * 0.174, size * 0.152, size * 0.188],
                "281920",
                13,
                17,
                12,
                rz(s * 0.57),
            )
            face.orb(origin + [-size * 0.004, -size * 0.173, 0.006], 0.00397, "ffefba", 34, 9, 6)
            face.orb(origin + [0.008, -size * 0.149, -0.005], 0.0022, "f7c788", 34, 8, 5)
            for i in range(4):
                p = A([s * size * 0.357, -1.207 * size, (-0.269 + i * 0.074) * size])
                q = p + A([s * rnd(0.032, 0.067), -0.016, (i - 1) * 0.008])
                face.tube(
                    [p, q, q + [s * 0.039, -0.009, (i - 1.6) * 0.008]],
                    [0.0011, 0.00069, 0.0002],
                    belly,
                    33,
                    4,
                    cap=False,
                )
            pinna = part(g, "Ear " + str(s), xyz)
            length = 0.089 if squirrel else 0.214
            width = 0.022 if squirrel else 0.037
            a = np.linspace(0, 1, 16)[:, None]
            phase = np.arange(13)[None, :] * tau / 13.0
            r0 = np.maximum(0.001, (np.sin(a**0.836 * pi) * 0.738 + 0.267 * (1.0 - a)) ** 0.717)
            x1 = width * np.cos(phase) * r0
            y1 = 0.527 * width * np.sin(phase) * r0 + length * 0.133 * a * a
            z1 = a * length + 0.0 * phase
            mix = smooth((a - 0.684) / 0.275)
            col = ramp(russet, tip, mix)
            inside = (
                smooth(-3.2 * (np.sin(phase) + 0.263))
                * smooth(a * 7.0)
                * (1.0 - smooth((a - 0.567) * 3.47))
            )
            col = ramp(col[:, None, :], ear, inside[..., None])
            pinna.grid(np.stack([x1, y1, z1], -1), col, 33, True)
            if squirrel:
                for j in range(9):
                    root = A([rnd(-0.009, 0.008), 0.007, 0.064])
                    pinna.tube(
                        [root, root + [rnd(-0.012, 0.009), 0.021, 0.038]],
                        [0.0028, 0.0006],
                        tip,
                        33,
                        4,
                        cap=False,
                    )
            hind = part(g, "Haunch " + str(s), xyz)
            scale = 0.78 if squirrel else 1.0
            coat(hind, [0, 0, 0.0], A([0.074, 0.095, 0.102]) * scale, russet, salt, rx(-0.471), 43)
            hind.orb(
                [0, -0.059 * scale, -0.083 * scale],
                [0.047 * scale, 0.092 * scale, 0.031 * scale],
                belly if not squirrel else salt,
                33,
                15,
                9,
            )
            leg = part(g, "Paw " + str(s), xyz)
            leg.orb([0, -0.009, -0.064], [0.029, 0.032, 0.08], russet, 33, 14, 9, rx(-0.319))
            leg.orb([0, -0.039, -0.118], [0.033, 0.049, 0.027], belly, 33, 15, 8)
        face.orb(
            [0, -1.245 * size, -size * 0.178],
            [0.018, 0.012, 0.013],
            tip if squirrel else "a9685c",
            33,
            12,
            7,
        )
        face.tube(
            [[0, -size * 1.263, -size * 0.211], [0, -size * 1.267, -size * 0.368]], 0.0021, tip, 33, 5
        )
        tail = part(g, "Tail", xyz)
        if squirrel:
            start = [
                [0.0, 0.0, 0.0],
                [0.0, 0.169, 0.049],
                [0.032, 0.22, 0.186],
                [0.066, 0.199, 0.282],
                [0.061, 0.132, 0.36],
                [0.014, 0.078, 0.385],
                [-0.046, 0.058, 0.352],
            ]
            curve = fcurve(start, np.linspace(0.0, 1.0, 24))
            sizes = np.interp(
                np.linspace(0.0, 1.0, 24), [0, 0.21, 0.56, 0.77, 1.0], [0.032, 0.071, 0.089, 0.059, 0.004]
            )
            tail.tube(curve, sizes, "a44822", 33, 14)
            for k in range(18):
                p = curve[k + 2]
                for i in range(9):
                    a = i * tau / 9 + k * 0.281
                    v = norm(curve[k + 3] - curve[k + 1])
                    side = norm(np.cross(v, eye[0]))
                    outward = side * cos(a) + np.cross(v, side) * sin(a)
                    q = p + outward * sizes[k + 2] * 0.924
                    tail.tube(
                        [q, q + outward * 0.017 + v * rnd(0.039, 0.081)],
                        [0.016, 0.002],
                        pick(["c9773a", "9a4921", "a65429", "b45b2c"]),
                        33,
                        5,
                        cap=False,
                    )
            nut = part(g, "Hazelnut", xyz)
            nut.lathe(
                [0, 0, 0],
                [(-0.032, 0.0), (-0.019, 0.022), (0.0, 0.026), (0.017, 0.021), (0.018, 0.0)],
                "bb7938",
                1,
                16,
            )
            nut.lathe(
                [0, 0, 0],
                [(0.006, 0.026), (0.018, 0.031), (0.027, 0.024), (0.031, 0.01), (0.043, 0.002)],
                "5c371f",
                1,
                16,
            )
        else:
            coat(tail, [0, 0.031, 0.011], [0.063, 0.068, 0.064], belly, russet, eye, 61)


def animals():
    creature("Snowshoe", False, (-4.327, 9.245, 0.143))
    creature("Copper tail", True, (4.137, -0.266, 0.138))


def footprints():
    # Keep a local height field for snow over the survey mesh. Coordinates
    # are measured in mm, including the snow tongues reaching out of the trees.
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    from valley import floor

    v, _, _, _, f = pieces["Wind cornices"].consolidate()
    tree = BVHTree.FromPolygons(v, f, all_triangles=True)
    records = []
    for cx, cy in [(-4.52, 8.48), (5.07, -0.699)]:
        res = 0.041
        n = 101
        x, y = np.meshgrid(cx + np.arange(-50, 51) * res, cy + np.arange(-50, 51) * res)
        base = floor(x, y)
        extra = np.zeros_like(base)
        for j in range(n):
            for i in range(n):
                p = tree.ray_cast(Vector((x[j, i], y[j, i], 1.7)), Vector((0.0, 0.0, -1.0)), 2.3)[0]
                if p:
                    extra[j, i] = max(0.0, p.z - base[j, i])
        for k in range(2):
            avg = (
                np.roll(extra, 1, 0) + np.roll(extra, -1, 0) + np.roll(extra, 1, 1) + np.roll(extra, -1, 1)
            ) * 0.25
            extra = 0.541 * extra + 0.459 * avg
        records.append(
            [float(x[0, 0]), float(y[0, 0]), res, n, np.rint(extra.ravel() * 1000.0).astype(int)]
        )
    world["snowbeds"] = records
