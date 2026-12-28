"""Contact sheets for in-engine stills.

  python tools/qa/sheet.py OUT.jpg DIR [DIR2] [--cols 4] [--width 480] [--only a,b] [--names file]

With two directories each cell shows the same view from both (before | after).
Requires Pillow. Labels come from the file names.
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument("out")
parser.add_argument("dirs", nargs="+")
parser.add_argument("--cols", type=int, default=4)
parser.add_argument("--width", type=int, default=480)
parser.add_argument("--only", default="")
parser.add_argument("--titles", default="before,after")
args = parser.parse_args()
dirs = [Path(d) for d in args.dirs]
order = []
report = dirs[0] / "report.json"
if report.exists():
    order = [v["name"] for v in json.loads(report.read_text())["views"]]
names = order or sorted(p.stem for p in dirs[0].glob("*.jpg"))
if args.only:
    keep = args.only.split(",")
    names = [n for n in names if n in keep]
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
except OSError:
    font = ImageFont.load_default()
titles = args.titles.split(",")
tiles = []
for name in names:
    parts = []
    for i, d in enumerate(dirs):
        f = d / (name + ".jpg")
        if not f.exists():
            continue
        im = Image.open(f).convert("RGB")
        im = im.resize((args.width, round(im.height * args.width / im.width)), Image.LANCZOS)
        pen = ImageDraw.Draw(im)
        text = name if len(dirs) == 1 else f"{name} · {titles[i] if i < len(titles) else i}"
        box = pen.textbbox((0, 0), text, font=font)
        pen.rectangle((0, 0, box[2] + 12, box[3] + 8), fill=(12, 26, 30))
        pen.text((6, 3), text, fill=(255, 242, 206), font=font)
        parts.append(im)
    if not parts:
        continue
    tile = Image.new("RGB", (sum(p.width for p in parts) + 4 * (len(parts) - 1), parts[0].height), "white")
    x = 0
    for p in parts:
        tile.paste(p, (x, 0))
        x += p.width + 4
    tiles.append(tile)
cols = min(args.cols, len(tiles))
rows = -(-len(tiles) // cols)
w, h = tiles[0].size
sheet = Image.new("RGB", (cols * w + (cols - 1) * 6, rows * h + (rows - 1) * 6), (30, 30, 30))
for i, t in enumerate(tiles):
    sheet.paste(t, ((i % cols) * (w + 6), (i // cols) * (h + 6)))
sheet.save(args.out, quality=88)
print(args.out, sheet.size, len(tiles), "views")
