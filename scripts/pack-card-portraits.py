"""Rebuild the offline print sheet from Showdown's existing card paintings."""
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CARDS = ROOT / "assets/cards"
CELL = (240, 256)
GRID = 6

# The same public card ids and shared bounty paintings used in the Character Book.
catalog = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e", """
    import {TYPES} from './src/game/showdown/cards.js';
    import {BOUNTIES} from './src/game/showdown/progress.js';
    import {BOUNTY_PAINTINGS} from './src/ui/showdown-3d/bounty-art.js';
    const shared = new Map(BOUNTIES.filter(b => BOUNTY_PAINTINGS.has(b.id))
      .flatMap(b => [[b.boss, b.id], [b.reward, b.id]]));
    console.log(JSON.stringify(Object.keys(TYPES).map(id => [id, shared.get(id) ?? null])));
    """,
], cwd=ROOT, text=True))

if len(catalog) > GRID * GRID:
    raise ValueError("The printed roster exceeds the six-by-six portrait sheet")

sheet = Image.new("RGB", (CELL[0] * GRID, CELL[1] * GRID), "#2d2135")
for index, (card, bounty) in enumerate(catalog):
    if bounty:
        with Image.open(CARDS / f"painted-{bounty}.webp") as art:
            cutout = ImageOps.contain(art.convert("RGBA"), CELL)
        tile = Image.new("RGB", CELL, "#2d2135")
        tile.paste(cutout, ((CELL[0] - cutout.width) // 2, (CELL[1] - cutout.height) // 2), cutout)
    elif card == "wizard-golden-ward":
        # The Ward has a dome miniature in the original sheet, column 6, row 5.
        with Image.open(CARDS / "showdown-diorama.webp") as original:
            dome = original.crop((660, 400, 792, 500))
        tile = Image.new("RGB", CELL, dome.getpixel((0, 0)))
        dome = ImageOps.contain(dome, CELL, Image.Resampling.NEAREST)
        tile.paste(dome, ((CELL[0] - dome.width) // 2, (CELL[1] - dome.height) // 2))
    else:
        with Image.open(CARDS / "illustrated" / f"{card}.webp") as painting:
            # Mounted Billy's raised barrel reaches the top of the source.
            vertical_anchor = 0 if card == "cowboy-mounted-billy" else 0.28
            tile = ImageOps.fit(painting.convert("RGB"), CELL, Image.Resampling.LANCZOS,
                                centering=(0.5, vertical_anchor))
    sheet.paste(tile, (index % GRID * CELL[0], index // GRID * CELL[1]))

sheet.save(CARDS / "showdown-portraits.webp", quality=81, method=6)
