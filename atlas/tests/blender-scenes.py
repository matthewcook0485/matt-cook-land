"""Read-only check of the editable scenes and the compiled geometry for new park assets."""
from pathlib import Path
import json, sys, gzip, struct, hashlib
from collections import Counter
import bpy
import numpy as np
from mathutils import Vector

ATLAS=Path(__file__).resolve().parents[1]
pack=ATLAS/'packs/canton'
folder=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else ATLAS/'.cache/geometry'
assert bpy.app.version==(5,3,1) and not bpy.context.preferences.filepaths.use_scripts_auto_execute
report=json.loads((ATLAS/'docs/blender-comparison.json').read_text())['migrated']
index=json.loads((folder/'geometry.json').read_text())
assert not index['pilot']
assert any(record['sha256']==report['runtime']['sha256'] for record in index['details'])
assert hashlib.sha256((ATLAS.parent/'src/matt.glb').read_bytes()).hexdigest()==report['approved_runtime']['sha256']

def open_scene(path):
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    bpy.context.view_layer.update()
    assert not bpy.data.libraries and not bpy.data.texts
    if pack in path.parents:
        assert hashlib.sha256(path.read_bytes()).hexdigest()==index['sourceHashes'][str(path.relative_to(ATLAS.parent))]
    return bpy.context.scene

rig=open_scene(ATLAS/'author/character/matt.blend')
assert rig.render.fps==30 and rig.render.fps_base==1
assert sorted(t.name for t in rig.objects['Matt'].animation_data.nla_tracks)==['Idle','Run','Walk']
assert len(rig.objects['Matt'].data.bones)==23
assert sum(len(o.data.loop_triangles) for o in rig.objects if o.type=='MESH' and not o.hide_render)==32356
assert len(bpy.data.images)==7 and all(i.packed_file for i in bpy.data.images)

def cell(east,north):
    size=index['tile']
    return f'{int((east+.5*size)//size)}_{int((north+.5*size)//size)}'

wanted={}
raw=0
ids=set()
for path in ('greenway.blend','jones-finial.blend'):
    scene=open_scene(pack/'scenes'/path)
    for obj in scene.objects:
        assert obj['asset_id'] not in ids
        ids.add(obj['asset_id'])
        mesh=obj.data
        matrix=np.asarray(obj.matrix_world,dtype=float)
        xyz=np.asarray([v.co[:] for v in mesh.vertices]) @ matrix[:3,:3].T + matrix[:3,3]
        coords=np.rint(xyz[:,[0,2,1]]*[1000,1000,-1000]).astype('<i4')
        for tri in mesh.loop_triangles:
            raw+=1
            pts=coords[list(tri.vertices)]
            a,b,c=pts.astype(float)
            if not np.any(np.cross(a-b,a-c)):continue
            east,_,south=pts.sum(0)/3000
            key=cell(east,-south)
            surface,rgb=obj.material_slots[tri.material_index].material.name.split(':')
            record=pts.tobytes()+bytes.fromhex(rgb)+bytes([index['materials'].index(surface)])
            wanted.setdefault(key,Counter())[record]+=1
fixtures=json.loads((pack/'greenway.json').read_text())
assert {r['id'] for r in fixtures['fixtures']}<=ids and len(ids)==fixtures['meshes']+1
assert raw==fixtures['triangles']+649
moved=json.loads((pack/'stem-edits.json').read_text())
locations=Counter()
retained=0
for key in sorted(set(wanted)|{cell(x,y) for x,y,_,_ in moved}):
    expected=wanted.get(key,{})
    actual=Counter()
    for tier in ('far','mid','near'):
        item=index['tiles'][key].get(tier)
        if not item:continue
        blob=(folder/item['file']).read_bytes()
        assert hashlib.sha256(blob).hexdigest()==item['sha256']
        body=gzip.decompress(blob)
        magic,tris,batches,points=struct.unpack_from('<4sIII',body)
        assert magic==b'GEO1'
        offset=16+batches*32
        for i in range(offset,offset+tris*40,40):
            triangle=body[i:i+40]
            if triangle in expected:actual[triangle]+=1
        offset+=tris*40
        for model,n in item['instances'].items():
            if model.startswith('Tree '):
                for j in range(n):
                    x,_,z=struct.unpack_from('<3f',body,offset+28*j)
                    locations[round(x,1),round(-z,1)]+=1
            offset+=28*n
        assert offset==len(body)
    assert actual==expected,(key,len(actual),len(expected))
    retained+=sum(actual.values())
for x,y,u,v in moved:
    assert locations[x,y]==0 and locations[u,v]==1
print(f'Verified {len(ids)} park meshes, {retained}/{raw} triangles after quantization, {len(wanted)} cells, {len(moved)} replanted stems')

# Check the additional shore scene against the shipping cell layout. The
# botanic families have their own names so no unrelated extras can enter.
scene=open_scene(pack/'scenes/gardens.blend')
inventory=json.loads((pack/'gardens.json').read_text())['inventory']
prototypes={}
points=Counter()
ornament=Counter()
static=0
for o in scene.objects:
    if 'model' in o:
        name=o['model']
        assert name in index['models'] and name.startswith('Street Garden ')
        prototypes[name]=len(o.data.loop_triangles)
        assert 0<index['models'][name]['triangles']<=prototypes[name]
    elif 'prototype' in o:
        name=o['prototype']
        for vertex in o.data.vertices:
            x,y,z=vertex.co
            points[cell(x,y),name]+=1
            if name.startswith('Tree '):
                ornament[cell(x,y),name,round(x,2),round(y,2)]+=1
    else:
        static+=len(o.data.loop_triangles)
assert static==inventory['staticTriangles'] and sum(prototypes.values())==inventory['prototypeTriangles']
assert sum(ornament.values())==inventory['ornamentalTrees']
for key,tile in index['tiles'].items():
    supplied=tile.get('near',{}).get('instances',{})
    for name in prototypes:
        assert supplied.get(name,0)==points[key,name],(key,name)
for key in {k for k,_,_,_ in ornament}:
    item=index['tiles'][key]['mid']
    body=gzip.decompress((folder/item['file']).read_bytes())
    _,triangles,groups,_=struct.unpack_from('<4sIII',body)
    offset=16+groups*32+triangles*40
    for model,n in item['instances'].items():
        if model.startswith('Tree '):
            for j in range(n):
                x,_,z=struct.unpack_from('<3f',body,offset+28*j)
                record=(key,model,round(x,2),round(-z,2))
                if record in ornament:ornament[record]-=1
        offset+=28*n
assert not any(ornament.values())
print('Verified',len(prototypes),'botanical and shore prototypes and',sum(points.values()),'additional placements')
