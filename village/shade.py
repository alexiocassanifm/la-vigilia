"""Bake short-range, cosine weighted occlusion into the character pigments."""

from mill import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from hashlib import sha256


def patina():
    transforms = {}
    meshes = []
    for name, (parent, offset, euler) in world["cabin"]["parts"].items():
        if not (parent or name == "Coat") or name in ("Drawing", "Lenses"):
            continue
        origin, rotation = transforms.get(parent, (np.zeros(3), eye))
        matrix = rotation @ rz(euler[2]) @ ry(euler[1]) @ rx(euler[0])
        tr = origin + rotation @ A(offset)
        transforms[name] = (tr, matrix)
        p = pieces["Bottega / " + name]
        pos, n, uv, col, faces = p.consolidate()
        meshes.append((name, pos @ matrix.T + tr, n @ matrix.T, col, faces))
    coords = np.concatenate([m[1] for m in meshes])
    indices = np.cumsum([0] + [len(m[1]) for m in meshes])
    triangles = np.concatenate([m[4] + k for m, k in zip(meshes, indices)])
    sig = sha256(
        Path(__file__).read_bytes() + coords.astype("f").tobytes() + triangles.tobytes()
    ).hexdigest()
    dest = W / "bounce.npz"
    if dest.exists():
        with np.load(dest) as q:
            if str(q["sig"]) == sig:
                for i, m in enumerate(meshes):
                    m[3][:, :3] *= q["ao"][indices[i] : indices[i + 1], None]
                return
    tree = BVHTree.FromPolygons(coords, triangles, all_triangles=True)
    total = 44
    azimuth = np.arange(total) * 2.3999632297
    z = np.linspace(1.0, -1.0, total)
    radial = (1 - z * z) ** 0.5
    basis = np.stack([radial * np.cos(azimuth), radial * np.sin(azimuth), z], -1)
    dirs = [Vector(x) for x in basis]
    result = []
    for name, v, normal, c, f in meshes:
        kind = c[:, 3].astype(int)
        ao = np.ones(len(v), "f")
        if not name.startswith(("Lids", "Gaze", "Smile")):
            for j, (pt, n, material) in enumerate(zip(v, normal, kind)):
                if material in (6, 13, 34):
                    continue
                small = material in (31, 32, 36, 37)
                reach = 0.065 if small else 0.134
                a = Vector(pt)
                d = Vector(n)
                a += d * 0.00148
                covered = 0.0
                weight = 0.00001
                for direction in dirs:
                    w = d.dot(direction)
                    if w <= 0.0:
                        continue
                    weight += w
                    dist = tree.ray_cast(a, direction, reach)[3]
                    if dist is not None:
                        covered += w * (1.0 - dist / reach) ** 1.39
                amount = 0.203 if small else 0.267
                ao[j] = max(0.693, 1.005 - (covered / weight) * amount)
            # Diffuse across neighbouring normals, leaving hard seams intact.
            aa = np.concatenate((f[:, 0], f[:, 1], f[:, 2]))
            bb = np.concatenate((f[:, 1], f[:, 2], f[:, 0]))
            for k in range(2):
                count = np.bincount(aa, minlength=len(v))
                avg = np.bincount(aa, weights=ao[bb], minlength=len(v))
                ao = (ao * 4.0 + avg) / (4.0 + count)
            # First evaluation and subsequent cache hits use identical precision.
            ao = ao.astype("f")
            c[:, :3] *= ao[:, None]
        result.append(ao)
    np.savez_compressed(dest, sig=sig, ao=np.concatenate(result).astype("f"))
