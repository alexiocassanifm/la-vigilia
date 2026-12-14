"""Sculpted facial planes, ocular shells and relative poses in head space."""

from mill import *
from residents import profile, spline
import base64

skin, blush, velvet, sclera, hair, fleece = 31, 32, 33, 34, 36, 37
cornea = 13
peach = "f8bc98"
cream = "f5e8d9"


def storage(unit, name, base, pose):
    # Most deltas are smooth fields on small patches of a much larger surface.
    a = base.astype("f")
    d = (pose.astype("f") - a).reshape(-1, 3)
    nonzero = np.flatnonzero(np.max(np.abs(d), axis=1) > 0.000007)
    if not len(nonzero):
        return
    first, last = nonzero[[0, -1]]
    delta = d[first : last + 1]
    span = float(np.max(np.abs(delta))) / 32765
    q = np.round(delta.T / span).astype("<i2")
    packet = base64.b64encode(zlib.compress(q.tobytes(), 8)).decode("ascii")
    group = world["cabin"].setdefault("features", {}).setdefault(unit.name.split(" / ")[1], {})
    group.setdefault(name, []).append([int(first), int(last - first + 1), span, packet])


def compose(unit, fn, names):
    fn(unit)
    unit.consolidate()
    basis = unit.parts[0]
    for key in names:
        sample = object.__new__(Piece)
        sample.count = 0
        sample.parts = []
        fn(sample, **{key: 1.0})
        result = sample.consolidate()
        assert np.array_equal(basis[4], result[4])
        storage(unit, key, basis[0], result[0])


def face(b):
    rows = [
        [-0.032, 0.039, 0.061, -0.045],
        [0.0, 0.121, 0.137, -0.036],
        [0.057, 0.185, 0.165, -0.025],
        [0.099, 0.213, 0.184, -0.014],
        [0.148, 0.222, 0.191, -0.012],
        [0.196, 0.213, 0.192, -0.011],
        [0.246, 0.213, 0.194, -0.007],
        [0.299, 0.204, 0.188, 0],
        [0.345, 0.193, 0.167, 0.008],
        [0.398, 0.128, 0.116, 0.016],
        [0.428, 0.015, 0.03, 0.019],
    ]
    na, nz = 156, 92
    profile(b, 0, 0, rows, peach, skin, na, nz)
    v, n, uv, col, faces = b.parts[-1]
    x, y, z = abs(v[:, 0]), v[:, 1], v[:, 2]
    near = smooth((-y - 0.008) / 0.084)

    def g(cx, cz, w, h):
        return np.exp(-(((x - cx) / w) ** 2) - ((z - cz) / h) ** 2) * near

    cheek = g(0.124, 0.143, 0.073, 0.052)
    lid = g(0.079, 0.207, 0.064, 0.043)
    bridge = g(0.0, 0.192, 0.042, 0.08)
    pouch = g(0.089, 0.172, 0.051, 0.014)
    brow = g(0.066, 0.247, 0.067, 0.034)
    apples = g(0.141, 0.142, 0.054, 0.042)
    smile = 0.081 + 0.265 * (x - 0.06) + 3.37 * (x - 0.06) ** 2
    furrow = g(0.083, smile, 0.026, 0.0046)
    dimple = g(0.112, 0.1115, 0.01, 0.006)
    line = np.zeros_like(z)
    for i in range(3):
        fold = 0.195 + 0.010 * i + (x - 0.12) * (0.255 * i - 0.245)
        line += g(0.144 + 0.006 * i, fold, 0.022, 0.00172 + i * 0.0002)
    trough = g(0.094, 0.159 + (x - 0.084) ** 2 * 3.93, 0.041, 0.00293)
    v[:, 1] += (
        -0.029 * cheek
        + 0.014 * lid
        - 0.0167 * bridge
        - 0.009 * brow
        - 0.026 * g(0.020, 0.084, 0.063, 0.047)
        - 0.005 * pouch
        - 0.009 * apples
        + 0.0028 * furrow
        + 0.0028 * dimple
        + 0.0019 * line
        + 0.0017 * trough
    )
    v0 = v.reshape(nz, na, 3)
    n[:] = norm(
        np.cross(np.roll(v0, -1, axis=1) - np.roll(v0, 1, axis=1), np.gradient(v0, axis=0))
    ).reshape(-1, 3)
    color = ramp("fac3a0", "df725e", (0.672 * cheek + 0.29 * apples)[:, None])
    color = ramp(color, "fda380", (0.224 * bridge)[:, None])
    t = (
        0.867
        + 0.16 * smooth((z - 0.036) / 0.086)
        - 0.129 * smooth((z - 0.267) / 0.061)
        - 0.13 * lid
        - 0.126 * g(0, 0.122, 0.073, 0.032)
    )
    col[:, :3] = (
        color
        * (t - 0.047 * line - 0.08 * trough - 0.107 * furrow - 0.105 * dimple + 0.022 * apples)[:, None]
    )
    uv[:] = v[:, [0, 2]]
    # The cheek raising toward the lower lid is slightly stronger on one side.
    cheek_lines(b, v0)
    v = b.consolidate()[0]
    x, y, z = abs(v[:, 0]), v[:, 1], v[:, 2]
    near = smooth((-y - 0.008) / 0.084)
    weight0 = (
        0.7 * g(0.124, 0.143, 0.073, 0.052)
        + 0.42 * g(0.141, 0.142, 0.054, 0.042)
        + 0.3 * g(0.089, 0.172, 0.051, 0.014)
    )
    for sign, side in [(-1, "R"), (1, "L")]:
        weight = weight0 * (v[:, 0] * sign > 0.0)
        new = v + weight[:, None] * [sign * 0.0036, -0.0052, 0.0108]
        storage(b, "apple" + side, v, new)
    for s in (-1, 1):
        b.orb([s * 0.214, 0.004, 0.137], [0.048, 0.043, 0.071], "df8d6a", skin, 22, 17, ry(s * 0.15))
        b.orb([s * 0.225, -0.021, 0.138], [0.024, 0.012, 0.048], "c4775b", blush, 18, 14, ry(s * 0.21))
        spline(
            b,
            A(
                [
                    [0.219, -0.03, 0.168],
                    [0.235, -0.032, 0.18],
                    [0.243, -0.029, 0.146],
                    [0.224, -0.032, 0.118],
                ]
            )
            * [s, 1, 1],
            [0.003, 0.0056, 0.0051, 0.0013],
            "f7ae8b",
            skin,
            16,
            6,
        )
    nose(b)


def nose(b):
    # Side wings, the alar groove and a soft, round tip.
    rows = [
        [0.112, 0.005, 0.008, -0.25],
        [0.115, 0.019, 0.016, -0.254],
        [0.12, 0.033, 0.031, -0.251],
        [0.129, 0.045, 0.044, -0.245],
        [0.143, 0.053, 0.051, -0.239],
        [0.154, 0.053, 0.052, -0.235],
        [0.168, 0.046, 0.048, -0.228],
        [0.182, 0.034, 0.039, -0.217],
        [0.208, 0.024, 0.024, -0.208],
        [0.232, 0.019, 0.019, -0.2],
        [0.255, 0.008, 0.007, -0.186],
    ]
    profile(b, 0, 0, rows, "f3a47e", skin, 68, 49)
    v, n, uv, col, f = b.parts[-1]
    x, y, z = abs(v[:, 0]), v[:, 1], v[:, 2]
    near = smooth((-y - 0.206) / 0.084)
    ala = np.exp(-(((x - 0.032) / 0.019) ** 2) - ((z - 0.134) / 0.013) ** 2)
    v[:, 1] -= 0.0032 * ala + 0.0043 * near
    col[:, :3] = (
        ramp("f8b48c", "e57561", (0.834 * near + 0.157 * ala)[:, None])
        * (0.835 + 0.205 * smooth((z - 0.12) / 0.04))[:, None]
    )
    uv[:] = v[:, [0, 2]]
    for s in (-1, 1):
        b.orb([s * 0.043, -0.232, 0.137], [0.0202, 0.025, 0.0164], "df8a70", skin, 26, 16, ry(s * 0.287))
        b.orb([s * 0.038, -0.257, 0.1254], [0.0096, 0.0058, 0.0043], "863c31", blush, 16, 8, ry(-0.36 * s))
        arch = A(
            [[0.059, -0.239, 0.136], [0.057, -0.245, 0.143], [0.054, -0.252, 0.145], [0.051, -0.259, 0.145]]
        ) * [s, 1, 1]
        spline(b, arch, [0.0001, 0.0011, 0.0012, 0.0001], "bd6a53", blush, 12, 4)


def optical(b):
    # The limbal ring and pupil share a curved surface with the sclera.
    # Rings are packed tightly at the two colour transitions.
    angles = np.arange(80) * tau / 80
    phi = angles[None, :]
    r = 0.0413
    uvx = np.cos(phi)
    uvz = np.sin(phi)
    rings = [
        0.00001,
        0.004,
        0.009,
        0.0115,
        0.0129,
        0.01338,
        0.01362,
        0.01393,
        0.01437,
        0.01512,
        0.0168,
        0.0182,
        0.0197,
        0.02042,
        0.0215,
        0.02189,
        0.02202,
        0.0224,
        0.02284,
        0.0231,
        0.02328,
        0.0241,
        0.026,
        0.028,
        0.03,
        0.032,
        0.034,
        0.036,
        0.038,
        0.0394,
        0.0405,
        0.0412,
        0.04129,
    ]
    rr = A(rings)[:, None]
    dx = rr * uvx
    dz = rr * uvz
    rr2 = rr**2
    y = -np.sqrt(r * r - rr2) - 0.0018 * (1 - smooth((rr - 0.005) / 0.02))
    y = np.broadcast_to(y, dx.shape)
    p = np.stack([dx, y, dz], -1)
    uv = np.stack([dx, dz], -1)
    n = norm(p)
    n[:, :, 1] *= 0.961
    n = norm(n)
    light = np.clip(0.54 - 0.49 * uvz + 0.1 * uvx, 0, 1)
    fleck = (
        np.cos(21 * phi - rr * 171) + np.cos(33 * phi + rr * 253) + 0.77 * np.sin(15 * phi - rr * 86)
    ) * 0.333
    iris = ramp("264052", "67abb4", (0.85 * light + 0.142 * fleck)[..., None])
    iris = ramp(
        iris, "da9853", np.clip(0.77 - 0.68 * smooth((rr - 0.013) / 0.004) + 0.134 * fleck, 0, 1)[..., None]
    )
    iris = ramp("111829", iris, smooth((rr - 0.01318) / 0.00074)[..., None])
    iris = ramp(iris, "102233", smooth((rr - 0.0192) / 0.0025)[..., None])
    white = ramp("feeeda", "e29a82", (0.13 + 0.36 * smooth((rr - 0.023) / 0.015) + 0.176 * uvz)[..., None])
    shade = 0.96 - 0.29 * smooth((dz - 0.008) / 0.016) - 0.28 * smooth((-dz - 0.015) / 0.014)
    dye = ramp(iris, white, smooth((rr - 0.02284) / 0.0006)[..., None]) * shade[..., None]
    b.grid(p, dye, cornea, True, True, n, uv)
    for x, z, w, c in [
        (-0.0061, 0.0076, 0.00354, "fff7db"),
        (-0.00175, 0.0091, 0.00125, "fffeed"),
        (0.0084, -0.0048, 0.00182, "ffe8b6"),
    ]:
        d = -sqrt(r * r - x * x - z * z) - 0.00177
        b.orb([x, d - 0.00031, z], [w, 0.00121, w * 1.16], c, sclera, 14, 8, rx(-z / r) @ rz(x / r))


def lids(b, s, lower=0, shut=0, laugh=0, alert=0):
    # The upper lid sweeps across a round eye. An intermediate target follows
    # the arc of the cornea so the sclera and iris need never be scaled flat.
    u = np.sin(np.linspace(-pi / 2, pi / 2, 43))
    power = np.maximum(0, 1 - u * u) ** 0.65
    center = 0.00225 * u - 0.0013 + 0.0008 * power
    close = center - 0.00524 * power
    for upper in (True, False):
        turn = 1 if upper else -1
        opened = (
            center
            + (
                (0.0247 + 0.0024 * u + 0.0029 * alert - 0.0041 * laugh)
                if upper
                else (-0.0196 + 0.0014 * u - 0.0012 * alert + 0.00615 * laugh)
            )
            * power
        )
        line = opened * (1 - 0.5 * lower - shut) + close * (0.5 * lower + shut)
        x = u * 0.0428
        outer = (0.0385 if upper else -0.0354) * power + 0.002 * u
        rows = np.array(
            [0.0, 0.04, 0.101, 0.224, 0.368, 0.514, 0.636, 0.747, 0.824, 0.892, 0.958, 1.0, 1.14, 1.34]
        )[:, None]
        h = rows
        xx = (1 + 0.151 * h**1.4) * x
        zz = line * (1 - h) + outer * h
        off = xx**2 + zz**2
        yy = -np.sqrt(np.maximum(0.000002, 0.04593**2 - off)) - 0.00136
        yy += 0.0111 * smooth((h - 0.7) / 0.63) * (1 - 0.42 * power)
        yy -= 0.00097 * np.exp(-(((h - 0.117) / 0.12) ** 2))
        tint0 = "eda583" if upper else "eea884"
        shadow = (
            0.985
            - 0.122 * np.exp(-(((h - 0.0) / 0.048) ** 2))
            - 0.102 * np.exp(-(((h - 0.731) / 0.118) ** 2))
        )
        dye = ramp(tint0, "f7b990", smooth((h - 0.19) / 0.5)[..., None]) * shadow[..., None]
        dye = dye * (0.949 + 0.051 * power[None, :, None])
        v = np.stack([xx * s, yy, zz], -1)
        b.grid(v, dye, skin, rev=s * turn < 0, uv=v[:, :, [0, 2]])
        margin = v[0].copy()
        margin[:, 1] -= 0.00054
        b.tube(
            margin,
            (0.0006 + (0.00191 if upper else 0.0012) * power) * (1 + 0.22 * u),
            "532d2a" if upper else "be6756",
            blush,
            7,
            axis=front,
            cap=False,
        )
        if upper:
            rail = margin + np.stack([np.zeros_like(u), 0.00032 * power, 0.0022 * power], -1)
            b.tube(rail, 0.0001 + 0.00069 * power, "804235", blush, 5, axis=front, cap=False)
            arc = v[9].copy()
            b.tube(arc, 0.00005 + 0.00076 * power, "b87564", blush, 5, axis=front, cap=False)
            for i in [29, 32, 35]:
                pos = margin[i]
                tip = A([0.0021 * s, -0.003, 0.00071 - 0.0007 * shut])
                b.tube(
                    A([pos, pos + 0.56 * tip, pos + tip + [0.00086 * s, 0, 0.0013]]),
                    [0.00068, 0.00047, 0.0001],
                    "523331",
                    blush,
                    4,
                    cap=False,
                )
        else:
            tear = margin + np.stack([np.zeros_like(u), -0.00058 * power, 0.00107 * power], -1)
            b.tube(tear, 0.0001 + 0.00055 * power, "ffcca1", skin, 5, axis=front, cap=False)
            furrow = v[8].copy()
            b.tube(furrow, 0.00004 + 0.00073 * power, "d48066", blush, 5, axis=front, cap=False)
    b.orb([-s * 0.0386, -0.0205, -0.0017], [0.0035, 0.0031, 0.00276], "da867a", blush, 10, 6)


def eyes(head, piece, band):
    for s, side in [(-1, "R"), (1, "L")]:
        x = 0.078 * s
        e = piece("Lids " + side, "Head", [x, -0.1682, 0.2038], [0, 0, 0.294 * s])
        compose(e, lambda ob, **shapes: lids(ob, s, **shapes), ["lower", "shut", "laugh", "alert"])
        g = piece("Gaze " + side, "Lids " + side, [0, 0, 0])
        optical(g)
        arch = piece("Brow " + side, "Head", [x, -0.175, 0.251])
        brow = A(
            [
                [-0.056, -0.032, -0.004],
                [-0.046, -0.034, 0.009],
                [-0.018, -0.033, 0.014],
                [0.017, -0.022, 0.009],
                [0.046, -0.004, -0.003],
                [0.066, 0.007, -0.009],
                [0.079, 0.012, -0.006],
            ]
        ) * [s, 1, 1]
        band(
            arch,
            brow,
            [0.002, 0.013, 0.017, 0.0155, 0.012, 0.007, 0.00015],
            "f4e9dc",
            hair,
            0.76,
            31,
            16,
            6,
            0.053,
        )
        band(
            arch,
            brow + [0, -0.0013, 0.0075],
            [0.0007, 0.009, 0.009, 0.008, 0.003, 0.001, 0.0002],
            "fff6e8",
            hair,
            0.71,
            22,
            10,
            4,
            0.041,
        )
        for k in range(5):
            item = brow.copy()
            item[:, 1] -= 0.012
            item[:, 2] += 0.0034 * k - 0.005
            item[0, 0] += (k - 2) * 0.0015 * s
            item[0, 2] += (k - 3) * 0.00072
            item[-1, 0] += 0.0013 * k * s
            item[-1, 2] += 0.0027 * (k - 2)
            band(
                arch,
                item,
                [0.0001, 0.0011, 0.0019, 0.0015, 0.0014, 0.0008, 0.00005],
                ["ddcbb9", "eadbcd", "fff7e6"][k % 3],
                hair,
                0.51,
                17,
                5,
            )


def lips(b, voice=0, rounding=0, spread=0, ease=0, contact=0, dental=0, tongue=0):
    """Nested skin rings, dental arcade and a moving tongue in one continuous aperture."""
    u = np.sin(np.linspace(-pi / 2, pi / 2, 49))[None, :]
    core = np.maximum(0.0, 1 - u * u)
    span = core**0.807
    left = u * 0.00055
    # The mouth corners draw upwards together. Rounded vowels protrude towards the viewer.
    ctrl = 0.0587 - 0.0271 * rounding + 0.0116 * spread + 0.0053 * ease
    x = u * ctrl
    protrude = 0.0112 * rounding - 0.00082 * spread - 0.0028 * contact
    y = -0.0222 + 0.0154 * u**2 - protrude
    middle = (
        0.00273
        + 0.0124 * u**2
        + left
        + ease * (0.0095 * u * u - 0.00084)
        - 0.0037 * voice
        + 0.0012 * contact
    )
    top = middle + span * (
        0.00085
        + 0.0123 * voice
        + 0.0019 * rounding
        + 0.0015 * spread
        + 0.00038 * ease
        - 0.00077 * contact
        + 0.0038 * dental
    )
    lower = middle - span * (
        0.00085
        + 0.038 * voice
        + 0.0017 * rounding
        + 0.001 * spread
        + 0.00037 * ease
        - 0.00068 * contact
        - 0.0014 * dental
    )
    for upper in [True, False]:
        e = top if upper else lower
        ridge = np.exp(-(((abs(u) - 0.282) / 0.196) ** 2))
        r = (
            0.0094 + 0.00148 * ridge + 0.00039 * rounding
            if upper
            else 0.0104 + 0.002 * rounding - 0.003 * dental
        ) * core**0.5
        t = np.array([0.0, 0.063, 0.192, 0.32, 0.5, 0.706, 0.881, 1.0, 1.31, 1.6])[:, None]
        xx = x + t * 0.0061 * u
        zz = e + (1 if upper else -1) * r * t
        yy = (
            y - (0.0037 if upper else 0.0048) * np.sin(t * pi) * span + 0.0133 * t**2 * (1 + 0.154 * spread)
        )
        if not upper:
            yy += 0.0067 * dental * span
        v = np.stack([xx, yy, zz], -1)
        outer = smooth((t - 0.404) / 0.82)
        tone = 0.881 + 0.151 * np.sin(t * pi * 0.971) + 0.044 * ridge
        c = ramp("b46657" if upper else "ce8270", "f0a384", outer[..., None]) * tone[..., None]
        c = c * (0.827 + 0.173 * span[..., None])
        b.grid(v, c, blush, rev=not upper, uv=v[:, :, [0, 2]])

    # Narrow the dental highlights at the corners. The lower lip overtakes the upper teeth on F and V.
    def strip(t, depth, color, material):
        xx = np.broadcast_to(x, t.shape)
        zz = top + (lower - top) * t
        yy = y + depth
        b.grid(np.stack([xx, yy, zz], -1), color, material, rev=True, uv=np.stack([xx, zz], -1))

    v = np.linspace(-0.022, 1.022, 16)[:, None]
    t = v + np.zeros_like(u)
    z = top + (lower - top) * t
    box = 0.00092 + 0.00926 * core * np.maximum(0, 4 * t * (1 - t))
    lining = ramp("251019", "571e22", (smooth((t - 0.35) / 0.56) * 0.762)[..., None])
    strip(t, box, lining, blush)
    # A scalloped gum line follows the arch of the teeth.
    tt = np.linspace(0.0, 1.0, 6)[:, None]
    dental_arc = 0.5 + 0.5 * np.cos((u - 0.113) * pi / 0.113)
    width = smooth((0.965 - abs(u)) / 0.345)
    high = 0.078 - 0.078 * rounding + 0.108 * spread + 0.049 * ease + 0.258 * dental
    t = tt * (high + 0.043 * voice + 0.024 * dental_arc) * width + 0.002
    enamel = ramp("ba8e78", "fff0d6", (0.972 * width * (0.76 + 0.24 * tt))[..., None])
    enamel *= 1 - 0.126 * (1 - dental_arc[..., None]) ** 7
    strip(t, 0.0006 + 0.0022 * t * core, enamel, skin)
    up = 0.151 + 0.102 * voice + 0.148 * tongue + 0.049 * spread
    tip = 0.5 * (1 + np.cos(np.minimum(1, abs(u) / 0.754) * pi))
    t = 0.998 - np.linspace(1.0, 0.0, 9)[:, None] * up * tip**0.466
    tongue_color = ramp(
        "a03c42",
        "e67e70",
        np.clip(1.0 - (t - 0.68) * 2.1 - 0.228 * np.exp(-((u / 0.063) ** 2)), 0, 1)[..., None],
    )
    strip(t, 0.00011 + 0.0042 * core * (1 - t), tongue_color, blush)


def mouth(piece):
    base = piece("Smile", "Head", [0, -0.224, 0.080])
    compose(base, lips, ["voice", "rounding", "spread", "ease", "contact", "dental", "tongue"])


def spectacles(piece):
    # A saddle bridge rides just above the nose. The pantoscopic angle
    # pitches the lower edge gently toward the cheek.
    frame = piece("Spectacles", "Head", [0, -0.224, 0.190])
    glass = piece("Lenses", "Spectacles")
    rim = "e3b362"
    shoe = "b48039"
    for s in (-1, 1):
        centre = A([0.086 * s, 0.0, 0.0])
        spin = rz(0.18 * s) @ rx(-0.125)
        phi = np.linspace(0, tau, 83)
        loop = np.stack([0.059 * np.cos(phi), 0.047 * np.sin(phi) * 0, 0.047 * np.sin(phi)], -1)
        frame.tube(centre + loop @ spin.T, 0.00215, rim, 6, 9, axis=front, cap=False)
        frame.tube(
            centre + (loop * 0.957 + [0, 0.00061, 0]) @ spin.T, 0.00064, shoe, 6, 6, axis=front, cap=False
        )
        uv = np.linspace(0.0001, 0.978, 10)[:, None]
        coords = uv[..., None] * loop[None, :-1, :]
        coords[:, :, 1] = -0.0062 * (1 - uv**2)
        glass.grid(centre + coords @ spin.T, "e8f4ff", 83, True, True, uv=coords[:, :, [0, 2]])
        # Hinges and the swept temples
        leg = A(
            [
                [0.144, 0.010, 0.004],
                [0.155, 0.012, 0.002],
                [0.17, 0.029, -0.001],
                [0.182, 0.072, -0.002],
                [0.195, 0.132, 0.007],
                [0.215, 0.201, 0.011],
                [0.222, 0.222, -0.003],
            ]
        ) * [s, 1, 1]
        spline(frame, leg, [0.0034, 0.0032, 0.0023, 0.0021, 0.002, 0.003, 0.003], rim, 6, 29, 7)
        frame.box([s * 0.149, 0.012, 0.003], [0.015, 0.009, 0.0093], shoe, 6)
        for z in (-0.0015, 0.004, 0.009):
            frame.orb([s * 0.15, 0.006, z], [0.002, 0.002, 0.0015], cream, 6, 8, 5)
        frame.orb([s * 0.030, -0.0121, -0.002], [0.0042, 0.0071, 0.0088], shoe, 6, 12, 8, ry(0.33 * s))
        for t in (-1, 1):
            frame.orb([s * 0.142, 0.008, 0.003 + t * 0.009], [0.0028, 0.003, 0.0033], rim, 6, 10, 7)
    support = [
        [-0.030, -0.011, 0.005],
        [-0.026, -0.023, 0.008],
        [-0.017, -0.03, 0.014],
        [-0.002, -0.033, 0.016],
        [0.015, -0.031, 0.014],
        [0.025, -0.024, 0.008],
        [0.03, -0.011, 0.005],
    ]
    spline(frame, support, [0.0032, 0.00262, 0.00246, 0.00296, 0.00246, 0.00262, 0.0032], rim, 6, 38, 10)


def fur(b, count, flow, extent, width):
    from tabby import fluff

    fluff(b, count, flow, extent, width)
    v, n, uv, col, faces = b.parts[-1]
    col[:, 3] = fleece


def trimming(brim, ball):
    phi = np.arange(128)[None, :] * tau / 128
    theta = np.linspace(0, tau, 28)[:, None]
    radius = 0.0518 + 0.00168 * np.sin(23 * phi + 4 * theta) + 0.00092 * np.sin(54 * phi + 9 * theta)
    x = (0.207 + radius * np.cos(theta)) * np.cos(phi)
    y = (0.196 + radius * np.cos(theta)) * np.sin(phi)
    z = 0.006 * np.sin(4 * phi) + 1.08 * radius * np.sin(theta)
    grid = np.stack([x, y, z], -1)
    dye = (
        C("f3e8dc")
        * (0.967 + 0.034 * np.sin(phi * 17 + 2 * theta) + 0.026 * np.sin(phi * 27 - 6 * theta))[..., None]
    )
    brim.grid(
        grid,
        dye,
        fleece,
        True,
        False,
        uv=np.stack([np.broadcast_to(phi, x.shape) / tau, np.broadcast_to(theta, x.shape) / tau], -1),
    )
    fur(brim, 4257, [0.1, 0, -1.0], 0.0128, 0.00147)
    v, f = sphere(48, 35)
    n = norm(v)
    r = (
        1.0
        + 0.014 * np.cos(v[:, 0] * 29.0) * np.sin(v[:, 2] * 31.0)
        + 0.017 * np.sin(23 * v[:, 1] + v[:, 0] * 15.0)
    )
    velour = v * r[:, None] * [0.081, 0.078, 0.09] + [0, 0, -0.065]
    ball.add(velour, f, "f6ecde", fleece, n)
    fur(ball, 2564, [0.14, -0.43, -1], 0.015, 0.00143)


def strands(b, path, p, q, rr, aspect, col, detail, ripple):
    """Groom tapering ribbons along each long lock in its normal plane."""
    if not detail:
        return
    whisk = "Curl " in b.name
    brow = "Brow " in b.name
    beard = "Beard" in b.name
    if not (whisk or brow or beard) and detail < 4:
        return
    count = 5 + 5 * detail if whisk else 10 + 2 * detail if brow else 3 + detail * 3
    steps = 16 if whisk else (9 if brow else 11)
    rng = np.random.default_rng(
        4135 + int(abs(path[1, 2]) * 2.0e6) + len(path) * 71 + int((path[2, 0] + 0.5) * 23441)
    )
    sample = lambda a, b: rng.uniform(a, b, (count, 1))
    u = np.linspace(0, 1, steps)[None, :]
    lo = sample(-0.08, 0.46)
    hi = sample(0.723, 1.072)
    t = np.minimum(1, np.maximum(0.0, lo + (hi - lo) * u))
    spine = fcurve(path, t)
    across = norm(fcurve(p, t))
    back = norm(fcurve(q, t))
    rad = np.interp(t, np.linspace(0.0, 1.0, len(rr)), rr)
    phase = (
        sample(-3.23, 0.116)
        + sample(-0.23, 0.23) * np.cos(t * sample(4.0, 10.0) + sample(0.0, tau))
        + 0.043 * np.sin(t * 21.0 + sample(0.0, tau))
    )
    surface = across * np.cos(phase[..., None]) + aspect * back * np.sin(phase[..., None])
    axis = norm(across * np.cos(phase[..., None]) + back * np.sin(phase[..., None]) / aspect)
    lift = (0.0004 + sample(-0.00031, 0.0009) + sample(0.0002, 0.0047) * (u**1.67)) * (
        0.67 if brow else 1.0
    )
    length = rad * (1 + ripple * np.sin(5 * phase + 3 * t))
    root = spine + length[..., None] * surface + axis * lift[..., None]
    width = sample(0.00024, 0.00078) * np.maximum(0.05, np.sin(u * pi) ** 0.54) * (1.0 - 0.4 * u)
    tangent = norm(np.gradient(spine, axis=1))
    ortho = norm(np.cross(axis, tangent))
    verts = (
        root[:, :, None, :]
        + ortho[:, :, None, :] * width[:, :, None, None] * np.array([-1.0, 1.0])[None, None, :, None]
    )
    normal = norm(axis + 0.17 * (2 * rng.uniform(size=axis.shape) - 1.0))
    normal = np.repeat(normal, 2, axis=1)
    color = np.clip(C(col) * sample(0.832, 1.145), 0.0, 1.0)[:, None, :] * (
        0.86 + 0.176 * np.sin(t * pi)[..., None]
    )
    color = np.repeat(color, 2, axis=1)
    faces = cell_faces(steps, 2)[None, :, :] + np.arange(count)[:, None, None] * (2 * steps)
    uv = np.repeat(np.stack((phase / tau, t), -1), 2, axis=1)
    b.add(verts, faces, color, hair, normal, uv)


def cheek_lines(b, grid):
    def front_of(x, z):
        j = min(len(grid) - 2, max(0, int(np.searchsorted(grid[:, 0, 2], z) - 1)))

        def section(i):
            v = grid[i]
            r = len(v)
            values = v[r // 2 :]
            return np.interp(x, values[:, 0], values[:, 1])

        return np.interp(z, grid[j : j + 2, 0, 2], (section(j), section(j + 1)))

    seeds = np.random.default_rng(2815)
    for s in (-1, 1):
        for j in range(3):
            t = np.linspace(0, 1, 14)
            x = 0.121 + 0.023 * t + 0.0008 * j + 0.005 * j * t
            z = 0.198 + 0.0065 * (j - 1) + (0.011 * (j - 1) + 0.001) * t + 0.0015 * t * t
            y = A([front_of(a, h) for a, h in zip(x, z)])
            p = np.stack([x * s, y - 0.00035, z], -1)
            w = 0.00009 + 0.00046 * np.sin(t * pi)
            b.tube(p, w, "e6a079", skin, 4, axis=front, cap=False)
            b.tube(p + [0, -0.00015, -0.00165], w * 0.81, "fbc39f", skin, 4, axis=front, cap=False)
        for j in range(26):
            x = seeds.uniform(0.097, 0.168)
            z = seeds.uniform(0.13, 0.162) + 0.091 * (x - 0.11)
            y = front_of(x, z)
            r = seeds.uniform(0.00036, 0.00187)
            b.orb(
                [x * s, y - 0.00038, z],
                [r, 0.00076, r * 0.784],
                seeds.choice(["d38366", "ba765a", "f6b48f", "df956e"]),
                skin,
                7,
                4,
                rz(s * 0.641),
            )
