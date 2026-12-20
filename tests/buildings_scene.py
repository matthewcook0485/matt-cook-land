"""Check the district libraries, optional exported chunks, and a scoped edit.

Run in Blender with the command in cities/canton/buildings.md.
"""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import gzip
import json
import sys
import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'author'))
from bake import compile_obj
from buildings import ROOT as CITY, EXTERNAL, RECORDS
from buildings_patch import patch


def read(file):
    bpy.ops.wm.open_mainfile(filepath=str(file),load_ui=False,use_scripts=False)
    bpy.context.view_layer.update()
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH' or obj.hide_render:
            continue
        idx=obj['outline']
        assert obj.name==f'Outline {idx}',obj.name
        assert obj['facade_reference']==RECORDS[idx]['status']
        verts,packet=compile_obj(obj)
        assert np.isfinite(verts).all() and len(packet)>0 and len(packet)%40==0
        yield idx,packet


path=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else None
manifest=json.loads((path/'index.json').read_text()) if path else None
sources=sorted((CITY/'scenes').glob('buildings_*.blend'))
reference={}
count=0
target=6892
before={}
for file in sources:
    hashes={}
    for idx,packet in read(file):
        assert idx not in reference,idx
        reference[idx]=file
        hashes[idx]=sha256(packet).hexdigest()
        count+=len(packet)//40
    if target in hashes:
        before=hashes
assert set(reference)==RECORDS.keys()-EXTERNAL
print(len(sources),'districts,',len(reference),'outlines,',count,'exported triangles',flush=True)

if manifest:
    # Recompile one district at a time so the test never holds the city in memory.
    for file in sources:
        tiles=defaultdict(list)
        for idx,packet in read(file):
            tiles[manifest['outlines'][str(idx)]].append((idx,packet))
        for key,members in tiles.items():
            chunk=manifest['chunks'][key]
            assert file.stem in chunk['scenes']
            raw=gzip.decompress((path/chunk['file']).read_bytes())
            for idx,record in members:
                assert raw.count(record)==1,(idx,key)
    print('All building records found once in their declared browser tiles.',flush=True)

# No file on disk is changed. Temporarily alter one record's paint and check
# that a staged replacement leaves each neighbor's exported bytes untouched.
with TemporaryDirectory() as work:
    RECORDS[target]['facade']['wall']='#129add'
    patch(SimpleNamespace(ids=[target],road=None,stage=Path(work)))
    [staged]=list(Path(work).glob('*.blend'))
    after={idx:sha256(packet).hexdigest() for idx,packet in read(staged)}
    assert after.keys()==before.keys()
    assert [idx for idx in before if before[idx]!=after[idx]]==[target]
    print('Staged edit',target,'changed one object,',len(after)-1,'unchanged',flush=True)
