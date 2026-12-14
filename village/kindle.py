"""Pack a periodic run of the buoyancy solver into rows and a Cycles slice atlas."""

import json
from pathlib import Path
import zlib, subprocess, tempfile
import numpy as np
from PIL import Image

W = Path(__file__).resolve().parent
X, Y, Z, F, SEAM = 144, 60, 120, 168, 18


def mask_rows(f, b):
    # A row address is a 16-bit index followed by the starting column and run length.
    a = f.reshape(-1, X)
    live = np.flatnonzero(a.max(1))
    first = (a[live] > 0).argmax(1)
    last = X - (a[live, ::-1] > 0).argmax(1)
    for i, x, y in zip(live, first, last):
        b.extend((int(i % 256), int(i // 256), int(x), int(y - x)))
        b.extend(a[i, x:y].tobytes())


def encode(path):
    data = np.memmap(path, dtype="u1", mode="r", shape=(F + SEAM, Z, Y, X))
    b = bytearray()
    frames = []
    slabs = np.empty((F, Y // 2, X // 2 * Z // 2), "u1")
    xaxis = np.linspace(-0.63, 0.63, X)
    zaxis = np.linspace(0, 1.05, Z)
    for i in range(F):
        v = data[SEAM + i].astype("f")
        if i >= F - SEAM:
            u = (i - F + SEAM + 0.5) / SEAM
            w = u * u * (3 - 2 * u)
            v = v * (1 - w) + w * data[i - F + SEAM]
        # Use the radiant mass and centroid to track the light in the room.
        fuel = (np.maximum(v / 255 - 0.225, 0) ** 1.43).sum(1)
        lum = fuel.sum()
        x = fuel.sum(0) @ xaxis / lum
        z = fuel.sum(1) @ zaxis / lum
        frames.append([len(b), round(float(lum), 1), round(float(x), 6), round(float(z), 6)])
        mask_rows(np.uint8(np.round(v / 8.226) * 8), b)
        a = v.reshape(Z // 2, 2, Y // 2, 2, X // 2, 2).mean((1, 3, 5))
        slabs[i] = a.transpose(1, 0, 2).reshape(Y // 2, -1)
    values = np.array(frames)[:, 1:]
    mean = values.mean(0)
    for i, line in enumerate(frames):
        power, x, z = sum(values[(i + j) % F] * (3 - abs(j)) / 9 for j in range(-2, 3))
        line[1:] = [round(float(a), 6) for a in [power / mean[0], x - mean[1], z - mean[2]]]
    out = W / "maps"
    (out / "hearth.deflate").write_bytes(zlib.compress(b, 8))
    (out / "hearth.json").write_text(
        json.dumps(
            {"size": [X, Y, Z], "frames": frames, "length": len(b), "rate": 30}, separators=(",", ":")
        )
    )
    Image.fromarray(slabs.reshape(-1, slabs.shape[-1])[::-1]).save(out / "convection.png")
    print("Volume", len(frames), len(b), (out / "hearth.deflate").stat().st_size, mean)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        exe = Path(folder) / "cinders"
        raw = Path(folder) / "burn"
        subprocess.run(["clang++", "-std=c++17", "-O3", str(W / "cinders.cpp"), "-o", str(exe)], check=True)
        subprocess.run([str(exe), str(raw), str(F + SEAM)], check=True)
        encode(raw)
