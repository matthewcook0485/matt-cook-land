"""Check the authored and shipped model in independent Blender scenes."""
from pathlib import Path
import bpy, json
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
chunks=root/'dist/chunks'
manifest=json.loads((chunks/'index.json').read_text())
[record]=[r for r in manifest['details'] if r['id']=='1946']
assert record['tile']==manifest['outlines']['1946']=='-3_0'
pos=Vector(record['anchor'])
assert abs(pos.x+689.519841)<.001 and abs(pos.y+42.165379)<.001
bpy.ops.wm.open_mainfile(filepath=str(root/'cities/canton/scenes/redcrest.blend'),load_ui=False,use_scripts=False)
bpy.context.view_layer.update()
sc=bpy.context.scene
assert not bpy.data.texts[:] and not bpy.data.libraries[:]
assert len(sc.objects)==368
assert len([i for i in bpy.data.images if i.packed_file])==6
assert sc.objects['Entry_Door'].location.y < pos.y+3.6
assert sc.objects['StairTower'].location.y > pos.y+15.8
pairs=0
for o in sc.objects:
    if o.name.startswith(('CrossGable_roofL','Tower_RoofL','Dormer_RoofL')):
        other=sc.objects[o.name.replace('oofL','oofR')]
        for half,sign in [(o,1),(other,-1)]:
            points=[half.matrix_world@v.co for v in half.data.vertices]
            center=half.location
            assert sum((p.x-center.x)*(p.z-center.z) for p in points)*sign>0
        pairs+=1
assert pairs==5
assert sc.objects['S2_a_glass'].location.y < sc.objects['S2_a_frame'].location.y-.04
def inspect(offset):
    verts=[]
    n=0
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH':continue
        verts.extend(obj.matrix_world@v.co-offset for v in obj.data.vertices)
        n+=len(obj.data.loop_triangles)
    assert n==4465
    return [(min(p[i] for p in verts),max(p[i] for p in verts)) for i in range(3)]
bounds=inspect(pos)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(chunks/record['file']))
assert len(bpy.context.scene.objects)==1
assert len(bpy.data.images)==6
assert len(bpy.data.materials)==12
again=inspect(Vector((0,0,0)))
for axis,ref,got in zip('XYZ',bounds,again):
    assert all(abs(a-b)<.0002 for a,b in zip(ref,got)),axis
print('Validated Redcrest Y-up glTF round trip',again)
