import numpy as np,json,shapefile,pyproj,shapely as sh,sys
from pathlib import Path
folder=Path('public')/sys.argv[1];m=json.load(open(folder/'index.json'))
lon,lat=m['origin']
f=pyproj.Transformer.from_crs(4269,f'+proj=aeqd +lon_0={lon} +lat_0={lat} +datum=WGS84 +units=m',always_xy=True).transform
lines=[sh.LineString(p) for _,_,w,p in m['map'] if w>=5];roads=sh.STRtree(lines)
city=sh.geometry.shape(m['boundary'])
if m['id']=='pilot':city=city.intersection(sh.box(-430,-400,570,480))
samples=[]
for s in shapefile.Reader('../inputs/tl_2025_17057_roads.zip').iterShapeRecords():
 if s.record.MTFCC not in ['S1400','S1200','S1100']:continue
 a,b=f(*zip(*s.shape.points));l=sh.LineString(np.c_[a,-np.array(b)])
 if not city.intersects(l):continue
 for t in np.arange(10,l.length,30):
  p=l.interpolate(t)
  if city.contains(p):samples.append(p.distance(lines[roads.nearest(p)]))
print('TIGER samples, p50/p90, fraction within 10 m',len(samples),np.percentile(samples,[50,90]),np.mean(np.array(samples)<10))
counts={}
for k in m['tiles']:
 for r in json.load(open(folder/(k+'.json'))):
  if r[0]!='b':continue
  _,id,p,h,typ,label,q=r
  g=sh.Polygon(p);c=g.centroid
  kind='named' if label else 'industrial' if typ=='industrial' else 'downtown' if c.distance(sh.Point(0,0))<260 else 'ordinary'
  counts.setdefault(kind,[]).append([h!=None,roads.query(g,predicate='intersects').size>0,not g.is_valid])
for k,v in counts.items():print(k,'total, lidar, road centerline intersects, invalid',len(v),np.sum(v,axis=0))
if m['id']=='canton':
 water=sh.union_all([sh.Polygon(p).buffer(0) for _,_,k,p in m['map'] if k==-1]).intersection(city)
 reference=[]
 for s in shapefile.Reader('../inputs/tl_2025_17057_areawater.zip').iterShapeRecords():
  if s.shape.bbox[2]<-90.09 or s.shape.bbox[0]>-89.96 or s.shape.bbox[3]<40.52 or s.shape.bbox[1]>40.61:continue
  geom=sh.transform(sh.geometry.shape(s.shape.__geo_interface__),lambda xy:np.array(f(*xy.T)).T*[1,-1]).buffer(0)
  if city.intersects(geom):reference.append(geom)
 ref=sh.union_all(reference).intersection(city)
 print('water polygons, reference ha, mapped ha, area IoU',len(reference),round(ref.area/10000,1),round(water.area/10000,1),round(ref.intersection(water).area/ref.union(water).area,3))
