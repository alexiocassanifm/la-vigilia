"""Snow deposition on granite and the thin, stationary shelf at the edge of moving water."""

from mill import *
from joinery import craft


def erratic(b, control, col):
    # The coarse polygon is a cage for a rounded stone with a different windward aspect on each face.
    size = control.shape[1]
    loop = np.concatenate((control[:, -2:], control, control[:, :2]), axis=1)
    az = 2.0 + np.arange(24.0) * size / 24.0
    ix = np.floor(az).astype(int)
    t = (az - ix)[None, :, None]
    p, q, r, s = [loop[:, ix + i] for i in (-1, 0, 1, 2)]
    rings = q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)))
    u = np.linspace(0.0, 1.0, 11)
    geom = fcurve(rings.reshape(len(rings), -1), u).reshape(len(u), 24, 3)
    a = np.arange(24)[None, :] * tau / 24.0
    phase = control[1, 2, 0] * 8.0
    shoulder = np.cos(a * 3 + phase)
    z = geom[:, :, 2]
    z[:] = 0.83 * z + 0.144 * (u[:, None] * 2 - 1.0) + 0.039 * shoulder
    # Weathering streaks along the cleavage planes.
    ox = np.clip(
        0.638 + 0.09 * shoulder + 0.2 * z + 0.082 * np.sin(7.6 * z - 3.1 * geom[:, :, 0]), 0.41, 1.0
    )
    b.grid(geom, C(col)[None, None, :] * (0.59 + 0.688 * ox[:, :, None]), 14, True)
    # A small rolled, closed overhang hides the silhouette of the raw base mesh.
    base = rings[3] * 0.27 + rings[4] * 0.73
    base[:, 2] = 0.288 + 0.053 * np.sin(4 * a + phase) + 0.035 * np.cos(8 * a - phase) + 0.147 * base[:, 0]
    h = np.array([-0.31, -0.207, -0.065, 0.118, 0.324, 0.524, 0.724, 0.881, 0.959, 0.996, 0.99999])[:, None]
    rim = np.maximum(1.0 - abs(h) ** 2.26, 0.00000003) ** 0.433
    rim[0] *= 0.77
    broad = rim * (1.042 + 0.044 * np.sin(3.0 * a + phase + h) + 0.023 * np.cos(7.0 * a - phase))
    x = broad * base[:, 0] + 0.039 * h
    y = broad * base[:, 1] - 0.072 * h
    summit = 1.032 + 0.023 * np.cos(a * 3.0 + h * 4.12 + phase) * rim + 0.018 * np.sin(8 * a + phase) * rim
    z = base[:, 2] + h * (summit - base[:, 2])
    z += 0.083 * (1.0 - rim) * h * (0.3 - base[:, 2])
    z = np.where(h > 0.93, summit - 0.051 * rim + 0.022 * x, z)
    mantle = np.stack((x, y, z), -1)
    values = np.clip(0.836 + 0.241 * h + 0.041 * shoulder * rim, 0.648, 1.0)
    b.grid(mantle, C(snow) * values[:, :, None], 2, True)


def freeze(floor, y0, width):
    """Trace both banks at the waterline and build a ragged ice edge and trapped snow."""
    ice = Piece("Shore ice", "Valley", True, False, False)
    with craft(8266):
        for s in (-1, 1):
            x = np.linspace(-31.25, 31.25, 841)
            mid = y0 + 0.19 * np.sin(x * 0.56)
            lo = width(x) - 1.44
            hi = lo + 2.99
            for _ in range(11):
                step = (hi + lo) * 0.5
                lower = floor(x, mid + s * step) < -0.588
                lo = np.where(lower, step, lo)
                hi = np.where(lower, hi, step)
            base = mid + s * (0.5 * (hi + lo))
            ph = x * (s * 0.819)
            weight = smooth(
                (
                    0.64
                    + 0.43 * np.sin(1.42 * ph)
                    + 0.254 * np.cos(2.84 * ph)
                    + 0.193 * np.sin(7.8 * ph)
                    + 0.087 * np.sin(ph * 13.53)
                )
            )
            shelf = (
                0.148 + 1.184 * weight + 0.053 * np.sin(ph * 23.37) + rng.standard_normal(len(x)) * 0.032
            )
            shelf = np.maximum(0.044, shelf)
            t = np.array([-0.41, 0.0, 0.22, 0.59, 0.78, 0.973, 1.04, 1.04])[:, None]
            y = base - s * t * shelf
            xx = x + 0.014 * np.sin(7.64 * x + t) + 0.008 * np.sin(12.37 * x + t * 2.0)
            z = (
                -0.573
                + 0.024 * (1.0 - t)
                + 0.007 * np.sin(15.91 * x + 6.0 * t)
                + rng.standard_normal(y.shape) * 0.003
            )
            z[-1] -= 0.078
            z[-2] -= 0.009
            tint = np.clip(0.624 + 0.432 * weight + 0.117 * np.cos(ph * 4.04) - 0.27 * t, 0.431, 1.0)
            uv = np.stack([xx, t + np.zeros_like(xx)], -1)
            ice.grid(np.stack([xx, y, z], -1), C("a6cbdb") * tint[..., None], 19, False, s == 1, uv=uv)
            t = np.array([-0.94, -0.49, -0.13, 0.14, 0.27, 0.39, 0.438, 0.455])[:, None]
            profile = 0.079 + 0.023 * np.sin(6.93 * x - t * 8.46) + 0.026 * np.cos(13.2 * x + t * 7.7)
            y = base - s * (shelf + 0.128) * t + 0.023 * np.sin(7.75 * ph + t)
            z = -0.563 + weight * profile * np.maximum(0.0, 1.0 - (t / 0.446) ** 2) ** 0.36 - 0.04 * t
            z[-1] -= 0.059
            z[-2] -= 0.021
            ice.grid(np.stack([xx, y, z], -1), snow, 2, False, s == 1)
