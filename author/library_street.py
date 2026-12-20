"""Public side of the West Chestnut tie-in for outline 3227.

No new roadbed, walk deck or lot. The land scene owns those surfaces.
Run directly to print a fresh draft of receiver controls for review.
"""
from functools import lru_cache
from math import ceil, dist, floor
import json

from land import ROOT, data, ground, _area, _pieces, _shift, _trim, _line, _side

ROAD = next(e for e in data['roads'] if e['id'] == '15554316-0-0')
AXIS = _trim(ROAD['p'], 6.5, 6.5)
CURB = ROAD['w']
WALK = CURB + ROAD['walk'][1]*.1
NEAR, BACK = WALK-.73, WALK+.73
ASPHALT_TOP, WALK_TOP = .025, .056  # land._street
LIMITS = -384.0, -306.1
# Eastings and widths read from USDA NAIP 2025, Canton mosaic tile 76.
# Lat/lon controls from WGS84 Direct at azimuth atan2(E,N), distance hypot(E,N).
DRIVES = [
    ('Chestnut.West', -374.10, 5.25, 40.557214844, -90.039262989),
    ('Chestnut.East', -354.25, 6.00, 40.557218287, -90.039028621)
]
LINKS = [(key,x,w) for key,x,w,*_ in DRIVES] + [('Chestnut.Walk', -344.5, 1.5)]
# The library handoff is a subset of the already saved public sidewalk.
# All seven controls are on the same side of the adjacent west driveways.
LIBRARY = [
    ('Chestnut.LibraryWest', -340.0, 40.557217496, -90.038860371),
    ('Chestnut.LibraryEast', -310.439178, 40.557221467, -90.038511348)
]
FLARE = 2.22
PATH = ROOT/'library-seam.json'


@lru_cache(None)
def trace(offset):
    return _shift(AXIS, offset)


def xy(x, offset):
    """Intersect a constant easting with the mitered edge used in land.py."""
    path = trace(offset)
    for (x0,y0),(x1,y1) in zip(path,path[1:]):
        if x0 <= x <= x1:
            return x, y0+(x-x0)*(y1-y0)/(x1-x0)
    raise ValueError((x,offset))


def point(x, y, h=0):
    return [round(x,6),round(y,6),round(ground(x,y)+h,6)]


def tie(x, offset=BACK):
    return point(*xy(x,offset), ASPHALT_TOP if offset==CURB else WALK_TOP)


def site():
    b=next(b for b in json.loads((ROOT/'buildings.json').read_text()) if b['id']==3227)
    p=b['p']
    assert b['front']==8 and b['origin'][:3]==['023111111-31823','D01','t18_20']
    origin=point(*[(a+b)/2 for a,b in zip(p[8],p[9])])
    anchors=[dict(id=key,lat=lat,lon=lon,game=tie(x)) for key,x,lat,lon in LIBRARY]
    west,east=[q['game'][0] for q in anchors]
    edge=[tie(x) for x in edge_stations()]
    active=[q for q in edge if west<=q[0]<=east]
    assert len(active)==7 and active[3]==tie(origin[0])
    seams=[dict(id=f'Library.Edge.{i:02d}',game=q) for i,q in enumerate(active,1)]
    public_ties=[]
    for key,x,w in LINKS:
        for suffix,station in [('Left',x-w/2),('Center',x),('Right',x+w/2)]:
            public_ties.append(dict(id=key+'.'+suffix,game=tie(station)))
    public=[]
    for key,x,w,*_ in DRIVES:
        public.append(dict(id=key,throat_width_m=w,
            street_edge=[tie(x+sign*(w/2+FLARE),CURB) for sign in (-1,0,1)],
            walk_near_edge=[tie(x+sign*w/2,NEAR) for sign in (-1,0,1)],
            walk_far_edge=[tie(x+sign*w/2) for sign in (-1,0,1)]))
    return {
        'city_id':'canton', 'district':'D01', 'tile':'t18_20',
        'runtime_tile':'-1_1', 'street_tiles':['-2_0','-1_0'],
        'property_id':'P-3227', 'building_id':'B-3227', 'frontage_id':'F-3227-01',
        'outline_id':'3227', 'footprint_version':'v19',
        'source_outline':'023111111-31823','street_id':ROAD['id'],
        'address':'205 W Chestnut St, Canton, IL',
        'scope':'public exterior', 'control_revision':'2',
        'crs':data['projection'], 'datum':'WGS84 horizontal, NAVD88 minus 200 m vertical',
        'axes':['east','north','up'], 'units':'m', 'gltf_axes':['east','up','south'],
        'origin':origin, 'origin_basis':'Midpoint of edge 8 at terrain grade. No doorway assumed.',
        'anchors':anchors,'seams':seams,
        'ground':[dict(id='Ground.P%02d'%i,game=point(*q)) for i,q in enumerate(p)],
        'collision':{'blocked':[point(-324,115),point(-324,142)],
                     'clear':[tie(origin[0],WALK)]},
        'clearance_m':.28,'tolerance_m':.01,'geo_tolerance_m':.01,
        'bounds':None,'bounds_tolerance_m':None,'budgets':None,
        'approved_public_interior':False,'approved_doorways':[],
        'approved_sources':[],'reviewed_comparisons':[],'reviewed_manifest_sha256':None,
        'street':{
            'geometry':'library_street.blend', 'geometry_revision':'1',
            'existing_land':'land_+0_+0.blend', 'adjacent_lot_cover':84,
            'stations_m':[CURB,NEAR,BACK], 'receiving_side':'north',
            'approach':tie(origin[0],WALK), 'tile_boundary':tie(-360),
            'scope':'Public street QA only. The neighboring lot, drives and walk are outside the library handoff.',
            'public_anchors':[dict(id=key,lat=lat,lon=lon,game=tie(x)) for key,x,w,lat,lon in DRIVES],
            'public_ties':public_ties, 'drives':public,
            'back_edge':edge,
            'source':'2025 USDA NAIP Canton mosaic, 0.75 m pixels, tiles 76 and 77',
            'uncertainty':'Curb geometry and elevations are modeled. Tolerances apply to digital registration only.'
        }
    }


def edge_stations():
    """Put vertices at every tie and change in direction on the rear edge."""
    left,right=LIMITS
    xs={left,right,-360.,-324.13}
    xs.update(x for x,y in trace(BACK) if left<x<right)
    for key,x,w in LINKS:
        xs.update((x-w/2,x,x+w/2))
    # Match the cuts in land._side, including grid intersections on a slope.
    cuts=set(xs)
    ordered=sorted(xs)
    for a,b in zip(ordered,ordered[1:]):
        y0,y1=xy(a,BACK)[1],xy(b,BACK)[1]
        for u,v in [(a,b),(y0,y1),(a-y0,b-y1)]:
            for k in range(floor(min(u,v)/20)+1,ceil(max(u,v)/20)):
                cuts.add(a+(b-a)*(20*k-u)/(v-u))
    return sorted(cuts)


CONCRETE = 'concrete:#bcb6a9'
SHADOW = 'concrete:#8b867d'
JOINT = '#847f76'


def panel(tiles, pts, color):
    """Split sloping pavement on the same 20 m facets used by land and movement.

    The last component in each corner is the vertical offset above the terrain.
    Interpolate that extra slope over each of the panel's two triangles.
    """
    for a,b,c in ((pts[0],pts[1],pts[2]),(pts[0],pts[2],pts[3])):
        x,y,h=a
        u,v,k=b[0]-x,b[1]-y,b[2]-h
        r,s,l=c[0]-x,c[1]-y,c[2]-h
        det=u*s-v*r
        dzdx,dzdy=(k*s-l*v)/det,(l*u-k*r)/det
        for q in _pieces([a[:2],b[:2],c[:2]]):
            if abs(_area(q))<.000001:
                continue
            if _area(q)<0:
                q.reverse()
            z=[(*p,ground(*p)+h+(p[0]-x)*dzdx+(p[1]-y)*dzdy) for p in q]
            tiles.at(*q[0]).face(z,color)


def apron(tiles,x,width):
    # Arc-like returns taper to the observed width before the sidewalk.
    stations=[(CURB,FLARE),(4.94,1.57),(5.35,.97),(5.91,.52),
              (6.5,.21),(7.32,.04),(NEAR,0)]
    rows=[]
    for offset,f in stations:
        w=width/2+f
        h=ASPHALT_TOP+(WALK_TOP-ASPHALT_TOP)*(offset-CURB)/(NEAR-CURB)
        rows.append([(*xy(x+s,offset),h) for s in (-w,-.021,0,.021,w)])
    for a,b in zip(rows,rows[1:]):
        for k,c in enumerate((CONCRETE,JOINT,JOINT,'concrete:#c6c1b5')):
            panel(tiles,[a[k],a[k+1],b[k+1],b[k]],c)
        for k in (0,-1):
            edge=(a[k],b[k]) if k==-1 else (b[k],a[k])
            upper=[(u,v,ground(u,v)+h) for u,v,h in edge]
            lower=[(u,v,ground(u,v)) for u,v,h in edge]
            tiles.at(*edge[0][:2]).face([*lower,*reversed(upper)],SHADOW)


def runs(extra):
    last=LIMITS[0]
    for key,x,width,*_ in DRIVES:
        dx=width/2+extra
        yield last,x-dx
        last=x+dx
    yield last,LIMITS[1]


def curb(tiles):
    # The gutter starts exactly at the road edge. Dip the lip at each cut.
    profile=[(4.75,.025),(4.92,.036),(4.96,.118),(5.12,.118),(5.17,.0)]
    for a,b in runs(FLARE):
        stations=[a,a+1.1,b-1.1,b]
        stations.extend(x for x,y in trace(CURB) if a<x<b)
        if a<-360<b:
            stations.append(-360)
        rows=[]
        for x in sorted(stations):
            f=min(1,(x-a)/1.1,(b-x)/1.1)
            rows.append([(*xy(x,d),h if i in (0,4) else .025+f*(h-.025))
                         for i,(d,h) in enumerate(profile)])
        for row,next_row in zip(rows,rows[1:]):
            for i,material in enumerate(('concrete:#98958f',SHADOW,'concrete:#cdc5b7',SHADOW)):
                panel(tiles,[row[i],next_row[i],next_row[i+1],row[i+1]],material)


def sidewalk(tiles):
    # Only the vertical reveals and joint marks are missing from the land layer.
    back=[xy(x,BACK) for x in edge_stations()]
    _side(tiles,back[::-1],WALK_TOP,0,SHADOW)
    for a,b in runs(0):
        section=[xy(a,NEAR),*((x,y) for x,y in trace(NEAR) if a<x<b),xy(b,NEAR)]
        _side(tiles,section,WALK_TOP,0,SHADOW)
    stations=[LIMITS[0],LIMITS[1]]
    for _,x,w in LINKS:
        stations.extend((x-w/2,x+w/2))
    stations.sort()
    for a,b in zip(stations,stations[1:]):
        n=round((b-a)/1.83)
        for j in range(n):
            x=a+(b-a)*j/n
            if x==LIMITS[0]:
                continue
            _line(tiles,xy(x,NEAR+.014),xy(x,BACK-.014),.033,.063,JOINT)


def build():
    from kit import Tiles
    controls=json.loads(PATH.read_text())
    current=site()
    for key in ('anchors','seams','street','origin','ground'):
        if controls[key]!=current[key]:
            raise ValueError(f'Review {key} in {PATH.name} before authoring')
    t=Tiles('Chestnut public edge')
    for _,x,w,*_ in DRIVES:
        apron(t,x,w)
    curb(t)
    sidewalk(t)
    # Keep the original nine public street QA groups independent of the handoff.
    # They add no mesh, gameplay object, sign or loading dependency.
    public_ties=controls['street']['public_ties']
    remaining={q['id'] for q in public_ties}
    for cell,mesh in t.meshes.items():
        o=mesh.finish()
        o['tile']=cell
        o['frontage_id']=controls['frontage_id']
        o['street_id']=ROAD['id']
        o['control_revision']=controls['street']['geometry_revision']
        for q in public_ties:
            hit=[v.index for v in o.data.vertices if dist(q['game'],v.co)<.0001]
            if hit:
                o.vertex_groups.new(name=q['id']).add(hit,1.,'REPLACE')
                remaining.remove(q['id'])
    assert not remaining,remaining


if __name__=='__main__':
    print(json.dumps(site(),indent=2))
