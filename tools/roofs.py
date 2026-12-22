import json,pyproj,numpy as np,concurrent.futures,laspy,subprocess,shapely as sh
from pathlib import Path
d=Path('../inputs')
f=pyproj.Transformer.from_crs(4326,3857,always_xy=True).transform
keys=set()
for l in open(d/'building'):
 x,y=json.loads(l)['geometry']['coordinates'][0][0]
 if not (-90.087<x<-89.968 and 40.53<y<40.602):continue
 a,b=f(x,y)
 for n in range(9):
  s=156114/2**n
  keys.add(f'{n}-{int((a+10041660)//s)}-{int((b-4904360)//s)}-{int(76961//s)}')
available={}
for path in d.glob('*-*-*-*.json'):available.update(json.load(open(path)))
keys=sorted(keys.intersection(available))
print(len(keys),flush=True)
def extract(k):
 path=d/(k+'.laz')
 for i in range(3):
  try:
   if not path.exists() or i:
    tmp=d/(k+'.tmp')
    subprocess.run(['curl','-fsSL','--max-time','60','https://usgs-lidar-public.s3.us-west-2.amazonaws.com/IL_MidNorth_2_D22/ept-data/'+k+'.laz','-o',str(tmp)],check=True)
    tmp.replace(path)
   p=laspy.read(path,laz_backend=laspy.LazBackend.Lazrs)
   a,b=f(-90.09,40.52);c,h=f(-89.96,40.61)
   m=(p.x>a)&(p.x<c)&(p.y>b)&(p.y<h)
   return np.array([p.x[m],p.y[m],p.z[m],p.classification[m]]).T
  except Exception as e:print(k,e,flush=True)
 raise ValueError(k)
with concurrent.futures.ThreadPoolExecutor(10) as pool:
 data=np.concatenate(list(pool.map(extract,keys)));print(data.shape);np.save(d/'roofs',data)
