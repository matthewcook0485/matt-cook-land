"""Estimate canopy from elevated returns outside buffered structures and streets."""
import numpy as np,json,pyproj,shapely as sh
from pathlib import Path
from scipy.ndimage import maximum_filter
folder=Path('public/canton')
m=json.load(open(folder/'index.json'))
x,z,w,h,lo=m['grid']
f=pyproj.Transformer.from_crs(3857,'+proj=aeqd +lon_0=-90.03483 +lat_0=40.55643 +datum=WGS84 +units=m',always_xy=True)
dem=np.fromfile(folder/'ground.bin',dtype='<i2').reshape(h,w)/100+lo
height=np.zeros_like(dem);count=np.zeros_like(dem)
p=np.load('../inputs/roofs.npy',mmap_mode='r')
for start in range(0,len(p),300000):
 r=p[start:start+300000];a,b=f.transform(r[:,0],r[:,1]);i=np.rint((a-x)/8).astype(int);j=np.rint((-b-z)/8).astype(int)
 ok=(i>=0)&(i<w)&(j>=0)&(j<h);i=i[ok];j=j[ok];v=r[ok,2]-dem[j,i];ok=(v>4)&(v<28)
 np.maximum.at(height,(j[ok],i[ok]),v[ok]);np.add.at(count,(j[ok],i[ok]),1)
rows={k:json.load(open(folder/(k+'.json'))) for k in m['tiles']}
obstacles=[sh.Polygon(r[2]).buffer(4) for lines in rows.values() for r in lines if r[0]=='b']
obstacles.extend(sh.LineString(p).buffer(k/2+1.4) for _,_,k,p in m['map'] if k>0)
obstacles.extend(sh.Polygon(p).buffer(0) for _,_,k,p in m['map'] if k in [-1,-2])
obstacles.append(sh.box(-15,-40,15,40))
index=sh.STRtree(obstacles);data={}
for j,i in zip(*np.where((count>=4)&(height==maximum_filter(height,3)))):
 a=int(x+i*8);b=int(z+j*8);key=f'{a//192}_{b//192}'
 if key in rows and not index.query(sh.Point(a,b),predicate='intersects').size:
  data.setdefault(key,[]).append([a,b,round(height[j,i],1)])
print('canopy',sum(map(len,data.values())))
for key,ls in rows.items():
 ls=[r for r in ls if r[0]!='t']+[['t',*r] for r in data.get(key,[])]
 (folder/(key+'.json')).write_text(json.dumps(ls,separators=(',',':')))
