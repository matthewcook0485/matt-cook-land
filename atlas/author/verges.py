"""Canton verge detail. Author once from the saved approach meshes and road centerlines."""
from pathlib import Path
from collections import Counter, defaultdict
from math import atan2, ceil, cos, dist, floor, hypot, pi, sin, tau
from random import Random
import bpy
import argparse
import json
import sys

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE),str(HERE.parents[1]/'author')]
from kit import Mesh, Tiles, instance, plant
from land import ROOT, data, ground, _shift, _trim, _PARK_IDS, ALLEY, OWNED, LIBRARY_SIDE, drape
from access import Strip, segments
from streets import new_scene, check_scene, read

PACK = HERE.parent/'packs/canton'
IRON, EDGE = 'metal:3f4545','metal:878578'
CEDAR, TIE = 'wood:805a40','metal:272929'
SHADES = ['concrete:b4aa94','concrete:aaa18f','concrete:b6aa91','concrete:a8a293']
IMPORTANT = {'W Chestnut St','E Chestnut St','W Elm St','E Elm St','W Pine St','W Spruce St',
             'S 1st Ave','N 3rd Ave','N 4th Ave','E Ash St','N Ave B','S 4th Ave'}
counts = Counter()


class Mask:
    """Conservative 2-D reservations. Extra clearance is preferable to clipping a path."""
    def __init__(self):
        self.cells = defaultdict(list)

    def add(self,ring,pad=0):
        xs,ys=zip(*ring)
        a,b,c,d=min(xs)-pad,min(ys)-pad,max(xs)+pad,max(ys)+pad
        for i in range(floor(a/8),floor(c/8)+1):
            for j in range(floor(b/8),floor(d/8)+1):
                self.cells[i,j].append((a,b,c,d))

    def hit(self,x,y):
        return any(a<=x<=c and b<=y<=d for a,b,c,d in self.cells.get((floor(x/8),floor(y/8)),()))


def occupied():
    paved, solid, roof = Mask(), Mask(), Mask()
    # Read only published meshes. Yard approaches include the narrow curb
    # tongues that would be lost by looking at street centerlines alone.
    for scene,prefix in [('yards','Yard approaches'),('frontage_ground','Ground '),
                         ('access','Approaches'),('library_street','Chestnut public')]:
        path = ROOT/'scenes'/(scene+'.blend')
        with bpy.data.libraries.load(str(path),link=False) as (src,dst):
            dst.objects = [n for n in src.objects if n.startswith(prefix)]
        for obj in dst.objects:
            if max(abs(k) for k in obj.get('tile',[0,0])) > 10:
                continue
            mesh=obj.data
            verts=[v.co[:2] for v in mesh.vertices]
            for f in mesh.polygons:
                if mesh.materials[f.material_index].name.startswith('grass:'):
                    continue
                paved.add([verts[k] for k in f.vertices],.46)
    for x,y,u,v,w,_ in data['aprons']:
        line=Strip((x/10,y/10),(u/10,v/10))
        paved.add(line.region(-.6,line.length+.6,w/10+1),.3)
    for path in data['paths']:
        for r in segments(path,2.2):
            paved.add(r,.4)
    for kind,rings in data['covers']:
        if kind=='parking':
            paved.add(rings[0],.3)
    for b in read('buildings')+read('additions'):
        roof.add(b['p'],1.55)
    for name in ['stoops','yards','life-obstacles','parks','landmarks','trade']:
        for p in read(name).get('obstacles',[]):
            solid.add(p,.75)
    for name in ['park-obstacles','street-obstacles']:
        for p in json.loads((PACK/(name+'.json')).read_bytes()):
            solid.add(p,.75)
    for x in read('frontage-collision'):
        solid.add(x['p'],.7)
    # The two stem buffers contain decimetre pairs in steps of two.
    import struct
    stems=(ROOT/'life-stems.bin').read_bytes()
    crowns=(ROOT/'life-crowns.bin').read_bytes()
    n,m=struct.unpack_from('<II',crowns,4)
    edits=json.loads((PACK/'stem-edits.json').read_bytes())
    offset=12+4*(n+m)
    for j in range(n+m):
        if not struct.unpack_from('<I',crowns,12+j*4)[0]:
            continue
        x,y=struct.unpack_from('<hh',stems if j<n else crowns,4*j if j<n else offset+4*(j-n))
        if max(abs(x),abs(y))<11000:
            solid.add([(.2*x,.2*y)],1.52)
    for _,_,x,y in edits:
        solid.add([(x,y)],1.52)
    for r in data['roads']:
        w=ALLEY.get(r['id'],r['w'])
        # Short sampled disks avoid wide diagonal AABBs at road crossings.
        for a,b in zip(r['p'],r['p'][1:]):
            n=max(1,ceil(dist(a,b)/1.25))
            for j in range(n+1):
                p=(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n)
                solid.add([p],w+.36)
        urban=min(hypot(*p) for p in r['p'])<235
        for side,walk in zip((-1,1),r['walk']):
            if walk<0:
                continue
            width=1.46 if walk else 3.12 if urban else 2.05
            axis=_shift(r['p'],side*(w+(walk*.1 if walk else width/2)))
            for p in segments(axis,width):
                solid.add(p,.4)
    for q in read('city')['spawns']+read('landmarks')['spawns']+read('stops'):
        solid.add([q['pose'][:2]],2.4)
    for p in data['rail']:
        for r in segments(p,6):
            solid.add(r,1.2)
    return paved,solid,roof


def register(m):
    o=m.finish()
    o['model']=o.name
    o['purpose']='Verge detail, scale in metres. Local -Y faces the street.'


def power(k):
    """Octagonal timber at street scale with paired braces and porcelain stacks."""
    m=Mesh('Verge mast '+str(k))
    spoke=lambda j: (cos(tau*j/9),sin(tau*j/9))
    for j in range(9):
        def p(i,z,r):
            x,y=spoke(i)
            return x*r,y*r,z
        m.face([p(j,-.28,.189),p(j+1,-.28,.189),p(j+1,10.65,.112),p(j,10.65,.112)],
               ['wood:6c4c36','wood:71553e','wood:82614b','wood:8c6847'][(j+2*k)%4])
    m.face([p(j,10.65,.112) for j in range(9)],'wood:aa8d68')
    m.cyl(0,0,.21,.196,.56,'wood:493b30',9)
    for z in (1.78,6.55,8.96,10.24):
        m.cyl(0,0,z,.19-z*.006,.059,IRON,9)
    m.box(0,-.182,1.46,.115,.022,.26,'metal:d2aa46')
    for z in (1.4,1.48,1.54):
        m.box(0,-.198,z,.069,.014,.018,IRON)
    m.box(.14,0,10.06,.16,2.74,.184,CEDAR)
    for sign in (-1,1):
        m.beam((.12,.08*sign,9.23),(.16,sign*.94,9.99),.043,EDGE,4)
        m.cyl(.14,sign*1.175,10.25,.042,.26,IRON,6)
        for z,r in ((10.245,.096),(10.34,.076),(10.41,.06)):
            m.cyl(.14,sign*1.175,z,r,.086,'glass:6e8c81',6)
    m.cyl(0,0,10.79,.055,.29,EDGE,6)
    for z in (10.74,10.86):
        m.cyl(0,0,z,.098,.095,'metal:b6bda6',6)
    m.box(0,-.19,6.55,.14,.18,.26,IRON)
    if k==1:
        # Enamel transformer, cooling ribs, bushings and a drip loop.
        m.box(0,.28,8.38,.24,.4,.59,IRON)
        m.cyl(0,.48,8.34,.314,1.001,'metal:a6aba2',12)
        for z in (7.85,7.92,8.75,8.84):
            m.cyl(0,.48,z,.34,.043,'metal:727a78',12)
        for x in (-.126,.126):
            m.cyl(x,.48,8.98,.071,.26,'metal:554a3a',7)
        for a,b in zip([(0,.49,9.08),(.07,.63,9.41),(.12,1.18,9.84)],
                       [(.07,.63,9.41),(.12,1.18,9.84),(.14,1.175,10.38)]):
            m.beam(a,b,.024,TIE,4)
    if k!=0:
        path=[(0,-.09,7.24),(0,-.73,7.71),(0,-1.55,8.06),(0,-2.24,8.09)]
        for a,b in zip(path,path[1:]):
            m.beam(a,b,.055,'metal:93958b',6)
        m.beam((0,-.12,6.88),path[2],.032,IRON,5)
        m.box(0,-2.43,8.12,.42,.78,.105,'metal:848981')
        m.box(0,-2.48,8.012,.346,.62,.13,'light:ffdc94')
        m.cyl(0,-2.18,8.24,.05,.112,IRON,6)
    register(m)


def nursery():
    for k in range(3):
        power(k)
    for k in range(2):
        rng=Random(811+k)
        m=Mesh('Street drift '+str(k))
        for j in range(17):
            x,y=rng.uniform(-.97,.97),rng.uniform(-.105,.105)
            a=rng.uniform(-pi,pi)
            w=rng.uniform(.031,.068)
            color=rng.choice(['#c88837','#ad5e2d','#bf963d','#d8a54e','#94653b','#807047'])
            pts=[(x+w*(u*cos(a)-v*sin(a)),y+w*(u*sin(a)+v*cos(a)),.002*j% .009 + z)
                 for u,v,z in [(-1,0,0),(-.25,-.66,.012),(.9,.03,.003),(.15,.68,.005)]]
            m.face(pts,color)
        register(m)
    m=Mesh('Street meadow')
    rng=Random(811)
    for j in range(28):
        x,y=rng.uniform(-.38,.38),rng.uniform(-.1,.1)
        w,h=rng.uniform(.019,.04),rng.uniform(.074,.181)
        a=rng.random()*tau
        u,v=w*cos(a),w*sin(a)
        m.face([(x-u,y-v,-.026),(x+u,y+v,-.026),
                (x+v*2,y-u*2,h)],rng.choice(['#7f8944','#657338','#afa558','#969b4e']))
    register(m)


def cable(t,a,b,height,off,sag):
    def end(q):
        x,y,z,turn=q
        along=.14 if abs(off)>1 else 0
        return x-sin(turn)*off+cos(turn)*along,y+cos(turn)*off+sin(turn)*along,z+height
    x,y,z=end(a)
    u,v,w=end(b)
    length=hypot(u-x,v-y)
    thick=.021 if height>8 else .033
    dx,dy=(u-x)*thick/length,(v-y)*thick/length
    n=max(3,round(length/7.2))
    def point(i):
        f=i/n
        return x+(u-x)*f,y+(v-y)*f,z+(w-z)*f-4*f*(1-f)*sag
    for j in range(n):
        p,q=point(j),point(j+1)
        for vec in ((-dy,dx,0),(0,0,thick)):
            pts=[tuple(c+d*sign for c,d in zip(vertex,vec)) for vertex,sign in [(p,-1),(q,-1),(q,1),(p,1)]]
            t.at(*p[:2]).face(pts,'metal:343233')
        assert min(r[2]-ground(*r[:2]) for r in (p,q))>4.6


def curb(t,a,b,n0,n1,top0,top1,shade):
    # Chamfer catches the grazing sun, darker aggregate at the vertical face.
    def profile(o,n,h):
        return [(o[0]+n[0]*w,o[1]+n[1]*w,ground(o[0]+n[0]*w,o[1]+n[1]*w)+height)
                for w,height in [(-.285,.033),(-.012,.039),(.012,h-.031),(.043,h),(.218,h),(.219,-.011)]]
    first,last=profile(a,n0,top0),profile(b,n1,top1)
    colors=('concrete:908777','concrete:847866','concrete:c3b9a5',shade,'concrete:847f73')
    for i,c in enumerate(colors):
        pts=[first[i],last[i],last[i+1],first[i+1]]
        if (b[0]-a[0])*n0[1]-(b[1]-a[1])*n0[0]<0:
            pts.reverse()
        t.at(*a).face(pts,c)
    counts['curbPieces']+=1


def inlet(t,line,u,sign):
    def plane(v,w,d,z,color):
        drape(t,[line.point(u+x,sign*(v+y)) for x,y in ((-w,-d),(w,-d),(w,d),(-w,d))],z,color)
    plane(-.3,.564,.267,.044,'concrete:746954')
    plane(-.3,.496,.241,.052,'metal:28282a')
    for j in range(-5,6):
        drape(t,[line.point(u+j*.085+x,sign*y) for x,y in ((-.017,-.528),(.017,-.528),(.017,-.07),(-.017,-.07))],
              .064,'metal:777363')
    plane(-.3,.477,.015,.071,'metal:635a52')
    counts['inlets']+=1


def corners(roads,t,paved):
    """Round a pair of compatible detached verges at a surveyed graph node."""
    caps={}
    candidates=defaultdict(list)
    for r in roads:
        for flip,node in enumerate((r['a'],r['b'])):
            a,b=(r['p'][::-1] if flip else r['p'])[:2]
            if dist(a,b)<7:
                continue
            phi=atan2(b[1]-a[1],b[0]-a[0])%tau
            candidates[node].append((phi,r,flip,a))
    for sides in candidates.values():
        sides.sort(key=lambda o:o[0])
        for (u,r,j,p),(v,s,k,q) in zip(sides,sides[1:]+sides[:1]):
            delta=(v-u)%tau
            if not 1.25<delta<1.88 or dist(p,q)>.08 or r['name']==s['name']:
                continue
            a,b=1-2*j,2*k-1
            g=min(r['walk'][1-j],s['walk'][k])
            if g<20 or not (eligible(r,a) and eligible(s,b)):
                continue
            ra,rb=r['w'],s['w']
            x=(rb+ra*cos(delta))/sin(delta)
            y=(ra+rb*cos(delta))/sin(delta)
            radius=min(3.35,.1*g-.38)
            step=radius*cos(delta/2)/sin(delta/2)
            if min(x,y)<1.1 or max(x,y)+step>10:
                continue
            o=(p[0]+x*cos(u)-ra*sin(u),p[1]+x*sin(u)+ra*cos(u))
            h=(o[0]+step*cos(u)-radius*sin(u),o[1]+step*sin(u)+radius*cos(u))
            arc=[]
            for i in range(8):
                phi=u+pi/2+(delta-pi)*i/7
                n=(cos(phi),sin(phi))
                pos=(h[0]-n[0]*radius,h[1]-n[1]*radius)
                arc.append((pos,n))
            if any(paved.hit(*pt) for pt,_ in arc):
                continue
            caps[r['id'],a,j]=x+step
            caps[s['id'],b,k]=y+step
            for (f,m),(l,n) in zip(arc,arc[1:]):
                drape(t,[o,f,l],.028,'asphalt:575655')
                curb(t,f,l,m,n,.144,.144,SHADES[1])
            counts['returns']+=1
    return caps


def eligible(r,side):
    return (r['walk'][(1+side)//2]>=0 and side not in OWNED.get(r['id'],[])
            and (r['id'],side)!=LIBRARY_SIDE)


def approaches(roads,paved):
    t=Tiles('Verge castings')
    caps=corners(roads,t,paved)
    for r in roads:
        key=r['id']
        rng=Random('gutter '+key)
        urban=min(hypot(*p) for p in r['p'])<235
        for sign,walk in zip((-1,1),r['walk']):
            if not eligible(r,sign):
                continue
            edge=_shift(r['p'],sign*r['w'])
            limit=[caps.get((key,sign,k),8.7) for k in (0,1)]
            p=_trim(edge,*limit)
            spacing=rng.uniform(10,31)
            for a,b in zip(p,p[1:]):
                if dist(a,b)<.17:
                    continue
                line=Strip(a,b)
                normal=-sign*line.dy,sign*line.dx
                angle=atan2(line.dy,line.dx)
                length=line.length
                n=ceil(length/.64)
                step=length/n
                # Preserve the whole driveway, including the lower edge of a flare.
                width=(3.12 if urban else 2.05)
                def blocked(u):
                    return any(paved.hit(*line.point(u,sign*v)) for v in
                               ((.12,.65) if walk else (.16,width+.27)))
                valid=[not blocked((i+.5)*step) for i in range(n)]
                i=0
                while i<n:
                    if not valid[i]:
                        i+=1
                        continue
                    start=i
                    while i<n and valid[i]:
                        i+=1
                    left,right=start*step,i*step
                    if right-left<1.15:
                        continue
                    height=.159 if urban else .143
                    low=.12 if urban else .073
                    stations=[(left,low if start else height)]
                    if start:
                        stations.append((left+.47,height))
                    end=right-(.47 if i<n else 0)
                    parts=ceil((end-stations[-1][0])/3.98)
                    stations+=[(stations[-1][0]+(end-stations[-1][0])*j/parts,height) for j in range(1,parts+1)]
                    if i<n:
                        stations.append((right,low))
                    for (s,h),(e,l) in zip(stations,stations[1:]):
                        if e-s<.03:
                            continue
                        curb(t,line.point(s),line.point(e),normal,normal,h,l,rng.choice(SHADES))
                        counts['metres']+=e-s
                        if e-s<2.6:
                            continue
                        mid=(e+s)*.5
                        if walk and spacing<0:
                            inlet(t,line,mid,sign)
                            spacing+=rng.uniform(49,88)
                        elif rng.random()<.32:
                            x,y=line.point(mid,sign*(-.411 if walk else -.64))
                            instance('Street drift '+str(rng.randrange(2)),x,y,ground(x,y)+.041,
                                     rng.uniform(.82,1.24),1,1,angle)
                            counts['drifts']+=1
                        if walk>17 and rng.random()<.74:
                            x,y=line.point(mid,sign*rng.uniform(.46,min(1.17,walk*.1-.95)))
                            if not paved.hit(x,y):
                                instance('Street meadow',x,y,ground(x,y)+.014,rng.uniform(.85,1.7),
                                         1,rng.uniform(.59,1.02),angle)
                                counts['tufts']+=1
                    spacing-=right-left
    t.finish()


def service(roads,paved,solid,roof):
    spans=Tiles('Verge spans')
    from land import _stations
    poles=[]
    junction=defaultdict(list)
    wires=set()
    def join(a,b):
        first,second=poles[a],poles[b]
        key=tuple(sorted((a,b)))
        length=dist(first[:2],second[:2])
        if not 15<=length<63 or key in wires or cos(first[3]-second[3])<.82:
            return
        if abs(first[2]-second[2])>3.4:
            return
        for j in range(1,ceil(length)):
            s=j/ceil(length)
            if roof.hit(first[0]*(1-s)+second[0]*s,first[1]*(1-s)+second[1]*s):
                return
        for h,off,sag in [(10.9,0,.78),(10.42,1.175,.72),(10.42,-1.175,.72),(6.55,-.22,.47)]:
            cable(spans,first,second,h,off,sag*length/42)
        wires.add(key)
    for r in roads:
        p=r['p']
        length=sum(dist(a,b) for a,b in zip(p,p[1:]))
        if length<29:
            continue
        u,v=p[-1][0]-p[0][0],p[-1][1]-p[0][1]
        side=1 if (u if abs(u)>abs(v) else -v)>0 else -1
        if r['walk'][(1+side)//2]<0:
            side=-side
        gap=r['walk'][(1+side)//2]
        urban=min(hypot(*q) for q in p)<235
        if gap>18:
            offset=min(1.43,(gap*.1-.73)*.53)
        else:
            offset=(3.12 if urban else 2.05)+.73 if not gap else gap*.1+1.39
        last=None
        for start in range(0,round(length-15),38):
            for adjust in (0,-3,3,6,-6,9,12,15):
                d=start+16+adjust
                if d<11 or d>length-10:
                    continue
                x,y,c,s=next(_stations(p,d,10000))
                x-=side*s*(r['w']+offset)
                y+=side*c*(r['w']+offset)
                if (solid.hit(x,y) or roof.hit(x,y) or paved.hit(x,y)
                        or min(abs(x+324),abs(x+353))<8 and abs(y-89)<17
                        or any(paved.hit(x+.35*i*c,y+.35*i*s) for i in (-1,1))):
                    continue
                turn=atan2(s*side,c*side)
                pos=x,y,ground(x,y),turn
                idx=len(poles)
                poles.append(pos)
                solid.add([(x,y)],9.4)
                if last is not None:
                    join(last,idx)
                last=idx
                for node,dist_to_end in ((r['a'],d),(r['b'],length-d)):
                    if dist_to_end<35:
                        junction[r['name'],node].append(idx)
                break
    for nodes in junction.values():
        if len(nodes)==2:
            join(*nodes)
    active=sorted({j for k in wires for j in k})
    obstacles=[]
    for counter,idx in enumerate(active):
        x,y,z,turn=poles[idx]
        k=(1,0,2,0,0,2,0)[counter%7]
        instance('Verge mast '+str(k),x,y,z,1,1,1,turn)
        obstacles.append([[round(x+.211*cos(i*tau/8),4),round(y+.211*sin(i*tau/8),4)] for i in range(8)])
        if abs(y-80)<13 and -850<x<-120:
            counts['ChestnutPoles']+=1
            print('Chestnut',tuple(round(q,3) for q in (x,y,turn)),k,flush=True)
    counts['poles']=len(active)
    counts['spans']=len(wires)
    spans.finish()
    return obstacles


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--output',type=Path,required=True)
    args=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
    if bpy.app.version!=(5,3,1) or bpy.context.preferences.filepaths.use_scripts_auto_execute:
        raise RuntimeError('Require Blender 5.3.1 with -Y')
    dest=args.output.resolve()
    dest.mkdir(exist_ok=True,parents=True)
    target=dest/'verges.blend'
    if target.exists() or (dest/'verge-obstacles.json').exists():
        raise FileExistsError('Use an empty directory to preserve manual edits')
    blocked=occupied()
    new_scene('Canton | Curbs and overhead service')
    scene=bpy.context.scene
    scene['recipe']='atlas/author/verges.py'
    scene['authorship']='Original inferred scenery. No surveyed utility locations.'
    roads=[]
    for r in data['roads']:
        low=min(hypot(*p) for p in r['p'])
        if not r['name'] or max(r['walk'])<0 or r['id'] in ALLEY or r['id'] in _PARK_IDS or r['w']<2.65:
            continue
        if low<142 or low>(1630 if r['name'] in IMPORTANT else 825 if max(r['walk'])>0 else 470):
            continue
        roads.append(r)
    print('Verge corridors',len(roads),flush=True)
    nursery()
    approaches(roads,blocked[0])
    obstacles=service(roads,*blocked)
    plant()
    counts['metres']=round(counts['metres'])
    scene['audit']=json.dumps(counts,sort_keys=True)
    print('Summary',dict(counts),check_scene(),flush=True)
    assert len(obstacles)==424 and counts['ChestnutPoles']>=3 and counts['returns'] and counts['inlets']
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(target),load_ui=False,use_scripts=False)
    print('Verified',check_scene(),flush=True)
    (dest/'verge-obstacles.json').write_text(json.dumps(obstacles,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
