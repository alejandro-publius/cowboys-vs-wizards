"""Rebuild the offline print sheet from Showdown's card paintings."""
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CARDS = ROOT / "assets/cards/illustrated"
CELL = (240, 320)
GRID = 6

catalog = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e", """
    import {TYPES} from './src/game/showdown/cards.js';
    import {ATTACK_MOVES} from './src/ui/showdown-3d/attack-gallery-data.js';
    console.log(JSON.stringify({cards: Object.keys(TYPES), ward: ATTACK_MOVES.findIndex(move => move.id === 'ward')}));
    """,
], cwd=ROOT, text=True))

if len(catalog["cards"]) > GRID * GRID:
    raise ValueError("The printed roster exceeds the six-by-six portrait sheet")


def painting(name, vertical_anchor=0.28):
    with Image.open(CARDS / f"{name}.webp") as source:
        return ImageOps.fit(source.convert("RGB"), CELL, Image.Resampling.LANCZOS,
                            centering=(0.5, vertical_anchor))


def golden_ward():
    # Stage the Attacks journal's finished gold shield over the painted Wizard graveyard.
    tile = painting("wizard-boneyard", 0.6)
    with Image.open(ROOT / "assets/menu/attack-gallery/atlas.webp") as atlas:
        width, height = atlas.width // GRID, atlas.height // GRID
        row, col = divmod(catalog["ward"], GRID)
        if row < 0:
            raise ValueError("Golden Ward is missing from the Attacks journal")
        shield = atlas.crop((col * width, row * height, (col + 1) * width, (row + 1) * height))
    shield = shield.crop(shield.getbbox())
    shield = ImageOps.contain(shield, (201, 163), Image.Resampling.NEAREST)
    tile.paste(shield, ((CELL[0] - shield.width) // 2, (CELL[1] - shield.height) // 2 + 12), shield)
    return tile


sheet = Image.new("RGB", (CELL[0] * GRID, CELL[1] * GRID), "#2d2135")
for index, card in enumerate(catalog["cards"]):
    # Mounted Billy's raised barrel reaches the top of the source.
    tile = golden_ward() if card == "wizard-golden-ward" else painting(card, 0 if card == "cowboy-mounted-billy" else 0.28)
    sheet.paste(tile, (index % GRID * CELL[0], index // GRID * CELL[1]))

sheet.save(CARDS.parent / "showdown-portraits.webp", quality=81, method=6)
