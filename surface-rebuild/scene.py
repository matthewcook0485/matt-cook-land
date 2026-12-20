import numpy as np,os,sys,time,concurrent.futures
from pathlib import Path

import laspy,pyproj
proj=pyproj.Transformer.from_crs('EPSG:3857','+proj=aeqd +lat_0=40.556415 +lon_0=-90.034846 +ellps=WGS84 +units=m +no_defs +type=crs',always_xy=True)
def read(f):
 l=laspy.read(f,laz_backend=laspy.LazBackend.Lazrs)
 c=np.asarray(l.classification);ok=np.isin(c,[2,3,4,5,6,9])
 x,z=proj.transform(np.array(l.x)[ok],np.array(l.y)[ok])
 return np.column_stack([x,z,np.asarray(l.z)[ok]-200,c[ok]]).astype('f')
files=sorted(Path('ept').glob('*.laz'))
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
 p=np.vstack(list(ex.map(read,files)))
print('points',len(p),len(files),np.unique(p[:,3],return_counts=True),flush=True)
np.save('xyz.npy',p)
