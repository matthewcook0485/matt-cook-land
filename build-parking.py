"""From the Site root run python build-parking.py [--check].
Dependencies are NumPy, Pillow and SciPy. Inputs are the NAIP and OSM layers.
All length units below are local metres. See dist/reference/parking-fit.md.
"""
import json, sys
from pathlib import Path
from functools import lru_cache
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
dist=Path('dist')
cover=json.loads((dist/'landscape.json').read_text())['covers']
# Manually read row spines and tilt on a local grid over the 2025 aerial.
# x,z start, step along row, stall count, vector along each stripe.
# Pairs share their painted back edge or are split across an island.
striped = {
 23: [
    *[r for j in range(5) for r in [(86-j*.85,4890-j*16.2,3.36,-.13,12,2.46,5.08),
                                     (86-j*.85,4890-j*16.2,3.36,-.13,12,2.46,-5.08)]],
    (71,4880,.14,2.85,8,5.49,-.19),(69,4813,.14,2.84,14,5.51,-.2)],
 45: [(-1971.4,431.9,2.81,-1.02,8,-1.86,-5.03),
      (-1975.5,417.5,2.81,-1.02,8,1.86,5.03),(-1975.5,417.5,2.81,-1.02,8,-1.86,-5.03)],
 58: [(175.06,86.92,.009,2.817,7,5.41,0),(194.9,86.92,.009,2.817,7,5.43,0),
      (194.9,86.92,.009,2.817,7,-5.43,0),(214.02,86.92,.009,2.817,7,-5.36,0)],
 62: [(442.81,44.15,.015,2.99,7,5.83,-.03),(460.32,38.17,.02,2.99,9,-5.27,.035)],
 71: [(-154,12.4,.024,3.03,17,5.26,2.37),(-146,-3.67,2.96,-.043,13,.11,5.42)],
 72: [(-188.08,23.51,.034,3.14,13,-5.36,2.47),(-188.08,23.51,.034,3.14,13,5.36,-2.47),
      (-173.06,24.31,.052,3.14,12,-5.14,-2.63),(-173.51,-1.2,.052,3.14,5,-5.14,-2.63)],
 73: [(51.3,272.52,2.925,-.044,15,-.1,-5.78),(58.72,240.05,2.954,-.043,10,-.09,-5.09),
      (52.2,226.15,2.95,-.05,14,.09,5.22)],
 74: [(216.1,129.15,3.205,-.071,5,2.59,5.19),(216.1,129.15,3.205,-.071,5,-2.59,-5.19)],
 75: [(470.53,94.83,3.11,.045,9,2.4,4.47),(470.53,94.83,3.11,.045,9,2.4,-4.47),
      (470.5,108.77,3.125,.02,9,2.4,-4.89)],
 82: [(-347.77,16.02,3.55,-.091,11,4.25,4.29),(-347.77,16.02,3.55,-.091,11,4.25,-4.29),
      (-347.77,3.16,3.55,-.091,11,4.25,-4.29),(-347.77,3.16,3.55,-.091,11,4.25,4.29),
      (-351.4,31.82,3.3,-.09,13,2.56,-4.71),(-332.66,-12.52,3.64,-.095,6,4.08,4.03),
      (-374.23,-60,.085,3.09,12,5.05,-2.82),(-374.23,-60,.085,3.09,12,-5.05,2.82)],
 83: [(-146.3,89.87,.013,2.79,10,5.37,-.09),(-128.33,89.98,.018,2.79,10,-5.51,.08)],
 85: [(-246.72,166.61,.057,3.08,11,5.18,-2.55),(-230.4,165.06,.057,3.08,11,-5.15,-2.62),
      (-227.93,165.06,.057,3.08,11,5.15,-2.62),(-214.3,165.27,.057,3.08,9,-5.14,-2.62)],
 86: [(-201.4,199,3.22,-.044,9,-2.5,-4.89),(-201.4,182.35,3.22,-.047,4,-2.5,4.75)],
 92: [(54.31,-204.77,3.17,-.04,7,-3.11,-4.08)]
}
# Where paint is faint or absent, use the observed vehicle bearings only.
# These entries never generate new painted stripes.
parked = {
 32:[(123,291,2.95,-.05,5,-.08,-5.2)],
 34:[(181,267.79,2.96,-.05,10,.08,5.32)],
 36:[(523.21,-59.89,3,-.012,26,.015,5.4),(565.51,-21.42,3,-.023,9,.031,5.7),
      (565.51,-21.42,3,-.023,9,-.031,-5.7),(566,-41.04,3,-.036,9,.02,5.65),(566,-41.04,3,-.036,9,-.02,-5.65)],
 39:[(-34.8,360.6,.052,3,9,-5.14,.08),(-55.2,378,.048,3,6,5.1,-.08)],
 40:[(23.13,135.32,.034,3,10,5.52,-.03),(40.43,141.22,.026,3,6,-5.3,.05),(40.43,141.22,.026,3,5,5.3,-.05)],
 41:[(3.14,178.12,3.17,-.073,6,2.36,5.02)],
 51:[(65.03,-168.2,3.32,-.03,7,-2.45,-5.1),(65.03,-168.2,3.32,-.03,7,2.45,5.1)],
 52:[(74.89,-145.61,.052,3,7,5.27,-.12),(98.02,-145.12,.051,3,7,-5.33,.11),(83.21,-154.82,2.99,-.065,4,.35,5.26)],
 54:[(119.33,25.61,2.976,-.014,17,0,-5.5),(119.33,11.07,2.976,-.014,17,0,-5.5)],
 55:[(121.07,-14.02,3.02,.006,16,0,-5.22),(121.07,-14.02,3.02,.006,16,0,5.22),(121.07,-33.52,3.02,.006,16,0,5.22)],
 57:[(261.55,-1.08,3.25,.025,10,2.46,-5.13),(263.24,-20.77,3.25,.022,10,2.46,5.13)],
 65:[(213.7,-46.32,.037,3.017,6,5.26,-.08),(232.16,-46.32,.037,3.017,6,-5.26,.08),
     (203.31,-61.56,2.92,-.024,7,.018,5.63)],
 69:[(-91.07,-16.79,3.49,-.053,10,2.69,4.93),(-91.07,-16.79,3.49,-.053,10,2.69,-4.93),
      (-91.07,-36.77,3.49,-.053,6,2.69,4.93),(-91.07,-36.77,3.49,-.053,6,2.69,-4.93)],
 77:[(50,-158.6,3,-.034,6,.09,5.16)],
 79:[(-220,-93.79,3.31,-.031,12,-2.53,-5.05),(-220,-114.4,3.31,-.031,9,2.53,-5.05),(-220,-134.46,3.31,-.031,12,2.53,5.05)],
 80:[(-203,-167.83,3,.112,9,.21,-5.11),(-222.86,-186.71,3,.121,15,-.21,5.1)],
 81:[(-258.24,-165.8,.015,3,24,5.18,-.029),(-282.7,-185.27,3,0,11,0,5.4)],
 87:[(15.19,-135.17,2.88,.002,5,0,5.06)]
}
# Smooth open surfaces, gravel and access paths. No supported stripe grid.
unmarked=[5,6,33,35,47,59,61,64,70,78,84]
@lru_cache(10)
def mosaic(k):
    c,r = k%12,k//12
    return np.asarray(Image.open(dist/'air'/f'{c+r*12}.webp'))[:,:,:3].astype('f')
def layer(x,z):
    x,z=np.broadcast_arrays(x,z)
    u,v=(x+4825)/.75-.5,(6075-z)/.75-.5
    tile=(u//1200+12*(v//1200)).astype(int)
    out=np.empty(x.shape+(3,),'f')
    for k in np.unique(tile):
        ok=tile==k
        pts=[v[ok]-1200*(k//12),u[ok]-1200*(k%12)]
        tex=mosaic(k)
        out[ok]=np.stack([map_coordinates(tex[:,:,c],pts,order=1,mode='nearest') for c in range(3)],1)
    return out
def improve(row):
    x,z,dx,dz,n,u,v=row
    # Keep the hand-read spine and bearing. Slide the first/last stripe
    # by at most 1.2 m along the spine. Favor local contrast over car paint
    # outliers by clipping and pooling across the row.
    f=np.linspace(-1.2,1.2,13)
    a,b=np.meshgrid(f,f)
    a,b=a.ravel(),b.ravel()
    ok=np.abs(b-a)<np.minimum(.17*n,1.35)
    a,b=a[ok],b[ok]
    d=np.hypot(dx,dz)
    t=np.arange(n+1)[None,:,None]
    q=np.linspace(.12,.91,7)[None,None,:]
    offset=a[:,None,None]*(1-t/n)+b[:,None,None]*t/n
    X=x+dx*(t+offset/d)+u*q
    Z=z+dz*(t+offset/d)+v*q
    def value(m):
        return layer(X+m*dx,Z+m*dz).mean(-1)
    contrast=value(0)-.5*(value(-.399)+value(.399))
    strength=np.median(np.clip(contrast,-10,20).mean(2),axis=1)
    raw=strength[(a==0)&(b==0)][0]
    score=strength-.68*(a*a+b*b)-.5*(b-a)**2
    choice=np.argmax(score)
    if score[choice]<=max(1.,raw+.42):return row,raw,raw
    shift=a[choice]/d; step=1+(b[choice]-a[choice])/(n*d)
    if abs(dx*v-dz*u)*step/np.hypot(u,v)<2.41:return row,raw,raw
    return [x+dx*shift,z+dz*shift,dx*step,dz*step,n,u,v],raw,strength[choice]
lots={};quality=[];by_id={}
def palette(rgb):
    # Fit the satellite tone to the darker, shaded street palette.
    color=np.round((rgb-rgb.mean())*.59+np.clip(.75*rgb.mean()+3,90,165))
    return '#'+''.join(f'{k:02x}' for k in color.astype(int))
for k in sorted(set(striped)|set(parked)|set(unmarked)):
    name,rings=cover[k]
    assert name=='parking'
    ring=np.array(rings[0])
    lo=ring.min(0);hi=ring.max(0)
    xx,zz=np.meshgrid(np.arange(lo[0],hi[0],.75),np.arange(lo[1],hi[1],.75))
    inside=np.zeros(xx.shape,bool)
    for (x,z),(a,b) in zip(ring,ring[1:]):
        if z!=b:inside ^= ((zz>z)!=(zz>b))&(xx<x+(a-x)*(zz-z)/(b-z))
    pixels=layer(xx[inside],zz[inside])
    good=(pixels.max(1)-pixels.min(1)<36)&(pixels.mean(1)>70)&(pixels.mean(1)<224)
    bg=palette(np.median(pixels[good],axis=0))
    layout=[]
    for row in striped.get(k,[]):
        fit,before,after=improve(row)
        quality.append((k,before,after))
        layout.append([round(float(v),3) if j!=4 else int(v) for j,v in enumerate(fit)]+[int(after>=1.5)])
    layout.extend([list(row)+[0] for row in parked.get(k,[])])
    by_id[k]=layout
    key=','.join(format(a,'.12g') for vertex in rings[0][:2] for a in vertex)
    assert key not in lots
    lots[key]=dict(index=k,base=bg,paint='#e4e0ce' if k not in (82,85,86) else '#e7d598',x=int(np.floor(lo[0]-1)),z=int(np.floor(lo[1]-1)),w=int(np.ceil(hi[0]-lo[0]+3)),d=int(np.ceil(hi[1]-lo[1]+3)),rows=layout)
summary=np.array(quality)
print('street sites',len(lots),'striped',len(striped),'vehicle only',len(parked),'open',len(unmarked))
print('painted rows',int(sum(summary[:,2]>=1.5)),'striped rows',len(quality),'stronger',sum(summary[:,2]>summary[:,1]),'median',np.round(np.median(summary[:,1:],0),2))
for k in striped:
    print(k,'stripe contrast',np.round(summary[summary[:,0]==k,2],1))
out=dist/'parking-rows.js'
data='// © OpenStreetMap contributors, ODbL. See reference/parking-fit.md.\nexport const lots={\n'+',\n'.join(' '+json.dumps(key)+':'+json.dumps(value,separators=(',',':')) for key,value in lots.items())+'\n}\n'
if '--check' in sys.argv:assert data==out.read_text()
else:out.write_text(data)

