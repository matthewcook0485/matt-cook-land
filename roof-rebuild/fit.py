# Public USGS 3DEP IL_MidNorth_2_D22, class 6 building heights and local class 2 ground.
import sys, json,time,base64
from pathlib import Path
from collections import Counter
import numpy as np
from scipy.spatial import cKDTree
raw=json.load(open('dist/houses.json'))
keys=sorted(Path('tiles').glob('*.npy'));print('tiles',len(keys),flush=True)
cloud=np.concatenate([np.load(k) for k in keys]);print('cloud',len(cloud),flush=True)
B=cloud[cloud[:,3]==6];G=cloud[cloud[:,3]==2];del cloud
trees=cKDTree(B[:,:2]);earth=cKDTree(G[:,:2])
rings=[np.reshape(h[2:],(-1,2)).astype(float)/100 for h in raw]
ctr=np.array([h.mean(axis=0) for h in rings])
radii=[max(np.linalg.norm(h-c,axis=1)) for h,c in zip(rings,ctr)]
nears=trees.query_ball_point(ctr,radii)
dists,grounds=earth.query(ctr,k=24)
gmed=np.median(G[grounds,2],axis=1);spread=np.ptp(G[grounds,2],axis=1)
print('points',len(B),len(G),np.percentile(list(map(len,nears)),[10,25,50,75,90]),'ground',np.percentile(dists[:,-1],[50,80,90,98]),flush=True)
def interior(p,A):
 x=A[:,0];y=A[:,1];inside=np.zeros(len(x),dtype=bool)
 for (u,v),(l,h) in zip(p,np.roll(p,-1,axis=0)):
  if h==v:continue
  inside^=((v>y)!=(h>y))&(x<(l-u)*(y-v)/(h-v)+u)
 return A[inside]
reports=[];samples={}
def inspect(i,p,A):
 if len(A)<3 or dists[i,-1]>42:return
 A=interior(p,A)
 if len(A)<3:return
 x=A[:,:2]
 g=gmed[i]
 z=A[:,2].astype(float)-g
 mask=(z>1.7)&(z<23)
 x=x[mask];z=z[mask];a=A[mask]
 if len(z)<3:return
 samples[i]=a[:,[0,1,4]]
 med=np.median(z);edge=np.quantile(z,.11)
 rec={'id':i,'n':len(z),'med':round(float(med),2),'groundDistance':round(float(dists[i,-1]),2),'eave':0,'rise':0,'code':0,'axis':0,'error':None}
 reports.append(rec)
 if len(z)<8 or spread[i]>3.8:return
 v=np.roll(p,-1,axis=0)-p
 length=np.linalg.norm(v,axis=1)
 k=int(length.argmax());dx,dy=v[k]/length[k]
 uv=np.array([[dx,dy],[-dy,dx]])
 bounds=p@uv.T;span=np.ptp(bounds,axis=0)
 if min(span)<2.5:return
 cover=np.ptp(x@uv.T,axis=0)/span
 width=np.quantile(z,.90)-edge
 if min(cover)<.48 or not 2.1<med<16:return
 # Height from the lower tail is conservative for complicated compounds.
 if len(z)>=10 and min(cover)>.58 and width<5.0:rec.update(code=1,eave=round(float(edge),2),rise=round(float(min(4.85,width*1.17)),2))
 if width<.34 and len(z)>=10:
  rec.update(code=2,eave=round(float(med),2),error=round(float(np.median(abs(z-med))),3));return
 if len(z)<10 or width<.42 or width>6.3:return
 # Test two gable axes and the hip using the same cap as the runtime.
 # Allow no hip on concave outlines. Ignore ridges with only one side visible.
 tight=np.median(abs(z-med));best=None
 axes=[k]
 other=np.where(abs(v@uv[0])/np.maximum(length,.01)<.16)[0]
 if len(other):axes.append(int(other[length[other].argmax()]))
 for k in axes:
  a,b=v[k]/length[k];rot=np.array([[a,-b],[b,a]])
  box=p@rot;size=np.ptp(box,axis=0)
  coord=(x@rot-box.min(axis=0))/size
  s,t=coord.T;w,d=size
  if d>w*2.4 or min((t>.57).sum(),(t<.43).sum())<3:continue
  for hip,peak in [(False,.5),(True,.5),(False,.435),(False,.565),(False,.365),(False,.635)]:
   if hip and (len(p)!=4 or w<.89*d or len(z)<18):continue
   y=np.minimum(t/peak,(1-t)/(1-peak))
   if hip:
    ends=np.minimum(s,1-s)/min(.41,.45*d/w)
    if (ends<y-.04).sum()<3:continue
    y=np.minimum(y,ends)
   if np.ptp(y)<.55:continue
   ok=np.ones(len(y),bool)
   for step in range(3):
    u=y[ok];h=z[ok];vs=u-u.mean()
    rise=vs@(h-h.mean())/max(.001,vs@vs);base=h.mean()-rise*u.mean()
    err=abs(z-base-y*rise)
    if step==2:break
    ok=err<max(.34,np.median(err)*2.62)
    if ok.sum()<7:break
   if ok.mean()<.63 or rise<.53 or rise>5.65 or rise/d>.59 or base<1.84 or base>10.6:continue
   e=np.median(err)
   score=np.minimum(err,1.24).mean()+(.025 if hip else 0)+abs(.5-peak)*.22
   if e>max(.33,rise*.138) or e>.68*tight or (err<.45).mean()<.59:continue
   if best is None or score<best[0]:best=(score,float(base),float(rise),int(k+1),4 if hip else 3,float(e),peak)
 if best:
  score,base,rise,k,code,e,peak=best
  rec.update(offset=peak,code=code,eave=round(base,2),rise=round(rise,2),axis=k,error=round(e,3))
for i,(p,nn) in enumerate(zip(rings,nears)):inspect(i,p,B[nn])
print(Counter(t['code'] for t in reports),flush=True)
json.dump(reports,open('measurements.json','w'))
json.dump([p.stem for p in keys],open('ept-used.json','w'))
out=np.zeros((len(raw),5),dtype='u1')
for t in reports:
 i=t['id'];out[i]=[min(255,round(20*t['eave'])),round(40*t['rise']),t['axis'],t['code'],round(t.get('offset',.5)*200)]
Path('dist/roof-planes.js').write_text('// USGS 3DEP 2022 Illinois Mid-North block 2, local class 6 fits. See reference/roof-survey.md.\nexport const planes=atob(\''+base64.b64encode(out).decode()+'\')\n')
import pickle
pickle.dump(samples,open('samples.p','wb'))
