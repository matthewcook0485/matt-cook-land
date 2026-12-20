import os,sys,time,numpy as np
from pathlib import Path
sys.path.insert(0,'lib')
import laspy,pyproj,concurrent.futures
project=pyproj.Transformer.from_crs('EPSG:3857','+proj=aeqd +lat_0=40.556415 +lon_0=-90.034846 +ellps=WGS84 +units=m +no_defs +type=crs',always_xy=True)
def extract(p):
 q=Path('tiles/'+p.stem+'.npy')
 if q.exists():return
 r=laspy.read(p,laz_backend=laspy.LazBackend.Lazrs)
 cls=np.asarray(r.classification)
 sel=(cls==6)|((cls==2)&((np.arange(len(cls))%4)==0))
 x,y=project.transform(np.asarray(r.x)[sel],np.asarray(r.y)[sel]);z=np.asarray(r.z)[sel]
 a=np.column_stack((x,y,z,cls[sel],np.asarray(r.intensity)[sel])).astype('f')
 np.save(q,a)
if __name__=='__main__':
 for i in range(int(sys.argv[1]) if len(sys.argv)>1 else 1):
  paths=list(Path('ept').glob('*.laz'))
  with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:list(ex.map(extract,paths))
  print(i,len(paths),flush=True)
  if len(sys.argv)>1:time.sleep(6)
