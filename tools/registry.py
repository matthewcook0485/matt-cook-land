"""Attach the v20 Canton building register to the v29 stable building IDs.

The earlier Blender-district edition of this project (branch
work/canton-receiving, cities/canton/buildings.json) carries evidence that the
streamed v29 database dropped: 2022 USGS 3DEP roof fits (eave height, rise,
ridge direction, hip ends), 2025 USDA NAIP roof tones, reviewed front edges,
photo-informed facade parameters and identifying names. This tool joins those
outlines to the v29 footprints by overlap and writes the result as a ninth
element on every building row of public/canton/<cell>.json:

  row = [id, x, z, peakHeight, kind, ring, label, source, attrs | 0]

Run from the repository root with Python 3.12 and Shapely 2:

  node tools/bundles.mjs
  python tools/registry.py                 # reads the old branch through git
  python tools/registry.py --old /tmp/old  # or an extracted copy
  node tools/bundles.mjs pack

Only derived architectural parameters are written. Listing links, photographs
and resident information never enter the public tree. Directions are bearings
in degrees clockwise from north. Coordinates stay in Canton-AEQD-1 (X east,
Z south). See docs/DATA.md for the attribute schema.
"""
import argparse
import json
import math
import re
import subprocess
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

import numpy as np
import shapely as sh
from shapely.geometry import Polygon

ROOT = Path(__file__).resolve().parent.parent
CELLS = ROOT / "public/canton"
REF = "4ae10d5adfcda23602b419f33102c1150da6174d"
MIN_IOU = 0.5

parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument("--old", type=Path, help="extracted copy of the old branch")
parser.add_argument("--ref", default=REF, help="git ref holding cities/canton/buildings.json")
parser.add_argument("--check", action="store_true", help="report without writing")
args = parser.parse_args()


def old_file(path):
    if args.old:
        return (args.old / path).read_text()
    return subprocess.run(["git", "show", f"{args.ref}:{path}"], cwd=ROOT, check=True,
                          capture_output=True, text=True).stdout


def bearing(x, z):
    """Degrees clockwise from north for a direction in X east, Z south."""
    return math.degrees(math.atan2(x, -z)) % 360


def unit(b):
    r = math.radians(b)
    return np.array([math.sin(r), -math.cos(r)])


def hexint(s):
    return int(s.lstrip("#"), 16)


def publisher(url):
    host = urlparse(url).netloc.lower()
    if host.endswith("amazonaws.com"):
        host = "myelisting.com"
    return re.sub(r"^(www|images\d*|locations|local|connect|members)\.", "", host)


ADDRESS = re.compile(r"^\d+[A-Za-z]?(\s+1/2)?\s+[NSEW]?\s?[\w .']+$")
LISTING = ("realtor.com", "redfin.com", "trulia.com", "realty.com", "compass.com", "zillow.com")

old = json.loads(old_file("cities/canton/buildings.json"))
coverage = json.loads((CELLS / "coverage.json").read_text())
cells = {key: json.loads((CELLS / f"{key}.json").read_text()) for key in coverage["cells"]}

rings = []
for r in old:
    p = np.array(r["p"], float)
    p[:, 1] *= -1  # north to south
    rings.append(p)
shapes = [Polygon(p).buffer(0) for p in rings]
tree = sh.STRtree(shapes)

addresses = json.loads((CELLS / "addresses.json").read_text())
street = {}
for label, _, _, _, hits in addresses:
    for h in hits:
        street.setdefault(h, set()).add(re.sub(r"\s+#.*$", "", label).upper())


def norm_address(name):
    s = name.upper().replace(".", "")
    s = re.sub(r"\b(STREET)\b", "ST", s)
    s = re.sub(r"\b(AVENUE)\b", "AVE", s)
    return re.sub(r"\s+", " ", s).strip()


stats = Counter()
registry = {}
for key, cell in cells.items():
    for row in cell["b"]:
        del row[8:]
        ring = np.array(row[5], float).reshape(-1, 2)
        shape = Polygon(ring).buffer(0)
        best, score = -1, 0.0
        for j in tree.query(shape, predicate="intersects"):
            inter = shape.intersection(shapes[j]).area
            iou = inter / (shape.area + shapes[j].area - inter) if inter else 0
            if iou > score:
                best, score = int(j), iou
        if best < 0 or score < MIN_IOU:
            row.append(0)
            stats["unmatched"] += 1
            continue
        o = old[best]
        p = rings[best]
        n = len(p)
        a = {"o": o["id"]}
        if score < 0.9:
            a["q"] = round(score * 100)
        stats["matched"] += 1
        stats["matched ≥ 0.9"] += score >= 0.9

        def edge(i):
            u, v = p[i % n], p[(i + 1) % n]
            d = v - u
            # Outward normal of a counter-clockwise ring (north up) in X east, Z south.
            return u, v, d, np.array([-d[1], d[0]])

        _, _, d, out = edge(o["front"])
        a["f"] = round(bearing(*out)) % 360
        if "tone" in o:
            r, g, b = o["tone"]
            a["t"] = r << 16 | g << 8 | b
            stats["roof tones"] += 1
        if "fit" in o:
            eaves, lift, parallel, mode, pct = o["fit"]
            fit = [mode, round(eaves * 0.05, 2), round(lift * 0.025, 2)]
            if mode >= 3:
                u, v, d, _ = edge(parallel - 1)
                beta = bearing(*d) % 180
                along, across = unit(beta), unit(beta + 90)
                # Old ridge position, measured across its own outline.
                normal = np.array([d[1], -d[0]]) / (np.hypot(*d) or 1)
                values = p @ normal
                at = min(0.74, max(0.26, pct * 0.005))
                point = normal * (values.min() + (values.max() - values.min()) * at)
                # Re-express along the canonical normal of the current ring.
                span = ring @ across
                frac = (point @ across - span.min()) / max(0.1, span.max() - span.min())
                fit += [round(beta, 1) % 180, round(float(min(0.8, max(0.2, frac))), 3)]
                prof = o.get("profile", [])
                forward = float(d @ along) > 0
                if len(prof) == 2:
                    ends = [round(x * 0.01, 3) for x in prof]
                    a["hp"] = ends if forward else ends[::-1]
                elif len(prof) == 3:
                    _, _, _, wall = edge(parallel - 1)
                    a["x"] = [round(bearing(*wall)) % 360, round(prof[0] * 0.01, 3),
                              round(prof[1] * 0.02, 3), round(prof[2] * 0.01, 3)]
            a["r"] = fit
            stats[f"roof fit mode {mode}"] += 1
        if "deck" in o:
            angle, equipment, runs = o["deck"]
            units = [[round(x, 2), round(-y, 2), w, dd, h, int(bool(count))]
                     for x, y, w, dd, h, _light, count, *_ in equipment]
            walls = []
            for e, s0, s1, rise, *_ in runs:
                u, v, d, _ = edge(e)
                length = np.hypot(*d) or 1
                q0, q1 = u + d * s0 / length, u + d * s1 / length
                walls.append([*np.round(q0, 2).tolist(), *np.round(q1, 2).tolist(), rise])
            a["k"] = [round(-math.degrees(angle * 0.001), 1), units, walls]
            stats["rooftop equipment"] += 1
        if "parts" in o:
            a["P"] = [np.round(np.array(part, float) * [1, -1], 2).ravel().tolist() for part in o["parts"]]
            if "clearance" in o:
                a["cl"] = o["clearance"]
            stats["collision parts"] += 1
        status = o["status"]
        name = o.get("name", "")
        source = o.get("source", "")
        listing = any(host in source for host in LISTING)
        if status != "inferred":
            a["e"] = status[0]
            stats[f"evidence {status}"] += 1
        f = o.get("facade")
        if f:
            fa = {}
            for k, v in f.items():
                if k == "confidence":
                    a["c"] = v[0]
                elif k == "garageEdge":
                    fa["g"] = round(bearing(*edge(v)[3])) % 360
                elif k in ("wall", "trim", "roof", "door", "detail", "shutters", "lowerWall"):
                    fa[k] = hexint(v) if isinstance(v, str) else v
                elif k in {"levels","material","peak","porch","front","frontAt","frontWidths","upper","upperAt","upperWidths","columns","floor","lowerHeight","porchWidth","porchDepth","gableRange","crossRange","rails","chimney","glazed","pediment","dormers","rise","eaves","carport"}:
                    # Never pass through nested source ledgers or unreviewed fields.
                    if isinstance(v, dict) or (isinstance(v,list) and any(isinstance(t,(list,dict)) for t in v)):
                        raise ValueError(k)
                    fa[k] = v
            a["F"] = fa
            stats["facade descriptors"] += 1
        entry = {}
        # "TBK Bank · 801 N Main St", "Memorial Stadium · stands" or a bare house number.
        place, _, rest = (part.strip() for part in name.partition("·"))
        if ADDRESS.match(place):
            place, rest = "", place
        if place and not f:
            a["n"] = place if ADDRESS.match(rest) or not rest else name
            entry["name"] = a["n"]
            stats["named places"] += 1
        if status != "inferred":
            entry.update(old=o["id"], evidence=status, iou=round(score, 2))
            if f:
                entry["confidence"] = f["confidence"]

            if ADDRESS.match(rest):
                want = norm_address(rest)
                have = street.get(row[0])
                if have:
                    agree = want in {norm_address(h) for h in have}
                    entry["nad"] = int(agree)
                    stats["address agrees with NAD" if agree else "address differs from NAD"] += 1
                else:
                    stats["no NAD address on footprint"] += 1
            # Publisher only. Deep links, listing pages and photo URLs stay out
            # of the public tree; the v20 register keeps the full reference.
            if source and not listing:
                entry["source"] = publisher(source)
        if entry:
            registry[row[0]] = entry
        row.append(a)

print(json.dumps(dict(sorted(stats.items())), indent=1, ensure_ascii=False))
if args.check:
    raise SystemExit
for key, cell in cells.items():
    (CELLS / f"{key}.json").write_text(json.dumps(cell, separators=(",", ":"), ensure_ascii=False))
coverage["stats"]["register"] = {k: int(v) for k, v in sorted(stats.items())}
(CELLS / "coverage.json").write_text(json.dumps(coverage, separators=(",", ":"), ensure_ascii=False))
(CELLS / "registry.json").write_text(json.dumps({
    "version": 1,
    "note": "Evidence for individually identified buildings, joined from the v20 register by footprint overlap. "
            "evidence: photo = exterior reference informed the model, location = identification only, "
            "drawing = measured drawings. nad: 1 when the register address equals a public NAD address on the footprint.",
    "buildings": registry,
}, separators=(",", ":"), ensure_ascii=False))
print("Registry entries:", len(registry))
