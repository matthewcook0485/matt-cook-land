"""Canton yard details in metres. See cities/canton/yards.md for data limits."""
import json
import math
import re
from collections import Counter, defaultdict
from math import cos, sin, tau, hypot, atan2, pi
from pathlib import Path
from random import Random

from land import data, ground
from life import samples, inside, fan

ROOT = Path(__file__).resolve().parents[1] / 'cities' / 'canton'


def load(stem):
    return json.loads((ROOT/(stem+'.json')).read_text())


HOUSES = {b['id']: b for b in load('buildings')}
SOURCE = load('yards-input')
GARDEN_STUDY = {23,5421,3574,7191}
PICKETS = {598,939,1873,2527,2949,3463,4209,5421}
GREENS = ('658d40','729744','83a550','537d40','567950','63853f','779358')


def gap(x, y, a, b):
    dx,dy = b[0]-a[0],b[1]-a[1]
    t = min(1,max(0,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy or 1)))
    return hypot(x-a[0]-dx*t,y-a[1]-dy*t)


class Clearance:
    """Index blocks, strips and stem points before any geometry is emitted."""
    def __init__(self):
        self.bins = defaultdict(list)
        self.stems = defaultdict(list)
        for b in HOUSES.values():
            for p in b.get('parts') or [b['p']]:
                self.add(p,.14)
        for b in data['roads']+data['otherRoads']:
            w = b['w']
            for d in b.get('walk',[]):
                if d >= 0:
                    w = max(w, b['w']+(2.08 if d==0 else d*.1+.76))
            for a,c in zip(b['p'],b['p'][1:]):
                self.add([a,c], max(w+.22,4.1))
        for poly in data['rail']+data['paths']:
            for a,c in zip(poly,poly[1:]):
                self.add([a,c], 1.45)
        for x,y,u,v,w,_ in data['aprons']:
            self.add([(x*.1,y*.1),(u*.1,v*.1)],w*.05+.2)
        for tag,poly in data['covers']:
            if tag not in ('residential','greenfield','wood','swimming_pool'):
                self.add(poly[0],.32)
        for rings in data['water'] + data['park']:
            self.add(rings[0],.25)
        for file in ('landmarks','life-obstacles','square'):
            for p in load(file)['obstacles']:
                self.add(p,.22)
        for file in ('city','landmarks'):
            for row in load(file)['spawns']:
                self.add([row['pose'][:2]],2.14)
        for room in load('rooms'):
            for d in room['doors']:
                self.add([d['outside'][:2]],3.2)
        for item in load('access-coverage')['items']:
            self.add(item['p'],.23)
        for x,y,*_ in samples():
            self.stems[(int(x//12),int(y//12))].append((x,y))

    def add(self, p, margin):
        xs,ys = zip(*p)
        w,e,s,n = min(xs)-margin,max(xs)+margin,min(ys)-margin,max(ys)+margin
        block = (w,e,s,n,p,margin)
        for i in range(int(w//24),int(e//24)+1):
            for j in range(int(s//24),int(n//24)+1):
                self.bins[i,j].append(block)

    def clear(self, x, y, r):
        if hypot(x-575,y-675)+r > 5245:
            return False
        for i in range(int((x-r)//24),int((x+r)//24)+1):
            for j in range(int((y-r)//24),int((y+r)//24)+1):
                for w,e,s,n,p,m in self.bins[i,j]:
                    if not (w-r < x < e+r and s-r < y < n+r):
                        continue
                    if len(p)>2 and inside(x,y,[p]):
                        return False
                    if any(gap(x,y,p[k-1],v) < m+r for k,v in enumerate(p)):
                        return False
        for i in range(int((x-r-.4)//12),int((x+r+.4)//12)+1):
            for j in range(int((y-r-.4)//12),int((y+r+.4)//12)+1):
                for a,b in self.stems[i,j]:
                    if hypot(a-x,b-y)<r+.4:
                        return False
        return True


def basis(b):
    p,j = b['p'],b['front']
    x,y = p[j]
    a,c = p[(j+1)%len(p)]
    width = hypot(a-x,c-y)
    dx,dy = (a-x)/width,(c-y)/width

    def at(u,d):
        return (round(x+dx*u+dy*d,3), round(y+dy*u-dx*d,3))
    return width, atan2(dy,dx), at


def front_gaps(b, width, position):
    f = b.get('facade',{})
    seq,at,w = f.get('front',[]),f.get('frontAt',[]),f.get('frontWidths',[])
    for k,s in enumerate(seq):
        u = width*(at[k] if k < len(at) else (k+.5)/len(seq))
        if s=='d' and abs(u-position)<1.42:
            return False
        if s=='g' and abs(u-position)<(w[k] if k<len(w) and w[k] else 3.55)/2+.61:
            return False
    return True


def basin_ring(x,y,a,b,angle,kind,pad=0):
    if kind=='rectangle':
        # Clip all four coping corners slightly.
        pts = []
        for i in range(4):
            theta = i*pi/2
            for q in (theta,theta+pi/2):
                pts.append(((a-.39)*round(cos(theta+pi/4))+(.39+pad)*cos(q),
                            (b-.39)*round(sin(theta+pi/4))+(.39+pad)*sin(q)))
    else:
        n = 16 if kind=='oval' else 14
        pts = [((a+pad)*cos(tau*i/n),(b+pad)*sin(tau*i/n)) for i in range(n)]
    return [(round(x+u*cos(angle)-v*sin(angle),3),round(y+u*sin(angle)+v*cos(angle),3))
            for u,v in pts]


def choose():
    free = Clearance()
    pools, fence, plants = [], [], []
    for raw in SOURCE['pools']:
        x,y,a,b,angle,kind = raw
        r = a if kind!='rectangle' else hypot(a,b)
        if not free.clear(x,y,r+.41):
            continue
        p = basin_ring(*raw,pad=.19)
        heights = [ground(x,y)] + [ground(*v) for v in p]
        if max(heights)-min(heights) > (.87 if kind=='circle' else .51):
            continue
        pools.append((raw,p,min(heights),max(heights)))
        free.add(p,.4)

    # Only explicit references to yard fencing, omitting porch railings.
    for key in sorted(PICKETS):
        b = HOUSES[key]
        width, angle, at = basis(b)
        for depth in (5.24,4.04,6.56,3.28):
            runs = []
            n = round(width/.25)
            for i in range(1,n):
                t = i/n*width
                pos = at(t,depth)
                if not front_gaps(b,width,t) or not free.clear(*pos,.34):
                    continue
                if not runs or t-runs[-1][1]>.32:
                    runs.append([t,t])
                else:
                    runs[-1][1]=t
            if not any(c-a>1.24 for a,c in runs):
                continue
            for a,c in runs:
                if c-a < 1.24:
                    continue
                p = [at(a,depth-.067),at(c,depth-.067),at(c,depth+.067),at(a,depth+.067)]
                fence.append((key,at(a,depth),at(c,depth),p))
                free.add(p,.16)
            break

    # Exterior records support a shrub or hedge at specific houses, but
    # projection distance, clipping and species remain interpretations.
    for key,b in HOUSES.items():
        note = b.get('note','').lower()
        if key not in GARDEN_STUDY and not re.search(r'hedg|shrub|flower bed|evergreen|foundation plant',note):
            continue
        if 'facade' not in b:
            continue
        width,angle,at = basis(b)
        n = max(1,int(width/.99))
        for i in range(n):
            u = (i+.5)*width/n
            if not front_gaps(b,width,u):
                continue
            if 'right half' in note and u<width*.5:
                continue
            for d in (max(1.24,b['facade'].get('porchDepth',0)+.76),3.04,3.93):
                pos = at(u,d)
                if free.clear(*pos,.53):
                    style='flower' if 'flower bed' in note else 'hedge' if 'hedg' in note else 'evergreen'
                    plants.append((key,*pos,style,0,0))
                    free.add([pos],.37)
                    break
    # Candidate positions are specific sampled lawn patches. Pale grass,
    # heavy shade and pixels at the edge of a green run get different forms.
    for key,x,y,green,shade in SOURCE['green']:
        if not free.clear(x,y,.58):
            continue
        if green > 7 and shade < 1:
            style = 'meadow'
        elif shade >= 2:
            style = 'bush'
        else:
            style = 'tuft'
        plants.append((key,x,y,style,green,shade))
        free.add([(x,y)],.43)
    # A porch addition can displace an old garden sample. Keep its source
    # record intact, but never plant the shrub through a solid step.
    from access import Index
    steps=Index()
    for p in load('stoops')['obstacles']+[r['p'] for r in load('frontage-collision')]:
        steps.add(p,p)
    def on_soil(row):
        x,y=row[1:3]
        r=.36
        return not steps.occupied([(x-r,y-r),(x+r,y-r),(x+r,y+r),(x-r,y+r)])
    return pools, fence, [row for row in plants if on_soil(row)]


def pool(mesh, raw, p, low, high):
    x,y,a,b,angle,shape = raw
    raised = shape != 'rectangle'
    rim = high + (1.09 if raised else .24)
    liner = basin_ring(*raw,pad=-.06)
    top = basin_ring(*raw,pad=.234)
    water = rim - .14
    paint = ('#e5e2d7','#c5cfd0','#b5c3c7','#eee6d5')
    for i in range(len(p)):
        lo,hi = p[i-1],p[i]
        panel = paint[(i+int(x))%4] if raised else 'concrete:#bcafa5'
        mesh.face([(*lo,low-.07),(*hi,low-.07),(*hi,rim-.081),(*lo,rim-.081)],panel)
        if raised:
            # A pale vertical support, offset out from each panel.
            q = ((hi[0]-x)*.009,(hi[1]-y)*.009)
            ux,uy = (hi[0]-lo[0]),(hi[1]-lo[1])
            t = min(.3,.071/hypot(ux,uy))
            u,v = hi[0]+q[0],hi[1]+q[1]
            U,V = u-t*ux,v-t*uy
            mesh.face([(U,V,low-.05),(u,v,low-.05),(u,v,rim-.075),(U,V,rim-.075)],
                      'metal:#fcf6e4')
        a0,a1 = top[i-1],top[i]
        b0,b1 = liner[i-1],liner[i]
        mesh.face([(*lo,rim-.081),(*hi,rim-.081),(*a1,rim-.083),(*a0,rim-.083)],'#737d80')
        mesh.face([(*a0,rim-.083),(*a1,rim-.083),(*a1,rim),(*a0,rim)],'#939ea0')
        mesh.face([(*a0,rim),(*a1,rim),(*b1,rim),(*b0,rim)],
                  'concrete:#e4d6c0' if not raised else '#f4f1e4')
        mesh.face([(*b1,water),(*b0,water),(*b0,rim),(*b1,rim)],'#5db2c7')
    mesh.face([(*q,water) for q in liner],'water:#248fa9')


def pickets(mesh,key,p,q):
    length = math.dist(p,q)
    angle = atan2(q[1]-p[1],q[0]-p[0])
    dx,dy = cos(angle),sin(angle)
    paint = 'wood:#ba8658' if key==939 else 'wood:#f5f0e4'
    shadow = 'wood:#9d6c46' if key==939 else 'wood:#c9c5b9'
    n = math.ceil(length/.198)
    spans = max(1,round(length/2.12))

    def at(s,off):
        x,y = p[0]+dx*s+dy*off,p[1]+dy*s-dx*off
        return x,y,ground(x,y)

    for i in range(spans+1):
        x,y,z = at(i*length/spans,-.032)
        mesh.box(x,y,z+.483,.116,.116,1.056,paint,angle)
        mesh.box(x,y,z+1.024,.149,.149,.049,shadow,angle)
    for h in (.228,.747):
        a,b = at(0,-.038),at(length,-.038)
        mesh.beam((*a[:2],a[2]+h),(*b[:2],b[2]+h),.054,shadow,4)
    for j in range(n):
        dist = (j+.5)*length/n
        if abs(dist-round(dist/length*spans)*length/spans)<.094:
            continue
        # Two notched faces and a projecting side reveal, aligned to local grade.
        x,y,z = at(dist,.024)
        profile = [(-.056,.077),(.056,.077),(.056,.842),(0,.93),(-.056,.842)]
        sides = [[(x+dx*u+dy*v,y+dy*u-dx*v,z+h) for u,h in profile]
                 for v in (-.021,.021)]
        mesh.face(sides[0][::-1],paint)
        mesh.face(sides[1],paint)
        for i in range(1,5):
            mesh.face([sides[0][i],sides[0][(i+1)%5],
                       sides[1][(i+1)%5],sides[1][i]], shadow)


def plant(mesh,key,x,y,style,green,shade):
    rand = Random(int(x*1103)+int(y*7919)+key*947)
    _,angle,_ = basis(HOUSES[key])
    z = ground(x,y)
    if style in ('tuft','meadow'):
        # Narrow ornamental grass and broad swards stay low at unmapped sites.
        h = rand.uniform(.14,.31) if style=='meadow' else rand.uniform(.22,.42)
        spin = rand.random()*tau
        for i in range(6):
            a = spin+i*tau/6
            r = rand.uniform(.19,.39)
            dx,dy = cos(a),sin(a)
            col = rand.choice(('#acb563','#87994e','#728640','#6b8d4a'))
            mesh.face([(x+dx*.087+dy*.056,y+dy*.087-dx*.056,z-.021),
                       (x+dx*.087-dy*.056,y+dy*.087+dx*.056,z-.021),
                       (x+dx*r,y+dy*r,z+h*rand.uniform(.65,1.06))],col)
        for a in (spin,spin+pi/2):
            fan(mesh,(x,y,z+.36*h),.78,h*1.46,a,rand.uniform(-.45,.45),rand.choice(GREENS))
        return
    h = rand.uniform(.67,.78) if style=='hedge' else rand.uniform(.58,1.04)
    if style=='flower':
        h = .45
    # Ground-contact mulch, followed by a cluster of separate leaf sprays.
    bed = []
    for i in range(6):
        a = angle+tau*i/6
        u,v = x+.474*cos(a),y+.474*sin(a)
        bed.append((u,v,ground(u,v)+.016))
    mesh.face(bed,'#554738' if not green else 'grass:#4f6337')
    for i in range(5):
        a = angle + i*pi*.4
        clr = GREENS[(i+key)%len(GREENS)] if not shade else '4f754c'
        fan(mesh,(x+.135*cos(a),y+.135*sin(a),z+h*.48),1.09,h*1.33,
            a+pi/2,rand.uniform(-.53,.13),clr,rand.uniform(-.18,.18))
    fan(mesh,(x,y,z+h*.81),1.16,1.14,angle,pi/2,'89a357')
    if style=='flower':
        for i in range(9):
            a = i*2.4
            r = .05+.041*i
            X,Y = x+r*cos(a),y+r*sin(a)
            mesh.cyl(X,Y,z+.427+rand.uniform(-.074,.046),.058,.032,
                     rand.choice(('#f6c64a','#e86c54','#f4eec3')),5)


def build():
    from kit import Tiles
    pools, fences, plants = choose()
    layers = [Tiles('Yard pools'),Tiles('Yard fencing'),Tiles('Yard greenery')]
    obstacles = []
    for raw,p,low,high in pools:
        pool(layers[0].at(*raw[:2]),raw,p,low,high)
        obstacles.append(p)
    for key,p,q,ring in fences:
        pickets(layers[1].at(*p),key,p,q)
        obstacles.append(ring)
    for record in plants:
        plant(layers[2].at(*record[1:3]),*record)
    triangles = sum(len(f)-2 for layer in layers for m in layer.meshes.values() for f in m.faces)
    for layer in layers:
        layer.finish()
    counts = dict(pools=len(pools), shapes=dict(Counter(raw[-1] for raw,*_ in pools)),
                  fences=len(fences), fencedSites=len({r[0] for r in fences}),
                  plants=len(plants), plantedSites=len({r[0] for r in plants}),
                  linkedPlantSites=len({r[0] for r in plants if not r[4]}),
                  categories=dict(Counter(r[3] for r in plants)), triangles=triangles)
    record = dict(counts=counts,pools=[r[0] for r in pools],fences=[r[0] for r in fences],
                  plants=plants,obstacles=obstacles)
    import streetscape
    streetscape.build(record)
    (ROOT/'yards.json').write_text(json.dumps(record,separators=(',',':'))+'\n')
    print('Yards', counts)
