"""Audit saved district meshes in Blender. Append -- --chunks to check an export."""
from collections import Counter
from functools import lru_cache
import gzip
import json
import math
from pathlib import Path
import sys

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'author'))
from land import data, ground, _area
from bake import compile_obj

index = None
if '--chunks' in sys.argv:
    chunks = ROOT / 'dist/chunks'
    index = json.loads((chunks / 'index.json').read_text())['chunks']


@lru_cache(maxsize=16)
def packet(key):
    return gzip.decompress((chunks / index[key]['file']).read_bytes())



tiles = set()
counts = Counter()
area = Counter()
names = set()
files = sorted((ROOT / 'cities/canton/scenes').glob('land_*.blend'))


def array(items, attr, width, dtype):
    buf = np.empty(len(items)*width, dtype=dtype)
    items.foreach_get(attr, buf)
    return buf.reshape(-1, width)


for filename in files:
    bpy.ops.wm.open_mainfile(filepath=str(filename), load_ui=False, use_scripts=False)
    bpy.context.view_layer.update()
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        layer = obj.name.split()[0]
        assert obj.name not in names, obj.name
        names.add(obj.name)
        mesh = obj.data
        assert not mesh.validate(), obj.name
        vertices = array(mesh.vertices, 'co', 3, np.float32).astype(float)
        assert np.isfinite(vertices).all()
        i, j = obj['tile']
        assert np.abs(vertices[:, :2]-[240*i, 240*j]).max() < 160, obj.name
        assert not obj.hide_render, obj.name
        if index is not None:
            key = f'{i}_{j}'
            _, stream = compile_obj(obj)
            assert filename.stem in index[key]['scenes'], (filename, key)
            assert stream and packet(key).count(stream) == 1, (obj.name, key)
        if layer == 'Terrain':
            assert (i, j) not in tiles
            tiles.add((i, j))
            for x, y, z in vertices[:169]:
                assert abs(z-ground(x, y)) < 1e-4
        mesh.calc_loop_triangles()
        indices = array(mesh.loop_triangles, 'vertices', 3, np.int32)
        tri = vertices[indices]
        counts[layer] += len(tri)
        normals = np.cross(tri[:, 1]-tri[:, 0], tri[:, 2]-tri[:, 0])
        area[layer] += .5*np.abs(normals[:, 2]).sum()


def tile(x, y):
    return math.floor(x/240+.5), math.floor(y/240+.5)


assert all(tile(x,y) in tiles for part in data['city'] for r in part for x,y in r)
assert all(tile(x,y) in tiles for road in data['roads'] for x,y in road['p'])
assert 'Streets 20 9' in names  # Lake Breeze Drive, detached component
assert abs(area['Terrain']-math.pi*5250**2) < 600  # linear chord approximation at rim
water = sum(abs(_area(p[0]))-sum(abs(_area(r)) for r in p[1:]) for p in data['water'])
assert abs(area['Water']-water) < 5
print('Validated',len(files),'land files,',len(tiles),'terrain tiles, triangles',dict(counts))
if index is not None:
    print('Matched', len(names), 'land meshes to browser chunks')
print('Mapped water',round(water,3),'square metres, mesh',round(area['Water'],3))
