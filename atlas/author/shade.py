"""Author sparse, inferred shade in open residential verges.

blender -b -Y --factory-startup --python-exit-code 1 -P atlas/author/shade.py -- --output /tmp/shade
Review before moving shade.blend under packs/canton/scenes and shade-obstacles.json
under packs/canton. Never rewrite the observed stem buffers or their navigation data.
"""
from collections import Counter, defaultdict
from math import floor, hypot, cos, sin, dist, tau
from pathlib import Path
from random import Random
import argparse
import gzip
from hashlib import sha256
import json
import struct
import sys
import bpy

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from streets import read, new_scene
from verges import Mask, PACK
from land import ROOT, ground, data, ALLEY, _shift, _stations, _PARK_IDS
from life import samples
from kit import instance, plant

# Deliberately broken intervals. Positive is the north side of Chestnut.
# On the service side the trees occupy deeper lawns beyond the sidewalk.
CHESTNUT={
    -1: [-437,-457,-484,-511,-554,-581,-609,-655,-678,-708,-413,-389,-362,-331,-307,-275],
     1: [-449,-467,-492,-516,-557,-583,-630,-672,-693,-716,-425,-401,-385,-280]
}


class Edges:
    """Real distance to polylines, including the curved sections and end caps."""
    def __init__(self):
        self.grid=defaultdict(list)

    def line(self,path,w):
        for (x,y),(u,v) in zip(path,path[1:]):
            dx,dy=u-x,v-y
            edge=x,y,dx,dy,1/max(.00001,dx*dx+dy*dy),w
            reach=w+12
            for i in range(floor((min(x,u)-reach)/16),floor((max(x,u)+reach)/16)+1):
                for j in range(floor((min(y,v)-reach)/16),floor((max(y,v)+reach)/16)+1):
                    self.grid[i,j].append(edge)

    def clearance(self,x,y):
        gap=12.
        for a,b,dx,dy,f,w in self.grid.get((floor(x/16),floor(y/16)),()):
            k=max(0,min(1,((x-a)*dx+(y-b)*dy)*f))
            gap=min(gap,hypot(x-a-k*dx,y-b-k*dy)-w)
        return gap


class Groves:
    def __init__(self):
        self.grid=defaultdict(list)

    def add(self,x,y):
        self.grid[floor(x/24),floor(y/24)].append((x,y))

    def gap(self,x,y):
        i,j=floor(x/24),floor(y/24)
        return min((hypot(a-x,b-y) for u in (i-1,i,i+1) for v in (j-1,j,j+1)
                    for a,b in self.grid.get((u,v),())),default=30.)


def objects(path,prefix):
    with bpy.data.libraries.load(str(path),link=False) as (src,dst):
        dst.objects=[n for n in src.objects if n.startswith(prefix)]
    assert dst.objects, (path,prefix)
    return dst.objects


class Layout:
    def __init__(self):
        self.roads,self.walks,self.wires=Edges(),Edges(),Edges()
        self.blocked=blocked=Mask()
        self.homes=defaultdict(list)
        self.groves=Groves()
        self.added=Groves()
        self.radius={}
        self.counts=Counter()
        self.plants=[]
        self.clearance=[]
        self.margins={}
        # Use the saved geometry, including the sagged outside conductors.
        # The enclosing disk uses every vertex of the original leaf fans.
        for obj in objects(PACK/'overrides/nursery.blend','Tree '):
            key=int(obj.name.split()[1])
            verts=[tuple(v.co) for v in obj.data.vertices]
            self.radius[key]=max(hypot(x,y) for x,y,z in verts)
            # Test hanging edges as well as leaf tips. A long sloping spray
            # can cross the curb even if its lowest tip stays on the lawn.
            low=[(x,y,z) for x,y,z in verts if z<4.5 and hypot(x,y)>1]
            for e in obj.data.edges:
                a,b=[verts[k] for k in e.vertices]
                if min(a[2],b[2])>4.5:continue
                steps=int(dist(a,b)/.3)+1
                for i in range(1,steps):
                    x,y,z=(p+(q-p)*i/steps for p,q in zip(a,b))
                    if z<4.5 and hypot(x,y)>1:low.append((x,y,z))
            self.margins[key]=sorted(low,key=lambda p:p[2])
        for obj in objects(PACK/'scenes/verges.blend','Verge spans'):
            verts=[v.co[:2] for v in obj.data.vertices]
            for f in obj.data.polygons:
                line=[verts[k] for k in f.vertices]
                self.wires.line(line+[line[0]],.06)
        for obj in objects(PACK/'scenes/verges.blend','Verge mast '):
            if 'prototype' not in obj:continue
            for v in obj.data.vertices:
                x,y,z=v.co
                turn=obj.data.attributes['turn'].data[v.index].value
                self.wires.line([(x-d*sin(turn),y+d*cos(turn)) for d in (-2.77,1.41)],.25)
        for b in read('buildings')+read('additions'):
            xs,ys=zip(*b['p'])
            a,b,c,d=min(xs),min(ys),max(xs),max(ys)
            for i in range(floor((a-30)/30),floor((c+30)/30)+1):
                for j in range(floor((b-30)/30),floor((d+30)/30)+1):
                    self.homes[i,j].append((a,b,c,d))
        # Protect the porch, street furniture and parked vehicle footprints.
        for layer in [read(n) for n in ['square','landmarks','trade','life-obstacles','parks','stoops','yards','access']]+read('replacements')['active']:
            for p in layer.get('obstacles',[]):
                blocked.add(p,1.3)
        for f in read('frontage-collision'):
            blocked.add(f['p'],1.3)
        for _,x,y,*_ in read('yards')['plants']:
            blocked.add([(x,y)],1.1)
        for name in ('park','street','lake','verge'):
            for p in json.loads((PACK/(name+'-obstacles.json')).read_bytes()):
                blocked.add(p,3 if name=='verge' else 1.3)
        for entry in read('city')['spawns']+read('landmarks')['spawns']+read('stops'):
            blocked.add([entry['pose'][:2]],4.8)
        for xy in [(-33,15),(26,10.5),(-432,78.5),read('city')['start'][:2]]:
            blocked.add([xy],4.8)
        blocked.add([(-379,80),(-302,113)],1)
        # West Chestnut curb returns and new pedestrian spurs. Protect the
        # shared driveway side of the lawn even behind the concrete walk.
        for north,drives,walks in [(True,[-506,-486.8,-455.3],[-497.05,-448]),
                                   (False,[-499.9,-465.1,-447.5],[-473.6,-439.3])]:
            for group,pad in [(drives,3.38),(walks,2.13)]:
                for x in group:
                    blocked.add([(x,79),(x,106 if north else 52)],pad)
        for path in data['paths']:
            self.walks.line(path,1.45)
        for path in data['rail']:
            self.roads.line(path,6)
        for x,y,u,v,w,_ in data['aprons']:
            self.walks.line([(x/10,y/10),(u/10,v/10)],w*.05+.5)
        for kind,rings in data['covers']:
            if kind!='residential':
                blocked.add(rings[0],1.4)
        for rings in data['water']:
            blocked.add(rings[0],2)
        for r in data['roads']:
            w=ALLEY.get(r['id'],r['w'])
            self.roads.line(r['p'],w)
            for side,gap in zip((-1,1),r['walk']):
                if gap<0:continue
                wide=1.46 if gap else 3.12 if min(hypot(*p) for p in r['p'])<235 else 2.05
                axis=_shift(r['p'],side*(w+(.1*gap if gap else wide/2)))
                self.walks.line(axis,wide/2)
        for road in data['otherRoads']:
            self.roads.line(road['p'],road['w'])
        # Driveway flares and narrow entrance walks are authored separately.
        for name,prefix in [('yards','Yard approaches'),('access','Approaches'),
                            ('frontage_ground','Ground '),('library_street','Chestnut public')]:
            for obj in objects(ROOT/'scenes'/(name+'.blend'),prefix):
                mesh=obj.data
                verts=[v.co[:2] for v in mesh.vertices]
                for f in mesh.polygons:
                    if not mesh.materials[f.material_index].name.startswith('grass:'):
                        blocked.add([verts[k] for k in f.vertices],1.13)
        edits={(x,y):(u,v) for x,y,u,v in json.loads((PACK/'stem-edits.json').read_bytes())}
        for x,y,*_ in samples():
            self.groves.add(*edits.get((x,y),(x,y)))
        print('Saved tree and conductor clearances loaded',flush=True)

    def roof(self,x,y):
        return min((hypot(max(0,a-x,x-c),max(0,b-y,y-d))
                    for a,b,c,d in self.homes.get((floor(x/30),floor(y/30)),())),default=48)

    def place(self,x,y,rng,hero=False):
        x,y=round(x,3),round(y,3)
        if self.blocked.hit(x,y):return False
        if self.groves.gap(x,y)<(10 if hero else 18):return False
        if self.added.gap(x,y)<(13.8 if hero else 23.8):return False
        roof=self.roof(x,y)
        if roof>28 or roof<5.4:return False
        road,walk=self.roads.clearance(x,y),self.walks.clearance(x,y)
        if road<1.67 or walk<1.46:return False
        wire=self.wires.clearance(x,y)
        room=min(roof-1.1,wire-.44)
        if room<4.35:return False
        z=ground(x,y)
        if max(abs(ground(x+i,y+j)-z) for i,j in [(6,0),(-6,0),(0,6),(0,-6)])>.48:
            return False
        # Open-leader maples, leaning oaks and the high-forked elm. Rotate the
        # lowest branches away from the curb to keep vehicle headroom.
        species=6 if x==-437 and hero else rng.choice([6,5,2,3] if hero and room>6 else [2,3])
        width=min(room/self.radius[species],rng.uniform(.97,1.24) if hero else rng.uniform(.8,1.09))
        if width<.62:return False
        height=rng.uniform(1.08,1.29) if hero and width>.83 else rng.uniform(1.03,1.15)
        if species==3:height=max(height,1.14)
        if species==5:height=max(height,1.32)
        if species==6:height=max(height,1.17)
        for turn in range(8):
            angle=rng.uniform(0,tau)
            c,s=cos(angle)*width,sin(angle)*width
            for a,b,h in self.margins[species]:
                u=x+a*c-b*s
                v=y+a*s+b*c
                free=h*height+z-ground(u,v)
                if free<2.38 or (free<3.86 and self.roads.clearance(u,v)<.4):
                    break
            else:
                self.plants.append((species,x,y,z,width,height,angle))
                self.clearance.append((roof-width*self.radius[species],wire-width*self.radius[species],
                                       road,walk,self.groves.gap(x,y)))
                self.added.add(x,y)
                self.counts[species]+=1
                return True
        return False

    def chestnut(self):
        roads=[r for r in data['roads'] if r['name']=='W Chestnut St']
        for side,stations in CHESTNUT.items():
            for station in stations:
                rng=Random('Chestnut '+str([side,station]))
                success=False
                for shift in (0,2,-2,4,-4,6,-6,8,-8,10,-10):
                    x=station+shift
                    for road in roads:
                        for (a,b),(c,d) in zip(road['p'],road['p'][1:]):
                            if not min(a,c)<=x<max(a,c):continue
                            center=b+(x-a)*(d-b)/(c-a)
                            offsets=([6.76,6.54,7.14,12.8,13.55,15,16] if side<0
                                     else [14.61,15.35,13.84,13.1,12.6,16.2,17.9,19.5,6.52])
                            for off in offsets:
                                if self.place(x,center+side*off,rng,True):
                                    print('Chestnut',station,side,tuple(round(q,2) for q in self.plants[-1]))
                                    success=True
                                    break
                            if success:break
                        if success:break
                    if success:break
        print('Chestnut total',len(self.plants),flush=True)

    def elsewhere(self):
        for r in data['roads']:
            if r['class']!='local' or not r['name'] or r['w']<2.75 or r['w']>5.4:continue
            if r['id'] in ALLEY or r['id'] in _PARK_IDS or min(hypot(*p) for p in r['p'])<245:continue
            rng=Random('Canton shade '+r['id'])
            for x,y,dx,dy in _stations(r['p'],rng.uniform(15,36),rng.uniform(31,55),14):
                if -750<x<-235 and 53<y<105:continue
                if rng.random()<.18:continue
                sides=[(-1,r['walk'][0]),(1,r['walk'][1])]
                rng.shuffle(sides)
                done=False
                for sign,gap in sides:
                    if gap<0:continue
                    offsets=[rng.uniform(1.72,.1*gap-2.26)] if gap>=40 else []
                    offsets.append((gap*.1+3.1 if gap else 4.72)+rng.uniform(0,.79))
                    for offset in offsets:
                        d=sign*(r['w']+offset)
                        if self.place(x-d*dy,y+d*dx,rng):
                            done=True
                            break
                    if done:break
        print('City total',len(self.plants),dict(self.counts),flush=True)

    def save(self,out):
        new_scene('Canton | Residential shade')
        scene=bpy.context.scene
        scene['recipe']='atlas/author/shade.py'
        scene['authorship']='Inferred streetscape accents. Existing observation layers unchanged.'
        scene['prototype_source']='atlas/packs/canton/overrides/nursery.blend'
        obstacles=[]
        for k,x,y,z,width,height,angle in self.plants:
            instance('Tree '+str(k),x,y,z,width,width,height,angle)
            r=.44*width
            obstacles.append([[round(x+r*cos(tau*i/10),4),round(y+r*sin(tau*i/10),4)] for i in range(10)])
        plant()
        minima=[round(min(a),3) for a in zip(*self.clearance)]
        print('Minimum crown to roof, wire and stem to road, walk, previous stem', minima)
        scene['minimum_clearances_m']=json.dumps(dict(zip(['roof','wire','road','walk','existing_stem'],minima)))
        target=out/'shade.blend'
        bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
        verify(target,obstacles)
        (out/'shade-obstacles.json').write_text(json.dumps(obstacles,separators=(',',':'))+'\n')


def verify(target,obstacles,folder=None):
    """Match each collider, tree and optional GEO1 placement including rotation."""
    bpy.ops.wm.open_mainfile(filepath=str(target),use_scripts=False,load_ui=False)
    assert not bpy.data.libraries and not bpy.data.texts
    check={}
    records=defaultdict(Counter)
    if folder:
        index=json.loads((folder/'geometry.json').read_bytes())
        assert not index['pilot']
        assert index['sourceHashes']['atlas/packs/canton/scenes/shade.blend']==sha256(target.read_bytes()).hexdigest()
    for obj in bpy.context.scene.objects:
        model=obj['prototype']
        assert model.startswith('Tree ')
        for i,vertex in enumerate(obj.data.vertices):
            x,y,z=vertex.co
            assert abs(ground(x,y)-z)<.001
            sx,sz,sy,angle=(obj.data.attributes[key].data[i].value for key in ('sx','sz','sy','turn'))
            key=round(x,3),round(y,3)
            assert key not in check and sx==sy
            check[key]=sx
            if folder:
                tile=f"{floor(x/index['tile']+.5)}_{floor(y/index['tile']+.5)}"
                records[tile][model,struct.pack('<7f',x,z,-y,sx,sz,sy,angle)]+=1
    assert len(check)==len(obstacles)>0
    for ring in obstacles:
        assert len(ring)==10
        pt=tuple(round(sum(axis)/10,3) for axis in zip(*ring))
        width=check.pop(pt)
        assert all(abs(dist(pt,v)-.44*width)<.00015 for v in ring)
    assert not check
    print('Verified saved placements and trunk collision',len(obstacles))
    for tile,expected in records.items():
        asset=index['tiles'][tile]['mid']
        payload=(folder/asset['file']).read_bytes()
        assert sha256(payload).hexdigest()==asset['sha256']
        body=gzip.decompress(payload)
        magic,tris,batches,points=struct.unpack_from('<4sIII',body)
        assert magic==b'GEO1'
        offset=16+32*batches+40*tris
        actual=Counter()
        for name,n in asset['instances'].items():
            if name.startswith('Tree '):
                for j in range(offset,offset+n*28,28):
                    record=name,body[j:j+28]
                    if record in expected:actual[record]+=1
            offset+=n*28
        assert offset==len(body) and actual==expected,tile
    if folder:print('Confirmed every shade tree in',len(records),'compiled cells')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    mode=p.add_mutually_exclusive_group(required=True)
    mode.add_argument('--output',type=Path)
    mode.add_argument('--verify',action='store_true')
    p.add_argument('--geometry',type=Path)
    args=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    if bpy.app.version!=(5,3,1) or bpy.context.preferences.filepaths.use_scripts_auto_execute:
        raise RuntimeError('Require Blender 5.3.1 and -Y')
    if args.verify:
        verify(PACK/'scenes/shade.blend',json.loads((PACK/'shade-obstacles.json').read_bytes()),args.geometry)
    else:
        if args.geometry:p.error('--geometry requires --verify')
        out=args.output.resolve()
        if any((out/n).exists() for n in ('shade.blend','shade-obstacles.json')):
            raise FileExistsError('Choose a new output directory to preserve edits')
        out.mkdir(exist_ok=True,parents=True)
        layout=Layout()
        layout.chestnut()
        layout.elsewhere()
        layout.save(out)
