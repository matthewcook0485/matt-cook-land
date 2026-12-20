import sys,json
from pathlib import Path
import numpy as np
sys.path.insert(0,'lib')
import laspy
dem=np.fromfile('dist/relief.bin','<i2').reshape(1153,1153)*.01+200
delta=[];n=0;m=0;total=0
for name in json.load(open('ept-used.json')):
 with laspy.open('ept/'+name+'.laz') as f:total+=f.header.point_count
 cloud=np.load('tiles/'+name+'.npy')
 m+=(cloud[:,3]==6).sum()
 g=cloud[cloud[:,3]==2];n+=len(g)
 x,z,e=g[:,:3].astype(float).T
 U=np.clip(512+x*.1,0,1151.99999);V=np.clip(640-z*.1,0,1151.99999)
 i=U.astype(int);j=V.astype(int);a=U-i;b=V-j
 above=np.where(a+b<=1,dem[j,i]*(1-a-b)+dem[j,i+1]*a+dem[j+1,i]*b,dem[j+1,i+1]*(a+b-1)+dem[j+1,i]*(1-a)+dem[j,i+1]*(1-b))
 delta.append(e-above)
delta=np.concatenate(delta)
print('raw',total,'class 6',m,'class 2 subset',n)
print('signed',np.percentile(delta,[1,10,25,50,75,90,99]))
print('abs',np.percentile(abs(delta),[50,75,90,95,99]),'agree <1m',np.mean(abs(delta)<1))
