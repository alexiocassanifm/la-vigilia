import numpy as np
from math import *
from mathutils import Vector
import bpy as B

D = B.data


def dome(coll):
    g = coll("Winter sky")

    def sky_mesh(name, p, idx, colors):
        mesh = D.meshes.new(name)
        mesh.from_pydata(np.asarray(p).reshape(-1, 3).tolist(), [], np.asarray(idx, dtype="i").tolist())
        mesh.update()
        attr = mesh.color_attributes.new(name="Radiance", domain="POINT", type="FLOAT_COLOR")
        data = np.asarray(colors).reshape(-1, 3)
        attr.data.foreach_set(
            "color", np.ascontiguousarray(np.c_[data, np.ones(len(data))], dtype="f").ravel()
        )
        sh = D.materials.new(name)
        sh.use_nodes = True
        t = sh.node_tree
        t.nodes.clear()
        v = t.nodes.new("ShaderNodeVertexColor")
        v.layer_name = "Radiance"
        v.location = (-450, 10)
        e = t.nodes.new("ShaderNodeEmission")
        e.location = (-192, 10)
        o = t.nodes.new("ShaderNodeOutputMaterial")
        o.location = (100, 10)
        t.links.new(v.outputs["Color"], e.inputs[0])
        t.links.new(e.outputs[0], o.inputs["Surface"])
        mesh.materials.append(sh)
        ob = D.objects.new(name, mesh)
        g.objects.link(ob)
        ob.visible_diffuse = False
        ob.visible_shadow = False
        ob.visible_volume_scatter = False
        ob.hide_select = True
        return ob

    origin = np.array([0.0, -17.44, 1.681])
    cols = 384
    rows = 91
    a = np.linspace(0, 2 * pi, cols, endpoint=False)[None, :]
    e = np.linspace(-0.21, pi * 0.5, rows)[:, None]
    x = np.sin(a) * np.cos(e)
    y = np.cos(a) * np.cos(e)
    z = np.sin(e) + a * 0
    p = np.stack([x, y, z], -1)
    moon = np.array([0.493, 0.949, 0.461])
    moon /= np.linalg.norm(moon)
    l = np.linalg.norm(p - moon, axis=-1)[..., None]
    h = np.exp(-np.maximum(z[..., None], 0) * 4.48)
    seed = np.random.default_rng(907)
    cloud = np.zeros_like(z)
    for k in range(7):
        density = 2.0**k
        for j in range(4):
            u, v, r = seed.normal(0.0, 1.0, 3)
            cloud += (
                np.cos((u * x + v * y + 2.7 * r * z) * 5.78 * density + seed.uniform(-pi, pi))
                * 0.191
                * density ** (-0.67)
            )
    sky = (1 - h) * [0.004, 0.009, 0.021] + h * [0.113, 0.164, 0.291]
    sky *= 1.0 + cloud[..., None] * 0.496
    sky += np.exp(-l * 5.832) * [0.094, 0.138, 0.192] + np.exp(-22 * l) * [0.339, 0.38, 0.451]
    lane = 0.421 + 0.105 * np.sin(a * 3) + 0.112 * np.sin(a + 0.7) + 0.035 * np.sin(a * 9)
    mask = np.exp(-np.abs(z - lane) * 14.31) * np.clip(
        0.67 + 0.212 * np.cos(5 * a) + 0.026 * np.sin(78 * a) + 0.103 * np.sin(53 * a), 0, 1
    )
    sky += mask[..., None] * [0.001, 0.003, 0.003]
    idx = np.arange(rows * cols).reshape(rows, cols)[:-1]
    near = np.roll(idx, -1, axis=1)
    faces = np.stack([idx, near, near + cols, idx + cols], axis=-1).reshape(-1, 4)
    sky_mesh("Blue hour sky", p * 256.0 + origin, faces, sky)
    rng = np.random.default_rng(411)
    samples = 3170
    dirs = rng.normal(size=(samples, 3))
    dirs = dirs / np.linalg.norm(dirs, axis=1, keepdims=True)
    dirs[:, 2] = abs(dirs[:, 2])
    u = np.cross(dirs, [0, 0, 1])
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    v = np.cross(dirs, u)
    size = rng.uniform(0.062, 0.204, (samples, 1))
    center = dirs * 245 + origin
    colour = np.array([0.652, 0.822, 1.0]) * rng.uniform(0.249, 1.633, (samples, 1))
    points = np.stack((center + v * size, center + u * size, center - v * size, center - u * size), 1)
    polys = np.arange(4 * samples).reshape(-1, 4)
    sky_mesh("Moon and stars", points, polys, np.repeat(colour, 4, 0))

    # A polar grid gives the limb a true circular silhouette at long focal lengths.
    across = np.cross(moon, [0.0, 0.0, 1.0])
    across /= np.linalg.norm(across)
    up = np.cross(across, moon)
    slices = 380
    radial = 128
    angle = np.linspace(0, tau, slices, endpoint=False)[None, :]
    radius = np.linspace(0.0001, 1.0, radial)[:, None]
    x = radius * np.cos(angle)
    y = radius * np.sin(angle)
    z = np.sqrt(np.clip(1.0 - radius**2, 0.0, 1.0))
    coords = x[..., None] * across + y[..., None] * up

    # The basalt fields and the higher terrain receive different illumination.
    def weathering():
        a = np.zeros_like(x)
        for k in range(7):
            f = 2.0**k
            for j in range(3):
                u, v, h = rng.normal(size=3)
                a += np.sin((x * u + y * v) * 7.89 * f + h * 5) * f ** (-0.545)
        return a

    soil = weathering()
    xx = x + 0.036 * weathering()
    yy = y + 0.036 * weathering()
    sea = np.zeros_like(x)
    for ax, ay, w, h in [
        (-0.42, 0.253, 0.373, 0.432),
        (-0.029, 0.412, 0.207, 0.183),
        (0.211, 0.136, 0.246, 0.195),
        (0.593, 0.337, 0.146, 0.125),
        (0.492, -0.114, 0.189, 0.223),
        (-0.294, -0.212, 0.194, 0.127),
    ]:
        k = ((xx - ax) / w) ** 2 + ((yy - ay) / h) ** 2
        sea += np.clip(1.71 - 1.42 * k, 0.0, 1.0)
    high = np.ones_like(x)
    for i in range(95):
        dx, dy = rng.uniform(-1, 1, 2)
        r = 0.014 + 0.052 * rng.random() ** 3
        cr = np.hypot((x - dx), (y - dy)) / r
        high += 0.358 * np.exp(-56 * (cr - 1.0) ** 2) - 0.213 * np.exp(-1.72 * cr**2)
    gain = (0.335 + 0.672 * np.clip(0.914 * z - 0.406 * x + 0.173 * y, 0.0, 1.0) ** 0.436) * high
    tone = np.maximum(0.331, 1.0 + 0.059 * soil) * (1.0 - 0.565 * np.minimum(sea, 1.0)) * gain
    ring = np.arange(radial * slices).reshape(radial, slices)[:-1]
    near = np.roll(ring, -1, 1)
    faces = np.stack([ring, ring + slices, near + slices, near], -1)
    luna = sky_mesh(
        "The winter moon", coords * 5.17, faces.reshape(-1, 4), tone[..., None] * [4.019, 3.669, 3.372]
    )
    luna.location = origin + moon * 245.0

    # A thin transparent additive curtain surrounds the valley, inside the
    # celestial sphere. Two independent swells move the folds in elevation.
    for layer in range(2):
        cols = 1536 if layer == 0 else 992
        tracks = np.array(
            [-0.112, -0.064, -0.037, -0.015, 0.009, 0.047, 0.093, 0.162, 0.241, 0.331, 0.463, 0.643]
        )
        a = np.linspace(0, 2 * pi, cols, endpoint=False)[None, :]
        v = tracks[:, None]
        phase = a + 0.394 + layer * 0.261
        energy = 0.684 + 0.221 * np.sin(a * 7.0 + 0.4 * layer) + 0.142 * np.cos(13.0 * phase + 0.612)
        ribs = (
            0.743 + 0.169 * np.sin(134.0 * a + 1.733 * np.sin(45.0 * phase)) + 0.443 * rng.random((1, cols))
        )
        stripes = 0.461 + 0.711 * rng.random((1, cols))
        glow = np.exp(-np.maximum(v, 0) * 7.462)
        edge = np.exp(-np.abs(v) * 23.27)
        low = np.clip((v + 0.078) / 0.116, 0.0, 1.0)
        fade = np.clip((tracks[-1] - v) * 4.0, 0.0, 1.0)
        low = low**2 * (3.0 - 2.0 * low)
        rays = (0.31 + 0.46 * stripes * ribs) * glow * low + 0.364 * edge
        weight = (1.0 - 0.629 * layer) * energy * rays * low**0.53 * fade
        weight *= 0.46 + 0.514 * (np.cos(a - 0.24) + 1) * 0.5
        hue = np.clip((v - 0.067) * 4.37, 0, 1)[..., None]
        tint = (1.0 - hue) * [0.042, 0.661, 0.473] + hue * [0.382, 0.161, 0.696]
        colors = weight[..., None] * tint
        colors[0] = 0

        def folds(t):
            r = phase + 0.187 * np.sin(t * 0.79 + 0.4)
            h = 0.493 + 0.119 * np.sin(r * 3 - 1.621 + t * 0.381) + 0.095 * np.cos(r * 5 + 1.3 - 0.42 * t)
            h += 0.032 * np.sin(8 * r + t + 2.0 * np.sin(3 * r - 0.68 * t)) + 0.015 * np.cos(
                18 * r - 0.61 * t + 1.09 * np.cos(7 * r + t)
            )
            elev = np.minimum(h + 0.103 * layer + v, 1.51)
            az = a + v * 0.176 + 0.049 * np.sin(4 * r + t) * v
            return np.stack((np.sin(az) * np.cos(elev), np.cos(az) * np.cos(elev), np.sin(elev)), -1) * (
                225.0 - 8.0 * layer
            )

        idx = np.arange(len(tracks) * cols).reshape(len(tracks), cols)[:-1]
        near = np.roll(idx, -1, axis=1)
        faces = np.stack([idx, near, near + cols, idx + cols], axis=-1).reshape(-1, 4)
        band = sky_mesh("Aurora " + str(layer), folds(0.0), faces, colors)
        band.location = origin
        band.hide_set(True)
        band.visible_transmission = True
        band.visible_glossy = True
        band.shape_key_add(name="Still")
        keys = []
        for i in range(1, 5):
            item = band.shape_key_add(name="Folds " + str(i))
            item.data.foreach_set("co", np.ascontiguousarray(folds(i * 0.611), dtype="f").ravel())
            keys.append(item)
        for i in range(5):
            for j, item in enumerate(keys):
                item.value = 1.0 if i == j + 1 else 0.0
                item.keyframe_insert(data_path="value", frame=1 + i * 372)
            band.rotation_euler.z = (-0.069 - 0.016 * layer) * i
            band.keyframe_insert(data_path="rotation_euler", index=2, frame=1 + i * 372)
        mat = band.data.materials[0]
        if hasattr(mat, "cycles") and hasattr(mat.cycles, "emission_sampling"):
            mat.cycles.emission_sampling = "NONE"
        nt = mat.node_tree
        light = next(n for n in nt.nodes if n.type == "EMISSION")
        light.name = light.label = "Polar light"
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        out.location = (366, 12)
        clear = nt.nodes.new("ShaderNodeBsdfTransparent")
        clear.location = (-192, -145)
        add = nt.nodes.new("ShaderNodeAddShader")
        add.location = (89, 10)
        nt.links.new(light.outputs[0], add.inputs[0])
        nt.links.new(clear.outputs[0], add.inputs[1])
        nt.links.new(add.outputs[0], out.inputs["Surface"])
