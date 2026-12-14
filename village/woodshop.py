"""Furniture fittings in the workshop."""

from mill import *
from joinery import *
from grove import spire


def clockface(b, p):
    # Applied minute chapter, Roman hour markers and a chased bezel.
    R = rx(pi / 2)
    for r0, d, col in [
        (0.287, 0.008, "77502e"),
        (0.278, 0.0067, "ead399"),
        (0.268, 0.0036, "6a3826"),
        (0.213, 0.0029, "835527"),
        (0.151, 0.0016, "ac7338"),
        (0.147, 0.0012, "a47637"),
    ]:
        ring(b, p + [0, -0.078, 0], r0, d, col, 6, 56)
    for i, letters in enumerate(("XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI")):
        R = ry(i * tau / 12)
        for t, letter in enumerate(letters):
            offset = 0.022 * (t - 0.5 * (len(letters) - 1))
            for s in (-1, 1):
                u = 0.0 if letter == "I" else s * 0.0088
                a = p + R @ [offset + u, -0.079, 0.198]
                bottom = -u if letter == "X" else 0
                end = p + R @ [offset + bottom, -0.079, 0.161]
                if letter != "I" or s == 1:
                    b.tube([a, end], 0.0028, "3a211b", 7, 6, cap=False)
                    for tip in [a, end]:
                        b.tube(
                            [tip - R @ eye[0] * 0.0046, tip + R @ eye[0] * 0.0046],
                            0.00134,
                            "3a211b",
                            7,
                            5,
                            cap=False,
                        )
    for j in np.linspace(0, tau, 54, endpoint=False):
        pos = p + ry(j) @ [0.0, -0.039, 0.313]
        b.orb(pos, 0.0066, gold, 6, 6, 4)
    for s in (-1, 1):
        for j in range(3):
            q = p + [s * 0.354, -0.032, -0.281 - 0.054 * j]
            b.lathe(q, [(-0.037, 0.041), (-0.012, 0.037), (0.009, 0.051), (0.033, 0.03)], "5a2c20", 1, 12)
        q = p + [s * 0.335, -0.051, -0.275]
        spire(b, q, 0.051, "b47f44", 6, 0.271, 0.063, 6)
    b.lathe(p + [0, 0, 0.323], [(0.0, 0.03), (0.029, 0.053), (0.046, 0.044), (0.058, 0.024)], brass, 6, 16)
    ring(b, p + [0, 0.0, 0.419], 0.049, 0.0092, brass, 6, 24)
    for dy in (-0.11, -0.077):
        eased(b, p + [0, dy, -0.459], [0.835, 0.069, 0.023], "bb8544", 6, rad=0.005)


def writing(b):
    def stud(x, z, r=0.007):
        bolt(b, [x, -0.545, z], r, "c39354", 6)

    for i in range(-2, 3):
        x = i * 0.632
        for sign in (-1, 1):
            for d, dep, t, shade in [
                (0.0, -0.519, 0.024, "4c251c"),
                (0.021, -0.531, 0.014, "b47743"),
                (0.037, -0.534, 0.011, "663220"),
            ]:
                eased(
                    b, [x + sign * (0.253 - d), dep, 0.49], [t, 0.022, 0.401 - 2.0 * d], shade, 1, rad=0.005
                )
                eased(
                    b, [x, dep, 0.49 + sign * (0.197 - d)], [0.514 - 2.0 * d, 0.021, t], shade, 1, rad=0.005
                )
            stud(x + sign * 0.195, 0.642)
            stud(x + sign * 0.195, 0.336)
        ring(b, [x, -0.541, 0.49], 0.15, 0.0035, "8c542d", 6, 36)
        for t in range(16):
            a = t * tau / 16
            stud(x + 0.164 * sin(a), 0.49 + 0.164 * cos(a), 0.0042)
    for z, col, width in [
        (0.178, "271818", 0.024),
        (0.192, "ae7644", 0.011),
        (0.742, "643b26", 0.029),
        (0.766, "43271f", 0.021),
        (0.81, "ad7142", 0.009),
        (0.881, "5b3021", 0.017),
        (0.94, "d09a61", 0.013),
    ]:
        d = -0.518 if z < 0.82 else -0.566
        eased(b, [0, d, z], [3.418, 0.043, width], col, 6 if width < 0.012 else 1, rad=0.006)
    for i in range(45):
        x = (i - 22) * 0.074
        b.box([x, -0.512, 0.823], [0.041, 0.039, 0.037], tint("995231", 0.794 + 0.196 * sin(i * 1.713)))
    for sign in (-1, 1):
        for j in np.linspace(-0.796, 0.796, 59):
            b.box([j, -0.151 + 0.329 * sign, 1.0001], [0.006, 0.0018, 0.0012], "ccaa77", 6)
        for i in range(24):
            b.box([0.807 * sign, -0.456 + i * 0.0264, 1.0001], [0.0018, 0.006, 0.0011], "ccaa77", 6)
        for k in (-1, 1):
            p = [0.772 * sign, -0.151 + 0.294 * k, 1.001]
            ring(b, p, 0.027, 0.0015, gold, 6, 19, rx(pi * 0.5))
            for t in range(4):
                t *= pi * 0.25
                eased(b, p, [0.048, 0.002, 0.0014], brass, 6, rz(t), rad=0.0003)
        for i in [0, 1]:
            x = sign * (1.696 - i * 0.047)
            eased(b, [x, -0.103, 0.964], [0.009, 0.862, 0.024], brass, 6, rad=0.003)


def brasswork(b, x):
    # Grate, cast-iron hood, firebrick soldier course and soot-darkened reveal.
    eased(b, [x, 1.98, 0.986], [1.349, 0.15, 1.13], "201613", 14, rad=0.017)
    for s in (-1, 1):
        for j in range(7):
            eased(
                b,
                [x + s * 0.655, 1.688, 0.469 + j * 0.143],
                [0.113, 0.507, 0.136],
                lift("734634", 0.74, 1.07),
                14,
                rad=0.013,
            )
        for k in (0.453, 1.421):
            eased(b, [x + s * 0.853, 1.421, k], [0.339, 0.121, 0.094], "592717", 1, rad=0.008)
            eased(b, [x + s * 0.853, 1.391, k + 0.035 * s], [0.388, 0.108, 0.027], "af7344", 6, rad=0.006)
    eased(b, [x, 1.537, 1.317], [1.343, 0.177, 0.198], "2b211f", 7, rad=0.018)
    eased(b, [x, 1.43, 1.244], [1.337, 0.047, 0.021], "9b572f", 6, rad=0.004)
    for j in range(9):
        bolt(b, [x + (j - 4) * 0.144, 1.443, 1.306], 0.013, "a8814b")
    for s in (-1, 1):
        for k in range(7):
            v = pi * (0.039 + 0.064 * k)
            radius = 0.661
            spot = [x + s * radius * cos(v), 1.477, 0.858 + 0.463 * sin(v)]
            eased(
                b,
                spot,
                [0.142, 0.092, 0.138],
                lift("572f25", 0.721, 1.037),
                14,
                ry(s * (v - pi * 0.5)),
                rad=0.013,
            )
    # Charred split wood with patches of ember.
    for i in range(8):
        start = A([x + rnd(-0.467, -0.211), rnd(1.47, 1.628), rnd(0.461, 0.553)])
        end = start + [rnd(0.36, 0.657), rnd(-0.031, 0.163), rnd(-0.014, 0.112)]
        radius = rnd(0.031, 0.067)
        b.tube([start, end], radius, pick(["38241b", "2b2721", "4b3629"]), 1, 9)
        for j in range(5):
            t = rnd(0.02, 0.796)
            q = start + (end - start) * t
            q += A([0, -radius * 0.881, radius * rnd(0.2, 0.72)])
            b.tube(
                [q, q + [0.024, -0.006, 0.002], q + [rnd(0.03, 0.095), 0.00, 0.006]],
                0.0028,
                "eb6a21",
                16,
                4,
                cap=False,
            )
    for j in range(8):
        x0 = x + (j - 3.5) * 0.136
        b.tube([[x0, 1.399, 0.419], [x0, 1.398, 0.633], [x0, 1.436, 0.683]], 0.0078, "251b15", 7, 7)
        b.orb([x0, 1.436, 0.687], 0.012, brass, 6, 8, 5)


def candle_wax(b, x, y, z, h, r):
    for i in range(6):
        a = rnd(0.0, tau)
        dest = rnd(0.026, 0.096) * min(1.0, h / 0.2)
        q = A([x + r * 0.976 * cos(a), y + r * 0.976 * sin(a), z + h - 0.014])
        end = q + [0.0, 0.0, -dest]
        b.tube([end, q], [0.0035, 0.0067], "f1d8ac", 0, 6)
        b.orb(end, [0.0048, 0.0048, 0.008], cream, 0, 9, 5)
    b.tube([[x, y, z + h - 0.019], [x, y, z + h + 0.011]], 0.0027, "442823", 7, 6)
