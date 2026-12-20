"""Offline block and feature evidence inventory, no runtime dependencies."""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from pathlib import Path
from math import floor, hypot
from hashlib import sha256
import json

ROOT = Path(__file__).resolve().parents[1] / 'cities' / 'canton'
FILE = ROOT / 'buildings-coverage.json'
DOORS = {2678:'cup', 1979:'majestic', 4109:'harvester', 1642:'parlin', 2201:'wesley', 1002:'depot'}
FACADE = {2678:3, 3537:1, 1613:1, 3179:2, 6557:0, 1843:0, 1979:1, 4032:0, 5413:5, 4109:4}
FIELDS = ['facade','entrance','roof','materials','streetscape']


def load(name):
    return json.loads((ROOT/name).read_text(encoding='utf8'))


def center(ring):
    twice_area=x=y=0
    for (a,b),(c,d) in zip(ring,ring[1:]+ring[:1]):
        cross = a*d-c*b
        twice_area+=cross
        x+=(a+c)*cross
        y+=(b+d)*cross
    return (x/(3*twice_area), y/(3*twice_area))


def boundaries(parts):
    """Index nonhorizontal edges by integer northing for centroid queries."""
    rows = defaultdict(list)
    for i,rings in enumerate(parts):
        for ring in rings:
            for (a,b),(c,d) in zip(ring,ring[1:]+ring[:1]):
                if b==d:
                    continue
                for n in range(floor(min(b,d)),floor(max(b,d))+1):
                    rows[n].append((i,a,b,c,d))
    def district(x,y):
        active = [False]*len(parts)
        for i,a,b,c,d in rows[floor(y)]:
            if (b>y)!=(d>y) and x < a+(c-a)*(y-b)/(d-b):
                active[i] = not active[i]
        return active.index(True) if any(active) else -1
    return district


def streets(roads):
    """Exact minimum segment distance in metres. Ties break on stable road ID."""
    grid = defaultdict(list)
    w = 80
    for r in roads:
        p = r['p']
        for (a,b),(c,d) in zip(p,p[1:]):
            u,v=c-a,d-b
            inv = 1/(u*u+v*v or 1)
            for i in range(floor(min(a,c)/w),floor(max(a,c)/w)+1):
                for j in range(floor(min(b,d)/w),floor(max(b,d)/w)+1):
                    grid[i,j].append((a,b,u,v,inv,r['id']))

    def near(x,y):
        i,j=floor(x/w),floor(y/w)
        best=(float('inf'),'')
        step=0
        while True:
            for h in range(i-step,i+step+1):
                for k in range(j-step,j+step+1):
                    if max(abs(h-i),abs(k-j))!=step:
                        continue
                    for a,b,u,v,inv,r in grid.get((h,k),()):
                        t=max(0,min(1,((x-a)*u+(y-b)*v)*inv))
                        best=min(best,(hypot(x-a-u*t,y-b-v*t),r))
            if best[0] <= min(x-(i-step)*w,(i+step+1)*w-x,y-(j-step)*w,(j+step+1)*w-y):
                return best
            step+=1
    return near


def report():
    buildings = load('buildings.json')
    land = load('land.json')
    rooms = {q['id']:q for q in load('rooms.json')}
    stops = {q['id']:q for q in load('stops.json')}
    district,near = boundaries(land['city']),streets(land['roads'])
    groups = {r['id']:dict(road=r['id'],name=r['name'],width_m=round(r['w']*2,3),
                           streetscape='aerial-section' if r['fitted'] else 'model-section',
                           boundaryParts=sorted({district(x,y) for x,y in r['p']}),
                           gaps=Counter(),features=[]) for r in land['roads']}
    evidence = {k:Counter() for k in FIELDS}
    totals,boundary,missing = Counter(),Counter({'0':0,'1':0,'-1':0}),Counter()
    for b in buildings:
        p = b['p']
        i = b['id']
        e = FACADE.get(i,b['front'])
        before,after = p[e],p[(e+1)%len(p)]
        use = DOORS.get(i)
        doors = rooms.get(use, {}).get('doors', [])
        point = stops[use]['pose'][:2] if use in stops else [(a+c)/2 for a,c in zip(before,after)]
        meters,r = near(*point)
        group=groups[r]
        place=district(*center(p))
        boundary[str(place)] += 1
        f=b.get('facade',{})
        photo = b['status']=='photo'
        drawing = b['status']=='drawing'
        front = ('photo-layout' if f else 'photo-cues') if photo else b['status']
        entry = 'linked' if doors else ('photo-layout' if photo and 'd' in f.get('front',[]) else 'unverified')
        roof = ['estimated','envelope','flat-fit','ridge-fit','hip-fit'][b.get('fit',[0]*4)[3]]
        if i==1614:
            roof='partial-grid'
        material = 'photo-colors' if photo and f else 'roof-sample' if b.get('tone') else 'estimated'
        street = group['streetscape']
        values = [front,entry,roof,material,street]
        # Only available support is counted. An inferred front still needs a
        # photograph even when the property has an address or listing.
        gaps = [k for k,ok in zip(FIELDS,[photo or drawing,entry!='unverified',
                roof not in ('estimated','envelope','partial-grid'),material=='photo-colors',
                street=='aerial-section']) if not ok]
        for k,v in zip(FIELDS,values):
            evidence[k][v]+=1
        group['gaps'].update(gaps)
        missing.update(gaps)
        totals[b['status']]+=1
        item=dict(id=i,part=place,offset_m=round(meters,2),facade=front,entrance=entry,
                  roof=roof,materials=material,confidence=f.get('confidence','unrated'),gaps=gaps)
        if b.get('source'):
            item.update(reference=b['source'],captureDate=None,rights='reference-only')
        if drawing:
            item.update(captureDate='2000',study='HABS IL-1209, item il0896',detail='redcrest.md')
        if i==1614:
            item.update(study='2022 USGS 3DEP and 2025 USDA NAIP, tile 65',detail='school.md',
                        roofGap='Northeast enclosure and height inferred from the later roof and neighboring elevations.')
        if doors:
            item.update(room=use,doors=len(doors))
        group['features'].append(item)
    return dict(format=1,unit='one outline record, not a verified property or household',
            attribution='© Microsoft and © OpenStreetMap contributors. ODbL 1.0. See buildings.md.',
            inputs={name:sha256((ROOT/name).read_bytes()).hexdigest()
                    for name in ('buildings.json','land.json','rooms.json','stops.json')},
            sources={
                'outline':'buildings.json[id].origin. Microsoft ML footprints uploaded 2026-02-23, ODbL 1.0. IDs 7783+ use public-domain 2022 USGS 3DEP and 2025 USDA NAIP studies.',
                'facade':'Look up the matching id in buildings.json for source, note and facade details. Reference-only, photographer rights retained. Capture date unknown unless independently documented. Confidence rates identity only.',
                'roof':'2022 USGS 3DEP and 2025 USDA NAIP, public domain. Codes describe available evidence. Some authored shapes supersede fits.',
                'entrance':'2026-12-20 v16 study and rooms.json, modeled approaches. Linked means playable, never surveyed or guaranteed to match the physical door.',
                'streetscape':'2026 TIGER/Line centerlines and 2025 USDA NAIP, public domain. Nearest road to front midpoint or exterior stop. Streetscape gaps measure cross-section support only. Furniture and exact curb positions are not verified.',
                'limitations':'Redcrest has HABS measured elevation drawings. Field recognition, current occupancy and complete materials and entrance schedules remain unverified. Empty gap lists mean evidence exists in these categories only.'},
            summary=dict(outlines=len(buildings),featuresByStatus=totals,partCentroids=boundary,
                         roadSegments=len(groups),segmentsWithFeatures=sum(bool(g['features']) for g in groups.values()),
                         support=evidence,gaps=missing),
            blocks=[groups[k] for k in sorted(groups)])


def serialize(result):
    pretty = json.dumps({k:v for k,v in result.items() if k!='blocks'},ensure_ascii=False,indent=2)
    lines = [pretty.rstrip()[:-1].rstrip()+',','  "blocks": [']
    for group in result['blocks']:
        lines.append('    '+json.dumps(group,ensure_ascii=False,separators=(',',':'))+',')
    lines[-1]=lines[-1][:-1]
    return '\n'.join(lines+['  ]','}',''])


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true',help='Fail on stale or missing report')
    args=parser.parse_args()
    result=report()
    target=serialize(result)
    if args.check:
        if not FILE.is_file() or FILE.read_text(encoding='utf8')!=target:
            raise SystemExit('Stale inventory. Run python author/buildings_report.py')
    else:
        FILE.write_text(target,encoding='utf8')
    print(json.dumps(result['summary'],indent=2))
