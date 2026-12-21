"""Bake static sun depth on the actual exported GEO1 streams and packed landmark."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import ctypes as ct
import gzip
import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from geometry import FACE, HEADER, BATCH, store, key_at


def read(dest, asset):
    data = gzip.decompress((dest / asset["file"]).read_bytes())
    magic, count, groups, total = HEADER.unpack_from(data)
    offset = HEADER.size + BATCH.size * groups
    faces = np.frombuffer(data, dtype=FACE, count=count, offset=offset)
    where = offset + count*FACE.itemsize
    placements = np.frombuffer(data, dtype="<f4", offset=where).reshape(total,7)
    if magic != b"GEO1" or count != asset["triangles"]:
        raise ValueError("Invalid geometry for shadow bake")
    return faces, placements


def landmark(dest, asset):
    # Only the static, untransformed single-node GLB emitted by write_detail.
    data = (dest / asset["file"]).read_bytes()
    n = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20+n])
    if len(doc["nodes"]) != 1 or set(doc["nodes"][0]) - {"name","mesh"}:
        raise ValueError("Bake landmark transforms before computing sunlight")
    def access(index):
        entry = doc["accessors"][index]
        view = doc["bufferViews"][entry["bufferView"]]
        pos = 28+n+view.get("byteOffset",0)+entry.get("byteOffset",0)
        typ = {5121:"u1",5123:"<u2",5125:"<u4",5126:"<f4"}[entry["componentType"]]
        cols = {"SCALAR":1,"VEC3":3}[entry["type"]]
        if "byteStride" in view:
            raise ValueError("Expected packed landmark data")
        return np.frombuffer(data,dtype=typ,offset=pos,count=entry["count"]*cols).reshape(-1,cols)
    east,north,h = asset["anchor"]
    for item in doc["meshes"][0]["primitives"]:
        xyz = access(item["attributes"]["POSITION"]) + [east,h,-north]
        ids = access(item["indices"]).reshape(-1,3)
        faces = np.zeros(len(ids), dtype=FACE)
        faces["xyz"] = np.rint(xyz[ids]*1000)
        yield faces


def prepare(work):
    lib = Path(work) / "sun.so"
    subprocess.run(["g++","-std=c++17","-O3","-fPIC","-shared","-ffp-contract=off",
                    str(HERE / "geometry_sun.cpp"),"-o",str(lib)],check=True)
    bake = ct.CDLL(str(lib))
    ptr, num = ct.c_void_p, ct.c_int
    bake.sun_mask.argtypes = [ptr,num]
    bake.sun_cell.argtypes = [num,num,num,ptr]
    bake.sun_draw.argtypes = [ptr,num,ptr,num,num]
    for f in (bake.sun_mask,bake.sun_cell,bake.sun_draw):
        f.restype = None
    return bake


def bake_shadows(dest, leaf):
    manifest = dest / "geometry.json"
    index = json.loads(manifest.read_text())
    cells = index["tiles"]
    with tempfile.TemporaryDirectory() as work:
        bake = prepare(work)
    image = bpy.data.images.load(str(leaf))
    if image.size[0] != image.size[1] or image.channels != 4:
        raise ValueError("Need a square RGBA cutout")
    rgba = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(rgba)
    # Blender's first scanline is the bottom; the browser uploads without a flip.
    alpha = np.rint(rgba[3::4].reshape(image.size[1],-1)[::-1]*255).astype(np.uint8, order="C")
    bake.sun_mask(alpha.ctypes.data, image.size[0])
    maps = {}
    density = Counter(index["outlines"].values())
    # A detached lake street or a park should retain the same quality as a
    # central block. Give the designated arrival cells the highest resolution.
    arrivals = set()
    if any(path.startswith("cities/canton/") for path in index["sourceHashes"]):
        canton = HERE.parents[1] / "cities/canton"
        for name in ("city","landmarks"):
            for stop in json.loads((canton/(name+".json")).read_text()).get("spawns",[]):
                arrivals.add(key_at(*stop["pose"][:2]))
    for key in cells:
        i,j = map(int,key.split("_"))
        if not (-128 <= i < 128 and -128 <= j < 128):
            raise ValueError("Outside this baker's 256 by 256 cell working extent")
        side = 512 if density[key] >= 4 else 256
        if len(cells)<=25 or key in arrivals or (-3<=i<=1 and -2<=j<=2):
            side = 1024
        pixels = maps[key] = np.zeros((side,side),dtype="<u2")
        bake.sun_cell(i,j,side,pixels.ctypes.data)
    models = {key:read(dest,item)[0] for key,item in index["models"].items()}
    unit = np.array([[0,0,0,1,1,1,0]],dtype="<f4")
    def draw(faces, instances=unit, trees=False):
        bake.sun_draw(faces.ctypes.data,len(faces),instances.ctypes.data,len(instances),int(trees))
    for item in index["details"]:
        for faces in landmark(dest,item):
            draw(faces)
    for tile in cells.values():
        for layer in ("far","mid","near"):
            if layer not in tile:
                continue
            asset = tile[layer]
            faces, points = read(dest,asset)
            draw(faces)
            start = 0
            for key,count in asset["instances"].items():
                draw(models[key],points[start:start+count],key.startswith("Tree "))
                start += count
    print("Rasterized", len(cells), "shadow maps", flush=True)
    def save(key):
        cells[key].pop("shadow",None)
        px = maps[key]
        if np.any(px):
            payload = gzip.compress(px.tobytes(),compresslevel=5,mtime=0)
            cells[key]["shadow"] = {**store(dest,payload,".sun"),"resolution":len(px)}
            return len(payload)
        return 0
    with ThreadPoolExecutor(2) as pool:
        total = sum(pool.map(save,cells))
    index["sun"] = [-.76,.59,.32]
    tmp = dest / "geometry.sun.tmp"
    tmp.write_text(json.dumps(index,separators=(",",":"))+"\n")
    tmp.replace(manifest)
    print("Sun depth",total,"compressed bytes",flush=True)


if __name__ == "__main__":
    target = Path(sys.argv[sys.argv.index("--")+1]).resolve()
    bake_shadows(target, HERE.parent/"packs/canton/crown.webp")
