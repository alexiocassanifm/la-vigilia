from mill import *
from valley import floor, isopen
from grove import spire

# Local space is Z up with the face pointing down the negative Y axis.
wool = 30
skin = 31
skin2 = 32
felt = 33
eyeWhite = 34
oil = 35
MAT.extend(["Worsted wool", "Skin", "Rose", "Felt", "Eye light", "Lamp wick"])
flax = "f3e5c4"
welt = "402330"
walnut = "623633"
stitch = "d19e59"
wine = "972638"
brick = "bd3940"
pine = "1b6557"
jade = "39876a"


def spline(b, p, rs, c, k=wool, n=22, sides=8):
    u = np.linspace(0, 1, n)
    pts = fcurve(p, u)
    ra = rs if np.isscalar(rs) else np.interp(u, np.linspace(0, 1, len(rs)), rs)
    b.tube(pts, ra, c, k, sides)
    return pts


def torus(b, x, y, z, rx0, ry0, rad, c, k=wool, detail=32):
    phi = np.linspace(0, tau, detail)
    b.tube(
        np.stack([x + rx0 * np.cos(phi), y + ry0 * np.sin(phi), z + 0 * phi], -1), rad, c, k, 7, cap=False
    )


def profile(b, x, y, rows, c, k=wool, n=24, samples=0):
    a = np.arange(n)[None, :] * tau / n
    data = A(rows)
    if samples:
        data = fcurve(data, np.linspace(0, 1, samples))
    z, r, d = data[:, :3].T
    if data.shape[1] > 3:
        y = y + data[:, 3, None]
    b.grid(
        np.stack([x + r[:, None] * np.cos(a), y + d[:, None] * np.sin(a), z[:, None] + a * 0], -1),
        c,
        k,
        True,
    )


def woolband(b, z, width, depth, thick, c, braid=False, y=0):
    profile(
        b,
        0,
        y,
        [
            [z - thick * 0.52, width - 0.008, depth - 0.008],
            [z - thick * 0.45, width + 0.003, depth + 0.003],
            [z, width + 0.006, depth + 0.006],
            [z + thick * 0.45, width + 0.003, depth + 0.003],
            [z + thick * 0.54, width - 0.01, depth - 0.01],
        ],
        c,
        wool,
        36,
    )
    if braid:
        for i in range(38):
            a = i * tau / 38
            b.orb(
                [(width + 0.004) * cos(a), y + (depth + 0.004) * sin(a), z],
                [0.006, 0.010, thick * 0.49],
                tint(c, 0.937 + 0.062 * (i % 2)),
                wool,
                6,
                5,
                rz(a) @ rx(0.114),
            )


def ear(b, s, scale, c, elf):
    if elf:
        base = A(
            [[0.125, 0.023, 0.163], [0.167, 0.013, 0.157], [0.212, 0.005, 0.187], [0.242, 0.011, 0.233]]
        )
        spline(b, base * [s, 1, 1], [0.028, 0.052, 0.025, 0.002], c, skin, 15, 12)
        spline(b, (base + [0, -0.021, 0]) * [s, 1, 1], [0.018, 0.032, 0.011, 0.001], "d07760", skin, 16, 10)
        b.orb([s * 0.175, -0.012, 0.108], [0.012, 0.012, 0.017], gold, 6, 9, 7)
    else:
        b.orb([s * 0.174, 0.014, 0.134], [0.045, 0.032, 0.061], c, skin, 15, 9)
        b.orb([s * 0.191, -0.012, 0.131], [0.019, 0.011, 0.034], "cf7966", skin, 11, 7)


def face(b, eyes, elf):
    peach = "edb593" if elf else "e6ae87"
    hair = "613127" if elf else "e2d9c5"
    hairHi = "924831" if elf else "f3e8d8"
    # Soft cheeks, arched brow, a separate lid line and eye catchlights.
    profile(
        b,
        0,
        0,
        [
            [-0.024, 0.029, 0.035, -0.028],
            [0.002, 0.087, 0.11, -0.019],
            [0.054, 0.133, 0.137, -0.009],
            [0.117, 0.162, 0.151, 0],
            [0.178, 0.16, 0.157, 0.003],
            [0.237, 0.146, 0.148, 0.002],
            [0.296, 0.106, 0.114, 0.007],
            [0.337, 0.01, 0.035, 0.01],
        ],
        peach,
        skin,
        32,
        28,
    )
    verts, _, _, pig, _ = b.parts[-1]
    blush = np.exp(
        -(((abs(verts[:, 0]) - 0.092) / 0.043) ** 2) - ((verts[:, 2] - 0.099) / 0.036) ** 2
    ) * smooth((-verts[:, 1] - 0.045) / 0.058)
    occlusion = (
        0.90 + 0.11 * smooth((verts[:, 2] - 0.015) / 0.057) - 0.183 * smooth((verts[:, 2] - 0.17) / 0.083)
    )
    pig[:, :3] = ramp(peach, "dc765e", 0.831 * blush[:, None]) * occlusion[:, None]
    b.orb([0, 0.045, 0.179], [0.165, 0.154, 0.181], hair, felt, 22, 17)
    for s in (-1, 1):
        ear(b, s, 1, peach, elf)
        # Rosy cheeks use a continuous pigment gradient across the face.
        for j in range(3 if elf else 1):
            b.orb(
                [s * (0.071 + j * 0.012), -0.132 + j * 0.006, 0.105 + 0.006 * (j % 2)],
                [0.0024, 0.0024, 0.0022],
                "b16b50",
                skin,
                7,
                5,
            )
        ex = 0.059 * s
        yy = -0.142
        eyes.orb([ex, yy, 0], [0.036, 0.016, 0.029], "fff3dc", eyeWhite, 21, 14, rz(s * 0.32))
        eyes.orb(
            [ex - 0.003 * s, yy - 0.013, -0.0012],
            [0.019, 0.007, 0.024],
            "497366" if elf else "6b4932",
            13,
            17,
            12,
            rz(0.12 * s),
        )
        eyes.orb([ex - 0.0035 * s, yy - 0.019, -0.0009], [0.014, 0.004, 0.018], "241c22", 13, 18, 11)
        eyes.orb([ex - 0.009, yy - 0.023, 0.008], [0.005, 0.002, 0.006], "fffaf1", eyeWhite, 9, 6)
        eyes.orb([ex + 0.002, yy - 0.024, -0.006], [0.0022, 0.0014, 0.0022], "eedac1", eyeWhite, 7, 5)
        lid = A(
            [
                [0.022, -0.154, 0.001],
                [0.039, -0.161, 0.021],
                [0.068, -0.153, 0.026],
                [0.093, -0.132, 0.014],
                [0.099, -0.126, 0.019 if elf else 0.008],
            ]
        )
        spline(
            eyes,
            lid * [s, 1, 1],
            [0.001, 0.004, 0.004, 0.003, 0.001],
            hair if elf else "483027",
            felt,
            14,
            6,
        )
        brow = A(
            [[0.026, -0.154, 0.202], [0.054, -0.153, 0.219], [0.084, -0.139, 0.221], [0.11, -0.117, 0.204]]
        )
        spline(
            b,
            brow * [s, 1, 1],
            [0.003, 0.009, 0.009, 0.002] if elf else [0.007, 0.017, 0.016, 0.005],
            hairHi if not elf else hair,
            felt,
            14,
            8,
        )
        if not elf:
            a = np.linspace(0, tau, 34)
            b.tube(
                np.stack([ex + 0.047 * np.cos(a), a * 0 - 0.177, 0.15 + 0.042 * np.sin(a)], -1),
                0.0037,
                brass,
                6,
                6,
            )
            b.tube(
                [[s * 0.105, -0.177, 0.15], [s * 0.143, -0.126, 0.162], [s * 0.18, 0.023, 0.149]],
                0.0033,
                gold,
                6,
                6,
            )
            b.orb([s * 0.11, -0.17, 0.155], 0.005, gold, 6)
        b.orb([s * 0.139, 0.010, 0.168], [0.033, 0.056, 0.099], hair, felt, 13, 9, ry(-s * 0.10))
    if not elf:
        spline(
            b, [[-0.013, -0.18, 0.153], [0, -0.185, 0.161], [0.013, -0.18, 0.153]], 0.0036, gold, 6, 10, 6
        )
    b.orb(
        [0, -0.149, 0.119],
        [0.027, 0.031, 0.026] if elf else [0.056, 0.056, 0.043],
        "e89e81" if elf else "d88266",
        skin2,
        20,
        13,
    )
    for s in (-1, 1):
        b.orb(
            [s * (0.013 if elf else 0.03), -0.164 if elf else -0.181, 0.104 if elf else 0.099],
            [0.009, 0.008, 0.007] if elf else [0.019, 0.016, 0.015],
            "e29978" if elf else "d78a73",
            skin2,
            11,
            7,
        )
    smile = [
        [-0.039, -0.144, 0.079],
        [-0.023, -0.15, 0.067],
        [0.001, -0.15, 0.063],
        [0.025, -0.149, 0.068],
        [0.043, -0.142, 0.081],
    ]
    if elf:
        spline(b, smile, [0.001, 0.004, 0.0045, 0.004, 0.001], "76383b", skin2, 23, 7)
        spline(b, A(smile[1:4]) + [0, -0.001, -0.006], [0.001, 0.004, 0.001], "d2886d", skin, 12, 6)
        # Copper fringe and asymmetric plaits.
        for j in range(6):
            a = -0.132 + 0.04 * j
            spline(
                b,
                [
                    [a + 0.059, -0.075, 0.311],
                    [a + 0.006, -0.132 + 0.27 * abs(a), 0.268],
                    [a - 0.035, -0.146 + 0.43 * abs(a), 0.232 - 0.014 * cos(j)],
                ],
                [0.021, 0.038, 0.004],
                tint(hairHi, 0.71 + 0.035 * j),
                felt,
                10,
                9,
            )
        for s in (-1, 1):
            for j in range(6):
                b.orb(
                    [s * (0.144 + 0.011 * cos(3 * j)), 0.051 - j * 0.011, 0.113 - j * 0.037],
                    [0.035 - j * 0.002, 0.047 - j * 0.003, 0.043],
                    tint(hairHi, 0.89 - 0.069 * (j % 2)),
                    felt,
                    12,
                    9,
                    ry(s * 0.53 * (-1) ** j),
                )
            b.orb([s * 0.142, -0.013, -0.083], [0.028, 0.029, 0.019], brick, 22, 10, 8)
            b.orb([s * 0.14, -0.024, -0.113], [0.025, 0.023, 0.036], hairHi, felt, 12, 8)
    else:
        # A fluted two-layer beard with curled tips and a separate moustache.
        for i in range(-6, 7):
            x = i / 6
            edge = abs(x)
            j = i + 6
            rootz = 0.028 + 0.127 * edge**1.6
            p = [
                [x * 0.121, -0.057, rootz],
                [x * 0.143, -0.121 + 0.061 * edge, rootz - 0.064],
                [x * 0.118, -0.195 + 0.104 * edge, rootz - 0.133],
                [x * 0.067 + 0.027, -0.213 + 0.088 * edge, rootz - 0.222 + 0.038 * edge],
            ]
            spline(b, p, [0.038, 0.052, 0.043, 0.001], tint(hair, 0.82 + 0.052 * (j % 3)), felt, 16, 11)
            if j % 2 == 0:
                spline(b, A(p) + [0.005, -0.021, -0.011], [0.011, 0.033, 0.024, 0.002], hairHi, felt, 13, 9)
        for s in (-1, 1):
            p = A(
                [[0, -0.174, 0.082], [0.047, -0.176, 0.068], [0.109, -0.143, 0.047], [0.159, -0.103, 0.064]]
            )
            spline(b, p * [s, 1, 1], [0.018, 0.036, 0.032, 0.002], hairHi, felt, 19, 10)
            spline(b, (p + [0, -0.023, 0.014]) * [s, 1, 1], [0.008, 0.014, 0.012, 0.001], flax, felt, 14, 8)


def toque(b, elf):
    color = "b82931" if elf else "19586b"
    if elf:
        line = [
            [0, 0.019, 0.255],
            [0.013, 0.018, 0.349],
            [0.066, 0.023, 0.434],
            [0.169, 0.043, 0.488],
            [0.251, 0.048, 0.431],
            [0.291, 0.027, 0.342],
        ]
        sizes = [0.176, 0.154, 0.111, 0.072, 0.033, 0.009]
    else:
        line = [
            [0, 0.012, 0.25],
            [-0.012, 0.013, 0.355],
            [-0.073, 0.022, 0.503],
            [-0.14, 0.047, 0.635],
            [-0.182, 0.09, 0.653],
            [-0.208, 0.133, 0.607],
        ]
        sizes = [0.177, 0.168, 0.126, 0.071, 0.032, 0.003]
    u = np.linspace(0, 1, 33)
    v = fcurve(line, u)
    rads = np.interp(u, np.linspace(0, 1, len(line)), sizes)
    rads *= 1.0 + 0.037 * np.cos(34 * u)
    # A transported frame keeps the hat rings perpendicular to the bent centreline.
    direction = norm(np.gradient(v, axis=0))
    x = norm(np.cross(eye[1], direction))
    y = np.cross(direction, x)
    a = np.arange(33)[None, :, None] * tau / 33
    b.grid(
        v[:, None] + (np.cos(a) * x[:, None] + np.sin(a) * y[:, None]) * rads[:, None, None],
        color,
        wool,
        True,
    )
    torus(b, 0, 0.013, 0.267, 0.165, 0.16, 0.022, color)
    woolband(b, 0.268, 0.173, 0.162, 0.067, flax if elf else "286476", True, 0.012)
    torus(b, 0, 0.012, 0.3, 0.169, 0.158, 0.008, gold if elf else "e0a649", 22)
    if elf:
        for i in range(-3, 4):
            phi = 0.24 * i
            b.orb(
                [0.013 + 0.16 * sin(phi), 0.012 - 0.16 * cos(phi), 0.317 + 0.007 * (i % 2)],
                0.007,
                flax,
                wool,
                7,
                5,
            )
    else:
        torus(b, 0, 0.011, 0.235, 0.17, 0.163, 0.006, "dcaa63", 22)
    spire(b, [0.082, -0.146, 0.273], 0.041, gold, 6, 0.47, 0.29, 6)
    b.orb([0.082, -0.159, 0.273], 0.011, "e44331", 6, 10, 6)
    end = A(line[-1])
    b.orb(end, 0.052 if elf else 0.035, flax if elf else gold, felt if elf else 6, 14, 10)
    if elf:
        for i in range(23):
            p = rng.normal(size=3)
            p = p / np.linalg.norm(p) * 0.045
            b.orb(end + p, 0.014, lift(flax, 0.9, 1.08), felt, 7, 5)


def coat(b, elf):
    coat = pine if elf else wine
    hem = "114b45" if elf else "652632"
    cape = "2f8063" if elf else "c24338"
    w = 0.179 if elf else 0.214
    d = 0.149 if elf else 0.192
    neck = 0.435 if elf else 0.362
    profile(
        b,
        0,
        0,
        [
            [-0.128, w - 0.009, d - 0.023],
            [-0.117, w + 0.009, d + 0.004],
            [-0.073, w + 0.003, d],
            [0.057, w - 0.011, d - 0.006],
            [0.163, w - 0.029, d - 0.018],
            [neck * 0.69, w - 0.011, d - 0.022],
            [neck * 0.808, w, d - 0.034],
            [neck * 0.953, w - 0.055, d - 0.057],
            [neck, 0.049, 0.048],
        ],
        coat,
        wool,
        36,
        32,
    )
    woolband(b, -0.098, w + 0.007, d, 0.033, hem)
    torus(b, 0, 0, -0.071, w + 0.009, d + 0.004, 0.004, stitch)
    for i in range(-10, 11):
        u = i * 0.149
        x = w * sin(u) * 1.023
        y = -d * cos(u) * 1.042
        b.orb([x, y, -0.041], [0.004, 0.004, 0.009], stitch, 22, 6, 5, rz(u) @ ry(0.71 * (-1) ** i))
    # Buttons, piping and harness.
    for sign in (-1, 1):
        p = [
            [sign * 0.029, -d - 0.008, -0.099],
            [sign * 0.029, -d + 0.002, 0.034],
            [sign * 0.029, -d + 0.011, 0.141],
            [sign * 0.029, -d + 0.017, neck * 0.715],
            [sign * 0.025, -d + 0.035, neck * 0.85],
        ]
        spline(b, p, 0.004, hem, felt, 19, 6)
    for z in [0, 0.151, 0.22, 0.293]:
        y = -d + 0.009 * (z > 0.085)
        b.orb([0.009, y - 0.003, z], [0.015, 0.009, 0.015], gold, 6, 12, 8)
    woolband(b, 0.074, w - 0.005, d - 0.003, 0.062, walnut)
    b.box([0, -d - 0.005, 0.077], [0.088, 0.017, 0.065], brass, 6)
    b.box([0, -d - 0.017, 0.077], [0.064, 0.014, 0.042], welt, 22)
    b.box([0.023, -d - 0.027, 0.077], [0.041, 0.008, 0.009], gold, 6)
    if elf:
        points = [
            [0.14, 0.079, 0.35],
            [0.129, -0.054, 0.366],
            [0.092, -0.127, 0.295],
            [-0.01, -0.143, 0.211],
            [-0.118, -0.105, 0.111],
            [-0.171, -0.062, 0.037],
            [-0.198, 0.001, 0.005],
        ]
        strap = fcurve(points, np.linspace(0, 1, 29))
        b.grid(np.stack([strap + [-0.02, -0.009, 0.008], strap + [0.019, -0.009, -0.018]]), "734031", 22)
        for offset in [[-0.015, -0.011, 0.005], [0.015, -0.011, -0.014]]:
            b.tube(strap + offset, 0.002, stitch, 22, 6)
        b.box([0.067, -0.152, 0.265], [0.052, 0.011, 0.036], gold, 6, ry(-0.89))
        b.box([-0.197, 0.015, 0.008], [0.091, 0.232, 0.203], "7f402d", 22, ry(0.056))
        b.orb([-0.202, 0.012, 0.067], [0.065, 0.124, 0.058], "ad6238", 22, 16, 10)
        b.box([-0.25, 0.017, 0.031], [0.023, 0.209, 0.081], "93462b", 22)
        for i in [-1, 1]:
            b.box([-0.268, i * 0.064 + 0.01, 0.009], [0.008, 0.023, 0.079], "633624", 22)
            b.box([-0.273, i * 0.064 + 0.01, 0.007], [0.01, 0.026, 0.026], gold, 6)
        for j in range(3):
            b.box([-0.204, 0.011, 0.114 + j * 0.011], [0.066, 0.167, 0.019], flax, 0, rz(0.11 * (-1) ** j))
    # Stacked rib-knit scarf.
    color = brick if elf else "d59542"
    b.lathe([0, 0, neck - 0.082], [(0, 0.062), (0.083, 0.071), (0.118, 0.063)], "d99a77", skin, 18)
    for j in range(3):
        rad = 0.128 - 0.006 * j
        torus(
            b,
            0,
            -0.003,
            neck - 0.058 + 0.026 * j,
            rad,
            rad - 0.018,
            0.028,
            tint(color, 1 - 0.092 * (j % 2)),
        )
    b.orb([0.1, -0.109, neck - 0.046], [0.057, 0.059, 0.046], color, wool, 14, 9)
    points = [
        [0.115, -0.094, neck - 0.043],
        [0.121, -0.118, neck - 0.12],
        [0.123, -0.134, neck - 0.17],
        [0.15, -0.119, neck - 0.24],
        [0.168, -0.091, neck - 0.286],
    ]
    a = fcurve(points, np.linspace(0, 1, 23))
    dd = A([0.034, 0.008, 0.009])
    b.grid(np.stack([a - dd, a + dd]), color, wool)
    b.grid(np.stack([a[16:18] - dd, a[16:18] + dd]) - [0, 0.002, 0], flax, felt)
    for j in range(-3, 4):
        p = a[-1] + dd * (j / 3)
        b.tube([p, p + [0.004, 0.006, -0.039 - 0.006 * (j % 2)]], 0.0042, color, wool, 6)
    if elf:
        for i in range(2):
            phi = 0.17 * i
            b.orb(
                [-0.103 - 0.004 * i, -0.102, 0.282 - 0.026 * i],
                [0.021, 0.009, 0.016],
                flax,
                22,
                8,
                6,
                ry(0.72 - 1.6 * i),
            )
        b.orb([-0.105, -0.115, 0.272], 0.011, wine, 22)


def limbs(upper, sleeve, mitt, thigh, shin, foot, elf, side, du, dl, la, lb):
    color = pine if elf else wine
    w = 0.069 if elf else 0.076
    profile(
        upper,
        0,
        0,
        [
            [-la - 0.029, w * 0.72, w * 0.72],
            [-la, w * 0.89, w * 0.89],
            [-la + 0.026, w, w],
            [-0.074, w * 1.14, w * 1.18],
            [-0.021, w * 1.124, w * 1.14],
            [0.036, w * 0.841, w * 0.94],
            [0.059, w * 0.227, w * 0.38],
        ],
        color,
        wool,
        16,
        14,
    )
    profile(
        sleeve,
        0,
        0,
        [
            [-lb, 0.05, 0.05],
            [-lb + 0.023, w * 0.95, w],
            [-0.066, w, w],
            [-0.022, w * 0.926, w * 0.944],
            [0.021, w * 0.81, w * 0.81],
            [0.044, 0.023, 0.026],
        ],
        tint(color, 1.043),
        wool,
        16,
        14,
    )
    woolband(sleeve, -lb + 0.025, w * 0.974, w * 0.964, 0.064, flax if elf else "dc9844", False)
    torus(sleeve, 0, 0, -lb + 0.057, w * 0.99, w, 0.006, stitch, 22, 18)
    mittColor = wine if elf else "804333"
    mitt.orb([0, -0.009, -0.044], [0.049, 0.049, 0.076], mittColor, wool, 15, 12, rx(-0.074))
    mitt.orb(
        [-side * 0.022, -0.046, -0.032],
        [0.024, 0.029, 0.041],
        tint(mittColor, 1.07),
        wool,
        12,
        8,
        rx(-0.426),
    )
    torus(mitt, 0, 0, -0.01, 0.043, 0.041, 0.009, mittColor)
    for i in range(-2, 3):
        mitt.orb([side * 0.047, -0.01 + i * 0.011, -0.055 + abs(i) * 0.005], 0.0036, flax, wool, 6, 5)
    trouser = "52363b" if elf else "38444e"
    profile(
        thigh,
        0,
        0,
        [
            [-du - 0.031, 0.043, 0.047],
            [-du + 0.017, 0.065, 0.066],
            [-du + 0.046, 0.067, 0.068],
            [-0.103, 0.076, 0.085],
            [-0.03, 0.078, 0.091],
            [0.034, 0.079, 0.074],
        ],
        trouser,
        wool,
        15,
        11,
    )
    profile(
        shin,
        0,
        0,
        [
            [-dl - 0.019, 0.054, 0.053],
            [-dl + 0.046, 0.052, 0.054],
            [-0.068, 0.064, 0.065],
            [-0.022, 0.063, 0.062],
            [0.026, 0.061, 0.061],
            [0.049, 0.041, 0.046],
        ],
        wine if elf else trouser,
        wool,
        15,
        10,
    )
    if elf:
        for i in range(3):
            z = -0.047 - i * 0.059
            woolband(shin, z, 0.063 - 0.003 * i, 0.065 - 0.003 * i, 0.024, flax)
    boot = "66352c" if elf else "462936"
    profile(
        shin,
        0,
        0,
        [
            [-dl - 0.021, 0.056, 0.073],
            [-dl + 0.016, 0.066, 0.079],
            [-dl + 0.077, 0.066, 0.066],
            [-dl + 0.116, 0.071, 0.071],
        ],
        boot,
        22,
        16,
    )
    woolband(shin, -dl + 0.106, 0.071, 0.071, 0.039, tint(boot, 1.12))
    woolband(shin, -dl + 0.061, 0.067, 0.073, 0.029, walnut)
    shin.box([side * 0.073, -0.006, -dl + 0.064], [0.011, 0.033, 0.026], brass, 6)
    h = 0.092
    profile(
        foot,
        0,
        -0.047,
        [
            [-h + 0.012, 0.066, 0.116, 0],
            [-h + 0.029, 0.073, 0.13, 0],
            [-0.026, 0.071, 0.128, 0.002],
            [0.006, 0.067, 0.112, 0.006],
            [0.034, 0.063, 0.071, 0.032],
            [0.049, 0.058, 0.069, 0.049],
        ],
        boot,
        22,
        20,
        13,
    )
    foot.orb([0, -0.126, -0.019], [0.067, 0.073, 0.041], tint(boot, 1.087), 22, 14, 8, rx(0.144))
    profile(
        foot,
        0,
        -0.051,
        [[-h + 0.001, 0.068, 0.134], [-h + 0.022, 0.075, 0.132], [-h + 0.034, 0.071, 0.131]],
        "372331",
        22,
        20,
    )
    foot.orb([0, -0.054, -0.082], [0.072, 0.128, 0.014], "382c34", 22, 14, 7)
    foot.box([0, 0.021, -0.078], [0.096, 0.103, 0.028], "372432", 22)
    if elf:
        spline(
            foot,
            [[0, -0.136, -0.038], [0, -0.184, -0.028], [0, -0.202, 0.002]],
            [0.053, 0.027, 0.009],
            boot,
            22,
            9,
            10,
        )
        foot.orb([0, -0.201, 0.008], 0.014, gold, 6, 8, 6)


def envelope(b, p, width):
    x, y, z = p
    k = width / 0.264
    b.box(p, [width, 0.009, width * 0.64], flax, 0)
    for i in [-1, 1]:
        b.tri(
            [x + i * 0.132 * k, y - 0.005, z + 0.077 * k],
            [x, y - 0.005, z - 0.005],
            [x + i * 0.132 * k, y - 0.005, z - 0.083 * k],
            "e0cca6",
            0,
        )
    b.tri(
        [x - 0.132 * k, y - 0.007, z + 0.082 * k],
        [x + 0.132 * k, y - 0.007, z + 0.082 * k],
        [x, y - 0.009, z - 0.022 * k],
        "fff0d6",
        0,
    )
    b.orb([x, y - 0.012, z - 0.01 * k], A([0.022, 0.006, 0.022]) * k, wine, 22, 12, 7)
    spire(b, [x, y - 0.019, z - 0.009 * k], 0.012 * k, gold, 5, 0.43, 0.28, 6)


def lamp(b):
    for s in (-1, 1):
        spline(
            b,
            [[0, 0, -0.034], [s * 0.079, 0, -0.069], [s * 0.074, 0, -0.142], [s * 0.041, 0, -0.168]],
            0.008,
            brass,
            6,
            12,
            6,
        )
    b.lathe(
        [0, 0, -0.36],
        [(0, 0.004), (0.012, 0.087), (0.031, 0.091), (0.039, 0.075), (0.043, 0.068)],
        iron,
        7,
        15,
    )
    b.lathe(
        [0, 0, -0.36], [(0.038, 0.052), (0.057, 0.061), (0.156, 0.067), (0.169, 0.058)], "ffbf65", 35, 13
    )
    b.lathe(
        [0, 0, -0.36],
        [(0.159, 0.088), (0.178, 0.092), (0.193, 0.057), (0.218, 0.035), (0.224, 0.003)],
        brass,
        6,
        15,
    )
    for j in range(5):
        a = j * tau / 5
        x = 0.069 * cos(a)
        y = 0.069 * sin(a)
        b.tube([[x, y, -0.325], [x, y, -0.198]], 0.006, iron, 7, 6)
    torus(b, 0, 0, -0.319, 0.072, 0.072, 0.006, gold, 6, 14)


def villager(elf):
    name = "Nora" if elf else "Timo"
    x, y, a = (-1.382, 2.38, -0.24) if elf else (1.448, -2.613, -1.21)
    hip = 0.636 if elf else 0.489
    sx = 0.181 if elf else 0.207
    shoulder = 0.337 if elf else 0.281
    n = 0.409 if elf else 0.344
    hw = 0.088 if elf else 0.094
    u, v = (0.305, 0.294) if elf else (0.227, 0.224)
    la, lb = (0.208, 0.182) if elf else (0.181, 0.156)
    fz = float(floor(x, y))
    p0 = A([x, y, fz])
    meta = {}
    rig = dict(
        name=name,
        x=x,
        y=y,
        a=a,
        eye=hip + n + 0.154,
        hip=hip,
        hx=hw,
        upper=u,
        lower=v,
        la=la,
        lb=lb,
        shoulder=shoulder,
        sx=sx,
        neck=n,
        parts=meta,
    )

    def part(key, position, parent=""):
        p = A(position, dtype=float)
        item = Piece(name + " " + key, name, False, True, False)
        meta[key] = [item.name, list(p), parent]
        pos = p.copy()
        node = parent
        while node:
            pos += meta[node][1]
            node = meta[node][2]
        place(item.name, p0 + rz(a) @ pos, a)
        return item

    body = part("Coat", [0, 0, hip])
    head = part("Head", [0, 0, n], "Coat")
    eyes = part("Eyes", [0, 0, 0.159], "Head")
    face(head, eyes, elf)
    toque(head, elf)
    coat(body, elf)
    for sign, side in [(-1, "R"), (1, "L")]:
        upper = part("Arm." + side, [sign * sx, 0, shoulder], "Coat")
        forearm = part("Sleeve." + side, [0, 0, -la], "Arm." + side)
        mitt = part("Mitten." + side, [0, 0, -lb], "Sleeve." + side)
        thigh = part("Breeches." + side, [sign * hw, 0, hip])
        shin = part("Shin." + side, [0, 0, -u], "Breeches." + side)
        foot = part("Shoe." + side, [0, 0, -v], "Shin." + side)
        limbs(upper, forearm, mitt, thigh, shin, foot, elf, sign, u, v, la, lb)
    if elf:
        packet = part("Letter", [-0.029, -0.035, -0.068], "Mitten.L")
        envelope(packet, [-0.031, 0, 0.046], 0.223)
    else:
        wick = part("Lantern", [0, -0.013, -0.012], "Mitten.L")
        lamp(wick)
    world.setdefault("residents", []).append(rig)


def cast():
    villager(True)
    villager(False)


def courtyard():
    # A snow sculpture and a scarf tied by the lamplighter.
    x, y = 4.26, 13.68
    site = Site([x, y, float(floor(x, y)) - 0.071], -0.224)
    b = Piece("Snow friend", "Street furniture")
    site.put(b.name)
    circle([x, y], 0.596)
    for z, rad, offset in [(0.359, 0.547, 0.0), (0.997, 0.407, -0.018), (1.528, 0.329, -0.061)]:
        b.orb([offset, 0, z], [rad * 1.04, rad, rad], snow, 2, 28, 21)
    for s in (-1, 1):
        angle = rz(s * 0.32)
        b.orb([-0.062 + s * 0.116, -0.298, 1.574], [0.032, 0.023, 0.047], iron, 13, 11, 7, angle)
        b.orb([-0.068 + s * 0.119, -0.314, 1.588], 0.008, cream, 34, 8, 6)
        start = np.array(
            [
                [0.267, 0.0, 0.979],
                [0.427, 0.053, 1.051],
                [0.703, 0.081, 0.955 if s == 1 else 1.323],
                [0.938, 0.039, 1.11 if s == 1 else 1.58],
            ]
        ) * [s, 1, 1]
        b.tube(start, [0.038, 0.033, 0.024, 0.016], tar, 1, 7)
        b.tube([start[-2], start[-1] + [-s * 0.197, 0.033, 0.027]], [0.018, 0.006], oak, 1, 6)
        b.tube(
            [start[-1] - [s * 0.044, 0.0, 0.048], start[-1] + [s * 0.102, 0.036, -0.104]],
            [0.021, 0.009],
            oak,
            1,
            7,
        )
    for j in range(-3, 4):
        b.orb([-0.052 + 0.046 * j, -0.31 + 0.0079 * j * j, 1.409 + 0.0078 * j * j], 0.0145, iron, 7, 9, 7)
    b.lathe(
        [-0.057, -0.287, 1.503],
        [(0, 0.054), (0.04, 0.053), (0.083, 0.044), (0.237, 0.009), (0.25, 0.001)],
        "ef7427",
        22,
        12,
        rz(-0.216) @ rx(1.663),
    )
    for j in range(3):
        b.orb([0, -0.409 + 0.033 * (j - 1) ** 2, 0.982 + (j - 1) * 0.172], 0.043, iron, 7, 10, 7)
    for j in range(2):
        torus(b, -0.037, 0, 1.273 + 0.056 * j, 0.301, 0.301, 0.061, wine)
    tail = A(
        [
            [0.14, -0.28, 1.322],
            [0.16, -0.31, 1.209],
            [0.23, -0.381, 1.081],
            [0.298, -0.391, 0.893],
            [0.247, -0.414, 0.772],
        ]
    )
    path = fcurve(tail, np.linspace(0, 1, 28))
    ribbon = np.stack([path + [-0.073, -0.015, 0], path + [0.076, 0.016, -0.026]])
    b.grid(ribbon, brick, wool)
    for j in [5, 14, 22, 25]:
        b.grid(ribbon[:, j : j + 2] - [0, 0.001, 0], cream, wool)
    for j in range(6):
        p = ribbon[0, -1] + (ribbon[1, -1] - ribbon[0, -1]) * j / 5
        b.tube([p, p + [0.01, 0, -0.071 + 0.018 * (j % 2)]], 0.008, brick, wool, 6)
    cap = ry(-0.144)
    b.lathe(
        [-0.092, 0, 1.771],
        [
            (0, 0.012),
            (0.007, 0.411),
            (0.054, 0.408),
            (0.069, 0.233),
            (0.364, 0.26),
            (0.397, 0.23),
            (0.403, 0.004),
        ],
        "2a3641",
        33,
        28,
        cap,
    )
    b.lathe([-0.092, 0, 1.771], [(0.067, 0.257), (0.169, 0.248)], "ad3130", 30, 29, cap)
    b.orb([-0.146, 0, 2.173], [0.283, 0.277, 0.073], snow, 2, 17, 7, cap)
    for j in range(9):
        a = j * 2.39
        b.orb([0.498 * cos(a), 0.493 * sin(a), 0.038], (0.273, 0.246, 0.197), snow, 2, 11, 6)
    site.light([-0.1, -1.62, 2.235], 0.573, 2.96, "ffc093")
    # Split timber stacked in the shade of gable walls.
    stack = Piece("Firewood", "Street furniture")
    for j in range(4):
        count = 8 - j
        for i in range(count):
            z = 0.092 + j * 0.148
            u = (i - (count - 1) * 0.5) * 0.167
            y0 = rnd(-0.315, -0.254)
            rad = rnd(0.073, 0.086)
            stack.tube([[u, y0, z], [u, 0.267, z]], rad, pick([tar, walnut, oak]), 1, 8)
            stack.tube(
                [[u, y0 - 0.005, z], [u, y0 + 0.003, z]], rad * 0.86, lift("daa361", 0.71, 1.0), 0, 8
            )
            stack.tube([[u, y0 - 0.008, z], [u, y0 - 0.005, z]], rad * 0.502, "9f6941", 1, 7)
            if j == 3:
                stack.drop([u, 0.002, z + 0.067], 0.278, 0.62, 0.096)
    for x, y, a in [
        (-12.2, 9.25, 0.738),
        (16.78, 12.746, -0.49),
        (-17.51, -2.36, 0.41),
        (-20.81, 10.48, 1.5),
        (10.14, 18.733, -0.441),
        (-10.14, 20.697, 1.34),
        (19.33, -5.11, -0.5),
        (-15.27, -15.08, 2.18),
        (-10.6, -21.45, 2.04),
    ]:
        if not isopen(x, y, 0.816):
            continue
        place(stack.name, [x, y, float(floor(x, y)) - 0.051], a)
        wall([x, y], 1.381, 0.612, a)
