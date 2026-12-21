"""Drape the 2025 traces and independently designed walks over the 3DEP streets.

Run from the repository root with:
blender -b -Y --factory-startup --python-exit-code 1 -P author/main.py -- author cities/canton frontage_ground

Rebuild the land layer too if the alley widths change. No external GIS or
builder package is read. The existing sidewalk always owns the crossing.
"""
import json
from math import dist, hypot

from access import Index, Strip, segments
from land import ALLEY, ROOT, _area, _band, _line, _shift, _side, _stations, _trim, data, ground, surface
from library_street import panel
from life import crosses, samples, inside


def read(name):
    return json.loads((ROOT/(name+'.json')).read_text())


PLAN = read('frontage-ground')
ROADS = {r['id']: r for r in data['roads']}
SHADES = {'grass':'grass:#718347', 'asphalt':'asphalt:#696b70', 'concrete':'concrete:#b8b3a8'}


def mix(a, b, t):
    return tuple(x+(y-x)*t for x,y in zip(a,b))


def section(line, axis, coord):
    """Interpolate along the same mitered edge as land._street."""
    for a,b in zip(line,line[1:]):
        if min(a[axis],b[axis]) <= coord <= max(a[axis],b[axis]) and b[axis]!=a[axis]:
            return mix(a,b,(coord-a[axis])/(b[axis]-a[axis]))
    raise ValueError(('Unregistered walk station',line,coord))


def runs(rec):
    """Separate the curb tongue from the run behind the walk."""
    e = ROADS[rec['road']]
    heading = rec['heading']
    axis = int(heading in 'EW')
    p = _trim(e['p'],6.5,6.5)
    sense = 1 if p[-1][axis]>p[0][axis] else -1
    sign = sense if heading in 'NW' else -sense
    gap = e['walk'][int(sign>0)]
    assert e['id'] not in ALLEY
    width,at = rec['width'],rec['at']
    urban = min(hypot(*a) for a in e['p']) < 235
    walk_h = .11 if urban else .056
    far = e['w']+(gap*.1+.73 if gap else 3.12 if urban else 2.05)

    def row(offset, h, extra=0):
        line = _shift(p,sign*offset)
        return [(*section(line,axis,at+s*(width/2+extra)),h) for s in (-1,1)]

    if gap>0 and rec.get('tongue',True):
        # Ease the lateral flare into the sidewalk and the gutter into its grade.
        assert not urban
        throat = .13 if rec['kind']=='walk' else min(width*.3,1.35)
        yield [row(e['w']+(gap*.1-.73)*t,.025+(.056-.025)*t,throat*(1-t)**2)
               for t in (0,.18,.42,.69,1)]
    rows = [row(far,walk_h) if gap>=0 else row(e['w'],.025)]
    if 'path' in rec:
        # Locust also has a separate path beyond its modeled concrete verge.
        path = data['paths'][rec['path']]
        assert axis==0 and heading in 'NS'
        side = 1 if (path[-1][0]>path[0][0]) == (heading=='N') else -1
        def path_row(offset):
            line = _shift(path,side*offset)
            return [(*section(line,axis,at+s*width/2),.045) for s in (-1,1)]
        yield [rows[0],path_row(-.84)]
        rows = [path_row(.84)]
    for along,center,w in rec.get('stations',[]):
        ends = [(center-w/2,along),(center+w/2,along)]
        rows.append([(*(pt[::-1] if axis else pt),.037) for pt in ends])
    if 'join' in rec:
        rows.append([(*pt,.037) for pt in rec['join']])
    yield rows


def footprints(rec):
    if 'corners' in rec:
        yield rec['corners']
    else:
        for rows in runs(rec):
            for (a,b),(c,d) in zip(rows,rows[1:]):
                yield [a[:2],b[:2],d[:2],c[:2]]


def exclusions(extra=()):
    """Exclude existing streets, tree stems, structures and other ground art."""
    bounds = Index()
    def reserve(p, name):
        bounds.add(p,(name,p))
    for b in read('buildings')+read('additions'):
        for p in [b['p'],*b.get('parts',[])]:
            reserve(p,b['id'])
    if (ROOT/'frontage-collision.json').exists():
        for item in read('frontage-collision'):
            reserve(item['p'], 'front-'+item['id'])
    for name in ('life-obstacles','landmarks','yards','square'):
        for p in read(name)['obstacles']:
            reserve(p,name)
    for r in read('access-coverage')['items']:
        reserve(r['p'],'approach')
    for kind,rings in data['covers']:
        if kind=='parking':
            reserve(rings[0],'parking')
    for x,y,a,b,w,_ in data['aprons']:
        s=Strip((x/10,y/10),(a/10,b/10))
        reserve(s.region(0,s.length,w/10),'apron')
    for e in data['roads']+data['otherRoads']:
        for p in segments(e['p'],2*ALLEY.get(e.get('id'),e['w'])):
            reserve(p,e.get('id','other road'))
        if e.get('id') in ALLEY or 'walk' not in e:
            continue
        q = _trim(e['p'],6.5,6.5)
        if len(q)<2:
            continue
        w = e['w']
        attached = 3.12 if min(hypot(*a) for a in e['p'])<235 else 2.05
        for sign,gap in zip((-1,1),e['walk']):
            if gap<0:
                continue
            lo,hi=(w+gap*.1-.73,w+gap*.1+.73) if gap else (w,w+attached)
            left,right=_shift(q,sign*lo),_shift(q,sign*hi)
            for a,b,c,d in zip(left,left[1:],right[1:],right):
                reserve([a,b,c,d],'walk '+e['id'])
    for w,paths in ((4.4,data['rail']),(1.68,data['paths'])):
        for line in paths:
            for q in segments(line,w):
                reserve(q,'rail or path')
    for r in data['water']:
        reserve(r[0],'water')
    for _,x,y,category,*_ in read('yards')['plants']:
        r=.47 if category=='evergreen' else .31
        reserve([(x-r,y-r),(x+r,y-r),(x+r,y+r),(x-r,y+r)],'plant')
    extents = [p for rec in PLAN['features'] for ring in footprints(rec) for p in ring]
    xs,ys = zip(*(extents+list(extra)))
    west,east,south,north = min(xs)-1,max(xs)+1,min(ys)-1,max(ys)+1
    for x,y,*_ in samples():
        if west<x<east and south<y<north:
            reserve([(x-.4,y-.4),(x+.4,y-.4),(x+.4,y+.4),(x-.4,y+.4)],'stem')
    return bounds


def check():
    bounds = exclusions()
    conflicts = []
    features = PLAN['features']
    assert len(set(r['id'] for r in features))==len(features)
    lawns = {r['id'] for r in features if r['kind']=='grass'}
    for rec in features:
        name = rec['id']
        assert rec['outlines'] and rec['evidence']
        for p in footprints(rec):
            assert abs(_area(p))>.05, name
            # Allow shared edges. No change is made to the rendered coordinates.
            center = tuple(sum(a)/len(p) for a in zip(*p))
            inset = [mix(a,center,1e-6) for a in p]
            for key,q in bounds.query(p):
                if rec['kind']=='grass' and key in ('plant','stem','yards'):
                    continue
                if rec['kind']=='bed' and key in lawns:continue
                if key!=name and crosses(inset,q):
                    conflicts.append([name,key])
            bounds.add(p,(name,p))
        for x,y,dx,dy,n,u,v in rec.get('lines',[]):
            for j in range(n+1):
                for h in (0,1):
                    assert inside(x+j*dx+h*u,y+j*dy+h*v,[rec['corners']]), name
    if conflicts:
        raise ValueError(('Ground clearance',conflicts))
    print('Frontage ground review passed for',len(features),'features.')


def ribbon(t,rows,pitch):
    """Dressed concrete margins with recessed joints, no coplanar decals."""
    for (a,b),(c,d) in zip(rows,rows[1:]):
        length=.5*(dist(a,c)+dist(b,d))
        count=max(1,round(length/pitch))
        bands=[(0,0)]
        for k in range(1,count):
            bands.extend([(k/count-.015/length,0),(k/count,-.004),(k/count+.015/length,0)])
        bands.append((1,0))
        prev=None
        for v,dip in bands:
            left,right=mix(a,c,v),mix(b,d,v)
            margin=.065/dist(left,right)
            pts=[]
            for u in (0,margin,1-margin,1):
                x,y,h=mix(left,right,u)
                pts.append((x,y,h+dip))
            if prev:
                for k in range(3):
                    color='concrete:#bcb7ab' if k==1 else 'concrete:#a29d90'
                    if dip or prev_dip:
                        color='concrete:#767164'
                    panel(t,[prev[k],prev[k+1],pts[k+1],pts[k]],color)
                for k in (0,-1):
                    edge=(prev[k],pts[k])
                    upper=[(x,y,ground(x,y)+h) for x,y,h in edge]
                    lower=[(x,y,ground(x,y)) for x,y,h in edge]
                    t.at(*upper[0][:2]).face([*lower,*reversed(upper)],'concrete:#827b70')
            prev,prev_dip=pts,dip
    _side(t,[p[:2] for p in rows[-1]],rows[-1][0][2],0,'concrete:#827b70')


def walk_edges(t):
    """Dress the v20 walk edge, retaining its alignment and the street grade."""
    for key,sides in PLAN['streetEdges'].items():
        e=ROADS[key]
        assert min(hypot(*a) for a in e['p'])>=235
        q=_trim(e['p'],6.5,6.5)
        for sign in sides:
            assert e['walk'][int(sign>0)]==0
            start=sign*e['w']
            edge=_shift(q,start)
            _side(t,edge,.073,.024,'concrete:#8b8479')
            _band(t,q,start,start+sign*.14,.073,'concrete:#d0cab9')
            _band(t,q,start-sign*.29,start,.038,'concrete:#979488')
            _band(t,q,start-sign*.35,start-sign*.29,.036,'asphalt:#3d3e3e')
            for x,y,dx,dy in _stations(edge,.73,1.63,.31):
                a,b=sign*dy,-sign*dx
                _line(t,(x-.17*a,y-.17*b),(x-2.03*a,y-2.03*b),.023,.065,'#847d73')



def border(t,record):
    """Leaf sprays and alternating sedum, coneflowers and clipped evergreen."""
    from life import fan
    from random import Random
    from math import atan2, cos, sin, tau
    from land import drape
    p=record['corners']
    a,b,c,d=p
    key=record['outlines'][0]
    seed=key*2+int(record['id'][-1])
    random=Random(seed)
    width=dist(a,b)
    theta=atan2(b[1]-a[1],b[0]-a[0])
    drape(t,p,.024,'#564337')
    # A narrow brick curb follows the local terrain, below the walk surface.
    for x,y in zip(p,p[1:]+p[:1]):
        _line(t,x,y,.062,.034,'brick:#8e5943' if seed%5 else 'concrete:#b3a489')
    count=max(2,round(width/.81))
    greens=(('47573c','648047','8aa35d'),('305644','51745a','668666'),
            ('56612f','7a8f3e','a7b94b'),('564529','927432','c29747'))
    blooms=('#f1cc69','#f38762','#eff0dc','#de7684')
    colors=greens[(seed//5)%4]
    flower=blooms[seed%4]
    hedge=seed%3==0
    for j in range(count):
        u=(j+.5)/count
        x,y=mix(mix(a,b,u),mix(d,c,u),random.uniform(.42,.58))
        z=ground(x,y)+.026
        m=t.at(x,y)
        h=random.uniform(.74,.95) if hedge else random.uniform(.37,.73)
        for k in range(4):
            angle=theta+k*tau/4+.21
            point=(x+.126*cos(angle),y+.126*sin(angle),z+h*.41)
            fan(m,point,1.04,h*1.39,angle,.27,colors[(j+k)%2],random.uniform(-.16,.16))
        fan(m,(x,y,z+h*.79),1.13,.96,theta,1.19,colors[2])
        if hedge:continue
        for k in range(5):
            phase=k*2.4+j
            px,py=x+.29*cos(phase),y+.29*sin(phase)
            top=z+h*random.uniform(.69,1.01)
            # Each blossom has a warm face and a smaller upward petal layer.
            radius=random.uniform(.044,.075)
            dx,dy=radius*cos(theta),radius*sin(theta)
            m.face([(px-dx,py-dy,top),(px,py,top-radius),
                    (px+dx,py+dy,top),(px,py,top+radius)],flower)
            m.face([(px-dx,py-dy,top),(px-dy,py+dx,top+.019),
                    (px+dx,py+dy,top),(px+dy,py-dx,top+.019)],'#f4d79e')


def build():
    from kit import Tiles
    check()
    edges=Tiles('Walk edge')
    walk_edges(edges)
    edges.finish()
    for rec in PLAN['features']:
        t=Tiles('Ground '+rec['id'])
        if rec['kind']=='bed':
            border(t,rec)
        elif 'corners' in rec:
            p,kind=rec['corners'],rec['kind']
            top=.014 if kind=='grass' else .037
            shade=SHADES[kind]
            if kind=='grass' and rec['id'].startswith('NE-'):
                lawn=('grass:#819856','grass:#6f8d48','grass:#7d9955','grass:#88a056')
                shade=lawn[rec['outlines'][0]%len(lawn)]
            surface(t,[p],top,shade)
            if kind!='grass':
                _side(t,p+[p[0]],top,0,'concrete:#736f66')
            for x,y,dx,dy,n,u,v in rec.get('lines',[]):
                for j in range(n+1):
                    a,b=x+j*dx,y+j*dy
                    _line(t,(a,b),(a+u,b+v),.10,.05,'#d9d6c6')
        else:
            for rows in runs(rec):
                ribbon(t,rows,1.52 if rec['kind']=='walk' else 3.05)
        t.finish()


if __name__=='__main__':
    check()
