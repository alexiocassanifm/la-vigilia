from mill import *

# All distances are in metres. The positive Y axis leads from the bridge to the square.
extent = 36
nside = 301
river = -9.2
spans = [(0.0, 2.15, 5.25), (17.0, 1.47, 5.40)]
tree = (1.68, 6.38)
parcels = [
    # key, front centre, angle, width, depth, eaves, crown, tint, trim, plaque
    ("Workshop", (-3.85, 15.2), -4, 10.65, 7.88, 4.52, 3.98, "8e2925", "e4bf87", 0),
    ("Bakery", (-8.04, 2.52), 69.0, 8.40, 6.4, 3.45, 3.14, "80533a", "c58755", 1),
    ("Post", (8.76, 0.7), -67, 7.9, 6.92, 3.60, 3.25, "82342b", "c7985d", 2),
    ("Stables", (10.98, 12.37), -23, 10.0, 7.65, 3.89, 3.04, "6b4632", "bd8250", 3),
    ("Inn", (-5.65, -19.0), 137, 9.3, 6.78, 4.48, 3.61, "3c524d", "c68f5f", 4),
    ("Harbour", (10.8, -18.3), -155, 7.6, 6.55, 3.26, 3.05, "704535", "da9a64", 5),
    ("Weavers", (-13.4, 12.25), 38, 6.4, 5.9, 4.42, 3.09, "37575d", "b58457", -1),
    ("Potters", (-14.35, -15.91), 144.0, 6.2, 6.61, 3.38, 3.01, "864434", "d59864", -1),
    ("Woodcutters", (21.95, 1.31), -84, 7.1, 7.53, 4.08, 3.89, "464e4b", "bd8250", -1),
    ("Tavern", (19.02, -18.87), -160, 6.45, 6.85, 4.19, 3.39, "864334", "c08562", -1),
    ("Smithy", (-20.3, 3.68), 88.0, 8.9, 6.65, 3.2, 2.52, "83513d", "ac7656", -1),
    ("Painters", (3.5, 24.21), 6, 7.53, 6.4, 4.38, 3.35, "413933", "cb9563", -1),
    ("Tailors", (-12.2, 24.45), -8, 6.57, 6.3, 4.21, 3.34, "7f3833", "dfae7b", -1),
    ("Cooper", (19.53, 21.4), -29, 6.28, 5.33, 3.77, 3.04, "77503a", "dfa46a", -1),
    ("Bunkhouse", (-22.0, 22.1), 24.0, 6.3, 4.82, 3.63, 3.13, "49382e", "cd9263", -1),
    ("Bootmaker", (2.63, -25.83), 174.0, 5.7, 5.83, 4.15, 3.53, "733933", "c4835d", -1),
]
# Winding paths and a worn ring around the fir.
paths = [
    (
        2.12,
        [
            (0.1, -28),
            (-0.54, -21),
            (0.13, -14),
            (0, -3.6),
            (-1.3, 1),
            (-2.87, 5.21),
            (-3.39, 10),
            (-3.85, 15.7),
        ],
    ),
    (1.45, [(-7.3, -17), (-2.2, -17.2), (3.3, -18), (9.42, -16.2), (14, -16.8), (19, -17.4)]),
    (
        1.27,
        [
            (17, -20),
            (16.9, -14.5),
            (17, -3),
            (18.0, -0.65),
            (17.2, 6.7),
            (12.3, 9.5),
            (4.0, 10.4),
            (-3.75, 10),
            (-9.8, 8),
            (-13.95, 10.98),
        ],
    ),
    (
        1.23,
        [(-21, -1), (-14, -2.81), (-9.6, -0.52), (-6.87, 2.5), (-3.32, 2.29), (1.2, 1.35), (8.55, 0.38)],
    ),
    (1.34, [(2.78, 1.87), (5.68, 5.63), (8.82, 9.81), (11.0, 12.32)]),
    (0.77, [(7.94, 0.39), (8.08, -2.0), (13.71, -3.11), (17, -3.1), (22.58, -0.12)]),
    (0.92, [(-3.8, 14.61), (0.22, 13.2), (3.65, 15.83), (3.42, 20), (3.36, 24)]),
    (0.89, [(-8.0, 8.01), (-11.89, 14.42), (-10.2, 20.45), (-12.13, 24.92)]),
    (1.0, [(-22.2, 5.4), (-18.05, 3.0), (-16.1, -2.0), (-13, -3.6)]),
    (1.04, [(-1.75, -17.13), (-7.2, -15.5), (-11.4, -14.2), (-14.2, -15.6)]),
    (0.7, [(3.7, -19.05), (3.31, -22.54), (3.33, -25.6)]),
]


def riverwidth(x):
    return 3.26 + 0.54 * np.sin(0.39 * x + 0.52) + 0.26 * np.cos(1.15 * x + 0.63) + 0.11 * np.sin(1.68 * x)


def bankdist(x, y):
    return abs(y - river - 0.19 * np.sin(0.56 * x)) - riverwidth(x)


def dirt(x, y):
    d = abs(np.hypot(x - tree[0], y - tree[1]) - 4.45) - 1.26
    for w, p in paths:
        for a, b in zip(p, p[1:]):
            dx = b[0] - a[0]
            dy = b[1] - a[1]
            f = np.clip(((x - a[0]) * dx + (y - a[1]) * dy) / (dx**2 + dy**2), 0, 1)
            g = np.hypot(x - (a[0] + f * dx), y - (a[1] + f * dy)) - w
            d = np.minimum(d, g)
    return d


def rectdist(x, y, u, v, a, sx, sy):
    t = x - u
    j = y - v
    c = cos(a)
    s = sin(a)
    return np.maximum(np.abs(t * c + j * s) - sx, np.abs(j * c - t * s) - sy)


def foundation():
    global ground, H
    axis = np.linspace(-extent, extent, nside)
    x, y = np.meshgrid(axis, axis)
    dist = dirt(x, y)
    frombank = bankdist(x, y)
    jags = (
        0.48 * np.sin(x * 0.96 + y * 0.32)
        + 0.308 * np.cos(y * 1.67 - x * 0.96)
        + 0.214 * np.cos(x * 3.53 + y * 1.42)
        + 0.146 * np.sin(y * 4.2 - x * 3.4)
    )
    broken = dist + 0.26 * jags - 0.08 * np.sin(x * 5.2) * np.cos(y * 4.7)
    buildup = smooth((broken + 1.24) / 2.133)
    ground = (
        0.018
        + 0.072 * np.cos(y * 0.68 + x * 0.71) * buildup
        + 0.029 * jags
        + 0.013 * np.cos(x * 2.7 - y * 4.2) * buildup
        + 0.17 * buildup
    )
    ground += (0.421 + 0.17 * jags) * smooth((broken - 0.34) / 2.72)
    ground += np.maximum(0, (np.hypot(x, y) - 21.3) * 0.033) * smooth(broken * 0.66)
    ground += 2.4 * smooth((np.maximum(abs(x), abs(y)) - 26) / 9.0) * (1 + 0.27 * jags)
    buildings = np.full(x.shape, 100.0)
    for name, (u, v), angle, w, d, *rest in parcels:
        a = radians(angle)
        delta = rectdist(x, y, u - 0.5 * d * sin(a), v + 0.5 * d * cos(a), a, w * 0.5, d * 0.5)
        buildings = np.minimum(delta, buildings)
        ground = np.minimum(ground, 0.094 + smooth((delta + 0.25) / 1.7) * 3.1)
        t = x - u
        j = y - v
        door = rectdist(x, y, u, v, a, 1.22, 1.1)
        ground = np.minimum(ground, 0.019 + smooth(door) * 2.0)
    ground = np.minimum(ground, 0.18 + smooth((np.hypot(x - tree[0], y - tree[1]) - 1.9) / 2) * 1.3)
    ground -= 1.4 * smooth((0.31 - frombank) / 0.96)
    for x0, w, l in spans:
        dst = np.maximum(abs(x - x0) - w, abs(y - river) - l)
        ground = np.minimum(ground, -0.046 + smooth(dst + 0.07) * 0.39)
        ground -= 0.36 * smooth(-dst * 0.83)
    # Soft occlusion along the foundations and edge of the snow.
    occ = (0.54 + 0.46 * smooth((buildings + 0.08) / 1.24)) * (
        0.60 + 0.40 * smooth((np.hypot(x - tree[0], y - tree[1]) - 0.66) / 2.67)
    )
    for x0, w, l in spans:
        occ *= 1 - 0.56 * smooth((w + 0.42 - abs(x - x0)) * 0.92) * smooth(l + 0.8 - abs(y - river))
    walk = np.clip(0.5 - broken * 0.27, 0.0, 1.0)
    trail = np.clip(0.62 - dist * 0.24, 0.0, 1.0)
    hcol = np.stack([walk, trail, occ], -1)
    land = Piece("Footpaths", "Valley", True)
    land.grid(np.stack([x, y, ground], axis=-1), hcol, 8, uv=np.stack([x, y], -1))
    H = np.ascontiguousarray(ground.astype("f"))
    world["meta"].update(
        {
            "n": nside,
            "extent": extent,
            "river": river,
            "spans": spans,
            "fir": tree,
            "parcels": [[n, p, a, w, d] for n, p, a, w, d, *_ in parcels],
        }
    )
    walk = Piece("Stream", "Valley", True, False, False)
    walk.quad(
        (-62, river - 6, -0.588),
        (62, river - 6, -0.588),
        (62, river + 6, -0.588),
        (-62, river + 6, -0.588),
        "164157",
        20,
    )
    # Stepped farther landforms avoid a flat edge at the boundary.
    for i in [0, 1, 2]:
        peak = Piece(
            ["Beyond the wood", "Granite divide", "The far north"][i], "Valley", True, False, False
        )
        phases = [rnd(-4, 4) for _ in range(7)]
        if i > 0:
            from divide import range_wall

            range_wall(peak, i, phases)
            continue
        theta = np.linspace(0, tau, 423, endpoint=False)[None, :]
        v = np.linspace(0, 1, 36)[:, None]
        p = theta + 1.51 * i
        noise = 0.0
        for j in range(7):
            s = 2**j
            noise += (
                np.sin(3 * s * p + np.sin(3 * v * s) + phases[j])
                * np.cos(p * 6 * s - v * s * 3)
                * 0.53
                / (s**0.69)
            )
        height = 1.0 + 0.179 * np.sin(p * 8.0 + 1.4) + 0.24 * np.cos(p * 5 + 1) + noise * 0.66
        blend = np.sin(v * pi * 0.74) ** 1.64
        z = (-2.2 + [6, 14, 32][i] * height * blend + 1.6 * noise) * smooth(v * 6) - 2.5
        rad = [30, 50, 88][i] + (v + 0.027 * noise) * [32, 69, 106][i] + p * 0
        z -= smooth((v - 0.7) * 3.33) * 14
        snowline = smooth((height * blend - 0.54 + 0.35 * noise) * 1.97)[..., None]
        col = (
            C(["173547", "294055", "556579"][i]) * (1 - snowline)
            + C(["405973", "c0d0e6", "d3ddf2"][i]) * snowline
        )
        peak.grid(np.stack([rad * np.cos(theta), rad * np.sin(theta), z], axis=-1), col, 23, True, True)


def floor(x, y):
    u = np.clip((x + extent) * ((nside - 1) / (2 * extent)), 0, nside - 1.0001)
    v = np.clip((y + extent) * ((nside - 1) / (2 * extent)), 0, nside - 1.0001)
    i = u.astype(int)
    j = v.astype(int)
    dx = u - i
    dy = v - j
    return ((1 - dx) * H[j, i] + dx * H[j, i + 1]) * (1 - dy) + (
        (1 - dx) * H[j + 1, i] + dx * H[j + 1, i + 1]
    ) * dy


def crossing(x, y):
    for x0, w, l in spans:
        if abs(x0 - x) < w + 0.05 and abs(y - river) < l:
            return 0.036 + 0.405 * (1 - ((y - river) / l) ** 2)
    return float(floor(x, y))


def isopen(x, y, ext=0.0):
    for a, b, radius in world["circles"]:
        if (a - x) ** 2 + (b - y) ** 2 < (radius + ext) ** 2:
            return False
    for a, b, w, d, t in world["boxes"]:
        if rectdist(x, y, a, b, t, w, d) < ext:
            return False
    return True


def banks():
    from shores import freeze, erratic

    freeze(floor, river, riverwidth)
    for i in range(6):
        piece = Piece("Shore rock %d" % i, "Valley")
        seg = r.randint(7, 11)
        a = np.arange(seg)[None, :] * tau / seg
        h = np.linspace(-1, 1, 7)[:, None]
        d = np.maximum(0.015, 1 - abs(h) ** 2.4) ** 0.376 * rng.uniform(0.821, 1.11, (7, seg))
        p = np.stack([d * np.cos(a), d * np.sin(a), h * rng.uniform(0.65, 0.94, d.shape)], -1)
        erratic(piece, p, lift("625d60", 0.68, 1.14))
    reeds = Piece("Reeds", "Valley", True)
    for s in (-1, 1):
        for i in range(130):
            x = rnd(-31, 31)
            y = river + 0.19 * sin(x * 0.56) + s * (riverwidth(x) + rnd(-0.65, 0.32))
            if min(abs(x), abs(x - 17)) < 2.8:
                continue
            size = rnd(0.16, 0.71)
            z = max(float(floor(x, y)), -0.84)
            place(
                "Shore rock %d" % r.randrange(6),
                (x, y, z - 0.19),
                rnd(0, tau),
                (size, size * 0.73, size * 0.64),
            )
            if size > 0.4:
                circle((x, y), size * 0.55)
            if i % 4 == 0:
                for j in range(9):
                    a = rnd(0, tau)
                    p = A((x, y, -0.55)) + rng.random(3) * 0.234
                    q = p + [0.14 * cos(a), 0.12 * sin(a), rnd(0.45, 0.99)]
                    reeds.beam(p, q, 0.009, 0.012, "96755a", 0)
                    if j % 3 == 0:
                        reeds.orb(q, (0.019, 0.019, 0.082), "7c4630", 0, 4, 3)
