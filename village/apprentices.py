"""Artisans at the windows, with local pivots at the neck and shoulders."""

from mill import *
from joinery import craft, eased, SASH, wrap
from residents import spline, torus, profile
from grove import spire


def make():
    records = []
    schemes = [
        ("Toys", "Holly", "31574b", "9e2a20", "693829"),
        ("Oven", "Anise", "a44324", "eee0cb", "4d2922"),
        ("Mail", "Penny", "36505b", "91322b", "c46c36"),
        ("Inn", "Cider", "a13326", "324d38", "5a3423"),
        ("Stars", "Polaris", "294260", "b67c39", "633222"),
        ("Thread", "Alba", "54333d", "437d68", "bf884c"),
        ("Glaze", "Terra", "456953", "d75238", "392225"),
        ("Violin", "Aria", "542537", "eed09e", "831e16"),
    ]
    for j, (style, name, coat, cap, hair) in enumerate(schemes):
        if j >= 4:
            from valley import parcels

            _, (cx, cy), a0, width, *_ = parcels[j + 1 if j < 7 else 9]
            point = A([cx, cy, 1.643]) + rz(radians(a0)) @ [-width * 0.296, -0.216, 0]
            placeId = next(
                i
                for i, row in enumerate(world["windows"])
                if np.linalg.norm(point - row[:3]) < 0.01 and row[9]
            )
        else:
            placeId = next(i for i, row in enumerate(world["windows"]) if row[8] == style and row[9])
        if style == "Inn":
            placeId = next(
                i for i, row in enumerate(world["windows"]) if row[8] == style and row[9] and row[1] < -16.0
            )
        ref = world["windows"][placeId]
        origin = A(ref[:3])
        theta = ref[3]
        records.append([name, placeId, style])

        def group(word):
            key = name + " / " + word
            item = Piece(key, "After hours", animated=True)
            place(key, origin, theta)
            return item

        with craft(7935 + j * 108):
            apron = group("Apron")
            profile(
                apron,
                0,
                0,
                [
                    [-0.374, 0.129, 0.124],
                    [-0.263, 0.132, 0.101],
                    [-0.191, 0.125, 0.11],
                    [-0.129, 0.097, 0.083],
                    [-0.1, 0.051, 0.056],
                ],
                coat,
                30,
                19,
            )
            torus(apron, 0, 0, -0.132, 0.115, 0.096, 0.018, cap, 33, 24)
            for i in range(3):
                apron.orb([0, -0.101, -0.162 - i * 0.043], 0.009, brass, 6)
            for side in (-1, 1):
                leg = [0.067 * side, 0.0, -0.427]
                apron.orb(leg, [0.058, 0.061, 0.116], "553827", 30, 10, 7)
                apron.orb([0.068 * side, -0.036, -0.516], [0.063, 0.093, 0.044], "342021", 30, 10, 8)
            face = group("Profile")
            complexion = ["c27f56", "bb724c", "9b5b40", "ca9061", "c18763", "da8d69", "985539", "bc7b5d"][j]
            face.orb([0, 0.021, 0.011], [0.136, 0.122, 0.152], hair, 30, 24, 16)
            face.orb([0, -0.018, 0.0], [0.128, 0.134, 0.132], complexion, 31, 26, 17)
            face.orb([0, -0.151, -0.017], [0.028, 0.027, 0.024], "c57251", 32, 14, 9)
            for k in (-1, 1):
                # Pointed ears, curls, round cheeks and a brass stud.
                face.tube(
                    [[k * 0.11, 0.0, 0.003], [k * 0.159, 0.001, 0.012], [k * 0.193, 0.052, 0.098]],
                    [0.036, 0.022, 0.0004],
                    complexion,
                    31,
                    10,
                )
                face.orb([k * 0.144, -0.016, -0.016], 0.011, gold, 6, 9, 5)
                for i in range(4):
                    face.orb(
                        [k * 0.113, 0.046 - 0.032 * i, 0.041 - 0.012 * i],
                        [0.046, 0.058, 0.068],
                        hair,
                        30,
                        13,
                        9,
                    )
                face.orb([k * 0.058, -0.134, -0.036], [0.036, 0.011, 0.021], "bd6344", 32, 11, 7)
                face.orb([k * 0.051, -0.144, 0.009], [0.011, 0.008, 0.015], "2a1718", 13, 12, 8)
                face.orb([k * 0.051 - 0.002, -0.151, 0.013], 0.003, "eac483", 34, 7, 5)
                spline(
                    face,
                    [[k * 0.029, -0.141, 0.036], [k * 0.051, -0.136, 0.044], [k * 0.074, -0.118, 0.039]],
                    [0.003, 0.006, 0.003],
                    hair,
                    30,
                    8,
                    6,
                )
            spline(
                face,
                [[-0.029, -0.137, -0.047], [0, -0.138, -0.056], [0.029, -0.137, -0.047]],
                [0.002, 0.003, 0.002],
                "702d23",
                30,
                11,
                5,
            )
            if style == "Oven":
                for i in range(7):
                    a = i * 0.898
                    face.orb(
                        [0.098 * cos(a), 0.101 * sin(a), 0.149], [0.083, 0.081, 0.099], cap, 33, 16, 10
                    )
                face.orb([0, 0, 0.191], [0.109, 0.112, 0.102], cap, 33, 18, 12)
            else:
                spline(
                    face,
                    [
                        [0, 0.013, 0.081],
                        [0.008, 0.013, 0.146],
                        [-0.038, 0.017, 0.225],
                        [-0.121, 0.031, 0.263],
                        [-0.187, 0.046, 0.217],
                    ],
                    [0.142, 0.113, 0.069, 0.044, 0.008],
                    cap,
                    30,
                    18,
                    17,
                )
                face.orb([-0.191, 0.048, 0.207], 0.034, gold, 6, 13, 9)
                spire(face, [0.06, -0.116, 0.122], 0.041, gold, 5, 0.44, 0.173, 6)
            if style == "Stars":
                for sign in (-1, 1):
                    a = np.linspace(0, tau, 22)
                    face.tube(
                        np.stack(
                            [sign * 0.052 + 0.039 * np.cos(a), a * 0 - 0.161, 0.009 + 0.04 * np.sin(a)], 1
                        ),
                        0.003,
                        brass,
                        6,
                        6,
                        eye[1],
                        False,
                    )
                face.tube([[-0.014, -0.161, 0.016], [0.014, -0.161, 0.016]], 0.0024, brass, 6, 5)
            if style == "Thread":
                for sign in (-1, 1):
                    for j in range(7):
                        face.orb(
                            [sign * (0.134 + 0.011 * cos(2.17 * j)), 0.062, -0.026 - j * 0.021],
                            0.029 - 0.0015 * j,
                            hair,
                            30,
                            10,
                            7,
                        )
                    face.orb([sign * 0.134, 0.061, -0.171], 0.021, cap, 33, 9, 7)
            torus(face, 0, 0.011, 0.083, 0.141, 0.129, 0.024, cream if style == "Oven" else coat, 33, 26)
            for side in (-1, 1):
                arm = group("Glove " + str(side))
                spline(
                    arm,
                    [
                        [0, 0, 0],
                        [0.024 * side, -0.053, -0.067],
                        [-0.022 * side, -0.136, -0.052],
                        [-0.072 * side, -0.169, -0.022],
                    ],
                    [0.043, 0.051, 0.04, 0.034],
                    coat,
                    30,
                    10,
                    9,
                )
                arm.orb([-0.056 * side, -0.152, -0.036], 0.041, cream, 33, 12, 7)
                arm.orb([-0.082 * side, -0.174, -0.016], [0.031, 0.04, 0.035], complexion, 31, 12, 8)
                if side < 0:
                    continue
                if style in ("Toys", "Mail"):
                    arm.tube([[-0.089, -0.171, -0.029], [-0.119, -0.163, 0.086]], 0.009, "85512f", 1, 9)
                    if style == "Toys":
                        eased(
                            arm,
                            [-0.12, -0.164, 0.09],
                            [0.096, 0.036, 0.034],
                            "ba743e",
                            SASH,
                            ry(0.167),
                            rad=0.004,
                        )
                    else:
                        arm.lathe(
                            [-0.12, -0.164, 0.045],
                            [(0.0, 0.019), (0.038, 0.037), (0.048, 0.038), (0.051, 0.0)],
                            brass,
                            6,
                            14,
                        )
                elif style == "Stars":
                    p = A([-0.061, -0.19, -0.015])
                    arm.tube([p, p + [0.177, -0.038, 0.106]], 0.016, brass, 6, 11)
                    arm.orb(p + [0.177, -0.038, 0.106], 0.026, "25405c", 13, 11, 7)
                elif style == "Glaze":
                    p = A([-0.047, -0.21, 0.061])
                    arm.tube([p, p + [0.027, 0.007, -0.172]], 0.006, oak, 1, 7)
                    arm.orb(p + [0.027, 0.007, -0.172], [0.009, 0.013, 0.024], "147575", 53, 9, 7)
                elif style == "Thread":
                    for s in (-1, 1):
                        arm.tube(
                            [[-0.063, -0.134, 0.064], [-0.046 + s * 0.083, -0.219, -0.097]],
                            0.0048,
                            brass,
                            6,
                            7,
                        )
                    arm.orb([-0.052, -0.197, -0.056], 0.049, "b0312d", 33, 14, 9)
                elif style == "Oven":
                    arm.tube([[-0.079, -0.181, 0.037], [-0.031, -0.216, -0.116]], 0.009, oak, 1, 7)
                    arm.orb([-0.031, -0.216, -0.116], [0.021, 0.009, 0.038], oak, SASH)
                else:
                    arm.lathe(
                        [-0.055, -0.192, -0.027],
                        [(-0.017, 0.041), (0.048, 0.046), (0.054, 0.048), (0.057, 0.041), (0.04, 0.04)],
                        "e5bc7b",
                        6,
                        16,
                    )
            if style == "Toys":
                work = Piece("Toy bench", "After hours")
                place(work.name, origin, theta)
                eased(work, [0, 0.24, -0.228], [0.926, 0.181, 0.036], oak, SASH)
                wrap(work, [-0.069, 0.224, -0.153], [0.145, 0.126, 0.112], "b34229")
                work.box([-0.069, 0.224, -0.153], [0.025, 0.132, 0.114], "dfa955", 6)
                work.tube([[0.159, 0.176, -0.201], [0.159, 0.31, -0.201]], 0.034, "dfa955", 6, 12)
                for i in range(2):
                    work.box(
                        [0.21, 0.197 + i * 0.087, -0.185],
                        [0.085, 0.067, 0.042],
                        pick(["a7381f", "2f6759"]),
                        29,
                    )
    world["artisans"] = records
