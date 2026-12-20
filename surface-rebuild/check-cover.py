"""Compare canopy footprint proxies with the same public lidar grid.
Run at project root with NumPy. This is a consistency check, not validation
against independent field measurements or headcounts of trees.
"""
import gzip
from pathlib import Path
import numpy as np

dist = Path('dist')
blob = (dist/'canopy-fit.bin').read_bytes()
magic,n,m = np.frombuffer(blob,'<u4',count=3).astype(int)
assert magic == 0x54494643 and len(blob) == 12 + 4*n + 9*m
word = np.frombuffer(blob,'<u4',offset=12,count=n+m)
old = np.fromfile(dist/'trees.bin','<i2').reshape(-1,2)
extra = np.frombuffer(blob,'<i2',offset=12+4*(n+m),count=m*2).reshape(-1,2)
x,z = (np.vstack([old,extra])*.2).T
u,v = (x+4825)/1.5,(6075-z)/1.5
scans = np.fromfile(dist/'canopy.bin','u1')[::2]
h = np.where(scans>0,(scans/6).clip(4.3,29),7+(np.arange(n)*2*131%421)/52)
base = np.minimum(h,12+(h-12)*.45)*(.77+.155*np.sin(h*16))*.5
e,w,a,b = [((word>>(5*d))&31)*.375 for d in range(4)]
dx,dz = (e-w)*.5,(a-b)*.5
rx,rz = (e+w)*.5,(a+b)*.5
# Join all trees before comparing so neighboring trees cannot count twice.
def area(U,V,R,T):
    mask = np.zeros((7201,7201),bool)
    j = np.arange(-8,9)
    for start in range(0,len(U),2048):
        s = slice(start,start+2048)
        X = np.rint(U[s,None]).astype(int)+j
        Y = np.rint(V[s,None]).astype(int)+j
        dX = ((X-U[s,None])*1.5 / R[s,None])**2
        dY = ((Y-V[s,None])*1.5 / T[s,None])**2
        i,y,x = np.where(dX[:,None,:]+dY[:,:,None]<=1)
        mask[Y[i,y],X[i,x]]=True
    return mask

use=word>0
before=area(u[:n],v[:n],base,base)
after=area((u+dx/1.5)[use],(v-dz/1.5)[use],rx[use],rz[use])
counts=np.zeros((2,2,4),dtype=np.int64)
for path in (dist/'elevation').glob('*.dat'):
    k=int(path.stem)
    grid=np.frombuffer(gzip.decompress(path.read_bytes()),'u1')
    canopy=((grid[:601**2]>=15)&(np.unpackbits(grid[601**2:])[:601**2]==0)).reshape(601,601)[:600,:600]
    i,j=k%12*600,k//12*600
    X=(i+np.arange(600))*1.5-4825
    Z=6075-(j+np.arange(600))*1.5
    for g,(x0,z0,r) in enumerate([(575,675,5246),(0,0,1609.344)]):
        valid=(X[None,:]-x0)**2+(Z[:,None]-z0)**2<r*r
        for p,mask in enumerate([before,after]):
            a1=mask[j:j+600,i:i+600]
            counts[g,p] += [(a1&canopy&valid).sum(),(a1&~canopy&valid).sum(),(~a1&canopy&valid).sum(),valid.sum()]
for label,group in zip(['playable area','inner mile'],counts):
    print(label)
    for key,(tp,fp,fn,ncells) in zip(['before','after'],group):
        print(key,'samples',ncells,'TP',tp,'FP',fp,'FN',fn,'overlap',round(tp/(tp+fp+fn),5))
    assert group[1,0]/group[1,:3].sum()>group[0,0]/group[0,:3].sum()
