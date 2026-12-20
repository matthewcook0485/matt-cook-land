"""Fit probable yard pools to the existing 0.75 m USDA NAIP mosaic."""
from pathlib import Path
from collections import defaultdict
import math, json
import numpy as np
from PIL import Image
from scipy.ndimage import label, find_objects
from scipy.spatial import cKDTree

# Select aerial tiles near residential-scale footprints.
houses=json.loads(Path('dist/houses.json').read_text())
homes=[]
tiles=set()
for h in houses:
    a=np.asarray(h[2:]).reshape(-1,2)/100
    area=abs((a[:,0]*np.roll(a[:,1],1)-a[:,1]*np.roll(a[:,0],1)).sum())/2
    if not 65<area<395:continue
    x,z=(np.min(a,0)+np.max(a,0))/2
    homes.append((x,z))
    for dx in [-40,40]:
        for dz in [-40,40]:
            i,j=int((x+4825+dx)//900),int((6075-z+dz)//900)
            if 0<=i<12 and 0<=j<12:tiles.add(i+12*j)
neighbors=cKDTree(homes)
results=[]
for tile in sorted(tiles):
    img=np.asarray(Image.open('dist/air/%s.webp'%tile))
    r,g,b=img.astype('i2').transpose(2,0,1)
    sky=(g>130)&(b>157)&(g-r>38)&(b-r>53)&(b-g>-15)&(b-g<72)
    regs,n=label(sky,np.ones((3,3)))
    for k,(I,J) in enumerate(find_objects(regs)):
        if min(I.stop-I.start,J.stop-J.start)<4:continue
        y,x=np.nonzero(regs[I,J]==k+1)
        if not 15<=len(y)<=205:continue
        x=x+J.start
        y=y+I.start
        if x.min()<1 or x.max()>1198 or y.min()<1 or y.max()>1198:continue
        if (b[y,x]-r[y,x]).mean()<77 or (g[y,x]-r[y,x]).mean()<53:continue
        X=(x.mean()+.5)*.75+tile%12*900-4825
        Z=6075-(y.mean()+.5)*.75-(tile//12)*900
        gap,_=neighbors.query([X,Z])
        if gap>34 or gap<7 or math.hypot(X-575,Z-675)>5140:continue
        if abs(X)<165 and abs(Z)<180:continue
        v=np.stack([x-x.mean(),y.mean()-y],axis=1)
        val,vec=np.linalg.eigh(v.T@v/len(x))
        a,basis=vec[:,1],vec[:,0]
        U,V=v@a,v@basis
        length,width=np.ptp(U)+1,np.ptp(V)+1
        if width<3.15 or length/width>2.65:continue
        radius=np.sqrt((v*v).sum(1))
        fill=len(x)/(length*width)
        if fill<.51:continue
        aspect=math.sqrt(val[1]/max(val[0],.01))
        if aspect<1.34:
            if len(x)/(math.pi*(radius.max()+.46)**2)<.58:continue
            R=math.sqrt(len(x)/math.pi)*.75+.27
            if not 1.92<=R<=4.68:continue
            results.append([round(X*10),round(Z*10),round(R*10),0,0])
        elif fill>.62 and len(x)>=27 and aspect>1.40:
            L,W=length*.75+.18,width*.75+.18
            if not (5<L<14.8 and 2.65<W<7.8):continue
            orientation=math.atan2(a[1],a[0])%math.pi
            results.append([round(X*10),round(Z*10),round(L*5),round(W*5),round(orientation*100)])
print('Tiles',len(tiles),'Candidates',len(results),'Round',sum(p[3]==0 for p in results),flush=True)
Path('dist/pool-sites.js').write_text('// 2025 NAIP yard pool candidates. X, Z, radii in dm, bearing in hundredths of a radian.\nexport const poolSites='+json.dumps(results,separators=(',',':'))+'\n')
