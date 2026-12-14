"""Circumpolar surface atlas for the two high ranges."""

import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter

root = Path(__file__).parent
columns, rows = 4096, 384
Y, X = np.mgrid[0:rows, 0:columns].astype("f") + 0.5
x = X / columns
y = Y / rows
a = x * (np.pi * 2.0)
ex, ey = np.cos(a), np.sin(a)
sun = np.array([0.493, 0.949, 0.461], dtype="f")
sun /= np.linalg.norm(sun)


def smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def terrain(metadata, raw, name, strip, inner):
    source = next(t for t in metadata["assets"] if t[0] == name)
    n = source[1]
    pos = np.frombuffer(raw, "<u2", n * 3, offset=source[-1]).reshape(strip, -1, 3)
    surface = np.asarray(source[3], "f") + pos.astype("f") * (np.asarray(source[4], "f") / 65535.0)
    assert np.max(abs(surface[:, 0] - surface[:, -1])) < 0.01
    r = np.hypot(surface[:, :, 0], surface[:, :, 1])
    z = surface[:, :, 2]

    def upsample(v):
        # Extend the polar seam before applying the cubic interpolant.
        samples = np.pad(v[:, :-1], [(0, 0), (7, 7)], mode="wrap")
        return map_coordinates(
            samples, [y * (strip - 1), x * (surface.shape[1] - 1) + 7], order=3, mode="nearest"
        )

    r = upsample(r)
    z = upsample(z)
    seed = np.random.default_rng(9987 + inner)

    def noise(u, v, xx=x, yy=y):
        grid = seed.uniform(-1.0, 1.0, (v + 14, u)).astype("f")
        return map_coordinates(grid, [yy * v + 6.0, xx * u], order=3, mode="grid-wrap")

    # Tilt each bed of rock and vary its angle slowly with the underlying fold.
    w = noise(36, 8)
    cup = noise(16, 6)
    bedding = y + 0.05 * cup + z * 0.007
    branch = x + 0.00167 * noise(81, 8) + 0.00127 * w + 0.00146 * np.sin(bedding * 13.0 + cup * 2.9)
    snowfield = noise(77, 23, branch, bedding)
    scree = np.zeros_like(z)
    cleft = np.zeros_like(z)
    for k in range(5):
        d = noise(int(196 * 1.93**k), int(31 * 1.83**k), branch, y)
        d2 = noise(int(129 * 1.78**k), int(58 * 1.87**k), x, bedding)
        rift = 1.0 - abs(d)
        scree += (rift * rift - 0.343) * 0.515 / (1.821**k)
        cleft += ((abs(d2) - 0.38) * 0.474 + 0.302 * d) * 0.479 / (1.797**k)
    layers = np.sin(7.21 * z + 5.33 * w + 2.42 * cup + 4.41 * cleft)
    stratum = np.floor((z + 2.524 * w + 0.713 * cup) * 1.528) / 1.528
    face = (z + 2.524 * w + 0.713 * cup - stratum) * 1.528
    groove = 0.572 * layers + 0.83 * (face - 0.5)
    dz = (scree - cleft) * (0.639 + 0.297 * w) + groove * 0.058
    detail = z + dz
    along = np.maximum(np.pi * 2.0 / columns * r, 0.031)
    across = np.maximum(np.gradient(r, axis=0), 0.056)

    def slope(h):
        hr = np.gradient(h, axis=0) / across
        hs = (
            (
                (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1))
                - 0.999 * hr * (np.roll(r, -1, axis=1) - np.roll(r, 1, axis=1))
            )
            * 0.5
            / along
        )
        return hr, hs

    dr, ds = slope(detail)
    smoothr, smooths = slope(gaussian_filter(z, 1.66, mode=["nearest", "wrap"]))
    grade = 1.0 / np.sqrt(1.0 + dr * dr + ds * ds)
    base = 1.0 / np.sqrt(1.0 + smoothr * smoothr + smooths * smooths)
    # Snow accumulates on ledges and remains in the lee of each buttress.
    hollow = gaussian_filter(detail, 2.1, mode=["nearest", "wrap"]) - detail
    trough = gaussian_filter(detail, 6.74, mode=["nearest", "wrap"]) - detail
    catch = np.clip(0.57 * hollow + 0.138 * trough, -0.193, 0.192)
    altitude = smooth((z - (3.87 if inner else 6.834)) / (14.97 if inner else 21.3))
    threshold = 0.831 - 0.31 * altitude - 0.092 * snowfield - 0.138 * scree - 0.052 * groove - 0.041 * w
    cover = smooth((grade * 0.61 + base * 0.39 + catch - threshold + 0.072) * 4.84)
    cover *= smooth((z - 2.67) / (7.47 if inner else 11.6))
    # Damp very small variations on smooth snow, keeping ripples on hard-frozen crust.
    dr += (smoothr - dr) * cover * 0.724
    ds += (smooths - ds) * cover * 0.724
    nz = 1.0 / np.sqrt(1.0 + dr * dr + ds * ds)
    nx = nz * (ds * ey - dr * ex)
    ny = nz * (-ds * ex - dr * ey)
    score = np.maximum(0.0, nx * sun[0] + ny * sun[1] + nz * sun[2])
    # Cast light against the polar height field. Each successive sample spans a larger
    # distance. The finite angular width of the moon softens a distant ridge.
    direct = np.ones_like(z)
    rise = sun[0] * ex + sun[1] * ey
    side = sun[1] * ex - sun[0] * ey
    radius_drag = (np.roll(r, -1, axis=1) - np.roll(r, 1, axis=1)) * 0.5
    ds0 = side / along
    dr0 = (rise - ds0 * radius_drag) / across
    for step in [0.361, 0.684, 1.14, 1.956, 3.38, 4.76, 6.52, 9.23, 12.79, 18.64, 25.1, 35.8]:
        u = X - 0.5 + ds0 * step
        v = Y - 0.5 + dr0 * step
        radius = np.sqrt((r + rise * step) ** 2 + (side * step) ** 2)
        for k in range(2):
            v = np.clip(v, 0.0, rows - 1)
            radial = map_coordinates(r, [v, u], order=1, mode="grid-wrap")
            jac = map_coordinates(across, [v, u], order=1, mode="grid-wrap")
            v += np.clip((radius - radial) / jac, -39, 39)
        here = map_coordinates(detail, [np.clip(v, 0.0, rows - 1), u], order=1, mode="grid-wrap")
        visibility = (detail + 0.072 + sun[2] * step - here) / (0.235 + 0.114 * step)
        direct = np.minimum(direct, smooth(0.5 + visibility))
    stone = np.clip(
        0.284 + 0.173 * altitude + 0.061 * w + 0.067 * groove + 0.258 * cleft + 0.264 * scree, 0.188, 0.63
    )
    mantle = np.clip(
        0.854 + 0.086 * snowfield + 0.025 * layers + 0.14 * catch + 0.041 * altitude, 0.731, 0.99
    )
    basecolour = stone + cover * (mantle - stone)
    ambient = np.clip(0.452 + 0.538 * nz - 0.276 * hollow - 0.073 * trough, 0.196, 1.0)
    shading = (
        0.866 * basecolour + 0.134 * gaussian_filter(basecolour, 1.623, mode=["nearest", "wrap"])
    ) * np.sqrt(ambient)
    dapple = basecolour * np.sqrt(score * (0.068 + 0.932 * direct))
    a = np.stack([shading, basecolour, dapple], axis=-1)
    print(
        name,
        round(float(cover.mean()), 3),
        round(float(score.mean()), 3),
        round(float(direct.mean()), 3),
        flush=True,
    )
    return np.round(a * 255.0).clip(0, 255).astype("u1")


if __name__ == "__main__":
    meta = json.loads((root / "world.json").read_text())
    raw = (root / "world.raw").read_bytes()
    strip = [terrain(meta, raw, "Granite divide", 45, True), terrain(meta, raw, "The far north", 59, False)]
    film = Image.fromarray(np.vstack(strip)[::-1])
    film.save(root / "maps/escarpment.png")
    film.save(root / "maps/escarpment.webp", quality=95, method=6)
