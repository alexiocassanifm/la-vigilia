"""Lossless mesh transport. Blocks end on object boundaries."""

from pathlib import Path
import base64, zlib
import numpy as np


def align(n):
    return (n + 3) // 4 * 4


def layout(record):
    name, n, indices = record[:3]
    return (
        ("<u2", 3, n),
        ("u1", 3, n),
        ("u1", 4, n),
        ("<u2", 2, n),
        ("<u2" if n < 65536 else "<u4", 1, indices),
    )


def transform(source, record, backwards=False):
    at = record[-1]
    result = bytearray()
    for i, (dtype, m, n) in enumerate(layout(record)):
        unit = np.dtype(dtype).itemsize
        length = unit * m * n
        if i == 2:
            # The palette index and RGB repeat along runs of a single material.
            result.extend(source[at : at + length])
        elif backwards:
            planes = np.frombuffer(source, "u1", length, at).reshape(unit * m, n)
            signs = np.ascontiguousarray(planes.T).view(dtype).reshape(n, m)
            delta = (signs >> 1) ^ np.negative(signs & 1)
            result.extend(np.cumsum(delta, axis=0, dtype=dtype).tobytes())
        else:
            samples = np.frombuffer(source, dtype, n * m, at).reshape(n, m)
            delta = np.diff(samples, axis=0, prepend=np.zeros((1, m), dtype=dtype))
            signs = (delta << 1) ^ np.negative(delta >> (8 * unit - 1))
            result.extend(signs.view("u1").reshape(n, unit * m).T.tobytes())
        result.extend(bytes(align(length) - length))
        at += align(length)
    return result


def segments(world, raw):
    first = world["assets"][0][-1]
    assert first == world["meta"]["n"] ** 2 * 4
    group = bytearray(raw[:first])
    start = 0
    for part in world["assets"]:
        assert part[-1] == start + len(group)
        if len(group) >= 4194304:
            yield start, group
            start = part[-1]
            group = bytearray()
        group.extend(transform(raw, part))
    assert start + len(group) == len(raw)
    yield start, group


def package(world, source):
    rows = []
    for offset, block in segments(world, source):
        stream = zlib.compress(block, 6)
        rows.append([offset, len(block), base64.b64encode(stream).decode("ascii")])
    return rows


def unpack(world, rows):
    data = bytearray()
    for start, length, block in rows:
        assert start == len(data)
        raw = zlib.decompress(base64.b64decode(block, validate=True))
        assert len(raw) == length
        data.extend(raw)
    result = bytearray(data[: world["assets"][0][-1]])
    for entry in world["assets"]:
        assert len(result) == entry[-1]
        result.extend(transform(data, entry, True))
    assert len(result) == len(data)
    return result


if __name__ == "__main__":
    import json

    home = Path(__file__).parent
    original = (home / "world.raw").read_bytes()
    world = json.loads((home / "world.json").read_text())
    rows = package(world, original)
    assert unpack(world, rows) == original
    print(len(rows), max(r[1] for r in rows), sum(len(r[-1]) for r in rows))
