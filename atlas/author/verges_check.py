"""Reopen, align solid colliders, then run the actual static GEO1 compiler."""
from pathlib import Path
from math import dist
from tempfile import TemporaryDirectory
import bpy
import json
import sys

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from streets import check_scene, read
from land import ground
from export import Compiler, write_mesh


def drive_envelopes(pack):
    """Check a 17 cm buffer around the six inferred drive strips.

    Use conservative boxes including the grass center of the twin run.
    Rings are unchanged from the navigation inputs. This test does not
    attempt to simulate player or vehicle steering along a driveway.
    """
    from verges import CHESTNUT
    rings=[b['p'] for b in read('buildings')+read('additions')]
    rings.extend(read('stoops')['obstacles'])
    for name in ('verge','shade'):
        rings.extend(json.loads((pack/(name+'-obstacles.json')).read_bytes()))
    nearby=[]
    for r in rings:
        east,north=zip(*r)
        bounds=min(east),max(east),min(north),max(north)
        left,right,bottom,top=bounds
        if right>-510 and left<-440 and top>=54 and bottom<=104:
            nearby.append(bounds)
    tested=0
    for side,cuts in CHESTNUT.items():
        south,north=(82,104) if side>0 else (54,76)
        for x,width,kind in cuts:
            if kind in ('path','existing'):
                continue
            for left,right,bottom,top in nearby:
                if south<=top and bottom<=north:
                    assert left>x+width/2+.17 or right<x-width/2-.17,(x,kind,left,right)
            tested+=1
    assert tested==6
    print('Checked inferred drive strips against outlines, stoops, poles and shade tree proxies')


def chestnut_sections(output,index):
    """Probe the actual millimetre-quantized GEO1 faces on both curbs."""
    import gzip
    import numpy as np
    from geometry import BATCH, FACE, HEADER
    from verges import CHESTNUT, LIBRARY_SIDE, _shift, _trim, data
    from library_street import LIMITS
    road=next(r for r in data['roads'] if r['id']==LIBRARY_SIDE[0])
    faces=[]
    for tile in ('-2_0','-1_0'):
        for lod in ('far','mid','near'):
            obj=index['tiles'][tile].get(lod)
            if not obj:
                continue
            raw=gzip.decompress((output/obj['file']).read_bytes())
            magic,n,batches,_=HEADER.unpack_from(raw)
            assert magic==b'GEO1'
            batch=np.frombuffer(raw,FACE,n,HEADER.size+BATCH.size*batches)
            xyz=batch['xyz'][:,:,[0,2,1]]*[.001,-.001,.001]
            center=xyz.mean(axis=1)
            faces.append(xyz[(center[:,1]>69)&(center[:,1]<90)])
    triangles=np.concatenate(faces)
    low,high=triangles.min(axis=1),triangles.max(axis=1)
    checks=0
    for sign,openings in CHESTNUT.items():
        axis=_shift(_trim(road['p'],6.5,6.5),sign*road['w'])
        east,north=zip(*axis)
        def probe(x,d=.136):
            y=np.interp(x,east,north)+sign*d
            select=(low[:,0]<=x)&(high[:,0]>=x)&(low[:,1]<=y)&(high[:,1]>=y)
            # Begin just above curb height. Overhead lines share this tile.
            level=ground(x,y)
            values=[]
            for (i,j,z),(c,e,w),(l,m,h) in triangles[select]:
                a,b,u,v=c-i,e-j,l-i,m-j
                det=a*v-b*u
                if abs(det)<1e-9:
                    continue
                s,t=((x-i)*v-(y-j)*u)/det,((y-j)*a-(x-i)*b)/det
                if min(s,t,1-s-t)>-1.e-7:
                    elevation=z+s*(w-z)+t*(h-z)-level
                    if elevation<.4:
                        values.append(elevation)
            assert values,('no cap',x,y)
            return max(values)
        for x,width,kind in openings:
            for shift in (-.4,0,.4):
                at=probe(x+shift*width)
                assert .058<=at<=.08,(x,kind,at)
                checks+=1
            for direction in (-1,1):
                at=probe(x+direction*(width/2+(.47 if width<2.5 else 1.27)+1.04))
                assert .136<=at<=.168,(x,kind,at)
                checks+=1
        for x in np.arange(-525.52,LIMITS[0] if sign>0 else -303.6,.27):
            z=probe(x)
            # Long cast segments can bridge a 3DEP triangle boundary by up to 25 mm.
            assert .056<=z<=.18,(x,z)
            checks+=1
    print('Checked',checks,'West Chestnut GEO1 curb heights at cuts, shoulders and along both sides')


if bpy.app.version!=(5,3,1) or bpy.context.preferences.filepaths.use_scripts_auto_execute:
    raise RuntimeError('Require Blender 5.3.1 and -Y')
pack=HERE.parent/'packs/canton'
source=pack/'scenes/verges.blend'
bpy.ops.wm.open_mainfile(filepath=str(source),use_scripts=False,load_ui=False)
scene=bpy.context.scene
assert not bpy.data.libraries and not bpy.data.texts
audit=json.loads(scene['audit'])
expected=check_scene()
drive_envelopes(pack)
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
    chestnut_sections(output,index)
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
