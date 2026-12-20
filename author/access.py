"""Canton frontage and parking details. Every dimension is in local metres.

Run in ordinary Python with a v16 checkout to migrate sparse aerial fits. Normal
Blender authoring reads the committed records and emits one spatially tiled scene.
"""
from collections import defaultdict
import json
from math import floor, hypot, dist
from pathlib import Path
import re
import sys

from land import ROOT, data, ground, drape
from life import inside, crosses, samples


def migrate(v16):
    fits = (Path(v16) / 'dist' / 'drive-fits.js').read_text()
    homes = json.loads((Path(v16) / 'dist' / 'houses.json').read_text())
    def records(name):
        return json.loads(re.search('export const ' + name + '=(.*)', fits).group(1))
    rows = []
    for kind, key in [('apron', 'placements'), ('walk', 'footways')]:
        for uid, spec in records(key).items():
            ident = int(uid)
            if not spec[1]:  # An open lawn vetoes a drive. It is not a zero-width drive.
                continue
            at = spec[0] / 10
            tone, width = (spec[2], spec[3] / 10) if kind == 'apron' else (6, spec[1] / 10)
            rows.append(dict(id=ident, edge=homes[ident][1], kind=kind, at=at, w=width, tone=tone))
    return rows


class Index:
    """A small broad phase for rejecting conflicting mapped features."""
    def __init__(self):
        self.grid = defaultdict(list)

    @staticmethod
    def cells(p):
        xs, ys = zip(*p)
        for i in range(floor(min(xs)/48), floor(max(xs)/48)+1):
            for j in range(floor(min(ys)/48), floor(max(ys)/48)+1):
                yield i, j

    def add(self, p, obj):
        for k in self.cells(p):
            self.grid[k].append(obj)

    def query(self, p):
        seen = set()
        for k in self.cells(p):
            for obj in self.grid[k]:
                if id(obj) not in seen:
                    seen.add(id(obj))
                    yield obj

    def occupied(self, p):
        return any(crosses(p, q) for q in self.query(p))


class Strip:
    def __init__(self, a, b):
        self.x, self.y = a
        self.length = dist(a, b)
        self.dx = (b[0]-a[0])/self.length
        self.dy = (b[1]-a[1])/self.length

    def point(self, along, across=0):
        return (self.x + along*self.dx - across*self.dy,
                self.y + along*self.dy + across*self.dx)

    def region(self, start, end, w, flare=0):
        return [self.point(start, -w/2), self.point(end, -w/2-flare),
                self.point(end, w/2+flare), self.point(start, w/2)]


def segments(p, width):
    for a,b in zip(p,p[1:]):
        if dist(a,b) > .01:
            seg = Strip(a,b)
            yield seg.region(0,seg.length,width)


def candidate(home, rec, roads):
    """Project a measured wall station toward the closest aligned street."""
    k, ring = rec['edge'], home['p']
    if k != home['front'] or 'facade' in home:
        return
    front = Strip(ring[k],ring[(k+1)%len(ring)])
    x,y = front.point(rec['at'])
    if abs(x)<175 and abs(y)<185:
        return
    near = None
    for line,e in roads.query([(x-40,y-40),(x+40,y+40)]):
        s = (x-line.x)*line.dx + (y-line.y)*line.dy
        if s<0 or s>line.length:
            continue
        origin = line.point(s)
        D = dist(origin,(x,y))
        if not 8 < D <= 37 or (near and near[0] < D):
            continue
        if min(dist(origin,e['p'][k]) for k in (0,-1)) < 10:
            continue
        approach = Strip(origin,(x,y))
        if front.dx*approach.dy-front.dy*approach.dx < .945:
            continue
        left = line.dx*approach.dy > line.dy*approach.dx
        walk = e['walk'][int(left)]
        # Preserve the existing walk uninterrupted, clipping the paving on
        # either side. A separate curb tongue fills a detached walk's verge.
        path = [e['w'] + .04, D-1.16]
        sections = []
        if walk == 0:
            path[0] += 3.12 if min(hypot(*pt) for pt in e['p'])<235 else 2.05
        elif walk > 0:
            path[0] += walk/10 + .73
            sections.append((e['w']+.04, e['w']+walk/10-.78))
        if path[1] - path[0] < 2.2:
            continue
        sections.append(tuple(path))
        near = D, approach, sections, e
    if near:
        return near[1:]


def plan(fits):
    buildings = json.loads((ROOT/'buildings.json').read_text())
    homes = {b['id']:b for b in buildings}
    hazards, roads, occupied = Index(), Index(), Index()
    for b in buildings:
        for p in [b['p'],*b.get('parts',[])]:
            hazards.add(p,p)
    for basename in ('life-obstacles','landmarks'):
        for p in json.loads((ROOT/(basename+'.json')).read_text()).get('obstacles',[]):
            hazards.add(p,p)
    for r in data['water']:
        hazards.add(r[0],r[0])
    for lines,width in ((data['rail'],4.4),(data['paths'],1.74)):
        for p in lines:
            for q in segments(p,width):
                hazards.add(q,q)
    for e in data['roads'] + data['otherRoads']:
        for a,b in zip(e['p'],e['p'][1:]):
            if dist(a,b)<.01:
                continue
            line=Strip(a,b)
            q=line.region(0,line.length,2*e['w'])
            hazards.add(q,q)
            if e.get('name') and e['class'] in ('local','secondary'):
                roads.add([a,b],(line,e))
    for ix, (kind,rings) in enumerate(data['covers']):
        if kind in ('parking','parking_space','pitch','track','apron','playground'):
            occupied.add(rings[0],rings[0])

    # Aerial side strips already have paving in the land layer. Use only the
    # unobstructed stretches for transverse expansion joints, without repaving.
    records = []
    for i, (x,y,u,v,w,tone) in enumerate(data['aprons']):
        side = Strip((u/10,v/10),(x/10,y/10))
        p = side.region(0,side.length,w/10)
        occupied.add(p,p)
        if tone<3 or side.length<5 or (abs(u)<1750 and abs(v)<1850):
            continue
        q = side.region(3.6,side.length-.45,w/10-.32)
        if not hazards.occupied(q):
            records.append(dict(kind='side',source=i,p=q))
    for rec in fits:
        home=homes.get(rec['id'])
        if not home:
            continue
        result=candidate(home,rec,roads)
        if not result:
            continue
        line, sections, e = result
        width=rec['w']
        cover=line.region(sections[0][0],sections[-1][1],width+.15)
        if hazards.occupied(cover) or occupied.occupied(cover):
            continue
        occupied.add(cover,cover)
        for index,(a,b) in enumerate(sections):
            if b-a < .32:
                continue
            p=line.region(a,b,width)
            records.append(dict(kind=rec['kind'],id=rec['id'],road=e['id'],
                                section=index,tone=rec['tone'],p=p))

    # A painted row offers much stronger placement evidence than a bearing
    # obtained from parked cars alone. Keep hardware out of lanes and vehicles.
    for lot in data['lots']:
        rings=data['covers'][lot['index']][1]
        for k,(x,y,dx,dy,n,u,v,stripe) in enumerate(lot['rows']):
            if not stripe or hypot(u,v)<4.7:
                continue
            for j in range(n):
                a=x+(j+.5)*dx,y+(j+.5)*dy
                if abs(a[0])<175 and abs(a[1])<185:
                    continue
                line=Strip(a,(a[0]+u,a[1]+v))
                p=line.region(.48,.72,1.62)
                q=line.region(.2,1.0,1.88)
                if not all(inside(*vtx,rings) for vtx in q) or hazards.occupied(q):
                    continue
                hazards.add(q,q)
                records.append(dict(kind='stop',lot=lot['index'],row=k,stall=j,p=p))
    # Only evaluate trunk clearances near actual candidate paving.
    probe=Index()
    for r in records:
        probe.add(r['p'],r)
    reject=set()
    for x,y,*_ in samples():
        p=[(x-.22,y-.22),(x+.22,y-.22),(x+.22,y+.22),(x-.22,y+.22)]
        for r in probe.query(p):
            if crosses(p,r['p']):
                reject.add(id(r))
    # Do not strand a curb tongue if the main section was rejected.
    blocked={(r['kind'],r['id']) for r in records if 'id' in r and id(r) in reject}
    return [rec for rec in records if id(rec) not in reject and (rec['kind'],rec.get('id')) not in blocked]


def write_coverage(items):
    rows=[dict(r,p=[[round(x,3),round(y,3)] for x,y in r['p']]) for r in items]
    output={'source':'USDA NAIP 2025 fitted strips, OSM parking, modeled hardware. See access.md.', 'items':rows}
    (ROOT/'access-coverage.json').write_text(json.dumps(output,separators=(',',':'))+'\n')


def build():
    from kit import Tiles
    source=json.loads((ROOT/'access.json').read_text())
    items=plan(source['fits'])
    write_coverage(items)
    counters=defaultdict(int)
    tiles=Tiles('Approaches')
    for rec in items:
        kind=rec['kind']
        counters[kind]+=1
        p=rec['p']
        if kind=='stop':
            # Follow local grade under the whole wheel stop. Chamfered upper
            # shoulders and anchor plates are modeled details.
            a,b,c,d=p
            axis=Strip(((a[0]+d[0])*.5,(a[1]+d[1])*.5),
                       ((b[0]+c[0])*.5,(b[1]+c[1])*.5))
            m=tiles.at(*a)
            lo=[(*v,ground(*v)+.017) for v in p]
            mid=[(*v,ground(*v)+.114) for v in p]
            upper=[(*v,ground(*v)+.173) for v in axis.region(.041,.199,1.55)]
            for i in range(4):
                m.face([lo[i-1],lo[i],mid[i],mid[i-1]],'concrete:#938d80')
                m.face([mid[i-1],mid[i],upper[i],upper[i-1]],'concrete:#ccc4ad')
            m.face(upper,'concrete:#e1d8bf')
            for off in (-.54,.54):
                x,y=axis.point(.12,off)
                m.cyl(x,y,ground(x,y)+.177,.027,.012,'metal:#454948',6)
            continue
        if kind!='side':
            tone=rec['tone']
            color=('asphalt:#777572' if tone<3 else
                   'concrete:#ada697' if tone<5 else 'concrete:#c6bdab' if tone<8 else 'concrete:#d6cdb9')
            drape(tiles,p,.032,color)
            if tone<3:
                continue
        width=dist(p[0],p[-1])
        a,b,c,d=p
        axis=Strip(((a[0]+d[0])*.5,(a[1]+d[1])*.5),((b[0]+c[0])*.5,(b[1]+c[1])*.5))
        pitch=1.4 if kind=='walk' else 2.96
        count=max(1,round(axis.length/pitch))
        for k in range(1,count):
            u=axis.length*k/count
            drape(tiles,axis.region(u-.018,u+.018,width-.06),.046,'#817e75')
        if width>4.36:
            drape(tiles,axis.region(.04,axis.length-.04,.041),.047,'#817e75')
    triangles=sum(len(face)-2 for m in tiles.meshes.values() for face in m.faces)
    print('Access',dict(counters),'tiles',len(tiles.meshes),'triangles',triangles)
    assert triangles<150000
    tiles.finish()


if __name__=='__main__':
    if len(sys.argv)>1:
        rows=migrate(sys.argv[1])
        source={'credit':'USDA NAIP 2025. Geometry alignment © OpenStreetMap contributors and Microsoft, ODbL 1.0. See access.md.',
                'fits':rows}
        (ROOT/'access.json').write_text(json.dumps(source,separators=(',',':'))+'\n')
    else:
        rows=json.loads((ROOT/'access.json').read_text())['fits']
    items=plan(rows)
    write_coverage(items)
    from collections import Counter
    print('Sections', Counter(r['kind'] for r in items))
    print('Front aprons and walks', Counter(tag for tag,id in set((r['kind'],r['id']) for r in items if 'id' in r)))
    print('Roads',len({r['road'] for r in items if 'road' in r}),'lots',len({r['lot'] for r in items if 'lot' in r}))
