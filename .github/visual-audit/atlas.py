"""Package the original captures, an offline index, and a PDF for side-by-side review."""
from collections import Counter
import base64
import hashlib
from html import escape
import json
from pathlib import Path
import shutil
import sys
from io import BytesIO

from PIL import Image, ImageDraw, ImageFont, ImageOps
from pypdf import PdfReader
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen.canvas import Canvas

root, out = map(Path, sys.argv[1:3])
gallery = out / "gallery"
gallery.mkdir(parents=True, exist_ok=True)
sections = {
    "game": "Title, Camp and battle",
    "battle": "Duel clicks, targeting and outcomes",
    "trail": "Trail battlefields, rewards and unlocks",
    "saloon": "Night Shift Saloon",
    "saloon-table": "Saloon duel outcomes",
    "galleries": "Attacks and practice",
    "attacks": "Attack filters, inspectors and replays",
    "support": "Poker, replays and reference",
    "mobile": "Phone portrait and landscape",
    "pr-276-arcs": "Draft #276 · Update Arcs",
    "pr-274-frostcrown": "Draft #274 · Frostcrown Divide",
    "pr-277-first-play": "Draft #277 · First Play",
    "pr-278-wanted": "Draft #278 · Wanted",
    "pr-279-outrider": "Draft #279 · Outrider",
}
selected, reports = {}, {}
for metadata in sorted(root.rglob("coverage.json")):
    report = json.loads(metadata.read_text())
    key = report["surface"]
    score = (len(report["screenshots"]), -len(report["gaps"]))
    if key not in selected or score >= selected[key][0]:
        selected[key] = score, metadata, report
for _, metadata, report in selected.values():
    report["artifact"] = metadata.parent.name
    reports[report["surface"]] = report
    folder = gallery / report["surface"]
    folder.mkdir(exist_ok=True)
    for shot in report["screenshots"]:
        source = metadata.parent / shot["file"]
        target = folder / Path(shot["file"]).name
        with Image.open(source) as image:
            image.verify()
        shutil.copyfile(source, target)
        shot["url"] = f"{report['surface']}/{target.name}"
        shot["sha256"] = hashlib.sha256(target.read_bytes()).hexdigest()

counts = {key: len(reports.get(key, {}).get("screenshots", [])) for key in sections}
total = sum(counts.values())
if not total:
    raise RuntimeError("No browser captures were available.")
coverage = {key: reports.get(key, {
    "surface": key, "screenshots": [], "gaps": [{"label": sections[key], "message": "The capture job did not return an artifact."}],
    "browserErrors": [],
}) for key in sections}
gap_count = sum(len(report["gaps"]) for report in coverage.values())
(gallery / "coverage.json").write_text(json.dumps(coverage, indent=2))

cards, nav, gaps = [], [], []
for key, label in sections.items():
    report = coverage[key]
    nav.append(f'<option value="{key}">{escape(label)} ({counts[key]})</option>')
    for shot in report["screenshots"]:
        url, caption, via, viewport = (escape(shot[field]) for field in ("url", "label", "via", "viewport"))
        cards.append(f'<figure data-section="{key}"><a href="{url}"><img loading="lazy" src="{url}" alt="{caption}"></a>'
                     f'<figcaption><strong>{caption}</strong><span>{via}</span><small>{escape(label)} · {viewport}</small></figcaption></figure>')
    if report["gaps"]:
        gaps.append(f"<h3>{escape(label)}</h3><ul>" + "".join(
            f"<li>{escape(gap['label'])} — {escape(gap['message'])}</li>" for gap in report["gaps"]) + "</ul>")
    if report["browserErrors"]:
        errors = Counter(report["browserErrors"])
        gaps.append(f"<h3>{escape(label)} · browser messages</h3><ul>" + "".join(
            f"<li>{escape(error)} ({count})</li>" for error, count in errors.items()) + "</ul>")

intro = ("Captured from staged game builds in Chrome with fresh test saves. "
         "Each caption gives the control or route that produced the screen. "
         "Repeated clicks that return to the same screen and every possible hand or duel outcome are represented by their corresponding screen type. "
         "The /3d/ compatibility route was checked against the illustrated root.")
main_sha = coverage["game"].get("revision", "")
version = "Main " + main_sha[:7] + " · draft PRs labeled separately"
coverage_table = "".join(f"<tr><th>{escape(label)}</th><td>{counts[key]}</td><td><code>{escape(coverage[key].get('revision','')[:7])}</code></td></tr>"
                         for key,label in sections.items())
html = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Showdown Screenshot Atlas</title>
<style>
:root{color-scheme:dark;background:#171219;color:#f3e9d9;font:16px system-ui,sans-serif;--ink:#d6b988;--line:#715639}
*{box-sizing:border-box}body{margin:0 auto;padding:2rem clamp(1rem,4vw,4rem);max-width:1920px}
h1{font-family:Georgia,serif;font-size:clamp(2.2rem,5vw,4rem);margin:.2rem 0}
p,li{line-height:1.6} header p{max-width:76ch} a{color:#f1c787}
form{display:flex;flex-wrap:wrap;gap:1rem;padding:1rem 0;align-items:end}
label{display:grid;gap:.4rem}input,select{font:inherit;background:#261d29;color:inherit;border:1px solid var(--line);padding:.55rem;max-width:100%}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,365px),1fr));gap:1.3rem}
figure{margin:0;border:1px solid var(--line);background:#211923;padding:.6rem;display:grid;gap:.65rem}
figure[hidden]{display:none}figure a{display:grid;background:#120d13;height:clamp(175px,19vw,330px);place-items:center}
img{display:block;width:100%;height:100%;object-fit:contain}figcaption{display:grid;gap:.3rem}figcaption span,small{color:#d6b988}
details{margin-top:1rem}table{border-collapse:collapse}td,th{padding:.45rem .8rem;border-bottom:1px solid var(--line);text-align:left}
</style><header><h1>Showdown Screenshot Atlas</h1>"""
html += f"<p><strong>{total} screenshots</strong> · {escape(version)}</p><p>{escape(intro)}</p>"
html += f'<details><summary>Coverage and {gap_count} uncaptured checks</summary><table>{coverage_table}</table>{"".join(gaps)}</details></header>'
html += f'<form><label>Surface<select id="surface"><option value="">All surfaces</option>{"".join(nav)}</select></label>'
html += '<label>Search screenshots<input id="search" type="search" placeholder="Saloon, Hellfire, Wanted…"></label><output id="count"></output></form>'
html += f'<main class="grid">{"".join(cards)}</main>'
html += """<script>
const surface=document.querySelector('#surface'),search=document.querySelector('#search'),count=document.querySelector('#count');
const cards=[...document.querySelectorAll('figure')];
function filter(){const query=search.value.toLowerCase().trim();let shown=0;for(const card of cards){
 card.hidden=Boolean(surface.value&&card.dataset.section!==surface.value)||!card.textContent.toLowerCase().includes(query);
 if(!card.hidden)shown++;
}count.textContent=shown+' screenshots';}
surface.addEventListener('change',filter);search.addEventListener('input',filter);filter();
</script></html>"""
(gallery / "index.html").write_text(html)

pdf = Canvas(str(out / "Showdown_Screenshot_Atlas.pdf"), pagesize=(1040, 780), pageCompression=1)
pdf.setTitle("Showdown Screenshot Atlas")
cream, gold, dark, panel = map(HexColor, ["#faead0", "#dfb87a", "#18121a", "#261d28"])

def text(value, x, y, size=12, color=cream, font="Helvetica"):
    pdf.setFillColor(color)
    pdf.setFont(font, size)
    pdf.drawString(x, y, str(value).encode("cp1252", "replace").decode("cp1252"))

def canvas_header(title, subtitle):
    pdf.setFillColor(dark)
    pdf.rect(0, 0, 1040, 780, fill=1, stroke=0)
    text(title, 30, 735, 29, font="Times-Bold")
    text(subtitle, 30, 710, 12, gold)
    pdf.setStrokeColor(gold)
    pdf.line(30, 695, 1010, 695)

canvas_header("Showdown Screenshot Atlas", version)
text(f"{total} captured screens · {gap_count} uncaptured checks recorded in the gallery index", 30, 668, 15)
text("Click a section to jump to its screenshots. The gallery ZIP includes the original PNGs.", 30, 642)
text("Desktop 1440×900 · portrait 390×844 · short landscape 740×375", 30, 621, 11, gold)
for i,(key,label) in enumerate(sections.items()):
    y = 571 - 41*i
    text(label, 42, y, 15, font="Helvetica-Bold")
    text(f"{counts[key]} screenshots", 735, y, 12, gold)
    text(coverage[key].get("revision","")[:7], 938, y, 11, gold)
    pdf.linkRect("", key, (30, y - 7, 1010, y + 19), relative=0, thickness=0)
pdf.showPage()
for key,label in sections.items():
    report = coverage[key]
    shots = report["screenshots"]
    pages = max(1, (len(shots) + 3)//4)
    for start in range(0, pages * 4, 4):
        if start == 0:
            pdf.bookmarkPage(key)
            pdf.addOutlineEntry(label, key)
        canvas_header(label, f"{report.get('revision','')[:7]} · page {start//4+1} of {pages} · {len(shots)} screenshots")
        if not shots:
            text("No capture available. See the gallery coverage list.", 30, 660, 14)
        for i,shot in enumerate(shots[start:start+4]):
            x, y = 30 + (i%2)*500, 377 - (i//2)*320
            pdf.setFillColor(panel)
            pdf.rect(x, y, 480, 303, fill=1, stroke=0)
            with Image.open(gallery / shot["url"]) as img:
                img = ImageOps.contain(img.convert("RGB"), (1000, 520))
                width, height = img.size
                scale = min(464 / width, 247 / height)
                data = BytesIO()
                img.save(data, format="JPEG", quality=84, optimize=True, subsampling=0)
                pdf.drawImage(ImageReader(data), x+(480-width*scale)/2, y+50+(245-height*scale)/2,
                              width*scale, height*scale)
            text(shot["label"][:77], x+10, y+31, 11, font="Helvetica-Bold")
            text(shot["via"][:83], x+10, y+14, 9, gold)
        text("Showdown · browser screenshot", 30, 24, 9, gold)
        text(pdf.getPageNumber(), 980, 24, 9, gold)
        pdf.showPage()
pdf.save()
reopened = PdfReader(out / "Showdown_Screenshot_Atlas.pdf")
expected_pages = 1 + sum(max(1, (count + 3)//4) for count in counts.values())
if len(reopened.pages) != expected_pages or "Showdown Screenshot Atlas" not in reopened.pages[0].extract_text():
    raise RuntimeError("The PDF did not reopen with its expected index and pages.")

# A small set of previews can be attached where the whole PNG collection is too large.
showcases = {
    "Saloon": [("saloon", "entrance"), ("saloon", "Billy’s duel table"), ("saloon", "Card Forge"), ("saloon", "journal index")],
    "Game": [("game", "Title screen"), ("game", "Camp map"), ("game", "Boot Hill · opening hand"), ("game", "Frontier Atlas")],
    "Extras": [("galleries", "Attacks · all moves"), ("support", "Boot Hill Poker · standalone"),
               ("support", "Replay Inspector · Billy sample"), ("pr-276-arcs", "three-arc roster")],
}
font = ImageFont.load_default(size=18)
for sheet, pairs in showcases.items():
    chosen = [(label, shot) for key, label in pairs
              if (shot := next((s for s in coverage[key]["screenshots"] if label in s["label"]), None))]
    if not chosen:
        continue
    image = Image.new("RGB", (1040, 386 * ((len(chosen) + 1)//2)), "#18121a")
    draw = ImageDraw.Draw(image)
    for i,(_,shot) in enumerate(chosen):
        x,y = (i%2)*520, (i//2)*386
        draw.text((x+14,y+10), shot["label"], font=font, fill="#faead0")
        with Image.open(gallery / shot["url"]) as screen:
            screen = ImageOps.contain(screen.convert("RGB"), (496, 338))
            image.paste(screen, (x+(520-screen.width)//2,y+38+(338-screen.height)//2))
    data = BytesIO()
    image.save(data, format="JPEG", quality=83, optimize=True)
    preview = data.getvalue()
    (gallery / f"Showdown_{sheet}_Overview.jpg").write_bytes(preview)
    encoded = base64.b64encode(preview).decode()
    for offset in range(0, len(encoded), 3500):
        print(f"ATLAS_PREVIEW {sheet} {offset//3500} {encoded[offset:offset+3500]}", flush=True)
    print(f"ATLAS_DIGEST {sheet} {hashlib.sha256(preview).hexdigest()}", flush=True)

print("ATLAS_TOTAL " + json.dumps({"screenshots":total,"counts":counts,"gaps":gap_count,
      "uncaptured": {key:[gap["label"] for gap in value["gaps"]] for key,value in coverage.items()},
      "browserErrors":{key:value["browserErrors"] for key,value in coverage.items() if value["browserErrors"]}}))
