"""Cycles diffuse interreflection on the irregular snow and stone receiver."""

import sys
import time
import numpy as np
from pathlib import Path


def cast(scene, world, folder):
    import bpy

    arg = sys.argv.index("indirect")
    size = int(sys.argv[arg + 1]) if len(sys.argv) > arg + 1 else 768
    samples = int(sys.argv[arg + 2]) if len(sys.argv) > arg + 2 else 64
    floor = bpy.data.objects["Footpaths"]
    animated = {a[0] + " / " for a in world["artisans"]}
    for ob in scene.objects:
        ob.select_set(False)
        # Exclude models that are placed by the animation pass. Hinges stay shut
        # while the diffuse light from the windows is integrated on the path.
        if ob.get("Action") and not ob.name.startswith("Door / "):
            ob.hide_render = True
        if ob.name.startswith(tuple(animated)) or ob.name.startswith(
            (
                "Bottega /",
                "Nora ",
                "Timo ",
                "Timberline ",
                "Beyond the wood",
                "Granite divide",
                "The far north",
                "Sleigh",
                "Snowshoe",
                "Copper tail",
                "Express",
                "Carriage",
                "Journeyman",
            )
        ):
            ob.hide_render = True
    floor.select_set(True)
    ctx = bpy.context
    ctx.view_layer.objects.active = floor
    data = floor.data
    tex = bpy.data.images.new(
        "Polar dusk", width=size, height=size, alpha=False, float_buffer=True, is_data=True
    )
    tex.colorspace_settings.name = "Non-Color"
    for m in data.materials:
        t = m.node_tree
        n = t.nodes.new("ShaderNodeTexImage")
        n.image = tex
        t.nodes.active = n
        n.select = True
    uv = data.uv_layers.new(name="Incident light")
    f = np.zeros(len(data.loops), dtype="i")
    data.loops.foreach_get("vertex_index", f)
    p = np.zeros((len(data.vertices), 3), dtype="f")
    data.vertices.foreach_get("co", p.ravel())
    uv.data.foreach_set("uv", (p[f, :2] / (2.0 * world["meta"]["extent"]) + 0.5).astype("f").ravel())
    data.uv_layers.active = uv
    data.uv_layers["Grain"].active_render = True
    scene.cycles.samples = samples
    scene.cycles.device = "CPU"
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 1
    scene.cycles.transparent_max_bounces = 5
    scene.cycles.sample_clamp_indirect = 1.5
    scene.cycles.use_denoising = False
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 7
    scene.render.bake.margin = 1
    ctx.view_layer.update()
    print("Diffuse light paths", size, samples, flush=True)
    start = time.monotonic()
    answer = bpy.ops.object.bake(
        type="DIFFUSE", pass_filter={"INDIRECT"}, use_clear=True, uv_layer=uv.name, margin=1
    )
    if "FINISHED" not in answer:
        raise RuntimeError(answer)
    pixels = np.empty((size, size, 4), "f")
    tex.pixels.foreach_get(pixels.ravel())
    colors = pixels[:, :, :3]
    assert np.isfinite(colors).all() and colors.max() > 0.005
    print(
        "Irradiance",
        np.percentile(colors, [0, 20, 50, 80, 95, 99, 100], axis=(0, 1)),
        time.monotonic() - start,
        flush=True,
    )
    np.save(folder / "indirect.npy", colors)


def output(folder):
    from scipy.ndimage import gaussian_filter, median_filter
    from PIL import Image

    colors = np.load(folder / "indirect.npy")
    med = median_filter(colors, size=(3, 3, 1), mode="nearest")
    colors = np.minimum(colors, 2.1 * med + 0.037)
    radiance = (
        gaussian_filter(colors, (1.17, 1.17, 0.0)) * 0.584
        + gaussian_filter(colors, (3.26, 3.26, 0.0)) * 0.416
    )
    q = np.uint8(np.round(np.sqrt(np.clip(radiance[::-1], 0.0, 1.0)) * 255))
    # The alpha channel is a separate direct projection through measured sashes.
    import json
    from math import cos, sin

    world = json.loads((folder / "world.json").read_text())
    size = len(q)
    edge = world["meta"]["extent"]
    axis = ((np.arange(size) + 0.5) / size - 0.5) * edge * 2.0
    x, y = np.meshgrid(axis, axis)
    field = np.zeros_like(x)

    def ease(t):
        t = np.clip(t, 0.0, 1.0)
        return t * t * (3.0 - 2.0 * t)

    for cx, cy, z, a, w, h, n, lit, style, deep in world["windows"]:
        if z > 2.75 or lit < 0.211:
            continue
        region = (abs(x - cx) < 6.5) & (abs(y - cy) < 6.5)
        dx = x[region] - cx
        dy = y[region] - cy
        depth = dx * sin(a) - dy * cos(a)
        reach = 1.48 if deep else 1.07
        f = reach / (reach + np.maximum(0.0, depth))
        u = 0.5 + (dx * cos(a) + dy * sin(a)) * f / w
        v = 0.5 + ((z + 0.382 * h) * (1.0 - f) - z + 0.07 * f) / h
        blur = 0.024 + 0.016 * depth
        profile = ease(np.minimum(u, 1.0 - u) / blur + 0.5) * ease(np.minimum(v, 1.0 - v) / blur + 0.5)
        barX = ease((abs((u * n + 0.5) % 1.0 - 0.5) - 0.034) / np.maximum(0.031, blur * n) + 0.5)
        barZ = ease((abs((3.0 * v + 0.5) % 1.0 - 0.5) - 0.037) / np.maximum(0.031, blur * 3.0) + 0.5)
        field[region] += (
            np.minimum(1.0, lit)
            * profile
            * (0.22 + 0.78 * barX * barZ)
            * ease(depth * 2.0)
            * ease((6.31 - depth) * 0.3)
            / (1.0 + 0.081 * depth**2)
        )
    projected = np.uint8(np.round(np.clip(gaussian_filter(field, 0.376) * 1.57, 0.0, 1.0)[::-1] * 255))
    Image.fromarray(np.dstack((q, projected))).save(folder / "maps" / "alpenglow.png")


if __name__ == "__main__":
    output(Path(__file__).parent.resolve())
