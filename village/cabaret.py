"""Upright player piano, pressed tin, velvet stage and cider service."""

from trades import axis, disc, circle_line, cogwheel
from interiors import *
from joinery import CHENILLE, HERRINGBONE
import kitchen

verde = "163732"
nero = "191416"
lake = "892038"
bronze = "a76835"
honey = "e3ac56"
bone = "f3e5ce"
pitch = 0.02362
balance = 5.647
tip = balance - 0.206
keys = 1.023
black = {1, 3, 6, 8, 10}


def rail(b, p, d, col=brass, k=GILT):
    board(b, p, d, col, k, min(0.005, min(d) * 0.21))


def scroll(b, p, size, sg=1, c=brass, k=GILT):
    t = np.linspace(0, 1, 39)
    a = t * 7.44
    arm = 0.92 * (1 - 0.847 * t)
    xx = 0.203 + arm * np.sin(a - 0.171)
    zz = 0.937 - arm * np.cos(a - 0.171)
    pts = A(p) + size * np.stack([sg * xx, t * 0, zz], 1)
    b.tube(pts, size * (0.041 - 0.014 * t), c, k, 7, axis=[0, -1, 0])
    b.orb(pts[-1], size * 0.095, c, k, 9, 5)


def keyboard(b, rec):
    # The seven movable naturals per octave are cut around five narrower sharps.
    # Pins and key travel are common to the visible action and the pointer plane.
    natural = [k for k in range(21, 109) if k % 12 not in black]
    spacing = {k: (index - 25.5) * pitch for index, k in enumerate(natural)}
    for t in range(21, 109):
        if t % 12 in black:
            spacing[t] = (
                0.5 * (spacing[t - 1] + spacing[t + 1])
                + {1: -0.00244, 3: 0.00244, 6: -0.0031, 8: 0, 10: 0.0031}[t % 12]
            )
    rec["keys"] = dict(
        balance=balance, front=tip, level=keys, centre=[spacing[i] for i in range(21, 109)], width=pitch
    )
    for note in range(21, 109):
        x = spacing[note]
        dark = note % 12 in black
        key = axis(b, rec, [x, balance, keys], "Key %03d" % note, "piano", note, 0)
        if dark:
            rail(key, [0, -0.076, 0.002], [0.0134, 0.127, 0.022], nero, CORD)
            rail(key, [0, -0.074, 0.0121], [0.0126, 0.122, 0.0041], "302428", PORCELAIN)
        else:
            c = lift(bone, 0.959, 1.023)
            rail(key, [0, -0.175, -0.011], [pitch - 0.0011, 0.062, 0.022], c, PORCELAIN)
            l = (
                spacing[note - 1] + 0.00754
                if (note - 1) % 12 in black and note > 21
                else x - pitch * 0.5 + 0.00059
            )
            r = (
                spacing[note + 1] - 0.00754
                if (note + 1) % 12 in black and note < 108
                else x + pitch * 0.5 - 0.00059
            )
            rail(key, [(r + l) * 0.5 - x, -0.076, -0.011], [r - l, 0.136, 0.022], c, PORCELAIN)
            key.box([0, -0.2061, -0.0024], [pitch - 0.0013, 0.00119, 0.0048], c, PORCELAIN)
        # A small damper above the roll bobs out of its felt slot.
        if note < 87:
            key.box([0, 0.028, 0.446], [0.009, 0.033, 0.068], bronze, GILT)
    board(b, [0, 5.566, 0.973], [1.318, 0.245, 0.023], nero, CORD)
    rail(b, [0, 5.607, 1.031], [1.277, 0.026, 0.008], "9d1122", WOOL)
    board(b, [0, 5.653, 1.064], [1.329, 0.087, 0.067], verde, PAINT)
    rail(b, [0, 5.608, 1.053], [1.332, 0.006, 0.003], gold)
    rail(b, [0, 5.607, 1.084], [1.332, 0.009, 0.004])
    for s in (-1, 1):
        rail(b, [s * 0.645, 5.559, 1.008], [0.057, 0.267, 0.083], verde, PAINT)
        rail(b, [s * 0.645, 5.559, 1.051], [0.047, 0.236, 0.004])
        rail(b, [s * 0.685, 5.549, 1.014], [0.032, 0.269, 0.111], walnut, BOARD)
        for k in (0, 1):
            b.orb([s * 0.645, 5.472 + k * 0.121, 1.056], 0.007, gold, GILT)


def case(b, rec):
    reserve(rec, 0, 5.824, 1.506, 0.822)
    board(b, [0, 5.943, 1.064], [1.491, 0.412, 1.577], walnut, BOARD, 0.031)
    board(b, [0, 5.736, 0.669], [1.314, 0.11, 0.558], verde, PAINT)
    for side in (-1, 1):
        x = 0.689 * side
        board(b, [x, 5.86, 1.093], [0.119, 0.342, 1.524], verde, PAINT)
        for height in (0.326, 0.833, 1.127, 1.692, 1.793):
            board(b, [x, 5.785, height], [0.133, 0.237, 0.042], walnut)
            rail(b, [x, 5.663, height], [0.135, 0.011, 0.013])
        board(b, [x, 5.729, 0.326], [0.131, 0.684, 0.107], walnut)
        rod(b, [x, 5.528, 0.361], [x, 5.528, 0.976], 0.032, walnut, BOARD, 14)
        for p in (5.459, 5.973):
            disc(b, [x, p, 0.272], 0.035, 0.059, brass, GILT, 14, ry(pi / 2))
        for h in (0.399, 0.481, 0.795, 0.931):
            disc(b, [x, 5.528, h], 0.043, 0.021, brass, GILT, 17)
        for j in (0, 1):
            t = np.linspace(0, 1, 22)
            b.tube(
                np.stack([0 * t + x, 5.526 + 0.241 * t, 0.791 + j * 0.037 + 0.149 * (2 * t - t * t)], 1),
                0.024,
                walnut,
                BOARD,
                9,
            )
        board(b, [side * 0.331, 5.685, 0.641], [0.607, 0.033, 0.431], walnut)
        board(b, [side * 0.331, 5.663, 0.641], [0.572, 0.019, 0.387], verde, PAINT)
        for v in (-1, 1):
            rail(b, [side * 0.331, 5.652, 0.641 + v * 0.176], [0.538, 0.009, 0.006])
            rail(b, [side * 0.331 + v * 0.267, 5.652, 0.641], [0.006, 0.009, 0.357])
            scroll(b, [side * 0.331, 5.644, 0.562], 0.079, v)
        disc(b, [side * 0.331, 5.64, 0.681], 0.04, 0.008, brass, GILT, 20, rx(pi / 2))
    board(b, [0, 5.845, 1.841], [1.574, 0.548, 0.059], verde, PAINT, 0.011)
    rail(b, [0, 5.839, 1.873], [1.568, 0.542, 0.012])
    board(b, [0, 5.839, 1.897], [1.613, 0.567, 0.035], mahogany, BOARD)
    board(b, [0, 5.747, 0.924], [1.54, 0.664, 0.061], walnut)
    board(b, [0, 5.421, 0.924], [1.554, 0.027, 0.044], verde, PAINT)
    rail(b, [0, 5.404, 0.931], [1.526, 0.009, 0.007])
    board(b, [0, 5.716, 1.439], [1.298, 0.091, 0.696], verde, PAINT)
    board(b, [0, 5.64, 1.115], [1.381, 0.174, 0.057], walnut)
    rail(b, [0, 5.556, 1.131], [1.378, 0.008, 0.012])
    for x in (-0.057, 0, 0.057):
        board(b, [x, 5.59, 0.316], [0.037, 0.259, 0.022], brass, GILT)
        b.orb([x, 5.47, 0.32], [0.021, 0.067, 0.017], gold, GILT)
    board(b, [0, 5.702, 0.353], [0.417, 0.12, 0.099], nero, CORD)
    keyboard(b, rec)


def pianola(b, rec):
    # Embossed frame around two rolls of perforated music paper.
    for s in (-1, 1):
        board(b, [0.413 * s, 5.662, 1.429], [0.41, 0.039, 0.488], walnut)
        board(b, [0.413 * s, 5.632, 1.429], [0.369, 0.027, 0.452], verde, PAINT)
        for v in (-1, 1):
            rail(b, [0.413 * s, 5.614, 1.429 + 0.219 * v], [0.35, 0.007, 0.004])
            rail(b, [0.413 * s + 0.173 * v, 5.614, 1.429], [0.005, 0.007, 0.441])
        # Gilded mock organ pipes, each recessed behind a wooden grille.
        for j in range(7):
            x = s * (0.277 + j * 0.0457)
            h = 0.184 + 0.214 * (1 - j / 6) ** 1.691
            b.lathe(
                [x, 5.585, 1.234],
                [
                    (0, 0.012),
                    (0.021, 0.017),
                    (0.036, 0.017),
                    (0.039, 0.012),
                    (0.043, 0.018),
                    (h - 0.006, 0.018),
                    (h, 0.019),
                    (h, 0.012),
                    (h - 0.024, 0.011),
                ],
                brass,
                GILT,
                16,
            )
            b.box([x, 5.567, 1.296], [0.018, 0.001, 0.012], nero, CORD)
            rail(b, [x, 5.566, 1.289], [0.019, 0.0017, 0.002], gold)
        for k in range(3):
            scroll(b, [s * (0.349 + k * 0.073), 5.557, 1.483 + 0.063 * (2 - k)], 0.042, s, gold)
        rail(b, [0.413 * s, 5.556, 1.247], [0.339, 0.023, 0.023])
        board(b, [0.194 * s, 5.611, 1.421], [0.019, 0.142, 0.394], brass, GILT)
        for z in (1.22, 1.641):
            b.orb([s * 0.192, 5.552, z], 0.019, brass, GILT)
    board(b, [0, 5.621, 1.411], [0.379, 0.061, 0.461], nero, CORD)
    for i, level in enumerate((1.276, 1.576)):
        obj = axis(b, rec, [0, 5.571, level], "Paper spool %d" % i, "roller", 1.8 - 1.026 * i, 0)
        disc(obj, [0, 0, 0], 0.035, 0.342, "e9d8b8", PAPER, 44, ry(pi / 2))
        for s in (-1, 1):
            disc(obj, [s * 0.177, 0, 0], 0.0444, 0.008, walnut, BOARD, 27, ry(pi / 2))
            disc(obj, [s * 0.189, 0, 0], 0.016, 0.031, gold, GILT, 21, ry(pi / 2))
            for n in range(6):
                a = tau * n / 6
                obj.orb([s * 0.182, 0.032 * sin(a), 0.032 * cos(a)], 0.003, gold, GILT, 7, 5)
    b.quad(
        [-0.17, 5.536, 1.276],
        [0.17, 5.536, 1.276],
        [0.17, 5.536, 1.576],
        [-0.17, 5.536, 1.576],
        bone,
        PAPER,
    )
    band = axis(b, rec, [0, 5.5355, 1.276], "Music roll", "paper")
    for j in range(72):
        x = rnd(-0.147, 0.147)
        z = rnd(0.004, 0.272)
        top = z + rnd(0.006, 0.022)
        band.quad(
            [x - 0.00148, 0, z],
            [x + 0.00148, 0, z],
            [x + 0.00148, 0, top],
            [x - 0.00148, 0, top],
            "382414",
            CORD,
        )
    rail(b, [0, 5.522, 1.316], [0.364, 0.016, 0.018])
    rail(b, [0, 5.524, 1.553], [0.364, 0.012, 0.008])
    for i in range(-19, 20):
        x = 0.0083 * i
        b.box([x, 5.512, 1.317], [0.003, 0.003, 0.005], nero, CORD)
    for s in (-1, 1):
        scroll(b, [0, 5.636, 1.683], 0.054, s)
        rail(b, [s * 0.367, 5.653, 1.719], [0.511, 0.012, 0.008])
    spire(b, [0, 5.612, 1.746], 0.063, gold, 8, 0.35, 0.027, GILT)
    for s in (-1, 1):
        for j in range(3):
            candle(b, s * (0.727 - 0.121 * j), 5.729 + 0.042 * j, 1.918, 1.048, [0.184, 0.33, 0.213][j])
        light(rec, [s * 0.564, 5.538, 2.152], 0.343, 1.456, "ffd079", 0.078, 0.743)
    light(rec, [0, 5.023, 1.651], 0.921, 2.634, "fff0c8", 0.15)


def seat_block(b, rec):
    reserve(rec, 0, 4.982, 0.689, 0.389)
    for s in (-1, 1):
        for t in (-1, 1):
            x, y = s * 0.264, 4.982 + t * 0.127
            b.lathe(
                [x, y, 0.246],
                [
                    (0, 0.024),
                    (0.028, 0.026),
                    (0.034, 0.019),
                    (0.273, 0.032),
                    (0.306, 0.045),
                    (0.334, 0.042),
                    (0.35, 0.03),
                    (0.41, 0.026),
                ],
                walnut,
                BOARD,
                12,
            )
            disc(b, [x, y, 0.279], 0.027, 0.023, brass, GILT, 14)
    board(b, [0, 4.982, 0.639], [0.661, 0.372, 0.088], mahogany)
    bolster(b, [0, 4.982, 0.737], [0.657, 0.366, 0.123], lake, k=CHENILLE)
    for s in (-1, 1):
        disc(b, [0.35 * s, 4.982, 0.637], 0.04, 0.042, brass, GILT, 24, ry(pi / 2))
        disc(b, [0.377 * s, 4.982, 0.637], 0.032, 0.02, walnut, BOARD, 24, ry(pi / 2))


def theatre(b, rec):
    # Tied back drapes, with an unbroken centre swag and bullion fringe.
    for sign in (-1, 1):
        u, v = np.meshgrid(np.linspace(0, 1, 71), np.linspace(0, 1, 37))
        tie = np.exp(-(((v - 0.344) * 6.19) ** 2))
        width = 0.654 - 0.518 * tie + 0.541 * v**2
        x = sign * (1.546 + 0.071 * tie + width * u - 0.366 * width - 0.083 * v - 0.174 * v**3)
        phase = 6.89 * tau * u + 1.14 * np.sin(3.61 * v + u * 5.96) + 0.214 * np.cos(5.063 * v - 32.51 * u)
        wave = 0.072 * np.sin(phase) + 0.014 * np.cos(phase * 1.72)
        y = 5.604 + wave * (1 - tie * 0.735) + 0.082 * u - 0.13 * np.cos(v * 4.68)
        z = 0.265 + 2.847 * v + np.abs(0.069 * np.cos(phase + 2.41 * v)) * (1 - v) ** 3
        drape = np.stack([x, y, z], 2)
        b.grid(drape, "87202e", CHENILLE, rev=sign < 0, uv=np.stack([u * 1.131, z], 2))
        for j in (0, -1):
            b.tube(drape[:, j], 0.013, honey, WOOL, 6)
        for h in (1.221, 1.248, 1.263):
            circle_line(b, [sign * 1.643, 5.631, h], 0.19, 0.014, honey, WOOL)
        curve = A(
            [[1.553 * sign, 5.469, 1.247], [1.401 * sign, 5.404, 1.126], [1.442 * sign, 5.427, 0.891]]
        )
        b.tube(fcurve(curve, np.linspace(0, 1, 24)), 0.012, honey, WOOL, 7)
        b.lathe(
            curve[-1],
            [(0, 0.02), (-0.029, 0.041), (-0.055, 0.028), (-0.081, 0.032), (-0.162, 0.069), (-0.17, 0.003)],
            honey,
            WOOL,
            21,
        )
        reserve(rec, sign * 1.51, 5.722, 0.821, 0.643)
    u, v = np.meshgrid(np.linspace(-1, 1, 103), np.linspace(0, 1, 17))
    sx = 1.778 * u
    sy = 5.462 - 0.163 * (1 - u * u) + 0.054 * np.cos(19.951 * v - 7.249 * u * u)
    sz = 2.471 + 0.459 * u * u + v * (0.584 - 0.39 * u * u)
    swag = np.stack([sx, sy, sz], 2)
    b.grid(swag, "901b34", CHENILLE, uv=np.stack([sx, v * 0.776], 2))
    b.tube(swag[0], 0.024, honey, WOOL, 8)
    for i, point in enumerate(swag[0]):
        b.tube([point, point + [0.017 * sin(i), -0.018, -0.042 - rnd(0.009, 0.058)]], 0.006, honey, WOOL, 6)
    board(b, [0, 5.59, 3.073], [3.856, 0.34, 0.111], mahogany, BOARD, 0.02)
    rail(b, [0, 5.418, 3.06], [3.867, 0.018, 0.018])
    board(b, [0, 6.19, 1.612], [2.978, 0.067, 2.574], verde, PAINT)
    # A constellation of little gilded stars between the candles.
    for j in range(32):
        u = rnd(-1.3, 1.3)
        v = rnd(1.882, 2.799)
        if abs(u) < 0.292 and v < 2.557:
            continue
        spire(b, [u, 6.108, v], rnd(0.017, 0.041), honey, 5, 0.36, 0.013, GILT)
    for sg in (-1, 1):
        cable(b, [0, 5.925, 2.679], [sg * 1.403, 5.74, 2.684], 0.382, 0.667)
    spire(b, [0, 5.822, 2.204], 0.197, "ffe693", 8, 0.292, 0.039, SPARK)
    circle_line(b, [0, 5.836, 2.204], 0.233, 0.007, brass, GILT, rx(pi / 2), 64)
    light(rec, [0, 5.761, 2.207], 0.227, 1.114, "ffcc67", 0.117)


def violin(b, p, scale=1.0, angle=-0.139):
    with move(b, p, ry(angle), scale):
        # A scalloped and arched spruce soundboard with maple ribs.
        profile = A(
            [
                [0.001, 0],
                [0.052, 0.005],
                [0.095, 0.032],
                [0.114, 0.073],
                [0.094, 0.149],
                [0.083, 0.165],
                [0.064, 0.166],
                [0.055, 0.192],
                [0.059, 0.234],
                [0.081, 0.241],
                [0.08, 0.256],
                [0.096, 0.295],
                [0.074, 0.34],
                [0.041, 0.366],
                [0.003, 0.37],
            ]
        )
        coords = fcurve(profile, np.linspace(0, 1, 56))
        shape = np.concatenate((coords, coords[::-1] * [-1, 1]), 0)
        ring = A(
            [
                [0.001, -0.034],
                [0.538, -0.029],
                [0.792, -0.023],
                [1.0, -0.019],
                [1.0, -0.015],
                [0.936, -0.015],
                [0.936, 0.015],
                [1.0, 0.017],
                [1.0, 0.021],
                [0.005, 0.036],
            ]
        )
        band = shape[None, :, :] * ring[:, None, 0:1]
        points = np.stack(
            [band[:, :, 0], band[:, :, 0] * 0 + ring[:, 1:2], band[:, :, 1] + 0.183 * (1 - ring[:, 0:1])], 2
        )
        b.grid(points, "bb6728", BOARD, True)
        b.tube(points[3], 0.0021, "f3bc61", BOARD, 6)
        b.tube(points[2] * [1, 1, 1] + [0, -0.00089, 0], 0.00091, "692114", CORD, 5)
        rail(b, [0, 0, 0.457], [0.027, 0.023, 0.24], "8c411b", BOARD)
        for side in (-1, 1):
            for i in range(2):
                z = 0.541 + i * 0.021 + side * 0.005
                rod(b, [0, -0.005, z], [0.033 * side, -0.005, z], 0.0032, nero, CORD, 7)
                b.orb([0.032 * side, -0.005, z], [0.01, 0.006, 0.008], nero, CORD, 9, 6)
            fholes = A(
                [
                    [0.055 * side, -0.03, 0.099],
                    [0.065 * side, -0.03, 0.108],
                    [0.047 * side, -0.033, 0.132],
                    [0.041 * side, -0.034, 0.182],
                    [0.036 * side, -0.032, 0.189],
                    [0.029 * side, -0.032, 0.184],
                ]
            )
            b.tube(fcurve(fholes, np.linspace(0, 1, 21)), 0.0024, nero, CORD, 7)
            for x in (0, -1):
                b.orb(fholes[x], 0.0042, nero, CORD)
        board(b, [0, -0.038, 0.386], [0.037, 0.013, 0.284], nero, CORD, 0.004, rx(-0.02))
        board(b, [0, -0.043, 0.061], [0.028, 0.012, 0.084], nero, CORD)
        board(b, [0, -0.039, 0.146], [0.049, 0.021, 0.005], "ffdc96", BOARD)
        b.orb([-0.045, -0.032, 0.031], [0.043, 0.012, 0.02], nero, CORD, 15, 7)
        scroll(b, [0, -0.011, 0.573], 0.016, 1, "864922", BOARD)
        for i in (-1.5, -0.5, 0.5, 1.5):
            rod(b, [0.006 * i, -0.05, 0.083], [0.004 * i, -0.047, 0.541], 0.000741, "d8cfb4", GILT, 4)
        rod(b, [0.151, 0, -0.021], [0.112, 0, 0.662], 0.0038, mahogany, BOARD)
        rod(b, [0.151, -0.012, -0.021], [0.112, -0.012, 0.662], 0.0018, bone, WOOL)
        rail(b, [0.151, -0.006, 0.002], [0.007, 0.019, 0.027], nero, CORD)


def stein(b, x, y, z, c):
    with move(b, [x, y, z], rnd(-0.78, 0.41)):
        form = [
            (0, 0.001),
            (0, 0.047),
            (0.009, 0.054),
            (0.022, 0.053),
            (0.037, 0.045),
            (0.094, 0.042),
            (0.102, 0.049),
            (0.107, 0.048),
            (0.108, 0.04),
            (0.082, 0.042),
        ]
        b.lathe([0, 0, 0], form, c, PORCELAIN, 24)
        disc(b, [0, 0, 0.096], 0.041, 0.003, "843609", PORCELAIN, 28)
        a = np.linspace(-pi / 2, pi / 2, 19)
        b.tube(
            np.stack([0.044 + 0.037 * np.cos(a), a * 0, 0.058 + 0.035 * np.sin(a)], 1),
            0.007,
            c,
            PORCELAIN,
            8,
        )
        circle_line(b, [0, 0, 0.103], 0.048, 0.0021, brass)
        rod(b, [-0.008, 0.014, 0.078], [0.018, 0.032, 0.144], 0.0031, "8d3213", BOARD, 7)


def keg(b, x, y, z):
    # Barrel lies horizontally on two short oak cradles.
    rot = rx(pi / 2)
    b.lathe(
        [x, y, z],
        [
            (-0.214, 0.001),
            (-0.214, 0.177),
            (-0.203, 0.179),
            (-0.031, 0.207),
            (0.053, 0.207),
            (0.211, 0.179),
            (0.217, 0.181),
            (0.217, 0.17),
            (0.209, 0.169),
            (0.209, 0.001),
        ],
        "8b5021",
        BOARD,
        32,
        rot,
    )
    for v in (-0.166, -0.063, 0.059, 0.167):
        r = 0.181 + 0.031 * (1 - abs(v) / 0.21)
        disc(b, [x, y + v, z], r, 0.021, "5d4631", GILT, 32, rot)
    for side in (-1, 1):
        rail(b, [x + side * 0.117, y, z - 0.171], [0.056, 0.501, 0.074], walnut, BOARD)
    circle_line(b, [x, y - 0.215, z], 0.163, 0.006, brass, GILT, rot, 32)
    spire(b, [x, y - 0.219, z + 0.03], 0.043, honey, 8, 0.422, 0.009, GILT)
    disc(b, [x, y - 0.237, z - 0.092], 0.017, 0.086, brass, GILT, 16, rot)
    disc(b, [x, y - 0.261, z - 0.116], 0.012, 0.048, brass, GILT, 16)
    rod(b, [x, y - 0.26, z - 0.086], [x + 0.021, y - 0.26, z - 0.043], 0.005, walnut, BOARD)
    b.orb([x + 0.021, y - 0.26, z - 0.048], 0.011, lake, PAINT)


def bar(b, rec):
    reserve(rec, -2.131, 3.273, 1.492, 3.438)
    with move(b, [-2.65, 3.272, 0], pi / 2):
        board(b, [0, -0.036, 1.589], [3.191, 0.102, 2.64], verde, PAINT)
        board(b, [0, -0.181, 0.742], [3.163, 0.371, 0.954], walnut)
        for s in (-1, 1):
            for x in (0.862, 1.528):
                board(b, [s * x, -0.237, 2.051], [0.064, 0.367, 1.649], mahogany)
        for level in (1.241, 1.819, 2.319, 2.834):
            shelf(b, 0, -0.289, level, 3.182, 0.452)
        for j in range(3):
            keg(b, (j - 1) * 0.54, -0.281, 1.476)
        for h in (1.854, 2.353):
            for j in range(11):
                x = -0.788 + 0.15 * j
                col = pick(["205250", "7c281d", "8b4f1f", "194132"])
                bottle(b, x, -0.277 + rnd(-0.032, 0.041), h, rnd(0.797, 1.074), col, j % 2)
        for s in (-1, 1):
            for j in range(2):
                stein(b, s * 1.181 + j * 0.159, -0.311, 1.271, lake if j else verde)
                stein(b, s * 1.207 + j * 0.116, -0.298, 1.844, bone)
            bookcase(b, s * 1.212 - 0.183, -0.257, 2.349, 0.427, 5)
        board(b, [0, -1.057, 0.742], [3.325, 0.361, 0.936], mahogany)
        board(b, [0, -1.053, 1.247], [3.459, 0.543, 0.1], walnut, BOARD, 0.027)
        rail(b, [0, -1.321, 1.233], [3.434, 0.01, 0.019])
        rail(b, [0, -1.249, 0.357], [3.24, 0.026, 0.057])
        for j in range(6):
            x = (j - 2.5) * 0.527
            board(b, [x, -1.25, 0.78], [0.443, 0.042, 0.696], verde, PAINT)
            for s in (-1, 1):
                rail(b, [x + s * 0.21, -1.276, 0.78], [0.009, 0.008, 0.654])
            spire(b, [x, -1.29, 0.791], 0.087, brass, 8, 0.33, 0.017, GILT)
        for s in (-1, 1):
            candle(b, s * 1.421, -1.061, 1.302, 1.115, 0.273)
            stein(b, s * 0.909, -1.157, 1.301, bone)
            stein(b, s * 0.723, -1.031, 1.301, lake)
        disc(b, [0, -1.119, 1.311], 0.179, 0.02, brass, GILT)
        for j in range(7):
            a = tau * j / 7
            b.orb(
                [0.119 * cos(a), -1.11 + 0.111 * sin(a), 1.381],
                [0.053, 0.052, 0.059],
                "bd3021",
                PORCELAIN,
                13,
                9,
            )
            rod(
                b,
                [0.119 * cos(a), -1.11 + 0.111 * sin(a), 1.417],
                [0.112 * cos(a), -1.11 + 0.121 * sin(a), 1.451],
                0.004,
                walnut,
                BOARD,
            )
        cable(b, [-1.42, -0.593, 2.881], [1.41, -0.593, 2.881], 0.271, 0.444)
    reserve(rec, -1.473, 3.271, 0.411, 3.436)
    for y in (2.444, 3.89):
        stool(b, -0.898, y, 0.942, 0.212, walnut)
        bolster(b, [-0.898, y, 0.989], [0.439, 0.439, 0.101], lake, k=CHENILLE, exponent=0.847)
        reserve(rec, -0.898, y, 0.441, 0.441)
    light(rec, [-1.464, 2.82, 2.261], 1.452, 3.723, "ffc872", 0.24)


def booth(b, rec):
    reserve(rec, 2.482, 3.737, 0.852, 3.539)
    for y in (2.532, 3.727, 4.911):
        board(b, [2.474, y, 0.438], [0.784, 1.165, 0.383], walnut)
        board(b, [2.834, y, 0.892], [0.117, 1.159, 1.251], mahogany)
        bolster(b, [2.444, y, 0.699], [0.729, 1.168, 0.181], verde, k=CHENILLE)
        bolster(
            b,
            [2.719, y, 1.147],
            [1.127, 0.692, 0.224],
            verde,
            rz(-pi / 2) @ rx(-pi / 2),
            k=CHENILLE,
            tuft=True,
        )
    for i, y in enumerate((2.771, 4.518)):
        x = 1.69
        reserve(rec, x, y, 0.887, 0.889)
        b.lathe(
            [x, y, 0.264],
            [
                (0, 0.001),
                (0, 0.269),
                (0.036, 0.257),
                (0.063, 0.174),
                (0.106, 0.092),
                (0.149, 0.061),
                (0.658, 0.053),
                (0.702, 0.086),
                (0.731, 0.206),
                (0.762, 0.206),
            ],
            walnut,
            BOARD,
            27,
        )
        disc(b, [x, y, 1.04], 0.443, 0.061, mahogany, BOARD, 56)
        disc(b, [x, y, 1.073], 0.439, 0.019, "f2dcbc", STONE, 64)
        circle_line(b, [x, y, 1.079], 0.436, 0.008, gold)
        candle(b, x + 0.096, y + 0.099, 1.084, 1.109, 0.219)
        stein(b, x - 0.14, y + 0.13, 1.084, verde)
        stein(b, x + 0.168, y - 0.169, 1.084, "88302a")
        with move(b, [x - 0.123, y - 0.112, 1.086], 0, 0.681):
            kitchen.plate(b, [0, 0, 0], i)
    with move(b, [2.832, 3.726, 0], -pi / 2):
        for s in (-1, 1):
            picture(b, s * 1.014, 0.016, 2.1, 0.721, 0.786, 0 if s < 0 else 1)
        board(b, [0, -0.013, 2.105], [0.872, 0.068, 1.103], mahogany)
        board(b, [0, -0.057, 2.105], [0.786, 0.041, 1.027], lake, CHENILLE)
        for s in (-1, 1):
            rail(b, [0, -0.079, 2.105 + s * 0.515], [0.814, 0.012, 0.014])
            rail(b, [s * 0.399, -0.079, 2.105], [0.014, 0.012, 1.051])
        violin(b, [0.083, -0.14, 1.751], 1.111, -0.316)
    light(rec, [2.103, 3.81, 2.176], 0.563, 2.267, "ffb67c", 0.172)


def display(b, x, z, style):
    if style == "Violin":
        violin(b, [x + 0.047, 0.037, z + 0.014], 0.829, -0.18)
        for i in (-1, 1):
            stein(b, x + 0.29 * i, -0.023, z + 0.004, verde if i < 0 else lake)
    else:
        sapling(b, x - 0.281, 0.097, z, 0.793)
        for i in range(3):
            bottle(
                b,
                x + 0.017 + i * 0.131,
                -0.005,
                z,
                1.291 - 0.141 * i,
                "224441" if i != 1 else "a94724",
                i % 2,
            )


def tavern(b, rec):
    rec["use"] = ["piano", 0, 5.468, 1.171, 4.525]
    theatre(b, rec)
    case(b, rec)
    pianola(b, rec)
    seat_block(b, rec)
    bar(b, rec)
    booth(b, rec)
    sapling(b, -2.262, 5.812, 0.291, 1.722)
    reserve(rec, -2.301, 5.846, 1.197, 1.216)
    for i in range(4):
        box_set(b, -2.693 + i * 0.31, 5.515 + 0.077 * i, 0.271, 0.824 + 0.197 * i)
    board(b, [2.424, 5.982, 0.352], [0.699, 0.481, 0.174], walnut)
    reserve(rec, 2.441, 5.938, 0.802, 0.528)
    with move(b, [2.461, 5.884, 0.43], -0.037, 1.13):
        violin(b, [0, 0, 0], 1.631, 0.044)
    for x in (-2.333, 2.328):
        cable(b, [x - 0.568, 5.814, 2.899], [x + 0.562, 5.793, 2.847], 0.239, 0.572)
        clock(b, x, 6.178, 2.116, 0.31)
    light(rec, [-2.176, 5.069, 1.683], 0.696, 2.286, "ffb973", 0.172, 0.218)
