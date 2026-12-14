from pathlib import Path
import bpy as b, sys, os, math

w = Path(__file__).resolve().parent
d = b.data
assert b.context.scene.name == "La Vigilia"
s = d.scenes["La Bottega"]
assert all(
    label in d.materials
    for label in ("Crown glass", "Printed wrapping", "Worn timber", "Fieldstone", "Curtain", "Clear ice")
)
assert "Crown glass" in d.objects and all(
    "Hall / " + k in d.objects
    for k in ("Workshop", "Post", "Inn", "Bakery", "Potters", "Weavers", "Harbour", "Tavern")
)
assert d.scenes["La Vigilia"].camera
walk = d.scenes["La luce del ponte"]
assert walk.camera.name == "Across the bridge" and walk.frame_start == 409 and walk.frame_end == 720
assert "Lamplight" not in d.scenes["La Vigilia"].collection.children
assert "Lamplight" in walk.collection.children
assert "Wayfarer / Lantern" not in d.scenes["La Vigilia"].objects
assert walk.compositing_node_group != d.scenes["La Vigilia"].compositing_node_group
assert all(a.scene == walk for a in walk.compositing_node_group.nodes if a.type == "R_LAYERS")
for tick in (409, 473, 583, 710, 720):
    walk.frame_set(tick)
    assert 0.476 < (walk.camera.location - walk.objects["The walking light"].location).length < 0.878
    assert walk.objects["The walking light"].data.energy > 3.0
    assert "Wayfarer / Glass" in walk.objects and not walk.objects["Wayfarer / Glass"].visible_shadow
    assert walk.objects["Wayfarer / Flame"].animation_data
walk.frame_set(walk.frame_start)
for key in ("Workshop", "Post", "Inn", "Bakery", "Potters", "Weavers", "Harbour", "Tavern"):
    for subject in ("interior", "window", "counter"):
        camera = d.objects[key + " " + subject]
        assert (
            camera.type == "CAMERA"
            and camera.data.dof.use_dof
            and 0.67 < camera.data.dof.focus_distance < 5.64
        )
    assert any(obj.name.startswith(key + " practical") for obj in d.collections["Interior lamps"].objects)
assert all(
    d.objects[key + " / Convection"].active_material.node_tree.animation_data
    for key in ("Atelier", "Inn", "Bakery", "Potters")
)
assert all(d.images[name].alpha_mode == "CHANNEL_PACKED" for name in ("aging.png", "rime.png"))
assert all(i.packed_file for i in d.images if i.source == "FILE" and i.name != "Render Result")
assert len(d.sounds) == 7 and all(q.packed_file and q.packed_file.size > 170000 for q in d.sounds)
# Sound strips retain a relative source path as well as a packed Sound ID.
paths = list(b.utils.blend_paths(packed=False))
assert set(paths).issubset({q.filepath for q in d.sounds}) and all(p.startswith("//") for p in paths), paths
b.ops.file.report_missing_files()
print(
    "REOPEN",
    b.data.filepath,
    len(d.objects),
    len(d.meshes),
    len(d.actions),
    len(d.cameras),
    len(d.lights),
    s.frame_end,
)
for n in (
    "Nora",
    "Timo",
    "Nora Coat",
    "Nora Eyes",
    "Timo Lantern",
    "Timo Coat",
    "Sleigh",
    "Wax seal",
    "Carousel",
    "Calling bell",
    "Stables",
    "Workshop",
    "Stream",
    "nose",
    "eyes",
    "Bottega / Head",
    "Bottega / Looking glass",
    "Bottega / Drawing",
):
    assert n in d.objects, n
assert len(d.objects["Strings of light"].data.shape_keys.key_blocks) == 7
positions = []
town = d.scenes["La Vigilia"]
channels = [
    "Northbound / No 24",
    "Northbound / Vista",
    "Cinnamon / Head",
    "Frost / Head",
    "Polaris / Profile",
    "Door / Potters",
    "Robin / Crown",
    "Robin / Left",
    "Tit / Right",
    "Express / Engine",
    "Express / Coach",
    "Snowshoe / Head",
    "Copper tail / Hazelnut",
    "Holly / Glove 1",
    "Anise / Profile",
    "Cider / Apron",
    "Penny / Profile",
    "Door / Workshop",
    "Fallow nose",
    "Rime nose",
]
for name in channels:
    ob = d.objects[name]
    assert ob.animation_data and ob.animation_data.action, name
for name in ("Workshop", "Bakery", "Post", "Inn", "Harbour", "Potters", "Weavers", "Tavern"):
    door = d.objects["Door / " + name]
    assert door.location.length > 7.0, name
for tag in ("Sky 1 / Head", "Sky 8 / Bell", "Midnight / Greeting", "Midnight / Driver"):
    assert d.objects[tag].animation_data and d.objects[tag].hide_render
assert d.objects["Sky 5 / Eyes"].data == d.objects["Cinnamon / Eyes"].data
assert d.objects["Midnight"].data.sensor_fit == "VERTICAL"
town.frame_set(563)
assert d.objects["Midnight"].data.lens > 101
assert d.objects["Sky 3 / Head"].location.z > 27.0
assert d.objects["The winter moon"].scale.x > 1.5
for name in ("The leading reins", "Stardust"):
    x = d.objects[name]
    assert x.data.shape_keys.animation_data and not x.hide_render
    assert len(x.data.shape_keys.key_blocks) > 203
town.frame_set(1)
assert d.objects["Ivory and brass"].type == "CAMERA"
assert d.objects["Tavern / Key 064"].animation_data
assert d.objects["Tavern / Music roll"].data.shape_keys.animation_data
assert d.objects["The feeding tray"].type == "CAMERA"
assert 0.812 < d.objects["The feeding tray"].data.dof.focus_distance < 0.928
assert d.objects["Offering"].hide_render
assert d.objects["Ginger"].type == "CAMERA"
assert d.objects["Ginger / Head"].animation_data
assert d.objects["Ginger / Mitten"].hide_render
town.frame_set(742)
assert not d.objects["Ginger / Mitten"].hide_render
assert (d.objects["Ginger / Head"].location - d.objects["Ginger / Mitten"].location).length < 0.19
town.frame_set(1)
assert d.objects["Engine view"].parent == d.objects["Northbound / No 24"]
assert d.objects["Observation car"].parent == d.objects["Northbound / Vista"]
assert d.objects["Whistle steam"].animation_data
assert d.objects["Track light"].parent == d.objects["Express / Engine"]
for layer in range(2):
    key = "Aurora " + str(layer)
    ob = d.objects[key]
    assert ob.data.shape_keys and len(ob.data.shape_keys.key_blocks) == 5
    strength = d.materials[key].node_tree.nodes["Polar light"].inputs[1]
    town.frame_set(185)
    assert strength.default_value < 0.01
    town.frame_set(574)
    assert strength.default_value > 0.66
town.frame_set(1)
first = d.objects["Express / Engine"].matrix_world.translation.copy()
town.frame_set(241)
assert (d.objects["Express / Engine"].matrix_world.translation - first).length > 5.85
town.frame_set(481)
assert (d.objects["Express / Engine"].matrix_world.translation - first).length < 0.001
town.frame_set(1)
for stage, material, group in (
    (town, "Snow crystals", "Falling snow"),
    (s, "Frost on the far side", "Beyond the glass"),
):
    b.context.window.scene = stage
    fields = d.collections[group].objects
    assert len(fields) > 2 and all("Onset" in o.data.attributes for o in fields)
    values = []
    loc = []
    for frame in (1, 241, 529, 961):
        stage.frame_set(frame)
        values.append(d.materials[material].node_tree.nodes["Snowfall"].outputs[0].default_value)
        loc.append(fields[0].location.copy())
    assert 0.21 < values[0] < 0.51 and values[1] > 0.741 and values[2] == 0 and values[3] > 0.4, values
    assert all(v1.z > v2.z for v1, v2 in zip(loc, loc[1:]))
    assert max(abs(p.x - loc[0].x) for p in loc) > 0.25
    print("SKY", stage.name, [round(n, 3) for n in values])
    stage.frame_set(1)
b.context.window.scene = town
for idx in (1, 178, 315, 440, 771, 919, 1121, 1464):
    town.frame_set(idx)
    positions.append([d.objects[n].matrix_world.translation.copy() for n in ("Nora", "Timo")])
    assert all(math.isfinite(x) for ob in town.objects for x in ob.matrix_world.translation)
for a in [0, 1]:
    assert max((p[a] - positions[0][a]).length for p in positions) > 6.5
town.frame_set(1)
b.context.window.scene = s
assert s.frame_end == 2184 and s.objects["Across the desk"].type == "CAMERA"
takes = {"Claus": 5.05, "Ember": 5.93, "Frost": 6.03, "Ash": 5.68, "Cedar": 5.36, "Ballad": 5.12}
assert {m.name for m in s.timeline_markers} == set(takes)
assert set(takes) <= {clip.name for clip in s.sequence_editor.strips}
for name, count in (("Smile", 8), ("Head", 3), ("Lids L", 5), ("Lids R", 5)):
    shapes = d.objects["Bottega / " + name].data.shape_keys
    assert len(shapes.key_blocks) == count and shapes.animation_data.action
mouth = d.objects["Bottega / Smile"].data.shape_keys.key_blocks
for m in s.timeline_markers:
    s.frame_set(m.frame)
    b.context.view_layer.update()
    paper = d.objects["Bottega / Drawing"]
    height = paper.matrix_world.translation.z
    assert abs(height - 1.0) < 0.012
    jaw = []
    for offset in range(0, 245, 5):
        s.frame_set(m.frame + offset)
        jaw.append(mouth["voice"].value)
    assert max(jaw) > 0.50 and min(jaw) < 0.14, (m.name, min(jaw), max(jaw))
    s.frame_set(m.frame + round(24 * takes[m.name]))
    moved = paper.matrix_world.translation.z
    assert moved - height > 0.277, (m.name, moved)
    assert all(math.isfinite(x) for ob in s.objects for x in ob.matrix_world.translation)
    print("LETTER", m.name, m.frame, round(height, 5), round(moved, 5))
s.frame_set(1)
b.context.view_layer.update()
if "audio" in sys.argv:
    out = Path.cwd() / "lineup.wav"
    b.ops.sound.mixdown(filepath=str(out), container="WAV", codec="PCM", format="S16", channels="STEREO")
if "picture" in sys.argv:
    s.render.resolution_percentage = 100
    s.render.resolution_x = 960
    s.render.resolution_y = 540
    s.cycles.samples = 6
    s.cycles.max_bounces = 4
    s.cycles.transparent_max_bounces = 5
    s.cycles.use_denoising = True
    s.cycles.device = "CPU"
    s.render.threads_mode = "FIXED"
    s.render.threads = 4
    s.frame_set(156)
    s.render.filepath = str(Path.cwd() / "native.png")
    b.ops.render.render(write_still=True)
print("COMPLETE", flush=True)
