"""Snowfields, fractured rock, high pastures and the glacial cirque."""

from mill import *
from joinery import craft


def interpolate(x, y, lattice):
    rows, cols = lattice.shape
    xi = np.floor(x).astype("i")
    yi = np.floor(y).astype("i")
    u = smooth(x - xi)
    v = smooth(y - yi)
    a = lattice[yi % rows, xi % cols]
    b = lattice[yi % rows, (xi + 1) % cols]
    c = lattice[(yi + 1) % rows, xi % cols]
    d = lattice[(yi + 1) % rows, (xi + 1) % cols]
    return (a + u * (b - a)) * (1 - v) + (c + u * (d - c)) * v


def range_wall(mesh, layer, phases):
    hills = layer == 1
    seed = np.random.default_rng(3584 if hills else 77158)
    cols, rows = (1008, 45) if hills else (1736, 59)
    u = np.arange(cols)[None, :] / cols
    theta = tau * u
    # More cross sections at fractured summits than in the lower moraine.
    f = np.linspace(-1, 1, rows)[:, None]
    radial = np.where(f < 0, -((-np.minimum(0.0, f)) ** 1.42), np.maximum(f, 0.0) ** 1.4)
    profile = 1.0 - abs(radial)

    def noise(n, m, x=u, y=radial):
        lattice = seed.uniform(-1.0, 1.0, (m + 5, n))
        return interpolate(x * n, (0.5 * y + 0.5) * m + 1.431, lattice)

    shoulder = noise(12, 2) * 0.57 + noise(24, 5) * 0.24 + noise(47, 11) * 0.097
    slope = radial + shoulder * 0.174 + noise(29, 4) * 0.03
    angles = (
        u + 0.0058 * shoulder + 0.007 * radial * np.sin(theta * 9.0 + phases[1]) + 0.0039 * noise(17, 2)
    )
    # Intersect asymmetric spurs. Shorter ridges run into the larger peaks.
    count = 30 if hills else 23
    heights = []
    position = (np.arange(count) + seed.uniform(-0.51, 0.51, count)) / count
    for i, peak in enumerate(position):
        factor = seed.uniform(0.66, 1.14) * (
            0.818 + 0.169 * sin(18.849 * peak + phases[2]) + 0.084 * sin(62.83 * peak + phases[5])
        )
        width = seed.uniform(0.86, 1.64) / count
        lee = seed.uniform(0.45, 1.08)
        x = np.mod(angles - peak + 0.5, 1) - 0.5
        sides = np.where(x < 0, 1.0, lee)
        distance = (x / width) * sides
        y = (slope + seed.uniform(-0.37, 0.27)) * seed.uniform(0.89, 1.71)
        root = np.maximum(0.0, 1.0 - (0.543 * abs(distance) + 0.457 * np.hypot(distance, y)) ** 1.067)
        heights.append(factor * root)
    h = np.max(heights, axis=0)
    # The upper flanks taper into sheets of wind-borne snow. Narrow descending
    # creases are aligned with the direction of runoff.
    warped = angles + 0.0056 * noise(31, 5) + 0.002 * noise(89, 9)
    fractured = np.zeros_like(h)
    weight = 1.0
    for i in range(5):
        d = noise(int((36 if hills else 50) * 2.12**i), int(4 * 1.73**i), warped, radial)
        ridge = 1.0 - abs(d)
        signal = ridge**1.51
        fractured += (signal - 0.472) * weight * 0.137 / 2.0 ** (0.72 * i)
        weight = np.clip(1.11 * signal + 0.37, 0.281, 1.0)
    base = 1.0 - np.minimum(1.0, abs(slope)) ** 0.916
    raw = np.clip(
        0.417 * base + h * 0.725 + fractured + 0.039 * noise(82, 15) + 0.018 * noise(191, 31), 0.0, 1.24
    )
    foot = smooth((radial + 1.0) / 0.712) * smooth((1.0 - radial) / 0.816)
    ridge_phase = theta * (5 if hills else 4) + phases[4]
    valley_gap = 0.5 + 0.5 * np.cos(ridge_phase + 0.82 * np.sin(3 * theta + phases[0]))
    span = (23.76 if hills else 44.16) * (
        0.924 + 0.204 * valley_gap + 0.061 * np.sin(11 * theta + phases[1])
    )
    z = span * raw * foot - 3.151
    crest = noise(15, 1) * 0.059 + noise(27, 4) * 0.028
    radius = 86.0 + radial * 34.8 if hills else 140.0 + radial * 52.0
    radius = radius + (crest * radius + fractured * 9.49 + shoulder * 2.7) * foot
    xyz = np.stack([radius * np.cos(theta), radius * np.sin(theta), z], axis=-1)
    across = np.roll(xyz, -1, axis=1) - np.roll(xyz, 1, axis=1)
    down = np.gradient(xyz, axis=0)
    normal = norm(np.cross(down, across))
    nz = normal[:, :, 2]
    shelf = np.sin(theta * 15 + z * 0.51 + shoulder * 3.13) + 2.5 * fractured
    crack = noise(413, 23, warped, radial) * 0.12 + 0.071 * shelf
    # Trapped snow follows the local slope. The skyline keeps a narrow bright lip.
    line = smooth((z - (3.83 if hills else 4.12)) / (10.3 if hills else 14.6))
    slip = smooth((nz + 0.127 * line + 0.021 * fractured + crack - 0.628) * 3.94)
    ice = smooth((raw - 0.757) / 0.337)
    mask = np.minimum(1.0, (0.97 * slip + 0.293 * ice) * (0.176 + 0.824 * line))
    valley = smooth((z + 2.0) / span)
    stone = np.clip(0.768 + 0.462 * valley + 0.463 * fractured + 0.083 * shelf, 0.54, 1.32)
    rock = C("263040" if hills else "364465") * stone[..., None]
    cap = C("b8c8df" if hills else "cdd9e9") * (0.935 + 0.114 * fractured + 0.058 * shelf)[..., None]
    # Concave folds retain a soft contact shadow and cool skylight.
    occlusion = np.zeros_like(z)
    for k in (1, 3, 7, 17, 29):
        rise = (np.roll(z, k, 1) + np.roll(z, -k, 1) - z * 2.0) * cols / (radius * tau * k)
        occlusion += np.clip(rise * 0.69, 0.0, 1.0)
    occlusion = np.clip(1.0 - 0.13 * occlusion, 0.53, 1.0)
    col = (rock * (1.0 - mask[..., None]) + cap * mask[..., None]) * occlusion[..., None]

    def seam(field):
        return np.concatenate([field, field[:, :1]], axis=1)

    # Centre the longitude around zero to limit rounding in the half-precision stream.
    length, width = np.meshgrid(np.linspace(-0.5, 0.5, cols + 1), np.linspace(0.0, 1.0, rows))
    uv = np.stack([length, (width + layer - 1) * 0.5], axis=2)
    mesh.grid(seam(xyz), seam(col), 79, False, True, n=seam(normal), uv=uv)


def sanctuary():
    # A distant hamlet on a shelf above the tree line. The belfry and rows of
    # windows are real geometry so their parallax changes on the ascent.
    with craft(4353):
        for j, (a, radius) in enumerate(
            [(2.69, 58.0), (0.468, 66.0), (-2.423, 66.0), (-0.681, 64.0), (1.343, 65.0)]
        ):
            theta = a - pi / 2
            loc = [radius * cos(a), radius * sin(a), 0]
            group = Site(loc, theta)
            b = Piece("Hillside " + str(j), "Valley", shadow=False)
            group.put(b.name)
            count = [6, 4, 8, 7, 5][j]
            # The snow shelf curves down into the existing conifer belt.
            xx, yy = np.meshgrid(np.linspace(-28.0, 28.0, 43), np.linspace(-22.0, 21.0, 37))
            high = 7.21 + 1.531 * sin(a * 5)

            def summit(x, y):
                edge = np.maximum(0.0, (abs(x) / 28) ** 2 + (abs(y) / 20) ** 2)
                return (
                    high
                    + np.sin(0.39 * x + 0.316 * y) * 0.534
                    + 0.725 * np.cos(0.18 * x - 0.16 * y)
                    + 0.203 * y
                    + 0.617 * np.sin(x * 0.81 + y * 0.07)
                    - edge**1.64 * 10.25
                )

            zz = summit(xx, yy)
            bank = np.stack([xx, yy, zz], -1)
            shade = np.clip(0.541 + 0.451 * (zz - 2.0) / 8, 0.214, 1.0)
            b.grid(bank, C("a6bede") * shade[..., None], 23)
            for i in range(count):
                x = (i - (count - 1) * 0.5) * 4.52 + rnd(-0.46, 0.57)
                y = rnd(1.31, 6.11) if i % 2 else rnd(-2.51, 0.91)
                z = float(summit(x, y))
                base = Site([x, y, z], rnd(-0.367, 0.269))
                L = base.pt
                w = rnd(1.13, 1.873)
                d = rnd(1.28, 1.926)
                e = rnd(1.8, 2.45)
                peak = rnd(1.09, 1.71)
                timber = pick(["53322c", "803329", "3c4c56", "52372b"])
                b.box(L(0, 0, (e - 2.6) * 0.5), [w * 2, d * 2, 2.6 + e], timber, 1, base.r)
                for sg in (-1, 1):
                    b.tri(L(-w, sg * d, e), L(w, sg * d, e), L(0, sg * d, e + peak), timber, 1)
                    b.box(
                        L(sg * w * 0.55, 0, e + peak * 0.478),
                        [hypot(peak, w) * 1.21, d * 2.364, 0.247],
                        snow,
                        2,
                        base.r @ ry(sg * atan2(peak, w)),
                    )
                    for s in (-1, 1):
                        for h in (0.766, e - 0.372):
                            if rnd(0, 1) > 0.213:
                                u = sg * w * 0.512
                                b.box(L(u, s * d, h), [0.466, 0.078, 0.558], "b87e56", 1, base.r)
                                b.box(
                                    L(u, s * (d + 0.048), h),
                                    [0.367, 0.04, 0.473],
                                    pick(["ffa450", "ffe6a1", "ffc45f", "e57a31"]),
                                    12,
                                    base.r,
                                )
                                b.box(L(u, s * (d + 0.074), h), [0.037, 0.038, 0.484], oak, 1, base.r)
                                b.box(
                                    L(u, s * (d + 0.074), h + 0.032), [0.36, 0.041, 0.046], oak, 1, base.r
                                )
                                b.box(
                                    L(u, s * (d + 0.082), h - 0.239), [0.582, 0.138, 0.049], snow, 2, base.r
                                )
                        b.box(
                            L(sg * w * 0.951, s * d, e * 0.394), [0.112, 0.107, 1.272 * e], oak, 1, base.r
                        )
                        b.box(
                            L(sg * w * 0.539, s * d, e - 0.173),
                            [w * 0.947, 0.132, 0.11],
                            "7d3924",
                            1,
                            base.r,
                        )
                        b.beam(
                            L(sg * w * 1.161, s * (d + 0.261), e - peak * 0.18),
                            L(0, s * (d + 0.261), e + peak),
                            0.158,
                            0.213,
                            "5a2e1f",
                        )
                        b.box(L(0, s * d, e + 0.233), [0.138, 0.108, peak * 1.194], oak, 1, base.r)
                    b.box(L(sg * w, 0, e - 0.465), [0.067, 0.462, 0.482], "ffe5a7", 4, base.r)
                b.box(L(-w * 0.514, d * 0.138, e + peak * 0.327), [0.322, 0.356, 2.11], "493229", 1, base.r)
                if i == count // 2 and j in (0, 2):
                    b.box(L(0, -d * 0.817, e + 1.883), [1.42, 1.46, 4.822], "956459", 1, base.r)
                    b.lathe(
                        L(0, -d * 0.817, e + 3.45),
                        [(0, 1.41), (0.148, 1.414), (0.659, 0.916), (2.914, 0.1)],
                        "d5e4fa",
                        2,
                        4,
                        base.r @ rz(pi * 0.25),
                    )
                    b.box(L(0, -d * 0.817 - 0.73, e + 3.23), [0.592, 0.174, 0.724], "ffe0a2", 4, base.r)
                    b.box(L(0, -d * 0.817, e + 6.46), [0.123, 0.133, 1.278], gold, 6, base.r)
                    b.orb(L(0, -d * 0.817, e + 6.821), 0.166, "ffdc8c", 12, 7, 5)
                for v in range(4):
                    p = L(-w + 0.16 + (w * 2 - 0.32) * v / 3, -d - 0.17, e - 0.217)
                    b.orb(p, 0.072, "ffe5a6", 12, 5, 4)
            for _ in range(68):
                x = rnd(-22.0, 22.0)
                y = rnd(-11.0, 12.0)
                if abs(x) < 15.8 and -6.0 < y < 7.7:
                    continue
                dist = group.loc([x, y, 0.0])
                if hypot(*dist[:2]) < 39.47:
                    continue
                z = summit(x, y)
                if z > -0.5:
                    group.put(
                        "Larch skyline " + str(r.randrange(3)),
                        [x, y, float(z) - 0.83],
                        rnd(-pi, pi),
                        rnd(3.21, 6.53),
                    )
