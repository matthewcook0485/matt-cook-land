"""Optional, source-only second-extract audit. Requires GDAL / OGR with GEOS."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
import math
from pathlib import Path
import sys

from osgeo import ogr, osr
from fidelity import DATA, LAND, LIMITS, frame, inside, OUTLINES, center, require


def tiles(polygon):
    west, east, south, north = polygon.GetEnvelope()
    for x in range(math.floor(west/100), math.floor(east/100)+1):
        for y in range(math.floor(south/100), math.floor(north/100)+1):
            yield x, y


def audit(path):
    ogr.UseExceptions()
    osr.UseExceptions()
    src = path.read_bytes()
    require(sha256(src).hexdigest() == '896a56d631341e4a08f3220c2138d69649d50e171997db74a915c47f421aad3e',
            'This audit expects the 20 December 2026 Illinois extract')
    wgs = osr.SpatialReference()
    wgs.ImportFromEPSG(4326)
    wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    local = osr.SpatialReference()
    local.ImportFromProj4(LAND['projection'])
    transform = osr.CoordinateTransformation(wgs,local)
    external = {}
    bins = defaultdict(set)
    ext_city = set()
    for entry in json.loads(src)['features']:
        key = str(entry['id'])
        poly = ogr.CreateGeometryFromJson(json.dumps(entry['geometry']))
        require(poly.Transform(transform) == 0 and poly.IsValid(), 'Invalid external polygon')
        external[key] = poly
        c = poly.Centroid()
        if any(inside(e, c.GetX(), c.GetY()) for e in LIMITS):
            ext_city.add(key)
        for group in tiles(poly):
            bins[group].add(key)
    groups, _, sample = frame()
    city = {k for ids in groups.values() for k in ids}
    selected = {k for ids in sample.values() for k in ids}
    forward, reverse = {}, {}
    for ident, building in OUTLINES.items():
        ring = building['p']
        geom = ogr.CreateGeometryFromJson(json.dumps({'type':'Polygon','coordinates':[ring+ring[:1]]}))
        require(geom.IsValid(), f'Invalid source polygon {ident}')
        choices = set().union(*(bins[key] for key in tiles(geom)))
        for key in sorted(choices):
            other = external[key]
            overlap = geom.Intersection(other)
            if overlap.IsEmpty() or overlap.GetDimension()!=2:
                continue
            intersection = overlap.GetArea()
            iou = intersection / (geom.GetArea() + other.GetArea() - intersection)
            if iou > forward.get(ident,(0,None))[0]:
                forward[ident] = (iou,key)
            if iou > reverse.get(key,(0,None))[0]:
                reverse[key] = (iou,ident)
    def counts(ids, matches):
        return {k:sum(matches.get(i,(0,None))[0]>=k for i in ids) for k in [.5,.8,.95]}
    print('external',len(external),'municipal',len(ext_city))
    for ids,matches,group in [(city,forward,'municipal to extract'), (selected,forward,'sample to extract'),
                              (ext_city,reverse,'extract to all active')]:
        print(group, len(ids), counts(ids,matches))
    matches = [forward[i][1] for i in city if forward.get(i,(0,None))[0]>=.5]
    print('distinct external matches',len(set(matches)))
    unmatched = [i for i in city if forward.get(i,(0,None))[0]<.5]
    print('municipal without .50',Counter('alternate' if i.startswith('IL') else
          'added' if int(i)>=7783 else 'primary' for i in unmatched))
    decisions = json.loads((DATA/'adjudication.json').read_bytes())
    archive = [item['centroidM'] for item in decisions['v16Suppressions']]
    archive += [center(b['p']) for b in json.loads((DATA/'buildings-retired.json').read_bytes())]
    alternate = {item['sourceId'].split('-')[-1]:item['status'] for item in decisions['ildnrCandidates']}
    breaks = Counter()
    for k in sorted(ext_city):
        if reverse.get(k,(0,None))[0] >= .5:
            continue
        point = external[k].Centroid()
        gap = min(math.dist((point.GetX(),point.GetY()),c) for c in archive)
        decision = alternate.get(k,'within 3m of retired' if gap<=3 else 'unresolved')
        breaks[decision] += 1
        if decision == 'unresolved':
            score, nearest = reverse.get(k,(0,None))
            print(k, 'active', nearest, 'IoU', round(score,3))
    print('external under .50',breaks)
    print('primary misses',sorted(i for i in unmatched if not i.startswith('IL') and int(i)<7783))


if __name__=='__main__':
    if len(sys.argv)!=2:
        raise SystemExit('Pass the path to ms-footprints-canton.geojson')
    audit(Path(sys.argv[1]))
