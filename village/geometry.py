"""Move the village mesh between Blender's binary layout and an XZ archive."""

import argparse
import lzma
from pathlib import Path
from shutil import copyfileobj
from tempfile import TemporaryDirectory

HOME = Path(__file__).resolve().parent


def geometry(folder=HOME, *, pack=False):
    raw = folder / "world.raw"
    archive = folder / "world.raw.xz"
    if not pack and raw.exists():
        return raw
    target = archive if pack else raw
    with TemporaryDirectory(dir=folder, prefix=".scene-") as directory:
        staged = Path(directory) / target.name
        if pack:
            with raw.open("rb") as source, lzma.open(staged, "wb", preset=2) as output:
                copyfileobj(source, output, length=1024 * 1024)
        else:
            with lzma.open(archive, "rb") as source, staged.open("wb") as output:
                copyfileobj(source, output, length=1024 * 1024)
        staged.replace(target)
    return target


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", action="store_true", help="Replace the archive with the current mesh")
    print(geometry(pack=parser.parse_args().pack).name)
