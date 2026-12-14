"""Bundle the same interactive scene for a static HTTP directory."""

import base64
import hashlib
import json
import zlib
from pathlib import Path
from sampling import plate, air
from zipfile import ZipFile, ZIP_DEFLATED


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def write_site(home, template, css, notices, script, payload):
    root = home / "site"
    media = root / "media"
    media.mkdir(parents=True, exist_ok=True)
    entries = []
    catalog = []

    def resource(name, extension, raw, key=None):
        digest = hashlib.sha256(raw).hexdigest()[:16]
        href = f"media/{name}.{digest}.{extension}"
        (root / href).write_bytes(raw)
        entries.append(href)
        if key is not None:
            catalog.append([key, href, len(raw)])
        return href

    def packed(name, value, key):
        head, base = value.split(",", 1) if value.startswith("data:") else ("", value)
        ext = {
            "image/png": "png",
            "image/webp": "webp",
            "audio/mpeg": "mp3",
            "audio/mp4": "m4a",
            "video/mp4": "mp4",
        }.get(head[5:].split(";")[0], "bin")
        return resource(name, ext, base64.b64decode(base, validate=True), key)

    player = resource("village", "js", ("/*\n" + notices + "\n*/\n").encode() + script.read_bytes())
    # The voice player has a separate route and need not request any geometry.
    resource(
        "recordings",
        "bin",
        zlib.compress(encode({name: payload[name] for name in ("voices", "pictures")}), 9),
        "voices",
    )
    scene = {
        k: v
        for k, v in payload.items()
        if k
        not in (
            "voices",
            "pictures",
            "film",
            "score",
            "winterletter",
            "music",
            "foley",
            "maps",
            "mesh",
            "hearth",
            "light",
            "ceiling",
        )
    }
    scene["maps"] = {}
    scene["mesh"] = []
    for i, (start, length, stream) in enumerate(payload["mesh"]):
        scene["mesh"].append([start, length, None])
        packed(f"village-{i:02}", stream, ["mesh", i, 2])
    for name in ("hearth", "light", "ceiling"):
        if name not in payload:
            continue
        scene[name] = {}
        for prop, value in payload[name].items():
            if prop in ("uv", "field", "data"):
                packed(name + "-" + prop, value, [name, prop])
            else:
                scene[name][prop] = value
    for name, value in payload["maps"].items():
        packed(name, value, ["maps", name])
    for name in ("music", "foley"):
        if name in payload:
            packed(name, payload[name], [name])
    if "winterletter" in payload:
        packed("winterletter", payload["winterletter"], ["winterletter"])
    if "score" in payload:
        packed("promenade", payload["score"], ["score"])
    if "film" in payload:
        scene["film"] = packed("reflection", payload["film"], None)
    resource("scene", "bin", zlib.compress(encode(scene), 9), "scene")
    catalog.insert(1, catalog.pop())
    variants = []
    fire = None
    for i, (key, path, _) in enumerate(catalog):
        if not isinstance(key, list):
            continue
        slot = key[-1] if key[0] == "maps" else "-".join(map(str, key))
        if slot == "hearth-data":
            raw, fire = air((root / path).read_bytes(), scene["hearth"])
        elif slot in payload["sizes"]:
            raw = plate((root / path).read_bytes(), slot, payload["sizes"][slot])
        else:
            continue
        version = resource(slot + "-pocket", path.split(".")[-1], raw)
        variants.append([i, version, len(raw)])
    editions = {"resources": catalog, "pocket": dict(files=variants, hearth=fire)}
    sizes = [row[-1] for row in catalog]
    print("Display", sum(sizes), "bytes")
    for i, _, n in variants:
        sizes[i] = n
    print("Pocket", sum(sizes), "bytes")
    if (home / "maps/arrival.webp").is_file():
        picture = resource("arrival", "webp", (home / "maps/arrival.webp").read_bytes())
        css += (
            "\n.loading #fade{background:linear-gradient(180deg,#07152d77,#14233922 47%,#07122599),url("
            + picture
            + ") center center/cover no-repeat #162034;}"
        )
    html = (
        template.replace("script-src 'unsafe-inline'", "script-src 'self'")
        .replace("connect-src 'none'", "connect-src 'self'")
        .replace("media-src data: blob:", "media-src 'self' data: blob:")
        .replace("img-src data: blob:", "img-src 'self' data: blob:")
        .replace("/*DESIGN*/", css)
        .replace("PACKAGE", encode(editions).decode())
        .replace("<script>/*NOTICE*/\n/*SCRIPT*/</script>", f'<script src="{player}"></script>')
    )
    assert "/*SCRIPT*/" not in html and "script-src 'self'" in html
    (root / "index.html").write_text(html, encoding="utf-8")
    entries.append("index.html")
    with ZipFile(home / "site.zip", "w", compression=ZIP_DEFLATED, compresslevel=5) as z:
        for href in sorted(entries):
            z.write(root / href, href)
    print(
        "Web", len(entries), "files", round(sum((root / p).stat().st_size for p in entries) / 1e6, 2), "MB"
    )
