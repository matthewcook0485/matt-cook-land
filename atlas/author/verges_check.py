"""Reopen, align solid colliders, then run the actual static GEO1 compiler."""
from pathlib import Path
from math import dist, hypot
from tempfile import TemporaryDirectory
import bpy
import json
import sys

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from streets import check_scene
from land import ground
from export import Compiler, write_mesh

if bpy.app.version!=(5,3,1) or bpy.context.preferences.filepaths.use_scripts_auto_execute:
    raise RuntimeError('Require Blender 5.3.1 and -Y')
pack=HERE.parent/'packs/canton'
source=pack/'scenes/verges.blend'
bpy.ops.wm.open_mainfile(filepath=str(source),use_scripts=False,load_ui=False)
scene=bpy.context.scene
assert not bpy.data.libraries and not bpy.data.texts
audit=json.loads(scene['audit'])
expected=check_scene()
anchors=[]
with TemporaryDirectory() as scratch:
    output=Path(scratch)
    compiler=Compiler(output)
    palette={}
    for o in sorted(scene.objects,key=lambda item:item.name):
        if o.get('prototype','').startswith('Verge mast '):
            for v in o.data.vertices:
                x,y,z=v.co
                assert abs(z-ground(x,y))<.001
                anchors.append((x,y))
        write_mesh(compiler,'verges',o,False,palette)
    compiler.write()
    index=json.loads((output/'geometry.json').read_bytes())
    assets=[v[k] for v in index['tiles'].values() for k in ('near','mid','far') if k in v]
    triangles=sum(a['triangles'] for a in assets)
    assert triangles+index['discardedDegenerate']==expected['staticTriangles']
    assert sum(sum(a['instances'].values()) for a in assets)==expected['instances']
    assert len(index['models'])==expected['prototypes']
    print('Static',triangles,'discarded',index['discardedDegenerate'],'total GEO1 bytes',
          sum(a['bytes'] for a in assets+list(index['models'].values())))
    print('Objects',expected)
obstacles=json.loads((pack/'verge-obstacles.json').read_bytes())
assert len(obstacles)==len(anchors)==audit['poles']
pool=set(anchors)
for ring in obstacles:
    assert len(ring)==8
    xy=tuple(sum(v)/8 for v in zip(*ring))
    closest=min(pool,key=lambda p:dist(p,xy))
    assert dist(closest,xy)<.001
    assert all(abs(dist(v,closest)-.211)<.001 for v in ring)
    pool.remove(closest)
print('Reopened scene and verified',audit)
