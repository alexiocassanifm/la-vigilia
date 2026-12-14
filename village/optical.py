"""Practical lights, snow and photographic response for the Cycles cameras."""

from math import *
from pathlib import Path
import json
import bpy as b
import numpy as np
from mathutils import Vector

D = b.data


def add(tree, name, x, y):
    node = tree.nodes.new(name)
    node.location = x, y
    return node


def output(scene, exterior):
    tree = D.node_groups.new(scene.name + " • Optics", "CompositorNodeTree")
    scene.compositing_node_group = tree
    scene.render.use_compositing = True
    scene.render.compositor_device = "CPU"
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    if exterior:
        scene.view_layers[0].use_pass_mist = True
        mist = scene.world.mist_settings
        mist.start = 3.0
        mist.depth = 84.0
        mist.falloff = "LINEAR"
    layers = add(tree, "CompositorNodeRLayers", -750, 420)
    layers.scene = scene
    image = layers.outputs["Image"]
    if exterior:
        curve = add(tree, "ShaderNodeMath", -478, 90)
        curve.name = curve.label = "Distance haze"
        curve.operation = "MULTIPLY"
        tree.links.new(layers.outputs["Mist"], curve.inputs[0])
        curve.inputs[1].default_value = 0.331
        mix = add(tree, "ShaderNodeMix", -232, 415)
        mix.data_type = "RGBA"
        tree.links.new(curve.outputs[0], mix.inputs[0])
        tree.links.new(image, mix.inputs[6])
        mix.inputs[7].default_value = (0.027, 0.063, 0.117, 1.0)
        image = mix.outputs[2]
    grade = add(tree, "CompositorNodeHueSat", -10, 395)
    grade.inputs["Saturation"].default_value = 0.937 if exterior else 0.945
    tree.links.new(image, grade.inputs["Image"])
    for j, (strength, size, cut) in enumerate(((0.514, 0.233, 0.966), (0.361, 0.443, 1.258))):
        glare = add(tree, "CompositorNodeGlare", 204 + 246 * j, 396)
        glare.inputs["Type"].default_value = "Fog Glow"
        glare.inputs["Strength"].default_value = strength if exterior else strength * 0.764
        glare.inputs["Quality"].default_value = "High" if not j else "Medium"
        glare.inputs["Threshold"].default_value = cut
        glare.inputs["Smoothness"].default_value = 0.334
        glare.inputs["Size"].default_value = size
        glare.inputs["Saturation"].default_value = 0.913
        glare.inputs["Tint"].default_value = (1.0, 0.876, 0.726, 1.0)
        tree.links.new(grade.outputs[0], glare.inputs["Image"])
        grade = glare
    sink = add(tree, "NodeGroupOutput", 741, 396)
    tree.links.new(grade.outputs["Image"], sink.inputs["Image"])
    scene.cycles.sample_clamp_indirect = 7.1
    scene.cycles.use_light_tree = True
    scene.cycles.transparent_max_bounces = 12
    scene.cycles.glossy_bounces = 5
    scene.cycles.transmission_bounces = 7
    scene.cycles.diffuse_bounces = 4
    scene.cycles.max_bounces = 10


def practicals(world, coll):
    fixtures = coll("Behind the glass")
    for key, _, _, _, _, copies, *_ in world["assets"]:
        if key not in world["showrooms"]:
            continue
        for x, y, z, a, w, d, h, *pose in copies:
            if d < 0.2:
                continue
            for index, (u, v, t, power, r) in enumerate(world["showrooms"][key]):
                light = D.lights.new("Taper" if index else "Pendant", "POINT")
                light.energy = (4.17 if index else 16.81) * w * h * power
                light.color = (1.0, 0.478, 0.207) if index else (1.0, 0.551, 0.261)
                light.shadow_soft_size = min(0.091, max(0.026, r * 1.27))
                light.use_custom_distance = True
                light.cutoff_distance = 2.76
                lamp = D.objects.new(light.name, light)
                lamp.location = (
                    x + cos(a) * u * w - sin(a) * v * d,
                    y + sin(a) * u * w + cos(a) * v * d,
                    z + t * h - (0.0 if index else 0.038),
                )
                fixtures.objects.link(lamp)
                if index:
                    energy = light.energy
                    phase = x * 0.961 + y * 1.471
                    for frame in range(1, 1490, 4):
                        t = frame / 24
                        light.energy = energy * (
                            1.0 + 0.041 * cos(7.313 * t + phase) + 0.025 * sin(14.753 * t + phase)
                        )
                        light.keyframe_insert(data_path="energy", frame=frame)
    lamp = D.lights.new("Track light", "SPOT")
    lamp.energy = 3.92
    lamp.spot_size = 1.392
    lamp.spot_blend = 0.52
    lamp.color = (1.0, 0.51, 0.163)
    lamp.shadow_soft_size = 0.048
    emitter = D.objects.new(lamp.name, lamp)
    fixtures.objects.link(emitter)
    emitter.parent = D.objects["Express / Engine"]
    emitter.location = (0.454, 0, 0.346)
    emitter.rotation_euler = Vector((1.0, 0.0, -0.269)).to_track_quat("-Z", "Y").to_euler()


def key_curve(socket, values, field, strength, offset, fps):
    for entry in values:
        socket.default_value = offset + entry[field] * strength
        socket.keyframe_insert(data_path="default_value", frame=1.0 + entry[0] * fps)


def ice_material(plate, values, fps):
    mat = D.materials.new("Frost on the far side" if plate else "Snow crystals")
    mat.use_nodes = True
    tree = mat.node_tree
    bs = tree.nodes["Principled BSDF"]
    bs.location = (140, -143)
    bs.inputs["Base Color"].default_value = (0.82, 0.91, 1.0, 1.0)
    bs.inputs["Emission Color"].default_value = (0.649, 0.806, 1.0, 1.0)
    bs.inputs["Emission Strength"].default_value = 2.84 if plate else 1.073
    bs.inputs["Roughness"].default_value = 0.84
    # Each crystal carries its own threshold on all six vertices.
    amount = add(tree, "ShaderNodeValue", -808, 528)
    amount.name = amount.label = "Snowfall"
    key_curve(amount.outputs[0], values, 1, 1.0, 0.0, fps)
    order = add(tree, "ShaderNodeAttribute", -816, 320)
    order.attribute_name = "Onset"
    gap = add(tree, "ShaderNodeMath", -548, 423)
    gap.operation = "SUBTRACT"
    tree.links.new(amount.outputs[0], gap.inputs[0])
    tree.links.new(order.outputs["Fac"], gap.inputs[1])
    fade = add(tree, "ShaderNodeMath", -339, 424)
    fade.operation = "MULTIPLY"
    fade.inputs[1].default_value = 7.66
    fade.use_clamp = True
    tree.links.new(gap.outputs[0], fade.inputs[0])
    density = fade.outputs[0]
    if plate:
        # Keep the moving particles in the aperture behind the mullions.
        geo = add(tree, "ShaderNodeNewGeometry", -844, -56)
        xyz = add(tree, "ShaderNodeSeparateXYZ", -639, -46)
        tree.links.new(geo.outputs["Position"], xyz.inputs[0])
        for i, (axis, function, bound) in enumerate(
            (
                (0, "LESS_THAN", 1.31),
                (0, "GREATER_THAN", -1.31),
                (2, "LESS_THAN", 3.088),
                (2, "GREATER_THAN", 0.915),
            )
        ):
            test = add(tree, "ShaderNodeMath", -428, -60 - i * 176)
            test.operation = function
            tree.links.new(xyz.outputs[axis], test.inputs[0])
            test.inputs[1].default_value = bound
            crop = add(tree, "ShaderNodeMath", -164, 228 - i * 187)
            crop.operation = "MULTIPLY"
            tree.links.new(density, crop.inputs[0])
            tree.links.new(test.outputs[0], crop.inputs[1])
            density = crop.outputs[0]
    else:
        # Project the offsets from each centre onto a plane normal to the
        # viewing ray. This feathers the flake edge without a camera constraint.
        ray = add(tree, "ShaderNodeNewGeometry", -1340, -185)
        offset = add(tree, "ShaderNodeAttribute", -1331, 99)
        offset.attribute_name = "Crystal"
        radial = add(tree, "ShaderNodeVectorMath", -1108, 1)
        radial.operation = "CROSS_PRODUCT"
        tree.links.new(offset.outputs["Vector"], radial.inputs[0])
        tree.links.new(ray.outputs["Incoming"], radial.inputs[1])
        radius = add(tree, "ShaderNodeVectorMath", -884, 1)
        radius.operation = "LENGTH"
        tree.links.new(radial.outputs[0], radius.inputs[0])
        camera = add(tree, "ShaderNodeCameraData", -871, -302)
        distance = camera.outputs["View Distance"]
        for index, (value, lo, hi, a, c) in enumerate(
            (
                (radius.outputs["Value"], 0.137, 0.686, 1.0, 0.0),
                (distance, 0.341, 1.52, 0.0, 1.0),
                (distance, 10.0, 28.0, 1.0, 0.017),
            )
        ):
            mask = add(tree, "ShaderNodeMapRange", -624, 31 - index * 308)
            mask.interpolation_type = "SMOOTHSTEP"
            mask.clamp = True
            tree.links.new(value, mask.inputs[0])
            for i, param in enumerate((lo, hi, a, c), 1):
                mask.inputs[i].default_value = param
            apply = add(tree, "ShaderNodeMath", -223, 149 - index * 194)
            apply.operation = "MULTIPLY"
            tree.links.new(density, apply.inputs[0])
            tree.links.new(mask.outputs[0], apply.inputs[1])
            density = apply.outputs[0]
    through = add(tree, "ShaderNodeBsdfTransparent", 152, 177)
    bsdf = add(tree, "ShaderNodeMixShader", 504, 392)
    tree.links.new(density, bsdf.inputs[0])
    tree.links.new(through.outputs[0], bsdf.inputs[1])
    tree.links.new(bs.outputs[0], bsdf.inputs[2])
    sink = tree.nodes["Material Output"]
    sink.location = (769, 395)
    tree.links.new(bsdf.outputs[0], sink.inputs["Surface"])
    if hasattr(mat, "cycles") and hasattr(mat.cycles, "emission_sampling"):
        mat.cycles.emission_sampling = "NONE"
    return mat


def crystals(name, n, centers, rad, mat, seed, plate):
    # The different fall speeds and wind response come from rigid motion of
    # sparsely populated layers. The whole timeline fits into each volume.
    corners = np.array(
        [
            [1.0, 0.0, 0.0],
            [-1.0, 0.0, 0.0],
            [0.0, 1.0, 0.0],
            [0.0, -1.0, 0.0],
            [0, 0, 0.68],
            [0.0, 0.0, -0.68],
        ]
    )
    faces = np.array(
        [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [0, 5, 2], [2, 5, 1], [1, 5, 3], [3, 5, 0]], "i"
    )
    size = seed.uniform(0.48, 1.251, (n, 1, 1)) * rad
    v = seed.normal(0.0, 1.0, (n, 3))
    v /= np.linalg.norm(v, axis=-1)[:, None]
    u = np.cross(v, [0, 1, 0])
    u /= np.linalg.norm(u, axis=-1)[:, None]
    R = np.stack([u, np.cross(v, u), v], axis=1)
    offsets = corners[None, :, :] @ R
    p = centers + size * offsets * (1.0 if plate else 1.261)
    if plate:
        p[:, :, 1] = centers[:, :, 1] + (p[:, :, 1] - centers[:, :, 1]) * 0.42
    mesh = D.meshes.new(name)
    mesh.vertices.add(n * 6)
    mesh.vertices.foreach_set("co", np.ascontiguousarray(p, "f").ravel())
    mesh.loops.add(n * 24)
    mesh.loops.foreach_set("vertex_index", (faces + 6 * np.arange(n, dtype="i")[:, None, None]).ravel())
    mesh.polygons.add(n * 8)
    mesh.polygons.foreach_set("loop_start", np.arange(0, n * 24, 3, dtype="i"))
    rank = mesh.attributes.new("Onset", "FLOAT", "POINT")
    onset = np.repeat(seed.uniform(0.008, 0.871, n).astype("f"), 6)
    rank.data.foreach_set("value", onset)
    if not plate:
        radial = mesh.attributes.new("Crystal", "FLOAT_VECTOR", "POINT")
        radial.data.foreach_set("vector", np.ascontiguousarray(offsets, "f").ravel())
    mesh.materials.append(mat)
    mesh.update(calc_edges=True)
    obj = D.objects.new(name, mesh)
    obj.visible_shadow = False
    obj.visible_diffuse = False
    obj.visible_volume_scatter = False
    obj.hide_select = True
    obj.display_type = "WIRE"
    return obj


def snowfield(scene, group, values, plate=False):
    seconds = (scene.frame_end - 1.0) / scene.render.fps
    values = [row for row in values if row[0] <= seconds + 0.125]
    mat = ice_material(plate, values, scene.render.fps)
    seed = np.random.default_rng(128781 if plate else 167921)
    flows = (
        ((1560, 0.0057, 0.19, 0.207), (1373, 0.0081, 0.245, 0.238), (919, 0.0104, 0.346, 0.339))
        if plate
        else (
            (21013, 0.00849, 0.414, 0.639),
            (21356, 0.0106, 0.612, 0.807),
            (19813, 0.0129, 0.708, 0.991),
            (14343, 0.0187, 0.712, 1.054),
            (14897, 0.0124, 0.577, 0.805),
            (13691, 0.0171, 0.836, 1.184),
            (6125, 0.0201, 0.674, 0.813),
        )
    )
    old_scene = b.context.window.scene
    b.context.window.scene = scene
    for layer, (n, rad, fall, wind) in enumerate(flows):
        if plate:
            box = ((-4.37, 2.633, 0.84), (1.946, 2.637, 3.37 + fall * seconds))
        elif layer < 4:
            box = ((-34.0, -25.0, -0.7), (24.0, 22.0, 17.0 + fall * seconds))
        else:
            box = ((-17.0, -21.7, -0.7), (9.0, 15.93, 9.0 + fall * seconds))
        centers = seed.uniform(*box, (n, 1, 3))
        name = ("Beyond the pane" if plate else "Snowfall") + " %d" % (layer + 1)
        ob = crystals(name, n, centers, rad, mat, seed, plate)
        group.objects.link(ob)
        ob.hide_set(True)
        for t, rate, cover, wx, wy, gust, *sky in values:
            drift = 0.061 if plate else 0.183
            freq = 0.71 + layer * 0.216
            ob.location = (
                wind * wx + drift * sin(t * freq + layer) + 0.249 * drift * sin(2.78 * t + layer),
                0.0 if plate else wind * wy + 0.158 * cos(freq * t + 2.01 * layer),
                -fall * t + 0.219 * drift * cos(t * 2.381 + layer),
            )
            ob.keyframe_insert(data_path="location", frame=1.0 + t * scene.render.fps)
    scene.frame_set(1)
    b.context.window.scene = old_scene


def sky_cover(scene, values):
    stars = next(n for n in D.materials["Moon and stars"].node_tree.nodes if n.type == "EMISSION")
    key_curve(stars.inputs[1], values, 7, 0.877, 0.123, scene.render.fps)
    for k in range(2):
        band = D.materials["Aurora " + str(k)]
        key_curve(band.node_tree.nodes["Polar light"].inputs[1], values, 6, 1.0, 0.0, scene.render.fps)
    sun = D.lights["Moon above the water"]
    for row in values:
        sun.energy = 0.821 * row[7]
        sun.keyframe_insert(data_path="energy", frame=1.0 + row[0] * scene.render.fps)
    curve = scene.compositing_node_group.nodes["Distance haze"]
    key_curve(curve.inputs[1], values, 2, 0.306, 0.287, scene.render.fps)


def styling(scene, world, coll):
    practicals(world, coll)
    alpine_line(scene, world, coll)
    output(scene, True)
    room = D.scenes.get("La Bottega")
    values = json.loads(Path(__file__).with_name("flurries.json").read_text())
    sky_cover(scene, values)
    snowfield(scene, coll("Falling snow"), values)
    if room:
        output(room, False)
        pane = D.materials["Night through glass"].node_tree.nodes["North light"]
        key_curve(pane.inputs[1], values, 2, -0.474, 1.491, room.render.fps)
        group = D.collections.new("Beyond the glass")
        room.collection.children.link(group)
        snowfield(room, group, values, True)
    scene.frame_set(1)
    scene.render.filepath = "//Frames/Ponte_"
    scene.view_settings.exposure = 0.213
    for ob in scene.objects:
        if ob.type != "CAMERA":
            continue
        stop = ob.data.dof
        if ob.name in ("Ginger", "The feeding tray") or ob.name.endswith(
            (" interior", " counter", " window")
        ):
            continue
        stop.use_dof = True
        stop.focus_distance = {
            "The station": 4.871,
            "Northbound": 7.061,
            "Bridge light": 2.516,
            "Window train": 2.161,
            "Letters for the Pole": 2.029,
            "Workshop facade": 7.10,
        }.get(ob.name, 12.46)
        stop.aperture_fstop = {
            "Bridge light": 1.39,
            "Window train": 2.24,
            "Letters for the Pole": 1.512,
        }.get(ob.name, 4.36)
        stop.aperture_blades = 9
        if ob.name == "Workshop facade":
            ob.location = (-4.26, 8.3, 1.68)
            ob.rotation_euler = Vector((0.0694, 0.9741, 0.2231)).to_track_quat("-Z", "Y").to_euler()
            ob.data.lens = 20.42


def alpine_line(scene, world, coll):
    from mathutils import Quaternion
    from pathlib import Path
    import bmesh

    group = coll("Alpine railway")
    engine = D.objects["Northbound / No 24"]
    for car, point, power in [
        ("No 24", (1.429, 0, 1.702), 216),
        ("No 24", (-1, 0.759, 1.812), 6.7),
        ("No 24", (-1, -0.759, 1.812), 6.7),
        ("Vista", (0.989, 0, 1.856), 15.1),
        ("Vista", (-0.989, 0, 1.856), 15.1),
        ("Lantern", (0, 0.743, 1.69), 9.2),
        ("Lantern", (0, -0.743, 1.69), 9.2),
    ]:
        beam = power > 100
        lamp = D.lights.new("Parabolic headlight" if beam else "Carriage lamp", "SPOT" if beam else "POINT")
        lamp.energy = power
        lamp.shadow_soft_size = 0.119 if beam else 0.187
        lamp.color = (1, 0.597, 0.184)
        if beam:
            lamp.spot_size = 1.106
            lamp.spot_blend = 0.637
        obj = D.objects.new(lamp.name, lamp)
        group.objects.link(obj)
        obj.parent = D.objects["Northbound / " + car]
        obj.location = point
        obj.rotation_euler = Vector((1, 0, -0.209)).to_track_quat("-Z", "Y").to_euler()
    for title, car, point, angle, pitch, lens in [
        ("Engine view", "No 24", (1.37, -0.211, 1.986), 0.037, -0.137, 16.9),
        ("Observation car", "Vista", (0.032, 0.137, 1.669), 1.297, -0.091, 16.4),
    ]:
        cam = D.cameras.new(title)
        cam.lens = lens
        cam.clip_start = 0.034
        cam.clip_end = 365
        eye = D.objects.new(title, cam)
        group.objects.link(eye)
        eye.parent = D.objects["Northbound / " + car]
        eye.location = point
        eye.rotation_euler = (
            Vector((cos(angle), -sin(angle), tan(pitch))).to_track_quat("-Z", "Y").to_euler()
        )
    m = D.materials.new("Steam")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    coords = add(t, "ShaderNodeTexCoord", -890, 138)
    objinfo = add(t, "ShaderNodeObjectInfo", -379, -375)
    noise = add(t, "ShaderNodeTexNoise", -648, 21)
    noise.inputs["Scale"].default_value = 3.63
    noise.inputs["Detail"].default_value = 3.27
    noise.inputs["Roughness"].default_value = 0.649
    noise.inputs["Distortion"].default_value = 0.188
    t.links.new(coords.outputs["Generated"], noise.inputs["Vector"])
    dist = add(t, "ShaderNodeVectorMath", -645, 254)
    dist.operation = "DISTANCE"
    dist.inputs[1].default_value = (0.5, 0.5, 0.5)
    t.links.new(coords.outputs["Generated"], dist.inputs[0])

    def mathnode(op, x, y, a, c):
        nd = add(t, "ShaderNodeMath", x, y)
        nd.operation = op
        for i, k in enumerate([a, c]):
            if isinstance(k, float):
                nd.inputs[i].default_value = k
            else:
                t.links.new(k, nd.inputs[i])
        return nd.outputs[0]

    radial = mathnode(
        "MAXIMUM", -247, 237, 0.0, mathnode("SUBTRACT", -455, 213, 0.46, dist.outputs["Value"])
    )
    texture = mathnode("MAXIMUM", -245, 14, 0.0, mathnode("SUBTRACT", -439, 6, noise.outputs["Fac"], 0.334))
    density = mathnode(
        "MULTIPLY",
        158,
        214,
        mathnode("MULTIPLY", -54, 191, radial, texture),
        mathnode("MULTIPLY", -26, -34, objinfo.outputs["Alpha"], 31.0),
    )
    cloud = add(t, "ShaderNodeVolumeScatter", 377, 105)
    cloud.inputs["Color"].default_value = (0.78, 0.846, 0.937, 1.0)
    cloud.inputs["Anisotropy"].default_value = 0.087
    t.links.new(density, cloud.inputs["Density"])
    out = add(t, "ShaderNodeOutputMaterial", 607, 121)
    t.links.new(cloud.outputs[0], out.inputs["Volume"])
    g = D.meshes.new("Pressure front")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    bm.to_mesh(g)
    bm.free()
    g.materials.append(m)
    track = json.loads(Path(__file__).with_name("cycles.json").read_text())[engine.name]
    n = len(track) - 1
    # A plume travels with the wind once released. The next pulse starts only
    # after its predecessor has completely faded from this volume.
    for i in range(19):
        o = D.objects.new("Whistle steam", g)
        group.objects.link(o)
        o.display_type = "WIRE"
        for k in range(i - 19, n + 1, 19):
            u, v, z, x, y, r, w, *_ = track[(k * 2) % n]
            origin = Vector((u, v, z)) + Quaternion((w, x, y, r)) @ Vector((0.681, 0, 2.079))
            amp = 0.881 + 0.196 * sin(1.014 * k) + 0.104 * cos(0.638 * k)
            for age in [0, 0.25, 0.5, 1.25, 2.5, 4, 6, 8, 11, 14, 16, 17.4, 18, 18.75]:
                t = age / 6
                frame = 1 + 4 * (k + age)
                o.location = origin + Vector(
                    (
                        0.189 * t * t + 0.123 * t * sin(0.481 * k),
                        0.171 * t + 0.137 * t * sin(0.323 * k),
                        amp * (1.021 * t + 0.284 * sqrt(t)),
                    )
                )
                o.scale = Vector((1.1, 1.026, 1.164)) * (0.172 + 0.357 * t + 0.093 * sqrt(t))
                o.rotation_euler = (t * 0.49, k * 0.367, 0.721 * k - 0.31 * t)
                o.color = (1.0, 1.0, 1.0, min(1.0, age * 2.7) * max(0.0, 1 - t / 2.89) ** 2 * 0.824)
                for prop in ["location", "scale", "rotation_euler", "color"]:
                    o.keyframe_insert(data_path=prop, frame=frame)
