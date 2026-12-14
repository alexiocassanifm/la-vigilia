"""Fittings, stonework, shutters and verge profiles."""

from mill import *
from joinery import *
from grove import spire

steel = "37322e"
copper = "98522e"
umber = "503224"
wrought = "252829"


def hinge(b, x, z, side, length, depth=-0.286):
    # The leaf tapers into a hand-forged spear, with two opposing scrolls.
    ref = np.array([x, depth, z])
    q = eye[0] * side
    b.lathe(
        ref,
        [(-0.096, 0.021), (-0.088, 0.029), (-0.062, 0.026), (0.067, 0.029), (0.083, 0.026), (0.093, 0.016)],
        steel,
        7,
        10,
    )
    for k in (-1, 1):
        b.orb(ref + up * 0.089 * k, 0.021, copper, 6, 9, 5)
    station = np.array([0.0, 0.062, 0.203, 0.418, 0.693, 0.833, 0.932, 1.0])
    width = np.array([0.061, 0.061, 0.039, 0.037, 0.026, 0.046, 0.026, 0.001])
    profile = ref + station[:, None] * length * q
    b.grid(np.stack([profile - up * width[:, None], profile + up * width[:, None]]), "3a3936", 7)
    for s in (-1, 1):
        b.tube(profile + up * width[:, None] * s, 0.0079, steel, 7, 5, cap=False)
    for u in [0.14, 0.487, 0.832]:
        bolt(b, ref + q * length * u + front * 0.003, 0.017, "c19354", 6)
    for i in (-1, 1):
        pts = np.array(
            [[0.26, 0.004], [0.451, 0.037], [0.56, 0.065], [0.62, 0.067], [0.656, 0.041], [0.628, 0.024]]
        )
        line = ref + fcurve(pts, np.linspace(0, 1, 16)) @ np.stack([length * q, i * up])
        b.tube(line, 0.0094, steel, 7, 6, cap=False)
        b.orb(line[-1], 0.012, brass, 6, 7, 4)


def panel(b, x, z, w, h, dy, tone):
    # Raised and fielded oak with mitred bead.
    eased(b, [x, dy, z], [w, 0.028, h], tint(tone, 0.932), SASH, rad=0.007)
    for j in (-1, 1):
        for inset, offset, sz, col in [
            (0.0, 0.014, 0.028, tint(tone, 0.676)),
            (0.026, 0.023, 0.021, tint(tone, 1.07)),
            (0.044, 0.014, 0.013, tint(tone, 0.841)),
        ]:
            eased(
                b,
                [x + j * (w * 0.5 - inset), dy - offset, z],
                [sz, 0.027, h - 2.0 * inset],
                col,
                SASH,
                rad=0.005,
            )
            eased(
                b,
                [x, dy - offset, z + j * (0.50 * h - inset)],
                [w - 2.0 * inset - 0.02, 0.029, sz],
                col,
                SASH,
                rad=0.005,
            )


def entry(b, site, w, h, tone, trim, hero, leaf):
    reveal = lift(tone, 0.544, 0.664)
    deep = tint("453025", 0.853)
    width = w * 0.5
    for s in (-1, 1):
        # Plinth, pilasters, bead and the shadow line of the rebate.
        x = s * (width + 0.077)
        eased(b, [x, -0.206, 0.252], [0.184, 0.247, 0.369], deep, SASH)
        eased(b, [x, -0.23, 0.443], [0.195, 0.214, 0.057], trim, SASH)
        for z, ht, rad, col in [
            (0.476, 0.031, 0.16, oak),
            (h - 0.156, 0.074, 0.181, deep),
            (h - 0.093, 0.054, 0.21, trim),
            (h - 0.038, 0.066, 0.235, oak),
        ]:
            eased(b, [x, -0.216, z], [rad, 0.244, ht], col, SASH, rad=0.007)
        eased(b, [x, -0.261, (h + 0.344) * 0.5], [0.107, 0.092, h - 0.596], tint(trim, 0.874), SASH)
        for k in (-1, 1):
            b.tube(
                [[x + k * 0.041, -0.304, 0.485], [x + k * 0.041, -0.304, h - 0.171]],
                0.011,
                tint(trim, 0.593),
                SASH,
                7,
            )
        eased(
            b, [s * (width - 0.012), -0.243, 1.269], [0.03, 0.102, 2.218 if w > 1.5 else 2.084], deep, SASH
        )
        eased(b, [s * (width - 0.074), -0.195, h * 0.5], [0.105, 0.061, h - 0.129], tint(tone, 0.974), SASH)
        for k in (0.53, h - 0.22):
            bolt(b, [x, -0.309, k], 0.012, "634832", 6)
        panel(leaf, s * w * 0.207, 0.601, w * 0.363, 0.438, -0.199, tone)
        if hero:
            eased(
                leaf,
                [s * 0.407 * w, -0.213, h * 0.638],
                [0.017, 0.02, h * 0.481],
                tint(tone, 0.481),
                SASH,
                rad=0.004,
            )
    # A bronze weather strip protects the timber at the stone tread.
    eased(leaf, [0, -0.224, 0.216], [w - 0.091, 0.041, 0.086], "856037", 6, rad=0.004)
    for x in np.linspace(-width + 0.091, width - 0.091, 8):
        bolt(leaf, [x, -0.246, 0.216], 0.009, "c59b67")
    for z in (0.283, h - 0.294):
        hinge(leaf, -width + 0.043, z, 1, w * 0.443)
    for i in (-1, 1):
        x = i * (w * 0.5 + 0.108)
        eased(b, [x, -0.226, 0.112], [0.273, 0.329, 0.218], "796050", GNEISS, rad=0.027)
    eased(b, [0.0, -0.269, h + 0.044], [w + 0.419, 0.088, 0.104], tint(trim, 0.721), SASH)
    eased(b, [0.0, -0.346, h + 0.058], [w + 0.485, 0.053, 0.061], tint(trim, 1.021), SASH)
    eased(b, [0.0, -0.243, h + 0.117], [w + 0.632, 0.421, 0.084], deep, SASH)
    eased(b, [0.0, -0.257, h + 0.164], [w + 0.601, 0.489, 0.033], copper, 6, rad=0.008)
    drift(b, [0.0, -0.324, h + 0.184], w + 0.719, 0.416, 0.097, 23, 9, phase=w * 3.14)
    # Backplate, cylinder, keyway and a blackened thumb latch.
    x = 0.335 * w
    eased(leaf, [x, -0.231, 0.958], [0.121, 0.064, 0.287], wrought, 7, rad=0.014)
    for z in [0.811, 1.105]:
        leaf.lathe(
            [x, -0.256, z], [(0.0, 0.061), (0.013, 0.059), (0.014, 0.0)], wrought, 7, 18, rx(pi * 0.5)
        )
        bolt(leaf, [x, -0.27, z], 0.011, gold, 6)
    for z, s in [(0.963, 0.067), (0.861, 0.029)]:
        leaf.lathe(
            [x, -0.249, z],
            [(0.0, s), (0.017, s * 1.04), (0.028, s * 0.846), (0.029, s * 0.276)],
            brass,
            6,
            21,
            rx(pi * 0.5),
        )
    leaf.orb([x, -0.279, 0.863], [0.006, 0.002, 0.011], "1e1514", 0, 8, 6)
    leaf.box([x, -0.279, 0.851], [0.007, 0.003, 0.021], "1c1513", 0)
    leaf.lathe(
        [x, -0.265, 0.964],
        [(0.0, 0.034), (0.063, 0.036), (0.077, 0.044), (0.082, 0.036)],
        brass,
        6,
        16,
        rx(pi * 0.5),
    )
    leaf.orb([x, -0.354, 0.964], [0.063, 0.059, 0.063], gold, 6, 24, 14)
    leaf.lathe(
        [x, -0.405, 0.964],
        [(0.0, 0.039), (0.007, 0.036), (0.011, 0.026), (0.011, 0.0)],
        brass,
        6,
        16,
        rx(pi * 0.5),
    )
    # Recessed threshold, worn step and a fine seam of firelight.
    eased(b, [0, -0.418, 0.079], [w + 0.478, 0.49, 0.169], "78594a", GNEISS, rad=0.026)
    eased(b, [0, -0.556, 0.025], [w + 0.647, 0.596, 0.076], "695045", GNEISS, rad=0.021)
    for s in (-1, 1):
        drift(b, [s * (width + 0.128), -0.56, 0.162], 0.542, 0.486, 0.119, 11, 8, s)
    b.box([0.0, -0.256, 0.173], [w - 0.195, 0.013, 0.017], "ffb257", HAUNCH)
    if hero:
        site.light([0.0, -0.651, 0.219], 0.152, 1.29, "ffac60")
        site.light([-0.107, -1.276, 1.827], 0.364, 2.323, "ffcd8b")
    if w > 1.5:
        for i in (-1, 1):
            bolt(leaf, [0.243 * i, -0.232, 1.014], 0.014, gold)
            leaf.box([i * 0.228, -0.241, 1.017], [0.021, 0.031, 0.128], brass, 6)
        leaf.box([0.0, -0.242, 0.967], [0.442, 0.037, 0.02], gold, 6)
        leaf.box([0.0, -0.231, 1.077], [0.497, 0.033, 0.026], gold, 6)


def shutter(b, x, z, w, h, s, color, angle):
    # The louvers tilt away from the recess at their lower edge.
    R = rz(angle)
    o = np.array([x, -0.127, z])

    def at(u, y, t):
        return o + R @ A([u, y, t])

    eased(b, o, [w, 0.092, h], tint(color, 0.58), SASH, R)
    for k in (-1, 1):
        eased(b, at(k * (w * 0.5 - 0.028), -0.059, 0), [0.053, 0.052, h], tint(color, 0.97), SASH, R)
    for j in (-0.43, 0.017, 0.427):
        eased(b, at(0, -0.068, h * j), [w - 0.039, 0.043, 0.058], tint(color, 0.867), SASH, R)
    for v in [-0.394, 0.052]:
        for i in range(7):
            eased(
                b,
                at(0, -0.057, (v + 0.051 * i + 0.022) * h),
                [w - 0.079, 0.039, h * 0.056],
                lift(color, 0.758, 1.124),
                SASH,
                R @ rx(0.431),
                rad=0.004,
            )
    for v in (-0.372, 0.368):
        eased(b, at(0, -0.119, h * v), [w + 0.069, 0.019, 0.042], wrought, 7, R, rad=0.003)
        for t in (-1, 1):
            bolt(b, at(t * w * 0.36, -0.128, h * v), 0.0093, "9a7245")
    drift(b, o + [0, -0.058, h * 0.5 + 0.009], w + 0.018, 0.161, 0.047, 8, 6, angle * 11)


def irons(b, x, z):
    eased(b, [x, -0.11, z + 0.259], [0.148, 0.127, 0.483], steel, 7, rad=0.023)
    for t in (-1, 1):
        bolt(b, [x, -0.188, z + 0.258 + 0.19 * t], 0.016, "a07745")
    p = np.array(
        [
            [x, -0.171, z + 0.149],
            [x, -0.186, z + 0.212],
            [x, -0.252, z + 0.317],
            [x, -0.32, z + 0.371],
            [x, -0.455, z + 0.429],
        ]
    )
    b.tube(fcurve(p, np.linspace(0, 1.0, 15)), 0.023, steel, 7, 9, axis=eye[0])
    angle = np.linspace(-0.75 * pi, 1.54 * pi, 19)
    rad = np.linspace(0.09, 0.022, 19)
    curl = np.stack([angle * 0 + x, rad * np.cos(angle) - 0.267, z + 0.294 + rad * np.sin(angle)], axis=1)
    b.tube(curl, 0.0125, "4b372a", 7, 7, axis=eye[0])
    b.orb(curl[-1], 0.019, "ba8e53", 6, 8, 5)
    b.orb([x, -0.581, z + 0.455], 0.036, "bd8951", 6, 10, 7)
    drift(b, [x, -0.364, z + 0.511], 0.125, 0.496, 0.057, 9, 7, x * 0.881)


def pier(b, x, z, w, h, c, accent):
    eased(b, [x, -0.124, z], [w, 0.218, h], c, SASH, rad=0.014)
    eased(b, [x, -0.231, z], [w * 0.427, 0.039, h * 0.966], accent, SASH, rad=0.008)
    for i in (-1, 1):
        zz = z + i * h * 0.425
        eased(b, [x, -0.149, zz], [w + 0.062, 0.269, 0.089], tint(c, 0.73), SASH)
        bolt(b, [x, -0.285, zz], 0.018, copper)


def masonry(b, w, h, opening, stable, rich):
    cols = ["71675b", "846b56", "766159", "766459", "796a65", "8d7768", "735b50", "73685d"]
    limit = w * 0.5
    for side in (-1, 1):
        for row in range(2 if rich else 1):
            start = opening + 0.228 if not stable else 3.086
            base = 0.163 * row + 0.041 if rich else 0.123
            block = 0.163 if rich else 0.316
            while start < limit - 0.042:
                end = min(limit + 0.027, start + rnd(0.216, 0.609))
                width = end - start
                x = 0.5 * (end + start) * side
                thick = rnd(0.187, 0.287)
                pitch = rnd(-0.032, 0.032)
                c = lift(pick(cols), 0.83, 1.05)
                eased(
                    b,
                    [x, -0.06, base],
                    [width - 0.008, thick, block + rnd(-0.012, 0.003)],
                    c,
                    GNEISS,
                    ry(pitch),
                    rad=min(0.035, width * 0.171),
                )
                start = end
        span = limit - opening - 0.112 if not stable else limit - 3.114
        x = (limit - span * 0.5) * side
        eased(b, [x, -0.088, 0.351], [span, 0.26, 0.106], "4e3e32", SASH)
        eased(b, [x, -0.139, 0.409], [span, 0.246, 0.045], "79533f", SASH)
        drift(b, [x, -0.257, 0.444], span, 0.212, 0.108, 23 if rich else 12, 7, side * 3.1)
        if rich:
            for j in range(4):
                t = rnd(-0.423, 0.411) * span
                drift(
                    b,
                    [x + t, -0.316 + rnd(-0.061, 0.014), rnd(0.031, 0.123)],
                    rnd(0.536, 1.361),
                    rnd(0.58, 1.04),
                    rnd(0.186, 0.353),
                    13,
                    9,
                    j + 1.462 * side,
                )


def cornice(b, site, w, h, peak, col, trim, idx):
    # The snow does not overhang like a perfect extrusion. Small icicles form in runs.
    W = w * 0.5
    a = atan2(peak, W)
    depth = -0.743
    for s in (-1, 1):
        top = np.array([0, depth - 0.025, h + peak - 0.124])
        foot = np.array([s * (W + 0.594), depth - 0.025, h - 0.594 * peak / W - 0.128])
        for off, width, color in (
            (-0.058, 0.052, "89603d"),
            (0.013, 0.029, "c28753"),
            (0.067, 0.029, "5c382c"),
        ):
            molding(b, top + up * off, foot + up * off, 0.034, width, color, SASH, 0.006)
        for t in np.linspace(0.113, 0.898, 6):
            pos = (1.0 - t) * top + t * foot
            bolt(b, pos + [0, -0.015, 0.035], 0.016, "946a43")
        for q in range(5):
            spot = rnd(0.16, 0.983)
            n = r.randint(2, 7)
            for u in range(n):
                t = spot + u * 0.012
                if t > 1.015:
                    break
                p = (1.0 - t) * top + t * foot + np.array([0.0, -0.108, 0.37])
                size = rnd(0.073, 0.37) * (1.0 - 0.53 * abs(u / n - 0.32))
                radius = rnd(0.009, 0.029)
                b.lathe(
                    p,
                    [
                        (-size, 0.001),
                        (-size * 0.573, 0.418 * radius),
                        (-size * 0.239, 0.815 * radius),
                        (0.021, radius),
                        (0.032, radius * 1.14),
                    ],
                    "9aadc6",
                    FROZEN,
                    7,
                    ry(rnd(-0.043, 0.044)),
                )
    # Braced gable with stringers and exposed oak pegs.
    for s in (-1, 1):
        stop = (w * 0.498 - 0.092) * s
        a1 = A([0.014 * s, -0.119, h + peak - 0.118])
        a2 = A([stop, -0.119, h - 0.025])
        molding(b, a1, a2, 0.171, 0.172, tint(oak, 1.21), SASH, 0.018)
        for t in [0.199, 0.376, 0.586, 0.779, 0.924]:
            bolt(b, a1 * (1.0 - t) + a2 * t + front * 0.089, 0.024, "a4773d")
        if idx == 0:
            eased(b, [s * 1.096, -0.128, h + 1.475], [0.158, 0.213, 2.918], tint(col, 0.616), SASH)
        else:
            for k in (0.244, 0.591):
                x = (k * W) * s
                height = peak * (1.0 - k) - 0.173
                eased(b, [x, -0.083, h + height * 0.5], [0.121, 0.171, height], tint(oak, 1.127), SASH)
                for z in [h + 0.219, h + height - 0.117]:
                    bolt(b, [x, -0.174, z], 0.019, "ba8e53")
        root = np.array([s * (W - 0.27), -0.131, h - 0.196])
        eased(b, root + [0.0, -0.052, -0.212], [0.204, 0.221, 0.893], oak, SASH)
        molding(
            b, root + [0.0, -0.102, -0.45], root + [0.0, -0.528, 0.037], 0.156, 0.146, "76503b", SASH, 0.014
        )
        eased(b, root + [0, -0.24, 0.037], [0.249, 0.633, 0.128], tint(trim, 0.832), SASH)
        bolt(b, root + [0, -0.562, 0.036], 0.027, brass)
        drift(b, root + [0, -0.34, 0.126], 0.287, 0.661, 0.119, 11, 7, s)
    eased(b, [0.0, -0.177, h + 0.067], [w + 0.084, 0.161, 0.13], tint(umber, 0.924), SASH)
    for x in np.linspace(-W + 0.321, W - 0.321, int(w / 0.427)):
        z = h + 0.053
        eased(b, [x, -0.209, z], [0.122, 0.181, 0.163], tint(trim, 0.689), SASH, rad=0.012)
        bolt(b, [x, -0.298, z], 0.015, brass)


def chimney_top(b, x, y, h):
    tones = ["844a37", "9c563c", "764033", "693930", "61332a", "955138"]
    for i in range(8):
        z = h - 0.162 - i * 0.146
        for sign in (-1, 1):
            l = 0.275 if i % 2 else 0.374
            a = -0.383
            for j, width in enumerate([l, 0.768 - l]):
                eased(
                    b,
                    [x + a + width * 0.5, y + sign * 0.351, z],
                    [width - 0.014, 0.086, 0.138],
                    pick(tones),
                    GNEISS,
                    rad=0.009,
                )
                a += width
            for j in range(2):
                eased(
                    b,
                    [x + 0.354 * sign, y + (j - 0.5) * 0.318, z],
                    [0.093, 0.304, 0.138],
                    pick(tones),
                    GNEISS,
                    rad=0.008,
                )
    for sign in (-1, 1):
        pt = [x + 0.176 * sign, y, h + 0.12]
        b.lathe(
            pt,
            [
                (0.0, 0.142),
                (0.119, 0.132),
                (0.244, 0.118),
                (0.257, 0.146),
                (0.307, 0.151),
                (0.317, 0.116),
                (0.173, 0.084),
            ],
            pick(tones),
            GNEISS,
            16,
        )
        b.lathe(pt, [(0.261, 0.149), (0.294, 0.154)], "633b2c", 7, 16)
        b.lathe(
            pt, [(0.3, 0.148), (0.341, 0.151), (0.355, 0.131), (0.34, 0.112), (0.311, 0.111)], snow, 2, 16
        )
        b.lathe(pt, [(0.218, 0.108), (0.222, 0.001)], "1e1611", 0, 16)
    drift(b, [x, y - 0.412, h + 0.193], 0.971, 0.216, 0.124, 12, 8, x)
    world["smoke"][-1][2] = h + 0.479


def details(b, site, spec, door_w, door_h, tone, leaf):
    name, origin, theta, w, d, h, peak, col, trim, idx = spec
    stable = idx == 3
    work = idx == 0
    rich = idx >= 0
    W = 0.5 * w
    with craft(sum((i + 1) * ord(c) for i, c in enumerate(name))):
        masonry(b, w, h, door_w * 0.5, stable, rich)
        if not stable:
            entry(b, site, door_w, door_h, tone, trim, rich, leaf)
        if not rich:
            return
        cornice(b, site, w, h, peak, col, trim, idx)
        for s in (-1, 1):
            if not stable:
                x = s * (1.497 if work else 1.141)
                irons(b, x, 2.09)
                if work or idx == 4:
                    pier(
                        b, s * (W - 0.416), h * 0.47, 0.163, h * 0.82, tint(tone, 0.684), tint(trim, 0.733)
                    )
                cx = s * W * (0.664 if work else 0.592)
                if idx != 1 or s > 0:
                    shutterTone = ["4e4031", "3e5042", "395650", "804233", "74412d", "535142"][idx]
                    for side in (-1, 1):
                        half = 0.818 if work else 0.66
                        sw = 0.404 if work else 0.336
                        if idx == 2 and s < 0 and side > 0:
                            continue
                        px = cx + side * (half + 0.18 + sw * 0.5)
                        if abs(px) + 0.5 * sw > W - 0.12:
                            continue
                        if abs(x - px) < 0.36:
                            continue
                        shutter(b, px, 1.641, sw, 1.563, side, shutterTone, rnd(-0.102, 0.088))
            else:
                irons(b, s * 3.092, 2.09)
        level = 3.454 if stable else 3.09 if work else 2.876
        q = 2.77 if work else 2.21
        for s in (-1, 1):
            x = s * (q * 0.5 - 0.089)
            eased(b, [x, -0.234, level], [0.117, 0.326, 0.54], tar, SASH)
            for k in (-1, 1):
                bolt(b, [s * (q * 0.5 - 0.022), -0.391, level + k * (q * 0.145 - 0.019)], 0.017, "c19354")
        # Bronze reveal follows the painted sign.
        for s in (-1, 1):
            eased(
                b,
                [0, -0.376, level + s * (q * 0.148 + 0.023)],
                [q + 0.089, 0.037, 0.026],
                "aa7139",
                6,
                rad=0.005,
            )
            eased(
                b,
                [s * (q * 0.5 + 0.033), -0.375, level],
                [0.023, 0.037, q * 0.296 + 0.064],
                "ae773e",
                6,
                rad=0.005,
            )


def dispatch(b, p, site):
    # The envelope still meets the player at the original lip of the slot.
    with craft(15261):
        for s in (-1, 1):
            x = 0.344 * s
            eased(b, p + [x, -0.266, 0.979], [0.061, 0.067, 0.75], "932e26", 29, rad=0.012)
            for z in [0.681, 1.336]:
                bolt(b, p + [x, -0.309, z], 0.011, gold)
            eased(b, p + [0.238 * s, -0.297, 1.064], [0.031, 0.057, 0.091], "76352a", 6, rad=0.006)
            eased(b, p + [0, 0.234 * s, 0.563], [0.851, 0.152, 0.113], "77231f", 29)
        eased(b, p + [0, -0.309, 1.144], [0.532, 0.051, 0.035], "51372a", 6, rad=0.005)
        eased(b, p + [0, -0.32, 1.103], [0.478, 0.032, 0.029], "d79d49", 6, rad=0.005)
        eased(b, p + [0, -0.286, 0.956], [0.562, 0.034, 0.262], "852523", 29)
        b.lathe(
            p + [0, -0.297, 0.728],
            [(0.0, 0.049), (0.014, 0.047), (0.026, 0.043), (0.027, 0.001)],
            brass,
            6,
            16,
            rx(pi * 0.5),
        )
        b.orb(p + [0, -0.327, 0.73], [0.005, 0.003, 0.008], "1f1721", 0, 9, 5)
        for k in (-1, 1):
            b.lathe(
                p + [0.283, -0.305, 0.893 + k * 0.126],
                [(-0.038, 0.014), (-0.029, 0.021), (0.034, 0.021), (0.041, 0.016)],
                "784625",
                6,
                8,
            )
        for i in range(-4, 5):
            bolt(b, p + [0.077 * i, -0.287, 0.622], 0.008, "bb8a4c")
        drift(b, p + [0, -0.024, 1.582], 1.006, 0.842, 0.201, 20, 13)
        drift(b, p + [0.134, -0.313, 1.566], 0.667, 0.268, 0.127, 14, 9, phase=1.5)
        drift(b, p + [-0.343, -0.157, 1.542], 0.287, 0.548, 0.123, 11, 8)
        drift(b, p + [0.0, -0.011, 0.089], 1.19, 0.911, 0.265, 17, 11, phase=1.73)
        for j in (-1, 1):
            eased(b, p + [0.174 * j, 0, 0.298], [0.117, 0.179, 0.373], steel, 7)
            eased(b, p + [0.174 * j, 0, 0.444], [0.153, 0.221, 0.044], brass, 6)
            eased(b, p + [0.174 * j, 0, 0.173], [0.167, 0.227, 0.072], oak, SASH)
        site.light(p + [-0.37, -0.991, 1.513], 0.249, 1.63, "ffbf74")


def barrel(b, x, y, z, rad=0.304, h=0.639, logs=True):
    o = A([x, y, z])
    staves = 18
    wood = ["724633", "88543b", "905838", "80604a", "633e2f"]
    for i in range(staves):
        a, beta = (i + 0.029) * tau / staves, (i + 0.974) * tau / staves
        h0 = h * rnd(0.978, 1.005)
        v = np.array([0, 0.27, 0.54, 0.79, 1.0])[:, None]
        r = rad * (0.912 + 0.09 * np.sin(pi * v))
        points = np.array([[a, beta]])
        ring0 = np.stack([r * np.cos(points), r * np.sin(points), h0 * v + points * 0], axis=2)
        b.grid(
            ring0 + o,
            pick(wood),
            1,
            uv=np.stack([v * h0 + np.zeros(2), np.array([0.0, 0.14]) + v * 0], axis=-1),
        )
        edge = ring0[-1]
        b.quad(
            o + edge[0],
            o + edge[1],
            o + edge[1] * [0.91, 0.91, 1.0],
            o + edge[0] * [0.91, 0.91, 1.0],
            tint("b77946", rnd(0.73, 1.047)),
            1,
        )
    b.lathe(
        o,
        [(0.034 * h, 0), (0.04 * h, rad * 0.859), (0.49 * h, rad * 0.95), (0.838 * h, rad * 0.886)],
        "39251a",
        1,
        21,
    )
    b.lathe(
        o,
        [(0.814 * h, 0), (0.816 * h, rad * 0.96), (0.871 * h, rad * 0.917), (h * 0.991, rad * 0.83)],
        "36201a",
        1,
        20,
    )
    for t in (0.076, 0.219, 0.781, 0.932):
        rr = rad * (0.94 + 0.086 * sin(t * pi))
        b.lathe(
            o,
            [
                ((t - 0.033) * h, rr - 0.012),
                ((t - 0.029) * h, rr),
                ((t + 0.03) * h, rr),
                ((t + 0.033) * h, rr - 0.013),
            ],
            "3d3733",
            7,
            22,
        )
        for j in range(7):
            a = tau * j / 7.0
            b.orb(o + [rr * cos(a), rr * sin(a), h * t], 0.0096, "a16c40", 6, 6, 4)
    if logs:
        for i in range(12):
            a = 2.395 * i
            g = rnd(0.931, 1.189) * rad
            width = rnd(0.037, 0.062)
            base = o + np.array([cos(a) * g * 0.54, sin(a) * g * 0.54, h * 0.713])
            R = rz(a) @ ry(rnd(0.114, 0.466))
            d = rnd(0.291, 0.526)
            shape = pick(["76503b", "b8a185", "886041", "6c4732", "b6936b"])
            theta = np.arange(13) * tau / 13.0
            f = np.stack([np.zeros(11, dtype=int), np.arange(1, 12), np.arange(2, 13)], axis=1)
            xy = np.stack([np.cos(theta), np.sin(theta)], -1)
            rim = xy * (width * rng.uniform(0.91, 1.076, (13, 1)))
            height = d + rng.uniform(-0.011, 0.011, 13)
            arc3 = np.c_[rim, height]
            bark = np.stack([np.c_[rim, np.zeros(13)], np.c_[rim * 1.03, height * 0.71], arc3], 0)
            barkUV = np.stack([bark[:, :, 2] * 1.18, bark[:, :, 0] + bark[:, :, 1] * 0.83], -1)
            b.grid(bark @ R.T + base, shape, SASH, True, uv=barkUV)
            b.add(arc3 @ R.T + base, f, lift("d59b60", 0.841, 1.134), ENDGRAIN, R @ up, xy * 0.5 + 0.5)
            if i % 2 == 0:
                u = pick([1, 4, 7, 10])
                q = base + R @ A([0, 0, d + 0.0021])
                b.tube([q, q + R @ A([*rim[u] * 0.739, 0.004])], 0.00175, "563427", 1, 4, cap=False)
        drift(b, o + [0.0, 0.0, h * 0.975], rad * 2.08, rad * 2.066, 0.136, 13, 9, 0.29)
    else:
        drift(b, o + [0, 0, h * 0.994], rad * 2.006, rad * 2.002, 0.132, 13, 9, 2.4)
    drift(b, o + [-0.023, -0.067, 0.056], rad * 3.1, rad * 2.67, 0.147, 12, 8)


def crate(b, o, w, d, h):
    p = A(o)
    for s in (-1, 1):
        for k in (-1, 1):
            eased(
                b, p + [s * (w * 0.5 - 0.035), k * (d * 0.5 - 0.031), h * 0.5], [0.064, 0.071, h], oak, SASH
            )
        for j in range(4):
            z = h * (j + 0.5) / 4
            eased(
                b,
                p + [0, s * d * 0.5, z],
                [w, 0.061, h * 0.25 - 0.009],
                lift("976039", 0.78, 1.15),
                SASH,
                rad=0.006,
            )
            eased(
                b,
                p + [s * (w * 0.5 + 0.008), 0, z],
                [0.045, d + 0.033, h * 0.25 - 0.008],
                lift("855134", 0.816, 1.09),
                SASH,
                rad=0.006,
            )
        for j in range(4):
            bolt(b, p + [s * (w * 0.5 - 0.051), -0.5 * d - 0.033, (j + 0.5) * h * 0.25], 0.011, steel, 7)
    eased(b, p + up * (h + 0.018), [w + 0.083, d + 0.107, 0.044], "805433", SASH)
    for i in [-1, 1]:
        x = i * w * 0.339
        eased(b, p + [x, -d * 0.5 - 0.036, h * 0.5], [0.039, 0.021, h + 0.039], "4c433b", 7, rad=0.004)
        bolt(b, p + [x, -d * 0.5 - 0.047, h - 0.046], 0.013, "aa7045", 6)
        eased(b, p + [x, 0, h + 0.042], [0.045, d + 0.099, 0.011], "514535", 7, rad=0.004)
    drift(b, p + [0.0, 0.014, h + 0.061], w + 0.115, d + 0.113, 0.076, 11, 9, 3.396)
    drift(b, p + [0.0, -0.064, 0.055], w + 0.31, d + 0.282, 0.131, 11, 8, 2.194)


def skates(b, x, y):
    # Laminated skis lean on their tails against the inn.
    for i in (-1, 1):
        base = A([x + i * 0.117, y, 0.072])
        angle = 0.124 + i * 0.021
        R = ry(angle) @ rx(-0.211)

        def local(v):
            return base + R @ A(v)

        eased(b, local([0.0, 0, 0.824]), [0.133, 0.041, 1.645], pick(["805333", "af773b"]), SASH, R)
        stripe = pick(["7b2218", "304942"])
        for s in [-1, 1]:
            eased(b, local([s * 0.041, -0.0215, 0.863]), [0.011, 0.006, 1.591], stripe, 29, R, rad=0.001)
        level = np.linspace(0, 1, 13)[:, None]
        width = 0.066 * np.sqrt(1.0 - level**3)
        tips = np.stack(
            [
                width * [-1.0, 1.0],
                -0.221 * level**2 + width * 0 + [-0.016, -0.016],
                1.641 + 0.261 * level + width * 0 + [0.0, 0.0],
            ],
            axis=-1,
        )
        b.grid(tips @ R.T + base, "986137", 1)
        for z in [0.829, 1.043]:
            eased(b, local([0.0, -0.046, z]), [0.153, 0.066, 0.094], "423128", 7, R)
        for z in [1.32, 1.37, 1.525]:
            eased(b, local([0.0, -0.027, z]), [0.129, 0.011, 0.018], stripe, 29, R, rad=0.002)
    drift(b, [x, y, 0.091], 0.759, 0.443, 0.243, 17, 9, x)


def street_trades(b, site, idx):
    from grove import parcels_under

    with craft(21971 + idx):
        if idx == 0:
            barrel(b, 1.841, -0.594, 0.093, 0.303, 0.681, True)
            site.light([1.92, -1.297, 1.422], 0.245, 1.728, "ffba63")
            crate(b, [-1.823, -0.565, 0.067], 0.766, 0.581, 0.566)
            site.lamp([-1.971, -0.581, 0.908], 0.474, 2.42, 0.746, 0.669)
            parcels_under(b, [-1.668, -0.576, 0.707], [0.326, 0.286, 0.196], "375649", gold, -0.174)
            parcels_under(b, [-1.64, -0.591, 0.919], [0.227, 0.222, 0.171], "9a3729", cream, 0.092)
        if idx == 1:
            barrel(b, 1.586, -0.593, 0.074, 0.267, 0.591, False)
            site.lamp([1.58, -0.59, 0.923], 0.611, 2.662, 0.865, 0.627)
        if idx == 2:
            crate(b, [1.507, -0.533, 0.09], 0.584, 0.511, 0.643)
            parcels_under(b, [1.541, -0.545, 0.817], [0.431, 0.341, 0.228], "a5723f", "5f3b2a", 0.109)
            parcels_under(b, [1.508, -0.549, 1.057], [0.31, 0.214, 0.214], "ab382c", cream, -0.219)
            site.light([1.693, -0.919, 1.299], 0.381, 1.841, "ffb56a")
        if idx == 3:
            barrel(b, -3.652, -0.491, 0.125, 0.256, 0.691, True)
            barrel(b, 3.864, -0.573, 0.146, 0.299, 0.629, False)
            site.lamp([3.887, -0.581, 1.073], 0.719, 2.913, 0.921, 0.76)
        if idx == 4:
            skates(b, -1.744, -0.579)
            barrel(b, 1.552, -0.536, 0.113, 0.276, 0.583, True)
        if idx == 5:
            barrel(b, -1.445, -0.512, 0.126, 0.284, 0.68, False)
            crate(b, [1.344, -0.528, 0.116], 0.548, 0.493, 0.528)
        for x, dx in {
            0: [(-1.823, 0.893), (1.839, 0.721)],
            1: [(1.59, 0.559)],
            2: [(1.507, 0.635)],
            3: [(-3.652, 0.577), (3.86, 0.661)],
            4: [(-1.652, 0.531), (1.552, 0.621)],
            5: [(-1.445, 0.641), (1.344, 0.593)],
        }.get(idx, []):
            site.wall(x, -0.592, dx, 0.662)


def stalls(b, site):
    for j in range(28):
        x = (j - 13.5) * 0.229
        eased(b, [x, 2.279, 1.61], [0.219, 0.163, 3.291], lift("81583b", 0.635, 1.096), SASH)
    for z in [1.207, 2.678]:
        eased(b, [0, 2.209, z], [6.22, 0.136, 0.096], tar, SASH)
    for s in (-1, 1):
        for j in range(2):
            x = s * (0.953 + 2.044 * j)
            for z in [0.26, 0.937]:
                eased(b, [x, -0.127, z], [0.097, 0.064, 0.276], steel, 7, rad=0.012)
                bolt(b, [x, -0.165, z + 0.091], 0.016, "a38354")
                bolt(b, [x, -0.165, z - 0.091], 0.016, "a38354")
            if not j:
                hinge(b, x, 0.994, -s, 0.52, -0.202)
        # Irregular straw spills over the boards at the sides of each pen.
        for x in [s * 0.71, s * 1.49, s * 2.589]:
            for i in range(102):
                u = x + rnd(-0.324, 0.324)
                v = rnd(0.13, 0.617)
                q = A([u, v, 1.032])
                d = A([rnd(-0.332, 0.332), rnd(-0.371, 0.184), rnd(0.158, 0.496)])
                p = q + np.array([[0.0, 0.0, 0.0], d * 0.61 + [0, 0, 0.053], d])
                w = rnd(0.003, 0.011)
                b.grid(
                    np.stack([p, p + [w, 0.003, 0]]),
                    lift(pick(["c48732", "cfab60", "bf9d56"]), 0.744, 1.07),
                    1,
                )
        ring(b, [s * 0.838, -0.137, 1.922], 0.093, 0.0124, brass, 6)
        for q in [[s * 0.837, -0.11, 2.018], [s * 0.837, -0.112, 1.855]]:
            bolt(b, q, 0.017, steel, 7)
        site.light([s * 1.1, 0.204, 2.682], 0.552, 2.718, "ffba61")
    for u in (-2.0, 2.0):
        drift(b, [u, -0.218, 0.059], 1.977, 0.534, 0.211, 17, 9, u)
        for j in (-1, 1):
            eased(b, [u + j * 0.785, -0.133, 0.562], [0.043, 0.061, 0.828], steel, 7)
    for x in np.linspace(-2.898, 2.898, 12):
        bolt(b, [x, -0.246, 3.028], 0.019, "915831", 6)
