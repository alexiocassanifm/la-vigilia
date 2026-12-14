"""Hand-carved sleigh, seated driver and a raised mitten in vehicle space."""

from mill import *
from joinery import craft

scarlet = "b5211b"
wine = "822321"
fur = "ffedce"
velvet = "692121"
leather = "31201b"
face = "d99664"
mitt = "234837"


def make():
    with craft(726118):
        body = Piece("Midnight / Driver", "Night flight", False, True, False)
        place(body.name, [0, 0, -52])
        body.include(pieces["Sleigh"])
        for side in (-1, 1):
            b = body
            # Bent knees and boots on the floorboards.
            b.orb([0.147, 0.18 * side, 1.002], [0.344, 0.146, 0.148], scarlet, 38, 19, 10, ry(0.082))
            b.orb([0.412, 0.186 * side, 0.833], [0.126, 0.132, 0.231], wine, 38, 13, 9, ry(-0.184))
            b.orb([0.451, 0.185 * side, 0.653], [0.152, 0.125, 0.129], leather, 7, 13, 9)
            b.orb([0.543, 0.186 * side, 0.606], [0.184, 0.131, 0.079], leather, 7, 15, 8)
            b.lathe(
                [0.44, 0.185 * side, 0.618],
                [(0.011, 0.104), (0.156, 0.123), (0.174, 0.141), (0.211, 0.143), (0.21, 0.006)],
                leather,
                7,
                16,
            )
        body.orb([0.002, 0.0, 1.337], [0.376, 0.373, 0.497], scarlet, 38, 28, 21, ry(-0.067))
        body.lathe(
            [0, 0, 1.319],
            [(-0.046, 0.381), (-0.038, 0.386), (0.039, 0.381), (0.057, 0.374)],
            leather,
            7,
            38,
        )
        body.box([0.37, 0, 1.325], [0.035, 0.134, 0.125], gold, 6)
        body.tube([[-0.036, 0, 1.663], [0.068, 0.011, 1.912]], 0.136, face, 30, 17)
        body.orb([0.072, 0, 1.923], [0.226, 0.215, 0.252], face, 30, 25, 17)
        for t in np.linspace(0, tau, 22, endpoint=False):
            body.orb(
                [0.017 + 0.271 * cos(t), 0.299 * sin(t), 1.142 + 0.029 * sin(3 * t)],
                [0.085, 0.102, 0.049],
                fur,
                38,
                10,
                7,
            )
            body.orb(
                [-0.062 + 0.172 * cos(t), 0.124 * sin(t), 1.922 + 0.081 * cos(t)],
                [0.093, 0.131, 0.162],
                fur,
                38,
                10,
                7,
            )
        for side in (-1, 1):
            body.orb([0.179, 0.122 * side, 1.88], [0.107, 0.097, 0.097], "de7d5b", 30, 13, 7)
            body.orb([0.257, 0.082 * side, 1.963], [0.017, 0.023, 0.023], "21191b", 7, 10, 6)
            body.orb([0.245, 0.087 * side, 1.997], [0.024, 0.061, 0.022], fur, 38, 11, 8)
            body.orb([0.309, 0.076 * side, 1.851], [0.076, 0.105, 0.047], fur, 38, 15, 9, rx(-side * 0.213))
        body.orb([0.293, 0, 1.901], [0.081, 0.067, 0.067], "ea7751", 30, 16, 10)
        body.orb([0.287, 0, 1.789], [0.033, 0.079, 0.047], velvet, 7, 14, 9)
        for j in range(23):
            y = (j / 22 - 0.5) * 0.367
            size = 1 - (y / 0.249) ** 2
            t = np.linspace(0, 1, 18)
            x = 0.244 + 0.129 * np.sin(t * pi) + 0.052 * t + 0.046 * t**3 + 0.021 * np.sin(7.67 * t + j)
            z = 1.838 - (0.372 + 0.061 * sin(j * 2.85)) * t * size
            p = np.stack([x, y * (1 + 0.064 * np.sin(t * 7.61 + j)), z], 1)
            body.tube(p, 0.056 * np.maximum(0.04, 1 - t**1.96), lift(fur, 0.876, 1.095), 38, 8)
        # A long woollen cap with a bent tip and a braided seam.
        t = np.linspace(0, 1, 39)
        x = 0.043 - 0.843 * t**1.57
        z = 2.042 + 0.334 * np.sin(pi * t * 0.932) + 0.157 * t
        body.tube(
            np.stack([x, 0.036 * np.sin(t * 3.4), z], 1),
            0.259 * (1 - 0.956 * t) ** 1.54,
            scarlet,
            38,
            24,
            axis=[0, 1, 0],
        )
        body.orb([-0.791, 0.018, z[-1]], 0.091, fur, 38, 14, 9)
        for i in range(24):
            a = tau * i / 24
            body.orb(
                [0.037 + 0.233 * cos(a), 0.219 * sin(a), 2.057 + 0.026 * cos(a)],
                [0.069, 0.07, 0.057],
                fur,
                38,
                9,
                7,
            )
        sleeve = fcurve(
            [[-0.072, 0.26, 1.678], [0.012, 0.413, 1.472], [0.168, 0.369, 1.397], [0.446, 0.229, 1.55]],
            np.linspace(0, 1, 23),
        )
        body.tube(sleeve, np.linspace(0.161, 0.104, 23), scarlet, 38, 14)
        body.orb([0.432, 0.232, 1.541], [0.115, 0.131, 0.124], fur, 38, 18, 11)
        body.orb([0.522, 0.211, 1.557], [0.113, 0.088, 0.098], leather, 7, 16, 9)
        for s in (-1, 1):
            path = fcurve(
                [
                    [0.517, 0.2, 1.57],
                    [0.731, s * 0.21, 1.418],
                    [1.021, s * 0.441, 1.331],
                    [1.331, s * 0.52, 1.316],
                ],
                np.linspace(0, 1, 24),
            )
            body.tube(path, 0.016, "ad6b29", 6, 7)
        # Elbow and cuff rotate about a shoulder point under the coat.
        arm = Piece("Midnight / Greeting", "Night flight", False, True, False)
        place(arm.name, [0, 0, -52])
        sleeve = fcurve(
            [
                [0, 0, 0],
                [0.073, -0.117, 0.012],
                [0.153, -0.204, 0.094],
                [0.157, -0.243, 0.24],
                [0.169, -0.245, 0.413],
            ],
            np.linspace(0, 1, 29),
        )
        arm.tube(sleeve, np.linspace(0.146, 0.09, 29), scarlet, 38, 14)
        arm.orb([0.173, -0.246, 0.427], [0.124, 0.116, 0.066], fur, 38, 14, 10)
        arm.orb([0.175, -0.238, 0.551], [0.089, 0.061, 0.127], mitt, 42, 15, 10, ry(0.094))
        arm.orb([0.245, -0.257, 0.507], [0.057, 0.042, 0.083], mitt, 42, 13, 9, ry(0.511))
        arm.orb([0.174, -0.296, 0.563], [0.032, 0.007, 0.043], gold, 6, 11, 7)
