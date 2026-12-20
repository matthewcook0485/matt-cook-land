"""Check the saved West Chestnut receiver against actual street triangles.

Optional --chunks verifies each mesh occurs exactly once in its streamed tile.
"""
import gzip
import json
from math import cos, dist, radians, sin, sqrt
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'author'))
from bake import compile_obj
from land import ground
from library_street import PATH, CURB, NEAR, BACK, xy, site

scenes=PATH.parent/'scenes'
controls=json.loads(PATH.read_text())
expected=site()
for key in ('city_id','district','tile','runtime_tile','street_tiles','frontage_id',
            'control_revision','origin','anchors','seams','ground','street'):
    assert controls[key]==expected[key],key
assert controls['outline_id']=='3227' and controls['street_id']=='15554316-0-0'

# Independent geocentric check. Below 400 m, the difference between the
# tangent-plane chord and arc length is less than 0.001 mm.
def ecef(lat,lon):
    f=1/298.257223563
    e2=f*(2-f)
    r=6378137/sqrt(1-e2*sin(lat)**2)
    return np.array([r*cos(lat)*cos(lon),r*cos(lat)*sin(lon),r*(1-e2)*sin(lat)])

lat,lon=map(radians,(40.556415,-90.034846))
east=[-sin(lon),cos(lon),0]
north=[-sin(lat)*cos(lon),-sin(lat)*sin(lon),cos(lat)]
for q in controls['anchors']+controls['street']['public_anchors']:
    v=ecef(radians(q['lat']),radians(q['lon']))-ecef(lat,lon)
    assert dist([v@east,v@north],q['game'][:2])<.0001,q['id']

def load(file):
    bpy.ops.wm.open_mainfile(filepath=str(scenes/file),load_ui=False,use_scripts=False)
    bpy.context.view_layer.update()
    return list(bpy.context.scene.objects)

def tree(parts):
    xyz=np.concatenate([np.frombuffer(p,dtype=[('xyz','<f4',(3,3)),('color','u1',4)])['xyz']
                        for p in parts])
    vertices=xyz.reshape(-1,3)
    polys=np.arange(len(vertices)).reshape(-1,3)
    return BVHTree.FromPolygons(vertices.tolist(),polys.tolist(),all_triangles=True)

def tolerance(mesh,points):
    errors=[mesh.find_nearest(Vector(q))[3] for q in points]
    assert max(errors)<.0001,(max(errors),points[errors.index(max(errors))])
    return max(errors)

street=controls['street']
assert controls['control_revision']=='2' and street['geometry_revision']=='1'
assert [q['id'] for q in controls['anchors']]==['Chestnut.LibraryWest','Chestnut.LibraryEast']
seams=[q['game'] for q in controls['seams']]
assert len(seams)==7 and seams[3][0]==-324.13
assert seams==[p for p in street['back_edge'] if -340<=p[0]<=-310.439178]
assert [q['game'] for q in controls['anchors']]==[seams[0],seams[-1]]
assert len(street['public_ties'])==9
assert all(q['game'][0]<seams[0][0] for q in street['public_ties'])
assert all(seams[0][0]<=p[0]<=seams[-1][0] for p in controls['collision']['clear'])
prior=tree([compile_obj(o)[1] for o in load(street['existing_land'])
            if o.name in ('Streets -2 0','Streets -1 0')])
checks=street['back_edge']+[p for drive in street['drives']
            for key in ('street_edge','walk_near_edge','walk_far_edge') for p in drive[key]]
old=tolerance(prior,checks+[street['approach']])
if '--chunks' in sys.argv:
    chunks=ROOT/'dist/chunks'
    index=json.loads((chunks/'index.json').read_text())
    assert index['outlines']['3227']==controls['runtime_tile']
    assert sorted(k for k,v in index['chunks'].items()
                  if 'library_street' in v['scenes'])==sorted(controls['street_tiles'])

objects=load(street['geometry'])
assert not bpy.data.texts[:] and not bpy.data.libraries[:]
assert len(objects)==2
named={q['id']:q['game'] for q in street['public_ties']}
frontage=[]
blobs=[]
for o in objects:
    assert o.type=='MESH' and o['frontage_id']==controls['frontage_id']
    assert o['control_revision']==street['geometry_revision']
    assert not o.data.validate() and not o.hide_render
    verts,raw=compile_obj(o)
    assert np.isfinite(verts).all()
    blobs.append(raw)
    if list(o['tile'])==[-1,0]:
        frontage.extend(verts.astype(float))
    for g in o.vertex_groups:
        q=named.pop(g.name)
        v=[o.matrix_world@v.co for v in o.data.vertices if any(k.group==g.index for k in v.groups)]
        assert v and all(dist(a,q)<.0001 for a in v),g.name
    for x,y,z in verts.astype(float):
        assert xy(x,CURB)[1]-.0001<=y<=xy(x,BACK)[1]+.0001
        assert -.0001<=z-ground(x,y)<=.1181
    for t in o.data.loop_triangles:
        a,b,c=verts[list(t.vertices)].astype(float)
        x,y,z=(a+b+c)/3
        if np.cross(b-a,c-a)[2]>.000001 and y>xy(x,NEAR)[1]+.0001:
            # Only transverse saw joints over the existing sidewalk.
            assert abs(z-ground(x,y)-.063)<.0001
    if '--chunks' in sys.argv:
        tile='_'.join(map(str,o['tile']))
        payload=gzip.decompress((chunks/index['chunks'][tile]['file']).read_bytes())
        assert payload.count(raw)==1,o.name
assert not named
# The unchanged public scene has seven exact mesh vertices on the corrected
# frontage. The existing nine named groups serve street QA exclusively.
for q in seams:
    assert min(dist(q,v) for v in frontage)<.0001,q
error=tolerance(tree(blobs),checks)
print('Library street verified',len(checks),'grade and edge points, 7 library ties, 9 public street labels,',
      sum(map(len,blobs))//40,'triangles, maximum error',max(old,error),'m',
      'with browser chunks' if '--chunks' in sys.argv else 'in saved Blender scenes')
