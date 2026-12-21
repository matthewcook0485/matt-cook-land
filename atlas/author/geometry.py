"""GEO1 compiler. Numpy-only, independent of Blender and of city GIS.

The same polygon survives the entire LOD chain exactly once. Seams use a
common millimetre lattice. Centroid binning changes draw order, not position.
"""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import gzip
import json
import math
import struct

import numpy as np

TILE = 240
PALETTE = "flat asphalt concrete grass water brick roof siding glass wood metal light leaves".split()
FACE = np.dtype([("xyz", "<i4", (3, 3)), ("paint", "u1", (4,))])
HEADER = struct.Struct("<4sIII")
BATCH = struct.Struct("<II6f")
# Widths divide a complete tile, including those west and south of the origin.
LAYERS = (("far", 240), ("mid", 40), ("near", 15))
QUAD = np.array([[0, 1, 2], [0, 2, 3]])
CORNERS = np.array([1, 4, 16], dtype=np.int32)


def tile_id(i, j):
    return f"{i}_{j}"


def key_at(east, north):
    return tile_id(math.floor(east / TILE + .5), math.floor(north / TILE + .5))


def babylon(points):
    result = points[:, [0, 2, 1]].copy()
    result[:, 2] *= -1
    return result


def encode_panes(tag, xyz):
    # Canonical corner order for glazing independent of which wall faces north.
    # Irregular glazing retains plain glass instead of distorted window seals.
    selected = np.flatnonzero(tag == 8)
    if not len(selected):
        return
    points = xyz[selected]
    lower = points.min(axis=1)
    span = points.max(axis=1) - lower
    major = np.where(span[:, 0] >= span[:, 2], 0, 2)
    row = np.arange(len(points))
    w = span[row, major]
    h = span[:, 1]
    valid = (w > 280) & (w < 9000) & (h > 380) & (h < 6700)
    x = points[row, :, major] - lower[row, major, None]
    y = points[:, :, 1] - lower[:, 1, None]
    valid &= (np.minimum(x, w[:, None] - x) * 100 <= w[:, None]).all(1)
    valid &= (np.minimum(y, h[:, None] - y) * 100 <= h[:, None]).all(1)
    corner = (2*x > w[:, None]) + 2*(2*y > h[:, None])
    tag[selected[valid]] = 64 + corner[valid] @ CORNERS


def geometry(xyz, paint, polygons, *, terrain=False, panes=True, flat=False):
    """Return quantized triangles and an additive tier per retained triangle.

    Bucket by total area of the source polygon. This prevents a diagonal split
    through an extra-long sloping facade from dropping one half in the distance.
    """
    faces = np.empty(len(xyz), dtype=FACE)
    faces["xyz"] = np.rint(xyz.astype(np.float64) * 1000)
    faces["paint"] = paint
    mm = faces["xyz"]
    edge_a = (mm[:, 1] - mm[:, 0]).astype(np.float64)
    edge_b = (mm[:, 2] - mm[:, 0]).astype(np.float64)
    area = np.linalg.norm(np.cross(edge_a, edge_b), axis=1) / 2e6
    keep = area > 0
    if panes:
        encode_panes(faces["paint"][:, 3], mm)
    tier = np.zeros(len(area), np.uint8)
    if not flat and not terrain:
        total = np.bincount(polygons, weights=area)[polygons]
        kind = paint[:, 3]
        # Structural forms, large pavement slabs and major roof planes remain.
        # Trim, letterforms, railings and other small features arrive last.
        broad = (total >= 8.0) | ((kind == 6) & (total >= 2.5))
        middle = (total >= .155) | ((kind == 8) & (total >= .042))
        tier[~broad] = 1
        tier[~middle] = 2
    return faces[keep], tier[keep]


def cluster_trees(trees):
    """Far-only crossed canopy billboards from placed tree crowns, no aerial pixels."""
    if not len(trees):
        return np.empty(0, dtype=FACE)
    # Partition densely planted groves into 16 m squares. Use the measured
    # placement envelopes of the actual models, including lone suburban trees.
    grid = np.floor(trees[:, [0, 2]] / 16).astype(np.int32)
    ids, inverse = np.unique(grid[:, 0]*65536 + grid[:, 1], return_inverse=True)
    size = len(ids)
    radius = 4.6 * np.maximum(trees[:, 3], trees[:, 5])
    top = 12 * trees[:, 4]
    spread = np.column_stack((radius, top * .38, radius))
    center = trees[:, :3].copy()
    center[:, 1] += .63 * top
    lo = np.full((size, 3), np.inf)
    hi = -lo.copy()
    np.minimum.at(lo, inverse, center - spread)
    np.maximum.at(hi, inverse, center + spread)
    position = (lo + hi) / 2
    half = (hi - lo) / 2
    yaw = (ids * .783) % math.pi
    rgb = np.array([[86, 114, 64], [102, 126, 61], [80, 107, 67], [81, 111, 69]])
    sheets = []
    for angle in (yaw, yaw + .5*math.pi):
        axis = np.column_stack((half[:, 0]*np.cos(angle), np.zeros(size), half[:, 2]*np.sin(angle)))
        vertical = np.column_stack((np.zeros(size), half[:, 1], np.zeros(size)))
        quads = np.stack([position + a*axis + b*vertical for a,b in
                          ((-1,-1), (1,-1), (1,1), (-1,1))], axis=1)
        out = np.empty((size, 2), dtype=FACE)
        out["xyz"] = np.rint(quads[:, QUAD] * 1000)
        out["paint"][:, :, :3] = rgb[(ids % 4), None]
        out["paint"][:, :, 3] = 128 + QUAD @ CORNERS
        sheets.append(out.ravel())
    return np.concatenate(sheets)


def batches(faces, width):
    """Group by cutout state and spatial cell, sorted big-to-small per batch."""
    if not len(faces):
        return b"", b""
    xyz = faces["xyz"]
    tags = faces["paint"][:, 3]
    ids = (tags >= 128).astype(np.int64) << 48
    if width < TILE:
        cell = (xyz.sum(axis=1) + TILE*1500) // (3000*width)
        ids += cell[:, 0] * 65536 + cell[:, 2]
    a = (xyz[:, 1] - xyz[:, 0]).astype(np.float64)
    b = (xyz[:, 2] - xyz[:, 0]).astype(np.float64)
    normal = np.cross(a, b)
    order = np.lexsort((-np.einsum("ij,ij->i", normal, normal), ids))
    cuts = np.r_[0, np.flatnonzero(np.diff(ids[order])) + 1, len(order)]
    sorted_faces = faces[order]
    records = []
    for i, j in zip(cuts, cuts[1:]):
        part = sorted_faces["xyz"][i:j].reshape(-1, 3)
        lower = part.min(axis=0) / 1000.
        upper = part.max(axis=0) / 1000.
        flags = int(tags[order[i]] >= 128)
        records.append(BATCH.pack(j-i, flags, *lower, *upper))
    return b"".join(records), sorted_faces.tobytes()


def store(dest, body, suffix=".geo"):
    digest = sha256(body).hexdigest()
    name = digest[:24] + suffix
    f = dest / name
    if not f.exists() or sha256(f.read_bytes()).hexdigest() != digest:
        f.write_bytes(body)
    return {"file": name, "bytes": len(body), "sha256": digest}


def emit(dest, faces, placements, width):
    batch, data = batches(faces, width)
    table = {k: len(v) for k, v in sorted(placements.items())}
    total = sum(table.values())
    header = HEADER.pack(b"GEO1", len(faces), len(batch)//BATCH.size, total)
    offsets = b"".join(placements[key].astype("<f4", copy=False).tobytes() for key in table)
    payload = gzip.compress(header + batch + data + offsets, compresslevel=6, mtime=0)
    return {**store(dest, payload), "triangles": len(faces), "instances": table}


def partition(keys):
    order = np.argsort(keys, kind="stable")
    breaks = np.r_[0, np.flatnonzero(np.diff(keys[order])) + 1, len(keys)]
    for i, j in zip(breaks, breaks[1:]):
        if j != i:
            yield int(keys[order[i]]), order[i:j]


def join(arrays):
    return np.concatenate(arrays) if arrays else np.empty(0, dtype=FACE)


class Compiler:
    def __init__(self, dest, *, pilot=False):
        self.dest = Path(dest)
        self.dest.mkdir(parents=True, exist_ok=True)
        self.pilot = pilot
        self.meshes = defaultdict(list)
        self.placements = defaultdict(lambda: defaultdict(list))
        self.cells = set()
        self.models = defaultdict(list)
        self.special = defaultdict(list)
        self.outlines = {}
        self.details = []
        self.sources = {}
        self.degenerate = 0

    def keep(self, i, j):
        return not self.pilot or (-3 <= i <= 1 and -2 <= j <= 2)

    def outline(self, ident, key):
        if ident in self.outlines:
            raise ValueError(f"Duplicate primary outline {ident}")
        self.outlines[ident] = key

    def place(self, model, points):
        if not np.isfinite(points).all() or np.any(points[:, 3:6] < 0):
            raise ValueError(f"Invalid placement for {model}")
        ij = np.floor(points[:, [0, 2]] * [1/TILE, -1/TILE] + .5).astype(np.int64)
        for code, ids in partition(ij[:, 0] * 65536 + ij[:, 1]):
            i, j = divmod(code + 32768, 65536)
            j -= 32768
            if self.keep(i, j):
                self.cells.add((i, j))
                self.placements[i, j][model].append(points[ids])

    def append(self, faces, tier):
        mm = faces["xyz"]
        i = (mm[:, :, 0].sum(1) + TILE*1500) // (TILE*3000)
        j = (-mm[:, :, 2].sum(1) + TILE*1500) // (TILE*3000)
        for code, ids in partition((i*65536 + j)*4 + tier):
            grid, layer = divmod(code, 4)
            x, y = divmod(grid + 32768, 65536)
            y -= 32768
            if self.keep(x, y):
                self.cells.add((x, y))
                self.meshes[x, y, layer].append(faces[ids])

    def tile(self, i, j):
        bounds = [i*TILE - TILE//2, j*TILE - TILE//2, i*TILE + TILE//2, j*TILE + TILE//2]
        record = {"bounds": bounds}
        props = {name: np.concatenate(items) for name, items in self.placements[i, j].items()}
        trees = {name: p for name, p in props.items() if name.startswith("Tree ")}
        if trees:
            cards = cluster_trees(np.concatenate(list(trees.values())))
            record["canopy"] = emit(self.dest, cards, {}, TILE)
        for n, (name, width) in enumerate(LAYERS):
            pieces = join(self.meshes.pop((i, j, n), []))
            placed = {}
            if name == "mid":
                placed = {k:p for k,p in props.items() if not k.startswith("Street ")}
            if name == "near":
                placed = {k:p for k,p in props.items() if k.startswith("Street ")}
            if len(pieces) or placed:
                record[name] = emit(self.dest, pieces, placed, width)
        return record

    def write(self):
        missing = {k for group in self.placements.values() for k in group} - self.models.keys()
        if missing:
            raise ValueError(f"Unresolved prototype(s) {sorted(missing)}")
        blocks = {tile_id(i,j): self.tile(i,j) for i,j in sorted(self.cells)}
        def shared(collection):
            return {name:emit(self.dest, join(pieces), {}, TILE)
                    for name, pieces in sorted(collection.items())}
        manifest = {
            "version": 1, "tile": TILE, "materials": PALETTE, "pilot": self.pilot,
            "tiles": blocks, "models": shared(self.models), "special": shared(self.special),
            "details": self.details, "outlines": {k:v for k,v in self.outlines.items() if v in blocks},
            "sourceHashes": self.sources, "discardedDegenerate": self.degenerate,
        }
        if not self.pilot and len(manifest["outlines"]) != len(self.outlines):
            raise ValueError("Primary mesh not assigned to a populated tile")
        staged = self.dest / "geometry.json.tmp"
        staged.write_text(json.dumps(manifest, separators=(",", ":")) + "\n")
        staged.replace(self.dest / "geometry.json")
        print("Compiled", len(blocks), "tiles and", len(manifest["outlines"]), "outlines", flush=True)
        for key in ("far","mid","near","canopy"):
            items = [v[key] for v in blocks.values() if key in v]
            print(key, len(items), "streams,", sum(r["bytes"] for r in items), "bytes,",
                  sum(r["triangles"] for r in items), "triangles,",
                  sum(sum(r["instances"].values()) for r in items), "placements", flush=True)
