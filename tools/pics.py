"""Галерея окна «Сообщение»: 15 ретро-картинок 128x64, 1 бит (дизеринг Atkinson, как на сервере noti5s).

pip install pillow numpy
python3 tools/pics.py src/static/pics [sheet.png]   → <name>.png; sheet.png — все сразу, увеличено в 3 раза

Список и подписи картинок — PICS и pic.* в src/app.js: новая сцена здесь — строка и там.
"""
import math
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

W, H = 128, 64
K = 0      # чёрный
WH = 255   # белый

# ---------- шрифт 3x5 ----------
FONT = {k: v.replace("|", "") for k, v in {
    "A": ".#.|#.#|###|#.#|#.#", "B": "##.|#.#|##.|#.#|##.", "C": ".##|#..|#..|#..|.##", "D": "##.|#.#|#.#|#.#|##.",
    "E": "###|#..|##.|#..|###", "G": ".##|#..|#.#|#.#|.##", "H": "#.#|#.#|###|#.#|#.#", "I": "###|.#.|.#.|.#.|###",
    "K": "#.#|#.#|##.|#.#|#.#", "L": "#..|#..|#..|#..|###", "M": "#.#|###|###|#.#|#.#", "N": "##.|#.#|#.#|#.#|#.#",
    "O": ".#.|#.#|#.#|#.#|.#.", "P": "##.|#.#|##.|#..|#..", "R": "##.|#.#|##.|#.#|#.#", "S": ".##|#..|.#.|..#|##.",
    "T": "###|.#.|.#.|.#.|.#.", "U": "#.#|#.#|#.#|#.#|.#.", "W": "#.#|#.#|###|###|#.#", "X": "#.#|#.#|.#.|#.#|#.#",
    "Y": "#.#|#.#|.#.|.#.|.#.", "0": "###|#.#|#.#|#.#|###", "1": ".#.|##.|.#.|.#.|###", "2": "##.|..#|.#.|#..|###",
    "3": "##.|..#|.#.|..#|##.", "4": "#.#|#.#|###|..#|..#", "5": "###|#..|##.|..#|##.", "9": ".#.|#.#|.##|..#|.#.",
    ":": "...|.#.|...|.#.|...", ".": "...|...|...|...|.#.", ">": "#..|.#.|..#|.#.|#..", "\\": "#..|#..|.#.|..#|..#",
    "_": "...|...|...|...|###", "'": ".#.|.#.|...|...|...", "!": ".#.|.#.|.#.|...|.#.", " ": "...|...|...|...|...",
    "-": "...|...|###|...|...", ")": "#..|.#.|.#.|.#.|#..",
}.items()}


def text(d, x, y, s, fill=K, scale=1):
    for ch in s:
        g = FONT[ch]
        for i, c in enumerate(g):
            if c == "#":
                px, py = x + (i % 3) * scale, y + (i // 3) * scale
                d.rectangle([px, py, px + scale - 1, py + scale - 1], fill=fill)
        x += 4 * scale


# ---------- заливки ----------
def new(bg=WH):
    return Image.new("L", (W, H), bg)


def gfill(img, draw_mask, c0, c1, axis="y", box=None, noise=0.0):
    """Градиент c0→c1 внутри фигуры, нарисованной draw_mask(ImageDraw)."""
    m = Image.new("L", (W, H), 0)
    draw_mask(ImageDraw.Draw(m))
    bb = box or m.getbbox()
    if not bb:
        return
    x0, y0, x1, y1 = bb
    ys, xs = np.mgrid[0:H, 0:W].astype(float)
    if axis == "y":
        t = (ys - y0) / max(1, y1 - y0 - 1)
    elif axis == "x":
        t = (xs - x0) / max(1, x1 - x0 - 1)
    elif axis == "d":
        t = ((xs - x0) + (ys - y0)) / max(1, (x1 - x0) + (y1 - y0))
    else:  # радиальный, центр в середине box
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        t = np.hypot((xs - cx) / max(1, (x1 - x0) / 2), (ys - cy) / max(1, (y1 - y0) / 2))
    t = np.clip(t, 0, 1)
    g = c0 + (c1 - c0) * t
    if noise:
        g = g + np.random.default_rng(1).normal(0, noise, g.shape)
    a = np.array(img, float)
    mk = np.array(m) > 0
    a[mk] = np.clip(g[mk], 0, 255)
    img.paste(Image.fromarray(a.astype(np.uint8)))


def atkinson(img):
    px = np.array(img, float)
    out = np.zeros((H, W), bool)
    for y in range(H):
        for x in range(W):
            old = px[y, x]
            new_ = 0 if old < 128 else 255
            out[y, x] = new_ == 0
            err = (old - new_) / 8
            for dx, dy in ((1, 0), (2, 0), (-1, 1), (0, 1), (1, 1), (0, 2)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < W and yy < H:
                    px[yy, xx] += err
    return Image.fromarray(np.where(out, 0, 255).astype(np.uint8)).convert("1")


def flat(img):
    """Сцена уже из чистых цветов — дизеринг не нужен, только порог."""
    return img.point(lambda v: 255 if v >= 128 else 0).convert("1")


# ---------- сцены ----------
def cassette():
    im = new(); d = ImageDraw.Draw(im)
    body = (12, 5, 115, 59)
    gfill(im, lambda m: m.rounded_rectangle(body, 5, fill=255), 215, 120, "y")
    d.rounded_rectangle(body, 5, outline=K)
    for sx, sy in ((16, 9), (111, 9), (16, 55), (111, 55)):
        d.ellipse((sx - 1, sy - 1, sx + 1, sy + 1), fill=K)
    lab = (20, 9, 107, 42)
    d.rounded_rectangle(lab, 3, fill=WH, outline=K)
    d.rectangle((21, 10, 106, 17), fill=K)
    text(d, 24, 11, "MIX TAPE '90", fill=WH)
    for y in (37, 40):
        d.line((24, y, 103, y), fill=K)
    win = (36, 20, 91, 34)
    d.rounded_rectangle(win, 6, fill=60, outline=K)
    d.rectangle((52, 23, 75, 31), fill=140)   # плёнка между катушками
    for cx, r in ((46, 7), (81, 4)):
        d.ellipse((cx - r, 27 - r, cx + r, 27 + r), fill=35)
    for cx in (46, 81):
        d.ellipse((cx - 4, 23, cx + 4, 31), fill=WH, outline=K)
        for a in range(0, 360, 60):
            x = cx + 2.6 * math.cos(math.radians(a)); y = 27 + 2.6 * math.sin(math.radians(a))
            d.point((round(x), round(y)), fill=K)
    d.polygon([(32, 59), (38, 47), (89, 47), (95, 59)], fill=170, outline=K)
    for cx in (48, 79):
        d.ellipse((cx - 2, 51, cx + 2, 55), fill=K)
    for cx in (60, 67):
        d.rectangle((cx - 1, 52, cx + 1, 55), fill=WH, outline=K)
    return atkinson(im)


def floppy():
    im = new(); d = ImageDraw.Draw(im)
    poly = [(36, 3), (88, 3), (94, 9), (94, 61), (36, 61)]
    gfill(im, lambda m: m.polygon(poly, fill=255), 95, 35, "d")
    d.polygon(poly, outline=K)
    d.rectangle((49, 3, 80, 22), fill=200, outline=K)
    gfill(im, lambda m: m.rectangle((50, 4, 79, 21), fill=255), 235, 150, "x")
    d.rectangle((66, 6, 73, 19), fill=K)
    d.rectangle((42, 28, 88, 61), fill=WH, outline=K)
    d.rectangle((43, 29, 87, 33), fill=K)
    text(d, 46, 37, "GAMES")
    text(d, 46, 45, "DISK 1")
    for y in (55, 58):
        d.line((46, y, 84, y), fill=120)
    d.rectangle((38, 54, 40, 57), fill=WH)
    # блёстки «сохранено»
    for sx, sy in ((18, 14), (110, 44), (22, 48), (106, 14)):
        d.line((sx - 3, sy, sx + 3, sy), fill=K); d.line((sx, sy - 3, sx, sy + 3), fill=K)
        d.point((sx, sy), fill=WH)
    return atkinson(im)


def computer():
    im = new(); d = ImageDraw.Draw(im)
    mon = (28, 1, 99, 46)
    gfill(im, lambda m: m.rounded_rectangle(mon, 4, fill=255), 230, 150, "y")
    d.rounded_rectangle(mon, 4, outline=K)
    scr = (34, 5, 93, 38)
    gfill(im, lambda m: m.rounded_rectangle(scr, 6, fill=255), 10, 70, "r")
    d.rounded_rectangle(scr, 6, outline=K)
    im2 = flat(im).convert("L"); im.paste(im2.crop((34, 5, 94, 39)), (34, 5)); d = ImageDraw.Draw(im)
    text(d, 39, 10, "READY.", fill=WH)
    text(d, 39, 18, "C:\\>DIR", fill=WH)
    text(d, 39, 26, "C:\\>_", fill=WH)
    d.rectangle((84, 41, 92, 42), fill=K)        # дисковод
    d.point((33, 42), fill=K)
    d.polygon([(54, 46), (74, 46), (78, 51), (50, 51)], fill=140, outline=K)
    kb = [(16, 63), (22, 53), (106, 53), (112, 63)]
    gfill(im, lambda m: m.polygon(kb, fill=255), 220, 150, "y")
    d.polygon(kb, outline=K)
    for row, y in enumerate((56, 59)):
        for i in range(17):
            x = 25 + i * 5 - row * 2
            d.rectangle((x, y, x + 2, y + 1), fill=K)
    d.rectangle((48, 61, 80, 62), fill=K)       # пробел
    return atkinson(im)


def tv():
    im = new(); d = ImageDraw.Draw(im)
    d.line((64, 11, 46, 0), fill=K); d.line((64, 11, 84, 0), fill=K)
    d.ellipse((60, 8, 68, 14), fill=K)
    body = (20, 11, 108, 59)
    gfill(im, lambda m: m.rounded_rectangle(body, 6, fill=255), 150, 60, "y")
    d.rounded_rectangle(body, 6, outline=K)
    scr = (26, 16, 86, 54)
    rng = np.random.default_rng(7)
    a = np.array(im, float)
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).rounded_rectangle(scr, 8, fill=255)
    mk = np.array(m) > 0
    a[mk] = rng.uniform(0, 255, a.shape)[mk]
    im.paste(Image.fromarray(a.astype(np.uint8))); d = ImageDraw.Draw(im)
    d.rounded_rectangle(scr, 8, outline=K)
    d.rounded_rectangle((25, 15, 87, 55), 9, outline=K)
    # «нет сигнала»
    d.rectangle((38, 31, 74, 39), fill=K)
    text(d, 40, 33, "NO SIGNAL", fill=WH)
    for cy in (24, 38):
        d.ellipse((92, cy - 5, 102, cy + 5), fill=210, outline=K)
        d.line((97, cy - 4, 97, cy), fill=K)
    for y in range(47, 55, 2):
        d.line((91, y, 103, y), fill=K)
    d.line((30, 59, 26, 63), fill=K, width=2); d.line((98, 59, 102, 63), fill=K, width=2)
    return atkinson(im)


def phone():
    im = new(); d = ImageDraw.Draw(im)
    base = [(32, 63), (40, 26), (88, 26), (96, 63)]
    gfill(im, lambda m: m.polygon(base, fill=255), 120, 30, "y")
    d.polygon(base, outline=K)
    # трубка
    gfill(im, lambda m: (m.rounded_rectangle((22, 10, 106, 20), 5, fill=255),
                         m.rounded_rectangle((16, 8, 38, 26), 6, fill=255),
                         m.rounded_rectangle((90, 8, 112, 26), 6, fill=255)), 140, 40, "y")
    for b in ((22, 10, 106, 20),):
        d.rounded_rectangle(b, 5, outline=K)
    d.rounded_rectangle((16, 8, 38, 26), 6, outline=K)
    d.rounded_rectangle((90, 8, 112, 26), 6, outline=K)
    d.line((30, 12, 98, 12), fill=WH)
    # диск
    cx, cy = 64, 46
    d.ellipse((cx - 16, cy - 16, cx + 16, cy + 16), fill=225, outline=K)
    for i in range(10):
        a = math.radians(-60 - i * 27)
        x, y = cx + 11 * math.cos(a), cy + 11 * math.sin(a)
        d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=WH, outline=K)
    d.ellipse((cx - 5, cy - 5, cx + 5, cy + 5), fill=WH, outline=K)
    d.line((cx + 13, cy + 6, cx + 17, cy + 11), fill=K, width=2)   # упор
    # витой шнур
    pts = []
    for i in range(60):
        t = i / 59
        x = 32 - 26 * t + 2.5 * math.sin(t * 28)
        y = 56 + 6 * math.sin(t * 3) - 2.5 * math.cos(t * 28)
        pts.append((x, y))
    d.line(pts, fill=K)
    return atkinson(im)


def handheld():
    im = new(); d = ImageDraw.Draw(im)
    body = (38, 0, 90, 63)
    gfill(im, lambda m: m.rounded_rectangle(body, 6, fill=255), 235, 160, "x")
    d.rounded_rectangle(body, 6, outline=K)
    d.rounded_rectangle((43, 4, 85, 31), 3, fill=80, outline=K)
    d.rectangle((49, 7, 79, 28), fill=WH, outline=K)
    # на экране — горка, солнце и человечек
    d.polygon([(50, 27), (58, 18), (64, 23), (70, 15), (78, 27)], fill=K)
    d.ellipse((72, 9, 77, 14), outline=K)
    d.point((54, 11), fill=K); d.point((60, 9), fill=K)
    d.ellipse((44, 16, 46, 18), fill=WH)  # лампочка питания
    # крестовина
    d.rectangle((44, 41, 56, 45), fill=K); d.rectangle((48, 37, 52, 49), fill=K)
    for cx, cy in ((79, 39), (72, 44)):
        d.ellipse((cx - 3, cy - 3, cx + 3, cy + 3), fill=60, outline=K)
    for x in (56, 66):
        d.rounded_rectangle((x, 54, x + 6, 56), 1, fill=K)
    for i in range(4):
        d.line((76 + i * 3, 61, 82 + i * 3, 55), fill=K)
    # ноты вокруг
    for nx, ny in ((16, 18), (110, 34), (22, 46), (104, 10)):
        d.ellipse((nx, ny + 6, nx + 4, ny + 9), fill=K)
        d.line((nx + 4, ny, nx + 4, ny + 7), fill=K)
        d.line((nx + 4, ny, nx + 7, ny + 2), fill=K)
    return atkinson(im)


def sunset():
    im = new(); d = ImageDraw.Draw(im)
    hz = 40
    gfill(im, lambda m: m.rectangle((0, 0, 127, hz), fill=255), 25, 200, "y")
    rng = random.Random(3)
    sun = (40, 14, 88, 62)
    d.ellipse(sun, fill=WH)
    # полосы на солнце
    y, gap = 30, 1
    while y < hz:
        d.rectangle((40, y, 88, y + gap - 1 + (1 if gap > 1 else 0)), fill=150)
        y += 4 + gap; gap += 1
    im2 = atkinson(im).convert("L"); im = im2; d = ImageDraw.Draw(im)
    for _ in range(26):
        x, yy = rng.randrange(128), rng.randrange(0, 18)
        d.point((x, yy), fill=WH)
    d.rectangle((0, hz + 1, 127, 63), fill=K)
    vx = 64
    for i in range(-12, 13):
        d.line((vx + i * 4, hz + 1, vx + i * 22, 63), fill=WH)
    yy, step = hz + 2, 1
    while yy < 64:
        d.line((0, yy, 127, yy), fill=WH)
        step += 1; yy += step
    d.line((0, hz, 127, hz), fill=WH)
    # пальмы
    def palm(x0, lean):
        pts = [(x0 + lean * (t / 20) ** 2 * 6, hz + 6 - t * 1.6) for t in range(21)]
        d.line(pts, fill=K, width=2)
        tx, ty = pts[-1]
        for ang, ln in ((200, 14), (230, 12), (160, 14), (130, 11), (300, 10), (330, 13), (20, 12)):
            a = math.radians(ang)
            arc = [(tx + ln * s * math.cos(a), ty - ln * s * math.sin(a) * 0.6 + (ln * s) ** 2 * 0.05) for s in np.linspace(0, 1, 10)]
            d.line(arc, fill=K, width=2)
        d.ellipse((tx - 2, ty - 1, tx + 2, ty + 3), fill=K)
    palm(14, 1); palm(112, -1); palm(102, -0.5)
    return flat(im)


def city():
    im = new(); d = ImageDraw.Draw(im)
    gfill(im, lambda m: m.rectangle((0, 0, 127, 63), fill=255), 15, 150, "y")
    im = atkinson(im).convert("L"); d = ImageDraw.Draw(im)
    rng = random.Random(11)
    for _ in range(30):
        x, y = rng.randrange(128), rng.randrange(0, 30)
        d.point((x, y), fill=WH)
    d.ellipse((96, 4, 112, 20), fill=WH)
    d.ellipse((101, 2, 117, 18), fill=K)
    for x, y in ((20, 8), (60, 6)):  # яркие звёзды
        d.line((x - 2, y, x + 2, y), fill=WH); d.line((x, y - 2, x, y + 2), fill=WH)
    x = 0
    rng = random.Random(5)
    while x < 128:
        w = rng.randrange(9, 19); top = rng.randrange(24, 50)
        d.rectangle((x, top, x + w - 1, 63), fill=K)
        if rng.random() < .3:
            d.line((x + w // 2, top - 6, x + w // 2, top), fill=K)
            d.point((x + w // 2, top - 7), fill=WH)
        for wy in range(top + 3, 62, 4):
            for wx in range(x + 2, x + w - 2, 3):
                if rng.random() < .35:
                    d.rectangle((wx, wy, wx + 1, wy + 1), fill=WH)
        x += w + rng.randrange(0, 2)
    return flat(im)


def lake():
    im = new(); d = ImageDraw.Draw(im)
    hz = 40
    gfill(im, lambda m: m.rectangle((0, 0, 127, hz), fill=255), 255, 185, "y")
    d.ellipse((92, 6, 106, 20), fill=WH, outline=K)
    back = [(0, hz), (0, 26), (18, 16), (30, 24), (46, 10), (62, 22), (80, 14), (98, 26), (112, 18), (127, 24), (127, hz)]
    gfill(im, lambda m: m.polygon(back, fill=255), 150, 120, "y")
    front = [(0, hz), (0, 32), (12, 28), (26, 18), (38, 30), (54, 20), (70, 32), (88, 22), (104, 34), (127, 28), (127, hz)]
    gfill(im, lambda m: m.polygon(front, fill=255), 70, 30, "y")
    d.polygon(front, outline=K)
    for (px, py) in ((26, 18), (54, 20), (88, 22)):
        d.polygon([(px, py), (px - 4, py + 4), (px - 1, py + 3), (px + 1, py + 5), (px + 4, py + 4)], fill=WH)
    # отражение
    a = np.array(im, float)
    refl = a[hz - 23:hz, :][::-1]
    a[hz + 1:hz + 24, :] = np.clip(refl * 0.55 + 255 * 0.45, 0, 255)[:23]
    im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im)
    out = atkinson(im).convert("L"); d = ImageDraw.Draw(out)
    d.line((0, hz, 127, hz), fill=K)
    rng = random.Random(2)
    for y in range(hz + 3, 64, 3):
        x = rng.randrange(0, 110); d.line((x, y, x + rng.randrange(6, 18), y), fill=WH)
    for tx in (6, 13, 118):  # ели
        for i in range(4):
            d.polygon([(tx, hz - 18 + i * 4), (tx - 3 - i, hz - 10 + i * 3), (tx + 3 + i, hz - 10 + i * 3)], fill=K)
        d.line((tx, hz - 4, tx, hz), fill=K)
    return flat(out)


def coffee():
    im = new(); d = ImageDraw.Draw(im)
    d.ellipse((26, 54, 102, 63), fill=215, outline=K)
    d.ellipse((76, 28, 96, 48), outline=K, width=4)
    d.ellipse((77, 29, 95, 47), outline=150, width=2)
    mug = (38, 22, 84, 60)
    gfill(im, lambda m: m.rounded_rectangle(mug, 6, fill=255), 250, 110, "x")
    d.rounded_rectangle(mug, 6, outline=K)
    d.ellipse((38, 18, 84, 28), fill=WH, outline=K)
    d.ellipse((41, 20, 81, 27), fill=45)
    heart = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."]
    for y, row in enumerate(heart):
        for x, c in enumerate(row):
            if c == "#":
                d.rectangle((50 + x * 3, 34 + y * 3, 52 + x * 3, 36 + y * 3), fill=K)
    for i, sx in enumerate((50, 61, 72)):
        pts = [(sx + 3 * math.sin(t / 3 + i), 15 - t) for t in range(13)]
        d.line(pts, fill=K)
    # сердечко из пара
    hx, hy = 94, 6
    for dx, dy in ((0, 0), (1, 0), (3, 0), (4, 0), (-1, 1), (5, 1), (-1, 2), (5, 2), (0, 3), (4, 3), (1, 4), (3, 4), (2, 5)):
        d.point((hx + dx, hy + dy), fill=K)
    return atkinson(im)


def plane():
    from PIL import ImageFilter
    im = new(); d = ImageDraw.Draw(im)
    gfill(im, lambda m: m.rectangle((0, 0, 127, 63), fill=255), 150, 215, "y")
    out = atkinson(im).convert("L")
    m = Image.new("L", (W, H), 0); md = ImageDraw.Draw(m)
    for cx, cy, s in ((24, 50, 1.0), (104, 13, 0.8), (98, 56, 0.6)):
        for ox, oy, r in ((-9, 3, 5), (-2, -2, 7), (6, 0, 6), (12, 3, 4)):
            md.ellipse((cx + (ox - r) * s, cy + (oy - r) * s, cx + (ox + r) * s, cy + (oy + r) * s), fill=255)
        md.rectangle((cx - 14 * s, cy + 2 * s, cx + 16 * s, cy + 7 * s), fill=255)
    ring = np.array(m.filter(ImageFilter.MaxFilter(3))) > 0
    inner = np.array(m) > 0
    a = np.array(out)
    a[ring] = 0; a[inner] = 255
    out = Image.fromarray(a); d = ImageDraw.Draw(out)
    # пунктирная петля
    pts = []
    for i in range(160):
        t = i / 159
        x = 4 + 54 * t + 12 * math.sin(t * 2 * math.pi)
        y = 40 - 20 * t + 12 * (1 - math.cos(t * 2 * math.pi)) * 0.5 - 10 * math.sin(t * 2 * math.pi) * 0.4
        pts.append((x, y))
    d.line(pts, fill=WH, width=4)
    run, dash = 0.0, []
    for p0, p1 in zip(pts, pts[1:]):
        run += math.dist(p0, p1)
        if run % 7 < 4:
            dash.append(p1)
        elif dash:
            d.line(dash, fill=K); dash = []
    # самолётик
    nose, back, fold, keel, wing2 = (114, 16), (56, 6), (80, 27), (72, 42), (64, 31)
    halo = Image.new("L", (W, H), 0); ImageDraw.Draw(halo).polygon([nose, back, fold, keel, wing2], fill=255)
    halo = np.array(halo.filter(ImageFilter.MaxFilter(5))) > 0
    a = np.array(out); a[halo] = 255; out = Image.fromarray(a); d = ImageDraw.Draw(out)
    d.polygon([nose, back, fold], fill=WH, outline=K)          # верхнее крыло
    d.polygon([nose, fold, wing2], fill=WH, outline=K)         # дальнее крыло
    d.polygon([nose, fold, keel], fill=K)                      # киль в тени
    d.line((nose, back), fill=K); d.line((back, fold), fill=K)
    return flat(out)


def pager():
    im = new(); d = ImageDraw.Draw(im)
    d.rounded_rectangle((44, 6, 84, 12), 2, fill=K)      # клипса
    body = (14, 10, 114, 56)
    gfill(im, lambda m: m.rounded_rectangle(body, 8, fill=255), 110, 30, "y")
    d.rounded_rectangle(body, 8, outline=K)
    d.line((20, 13, 108, 13), fill=180)
    lcd = (22, 18, 92, 42)
    d.rounded_rectangle(lcd, 3, fill=K)
    gfill(im, lambda m: m.rectangle((25, 21, 89, 39), fill=255), 230, 190, "y")
    out = atkinson(im).convert("L"); d = ImageDraw.Draw(out)
    d.rectangle((25, 21, 89, 39), fill=WH)
    text(d, 28, 23, "143", scale=2)
    text(d, 56, 23, "CALL")
    text(d, 56, 30, "ME!")
    d.line((27, 36, 87, 36), fill=K)
    for i in range(4):
        d.rectangle((80 + i * 2, 33 - i, 80 + i * 2, 34), fill=K)  # «антенна» сигнала
    for cy in (22, 34):
        d.rounded_rectangle((98, cy, 108, cy + 7), 2, fill=WH, outline=K)
    for x in (26, 40, 54):
        d.rounded_rectangle((x, 47, x + 10, 51), 2, fill=WH, outline=K)
    d.ellipse((99, 46, 104, 51), fill=WH, outline=K)
    d.point((101, 48), fill=K)
    return flat(out)


def boombox():
    im = new(); d = ImageDraw.Draw(im)
    d.line((106, 14, 124, 1), fill=K, width=1); d.ellipse((123, 0, 125, 2), fill=K)
    d.rounded_rectangle((28, 3, 100, 15), 4, outline=K, width=3)
    body = (6, 13, 121, 62)
    gfill(im, lambda m: m.rounded_rectangle(body, 5, fill=255), 225, 140, "y")
    d.rounded_rectangle(body, 5, outline=K)
    for cx in (28, 99):
        gfill(im, lambda m, cx=cx: m.ellipse((cx - 17, 23, cx + 17, 57), fill=255), 20, 140, "r", box=(cx - 17, 23, cx + 17, 57))
        d.ellipse((cx - 17, 23, cx + 17, 57), outline=K)
        d.ellipse((cx - 11, 29, cx + 11, 51), outline=WH)
        d.ellipse((cx - 4, 36, cx + 4, 44), fill=K, outline=WH)
    out = atkinson(im).convert("L"); d = ImageDraw.Draw(out)
    deck = (49, 27, 78, 47)
    d.rectangle(deck, fill=WH, outline=K)
    d.rectangle((52, 32, 75, 40), outline=K)
    for cx in (58, 69):
        d.ellipse((cx - 3, 33, cx + 3, 39), fill=WH, outline=K)
        d.point((cx, 36), fill=K)
    for i in range(6):
        d.rectangle((48 + i * 5, 18, 51 + i * 5, 22), fill=WH, outline=K)
    d.rectangle((50, 51, 77, 55), fill=WH, outline=K)
    for x in range(52, 76, 3):
        d.line((x, 52, x, 54), fill=K)
    return flat(out)


def camera():
    im = new(); d = ImageDraw.Draw(im)
    body = (22, 8, 106, 60)
    gfill(im, lambda m: m.rounded_rectangle(body, 7, fill=255), 250, 175, "y")
    d.rounded_rectangle(body, 7, outline=K)
    d.line((22, 24, 106, 24), fill=K)
    for i, c in enumerate((90, 140, 190)):
        gfill(im, lambda m, i=i: m.rectangle((58 + i * 4, 25, 61 + i * 4, 59), fill=255), c, c)
    cx, cy = 64, 39
    d.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill=WH, outline=K)
    gfill(im, lambda m: m.ellipse((cx - 13, cy - 13, cx + 13, cy + 13), fill=255), 15, 120, "r", box=(cx - 13, cy - 13, cx + 13, cy + 13))
    d.ellipse((cx - 13, cy - 13, cx + 13, cy + 13), outline=K)
    d.ellipse((cx - 6, cy - 6, cx + 6, cy + 6), outline=200)
    out = atkinson(im).convert("L"); d = ImageDraw.Draw(out)
    d.ellipse((cx - 8, cy - 9, cx - 4, cy - 5), fill=WH)
    d.rectangle((28, 12, 48, 21), fill=WH, outline=K)
    for x in range(30, 47, 2):
        d.line((x, 13, x, 20), fill=K)
    d.rounded_rectangle((86, 12, 98, 20), 2, fill=K)
    d.point((89, 14), fill=WH)
    d.ellipse((96, 30, 101, 35), fill=K)                   # кнопка спуска
    d.rectangle((40, 56, 88, 57), fill=K)
    return flat(out)


def joystick():
    im = new(); d = ImageDraw.Draw(im)
    top = [(30, 40), (42, 30), (102, 30), (90, 40)]
    d.polygon(top, fill=190, outline=K)
    front = (30, 40, 90, 60)
    d.rectangle(front, fill=K)
    d.rectangle(front, outline=K)
    side = [(90, 40), (102, 30), (102, 50), (90, 60)]
    gfill(im, lambda m: m.polygon(side, fill=255), 60, 20, "y")
    d.polygon(side, outline=K)
    d.ellipse((54, 31, 70, 39), fill=60, outline=K)
    d.line((62, 35, 58, 12), fill=K, width=5)
    d.line((61, 33, 58, 14), fill=150, width=1)
    gfill(im, lambda m: m.ellipse((49, 3, 67, 21), fill=255), 220, 25, "r", box=(46, 0, 64, 18))
    d.ellipse((49, 3, 67, 21), outline=K)
    out = atkinson(im).convert("L"); d = ImageDraw.Draw(out)
    d.ellipse((53, 6, 57, 10), fill=WH)
    for bx, by in ((76, 34), (88, 34)):
        d.ellipse((bx - 4, by - 2, bx + 4, by + 2), fill=K)
        d.ellipse((bx - 3, by - 3, bx + 3, by + 0), fill=WH, outline=K)
    text(d, 4, 4, "1UP")
    text(d, 4, 11, "00450")
    text(d, 98, 4, "HI")
    text(d, 98, 11, "9900")
    text(d, 34, 50, "PRESS START", fill=WH)
    return flat(out)


SCENES = [cassette, floppy, computer, tv, phone, handheld, joystick, boombox, camera,
          pager, coffee, plane, sunset, city, lake]

if __name__ == "__main__":
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("L", (3 * (W + 4) * 3, 5 * (H + 4) * 3), 128)
    for i, f in enumerate(SCENES):
        img = f()
        assert img.size == (W, H)
        img.save(out / f"{f.__name__}.png", optimize=True)
        big = img.convert("L").resize((W * 3, H * 3), Image.NEAREST)
        sheet.paste(big, ((i % 3) * (W + 4) * 3, (i // 3) * (H + 4) * 3))
    if len(sys.argv) > 2:
        sheet.save(sys.argv[2])
    print("ok", len(SCENES))
