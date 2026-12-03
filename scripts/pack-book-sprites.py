"""Pack the game's illustrated actors into the Character Book's transparent sprite sheet."""
import json
from pathlib import Path

from PIL import Image, ImageOps

ASSETS = Path(__file__).resolve().parents[1] / "assets"
CARDS = ASSETS / "cards"
SCENES = ASSETS / "scenes"
CELL = 144
# Idle poses from the original sheets. The Skeleton's neighbor reaches across the midpoint.
POSES = {
    "cowboy-sheriff": ("showdown-poses.webp", (0, 0, 510, 620)),
    "cowboy-billy": ("billy-poses.webp", (0, 0, 584, 466)),
    "wizard-skeleton": ("showdown-poses.webp", (0, 620, 500, 1247)),
}


def actor(card):
    if card in POSES:
        name, bounds = POSES[card]
        with Image.open(SCENES / name) as source:
            sprite = source.convert("RGBA").crop(bounds)
    else:
        with Image.open(SCENES / "actors" / f"{card}.webp") as source:
            sprite = source.convert("RGBA")
    bounds = sprite.getchannel("A").point(lambda a: 255 if a > 16 else 0).getbbox()
    if not bounds:
        raise ValueError(f"Empty actor for {card}")
    return ImageOps.contain(sprite.crop(bounds), (CELL - 6, CELL - 6), Image.Resampling.LANCZOS)


rows = json.loads((CARDS / "book-sprites.json").read_text())
sheet = Image.new("RGBA", (max(map(len, rows)) * CELL, len(rows) * CELL))
for y, row in enumerate(rows):
    for x, card in enumerate(row):
        sprite = actor(card)
        sheet.paste(sprite, (x * CELL + (CELL - sprite.width) // 2, y * CELL + (CELL - sprite.height) // 2))

sheet.save(CARDS / "book-sprites.webp", quality=93, method=6)
