"""Render the One Point spot from the game's artwork at a deterministic 60 fps."""

import argparse
import io
import json
import math
import subprocess
from bisect import bisect_right
from functools import lru_cache
from pathlib import Path

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / "assets"
FPS, FRAMES = 60, 1272
STARTS = [0, 100, 176, 288, 432, 560, 684, 880, 990]
INK = "#211520"
CREAM = "#ffe8bc"
BRASS = "#ffc159"
PALE = "#fff2c8"
COPPER = "#b7612d"
LAVENDER = "#d6b9f2"
MUTED = "#e3c9aa"
RESAMPLE = Image.Resampling


def eased(value):
    t = min(1.0, max(0.0, value))
    return t * t * (3 - 2 * t)


@lru_cache(None)
def art(path):
    with Image.open(ASSETS / path) as image:
        return image.convert("RGBA")


@lru_cache(None)
def actor(name):
    if name.startswith("billy-"):
        sheet = art("scenes/billy-poses.webp")
        half = sheet.width // 2
        left = half if name == "billy-fire" else 0
        image = sheet.crop((left, 0, left + half, sheet.height))
        return image.crop(
            image.getchannel("A").point(lambda a: 255 if a > 120 else 0).getbbox()
        )
    return art("scenes/actors/" + name + ".webp")


@lru_cache(None)
def face_bytes(family):
    path = {
        "display": "fonts/mek-sans/MEKSans-Regular.woff2",
        "figure": "fonts/barlow-condensed/BarlowCondensed-Black.woff2",
    }[family]
    with TTFont(ASSETS / path) as font:
        font.flavor = None
        data = io.BytesIO()
        font.save(data)
        return data.getvalue()


@lru_cache(None)
def face(family, size):
    return ImageFont.truetype(io.BytesIO(face_bytes(family)), size)


@lru_cache(None)
def spur():
    # The source of truth is the actual 45-pixel Three.js texture.
    script = """import {makeSelectionSpur} from './src/ui/showdown-3d/selection-spur.js';
    const image=makeSelectionSpur().material.map.image;
    process.stdout.write(Buffer.from(image.data));"""
    raw = subprocess.check_output(
        ["node", "--input-type=module", "-e", script], cwd=ROOT
    )
    return Image.frombytes("RGBA", (45, 45), raw)


def put(canvas, image, x, y, width, height=None, sampling=RESAMPLE.LANCZOS):
    if width < 1 or height is not None and height < 1:
        return
    width = round(width)
    height = round(height if height is not None else image.height * width / image.width)
    image = image.resize((width, max(1, height)), sampling)
    canvas.paste(image, (round(x - width / 2), round(y - height / 2)), image)


def words(canvas, text, x, y, size, limit, family="display", color=CREAM):
    draw = ImageDraw.Draw(canvas)
    size = round(size)
    while size > 9 and draw.textlength(text, font=face(family, size)) > limit:
        size -= 1
    font = face(family, size)
    draw.text(
        (x + 1, y + 2),
        text,
        font=font,
        fill="#311a20",
        anchor="mm",
        stroke_width=2,
        stroke_fill="#311a20",
    )
    draw.text((x, y), text, font=font, fill=color, anchor="mm")


def rate_data():
    data = json.loads((ROOT / "docs/evidence/billy-seat-audit/result.json").read_text())
    arms = data["byFirst"].values()
    count = sum(a["gamesPerArm"] for a in arms)
    rates = [
        100 * sum(a[key]["cowboy"] for a in arms) / count
        for key in ["baseline", "candidate"]
    ]
    assert data["totalDuels"] == 100000 and data["deals"] == 25000
    assert [round(i, 3) for i in rates] == [59.792, 51.920]
    return [f"{i:.1f}%" for i in rates]


class Flight:
    def __init__(self, portrait):
        self.p = portrait
        self.w, self.h = (540, 960) if portrait else (960, 540)
        self.focal = self.w * 0.94
        self.centers = [i * self.w * 1.48 for i in range(len(STARTS))]
        self.rates = rate_data()
        self.background = self.make_background()
        self.landscape = art("scenes/showdown-storybook.webp").convert("RGB")
        self.landscape = Image.blend(
            self.landscape, Image.new("RGB", self.landscape.size, "#251521"), 0.53
        )
        self.landscape = self.landscape.filter(ImageFilter.GaussianBlur(1.4))
        self.frontier = art("scenes/frontier-atlas.webp")
        self.frontier = self.frontier.resize((738, 464), RESAMPLE.LANCZOS)
        yy, xx = np.mgrid[-1:1:464j, -1:1:738j]
        edge = np.clip((1 - np.maximum(abs(xx), abs(yy))) * 8, 0, 1)
        self.frontier.putalpha(Image.fromarray(np.uint8(249 * edge)))
        self.station_layers = [self.station(i) for i in range(len(STARTS))]
        # A single spline crosses the map studs, Billy's shot, the replay fork and lockup.
        p = self.p
        knots = [
            [
                (0.0, 0.84),
                (0.67 if not p else 0.53, 0.78 if not p else 0.57),
                (0.96, 0.73),
            ],
            [
                (0.23, 0.66),
                (0.33, 0.59),
                (0.45, 0.54),
                (0.51, 0.44),
                (0.63, 0.47),
                (0.75, 0.37),
            ],
            [(0.12, 0.77), (0.45, 0.65), (0.70, 0.63), (0.88, 0.72)],
            [(0.05, 0.75), (0.34, 0.53), (0.53, 0.50), (0.75, 0.52), (0.95, 0.76)],
            [(0.05, 0.76), (0.34, 0.53), (0.53, 0.50), (0.75, 0.52), (0.95, 0.76)],
            [(0.05, 0.69), (0.50, 0.67 if not p else 0.56), (0.95, 0.69)],
            [(0.07, 0.71), (0.29, 0.67), (0.71, 0.67 if not p else 0.73), (0.92, 0.72)],
            [(0.11, 0.68), (0.54, 0.68 if not p else 0.78), (0.92, 0.78)],
            [
                (0.07, 0.70),
                (0.38, 0.57 if not p else 0.69),
                (0.5, 0.61 if not p else 0.70),
                (0.77, 0.57 if not p else 0.69),
                (0.95, 0.75),
            ],
        ]
        self.knots = []
        for st, pts in enumerate(knots):
            for u, v in pts:
                if p and st == 1:
                    v = 0.5 + (v - 0.5) * 0.53
                self.knots.append(
                    (self.centers[st] + (u - 0.5) * self.w, (v - 0.5) * self.h)
                )
        self.knots_x = [x for x, y in self.knots]

    def make_background(self):
        y, x = np.mgrid[0 : self.h, 0 : self.w]
        rad = ((x - self.w * 0.53) / self.w) ** 2 + ((y - self.h * 0.44) / self.h) ** 2
        light = np.maximum(0, 1 - 1.8 * rad)
        cols = np.array([19, 13, 23])[None, None, :] + light[:, :, None] * np.array(
            [24, 13, 15]
        )
        noise = np.random.default_rng(17).normal(0, 1.4, (self.h, self.w, 1))
        return Image.fromarray(np.uint8(np.clip(cols + noise, 0, 255)))

    def plate(self):
        return Image.new("RGBA", (self.w, self.h))

    def station(self, i):
        """The type and static art share a native home pose in each aspect ratio."""
        W, H, P = self.w, self.h, self.p
        im = self.plate()

        def label(s, x, y, n, cap=0.90, f="display", c=CREAM):
            words(im, s, W * x, H * y, n, W * cap, f, c)

        def image(obj, x, y, s):
            put(im, obj, W * x, H * y, W * s)

        if i == 0:
            image(
                actor("billy-idle"),
                0.68 if not P else 0.55,
                0.47 if not P else 0.40,
                0.29 if not P else 0.60,
            )
            label(
                "One",
                0.25 if not P else 0.5,
                0.37 if not P else 0.66,
                65 if not P else 72,
                0.40,
            )
            label(
                "point?",
                0.27 if not P else 0.5,
                0.54 if not P else 0.75,
                77 if not P else 78,
                0.41 if not P else 0.83,
                c=BRASS,
            )
        elif i == 1:
            image(self.frontier, 0.52, 0.50, 0.78 if not P else 1.07)
            label("The Trail", 0.5, 0.15 if not P else 0.26, 42, 0.87)
            label("Boot Hill", 0.30, 0.64 if not P else 0.58, 23, 0.39, c=PALE)
        elif i == 2:
            image(
                actor("billy-fire"),
                0.30 if not P else 0.48,
                0.51 if not P else 0.36,
                0.42 if not P else 0.72,
            )
            x = 0.71 if not P else 0.50
            label(
                "BILLY’S ATTACK", x, 0.31 if not P else 0.59, 26, 0.53, "figure", MUTED
            )
            cy = 0.50 if not P else 0.69
            gap = 0.12 if not P else 0.22
            label("2", x - gap, cy, 102, 0.25, "figure", CREAM)
            label("1", x + gap, cy, 102, 0.25, "figure", BRASS)
            ax = int(W * x)
            ay = int(H * cy)
            arrow = ImageDraw.Draw(im)
            arrow.line((ax - 21, ay, ax + 12, ay), fill=BRASS, width=5)
            arrow.polygon(
                [(ax + 10, ay - 9), (ax + 25, ay), (ax + 10, ay + 9)], fill=BRASS
            )
            label(
                "Kiro’s proposal",
                x,
                0.68 if not P else 0.80,
                25,
                0.50 if not P else 0.90,
            )
        elif i in [3, 4]:
            baseline = i == 3
            label(
                "CURRENT RULE" if baseline else "PROPOSED RULE",
                0.5,
                0.15 if not P else 0.16,
                25,
                0.82,
                "figure",
                MUTED,
            )
            label(
                "2 attack" if baseline else "1 attack",
                0.5,
                0.26 if not P else 0.25,
                49,
                0.8,
                c=BRASS if baseline else LAVENDER,
            )
            image(
                actor("billy-fire"),
                0.24,
                0.56 if not P else 0.52,
                0.31 if not P else 0.43,
            )
        elif i == 5:
            label("Same deal", 0.5, 0.21 if not P else 0.20, 51, 0.86)
            label(
                "SEED 726421019",
                0.5,
                0.33 if not P else 0.28,
                24,
                0.80,
                "figure",
                MUTED,
            )
            if P:
                label("Current · empty", 0.49, 0.49, 32, 0.86)
                label("Proposed · 1 orb", 0.50, 0.65, 35, 0.87, c=LAVENDER)
            else:
                label("Current · empty", 0.26, 0.58, 34, 0.47)
                label("Proposed · 1 orb", 0.72, 0.58, 37, 0.51, c=LAVENDER)
            cx, cy = (0.65, 0.57) if P else (0.72, 0.44)
            put(
                im,
                actor("wizard-bone-wall"),
                W * cx,
                H * cy,
                W * (0.15 if P else 0.105),
            )
            glow = ImageDraw.Draw(im)
            ox = W * (cx + 0.08)
            oy = H * cy - 10
            glow.ellipse(
                (ox - 6, oy - 6, ox + 6, oy + 6), fill=LAVENDER, outline=PALE, width=2
            )
        elif i == 6:
            label("Cowboy wins", 0.5, 0.23 if not P else 0.19, 48, 0.9)
            if P:
                label("CURRENT", 0.5, 0.35, 24, 0.6, "figure", MUTED)
                label(self.rates[0], 0.5, 0.42, 81, 0.83, "figure", CREAM)
                label("PROPOSED", 0.5, 0.55, 24, 0.6, "figure", MUTED)
                label(self.rates[1], 0.5, 0.63, 84, 0.83, "figure", BRASS)
            else:
                label("CURRENT", 0.29, 0.38, 25, 0.38, "figure", MUTED)
                label("PROPOSED", 0.72, 0.38, 25, 0.38, "figure", MUTED)
                label(self.rates[0], 0.29, 0.55, 88, 0.43, "figure", CREAM)
                label(self.rates[1], 0.72, 0.55, 88, 0.43, "figure", BRASS)
            label("100,000 bot duels", 0.50, 0.76, 29, 0.88)
        elif i == 7:
            image(
                actor("billy-idle"),
                0.70 if not P else 0.50,
                0.48 if not P else 0.36,
                0.27 if not P else 0.51,
            )
            x = 0.33 if not P else 0.50
            label("I decide", x, 0.40 if not P else 0.63, 52, 0.54 if not P else 0.90)
            label(
                "what ships.",
                x,
                0.55 if not P else 0.73,
                58,
                0.58 if not P else 0.95,
                c=BRASS,
            )
        else:
            image(
                actor("billy-idle"),
                0.14 if not P else 0.22,
                0.56 if not P else 0.42,
                0.19 if not P else 0.31,
            )
            image(
                actor("wizard-wizard"),
                0.86 if not P else 0.78,
                0.53 if not P else 0.41,
                0.20 if not P else 0.34,
            )
            image(
                art("menu/attack-gallery/brand.webp"),
                0.50,
                0.42 if not P else 0.61,
                0.58 if not P else 0.86,
            )
            label(
                "COWBOYS VS. WIZARDS",
                0.50,
                0.27 if not P else 0.53,
                25,
                0.81,
                "figure",
                MUTED,
            )
        return im

    def camera(self, t):
        frame = t * FPS
        x = self.centers[0]
        speed = 0
        for j in range(1, len(STARTS)):
            lead = 18 if j in [2, 4, 5] else 23
            duration = lead + 13
            delta = (frame - (STARTS[j] - lead)) / duration
            x += (self.centers[j] - self.centers[j - 1]) * eased(delta)
            if 0 < delta < 1:
                speed = math.sin(math.pi * delta) ** 2
        # Move the camera in physical depth during each transit.
        zoom = 0.97
        camera_z = self.focal * (0.10 * speed + 0.018 * math.sin(min(t, 19.2) * 0.73))
        if t < 0.7:
            zoom += 0.08 * (1 - eased(t / 0.7))
        x += self.w * 0.007 * math.sin(t * 1.18) * (1 - eased((t - 18.80) / 0.40))
        kick = sum(
            math.sin((frame - hit) * 1.65) * math.exp(-(frame - hit) / 3.2)
            for hit in [10, 325, 469, 1008]
            if 0 <= frame - hit < 16
        )
        return x + kick * self.w * 0.010, zoom, speed, camera_z

    def project(self, x, y, z, cam):
        cx, zoom, _, cz = cam
        scale = self.focal / (self.focal + z - cz) * zoom
        return (self.w * 0.5 + (x - cx) * scale, self.h * 0.5 + y * scale, scale)

    def path_y(self, x):
        j = max(0, min(len(self.knots) - 2, bisect_right(self.knots_x, x) - 1))
        xa, ya = self.knots[j]
        xb, yb = self.knots[j + 1]
        u = eased((x - xa) / (xb - xa))
        return ya + (yb - ya) * u

    def rail(self, im, cam, t):
        W, H = self.w, self.h
        cx = cam[0]
        points = []
        for j in range(95):
            u = (j / 94 - 0.5) * 1.55
            wx = cx + u * W
            y = self.path_y(wx)
            points.append(
                self.project(wx, y, 13 + 10 * math.sin(wx / W * 2.2), cam)[:2]
            )
        d = ImageDraw.Draw(im)
        d.line(points, fill="#7d4834", width=4)
        d.line([(x, y - 2) for x, y in points], fill="#efb458", width=2)
        alternate = []
        for j, (px, py) in enumerate(points):
            wx = cx + (j / 94 - 0.5) * 1.55 * W
            rel = (wx - self.centers[5]) / W
            separation = max(0, 1 - (rel / 0.77) ** 2) ** 2
            if separation > 0:
                alternate.append((px, py - separation * H * (0.21 if self.p else 0.15)))
        if len(alternate) > 1:
            d.line(alternate, fill="#805a94", width=5)
            d.line(alternate, fill=LAVENDER, width=2)
        # The moving glint stays attached to the same world-space rail.
        index = round(47 + 33 * math.sin(t * 0.81))
        d.line(points[max(0, index - 2) : index + 2], fill=PALE, width=4)
        if cam[2] > 0.12:
            for lane in range(2):
                shift = (lane + 1) * 3
                d.line(
                    [(x - 5, y + shift) for x, y in points[index - 5 : index]],
                    fill=("#b47844", "#87543a")[lane],
                    width=1,
                )

    def foreground(self, i, frame):
        W, H, P = self.w, self.h, self.p
        t = max(0, (frame - STARTS[i]) / FPS)
        layer = self.plate()
        if i == 0:
            q = eased(t / (10 / FPS))
            x = W * (0.12 + (0.55 if not P else 0.39) * q)
            y = H * ((0.22 if not P else 0.13) + (0.56 if not P else 0.42) * q)
            bounce = 1 + (
                0.20
                * math.exp(-7 * max(t - 0.167, 0))
                * math.cos(22 * max(t - 0.167, 0))
                if t >= 0.167
                else 0.75 * (1 - q)
            )
            tex = spur().rotate(90 * (1 - q), resample=RESAMPLE.NEAREST)
            width = W * (0.19 if not P else 0.29) * bounce
            put(layer, tex, x, y, width, width * 0.63, RESAMPLE.NEAREST)
            if 0.17 < t < 0.58:
                a = (t - 0.17) / 0.41
                d = ImageDraw.Draw(layer)
                for j in range(9):
                    angle = j * math.tau / 9
                    radius = W * (0.04 + 0.09 * a)
                    px = x + math.cos(angle) * radius
                    py = y + math.sin(angle) * radius * 0.58
                    s = max(1, 4 * (1 - a))
                    d.rectangle((px - s, py - s, px + s, py + s), fill=BRASS)
        elif i == 1:
            d = ImageDraw.Draw(layer)
            nodes = [
                (0.23, 0.66),
                (0.33, 0.59),
                (0.45, 0.54),
                (0.51, 0.44),
                (0.63, 0.47),
                (0.75, 0.37),
            ]
            if P:
                nodes = [(x, 0.5 + (y - 0.5) * 0.53) for x, y in nodes]
            pts = [(W * x, H * y) for x, y in nodes]
            d.line(pts, fill="#563324", width=8)
            d.line(pts, fill=BRASS, width=3)
            for j, (x, y) in enumerate(pts):
                r = 7 if j <= int(t * 5) else 4
                d.ellipse(
                    (x - r, y - r, x + r, y + r),
                    fill=PALE if j <= int(t * 5) else COPPER,
                    outline=INK,
                    width=2,
                )
        elif i in [3, 4]:
            base = i == 3
            impact = 0.61
            progress = eased((t - impact) / 0.36)
            x = W * (0.72 if not P else 0.76)
            y = H * (0.56 if not P else 0.51)
            obj = actor("wizard-bone-wall")
            if base and progress:
                obj = obj.copy()
                obj.putalpha(
                    obj.getchannel("A").point(lambda a: round(a * (1 - progress)))
                )
            put(
                layer,
                obj,
                x,
                y + (H * 0.12 * progress if base else 0),
                W * (0.25 if not P else 0.35),
            )
            d = ImageDraw.Draw(layer)
            for j in range(2):
                ox = x + (j - 0.5) * (23 if P else 26)
                oy = y - H * (0.19 if not P else 0.12)
                alive = t < impact or (not base and j == 1)
                r = 8
                d.ellipse((ox - r - 2, oy - r - 2, ox + r + 2, oy + r + 2), fill=INK)
                d.ellipse(
                    (ox - r, oy - r, ox + r, oy + r),
                    fill="#c6a1ff" if alive else "#5c4852",
                    outline=LAVENDER,
                    width=1,
                )
                if alive:
                    d.rectangle((ox - 3, oy - 4, ox, oy - 2), fill="#fff0d6")
            travel = (t - 0.33) / 0.28
            if 0 < travel < 1:
                start = W * 0.36
                px = start + (x - start) * travel
                py = y - H * 0.06
                d.line((px - W * 0.09, py + 1, px, py), fill=BRASS, width=4)
                d.ellipse((px - 4, py - 4, px + 4, py + 4), fill=PALE)
            if base and impact < t < impact + 0.50:
                phase = (t - impact) / 0.50
                for j in range(15):
                    angle = j * 2.399
                    px = x + math.cos(angle) * W * 0.14 * phase
                    py = y + math.sin(angle) * H * 0.11 * phase + H * 0.13 * phase**2
                    r = max(1, 4 * (1 - phase))
                    d.polygon(
                        [(px - r, py), (px, py - r), (px + r, py), (px, py + r)],
                        fill=LAVENDER if j % 3 else BRASS,
                    )
            if t >= impact - 0.02:
                words(
                    layer,
                    "Wall falls" if base else "Wall holds · 1 orb",
                    W * 0.5,
                    H * (0.78 if not P else 0.70),
                    32,
                    W * 0.90,
                    color=CREAM if base else LAVENDER,
                )
        elif i == 8:
            if frame >= 1008:
                dt = (frame - 1008) / FPS
                s = 1 + 0.30 * math.exp(-9 * dt)
                width = W * (0.072 if not P else 0.12) * s
                put(
                    layer,
                    spur(),
                    W * 0.5,
                    H * (0.61 if not P else 0.70),
                    width,
                    width * 0.71,
                    RESAMPLE.NEAREST,
                )
            if frame >= 1134:
                from_start = eased((frame - 1134) / 18)
                a = self.plate()
                words(
                    a,
                    "Play Showdown",
                    W * 0.5,
                    H * (0.735 if not P else 0.78),
                    28,
                    W * 0.88,
                )
                if P:
                    words(
                        a,
                        "alejandro-publius /",
                        W * 0.5,
                        H * 0.855,
                        28,
                        W * 0.88,
                        "figure",
                        MUTED,
                    )
                    words(
                        a,
                        "cowboys-vs-wizards",
                        W * 0.5,
                        H * 0.89,
                        29,
                        W * 0.88,
                        "figure",
                        PALE,
                    )
                else:
                    words(
                        a,
                        "alejandro-publius / cowboys-vs-wizards",
                        W * 0.5,
                        H * 0.90,
                        24,
                        W * 0.88,
                        "figure",
                        MUTED,
                    )
                if from_start < 1:
                    a.putalpha(a.getchannel("A").point(lambda v: round(v * from_start)))
                layer.alpha_composite(a)
        return layer

    def frame(self, n):
        # All stations, backdrops and the shared rail use the same continuous camera.
        t = min(n / FPS, 19.2)
        cam = self.camera(t)
        W, H = self.w, self.h
        im = self.background.copy()
        left = math.sin(cam[0] / (W * 4)) * 0.30 + 0.50
        wallpaper = ImageOps.fit(
            self.landscape, (W, H), method=RESAMPLE.BILINEAR, centering=(left, 0.51)
        )
        # The Sunset street comes forward at the hero and sinks behind the audit's type.
        audit_distance = abs(cam[0] - self.centers[6]) / W
        weight = (0.53 + 0.16 * math.cos(cam[0] / W * 0.77)) * (
            0.57 + 0.43 * eased(audit_distance)
        )
        im = Image.blend(im, wallpaper, weight)
        self.rail(im, cam, t)
        for i, center in enumerate(self.centers):
            x, y, s = self.project(center, 0, 0, cam)
            if abs(x - W * 0.5) > W * 1.14:
                continue
            plate = self.station_layers[i]
            if i in [0, 1, 3, 4, 8]:
                plate = plate.copy()
                plate.alpha_composite(self.foreground(i, n))
            if cam[2] > 0.35:
                ghost = plate.copy()
                ghost.putalpha(
                    ghost.getchannel("A").point(lambda value: round(value * 0.17))
                )
                old = self.camera(max(0, t - 1 / 120))
                ox, oy, oscale = self.project(center, 0, 0, old)
                put(im, ghost, ox, oy, W * oscale, H * oscale, RESAMPLE.BILINEAR)
            put(im, plate, x, y, W * s, H * s, RESAMPLE.BILINEAR)
        return im


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--layout", choices=["landscape", "portrait"], required=True)
    p.add_argument("--output", type=Path, required=True)
    p.add_argument(
        "--audio", type=Path, help="21.20-second, 48 kHz stereo finished mix"
    )
    p.add_argument(
        "--frame", type=int, help="write one still at the native logical pixel grid"
    )
    args = p.parse_args()
    flight = Flight(args.layout == "portrait")
    if args.frame is not None:
        if not 0 <= args.frame < FRAMES:
            p.error("frame outside the 21.20-second sequence")
        flight.frame(args.frame).save(args.output)
        return
    command = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{flight.w}x{flight.h}",
        "-r",
        str(FPS),
        "-i",
        "pipe:0",
    ]
    if args.audio:
        command += [
            "-i",
            str(args.audio),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
        ]
    else:
        command += ["-an"]
    command += [
        "-vf",
        "scale=iw*2:ih*2:flags=neighbor",
        "-c:v",
        "libx264",
        "-threads",
        "5",
        "-preset",
        "fast",
        "-crf",
        "17",
        "-pix_fmt",
        "yuv420p",
        "-t",
        "21.20",
        "-movflags",
        "+faststart",
        str(args.output),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as proc:
        for i in range(FRAMES):
            proc.stdin.write(flight.frame(i).tobytes())
        proc.stdin.close()
        if proc.wait():
            raise SystemExit("FFmpeg could not write the requested output")


if __name__ == "__main__":
    main()
