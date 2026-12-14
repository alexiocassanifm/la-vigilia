"""Cycles sampling of a moving density field stored in the packed scene."""

from pathlib import Path
import math, json, bpy
import numpy as np
from mathutils import Vector

directory = Path(__file__).parent / "maps"
frames = json.loads((directory / "hearth.json").read_text())["frames"]
rate = 30
total = len(frames)


def state(t, phase):
    s = t + phase + 0.087 * math.sin(1.094 * t + phase) + 0.039 * math.sin(t * 2.39)
    return int(round(s * rate)) % total


def light(lamp, origin, angle, phase, end):
    power = lamp.data.energy
    base = Vector(origin)
    for k in range(1, end + 3, 2):
        t = (k - 1) / 24
        _, energy, dx, dz = frames[state(t, phase)]
        x = 0.884 * dx + 0.021 * math.sin(13.71 * (t + phase))
        y = 0.011 * math.sin((t + phase) * 9.43)
        z = 0.914 * dz + 0.017 * math.cos(11.13 * (t + phase))
        lamp.location = base + Vector(
            (math.cos(angle) * x - math.sin(angle) * y, math.sin(angle) * x + math.cos(angle) * y, z)
        )
        lamp.data.energy = power * (0.56 + 0.42 * energy + 0.031 * math.sin(18.14 * (t + phase)))
        lamp.keyframe_insert(data_path="location", frame=k)
        lamp.data.keyframe_insert(data_path="energy", frame=k)


def material(name, phase, end):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()

    def node(ty, x, y):
        nd = t.nodes.new("ShaderNode" + ty)
        nd.location = (x, y)
        return nd

    def connect(p, q):
        if isinstance(p, (int, float)):
            q.default_value = p
        else:
            t.links.new(p, q)

    def calc(op, a, b, x, y):
        n = node("Math", x, y)
        n.operation = op
        connect(a, n.inputs[0])
        connect(b, n.inputs[1])
        return n.outputs[0]

    coord = node("TexCoord", -1620, 522)
    sep = node("SeparateXYZ", -1430, 522)
    connect(coord.outputs["Generated"], sep.inputs[0])
    x, y, z = sep.outputs
    sliceCoord = calc("MULTIPLY", z, 58.999, -1230, 217)
    slab = calc("FLOOR", sliceCoord, 0, -1038, 272)
    amount = calc("FRACT", sliceCoord, 0, -1038, 39)
    key = node("Value", -1207, 706)
    key.label = "Slice in time"
    for k in range(1, end + 1):
        key.outputs[0].default_value = state((k - 1) / 24.0, phase)
        key.outputs[0].keyframe_insert(data_path="default_value", frame=k)
    j = calc("ADD", key.outputs[0], y, -1011, 712)
    row = calc("MULTIPLY", j, 1.0 / total, -807, 709)
    col = calc("ADD", slab, x, -811, 464)
    left = calc("MULTIPLY", col, 1.0 / 60.0, -613, 464)
    right = calc("ADD", left, 1.0 / 60.0, -433, 194)
    image = bpy.data.images.load(str(directory / "convection.png"), check_existing=True)
    image.colorspace_settings.name = "Non-Color"

    def read(u, v, h):
        point = node("CombineXYZ", -178, h)
        connect(u, point.inputs[0])
        connect(v, point.inputs[1])
        tex = node("TexImage", 22, h)
        tex.image = image
        tex.extension = "EXTEND"
        connect(point.outputs[0], tex.inputs[0])
        return tex.outputs[0]

    value = node("MixRGB", 345, 521)
    connect(amount, value.inputs[0])
    connect(read(left, row, 812), value.inputs[1])
    connect(read(right, row, 345), value.inputs[2])
    volume = node("VolumePrincipled", 978, 627)
    volume.inputs["Density"].default_value = 0.0
    volume.inputs["Blackbody Intensity"].default_value = 0.0
    shade = node("ValToRGB", 591, 764)
    r = shade.color_ramp
    r.elements[0].color = (0.681, 0.022, 0.0001, 1)
    r.elements.new(0.278).color = (1.0, 0.161, 0.001, 1)
    r.elements.new(0.637).color = (1.0, 0.421, 0.019, 1)
    r.elements[3].color = (1.0, 0.631, 0.114, 1)
    connect(value.outputs[0], shade.inputs[0])
    hot = calc("POWER", value.outputs[0], 1.61, 575, 301)
    energy = calc("MULTIPLY", hot, 59.771, 761, 296)
    connect(shade.outputs[0], volume.inputs["Emission Color"])
    connect(energy, volume.inputs["Emission Strength"])
    out = node("OutputMaterial", 1288, 626)
    connect(volume.outputs[0], out.inputs["Volume"])
    return m


def flame(coll, key, origin, angle, scale, phase, end):
    name = key + " / Convection"
    mesh = bpy.data.meshes.new(name)
    sizes = (0.63, 0.2625, 0.464 * scale)
    verts = [(x * sizes[0], y * sizes[1], z * sizes[2]) for z in (-1, 1) for y in (-1, 1) for x in (-1, 1)]
    faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (1, 3, 7, 5), (3, 2, 6, 7), (2, 0, 4, 6)]
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    mesh.materials.append(material(name, phase, end))
    obj = bpy.data.objects.new(name, mesh)
    coll.objects.link(obj)
    obj.location = Vector(origin) + Vector((0.0, 0.0, sizes[2]))
    obj.rotation_euler.z = angle
    obj.display_type = "WIRE"
    obj.visible_shadow = False
    return obj


def beech(t, bs, color, k):
    def node(name, x, y):
        n = t.nodes.new("ShaderNode" + name)
        n.location = (x, y)
        return n

    image = bpy.data.images.load(str(directory / "embers.png"), check_existing=True)
    image.colorspace_settings.name = "Non-Color"
    image.alpha_mode = "CHANNEL_PACKED"
    tex = node("TexImage", -926, -21)
    tex.image = image
    split = node("SeparateColor", -612, -85)
    t.links.new(tex.outputs[0], split.inputs[0])
    bump = node("Bump", -8, -321)
    t.links.new(tex.outputs[1], bump.inputs["Height"])
    bump.inputs["Strength"].default_value = 0.744
    bump.inputs["Distance"].default_value = 0.003
    t.links.new(bump.outputs[0], bs.inputs["Normal"])
    char = node("MixRGB", -235, 223)
    char.blend_type = "MULTIPLY"
    char.inputs[0].default_value = 0.87
    t.links.new(color, char.inputs[1])
    t.links.new(tex.outputs[1], char.inputs[2])
    t.links.new(char.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 0.838
    strength = node("Math", -263, -76)
    strength.operation = "POWER"
    t.links.new(split.outputs[0], strength.inputs[0])
    strength.inputs[1].default_value = 1.79
    lum = node("Math", -79, -51)
    lum.operation = "MULTIPLY"
    t.links.new(color if k == 65 else strength.outputs[0], lum.inputs[0])
    lum.inputs[1].default_value = 2.73 if k == 64 else 1.76
    t.links.new(lum.outputs[0], bs.inputs["Emission Strength"])
    bs.inputs["Emission Color"].default_value = (1.0, 0.124, 0.016, 1.0)


def finish(t, bs, color, k):
    surfaces = {
        **{v: ("twill", 4.49, 0.829, 0.0023) for v in (30, 33, 38, 42, 51, 57, 69, 70, 74, 77, 80, 81, 82)},
        **{v: ("alloy", 2.716, 0.325 if v == 6 else 0.484, 0.00078) for v in (6, 7)},
        **{v: ("glaze", 3.781, 0.216, 0.00029) for v in (44, 53, 73, 78)},
        **{v: ("shale", 1.731, 0.843, 0.0044) for v in (2, 14, 55, 66)},
        **{
            v: ("pastry", 4.11, 0.767 if v == 67 else 0.383, 0.00172 if v == 67 else 0.00039)
            for v in (67, 68, 71, 72)
        },
    }
    if k == 75:
        bs.inputs["Subsurface Weight"].default_value = 0.453
        bs.inputs["Subsurface Scale"].default_value = 0.022
        bs.inputs["Roughness"].default_value = 0.458
        return
    if k == 76:
        uv = t.nodes.new("ShaderNodeTexCoord")
        uv.location = (-721, -322)
        axis = t.nodes.new("ShaderNodeSeparateXYZ")
        axis.location = (-509, -322)
        ramp = t.nodes.new("ShaderNodeValToRGB")
        ramp.location = (-255, -322)
        t.links.new(uv.outputs["UV"], axis.inputs[0])
        t.links.new(axis.outputs[0], ramp.inputs[0])
        stops = ramp.color_ramp.elements
        stops[0].color = (0.037, 0.053, 0.213, 1.0)
        stops[1].color = (0.476, 0.081, 0.013, 1.0)
        for at, tone in [
            (0.159, (0.029, 0.11, 0.44, 1.0)),
            (0.346, (1.0, 0.589, 0.181, 1.0)),
            (0.66, (1.0, 0.337, 0.057, 1.0)),
        ]:
            stops.new(at).color = tone
        t.links.new(ramp.outputs[0], bs.inputs["Emission Color"])
        bs.inputs["Emission Strength"].default_value = 6.57
        return
    if k not in surfaces:
        return

    def node(ty, x, y):
        nd = t.nodes.new("ShaderNode" + ty)
        nd.location = (x, y)
        return nd

    def connect(p, q):
        t.links.new(p, q)

    def read(name, scale, offset, uv=False, colour=False):
        tc = node("TexCoord", -1686, offset)
        vector = node("VectorMath", -1486, offset)
        vector.operation = "MULTIPLY"
        vector.inputs[1].default_value = (scale, scale, scale)
        connect(tc.outputs["UV" if uv else "Object"], vector.inputs[0])
        source = vector.outputs[0]
        if colour:
            shift = node("VectorMath", -1287, offset)
            shift.operation = "ADD"
            shift.inputs[1].default_value = (0.5, 0.5 if k == 69 else 0.3054, 0)
            connect(source, shift.inputs[0])
            source = shift.outputs[0]
        tex = node("TexImage", -1057, offset)
        image = bpy.data.images.load(str(directory / (name + ".png")), check_existing=True)
        if not colour:
            image.alpha_mode = "CHANNEL_PACKED"
            image.colorspace_settings.name = "Non-Color"
        tex.image = image
        if not uv:
            tex.projection = "BOX"
            tex.projection_blend = 0.28
        connect(source, tex.inputs[0])
        return tex

    surface, scale, rough, distance = surfaces[k]
    nap = surface == "twill"
    layer = read(surface, scale, -945, k in (69, 70, 74))
    sep = node("SeparateColor", -737, -931)
    connect(layer.outputs[0], sep.inputs[0])
    slope = node("Bump", -123, -1143)
    slope.inputs["Distance"].default_value = distance
    slope.inputs["Strength"].default_value = 0.442 if k == 2 else 0.693
    connect(sep.outputs[0], slope.inputs["Height"])
    if bs.inputs["Normal"].links:
        connect(bs.inputs["Normal"].links[0].from_socket, slope.inputs["Normal"])
    connect(slope.outputs[0], bs.inputs["Normal"])
    start = bs.inputs["Base Color"].links[0].from_socket if bs.inputs["Base Color"].links else color
    if k in (69, 70):
        motif = read("sett" if k == 69 else "jacquard", 4.84 if k == 69 else 2.532, 788, True, True)
        start = motif.outputs[0]
    gain = node("Math", -519, -751)
    gain.operation = "MULTIPLY_ADD"
    gain.inputs[1].default_value = 0.731 if nap else 0.907 if k == 67 else 0.384
    gain.inputs[2].default_value = 0.716 if nap else 0.58 if k == 67 else 0.796
    connect(sep.outputs[0], gain.inputs[0])
    factor = node("MixRGB", -122, -666)
    factor.blend_type = "MULTIPLY"
    factor.inputs[0].default_value = 1.0
    connect(start, factor.inputs[1])
    connect(gain.outputs[0], factor.inputs[2])
    connect(factor.outputs[0], bs.inputs["Base Color"])
    if not bs.inputs["Roughness"].links:
        width = node("Math", -344, -1698)
        width.operation = "MULTIPLY_ADD"
        width.use_clamp = True
        width.inputs[1].default_value = 0.347 if k in (6, 7) else 0.18
        width.inputs[2].default_value = rough - 0.088
        connect(layer.outputs[1], width.inputs[0])
        connect(width.outputs[0], bs.inputs["Roughness"])
    if nap:
        bs.inputs["Sheen Weight"].default_value = 0.236
        bs.inputs["Sheen Roughness"].default_value = 0.608
    if k in (44, 53, 73, 72, 68, 78):
        bs.inputs["Coat Weight"].default_value = 0.414
        bs.inputs["Coat Roughness"].default_value = 0.158
    if k == 2:
        bs.inputs["Subsurface Weight"].default_value = 0.177
        bs.inputs["Subsurface Scale"].default_value = 0.019
