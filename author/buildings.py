"""Blender authoring for the Canton districts outside the civic square.

Coordinates and source IDs live in the city package. No drawing or facade
selection is deferred to the game. Each outline remains a selectable mesh.
"""
import json
from pathlib import Path
from math import atan2, cos, hypot, pi, sin, dist
from random import Random
from kit import Mesh, cell
from architecture import classify, entrance, openings
from land import ground
from square import IDS as SQUARE

ROOT = Path(__file__).resolve().parents[1] / 'cities' / 'canton'
RECORDS = {b['id']: b for b in json.loads((ROOT / 'buildings.json').read_text())}
# The long narrow #791 envelope is the home stand, built with the stadium.
# Active replacements such as Redcrest and Canton High School have separate
# editable scenes. Their original ledger records still drive collision.
REPLACEMENTS = json.loads((ROOT / 'replacements.json').read_text())['active']
# The reservations stay intact for whole-property review. Exterior revisions
# only replace the ordinary visible mesh, not an entire parcel or its rights.
FRONTAGES = ROOT / 'frontages.json'
REVISED = {r['outline'] for r in json.loads(FRONTAGES.read_text())['records']} if FRONTAGES.exists() else set()
EXTERNAL = set(SQUARE) | {791} | {item['outline'] for item in REPLACEMENTS} | REVISED
IVORY, STONE = '#f7edd9', 'concrete:#c8b7a0'
SLATE, IRON, BRASS = 'roof:#505058', 'metal:#303738', 'metal:#bd9253'
CLAY, OAK = 'brick:#984536', 'wood:#724025'
GLASS = ['glass:#32465b', 'glass:#476075', 'glass:#395064', 'glass:#42566a']
SIDING = ['#d7dacc', '#8caaaa', '#f0e1ca', '#abc2cd', '#f1f0df', '#d0c1a8',
          '#f6f4ed', '#bfb897', '#c6d6da', '#ebddaa', '#ece9e1', '#ddd6cd']
BRICKS = ['#aa5840', '#a4654c', '#b57554', '#c09672', '#a96352', '#88503d']
ACCENT = ['#345963', '#42715e', '#833938', '#565050', '#283949', '#264849']
HOUSES = {}


def mid(a, b, t=.5):
    return tuple(x+(y-x)*t for x, y in zip(a,b))


def adjacent(p):
    return zip(p, p[1:] + p[:1])


def area(p):
    return .5 * sum(a*d-c*b for (a,b), (c,d) in adjacent(p))


def local_style(b, rand):
    """Sample neighboring facade palettes only as an estimate of local finishes."""
    p = b['p']
    x,y = p[0]
    near = []
    for i in range(int(x//100)-1, int(x//100)+2):
        for j in range(int(y//100)-1, int(y//100)+2):
            near += HOUSES.get((i,j), [])
    styles = [a['facade'] for a in near if dist(a['p'][0],p[0]) < 112
              and abs(a['h']-b['h']) < 1.4]
    if len(styles) > 1 and rand.random() < .6:
        return rand.choice(styles)
    return {}


for entry in RECORDS.values():
    if 'facade' in entry and entry['facade'].get('material'):
        x,y = entry['p'][0]
        HOUSES.setdefault((int(x//100), int(y//100)), []).append(entry)


class Wall:
    """Station increases to viewer's right. Offset is positive into the street."""
    def __init__(self, m, a, b, z):
        self.m,self.a,self.z = m,a,z
        self.w = dist(a,b)
        self.ang = atan2(b[1]-a[1],b[0]-a[0])
        self.c,self.s = cos(self.ang),sin(self.ang)

    def pos(self, u, h, out=0):
        return (self.a[0]+u*self.c+out*self.s, self.a[1]+u*self.s-out*self.c, self.z+h)

    def face(self, pts, color):
        self.m.face([self.pos(*p) for p in pts], color)

    def panel(self, u, bottom, w, h, col, out=.025):
        l,r = u-w/2,u+w/2
        self.face([(l,bottom,out),(r,bottom,out),(r,bottom+h,out),(l,bottom+h,out)], col)

    def block(self, u, bottom, w, h, depth, col, out=0):
        self.m.box(*self.pos(u,bottom+h*.5,out+depth*.5), w,depth,h,col,self.ang)

    def sign(self, s, u, y, w, h, color=IVORY, out=.2):
        self.m.text(s, *self.pos(u,y,out), w,h,color,self.ang)

    def sash(self, u, sill, w, h, trim, panes=1, glass=GLASS[1], out=.032, bars=True):
        self.panel(u,sill-.092,w+.175,h+.186,trim,out)
        self.panel(u,sill,w,h,glass,out+.019)
        if bars:
            self.panel(u,sill+h*.58,w,.051,trim,out+.031)
            for j in range(1,panes):
                self.panel(u+(j/panes-.5)*w,sill,.077,h,trim,out+.031)

    def end(self, u, y, span, rise, depth, wall, roof, trim, edge=.28):
        """Cross gable or small pediment with sloped flashing."""
        l,r = u-span/2, u+span/2
        self.face([(l,y,edge),(r,y,edge),(u,y+rise,edge)], wall)
        for s,x in [(-1,l),(1,r)]:
            self.face([(x,y,edge),(u,y+rise,edge),(u,y+rise,-depth),(x,y,-depth)],roof)
            self.face([(x,y-.12,edge+.02),(u,y+rise-.12,edge+.02),
                       (u,y+rise+.03,edge+.02),(x,y+.03,edge+.02)],trim)


def shell(m, ring, floor, top, wall, cap=None):
    for a,b in adjacent(ring):
        m.face([(*a,floor),(*b,floor),(*b,top),(*a,top)],wall)
    if cap:
        m.face([(*a,top) for a in ring],cap)


def rake(q, path, roof, trim, depth=.22):
    """Narrow returns, pitched with the actual perimeter, even on a clipped gable."""
    for (u,a),(v,b) in zip(path,path[1:]):
        if v-u<.03:
            continue
        drop = .065 if abs(b-a)<.05 else .012
        q.face([(u,a,0),(v,b,0),(v,b-drop,depth),(u,a-drop,depth)],roof)
        q.face([(u,a-drop,depth),(v,b-drop,depth),
                (v,b-drop-.151,depth),(u,a-drop-.151,depth)],trim)
        q.face([(u,a-drop-.151,depth),(v,b-drop-.151,depth),
                (v,b-.151,0),(u,a-.151,0)],'wood:#ac9f88')


def cross_gable(q,u,span,rise,depth,wall,roof,trim):
    # The return extends beyond the raked soffit. Close the underside and
    # the projecting fascia to avoid a dark slit below the gable face.
    l,r=u-span/2,u+span/2
    q.end(u,0,span,rise,depth,wall,roof,trim,.31)
    q.panel(u,-.173,span,.18,trim,.316)
    q.face([(l,-.173,0),(r,-.173,0),(r,-.173,.317),(l,-.173,.317)],'wood:#aaa18b')
    for x in (l,r):
        q.face([(x,-.173,0),(x,-.173,.317),(x,0,.317),(x,0,0)],trim)
    if span>3.18 and rise>1.31:
        y=rise*.31
        q.panel(u,y-.055,.832,.522,trim,.329)
        q.panel(u,y,.728,.408,IRON,.344)
        for k in range(3):
            q.panel(u,y+.05+k*.118,.716,.043,trim,.36)


def gable(q, u, rise, trim):
    """A joinery detail at the apex, small enough to drop out of far views."""
    if rise<1.23 or min(u,q.w-u)<1.38:
        return
    sill = rise*.31
    q.panel(u,sill-.045,.7,.495,trim,.04)
    q.panel(u,sill,.596,.403,IRON,.06)
    for i in range(3):
        q.panel(u,sill+.055+i*.12,.59,.041,trim,.077)


def hip(m, ring, z, rise, axis, at, hips, color, wall, trim=None, barn=False, edge=None):
    """Main ridge on a quadrilateral. End offsets can be fitted independently."""
    a,b,c,d = [ring[(axis+k)%4] for k in range(4)]
    l = mid(a,d,at)
    r = mid(b,c,at)
    p,q = (*mid(l,r,hips[0]),z+rise),(*mid(r,l,hips[1]),z+rise)
    a,b,c,d = [(*t,z) for t in (a,b,c,d)]
    if edge is not None:
        for n,(start,end,peak,offset) in enumerate([(a,b,None,None),(b,c,q,hips[1]),
                                                  (c,d,None,None),(d,a,p,hips[0])]):
            w = Wall(m,start[:2],end[:2],z)
            path=[(0,0)]
            if peak and not offset and not barn:
                u = dist(start[:2],peak[:2])
                path.append((u,rise))
                if (axis+n)%4==edge and rise>2.3:
                    gable(w,u,rise,trim)
            path.append((w.w,0))
            if not barn or peak is None:
                rake(w,path,color,trim)
    if barn:
        for start,end,peak1,peak2 in [(a,b,p,q),(c,d,q,p)]:
            x1,x2 = [(*mid(v[:2],u[:2],.28), z+rise*.68) for v,u in [(start,peak1),(end,peak2)]]
            m.face([start,end,x2,x1],color)
            m.face([x1,x2,peak2,peak1],color)
            m.face([start,x1,peak1],wall)
            m.face([peak2,x2,end],wall)
    else:
        m.face([a,b,q,p],color)
        m.face([c,d,p,q],color)
    for start,end,peak,offset in [(b,c,q,hips[1]),(d,a,p,hips[0])]:
        m.face([start,end,peak],color if offset else wall)
        if trim and not offset and not barn and edge is None:
            for v,w in ((start,peak),(peak,end)):
                m.face([(*v[:2],v[2]-.15),(*w[:2],w[2]-.15),
                        (*w[:2],w[2]+.025),(*v[:2],v[2]+.025)], trim)


def pitched(m, ring, z, rise, axis, at, roof, wall, trim=None):
    """Intersect the two main planes with an irregular or re-entrant footprint."""
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon
    a,b = ring[axis],ring[(axis+1)%len(ring)]
    n = (a[1]-b[1],b[0]-a[0])
    values = [x*n[0]+y*n[1] for x,y in ring]
    lo,hi = min(values),max(values)
    ridge = lo+(hi-lo)*at
    heights = [z+rise*min((s-lo)/(ridge-lo),(hi-s)/(hi-ridge)) for s in values]
    vertices = [(*p,h) for p,h in zip(ring,heights)]
    sides = [s-ridge for s in values]

    def section(i,j):
        return mid(vertices[i][:2],vertices[j][:2],sides[i]/(sides[i]-sides[j])) + (z+rise,)

    # Clip every source triangle to each roof plane. A single half-plane cut on
    # a concave outline could bridge open courts with a spurious polygon.
    for tri in tessellate_polygon([[Vector(p) for p in ring]]):
        for sign in [-1,1]:
            face = []
            for i,j in adjacent(list(tri)):
                if sign*sides[i] >= 0:
                    face.append(vertices[i])
                if sides[i]*sides[j]<0:
                    face.append(section(i,j))
            if len(face)>2:
                m.face(face,roof)
    for i,j in adjacent(list(range(len(ring)))):
        if trim:
            q=Wall(m,ring[i],ring[j],z)
            path=[(0,heights[i]-z)]
            if sides[i]*sides[j]<0:
                path.append((q.w*sides[i]/(sides[i]-sides[j]),rise))
            path.append((q.w,heights[j]-z))
            rake(q,path,roof,trim,.16)
        if heights[i] <= z+.001 and heights[j] <= z+.001 and sides[i]*sides[j] >= 0:
            continue
        face = [(*ring[i],z),(*ring[j],z)]
        if heights[j] > z+.001:
            face.append(vertices[j])
        if sides[i]*sides[j] < 0:
            face.append(section(i,j))
        if heights[i] > z+.001:
            face.append(vertices[i])
        m.face(face,wall)


def top(m, b, z, wall, roof, trim, rand, domestic=False):
    p = b['p']
    f = b.get('facade',{})
    _,lift,parallel,mode,pct = b.get('fit',[0,0,0,0,100])
    edge = b['front']
    style = f.get('peak')
    if style == 'flat' or (not style and (mode==2 or 'deck' in b)) or b.get('clearance'):
        m.face([(*a,z) for a in p],roof)
        if domestic:
            for q in fronts(m,p,z):
                rake(q,[(0,0),(q.w,0)],roof,trim,.26)
        return
    # The design file indexes fitted ridges from one. Surveyed front gables
    # take priority over fitted ridges when the two observations disagree.
    axis = parallel-1 if mode >= 3 else max(range(len(p)), key=lambda i:dist(p[i],p[(i+1)%len(p)]))
    if style:
        axis = (edge+int(style in ('front','gambrel'))) % len(p)
        pct = 100
    at = max(.26,min(.74,pct*.005))
    width = dist(p[edge],p[(edge+1)%len(p)])
    rise = f.get('rise', max(.68,min(5.4,lift*.025 if lift else width*rand.uniform(.14,.24))))
    if len(p)==4:
        prof = b.get('profile', [])
        hip_end = min(.42,.38*dist(p[axis-1],p[axis])/max(1,dist(p[axis],p[(axis+1)%4])))
        offsets = (hip_end,hip_end) if style=='hip' or (mode==4 and not style) else (0,0)
        if len(prof)==2 and not style:
            offsets = [x*.01 for x in prof]
        hip(m,p,z,rise,axis,at,offsets,roof,wall,trim if f or domestic else None,
            style=='gambrel',edge if domestic else None)
        if len(prof)==3 and not style:
            front = Wall(m,p[axis],p[(axis+1)%4],z)
            cross_gable(front,front.w*prof[0]/100,front.w*prof[1]/50,rise*prof[2]/100,
                        dist(p[axis-1],p[axis])*.48,wall,roof,trim)
    else:
        pitched(m,p,z,rise,axis,at,roof,wall,trim if domestic else None)
    front = Wall(m,p[edge],p[(edge+1)%len(p)],z)
    if style=='cross' or f.get('crossRange'):
        a,bound = f.get('crossRange',f.get('gableRange',(.12,.56)))
        span = (bound-a)*width
        cross_gable(front,(a+bound)*width/2,span,min(span*.52,rise*.93),width*.32,wall,roof,trim)
    if f.get('chimney'):
        front.block(.21*width,-.37,.7,rise+.68,.72,CLAY,-1.86)
        front.block(.21*width,rise+.26,.8,.16,.82,STONE,-1.91)
    for k in range(f.get('dormers',0)):
        u = width*(k+1)/(f['dormers']+1)
        front.block(u,0,1.41,1.47,1.8,wall,-2.29)
        front.end(u,1.46,1.6,.54,2.29,wall,roof,trim,-.39)
        front.sash(u,.22,.89,1.02,trim,out=-.45)


STOOPS = {}
NOTICE = 'light:#ffdb9e'


def street_space():
    """Keep steps out of traffic, public walks, other buildings and parked cars."""
    from access import Index, Strip
    from land import data
    grid=Index()
    for road in data['roads']+data['otherRoads']:
        radius=max(1.9,road['w']+.4)
        for walk in road.get('walk',[]):
            if walk>=0:
                radius=max(radius,road['w']+(walk*.1+.82 if walk else 2.14))
        for a,b in zip(road['p'],road['p'][1:]):
            if dist(a,b)<.01:
                continue
            line=Strip(a,b)
            p=line.region(-.4,line.length+.4,2*radius)
            grid.add(p,p)
    for row in RECORDS.values():
        for p in row.get('parts',[row['p']]):
            grid.add(p,p)
    for layer in ('landmarks','life-obstacles','square'):
        for p in json.loads((ROOT/(layer+'.json')).read_text())['obstacles']:
            grid.add(p,p)
    return grid


STREET=None


def porch(q, u, y, f, roof, trim, accent):
    """Fit a stepped landing to the grade. Reduce to a wall hood on tight sites."""
    global STREET
    if STREET is None:
        STREET=street_space()
    kind = f.get('porch','none')
    broad = kind in ('full','wrap','enclosed')
    span = min(q.w-.14, f.get('porchWidth', q.w*.89 if broad else 2.32))
    span = max(1.43,span)
    left = max(.07,min(q.w-span-.07,u-span*.5))
    center = left + span*.5
    d = min(2.1,f.get('porchDepth',1.56 if broad else 1.07))
    if kind in ('stoop','none'):
        d=.69 if kind=='stoop' else .37
    # A separate entry strip for the steps avoids blocking the full porch width.
    def ring(c, w, start, end):
        return [(round(x,3),round(t,3)) for x,t,_ in
                (q.pos(c+s*w*.5,0,r) for s,r in ((-1,start),(-1,end),(1,end),(1,start)))]
    if STREET.occupied(ring(center,span+.04,.013,d+.17)):
        d,kind,span,center=.52,'stoop',1.53,u
        left = center-span*.5
        if STREET.occupied(ring(center,span,.013,d+.12)):
            q.block(u,y+2.215,1.45,.114,.34,accent)
            return
    p = ring(center,span,0,d)
    low = min(ground(x,t)-q.z for x,t in p)-.15
    bottom = min(-.19,low)
    q.block(center,bottom,span,y-bottom,d,STONE if kind in ('none','stoop') else 'brick:#895442')
    rings=[p]
    risers = min(5,max(0,round((y+q.z-ground(*q.pos(u,0,d)[:2]))/.174)-1))
    if risers and not STREET.occupied(ring(u,1.45,d,d+.283*risers+.095)):
        last = ring(u,1.34,d,d+.283*risers)
        rings.append(last)
        base = min(bottom,*(ground(x,t)-q.z-.12 for x,t in last))
        for i in range(risers):
            h=y*(1-(i+1)/(risers+1))
            q.block(u,base,1.34,h-base,.283,STONE,d+.283*i)
    STOOPS[int(q.m.name.split()[1])] = rings
    if kind in ('none','stoop'):
        if kind=='stoop':
            q.block(u,y+2.24,1.59,.119,.52,trim)
            q.face([(u-.81,y+2.34,.54),(u+.81,y+2.34,.54),
                    (u+.81,y+2.53,0),(u-.81,y+2.53,0)],roof)
        return
    q.panel(center,y-.112,span,.12,trim,d+.028)
    # The roof has a dark soffit, a fascia and closed triangular returns.
    l,r = left-.095,left+span+.095
    e=d+.12
    q.face([(l,y+2.43,e),(r,y+2.43,e),(r,y+2.76,0),(l,y+2.76,0)],roof)
    q.face([(l,y+2.25,e),(r,y+2.25,e),(r,y+2.25,0),(l,y+2.25,0)],'wood:#af9875')
    q.panel(center,y+2.25,r-l,.18,trim,e)
    for x in (l,r):
        q.face([(x,y+2.25,0),(x,y+2.25,e),(x,y+2.43,e),(x,y+2.76,0)],trim)
    if kind=='enclosed':
        q.panel(center,y,span,2.25,trim,d)
        q.sash(center,y+.67,span-.32,1.39,trim,max(2,int(span/1.1)),out=d+.024)
        q.panel(u,y,.98,2.19,trim,d+.075)
        q.panel(u,y,.85,2.07,accent,d+.084)
        q.panel(u,y+.97,.62,.93,GLASS[1],d+.1)
        for x in (left,left+span):
            q.face([(x,y,0),(x,y,d),(x,y+2.25,d),(x,y+2.25,0)],trim)
    else:
        count = max(2, f.get('columns', 4 if span>6 else 2))
        for j in range(count):
            x = left+.145+(span-.29)*j/(count-1)
            if abs(x-u)<.49:
                continue
            # Tapered Craftsman post. Its base and head meet the slab and beam.
            ring=[(-1,-1),(1,-1),(1,1),(-1,1)]
            lower=[q.pos(x+a*.134,y,d-.183+b*.134) for a,b in ring]
            upper=[q.pos(x+a*.074,y+2.25,d-.183+b*.074) for a,b in ring]
            for k in range(4):
                q.m.face([lower[k-1],lower[k],upper[k],upper[k-1]],trim)
            q.panel(x,y,.269,.51,accent,d-.042)
            q.panel(x,y+.5,.31,.081,trim,d-.04)
        if f.get('rails'):
            for a,b in ((left+.13,u-.71),(u+.71,left+span-.13)):
                if b-a>.4:
                    q.panel((a+b)/2,y+.79,b-a,.095,trim,d-.08)
                    q.panel((a+b)/2,y+.13,b-a,.09,trim,d-.09)
                    for j in range(int((b-a)/.27)):
                        q.panel(a+.16+j*.27,y+.18,.044,.62,trim,d-.11)
    if f.get('pediment'):
        q.end(center,y+2.43,min(span+.19,2.81),.64,.1,trim,roof,accent,e+.02)


def front_light(q,u,base,w,h,trim,n,glass,bay,shutters):
    # A dark liner and projecting sill give shallow openings a readable reveal.
    plane=.384 if bay else .039
    if bay:
        q.block(u,base-.83,w+.24,h+1.012,.366,trim)
        q.block(u,base-1.72,w+.21,.89,.34,STONE)
        left,right=u-w/2-.21,u+w/2+.21
        q.face([(left,base+h+.175,.472),(right,base+h+.175,.472),
                (right,base+h+.357,0),(left,base+h+.357,0)],IRON)
    q.panel(u,base-.13,w+.295,h+.268,'#5a5146',plane-.013)
    q.sash(u,base,w,h,trim,n,glass,plane,True)
    q.panel(u,base-.123,w+.32,.094,trim,plane+.114)
    l,r=u-w/2-.16,u+w/2+.16
    q.face([(l,base-.029,plane),(r,base-.029,plane),
            (r,base-.029,plane+.114),(l,base-.029,plane+.114)],trim)
    if shutters:
        for s in (-1,1):
            x=u+s*(w/2+.31)
            q.panel(x,base-.075,.29,h+.16,'wood:'+shutters,.041)
            q.panel(x,base+.23,.29,.046,trim,.056)


def frontage(q, f, h, rand, trim, roof):
    levels = f.get('levels',2 if h>=5.6 else 1)
    gap = max(.07,min(f.get('floor',.33),h-2.42))
    accent = f.get('detail',rand.choice(ACCENT))
    if f.get('lowerWall'):
        q.panel(q.w/2,-.75,q.w,f.get('lowerHeight',.85)+.75,'brick:'+f['lowerWall'],.013)
    else:
        q.panel(q.w/2,-.9,q.w,.9+gap,STONE,.013)
    q.panel(q.w/2,h-.24,q.w,.222,'#766c61',.019)
    for u in (.084,q.w-.084):
        q.panel(u,gap,.145,h-gap-.153,trim,.023)
    if q.w < 1.15:
        return
    door = None
    for upper in (False,True):
        if upper and levels < 1.5 and 'upper' not in f:
            continue
        key = 'upper' if upper else 'front'
        row = f.get(key, ['w']*max(1,int(q.w/3.55)))
        positions = f.get(key+'At',[])
        widths = f.get(key+'Widths',[])
        centers = [q.w*(positions[i] if i<len(positions) else (i+.5)/len(row)) for i in range(len(row))]
        active = [(i,t) for i,t in enumerate(row) if t!='-' and not (t=='g' and 'garageEdge' in f)]
        for i,symbol in active:
            u=centers[i]
            w = {'d':1,'p':2.18,'ww':1.84,'www':2.6,'bay':2.32,'g':3.26}.get(symbol,1.04)
            if i<len(widths) and widths[i]:
                w = widths[i]
            spacing = min([2*u,2*(q.w-u)]+[abs(centers[j]-u) for j,_ in active if j!=i])
            w = min(w,spacing-.36)
            if w < .22:
                continue
            if symbol=='d' and not upper:
                q.panel(u,gap,w+.27,2.235,IRON,.029)
                q.panel(u,gap,w+.18,2.19,trim,.042)
                q.panel(u,gap,w,2.108,'wood:'+f.get('door',accent),.053)
                q.panel(u,gap+1.04,w*.67,.864,GLASS[0],.07)
                q.panel(u,gap+1.59,w*.69,.048,trim,.083)
                q.panel(u+.388*w,gap+.865,.066,.177,BRASS,.079)
                if spacing>w+1.04:
                    q.panel(u+w*.5+.34,gap+1.48,.227,.436,IRON,.049)
                    q.panel(u+w*.5+.34,gap+1.537,.149,.298,NOTICE,.076)
                if door is None:
                    door = u
            elif symbol=='g' and not upper:
                q.panel(u,-.24,w+.24,2.62,IRON)
                q.panel(u,-.15,w,2.396,trim,.049)
                q.panel(u,1.656,w*.82,.267,GLASS[0],.068)
                for height in (.51,1,1.49,2.015):
                    q.panel(u,height,w,.026,'#787467',.069)
                for v in (-.203,0,.203):
                    q.panel(u+w*v,1.64,.074,.31,trim,.083)
            else:
                base = gap+.81+(2.78 if upper else 0)
                if upper and base+1.34>h:
                    # Keep a narrow upper light only where a front gable can carry it.
                    if levels==1.5 and f.get('peak')=='front' and len(row)==1 and abs(u/q.w-.5)<.12:
                        base=h+.17
                        w=min(1.02,w)
                    else:
                        continue
                n = {'w':1,'ww':2,'www':3,'bay':3,'p':3}.get(symbol,1)
                shutters = f.get('shutters') if spacing>=w+1.05 else None
                front_light(q,u,base,w,.8 if base>h else 1.17 if upper else 1.36,
                            trim,n,rand.choice(GLASS),symbol=='bay',shutters)
    if door is not None:
        porch(q,door,gap,f,roof,trim,accent)


# Neighborhood palettes are authored families, independent of survey certainty.
# Body, casing, door and roof. The lake mixes cedar stain, spruce and weathered red.
LAKE = (
    ('#7a8b76','#ede6cf','#6c3027','#374a45'),
    ('#a56b47','#dbcda6','#225a55','#434647'),
    ('#355956','#d8d0ac','#af673d','#37403e'),
    ('#ad5843','#f2e5c5','#294b4c','#453e38'),
    ('#d9c6a2','#4c483c','#955e32','#44585b'))
TOWN = (
    ('#b9c8ca','#fbf2da','#83372e','#4d545b'),
    ('#d2a974','#f3e5c9','#344842','#504238'),
    ('#698c88','#fbf1d6','#924131','#473e39'),
    ('#e7dfca','#f9f3df','#35444d','#594946'),
    ('#7e90a0','#e9e4d4','#8b482e','#333c4c'),
    ('#88987d','#f8f1db','#5b392b','#4d463f'),
    ('#a55542','#ead2ac','#294b45','#453a3c'),
    ('#c8b8a5','#5e5651','#7e372b','#444349'))


def residence(m, b, floor, z, rand, use):
    p = b['p']
    shed, lake = use=='shed',use=='lake'
    # Outlying fitted heights occasionally include trees or a tall mast. Preserve
    # the ledger value for reference but use a one- or two-storey scenic profile.
    h = max(2.65 if shed else 2.86,min(b['h'],8.16 if 'facade' in b else 6.78))
    row, stations = openings(b)
    f = b.get('facade',{}).copy()
    body,trim,accent,cap=rand.choice(LAKE if lake else TOWN)
    if not f:
        near = local_style(b,rand) if not lake else {}
        mat = near.get('material','brick' if not lake and rand.random()<.23 else 'siding')
        color = near.get('wall',rand.choice(BRICKS) if mat=='brick' else body)
        trim=near.get('trim',trim)
        if 'tone' in b and not lake and rand.random()<.65:
            cap='#%02x%02x%02x'%tuple(round(24+115*(v/255)**1.65) for v in b['tone'])
        f.update(front=row,frontAt=stations,door=accent,detail=accent,material=mat,
                 wall=color,roof=cap,floor=rand.choice([.225,.31,.382,.47]))
        if not shed:
            inner = hypot(*p[0])<950
            f['porch']=rand.choice(('full','covered','covered','stoop') if lake or inner
                                  else ('stoop','covered','covered','full','none'))
            if 'g' in row and f['porch']=='full':
                f['porch']='covered'
            if rand.random()<.54:
                f['shutters']=accent
            f['rails']=f['porch']=='full' and rand.random()<.57
            f['pediment']=f['porch']=='covered' and (inner or rand.random()<.39)
            if len(p)==4:
                mode=b.get('fit',[0]*4)[3]
                if mode<2 and 'profile' not in b:
                    f['peak']=rand.choice(('front','front','cross','side','hip'))
                if rand.random()<(.32 if lake else .16):
                    f['chimney']=True
    mat = f['material']
    wall = ('concrete' if mat=='stone' else mat)+':'+f['wall']
    trim = f.get('trim',trim)
    roof = 'roof:'+f['roof']
    # A clipped footprint is the collision envelope under a public clearance.
    # The top still spans the design outline. No walls intrude into the lane.
    if b.get('clearance'):
        shell(m,b['parts'][0],floor,z+b['clearance'],wall)
        m.face([(*a,z+b['clearance']) for a in reversed(p)],IRON)
        shell(m,p,z+b['clearance'],z+h,wall)
        p=b['parts'][0]
    else:
        shell(m,p,floor,z+h,wall)
    top(m,dict(b,facade=f),z+h,wall,roof,trim,rand,True)
    qlist = fronts(m,p,z)
    front = b['front']
    back = max((j for j in range(len(p)) if j!=front and j!=f.get('garageEdge')),
               key=lambda j:-cos(qlist[front].ang-qlist[j].ang)*min(10,qlist[j].w))
    for i,q in enumerate(qlist):
        if i==front:
            frontage(q,f,h,rand,trim,roof)
        elif i==f.get('garageEdge'):
            frontage(q,{'front':['g']},h,rand,trim,roof)
        elif q.w>1.21:
            q.panel(q.w/2,-1.24,q.w,1.56,STONE,.017)
            if q.w>3.5:
                q.panel(.081,.31,.126,h-.47,trim,.021)
                q.panel(q.w-.079,.31,.122,h-.47,trim,.021)
            if q.w<2.46:
                continue
            count = 1 if shed else max(1,min(6,round(q.w/rand.uniform(3.9,5.26))))
            for j in range(count):
                u = (j+.5)*q.w/count
                if i==back and j==0:
                    # A secondary entry belongs on the service side even when the
                    # referenced primary elevation has no visible street door.
                    bottom=ground(*q.pos(u,0)[:2])-z
                    bottom=min(bottom,h-2.45)
                    q.panel(u,bottom-.14,1.17,2.42,trim)
                    q.panel(u,bottom-.06,.983,2.22,'wood:'+f.get('door',accent),.052)
                    q.panel(u,bottom+1.26,.635,.718,GLASS[0],.073)
                    q.panel(u+.37,bottom+.91,.067,.134,BRASS,.085)
                else:
                    w=min(q.w/count-.58,rand.choice((.936,1.12,1.365)))
                    q.sash(u,1.48 if shed else 1.017,w,.56 if shed else 1.28,
                           trim,1,rand.choice(GLASS),bars=not shed)
                if h>5.55:
                    q.sash(u,3.94,1.04,1.21,trim,1,GLASS[1],bars=True)
    return h


def mechanical(m, b, z):
    """Rooftop projections constrained by 3DEP/NAIP contrast observations."""
    if 'deck' not in b:
        return
    angle, equipment, runs = b['deck']
    for x,y,w,d,h,light,count,*_ in equipment:
        m.box(x,y,z+h/2,w,d,h,'metal:#646e77' if count else '#acb3b3',angle*.001)
        if count:
            m.box(x,y,z+h,w+.09,d+.09,.08,'metal:#d8d4c8',angle*.001)
    for edge,a,c,rise,*_ in runs:
        p = b['p']
        q = Wall(m,p[edge],p[(edge+1)%len(p)],z)
        q.block((a+c)*.5,0,c-a,rise,.32,STONE,-.33)
        q.block((a+c)*.5,rise,c-a,.09,.39,IRON,-.36)


# Painted facade choices for particular places. Letters use Blender's Bfont.
BANDS = {
    668:'#d95122', 666:'#135394', 2307:'#1e5ba5', 3011:'#cc3232',
    4324:'#205b44', 4407:'#228344', 5340:'#b32f34', 5670:'#a8262e',
    5157:'#8a2926', 1750:'#c13c30', 2948:'#1e6270', 3540:'#183d66',
    4976:'#8e282c', 5082:'#207476', 6559:'#ad202e', 6591:'#ad2a20',
    6847:'#174480', 5972:'#32593d', 3348:'#18588f', 2189:'#33608c',
    2478:'#47484d', 3995:'#782b3a', 8005:'#38302c', 8006:'#db622e',
    8007:'#a31f24', 5959:'#603e33', 4350:'#193e4c', 865:'#215387',
}
CIVIC = {706,1266,1478,1614,2565,2946,2948,3227,3603,4483}
BRANDS = {3348:'EZ STREET',6559:"CASEY'S",8006:"DUNKIN'  /  BASKIN ROBBINS",
          6847:"HANNAM'S",4031:'DAVIS',5082:"SLAIGHT'S",6417:'AMEREN',2189:'LAKELAND',
          6591:'OVERSEA',5157:"McDonald's",8007:"Arby's",8005:"JIMMY JOHN'S",7759:'LAKE CANTON'}


def band_windows(q, levels, trim, rand, civic, cap=12):
    if q.w<4.2:
        return
    count = min(cap,max(1,int(q.w/(3.32 if civic else 5.08))))
    step = min(q.w/count,4.72)
    for j in range(levels):
        sill = 1.03+3.35*j
        for k in range(count):
            u = (k+.5)*q.w/count
            q.sash(u,sill,step*(.65 if civic else .39),1.65,trim,2 if civic else 1,
                   rand.choice(GLASS),bars=civic)


def service_side(q,h,trim,col,rand,use,rear):
    """Finished elevations for all visible returns, including service yards."""
    if q.w<.35:
        return
    civic=use=='civic'
    heavy=use=='industrial'
    q.panel(q.w/2,-1.32,q.w,1.88,'concrete:#9c968b',.019)
    q.panel(q.w/2,h-.24,q.w,.177,col,.018)
    q.face([(0,h,0),(q.w,h,0),(q.w,h,.15),(0,h,.15)],IRON)
    q.panel(q.w/2,h-.102,q.w,.102,trim,.15)
    if q.w<2.46:
        return
    pitch=6.25 if heavy else 3.85 if civic else 4.83
    bays=min(28,max(1,int(q.w/pitch)))
    width=q.w/bays
    for k in range(bays):
        u=(k+.5)*width
        if k and (k%3==0 or heavy):
            q.panel(u-width/2,-.37,.17,h+.24,trim,.041)
        grade=ground(*q.pos(u,0)[:2])-q.z
        clear=h-grade-.26
        if rear and (k==0 or heavy and k%5==3) and clear>1.95:
            dock=heavy and width>=4.3
            span=min(width-.89,3.74 if dock else 1.07)
            top=min(3.49 if dock else 2.23,clear)
            q.panel(u,grade-.15,span+.21,top+.24,IRON,.041)
            q.panel(u,grade-.052,span,top+.052,'metal:#a39e91' if dock else col,.066)
            if dock:
                for i in range(1,6):
                    q.panel(u,grade+top*i/6,span,.03,'metal:#615e59',.078)
                q.panel(u,grade+top*.57,span*.77,.28,GLASS[1],.093)
                for s in (-1,1):
                    q.panel(u+s*(span*.5+.14),grade,.17,.95,'#d29039',.094)
            else:
                q.panel(u,grade+top-.92,.61,.65,GLASS[0],.091)
                q.panel(u+.33,grade+.95,.19,.068,BRASS,.098)
                q.panel(u,grade+.08,span,.22,'metal:#b6b2aa',.092)
            if clear>top+.34:
                q.block(u,grade+top+.14,span+.43,.13,.39,IRON)
                q.panel(u,grade+top+.17,.36,.077,NOTICE,.408)
            continue
        if rear and k==1 and not civic and clear>=2:
            # Exterior meter, conduit and horizontal exhaust grille.
            q.panel(u,grade+.12,.085,clear-.5,IRON)
            q.block(u,grade+.91,.61,.88,.19,'metal:#817e74')
            q.panel(u,grade+1.11,.47,.55,IRON,.206)
            for j in range(4):
                q.panel(u,grade+1.15+j*.128,.44,.044,trim,.224)
            continue
        if heavy:
            sill=h-1.23
            if sill>grade+.24:
                q.sash(u,sill,min(3.33,width*.72),.76,IRON,3,rand.choice(GLASS),bars=True)
            continue
        levels=max(1,min(5,int((h+.15)//3.22)))
        for j in range(levels):
            sill=1.012+3.22*j
            high=min(1.64,h-sill-.39)
            if high<.53 or sill<grade+.27:
                continue
            span=min(2.48 if civic else 1.82,width-.69)
            q.sash(u,sill,span,high,trim,2 if civic else 1,rand.choice(GLASS),bars=True)
            q.panel(u,sill-.146,span+.32,.088,STONE,.089)


def rear_wall(ring,front):
    """Prefer a long, outward face opposite the public entrance."""
    walls=fronts(None,ring,0)
    return max((k for k in range(len(walls)) if k!=front),
               key=lambda k:-cos(walls[front].ang-walls[k].ang)*min(14,walls[k].w))


def commercial(m, b, floor, z, rand):
    i,h,p = b['id'],b['h'],b['p']
    named = b.get('name')
    civic = i in CIVIC
    use = classify(b)
    col = BANDS.get(i,'#4f315d' if civic else rand.choice(ACCENT))
    brick = 'brick:'+rand.choice(BRICKS)
    wall = brick if i in (4976,5959,2478,6559,3227) or civic else rand.choice(
        ['siding:#d6d1c1','metal:#a6aaa4','concrete:#c9b9a1',brick])
    if i in (4324,5340,8006,8007,6847,666):
        wall='concrete:#f3eddd'
    if i==5157:
        wall='brick:#985037'  # The separate trade layer dresses this shell.
    trim = rand.choice([IVORY,STONE,'metal:#bac2cd'])
    head = z+h
    if 'clearance' in b:
        z0=z+b['clearance']
        for ring in b['parts']:
            shell(m,ring,floor,z0,wall)
            # Build only against the recessed, road-safe perimeter. Preserve
            # the opening and a full 4.55 m beneath the overhang.
            for side,q in enumerate(fronts(m,ring,z)):
                service_side(q,b['clearance'],trim,col,rand,'industrial' if i==4900 else 'shop',
                             side==b['front'])
        m.face([(*a,z0) for a in reversed(p)],'#494648')
        shell(m,p,z0,head,wall,SLATE)
        for q in fronts(m,p,z):
            q.panel(q.w*.5,b['clearance']+.067,q.w,.204,col,.027)
            q.panel(q.w*.5,h-.137,q.w,.14,trim,.03)
            if q.w>3.1:
                q.panel(q.w*.5,b['clearance']+.385,q.w-.75,.45,'metal:#505a5b',.04)
                q.panel(q.w*.5,b['clearance']+.546,q.w-.71,.072,trim,.059)
        mechanical(m,b,head)
        return
    shell(m,p,floor,head,wall)
    pitched_roof = i in (1750,3288,5300,4708,5972,6847,2478,7759,4283)
    if pitched_roof:
        material = {5972:'roof:#315c48',6847:'roof:#25508d',2478:SLATE,
                    7759:'roof:#4c7767',4283:'roof:#6d5756'}.get(i,'roof:#a23527')
        if len(p)==4:
            hip(m,p,head,1.95 if i!=4283 else 4.1,b['front'],.5,(.18,.18),material,wall)
        else:
            pitched(m,p,head,1.88,b['front'],.5,material,wall)
    elif not named and b.get('fit',[0]*4)[3]>=3 and 'deck' not in b:
        top(m,b,head,wall,SLATE,trim,rand)
    else:
        m.face([(*a,head) for a in p],'roof:#aaa497' if named else 'roof:#827f79')
    mechanical(m,b,head)
    if i==5157:
        return
    levels = max(1,min(5,int((h-.12)//3.35)))
    rear=rear_wall(p,b['front'])
    for j,(a,c) in enumerate(adjacent(p)):
        q = Wall(m,a,c,z)
        if q.w<.42:
            continue
        if j!=b['front'] or q.w<2.4:
            service_side(q,h,trim,col,rand,use,j==rear)
            continue
        if named:
            q.panel(q.w/2,h-.22,q.w,.21,trim)
            q.panel(q.w/2,-.62,q.w,1.23,STONE)
            q.block(q.w/2,h-.113,q.w,.117,.173,IRON)
        center = q.w/2
        if not named:
            # Street elevations are authored as separate editable trade groups.
            if q.w>=4.2:
                continue
            # Narrow service bays where a conventional storefront cannot fit.
            bays = min(5,max(1,int(q.w/6)))
            q.panel(center,h-.32,q.w,.25,col)
            for k in range(bays):
                u = q.w*(k+.5)/bays
                if k%3==0:
                    w = min(q.w/bays*.72,3.62)
                    q.panel(u,0,w+.17,min(h-.32,3.55),IRON)
                    q.panel(u,.03,w,min(h-.49,3.38),'metal:#c8c6bb',.05)
                    q.panel(u,1.64,w*.78,.27,GLASS[0],.067)
                else:
                    q.sash(u,1.1,1.35,1.2,trim)
            continue
        if civic:
            band_windows(q, levels,trim,rand,True,24)
            span = min(q.w*.8,18)
            q.block(center,0,span*.73,3.34,.74,wall)
            q.sash(center,.08,span*.51,2.8,IRON,6,out=.775)
            q.block(center,3.07,span,.37,3.1,col)
            for s in [-1,1]:
                q.block(center+s*span*.46,-.27,.37,3.4,.37,STONE,2.55)
            q.block(center,3.43,span,1.16,.74,STONE)
            q.sign(named.upper(),center,4.01,span*.91,.55,col,.785)
            if i==2948:
                m.cyl(-423.12,-374.86,head+.08,6.49,.17,IRON,32)
                m.cyl(-423.12,-374.86,head+.18,5.91,.06,'#ddcb70',32)
                m.cyl(-423.12,-374.86,head+.23,5.55,.06,'#5f6562',32)
                for offset in [-1.2,1.2]:
                    m.box(-423.12+offset,-374.86,head+.28,.64,5.71,.035,IVORY)
                m.box(-423.12,-374.86,head+.28,1.78,.61,.035,IVORY)
            continue
        width = min(28,q.w*.91)
        signw = min(width*.93,13.5)
        panes = min(13,max(3,round(width/1.6)))
        q.panel(center,.09,width,2.4,IRON)
        for k in range(panes):
            u = center+width*((k+.5)/panes-.5)
            door = k==panes//2
            q.panel(u,.17 if door else .54,width/panes-.095,2.23 if door else 1.86,rand.choice(GLASS),.048)
            q.panel(u,1.97,width/panes,.07,trim,.071)
            if door:
                q.block(u+.35,.72,.05,.61,.071,BRASS,.067)
        q.block(center,2.46,width+.45,.27,1.15 if i!=4976 else 1.85,
                col if i!=4976 else '#215c44')
        q.block(center,2.73,signw+.41,1.07,.21,col if i not in (5340,4976) else IVORY)
        name = BRANDS.get(i,named.split(' · ')[0].upper()).replace('’',"'")
        q.sign(name,center,3.25,min(signw,.63*len(name)),.61,
               col if i in (4976,5340) else '#f1c839' if i==6591 else IVORY,.25)
        if i in (6847,2478,5972):
            q.end(center,3.84,signw+.68,1.62,2,wall,col,trim,1.2)
            for s in [-1,1]:
                q.block(center+s*signw*.48,-.24,.25,4.12,.26,trim,.83)
        if i in (5340,2189,8006,8007,3011,4976):
            for s in [-1,1]:
                q.block(center+s*(signw/2+.56),-.29,.69,4.61,.94,
                        col if i!=5340 else IVORY)
            q.block(center,3.8,signw+1.63,.55,.86,col)
        if i in (2433,6309,6417,4900):
            for x in [-1,1]:
                q.panel(center+x*width*.31,.02,3.52,2.29,'metal:#b9bbb5',.1)
                q.panel(center+x*width*.31,1.5,3.13,.27,GLASS[1],.14)


def rect(x,y,X,Y):
    return [(x,y),(X,y),(X,Y),(x,Y)]


def fronts(m, ring, z):
    return [Wall(m,a,b,z) for a,b in adjacent(ring)]


def arch(q, u, y, w, h, col, out=.075, frame=STONE):
    r = w/2
    def outline(radius):
        return [(u+cos(pi*j/10)*radius,y+h+sin(pi*j/10)*radius,out) for j in range(11)]
    pts = outline(r)
    q.face([(u-r,y,out),(u+r,y,out)]+pts,col)
    for a,c,b,d in zip(pts,pts[1:],outline(r+.18),outline(r+.18)[1:]):
        q.face([a,b,d,c],frame)
    for s in [-1,1]:
        q.panel(u+s*(r+.09),y,.18,h,frame,out)
    for k in [-.45,0,.45]:
        x = k*r
        q.panel(u+x,y,.064,h+(r*r-x*x)**.5,frame,out+.03)
    q.panel(u,y+h,w,.083,frame,out+.03)


def doors(q, u, height, width, c, offset=.1, steps=0):
    for k in range(steps):
        q.block(u,-.4,width+.79,.4+height*(k+1)/steps,(steps-k)*.43,STONE)
    q.panel(u,height,width+.29,2.66,STONE,offset)
    for s in [-1,1]:
        center=u+s*width*.25
        q.panel(center,height,width*.5-.026,2.46,c,offset+.028)
        q.sash(center,height+.93,width*.32,1.26,BRASS,2,GLASS[0],offset+.049)
        q.block(u+s*.16,height+.82,.044,.56,.075,BRASS,offset+.08)


def depot(m,b,floor,z,rand):
    walls,west,east,engine = b['parts']
    for k,ring in enumerate([walls,west,east]):
        shell(m,ring,floor,z+4.68,CLAY)
        for j,q in enumerate(fronts(m,ring,z)):
            q.block(q.w/2,-.43,q.w,1,.1,STONE)
            q.block(q.w/2,3.6,q.w,.18,.1,STONE)
            q.block(q.w/2,4.4,q.w,.29,.29,'wood:#2b5748')
            if k or j%2==0:
                continue
            for y in [-11.55,-8.65,-5.75,-2.86,.11,2.11,11.95,14.75,17.62,20.64]:
                if j==1 and (abs(y-12.12)<1.34 or abs(y-1.97)<1.34):
                    continue
                station=abs(q.a[1]-y)
                q.sash(station,1.04,1.51,2.36,'#37705a',3,out=.15)
                q.block(station,.91,1.78,.15,.28,STONE)
                for s in [-.96,.96]:
                    q.block(station+s,3.72,.11,.7,.5,'wood:#26473b')
    for e in [1.97,12.12]:
        doors(fronts(m,walls,z)[1],e+13.55,.12,1.84,'#2c594c')
    entrance = fronts(m,west,z)[3]
    doors(entrance,2.825,.15,2,'#204634')
    for s in [-1,1]:
        m.cyl(*entrance.pos(2.825+s*1.84,1.4,1.04),.077,2.9,IRON,8)
        m.cyl(*entrance.pos(2.825+s*1.84,2.94,1.04),.21,.41,'light:#fff0be',12)
    for j in (0,2):
        q=fronts(m,walls,z)[j]
        for x in [1.71,4.99,8.29]:
            q.sash(x,.92,1.86,2.45,'#39604b',3,out=.13)
        q.block(5,3.51,5.2,.81,.16,'#254836')
        q.sign('CANTON',5,3.92,4.24,.52)
    for q in fronts(m,east,z)[:3]:
        q.sash(q.w/2,1.24,q.w-.24,1.94,'#2e543f',max(2,int(q.w/.82)),out=.12)
    for ring,axis,rise,hip_at in [(b['p'],1,3.1,.12),(rect(486.69,3.27,502.11,10.12),0,2.44,.16)]:
        hip(m,ring,z+4.67,rise,axis,.5,(hip_at,hip_at),'roof:#a8432a',CLAY)
        for q in fronts(m,ring,z):
            q.block(q.w/2,4.51,q.w,.18,.12,'wood:#29453d')
        m.face([(*a,z+4.63) for a in reversed(ring)],'wood:#6a4b35')
    # The Whitcomb display locomotive on the short siding north of the station.
    x,y=494.18,47.65
    base=ground(x,y)
    for s in [-1,1]:
        m.box(x+s*.79,y,base+.12,.105,12.25,.17,IRON)
    for j in range(17):
        m.box(x,y+(.69*j-5.52),base+.043,2.56,.2,.14,OAK)
    m.box(x,y,base+.95,2.46,6.94,.49,'metal:#1a1d20')
    m.box(x,y-.38,base+1.86,1.92,5.98,1.39,'metal:#22282b')
    m.box(x,y+1.78,base+2.24,2.5,2.08,2.48,'metal:#202125')
    m.box(x,y+1.78,base+3.52,2.77,2.41,.18,IRON)
    for s in [-1,1]:
        m.box(x+s*1.26,y+1.78,base+2.92,.063,1.46,.71,GLASS[1])
        m.text('1998',x+s*1.27,y+1.78,base+2.03,1.16,.49,IVORY,s*pi/2)
        for n in [-2.54,-1.31,1.31,2.54]:
            m.beam((x+s*.81,y+n,base+.51),(x+s*1.05,y+n,base+.51),.44,IRON,12)
    m.cyl(x,y-1.9,base+2.92,.21,.92,IRON)


def spire(m,ring,z,h,color):
    x = sum(p[0] for p in ring)/len(ring)
    y = sum(p[1] for p in ring)/len(ring)
    for a,b in adjacent(ring):
        m.face([(*a,z),(*b,z),(x,y,z+h)],color)
    m.cyl(x,y,z+h+.39,.065,1.23,BRASS)


def parlin(m,b,floor,z,rand):
    # Low rear stacks, unequal reading-room wings and a Romanesque entry tower.
    tile='roof:#9e4530'
    p=b['p']
    shell(m,p,floor,z+5.7,CLAY,'roof:#7a554c')
    for q in fronts(m,p,z):
        q.block(q.w/2,-.28,q.w,1.43,.12,STONE)
        q.block(q.w/2,4.96,q.w,.21,.15,STONE)
    main=rect(260.22,42.04,282.47,53.53)
    shell(m,main,z+5.7,z+7.34,CLAY)
    hip(m,main,z+7.34,4.62,0,.5,(0,0),tile,CLAY,STONE)
    for side in [1,3]:
        q=fronts(m,main,z)[side]
        for x in [-1.79,0,1.79]:
            arch(q,q.w/2+x,1.6,1.16,3.17,GLASS[1],.21)
            arch(q,q.w/2+x,7.77,.88,1.02,GLASS[2])
    q=fronts(m,main,z)[2]
    for s in [-1,1]:
        for x in [-1.93,0,1.93]:
            arch(q,11+s*6.91+x,1.58,1.46,3.56,GLASS[0],.24)
    tower=b['parts'][1]
    shell(m,tower,floor,z+13.08,CLAY)
    for q in fronts(m,tower,z):
        for base in [.8,5.98,7.2,11.5,12.76]:
            q.block(q.w/2,base,q.w+.31,.27,.23,STONE)
        for x in [-1.37,0,1.37]:
            arch(q,q.w/2+x,8.24,.76,2.02,GLASS[1],.14)
    gate=fronts(m,tower,z)[2]
    arch(gate,2.65,1.22,3.41,2.45,GLASS[0],.26)
    doors(gate,2.65,1.24,2.46,OAK,.31,5)
    gate.panel(2.65,6.24,5.28,.98,STONE,.19)
    gate.sign('PARLIN LIBRARY',2.65,6.72,4.63,.44,'#473427',.24)
    spire(m,tower,z+13.07,5.92,tile)
    for x,y in tower:
        m.cyl(x,y,z+13.74,.19,1.52,STONE,8)


def sanctuary(m,b,floor,z,rand):
    # Wesley's roof crosses near the south-east end of the school wing.
    hall=rect(-201.85,124.12,-174.75,152.08)
    shell(m,hall,floor,z+6.1,'brick:#b97554')
    hip(m,hall,z+6.1,3.14,0,.5,(.42,.42),SLATE,CLAY)
    for q in fronts(m,hall,z)[1:]:
        for k in range(8):
            for d in [1,3.61]:
                q.sash((k+.5)*q.w/8,d,1.92,1.62,IVORY,2)
    for ring,axis,step in [(rect(-201.59,101.07,-174.12,125.03),1,1),
                          (rect(-196.27,93.02,-177.94,118),0,0)]:
        shell(m,ring,floor,z+8.86,CLAY)
        hip(m,ring,z+8.86,12.2,axis,.5,(.34,.34),SLATE,CLAY)
        for q in fronts(m,ring,z):
            for h in [1.14,2.77,7.94]:
                q.block(q.w/2,h,q.w,.19,.16,STONE)
            if q.w>=22:
                for j in range(6):
                    arch(q,q.w*(j+.5)/6,3.23,1.55,3.24,GLASS[2],.18)
    for ring,side in [(rect(-192.08,91.88,-182.06,101.38),0),
                      (rect(-180.46,107.53,-173.89,116.49),1)]:
        shell(m,ring,floor,z+9.11,'brick:#a95339')
        hip(m,ring,z+9.11,6.18,1-side,.5,(0,0),SLATE,CLAY,STONE)
        q=fronts(m,ring,z)[side]
        center=q.w/2
        arch(q,center,3.23,6.22,3.58,'glass:#515273',.19)
        for j in range(-2,3):
            q.sash(center+j*1.13,1.02,.92,1.1,IVORY,2)
        for s in [-1,1]:
            q.block(center+s*3.85,-.27,.68,9.31,.42,CLAY)
            for y in [.81,2.7,6.67,8.7]:
                q.block(center+s*3.85,y,.76,.2,.49,STONE)
        for k in range(16):
            a,c = k*pi/8,(k+1)*pi/8
            q.face([(center,11.59,.21),(center+.86*cos(a),11.59+.86*sin(a),.21),
                    (center+.86*cos(c),11.59+.86*sin(c),.21)],['#915560','#67678a','#40586c','#a57943'][k%4])
    tower=b['parts'][1]
    shell(m,tower,floor,z+18.93,CLAY)
    for j,q in enumerate(fronts(m,tower,z)):
        for h in [1.41,6.4,11.78,14.13,18.27]:
            q.block(q.w/2,h,q.w+.36,.18,.25,STONE)
        for x in [-1.65,0,1.65]:
            arch(q,q.w/2+x,8.14,.86,2.61,GLASS[2],.21)
            arch(q,q.w/2+x,14.7,1.09,2.34,IRON,.21)
            for n in range(10):
                q.panel(q.w/2+x,14.79+.226*n,1,.074,'metal:#78817e',.25)
        if j<2:
            arch(q,q.w/2,1.39,2.82,2.72,GLASS[0],.28)
            doors(q,q.w/2,1.39,2.24,OAK,.36,8)
    spire(m,tower,z+18.91,10.18,SLATE)
    for x,y in tower:
        m.cyl(x,y,z+19.61,.26,1.86,STONE,8)


def churches(m,b,floor,z,rand):
    st_mary=b['id']==1606
    if st_mary:
        hall=rect(217.92,88.4,230.99,114.2)
        tower=rect(226.37,88.36,231.14,93.13)
        ring=rect(213.7,103.95,231.12,118.19)
        side=1
    else:
        hall=rect(404.57,93.56,432.21,106.4)
        tower=rect(423.7,91.18,430.92,98.33)
        ring=None
        side=0
    h=b['h']
    if ring:
        shell(m,ring,floor,z+h-.05,CLAY)
        hip(m,ring,z+h-.05,4.49,0,.5,(0,.2),SLATE,CLAY)
    else:
        shell(m,b['p'],floor,z+4.59,'brick:#b6734c',SLATE)
    shell(m,hall,floor,z+h,CLAY)
    hip(m,hall,z+h,5.42 if st_mary else 4.15,side,.5,(0,0),SLATE,CLAY,STONE)
    for j,q in enumerate(fronts(m,hall,z)):
        if q.w>20:
            for k in range(7):
                arch(q,(k+.5)*q.w/7,1.88,1.6,3.51,GLASS[1],.18)
        elif j==0:
            arch(q,q.w*.44,3.61,4.31,3.41,GLASS[0])
            doors(q,q.w*.44,.37,2.34,IVORY,steps=2)
    H=16.39 if st_mary else 13.17
    shell(m,tower,floor,z+H,CLAY,'roof:#51585a')
    for j,q in enumerate(fronts(m,tower,z)):
        for y in [3.57,H-4.11,H-.51]:
            q.block(q.w/2,y,q.w+.25,.29,.26,IVORY)
        for x in [-.88,.88]:
            arch(q,q.w/2+x,H-3.62,1.13,1.98,IRON)
        if j==0:
            doors(q,q.w/2,.47,2.27,IVORY,steps=3)
    if st_mary:
        spire(m,tower,z+H,10.21,'metal:#677372')
        m.box(228.75,90.75,z+H+10.94,1.36,.13,.16,BRASS)


def works(m,b,floor,z,rand):
    polymer = b['id']!=3469
    h=b['h']
    rings=b['parts'] if polymer else b['parts'][:2]
    for p in rings:
        shell(m,p,floor,z+h,CLAY,'roof:#aba89e')
        for q in fronts(m,p,z):
            for y in [.51,3.13,h-.56]:
                q.block(q.w/2,y,q.w,.27,.14,STONE)
            for k in range(int(q.w/5.1)):
                q.sash((k+.5)*q.w/int(q.w/5.1),1.34,2.37,1.66,STONE,3,out=.15)
    if b['id']==860:
        return
    q=fronts(m,rings[-1],z)[1 if polymer else 2]
    c=q.w/2
    q.block(c,.08,16.31,6.77,.21,'brick:#8d3d31')
    q.sash(c,.24,9.57,5.33,IRON,8,out=.24)
    doors(q,c,.14,2.87,IRON,.29)
    for dx in [-7.98,-2.66,2.66,7.98]:
        m.cyl(*q.pos(c+dx,3.06,3.68),.46,6.31,IVORY,12)
        for y in [.13,5.94]:
            q.block(c+dx,y,1.21,.31,1.2,IVORY,3.07)
    q.block(c,6.11,18.66,.91,4.42,IVORY)
    q.end(c,7.01,19.02,1.44,.44,STONE,SLATE,IVORY,4.53)
    q.sign('COOK POLYMER' if polymer else 'COOK MEDICAL',c,6.56,8.41,.53,'#534a44',4.46)
    if not polymer:
        m.box(455.68,-109.48,z+.87,5.44,.66,2,CLAY)
        m.box(455.68,-109.48,z+1.88,5.62,.76,.19,IVORY)
        m.text('COOK MEDICAL',455.68,-109.09,z+1.09,4.61,.48,IVORY,pi)
        for x in [441.85,468.65]:
            m.cyl(x,-112.6,z+5.04,.066,10.5,IRON)
            m.face([(x,-112.61,z+10.22),(x+2.35,-112.19,z+10.03),
                    (x+2.35,-112.04,z+8.69),(x,-112.61,z+8.91)],'#b54a41')


def drives(m,b,floor,z,rand):
    i,h=b['id'],b['h']
    if i==3540:
        for k,p in enumerate(b['parts'][:2]):
            shell(m,p,floor,z+(h if k==0 else 7.2),CLAY if k==0 else 'concrete:#c6c3bd',SLATE)
            for q in fronts(m,p,z):
                band_windows(q,2 if k else 3,IVORY,rand,True)
        m.box(-65.55,-279.91,z+4.77,8.84,13.29,.57,'metal:#335176')
        m.text('AXLINE',-61.08,-279.91,z+4.77,5.88,.45,IVORY,pi/2)
        for p in b['parts'][2:]:
            m.cyl(*mid(p[0],p[2]),z+2.08,.33,5.18,IVORY)
        return
    p = b['p']
    roof = '#1a4c81' if i==29 else '#ac2631'
    shell(m,p,z+h-.72,z+h,'metal:'+roof,'roof:#b4afa3')
    m.face([(*a,z+h-.72) for a in reversed(p)],'metal:#e5e2d1')
    for q in fronts(m,p,z):
        q.panel(q.w/2,h-.19,q.w,.085,IVORY)
        q.panel(q.w/2,h-.683,q.w,.083,IRON,.038)
        n=max(2,round(q.w/4.2))
        for k in range(n):
            q.block(q.w*(k+.5)/n,h-.768,.72,.054,.3,NOTICE,-.88)
    if i==4616:
        for k,ring in enumerate(b['parts']):
            shell(m,ring,floor,z+h-.72,'concrete:#d1c3ab')
            for q in fronts(m,ring,z):
                if q.w<.5:
                    q.panel(q.w/2,-.51,q.w,1.61,'metal:#365370',.01)
                    q.panel(q.w/2,1.11,q.w,.15,'#f5ca6a',.012)
            if k<8 and k!=3:
                wall=fronts(m,ring,z)[2]
                wall.block(1.44,.84,.55,.93,.153,IRON)
                wall.panel(1.44,1.35,.365,.239,'glass:#344f56',.171)
                wall.panel(1.44,1.118,.185,.065,BRASS,.173)
            if k==9:
                office=fronts(m,ring,z)[1]
                office.panel(office.w*.5,-.13,1.23,2.46,IRON)
                office.panel(office.w*.5,0,1.034,2.219,'metal:#325c72',.05)
                office.sash(office.w*.5,1.04,.625,.68,IVORY,out=.075)
        q=fronts(m,p,z)[1]
        q.sign('5TH AVENUE   CAR WASH',q.w/2,h-.41,12.92,.4,IVORY,.057)
        return
    for ring in b['parts']:
        shell(m,ring,floor,z+.19,STONE,STONE)
        u,v=mid(ring[0],ring[2])
        m.box(u,v,z+2.28,.46,.51,4.61,IVORY)
        for s in [-1,1]:
            m.box(u,v+s*1.52,z+1.31,.85,1.16,2.24,roof)
            m.box(u,v+s*1.52,z+1.51,.91,1.18,.63,IRON)
            m.box(u,v+s*1.52,z+2.48,1.15,1.35,.22,IVORY)
            for side in (-1,1):
                m.box(u+side*.462,v+s*1.52,z+1.59,.025,.55,.26,'glass:#254755')
                m.box(u+side*.47,v+s*1.52,z+1.34,.026,.28,.06,BRASS)
                m.box(u+side*.377,v+s*1.52,z+2.34,.165,.69,.05,NOTICE)
                # Hose stays on the pump island, clear of vehicle paths.
                m.beam((u+side*.47,v+s*1.96,z+2.4),(u+side*.61,v+s*1.93,z+.65),.028,IRON)
                m.beam((u+side*.61,v+s*1.93,z+.65),(u+side*.47,v+s*1.84,z+1.31),.028,IRON)


def north_wing(m,b,floor,z,rand):
    """7894. The 2022 grid rises toward a recessed plant well and a north ridge."""
    (sw,se,ne,nw),(a,b0,c,d) = b['parts']
    ring=[sw,se,ne,b0,c,d,a,nw]
    floor=min(floor,*(ground(*v)-1.34 for v in (c,d)))
    study=b['roofStudy']
    eave=z+study['eaves']
    ridge=z+study['ridge']
    wall='brick:#97634b'
    roof='roof:#c3bab9'
    shell(m,ring,floor,eave,wall)
    # Only the outside wall is built, with no hidden wall at the join.
    front=fronts(m,ring,z)
    for q in front:
        q.panel(q.w/2,eave-z-.28,q.w,.28,IRON)
        q.panel(q.w/2,-.61,q.w,1.12,STONE)
    for j in (0,1,2,7):
        band_windows(front[j],1,STONE,rand,False,7)
    q=front[4]
    q.sash(q.w/2,.05,3.12,2.6,IRON,4)
    q.block(q.w/2,2.81,4.44,.28,.57,'metal:#76534a')
    for s in (-1,1):
        q.sash(q.w/2+3.27*s,.81,1.91,1.74,STONE,2)
    for j in (3,5):
        q=front[j]
        q.sash(q.w/2,.81,5.64,1.74,STONE,4)
    # Rise from the outer eaves to the four sides of the equipment recess.
    points=[(*v,eave) for v in ring]
    well=rect(*study['well'])
    rim=[(*v,z+study['rim']) for v in well]
    for j,k,l,h in ((0,1,1,0),(1,2,2,1),(2,3,3,2),(7,0,0,3)):
        m.face([points[j],points[k],rim[l],rim[h]],roof)
    m.face([points[6],points[7],rim[3]],roof)
    tip=(*mid(c,d),ridge)
    join=(*mid(a,b0),ridge)
    m.face([points[4],points[5],tip],wall)
    m.face([points[3],points[4],tip,join],roof)
    m.face([join,tip,points[5],points[6]],roof)
    m.face([rim[3],points[3],join],roof)
    m.face([rim[3],join,points[6]],roof)
    deck=z+b['h']
    m.face([(*v,deck) for v in well],SLATE)
    shell(m,list(reversed(well)),deck,z+study['rim'],IRON)
    # Pale rooftop projections on the 2025 orthophoto. Functions are inferred.
    for x,y,w in [(-331,-573.4,2.4),(-324,-573.4,2.4),(-328.5,-577,1.6),
                  (-324,-577,1.6),(-320.5,-577,1.6)]:
        m.box(x,y,deck+.49,w,w,.98,'metal:#bcbec2')
        m.cyl(x,y,deck+1.01,w*.32,.08,IRON,10)


SPECIAL = {7894:north_wing,1002:depot,1642:parlin,2201:sanctuary,1606:churches,4775:churches,
           860:works,3252:works,3469:works,29:drives,3782:drives,3540:drives,4616:drives}


def one(id):
    if id in EXTERNAL:
        return None
    b = RECORDS[id]
    p = b['p']
    rand = Random(id)
    m = Mesh(f'Outline {id}')
    elevations = [ground(*a) for a in p]
    floor = min(elevations)-1.34
    front = b['front']
    z = ground(*mid(p[front],p[(front+1)%len(p)]))
    if id in (860,3252):
        z=ground(472.82,-388.57)
    elif id in (1642,2201,1002,3469):
        z=ground(*{1642:(271.48,58),2201:(-176.59,92),1002:(488,6.72),3469:(455.25,-115.8)}[id])
    size = abs(area(p))
    use = classify(b)
    height = b['h']
    if use in ('residential','lake'):
        # Where a grade climbs sharply along the frontage, place the entry
        # datum at the actual door so its landing does not vanish into the hill.
        station=mid(p[front],p[(front+1)%len(p)],entrance(b))
        doorstep=ground(*station)
        if abs(doorstep-z)>.47:
            z=doorstep
    if id in SPECIAL:
        SPECIAL[id](m,b,floor,z,rand)
    elif 'facade' not in b and ('name' in b or size>375 or 'deck' in b or 'parts' in b):
        commercial(m,b,floor,z,rand)
    else:
        height = residence(m,b,floor,z,rand,use)
    o = m.finish()
    o['outline']=id
    o['art_use']=use
    o['art_eave_m']=height
    o['exterior_only']=True
    o['facade_reference']=b['status']
    if 'source' in b:
        o['reference']=b['source']
    if 'name' in b:
        o['place']=b['name']
    if 'fit' in b:
        o['3DEP_fit']=b['fit'][3]
    if 'origin' in b:
        o['MS_footprint']=b['origin'][0]
        o['district']=b['origin'][1]
    return o


def build():
    STOOPS.clear()
    # Fonts require evaluating the dependency graph, so do lettering first.
    order=sorted(RECORDS,key=lambda k:('name' not in RECORDS[k],k))
    for n,idx in enumerate(order):
        one(idx)
        if n%1000==0:
            print('Buildings',n,'of',len(RECORDS),flush=True)
    pairs=[(idx,ring) for idx,parts in sorted(STOOPS.items()) for ring in parts]
    collision=dict(outlines=[i for i,_ in pairs],obstacles=[p for _,p in pairs])
    (ROOT/'stoops.json').write_text(json.dumps(collision,separators=(',',':'))+'\n')
