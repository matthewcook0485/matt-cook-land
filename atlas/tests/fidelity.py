"""Canton evidence audit. See docs/fidelity.md for predeclared tests and limits."""
import argparse
import csv
import gzip
import io
import json
import math
import statistics as stats
import struct
import subprocess
from collections import Counter, defaultdict
from functools import lru_cache
from hashlib import sha256
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
DATA = HERE.parent / 'cities' / 'canton'
DOC = HERE / 'docs'
SURVEY = DOC / 'fidelity-survey.csv'
GEO = HERE / '.cache' / 'geometry'
# Nearest seed district cells in the Canton design package, X east, Z north.
SEEDS = [
    (120, 15), (-1180, -320), (-3000, 240), (-3540, 1370), (-1750, 3170),
    (-780, 1630), (90, 3480), (1030, 1250), (2330, 510), (4530, 1710),
    (1090, -925), (530, -2270), (-260, -870),
]
LABELS = ['Downtown', 'Square & Depot (outer)', 'Wallace & west grid', 'Locust works',
          'Ingersoll field', 'Lakeland', 'Big Creek', 'North Main', 'Northeast grid',
          'East Chestnut', 'Canton Lake district', 'Southeast grid', 'South Fifth',
          'Graham & south grid']
ANCHORS = ['1946', '1614', '3537', '1979', '1002', '4109', '2678', '3227']
LAND = json.loads((DATA / 'land.json').read_bytes())
GRID = struct.unpack('<332929h', (DATA / 'land.bin').read_bytes())
OUTLINES = {str(b['id']): b for file in ['buildings', 'additions']
            for b in json.loads((DATA / (file + '.json')).read_bytes())}


def require(test, msg):
    if not test:
        raise ValueError(msg)


def center(p):
    moments = [(a*d-b*c, a+c, b+d) for (a,b),(c,d) in zip(p,p[1:]+p[:1])]
    scale = 3 * sum(q[0] for q in moments)
    return [sum(q[0]*q[d] for q in moments) / scale for d in (1,2)]


def stratum(p):
    if math.hypot(*p) <= 250:
        return 0
    return 1 + min(range(len(SEEDS)), key=lambda i: math.dist(p, SEEDS[i]))


def edge_index(rings):
    edges = defaultdict(list)
    for p in rings:
        for (x,y),(u,v) in zip(p,p[1:]+p[:1]):
            if y == v:
                continue
            for row in range(math.floor(min(y,v)), math.floor(max(y,v))+1):
                edges[row].append((x,y,u,v))
    return edges


def inside(edges, x, y):
    return bool(sum((b>y) != (d>y) and x < a+(y-b)*(c-a)/(d-b)
                    for a,b,c,d in edges.get(math.floor(y), ())) % 2)


LIMITS = [edge_index(rings) for rings in LAND['city']]


def ground(x, y):
    """Triangular interpolation of the 20 m DTM with NE-SW diagonal."""
    col, row = (5120+x)/20, (6400-y)/20
    i, j = math.floor(col), math.floor(row)
    a, b = col-i, row-j
    p = i + 577*j
    if a+b <= 1:
        return .01*((1-a-b)*GRID[p] + a*GRID[p+1] + b*GRID[p+577])
    return .01*((a+b-1)*GRID[p+578] + (1-b)*GRID[p+1] + (1-a)*GRID[p+577])


def rank(ident):
    return sha256(('canton/audit/1/' + ident).encode()).digest()


def frame():
    groups = defaultdict(list)
    buffer = []
    for ident, b in OUTLINES.items():
        p = center(b['p'])
        require(not inside(LIMITS[0], *p), 'New detached lake outline. Re-baseline audit.')
        if inside(LIMITS[1], *p):
            groups[stratum(p)].append(ident)
        else:
            buffer.append(ident)
    require(len(groups) == 14 and len(buffer) == 1114 and len(OUTLINES) == 7915, 'Changed inventory')
    sample = {s: sorted(groups[s], key=rank)[:24] for s in sorted(groups)}
    return groups, buffer, sample


def lattice(ident):
    ring = OUTLINES[ident]['p']
    edges = edge_index([ring])
    xs, ys = zip(*ring)
    points = []
    for row in range(math.ceil((6075-max(ys))/1.5), math.floor((6075-min(ys))/1.5)+1):
        for col in range(math.ceil((min(xs)+4825)/1.5), math.floor((max(xs)+4825)/1.5)+1):
            x, y = 1.5*col-4825, 6075-1.5*row
            if inside(edges,x,y):
                points.append((rank(f'{ident}/{col}/{row}'), col, row, x, y))
    return sorted(points)[:40]


def audit_list(sample):
    return list(dict.fromkeys([i for ids in sample.values() for i in ids] + ANCHORS))


def survey(sample, archive):
    """Recreate the compact, public-domain laser observations from archived tiles."""
    @lru_cache(maxsize=144)
    def grid(tile):
        name = archive/'elevation'/f'{tile}.dat'
        if not name.exists():
            return None
        data = gzip.decompress(name.read_bytes())
        require(len(data)==406352, f'Unexpected class grid {name}')
        return data

    out = io.StringIO()
    writer = csv.writer(out, lineterminator='\n')
    writer.writerow(['outline', 'district', 'class6_decimetres_div2'])
    for ident in audit_list(sample):
        values = []
        for _, col, row, x, y in lattice(ident):
            page = grid(col//600+12*(row//600))
            k = col%600 + 601*(row%600)
            z = -1 if page is None else page[k] if page[601**2+k//8] & (128>>(k%8)) else 0
            values.append(str(z))
        writer.writerow([ident, stratum(center(OUTLINES[ident]['p'])), ' '.join(values)])
    return out.getvalue()


def observations(sample):
    with SURVEY.open(newline='') as source:
        rows = list(csv.reader(source))[1:]
    require([r[0] for r in rows] == audit_list(sample), 'Survey panel changed')
    pts = {}
    for ident, s, values in rows:
        require(int(s)==stratum(center(OUTLINES[ident]['p'])), f'District moved {ident}')
        cells = lattice(ident)
        zs = list(map(int, values.split()))
        require(len(zs)==len(cells) and all(-1<=z<=255 for z in zs), f'Bad survey {ident}')
        pts[ident] = [(p[3],p[4],z) for p,z in zip(cells,zs)]
    return pts


def points_along_road(road):
    p = road['p']
    pairs = list(zip(p,p[1:]))
    half = sum(math.dist(a,b) for a,b in pairs)/2
    for a,b in pairs:
        span = math.dist(a,b)
        if span and half <= span:
            dx,dy = [(v-u)/span for u,v in zip(a,b)]
            x,y = a[0]+half*dx, a[1]+half*dy
            w = road['w']-.5
            return [(x-t*dy, y+t*dx) for t in (0, w, -w)]
        half -= span
    raise ValueError(road['id'])


def probes_in_part(part):
    xs, ys = zip(*LAND['city'][part][0])
    step = (10,40)[part]
    def axis(values, offset):
        return [v*step + offset for v in range(math.floor(min(values)/step),
                                                 math.floor(max(values)/step)+1)]
    return [(x,y) for x in axis(xs, .428125*step) for y in axis(ys,.309375*step)
            if inside(LIMITS[part], x,y)]


def pane_targets(ident):
    b = OUTLINES[ident]
    f = b.get('facade',{})
    if b['status'] != 'photo' or not f or not b.get('source'):
        return []
    p, edge = b['p'], b['front']
    a,b = p[edge], p[(edge+1)%len(p)]
    width = math.dist(a,b)
    dx,dy = [(v-u)/width for u,v in zip(a,b)]
    positions = f.get('frontAt',[])
    front = f.get('front',[])
    result = []
    for j,kind in enumerate(front):
        if kind == '-' or (kind == 'g' and 'garageEdge' in f):
            continue
        # A coded opening order alone gives no observed horizontal station.
        if j >= len(positions):
            continue
        fraction = positions[j]
        result.append((a[0]+dx*width*fraction, a[1]+dy*width*fraction, dx,dy))
    return result


class Probe:
    def __init__(self,x,y):
        self.x, self.y, self.z = x, y, ground(x,y)
        self.top = -math.inf
        self.terrain = self.asphalt = self.concrete = self.glass = False


def fetch(directory, descriptor):
    content = (directory / descriptor['file']).read_bytes()
    require(sha256(content).hexdigest() == descriptor['sha256'], 'Incorrect file digest')
    return content


def geometry(directory, index):
    """Yield near-field static triangles as east, up, south integer millimetres."""
    for tile in index['tiles'].values():
        for level in ('far','mid','near'):
            if level not in tile:
                continue
            desc = tile[level]
            body = gzip.decompress(fetch(directory,desc))
            magic, n, batches, count = struct.unpack_from('<4sIII',body)
            offset = 16 + batches*32
            require(magic == b'GEO1' and n == desc['triangles']
                    and len(body) == offset+40*n+count*28, 'Bad GEO1 package')
            yield from struct.iter_unpack('<9i3xB', memoryview(body)[offset:offset+40*n])
    for detail in index['details']:
        blob = fetch(directory,detail)
        length = struct.unpack_from('<I',blob,12)[0]
        doc = json.loads(blob[20:20+length])
        binary = memoryview(blob)[28+length:]
        def read(idx,fmt):
            acc = doc['accessors'][idx]
            view = doc['bufferViews'][acc['bufferView']]
            require('byteStride' not in view and 'sparse' not in acc, 'GLB layout changed')
            k = view.get('byteOffset',0) + acc.get('byteOffset',0)
            return list(struct.iter_unpack(fmt,binary[k:k+acc['count']*struct.calcsize(fmt)]))
        x, y, z = detail['anchor']
        for node in doc['nodes']:
            require(set(node) <= {'name','mesh'}, 'GLB has new transforms')
            for prim in doc['meshes'][node['mesh']]['primitives']:
                verts = read(prim['attributes']['POSITION'],'<3f')
                mm = [(round((x+a)*1000), round((z+b)*1000), round((c-y)*1000)) for a,b,c in verts]
                typ = doc['accessors'][prim['indices']]['componentType']
                idx = [i for i, in read(prim['indices'],{5123:'<H',5125:'<I'}[typ])]
                for k in range(0,len(idx),3):
                    yield (*mm[idx[k]],*mm[idx[k+1]],*mm[idx[k+2]],0)


class SceneChecks:
    def __init__(self, points, nav):
        self.bins = defaultdict(list)
        self.panes = defaultdict(list)
        self.windows = {}
        self.grid = [[self.add(x,y) for x,y in probes_in_part(k)] for k in (0,1)]
        self.roads = {r['id']:[self.add(x,y) for x,y in points_along_road(nav.get(r['id'],r))] for r in LAND['roads']}
        self.lasers = {i:[(self.add(x,y),.2*z) for x,y,z in p if z>=9] for i,p in points.items()}
        for ident in points:
            group = self.windows[ident] = []
            for x,y,u,v in pane_targets(ident):
                point = Probe(x,y)
                group.append(point)
                for a in range(math.floor((x-1.2)/20),math.floor((x+1.2)/20)+1):
                    for b in range(math.floor((y-1.2)/20),math.floor((y+1.2)/20)+1):
                        self.panes[a,b].append((point,u,v))

    def add(self, x, y):
        probe = Probe(x,y)
        self.bins[math.floor(x/20),math.floor(y/20)].append(probe)
        return probe

    def trace(self, faces):
        """Shoot vertical rays into triangle spans. Retain highest solid hit, pavement and grade."""
        for ax,ah,az,bx,bh,bz,cx,ch,cz,tag in faces:
            if tag >= 128 or tag == 12:
                continue
            ay,by,cy = -az,-bz,-cz
            if tag == 8 or tag >= 64:
                x = (min(ax,bx,cx) + max(ax,bx,cx))/2000
                y = (min(ay,by,cy) + max(ay,by,cy))/2000
                h = (min(ah,bh,ch) + max(ah,bh,ch))/2000
                for p,u,v in self.panes.get((math.floor(x/20),math.floor(y/20)),()):
                    if (0<h-p.z<=3.5 and abs((x-p.x)*u + (y-p.y)*v) <= .45 and
                            -.002 <= (x-p.x)*v-(y-p.y)*u <= 1.0):
                        p.glass = True
            ux,uy,vx,vy = bx-ax,by-ay,cx-ax,cy-ay
            det = ux*vy-uy*vx
            if not det:
                continue
            left,right = min(ax,bx,cx), max(ax,bx,cx)
            bottom,top = min(ay,by,cy), max(ay,by,cy)
            for i in range(left//20000, right//20000+1):
                for j in range(bottom//20000,top//20000+1):
                    for p in self.bins.get((i,j),()):
                        x,y = p.x*1000, p.y*1000
                        if not (left<=x<=right and bottom<=y<=top):
                            continue
                        s = ((x-ax)*vy-(y-ay)*vx)/det
                        t = ((y-ay)*ux-(x-ax)*uy)/det
                        if s < -1e-8 or t < -1e-8 or s+t>1.00000001:
                            continue
                        z = (ah+s*(bh-ah)+t*(ch-ah)) / 1000 - p.z
                        p.top = max(p.top,z)
                        if abs(z)<=.3:
                            p.terrain = True
                            if tag==2:
                                p.concrete = True
                            if tag==1:
                                p.asphalt = True

    def evaluate(self, ident, points):
        rays = self.lasers[ident]
        n = len(rays)
        heights = [abs(p.top-z) for p,z in rays]
        hits = sum(p.top>=1.8 for p,_ in rays)
        enough = n>=4 and 2*n >= len(points)
        placement = enough and hits >= .8*n
        mae = stats.median(heights) if n else None
        mass = placement and mae<=1.5 and sum(e<=2.5 for e in heights)>=.75*n
        panes = self.windows[ident]
        match = sum(p.glass for p in panes)
        front = len(panes)>=2 and match >= .75*len(panes)
        return dict(nodes=len(points), positive=n, hits=hits,
                    median_abs_m=round(mae,2) if mae is not None and math.isfinite(mae) else '',
                    coded=len(panes), aligned=match, place=int(placement), mass=int(mass), front=int(front))


def aerial_page(sample, archive):
    """Local, read-only overlay viewer. Source pages remain untouched."""
    import html
    views = []
    for d, ids in sample.items():
        for ident in ids[:3]:
            ring = OUTLINES[ident]['p']
            xs,ys = zip(*ring)
            span = max(32, 1.45*(max(xs)-min(xs)), 1.45*(max(ys)-min(ys)))
            left, top = (min(xs)+max(xs)-span)/2, (min(ys)+max(ys)+span)/2
            images = []
            for col in range(math.floor((left+4825)/900), math.floor((left+span+4825)/900)+1):
                for row in range(math.floor((6075-top)/900), math.floor((6075-top+span)/900)+1):
                    tile = (archive / 'air' / f'{col+row*12}.webp').relative_to(archive).as_posix()
                    images.append(f'<image x="{col*900-4825-left}" y="{top-6075+row*900}" '
                                  f'width="900" height="900" href="{html.escape(tile)}"/>')
            loop = ' '.join(f'{x-left},{top-y}' for x,y in ring)
            views.append(f'<section><div>{d:02} · {ident} · {span:.0f} m</div>'
                         f'<svg viewBox="0 0 {span} {span}">{"".join(images)}'
                         f'<polygon points="{loop}" stroke="#3affff" stroke-width="1.5" '
                         f'vector-effect="non-scaling-stroke" fill="none"/></svg></section>')
    return """<!doctype html><meta charset="utf-8"><title>Canton 2025 audit</title>
    <style>body {margin:0; background:#151921; color:white; font:16px/26px sans-serif}
    main {display:grid; grid-template-columns:repeat(5,240px); gap:6px}
    svg {width:240px;height:240px;display:block} section:hover polygon {display:none}</style>
    <main>""" + ''.join(views) + """</main>USDA NAIP 2025 · outlines © Microsoft,
    © OpenStreetMap contributors · ODbL 1.0 · hover to hide the ring"""


def read_pack(root, desc):
    return json.loads(gzip.decompress(fetch(root,desc)))


def load_assets(root):
    if (root/'levels.json').is_file():
        catalogue = json.loads((root/'levels.json').read_bytes())
        index = read_pack(root,next(entry for entry in catalogue if entry['id']=='canton'))
        index['outlines'] = read_pack(root,index['entities'])['outlines']
        nav = read_pack(root,index['nav'])
        require(fetch(root,index['ground']) == (DATA/'land.bin').read_bytes(), 'Ground grid changed')
    else:
        index = json.loads((root/'geometry.json').read_bytes())
        code = "import {cantonNav} from './game/nav-build.mjs';process.stdout.write(JSON.stringify(cantonNav().nav))"
        nav = json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=HERE))
    require(index.get('pilot') is False and index.get('version')==1, 'Needs full v1 geometry')
    require(index['materials'][:9]==['flat','asphalt','concrete','grass','water','brick','roof','siding','glass'],
            'Material tags changed')
    require(nav['city']==LAND['city'], 'Municipal boundary mismatch')
    require(len(OUTLINES)==len(nav['buildings']) and
            {str(b['id']):b['p'] for b in nav['buildings']}=={i:b['p'] for i,b in OUTLINES.items()},
            'Outline identity or registration changed')
    require(OUTLINES.keys() == index['outlines'].keys(), 'Unexpected visual ID set')
    require(len(nav['roads'])==len(LAND['roads']), 'Changed road count')
    return index, {r['id']:r for r in nav['roads']}


def weighted(groups, sample, measure):
    """Finite population correction applies to sampling within each known stratum."""
    population = sum(len(ids) for ids in groups.values())
    mean = variance = equal = 0
    for d, ids in sample.items():
        N, n = len(groups[d]), len(ids)
        values = [measure(i) for i in ids]
        weight = N/population
        mean += weight * stats.mean(values)
        equal += stats.mean(values)/len(sample)
        if N>n:
            variance += weight**2 * (1-n/N) * stats.variance(values)/n
    return mean,equal,1.96 * math.sqrt(variance)


def nearest_road(point):
    x,y = point
    def distance(a,b):
        vx,vy = b[0]-a[0], b[1]-a[1]
        u,v = x-a[0],y-a[1]
        t = max(0,min(1,(u*vx+v*vy)/(vx*vx+vy*vy or 1)))
        return math.hypot(u-vx*t,v-vy*t)
    return min((distance(a,b),r['id']) for r in LAND['roads'] for a,b in zip(r['p'],r['p'][1:]))[1]


def roads_report(checks, nav, present, results, city_ids):
    alleys = json.loads((DATA/'frontage-ground.json').read_bytes())['alleyHalfWidth']
    known = json.loads((DATA/'buildings-coverage.json').read_bytes())
    assigned = {r['road']:[str(f['id']) for f in r['features']] for r in known['blocks']}
    for ident in OUTLINES:
        if ident.startswith('IL'):
            assigned[nearest_road(center(OUTLINES[ident]['p']))].append(ident)
    require(Counter(i for ids in assigned.values() for i in ids) == Counter(OUTLINES.keys()), 'Block inventory changed')
    rows = []
    for r in LAND['roads']:
        ident = r['id']
        parts = [j for j,e in enumerate(LIMITS) if any(inside(e,*pt) for pt in r['p'])]
        span = 'lake' if 0 in parts else 'main' if 1 in parts else 'buffer'
        road = nav.get(ident, {})
        matched = all(r[k] == road.get(k) for k in ['p','a','b','name'])
        ids = assigned[ident]
        records = [results[i] for i in ids if i in results]
        rows.append(dict(link=ident, area=span, mapped=int(matched), width_fit=int(r['fitted']),
                         paving_hits=sum(p.concrete if ident in alleys else p.asphalt for p in checks.roads[ident]),
                         registered=len(ids), municipal=sum(i in city_ids for i in ids),
                         in_tiles=sum(present(i) for i in ids), tested=len(records),
                         place=sum(b['place'] for b in records), mass=sum(b['mass'] for b in records),
                         front=sum(b['front'] for b in records),
                         photo_or_drawing=sum(OUTLINES[i]['status'] in ['drawing','photo'] for i in ids)))
    return rows


def csv_text(rows):
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=list(rows[0]),lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue()


def area(part):
    def ring(p):
        return abs(sum(a*d-b*c for (a,b),(c,d) in zip(p,p[1:]+p[:1]))/2)
    outer, *holes = LAND['city'][part]
    return ring(outer) - sum(map(ring,holes))


def report(root, groups, buffer, sample, obs):
    index, nav = load_assets(root)
    checks = SceneChecks(obs,nav)
    checks.trace(geometry(root,index))
    results = {i:checks.evaluate(i,p) for i,p in obs.items()}
    selected = [i for ids in sample.values() for i in ids]
    city = {i for ids in groups.values() for i in ids}
    def present(i):
        cell = index['tiles'].get(index['outlines'][i],{})
        return any(cell.get(k,{}).get('triangles') for k in ('far','mid','near'))
    entities = sum(present(i) for i in city)
    streets = roads_report(checks, nav, present, results, city)
    links = [row for row in streets if row['area']!='buffer']
    lake = [row for row in links if row['area']=='lake']
    require((len(links),len(lake))==(1365,4),'Road boundary frame changed')
    paved = lambda rows: sum(r['paving_hits']==3 for r in rows)
    measured = sum(r['width_fit'] for r in links)
    fitted = [r for r in links if r['width_fit'] and r['mapped']]
    mapped = sum(r['mapped'] for r in links)
    env = paved(fitted)/len(links)
    ground_areas = [area(k) for k in (0,1)]
    grid = checks.grid
    hits = [sum(p.terrain for p in g) for g in grid]
    coverage = sum(a*n/len(g) for a,n,g in zip(ground_areas,hits,grid))/sum(ground_areas)
    scene = (entities/len(city) + mapped/len(links) + coverage)/3
    keys = ('place','mass','front')
    score = lambda i: (scene + env + sum(results[i][k] for k in keys))/5
    overall, sensitivity, margin = weighted(groups,sample,score)
    notes = [
        '# Canton reconstruction audit',
        '',
        f'**{100*overall:.1f} / 100** on the [declared evidence rubric](fidelity.md). '
        f'The approximate sampling interval is {100*(overall-margin):.1f}–{100*(overall+margin):.1f} '
        f'points. Weighting each of the 14 areas equally instead gives {100*sensitivity:.1f}. '
        'The target of 75 remains unproven. This estimate measures agreement with available sources. '
        'It excludes uncertainty about source accuracy and age, artistry and recognition by local residents.',
        '',
        '| Measure | Observed checks | Weighted points out of 100 |',
        '|---|---|---:|',
        f'| Scene coverage | {entities}/{len(city)} ID references, {mapped}/{len(links)} road matches, '
        f'{sum(hits)}/{sum(map(len,grid))} ground probes | {100*scene:.1f} |',
    ]
    for label,k in zip(['Placement','Massing','Coded front openings'],keys):
        m,e,ci = weighted(groups,sample,lambda i: results[i][k])
        count = sum(results[i][k] for i in selected)
        notes.append(f'| {label} | {count}/{len(selected)} outlines sampled | {100*m:.1f} ± {100*ci:.1f} |')
    notes += [
        f'| Environment | {paved(fitted)}/{len(links)} links with supporting aerial width and paving across section | {100*env:.1f} |',
        '',
        'Sample fractions above are unweighted. The last column corrects for different sampling rates. '
        'Each row contributes one fifth of the score. A single number cannot resolve the missing evidence.',
        '',
        '## Geography',
        '',
        f'The main part has {hits[1]}/{len(grid[1])} grade probes. The {ground_areas[0]:,.0f} m² detached '
        f'Lake Breeze part has {hits[0]}/{len(grid[0])} and {paved(lake)}/{len(lake)} paved road sections. '
        f'Together they cover {sum(ground_areas)/1e6:.4f} km² of Census land and water after holes. '
        f'{paved(links)}/{len(links)} municipal sections have visible pavement at all three positions. '
        f'{measured} have a fitted width. Unfitted links get no environment credit.',
        '',
        f'The buffer has {sum(present(i) for i in buffer)}/{len(buffer)} outline references. Across both areas, '
        f'{sum(r["mapped"] for r in streets)}/{len(streets)} link IDs match centerlines and graph endpoints. '
        f'{paved(streets)} have all three paving hits. See [every road and block](fidelity-blocks.csv).',
        '',
        '## District sample',
        '',
        '| Region | Outlines | Sampled | Placement | Massing | Coded front openings |',
        '|---|---:|---:|---:|---:|---:|',
    ]
    for d,ids in sample.items():
        counts = [sum(results[i][k] for i in ids) for k in keys]
        notes.append(f'| {LABELS[d]} | {len(groups[d])} | {len(ids)} | ' + ' | '.join(map(str,counts))+' |')
    evid = Counter(OUTLINES[i]['status'] for i in city)
    total = lambda k: sum(results[i][k] for i in selected)
    unsupported = sum(results[i]['positive']<max(4,results[i]['nodes']/2) for i in selected)
    notes += [
        '',
        f'[Individual checks](fidelity-checks.csv) use {total("nodes"):,} lattice positions, including '
        f'{total("positive"):,} positive building returns. {unsupported} sampled rings lack the minimum '
        'laser support for placement. A later roof or data gap can produce the same outcome as a misplaced model.',
        '',
        f'{total("aligned")}/{total("coded")} coded openings in the sample align with a glass panel. '
        'The test cannot certify the identity or use of a door, its trim, or a full elevation. '
        f'Across municipal outlines the source register has {evid["photo"]} photo-informed entries, '
        f'{evid["drawing"]} historical drawing, {evid["location"]} location-only and {evid["inferred"]} inferred. '
        'No complete properties, grounds, entrances or interiors are certified by these checks.',
        '',
        '## Eight civic checks',
        '',
        'The threshold here concerns massing. The historic and commercial evidence is more specific than the '
        'regular opening test, so these details need their own visual review. No additional points are awarded.',
        '',
        '| Site | ID | Positive returns | Median absolute height error (m) | Massing |',
        '|---|---|---:|---:|---|',
    ]
    for i in ANCHORS:
        q = results[i]
        name = OUTLINES[i]['name'].split(' · ')[0]
        notes.append(f'| {name} | {i} | {q["positive"]}/{q["nodes"]} | {q["median_abs_m"]} | '
                     f'{"within thresholds" if q["mass"] else "review"} |')
    notes += [
        '',
        'The current library at 205 W Chestnut is a priority for review. Its registered design height '
        'is 6.9 m. The 38 positive returns have a median of 4.0 m over local grade. The exterior '
        'design is inferred. See [the evidence limits](../../cities/canton/library-seam.md).',
        '',
        'The height test also requires at least three quarters of supported points within 2.5 m. '
        'Multiple roof levels, overhangs and large equipment can affect the median and the tail differently. '
        'See [the separate 2025 aerial review](fidelity-aerial.md) for conflicting and obscured outlines.',
        '',
        'This is an offline mesh audit of the full additive geometry, including the textured landmark, '
        'without instanced trees, player, vehicles or moving objects. It does not test draw visibility, '
        'browser speed or control behavior. Reproduce from the matching build using the [audit instructions](fidelity.md).',
    ]
    records = [dict(outline=i,district=f'{stratum(center(OUTLINES[i]["p"])):02}',sample=int(i in selected),
                    civic=int(i in ANCHORS),tier=OUTLINES[i]['status'],**results[i]) for i in results]
    return {'fidelity-results.md':'\n'.join(notes)+'\n',
            'fidelity-checks.csv':csv_text(records), 'fidelity-blocks.csv':csv_text(streets)}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive',type=Path,help='Check pinned survey against archived v16 dist')
    parser.add_argument('--viewer',action='store_true',help='Write a local aerial overlay viewer in archive')
    parser.add_argument('--assets',type=Path,default=HERE/'dist',help='Full dist or geometry cache directory')
    parser.add_argument('--refresh',action='store_true',help='Update result tables after review')
    parser.add_argument('--sources-only',action='store_true',help='Verify panel without reading geometry')
    args = parser.parse_args()
    groups, buffer, sample = frame()
    require(abs(ground(0,0)-1.36)<1e-8 and len(LAND['city'][1])==8,'Frame check failed')
    obs = observations(sample)
    print(len(OUTLINES),'outlines,',sum(map(len,sample.values())),'sampled,',len(obs),'including civic checks')
    if args.archive:
        require(survey(sample,args.archive)==SURVEY.read_text(), 'Laser panel mismatch')
        if args.viewer:
            (args.archive/'audit.html').write_text(aerial_page(sample,args.archive), encoding='utf8')
    if not args.sources_only:
        for name,content in report(args.assets,groups,buffer,sample,obs).items():
            output = DOC/name
            if args.refresh:
                output.write_text(content, encoding='utf8')
            else:
                require(output.read_text(encoding='utf8')==content, 'Stale '+name)
            print(name, sha256(content.encode()).hexdigest())
