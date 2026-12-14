"""Enamel lantern with a wire guard, blown chimney and side grip."""

from mill import *
from joinery import craft, ring, eased

crimson = "9e2019"
wine = "631519"
bronze = "6a3b20"
brass = "ce8a42"
gold = "f2b865"
iron = "312a27"
tintglass = "eecc94"
wax = "ffe5aa"
pine = "1e3c31"
ivory = "ffe6b4"
collection = "Lamplight"


def around(b, z, radius, rad, col=brass, k=6, n=68):
    ring(b, [0, 0, z], radius, rad, col, k, n, rx(pi * 0.5))


def flare(b, p, r, R=eye, c=gold, k=6):
    # A pressed eight-point star with a dished centre.
    v = [(0, -0.17 * r, 0)]
    faces = []
    for i in range(16):
        a = i * tau / 16
        length = r * (0.33 if i % 2 else 0.716 if i % 4 else 1.0)
        v.append((length * sin(a), 0, length * cos(a)))
        faces.append((0, (i + 1) % 16 + 1, i + 1))
    b.add(A(v) @ R.T + p, faces, c, k)


def chimney(b):
    shape = [
        (0.057, 0.041),
        (0.061, 0.048),
        (0.067, 0.051),
        (0.076, 0.056),
        (0.084, 0.057),
        (0.102, 0.058),
        (0.133, 0.0576),
        (0.16, 0.052),
        (0.21, 0.045),
        (0.228, 0.044),
        (0.237, 0.0446),
        (0.241, 0.046),
    ]
    b.lathe([0, 0, 0], shape, tintglass, 49, 96)
    around(b, 0.068, 0.0513, 0.0015, tintglass, 49)
    around(b, 0.231, 0.0448, 0.0011, tintglass, 49)


def collar(b):
    # The rolled hems catch the light even from above.
    profile = [
        (0.0, 0.001),
        (0.0, 0.071),
        (0.002, 0.079),
        (0.004, 0.082),
        (0.009, 0.082),
        (0.011, 0.078),
        (0.013, 0.076),
        (0.026, 0.075),
        (0.033, 0.073),
        (0.038, 0.066),
        (0.043, 0.056),
        (0.049, 0.052),
        (0.055, 0.055),
        (0.06, 0.055),
        (0.061, 0.001),
    ]
    b.lathe([0, 0, 0], profile, crimson, 7, 72)
    for z, rad, r, col in [
        (0.004, 0.082, 0.0022, bronze),
        (0.012, 0.077, 0.0012, brass),
        (0.027, 0.075, 0.001, brass),
        (0.03, 0.074, 0.0013, gold),
        (0.052, 0.053, 0.0016, bronze),
        (0.059, 0.055, 0.0017, gold),
    ]:
        around(b, z, rad, r, col)
    for j in range(15):
        a = tau * j / 15
        R = rz(a)
        flare(b, R @ [0, -0.076, 0.019], 0.0053, R)
    b.lathe(
        [0, 0, 0],
        [
            (0.059, 0.04),
            (0.063, 0.041),
            (0.068, 0.035),
            (0.071, 0.032),
            (0.073, 0.033),
            (0.077, 0.031),
            (0.077, 0.002),
        ],
        brass,
        6,
        56,
    )
    around(b, 0.069, 0.035, 0.0016, bronze)
    b.lathe(
        [0, 0, 0],
        [
            (0.074, 0.025),
            (0.078, 0.026),
            (0.096, 0.024),
            (0.099, 0.023),
            (0.101, 0.02),
            (0.099, 0.013),
            (0.098, 0.001),
        ],
        wax,
        75,
        43,
    )
    for i in range(4):
        R = rz(i * 1.717 + 0.56)
        p = R @ [0, -0.023, 0.095]
        b.orb(p, [0.0029, 0.002, 0.0066], wax, 75, 10, 7, R)
    b.tube([[0.0, 0, 0.098], [0.001, 0, 0.107], [-0.001, 0, 0.115]], 0.00147, iron, 7, 9)
    b.orb([-0.001, 0, 0.113], [0.0016, 0.0015, 0.0029], "ea581b", 17, 10, 8)
    # A scalloped adjustment wheel with a milled thumb stop.
    b.lathe(
        [0, -0.068, 0.039],
        [
            (0, 0.009),
            (0.012, 0.01),
            (0.016, 0.006),
            (0.026, 0.006),
            (0.027, 0.014),
            (0.033, 0.014),
            (0.034, 0.009),
            (0.034, 0.001),
        ],
        bronze,
        6,
        33,
        rx(pi * 0.5),
    )
    ring(b, [0, -0.102, 0.039], 0.011, 0.0013, brass, 6, 30)
    flare(b, [0, -0.103, 0.039], 0.0093)
    for j in range(20):
        a = j * tau / 20
        b.tube([[0.014 * cos(a), y, 0.039 + 0.014 * sin(a)] for y in [-0.096, -0.101]], 0.0011, brass, 6, 6)


def cage(b):
    # Pairs of helical wires brace the lens without obscuring the wick.
    for side in (-1, 1):
        for j in range(3):
            t = np.linspace(0, 1, 39)
            a = tau * j / 3 + side * (t - 0.5) * 1.944 + 0.691
            rr = 0.052 + 0.014 * np.sin((t * 0.893 + 0.072) * pi) + (1 - t) * 0.006
            p = np.stack([rr * np.cos(a), rr * np.sin(a), 0.058 + 0.175 * t], axis=1)
            b.tube(p, 0.00143, bronze if side < 0 else brass, 6, 8)
    for z, rad in [(0.102, 0.0702), (0.192, 0.0637)]:
        around(b, z, rad, 0.00161, brass, 6)
    for s in (-1, 1):
        p = A(
            [
                [s * x, 0, z]
                for x, z in [
                    (0.067, 0.018),
                    (0.081, 0.022),
                    (0.087, 0.029),
                    (0.091, 0.039),
                    (0.092, 0.055),
                    (0.089, 0.078),
                    (0.084, 0.11),
                    (0.081, 0.14),
                    (0.078, 0.19),
                    (0.075, 0.219),
                    (0.071, 0.232),
                    (0.064, 0.239),
                    (0.053, 0.244),
                ]
            ]
        )
        b.tube(p, 0.0088, crimson, 7, 16)
        for z, x in [(0.033, 0.089), (0.216, 0.075)]:
            b.orb([s * x, -0.003, z], [0.0107, 0.009, 0.0093], bronze, 6, 18, 11)
            b.orb([s * x, -0.011, z], [0.0053, 0.002, 0.0053], gold, 6, 13, 9)
            b.box([s * x, -0.0131, z], [0.006, 0.00043, 0.0012], bronze, 7, ry(s * 0.4))
        for x, z in [(0.084, 0.109), (0.079, 0.193)]:
            b.tube([[s * x, 0, z + i] for i in [-0.0022, 0.0023]], 0.01047, brass, 6, 20)
    # Folding bail and the knurled brass end caps.
    a = np.linspace(0, pi, 53)
    b.tube(
        np.stack([0.076 * np.cos(a), 0.124 * np.sin(a), 0.218 + 0.0441 * np.sin(a)], axis=1),
        0.0025,
        brass,
        6,
        9,
    )
    for s in (-1, 1):
        b.tube([[s * 0.075, -0.016, 0.214], [s * 0.075, 0.029, 0.223]], 0.0033, brass, 6, 9)
        ring(b, [s * 0.075, -0.014, 0.215], 0.0078, 0.0017, brass, 6, 14)


def cap(b):
    b.lathe(
        [0, 0, 0],
        [
            (0.22, 0.044),
            (0.222, 0.069),
            (0.227, 0.076),
            (0.229, 0.078),
            (0.235, 0.079),
            (0.238, 0.061),
            (0.243, 0.056),
            (0.247, 0.052),
            (0.264, 0.047),
            (0.267, 0.044),
            (0.267, 0.0),
        ],
        wine,
        7,
        72,
    )
    for z, radius in [(0.223, 0.071), (0.227, 0.078), (0.236, 0.079), (0.244, 0.056), (0.263, 0.048)]:
        around(b, z, radius, 0.0018, gold if z in (0.223, 0.236) else bronze)
    for j in range(24):
        R = rz(tau * j / 24)
        mid = R @ [0, -0.050, 0.254]
        if j % 2 == 0:
            flare(b, mid, 0.007, R @ rx(-0.27), gold, 6)
        else:
            b.orb(mid, [0.0034, 0.0014, 0.0061], iron, 7, 10, 7, R @ rx(-0.27))
    b.lathe(
        [0, 0, 0],
        [
            (0.263, 0.043),
            (0.268, 0.061),
            (0.272, 0.063),
            (0.275, 0.062),
            (0.279, 0.048),
            (0.284, 0.035),
            (0.294, 0.026),
            (0.295, 0.017),
            (0.298, 0.01),
            (0.299, 0.001),
        ],
        crimson,
        7,
        72,
    )
    around(b, 0.273, 0.063, 0.0017, brass)
    around(b, 0.293, 0.026, 0.0015, gold)
    b.lathe(
        [0, 0, 0],
        [
            (0.295, 0.012),
            (0.299, 0.013),
            (0.302, 0.008),
            (0.31, 0.006),
            (0.312, 0.011),
            (0.319, 0.01),
            (0.324, 0.003),
        ],
        brass,
        6,
        27,
    )
    ring(b, [0, 0, 0.326], 0.0124, 0.0021, brass, 6, 28, rz(0.381))
    # A small traveller's compass, mounted on the ventilator.
    R = rz(-0.437)
    origin = R @ [0, -0.0424, 0.282]
    rot = R @ rx(0.277)

    def dial(p):
        return origin + rot @ p

    b.lathe(origin, [(0.0, 0.019), (0.002, 0.02), (0.0041, 0.019), (0.0042, 0.002)], brass, 6, 36, rot)
    b.lathe(dial([0, 0, 0.00422]), [(0.0, 0.016), (0.001, 0.016), (0.001, 0.0)], pine, 7, 49, rot)
    ring(b, dial([0, 0, 0.0054]), 0.017, 0.0012, gold, 6, 43, rot @ rx(pi * 0.5))
    flare(b, dial([0, 0, 0.0059]), 0.0125, rot @ rx(pi * 0.5), ivory, 6)
    for j in range(16):
        a = tau * j / 16
        p = [sin(a), cos(a), 0]
        b.tube([dial(A(p) * r + [0, 0, 0.0063]) for r in [0.013, 0.0156]], 0.00039, brass, 6, 5)


def handle(b):
    for sign in (-1, 1):
        p = A(
            [
                [x, -0.018 * (x - 0.087) / 0.086, 0.126 + sign * z]
                for x, z in [
                    (0.072, 0.086),
                    (0.102, 0.088),
                    (0.132, 0.093),
                    (0.157, 0.092),
                    (0.173, 0.084),
                    (0.179, 0.072),
                    (0.179, 0.054),
                ]
            ]
        )
        b.tube(p, 0.0067, brass, 6, 16)
        b.orb(p[1], [0.01, 0.0098, 0.009], gold, 6, 13, 9)
        b.orb(p[-2], [0.013, 0.013, 0.0085], bronze, 6, 18, 11)
        ring(b, p[-2], 0.013, 0.00147, gold, 6, 21, rx(0.5 * pi))
    b.lathe(
        [0.179, -0.019, 0.126],
        [(-0.073, 0.012), (-0.068, 0.014), (-0.043, 0.011), (0, 0.014), (0.069, 0.013), (0.072, 0.012)],
        "542924",
        54,
        19,
    )


def evergreen(b):
    with craft(23869):
        p = A([-0.072, -0.037, 0.208])

        def coords(x, y, z):
            return p + A([x, y, z])

        for angle, length in [(0.12, 0.046), (-0.56, 0.055), (-1.06, 0.049), (-1.55, 0.032), (0.68, 0.038)]:
            axis = A([-cos(angle), -0.284, sin(angle)])
            sideways = A([sin(angle), 0, cos(angle)])
            b.tube([p, p + length * axis], 0.00113, "573c1c", 7, 6)
            for i in range(40):
                u = (i + rnd(0, 0.67)) / 41
                q = p + u * length * axis
                a = i * 2.311
                spread = sideways * cos(a) + front * sin(a)
                v = (spread * (1.1 - 0.63 * u) + axis * (0.66 + 0.23 * u)) * rnd(0.007, 0.0133)
                w = norm(np.cross(axis, spread)) * 0.00081
                mid = q + v * 0.45
                b.add(
                    [q, mid + w, q + v, mid - w],
                    qface,
                    lift(pick(["446736", "294c25", "335e36"]), 0.68, 1.237),
                    7,
                )
        for x, y, z in [
            (0, -0.013, 0.001),
            (-0.014, -0.011, 0.006),
            (-0.007, -0.021, -0.011),
            (-0.015, -0.024, 0.001),
            (-0.006, -0.028, 0.008),
        ]:
            point = coords(x, y, z)
            b.orb(point, 0.0074, pick(["bb2716", "ed4622", "9e211c"]), 7, 15, 12)
            b.orb(point + [-0.002, -0.006, 0.003], 0.00157, "431e0d", 7, 8, 6)
        for i in [-1, 1]:
            u = np.linspace(0, 1, 39)
            a = u * tau
            q = p + np.stack(
                [i * (0.006 + 0.0124 * np.sin(a)), -0.021 + 0.007 * np.cos(a), 0.017 - 0.019 * np.cos(a)],
                axis=-1,
            )
            offset = np.gradient(q, axis=0)
            side = norm(np.cross(offset, eye[0])) * 0.0056
            b.grid(np.stack([q - side, q + side], axis=1), crimson, 57)
            for sg in (-1, 1):
                b.tube(q + sg * side * 0.755, 0.00049, gold, 6, 5)
            v = u[0:25:2, None] * 1.522
            tail = (
                p
                + [-0.003, -0.0121, -0.005]
                + v * A([0.019 * i, -0.023, -0.056])
                + np.sin(v * 7) * A([0.009, 0.0054, 0.0002])
            )
            side = 0.0081 * (np.cos(v * 3.27) * eye[0] + np.sin(v * 3.27) * eye[1])
            b.grid(np.stack([tail - side, tail + side], axis=1), wine if i == 1 else crimson, 57)
            b.tube(tail + 0.76 * side, 0.00059, gold, 6, 5)


def mitten(b):
    knit = 82
    # The cuff opens towards the viewer. The fingertips curve around the
    # grip, with the thumb resting against the brass ferrule.
    shape = [
        [-0.521, 0.482, -0.28, 0.116, 0.111],
        [-0.317, 0.319, -0.027, 0.092, 0.084],
        [-0.248, 0.277, 0.025, 0.089, 0.08],
        [-0.207, 0.251, 0.051, 0.081, 0.074],
        [-0.184, 0.237, 0.066, 0.079, 0.065],
        [-0.171, 0.228, 0.072, 0.077, 0.064],
        [-0.161, 0.221, 0.079, 0.077, 0.064],
        [-0.139, 0.207, 0.092, 0.074, 0.061],
        [-0.131, 0.204, 0.097, 0.072, 0.06],
        [-0.127, 0.201, 0.102, 0.056, 0.046],
        [-0.098, 0.193, 0.111, 0.048, 0.045],
        [-0.069, 0.188, 0.115, 0.051, 0.049],
        [-0.04, 0.183, 0.118, 0.053, 0.054],
        [-0.015, 0.181, 0.122, 0.054, 0.052],
        [0.008, 0.181, 0.123, 0.051, 0.049],
        [0.027, 0.172, 0.122, 0.043, 0.045],
        [0.04, 0.158, 0.121, 0.023, 0.039],
        [0.047, 0.149, 0.124, 0.009, 0.023],
        [0.049, 0.149, 0.126, 0.0004, 0.0005],
    ]
    a = np.linspace(0, tau, 49)
    q = np.array(
        [[cx + rx * np.cos(a), np.full(len(a), y), cz + rz * np.sin(a)] for y, cx, cz, rx, rz in shape]
    ).transpose(0, 2, 1)
    for j, k, hue in [(0, 4, pine), (4, 5, wine), (5, 8, ivory), (8, 9, "861a1c"), (9, 18, "b52227")]:
        b.grid(q[j : k + 1], hue, knit, rev=True)
    for i in range(48):
        b.tube(q[5:9, i], 0.00244, lift(ivory, 0.823, 1.026), knit, 7, axis=eye[0])
    for j, col in [(3, "917245"), (5, ivory), (6, "ecbc7e"), (8, ivory)]:
        b.tube(q[j], 0.0027, col, knit, 6, axis=eye[1], cap=False)
    for i in [-1, 1]:
        path = q[8:, 0 if i > 0 else 24]
        b.tube(path, 0.00161, "7e1d24", knit, 8)
    for j in range(7):
        a = j * (tau / 7) + 0.031
        R = ry(a)
        pos = A([0.19, -0.068, 0.115]) + R @ [0, 0, 0.0486]
        flare(b, pos, 0.0168, R @ rx(-pi * 0.5), ivory, knit)
    b.tube(
        [
            [0.179, -0.112, 0.119],
            [0.161, -0.091, 0.127],
            [0.147, -0.067, 0.135],
            [0.141, -0.043, 0.146],
            [0.145, -0.019, 0.16],
            [0.159, -0.008, 0.167],
            [0.169, -0.011, 0.167],
            [0.18, -0.013, 0.166],
        ],
        [0.016, 0.024, 0.027, 0.025, 0.025, 0.022, 0.017, 0.0074],
        "a51d20",
        knit,
        21,
    )
    for i in range(3):
        q = [0.137, -0.024, 0.124 - i * 0.022]
        b.orb(q, [0.0137, 0.028, 0.0171], "991d22", knit, 15, 11, rz(-0.14))


def make():
    with craft(303973):

        def joint(word):
            b = Piece("Wayfarer / " + word, collection, False, True, False)
            place(b.name, [0, 0, -103])
            return b

        b = joint("Lantern")
        collar(b)
        cap(b)
        cage(b)
        handle(b)
        evergreen(b)
        chimney(joint("Glass"))
        mitten(joint("Glove"))
        f = joint("Flame")
        f.lathe(
            [0, 0, 0.102],
            [
                (0.001, 0.0002),
                (0.003, 0.004),
                (0.007, 0.0085),
                (0.016, 0.0117),
                (0.025, 0.0104),
                (0.032, 0.0091),
                (0.043, 0.007),
                (0.057, 0.0037),
                (0.069, 0.00039),
            ],
            "ffd784",
            76,
            31,
        )
        f.parts[-1][2][:, 0] = (f.parts[-1][0][:, 2] - 0.102) / 0.069
        f.parts[-1][2][:, 1] = 1.57


def native(directory, village, coll):
    """Place a lantern-bearing visitor on the bridge without affecting the other cameras."""
    import bpy
    import json
    from math import tan, sin, cos
    from mathutils import Euler, Vector
    import optical

    data = bpy.data
    rows = json.loads((directory / "crossing.json").read_text())
    scene = data.scenes.new("La luce del ponte")
    scene.world = village.world
    scene.unit_settings.system = "METRIC"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = village.cycles.samples
    scene.cycles.use_denoising = True
    for name in ("resolution_x", "resolution_y", "resolution_percentage", "fps", "fps_base"):
        setattr(scene.render, name, getattr(village.render, name))
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = "//Frames/Ponte_"
    scene.frame_start = int(rows[0][0])
    scene.frame_end = int(rows[-1][0])
    for name in ("view_transform", "look", "exposure"):
        setattr(scene.view_settings, name, getattr(village.view_settings, name))
    for group in village.collection.children:
        scene.collection.children.link(group)
    lamp_group = coll(collection)
    village.collection.children.unlink(lamp_group)
    optical.output(scene, True)
    curve = scene.compositing_node_group.nodes["Distance haze"]
    for row in json.loads((directory / "flurries.json").read_text()):
        if scene.frame_start - 3 <= 1.0 + 24 * row[0] <= scene.frame_end + 3:
            haze = curve.inputs[1]
            haze.default_value = 0.287 + 0.306 * row[2]
            haze.keyframe_insert(data_path="default_value", frame=1.0 + 24 * row[0])

    def attach(item):
        ob = data.objects.new(item.name, item)
        lamp_group.objects.link(ob)
        return ob

    lens = data.cameras.new("Across the bridge")
    lens.sensor_fit = "VERTICAL"
    lens.sensor_height = 24.0
    lens.lens = 12.0 / tan(rows[0][6] * pi / 360)
    lens.clip_start = 0.035
    lens.clip_end = 489.0
    lens.dof.use_dof = True
    lens.dof.aperture_fstop = 13.7
    lens.dof.focus_distance = 2.65
    lens.dof.aperture_blades = 9
    camera = attach(lens)
    scene.camera = camera
    lamp = data.lights.new("The walking light", "POINT")
    lamp.color = (1.0, 0.419, 0.103)
    lamp.shadow_soft_size = 0.032
    lamp.energy = 43.0
    lamp.use_shadow = True
    source = attach(lamp)
    torch = attach(data.lights.new("Glow on the snow", "SPOT"))
    beam = torch.data
    beam.use_shadow = True
    beam.color = (1.0, 0.391, 0.106)
    beam.shadow_soft_size = 0.071
    beam.spot_size = 2.611
    beam.spot_blend = 0.853
    beam.use_custom_distance = True
    beam.cutoff_distance = 5.91
    frame = data.objects.new("Lantern grip", None)
    frame.empty_display_size = 0.061
    lamp_group.objects.link(frame)
    for tag in ("Lantern", "Glove", "Flame", "Glass"):
        ob = data.objects["Wayfarer / " + tag]
        ob.parent = frame
        ob.location = (0, 0, 0)
        ob.rotation_euler = (0, 0, 0)
        ob.scale = (1, 1, 1)
        if tag in ("Glass", "Flame", "Lantern"):
            ob.visible_shadow = False
    flame = data.objects["Wayfarer / Flame"]

    # Preserve the wick at its cup while the tip bends in the breeze.
    def key(o, at, *names):
        for name in names:
            o.keyframe_insert(data_path=name, frame=at)

    for tick, x, y, z, yaw, pitch, fov, px, py, pz, angle, tilt, heading, scale, power in rows:
        at = int(tick)
        t = (tick - 1.0) / 24.0
        camera.location = (x, y, z)
        camera.rotation_euler = (0.5 * pi + pitch, 0.0, -yaw)
        key(camera, at, "location", "rotation_euler")
        centre = Vector((px, py, pz))
        rot = Euler((angle, tilt, heading), "XYZ")
        frame.rotation_euler = rot
        frame.scale = (scale,) * 3
        frame.location = centre - (rot.to_matrix() @ Vector((0.0, 0.0, 0.134 * scale)))
        key(frame, at, "location", "rotation_euler", "scale")
        source.location = centre
        torch.location = centre
        torch.rotation_euler = (
            pi * 0.5 + max(-1.217, min(0.465, pitch * 0.741 - 0.409)),
            0.0,
            -yaw + 0.228 - 0.073 * tilt,
        )
        key(source, at, "location")
        key(torch, at, "location", "rotation_euler")
        lamp.energy = 4.47 * power
        beam.energy = 38.22 * power
        key(lamp, at, "energy")
        key(beam, at, "energy")
        flame.rotation_euler = (
            0.036 * sin(t * 7.317),
            0.081 * sin(t * 6.11 - 2.15) - 0.054 + 0.042 * cos(t * 11.51 - 3.71),
            0.0,
        )
        flame.scale.z = 1.0 + 0.054 * cos(t * 15.1) + 0.092 * sin(t * 5.77)
        flame.location = Vector((0, 0, 0.103)) - flame.rotation_euler.to_matrix() @ Vector(
            (0, 0, 0.103 * flame.scale.z)
        )
        key(flame, at, "location", "rotation_euler", "scale")
    for title, tick in [("The entrance", 409), ("The railing", 546), ("The square", 687)]:
        scene.timeline_markers.new(title, frame=tick)
    scene.frame_set(scene.frame_start)
