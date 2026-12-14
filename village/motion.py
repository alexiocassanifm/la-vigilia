from pathlib import Path
import bpy as B
import numpy as np
from math import *
from mathutils import Quaternion, Vector
import json

D = B.data


def animate(directory, S, world, coll, floor):
    data = json.loads((directory / "cycles.json").read_text())
    piano_roll(data.pop("sheet"))
    cables(directory, S, world)
    for rig in world["residents"]:
        group = coll(rig["name"])
        handle = D.objects.new(rig["name"], None)
        group.objects.link(handle)
        handle.empty_display_type = "CIRCLE"
        handle.empty_display_size = 0.34
        for key, (n, p, parent) in rig["parts"].items():
            o = D.objects[n]
            o.parent = D.objects[rig["parts"][parent][0]] if parent else handle
            o.rotation_mode = "QUATERNION"
        if rig["name"] == "Timo":
            light = D.lights.new("Wick", "POINT")
            light.energy = 15
            light.color = (1.0, 0.452, 0.133)
            light.shadow_soft_size = 0.142
            o = D.objects.new("Hand lantern", light)
            group.objects.link(o)
            o.parent = D.objects["Timo Lantern"]
            o.location = (0, 0, -0.249)
    # Quaternion signs must be continuous at the change of heading.
    for name, trajectory in data.items():
        ob = D.objects[name]
        ob.rotation_mode = "QUATERNION"
        m = np.asarray(trajectory)
        stride = 1 if name.startswith(("Robin / ", "Tit / ", "Ginger / ", "Tavern / Key ")) else 2
        r = m[:, [6, 3, 4, 5]]
        for j in range(1, len(r)):
            if np.dot(r[j], r[j - 1]) < 0:
                r[j] *= -1
        for prop, a in [("location", m[:, :3]), ("rotation_quaternion", r), ("scale", m[:, 7:10])]:
            mod = abs(a - a[:1]).max() > 0.00004
            if not mod:
                setattr(ob, prop, a[0])
                continue
            for j in range(len(a)):
                if 0 < j < len(a) - 1 and np.max(np.abs(a[j - 1 : j + 2] - a[j])) < 0.000011:
                    continue
                setattr(ob, prop, a[j])
                ob.keyframe_insert(data_path=prop, frame=1 + j * stride)
        if name in {"Nora Letter", "Crossing / Carrot", "Offering", "Ginger / Mitten"}:
            for j, q in enumerate(m[:, 10]):
                if not j or q != m[j - 1, 10]:
                    ob.hide_render = ob.hide_viewport = not bool(q)
                    ob.keyframe_insert(data_path="hide_render", frame=1 + j * stride)
                    ob.keyframe_insert(data_path="hide_viewport", frame=1 + j * stride)
    S.frame_end = 2 * (len(data["Timo"]) - 1)
    for name in ["Carousel", "Calling bell"]:
        o = D.objects[name]
        for j in range(8):
            f = 1 + j * 207
            if name == "Carousel":
                o.rotation_euler.z = j * 4 * pi
                o.keyframe_insert(data_path="rotation_euler", index=2, frame=f)
                o.rotation_euler.z = (j + 1) * 4 * pi
                o.keyframe_insert(data_path="rotation_euler", index=2, frame=f + 109)
            else:
                for k in range(27):
                    t = k / 8
                    o.rotation_euler.x = 0.62 * sin(t * 6.522) * exp(-1.04 * t)
                    o.keyframe_insert(data_path="rotation_euler", index=0, frame=f + k * 3)
    # The paper is an interactive prop. Store it inside the letterbox in the rest pose.
    paper = D.objects["Wax seal"]
    paper.location += paper.rotation_euler.to_matrix() @ Vector((0, 0, -0.191))
    S.frame_set(1)
    B.context.view_layer.update()
    print("Village animation", len(D.actions), "channels", S.frame_end, flush=True)


def cables(directory, S, world):
    # A sine and cosine pair for each mode shares the gusts of the snowfall.
    obj = D.objects["Strings of light"]
    obj.shape_key_add(name="Rest")
    pos = np.empty(len(obj.data.vertices) * 3, "f")
    obj.data.vertices.foreach_get("co", pos)
    pos = pos.reshape(-1, 3)
    modes = np.zeros((6, *pos.shape), "f")
    for j, cable in enumerate(world["festoons"]):
        nx, ny = cable["normal"]
        n = cable["intervals"]
        axis = np.array([nx, ny, 0])
        for i, (start, count, top, halo) in enumerate(cable["beads"], 1):
            u = i / n
            a = pi * u
            c = sin(a) * cable["sag"] * 0.827
            q = cable["first"] + 5 * i
            a0 = j * 1.516
            b0 = -j * 0.852
            loaded = np.array(
                [
                    0.274 * nx * c,
                    0.274 * ny * c,
                    0.147 * c * cos(a0),
                    0.147 * c * sin(a0),
                    -0.051 * sin(2 * a) * cable["sag"] * 0.827 * sin(b0),
                    0.051 * sin(2 * a) * cable["sag"] * 0.827 * cos(b0),
                ]
            )
            modes[:, q : q + 5, :] = loaded[:, None, None] * axis
            pendulum = np.array(
                [
                    0.203 * nx,
                    0.203 * ny,
                    0.134 * cos(a0 - 0.53),
                    0.134 * sin(a0 - 0.53),
                    0.073 * cos(b0 - 1.071 * u),
                    0.073 * sin(b0 - 1.071 * u),
                ]
            )
            drop = top - pos[start : start + count, 2]
            modes[:, start : start + count, :] = (loaded[:, None] + pendulum[:, None] * drop)[
                :, :, None
            ] * axis
    knots = json.loads((directory / "flurries.json").read_text())
    for i, coords in enumerate(modes):
        key = obj.shape_key_add(
            name=("Crosswind", "Headwind", "Long wave", "Long phase", "Short wave", "Short phase")[i],
            from_mix=False,
        )
        key.slider_min = -2.0
        key.slider_max = 2.0
        key.data.foreach_set("co", np.ascontiguousarray(pos + coords, dtype="f").ravel())
        for t, snow, cloud, x, y, gust, *rest in knots:
            vx = (
                0.164
                + 0.32349 * sin(0.263 * t)
                + 0.174717 * cos(0.719 * t - 0.37)
                + 0.155568 * cos(1.389 * t + 0.376)
            )
            vy = 0.049 + 0.23014 * cos(0.311 * t) - 0.191568 * sin(0.921 * t - 0.281)
            swell = 0.477 + 0.781 * gust
            key.value = (
                vx,
                vy,
                sin(1.763 * t) * swell,
                cos(1.763 * t) * swell,
                sin(2.854 * t) * swell,
                cos(2.854 * t) * swell,
            )[i]
            key.keyframe_insert(data_path="value", frame=1 + int(t * 24))


def piano_roll(events):
    # Sparse keys at the two ends of the sight glass. Each hole is reused only
    # after its trailing edge has disappeared behind the lower spindle.
    ob = D.objects["Tavern / Music roll"]
    strip = ob.data
    slots = len(strip.vertices) // 4
    top = 0.299
    bottom = 0.001
    for i, point in enumerate(strip.vertices):
        point.co = ((1 if i % 4 in (1, 2) else -1) * 0.001477, 0, top)
    ob.shape_key_add(name="Paper")
    for slot in range(slots):
        tracks = []
        for tag in ("Pitch", "Strike", "Damper"):
            key = ob.shape_key_add(name=tag + " %02d" % slot, from_mix=False)
            key.slider_min = -1.0
            for j in range(4):
                p = key.data[4 * slot + j].co
                if tag == "Pitch":
                    p.x += 0.216
                elif (tag == "Strike") == (j < 2):
                    p.z = bottom
            tracks.append(key)

        def mark(layer, time, value):
            k = tracks[layer]
            k.value = value
            k.keyframe_insert(data_path="value", frame=1 + time * 24)

        last = -1e5
        for start, note, duration in events[slot::slots]:
            at = start + (0.04 - top) / 0.053
            end = start + (0.04 - bottom) / 0.053 + duration
            assert last < at
            shift = (note - 64.5) * 0.00378 / 0.216
            mark(0, at, shift)
            mark(0, end, shift)
            for layer in (1, 2):
                strike = start + (duration if layer == 2 else 0)
                mark(layer, at - 0.025, 0)
                mark(layer, strike + (0.04 - top) / 0.053, 0)
                mark(layer, strike + (0.04 - bottom) / 0.053, 1)
                mark(layer, end + 0.025, 1)
                mark(layer, end + 0.106, 0)
            last = end + 0.106
    anim = strip.shape_keys.animation_data
    for layer in anim.action.layers:
        for section in layer.strips:
            for bag in section.channelbags:
                for curve in bag.fcurves:
                    for knot in curve.keyframe_points:
                        knot.interpolation = "LINEAR"
