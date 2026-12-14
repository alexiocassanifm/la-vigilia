"""Light maps in local coordinates for walkable rooms."""

from mill import W, A, norm
from sunbox import engine, storage, unpack, soften
from PIL import Image
import sys, json, time, zlib, hashlib
import numpy as np


def render(edge=2560, samples=64, threads=6):
    start = time.monotonic()
    run, corners = engine()
    raw = (W / "world.raw").read_bytes()
    text = (W / "world.json").read_bytes()
    world = json.loads(text)
    cards = []
    coords = {}
    batches = {}
    # Rectangles are split into UV islands. Turned and carved details instead carry
    # a visibility pair interpolated over their own fine vertex grid.
    for entry in world["assets"]:
        name = entry[0]
        if not name.startswith("Hall / "):
            continue
        room = world["rooms"][name[7:]]
        pos, n, ink, faces = unpack(raw, entry)
        coords[name] = np.zeros((len(pos), 2), "f")
        solid = ~np.isin(ink[faces[:, 0]], [4, 12, 16, 41, 43, 46, 47, 52, 76])
        lights = np.array(
            [
                [x, y, z, energy, radius, size]
                for x, y, z, energy, radius, _, _, _, size, pulse in room["lights"]
            ],
            "f",
        )
        tri = np.ascontiguousarray(pos[faces[solid]], "f")
        batches[name] = [tri, lights, np.ascontiguousarray(pos, "f"), np.ascontiguousarray(n, "f"), faces]
        f = faces[:-1]
        q = faces[1:]
        mask = (
            solid[:-1]
            & (f[:, 1] == f[:, 0] + 1)
            & (f[:, 2] == f[:, 0] + 2)
            & (q[:, 0] == f[:, 0])
            & (q[:, 1] == f[:, 2])
            & (q[:, 2] == f[:, 0] + 3)
        )
        idx = f[mask, 0, None] + np.arange(4)[None, :]
        p = pos[idx]
        x = p[:, 1] - p[:, 0]
        y = p[:, 3] - p[:, 0]
        a = np.linalg.norm(x, axis=1)
        b = np.linalg.norm(y, axis=1)
        valid = (
            (np.abs(p[:, 1] + y - p[:, 2]).max(1) < 0.0017) & (a * b > 0.005) & (np.minimum(a, b) > 0.028)
        )
        for i in np.flatnonzero(valid):
            j = idx[i].copy()
            rate = 82.0 if p[i, :, 2].mean() < 2.63 else 39.0
            if a[i] >= b[i]:
                cards.append((name, j, p[i, 0], x[i], y[i], n[j[0]], a[i], b[i], rate, 0.0))
            else:
                cards.append((name, j[[0, 3, 2, 1]], p[i, 0], y[i], x[i], n[j[0]], b[i], a[i], rate, 0.0))
    jobs, rectangles = storage(cards, coords, edge)
    field = np.full((edge, edge, 3), 255, "u1")
    data = bytearray()
    dest = {}
    ground = np.zeros((4, 4), "f")
    for name, (tri, lights, points, normals, faces) in batches.items():
        sub = jobs[[cards[j][0] == name for j, *_ in rectangles]].copy()
        assert 0 < len(lights) <= 14 and 1 <= samples <= 128
        rc = run(
            tri.ctypes.data,
            len(tri),
            lights.ctypes.data,
            len(lights),
            sub.ctypes.data,
            len(sub),
            ground.ctypes.data,
            4,
            field.ctypes.data,
            edge,
            samples,
            threads,
        )
        assert not rc
        values = np.zeros((len(points), 2), "f")
        rc = corners(
            tri.ctypes.data,
            len(tri),
            lights.ctypes.data,
            len(lights),
            points.ctypes.data,
            normals.ctypes.data,
            len(points),
            values.ctypes.data,
            samples,
            threads,
        )
        assert not rc
        a, b, c = faces.T
        ia = np.r_[a, b, c, a, b, c]
        ib = np.r_[b, c, a, c, a, b]
        w = np.bincount(ia, minlength=len(points))
        for ch in range(2):
            blur = np.bincount(ia, weights=values[ib, ch], minlength=len(points))
            values[:, ch] = (blur + values[:, ch] * 6.0) / (6.0 + w)
        coords[name] /= edge
        packed = np.hstack([coords[name], np.rint(values * 63) / 63])
        dest[name] = len(data)
        data += np.uint16(np.rint(packed.clip(0.0, 1.0) * 65535)).tobytes()
        print(name, len(sub), len(points), "vertices", round(time.monotonic() - start, 1), flush=True)
    field = soften(field, rectangles, samples)
    field[:, :, 2] = 0
    img = Image.fromarray(np.ascontiguousarray(field[::-1]))
    img.save(W / "maps" / "lamp.webp", lossless=True, method=4)
    code = hashlib.sha256(raw + text).hexdigest()
    (W / "lamp.deflate").write_bytes(zlib.compress(data, 7))
    (W / "lamp.json").write_text(
        json.dumps(dict(records=dest, signature=code, width=edge, samples=samples))
    )
    print("Lamp maps", edge, samples, round(time.monotonic() - start, 1), flush=True)


if __name__ == "__main__":
    render(*map(int, sys.argv[1:]))
