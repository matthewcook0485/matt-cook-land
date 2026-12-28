"""Public field allowlist. Run with path to extracted research directory."""
import sys, json, csv, math
from pathlib import Path
from collections import Counter,defaultdict
import numpy as np
import rasterio as rio
from scipy.ndimage import gaussian_filter, maximum_filter, distance_transform_edt
from PIL import Image,ImageDraw
import shapely as s
from shapely.ops import transform
from pyproj import Transformer

root=Path(sys.argv[1]); src=root/'export'
out=Path('public/canton');out.mkdir(exist_ok=True)
def save(k,obj): (out/(k+'.json')).write_text(json.dumps(obj,separators=(',',':'),ensure_ascii=False))
origin='+proj=aeqd +lat_0=40.556415 +lon_0=-90.034846 +ellps=WGS84 +units=m +type=crs'
proj=Transformer.from_crs('EPSG:4326',origin,always_xy=True)
def xz(x,y):
 x,y=proj.transform(x,y)
 return x,-np.asarray(y)
def rows(key):return csv.DictReader((src/(key+'.csv')).open())
def features(key):
 for f in json.loads((src/(key+'.geojson')).read_text())['features']:
  yield f['properties'],transform(xz,s.geometry.shape(f['geometry']))
def coord(p):return round(float(p['east_m']),2),round(-float(p['north_m']),2)
def flat(poly):return np.array(poly.exterior.coords[:-1]).round(2).flatten().tolist()
def polygons(g):
 if g.geom_type=='Polygon':yield g
 elif hasattr(g,'geoms'):
  for sub in g.geoms: yield from polygons(sub)
city=next(features('limits'))[1]
s.prepare(city)
def inside(x,z):return bool(s.contains_xy(city,x,z))
cells=defaultdict(lambda:dict(b=[],t=[],w=[],p=[]))
def cell(x,z):return cells[f'{math.floor(x/200)}_{math.floor(z/200)}']
stats=Counter()
water=[]
for p,g in features('osm_water'):
 if g.geom_type in ('MultiLineString','LineString'): g=g.buffer(2.2)
 water.append(g.buffer(0))
water=s.union_all(water)
# Keep bridge travel unbroken, including the near edge of each crossing.
corridors=[]
for _,w,axis in json.loads(Path('public/roads/index.json').read_text()):
 line=s.LineString(np.array(axis).reshape(-1,2))
 if line.intersects(water):corridors.append(line.buffer(.5*w+.6))
water=water.difference(s.union_all(corridors))
mapview=Image.new('RGB',(2040,1620),'#deded1')
pen=ImageDraw.Draw(mapview)
def screen(pts):return [((x+4500)/5,(z+5100)/5) for x,z in pts]
for g in polygons(city):pen.polygon(screen(g.exterior.coords),'#f5efe0')
for p,g in features('osm_parks'):
 for a in polygons(g):pen.polygon(screen(a.exterior.coords),'#aed2ad')
for g in polygons(water):
 pen.polygon(screen(g.exterior.coords),'#72adb9')
 l,t,r,b=[math.floor(c/200) for c in g.bounds]
 for i in range(l,r+1):
  for j in range(t,b+1):
   for a in polygons(g.intersection(s.box(i*200,j*200,i*200+200,j*200+200))):
    if a.area>0.5:cell(i*200,j*200)['w'].append(flat(a.simplify(.6)))
for p,g in features('streets'):
 pen.line(screen(g.coords),'#c29e74' if p['kind']=='secondary' else '#c4bfb5',width=3 if p['kind']=='secondary' else 1)
 stats['roadMetres']+=p['city_m']
landmarks=[[p['name'],*coord(p)] for p in rows('anchors')]
landmarks.extend([['Redcrest',-676.13,38.06],['Opera House Plaza',42,-3],['Athletic Park',433,-1144],['North Main Street',-83.2,-2953.93],['East Sycamore Street',1200,-1144]])
landmarks.extend([[p['name'],*coord(p)] for p in rows('osm_places') if p['name'] in ('Eastview Elementary School','Westview Elementary School','Canton High School','Lincoln Elementary School','Ingersoll Junior High School')])
for l in landmarks:
 if l[0]=='Graham Hospital':l[1:]=[-339,391]
 if l[0]=='Canton High School':l[1:]=[21,-1372]
save('places',landmarks)
geoms=[];data=[]
for p,g in features('buildings'):
 assert p['source'] in ('Microsoft ML Buildings','OpenStreetMap','ms-footprints-canton','footprints')
 a=max(polygons(g.buffer(0)),key=lambda k:k.area).simplify(.16)
 x,z=coord(p)
 if abs(x)<100 and abs(z)<100:print(x,z,a.bounds,p['kind']) if x>40 and -30<z<5 else None
 stats['structures']+=1
 stats['municipalStructures']+=inside(x,z)
 stats['lidarHeights']+=bool(p['height_m']) and inside(x,z)
 b=[p['id'],x,z,p['height_m'] or 0,p['kind'],flat(a),'',p['source']]
 cell(x,z)['b'].append(b);data.append(b);geoms.append(a)
 pen.polygon(screen(a.exterior.coords),'#9b9389')
tree=s.STRtree(geoms)
for n,x,z in landmarks:
 if n=='Graham Hospital':x,z=-339,391
 if n=='Canton High School':x,z=21,-1372
 if any(t in n for t in ['Park','Street','Plaza','Airport','Lake','Acres']):continue
 matches=tree.query(s.Point(x,z),predicate='dwithin',distance=55)
 if len(matches):
  i=min(matches,key=lambda i:geoms[i].distance(s.Point(x,z))+(25 if geoms[i].area<155 else 0))
  data[i][6]=n
  print(n,data[i][1:5],geoms[i].bounds)
addresses=[]
for p in rows('addresses'):
 if p['source']!='NAD · IL':continue
 x,z=coord(p)
 assert p['id'].startswith('A')
 hits=[data[i][0] for i in tree.query(s.Point(x,z),predicate='within')]
 addresses.append([p['name'],x,z,p['id'],hits])
 stats['municipalAddresses']+=inside(x,z);stats['addresses']+=1;stats['insideSingle']+=len(hits)==1
save('addresses',addresses)
mapview.save(out/'map.webp',quality=85)
def tif(key):
 with rio.open(root/'terrain'/(key+'.tif')) as t:return t.read(1)
dem=tif('ground_mean');missing=dem<100
dem=dem[tuple(distance_transform_edt(missing,return_distances=False,return_indices=True))]
dem=gaussian_filter(dem,5)
# Smooth holes, then sample at ten metres. Output centimetres relative to Jones Park.
from scipy.ndimage import map_coordinates
zz,xx=np.mgrid[:811,:1021]
h=map_coordinates(dem,(zz*10/3-.5,xx*10/3-.5),order=1,mode='nearest')
h-=h[510,450]
np.round(100*h).astype('<i2').tofile(out/'height.bin')
trees=tif('canopy_proxy')
r,c=np.where((trees>4)&(trees==maximum_filter(trees,4)))
x=c*3-4498.5;z=r*3-5098.5
mask=np.ones(len(x),bool)
mask[tree.query(s.points(x,z),predicate='dwithin',distance=1.7)[0]]=False
mask &= ~s.contains_xy(water,x,z)
for i in np.where(mask)[0]:
 if abs(x[i])<20 and abs(z[i])<65:continue
 cell(x[i],z[i])['t'].extend([x[i],z[i],int(min(24,trees[r[i],c[i]]))]);stats['canopyPeaks']+=1
# Aerial material classification, 5m samples. Discard source pixels.
air=root/'atlas/air'
tiles=list(rows('aerial'))
to3857=Transformer.from_crs(origin,3857,always_xy=True)
for p in tiles:
 file=air/p['file']
 if not file.exists():continue
 im=np.array(Image.open(file).resize((160,160)),dtype=float)
 X,Y,U,V=json.loads(p['bbox'])
 inverse=Transformer.from_crs(3857,origin,always_xy=True)
 l,b=inverse.transform(X,Y);r,t=inverse.transform(U,V)
 for i in range(math.floor(l/200)-1,math.ceil(r/200)+1):
  for j in range(math.floor(-t/200)-1,math.ceil(-b/200)+1):
   z,x=np.mgrid[0:40,0:40]*5+2.5
   e,n=to3857.transform(x+i*200,-z-j*200)
   ok=(e>=X)&(e<U)&(n>=Y)&(n<V)
   if not ok.any():continue
   d=cell(i*200,j*200)
   if not len(d['p']):d['p']=np.zeros((40,40),np.uint8)
   red,green,blue=im[((V-n[ok])/5).astype(int).clip(0,159),((e[ok]-X)/5).astype(int).clip(0,159)].T
   d['p'][ok]=np.where((green-blue<12)&(red-blue<17)&(green>68),2,np.where(red>green+7,3,np.where(green<67,1,0)))
for key,d in cells.items():
 d['p']=''.join(map(str,d['p'].ravel())) if len(d['p']) else ''
 save(key,d)
stats['roadMetres']=round(stats['roadMetres'])
print(stats)
save('coverage',dict(stats=stats,cells=list(cells),bounds=[-90.085797,40.531437,-89.969763,40.600745],origin=[-90.034846,40.556415,201.37]))
