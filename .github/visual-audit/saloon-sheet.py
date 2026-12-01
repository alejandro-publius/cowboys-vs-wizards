"""Present four real browser captures side by side."""
import base64
import hashlib
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

folder = Path("review")
labels = ["Night Shift Saloon", "Billy’s duel", "Card Forge", "Journal"]
for group in ("desktop", "portrait", "landscape"):
    files = sorted(folder.glob(f"{group}-*.png"))
    if len(files) != 4:
        continue
    cols = 4 if group == "portrait" else 2
    card_w = 260 if cols == 4 else 660
    samples = []
    for path in files:
        with Image.open(path) as img:
            samples.append(ImageOps.contain(img.convert("RGB"), (card_w - 16, 450)))
    row_h = max(img.height for img in samples) + 48
    sheet = Image.new("RGB", (card_w * cols, row_h * (4 // cols)), "#170e19")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=19)
    for i, (label, img) in enumerate(zip(labels, samples)):
        x, y = i % cols * card_w, i // cols * row_h
        draw.text((x+8,y+8), label, font=font, fill="#f9edcf")
        sheet.paste(img,(x+(card_w-img.width)//2,y+35))
    output = BytesIO()
    sheet.save(output, format="JPEG", quality=84, optimize=True)
    data = output.getvalue()
    (folder/f"Showdown_Saloon_Restyle_{group.title()}.jpg").write_bytes(data)
    if group != "landscape":
        encoded = base64.b64encode(data).decode()
        for offset in range(0, len(encoded), 3600):
            print(f"SALOON_IMAGE {group} {offset//3600} {encoded[offset:offset+3600]}",flush=True)
        print(f"SALOON_SHA {group} {hashlib.sha256(data).hexdigest()}",flush=True)
