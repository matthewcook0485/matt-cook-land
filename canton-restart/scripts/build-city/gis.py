import numpy as np, json, rasterio, re
from collections import Counter
from pathlib import Path
from pyproj import Transformer
from scipy.ndimage import gaussian_filter,map_coordinates
import shapely as sh
from shapely.geometry import shape, Polygon, LineString, Point, box
from shapely.ops import transform
from rasterio.windows import from_bounds
raw=Path('data/raw')
lon,lat=-90.034846,40.556415
enu=Transformer.from_pipeline(f'+proj=pipeline +step +proj=unitconvert +xy_in=deg +xy_out=rad +step +proj=cart +ellps=WGS84 +step +proj=topocentric +ellps=WGS84 +lon_0={lon} +lat_0={lat}')
def local(x,y):
    east,north,_=enu.transform(x,y,np.zeros_like(x))
    return east,-np.asarray(north)
def project(x,y):
    a,b=local(x,y)
    return float(a),float(b)
def osm_data(full,region):
    data=json.loads((raw/('canton-osm-full.json' if full else 'canton-osm.json')).read_bytes())['elements']
    nodes={i['id']:project(i['lon'],i['lat']) for i in data if i['type']=='node'}
    controls=[]; buildings=[]; roads=[]; areas=[]
    for i in data:
        t=i.get('tags',{})
        k=t.get('highway')
        if i['type']=='node':
            if k in ['traffic_signals','stop'] and region.covers(Point(nodes[i['id']])):controls.append([*nodes[i['id']],k])
            continue
        if i['type']!='way':continue
        pts=[nodes[j] for j in i['nodes']]
        if len(pts)<2:continue
        if pts[0]==pts[-1] and len(pts)>3:
            p=Polygon(pts).buffer(0)
            if 'building' in t:buildings.append((p,t))
            elif t.get('amenity')=='parking':areas.append((p,'parking'))
            elif t.get('sport') in ('baseball','softball'):areas.append((p,'diamond'))
            elif t.get('natural')=='water' or 'water' in t:areas.append((p,'water'))
            elif t.get('leisure')=='park':areas.append((p,'park'))
        if t.get('aeroway') in ['runway','taxiway']:
            line=LineString(pts)
            areas.append((line.buffer(12 if t['aeroway']=='runway' else 5,cap_style=2),'runway'))
            if t['aeroway']=='runway':
                for j in range(10,int(line.length)-10,28):
                    areas.append((LineString([line.interpolate(j),line.interpolate(j+12)]).buffer(.42),'threshold'))
                for ref in [line,line.reverse()]:
                    for b in [-9,-6,-3,3,6,9]:
                        areas.append((LineString([ref.interpolate(5),ref.interpolate(23)]).offset_curve(b).buffer(.86),'threshold'))
        if t.get('railway')=='rail':
            line=LineString(pts)
            areas.append((line.buffer(2.1),'railbed'))
            for b in [-.72,.72]:areas.append((line.offset_curve(b).buffer(.09),'rail'))
        if t.get('waterway') in ['stream','river','canal']:areas.append((LineString(pts).buffer(2.25),'water'))
        if not k or k in ['construction','proposed','steps'] or t.get('area')=='yes':continue
        name=t.get('name','')
        arterial=k in ['primary','secondary','tertiary','trunk'] or re.search('Main Street|Locust Street|Linn Street',name)
        width=2 if k in ['footway','cycleway','path','pedestrian','bridleway'] else 4 if k=='service' else 13 if arterial else 8
        limit=re.search(r'\d+',t.get('maxspeed',''))
        mph=int(limit[0])*(1 if 'mph' in t.get('maxspeed','') else .621371) if limit else (30 if arterial else 15 if k=='service' else 25)
        for a,b in zip(pts,pts[1:]):
            seg=LineString([a,b]).intersection(region)
            if seg.length<.05:continue
            if t.get('oneway')=='-1':seg=seg.reverse()
            roads.append((seg,dict(name=name,way=i['id'],width=width,kind=k,mph=round(mph),oneway=t.get('oneway') in ['yes','1','-1'])))
    return buildings,roads,controls,areas
def merge(osm,region):
    sources=[('osm',osm)]
    files=['overture'] if (raw/'overture.geojson').exists() else ['drive-footprints','microsoft']
    def read(file):
        for f in json.loads(file.read_bytes())['features']:
            geo=f['geometry']
            if geo['type'] not in ('Polygon','MultiPolygon'):continue
            if region.bounds[2]==320:
                x,y=geo['coordinates'][0][0][:2] if geo['type']=='Polygon' else geo['coordinates'][0][0][0][:2]
                if abs(x-lon)>.008 or abs(y-lat)>.007:continue
            yield transform(local,shape(geo)).buffer(0), f['properties']
    for file in files:
        path=raw/(file+'.geojson')
        if path.exists():sources.append((file,read(path)))
    merged=[];counts=Counter()
    for label,features in sources:
        index=sh.STRtree([p for p,t in merged])
        for geom,t in features:
            for p in sh.get_parts(geom):
                if p.area<4 or not region.intersects(p) or not region.buffer(30).covers(p.centroid):continue
                matches=[int(j) for j in index.query(p) if p.intersection(merged[j][0]).area>.25*min(p.area,merged[j][0].area)]
                if matches:
                    if len(matches)==1 and t.get('height'):merged[matches[0]][1].setdefault('height',t['height'])
                    counts[label+' duplicate']+=1
                    continue
                merged.append((p,t));counts[label]+=1
    return merged,dict(counts)
def graph(roads,controls):
    lines=[s for s,t in roads]
    index=sh.STRtree(lines)
    segments=[];lanes=[]
    for line in sh.get_parts(sh.node(sh.MultiLineString(lines))):
        if line.length<.05:continue
        t=roads[index.nearest(line.interpolate(.5,normalized=True))][1]
        a,b=line.coords[0],line.coords[-1]
        segments.append(dict(**t,a=a,b=b))
        if t['width']<4:continue
        for d in range(1 if t['oneway'] else 2):
            l=line if not d else line.reverse()
            lanes.append(dict(segment=len(segments)-1,start=l.coords[0],end=l.coords[-1],points=list(l.offset_curve(0 if t['oneway'] else -t['width']*.22).coords)))
    return dict(segments=segments,lanes=lanes,controls=controls)
def terrain(region,road):
    x0,z0,x1,z1=region.bounds
    X,Z=np.meshgrid(np.arange(x0-40,x1+41,5),np.arange(z0-40,z1+41,5))
    lng,phi,_=enu.transform(X,-Z,np.zeros_like(X),direction='INVERSE')
    Y=np.full_like(X,np.nan,dtype=float)
    for file,mask in [('n41w091.tif',lng< -90),('n41w090.tif',lng>=-90)]:
        if not mask.any():continue
        with rasterio.open(raw/file) as ds:
            xs=lng[mask];zs=phi[mask]
            window=from_bounds(xs.min()-.0003,zs.min()-.0003,xs.max()+.0003,zs.max()+.0003,ds.transform).round_offsets().round_lengths()
            window=window.intersection(rasterio.windows.Window(0,0,ds.width,ds.height))
            dem=ds.read(1,window=window)
            u,v=(~ds.window_transform(window))*(xs,zs)
            Y[mask]=map_coordinates(dem,[v-.5,u-.5],order=1,mode='nearest')
    assert Y.min()>0
    from rasterio.features import rasterize
    from affine import Affine
    mask=rasterize([(road,1)],out_shape=X.shape,transform=Affine(5,0,x0-42.5,0,5,z0-42.5),all_touched=True)
    weight=np.minimum(1,gaussian_filter(mask.astype(float),1.4)*2)
    Y=gaussian_filter(Y,.65)*(1-weight)+gaussian_filter(Y,2.5)*weight
    Y-=Y[int((40-z0)/5),int((40-x0)/5)]
    def sample(x,z):
        i=(x-x0+40)/5;j=(z-z0+40)/5
        i=min(max(i,0),Y.shape[1]-1.001);j=min(max(j,0),Y.shape[0]-1.001)
        a=int(i);b=int(j);u=i-a;v=j-b
        return float((1-v)*((1-u)*Y[b,a]+u*Y[b,a+1])+v*((1-u)*Y[b+1,a]+u*Y[b+1,a+1]))
    return sample
