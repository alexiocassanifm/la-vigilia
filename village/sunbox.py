"""Bake hemispherical visibility, local area lights and the lunar disc into a second UV set."""

from pathlib import Path
import sys, os, time, subprocess, hashlib, ctypes, zlib, json
from PIL import Image
from mill import A, W, norm, rz, ry, rx, safe
import numpy as np
from scipy import ndimage as ndi


def engine():
    library = W / "lightkernels.so"
    program = W / "sunbox.cpp"
    if not library.exists() or library.stat().st_mtime < program.stat().st_mtime:
        subprocess.run(
            [
                os.environ.get("CXX", "c++"),
                "-O3",
                "-std=c++17",
                "-pthread",
                "-ffp-contract=off",
                "-shared",
                "-fPIC",
                str(program),
                "-o",
                str(library),
            ],
            check=True,
        )
    lib = ctypes.CDLL(str(library))
    fn = lib.vigilia_bake
    addr = ctypes.c_void_p
    i = ctypes.c_int
    fn.argtypes = [addr, i, addr, i, addr, i, addr, i, addr, i, i, i]
    fn.restype = i
    windows = lib.vigilia_display
    windows.argtypes = [addr, i, addr, i, addr, addr, i, addr, i, i]
    windows.restype = i
    return fn, windows


def unpack(data, row):
    name, n, count, lo, span, locations, moves, casts, offset = row

    def read(code, n, width):
        nonlocal offset
        arr = np.frombuffer(data, dtype=code, count=n * width, offset=offset).reshape(n, width)
        offset = (offset + arr.nbytes + 3) & ~3
        return arr

    pos = read("<u2", n, 3).astype("f") * (A(span) / 65535.0) + lo
    normal = read("i1", n, 3).astype("f") / 127.0
    ink = read("u1", n, 4)[:, 3]
    read("<u2", n, 2)
    faces = read("<u2" if n < 65536 else "<u4", count // 3, 3).astype("i")
    return pos, normal, ink, faces


def glaze(scene, raw, width, handler, samples, threads):
    # Every cabinet is lit in its own local frame. Both channels are shared by all copies.
    result = {}
    for asset in scene["assets"]:
        name = asset[0]
        if not name.startswith("Recess • "):
            continue
        pos, normal, ink, faces = unpack(raw, asset)
        points = np.ascontiguousarray(pos * 8.0, "f")
        normals = np.ascontiguousarray(normal, "f")
        mask = ink[faces[:, 0]] != 52
        triangles = np.ascontiguousarray(points[faces[mask]])
        lights = []
        for x, y, z, energy, radius in scene["showrooms"][name]:
            lights.append([x * 8, y * 8, z * 8, energy, 9.3, radius * 8])
        lamps = np.ascontiguousarray(lights, "f")
        out = np.zeros((len(pos), 2), "f")
        rc = handler(
            triangles.ctypes.data,
            len(triangles),
            lamps.ctypes.data,
            len(lamps),
            points.ctypes.data,
            normals.ctypes.data,
            len(pos),
            out.ctypes.data,
            max(20, samples),
            threads,
        )
        if rc:
            raise ValueError((name, rc))
        out[ink == 52] = 1.0
        # Smooth neighbouring samples on the same connected surface.
        a, b, c = faces.T
        ia = np.r_[a, b, c, a, b, c]
        ib = np.r_[b, c, a, c, a, b]
        tot = np.bincount(ia, minlength=len(pos))
        for ch in range(2):
            weights = np.bincount(ia, weights=out[ib, ch], minlength=len(pos))
            out[:, ch] = (weights + out[:, ch] * 6.0) / (6.0 + tot)
        result[name] = np.round(np.clip(out, 0.01, 1.0) * 127.0) * (width / 127.0)
    return result


def charts(scene, raw, inside=False):
    occluders = []
    patches = []
    coords = {}
    houses = {n: i for i, (n, *rest) in enumerate(scene["meta"]["parcels"])}
    for asset in scene["assets"]:
        name, n, count, lo, span, locations, moves, casts, offset = asset
        if inside:
            if not name.startswith("Bottega / ") or moves:
                continue
            label = name.partition(" / ")[2]
            parent, offset, angles = scene["cabin"]["parts"][label]
            if parent or label in ("Coat", "Looking glass", "Drawing", "Clock hand"):
                continue
            locations = [[*offset, angles[2], 1.0, 1.0, 1.0, angles[0], angles[1]]]
        elif (
            not casts
            or moves
            or name.startswith(
                (
                    "Bottega /",
                    "Beyond",
                    "Granite",
                    "The far",
                    "Recess",
                    "Spruce",
                    "Sapling",
                    "Timberline",
                    "Nora",
                    "Timo",
                    "Shore",
                    "Reeds",
                    "fixture",
                    "Calling bell",
                    "Sleigh",
                    "Stream",
                    "Crown glass",
                )
            )
        ):
            continue
        pos, normal, ink, faces = unpack(raw, asset)
        k = ink[faces[:, 0]]
        solid = ~np.isin(
            k, [4, 5, 9, 12, 16, 18, 20, 21, 26, 27, 35, 39, 40, 41, 43, 46, 47, 48, 49, 52, 56, 58]
        )
        tri = faces[solid]
        for x, y, z, yaw, sx, sy, sz, pitch, roll in locations:
            r = rz(yaw) @ ry(roll) @ rx(pitch)
            q = (pos * [sx, sy, sz]) @ r.T + [x, y, z]
            if len(tri):
                occluders.append(q[tri].astype("f"))
        if len(locations) != 1:
            continue
        if name == "Footpaths":
            coords[name] = np.zeros((n, 2), "f")
            patches.append(
                (
                    name,
                    None,
                    [-36.0, -36.0, 0],
                    [72.0, 0.0, 0.0],
                    [0.0, 72.0, 0.0],
                    [0.0, 0.0, 1.0],
                    72.0,
                    72.0,
                    25.0,
                    1.0,
                )
            )
            continue
        if (
            not inside
            and name not in houses
            and name
            not in [
                "Star bridge",
                "Post bridge",
                "River rails",
                "December",
                "Fir square",
                "Wish bridge",
                "Clockwork",
                "Snow friend",
                "Firewood",
                "stove",
                "Street fittings",
            ]
        ):
            continue
        # Planar quad islands have their own four vertices even on a bevelled timber.
        ii = np.flatnonzero(
            (faces[:-1, 1] == faces[:-1, 0] + 1)
            & (faces[:-1, 2] == faces[:-1, 0] + 2)
            & (faces[1:, 0] == faces[:-1, 0])
            & (faces[1:, 1] == faces[:-1, 2])
            & (faces[1:, 2] == faces[:-1, 0] + 3)
        )
        ii = ii[np.isin(k[ii], [0, 1, 2, 6, 7, 10, 14, 22, 25, 28, 29, 42, 44, 45, 54, 55, 57, 59, 63])]
        if len(ii) == 0:
            continue
        pts = faces[ii, 0, None] + np.arange(4)[None, :]
        p = q[pts]
        normW = norm((normal[pts[:, 0]] / [sx, sy, sz]) @ r.T)
        a = p[:, 1] - p[:, 0]
        b = p[:, 3] - p[:, 0]
        u = np.linalg.norm(a, axis=1)
        v = np.linalg.norm(b, axis=1)
        valid = (np.abs(p[:, 1] + b - p[:, 2]).max(1) < 0.0025) & (np.minimum(u, v) > 0.017)
        if inside:
            rate = np.full(
                len(ii),
                (
                    51.0
                    if label == "Carpentry"
                    else 114.0 if label in ("Hearth", "Writing desk", "The post") else 68.0
                ),
            )
            valid &= u * v > 0.0024
            if label == "Carpentry":
                direction = q[pts].mean(1) - [0.0, -0.75, 1.56]
                valid &= (normW * direction).sum(1) < 1.0
        elif name in houses:
            near = houses[name] < 6
            facing = normal[pts[:, 0], 1]
            depth = pos[pts].mean(1)[:, 1]
            front = (depth < 0.42) & (facing < -0.38)
            lower = pos[pts].mean(1)[:, 2] < 3.62
            visible = front | ((depth < 0.39) & (np.abs(facing) < 0.45) & (pos[pts].mean(1)[:, 2] > 0))
            large = u * v > 0.046
            hero = visible & near & lower
            rate = np.where(
                hero, 74.0, np.where(visible & near, 43.0, np.where(visible, 28.0, 14.0 if near else 8.0))
            )
            valid &= u * v > np.where(
                hero, 0.005, np.where(visible & near, 0.018, 0.076 if near else 0.193)
            )
            valid &= visible | large
            valid &= ~((depth > 0.18) & (depth < 0.38) & (facing > 0.5))
        else:
            rate = np.full(len(ii), 51.0 if name == "Star bridge" else 35.0)
            valid &= u * v > 0.006
        coords[name] = np.zeros((n, 2), "f")
        for i in np.flatnonzero(valid):
            j = pts[i].copy()
            if u[i] >= v[i]:
                patch = (name, j, p[i, 0], a[i], b[i], normW[i], u[i], v[i], rate[i], 0.0)
            else:
                patch = (name, j[[0, 3, 2, 1]], p[i, 0], b[i], a[i], normW[i], v[i], u[i], rate[i], 0.0)
            patches.append(patch)
    return np.concatenate(occluders), patches, coords


def layout(patches, width, scale):
    spans = []
    for i, (*_, a, b, step, t) in enumerate(patches):
        rate = step * scale
        q = max(3, round(a * rate) + 1)
        s = max(3, round(b * rate) + 1)
        spans.append((s, q, i))
    spans.sort(reverse=True)
    x = y = shelf = 0
    placed = []
    for h, w, i in spans:
        if w + 2 > width:
            return [], width * 4
        if x + w + 2 > width:
            x = 0
            y += shelf
            shelf = 0
        placed.append((i, x + 1, y + 1, w, h))
        x += w + 2
        shelf = max(shelf, h + 2)
    return placed, y + shelf


def storage(patches, coords, width):
    lo, hi = 0.005, 2.4
    for _ in range(14):
        s = (lo + hi) * 0.5
        rects, height = layout(patches, width, s)
        if height > width:
            hi = s
        else:
            lo = s
    rects, height = layout(patches, width, lo)
    jobs = []
    usage = 0
    for index, x, y, w, h in rects:
        name, vertices, origin, u, v, n, _, _, _, terrain = patches[index]
        jobs.append([*origin, *u, *v, *n, x, y, w, h, terrain])
        if terrain:
            cells = round(np.sqrt(len(coords[name])))
            ij = np.mgrid[0:cells, 0:cells].transpose(1, 2, 0)[:, :, ::-1].reshape(-1, 2) / (cells - 1)
            coords[name][:] = [x + 0.5, y + 0.5] + ij * [w - 1, h - 1]
        else:
            coords[name][vertices] = [
                [x + 0.5, y + 0.5],
                [x + w - 0.5, y + 0.5],
                [x + w - 0.5, y + h - 0.5],
                [x + 0.5, y + h - 0.5],
            ]
        usage += w * h
    print(
        "Charts",
        len(jobs),
        "surface samples",
        usage,
        "facade density",
        round(74 * lo, 2),
        "px/m",
        flush=True,
    )
    if height > width:
        raise ValueError("Atlas overflow")
    return np.array(jobs, "f"), rects


def soften(a, rects, steps):
    # Edge-aware denoising never mixes two adjacent pieces of carpentry.
    out = a.copy()
    for i, x, y, w, h in rects:
        q = a[y : y + h, x : x + w]
        dst = out[y : y + h, x : x + w]
        if w * h > 60:
            r = ndi.gaussian_filter(q.astype("f"), (0.712, 0.712, 0.0), mode="nearest")
            extent = np.abs(q - r)
            blend = np.maximum(0.17, 0.91 - extent / 56.0)
            dst[:] = np.uint8(q * (1.0 - blend) + r * blend + 0.499)
        out[y - 1 : y + h + 1, x - 1 : x + w + 1] = np.pad(dst, ((1, 1), (1, 1), (0, 0)), mode="edge")
    return out


def bake(width=3072, samples=32, threads=6):
    t0 = time.monotonic()
    run, windowLight = engine()
    raw = (W / "world.raw").read_bytes()
    text = (W / "world.json").read_bytes()
    s = json.loads(text)
    nf = s["meta"]["n"]
    height = np.frombuffer(raw, "<f4", count=nf * nf)
    table = []
    for x, y, z, w, r, *rest in s["lights"]:
        size = 0.083 if w > 1.8 else (0.146 if w > 1.0 or w < 0.52 else 0.112)
        if abs(z - 1.643) < 0.008 or abs(z - 1.62) < 0.008:
            size = 0.303
        table.append([x, y, z, w, r, size])
    lamps = np.array(table, "f")
    tri, patches, uv = charts(s, raw)
    chamber, room, coord2 = charts(s, raw, True)
    uv.update(coord2)
    patches += room
    print("Static triangles", len(tri), len(chamber), flush=True)
    cards, rects = storage(patches, uv, width)
    rooms = np.array([patches[index][0].startswith("Bottega / ") for index, *bounds in rects])
    garden_cards = cards[~rooms].copy()
    cabin_cards = cards[rooms].copy()
    oil = np.array(
        [
            [-1.207, -1.207, 2.52, 3.88, 6.17, 0.169],
            [-2.51, 1.21, 0.734, 4.07, 5.63, 0.346],
            [1.37, 2.42, 2.47, 1.71, 5.31, 0.61],
            [1.17, -0.278, 1.372, 0.67, 1.87, 0.091],
            [2.47, -2.61, 2.48, 1.68, 4.646, 0.271],
            [-3.31, -2.44, 2.2, 2.07, 4.621, 0.214],
            [2.514, 1.861, 2.52, 0.793, 2.651, 0.132],
            [-2.87, -0.918, 1.56, 0.812, 2.821, 0.143],
            [-1.355, -3.76, 1.92, 1.51, 2.78, 0.108],
            [1.353, -3.76, 1.92, 1.59, 2.96, 0.108],
        ],
        "f",
    )
    field = np.full((width, width, 3), 255, "u1")
    print("Tracing", samples, "samples on", threads, "threads", round(time.monotonic() - t0, 2), flush=True)
    rc = run(
        tri.ctypes.data,
        len(tri),
        lamps.ctypes.data,
        len(lamps),
        garden_cards.ctypes.data,
        len(garden_cards),
        height.ctypes.data,
        nf,
        field.ctypes.data,
        width,
        samples,
        threads,
    )
    if rc != 0:
        raise ValueError(rc)
    rc = run(
        chamber.ctypes.data,
        len(chamber),
        oil.ctypes.data,
        len(oil),
        cabin_cards.ctypes.data,
        len(cabin_cards),
        height.ctypes.data,
        nf,
        field.ctypes.data,
        width,
        samples,
        threads,
    )
    if rc != 0:
        raise ValueError(rc)
    print("Rays complete", round(time.monotonic() - t0, 2), flush=True)
    field = soften(field, rects, samples)
    uv.update(glaze(s, raw, width, windowLight, samples, threads))
    flat = bytearray()
    dest = {}
    for name, q in uv.items():
        dest[name] = len(flat)
        flat += np.uint16(np.rint(q * (65535.0 / width))).tobytes()
    # Row zero maps to the bottom of the GPU texture.
    img = Image.fromarray(np.ascontiguousarray(field[::-1]))
    img.save(W / "maps" / "penumbra.png", compress_level=4)
    img.save(W / "maps" / "penumbra.webp", lossless=True, method=3)
    (W / "penumbra.deflate").write_bytes(zlib.compress(flat, 7))
    code = hashlib.sha256(raw + text).hexdigest()
    (W / "penumbra.json").write_text(
        json.dumps(dict(records=dest, signature=code, width=width, samples=samples))
    )
    print("Atlas stored", round(time.monotonic() - t0, 2), flush=True)


if __name__ == "__main__":
    bake(*(int(a) for a in sys.argv[1:]))
