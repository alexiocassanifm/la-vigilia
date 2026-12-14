import sys
from pathlib import Path

w = Path(__file__).resolve().parent
sys.path.insert(0, str(w))
import bpy
import valley
from mill import *
from mathutils import Vector, Matrix
from grove import forest, christmas
from village import houses
from street import street

B = bpy
D = B.data
S = B.context.scene
start = time.time()


def compose():
    valley.foundation()
    fromfilm()
    import joinery

    with joinery.craft(511):
        joinery.hurricane()
    christmas()
    houses()
    street()
    valley.banks()
    if (w / "sled.py").exists():
        import sled

        sled.objects()
    forest()
    import alpine

    alpine.forest_edge()
    alpine.outdoors()
    import express

    express.railway()
    import residents

    residents.cast()
    residents.courtyard()
    import fauna

    fauna.animals()
    fauna.footprints()
    import reindeer

    reindeer.make()
    import apprentices

    apprentices.make()
    import interiors

    interiors.build()
    import atelier

    atelier.make()
    import railway

    railway.build()
    import divide

    divide.sanctuary()
    import aviary

    aviary.create()
    import northstar

    northstar.make()
    import lamp_bearer

    lamp_bearer.make()
    joinery.finish_materials()
    for p in list(pieces.values()):
        if p.count:
            p.consolidate()
    import shade

    shade.patina()
    for a in world["areas"]:
        print("Spawn", a["id"], valley.isopen(*a["eye"][:2], 0.371), flush=True)
    print("Geometry prepared", round(time.time() - start, 1), flush=True)


def reset():
    B.ops.wm.read_factory_settings(use_empty=True)
    global S
    S = B.context.scene
    S.name = "La Vigilia"
    S.unit_settings.system = "METRIC"
    S.render.engine = "CYCLES"
    S.cycles.samples = 56
    S.cycles.use_denoising = True
    S.render.resolution_x = 1920
    S.render.resolution_y = 1080
    S.render.resolution_percentage = 100
    S.render.image_settings.file_format = "PNG"
    S.render.filepath = "//Frames/Piazza_"
    S.render.fps = 24
    S.frame_start = 1
    S.frame_end = 1488
    S.view_settings.view_transform = "AgX"
    S.view_settings.look = "AgX - Medium High Contrast"
    S.view_settings.exposure = 0.32
    S.world = D.worlds.new("Polar twilight")
    S.world.use_nodes = True
    bg = S.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.196, 0.342, 0.622, 1)
    bg.inputs[1].default_value = 0.412
    B.context.preferences.filepaths.save_version = 0


def coll(name):
    c = D.collections.get(name)
    if not c:
        c = D.collections.new(name)
        S.collection.children.link(c)
    return c


def node(t, ty, x, y):
    n = t.nodes.new(ty)
    n.location = (x, y)
    return n


def mat(k):
    name = MAT[k]
    if D.materials.get(name):
        return D.materials[name]
    m = D.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    bs = t.nodes.get("Principled BSDF")
    bs.location = (311, 285)
    t.nodes["Material Output"].location = (673, 241)
    v = node(t, "ShaderNodeVertexColor", -660, 227)
    v.layer_name = "Pigment"
    color = v.outputs["Color"]
    if k in [1, 28, 3, 9, 10, 21, 27, 29, 11, 8, 2, 14, 23, 25, 50, 54, 55, 59, 57]:
        filename = {
            10: "leaves",
            21: "sprays",
            9: "sprays",
            27: "sprays",
            1: "heartwood",
            50: "heartwood",
            28: "heartwood",
            29: "heartwood",
            54: "heartwood",
            59: "heartwood",
            25: "porphyry",
        }.get(k, "frost")
        i = node(t, "ShaderNodeTexImage", -674, -63)
        img = D.images.load(str(w / "maps" / (filename + ".png")), check_existing=True)
        i.image = img
        if filename in ("heartwood", "porphyry"):
            img.alpha_mode = "CHANNEL_PACKED"
        if filename in ("heartwood", "porphyry", "frost"):
            img.colorspace_settings.name = "Non-Color"
        q = node(t, "ShaderNodeMixRGB", -149, 114)
        q.blend_type = "MULTIPLY"
        q.inputs[0].default_value = 0.94
        t.links.new(color, q.inputs[1])
        if filename in ["sprays", "leaves"]:
            t.links.new(i.outputs[0], q.inputs[2])
            t.links.new(i.outputs[1], bs.inputs["Alpha"])
        else:
            sep = node(t, "ShaderNodeSeparateColor", -412, -283)
            t.links.new(i.outputs[0], sep.inputs[0])
            f = node(t, "ShaderNodeMath", -359, 49)
            f.operation = "MULTIPLY_ADD"
            t.links.new(sep.outputs[0], f.inputs[0])
            f.inputs[1].default_value = 1.376 if k in [1, 29, 28, 25, 50, 54, 59] else 0.61
            f.inputs[2].default_value = 0.126 if k in [1, 29, 28, 25, 50, 54, 59] else 0.661
            t.links.new(f.outputs[0], q.inputs[2])
            z = node(t, "ShaderNodeBump", 101, -132)
            z.inputs["Strength"].default_value = 0.283
            z.inputs["Distance"].default_value = 0.018 if k in [8, 2, 14, 55] else 0.007
            t.links.new(sep.outputs[0], z.inputs["Height"])
            t.links.new(z.outputs[0], bs.inputs["Normal"])
        color = q.outputs[0]
    if k == 79 and (w / "maps/escarpment.png").exists():
        # The web renderer also uses the other channels for diffuse and direct irradiance.
        uv = node(t, "ShaderNodeUVMap", -1072, 152)
        offset = node(t, "ShaderNodeVectorMath", -879, 159)
        offset.operation = "ADD"
        offset.inputs[1].default_value = (0.5, 0.0, 0.0)
        image = node(t, "ShaderNodeTexImage", -640, 147)
        image.image = D.images.load(str(w / "maps/escarpment.png"), check_existing=True)
        image.image.colorspace_settings.name = "Non-Color"
        sep = node(t, "ShaderNodeSeparateColor", -381, 144)
        tone = node(t, "ShaderNodeValToRGB", -123, 153)
        tone.color_ramp.elements[0].position = 0.158
        tone.color_ramp.elements[0].color = (0.017, 0.02, 0.036, 1.0)
        tone.color_ramp.elements[1].position = 0.904
        tone.color_ramp.elements[1].color = (0.713, 0.806, 0.922, 1.0)
        tone.color_ramp.elements.new(0.494).color = (0.103, 0.122, 0.151, 1.0)
        t.links.new(uv.outputs[0], offset.inputs[0])
        t.links.new(offset.outputs[0], image.inputs["Vector"])
        t.links.new(image.outputs[0], sep.inputs[0])
        t.links.new(sep.outputs[1], tone.inputs[0])
        color = tone.outputs[0]
        rock = node(t, "ShaderNodeBump", 95, -225)
        rock.inputs["Strength"].default_value = 0.47
        rock.inputs["Distance"].default_value = 0.29
        t.links.new(sep.outputs[0], rock.inputs["Height"])
        t.links.new(rock.outputs[0], bs.inputs["Normal"])
    if k == 8:
        mix = node(t, "ShaderNodeValToRGB", -37, 392)
        sep = node(t, "ShaderNodeSeparateColor", -432, 436)
        t.links.new(v.outputs[0], sep.inputs[0])
        t.links.new(sep.outputs[0], mix.inputs[0])
        rmp = mix.color_ramp
        rmp.elements[0].color = (0.76, 0.853, 1.0, 1.0)
        rmp.elements[1].color = (0.119, 0.095, 0.102, 1)
        rmp.elements[1].position = 0.93
        rmp.elements.new(0.41).color = (0.578, 0.646, 0.788, 1)
        color = mix.outputs[0]
        image = node(t, "ShaderNodeTexImage", -476, -626)
        image.image = D.images.load(str(w / "maps/porphyry.png"), check_existing=True)
        image.image.colorspace_settings.name = "Non-Color"
        coord = node(t, "ShaderNodeTexCoord", -942, -663)
        scale = node(t, "ShaderNodeVectorMath", -706, -664)
        scale.operation = "SCALE"
        scale.inputs["Scale"].default_value = 0.254
        t.links.new(coord.outputs["UV"], scale.inputs[0])
        t.links.new(scale.outputs[0], image.inputs["Vector"])
        channel = node(t, "ShaderNodeSeparateColor", -132, -449)
        t.links.new(image.outputs["Color"], channel.inputs[0])
        rough = node(t, "ShaderNodeMath", 119, -612)
        rough.operation = "MULTIPLY_ADD"
        t.links.new(channel.outputs[0], rough.inputs[0])
        rough.inputs[1].default_value = 1.054
        rough.inputs[2].default_value = 0.362
        blend = node(t, "ShaderNodeMixRGB", 138, 471)
        blend.blend_type = "MULTIPLY"
        t.links.new(sep.outputs[0], blend.inputs[0])
        t.links.new(color, blend.inputs[1])
        t.links.new(rough.outputs[0], blend.inputs[2])
        color = blend.outputs[0]
        h = node(t, "ShaderNodeMath", -42, -811)
        h.operation = "MULTIPLY"
        t.links.new(image.outputs["Alpha"], h.inputs[0])
        t.links.new(sep.outputs[0], h.inputs[1])
        surface = node(t, "ShaderNodeBump", 269, -556)
        surface.inputs["Strength"].default_value = 0.73
        surface.inputs["Distance"].default_value = 0.044
        t.links.new(h.outputs[0], surface.inputs["Height"])
        t.links.new(z.outputs[0], surface.inputs["Normal"])
        t.links.new(surface.outputs[0], bs.inputs["Normal"])
        gloss = node(t, "ShaderNodeMath", 164, -843)
        gloss.operation = "MULTIPLY_ADD"
        t.links.new(sep.outputs[0], gloss.inputs[0])
        gloss.inputs[1].default_value = -0.487
        gloss.inputs[2].default_value = 0.819
        t.links.new(gloss.outputs[0], bs.inputs["Roughness"])
    t.links.new(color, bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = {
        6: 0.263,
        7: 0.386,
        13: 0.081,
        20: 0.113,
        28: 0.34,
        29: 0.369,
        54: 0.478,
        55: 0.77,
        56: 0.139,
        57: 0.438,
        63: 0.516,
    }.get(k, 0.71)
    if k in (1, 6, 7, 14, 28, 29, 50, 54, 55, 59):
        # The four channels record paint loss, tool marks, surface stains and brush direction.
        metal = k in (6, 7)
        rock = k in (14, 55)
        wear = node(t, "ShaderNodeTexImage", -674, -719)
        wear.image = D.images.load(str(w / "maps/aging.png"), check_existing=True)
        wear.image.colorspace_settings.name = "Non-Color"
        wear.image.alpha_mode = "CHANNEL_PACKED"
        mark = node(t, "ShaderNodeSeparateColor", -392, -658)
        t.links.new(wear.outputs[0], mark.inputs[0])
        scratch = node(t, "ShaderNodeMath", -201, -665)
        scratch.operation = "MULTIPLY_ADD"
        t.links.new(mark.outputs[1], scratch.inputs[0])
        scratch.inputs[1].default_value = 0.82
        t.links.new(mark.outputs[0], scratch.inputs[2])
        fade = node(t, "ShaderNodeMath", -55, -622)
        fade.operation = "MULTIPLY"
        fade.use_clamp = True
        t.links.new(scratch.outputs[0], fade.inputs[0])
        fade.inputs[1].default_value = 0.415 if rock else 0.771 if metal else 0.529
        coat = node(t, "ShaderNodeMixRGB", 117, 486)
        t.links.new(fade.outputs[0], coat.inputs[0])
        t.links.new(color, coat.inputs[1])
        coat.inputs[2].default_value = (
            ((0.034, 0.077, 0.055, 1.0) if k == 6 else (0.107, 0.053, 0.019, 1.0))
            if metal
            else ((0.076, 0.064, 0.053, 1.0) if rock else (0.329, 0.168, 0.069, 1.0))
        )
        t.links.new(coat.outputs[0], bs.inputs["Base Color"])
        width = node(t, "ShaderNodeMath", 104, -717)
        width.operation = "MULTIPLY_ADD"
        width.use_clamp = True
        width.inputs[1].default_value = 0.447 if metal else 0.288
        width.inputs[2].default_value = bs.inputs["Roughness"].default_value - (0.126 if metal else 0.139)
        t.links.new(mark.outputs[2], width.inputs[0])
        t.links.new(width.outputs[0], bs.inputs["Roughness"])
        rip = node(t, "ShaderNodeBump", 119, -406)
        rip.inputs["Strength"].default_value = 0.209
        rip.inputs["Distance"].default_value = 0.0011 if metal else 0.0027
        rip.invert = True
        t.links.new(scratch.outputs[0], rip.inputs["Height"])
        if not metal:
            t.links.new(z.outputs[0], rip.inputs["Normal"])
        t.links.new(rip.outputs[0], bs.inputs["Normal"])
    if k in [30, 33, 36, 37, 38, 42, 57]:
        bs.inputs["Sheen Weight"].default_value = 0.09 if k == 38 else 0.21
    if k in [31, 32]:
        bs.inputs["Subsurface Weight"].default_value = 0.14
        bs.inputs["Subsurface Scale"].default_value = 0.013
    if k in [6, 7]:
        bs.inputs["Metallic"].default_value = 0.741 if k == 6 else 0.437
    if k == 19:
        bs.inputs["Roughness"].default_value = 0.268
        bs.inputs["IOR"].default_value = 1.309
        bs.inputs["Transmission Weight"].default_value = 0.23
    if k == 56:
        bs.inputs["Transmission Weight"].default_value = 0.39
        bs.inputs["IOR"].default_value = 1.31
    if k == 13:
        bs.inputs["Roughness"].default_value = 0.173
        bs.inputs["Coat Weight"].default_value = 0.38
        bs.inputs["Coat Roughness"].default_value = 0.109
    if k == 83:
        bs.inputs["Roughness"].default_value = 0.04
        bs.inputs["IOR"].default_value = 1.381
        bs.inputs["Transmission Weight"].default_value = 1.0
        clear = node(t, "ShaderNodeBsdfTransparent", 286, -188)
        mix = node(t, "ShaderNodeMixShader", 516, 84)
        mix.inputs[0].default_value = 0.346
        t.links.new(clear.outputs[0], mix.inputs[1])
        t.links.new(bs.outputs[0], mix.inputs[2])
        t.links.new(mix.outputs[0], t.nodes["Material Output"].inputs["Surface"])
    if k == 39:
        bs.inputs["Metallic"].default_value = 1.0
        bs.inputs["Roughness"].default_value = 0.055
        for link in list(bs.inputs["Base Color"].links):
            t.links.remove(link)
        bs.inputs["Base Color"].default_value = (0.737, 0.801, 0.924, 1.0)
    if k == 44:
        bs.inputs["Roughness"].default_value = 0.292
    emit = {
        4: 6.74,
        5: 2.71,
        10: 0.23,
        12: 7.81,
        16: 3.0,
        17: 0.27,
        26: 9.33,
        9: 0.575,
        21: 0.514,
        3: 0.12,
        34: 0.27,
        35: 6.62,
        41: 4.7,
        43: 7.94,
        46: 8.28,
        47: 5.371,
        48: 0.36,
    }.get(k, 0)
    if emit:
        t.links.new(color, bs.inputs["Emission Color"])
        bs.inputs["Emission Strength"].default_value = emit
    if k == 41:
        for link in list(bs.inputs["Emission Color"].links):
            t.links.remove(link)
        bs.inputs["Emission Color"].default_value = (1.0, 0.181, 0.011, 1.0)
        bs.inputs["Emission Strength"].default_value = 2.03
    if k in [49, 58]:
        for link in list(bs.inputs["Base Color"].links):
            t.links.remove(link)
        # A single pane has parallel interfaces. Mix transmission with the reflection
        # of the outer surface instead of bending the transmitted ray twice.
        t.nodes.remove(bs)
        thin = node(t, "ShaderNodeBsdfTransparent", 274, 179)
        thin.inputs[0].default_value = (0.947, 0.965, 0.977, 1.0) if k == 49 else (0.981, 0.836, 0.609, 1.0)
        refl = node(t, "ShaderNodeBsdfAnisotropic", 317, -77)
        refl.inputs["Color"].default_value = (0.91, 0.956, 1.0, 1.0)
        factor = node(t, "ShaderNodeLayerWeight", -204, 521)
        factor.inputs["Blend"].default_value = 0.5
        schlick = node(t, "ShaderNodeMath", 1, 542)
        schlick.operation = "POWER"
        t.links.new(factor.outputs["Facing"], schlick.inputs[0])
        schlick.inputs[1].default_value = 4.8
        curve = node(t, "ShaderNodeMath", 194, 586)
        curve.operation = "MULTIPLY_ADD"
        t.links.new(schlick.outputs[0], curve.inputs[0])
        curve.inputs[1].default_value = 0.816 if k == 49 else 0.431
        curve.inputs[2].default_value = 0.073 if k == 49 else 0.053
        mix = node(t, "ShaderNodeMixShader", 572, 269)
        t.nodes["Material Output"].location = (838, 278)
        t.links.new(thin.outputs[0], mix.inputs[1])
        t.links.new(refl.outputs[0], mix.inputs[2])
        t.links.new(mix.outputs[0], t.nodes["Material Output"].inputs["Surface"])
        image = node(t, "ShaderNodeTexImage", -402, -128)
        image.image = D.images.load(str(w / "maps/rime.png"), check_existing=True)
        image.image.colorspace_settings.name = "Non-Color"
        image.image.alpha_mode = "CHANNEL_PACKED"
        coord = node(t, "ShaderNodeUVMap", -697, -130)
        coord.uv_map = "Rime" if k == 49 else "Grain"
        if k == 49:
            tile = node(t, "ShaderNodeVectorMath", -952, 31)
            tile.operation = "FRACTION"
            t.links.new(coord.outputs["UV"], tile.inputs[0])
            fit = node(t, "ShaderNodeVectorMath", -709, -367)
            fit.operation = "MULTIPLY_ADD"
            fit.inputs[1].default_value = (1.143, 1.117, 1.0)
            fit.inputs[2].default_value = (-0.0715, -0.0585, 0.0)
            t.links.new(tile.outputs[0], fit.inputs[0])
            t.links.new(fit.outputs[0], image.inputs["Vector"])
            image.extension = "MIRROR"
        else:
            t.links.new(coord.outputs["UV"], image.inputs["Vector"])
        ice = node(t, "ShaderNodeSeparateColor", -136, -153)
        t.links.new(image.outputs[0], ice.inputs[0])
        gloss = node(t, "ShaderNodeMath", 56, -135)
        gloss.operation = "MULTIPLY_ADD"
        t.links.new(ice.outputs[0], gloss.inputs[0])
        gloss.inputs[1].default_value = 0.574
        gloss.inputs[2].default_value = 0.079
        t.links.new(gloss.outputs[0], refl.inputs["Roughness"])
        edge = node(t, "ShaderNodeMath", 307, 414)
        edge.operation = "MULTIPLY_ADD"
        t.links.new(ice.outputs[0], edge.inputs[0])
        edge.inputs[1].default_value = 0.746 if k == 49 else 0.143
        t.links.new(curve.outputs[0], edge.inputs[2])
        # The rear of each panel is part of the same thin sheet. Its light source
        # already contributes on the far side of the glass.
        side = node(t, "ShaderNodeNewGeometry", -230, 839)
        front = node(t, "ShaderNodeMath", 158, 865)
        front.operation = "SUBTRACT"
        front.inputs[0].default_value = 1.0
        t.links.new(side.outputs["Backfacing"], front.inputs[1])
        oface = node(t, "ShaderNodeMath", 493, 655)
        oface.operation = "MULTIPLY"
        t.links.new(edge.outputs[0], oface.inputs[0])
        t.links.new(front.outputs[0], oface.inputs[1])
        t.links.new(oface.outputs[0], mix.inputs[0])
        rib = node(t, "ShaderNodeBump", 80, -483)
        rib.inputs["Strength"].default_value = 0.273
        rib.inputs["Distance"].default_value = 0.00281
        t.links.new(ice.outputs[0], rib.inputs["Height"])
        t.links.new(rib.outputs[0], refl.inputs["Normal"])
        t.links.new(rib.outputs[0], factor.inputs["Normal"])
    if k in [50, 51, 52, 53]:
        t.links.new(color, bs.inputs["Emission Color"])
        bs.inputs["Emission Strength"].default_value = {50: 0.186, 51: 0.358, 52: 8.33, 53: 0.237}[k]
        if k == 53:
            bs.inputs["Roughness"].default_value = 0.21
    if k == 60:
        t.nodes.remove(bs)
        wick = node(t, "ShaderNodeEmission", 282, 66)
        wick.inputs["Color"].default_value = (1.0, 0.432, 0.092, 1.0)
        wick.inputs["Strength"].default_value = 5.188
        glass = node(t, "ShaderNodeLayerWeight", -522, 123)
        glass.inputs["Blend"].default_value = 0.5
        heat = node(t, "ShaderNodeValToRGB", -187, 141)
        heat.color_ramp.elements[0].color = (1.0, 0.614, 0.174, 1.0)
        heat.color_ramp.elements[1].color = (0.658, 0.206, 0.032, 1.0)
        heat.color_ramp.interpolation = "EASE"
        t.links.new(glass.outputs["Facing"], heat.inputs[0])
        t.links.new(heat.outputs[0], wick.inputs["Color"])
        t.links.new(wick.outputs[0], t.nodes["Material Output"].inputs["Surface"])
    if k == 61:
        t.links.new(color, bs.inputs["Emission Color"])
        bs.inputs["Emission Strength"].default_value = 0.81
    if k == 18:
        bs.inputs["Alpha"].default_value = 0.15
    if k == 20:
        bs.inputs["Metallic"].default_value = 0.46
    import glow

    if k in (64, 65):
        glow.beech(t, bs, color, k)
    else:
        glow.finish(t, bs, color, k)
    return m


def mesh(p):
    vertices, n, uv, col, faces = p.consolidate()
    if not np.all(np.isfinite(vertices)):
        raise ValueError(p.name)
    geo = D.meshes.new(p.name)
    geo.vertices.add(len(vertices))
    geo.vertices.foreach_set("co", np.ascontiguousarray(vertices, dtype="f").ravel())
    geo.loops.add(faces.size)
    geo.loops.foreach_set("vertex_index", np.ascontiguousarray(faces, dtype=np.int32).ravel())
    geo.polygons.add(len(faces))
    geo.polygons.foreach_set("loop_start", np.arange(0, faces.size, 3, dtype=np.int32))
    geo.update(calc_edges=True)
    a = geo.color_attributes.new(name="Pigment", type="BYTE_COLOR", domain="POINT")
    arr = np.c_[np.power(np.clip(col[:, :3], 0, 1), 2.2), np.ones(len(vertices), "f")]
    a.data.foreach_set("color", np.ascontiguousarray(arr, dtype="f").ravel())
    attr = geo.attributes.new("Surface", "INT", "POINT")
    attr.data.foreach_set("value", np.ascontiguousarray(col[:, 3], dtype=np.int32))
    tex = geo.uv_layers.new(name="Grain")
    tex.data.foreach_set("uv", np.ascontiguousarray(uv[faces.ravel()], dtype="f").ravel())
    if p.name == "Crown glass":
        rime = np.asarray(uv) * np.stack([np.round(4.0 * col[:, 1]), np.full(len(col), 3.0)], axis=1)
        frost = geo.uv_layers.new(name="Rime")
        frost.data.foreach_set("uv", np.ascontiguousarray(rime[faces.ravel()], dtype="f").ravel())
        geo.uv_layers.active_index = 0
    types = col[faces[:, 0], 3].astype(int)
    indices = np.zeros(len(MAT), dtype=np.int32)
    for k in np.unique(types):
        indices[k] = len(geo.materials)
        geo.materials.append(mat(int(k)))
    geo.polygons.foreach_set("material_index", indices[types])
    geo.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    shading = geo.attributes.new("Directions", "FLOAT_VECTOR", "POINT")
    shading.data.foreach_set("vector", np.ascontiguousarray(n, dtype="f").ravel())
    if p.name not in {"Bottega / Smile", "Bottega / Lids L", "Bottega / Lids R"}:
        geo.normals_split_custom_set_from_vertices(n.tolist())
    geo.update()
    return geo


def export_base():
    for p in pieces.values():
        if not p.copies or not p.count:
            continue
        geo = mesh(p)
        for loc in p.copies:
            x, y, z, yaw, sx, sy, sz, pitch, roll = loc
            o = D.objects.new(p.name, geo)
            coll(p.collection).objects.link(o)
            o.location = (x, y, z)
            o.rotation_euler = (pitch, roll, yaw)
            o.scale = (sx, sy, sz)
            if p.animated:
                o["Action"] = p.name
            if p.name == "Stream":
                o.visible_shadow = False
    B.context.view_layer.update()
    print("Blender meshes", len(D.meshes), len(D.objects), round(time.time() - start, 1), flush=True)


def herd():
    for tag, x, y, z, yaw, size in world["herd"][1:]:
        for part in ("nose", "chest", "eyes", "earA", "earB"):
            obj = D.objects.new(tag + part, D.objects[part].data)
            coll("Reindeer").objects.link(obj)
            obj.location = (x, y, z)
            obj.rotation_euler.z = yaw
            obj.scale = (size,) * 3
    B.context.view_layer.update()


def lights():
    for i, (x, y, z, energy, radius, cr, cg, cb) in enumerate(world["lights"]):
        if energy < 0.48:
            continue
        l = D.lights.new("Light pool", "POINT")
        l.energy = energy * 26.2
        l.color = [cr, cg**1.728, cb**1.527]
        l.shadow_soft_size = 0.147 if energy > 1.91 else 0.349
        l.use_custom_distance = True
        l.cutoff_distance = radius
        o = D.objects.new("Window light" if energy < 1.53 else "Street lantern", l)
        coll("Practical lights").objects.link(o)
        o.location = (x, y, z)
        if abs(radius - 4.52) < 0.001:
            # The broad source models indirect spill on the snow. The visible lamp
            # and its real reflection are already present behind the glazing.
            o.visible_glossy = False
            l.specular_factor = 0.0
    for i, (name, loc, target) in enumerate(
        [
            ("Ponte dei Desideri", (0.0, -17.44, 1.681), (0.0, 6.0, 4.478)),
            ("Piazza della Stella", (-3.0, 0.6, 1.63), (2.0, 7.0, 3.42)),
            ("At the stable", (9.83, 10.0, 1.63), (10.81, 12.12, 1.72)),
            ("The post road", (16.0, -15.0, 1.672), (7.0, 3.0, 1.714)),
            ("Workshop facade", (-4.4, 6.17, 1.71), (-3.85, 15.2, 4.11)),
            ("Window train", (-6.98, 13.07, 1.69), (-7.31, 15.27, 1.648)),
            ("Letters for the Pole", (5.04, 0.65, 1.65), (7.13, 1.58, 1.25)),
            ("The station", (-13.339, 9.276, 1.712), (-15.792, 6.239, 1.923)),
            ("Northbound", (16.16, -7.03, 1.928), (22.17, -5.11, 4.653)),
            ("River viaduct", (-15.939, -11.62, 1.465), (-20.636, -10.65, 2.116)),
            ("The feeding tray", (1.761, -8.213, 1.843), (2.103, -7.45, 1.762)),
            ("Bridge light", (0.633, -11.27, 2.14), (2.21, -9.12, 2.277)),
        ]
    ):
        cam = D.cameras.new(name)
        cam.lens = 17.85 if i == 0 else 23.5
        cam.clip_start = 0.045
        cam.clip_end = 365
        o = D.objects.new(name, cam)
        coll("Photographs").objects.link(o)
        o.location = loc
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        if name == "The feeding tray":
            cam.lens = 55.0
            cam.dof.use_dof = True
            cam.dof.focus_distance = (Vector(target) - Vector(loc)).length
            cam.dof.aperture_fstop = 9.9
            cam.dof.aperture_blades = 9
        if not i:
            S.camera = o
    for key, room in world["rooms"].items():
        import glow

        center = A([*room["center"], 0.0])
        angle = rz(room["theta"])

        def at(p):
            return Vector(center + angle @ A(p))

        phase = 1.5 if key == "Inn" else 2.31 if key == "Potters" else 3.64
        if room.get("fire") and "indirect" not in sys.argv:
            origin = at(A(room["fire"]) + A([0, 0.312, -0.228]))
            scale = 1 if key == "Inn" else 0.899
            glow.flame(coll("Interior lamps"), key, origin, room["theta"], scale, phase, S.frame_end)
        for index, (x, y, z, lum, d, r0, g0, b0, radius, flutter) in enumerate(room["lights"]):
            lamp = D.lights.new(key + " practical", "POINT")
            lamp.energy = lum * (19.8 if flutter > 0.884 else 38.9)
            lamp.color = (r0, g0**1.659, b0**1.553)
            lamp.shadow_soft_size = radius
            lamp.use_custom_distance = True
            lamp.cutoff_distance = d
            lamp.specular_factor = 0.66
            spot = D.objects.new(lamp.name, lamp)
            spot.location = at([x, y, z])
            coll("Interior lamps").objects.link(spot)
            if flutter > 0.955 and "indirect" not in sys.argv and room.get("fire"):
                glow.light(spot, at([x, y + 0.171, z]), room["theta"], phase, S.frame_end)
            elif flutter and "indirect" not in sys.argv:
                level = lamp.energy
                for frame in range(1, S.frame_end + 1, 4):
                    t = (frame - 1) / 24.0
                    lamp.energy = level * (
                        1.0
                        + flutter
                        * (
                            0.083 * sin(8.43 * t + index)
                            + 0.051 * cos(13.13 * t)
                            + 0.042 * sin(19.2 * t + index)
                        )
                    )
                    lamp.keyframe_insert(data_path="energy", frame=frame)
        detail = room.get("detail", [-1.761, 2.52, 1.35])
        glass = world["windows"][room["windows"][0]]
        v = (rz(-room["theta"]) @ (A(glass[:3]) - center))[0]
        near = [detail[0] + 0.571, detail[1] - 1.203, 1.758]
        if key == "Tavern":
            detail = [0.016, 5.532, 1.377]
            near = [0.608, 3.636, 1.427]
        if key == "Inn":
            detail = [0.016, 3.126, 1.21]
            near = [-0.314, 2.079, 1.452]

        def chair(loc):
            x, y, z, a = room["cat"]
            return A([x, y, z]) + rz(a) @ A(loc)

        for name, position, subject, lens, aperture in (
            [
                (key + " window", [v - 0.153, -1.842, 1.559], [v, 0.409, 1.62], 36.0, 4.81),
                (key + " interior", [0.044, 0.913, 1.633], [0.016, 4.52, 1.341], 24.6, 6.1),
                (key + " counter", near, detail, 34.21 if key == "Inn" else 42.0, 3.88),
            ]
            + (
                [
                    ("Ivory and brass", [0.331, 4.876, 1.367], [0.024, 5.533, 1.024], 42.0, 7.28),
                    ("The little stage", [-0.038, 1.859, 1.501], [0.027, 5.61, 1.492], 32.5, 6.11),
                ]
                if key == "Tavern"
                else []
            )
            + (
                [("Ginger", chair([0.297, -0.994, 0.442]), chair([0.029, -0.302, 0.137]), 27.9, 10.97)]
                if key == "Inn"
                else []
            )
        ):
            cam = D.cameras.new(name)
            cam.lens = lens
            cam.clip_start = 0.025
            cam.clip_end = 365
            target = at(subject)
            obj = D.objects.new(name, cam)
            coll("Photographs").objects.link(obj)
            obj.location = at(position)
            obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()
            cam.dof.use_dof = True
            cam.dof.focus_distance = (target - obj.location).length
            cam.dof.aperture_fstop = aperture
            cam.dof.aperture_blades = 9
    sun = D.lights.new("Moon above the water", "SUN")
    sun.energy = 0.821
    sun.color = (0.474, 0.631, 1.0)
    sun.angle = 0.123
    o = D.objects.new("Blue hour", sun)
    coll("Practical lights").objects.link(o)
    o.rotation_euler = Vector((-0.493, -0.949, -0.461)).to_track_quat("-Z", "Y").to_euler()
    o.location = (0, 0, 26)


def encode():
    # Store positions relative to each local mesh bounding box. Keep the instances separate.
    data = bytearray()

    def put(x):
        data.extend(x.tobytes(order="C"))
        data.extend(bytes((-len(data)) % 4))

    put(valley.H)
    for p in pieces.values():
        if not p.copies or not p.count:
            continue
        geo = D.meshes[p.name]
        count = len(geo.vertices)
        at = len(data)
        v = np.empty((count, 3), "f")
        geo.vertices.foreach_get("co", v.ravel())
        faces = np.empty((len(geo.polygons), 3), np.int32)
        geo.loops.foreach_get("vertex_index", faces.ravel())
        n = np.empty_like(v)
        geo.attributes["Directions"].data.foreach_get("vector", n.ravel())
        c = np.empty((count, 4), "f")
        geo.color_attributes["Pigment"].data.foreach_get("color_srgb", c.ravel())
        k = np.empty(count, np.int32)
        geo.attributes["Surface"].data.foreach_get("value", k)
        tex = np.empty((faces.size, 2), "f")
        geo.uv_layers[0].data.foreach_get("uv", tex.ravel())
        uv = np.zeros((count, 2), "f")
        uv[faces.ravel()] = tex
        mn = v.min(0)
        dim = np.maximum(v.max(0) - mn, 1.0e-5)
        put(np.uint16(np.round((v - mn) / dim * 65535.0)))
        put(np.int8(np.round(n.clip(-1, 1) * 127.0)))
        put(np.uint8(np.round(np.c_[c[:, :3] * 255, k])))
        put(uv.astype("e"))
        put(faces.astype("<u2" if count < 65536 else "<u4"))
        world["assets"].append([p.name, count, faces.size, mn, dim, p.copies, p.animated, p.shadow, at])
    print(
        "Scene bytes",
        len(data),
        "instances",
        sum(len(p.copies) for p in pieces.values()),
        "unique meshes",
        len(world["assets"]),
        flush=True,
    )
    (w / "world.json").write_text(
        json.dumps(world, ensure_ascii=False, separators=(",", ":"), default=safe)
    )
    (w / "world.raw").write_bytes(data)
    print("Browser geometry ready", round(time.time() - start, 1), flush=True)


def store():
    for a in B.context.screen.areas:
        if a.type == "VIEW_3D":
            v = a.spaces.active
            v.region_3d.view_perspective = "CAMERA"
            v.region_3d.view_camera_zoom = 6
            v.clip_end = 450
            v.clip_start = 0.033
            v.overlay.show_overlays = False
            v.shading.color_type = "VERTEX"
            v.shading.light = "STUDIO"
            v.shading.show_cavity = True
            v.shading.cavity_type = "WORLD"
    B.ops.file.pack_all()
    for im in D.images:
        if im.packed_file:
            name = Path(im.filepath).name
            im.filepath_raw = "//Surfaces/" + name
            for chunk in im.packed_files:
                chunk.filepath = "//Surfaces/" + name
    for sound in D.sounds:
        if not sound.packed_file:
            raise ValueError(sound.name)
    B.ops.wm.save_as_mainfile(filepath=str(w / "Vigilia.blend"), compress=True, relative_remap=False)
    print("Saved", time.time() - start, flush=True)


compose()
reset()
export_base()
if "indirect" in sys.argv:
    lights()
    import diffusion

    diffusion.cast(S, world, w)
else:
    encode()
if "preview" not in sys.argv and "indirect" not in sys.argv:
    herd()
    lights()
    import north

    north.dome(coll)
    if (w / "cycles.json").exists():
        import motion

        motion.animate(w, S, world, coll, valley.floor)
    if (w / "poses.json").exists():
        import studio

        studio.native(S, world, w)
    B.context.window.scene = S
    import optical

    optical.styling(S, world, coll)
    if (w / "solstice.bin").exists():
        import revel

        revel.midnight(w, S, coll)
    if (w / "crossing.json").exists():
        import lamp_bearer

        lamp_bearer.native(w, S, coll)
    S.frame_set(1)
    store()
