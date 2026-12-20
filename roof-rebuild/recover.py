# Complete the color atlas with partial photos or, for occlusions, laser intensity.
# Uses only same-roof pixels and returns. Running after the old atlas is also supported.
from pathlib import Path
import sys
import numpy as np,json,pickle,base64,re
from scipy.spatial import cKDTree
from scipy.ndimage import label
raw=json.load(open('dist/houses.json'))
rgb=np.memmap('ortho.bin','u1',mode='r',shape=(14400,14400,3))
samples=pickle.load(open('samples.p','rb'))
b=np.fromfile('original.bin','u1').reshape(-1,6)
t=np.fromfile('dist/roof-tones.bin','u1').reshape(-1,4)
exclude=set(json.loads(re.search(r'removed=new Set\((\[.*?\])\)',Path('dist/reconcile.js').read_text())[1])+[4109])
def crop(i):
 p=np.reshape(raw[i][2:],(-1,2)).astype(float)/100
 a=samples.get(i,np.empty((0,3)))
 left,top=np.floor((p*[1,-1]+[4825,6075]).min(axis=0)/1.5+1e-7).astype(int)
 w,d=np.ceil((p*[1,-1]+[4825,6075]).max(axis=0)/1.5-1e-7).astype(int)-[left,top]
 if w<=0 or d<=0:return
 u,v=np.meshgrid((np.arange(w*2)+left*2+.5)*.75-4825,6075-(np.arange(d*2)+top*2+.5)*.75)
 xy=np.stack((u,v),axis=-1)
 mask=np.zeros(u.shape,bool);dist=np.full(u.shape,1e9)
 for (x,y),(j,k) in zip(p,np.roll(p,-1,axis=0)):
  if y!=k:mask^=((v>y)!=(v>k))&(u<(j-x)*(v-y)/(k-y)+x)
  m,n=j-x,k-y;f=np.clip(((u-x)*m+(v-y)*n)/max(m*m+n*n,.01),0,1)
  dist=np.minimum(dist,np.hypot(u-x-f*m,v-y-f*n))
 interior=mask&(dist>.54);pts=xy[interior];sz=len(pts)
 if sz<4:return
 c=rgb[2*top:2*(top+d),2*left:2*(left+w)].astype(float)[interior]
 r,g,l=c.T;Y=c@[.24,.64,.12]
 keep=(Y>53)&(Y<246)&~((g>r+2)&(g>l+4))&~((g>r-3)&(g>l+14))&((r+l-2*g)>-8)
 if len(a)>3:keep&=cKDTree(a[:,:2]).query(pts)[0]<2.32
 z=c[keep]
 dst=xy.reshape(d,2,w,2,2).mean(axis=(1,3)).reshape(-1,2)
 color=t[i,:3].astype(float)
 if len(z)>=6:
  tc=np.median(z,axis=0)
  keep&=(np.abs(Y-tc@[.24,.64,.12])<52)&(abs(r-g-(tc[0]-tc[1]))<19)&(abs(g-l-(tc[1]-tc[2]))<22)
  img=np.zeros(interior.shape,bool);img[interior]=keep
  groups,n=label(img);count=np.bincount(groups.ravel());count[0]=0
  keep&=count[groups[interior]]>=4
  if keep.sum()>=max(6,sz*(.18 if len(a)>=8 else .77)) and (len(a)>=8 or (t[i,0]>0 and np.std(Y[keep])>5.1)):
   source=2
   # Interpolate only among accepted pixels. Reduce detail toward occluded areas.
   dd,idx=cKDTree(pts[keep]).query(dst,k=4);q=1/(dd+.2)**2
   texture=(q[:,:,None]*c[keep][idx]).sum(axis=1)/q.sum(axis=1)[:,None]
   color=tc+(texture-tc)*(.82/(1+.25*dd[:,:1]))
  else:z=[]
 if len(z)<6:
  if len(a)<6 or min(np.ptp(a[:,:2],axis=0)/np.ptp(p,axis=0))<.39:return
  # Intensity conveys spatial detail but cannot recover RGB or shingle material.
  source=3
  dd,idx=cKDTree(a[:,:2]).query(dst,k=4);q=1/(dd+.26)**2
  intensity=np.log(np.maximum(90,a[:,2]))
  variation=np.clip(intensity-np.median(intensity),-.72,.72)
  tex=((q*variation[idx]).sum(axis=1)/q.sum(axis=1))[:,None]
  base=color if t[i,0] else np.array([146,143,140])
  color=base+tex*(25/(1+.19*dd[:,:1]))
 out=np.clip(np.rint(10+185*(color/255)**2),9,205).astype('u1')
 return dict(id=int(i),left=int(left),top=int(top),w=int(w),d=int(d),source=source,pixels=base64.b64encode(out.tobytes()).decode())
patches=[]
for i in np.where(b[:,4]==0)[0]:
 if i in exclude:continue
 patch=crop(i)
 if patch:patches.append(patch)
json.dump(patches,open('recovered.json','w'))
from collections import Counter
print(Counter(p['source'] for p in patches),sum((p['w']+2)*(p['d']+2) for p in patches))
