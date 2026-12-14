"""Camera, traces and linked reindeer for the moon crossing."""

from pathlib import Path
import json
from math import *
import bpy as b
import numpy as np

D = b.data


def envelope(ob, label, frames, values):
    a = np.asarray(values, dtype=np.float32)
    scalar = a.ndim == 1
    if scalar:
        a = a[:, None]
    setattr(ob, label, float(a[0, 0]) if scalar else a[0])
    if abs(a - a[0]).max() < 0.000003:
        return
    ob.keyframe_insert(data_path=label, frame=int(frames[0]))
    action = ob.animation_data.action
    curves = action.layers[0].strips[0].channelbag(ob.animation_data.action_slot).fcurves
    for i in range(a.shape[1]):
        curve = curves.find(label, index=i)
        points = curve.keyframe_points
        points.add(len(frames) - 1)
        points.foreach_set(
            "co", np.ascontiguousarray(np.column_stack((frames, a[:, i])), dtype="f").ravel()
        )
        for pt in points:
            pt.interpolation = "LINEAR"
        curve.update()


def gate(ob, lo, hi):
    for frame, hidden in ((1, True), (int(lo), False), (int(hi) + 1, True)):
        ob.hide_viewport = ob.hide_render = hidden
        ob.keyframe_insert(data_path="hide_viewport", frame=frame)
        ob.keyframe_insert(data_path="hide_render", frame=frame)


def pose(ob, frames, arr):
    ob.rotation_mode = "QUATERNION"
    q = arr[:, [6, 3, 4, 5]].copy()
    signs = (q[1:] * q[:-1]).sum(1)
    q[1:] *= np.where(signs < 0, -1.0, 1.0).cumprod()[:, None]
    envelope(ob, "location", frames, arr[:, :3])
    envelope(ob, "rotation_quaternion", frames, q)
    envelope(ob, "scale", frames, np.repeat(arr[:, 7:8], 3, 1))
    gate(ob, frames[0], frames[-1])


def sequence(name, group, frames, samples, faces, emission):
    mesh = D.meshes.new(name)
    mesh.from_pydata(samples[0].tolist(), [], faces)
    mesh.update()
    shader = D.materials.new(name)
    shader.use_nodes = True
    nodes = shader.node_tree
    nodes.nodes.clear()
    sh = nodes.nodes.new("ShaderNodeEmission")
    sh.inputs[0].default_value = (*emission[:3], 1.0)
    sh.inputs[1].default_value = emission[3]
    sh.location = (-313, 0)
    out = nodes.nodes.new("ShaderNodeOutputMaterial")
    nodes.links.new(sh.outputs[0], out.inputs[0])
    mesh.materials.append(shader)
    ob = D.objects.new(name, mesh)
    ob.visible_diffuse = ob.visible_shadow = ob.visible_volume_scatter = False
    group.objects.link(ob)
    gate(ob, frames[0], frames[-1])
    basis = ob.shape_key_add(name="Passage")
    basis.interpolation = "KEY_LINEAR"
    keys = mesh.shape_keys
    keys.use_relative = False
    for f, arr in zip(frames[1:], samples[1:]):
        k = ob.shape_key_add(name="Frame %04d" % f, from_mix=False)
        k.interpolation = "KEY_LINEAR"
        k.data.foreach_set("co", np.ascontiguousarray(arr, dtype="f").ravel())
    envelope(keys, "eval_time", frames, [k.frame for k in keys.key_blocks])


def harness(group, frames, knots, t):
    # Encode the catenary at both sides. The ties at the saddle remain taut.
    knots = knots.reshape(len(t), 2, 9, 3)
    a = knots[:, :, :-1, :].reshape(len(t), 16, 1, 1, 3)
    b = knots[:, :, 1:, :].reshape(len(t), 16, 1, 1, 3)
    h = b - a
    h /= np.linalg.norm(h, axis=-1, keepdims=True)
    l = np.cross([0, 0, 1.0], h)
    l /= np.linalg.norm(l, axis=-1, keepdims=True)
    v = np.cross(h, l)
    sides = 5
    steps = 10
    q = np.arange(16)[None, :, None, None] % 8
    u = np.linspace(0, 1, steps + 1)[None, None, :, None, None]
    sag = np.where(q % 2 == 0, 0.139 + 0.039 * np.cos(5.287 * t[:, None, None, None] + q), 0.023)
    line = a * (1 - u) + b * u
    line[..., 2] -= 4 * u[..., 0] * (1 - u[..., 0]) * sag
    angle = np.linspace(0, tau, sides, endpoint=False)[None, None, None, :, None]
    points = line + 0.016 * (np.cos(angle) * l + np.sin(angle) * v)
    ring = np.arange(16 * (steps + 1) * sides).reshape(16, steps + 1, sides)[:, :-1]
    near = np.roll(ring, -1, -1)
    faces = np.stack((ring, near, near + sides, ring + sides), -1)
    sequence(
        "The leading reins",
        group,
        frames,
        points.reshape(len(t), -1, 3),
        faces.reshape(-1, 4).tolist(),
        (0.68, 0.289, 0.052, 0.379),
    )


def glitter(group, frames, trail):
    # Each speck has an octahedral core. A dimmed speck collapses at its own
    # last position to avoid drawing lines back to the world origin.
    mesh = np.r_[np.eye(3), -np.eye(3)]
    mesh[:, 2] *= 1.41
    for i in range(trail.shape[1]):
        a = trail[:, i]
        seen = np.flatnonzero(a[:, 3] > 0.0)
        if not len(seen):
            continue
        miss = np.flatnonzero(a[:, 3] == 0.0)
        k = np.searchsorted(seen, miss)
        lo = seen[np.maximum(0, k - 1)]
        hi = seen[np.minimum(len(seen) - 1, k)]
        a[miss, :3] = a[np.where(miss - lo < hi - miss, lo, hi), :3]
    p = trail[:, :, None, :3] + mesh[None, None, :, :] * trail[:, :, None, 3:4]
    triangles = []
    for i in range(trail.shape[1]):
        r = 6 * i
        for a, b in ((0, 1), (1, 3), (3, 4), (4, 0)):
            triangles.extend([(r + a, r + b, r + 2), (r + b, r + a, r + 5)])
    sequence("Stardust", group, frames, p.reshape(len(p), -1, 3), triangles, (1.0, 0.693, 0.291, 8.73))


def midnight(directory, scene, coll):
    meta = json.loads((directory / "solstice.json").read_text())
    rows, step = meta["rows"], meta["stride"]
    raw = np.fromfile(directory / "solstice.bin", dtype="<f")
    track = raw[: rows * step].reshape(rows, step)
    trail = raw[rows * step :].reshape(rows, meta["beads"], 4)
    start = meta["first"]
    frames = start + np.arange(rows)
    full = np.flatnonzero(track[:, -1] > 0.017)
    sl = slice(full[0], full[-1] + 1)
    field = coll("Night flight")
    parts = [D.objects["Midnight / Driver"], D.objects["Midnight / Greeting"]]
    for i in range(8):
        for tag in meta["tags"]:
            obj = D.objects.new("Sky %d / %s" % (i + 1, tag), D.objects["Cinnamon / " + tag].data)
            field.objects.link(obj)
            parts.append(obj)
    for i, ob in enumerate(parts):
        pose(ob, frames[sl], track[sl, i * 8 : i * 8 + 8])
    q = len(parts) * 8
    harness(field, frames[sl], track[sl, q : q + 54], (frames[sl] - start) / meta["fps"])
    first = np.flatnonzero(trail[:, :, 3].max(1) > 0.001)
    area = slice(first[0], first[-1] + 1)
    glitter(field, frames[area], trail[area].copy())
    # Track the night sky from the bell. Other cameras keep the original
    # origin when the viewer steps away from the telescope.
    home = np.asarray(meta["home"])
    horizon = track[:, -2, None] * (home - [0.0, -17.44, 1.681])
    for name in ("Moon and stars", "Blue hour sky"):
        envelope(D.objects[name], "location", frames, horizon)
    moon = D.objects["The winter moon"]
    envelope(moon, "location", frames, horizon + np.asarray(moon.location))
    envelope(moon, "scale", frames, np.repeat(1.0 + 0.551 * track[:, -2, None], 3, 1))
    cam = D.cameras.new("Midnight")
    ob = D.objects.new(cam.name, cam)
    coll("Photographs").objects.link(ob)
    cam.sensor_fit = "VERTICAL"
    cam.sensor_height = 20.25
    cam.dof.use_dof = True
    cam.dof.focus_distance = 71.79
    cam.dof.aperture_fstop = 5.13
    cam.clip_end = 370.0
    ob.location = home
    angle = np.stack((pi / 2 + track[:, -4], np.zeros(rows), -track[:, -5]), 1)
    envelope(ob, "rotation_euler", frames, angle)
    envelope(cam, "lens", frames, 10.125 / np.tan(track[:, -3] * (pi / 360)))
    scene.timeline_markers.new("Over the moon", frame=start + 166)
    scene.frame_set(1)
