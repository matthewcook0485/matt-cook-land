"""Canton terrain, streets and shore. All coordinates are metres east, north, up."""
import array
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / 'cities' / 'canton'
data = json.loads((ROOT / 'land.json').read_text(encoding='utf8'))
# Keep the input network immutable. The same overrides feed the runtime roads.
ALLEY = json.loads((ROOT / 'frontage-ground.json').read_text())['alleyHalfWidth']
height = array.array('h', (ROOT / 'land.bin').read_bytes())
if sys.byteorder != 'little':
    height.byteswap()
assert len(height) == 577**2


def ground(x, y):
    """USGS 3DEP local metres. Match the SW–NE diagonal of the rendered mesh."""
    u = max(0.0, min(575.99999, 256 + x * .05))
    v = max(0.0, min(575.99999, 320 - y * .05))
    i, j = int(u), int(v)
    n = i + 577*j
    a, b = u-i, v-j
    if a + b <= 1:
        return .01*(height[n]*(1-a-b) + height[n+1]*a + height[n+577]*b)
    return .01*(height[n+578]*(a+b-1) + height[n+577]*(1-a) + height[n+1]*(1-b))


def _pieces(points):
    """Clip a convex polygon to every crossed terrain facet, keeping shared edges.

    The grid consists of exactly three families of parallel lines. Subdividing
    instead of simply sampling the corners prevents terrain punching through
    pavement at an interior crest and keeps details on a grade.
    """
    pieces = [points]
    for axis in (0, 1, 2):
        result = []
        for p in pieces:
            vals = [(x-y if axis == 2 else (x, y)[axis]) for x, y in p]
            k = math.floor((min(vals)+1e-6)/20)*20+20
            end = max(vals)-1e-6
            while k < end:
                lo, hi, hvals = [], [], []
                a, u = p[-1], vals[-1]
                for b, v in zip(p, vals):
                    if u < k < v or v < k < u:
                        t = (k-u)/(v-u)
                        q = (a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1]))
                        lo.append(q)
                        hi.append(q)
                        hvals.append(k)
                    if v <= k:
                        lo.append(b)
                    if v >= k:
                        hi.append(b)
                        hvals.append(v)
                    a, u = b, v
                if len(lo) >= 3:
                    result.append(lo)
                p, vals = hi, hvals
                k += 20
            if len(p) >= 3:
                result.append(p)
        pieces = result
    return pieces


def _area(p):
    a = p[-1]
    total = 0
    for b in p:
        total += a[0]*b[1]-b[0]*a[1]
        a = b
    return total*.5


def drape(tiles, points, offset, color):
    """Lay a convex polygon on the terrain, offset vertically in metres."""
    by_tile = getattr(tiles, 'at', None)
    for p in _pieces(points):
        area = _area(p)
        if abs(area) < .00002:
            continue
        if area < 0:
            p = p[::-1]
        mesh = by_tile(*p[0]) if by_tile else tiles
        mesh.face([(x, y, ground(x, y)+offset) for x, y in p], color)


def surface(tiles, rings, offset, color):
    """Terrain intersection of a polygon with optional holes. Requires Blender."""
    from mathutils.geometry import tessellate_polygon
    loops = []
    for r in rings:
        p = []
        for x, y in r:
            if not p or math.dist((x, y), p[-1]) > .001:
                p.append((x, y))
        if len(p) > 1 and math.dist(p[0], p[-1]) < .001:
            p.pop()
        if len(p) >= 3:
            loops.append(p)
    if not loops:
        return
    points = [v for loop in loops for v in loop]
    for a, b, c in tessellate_polygon(loops):
        drape(tiles, [points[a], points[b], points[c]], offset, color)


ASPHALT = 'asphalt:#5b5e62'
WALK = 'concrete:#c5bcab'
EDGE = 'concrete:#ded4be'
PAINT = '#eee8d2'
GOLD = '#f1b946'
SEAM = '#8f887d'
IRON = 'metal:#263639'
BRASS = 'metal:#ad8045'
STONE = 'concrete:#918f83'


def _deck_clipped(triangle):
    """Intersect edge cells with the fictional deck, not the city boundary."""
    result = []
    a = triangle[-1]
    u = math.hypot(a[0]-575, a[1]-675)-5250
    for b in triangle:
        v = math.hypot(b[0]-575, b[1]-675)-5250
        if u < 0 < v or v < 0 < u:
            t = u/(u-v)
            result.append(tuple(i+t*(j-i) for i, j in zip(a, b)))
        if v <= 0:
            result.append(b)
        a, u = b, v
    return result


def _terrain(proof_only):
    from kit import Mesh
    soil = _read_cover()
    # Tile seams fall directly on sample rows. Share vertices within each tile.
    rows = [0] if proof_only else range(-20,26)
    columns = [0] if proof_only else range(-20,26)
    for j in rows:
        for i in columns:
            center = math.hypot(i*240-575, j*240-675)
            if center > 5420:
                continue
            mesh = Mesh(f'Terrain {i} {j}')
            x0, y0 = i*240-120, j*240-120
            for y in range(y0, y0+241, 20):
                for x in range(x0, x0+241, 20):
                    mesh.verts.append((x,y,ground(x,y)))
            for v in range(12):
                for u in range(12):
                    k = u+v*13
                    x, y = mesh.verts[k][:2]
                    d = math.hypot(x+10-575,y+10-675)
                    if d > 5265:
                        continue
                    c = _soil(soil,x+10,y+10)
                    for tri in [(k,k+1,k+14), (k,k+14,k+13)]:
                        if d > 5235:
                            p = _deck_clipped([mesh.verts[t] for t in tri])
                            if len(p)>=3:
                                mesh.face(p,c)
                        else:
                            mesh.faces.append(tri)
                            mesh.colors.append(c)
            obj = mesh.finish()
            if obj:
                obj['tile'] = (i,j)
                obj['source'] = 'USGS 3DEP 20 m sample'


def _read_cover():
    # NAIP overview, 5 m pixels, west −4825, south −4725. Use the mean
    # colour in a 60 m neighborhood to choose grass, dry field and bare
    # surface tones. Buildings and cars are not projected into this mesh.
    import bpy
    import numpy as np
    img=bpy.data.images.load(str(ROOT/'region.jpg'))
    assert tuple(img.size)==(2160,2160)
    img.colorspace_settings.name='Non-Color'
    raw=np.empty(2160*2160*4,dtype=np.float32)
    img.pixels.foreach_get(raw)
    bpy.data.images.remove(img)
    rgb=raw.reshape(540,4,540,4,4)[:,:,:,:,:3].mean((1,3))
    rgb=np.pad(rgb,((1,1),(1,1),(0,0)),'edge')
    return (sum(rgb[a:a+540,b:b+540] for a in range(3) for b in range(3))*255/9).astype(int)


def _soil(soil,x,y):
    if -16<x<18 and -45<y<43:
        return 'grass:#799440'
    if -92<x<108 and -88<y<74:
        return 'concrete:#afa895'
    r,g,b=soil[(y+4725)//20,(x+4825)//20]
    if r>g+6:
        return 'grass:#b39964' if r>158 else 'grass:#9c8e54'
    if g-b<10 and r>129:
        return 'concrete:#969488' if r>156 else 'grass:#949665'
    return ('grass:#617b43','grass:#6a8346','grass:#748c48','grass:#7d924f',
            'grass:#859851','grass:#8d9e54','grass:#9da75c')[max(0,min(6,(g-72)//13))]


def _line(t,a,b,width,offset,color):
    x,y = a
    u,v = b
    L = math.hypot(u-x,v-y)
    if L < .001:
        return
    dx,dy = (v-y)*width/(2*L),(x-u)*width/(2*L)
    drape(t,[(x+dx,y+dy),(u+dx,v+dy),(u-dx,v-dy),(x-dx,y-dy)],offset,color)


def _tangents(p):
    u = []
    for a,b in zip(p,p[1:]):
        l = math.dist(a,b) or 1
        u.append(((b[0]-a[0])/l,(b[1]-a[1])/l))
    # Bisect corners, clamping sharp bends to a short miter.
    normals = [(-u[0][1], u[0][0])]
    for (x,y),(a,b) in zip(u,u[1:]):
        s = max(.6,1+x*a+y*b)
        normals.append((-(y+b)/s,(x+a)/s))
    normals.append((-u[-1][1],u[-1][0]))
    return normals


def _shift(p, d):
    return [(x+nx*d,y+ny*d) for (x,y),(nx,ny) in zip(p,_tangents(p))]


def _band(t,p,a,b,offset,color):
    left = _shift(p,a) if a else p
    right = _shift(p,b) if b else p
    for x,y,z,w in zip(left,left[1:],right[1:],right):
        drape(t,[x,y,z,w],offset,color)


def _side(t,p,h,base,color):
    # Split the vertical kerb at the same grade breaks as the paving.
    for a,b in zip(p,p[1:]):
        cuts={1.}
        for u,v in [*zip(a,b),(a[0]-a[1],b[0]-b[1])]:
            for k in range(math.floor(min(u,v)/20)+1,math.ceil(max(u,v)/20)):
                cuts.add(round((20*k-u)/(v-u),9))
        q=a
        for fraction in sorted(cuts):
            r=tuple(i+fraction*(j-i) for i,j in zip(a,b))
            if math.dist(q,r)<.0002:
                continue
            u,v = ground(*q),ground(*r)
            t.at(*q).face([(*q,u+base),(*r,v+base),(*r,v+h),(*q,u+h)],color)
            q=r


def _stations(p, start, interval, trim=0):
    stop = sum(map(math.dist,p,p[1:]))-trim
    s = 0
    for a,b in zip(p,p[1:]):
        d = math.dist(a,b)
        if d < 1e-6:
            continue
        dx,dy = (b[0]-a[0])/d,(b[1]-a[1])/d
        while start < min(stop,s+d):
            yield a[0]+dx*(start-s), a[1]+dy*(start-s), dx, dy
            start += interval
        s += d


def _curb(t,p,width,h=.11):
    # The digitized curves follow the kerb, with the walk on its left.
    _band(t,p,0,width,h,WALK)
    _band(t,p,-.035,.17,h+.012,EDGE)
    _band(t,p,-.36,-.04,.054,STONE)
    _band(t,p,-.43,-.37,.056,'#383a3b')
    _side(t,p,h+.009,.012,'#8f8779')
    for x,y,dx,dy in _stations(p,.55,1.65):
        _line(t,(x-dy*.21,y+dx*.21),(x-dy*width,y+dx*width),.025,h+.008,SEAM)


def _park(t):
    sq = data['square']
    outer, island = sq['outside'],sq['island']
    surface(t,[[v for p in outer for v in p],island],.034,ASPHALT)
    # The approach south of the clock holds the two perpendicular rows.
    drape(t,[(-12.75,-60.9),(22.81,-60.9),(22.81,-41.9),(-12.75,-41.9)],.034,'asphalt:#68696a')
    drape(t,[(-12.25,-41.9),(17.6,-41.9),(16,-35.94),(-12.25,-35.94)],.077,WALK)
    drape(t,[(-11.2,-63.45),(20,-63.45),(21,-60.85),(-12.2,-60.85)],.077,WALK)
    for i,p in enumerate(outer):
        _curb(t,p,3.85 if i!=1 else 3.04,.11 if i!=1 else .096)
    _curb(t,island,1.55,.092)
    for x,y,n,angle,pitch,r in sq['rows']:
        dx,dy = math.sin(angle)*r,math.cos(angle)*r
        for k in range(n+1):
            v = y+(k-.5)*pitch
            _line(t,(x-dx,v-dy),(x+dx,v+dy),.12,.056,PAINT)
    for n,y in [(4,-44.84),(7,-57.72)]:
        for k in range(n+1):
            x = -5.965+2.93*k
            _line(t,(x,y-2.61),(x,y+2.61),.12,.056,PAINT)
            if k<n:
                q = x+1.465
                b = y+(2.27 if n==4 else -2.27)
                t.at(q,b).box(q,b,ground(q,b)+.11,1.56,.175,.16,EDGE)
    for (x,y),(u,v) in zip(sq['pad'][::2],sq['pad'][1::2]):
        length = math.hypot(x-u,y-v)
        a,b = (v-y)*1.12/length,(x-u)*1.12/length
        for s in (-1,1):
            _line(t,(x+a*s,y+b*s),(u+a*s,v+b*s),.18,.062,PAINT)
    for x,y,u,v in [(-24.7,-62.49,-13,-62.49),(-8.98,-68.67,-8.98,-64.11),
                    (-11.1,41.79,-11.1,51.64),(22.4,39.16,30.22,39.16)]:
        _line(t,(x,y),(u,v),.35,.058,PAINT)
    for x in [10.1,12.86,15.61,18.33,21,23.82,26.65]:
        _line(t,(x,-74.8),(x-3,-71.44),.15,.056,PAINT)
    for x,y,*angle in sq['grates']:
        m = t.at(x,y)
        z = ground(x,y)
        rot = angle[0] if angle else 0
        m.box(x,y,z+.076,.47,.89,.019,IRON,rot)
        for k in range(-4,5):
            m.box(x-math.sin(rot)*k*.086,y+math.cos(rot)*k*.086,z+.093,.45,.026,.02,'#777673',rot)
    for x,y in sq['drains']:
        m = t.at(x,y)
        z = ground(x,y)
        m.cyl(x,y,z+.044,.37,.028,'metal:#353b3a',12)
        m.cyl(x,y,z+.063,.29,.023,'#555655',12)


# These segments are fully or partially replaced by the fitted square's
# asphalt polygon. Partial clips retain the approach from outside the square.
_PARK_IDS = {'15554289-0-0','15554344-0-0','15554345-0-0','15573197-0-0',
             '15573198-0-0','15573921-0-0','15573922-0-0','15573922-0-1'}
_TRIM = {
    '15554305-0-0':(0,29), '15554346-0-0':(0,11.8),
    '15554371-0-0':(0,12.8),'15555148-0-0':(11.8,0),
    '15573928-0-0':(0,25.9),'15574469-0-0':(20.2,0),
    'square-Main-N':(18.8,0)
}


def _trim(p,start,end):
    p = list(p)
    for length in (start,end):
        while length>.0001 and len(p)>1:
            a,b=p[:2]
            d=math.dist(a,b)
            if d<=length:
                p.pop(0)
                length-=d
            else:
                p[0]=(a[0]+(b[0]-a[0])*length/d,a[1]+(b[1]-a[1])*length/d)
                break
        p.reverse()
    return p


# The library walk and the authored frontage edges already carry their own
# reveals and joints. Preserve those registrations exactly on regeneration.
OWNED = json.loads((ROOT/'frontage-ground.json').read_text())['streetEdges']
LIBRARY_SIDE = ('15554316-0-0',1)
COLLECTORS = {'S Main St','W Elm St','E Elm St','N 1st Ave','S 1st Ave',
              'S 4th Ave','N 4th Ave','W Chestnut St','E Chestnut St','E Ash St'}


def _return(t,edge,gutter,height=.056):
    """Rolled gutter. Maintain the same fall at every terrain cut.

    A continuous traversable gutter also works at an inferred driveway. This
    avoids adding raised curbs across entrances or guessing property bounds.
    """
    for a,b,d,c in zip(edge,edge[1:],gutter,gutter[1:]):
        dx,dy=b[0]-a[0],b[1]-a[1]
        den=dx*(d[1]-a[1])-dy*(d[0]-a[0])
        if abs(den)<1e-6:
            continue
        # Both runs are offset from the same mitered straight segment.
        for p in _pieces([a,b,c,d]):
            if abs(_area(p))<.00002:
                continue
            top=[]
            for x,y in p:
                v=(dx*(y-a[1])-dy*(x-a[0]))/den
                top.append((x,y,ground(x,y)+height-(height-.025)*v))
            t.at(*p[0]).face(top,'concrete:#938e83')


def _walk(t,e,q,lo,hi,sign,urban):
    near,far=_shift(q,sign*lo),_shift(q,sign*hi)
    if urban:
        # Keep the fitted square and retail corners. On the residential
        # approaches roll the curb across driveway crossings at this grade.
        if lo==e['w'] and all(max(abs(x),abs(y))>111 for x,y in q):
            _band(t,q,sign*lo,sign*hi,.11,WALK)
            _return(t,near,_shift(q,sign*(lo-.42)),.11)
            _band(t,q,sign*lo,sign*(lo+.16),.116,EDGE)
            _band(t,q,sign*(lo-.48),sign*(lo-.42),.036,'#383a3b')
            for i in (0,-1):
                _side(t,[near[i],far[i]],.11,0,'#817a6d')
        else:
            _curb(t,near if sign>0 else near[::-1],hi-lo)
        _side(t,far,.11,0,'#837e72')
        return
    shade=('concrete:#c6bdad','concrete:#bcb8ab','concrete:#b8b2a6')
    _band(t,q,sign*lo,sign*hi,.056,shade[e['tone']%3])
    if (e['id'],sign)==LIBRARY_SIDE:
        return
    _side(t,far,.056,0,'#706e61')
    for i in (0,-1):
        _side(t,[near[i],far[i]],.056,0,'#817a6d')
    if sign in OWNED.get(e['id'],[]):
        return
    if lo>e['w']:
        _side(t,near,.056,0,'#817a6d')
    else:
        _return(t,near,_shift(q,sign*(lo-.26)))
    # Cast iron storm-water inlets beside the gutter, with recessed slots.
    if e['w']>=3.6 and e['name'] and lo==e['w']:
        edge=_shift(q,sign*(lo-.54))
        for x,y,dx,dy in _stations(edge,9.4 if sign<0 else 27.6,101.3,9):
            def plate(u,r,h,z,color):
                drape(t,[(x+dx*(u+i)-dy*j,y+dy*(u+i)+dx*j)
                         for i,j in ((-r,-h),(r,-h),(r,h),(-r,h))],z,color)
            plate(0,.432,.253,.031,'asphalt:#464849')
            plate(0,.374,.211,.037,'metal:#272c2c')
            for j in range(-2,3):
                plate(j*.133,.023,.204,.044,'metal:#737166')


def _markings(t,e,q,w):
    major=e['class']=='secondary'
    # Collector streets share one broken center. The state routes retain
    # double gold and get a shoulder or an extra lane if wide enough.
    if major and w>=3.6:
        for sign in (-1,1):
            lane=sign*(3.27 if w>6.5 else w-.49)
            if w<=6.5:
                _band(t,q,lane-.056,lane+.056,.044,'#dcd8c7')
            else:
                for x,y,dx,dy in _stations(_shift(q,lane),1.25,10.,3):
                    _line(t,(x,y),(x+dx*2.91,y+dy*2.91),.12,.044,PAINT)
    elif not major and e['name'] in COLLECTORS and w>3.4:
        if min(math.hypot(*v) for v in e['p'])>=235:
            for x,y,dx,dy in _stations(q,1.28,9.14,4):
                _line(t,(x,y),(x+dx*3.05,y+dy*3.05),.103,.043,'#daaa50')
    for k,point in [('a',q),('b',q[::-1])]:
        if e[k] not in data['signals'] or not e['name'] or min(e['walk'])<0:
            continue
        # Always position the crossing inside the approach, clear of the
        # shared intersection. A weathered stop bar faces inbound traffic.
        if sum(map(math.dist,point,point[1:]))<12:
            continue
        x,y,dx,dy=next(_stations(point,2.72,999))
        def p(u,v):
            return x+u*dx-v*dy,y+u*dy+v*dx
        n=round((2*w-.46)/.94)
        for j in range(n):
            v=((j+.5)/n-.5)*(2*w-.46)
            _line(t,p(-1.15,v),p(1.15,v),.39,.057,'#e6e2d1')
        _line(t,p(2.51,.21),p(2.51,w-.34),.31,.058,PAINT)


def _street(t,e):
    id,p = e['id'], e['p']
    w = ALLEY.get(id,e['w'])
    if id in _PARK_IDS:
        if id in ('15554345-0-0','15573921-0-0','15573922-0-1'):
            for x,y,dx,dy in _stations(p,7,8.6,7):
                _line(t,(x,y),(x+dx*2.83,y+dy*2.83),.125,.056,'#d7d3c2')
        return
    start,end = _TRIM.get(id,(0,0))
    p = _trim(p,start,end)
    if len(p)<2:
        return
    urban = min(math.hypot(*a) for a in p)<235
    if id == '15574469-0-0':
        w = 1.68
    # Avoid gaps at T intersections and between unaligned angled branches.
    axis = _shift(p,0)
    for rev in (False,True):
        a,b=axis[:2]
        d=math.dist(a,b) or 1
        # The acute Lake Breeze fork has a shared paved throat. Keep the
        # diagonal branch from protruding through the opposite shoulder.
        lake_fork=e['b' if rev else 'a']=='45752354'
        r=0 if lake_fork else .75*w/d
        axis[0]=(a[0]+(a[0]-b[0])*r,a[1]+(a[1]-b[1])*r)
        axis.reverse()
    tone = e['tone']//5
    color = ['asphalt:#44464b','asphalt:#505358','asphalt:#555659','asphalt:#5d5d5e'][max(0,min(3,tone+2))]
    if id in ALLEY:
        # Light, narrow shared lanes without the generic parallel sidewalks.
        _band(t,axis,-w,w,.025,'concrete:#aba698')
        return
    _band(t,axis,-w,w,.025,color)
    if id=='654127376-0-0':
        x,y=p[-1]
        drape(t,[(x+w*math.cos(i*math.pi/12),y+w*math.sin(i*math.pi/12))
                 for i in range(24)],.025,color)
        # Connect the northern sidewalk across the outside of the bend.
        branch=next(a for a in data['roads'] if a['id']=='15556868-0-0')
        l=_trim(p,6.5,6.5)[-1]
        r=_trim(branch['p'],6.5,6.5)[0]
        _walk(t,e,[l,(x,y),r],w,w+2.05,-1,False)
    if e['class']=='secondary' or (urban and e['name'] in ('N Main St','S Main St','E Elm St','W Elm St')):
        # The fitted square replaces the asphalt before the White Court
        # intersection. Continue the double line to the actual junction.
        q=_trim(e['p'],6,5) if id=='15554346-0-0' else _trim(p,0 if start else 6,0 if end else 6)
        if len(q)>1:
            for off in (-.14,.14):
                _band(t,q,off-.061,off+.061,.049,GOLD)
    if w<2.5:
        return
    q = _trim(p,.85 if start else 6.5,.85 if end else 6.5)
    if len(q)<2:
        return
    _markings(t,e,q,w)
    for sign,gap in zip((-1,1),e['walk']):
        if gap<0:
            continue
        lo,hi = (w,w+2.05) if gap==0 else (w+gap*.1-.73,w+gap*.1+.73)
        if urban:
            if not gap:
                # Broad concrete frontages span curb to door along East Elm.
                hi = w+(4.58 if id=='15554346-0-0' else 3.12)
        walk=q
        if (id,sign) in [('15556868-0-0',1),('654127350-0-0',-1)]:
            walk=_trim(p,12.8,6.5)
        _walk(t,e,walk,lo,hi,sign,urban)


def _run(proof_only):
    from kit import Tiles
    _terrain(proof_only)
    paving = Tiles('Streets')
    _park(paving)
    for e in data['roads']:
        if not proof_only or any(max(abs(x),abs(y))<130 for x,y in e['p']):
            _street(paving,e)
    if not proof_only:
        _infrastructure(paving)
        water = Tiles('Water')
        for rings in data['water']:
            _shore(water,rings,.014,'water:#356d79')
        water.finish()
    _fixtures(paving, proof_only)
    paving.finish()


def proof():
    _run(True)


def build():
    _run(False)

def _shore(t, rings, offset, color):
    """Triangulate an OSM shoreline together with the intersecting terrain seams.

    Every requested boundary, including interior rings, becomes a constraint.
    Only in-water sections of terrain grid lines join the triangulation.
    """
    from mathutils import Vector
    from mathutils.geometry import delaunay_2d_cdt
    from collections import defaultdict
    ox,oy=rings[0][0]
    vertices, edges, faces=[],[],[]
    lines=defaultdict(list)
    for ring in rings:
        p=ring[:-1] if ring[0]==ring[-1] else ring
        k=len(vertices)
        vertices.extend(Vector((x-ox,y-oy)) for x,y in p)
        face=list(range(k,k+len(p)))
        faces.append(face if _area(p)>0 else face[::-1])
        a=p[-1]
        for b in p:
            for axis in range(3):
                u=a[axis] if axis<2 else a[0]-a[1]
                v=b[axis] if axis<2 else b[0]-b[1]
                for i in range(math.floor(min(u,v)/20)+1, math.floor(max(u,v)/20)+1):
                    f=(20*i-u)/(v-u)
                    x,y=a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])
                    lines[axis,i].append((x if axis else y,len(vertices)))
                    vertices.append(Vector((x-ox,y-oy)))
            a=b
    for cuts in lines.values():
        cuts.sort()
        edges.extend((a[1],b[1]) for a,b in zip(cuts[::2],cuts[1::2]))
    verts,_,tris,_,_,orig=delaunay_2d_cdt(vertices,edges,faces,0,.0002)
    points=[(ox+x,oy+y,ground(ox+x,oy+y)+offset) for x,y in verts]
    for face,ids in zip(tris,orig):
        if len(ids)%2:
            p=[points[i] for i in face]
            t.at(*p[0][:2]).face(p,color)


def _infrastructure(t):
    # OSM paths, auxiliary access spurs and NAIP side drives.
    for e in data['otherRoads']:
        _band(t,e['p'],-e['w'],e['w'],.021,'asphalt:#757471')
    for p in data['paths']:
        if len(p)>1:
            _band(t,p,-.84,.84,.045,'concrete:#b4ad96')
    for x,y,u,v,w,tone in data['aprons']:
        col='asphalt:#6a6964' if tone<3 else 'concrete:#b8b5ab'
        _line(t,(x/10,y/10),(u/10,v/10),w/10,.023,col)

    # Each row is an observed bearing. Some are indicated by cars only.
    lots={item['index']:item for item in data['lots']}
    for i,(kind,rings) in enumerate(data['covers']):
        if kind!='parking':
            continue
        lot=lots.get(i,{})
        surface(t,rings,.019,'asphalt:'+lot.get('base','#808181'))
        for x,y,dx,dy,n,u,v,stripe in lot.get('rows',[]):
            if not stripe:
                continue
            _line(t,(x,y),(x+n*dx,y+n*dy),.119,.041,lot['paint'])
            for j in range(n+1):
                a,b=x+j*dx,y+j*dy
                _line(t,(a,b),(a+u,b+v),.119,.041,lot['paint'])

    # Eight active OSM railway lines. Rails lie 1.435 m apart and traverse
    # the same terrain triangles as the ballast and the road crossings.
    for p in data['rail']:
        _band(t,p,-2,2,.033,'asphalt:#887d71')
        for sign in (-1,1):
            _band(t,p,sign*.673,sign*.762,.112,'metal:#c4c4bf')
        for x,y,dx,dy in _stations(p,.33,.75):
            if abs(x)>1100 or abs(y)>1490:
                continue
            _line(t,(x-1.29*dy,y+1.29*dx),(x+1.29*dy,y-1.29*dx),.215,.067,'wood:#624a38')
    for x,y,dx,dy,w,n in data['crossings']:
        for sign in (-1,1):
            u = x+sign*(dy*(w+1.4)-dx*(4.1+n))
            v = y-sign*(dx*(w+1.4)+dy*(4.1+n))
            z = ground(u,v)
            m = t.at(u,v)
            m.box(u,v,z+1.61,.12,.12,3.35,'metal:#9c9e9a')
            for slope in (-1,1):
                q=[(u+dy*t,v-dx*t,z+2.87+slope*t*.62+h) for t,h in
                    [(-.81,-.108),(.81,-.108),(.81,.108),(-.81,.108)]]
                m.face(q,'#f2eedc')
            m.box(u,v,z+1.85,.54,.18,.32,IRON,math.atan2(-dx,dy))
            for q in (-.14,.14):
                m.box(u+dy*q,v-dx*q,z+1.85,.129,.211,.129,'#bc2a2b',math.atan2(-dx,dy))


def _lamp(m,x,y,angle,banner=False):
    z=ground(x,y)
    # Layered bronze foot, dark fluted shaft, segmented acorn lantern.
    for h,r,d,c in [(.165,.233,.18,IRON),(.31,.194,.11,BRASS),(.658,.141,.66,IRON),
                    (1.04,.156,.113,IRON),(2.67,.086,3.264,IRON),(4.37,.14,.17,BRASS),
                    (4.525,.245,.14,IRON),(4.826,.232,.466,'light:#ffedc2'),
                    (5.081,.277,.078,IRON),(5.177,.171,.123,IRON),(5.31,.061,.14,BRASS)]:
        m.cyl(x,y,z+h,r,d,c)
    for a in (0,math.pi/2,math.pi,math.pi*1.5):
        m.box(x+math.cos(a)*.224,y+math.sin(a)*.224,z+4.82,.037,.037,.51,IRON)
    if not banner:
        return
    dx,dy=math.cos(angle),math.sin(angle)
    for h in (2.54,4.04):
        m.box(x+.41*dx,y+.41*dy,z+h,.95,.061,.048,BRASS,angle)
    m.box(x+.49*dx,y+.49*dy,z+3.29,.67,.032,1.49,'#244f55',angle)
    for s in (-1,1):
        def pt(u,h):
            return x+(.49+u)*dx+dy*s*.026,y+(.49+u)*dy-dx*s*.026,z+h
        m.face([pt(0,2.67),pt(.27,3.33),pt(0,3.95),pt(-.27,3.33)],'#e2ad5a')
        m.face([pt(-.27,2.61),pt(.27,2.61),pt(.27,2.66),pt(-.27,2.66)],PAINT)


def _blade(m,x,y,road,cross=None,turn=0):
    z=ground(x,y)
    m.cyl(x,y,z+1.56,.052,3.12,'metal:#647270',6)
    m.cyl(x,y,z+.18,.112,.28,IRON,6)
    for i,label in enumerate((road,cross)):
        if label is None:
            continue
        # A single enamel plate with an inset face and non-overlapping trim.
        # Avoid stacking two box faces only a few millimetres apart.
        h=z+2.55+i*.416
        a=turn+i*math.pi/2
        width=min(2.46,max(1.78,len(label)*.159))
        m.box(x,y,h,width,.119,.339,'#105548',a)
        for t in (-1,1):
            m.box(x,y,h+t*.181,width+.046,.121,.023,PAINT,a)
            m.box(x+t*math.cos(a)*(width/2+.0115),y+t*math.sin(a)*(width/2+.0115),
                  h,.023,.121,.339,PAINT,a)
            m.text(label,x+math.sin(a)*.085*t,y-math.cos(a)*.085*t,
                   h,width-.136,.219,'#fffbeb',a+(t<0)*math.pi)


def _stop(t,p,w):
    x,y=p[0]
    dx,dy=p[1][0]-x,p[1][1]-y
    L=math.hypot(dx,dy)
    if L < .02:
        return
    dx,dy=dx/L,dy/L
    q=x+dx*7.73,y+dy*7.73
    _line(t,(q[0]-dy*.25,q[1]+dx*.25),(q[0]-dy*(w-.32),q[1]+dx*(w-.32)),.282,.058,PAINT)
    u,v=q[0]-dy*(w+.79),q[1]+dx*(w+.79)
    m=t.at(u,v)
    z=ground(u,v)
    m.box(u,v,z+1.172,.09,.09,2.344,'metal:#809697')
    for r,f,c in [(.42,.06,PAINT),(.384,.067,'#c6322e')]:
        p=[]
        for i in range(8):
            a=i*math.pi/4+math.pi/8
            p.append((u+f*dx-dy*r*math.cos(a),v+f*dy+dx*r*math.cos(a),z+2.265+r*math.sin(a)))
        m.face(p,c)
    m.text('STOP',u+.081*dx,v+.081*dy,z+2.27,.599,.221,PAINT,math.atan2(dx,-dy))


def _signal(t,x,y):
    # Approximate roadside mast positions. These fixed lamps indicate one
    # illustrative signal phase and do not control traffic.
    for a in (0,math.pi/2,math.pi,math.pi*1.5):
        dx,dy=math.cos(a),math.sin(a)
        px,py=x+8.43*dx-8.42*dy,y+8.43*dy+8.42*dx
        z=ground(px,py)
        m=t.at(px,py)
        m.cyl(px,py,z+3.55,.142,7.1,'metal:#717c77')
        m.cyl(px,py,z+.29,.38,.51,STONE)
        m.beam((px,py,z+6.67),(px-7.88*dx,py-7.88*dy,z+6.67),.102,'metal:#626f6a')
        m.beam((px,py,z+5.07),(px-1.9*dx,py-1.9*dy,z+6.67),.066,'metal:#626f6a')
        for d in (4.7,7.65):
            u,v=px-d*dx,py-d*dy
            m.box(u,v,z+6.17,.494,.311,1.21,'#dd993d',a)
            m.box(u+.159*dy,v-.159*dx,z+6.16,.389,.054,1.099,IRON,a)
            for k in range(3):
                color='metal:#4c5145'
                if k==0 and abs(dy)<.5:
                    color='light:#ef3f35'
                if k==2 and abs(dy)>.5:
                    color='light:#45da9c'
                h=z+6.51-.35*k
                m.box(u+.246*dy,v-.246*dx,h+.135,.31,.23,.054,IRON,a)
                m.face([(u+.194*dy+.118*dx*math.cos(i*math.pi/4),
                         v-.194*dx+.118*dy*math.cos(i*math.pi/4),
                         h+.118*math.sin(i*math.pi/4)) for i in range(8)],color)


def _fixtures(t, proof_only):
    for x,y,a,b in [
        (-18.55,52.03,'E Chestnut St','N Main St'),
        (-31.08,-79.54,'W Elm St','S Main St'),
        (23.34,-64.12,'E Elm St','E Side Sq'),
        (37.54,-77.03,'E Elm St','White Ct'),
        (101.14,-65.76,'E Elm St','N 1st Ave'),
        (99.73,56.25,'E Chestnut St','N 1st Ave'),
        (20.62,41.64,'E Chestnut St','E Side Sq')]:
        _blade(t.at(x,y),x,y,a,b)
    for i,(x,y) in enumerate([
        (51.36,-77.78),(73.21,-77.99),(94.16,-77.83),
        (50.63,-65.96),(69.19,-65.81),(91.25,-65.81),
        (37.11,-54.46),(37.14,-32.07),(37.12,-11.95),
        (37.06,34.51),(-36.61,4.21),(-36.71,47.09),
        (-36.61,-22.89),(-25.13,-54.15),(-2.82,52.4),(14.16,52.11),
        (10.22,-75.61),(-9.8,-74.87),(7.32,-62.31)]):
        _lamp(t.at(x,y),x,y,0 if abs(y)>60 else math.pi/2,i%2==0)
    if not proof_only:
        # The name follows the Census edge in the detached city component.
        # Sign locations and hardware are estimated, not photographed.
        _blade(t.at(4684.84,2107.85),4684.84,2107.85,'Lake Breeze Dr',turn=1.22)
        _blade(t.at(4717.8,2177.61),4717.8,2177.61,'E North Shore Dr','Lake Breeze Dr')
    signals={}
    for e in data['roads']:
        for i,k in enumerate(('a','b')):
            p=e['p'] if i==0 else e['p'][::-1]
            if proof_only and max(map(abs,p[0]))>108:
                continue
            if e[k] in data['signals']:
                signals[e[k]]=p[0]
            elif e['controls'] & (1<<i):
                _stop(t,p,e['w'])
    for x,y in signals.values():
        _signal(t,x,y)
