"""Split fuel, cinders and firebrick at the opening of a wood-burning hearth."""

from mill import *
from joinery import craft, eased

BARK, COAL, FIREBRICK = range(64, 67)


def split(b, a, end, radius, seed):
    axis = norm(end - a)
    w = norm(np.cross(up, axis))
    q = np.cross(axis, w)
    n, m = 29, 35
    u = np.linspace(0, 1, n)[:, None]
    t = np.linspace(0, tau, m)[None, :]
    length = np.linalg.norm(end - a)
    along = u * length
    chop = 0.119 * np.sin(3 * t + seed) + 0.053 * np.cos(t * 7.0 + 1.481 * seed) + 0.042 * np.sin(t * 9.0)
    rough = 0.037 * np.cos(17 * t + u * 7.13) + 0.043 * np.sin(t * 6.0 + 12.42 * u + seed)
    relief = 1 + chop + 0.032 * np.sin(18.64 * u + seed) + rough
    hull = np.maximum(0.02, np.minimum(u * 22.2, (1 - u) * 18.7))
    segment = np.minimum(1, 0.772 + hull * 0.237)
    r = radius * segment * relief
    x = r * np.cos(t)
    y = r * np.sin(t)
    # Plane off a facet along the trunk. Keep an irregular crescent of bark.
    y = np.minimum(y, radius * (0.556 + 0.054 * np.sin(t * 9 + seed) + 0.038 * np.cos(19.2 * u)))
    phase = seed * 0.412 + u * 0.247
    p = x * np.cos(phase) - y * np.sin(phase)
    s = y * np.cos(phase) + x * np.sin(phase)
    d = along + (0.0027 + 0.01 * (1 - np.minimum(1, hull))) * np.sin(5 * t + u * 5.13 + seed)
    points = a + d[:, :, None] * axis + p[:, :, None] * w + s[:, :, None] * q
    uv = np.stack([d / 0.732 + 0.13 * seed, t / tau + u * 0 + 0.111 * seed], -1)
    col = tint("463d39", (1 - 0.117 * np.cos(4 * t + seed) - 0.061 * np.sin(u * 38))[:, :, None])
    b.grid(points, col, BARK, uv=uv)
    # Individual cut faces share a separate end-grain projection.
    for j in (0, -1):
        p = points[j]
        vertices = np.vstack([p[:-1], p[:-1].mean(0)])
        ids = np.arange(m - 1)
        f = np.stack([ids, (ids + 1) % (m - 1), ids * 0 + m - 1], axis=1)
        v = np.stack([(vertices - a) @ q, (vertices - a) @ w], 1)
        b.add(
            vertices, f if j else f[:, ::-1], "593d33", BARK, axis if j else -axis, v * 3.1 + seed * 0.417
        )


def build(b, origin, seed, brick=False):
    origin = A(origin)
    with craft(seed):
        if brick:
            for j in range(10):
                for i in range(-4, 5):
                    w = 0.188
                    x = w * (i + 0.5 * (j % 2))
                    if abs(x) > 0.702:
                        continue
                    p = origin + [x, 0.190, 0.05 + j * 0.097]
                    eased(
                        b, p, [w - 0.004, 0.026, 0.092], lift("4b3631", 0.531, 1.114), FIREBRICK, rad=0.0054
                    )
        # Ash settles under the grate and rolls out in short uneven drifts.
        with craft(seed + 417):
            radial = np.linspace(0.00012, 1.0, 17)[:, None]
            ang = np.linspace(0, tau, 118, endpoint=False)[None, :]
            ragged = 0.961 + 0.031 * np.sin(7 * ang) + 0.047 * np.cos(17 * ang) + 0.019 * np.sin(29 * ang)
            u = 0.514 * radial * np.cos(ang) * ragged
            v = -0.057 + 0.209 * radial * np.sin(ang) * ragged
            tick = rng.uniform(-1.0, 1.0, u.shape)
            heat = np.clip(1.0 - 1.19 * radial**1.71 + tick * 0.24, 0.0, 0.95)
            z = (0.024 + 0.011 * tick) * (1.0 - radial**2.11) - 0.026 * radial**15
            bed = np.stack([u, v, z], -1)
            palette = ramp("3b3836", "c8470b", heat[:, :, None])
            b.grid(bed + origin, palette, COAL, True, True, uv=np.stack([u, v], -1) * 4.179)
        for group, count in enumerate((146, 269)):
            for i in range(count):
                x = rnd(-0.517, 0.517)
                y = rnd(-0.256, 0.14)
                t = 1 - (x / 0.553) ** 2 - ((y + 0.059) / 0.231) ** 2
                if t < -0.19:
                    continue
                r0 = rnd(0.016, 0.047) if not group else rnd(0.004, 0.023)
                h = r0 * rnd(0.477, 0.79)
                p = origin + [x, y, h * 0.718 + 0.014 * max(0, t) - 0.0058 * (1.0 - max(0.0, t))]
                color = (
                    lift(pick(["ff8734", "fc6221", "d43811", "ffbd64"]), 0.47, 0.949)
                    if t > rnd(-0.11, 0.79)
                    else lift("3d3431", 0.566, 1.29)
                )
                q = rnd(0.48, 0.78)
                # Charcoal split by the heat has darker faces above a red core.
                size = 7 if not group else 5
                t = (np.arange(size) + rng.uniform(-0.207, 0.207, size)) * (tau / size) + rnd(-0.214, 0.38)
                rads = rng.uniform(0.651, 1.197, size) * r0
                tilt = rnd(-0.324, 0.329)
                spin = rz(rnd(-pi, pi)) @ rx(tilt)
                bed = A([0, 0.53, 0.993, 0.306])[:, None]
                heights = A([-0.861, -0.537, 0.217, 0.927])[:, None] + rng.uniform(-0.179, 0.191, (4, size))
                width = bed * rads * rng.uniform(0.879, 1.147, (4, size))
                xx = width * np.cos(t)
                yy = q * width * np.sin(t)
                vertices = np.stack([xx, yy, heights * h], -1)
                vertices[0, :, :] = [0.0, 0.0, -0.891 * h]
                vertices[-1, :, 2] += 0.061 * h
                vertices[0, :, :2] = vertices[1, :, :2] * 0.561
                top = vertices[-1:, :, :].mean(1, keepdims=True)
                top[:, :, 2] += 0.141 * h
                vertices = np.concatenate([vertices, top + 0.011 * (vertices[-1:, :, :] - top)], axis=0)
                c = np.array([1.13, 1.071, 0.758, 0.44, 0.333])[:, None] * rng.uniform(
                    0.633, 1.087, (5, size)
                )
                uv = (
                    np.stack(
                        [
                            vertices[:, :, 0] + 0.54 * vertices[:, :, 2] + x,
                            vertices[:, :, 1] + 0.76 * vertices[:, :, 2] + y,
                        ],
                        axis=-1,
                    )
                    * 6.128
                )
                b.grid(vertices @ spin.T + p, tint(color, c[:, :, None]), COAL, True, uv=uv)
        for a, end, r, i in [
            ((-0.464, -0.051, 0.105), (0.392, -0.084, 0.111), 0.065, 1),
            ((-0.377, 0.109, 0.115), (0.488, 0.095, 0.102), 0.073, 3),
            ((-0.398, -0.058, 0.191), (0.055, 0.078, 0.177), 0.057, 4),
            ((-0.121, 0.107, 0.211), (0.448, -0.083, 0.157), 0.065, 2),
            ((-0.339, -0.179, 0.053), (0.178, -0.146, 0.089), 0.039, 6),
            ((0.196, -0.132, 0.064), (0.447, -0.103, 0.079), 0.037, 8),
        ]:
            split(b, origin + a, origin + end, r, i + 0.017 * seed)
        # Short charred splinters under the iron bars.
        for j in range(17):
            start = origin + [rnd(-0.506, 0.371), rnd(-0.225, 0.083), rnd(0.031, 0.055)]
            v = A([rnd(0.037, 0.116), rnd(-0.045, 0.047), rnd(0.004, 0.037)])
            b.tube([start, start + v], rnd(0.005, 0.014), tint("432518", rnd(0.714, 1.31)), BARK, 6)


def stocking(b, hook, s):
    from residents import spline, torus
    from grove import spire

    hook = A(hook)
    with craft(993 + s):
        wine, white, moss = "9a2124", "f7e6cc", "1d564b"
        wool = 38
        shade = wine if s < 0 else moss
        stripe = "cc8832"
        # Felt stocking with a folded cuff, contrasting toe and a stocking stitch.
        path = hook + A(
            [
                [0.018 * s, 0.024, -0.063],
                [0.017 * s, 0.009, -0.149],
                [0.019 * s, -0.002, -0.251],
                [0.009 * s, 0.002, -0.344],
                [-0.003 * s, -0.002, -0.415],
                [-0.046 * s, -0.015, -0.465],
                [-0.117 * s, -0.024, -0.482],
                [-0.181 * s, -0.031, -0.466],
                [-0.221 * s, -0.038, -0.451],
                [-0.228 * s, -0.038, -0.447],
            ]
        )
        radii = A([0.094, 0.088, 0.085, 0.081, 0.082, 0.084, 0.085, 0.079, 0.049, 0.004])
        u = np.linspace(0, 1, 39)
        pts = fcurve(path, u)
        r0 = np.interp(u, np.linspace(0, 1, len(path)), radii)
        direction = norm(np.gradient(pts, axis=0))
        v = norm(np.cross(direction, A([0, -1.0, 0.0])))
        w = np.cross(direction, v)
        t = np.linspace(0, tau, 22, endpoint=False)[None, :]
        r = r0[:, None] * (
            1 + 0.023 * np.sin(9 * t + u[:, None] * 3.07) + 0.013 * np.sin(u[:, None] * 43 + t * 4)
        )
        points = (
            pts[:, None]
            + (r * np.cos(t))[:, :, None] * v[:, None]
            + (0.826 * r * np.sin(t))[:, :, None] * w[:, None]
        )
        colors = np.tile(rgb(shade), (len(points), 22, 1))
        colors[31:] = rgb(white)
        colors[29:30] = rgb(stripe)
        b.grid(points, colors, wool, True)
        top = hook + [0.017 * s, 0.009, -0.081]
        b.lathe(
            top,
            [
                (-0.068, 0.094),
                (-0.065, 0.104),
                (-0.041, 0.112),
                (0.036, 0.113),
                (0.05, 0.108),
                (0.054, 0.09),
                (0.042, 0.084),
                (-0.058, 0.083),
            ],
            white,
            wool,
            32,
            scale=[1, 0.786, 1],
        )
        for angle in np.linspace(0, tau, 34, endpoint=False):
            loc = top + [0.109 * cos(angle), 0.086 * sin(angle), -0.004]
            b.tube([loc + [0.0, 0.0, -0.047], loc + [0.001, 0.0, 0.042]], 0.0048, "f1d8ac", wool, 6)
        for z, rad in [(-0.204, 0.087), (-0.218, 0.086), (-0.37, 0.084)]:
            p = hook + [s * (0.018 if z > -0.34 else 0.004), -0.006, z]
            torus(b, *p, rad, 0.816 * rad, 0.0042, white, wool)
        for j in range(9):
            c = hook + [0.016 * s + 0.079 * sin(j * 0.32 - 1.28), -0.075 * cos(j * 0.32 - 1.28), -0.184]
            b.orb(c, 0.0057, white, wool, 7, 5)
        for j in range(6):
            a = j * pi / 3
            p = hook + [0.014 * s, -0.073, -0.293]
            d = A([sin(a), 0.0, cos(a)])
            v = A([cos(a), 0.0, -sin(a)])
            b.tube([p, p + 0.051 * d], 0.0032, white, wool, 6)
            for k in (-1, 1):
                b.tube([p + 0.025 * d, p + 0.037 * d + 0.013 * v * k], 0.0025, white, wool, 6)
        b.orb(p - [0, 0.001, 0], 0.011, "e1a346", 6, 10, 6)
        # Velvet loop over the brass nail.
        spline(
            b,
            [
                hook + [-0.028, 0.051, -0.073],
                hook + [-0.011, 0.052, 0.025],
                hook + [0.014, 0.042, 0.027],
                hook + [0.034, 0.044, -0.066],
            ],
            0.007,
            shade,
            wool,
            16,
            6,
        )
        b.tube([hook + [0, 0.034, 0.02], hook + [0, 0.19, 0.02]], 0.009, "775339", 6, 8)
        b.orb(hook + [0, 0.035, 0.02], 0.021, "dca350", 6, 12, 7)
        if s > 0:
            # Peppermint hook.
            ribbon = (
                hook
                + [-0.039, 0.02, -0.036]
                + np.stack([np.linspace(0, -0.025, 20), np.zeros(20), np.linspace(0, 0.141, 20)], 1)
            )
            arc = np.linspace(0, pi * 1.127, 16)[1:]
            arc = ribbon[-1] + 0.034 * np.stack([np.cos(arc) - 1, 0 * arc, np.sin(arc)], 1)
            path = np.vstack([ribbon, arc])
            for i, (l, r) in enumerate(zip(path, path[1:])):
                b.tube([l, r], 0.013, white if i % 4 < 2 else wine, 44, 10)
