"""Spatial sampling for the display and pocket editions of the village."""

from io import BytesIO
import zlib
import numpy as np
from PIL import Image


pocket = {
    "heartwood": [1536, 1024],
    "porphyry": [1024, 1024],
    "leaves": [1536, 1824],
    "leaves.en": [1536, 1824],
    "twill": [768, 768],
    "alloy": [768, 768],
    "shale": [768, 768],
    "embers": [768, 768],
    "aging": [768, 768],
    "clearice": [768, 768],
    "rime": [1024, 1024],
    "escarpment": [2048, 384],
    "alpenglow": [864, 864],
    "sprays": [1024, 1024],
    "light-field": [2048, 2048],
    "ceiling-field": [1792, 1792],
}


def plate(source, name, size):
    raw = BytesIO()
    with Image.open(BytesIO(source)) as im:
        # Atlas texels live next to independent UV charts. An area filter
        # keeps contributions inside their two by two footprint.
        kernel = Image.Resampling.BOX if name.endswith("-field") else Image.Resampling.LANCZOS
        target = im.resize(size, kernel)
        if name == "alpenglow":
            target.save(raw, "PNG", compress_level=6)
        else:
            target.save(raw, "WEBP", quality=94 if name.endswith("-field") else 91, method=5)
    return raw.getvalue()


def lane(a, axis):
    # Integrate each pair of target voxels over three source voxels. The
    # common middle sample contributes equally to both sides of the pair.
    data = np.moveaxis(a, axis, -1)
    left, middle, right = data[..., 0::3], data[..., 1::3], data[..., 2::3]
    b = np.empty((*left.shape[:-1], left.shape[-1] * 2), dtype=np.uint16)
    b[..., 0::2] = left + left + middle
    b[..., 1::2] = right + right + middle
    return np.moveaxis(b, -1, axis)


def cinder_index(a, out):
    flat = np.ascontiguousarray(a).reshape(-1, a.shape[-1])
    live = np.flatnonzero(flat.max(1))
    first = (flat[live] > 0).argmax(1)
    last = a.shape[-1] - (flat[live, ::-1] > 0).argmax(1)
    for i, start, end in zip(live, first, last):
        out.extend((i & 255, i >> 8, start, end - start))
        out.extend(flat[i, start:end].tobytes())


def air(source, meta):
    x, y, z = meta["size"]
    assert x % 3 == y % 3 == z % 3 == 0
    values = zlib.decompress(source)
    assert len(values) == meta["length"]
    table = meta["frames"]
    out = bytearray()
    slices = []
    volume = np.zeros((z * y, x), dtype=np.uint8)
    for k, (offset, *light) in enumerate(table):
        end = table[k + 1][0] if k + 1 < len(table) else len(values)
        volume.fill(0)
        while offset < end:
            lo, hi, start, n = values[offset : offset + 4]
            offset += 4
            row = lo + hi * 256
            volume[row, start : start + n] = np.frombuffer(values, np.uint8, n, offset)
            offset += n
        assert offset == end
        a = volume.reshape(z, y, x).astype(np.uint16)
        # Keep every time step and the original flame centroid. Requantize
        # density after integrating all three dimensions, including the edges.
        for axis in (2, 1, 0):
            a = lane(a, axis)
        a = (((a + 108) // 216) * 8).astype(np.uint8)
        slices.append([len(out), *light])
        cinder_index(a, out)
    size = [2 * c // 3 for c in (x, y, z)]
    return zlib.compress(out, 8), dict(size=size, frames=slices, length=len(out), rate=meta["rate"])
