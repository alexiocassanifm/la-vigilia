from mill import *
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

out = W / "maps"
out.mkdir(exist_ok=True)


def write(name, a):
    h = Image.fromarray(np.uint8(np.clip(a * 255 + 0.5, 0, 255)))
    h.save(out / (name + ".png"), optimize=True)


def blur(a, s):
    return ndi.gaussian_filter(a, s, mode="wrap")


def noise(h, w, x=None, y=None):
    x0, y0 = (xx, yy) if x is None else (x, y)
    return ndi.map_coordinates(rng.normal(size=(h, w)), (y0 * h, x0 * w), order=3, mode="grid-wrap")


def S(t):
    return np.sin(t * tau)


def der(a):
    return np.stack([(np.roll(a, 1, i) - np.roll(a, -1, i)) for i in [1, 0]], axis=-1)


N = 1024
yy, xx = np.mgrid[:N, :N] / N


def wood():
    x = xx
    y = yy.copy()
    y += 0.007 * noise(4, 4) + 0.003 * noise(9, 8) + 0.001 * noise(49, 10)
    knots = np.zeros_like(y)
    for _ in range(10):
        x0, y0 = rng.random(2)
        u = ((x - x0 + 0.5) % 1 - 0.5) / rnd(0.034, 0.118)
        v = ((y - y0 + 0.5) % 1 - 0.5) / rnd(0.022, 0.061)
        t = u * u + v * v
        y += 0.037 * v * np.exp(-t)
        knots += (0.6 - 0.41 * S(5.0 * t)) * np.exp(-5 * t)
    grain = noise(65, 5, x, y)
    grain2 = noise(400, 14, x, y) + noise(189, 5, x, y)
    stain = noise(20, 6) + 0.37 * noise(130, 87)
    veins = 0.73 * S(36 * y + noise(17, 4, x, y) * 0.67) + 0.38 * S(y * 105 + noise(32, 6, x, y))
    cracks = smooth((noise(149, 7, x, y) - 1.5) * 1.94) * smooth(noise(140, 12, x, y) + 0.4)
    fib = noise(800, 60, x, y) + 0.52 * rng.normal(size=x.shape)
    age = (
        0.659
        + 0.065 * grain
        + 0.046 * grain2
        + 0.053 * stain
        + 0.046 * veins
        + 0.046 * fib
        - 0.203 * cracks
        - 0.47 * knots
    )
    d = der((age + grain2 * 0.058) * 0.42 + fib * 0.033)
    write("larch", np.dstack([age, 0.5 + np.clip(d, -0.45, 0.45)]))


def micro():
    fb = (
        noise(4, 4) * 0.52
        + noise(9, 9) * 0.26
        + noise(17, 17) * 0.16
        + noise(33, 33) * 0.13
        + noise(120, 120) * 0.065
    )
    gran = 0.38 * noise(185, 185) + 0.76 * rng.normal(size=xx.shape)
    h = 0.5 + fb * 0.245 + 0.022 * noise(53, 53) + 0.021 * gran
    d = der(h + 0.023 * gran)
    write("frost", np.dstack([0.496 + 0.16 * fb + 0.054 * gran, 0.5 + np.clip(d * 1.35, -0.47, 0.47)]))


def flagstone():
    stain = noise(21, 9)
    u = xx + 0.009 * noise(5, 5) + 0.0036 * noise(38, 33) + 0.0012 * noise(128, 144)
    v = yy + 0.006 * noise(6, 7) + 0.002 * noise(51, 32) + 0.0014 * noise(121, 137)
    row = np.floor(v * 12).astype(int)
    v = v * 12 - row - 0.5
    a = 9 * u + row % 2 * 0.5 + 0.14 * S(row / 4)
    k = np.floor(a).astype(int)
    u = a - k - 0.5
    warp = 0.063 * np.cos(tau * (k % 9) / 3 + row * tau / 6)
    s = np.abs(u * (2.03 + warp))
    t = np.abs(v * (2.04 + warp))
    d = (s**4 + t**4) ** 0.25
    fac = smooth((1 - d) / 0.22)
    key = rng.uniform(0.78, 1.26, (12, 9))[row % 12, k % 9]
    m = 0.34 * noise(61, 74) + 0.43 * noise(153, 146) + 0.31 * rng.normal(size=d.shape)
    z = 0.34 * fac + 0.12 * key + 0.05 * stain + 0.033 * m
    dy = der(blur(z, 1.21)) * 4.1 + der(m) * 0.09
    val = 0.233 + (0.29 + 0.041 * stain) * key * smooth((1.02 - d) / 0.128) + 0.067 * m
    write("setts", np.dstack([val, 0.5 + dy]))


def needles():
    # Each spruce shoot is painted from its own secondary sprays.
    m = 1024
    tex = Image.new("RGBA", (m * 2, m * 2))
    for index in range(4):
        im = Image.new("RGBA", (m, m))
        g = ImageDraw.Draw(im)
        snowcoat = [0.1, 0.37, 0.69, 0.97][index]

        def cl(c, f):
            return tuple(np.uint8(np.clip(C(c) * 255 * f, 0, 255))) + (255,)

        def segment(a, b, col, w):
            g.line([tuple(a), tuple(b)], fill=col, width=max(1, int(w)))

        def spray(start, end, width, order):
            dr = end - start
            di = norm(dr)
            side = di[::-1] * [1, -1]
            bend = rnd(-0.07, 0.08) * np.linalg.norm(dr)

            def pt(t):
                return start + dr * t + side * bend * sin(pi * t)

            if order:
                for s in (-1, 1):
                    for i in range(1, 7):
                        t = (i + rnd(-0.48, 0.2)) / 8
                        a = pt(t)
                        spray(
                            a,
                            a + 0.26 * dr + side * s * rnd(0.54, 0.91) * width * (1 - 0.45 * t),
                            width * 0.43,
                            0,
                        )
            segment(start, end, cl("474128", rnd(0.73, 1.1)), width * 0.23)
            shade = rnd(0.73, 1.2)
            for i in range(72):
                t = i / 72
                base = pt(t)
                for d in (-1, 1):
                    v = base + width * (di * rnd(0.37, 1.07) + side * rnd(0.17, 0.72) * d) * (
                        1 - 0.5 * t
                    ) * min(1.0, 12 * (1.02 - t))
                    seg = pick(["245349", "305943", "476047", "194438", "2f5142", "2a503a"])
                    segment(base, v, cl(seg, shade * rnd(0.73, 1.36)), rnd(1.5, 4.2))
            if rnd(0, 1.03) < snowcoat:
                top = rnd(0.27, 0.85)
                scatter = rnd(0.18, 0.37)
                for i in range(int(width * 1.87)):
                    t = rnd(max(0.04, top - scatter), min(1.0, top + scatter))
                    tt = pt(t) + side * width * rnd(-0.23, 0.23)
                    rad = rnd(0.08, 0.31) * width * (0.72 + 0.65 * snowcoat) * (0.98 - 0.65 * t)
                    g.ellipse([*(tt - rad), *(tt + rad)], cl("d1e4f0", rnd(0.65, 1.13)))

        a = np.array([511.0, 1006])
        b = np.array([517.0, 66])
        for i in range(14):
            t = i / 14
            for sign in (-1, 1):
                f = t + rnd(0, 0.028)
                p = a + (b - a) * f
                width = (0.92 - 0.34 * f - 0.43 * f * f) * rnd(0.79, 1.06)
                q = p + np.array([sign * width * 315, -rnd(0.43, 0.92) * width * 319 - 52])
                spray(p, q, 29 - 8 * f, 1)
        spray(a, b, 24, 0)
        tex.paste(im, (index % 2 * m, index // 2 * m))
    tex = tex.resize((1536, 1536), Image.Resampling.LANCZOS)
    tex.save(out / "sprays.png")


def atlas(language="it"):
    m = 1024
    h = 304
    atlas = Image.new("RGBA", (m * 2, h * 8))

    def font(s, idx=4, fam="Baskerville"):
        return ImageFont.truetype("/System/Library/Fonts/Supplemental/" + fam + ".ttc", int(s), index=idx)

    def badge(i, a, b):
        t = Image.new("RGBA", (m, h))
        g = ImageDraw.Draw(t)
        for y in range(h):
            g.line(
                ((0, y), (m, y)),
                fill=tuple(np.uint8(255 * ramp(a, b, (y / h) ** 1.4) * rnd(0.92, 1.05))) + (255,),
            )
        return t, g

    def star(g, x, y, h, c):
        g.polygon(
            [
                (
                    x + h * (0.22 if i % 2 else 1 if i % 4 == 0 else 0.7) * sin(i * pi / 8),
                    y + h * (0.22 if i % 2 else 1 if i % 4 == 0 else 0.7) * cos(i * pi / 8),
                )
                for i in range(16)
            ],
            fill=c,
        )

    def paste(t, i):
        atlas.paste(t, (m * (i % 2), h * (i // 2)))

    boards = [
        ("La Bottega", "DI BABBO NATALE", 119, "852d2b"),
        ("Il Forno", "PANE   ·   CANNELLA", 127, "653326"),
        ("Le Poste", "LETTERE   PER   IL   POLO", 124, "813130"),
        ("Le Renne", "SCUDERIA   DEL   NORD", 123, "305454"),
        ("La Locanda", "CAMERE   E   RISTORO", 116, "315664"),
        ("Il Porto", "STELLE   E   ROTTE", 119, "244657"),
        ("Piazza della Stella", "", 91, "334940"),
        ("Ponte dei Desideri", "", 90, "593229"),
    ]
    if language == "en":
        boards = [
            ("The Workshop", "SANTA CLAUS", 109, "852d2b"),
            ("The Bakery", "BREAD   ·   CINNAMON", 116, "653326"),
            ("Post Office", "NORTH POLE MAIL", 116, "813130"),
            ("Reindeer", "NORTHERN STABLES", 122, "305454"),
            ("The Inn", "ROOMS   &   SUPPER", 121, "315664"),
            ("The Harbor", "STARS AND CHARTS", 117, "244657"),
            ("Star Square", "", 109, "334940"),
            ("Wishing Bridge", "", 96, "593229"),
        ]
    boards += (
        [
            ("Weaving Mill", "WOOL AND LINEN", 113, "315557"),
            ("The Pottery", "FIRE AND CLAY", 115, "8e3723"),
            ("The Station", "NORTHERN EXPRESS", 112, "2d5353"),
            ("The Tavern", "MUSIC AND CIDER", 115, "723a29"),
        ]
        if language == "en"
        else [
            ("La Tessitura", "LANA E LINO", 113, "315557"),
            ("La Ceramica", "FUOCO E ARGILLA", 113, "8e3723"),
            ("La Stazione", "ESPRESSO DEL NORD", 111, "2d5353"),
            ("L’Osteria", "MUSICA E SIDRO", 116, "723a29"),
        ]
    )
    for i, (name, small, sz, bg) in enumerate(boards):
        if i >= 8:
            i += 4
        t, g = badge(i, bg, "231b1c")
        gold = "#efc980"
        pearl = "#fff1cc"
        for inset, wd in [(14, 6), (26, 2)]:
            g.rounded_rectangle((inset, inset, m - inset, h - inset), radius=27, outline=gold, width=wd)
        y = 123 if small else 145
        while g.textlength(name, font=font(sz)) > 751:
            sz -= 1
        g.text((m / 2, y + 5), name, font=font(sz), fill="#2d160b", anchor="mm")
        g.text((m / 2, y), name, font=font(sz), fill=pearl, anchor="mm")
        if small:
            size = 32
            ft = font(size, 0, "Copperplate")
            s = " ".join(small)
            while g.textlength(s, font=ft) > 641:
                size -= 1
                ft = font(size, 0, "Copperplate")
            g.text((m / 2, 224), s, font=ft, fill=gold, anchor="mm")
            for k in [-1, 1]:
                g.line(
                    (m / 2 + k * (g.textlength(s, font=ft) * 0.5 + 19), 225, m / 2 + k * 355, 225),
                    gold,
                    width=2,
                )
        for x in [89, 935]:
            star(g, x, 146, 34, gold)
            for z in [80, 212]:
                g.ellipse((x - 6, z - 6, x + 6, z + 6), fill=gold)
        paste(t, i)
    t = Image.new("RGBA", (m, h * 2))
    g = ImageDraw.Draw(t)
    for radius, col in [
        (299, "#543029"),
        (289, "#ecc078"),
        (280, "#3b2420"),
        (266, "#f9d99d"),
        (190, "#894321"),
        (187, "#efba77"),
    ]:
        g.ellipse((512 - radius, 304 - radius, 512 + radius, 304 + radius), fill=col)
    for i in range(60):
        a = i * tau / 60
        g.line(
            [(512 + z * sin(a), 304 - z * cos(a)) for z in [258, 239 if i % 5 == 0 else 248]],
            fill="#562a22",
            width=4 if i % 5 == 0 else 2,
        )
        if i % 5 == 0:
            g.text(
                (512 + 216 * sin(a), 304 - 216 * cos(a)),
                ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"][i // 5],
                font=font(43),
                fill="#341e20",
                anchor="mm",
            )
    star(g, 512, 304, 139, "#b57644")
    star(g, 512, 304, 86, "#db9e4f")
    for i, angle in enumerate([-0.7, -0.115]):
        g.line(
            [(512 + t * sin(angle), 304 - t * cos(angle)) for t in [-28, 135 + i * 77]],
            fill="#402023",
            width=19 - i * 7,
        )
    g.ellipse((490, 282, 534, 326), fill="#5a2321")
    paste(t, 8)
    t, g = badge(9, "97342c", "512323")
    g.rounded_rectangle((24, 16, 1000, 286), radius=32, outline="#c28d4b", width=10)
    g.text(
        (510, 145),
        "MAIL" if language == "en" else "POSTA",
        font=font(170, 0, "Copperplate"),
        fill="#ffd491",
        anchor="mm",
    )
    paste(t, 9)
    t, g = badge(11, "1b453d", "101c20")
    for x in range(9):
        star(g, 82 + 108 * x, 145, 35, "#ffd592")
    paste(t, 11)
    atlas.save(out / ("leaves.en.png" if language == "en" else "leaves.png"))


if __name__ == "__main__":
    for fn in (wood, micro, flagstone, atlas, needles):
        print(fn.__name__, flush=True)
        fn()
    atlas("en")
