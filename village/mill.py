from pathlib import Path
import numpy as np, random, json, os, sys, struct, time, zlib
from math import *
from functools import lru_cache
from collections import defaultdict

W = Path(__file__).resolve().parent
A = np.asarray
rng = np.random.default_rng(92173)
r = random.Random(92173)
rnd = r.uniform
pick = r.choice


def norm(a):
    return A(a) / np.maximum(1e-10, np.linalg.norm(a, axis=-1, keepdims=True))


def smooth(x):
    a = np.clip(x, 0, 1)
    return a * a * (3 - 2 * a)


def fcurve(p, u):
    p = A(p)
    f = np.clip(u, 0, 1) * (len(p) - 1)
    i = np.minimum(f.astype(int), len(p) - 2)
    t = (f - i)[..., None]
    a = p[np.maximum(0, i - 1)]
    b = p[i]
    c = p[i + 1]
    d = p[np.minimum(i + 2, len(p) - 1)]
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d)))


def rz(a):
    c = cos(a)
    s = sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


def rx(a):
    c = cos(a)
    s = sin(a)
    return np.array([[1.0, 0, 0], [0, c, -s], [0, s, c]])


def ry(a):
    c = cos(a)
    s = sin(a)
    return np.array([[c, 0, s], [0, 1.0, 0], [-s, 0, c]])


eye = np.eye(3)
up = eye[2]
front = -eye[1]


@lru_cache(maxsize=256)
def rgb(code):
    h = code.strip("#")
    return np.array([int(h[i : i + 2], 16) for i in [0, 2, 4]]) / 255.0


def C(c):
    return rgb(c) if isinstance(c, str) else np.asarray(c)


def tint(c, q=1.0):
    return C(c) * q


def lift(c, a, b):
    return tint(c, rnd(a, b))


def ramp(c, d, t):
    return C(c) * (1 - t) + C(d) * t


def safe(v):
    if isinstance(v, np.ndarray):
        return v.tolist()
    if isinstance(v, (np.int64, np.int32)):
        return int(v)
    if isinstance(v, (np.float32, np.float64)):
        return float(v)
    raise ValueError(type(v))


# Material indices shared with the lighting shader and Blender nodes.
MAT = [
    "Linen",
    "Timber",
    "Snow",
    "Fir",
    "Lantern",
    "Window",
    "Brass",
    "Iron",
    "Ground",
    "Bough",
    "Lettering",
    "Coat",
    "Tree lights",
    "Cornea",
    "Rock",
    "Ground shadow",
    "Warm pearl",
    "Firelight",
    "Frost",
    "River stone",
    "Water",
    "Evergreen",
    "Gift",
    "Sky peak",
    "Tinsel",
    "Paving",
    "Bell star",
    "Fine pine",
    "Deck",
    "Paint",
]
snow = "e4f0ff"
iron = "283342"
oak = "694332"
tar = "39292b"
dark = "271d21"
gold = "deb068"
brass = "c6873e"
cream = "f5e1b5"
green = "255346"
red = "a72724"
ice = "b2c9df"
pieces = {}
world = dict(
    lights=[], boxes=[], circles=[], smoke=[], areas=[], meta={}, halos=[], assets=[], effects=[], spawns=[]
)


def where(origin, angle, loc):
    return A(origin) + rz(angle) @ A(loc)


def source(p, energy=1.0, radius=4.0, color="ffae59"):
    world["lights"].append([*p, energy, radius, *C(color)])


def glow(p, s=0.3, c="ffac51", alpha=0.5):
    world["halos"].append([*p, s, *C(c), alpha])


def wall(c, w, d, a=0):
    world["boxes"].append([c[0], c[1], w / 2, d / 2, a])


def circle(c, rad):
    world["circles"].append([c[0], c[1], rad])


def activity(key, p, reach, eyept, angle=0):
    world["areas"].append(dict(id=key, p=list(p), reach=reach, eye=list(eyept), angle=angle))


def place(name, p=(0, 0, 0), yaw=0, s=1, pitch=0, roll=0):
    pieces[name].copies.append([*p, yaw, *np.broadcast_to(A(s), (3,)), pitch, roll])


def cell_faces(m, n, loop=False):
    p = np.arange(m * n, dtype=np.int32).reshape(m, n)
    a = p[:-1] if loop else p[:-1, :-1]
    b = np.roll(p[:-1], -1, axis=1) if loop else p[:-1, 1:]
    return np.stack((a, b, a + n, b, b + n, a + n), -1).reshape(-1, 3)


uvrect = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
qface = np.array([[0, 1, 2], [0, 2, 3]])
# Vertex seams preserve the grain of each cut timber face.
corners = np.array([[i, j, k] for k in (-0.5, 0.5) for j in (-0.5, 0.5) for i in (-0.5, 0.5)])
cubemap = np.array([[0, 1, 5, 4], [1, 3, 7, 5], [3, 2, 6, 7], [2, 0, 4, 6], [4, 5, 7, 6], [2, 3, 1, 0]])
bp = corners[cubemap.ravel()]
bf = (np.arange(6)[:, None, None] * 4 + qface).reshape(-1, 3)
bn = np.repeat([[0, -1.0, 0], [1.0, 0, 0], [0, 1.0, 0], [-1.0, 0, 0], [0, 0, 1.0], [0, 0, -1.0]], 4, axis=0)


@lru_cache(maxsize=160)
def sphere(mer, seg):
    a = np.arange(mer)[None, :] * (tau / mer)
    v = np.linspace(-pi / 2 + 0.0001, pi / 2 - 0.0001, seg + 1)[:, None]
    l = np.stack([np.cos(v) * np.cos(a), np.cos(v) * np.sin(a), np.sin(v) + a * 0], axis=2).reshape(-1, 3)
    return l, cell_faces(seg + 1, mer, True)


class Piece:
    def __init__(self, name, collection="Architecture", here=False, animated=False, shadow=True):
        assert name not in pieces, name
        pieces[name] = self
        self.name = name
        self.collection = collection
        self.copies = []
        self.parts = []
        self.count = 0
        self.animated = animated
        self.shadow = shadow
        if here:
            place(name)

    def add(self, p, f, c, k=0, n=None, uv=None):
        p = np.asarray(p, dtype="f").reshape(-1, 3)
        f = np.asarray(f, np.int32).reshape(-1, 3)
        if n is None:
            a, b, d = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]
            nn = np.cross(b - a, d - a)
            n = np.zeros_like(p)
            for i in range(3):
                np.add.at(n, f[:, i], nn)
            n = norm(n)
        elif A(n).size == 3:
            n = np.broadcast_to(n, p.shape)
        else:
            n = np.asarray(n).reshape(-1, 3)
        if uv is None:
            uv = np.stack((p[:, 0] * 0.63 + p[:, 1] * 0.521, p[:, 2] + p[:, 0] * 0.059), axis=1)
        elif A(uv).size == 2:
            uv = np.broadcast_to(uv, (len(p), 2))
        c = C(c).reshape(-1, 3)
        col = np.empty((len(p), 4), "f")
        col[:, :3] = c
        col[:, 3] = A(k).reshape(-1)
        self.parts.append((p, np.float32(n), np.float32(uv).reshape(-1, 2), col, f + self.count))
        self.count += len(p)

    def quad(self, a, b, d, e, c, k=0, uv=uvrect, n=None):
        p = np.array([a, b, d, e])
        nn = norm(np.cross(p[1] - p[0], p[3] - p[0])) if n is None else n
        self.add(p, qface, c, k, nn, uv)

    def tri(self, a, b, d, c, k=0):
        p = np.array([a, b, d])
        n = norm(np.cross(p[1] - p[0], p[2] - p[0]))
        self.add(p, [[0, 1, 2]], c, k, n)

    def box(self, p, d, c, k=1, R=None, noise=0, grain=None):
        d = np.asarray(d)
        v = bp * d
        i = d.argmax() if grain is None else grain
        au = v[:, i] * 0.443 + rnd(-0.3, 0.7)
        av = v[:, (i + 1) % 3] * 0.71 + v[:, (i + 2) % 3] * 0.53 + rnd(0, 1.0)
        u = np.stack([au, av], axis=1)
        if R is None:
            self.add(v + p, bf, c, k, bn, u)
        else:
            self.add(v @ R.T + p, bf, c, k, bn @ R.T, u)

    def beam(self, a, b, w, h, c=oak, k=1, axis=up):
        a = A(a)
        b = A(b)
        x = norm(b - a)
        if abs(x @ axis) > 0.999:
            axis = eye[1]
        y = norm(np.cross(axis, x))
        z = np.cross(x, y)
        self.box((a + b) * 0.5, [np.linalg.norm(b - a), w, h], c, k, np.stack([x, y, z], axis=1))

    def grid(self, p, c, k=1, loop=False, rev=False, n=None, uv=None):
        f = cell_faces(*p.shape[:2], loop)
        if rev:
            f = f[:, ::-1]
        self.add(p, f, c, k, n, uv)

    def lathe(self, p, profile, c, k=0, seg=12, R=None, scale=1.0):
        a = np.arange(seg)[None, :] * (tau / seg)
        z, rr = np.asarray(profile).T
        ra = np.maximum(rr[:, None], 0.0001)
        v = np.stack([ra * np.cos(a), ra * np.sin(a), z[:, None] + a * 0], axis=2) * scale
        if R is not None:
            v = v @ R.T
        self.grid(v + p, c, k, True)

    def tube(self, pts, rad, c=oak, k=1, seg=7, axis=up, cap=True):
        p = A(pts)
        v = norm(np.gradient(p, axis=0))
        if np.max(abs(v @ axis)) > 0.995:
            axis = eye[np.argmin(abs(v).max(0))]
        x = norm(np.cross(axis, v))
        y = np.cross(v, x)
        a = np.arange(seg)[None, :, None] * tau / seg
        q = x[:, None, :] * np.cos(a) + y[:, None, :] * np.sin(a)
        pos = p[:, None] + q * A(rad).reshape(-1, 1, 1)
        f = cell_faces(len(p), seg, True)
        self.add(pos, f, c, k, q)
        if cap:
            idx = np.arange(1, seg - 1)
            fc = np.stack((idx * 0, idx, idx + 1), 1)
            self.add(pos[0], fc[:, ::-1], tint(c, 0.87), k, -v[0])
            self.add(pos[-1], fc, tint(c, 0.98), k, v[-1])

    def orb(self, p, rad, c, k=0, mer=9, seg=6, R=None):
        v, f = sphere(mer, seg)
        q = v * rad
        n = norm(v / rad)
        if R is not None:
            q = q @ R.T
            n = n @ R.T
        self.add(q + p, f, c, k, n, uv=(0.0, 0.0))

    def drop(self, p, w, d, h, c=snow, k=2, seg=8):
        self.orb(p, (w * 0.5, d * 0.5, h * 0.5), c, k, seg, 4)

    def include(self, other, p=(0, 0, 0), R=eye, scale=1.0):
        if not other.count:
            return
        # Face indices refer to the full mesh, even while the vertex buffers are separate.
        v, n, uv, col, f = other.consolidate()
        self.add((v * scale) @ R.T + p, f, col[:, :3], col[:, 3], norm((n / scale) @ R.T), uv)

    def consolidate(self):
        if len(self.parts) > 1:
            self.parts = [tuple(np.concatenate(x, axis=0) for x in zip(*self.parts))]
        assert not self.parts[0][-1].size or self.parts[0][-1].max() < self.count, self.name
        return self.parts[0]


def fromfilm():
    with np.load(W / "mill.npz") as data:
        for key in ["fence", "stove", "nose", "chest", "earA", "earB", "eyes"]:
            p, n, c, k, f = [data[key + a] for a in "pncmf"]
            isDeer = key in ("eyes", "earA", "earB", "nose", "chest")
            if key == "stove":
                # Keep the glazed aperture and masonry face. The flue is recessed in the wall.
                p[:, 0] = np.sign(p[:, 0]) * (
                    np.minimum(abs(p[:, 0]), 1.034) + 0.231 * np.maximum(0.0, abs(p[:, 0]) - 1.034)
                )
                p[:, 1] = p[:, 1].clip(max=0.13) + 0.106 * np.maximum(0.0, p[:, 1] - 0.13)
            if key == "fence":
                c[k == 1] *= 1.54
            if isDeer:
                c[k == 11] = np.minimum(c[k == 11] * 1.08, 1.0)
                if key == "chest":
                    p[:, 1] += 0.182 * smooth((-p[:, 2] - 0.146) / 0.322)
            b = Piece(key, "Reindeer" if isDeer else "Workshop fittings", animated=isDeer)
            b.add(p, f, c, k, n)


def rect(x, y, w, h):
    return uvrect * [w, h] + [x, y]


# Section helpers keep lights and collision hulls in the same frame as the meshes.
class Site:
    def __init__(self, p, yaw=0):
        self.p = A(p)
        self.a = yaw
        self.r = rz(yaw)

    def pt(self, x=0, y=0, z=0):
        return self.p + self.r @ A([x, y, z])

    def loc(self, p):
        return self.p + self.r @ p

    def put(self, name, p=(0, 0, 0), yaw=0, s=1, pitch=0, roll=0):
        place(name, self.loc(p), self.a + yaw, s, pitch, roll)

    def wall(self, x, y, w, d, a=0):
        wall(self.pt(x, y), w, d, a + self.a)

    def lamp(self, p, warm=1.0, rad=3.6, size=1.15, s=1.0):
        self.put("fixture", p, 0, s)
        self.put("Lantern panes", p, 0, s)
        source(self.loc(p), warm, rad)
        glow(self.loc(p), size, "ffb35a", 0.6)

    def light(self, p, energy, rad, c="ffae59"):
        source(self.loc(p), energy, rad, c)

    def hotspot(self, key, p, reach, eyept, offset=0):
        activity(key, self.loc(p), reach, self.loc(eyept), self.a + offset)
