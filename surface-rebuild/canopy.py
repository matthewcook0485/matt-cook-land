import os,numpy as np,json,gzip
from scipy.ndimage import maximum_filter,gaussian_filter,minimum_filter,uniform_filter
from pathlib import Path
app=Path('dist')
d=app/'elevation';d.mkdir(exist_ok=True)
p=np.load('xyz.npy',mmap_mode='r')
dem=np.fromfile(app/'relief.bin','<i2').reshape(1153,1153).astype('f')*.01
def surface(x,z):
 u=np.clip(512+x*.1,0,1151.99);v=np.clip(640-z*.1,0,1151.99)
 i,j=u.astype('i'),v.astype('i');a=u-i;b=v-j
 return np.where(a+b<=1,dem[j,i]*(1-a-b)+dem[j,i+1]*a+dem[j+1,i]*b,dem[j+1,i+1]*(a+b-1)+dem[j+1,i]*(1-a)+dem[j,i+1]*(1-b))
seeds=np.fromfile(app/'trees.bin','<i2').reshape(-1,2)*.2
flags=np.zeros((len(seeds),2),'u1')
N=600;S=900/N
xoff,zoff=-4825,6075
group=np.floor((p[:,0]-xoff)/900).astype('i')+np.floor((zoff-p[:,1])/900).astype('i')*12
idx=np.argsort(group,kind='stable')
starts=np.searchsorted(group[idx],np.arange(145))
H=20
counts={}
for id in range(144):
 left=xoff+(id%12)*900;top=zoff-(id//12)*900
 tmp=np.zeros((N+H*2,N+H*2),'f')
 buildings=tmp.copy()
 for j in [-12,0,12]:
  for i in [-1,0,1]:
   k=id+i+j
   if k<0 or k>=144 or starts[k]==starts[k+1]:continue
   x,z,y,c=p[idx[starts[k]:starts[k+1]]].T
   U=np.floor((x-left)/S+H+.5).astype(int);V=np.floor((top-z)/S+H+.5).astype(int)
   ok=(U>=0)&(U<N+2*H)&(V>=0)&(V<N+2*H)&((c==4)|(c==5)|(c==6))
   u=U[ok];v=V[ok];h=y[ok]-surface(x[ok],z[ok]);r=c[ok]==6
   h[(h<.95)|(h>50)]=0
   np.maximum.at(tmp,(v[~r],u[~r]),h[~r])
   np.maximum.at(buildings,(v[r],u[r]),h[r])
 if (tmp>0).sum()<100 and (buildings>0).sum()<12:continue
 # Preserve the tallest return that has a neighboring return. Infer shape
 # locally at holes smaller than 3m. Omit isolated high returns.
 trees=tmp
 b=buildings
 def fill(a):
  mask=a>0
  n=uniform_filter(mask.astype('f'),3)*9
  nearby=uniform_filter(a,3)*9/np.maximum(.01,n)
  return np.where(mask&(n>1.5),np.minimum(a,nearby*1.48+.8),np.where(n>3.5,nearby,0))
 trees=fill(trees)
 b=fill(b)
 # Filter class 4/5 locally rather than assigning the tallest crown to
 # every stem. The bin count controls confidence.
 ux=(seeds[:,0]-left)/S;vz=(top-seeds[:,1])/S
 inds=np.flatnonzero((ux>=0)&(ux<N)&(vz>=0)&(vz<N))
 xx=np.rint(ux[inds]).astype(int)+H;zz=np.rint(vz[inds]).astype(int)+H
 j,i=np.mgrid[-2:3,-2:3];k=(i*i+j*j)<=5
 samples=trees[zz[:,None]+j[k],xx[:,None]+i[k]]
 n=(samples>1.5).sum(1)
 local=np.sort(samples,axis=1)
 h=local[np.arange(len(n)),-np.maximum(2,np.rint(n*.19).astype(int))]
 ok=(n>=5)&(h>=3.2)&(h<=35)
 flags[inds[ok],0]=np.rint(h[ok]*6).astype('u1')
 flags[inds[ok],1]=n[ok]
 # Quantized upper surface for the optional aerial survey. Mesh samples
 # include one shared edge and use 20 cm height steps.
 hTrees=gaussian_filter(trees,.54)
 roof=np.packbits(((b>=hTrees)&(b>=1.4))[H:H+N+1,H:H+N+1].reshape(-1)).tobytes()
 h=np.maximum(hTrees,b)
 h=np.rint(h[H:H+N+1,H:H+N+1]*5).clip(0,254).astype('u1')
 h[h<7]=0
 n=int((h!=0).sum())
 if n<75:continue
 raw=gzip.compress(h.tobytes()+roof,compresslevel=7,mtime=0)
 (d/(str(id)+'.dat')).write_bytes(raw)
 counts[id]=[n,len(raw)]
flags.tofile(app/'canopy.bin')
(d/'index.json').write_text(json.dumps(counts,separators=(',',':')))
ok=flags[:,0]>0
print('coverage',len(flags),ok.sum(),np.percentile(flags[ok,0]/6,[5,50,95]),len(counts),np.sum(list(counts.values()),axis=0),flush=True)
