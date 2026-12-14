import base64, json, sys, subprocess, hashlib
from pathlib import Path

w = Path(__file__).parent.resolve()
from PIL import Image
from geometry import geometry
from sampling import pocket


def packed(path):
    return base64.b64encode(Path(path).read_bytes()).decode("ascii")


def data(path, mime):
    return "data:" + mime + ";base64," + packed(path)


def newer(inp, out):
    return not out.exists() or inp.stat().st_mtime > out.stat().st_mtime


def compile():
    dest = w / "app.js"
    subprocess.run(
        [
            "bun",
            "build",
            "./walk.js",
            "--format",
            "iife",
            "--target",
            "browser",
            "--define",
            "LOCAL_INSPECTION=" + ("true" if "--inspect" in sys.argv else "false"),
            "--minify",
            "--loader",
            ".vert:text",
            "--loader",
            ".frag:text",
            "--outfile",
            str(dest),
        ],
        cwd=w,
        check=True,
    )
    raw = geometry(w)
    from packet import package

    world = json.loads((w / "world.json").read_text())
    payload = {"world": world, "mesh": package(world, raw.read_bytes()), "maps": {}}
    payload["sizes"] = pocket
    payload["hearth"] = dict(
        json.loads((w / "maps/hearth.json").read_text()), data=packed(w / "maps/hearth.deflate")
    )
    for n in (
        "escarpment",
        "embers",
        "twill",
        "glaze",
        "alloy",
        "shale",
        "pastry",
        "sprays",
        "larch",
        "leaves",
        "porphyry",
        "heartwood",
        "frost",
        "rime",
        "aging",
        "leaves.en",
        "clearice",
    ):
        p = w / "maps" / (n + ".png")
        dest2 = p.with_suffix(".webp")
        if newer(p, dest2):
            Image.open(p).save(
                dest2, quality=95 if n not in ["leaves", "leaves.en", "sprays"] else 90, method=5
            )
        payload["maps"][n] = data(dest2, "image/webp")
    payload["maps"]["alpenglow"] = data(w / "maps" / "alpenglow.png", "image/png")
    illumination = w / "penumbra.json"
    if illumination.exists():
        manifest = json.loads(illumination.read_text())
        signature = hashlib.sha256(raw.read_bytes() + (w / "world.json").read_bytes()).hexdigest()
        if manifest["signature"] == signature:
            payload["light"] = {
                "records": manifest["records"],
                "uv": packed(w / "penumbra.deflate"),
                "field": data(w / "maps" / "penumbra.webp", "image/webp"),
            }
            print("Static illumination", manifest["width"], manifest["samples"])
        elif "--inspect" not in sys.argv:
            raise RuntimeError("Run sunbox.py to refresh the static illumination data")
        else:
            print("The atlas does not match this mesh. Dynamic lights only.")
    gallery = w / "lamp.json"
    if gallery.exists():
        manifest = json.loads(gallery.read_text())
        if (
            manifest["signature"]
            == hashlib.sha256(raw.read_bytes() + (w / "world.json").read_bytes()).hexdigest()
        ):
            payload["ceiling"] = {
                "uv": packed(w / "lamp.deflate"),
                "field": data(w / "maps" / "lamp.webp", "image/webp"),
                "records": manifest["records"],
            }
        elif "--inspect" not in sys.argv:
            raise RuntimeError("Run lampmaps.py to refresh the interiors")
    for name, p, mime in [
        ("film", "reflection.mp4", "video/mp4"),
        ("foley", "reflection.m4a", "audio/mp4"),
        ("music", "Voci/Noel.mp3", "audio/mpeg"),
        ("score", "promenade.mp3", "audio/mpeg"),
        ("winterletter", "winterletter.mp3", "audio/mpeg"),
    ]:
        if (w / p).exists():
            payload[name] = data(w / p, mime)
    from phonetics import make, CUTS, ENGLISH
    from piazza import recordings

    payload["voices"] = {}
    for lang, folder, cuts in [("it", w / "Voci", CUTS), ("en", w / "Voci" / "en", ENGLISH)]:
        source = folder / "takes.json"
        if any(
            newer(path, source) for path in [w / "phonetics.py", *(folder / (v + ".mp3") for v in cuts)]
        ):
            make(folder, cuts)
        takes = json.loads(source.read_text())
        for record in takes:
            record["src"] = packed(folder / (record["name"] + ".mp3"))
            if record["seconds"] <= record["cues"][-2]:
                raise ValueError(record["name"])
        payload["voices"][lang] = {"takes": takes, "piazza": recordings(folder)}

    def dialogue_keys(lang):
        return {actor: sorted(lines) for actor, lines in payload["voices"][lang]["piazza"].items()}

    if dialogue_keys("it") != dialogue_keys("en"):
        raise ValueError("Check the dialogue indexes in both languages")
    pictures = ["santa", "nora.it", "nora.en", "timo.it", "timo.en"]
    payload["pictures"] = {name: data(w / "maps" / (name + ".webp"), "image/webp") for name in pictures}
    room = (w / "soundroom.html").read_text()
    css = (w / "visit.css").read_text() + "\n" + (w / "soundroom.css").read_text()
    template = (w / "page.html").read_text().replace("<!--LISTENING-->", room)
    vendor = w / "vendor" / "three"
    license = (vendor / "LICENSE").read_text(encoding="utf-8")
    license += "\nfflate\n" + (vendor / "fflate.LICENSE").read_text(encoding="utf-8")

    def bundle(document, packedData, script, file, notices=""):
        html = (
            document.replace("/*DESIGN*/", css)
            .replace("/*NOTICE*/", notices)
            .replace("/*SCRIPT*/", script.read_text().replace("</script", "<\\/script"))
            .replace("PACKAGE", json.dumps(packedData, separators=(",", ":"), ensure_ascii=False))
        )
        out = w / file
        from tempfile import TemporaryDirectory

        with TemporaryDirectory(dir=w, prefix=".press-") as directory:
            copy = Path(directory) / file
            copy.write_text(html, encoding="utf-8")
            copy.replace(out)
        print(file, round(out.stat().st_size / 1e6, 2), "MB")

    bundle(template, payload, dest, "visit.html", "/*\n" + license + "\n*/")
    if "--web" in sys.argv:
        from delivery import write_site

        write_site(w, template, css, license, dest, payload)
    player = w / "list.js"
    subprocess.run(
        [
            "bun",
            "build",
            "./stagebook.js",
            "--format",
            "iife",
            "--target",
            "browser",
            "--minify",
            "--outfile",
            str(player),
        ],
        cwd=w,
        check=True,
    )
    head = (
        template[: template.index('<canvas id="village"')]
        .replace("welcome loading", "simpleView")
        .replace("La Vigilia · Fuoco e neve", "La Vigilia · Le voci")
        .replace("Christmas Eve · Fire and Snow", "Christmas Eve · The voices")
    )
    foot = template[template.index('<script id="data"') :]
    playerPage = (
        head
        + room
        + '<noscript>Attiva JavaScript per ascoltare le voci.<br><span lang="en">Enable JavaScript to listen to the voices.</span></noscript>'
        + foot
    )
    for voice in payload["voices"].values():
        for take in voice["takes"]:
            take.pop("curve")
        for actor in voice["piazza"].values():
            for cue in actor.values():
                cue.pop("motion")
    bundle(playerPage, {key: payload[key] for key in ["voices", "pictures"]}, player, "voices.html")


compile()
