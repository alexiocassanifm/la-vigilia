"""Furnished shop floors, joinery and window displays. All dimensions in metres."""

from mill import *
from joinery import *
from valley import parcels
from grove import spire, bow, garland
from displays import bookcase, box_set, bottle, sapling, candle, train, cloth, pendant
from contextlib import contextmanager

walnut = "623922"
pine = "ac7045"
mahogany = "773a26"
cedar = "825137"
candlewax = "ffedb9"
ruby = "922424"
fir = "244940"
azure = "34566c"
ebony = "291f1d"
saffron = "c27b3e"
brass = "c99249"
steel = "473c3b"
eggshell = "f3d9ac"
BOARD = 1
CLOTH = 38
GILT = 6
PORCELAIN = 44
PAPER = 45
FLAME = 41
SPARK = 43
PAINT = 29
STONE = 55
WOOL = 42
PLASTER = 0
CORD = 7
BULB = 52
FLOOR = 0.238


def board(b, p, d, c=cedar, k=BOARD, r=0.008, R=None):
    eased(b, p, d, c, k, R, rad=r)


def rod(b, a, z, r, c=brass, k=GILT, seg=9):
    b.tube([a, z], r, c, k, seg)


@contextmanager
def move(b, origin, angle=0, scale=1.0):
    # Transform just the pieces built inside this drawing block.
    start = len(b.parts)
    rot = rz(angle) if np.isscalar(angle) else angle
    yield
    for v, n, *_ in b.parts[start:]:
        v[:] = (v * scale) @ rot.T + origin
        n[:] = norm((n / scale) @ rot.T)


def shade(b, x, y, z, c, sz=1.0, top=3.12):
    o = A([x, y, z])
    rod(b, (x, y, top), o, 0.007, ebony, CORD, 6)
    b.lathe((x, y, top), [(-0.052, 0.043), (-0.035, 0.069), (-0.019, 0.091), (0.0, 0.093)], brass, GILT, 16)
    b.lathe(
        o,
        [
            (-0.102, 0.229),
            (-0.097, 0.237),
            (-0.074, 0.211),
            (0.013, 0.133),
            (0.041, 0.083),
            (0.056, 0.067),
            (0.057, 0.013),
        ],
        c,
        PAINT,
        24,
        scale=sz,
    )
    b.lathe(
        o, [(-0.093, 0.218), (-0.084, 0.178), (-0.026, 0.117), (0.01, 0.058)], "ffe8a5", GILT, 24, scale=sz
    )
    b.lathe(
        o, [(-0.112, 0.225), (-0.109, 0.241), (-0.095, 0.242), (-0.088, 0.231)], brass, GILT, 24, scale=sz
    )
    b.lathe(
        o,
        [(0.043, 0.051), (0.06, 0.069), (0.068, 0.056), (0.084, 0.044), (0.137, 0.041), (0.139, 0.021)],
        brass,
        GILT,
        16,
        scale=sz,
    )
    b.orb(o - [0, 0, 0.139 * sz], [0.071 * sz, 0.071 * sz, 0.099 * sz], "ffe5a7", BULB, 18, 12)


def comet(b, x, y, z, r=0.15):
    spire(b, [x, y, z], r, "ffcf7e", 8, 0.347, 0.181, SPARK)
    b.orb([x, y - 0.027, z], r * 0.126, "ffe7ae", BULB)


def cable(b, left, right, dip=0.16, scale=1.0, glow=True):
    a = A(left)
    c = A(right)

    def line(v):
        return a * (1.0 - v) + c * v - up * dip * 4 * v * (1 - v)

    N = max(6, round(np.linalg.norm(c - a) / (0.208 * scale)))
    b.tube([line(v) for v in np.linspace(0, 1, N + 1)], 0.0046 * scale, "402a22", CORD, 5)
    for i in range(N):
        v = (i + 0.43) / N
        p = line(v)
        b.lathe(p, [(-0.031, 0.014), (-0.024, 0.016), (0.0, 0.013)], "a77234", GILT, 7, scale=scale)
        b.orb(
            p - up * 0.049 * scale,
            [0.019 * scale, 0.019 * scale, 0.029 * scale],
            pick(["ffca67", "ffca67", "ffe2af", "ffe188"]) if glow else ruby,
            SPARK if glow else PORCELAIN,
            8,
            5,
        )


def wardrobe(b, x, y, w, z0, h, colour, face=-1, count=4):
    # Framed panel doors with bead mouldings and turned knobs.
    board(b, [x, y, z0 + h * 0.5], [w, 0.41, h], walnut)
    board(b, [x, y, z0 + 0.05], [w + 0.042, 0.456, 0.08], ebony)
    for i in range(count):
        u = x + (i - (count - 1) * 0.5) * w / count
        dw = w / count - 0.012
        board(b, [u, y + 0.22 * face, z0 + h * 0.518], [dw, 0.061, h - 0.128], colour, PAINT)
        board(
            b,
            [u, y + 0.252 * face, z0 + h * 0.518],
            [dw - 0.081, 0.024, h - 0.204],
            tint(colour, 0.811),
            PAINT,
        )
        if h > 0.423:
            board(
                b,
                [u, y + 0.263 * face, z0 + h * 0.518],
                [dw - 0.109, 0.019, h - 0.239],
                tint(colour, 1.121),
                PAINT,
            )
        b.orb([u, y + 0.289 * face, z0 + h * 0.779], [0.031, 0.03, 0.031], brass, GILT, 11, 7)
    board(b, [x, y, z0 + h], [w + 0.075, 0.594, 0.074], pine, BOARD, 0.014)
    board(b, [x, y, z0 + h - 0.048], [w + 0.013, 0.532, 0.021], brass, GILT, 0.004)


def stool(b, x, y, z=0.69, r=0.217, colour=cedar):
    b.lathe(
        [x, y, z],
        [(0, 0.0), (0, r), (0.024, r + 0.015), (0.065, r), (0.071, r - 0.024), (0.071, 0.0)],
        colour,
        BOARD,
        24,
    )
    for j in range(4):
        t = tau * j * 0.25 + 0.58
        u = A([cos(t), sin(t), 0])
        rod(b, A([x, y, FLOOR]) + u * r * 0.89, A([x, y, z]) + u * r * 0.62, 0.029, walnut, BOARD, 10)
    a = np.linspace(0, tau, 28)
    b.tube(
        np.stack([x + r * 0.82 * np.cos(a), y + r * 0.82 * np.sin(a), 0.395 + 0 * a], -1),
        0.012,
        brass,
        GILT,
        7,
    )


def shelf(b, x, y, z, w, depth=0.402):
    board(b, [x, y, z], [w, depth, 0.054], pine)
    board(b, [x, y - depth * 0.493, z - 0.014], [w, 0.036, 0.049], walnut)
    board(b, [x, y - depth * 0.531, z - 0.011], [w, 0.012, 0.009], brass, GILT, 0.003)
    for s in (-1, 1):
        u = x + s * (w / 2 - 0.121)
        b.beam([u, y + 0.41 * depth, z - 0.251], [u, y - 0.34 * depth, z - 0.036], 0.061, 0.062, walnut)


def picture(b, x, y, z, w, h, theme=0):
    # An inset alpine marquetry panel.
    board(b, [x, y, z], [w, 0.067, h], walnut)
    board(b, [x, y - 0.04, z], [w - 0.057, 0.019, h - 0.059], brass, GILT)
    board(b, [x, y - 0.053, z], [w - 0.079, 0.011, h - 0.083], ebony)
    W, H = w - 0.126, h - 0.126
    board(b, [x, y - 0.064, z], [W, 0.017, H], ["314258", "52322b", "255256"][theme], PLASTER)

    def pt(i, j, n):
        return x + i * W, y - 0.076 - 0.003 * n, z + j * H

    if theme == 1:
        # A sheaf of rye inlaid in a dark walnut panel.
        with craft(9141):
            for i in range(-3, 4):
                a = 0.257 * i
                base = pt(-0.034 * i, -0.41, 1)
                tip = pt(0.097 * i, 0.292 - 0.013 * i * i, 2)
                middle = pt(0.027 * i, -0.146, 1)
                b.tube([base, middle, tip], 0.006, "bf8032", GILT, 6)
                for j in range(7):
                    side = -1 if j % 2 else 1
                    o = A(tip) + A([0.022 * side, -0.007, 0.026 * (j - 4)]) @ ry(a).T * H
                    b.orb(
                        o,
                        [0.018 * H, 0.009, 0.057 * H],
                        lift("f3b64c", 0.76, 1.064),
                        GILT,
                        7,
                        5,
                        ry(a + 0.447 * side),
                    )
                b.tube([tip, A(tip) + A([0.0, 0.0, 0.117]) @ ry(a).T * H], 0.0024, brass, GILT, 4)
            for s in (-1, 1):
                for i in range(4):
                    spire(
                        b,
                        pt(s * (0.408 - 0.019 * i), 0.32 - i * 0.19, 2),
                        H * (0.022 + 0.004 * i),
                        brass,
                        4,
                        0.526,
                        0.3,
                        GILT,
                    )
            bow(b, pt(0.0, -0.196, 7), 0.12)
        return
    b.orb(pt(0.19, 0.178, 0), [H * 0.142, 0.004, H * 0.142], "f5cc7e", PAPER, 22, 9)
    for i in range(18):
        b.orb(pt(rnd(-0.463, 0.466), rnd(0.113, 0.456), 1), 0.005, "edc368", GILT, 5, 3)
    for k in range(2):
        N = [7, 5][k]
        for j in range(N):
            p = -0.5 + j / N
            end = min(0.5, p + 1.79 / N)
            mid = p + 0.446 * (end - p)
            head = rnd(0.03, 0.265) - k * 0.125
            base = -0.48
            b.tri(
                pt(p, base, 2 + 2 * k),
                pt(end, base, 2 + 2 * k),
                pt(mid, head, 2 + 2 * k),
                ["948275", "655347"][k],
                PLASTER,
            )
            b.tri(
                pt(p + (mid - p) * 0.71, head * 0.71 + base * 0.29, 3 + 2 * k),
                pt(end + (mid - end) * 0.61, head * 0.61 + base * 0.39, 3 + 2 * k),
                pt(mid, head, 3 + 2 * k),
                "efe0b3",
                PAPER,
            )
    for j in range(19):
        o = rnd(-0.464, 0.455)
        h = rnd(0.173, 0.391)
        b.tri(
            pt(o - 0.031, -0.488, 7),
            pt(o + 0.033, -0.488, 7),
            pt(o, h - 0.489, 7),
            pick(["14332e", "152821", "324038"]),
            PLASTER,
        )
    if theme == 2:
        # A comet's gold trail above the mail route.
        t = np.linspace(0.0, 1.0, 43)
        points = np.array(
            [pt(-0.447 + 0.823 * u, 0.087 + 0.295 * u + 0.078 * sin(4.17 * u), 13) for u in t]
        )
        b.tube(points, 0.0012 + 0.0068 * t, brass, GILT, 6)
        spire(b, points[-1], 0.092 * H, "f1bc64", 8, 0.421, 0.13, GILT)
        for i in (0, 8, 17, 26, 34):
            a = points[i]
            board(b, a, [0.112, 0.022, 0.072], cream, PAPER, 0.0023)
            for side in (-1, 1):
                rod(b, a + [0.05 * side, -0.014, 0.028], a + [0.0, -0.014, -0.006], 0.003, ruby, PAINT, 5)
    for s in (-1, 1):
        board(b, [x, y - 0.087, z + s * H * 0.503], [W + 0.04, 0.031, 0.023], brass, GILT)


def clock(b, x, y, z, r=0.408):
    o = A([x, y, z])
    for rad, c, off, kind in [
        (1.08, walnut, 0.0, BOARD),
        (1.01, brass, 0.037, GILT),
        (0.941, "31261e", 0.05, CORD),
        (0.896, "f3d9a8", 0.065, PAPER),
    ]:
        b.lathe(
            o,
            [(-0.034, rad * r), (0.009, rad * r), (0.023, rad * r - 0.014), (0.023, 0.002)],
            c,
            kind,
            40,
            rx(pi * 0.5),
            1.0,
        )
        o = o - [0, 0.031, 0]
    for i in range(60):
        a = i * tau / 60
        u = A([sin(a), 0, cos(a)])
        b.beam(
            o + u * r * (0.61 if not i % 5 else 0.752),
            o + u * r * 0.828,
            0.014 if not i % 5 else 0.005,
            0.009,
            ebony,
            CORD,
            front,
        )
    # Individually drawn Roman numerals and two counterweighted brass hands.
    for i, symbols in enumerate(["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]):
        a = i * pi / 6
        with move(b, o + A([sin(a), -0.014, cos(a)]) * r * 0.513, ry(a), r):
            for j, sym in enumerate(symbols):
                u = (j - (len(symbols) - 1) * 0.5) * 0.064
                span = 0.0 if sym == "I" else 0.023
                for sign in [1] if sym == "I" else [-1, 1]:
                    rod(
                        b,
                        [u + sign * span, -0.008, 0.061],
                        [u - (0 if sym == "V" else sign * span), -0.008, -0.053],
                        0.0078,
                        ebony,
                        CORD,
                        5,
                    )
    for i, (a, L) in enumerate([(5.779, 0.755), (6.242, 0.435)]):
        u = A([sin(a), 0, cos(a)]) * r
        b.beam(
            o + front * 0.016 - u * 0.137,
            o + front * 0.016 + u * L,
            0.018 + 0.007 * i,
            0.021,
            ebony,
            CORD,
            front,
        )
    b.orb(o + 0.04 * front, 0.037, brass, GILT, 14, 9)
    b.orb(o + 0.073 * front, 0.011, ebony, CORD, 9, 6)
    b.lathe(
        o + 0.018 * front,
        [(-0.007, 0.138 * r), (0.002, 0.145 * r), (0.008, 0.144 * r), (0.005, 0.138 * r)],
        brass,
        GILT,
        29,
        rx(pi * 0.5),
    )


def light(record, p, power, radius, colour="ffb76a", size=0.142, pulse=0.0):
    record["lights"].append([*p, power, radius, *C(colour), size, pulse])


def reserve(record, x, y, w, d):
    record["solids"].append([x, y, w * 0.5, d * 0.5])


def envelope(b, rec, kind, windows):
    W, D, H = rec["bounds"]
    z = FLOOR
    wall, trim, shadecol = {
        "Workshop": ("b77a4b", "843328", "962f28"),
        "Bakery": ("dda766", "754130", "4e725c"),
        "Post": ("71918a", "274946", "275960"),
        "Inn": ("974634", "553428", "a74c2d"),
        "Harbour": ("27435b", "183547", "334c58"),
        "Weavers": ("b46e45", "692337", "773947"),
        "Tavern": ("69402d", "245149", "92302c"),
        "Potters": ("e7b17a", "346669", "236565"),
    }[kind]
    board(b, [0, D / 2, z - 0.049], [2 * W + 0.12, D + 0.05, 0.083], ebony)
    # Planks are mitred at staggered lengths. The far wall has a chair rail and raised panels.
    N = round(2 * W / 0.205)
    for j in range(N):
        x = -W + 2 * W * (j + 0.5) / N
        y = 0.02
        while y < D - 0.01:
            s = min(D - y, rnd(1.11, 2.77))
            if D - (y + s) < 0.33:
                s = D - y
            board(
                b,
                [x, y + 0.5 * s, z - 0.032],
                [2 * W / N - 0.003, s - 0.004, 0.064],
                lift("995d39", 0.773, 1.127),
                BOARD,
                0.003,
            )
            y += s
    b.box([0, D * 0.5, H + 0.074], [W * 2 + 0.13, D + 0.294, 0.139], walnut)
    b.box([0, D + 0.045, (H + z) / 2], [W * 2 + 0.09, 0.096, H - z + 0.05], wall, PLASTER)
    for side in (-1, 1):
        b.box([side * (W + 0.039), D * 0.5, (H + z) / 2], [0.101, D + 0.056, H - z + 0.08], wall, PLASTER)
    for offset, a, L in [
        ([0, D, 0], 0.0, W * 2),
        ([W, D * 0.5, 0], -pi / 2, D),
        ([-W, D * 0.5, 0], pi / 2, D),
    ]:
        with move(b, offset, a):
            n = int(L / 0.493)
            for i in range(n):
                x = (i - (n - 1) * 0.5) * L / n
                board(b, [x, -0.03, 0.682], [L / n - 0.003, 0.066, 0.896], lift(trim, 0.828, 1.028), PAINT)
                board(b, [x, -0.057, 0.685], [L / n - 0.086, 0.043, 0.697], tint(trim, 0.769), PAINT)
                board(b, [x, -0.069, 0.685], [L / n - 0.117, 0.032, 0.651], tint(trim, 1.112), PAINT)
                if i % 2 == 0:
                    board(
                        b, [x, -0.024, (H + 1.12) / 2], [0.057, 0.071, H - 1.11], lift(walnut, 0.91, 1.134)
                    )
            for z0, h, d, col in [
                (FLOOR + 0.063, 0.126, 0.184, walnut),
                (1.095, 0.071, 0.148, walnut),
                (1.15, 0.048, 0.207, pine),
                (1.193, 0.012, 0.147, brass),
                (H - 0.136, 0.172, 0.181, walnut),
                (H - 0.246, 0.052, 0.152, pine),
                (H - 0.284, 0.017, 0.114, brass),
            ]:
                board(b, [0, -d * 0.5, z0], [L, d, h], col, GILT if col == brass else BOARD)
    for y in np.linspace(0.412, D - 0.229, 6):
        board(b, [0, y, H - 0.092], [2 * W, 0.177, 0.23], "643924")
        board(b, [0, y, H - 0.204], [2 * W, 0.197, 0.056], pine)
        for side in (-1, 1):
            b.beam(
                (side * (W - 0.03), y, H - 0.775), (side * (W - 0.696), y, H - 0.15), 0.137, 0.129, walnut
            )
            board(b, [side * (W - 0.111), y, H - 0.444], [0.178, 0.196, 0.796], cedar)
            b.orb([side * (W - 0.241), y, H - 0.388], 0.037, brass, GILT)
    # The window and door frames enclose genuine openings on both sides.
    door = 1.88 if kind == "Workshop" else 1.37
    apertures = [(-door * 0.5, door * 0.5, FLOOR, 2.426 if kind == "Workshop" else 2.26)]
    for x, w, h, _ in windows:
        apertures.append((x - w * 0.5, x + w * 0.5, 1.643 - 0.5 * h, 1.643 + 0.5 * h))

    def facing(l, r, lo, hi):
        if r - l < 0.03 or hi - lo < 0.03:
            return
        b.box([0.5 * (l + r), 0.21, 0.5 * (hi + lo)], [r - l, 0.031, hi - lo], wall, PLASTER)
        if lo < 1.091:
            for z0, h, d, cc in [
                (0.352, 0.224, 0.103, walnut),
                (1.095, 0.079, 0.102, cedar),
                (1.151, 0.031, 0.127, pine),
            ]:
                if z0 + h * 0.5 < hi:
                    board(b, [(l + r) / 2, 0.222, z0], [r - l, d, h], cc)
            rungs = round((r - l) / 0.212)
            for i in range(rungs):
                h = min(hi, 1.093) - lo
                board(
                    b,
                    [l + (r - l) * (i + 0.5) / rungs, 0.23, lo + h * 0.5],
                    [(r - l) / rungs - 0.004, 0.046, h],
                    lift(trim, 0.973, 1.164),
                    PAINT,
                )

    left = -W
    with craft(11298):
        for u, v, lo, hi in sorted(apertures):
            facing(left, u, FLOOR, H)
            facing(u, v, FLOOR, lo)
            facing(u, v, hi, H)
            left = v
        facing(left, W, FLOOR, H)
    for side in (-1, 1):
        board(b, [side * (door * 0.5 + 0.026), 0.089, 1.234], [0.136, 0.281, 2.206], walnut)
        board(b, [side * (door * 0.5 + 0.063), 0.232, 1.267], [0.093, 0.049, 2.109], pine)
        x = side * 1.527 if kind == "Workshop" else side * 1.239
        board(b, [x, 0.244, 1.641], [0.145, 0.107, 2.841], walnut)
    board(b, [0, 0.209, 2.312 if kind != "Workshop" else 2.463], [door + 0.297, 0.139, 0.16], pine)
    board(b, [0, 0.226, H - 0.18], [W * 2, 0.183, 0.193], walnut)
    board(b, [0, 0.116, 0.274], [door + 0.3, 0.49, 0.088], cedar)
    # Avoid hiding the street through the windows when looking out.
    for sign in (-1, 1):
        x = sign * W * 0.643
        board(b, [x, 0.226, 2.569], [W * 0.715, 0.11, 0.138], walnut)
        board(b, [x, 0.224, 0.709], [W * 0.715, 0.104, 0.081], walnut)
    stations = [(0, 1.573, H - 0.511), (1.46, D * 0.629, H - 0.593), (-1.763, D * 0.674, H - 0.59)]
    if kind == "Harbour":
        stations = [(-2.154, 1.862, H - 0.463), (2.145, 1.892, H - 0.477), (-1.892, D - 0.859, H - 0.414)]
    if kind == "Tavern":
        stations = [(-0.61, 1.648, H - 0.459), (1.602, 2.602, H - 0.472), (-1.16, 4.67, H - 0.391)]
    if kind == "Potters":
        stations = [(-1.523, 1.714, H - 0.449), (1.361, 1.601, H - 0.426), (0.643, 4.217, H - 0.429)]
    for x, y, z in stations:
        shade(b, x, y, z, shadecol, 1.107, H)
        light(
            rec,
            [x, y, z - 0.256],
            1.736 if kind == "Harbour" else 2.485,
            5.393,
            "ffd097" if kind == "Harbour" else "ffc586",
            0.226,
        )
    for y in (1.052, D - 0.971):
        for s in (-1, 1):
            cable(b, [s * (W - 0.078), y, H - 0.208], [0, y, H - 0.234], 0.286, 0.975)
    light(rec, [0, 0.578, 1.432], 1.143, 3.319, "acdaff", 0.583)
    # A runner has a woven border set off by short knotted fringe.
    w = 1.529 if kind != "Inn" else 2.73
    l = min(3.21, D * 0.55)
    u = 2.308
    col = dict(Bakery="3b5950", Weavers="64264d", Potters="20566b", Tavern="973338").get(kind, "8a2420")
    if kind == "Harbour":
        return
    board(b, [0, u, FLOOR + 0.012], [w, l, 0.023], col, WOOL)
    for s in (-1, 1):
        for j, c in [
            (0.031, "d99e58"),
            (0.067, ebony),
            (0.076, "d99e58"),
            (0.16, "dfb477"),
            (0.194, "ca9e6d"),
        ]:
            b.box([s * (w * 0.5 - j), u, FLOOR + 0.024], [0.009, l - j * 2, 0.0027], c, CLOTH)
            b.box([0, u + s * (l * 0.5 - j), FLOOR + 0.024], [w - j * 2, 0.01, 0.0027], c, CLOTH)
        for k in range(19):
            v = (k / 18 - 0.5) * (l - 0.237)
            b.box(
                [s * (w * 0.5 - 0.116), u + v, FLOOR + 0.024],
                [0.052, 0.052, 0.0026],
                "ddaf71",
                CLOTH,
                rz(0.785),
            )
        for x in np.linspace(-w / 2 + 0.033, w / 2 - 0.033, 56):
            rod(
                b,
                [x, u + s * l * 0.5, FLOOR + 0.013],
                [x + rnd(-0.017, 0.017), u + s * (l * 0.5 + rnd(0.036, 0.073)), FLOOR + 0.007],
                0.0054,
                "d4b481",
                CLOTH,
                4,
            )


def showcases(b, rec, windows, kind):
    for x, width, h, style in windows:
        # Keep the display on the street side. The dividing wall terminates at the sill.
        for s in (-1, 1):
            board(b, [x + s * width * 0.5, 0.087, 1.641], [0.069, 0.31, h + 0.106], cedar)
            board(b, [x + s * width * 0.5, 0.237, 1.641], [0.132, 0.047, h + 0.089], pine)
            board(b, [x, 0.159, 1.641 + s * h * 0.503], [width + 0.157, 0.229, 0.072], oak)
        z = 1.643 - h * 0.5
        board(b, [x, 0.101, z - 0.044], [width + 0.176, 0.59, 0.097], walnut)
        board(b, [x, 0.325, z - 0.078], [width + 0.216, 0.177, 0.073], pine)
        clothcolor = {
            "Toys": ruby,
            "Gifts": "984432",
            "Oven": "f5b866",
            "Library": "994536",
            "Mail": "407785",
            "Inn": "d16541",
            "Tree": "9e3332",
            "Stars": "295e86",
            "Charts": "34677c",
            "Thread": "a9353e",
            "Linen": "7b3852",
            "Glaze": "dfad69",
            "Clay": "50695c",
            "Violin": "852036",
            "Cider": "284837",
        }[style]
        with move(b, [x, -0.216, 1.643], 0.0, [width, 1.34, h * 0.997]):
            cloth(b, 1, clothcolor, 0.72)
            cloth(b, -1, clothcolor, 0.72)
        for i in range(3):
            cx = x + (i - 1) * 0.309 * width
            z0 = 2.132 - 0.076 * sin(i * 3.93 + 1.24)
            if i == 1:
                continue
            rod(b, [cx, -0.119, 2.381], [cx, -0.119, z0], 0.0023, brass, GILT, 4)
            if i == 0:
                comet(b, cx, -0.119, z0, 0.092)
            else:
                b.orb([cx, -0.117, z0 - 0.059], 0.068, ruby, GILT, 14, 9)
                b.lathe([cx, -0.117, z0], [(-0.005, 0.014), (0.006, 0.019), (0.017, 0.014)], brass, GILT, 8)
        shade(b, x + 0.099, 0.075, 2.242, "596552" if style != "Mail" else fir, 0.635, 2.412)
        light(rec, [x + 0.067, -0.03, 2.09], 0.683, 2.674, "ffc076", 0.119)
        maker = style in ("Toys", "Oven", "Mail", "Inn", "Stars", "Thread", "Glaze")
        if maker:
            # A raised stool and an apron below the sash obscure the workbench base.
            board(b, [x, 0.446, 0.641], [width + 0.093, 0.436, 0.794], walnut)
            board(b, [x, 0.464, 1.045], [width + 0.144, 0.508, 0.055], pine)
            for j in (-1, 0, 1):
                u = x + j * 0.394
                board(b, [u, 0.676, 0.66], [0.337, 0.048, 0.576], cedar)
                board(b, [u, 0.697, 0.65], [0.27, 0.031, 0.437], walnut)
                b.orb([u, 0.721, 0.848], 0.026, brass, GILT)
            board(b, [x, 0.581, 1.133], [width + 0.091, 0.138, 0.152], mahogany)
            board(b, [x, 0.583, 1.229], [width + 0.154, 0.174, 0.071], pine)
            for side in (-1, 1):
                board(b, [x + side * (width * 0.5 - 0.037), 0.362, 1.143], [0.083, 0.511, 0.231], pine)
            reserve(rec, x, 0.453, width + 0.17, 0.763)
        if style == "Toys":
            with move(b, [x, -0.139, 1.507], 0.0, [1.22, 0.96, 1.198]):
                train(b)
            box_set(b, x - 0.447, 0.044, z, 0.934)
        if style == "Mail":
            for j in range(5):
                envelope_letter(b, x - 0.278, -0.02, z + 0.017 * j, rnd(-0.19, 0.28), 0.772)
            board(b, [x, -0.002, 1.286], [0.925, 0.261, 0.049], walnut)
            for u in (-0.371, 0.17):
                envelope_letter(b, x + u, -0.011, 1.316, -0.42, 0.606)
            box_set(b, x + 0.315, 0.034, z, 0.82)
        if style == "Oven":
            board(b, [x, 0.013, 1.268], [1.01, 0.248, 0.061], walnut)
            for j in range(4):
                bread(b, x - 0.351 + j * 0.237, -0.025, 1.303, 0.71, j % 2)
            for j in range(3):
                roll(b, x - 0.3 + j * 0.284, 0.002, z, 1.3, j % 2)
        if style == "Inn":
            board(b, [x, 0.0, 1.279], [0.804, 0.221, 0.042], walnut)
            for k in range(2):
                mug(b, x + k * 0.24 - 0.172, 0.0, 1.304, 0.782)
            bottle(b, x + 0.251, 0.092, z, 1.19, "846a33", 0)
            for j in range(2):
                candle(b, x - 0.277 + 0.134 * j, -0.085, z, 1.021, 0.18 + 0.114 * j)
        if style in ("Gifts", "Tree"):
            sapling(b, x - 0.113, 0.114, z, 0.996)
            box_set(b, x + 0.33, 0.09, z, 1.12)
        if style == "Library":
            bookcase(b, x - 0.389, 0.074, z, 0.694, 11)
            box_set(b, x + 0.397, 0.0, z, 0.807)
        if kind == "Tavern":
            import cabaret

            cabaret.display(b, x, z, style)
        if kind in ("Harbour", "Weavers", "Potters"):
            from trades import display

            display(b, kind, style, x, z)
        if style not in ("Inn", "Oven"):
            candle(b, x + 0.491 if style not in ("Library", "Mail") else x - 0.458, -0.096, z, 0.909, 0.279)
    reserve(rec, 0, 0.319, 1.97, 0.768)
    reserve(rec, -0.573, 0.728, 0.436, 0.913)


def envelope_letter(b, x, y, z, angle=0, sz=1.0):
    with move(b, [x, y, z], angle, sz):
        board(b, [0, 0, 0.008], [0.282, 0.166, 0.014], lift("f5dfbd", 0.93, 1.04), PAPER, 0.002)
        for t in (-1, 1):
            b.beam([0.139 * t, 0.083, 0.016], [0, -0.013, 0.016], 0.004, 0.003, "b8885d", PAPER)
        b.tri([-0.135, 0.082, 0.017], [0, -0.017, 0.017], [0.135, 0.082, 0.017], "f4d8ac", PAPER)
        b.lathe(
            [0, -0.013, 0.017],
            [(0, 0.025), (0.0032, 0.026), (0.0048, 0.023), (0.0024, 0.019), (0.0026, 0.0001)],
            ruby,
            PAINT,
            18,
        )
        with move(b, [0, -0.013, 0.021], rx(pi / 2)):
            spire(b, [0, 0, 0], 0.0145, "c19953", 6, 0.433, 0.105, GILT)
        for side in (-1, 1):
            b.beam(
                [0.139 * side, -0.081, 0.015], [0.04 * side, 0.003, 0.015], 0.002, 0.002, "b48964", PAPER
            )


def bread(b, x, y, z, size=1.0, shape=0):
    with move(b, [x, y, z], rnd(-0.281, 0.281), size):
        a, bx = [(0.164, 0.089), (0.127, 0.113), (0.286, 0.067)][shape]
        H = 0.081 if shape != 2 else 0.057
        import kitchen

        kitchen.loaf(b, a, bx, H, lift("bc6827", 0.913, 1.08), round(abs(x * 517 + y * 317 + z * 131)))


def roll(b, x, y, z, size=1.0, shape=0):
    # A spiral of laminated dough, with a browned fold and an uneven ribbon of icing.
    with move(b, [x, y, z], rnd(-0.22, 0.22), size):
        base = lift("b9531c", 0.873, 1.171)
        with craft(round(abs(6291 * x + 93 * y))):
            a = np.linspace(0, tau, 38, endpoint=False)[None, :]
            profile = np.array(
                [
                    [0.001, 0.002],
                    [0.004, 0.072],
                    [0.017, 0.087],
                    [0.037, 0.091],
                    [0.057, 0.087],
                    [0.068, 0.079],
                    [0.071, 0.063],
                    [0.069, 0.001],
                ]
            )
            zz, w = profile.T
            w = w[:, None] * (
                1.0 + 0.022 * np.cos(5 * a + 0.71 * zz[:, None]) + 0.021 * np.sin(3 * a + 38 * zz[:, None])
            )
            p = np.stack([w * np.cos(a), w * np.sin(a), zz[:, None] + 0.0012 * np.sin(6 * a + 57 * w)], -1)
            b.grid(p, base, CRUST, True)
            u = np.linspace(0.09, 1, 112)
            angle = u * tau * 2.813
            rad = 0.081 * u**0.988 + 0.0015 * np.sin(angle * 3.23)
            h = 0.085 - 0.024 * u**1.932 + 0.0012 * np.sin(angle * 2.13)
            center = np.stack([rad * np.cos(angle), rad * np.sin(angle), h], -1)
            width = 0.013 + 0.0027 * np.sin(angle * 2.117) + 0.0035 * u
            b.tube(center, width, "cd8235", CRUST, 12, cap=False)
            streak = center.copy()
            streak[:, :2] *= 1.0 + 0.012 / rad[:, None]
            streak[:, 2] += 0.0027
            b.tube(streak, 0.0041, "662914", CRUST, 7, cap=False)
            if shape:
                import kitchen

                kitchen.glaze(b, center, angle, width)
            for i in range(35):
                m = r.randint(0, len(u) - 1)
                o = center[m] + [rnd(-0.007, 0.007), rnd(-0.011, 0.012), width[m]]
                b.orb(o, [0.0017, 0.0021, 0.0013], lift("f3c584", 0.742, 1.214), PAPER, 5, 3)


def mug(b, x, y, z, size):
    with move(b, [x, y, z], rnd(-0.511, 0.117), size):
        import kitchen

        colour = "93232b" if size > 0.9 else pick([fir, ruby, "d6a253"])
        kitchen.cup(b, colour, round(abs(x * 539 + y * 287 + z * 791)))


def basket(b, x, y, z, r=0.236, h=0.173):
    b.lathe(
        [x, y, z],
        [
            (0.0, 0),
            (0.0, 0.76 * r),
            (0.038, 0.852 * r),
            (h, r),
            (h, 0.941 * r),
            (0.041, 0.767 * r),
            (0.015, 0.0),
        ],
        cedar,
        BOARD,
        28,
    )
    for k in range(8):
        t = np.linspace(0, tau, 59)
        s = k / 7
        a = r * (0.793 + 0.211 * s) + 0.007 * np.sin(14 * t + pi * k)
        b.tube(
            np.stack(
                [x + a * np.cos(t), y + a * np.sin(t), z + 0.021 + s * (h - 0.014) + 0.004 * np.cos(8 * t)],
                -1,
            ),
            0.009 if k != 7 else 0.013,
            lift("d39d58", 0.787, 1.06),
            BOARD,
            5,
            cap=False,
        )
    for a in np.arange(14) * tau / 14:
        v = A([cos(a), sin(a), 0])
        rod(b, A([x, y, z]) + v * r * 0.82, A([x, y, z + h]) + v * r, 0.01, "ad7344", BOARD, 5)


def pot(b, x, y, z, sz=1.0, hanging=False):
    with move(b, [x, y, z], 0, sz):
        b.lathe(
            [0, 0, 0],
            [
                (0, 0.002),
                (0.0, 0.154),
                (0.032, 0.19),
                (0.17, 0.198),
                (0.183, 0.205),
                (0.199, 0.206),
                (0.21, 0.204),
                (0.209, 0.183),
                (0.031, 0.158),
                (0.021, 0.001),
            ],
            "b7642b",
            GILT,
            26,
        )
        b.lathe([0, 0, 0], [(0.178, 0.201), (0.193, 0.209), (0.206, 0.205)], "edac5f", GILT, 26)
        for side in (-1, 1):
            t = np.linspace(-1.69, 1.69, 17)
            b.tube(
                np.stack([side * (0.183 + 0.061 * np.cos(t)), 0.058 * np.sin(t), 0.127 + 0.0 * t], -1),
                0.013,
                steel,
                CORD,
                8,
            )


def furnace(b, rec, x, y, bake=True):
    # Tapered clay voussoirs follow the intrados of the open hearth.
    floor = FLOOR + (0.677 if bake else 0.177)
    base = floor + 0.246
    rad = 0.617 if bake else 0.726
    w = rad + 0.403
    col = "a65432" if bake else "796259"
    b.box([x, y + 0.503, 1.568], [2 * w + 0.018, 0.25, 2.788], tint(col, 0.62), STONE)
    b.box([x, y + 0.273, floor - 0.137], [2 * w, 0.542, 0.281], "643523", STONE)
    b.box([x, y + 0.276, base + rad + 0.294], [2 * w, 0.51, 0.522], col, STONE)
    for s in (-1, 1):
        for i in range(3):
            board(
                b,
                [x + s * (rad + 0.134), y + 0.203, floor + i * 0.112 + 0.042],
                [0.267, 0.538, 0.108],
                lift(col, 0.832, 1.184),
                STONE,
            )
    for j in range(17):
        a1 = pi * j / 17 + 0.007
        a2 = pi * (j + 1) / 17 - 0.007
        u = np.array([[cos(a1), 0, sin(a1)], [cos(a2), 0, sin(a2)]])
        key = j == 8
        out = rad + (0.324 if key else 0.255)
        inside = rad - (0.052 if key else 0.0)
        f = A([x, y - (0.152 if key else 0.117), base])
        face = np.stack([f + u[0] * inside, f + u[0] * out, f + u[1] * out, f + u[1] * inside])
        b.quad(*face, lift("d89651" if key else col, 0.832, 1.226), STONE)
        for k in range(4):
            p1, p2 = face[k], face[(k + 1) % 4]
            b.quad(p2, p1, p1 + [0, 0.619, 0], p2 + [0, 0.619, 0], tint(col, 0.81), STONE)
    for s in (-1, 1):
        for j in range(5):
            z = base + 0.081 + j * 0.179
            rr = max(0.15, (rad + 0.249) ** 2 - (z - base) ** 2) ** 0.5
            width = max(0.04, w - rr)
            board(
                b,
                [x + s * (w - width * 0.5), y + 0.083, z],
                [width, 0.211, 0.169],
                lift(col, 0.814, 1.221),
                STONE,
            )
    board(b, [x, y + 0.14, floor - 0.018], [w * 2 + 0.181, 0.826, 0.091], "6f5542", STONE, 0.019)
    board(b, [x, y + 0.102, floor - 0.094], [w * 2 + 0.21, 0.76, 0.069], cedar)
    with craft(193):
        # A cast-iron grate under crossing split logs, charcoal and embedded amber coals.
        for u in (-0.484, -0.217, 0.217, 0.484):
            rod(
                b,
                [x + u, y + 0.033, floor + 0.061],
                [x + u, y + 0.009, floor + 0.273],
                0.016,
                steel,
                CORD,
                8,
            )
            b.orb([x + u, y + 0.009, floor + 0.284], 0.029, brass, GILT)
        import firewood

        firewood.build(b, [x, y + 0.174, floor + 0.029], 701 if bake else 127, True)
        rod(
            b,
            [x - 0.497, y + 0.021, floor + 0.163],
            [x + 0.497, y + 0.021, floor + 0.163],
            0.014,
            steel,
            CORD,
            10,
        )
    top = base + rad + 0.424
    board(b, [x, y + 0.074, top], [2 * w + 0.256, 0.678, 0.127], walnut)
    board(b, [x, y - 0.198, top - 0.073], [2 * w + 0.144, 0.127, 0.066], pine)
    for s in (-1, 1):
        for j in range(2):
            candle(b, x + s * (w - 0.094 - 0.152 * j), y - 0.09, top + 0.066, 0.968 - j * 0.153, 0.167)
    light(rec, [x, y - 0.111, floor + 0.371], 3.517, 5.117, "ff7b32", 0.353, 1.0)
    light(rec, [x, y - 0.39, top + 0.142], 0.604, 2.637, "ff9c43", 0.247, 0.74)
    rec["fire"] = [x, y - 0.138, floor + 0.257]
    reserve(rec, x, y + 0.114, 2 * w + 0.197, 1.123)
    if bake:
        for j in range(3):
            for i in range(9):
                board(
                    b,
                    [x + (i - 4) * 0.231, y + 0.017, FLOOR + 0.096 + j * 0.182],
                    [0.225, 0.17, 0.176],
                    lift(col, 0.736, 1.15),
                    STONE,
                )
    else:
        for side in (-1, 1):
            firewood.stocking(b, [x + side * 0.866, y - 0.324, top - 0.039], side)


def pantry(b, x, y, w, z, stock, rows=3):
    wardrobe(b, x, y - 0.186, w, FLOOR, 0.686, fir if stock == "jam" else mahogany, count=4)
    for s in (-1, 1):
        board(b, [x + s * (w * 0.5 - 0.028), y - 0.202, 1.668], [0.081, 0.429, 1.622], cedar)
    for row in range(rows):
        zp = z + 0.39 * row
        shelf(b, x, y - 0.211, zp, w)
        if stock == "books":
            bookcase(b, x - 0.47 * w, y - 0.268, zp + 0.029, w * 0.93, round(w / 0.079))
            if row:
                bookcase(b, x - 0.47 * w, y - 0.268, zp + 0.191, w * 0.93, round(w / 0.087))
        elif stock == "gifts":
            for j in range(5):
                box_set(b, x + (j - 2) * w * 0.183, y - 0.239, zp + 0.029, 1.251)
        elif stock == "bread":
            for j in range(4):
                bread(b, x + (j - 1.5) * w * 0.236, y - 0.24, zp + 0.029, 0.99, 0 if j % 2 else 1)
        elif stock == "pots":
            for j in (-1, 0, 1):
                pot(b, x + j * w * 0.308, y - 0.208, zp + 0.03, 0.806 + j * 0.047 + row * 0.069)
        else:
            for j in range(7):
                bottle(
                    b,
                    x + (j - 3) * w * 0.129,
                    y - 0.187,
                    zp + 0.032,
                    rnd(0.846, 1.39),
                    pick(["8b321b", "ae6735", "667744", "b06b2d", cream, "914526"]),
                    j % 3,
                )
    board(b, [x, y - 0.217, z + rows * 0.39 - 0.026], [w + 0.125, 0.499, 0.094], walnut)
    board(b, [x, y - 0.213, z + rows * 0.39 + 0.025], [w + 0.211, 0.543, 0.022], pine)


def pretzel(b, x, y, z, sz=1.0):
    path = [
        [-0.125, 0, -0.021],
        [0.017, -0.008, 0.021],
        [0.126, 0, 0.129],
        [0.163, 0, 0.11],
        [0.192, 0.0, 0.063],
        [0.184, 0.0, -0.016],
        [0.076, 0.016, -0.116],
        [0, 0.0, -0.128],
        [-0.084, 0, -0.118],
        [-0.178, 0, -0.027],
        [-0.196, 0, 0.052],
        [-0.177, 0, 0.119],
        [-0.124, 0, 0.14],
        [-0.059, -0.039, 0.091],
        [0.053, -0.031, -0.018],
        [0.121, -0.013, -0.049],
    ]
    b.tube([x, y, z] + sz * fcurve(path, np.linspace(0, 1, 69)), 0.031 * sz, "b36228", PLASTER, 10)
    for i in range(10):
        p = fcurve(path, np.array([i / 10.0 + 0.049]))[0]
        b.orb(A([x, y, z]) + p * sz + front * 0.029 * sz, 0.006 * sz, cream, PAPER, 5, 4)


def patisserie(b, rec):
    W, D, H = rec["bounds"]
    furnace(b, rec, 0.694, D - 0.633)
    for x, kind in [(-2.482, "pots"), (2.626, "bread")]:
        pantry(b, x, D - 0.084, 1.519, 1.222, kind)
        reserve(rec, x, D - 0.354, 1.674, 0.765)
        light(rec, [x, D - 0.927, 2.411], 1.613, 3.319, "ffbd71", 0.193)
    clock(b, -0.872, D - 0.187, 2.18, 0.332)
    # A long pastry counter with framed panels, a brass guard rail and bread boards.
    x, y = -1.945, 3.264
    wardrobe(b, x, y, 2.818, FLOOR, 0.834, "7c3623", count=5)
    board(b, [x, y, 1.164], [2.99, 0.811, 0.119], walnut, BOARD, 0.02)
    board(b, [x, y, 1.226], [3.063, 0.828, 0.061], "d5b888", STONE, 0.018)
    reserve(rec, x, y, 3.044, 0.853)
    for s in (-1, 1):
        rod(b, [x + s * 1.377, y - 0.413, 1.239], [x + s * 1.377, y - 0.413, 1.491], 0.024)
        b.orb([x + s * 1.377, y - 0.413, 1.507], 0.039, brass, GILT)
    rod(b, (x - 1.387, y - 0.413, 1.464), (x + 1.387, y - 0.413, 1.464), 0.014)
    for i in range(2):
        xx = x + 0.865 * i - 0.329
        board(b, [xx, y - 0.097, 1.28], [0.793, 0.517, 0.049], pine)
        for k in range(6):
            if i == 0:
                roll(b, xx + (k % 3 - 1) * 0.233, y - 0.094 + (k // 3 - 0.5) * 0.229, 1.31, 1.0, k % 2)
            else:
                bread(b, xx + (k % 3 - 1) * 0.231, y - 0.087 + (k // 3 - 0.5) * 0.229, 1.31, 0.731, 1)
    for i in (-1, 1):
        px = x + i * 1.129
        basket(b, px, y, 1.259)
        for j in range(4):
            with move(b, [px - 0.075 + j * 0.054, y - 0.09 + 0.046 * j, 1.421], ry(-1.2 - 0.19 * j)):
                bread(b, 0.16, 0, 0, 1.16, 2)
    for i in range(5):
        xp = x + (i - 2) * 0.476
        top = H - 0.32 - 0.074 * cos(i * 2.7)
        rod(b, [xp, y - 0.107, H - 0.007], [xp, y - 0.107, top - 0.084], 0.004, brass, GILT)
        pretzel(b, xp, y - 0.107, top - 0.181, 0.846 + 0.086 * sin(i))
    light(rec, [x, y - 0.206, 2.398], 2.676, 3.771, "ffca87", 0.234)
    # Copper pans and baking paddles have a distinct silhouette behind the flour station.
    with move(b, [W - 0.123, 2.58, 0], -pi / 2):
        pantry(b, 0, 0, 2.39, 1.19, "jam", 2)
        rod(b, [-1.462, -0.29, 2.599], [1.381, -0.29, 2.599], 0.023, brass, GILT)
        for j in range(5):
            u = (j - 2) * 0.531
            rod(b, [u, -0.28, 2.611], [u, -0.278, 2.216], 0.024, steel, CORD)
            with move(b, [u, -0.38, 2.25], rx(-pi * 0.5)):
                pot(b, 0, 0, 0, 0.879)
        for s in (-1, 1):
            rod(b, [1.503 + 0.093 * s, -0.13, FLOOR], [1.66 + 0.22 * s, -0.242, 1.827], 0.026, pine, BOARD)
            board(
                b,
                [1.722 + 0.21 * s, -0.247, 2.11],
                [0.316, 0.052, 0.511],
                pine,
                BOARD,
                0.031,
                ry(0.109 * s),
            )
    reserve(rec, W - 0.216, 2.828, 0.718, 3.937)
    with move(b, [-2.438, 0.381, 0], pi):
        board(b, [0, 0.037, 1.47], [1.474, 0.102, 1.861], walnut)
        picture(b, 0, -0.041, 1.825, 1.286, 0.958, 1)
        wardrobe(b, 0, -0.28, 1.964, FLOOR, 0.718, fir, count=4)
        board(b, [0, -0.276, 0.982], [2.042, 0.583, 0.069], cedar)
        basket(b, 0.393, -0.238, 1.015)
        for i in range(3):
            bread(b, 0.288 + i * 0.081, -0.224, 1.121 + i * 0.023, 0.746, 1)
        pot(b, -0.381, -0.329, 1.032, 0.841)
        mug(b, -0.718, -0.366, 1.024, 0.826)
    reserve(rec, -2.438, 0.539, 2.039, 0.828)
    for i in range(3):
        bottle(b, 2.42 + 0.261 * i, D - 0.411, 0.961, 0.94, cream if i % 2 else saffron, i % 3)
    for x0 in [1.357, 2.294]:
        stool(b, x0, 4.582)
        reserve(rec, x0, 4.582, 0.446, 0.446)
    # A round tea table next to the bread shelves.
    table(b, rec, 1.881, 4.855, 0.584)
    pastryplace(b, 1.807, 4.823, 0.997)
    rec["detail"] = [-1.94, 3.23, 1.33]


def table(b, rec, x, y, r):
    b.lathe(
        [x, y, FLOOR],
        [
            (0, 0.307),
            (0.037, 0.318),
            (0.076, 0.205),
            (0.08, 0.14),
            (0.151, 0.073),
            (0.18, 0.087),
            (0.26, 0.061),
            (0.431, 0.061),
            (0.472, 0.089),
            (0.54, 0.075),
            (0.637, 0.153),
            (0.664, r * 0.738),
            (0.71, r),
            (0.728, r + 0.017),
            (0.753, r),
            (0.754, r - 0.003),
            (0.749, r - 0.006),
            (0.749, 0.0),
        ],
        cedar,
        BOARD,
        72,
    )
    with craft(731):
        import kitchen

        kitchen.top(b, x, y, FLOOR + 0.754, r - 0.003)
    b.lathe([x, y, FLOOR], [(0.699, r - 0.012), (0.709, r + 0.006), (0.718, r + 0.011)], brass, GILT, 32)
    reserve(rec, x, y, r * 1.872, r * 1.872)


def pastryplace(b, x, y, z):
    for i in range(2):
        xx = x + (i - 0.5) * 0.345
        import kitchen

        kitchen.plate(b, [xx, y, z], i)
        if i:
            roll(b, xx, y, z + 0.011, 1.02, 1)
        else:
            mug(b, xx, y, z + 0.023, 0.916)
    candle(b, x + 0.002, y + 0.23, z, 0.845, 0.117)
    with craft(159):
        for j in range(17):
            t = rnd(0.0, tau)
            o = [x + 0.173 + cos(t) * rnd(0.091, 0.133), y + sin(t) * rnd(0.091, 0.13), z + 0.020]
            b.orb(o, [0.0047, 0.0031, 0.0032], lift("bc672b", 0.65, 1.39), CRUST, 5, 3)
        for s in (-1, 1):
            u = x + s * 0.173
            b.lathe([u, y, z], [(0.031, 0.163), (0.034, 0.169), (0.032, 0.171)], "bc874c", GILT, 38)
        with move(b, [x + 0.295, y - 0.18, z + 0.002], -0.496):
            board(b, [0.0, 0.0, 0.0], [0.159, 0.214, 0.009], fir, WOOL, 0.003)
            for s in (-1, 1):
                board(b, [0.061 * s, 0.0, 0.006], [0.004, 0.212, 0.002], eggshell, CLOTH)
            kitchen.spoon(b)


def sorting(b, x, y, w, z, rows, cols):
    step = w / cols
    h = 0.231 * rows
    board(b, [x, y + 0.109, z + h / 2], [w + 0.03, 0.09, h + 0.059], ebony)
    for j in range(cols + 1):
        board(b, [x - w * 0.5 + step * j, y - 0.071, z + 0.5 * h], [0.031, 0.319, h + 0.034], cedar)
    for i in range(rows + 1):
        zz = z + 0.231 * i
        board(b, [x, y - 0.071, zz], [w + 0.044, 0.331, 0.033], pine)
        if i == rows:
            continue
        for j in range(cols):
            xx = x + (j - 0.5 * cols + 0.5) * step
            board(b, [xx, y - 0.242, zz], [0.148, 0.019, 0.042], brass, GILT, 0.004)
            board(b, [xx, y - 0.254, zz], [0.104, 0.006, 0.028], eggshell, PAPER, 0.002)
            for k in range(r.randint(0, 7)):
                b.box(
                    [xx + rnd(-0.039, 0.042), y - 0.096 + rnd(-0.036, 0.047), zz + 0.029 + 0.019 * k],
                    [step * 0.678, 0.223, 0.0185],
                    lift(pick(["ffedcd", "e4c69d", "ccc3a7", "ba9070"]), 0.869, 1.08),
                    PAPER,
                    rz(rnd(-0.129, 0.165)),
                )


def postroom(b, rec):
    W, D, H = rec["bounds"]
    for side in (-1, 1):
        x = side * 2.293
        wardrobe(b, x, D - 0.39, 2.426, FLOOR, 0.706, fir, count=6)
        sorting(b, x, D - 0.313, 2.361, 1.009, 6, 6)
        board(b, [x, D - 0.343, 2.472], [2.579, 0.644, 0.134], walnut)
        board(b, [x, D - 0.354, 2.535], [2.381, 0.574, 0.042], brass, GILT)
        cable(b, [x - 1.228, D - 0.665, 2.471], [x + 1.238, D - 0.665, 2.471], 0.144, 0.697)
        light(rec, [x, D - 1.019, 2.58], 1.382, 4.145, "ffc97d", 0.148)
    reserve(rec, 0, D - 0.402, W * 2, 0.924)
    clock(b, 0, D - 0.21, 2.089, 0.521)
    # Airmail parcels ready for collection below the sorting clock.
    for j in range(3):
        box_set(b, -0.581 + j * 0.537, D - 0.48, FLOOR, 2.604)
    x, y = -0.688, 3.994
    wardrobe(b, x, y, 4.128, FLOOR, 0.761, "275653", count=7)
    board(b, [x, y, 1.075], [4.283, 0.928, 0.121], walnut, BOARD, 0.02)
    board(b, [x, y - 0.451, 1.063], [4.317, 0.047, 0.029], brass, GILT)
    reserve(rec, x, y, 4.301, 0.977)
    for u in (-2.4, -1.272, 0.156, 1.044):
        for j in range(r.randint(2, 7)):
            envelope_letter(
                b, u + rnd(-0.03, 0.026), y - 0.158, 1.135 + j * 0.0125, rnd(-0.25, 0.25), 0.863
            )
    for j in range(3):
        box_set(b, x - 1.524 + j * 0.419, y + 0.167, 1.134, 1.877)
    with craft(3315):
        for j in range(2):
            envelope_letter(b, 0.692 + j * 0.091, y - 0.071, 1.135 + j * 0.017, 0.226 - 0.518 * j, 1.023)
        # A letter opener, set down beside a corked bottle of red sealing wax.
        with move(b, [-0.842, y - 0.289, 1.145], -0.291):
            b.tri([-0.073, -0.015, 0.0], [-0.073, 0.015, 0.0], [0.092, 0.0, 0.0], "c9c9b9", GILT)
            b.orb([-0.117, 0, 0], [0.058, 0.026, 0.014], walnut, BOARD, 12, 6)
            rod(b, [-0.078, -0.027, 0], [-0.078, 0.027, 0], 0.006, brass, GILT, 6)
        b.lathe(
            [0.773, y + 0.168, 1.145],
            [(0.0, 0.049), (0.061, 0.049), (0.078, 0.023), (0.092, 0.022), (0.096, 0.028), (0.094, 0.002)],
            "902b22",
            PORCELAIN,
            12,
        )
        b.lathe([0.773, y + 0.168, 1.236], [(0.0, 0.016), (0.021, 0.017), (0.021, 0.001)], pine, BOARD, 10)
    # Balance scale, stamped brass bell and a quill fanned in an ink bottle.
    u = -1.071
    board(b, [u, y + 0.139, 1.169], [0.517, 0.271, 0.068], fir, PAINT)
    b.lathe(
        [u, y + 0.139, 1.203],
        [(0, 0.084), (0.028, 0.062), (0.043, 0.029), (0.372, 0.021), (0.39, 0.047), (0.422, 0.014)],
        brass,
        GILT,
        18,
    )
    b.orb([u, y + 0.139, 1.642], 0.053, brass, GILT)
    rod(b, [u - 0.359, y + 0.139, 1.582], [u + 0.359, y + 0.139, 1.638], 0.017, brass, GILT)
    for s in (-1, 1):
        xx = u + s * 0.315
        zz = 1.332 + s * 0.022
        for j in range(3):
            a = tau * j / 3
            rod(
                b,
                [xx, y + 0.139, zz + 0.281],
                [xx + 0.156 * cos(a), y + 0.139 + 0.156 * sin(a), zz + 0.01],
                0.0037,
                brass,
                GILT,
                5,
            )
        b.lathe(
            [xx, y + 0.139, zz],
            [
                (-0.021, 0.001),
                (-0.019, 0.063),
                (0.006, 0.137),
                (0.021, 0.162),
                (0.026, 0.151),
                (-0.01, 0.067),
            ],
            brass,
            GILT,
            22,
        )
    b.lathe(
        [-0.349, y - 0.27, 1.137],
        [
            (0, 0.111),
            (0.019, 0.12),
            (0.037, 0.099),
            (0.102, 0.079),
            (0.139, 0.031),
            (0.147, 0.017),
            (0.182, 0.017),
        ],
        brass,
        GILT,
        21,
    )
    b.orb([-0.349, y - 0.27, 1.322], [0.034, 0.034, 0.012], ebony, CORD)
    bottle(b, 0.48, y + 0.136, 1.133, 0.717, azure, 0)
    for i in range(3):
        o = A([0.48, y + 0.136, 1.247])
        d = A([0.13 + i * 0.057, 0.007, 0.421 - 0.029 * i])
        rod(b, o, o + d, 0.004, eggshell, PAPER, 5)
        b.orb(
            o + d * 0.777,
            [0.034, 0.007, 0.122],
            ["f8e6bf", "c68b4c", "766954"][i],
            PAPER,
            11,
            8,
            ry(0.36 + i * 0.1),
        )
    shade(b, 0.752, y, 2.372, fir, 1.043, H)
    light(rec, [0.673, y - 0.349, 2.053], 1.724, 3.291, "ffbc69", 0.129)
    with move(b, [W - 0.156, 3.498, 0.0], -pi / 2):
        wardrobe(b, 0, -0.224, 3.024, FLOOR, 0.847, mahogany, count=5)
        sorting(b, 0, -0.204, 2.944, 1.127, 5, 7)
        for k in range(3):
            box_set(b, -0.94 + k * 0.821, -0.263, 2.301, 1.796)
    reserve(rec, W - 0.307, 3.498, 0.786, 3.17)
    with move(b, [-W + 0.14, 2.476, 0.0], pi / 2):
        picture(b, 0, 0, 1.902, 2.321, 1.389, 2)
        wardrobe(b, 0, -0.316, 1.961, FLOOR, 0.626, fir, count=3)
        for j in range(4):
            box_set(b, -0.718 + j * 0.454, -0.326, 0.907, 1.979)
    reserve(rec, -W + 0.33, 2.471, 0.84, 2.01)
    sapling(b, 2.95, 5.002, FLOOR, 2.159)
    reserve(rec, 2.95, 5.002, 0.96, 0.96)
    rec["detail"] = [-0.364, 3.70, 1.265]


def bolster(b, origin, d, colour, angle=0, k=CHENILLE, exponent=0.433, piping=True, tuft=False):
    # Rounded continuous cloth with compressed fabric around the buttons.
    N = 96 if tuft else 52
    M = 64 if tuft else 27
    u = np.linspace(0, tau, N, endpoint=False)[None, :]
    v = np.linspace(-pi / 2 + 0.0001, pi / 2 - 0.0001, M)[:, None]

    def power(x):
        return np.sign(x) * abs(x) ** exponent

    q = np.stack(
        (power(np.cos(v) * np.cos(u)), power(np.cos(v) * np.sin(u)), power(np.sin(v)) + u * 0), -1
    ) * (0.5 * A(d))
    with move(b, origin, angle):
        if tuft:
            x, y, z = q.transpose(2, 0, 1)
            for i in range(4):
                for j in range(3):
                    a, bz = (i - 1.5) * 0.167, (j - 1) * 0.177
                    press = np.exp(-((x - a) ** 2 + (z - bz) ** 2) * 314)
                    radius = np.hypot(x - a, z - bz)
                    wrinkle = np.cos(6 * np.arctan2(z - bz, x - a) + 0.61 * i)
                    ridge = np.clip(wrinkle, 0, 1) ** 4
                    q[..., 1] += (press * 0.042 + 0.005 * ridge * np.exp(-radius * 9.41)) * (y < 0)
                    b.orb(
                        [a, -0.5 * d[1] + 0.029, bz],
                        [0.022, 0.013, 0.022],
                        tint(colour, 1.416),
                        CHENILLE,
                        10,
                        6,
                    )
        import fabrics

        # The cloth relaxes between the tufts and gathers at the perimeter.
        x0, y0, z0 = q.transpose(2, 0, 1)
        face = 1 - np.minimum(1, abs(y0 * 2 / d[1]))
        seat = d[2] < 0.36
        seam = np.power(np.abs(np.sin(v)), 5) + 0.001
        shrink = (0.012 + 0.006 * np.sin(u * 16 + 3.1 * v) + 0.009 * np.cos(u * 11 - 0.707 * v)) * seam
        q[..., 1] *= 1 - shrink
        q[..., 0] *= 1 - shrink * 0.774
        if k == PILLOW:
            q[..., 1] *= 1 - 0.017 * np.cos(69 * x0 + 0.546 * np.sin(27 * z0)) * seam
        uv = (
            np.stack([x0 + 0.337 * y0, z0 + 0.541 * y0], 2)
            if not seat
            else np.stack([x0 + 0.529 * z0, y0 + 0.541 * z0], 2)
        )
        b.grid(q, colour, k, True, uv=uv)
        if piping:
            fabrics.soutache(b, q, colour, k, seat and d[0] > 0.49)


def seat(b, rec, x, y, a, colour):
    with move(b, [x, y, FLOOR], a):
        for u in (-0.322, 0.322):
            for v in (-0.271, 0.279):
                b.lathe(
                    [u, v, 0],
                    [(0.0, 0.047), (0.068, 0.056), (0.086, 0.042), (0.21, 0.058)],
                    walnut,
                    BOARD,
                    10,
                )
        board(b, [0, 0, 0.25], [0.861, 0.802, 0.204], walnut, BOARD, 0.039)
        bolster(b, [0, -0.048, 0.394], [0.839, 0.799, 0.243], tint(colour, 1.34))
        bolster(b, [0, 0.342, 0.748], [0.921, 0.29, 1.064], tint(colour, 1.234), rx(-0.122), tuft=True)
        for s in (-1, 1):
            bolster(b, [s * 0.418, -0.009, 0.533], [0.188, 0.866, 0.553], tint(colour, 1.31))
            board(b, [s * 0.415, -0.027, 0.766], [0.19, 0.892, 0.094], cedar, BOARD, 0.029)
            bolster(b, [s * 0.415, -0.027, 0.836], [0.223, 0.924, 0.157], tint(colour, 1.56))
            bolster(b, [s * 0.417, 0.282, 0.976], [0.188, 0.332, 0.542], tint(colour, 1.28))
            for j in range(7):
                b.orb([s * 0.419, -0.448, 0.346 + 0.061 * j], 0.012, brass, GILT, 7, 5)
        with move(b, [-0.086, 0.124, 0.824] if x > 0 else [-0.069, 0.058, 0.739], ry(-0.217) @ rx(-0.271)):
            bolster(b, [0, 0, 0], [0.524, 0.275, 0.461], "bd412e", 0, PILLOW, 0.599)
            from fabrics import embroidery

            embroidery(b)
        if x < 0:
            from fabrics import blanket

            blanket(b, -1)
    reserve(rec, x, y, 1.134, 1.149)


def lounge(b, rec):
    W, D, H = rec["bounds"]
    furnace(b, rec, 0, D - 0.643, False)
    light(rec, [0.128, 2.574, 2.078], 0.846, 3.126, "ffce91", 0.303)
    picture(b, 0, D - 0.232, 2.391, 1.552, 0.911, 0)
    for s in (-1, 1):
        cable(b, [0, D - 0.864, 1.84], [s * 1.231, D - 0.881, 1.84], 0.111, 0.711)
        spire(b, [s * 1.16, D - 0.923, 1.817], 0.105, brass, 6, 0.426, 0.171, GILT)
    table(b, rec, 0.044, 3.197, 0.587)
    pastryplace(b, 0.071, 3.051, 0.993)
    light(rec, [0.143, 3.313, 1.396], 0.183, 1.632, "ffa85b", 0.044, 0.536)
    for s in (-1, 1):
        seat(b, rec, s * 1.307, 3.328, -s * 1.117, fir)
    import tabby

    tabby.make(rec)
    sapling(b, 2.722, D - 1.036, FLOOR, 2.767)
    for i in range(5):
        box_set(b, 2.053 + i * 0.351, D - 1.514, FLOOR, 1.499 + rnd(0.117, 0.622))
    reserve(rec, 2.801, D - 1.166, 1.973, 1.873)
    light(rec, [2.583, D - 1.679, 1.88], 1.585, 3.131, "ffb761", 0.205, 0.15)
    pantry(b, -2.636, D - 0.147, 2.313, 1.194, "books", 3)
    reserve(rec, -2.636, D - 0.371, 2.451, 0.842)
    light(rec, [-2.871, D - 0.983, 2.483], 1.222, 3.442, "ffce91", 0.177)
    with move(b, [-W + 0.172, 3.062, 0.0], pi / 2):
        pantry(b, 0.0, 0, 2.717, 1.27, "jam", 3)
        for j in range(5):
            mug(b, (j - 2) * 0.429, -0.374, 0.962, 0.876)
    reserve(rec, -W + 0.319, 3.05, 0.947, 3.023)
    with move(b, [W - 0.166, 2.88, 0.0], -pi / 2):
        picture(b, -0.47, 0, 1.891, 1.71, 0.957, 0)
        clock(b, 0.941, -0.099, 2.146, 0.398)
        wardrobe(b, 0.0, -0.249, 2.403, FLOOR, 0.611, mahogany, count=4)
        bottle(b, -0.199, -0.367, 0.886, 1.174, cream, 1)
        for j in range(2):
            candle(b, 0.27 + 0.13 * j, -0.267, 0.886, 1.121, 0.309 - j * 0.122)
    reserve(rec, W - 0.337, 2.88, 0.786, 2.543)
    # A boxed-in upper beam encloses the join with the neighbouring roof.
    for z0, wd, h, c in [
        (2.888, 0.448, 0.762, walnut),
        (2.516, 0.514, 0.074, pine),
        (2.566, 0.533, 0.013, brass),
    ]:
        board(b, [W - 0.123, D - 0.933, z0], [wd, 1.892, h], c, GILT if c == brass else BOARD)
    rec["detail"] = [0.032, 3.214, 1.206]


def biplane(b, x, y, z, sz=1.0):
    with move(b, [x, y, z], rz(-0.339) @ ry(0.136) @ rx(-0.18), sz):
        b.orb([0, 0, 0], [0.568, 0.146, 0.119], ruby, PAINT, 24, 12)
        for h in (-0.036, 0.211):
            board(b, [-0.11, 0, h], [0.275, 1.56, 0.049], saffron, PAINT, 0.022)
            for s in (-1, 1):
                board(b, [-0.11, s * 0.654, h], [0.283, 0.072, 0.054], ruby, PAINT)
        for u in (-0.193, -0.032):
            for s in (-1, 1):
                rod(b, [u, 0.539 * s, -0.013], [u, 0.539 * s, 0.197], 0.011, steel, CORD)
        board(b, [0.491, 0, 0.023], [0.193, 0.54, 0.028], saffron, PAINT)
        b.orb([0.487, 0, 0.083], [0.096, 0.027, 0.161], ruby, PAINT, 14, 9)
        b.orb([-0.594, 0, 0], [0.031, 0.057, 0.342], pine, BOARD, 14, 10, rx(0.589))
        b.orb([-0.606, 0, 0], 0.067, brass, GILT)
        for s in (-1, 1):
            rod(b, [-0.171, 0, -0.077], [-0.258, s * 0.149, -0.209], 0.023, steel, CORD)
            b.orb([-0.257, s * 0.149, -0.21], [0.086, 0.034, 0.086], ebony, CORD)


def toyroom(b, rec):
    W, D, H = rec["bounds"]
    for i, x in enumerate((-3.661, -1.797, 0.0, 1.797, 3.661)):
        if i != 2:
            pantry(b, x, D - 0.114, 1.627, 1.15, "gifts" if i % 2 == 0 else "books", 4)
        else:
            clock(b, 0, D - 0.36, 2.079, 0.793)
        light(rec, [x, D - 0.911, 2.424], 1.649, 4.117, "ffb968", 0.184)
    for i in (-1, 1):
        for j in range(4):
            box_set(b, i * (1.027 + 0.48 * j), 2.578, 1.12, 1.93)
        wardrobe(b, i * 1.83, 2.57, 2.627, FLOOR, 0.84, ruby)
        p = [i * 3.358, 1.86, 2.292]
        rod(b, p, [p[0], p[1], H], 0.004, steel, CORD, 5)
        biplane(b, *p, 0.834)
        cable(b, [i * W, 0.66, 2.813], [i * 1.021, 1.913, 2.647], 0.258, 0.869)
    sapling(b, -0.617, 3.601, FLOOR, 2.954)
    for i in range(3):
        box_set(b, -1 + i * 0.439, 3.092, FLOOR, 2.47)


def build():
    rooms = world["rooms"] = {}
    import trades, cabaret

    for idx in (0, 1, 2, 4, 5, 6, 7, 9):
        name, (x, y), theta, width, depth, h, *_ = parcels[idx]
        yaw = radians(theta)
        b = Piece("Hall / " + name, "Village interiors", shadow=False)
        place(b.name, [x, y, 0], yaw)
        rec = rooms[name] = dict(
            id=idx,
            center=[x, y],
            theta=yaw,
            bounds=[0.5 * width - 0.223, depth - 0.39, min(h - 0.279, 3.265)],
            solids=[],
            lights=[],
            windows=[],
            floor=FLOOR,
        )
        with craft(23891 + idx * 503):
            world["showrooms"][b.name] = []
            lights = []
            for j, row in enumerate(world["windows"]):
                u, v, z = rz(-yaw) @ (A(row[:3]) - [x, y, 0.0])
                if abs(v + 0.216) > 0.002 or abs(u) > width * 0.5 or not row[9]:
                    continue
                style = {
                    "Harbour": ("Stars", "Charts"),
                    "Weavers": ("Thread", "Linen"),
                    "Potters": ("Glaze", "Clay"),
                    "Tavern": ("Violin", "Cider"),
                }.get(name, (row[8], row[8]))[int(u > 0)]
                lights.append([float(u), row[4], row[5], style])
                rec["windows"].append(j)
                obj = pieces["Recess • " + row[8]]
                size = len(obj.copies)
                obj.copies[:] = [
                    inst for inst in obj.copies if np.linalg.norm(A(inst[:3]) - row[:3]) > 0.003
                ]
                assert size - 1 == len(obj.copies)
            envelope(b, rec, name, lights)
            showcases(b, rec, lights, name)
            {
                "Workshop": toyroom,
                "Bakery": patisserie,
                "Post": postroom,
                "Inn": lounge,
                "Harbour": trades.harbour,
                "Weavers": trades.textiles,
                "Potters": trades.pottery,
                "Tavern": cabaret.tavern,
            }[name](b, rec)
            cues = world["showrooms"].pop(b.name)
            for u, v, zz, intensity, reach in cues[: max(0, 14 - len(rec["lights"]))]:
                light(rec, [u, v, zz + 0.066], intensity * 0.921, 1.612, "ffac53", 0.042, 0.859)
            print("Hall", name, len(rec["lights"]), len(rec["windows"]), b.count, flush=True)
            b.consolidate()
    for key in list(world["showrooms"]):
        if not pieces[key].copies:
            del world["showrooms"][key]
    snow = pieces["Wind cornices"].consolidate()[0]
    for rec in rooms.values():
        u, v, z = ((snow - [*rec["center"], 0]) @ rz(rec["theta"])).T
        # Keep windblown banks below the floor where they cross the foundation.
        W0, D, H = rec["bounds"]
        inside = (abs(u) < W0 + 0.05) & (v > 0.12) & (v < D + 0.13)
        snow[inside, 2] = np.minimum(snow[inside, 2], FLOOR - 0.045)
    for name in (
        "Osier",
        "Red winter berries",
        "Sapling 0",
        "Sapling 1",
        "Spruce 0",
        "Spruce 1",
        "Spruce 2",
    ):
        obj = pieces[name]
        for rec in rooms.values():
            W0, D, H = rec["bounds"]
            origin = A(rec["center"])
            rot = rz(-rec["theta"])[:2, :2]

            def visible(inst):
                u, v = rot @ (A(inst[:2]) - origin)
                margin = 0.958 if name.startswith("Spruce") else 0.09
                return abs(u) > W0 + margin or v < -0.05 or v > D + margin

            obj.copies[:] = [p for p in obj.copies if visible(p)]

    # Cut the concealed ends of the eaves where two rooflines meet.
    for house, neighbour, direction in [
        ("Inn", "Potters", 1),
        ("Harbour", "Tavern", -1),
        ("Tavern", "Harbour", 1),
    ]:
        room = rooms[house]
        origin = A([*room["center"], 0])
        W, D, H = room["bounds"]
        rot = rz(room["theta"])
        inst = pieces[neighbour].copies[0]
        M = rz(inst[3])
        data = pieces[neighbour].consolidate()[0]
        local = (data @ M.T + A(inst[:3]) - origin) @ rot
        u, v, z = local.T
        mask = (
            (abs(u) < W + 0.02)
            & (v > (0.161 if house == "Tavern" else 0.49))
            & (v < D + 0.04)
            & (z < H + 0.051)
        )
        local[mask, 0] = direction * (W + 0.037)
        data[mask] = (local[mask] @ rot.T + origin - A(inst[:3])) @ M
    for key, piece in pieces.items():
        if not key.startswith(("Spruce ", "Timberline ")):
            continue
        for copy in piece.copies[:]:
            for room in rooms.values():
                width, depth, _ = room["bounds"]
                u, v = rz(-room["theta"])[:2, :2] @ (A(copy[:2]) - room["center"])
                d = hypot(max(0, abs(u) - width), max(0, -v, v - depth))
                if d <= 0.14 and key.startswith("Timberline "):
                    piece.copies.remove(copy)
                    break
                if d > 0.14:
                    allowed = max(0.59, d / 0.423)
                    copy[4] = min(copy[4], allowed)
                    copy[5] = min(copy[5], allowed)
