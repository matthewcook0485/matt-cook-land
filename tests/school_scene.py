"""Audit the school tile, wing areas, piers and the original module transfer."""
from pathlib import Path
from hashlib import sha256
import json,gzip,bpy,sys
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'author'))
from bake import compile_obj
city=root/'cities/canton'
read=lambda path:json.loads(path.read_text())
building=next(b for b in read(city/'buildings.json') if b['id']==1614)
spec=next(b for b in read(city/'replacements.json')['active'] if b['outline']==1614)
probe=read(city/'school-heights.json')
assert probe['original']['positive']==building['roofStudy']['buildingNodes']
assert probe['handoff']['positive']==5 and probe['handoff']['interior']==1938
assert probe['core']['interior']==building['roofStudy']['infill']['coreNodes']==160
assert probe['SE hall L']['height_p10_p50_p90'][1]==building['roofStudy']['zoneMediansM']['southeastSouthToNorth'][0]
source=city/'inputs/school.glb'
assert sha256(source.read_bytes()).hexdigest()=='5242b7d1a92791550accfaf1f646326f01d8abe7e8b891706ab2034241fa6f87'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
bpy.context.view_layer.update()
objects=list(bpy.context.scene.objects)
assert len(objects)==66 and sum(len(o.data.loop_triangles) for o in objects)==792
verts=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
for row,lo,hi in zip(zip(*verts),[-1,-3.4,-.30],[108.60,45.40,11.6]):
    assert abs(min(row)-lo)<.001 and abs(max(row)-hi)<.001
assert bpy.data.objects['Entry_Canopy'].location.y<0
bpy.ops.wm.open_mainfile(filepath=str(city/'scenes/school.blend'),load_ui=False,use_scripts=False)
bpy.context.view_layer.update()
objects=list(bpy.context.scene.objects)
assert not bpy.data.libraries[:] and not bpy.data.texts[:]
assert len([o for o in objects if o.name.startswith('Outline ')])==1
assert bpy.context.scene.objects['Outline 1614']['zone']=='West classrooms'
chunks=root/'dist/chunks'
index=read(chunks/'index.json')
assert index['outlines']['1614']=='0_6'
tile=index['chunks']['0_6']
assert 'school' in tile['scenes']
raw=gzip.decompress((chunks/tile['file']).read_bytes())
area=0
zone_count=0
tris=0
corners=[c for ring in spec['obstacles'] for c in ring]
for obj in objects:
    assert list(obj['tile'])==[0,6]
    vv,data=compile_obj(obj)
    assert raw.count(data)==1,obj.name
    tris+=len(data)//40
    if 'zone' in obj:
        zone_count+=1
        for tri in obj.data.loop_triangles:
            if tri.polygon_index!=0:continue
            a,b,c=[obj.matrix_world@obj.data.vertices[i].co for i in tri.vertices]
            cross=(b-a).cross(c-a).z
            assert cross>0,(obj.name,cross)
            area+=cross/2
    for pt in corners[:]:
        if any(abs(x-pt[0])<.001 and abs(y-pt[1])<.001 for x,y,z in vv):
            corners.remove(pt)
assert not corners,corners
assert zone_count==10
def area2d(r):
    return sum(x*v-y*u for (x,y),(u,v) in zip(r,r[1:]+r[:1]))/2
assert abs(area-sum(area2d(r) for r in building['parts']))<.04,area
print('School audit',len(objects),'editable objects,',zone_count,'zones,',round(area,2),'square metres,',tris,'triangles, all four piers aligned and all objects present once')
