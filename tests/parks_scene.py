"""Verify that all named park treatments survive Blender export, including loop edits."""
import gzip
import json
from pathlib import Path
import sys

import bpy

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / 'author'))
from bake import compile_obj
from kit import cell

city = root / 'cities/canton'
folder = Path(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else root / 'dist/chunks'
tiles = json.loads((folder / 'index.json').read_text())['chunks']
registry = json.loads((city / 'parks.json').read_text())['parks']
bpy.ops.wm.open_mainfile(filepath=str(city / 'scenes/parks.blend'), load_ui=False, use_scripts=False)
bpy.context.view_layer.update()
counts, loaded = {}, {}
for obj in bpy.context.scene.objects:
    assert obj.type == 'MESH' and not obj.hide_render and 'prototype' not in obj
    name = 'Jones Park' if obj.name.startswith('Jones Park |') else obj.name.removeprefix('Promenade | ')
    assert name in registry and name not in counts, obj.name
    vertices, raw = compile_obj(obj)
    x, y, _ = (vertices.min(0) + vertices.max(0)) * .5
    key = '%d_%d' % cell(x, y)
    assert 'parks' in tiles[key]['scenes'], key
    if key not in loaded:
        loaded[key] = gzip.decompress((folder / tiles[key]['file']).read_bytes())
    assert raw and loaded[key].count(raw) == 1, (name, key)
    counts[name] = len(raw) // 40
assert counts.keys() == registry.keys() and len(counts) == 19, counts.keys()
assert set(loaded) == {key for key, tile in tiles.items() if 'parks' in tile['scenes']}
print(len(counts), 'park treatments in', len(loaded), 'tiles with', sum(counts.values()), 'triangles')
