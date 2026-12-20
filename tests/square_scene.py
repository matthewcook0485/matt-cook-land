"""Audit Blender positions and exact sign bytes. Pass -- dist/chunks after export."""
from pathlib import Path
from hashlib import sha256
import gzip
import json
import sys

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'author'))
from bake import compile_obj
from land import ground

city = ROOT/'cities/canton'
rings = json.loads((city/'square-outlines.json').read_text())
scene_file = city/'scenes/square.blend'
bpy.ops.wm.open_mainfile(filepath=str(scene_file), load_ui=False, use_scripts=False)
bpy.context.view_layer.update()
objects = [o for o in bpy.context.scene.objects if o.type=='MESH' and not o.hide_render]
assert len(objects) == 58
by_name={o.name:o for o in objects}
fronts={
    3537:[f'{n} E Side Sq' for n in (35,29,25,21,17,15,3,1)],
    2678:['E Elm east end','68 E Elm','E Elm center','52 E Elm','E Elm west end'],
    1979:[f'{n} N Main' for n in (46,48,54,62,70,74,82)]
}
parts=[obj for obj in objects if 'outline_id' in obj]
assert len(parts)==43 and len({o.data.as_pointer() for o in parts})==43
for outline,labels in fronts.items():
    for label in labels:
        f=by_name[f'Front {outline} | {label}']
        d=by_name[f'Door {outline} | {label}']
        assert f['outline_id']==d['outline_id']==outline
        assert d['frontage']==f.name
        assert f.data != d.data and f.data != by_name[f'Outline {outline}'].data
assert by_name['Door 3537 | 15 E Side Sq side']['frontage']=='Front 3537 | 15 E Side Sq'
assert {obj.name for obj in parts if obj.name.startswith('Band ')}=={
    'Band 3537 | 1 and 3 E Side Sq','Band 3537 | 25 and 29 E Side Sq'
}
assert sorted(o.name for o in objects if o.name.startswith('Outline ')) == sorted('Outline '+i for i in rings)
edits = [o for o in objects if 'station_m' in o]
assert len(edits)==1
sign = edits[0]
assert abs(sign['station_m']-40.82)<.001
verts, stamp = compile_obj(sign)
assert len(stamp)>0 and len(stamp)%40==0
street = np.array(rings['2678'])
a,b = street[3],street[0]
tangent = (b-a)/np.linalg.norm(b-a)
normal = np.array([tangent[1],-tangent[0]])


def local(v):
    delta = v[:,:2]-a
    return delta@tangent,delta@normal,v[:,2]-ground(*(a+36.75*tangent))


u,d,z = local(verts)
assert u.min()>40.35 and u.max()<41.36 and d.min()>.51 and d.max()<.69
# The top of the bent straw is on the right of the drink.
assert min(u[z>4.43])>41.02
assert abs(min(z)-3.23)<.003
total=0
matches=0
components={}
triangles=set()
for obj in objects:
    assert not obj.data.validate(), obj.name
    verts,record = compile_obj(obj)
    matches += record.count(stamp)
    total += len(record)//40
    if 'outline_id' in obj or obj.name in ('Outline 3537','Outline 1979','Outline 2678'):
        components[obj.name]=record
        for k in range(0,len(record),40):
            assert record[k:k+40] not in triangles, 'Duplicate triangle in '+obj.name
            triangles.add(record[k:k+40])
    if obj.name=='Door 2678 | 52 E Elm':
        u,d,z=local(verts)
        # Center of the stone threshold. The full back edge is embedded in the door.
        tread = (abs(d-.611)<.001) & (abs(z-.185)<.001) & (abs(u-34.44)<.65)
        assert len(u[tread])==2
        assert abs(u[tread].mean()-34.44)<1e-4
    if obj.name=='Front 2678 | 52 E Elm':
        u,d,z=local(verts)
        assert abs(u.min()-31.5)<.001 and abs(u.max()-42.0)<.001
    if obj.name=='Outline 2678':
        u,d,z=local(verts)
        # Every division reaches the same original edge, including both neighbors.
        for edge in [0,12.4,21.2,31.5,42,np.linalg.norm(b-a)]:
            assert any((abs(u-edge)<1e-4)&(abs(d)<1e-4)), edge
assert matches==1
print('Square objects',len(objects),'exportable triangles',total,'edits',matches)

if '--' in sys.argv:
    folder=Path(sys.argv[sys.argv.index('--')+1])
    index=json.loads((folder/'index.json').read_text())
    [meta]=index['edits']
    assert meta['source']=='square' and meta['tile']==index['outlines']['2678']
    assert meta['digest']==sha256(stamp).hexdigest()
    desc=index['chunks'][meta['tile']]
    raw=gzip.decompress((folder/desc['file']).read_bytes())
    geometry=raw[:desc['triangles']*40]
    assert geometry.count(stamp)==1 and geometry.index(stamp)%40==0
    print('Identical contiguous Blender tea sign in',desc['file'],meta['digest'])
    # Each frontage, doorway and shared roof mass appears once after baking.
    # The storefront proof intentionally includes only 2678.
    checked=0
    for name,record in components.items():
        key=name.split()[1]
        if key not in index['outlines']:
            assert set(index['outlines'])=={'2678'}
            continue
        assert index['outlines'][key]==meta['tile']
        assert geometry.count(record)==1 and geometry.index(record)%40==0, name
        checked+=1
    print('Verified',checked,'shared-outline and component meshes in the baked tile')
