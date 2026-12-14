"""Native Blender arrangements for the workshop and the six voice performances."""

import bpy
import numpy as np
from mathutils import Vector
from math import *
from pathlib import Path
import json, os, base64, zlib

D = bpy.data


def frost():
    # A cold window plate in local UV space.
    size = 1024
    rng = np.random.default_rng(12898)
    y, x = np.mgrid[0:size, 0:size] / (size - 1)
    z = (y - 0.307) * 2.1
    u = (x - 0.5) * 2.8
    hue = np.clip(y**1.26, 0.0, 1.0)[..., None]
    image = np.array([0.136, 0.377, 0.718]) * (1 - hue) + hue * np.array([0.01, 0.018, 0.111])
    dist = np.hypot(u - 0.834, z - 0.895)
    image += np.array([0.297, 0.539, 0.833]) * (0.037 / (0.047 + dist * dist))[..., None]
    image[dist < 0.143] = [1.861, 2.13, 2.431]
    peaks = 0.048 + np.sin(5.3 * x + 0.12) * 0.17 + np.cos(8.8 * x) * 0.116 + 0.031 * np.sin(78 * x)
    image[z < peaks] = [0.079, 0.136, 0.286]
    for j in range(35):
        loc = rng.uniform(-1.43, 1.43)
        root = rng.uniform(-0.863, -0.434)
        height = rng.uniform(0.39, 1.113)
        h = (z - root) / height
        w = height * 0.19 * (1.0 - h) * (0.69 + 0.32 * (-h * 6 % 1))
        mask = (h >= 0) & (h < 1) & (abs(u - loc) < w)
        image[mask] = np.array([0.012, 0.052, 0.098]) * rng.uniform(0.77, 1.46)
        image[mask & (abs(u - loc) > w * 0.84)] = [0.118, 0.218, 0.314]
    # Fixed stars belong to the open sky above the valley.
    for j in range(180):
        a, b = rng.integers(10, size - 11, size=2)
        if z[a, b] < max(peaks[a, b] + 0.12, 0.39) or dist[a, b] < 0.227:
            continue
        r = rng.uniform(0.59, 1.88)
        q, t = np.mgrid[-9:10, -9:10]
        image[a - 9 : a + 10, b - 9 : b + 10] += (
            np.exp(-(q * q + t * t) / r**2)[..., None] * rng.uniform(0.17, 1.15) * [0.73, 0.91, 1.0]
        )
    plate = D.images.new("Polar night", width=size, height=size, alpha=True, float_buffer=False)
    plate.colorspace_settings.name = "Non-Color"
    rgba = np.empty((size, size, 4), "f")
    rgba[:, :, :3] = image
    rgba[:, :, 3] = 1
    plate.pixels.foreach_set(rgba.ravel())
    plate.update()
    plate.file_format = "PNG"
    plate.filepath_raw = "//Surfaces/north_window.png"
    plate.pack()
    tree = D.materials["Night through glass"].node_tree
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = plate
    tex.location = (-404, -343)
    emission = tree.nodes.new("ShaderNodeEmission")
    emission.name = "North light"
    emission.inputs[1].default_value = 1.462
    tree.links.new(tex.outputs["Color"], emission.inputs[0])
    tree.links.new(emission.outputs[0], tree.nodes["Material Output"].inputs["Surface"])


def portrait_shapes(archive, animation):
    for role, targets in archive.items():
        ob = D.objects["Bottega / " + role]
        basis = ob.shape_key_add(name="Basis", from_mix=False)
        coords = np.empty((len(ob.data.vertices), 3), "f")
        basis.data.foreach_get("co", coords.ravel())
        keys = ob.data.shape_keys
        act = D.actions.new("Expression / " + role)
        curves = keys.animation_data_create()
        curves.action = act
        slot = act.slots.new(id_type="KEY", name=role)
        curves.action_slot = slot
        strip = act.layers.new("Performance").strips.new(type="KEYFRAME")
        bag = strip.channelbag(slot, ensure=True)
        for label, packets in targets.items():
            target = ob.shape_key_add(name=label, from_mix=False)
            v = coords.copy()
            for at, count, step, data in packets:
                raw = zlib.decompress(base64.b64decode(data))
                d = np.frombuffer(raw, "<i2").reshape(3, count).T.astype("f")
                v[at : at + count] += d * step
            target.data.foreach_set("co", v.ravel())
            col = np.asarray(animation[role][label], "f")
            assert np.isfinite(col).all() and col.min() >= 0 and col.max() <= 1, (
                role,
                label,
                col.min(),
                col.max(),
            )
            moving = np.abs(np.diff(col)) > 1e-7
            active = np.r_[True, moving] | np.r_[moving, True]
            xy = np.column_stack((np.nonzero(active)[0] + 1, col[active])).astype("f")
            fc = bag.fcurves.new(data_path=target.path_from_id("value"))
            fc.keyframe_points.add(len(xy))
            fc.keyframe_points.foreach_set("co", xy.ravel())
            for pt in fc.keyframe_points:
                pt.interpolation = "LINEAR"
            fc.update()


def curves(ob, array):
    ob.rotation_mode = "QUATERNION"
    trajectory = np.asarray(array)
    rot = trajectory[:, [6, 3, 4, 5]]
    for i in range(1, len(rot)):
        if np.dot(rot[i], rot[i - 1]) < 0:
            rot[i] *= -1
    action = D.actions.new(ob.name)
    ob.animation_data_create()
    ob.animation_data.action = action
    slot = action.slots.new(id_type="OBJECT", name=ob.name)
    ob.animation_data.action_slot = slot
    layer = action.layers.new("Performance")
    bag = layer.strips.new(type="KEYFRAME").channelbag(slot, ensure=True)
    for prop, vals in [
        ("location", trajectory[:, :3]),
        ("rotation_quaternion", rot),
        ("scale", trajectory[:, 7:10]),
    ]:
        setattr(ob, prop, vals[0])
        for i, col in enumerate(vals.T):
            if np.ptp(col) < 1e-6:
                continue
            slope = np.abs(np.diff(col)) > 1.0e-7
            active = np.r_[True, slope] | np.r_[slope, True]
            xy = np.column_stack(((np.nonzero(active)[0] + 1), col[active])).astype("f")
            fc = bag.fcurves.new(data_path=prop, index=i)
            fc.keyframe_points.add(len(xy))
            fc.keyframe_points.foreach_set("co", xy.ravel())
            for pt in fc.keyframe_points:
                pt.interpolation = "LINEAR"
            fc.update()


def native(scenery, world, w):
    os.chdir(w)
    main = bpy.context.window
    S = D.scenes.new("La Bottega")
    for key in ["La Bottega", "Babbo Natale"]:
        c = D.collections[key]
        scenery.collection.children.unlink(c)
        S.collection.children.link(c)
    S.render.engine = "CYCLES"
    S.cycles.samples = 80
    S.cycles.use_denoising = True
    S.cycles.max_bounces = 6
    S.cycles.transparent_max_bounces = 10
    S.render.resolution_x = 1920
    S.render.resolution_y = 1080
    S.render.resolution_percentage = 100
    S.render.image_settings.file_format = "PNG"
    S.render.filepath = "//Frames/Bottega_"
    S.render.fps = 24
    S.unit_settings.system = "METRIC"
    S.frame_start = 1
    S.frame_end = 24 * 91
    S.view_settings.view_transform = "AgX"
    S.view_settings.look = "AgX - High Contrast"
    S.view_settings.exposure = -0.577
    S.world = D.worlds.new("December evening")
    S.world.color = (0.049, 0.079, 0.161)
    S.render.use_sequencer = False
    S.sync_mode = "AUDIO_SYNC"
    if main:
        main.scene = S
    optics = D.collections.new("Lamps and lenses")
    S.collection.children.link(optics)
    frost()

    def camera(name, location, aim, lens, focus, stop):
        cam = D.cameras.new(name)
        cam.lens = lens
        cam.clip_start = 0.034
        cam.clip_end = 52.0
        ob = D.objects.new(name, cam)
        optics.objects.link(ob)
        ob.location = location
        ob.rotation_euler = (Vector(aim) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
        cam.dof.use_dof = True
        cam.dof.focus_distance = focus
        cam.dof.aperture_fstop = stop
        cam.dof.aperture_blades = 9
        return ob

    S.camera = camera("At the writing desk", (0, -1.966, 1.543), (0.0, 0.45, 1.515), 28.3, 2.187, 1.79)
    camera("Across the desk", (0.018, -1.471, 1.67), (0.0, 0.306, 1.647), 46.66, 1.706, 5.29)
    camera("From the door", (0.0, -3.624, 1.63), (0.0, 0.124, 1.356), 19.7, 3.98, 7.1)
    camera("In the mirror", (1.096, -1.837, 1.641), (2.66, 0.25, 1.37), 21.25, 4.7, 6.1)

    def light(name, where, power, rgb, size, aim=None):
        data = D.lights.new(name, "AREA" if aim is not None else "POINT")
        data.energy = power
        data.color = rgb
        ob = D.objects.new(name, data)
        optics.objects.link(ob)
        ob.location = where
        if aim is None:
            data.shadow_soft_size = size
        else:
            data.shape = "DISK"
            data.size = size
            ob.rotation_euler = (Vector(aim) - Vector(where)).to_track_quat("-Z", "Y").to_euler()
        return data

    light("Sidelight", (-1.39, -1.198, 2.74), 89.0, (1.0, 0.693, 0.472), 1.12, (0.0, 0.351, 1.538))
    light("Ice light", (1.14, 1.786, 2.676), 149.0, (0.32, 0.578, 1.0), 1.289, (0.0, 0.51, 1.61))
    light("Softbox", (0.94, -1.981, 1.981), 29.0, (1.0, 0.817, 0.668), 1.39, (0.0, 0.54, 1.67))
    light("Desk light", (1.196, -0.226, 1.392), 8.4, (1.0, 0.587, 0.226), 0.108)
    fire = light("Yule log", (-2.569, 1.359, 0.74), 44.0, (1.0, 0.267, 0.059), 0.31)
    light("Fir glow", (-2.997, -0.89, 1.744), 13.0, (1.0, 0.472, 0.117), 0.316)
    light("Toys", (2.619, 1.369, 2.656), 32.0, (1.0, 0.53, 0.237), 0.68, (2.622, 2.193, 1.768))
    for side in (-1, 1):
        light("Door lantern", (side * 1.234, -3.871, 1.865), 19.0, (1.0, 0.581, 0.246), 0.169)
    import glow

    glow.flame(optics, "Atelier", (-2.56, 1.692, 0.419), 0.0, 1.04, 0.0, S.frame_end)
    glow.light(D.objects["Yule log"], (-2.56, 1.579, 0.756), 0.0, 0.0, S.frame_end)
    for name, (parent, position, angles) in world["cabin"]["parts"].items():
        obj = D.objects["Bottega / " + name]
        if parent:
            obj.parent = D.objects["Bottega / " + parent]
        obj.location = position
        obj.rotation_mode = "ZYX"
        obj.rotation_euler = angles
    action = json.loads((w / "poses.json").read_text())
    for name, trajectory in action["poses"].items():
        curves(D.objects[name], trajectory)
    portrait_shapes(world["cabin"]["features"], action["features"])
    tracks = S.sequence_editor_create().strips
    for i, (name, at) in enumerate(zip(action["names"], action["start"])):
        frame = round(at * 24) + 1
        S.timeline_markers.new(name, frame=frame)
        folder = "//Voci/en/" if i < 3 else "//Voci/"
        seq = tracks.new_sound(name, folder + name + ".mp3", channel=2, frame_start=frame)
        seq.volume = 1.0
    music = tracks.new_sound("Noel", "//Voci/Noel.mp3", channel=1, frame_start=1)
    music.frame_final_duration = 1080
    reprise = tracks.new_sound("Noel / Reprise", "//Voci/Noel.mp3", channel=1, frame_start=1081)
    if reprise.sound != music.sound:
        copy = reprise.sound
        reprise.sound = music.sound
        if not copy.users:
            D.sounds.remove(copy)
    reprise.frame_final_duration = S.frame_end - 1080
    for strip, first, last in ((music, 1, 1080), (reprise, 1081, S.frame_end)):
        for f, vol in [(first, 0.0), (first + 19, 0.074), (last - 40, 0.074), (last, 0.0)]:
            strip.volume = vol
            strip.keyframe_insert(data_path="volume", frame=f)
    S.frame_set(1)
    bpy.context.view_layer.update()
    return S
