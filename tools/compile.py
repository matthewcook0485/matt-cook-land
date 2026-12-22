from pathlib import Path
import json,sys,hashlib,math,shapefile,rasterio,pyproj,numpy as np,shapely as sh
from shapely.ops import transform
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
d=Path('../inputs')
def save(p,x):p.write_text(json.dumps(x,separators=(',',':'),allow_nan=False))
def build(name,lon,lat,pilot=False):
 key='pilot' if pilot else name.lower()
 out=Path('public')/key;out.mkdir(exist_ok=True)
 local=pyproj.CRS.from_proj4(f'+proj=aeqd +lon_0={lon} +lat_0={lat} +datum=WGS84 +units=m')
 def tr(a,b):return pyproj.Transformer.from_crs(a,b,always_xy=True).transform
 f=tr(4326,local)
 def project(g):return sh.transform(transform(f,g),lambda xy:xy*[1,-1])
 city=next(project(sh.geometry.shape(s.shape.__geo_interface__)) for s in shapefile.Reader(str(d/'tl_2025_17_place.zip')).iterShapeRecords() if s.record.NAME==name)
 world=city.buffer(120)
 if pilot:world=world.intersection(sh.box(-430,-400,570,480))
 sh.prepare(world)
 x,z,u,v=[int(a//8)*8 for a in world.bounds]
 X,Z=np.meshgrid(np.arange(x-320,u+336,8),np.arange(z-320,v+336,8))
 L,B=tr(local,4269)(X,-Z)
 dem=np.zeros_like(X,dtype=float)
 for path,m in [('east',L>=-90),('elevation',L< -90)]:
  if m.any():
   with rasterio.open(d/(path+'.tif')) as ds:
    i,j=rasterio.transform.rowcol(ds.transform,L[m],B[m]);dem[m]=ds.read(1)[i,j]
 assert dem.min()>50 and dem.max()<500
 dem=gaussian_filter(dem,1)
 base=int(dem.min())
 (out/'ground.bin').write_bytes(np.rint((dem-base)*100).astype('<i2').tobytes())
 def ground(a,b):return dem[round((b-z+320)/8),round((a-x+320)/8)]
 tiles={};roads=[];zones=[];marks=[];buildings=[];mapped=[];streets=[]
 def coords(g):return np.round(g.coords,2).tolist()
 def tile(a,b):return tiles.setdefault(f'{math.floor(a/192)}_{math.floor(b/192)}',[])
 def parts(g):
  for a in sh.get_parts(g):
   if a.geom_type in ('LineString','Polygon') and not a.is_empty:yield a
 for id,t,p in map(json.loads,open(d/'osm')):
  line=project(sh.LineString(p))
  if not world.intersects(line) and not (line.is_ring and sh.Polygon(line).contains(world)):continue
  # Inferred bend: preserve both OSM endpoints while clearing a LiDAR-supported roof.
  if id==21757885 and name=='Canton':
   line=sh.LineString([line.coords[0],(-2632,-237),(-2647,-237),(-2664,-233),(-2683,-232),line.coords[-1]])
  label=t.get('name','')
  if 'highway' in t:
   kind=t['highway']
   if kind in ['steps','construction','proposed']:continue
   w=2 if kind in ['footway','path','cycleway','track','pedestrian'] else 4 if kind=='service' else 11 if kind in ['primary','secondary','tertiary'] else 7
   if t.get('oneway')=='yes':w=min(6,w)
   for l in parts(line.intersection(world)):
    if l.length<1:continue
    roads.append([id,label,w,coords(l)])
    if w>=6:streets.append(l)
    pts=coords(sh.segmentize(l,9))
    for a,b in zip(pts,pts[1:]):tile(*a).append(['r',w,a,b])
  elif p[0]==p[-1] and len(p)>3:
   g=sh.Polygon(line).buffer(0)
   if g.is_empty:continue
   if 'building' in t:
    for part in parts(g):
     if world.contains(part.centroid):
      mapped.append(part);buildings.append((str(id),part,t))
   else:
    k=t.get('landuse',t.get('leisure',t.get('amenity',t.get('natural',''))))
    if k in ['industrial','commercial','retail','school','hospital','residential','university']:zones.append((g,k))
    if k in ['water','wood','forest','park','parking','pitch','cemetery','grass']:
     for a in parts(g.intersection(world)):
      if a.geom_type=='Polygon':roads.append([id,label,-1 if k=='water' else -2 if k=='parking' else -3,coords(a.simplify(.7).exterior)])
    if label and k in ['park','water','hospital','school']:marks.append([label,*g.representative_point().coords[0]])
 tree=sh.STRtree(mapped)
 for feature in map(json.loads,open(d/'building')):
  g=project(sh.geometry.shape(feature['geometry'])).buffer(0)
  if g.geom_type!='Polygon' or not world.contains(g.centroid) or g.area<12:continue
  if any(g.intersection(mapped[i]).area>.2*min(g.area,mapped[i].area) for i in tree.query(g)):continue
  buildings.append(('m'+hashlib.sha1(g.wkb).hexdigest()[:12],g,{}))
 street=sh.STRtree(streets);cloud=None;measured=0
 if name=='Canton' and (d/'roofs.npy').exists():
  p=np.load(d/'roofs.npy');a,b=tr(3857,local)(p[:,0],p[:,1]);cloud=cKDTree(np.c_[a,-b])
 for id,g,t in buildings:
  c=g.centroid;a,b=c.coords[0]
  h=None
  if cloud:
   ix=cloud.query_ball_point([a,b],math.hypot(*np.subtract(g.bounds[2:],g.bounds[:2])))
   ps=cloud.data[ix];sub=p[ix][sh.contains_xy(g.buffer(-.6),*ps.T)]
   heights=sub[:,2]-ground(a,b);high=heights[(heights>2.4)&(heights<35)]
   if len(high)>=3 and len(high)>.45*len(sub):h=round(float(np.median(high)),1);measured+=1
  typ=t.get('shop') or t.get('amenity') or t.get('building','yes')
  if typ=='yes':typ=next((k for zone,k in zones if zone.contains(c)), 'retail' if c.length==0 and abs(a)<220 and abs(b)<170 and name=='Canton' else 'industrial' if g.area>1000 else 'house')
  label=t.get('name','')
  if label:marks.append([label,a,b])
  near=streets[street.nearest(c)];q=near.interpolate(near.project(c))
  tile(a,b).append(['b',id,coords(g.simplify(.25).exterior),h,typ,label,[round(q.x,2),round(q.y,2)]])
 for k,t in sorted(tiles.items()):save(out/(k+'.json'),t)
 save(out/'index.json',dict(id=key,name=name,origin=[lon,lat],grid=[x-320,z-320,X.shape[1],X.shape[0],base],tiles=sorted(tiles),map=roads,marks=marks,boundary=sh.geometry.mapping(city)))
 print(key,len(buildings),measured,len(roads),len(tiles),flush=True)
build('Canton',-90.03483,40.55643,'pilot' in sys.argv)
if 'pilot' not in sys.argv:build('Cuba',-90.1907,40.4929)
