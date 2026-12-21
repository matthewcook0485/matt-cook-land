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


def curb(t,a,b,n0,n1,top0,top1,shade,detail=False):
    # Chamfer catches the grazing sun, darker aggregate at the vertical face.
    def profile(o,n,h):
        lip=[(-.461,.033),(-.399,.034),(-.154,.035),(-.078,.037)] if detail else [(-.285,.033),(-.074,.037)]
        shape=lip+[(-.012,.039),(.012,max(.041,h-.031)),(.043,h),(.218,h),(.219,-.011)]
        return [(o[0]+n[0]*w,o[1]+n[1]*w,ground(o[0]+n[0]*w,o[1]+n[1]*w)+height)
                for w,height in shape]
    first,last=profile(a,n0,top0),profile(b,n1,top1)
    lip=['asphalt:48423b','concrete:a89c87','concrete:978974'] if detail else ['concrete:908777']
    colors=lip+['concrete:655948','concrete:847866','concrete:c3b9a5',shade,'concrete:847f73']
    for i,c in enumerate(colors):
        pts=[first[i],last[i],last[i+1],first[i+1]]
        if (b[0]-a[0])*n0[1]-(b[1]-a[1])*n0[0]<0:
            pts.reverse()
        t.at(*a).face(pts,c)
    counts['curbPieces']+=1


def inlet(t,line,u,sign,detail=False):
    def plane(v,w,d,z,color):
        drape(t,[line.point(u+x,sign*(v+y)) for x,y in ((-w,-d),(w,-d),(w,d),(-w,d))],z,color)
    # Iron grating and the dark slot behind the dropped gutter opening.
    plane(-.344,.733,.326,.045,'concrete:736853')
    plane(-.344,.654,.293,.052,'metal:4f4840')
    plane(-.344,.585,.249,.059,'metal:212123')
    for j in range(-5,6):
        drape(t,[line.point(u+j*.103+x,sign*y) for x,y in ((-.019,-.599),(.019,-.599),(.019,-.087),(-.019,-.087))],
              .067,'metal:857865')
    plane(-.343,.597,.022,.074,'metal:5d5750')
    if detail:
        plane(-.052,.584,.038,.081,'metal:34312c')
        for v in (-.611,.611):
            for w in (-.124,-.554):
                anchor=line.point(u+v,sign*w)
                t.at(*anchor).cyl(*anchor,ground(*anchor)+.063,.021,.023,'metal:ad9e80',6)
        def throat(hw,d,base,h,col):
            q=[line.point(u+x,sign*d) for x in (-hw,hw)]
            bottom=[(*p,ground(*p)+base) for p in q]
            top=[(*p,ground(*p)+h) for p in q]
            face=[*bottom,*top[::-1]]
            t.at(*q[0]).face(face if sign>0 else face[::-1],col)
        throat(.618,-.018,.045,.137,'metal:514938')
        throat(.554,-.024,.057,.121,'metal:232320')
        throat(.619,-.027,.121,.139,'metal:85785f')
        plane(.082,.628,.107,.158,'metal:605745')
        for side in (-1,1):
            x,y=line.point(u+side*.98,sign*(-.233))
            instance('Street drift '+str((side+1)//2),x,y,ground(x,y)+.082,
                     .545,1.58,1,atan2(line.dy,line.dx))
            counts['drifts']+=1
    counts['inlets']+=1


# Eastings and widths in the saved local frame. "existing" entries use the
# drive ends in land.json or a saved walkway tongue in access.blend. The six
# additional residential driveways are artistic inferences within open gaps.
CHESTNUT = {
    1:[(-506,3.24,'poured'),(-497.05,1.16,'path'),(-486.8,3.02,'twin'),
       (-455.3,2.96,'bitumen'),(-448,1.21,'path'),(-437.1,3.7,'existing')],
    -1:[(-499.9,3.21,'bitumen'),(-473.6,1.12,'path'),(-465.1,3.73,'poured'),
        (-454.05,1.48,'existing'),(-447.5,3.12,'poured'),(-439.3,1.19,'path'),
        (-394.4,6.2,'existing')]
}


def chestnut(t,r,sign):
    """Splayed mouths, cut-down lips and visible reveals at the detached walks."""
    from library_street import LIMITS
    from land import _side
    walk=r['walk'][(sign+1)//2]/10
    near,back=walk-.73,walk+.73
    rng=Random(535+sign)
    path=_trim(r['p'],6.5,6.5)
    edge=_shift(path,sign*r['w'])
    lower,upper=-525.6,LIMITS[0] if sign>0 else -303.6

    def xy(x,d):
        # Drape each easting at the local offset of the mitered sidewalk.
        trace=_shift(path,sign*(r['w']+d))
        for (a,b),(c,e) in zip(trace,trace[1:]):
            if a<=x<=c:
                return (x,b+(e-b)*(x-a)/(c-a))
        raise ValueError((x,d))

    def mark(a,b,u,v,z,c):
        drape(t,[xy(a,u),xy(b,u),xy(b,v),xy(a,v)],z,c)

    def ground_edge(a,b,depth):
        _side(t,[xy(a,depth),xy(b,depth)],.047,.002,'concrete:766c5a')

    # Work around the actual public library tie rather than reserving every
    # metre of its road graph link. The separate library scene owns x >= -384
    # on the north side through -306.1, including its fitted drive spacing.
    ramps=[]
    for x,width,kind in CHESTNUT[sign]:
        half=width/2
        flare=1.27 if width>=2.5 else .47
        ramps.append((x-half-flare,x+half+flare))
        counts['ChestnutCuts']+=1
        asphalt=kind=='bitumen'
        base='asphalt:656362' if asphalt else rng.choice(
            ['concrete:c4bbae','concrete:bcb3a1','concrete:b4aea2','concrete:beb6ab'])
        weather='asphalt:5b5b59' if asphalt else 'concrete:a8a190'
        edge_mat='asphalt:4b4946' if asphalt else 'concrete:8f8676'
        if kind!='existing':
            # Continue new apron across the grass only. Keep the saved walk
            # continuous, including its original 56 mm level at both reveals.
            mark(x-half,x+half,.1,near,.047,base)
            if width>2.5:
                counts['inferredDrives']+=1
                # Vary the independent paving panels and lawn drive finishes.
                stop=back+rng.uniform(11.3,13.2)
                if kind=='twin':
                    mark(x-half,x+half,back,back+1.4,.047,base)
                    for k in (-1,1):
                        mark(x+k*.862-.361,x+k*.862+.361,back+1.4,stop,.047,base)
                        for y in (4.8,8.7):
                            mark(x+k*.862-.361,x+k*.862+.361,back+y,back+y+.033,.054,edge_mat)
                else:
                    for a,b in ((.12,near),(back,stop)):
                        if a==back:
                            mark(x-half,x+half,a,b,.047,base)
                        # A partly worn-in pair of tire paths.
                        for k in (-1,1):
                            lane=x+k*.874
                            mark(lane-.118,lane+.133,a+.132,b-.112,.051,weather)
                        if not asphalt:
                            mark(x-.014,x+.014,a,b,.056,edge_mat)
                            joints=max(2,round((b-a)/3.05))
                            for j in range(1,joints):
                                y=a+(b-a)*j/joints
                                mark(x-half,x+half,y,y+.034,.058,edge_mat)
                    ground_edge(x-half,x+half,stop)
                    for k in (-1,1):
                        _side(t,[xy(x+k*half,back),xy(x+k*half,stop)],.047,.002,edge_mat)
            else:
                for j in (1,2):
                    mark(x-half,x+half,near*j/3,near*j/3+.026,.056,edge_mat)
        else:
            # The land layer has unflared paving at 23 mm. Connect the saved
            # strip without covering the sidewalk or its existing approach.
            mark(x-half,x+half,.06,.72,.049,'concrete:b2a997')
            # Blend slight differences between the saved orthophoto bearing
            # and the direction of the street normal underneath the cheek.
            for k in (-1,1):
                side=x+k*half
                mark(side-.128,side+.128,.41,1.97,.042,'concrete:b3aa98')
        for k in (-1,1):
            # Curved approach cheek and narrow, darker tooling along its rim.
            stations=[(.105,1),(.31,.7),(.66,.39),(1.04,.18),(1.58,.04),(1.99,0)]
            points=[xy(x+k*(half+f*flare),d) for d,f in stations]
            _side(t,points,.047,.001,edge_mat)
            for (a,f),(b,g) in zip(stations,stations[1:]):
                side=x+k*half
                a1,b1=side+k*f*flare,side+k*g*flare
                cheek=[xy(side,a),xy(a1,a),xy(b1,b)]
                if g:
                    cheek.append(xy(side,b))
                drape(t,cheek,.047,base)
                drape(t,[xy(a1,a),xy(a1-k*.057,a),xy(b1-k*.057,b),xy(b1,b)],.053,edge_mat)
        mark(x-half-flare*.92,x+half+flare*.92,.216,.254,.059,edge_mat)

    drains=[-516,-481.7,-444.28,-401] if sign>0 else [-520.2,-486.5,-434,-383.1,-339]
    points={lower,upper}
    points.update(x for x,y in edge if lower<x<upper)
    for a,b in ramps:
        points.update([a-.91,a,b,b+.91])
    for d in drains:
        points.update([d-.81,d+.81])
    ordered=sorted(points)
    assert min(ordered)==lower and max(ordered)==upper

    def height(x):
        f=min([max(a-x,x-b,0)/.91 for a,b in ramps]+[1])
        if sign==1:
            f=min(f,(upper-x)/1.01)
        return .068+.083*f

    for a,b in zip(ordered,ordered[1:]):
        n=max(1,ceil((b-a)/3.38))
        for i in range(n):
            x=a+(b-a)*i/n
            y=a+(b-a)*(i+1)/n
            if y-x<.012:
                continue
            u=(x+y)*.5
            normal=(0,sign)
            one,two=height(x),height(y)
            shade=rng.choice(SHADES)
            curb(t,xy(x,0),xy(y,0),normal,normal,one,two,shade,detail=True)
            counts['metres']+=y-x
            # Scored cap, thin seal at the asphalt and a warmer soil line.
            if y-x>.34:
                mid=min(x+.033,y)
                pts=[(*xy(v,d),ground(*xy(v,d))+height(v)+.003)
                     for v,d in ((x,.043),(mid,.043),(mid,.216),(x,.216))]
                t.at(*pts[0][:2]).face(pts if sign>0 else pts[::-1],'concrete:766655')
                mark(x,mid,-.387,-.015,.045,'concrete:6e6355')
            if min(one,two)<.14 or y-x<.93:
                continue
            mark(x,y,.219,.34,.01,'grass:636329')
            # Dark-to-light contact and rain stains fluctuate between panels.
            if rng.random()<.76:
                start=rng.uniform(.06,.34)
                depth=rng.uniform(.128,.255)
                drape(t,[xy(x+start,-.066),xy(u,-depth),xy(y-.15,-.082),
                         xy(y-.14,-.01),xy(x+start,-.01)],.044,'concrete:857862')
            if any(abs(u-d)<.95 for d in drains):
                continue
            angle=atan2(xy(y,0)[1]-xy(x,0)[1],y-x)
            for j in range(2):
                pos=x+(y-x)*rng.uniform(.11,.86)
                px,py=xy(pos,rng.uniform(.41,.93))
                instance('Street meadow',px,py,ground(px,py)+.009,rng.uniform(.58,1.71),
                         1,rng.uniform(.49,.85),angle)
                counts['tufts']+=1
            if rng.random()<.82:
                px,py=xy(u,-rng.uniform(.185,.414))
                instance('Street drift '+str(rng.randrange(2)),px,py,ground(px,py)+.053,
                         rng.uniform(.68,1.37),1,1,angle)
                counts['drifts']+=1
    for d in drains:
        assert height(d)>.148
        inlet(t,Strip(xy(d-1,0),xy(d+1,0)),1,sign,detail=True)
        counts['ChestnutInlets']+=1
    # Match the detached walk's otherwise absent front/rear reveals north
    # of this block, stopping exactly at the saved library street boundary.
    if sign>0:
        for depth in (near,back):
            q=_shift(path,sign*(r['w']+depth))
            trace=[xy(lower,depth),*(p for p in q if lower<p[0]<upper),xy(upper,depth)]
            _side(t,trace,.056,0,'concrete:847f72')
    # Stagger sidewalk slabs between opposite verges. Concentrate darker
    # repair seams near crossings and break up the occasional older panel.
    spacing=1.84 if sign>0 else 1.76
    for i in range(1,round((upper-lower)/spacing)):
        x=lower+spacing*i
        joints='concrete:817761' if i%5==0 else 'concrete:97907e'
        mark(x,x+.028,near+.01,back-.01,.062,joints)
        if i%9==2:
            points=[(x+.03,near+.41),(x+.22,near+.64),(x+.53,near+.74),
                    (x+.46,near+.91),(x+.88,back-.34),(x+.94,back)]
            for (a,b),(c,d) in zip(points,points[1:]):
                drape(t,[xy(a,b),xy(c,d),xy(c+.017,d),xy(a+.017,b)],.061,'concrete:88836f')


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
            if key==LIBRARY_SIDE[0]:
                chestnut(t,r,sign)
                continue
            if not eligible(r,sign):
                continue
            edge=_shift(r['p'],sign*r['w'])
            limit=[caps.get((key,sign,k),8.7) for k in (0,1)]
            p=_trim(edge,*limit)
            spacing=rng.uniform(6,21)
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
                spacing-=length*.48
                i=0
                while i<n:
                    if not valid[i]:
                        start=i
                        while i<n and not valid[i]:
                            i+=1
                        # Bridge narrow detached driveway and walk openings
                        # at a lowered grade. Never cross wide custom paving.
                        if walk>16 and start and i<n and (i-start)*step<=8.25:
                            a0,b0=start*step,i*step
                            height=.12 if urban else .073
                            pieces=ceil((b0-a0)/3.2)
                            for j in range(pieces):
                                lo=a0+(b0-a0)*j/pieces
                                hi=a0+(b0-a0)*(j+1)/pieces
                                curb(t,line.point(lo),line.point(hi),normal,normal,
                                     height,height,'concrete:aa9e89')
                            counts['metres']+=b0-a0
                            counts['lowered']+=1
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
                    spacing-=(right-left)*.52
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
