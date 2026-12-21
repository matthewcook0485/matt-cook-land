"""Procedural yards for the game. Input is the existing street and exterior mesh
design, never parcel boundaries. Ground ownership stays with the terrain mesh.
"""
from collections import Counter
from math import atan2, ceil, dist, hypot
from random import Random
import json

from access import Index, Strip, segments
from architecture import classify, entrance, garage
from frontage_ground import PLAN, footprints
from land import (ROOT, ALLEY, _PARK_IDS, _TRIM, _line, _shift,
                  _side, _trim, data, drape, ground)
from library_street import panel
from life import crosses, fan, samples

CONCRETE = ('concrete:#c4bba9','concrete:#beb5a4','concrete:#b9b4a8','concrete:#c7c0b2')
LAWN = ('grass:#768b4c','grass:#839551','grass:#78934e','grass:#8c9d57')
EVERGREEN = ('476644','4e703d','537c48','6a8945','7b9146','8ca654')
RIVER = ('537453','507553','517568','648963','7f995b','9aaa65')
FLOWERS = ('#d9975d','#f3dab1','#b96470','#e4b54f','#eef2cf')


def load(name):
    return json.loads((ROOT/(name+'.json')).read_text())


def rect(x,y,r):
    return [(x-r,y-r),(x+r,y-r),(x+r,y+r),(x-r,y+r)]


def extent(p):
    xs,ys=zip(*p)
    return min(xs),min(ys),max(xs),max(ys)


class Clearance:
    """Passes run in fixed order. A completed approach claims its corridor
    before secondary planting or fence placement. Lawns may contain plants.
    """
    def __init__(self):
        self.blocks=Index()
        self.edges=Index()
        self.steps={}

    def add(self,p,key='reserved'):
        self.blocks.add(p,(extent(p),p,key))

    def free(self,p,permit=()):
        a,b,c,d=extent(p)
        for (x,y,u,v),q,key in self.blocks.query(p):
            if a>=u or b>=v or c<=x or d<=y or key in permit:
                continue
            if crosses(p,q):
                return False
        return True

    def roads(self):
        for e in data['roads']:
            id=e['id']
            w=ALLEY.get(id,e['w'])
            for p in segments(e['p'],2*w):
                self.add(p)
            # Reserve endcaps as well as straight runs. Intersections and
            # dead ends extend past the last perpendicular road section.
            for xy in e['p']:
                self.add(rect(*xy,w),id)
            if id in _PARK_IDS or id in ALLEY or w<2.5:
                continue
            start,end=_TRIM.get(id,(0,0))
            q=_trim(e['p'],start,end)
            if len(q)<2:
                continue
            urban=min(hypot(*p) for p in q)<235
            q=_trim(q,.85 if start else 6.5,.85 if end else 6.5)
            if len(q)<2:
                continue
            for sign,gap in zip((-1,1),e['walk']):
                if gap>0:
                    lo,hi=w+gap*.1-.73,w+gap*.1+.73
                elif gap==0:
                    lo=w
                    hi=w+(4.58 if id=='15554346-0-0' else 3.12 if urban else 2.05)
                else:
                    lo=hi=w
                outer=_shift(q,sign*hi)
                inner=_shift(q,sign*lo)
                curb=_shift(q,sign*w)
                h=(.11 if urban else .056) if gap>=0 else .025
                for k,(a,b) in enumerate(zip(outer,outer[1:])):
                    if gap>=0:
                        self.add([a,b,inner[k+1],inner[k]],id)
                    if min(dist(a,b),dist(curb[k],curb[k+1]))<1.2 or not e['name']:
                        continue
                    # Every station is on the actual miter, including bends.
                    self.edges.add([a,b],(Strip(a,b),sign,id,h,
                        Strip(inner[k],inner[k+1]) if gap>0 and dist(inner[k],inner[k+1])>.5 else None,
                        Strip(curb[k],curb[k+1])))


def reserve(houses,yards):
    clear=Clearance()
    clear.roads()
    for b in houses:
        for p in [b['p'],*b.get('parts',[])]:
            clear.add(p)
    stoops=load('stoops')
    for key,p in zip(stoops['outlines'],stoops['obstacles']):
        clear.steps.setdefault(key,[]).append(p)
        clear.add(p,'porch')
    for q in data['water']+data['park']:
        clear.add(q[0])
    for kind,rings in data['covers']:
        if kind not in ('wood','greenfield','residential','retail','farmland'):
            clear.add(rings[0])
    for lines,w in ((data['rail'],4.7),(data['paths'],1.75)):
        for poly in lines:
            for p in segments(poly,w):
                clear.add(p)
    for e in data['otherRoads']:
        for p in segments(e['p'],2*e['w']):
            clear.add(p)
    for x,y,u,v,w,_ in data['aprons']:
        for p in segments([(x*.1,y*.1),(u*.1,v*.1)],w*.1):
            clear.add(p)
    for rec in PLAN['features']:
        for p in footprints(rec):
            clear.add(p,'studyGrass' if rec['kind']=='grass' else 'reserved')
    for rec in load('access-coverage')['items']+load('frontage-collision'):
        clear.add(rec['p'])
    for src in [load('square'),load('life-obstacles'),load('landmarks'),yards,*load('replacements')['active']]:
        for p in src.get('obstacles',[]):
            clear.add(p)
    for s in load('city')['spawns']+load('landmarks')['spawns']+load('stops'):
        clear.add(rect(*s['pose'][:2],2.5))
    for _,x,y,*_ in yards['plants']:
        clear.add(rect(x,y,.53),'leaves')
    for x,y,*_ in samples():
        clear.add(rect(x,y,.42),'leaves')
    # The park, school yard, library street and diner have authored transitions.
    for w,s,e,n in [(-104,-94,108,82),(-380,79,-282,169),(-98,1270,172,1510),
                    (22,1050,73,1100)]:
        clear.add([(w,s),(e,s),(e,n),(w,n)])
    return clear


def frame(b):
    j,p=b['front'],b['p']
    return Strip(p[j],p[(j+1)%len(p)])


def band(line,start,stop,u,v):
    return [line.point(u,-start),line.point(v,-start),line.point(v,-stop),line.point(u,-stop)]


def curve(line,station,width):
    return [line.point(station-width*.5),line.point(station+width*.5)]


def pavement(tiles,p,low,high,color):
    """Top reaches the exact verge grade. Side reveals end at the soil."""
    a,b,c,d=p
    panel(tiles,[(*a,low),(*b,low),(*c,high),(*d,high)],color)
    for u,v in ((a,d),(b,c)):
        cuts={1.}
        for x,y in [*zip(u,v),(u[0]-u[1],v[0]-v[1])]:
            for k in range(int(min(x,y)//20)+1,ceil(max(x,y)/20)):
                cuts.add((k*20-x)/(y-x))
        prev=u
        z=ground(*prev)
        h=low
        for t in sorted(cuts):
            x,y=tuple(i+t*(j-i) for i,j in zip(u,v))
            if dist(prev,(x,y))<.0001:
                continue
            g=ground(x,y)
            r=low+t*(high-low)
            tiles.at(x,y).face([(*prev,z),(x,y,g),(x,y,g+r),(*prev,z+h)],'#736e65')
            prev,z,h=(x,y),g,r


def convex(p):
    def turn(a,b,c):
        return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])
    signs=[turn(p[i-2],p[i-1],p[i]) for i in range(4)]
    return max(signs)<-.02 or min(signs)>.02


def options(clear,line,u,width,drive):
    x,y=line.point(u)
    start=curve(line,u,width)
    for edge,sign,key,h,near,curb in clear.edges.query(rect(x,y,42)):
        dx,dy=x-edge.x,y-edge.y
        along=dx*edge.dx+dy*edge.dy
        depth=(dy*edge.dx-dx*edge.dy)*sign
        alignment=(line.dx*edge.dx+line.dy*edge.dy)*sign
        if not .47<depth<40 or alignment<(.81 if drive else .72):
            continue
        flare=min(.45,depth*.1) if drive and near is None else 0
        if min(along,edge.length-along)<width/2+flare+.05:
            continue
        # Sign normalizes the stationing to the viewer's left-to-right.
        target=curve(edge,along,width+2*flare)[::sign]
        p=start+target[::-1]
        if not convex(p) or abs(ground(*start[0])-ground(*target[0]))>depth*.22:
            continue
        if near and drive:
            q1=near.length*along/edge.length
            q2=curb.length*along/edge.length
            if min(q1,near.length-q1,q2-.78,curb.length-q2-.78)<width/2:
                continue
            tongue=curve(near,q1,width)[::sign]+curve(curb,q2,width+1.52)[::-sign]
            if not convex(tongue) or not clear.free(tongue,(key,)):
                continue
        else:
            tongue=None
        yield depth/alignment,p,key,h,tongue


def approach(clear,tiles,line,u,w,kind,rng,flags):
    drive=kind!='walk'
    for _,p,road,h,tongue in sorted(options(clear,line,u,w,drive),key=lambda row: row[0]):
        # Move the clearance polygon in by a few centimetres so a shared
        # edge (e.g. the facade or the sidewalk) does not count as overlap.
        inset=[a+(b-a)*.006 for a,b in zip(p[0],p[-1])]
        check=[inset,[a+(b-a)*.006 for a,b in zip(p[1],p[2])],
               *(tuple(a+(b-a)*.002 for a,b in zip(v,u)) for v,u in zip(p[2:],p[:2][::-1]))]
        if not clear.free(check,(road,'studyGrass')):
            continue
        clear.add(p,'paving')
        color=rng.choice(CONCRETE) if not drive or rng.random()<.56 else 'asphalt:#686768'
        if kind=='dock':
            color='concrete:#aba597'
        pavement(tiles,p,.036,h,color)
        if tongue:
            pavement(tiles,tongue,h,.025,'concrete:#b5ad9f')
            clear.add(tongue)
            flags.append('cut')
        flags.append(kind)
        return p,h


def lot(clear,tiles,line,style,u,rng,flags):
    """Keep loading aprons broad. Place a small front row on big shop sites."""
    for a,b in sorted(((.25,u-1.41),(u+1.41,line.length-.25)),key=lambda p:p[0]-p[1]):
        if style!='industrial' and 'court' in flags:
            return
        space=b-a
        if space<3.28:
            continue
        for width in (min(12.,space),min(6.,space),3.28):
            station=(a+b)/2
            kind='dock' if style=='industrial' else 'court'
            result=approach(clear,tiles,line,station,width,kind,rng,flags)
            if not result:
                continue
            p,h=result
            if min(dist(p[0],p[-1]),dist(p[1],p[2]))<9.6 or width<5.69:
                break
            # Paint directly on the two triangles of the sloped apron.
            # Keep both strip ends inside their corresponding triangle.
            if style=='industrial':
                count=4
                stations=[.052+.035*j for j in range(count)]+[.92]
                depth=3.
                color='#dcab4b'
                flags.append('caution')
            else:
                count=int(width/2.79)
                stations=[.5+2.70*(j-count*.5)/width for j in range(count+1)]
                depth=4.77
                color='#dfdbca'
                flags.append('stalls')
            a,b,c,d=p
            t1=1.44/min(dist(a,d),dist(b,c))
            t2=t1+depth/min(dist(a,d),dist(b,c))
            def mark(s,t):
                # Linear interpolation within each of the two top triangles
                # emitted by library_street.panel, split along the a-c edge.
                if s>=t:
                    w=(1-s,s-t,t,0)
                else:
                    w=(1-t,0,s,t-s)
                xy=[sum(v*f for v,f in zip(row,w)) for row in zip(*p)]
                return (*xy,.036+t*(h-.036)+.006)
            for s in stations:
                cuts=[t1]+([s] if t1<s<t2 else [])+[t2]
                for lo,hi in zip(cuts,cuts[1:]):
                    r=.055/width
                    panel(tiles,[mark(s-r,lo),mark(s+r,lo),mark(s+r,hi),mark(s-r,hi)],color)
            break


def pocket(clear,tiles,line,u,width,depth,color):
    p=band(line,.04,depth,u-width*.5,u+width*.5)
    if not clear.free(p):
        return False
    drape(tiles,p,.031,color)
    _side(tiles,p[1:]+[p[0]],.031,0,'#756e63')
    clear.add(p,'paving')
    return True


def paving(clear,tiles,b,style,rng,flags):
    line=frame(b)
    u=entrance(b)*line.length
    ga=garage(b)
    if ga is not None:
        center=ga*line.length
        w=min(3.4,max(2.52,line.length*.68))
        if not approach(clear,tiles,line,center,w,'drive',rng,flags):
            if pocket(clear,tiles,line,center,w,2.86,'asphalt:#726f69'):
                flags.append('pad')
    if style!='shed':
        broad=style in ('shop','civic','industrial')
        width=min(2.03 if broad else rng.uniform(1,1.29),max(.87,line.length*.69))
        # Porch risers have their own collision and finish. Start just
        # beyond the furthest face, so the graded approach meets that step.
        step=clear.steps.get(b['id'],[])
        depth=max(((x-line.x)*line.dy-(y-line.y)*line.dx
                   for p in step for x,y in p),default=0)
        entry=Strip(line.point(0,-depth),line.point(line.length,-depth))
        if not approach(clear,tiles,entry,u,width,'walk',rng,flags):
            for depth in (3.76,1.45,.82):
                if pocket(clear,tiles,entry,u,width,depth,rng.choice(CONCRETE)):
                    flags.append('landing')
                    break
        if broad:
            lot(clear,tiles,line,style,u,rng,flags)
        elif ga is None and line.length>6.25 and rng.random()<.54:
            # A side drive, never a garage invented in front of a window.
            for station in (-1.76,line.length+1.76):
                if approach(clear,tiles,line,station,2.88,'side',rng,flags):
                    break


def lawn(clear,tiles,line,rng):
    """Vary frontage greens up to the sidewalk without drawing lot lines."""
    if line.length<2:
        return False
    gaps=[dist(p[0],p[-1]) for _,p,*_ in options(clear,line,line.length/2,1.,False)]
    depth=min(17.,min(gaps,default=7.8))-.12
    if depth<2.2:
        return False
    for shrink in (1,.78,.55):
        length=min(line.length+1.4,24)*shrink
        left=(line.length-length)/2
        pad=band(line,.025,depth*shrink,left,left+length)
        if not clear.free(pad,('leaves','paving','porch')):
            continue
        clear.add(pad,'lawn')
        drape(tiles,pad,.009,rng.choice(LAWN))
        return True
    return False


def border(clear,tiles,line,u,depth,length,kind,rng):
    """A planted mass and a lower accent. Root all crowns in a draped bed."""
    left,right=u-length*.5,u+length*.5
    p=band(line,depth-.48,depth+.48,left,right)
    if not clear.free(p,('lawn','studyGrass')):
        return False
    clear.add(p,'leaves')
    palette=RIVER if kind=='lake' else EVERGREEN
    soil='#665341' if kind!='industrial' else 'asphalt:#817967'
    drape(tiles,p,.018,soil)
    theta=atan2(line.dy,line.dx)
    flowers=kind in ('shop','civic') or kind!='industrial' and rng.random()<.24
    color=rng.choice(FLOWERS)
    count=max(1,round(length/1.07))
    form=rng.random()
    for j in range(count):
        station=left+length*(j+.5)/count
        x,y=line.point(station,-depth+rng.uniform(-.16,.16))
        z=ground(x,y)
        mesh=tiles.at(x,y)
        h=rng.uniform(.56,.87) if form<.57 else rng.uniform(.85,1.21)
        if kind=='industrial':
            h*=.54
        width=min(1.67,length/count*1.74)
        phase=rng.uniform(-.37,.37)
        for i in (-1,1):
            fan(mesh,(x,y,z+h*.42),width,h*1.24,theta+phase+i*.67,
                i*.24,palette[j%3+int(i+1)],i*.21)
        if flowers and j%2==0:
            # Warm flower heads on the forward face of the shrub mass.
            for k in range(3):
                v,w=line.point(station+(k-1)*.21,-depth-.23)
                top=ground(v,w)+h*rng.uniform(.53,.78)
                r=rng.uniform(.064,.091)
                base=ground(v,w)
                mesh.face([(v-.016*line.dx,w-.016*line.dy,base),
                           (v+.016*line.dx,w+.016*line.dy,base),(v,w,top)],'#536d39')
                mesh.face([(v-r*line.dx,w-r*line.dy,top),(v,w,top-r),
                           (v+r*line.dx,w+r*line.dy,top),(v,w,top+r)],color)
    return True


def planting(clear,tiles,b,line,style,rng,flags):
    door=line.length*entrance(b)
    ga=garage(b)
    pose=b.get('facade',{})
    reach=pose.get('porchDepth',1.85 if pose.get('porch') in ('full','covered','enclosed','wrap') else .71)
    run=sorted([(.27,door-1.24),(door+1.24,line.length-.27)],key=lambda q:q[0]-q[1])
    # Keep the entire loading face clear for box trucks, including the
    # second roll-up door across the office. Plant along a side wall only.
    if style in ('industrial','shed'):
        run=[]
    for lo,hi in run:
        if ga is not None:
            if ga*line.length>door:
                hi=min(hi,ga*line.length-1.86)
            else:
                lo=max(lo,ga*line.length+1.86)
        if hi-lo<1.12:
            continue
        size=min(rng.uniform(2.42,4.3),hi-lo)
        for d in (reach+.71,reach+1.84):
            if border(clear,tiles,line,(hi+lo)/2,d,size,style,rng):
                flags.append('bed')
                return
    # Even a short re-entrant front can have room on an exposed side.
    p,j=b['p'],b['front']
    for index in (j-1,j+1):
        side=Strip(p[index%len(p)],p[(index+1)%len(p)])
        if side.length<2.2 or index%len(p)==pose.get('garageEdge'):
            continue
        length=min(2.67,side.length-.84)
        u=side.length-length*.5-.38 if index<j else length*.5+.38
        if border(clear,tiles,side,u,1.04,length,style,rng):
            flags.append('sideBed')
            return


def screen(clear,tiles,line,b,style,rng):
    """Short open side screens, each with one matching physical obstacle."""
    ga=garage(b)
    door=line.length*entrance(b)
    spans=sorted([(.21,door-1.53),(door+1.53,line.length-.21)],key=lambda q:q[0]-q[1])
    for lo,hi in spans:
        if ga is not None:
            if ga*line.length>door:
                hi=min(hi,ga*line.length-2)
            else:
                lo=max(lo,ga*line.length+2)
        if hi-lo<2.58:
            continue
        length=min(hi-lo,6.65)
        lo=(lo+hi-length)/2
        for depth in (6.41,4.56,3.59):
            # Keep hardware away from the walk and planted crowns.
            check=band(line,depth-.48,depth+.48,lo-.44,lo+length+.44)
            if not clear.free(check,('lawn',)):
                continue
            p=band(line,depth-.094,depth+.094,lo-.065,lo+length+.065)
            if abs(ground(*p[0])-ground(*p[1]))>.37:
                continue
            clear.add(check)
            paint=rng.choice(('wood:#a37253','wood:#77634d','wood:#e8e1cc','wood:#a08b70'))
            cap='metal:#424640'
            angle=atan2(line.dy,line.dx)
            n=ceil(length/2.35)
            rail=style=='lake' or rng.random()<.42
            def post(u,h,out=0):
                x,y=line.point(u,-depth-out)
                return x,y,ground(x,y)+h
            m=tiles.at(*p[0])
            for j in range(n+1):
                u=lo+j*length/n
                m.box(*post(u,.435),.121,.121,.94,paint,angle)
                m.box(*post(u,.918),.155,.155,.041,cap,angle)
                if j:
                    v=u-length/n
                    for h in (.22,.68):
                        m.beam(post(v,h),post(u,h),.063,paint,4)
                    if not rail:
                        count=round((u-v)/.197)
                        for k in range(1,count):
                            a=v+k*(u-v)/count
                            m.face([post(a+t,w,.079) for t,w in
                                    ((-.062,.085),(.062,.085),(.062,.76),(0,.839),(-.062,.76))],paint)
            return [[round(x,4),round(y,4)] for x,y in p]


def dock(clear,tiles,b,flags):
    """Match the dispatch curb to the two bends opposite the machine shop."""
    line=frame(b)
    e=next(e for e in data['roads'] if e['id']=='15574435-0-0')
    w=ALLEY[e['id']]
    edge=_shift(e['p'],w)

    def station(x,y):
        return (x-line.x)*line.dx+(y-line.y)*line.dy

    # Split at every road corner rather than pasting a full flat rectangle
    # across the street. Clip the apron to both ends of the loading wall.
    for a,c in zip(edge,edge[1:]):
        first,last=station(*a),station(*c)
        start,end=max(0,first),min(line.length,last)
        if end<=start:
            continue
        def side(s):
            f=(s-first)/(last-first)
            return tuple(x+f*(y-x) for x,y in zip(a,c))
        p=[line.point(start),line.point(end),side(end),side(start)]
        clear.add(p)
        pavement(tiles,p,.039,.025,'asphalt:#5d5b55')
    # Mark both sides of each vehicle bay and hatch the approach to the
    # central pedestrian door. The stencil follows the terrain diagonal.
    for s in (-1,1):
        for j in range(4):
            u=line.length*.5+s*(4.+j*(line.length*.5-4.14)/3)
            _line(tiles,line.point(u,-.103),line.point(u,-1.06),.107,.044,'#d8aa51')
        for j in range(4):
            u=line.length*.5+s*(1.28+j*.34)
            _line(tiles,line.point(u,-.14),line.point(u+.46*s,-1.02),.128,.044,'#e5b152')
    flags.append('dispatch')


def revised(clear,paths,greens,b,review,recipe,rings,flags):
    """V21 homes retain their porch survey and any already authored paving.
    Work out from the front face of the *last step*, including offset stairs.
    """
    b=dict(b,front=review['edge'])
    line=frame(b)
    plans=[f for f in PLAN['features'] if b['id'] in f['outlines']]
    if 'NE-03-01'<=review['id']<'NE-04-06':
        return
    steps=[]
    for q in rings:
        if q['outline']!=b['id']:
            continue
        pts=[((x-line.x)*line.dx+(y-line.y)*line.dy,
              (x-line.x)*line.dy-(y-line.y)*line.dx) for x,y in q['p']]
        front=max(v for u,v in pts)
        if not .2<front<5.1:
            continue
        us=[u for u,v in pts if v>front-.008]
        u=(min(us)+max(us))*.5
        if -.3<u<line.length+.3:
            steps.append((front,u))
    if steps:
        d,u=max(steps)
    else:
        d=0
        offsets=[o[2] for o in recipe.get('openings',[]) if o[0].startswith('door_')]
        u=line.length*(offsets[0] if offsets else entrance(b))
    start=Strip(line.point(0,-d),line.point(line.length,-d))
    rng=Random('steps-'+str(b['id']))
    if not any(f['kind']=='walk' for f in plans):
        approach(clear,paths,start,u,1.10,'walk',rng,flags)
    for left,right in sorted(((.27,u-1.28),(u+1.28,line.length-.27)),key=lambda q:q[0]-q[1]):
        length=min(3.83,right-left)
        if length>1.02 and border(clear,greens,start,(left+right)*.5,.72,length,'residential',rng):
            flags.append('bed')
            break


def verge(clear,tiles,b,flags):
    """Narrow strips of river stone or crushed limestone along exposed walls.
    For already paved or contiguous buildings, keep the existing ground.
    """
    p=b['p']
    for k,a in enumerate(p):
        if k==b['front']:
            continue
        c=p[(k+1)%len(p)]
        if dist(a,c)<1.68:
            continue
        edge=Strip(a,c)
        size=min(5.65,edge.length-.4)
        pad=band(edge,.02,.38,.2,size+.2)
        if not clear.free(pad,('lawn',)):
            continue
        color='asphalt:#827766' if classify(b)=='industrial' else 'grass:#60663e'
        drape(tiles,pad,.016,color)
        _line(tiles,edge.point(.2,-.38),edge.point(.2+size,-.38),.054,.022,'#655947')
        clear.add(pad)
        flags.append('dripline')
        return


def build(yards):
    from kit import Tiles
    paths=Tiles('Yard approaches')
    greens=Tiles('Yard planting')
    rails=Tiles('Yard screens')
    houses=load('buildings')+load('additions')
    skip={int(i) for i in load('square-outlines')} | {791,5157,3227}
    skip.update(r['outline'] for r in load('frontages')['records']+load('replacements')['active'])
    early={r['outline']:r for r in load('frontage-review')
           if r.get('primary')==r['id'] and r['id']<'NE-06-01'}
    recipes={r['id']:r for r in load('frontages')['records']}
    rings=load('frontage-collision')
    clear=reserve(houses,yards)
    order=['shop','industrial','civic','residential','lake','shed','canopy']
    rows=[]
    # Take each useful approach before considering softer or movable details.
    for b in sorted(houses,key=lambda b:order.index(classify(b))):
        key=b['id']
        kind=classify(b)
        tags=[]
        rows.append((b,kind,tags))
        if key in skip:
            tags.append('dedicated')
            if key in early:
                review=early[key]
                revised(clear,paths,greens,b,review,recipes[review['id']],rings,tags)
        elif key==1868:
            dock(clear,paths,b,tags)
        elif kind=='canopy':
            tags.append('canopy')
        else:
            paving(clear,paths,b,kind,Random(key),tags)
    obstacles=[]
    for b,kind,tags in rows:
        key=b['id']
        if key in skip or kind=='canopy' or key==1868:
            continue
        line=frame(b)
        r=Random('yard-'+str(key))
        if kind in ('residential','lake') and lawn(clear,greens,line,r):
            tags.append('lawn')
        planting(clear,greens,b,line,kind,r,tags)
        if kind in ('residential','lake') and r.random()<(.42 if kind=='lake' else .133):
            p=screen(clear,rails,line,b,kind,r)
            if p:
                obstacles.append(p)
                tags.append('screen')
        if not tags:
            verge(clear,greens,b,tags)
        if not tags:
            tags.append('constrained')
    counts=Counter(tag for _,_,tags in rows for tag in tags)
    summary={}
    for layer in (paths,greens,rails):
        summary[layer.name]=sum(len(f)-2 for m in layer.meshes.values() for f in m.faces)
        layer.finish()
    yards['obstacles'].extend(obstacles)
    yards['streetscape']=dict(counts=dict(counts),triangles=summary,
                              outlines=[[b['id'],kind,tags] for b,kind,tags in rows])
    print('Art-directed yards',dict(counts),summary)
