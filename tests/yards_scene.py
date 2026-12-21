"""Reopen saved yards. Verify current grade and seam heights, coverage and
optionally the exact yard packets in a full browser build with -- --chunks.
"""
from collections import Counter
from functools import lru_cache
import gzip
import json
from pathlib import Path
import sys

import bpy
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'author'))
from bake import compile_obj
from land import ground

source=ROOT/'cities/canton'
saved=json.loads((source/'yards.json').read_text())
summary=saved['streetscape']
if '--regenerate' in sys.argv:
    # Build only in memory and compare decisions, triangles and collision.
    import streetscape
    import yards
    pools,fences,plants=yards.choose()
    replay=dict(plants=plants,obstacles=[p for _,p,_,_ in pools]+[q for _,_,_,q in fences])
    streetscape.build(replay)
    for key in ('plants','obstacles','streetscape'):
        assert json.loads(json.dumps(replay[key]))==saved[key], key
    print('Reproduced yard decisions and collision from the current scene inputs')
chunks=ROOT/'dist/chunks'
index=None
if '--chunks' in sys.argv:
    index=json.loads((chunks/'index.json').read_text())['chunks']


@lru_cache(maxsize=8)
def packet(key):
    return gzip.decompress((chunks/index[key]['file']).read_bytes())


bpy.ops.wm.open_mainfile(filepath=str(source/'scenes/yards.blend'),load_ui=False,use_scripts=False)
bpy.context.view_layer.update()
assert not bpy.data.texts[:] and not bpy.data.libraries[:]
triangles=Counter()
checks=0
tiles=set()
for obj in sorted(bpy.context.scene.objects,key=lambda o:tuple(o['tile'])):
    layer=obj.name.rsplit(' ',2)[0]
    if layer not in summary['triangles']:
        continue
    assert not obj.hide_render and not obj.data.validate(),obj.name
    v,stream=compile_obj(obj)
    assert len(stream)>0 and np.isfinite(v).all(),obj.name
    i,j=obj['tile']
    tiles.add((i,j))
    assert np.abs(v[:,:2]-[240*i,240*j]).max()<165,obj.name
    triangles[layer]+=len(obj.data.loop_triangles)
    if layer=='Yard approaches':
        # Tops and paint follow the same ground triangles as walking. Grade
        # ranges from 0 at the base of a side reveal to 110 mm downtown.
        xyz=np.frombuffer(stream,dtype=[('v','<f4',(3,3)),('paint','u1',4)])['v'].astype(float)
        for x,y,z in xyz.mean(axis=1):
            assert -.001<z-ground(x,y)<.118, (obj.name,x,y,z,ground(x,y))
            checks+=1
    if index:
        key=f'{i}_{j}'
        assert 'yards' in index[key]['scenes'] and packet(key).count(stream)==1,obj.name
assert triangles==summary['triangles']
assert len(tiles)>250 and checks>95000
print('Yards checked',dict(triangles),len(tiles),'tiles',checks,'paving samples',
      'with browser chunks' if index else 'in saved Blender scenes')
