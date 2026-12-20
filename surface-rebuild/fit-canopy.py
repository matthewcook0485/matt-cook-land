"""Run from repository root with NumPy, SciPy and Pillow. Inputs are read-only.
Fit lateral crown extents in street coordinates, check crop/lawn lookalikes,
and encode tone. Keep the original order of trees.bin, including omissions.
"""
from pathlib import Path
import gzip
import sys
import json
import numpy as np
from PIL import Image

dist = Path('dist')
x, z = (np.fromfile(dist/'trees.bin','<i2').reshape(-1,2)*.2).T
top = np.fromfile(dist/'canopy.bin','u1').reshape(-1,2)[:,0] / 6
n = len(x)
# Heights exclude roof-class cells. Use one grid to permit seam crossing.
D = 601 * 601
vegetation = np.zeros((7201,7201), dtype='u1')
valid = np.zeros(n, bool)
column,row = (x+4825)/1.5,(6075-z)/1.5
address = (column//600 + 12*(row//600)).astype(int)
for path in (dist/'elevation').glob('*.dat'):
    j = int(path.stem)
    offsetX, offsetY = j%12*600, j//12*600
    data = np.frombuffer(gzip.decompress(path.read_bytes()), dtype='u1')
    assert len(data) == D + (D+7)//8
    surface = np.where(np.unpackbits(data[D:])[:D],0,data[:D])
    vegetation[offsetY:offsetY+601,offsetX:offsetX+601] = surface.reshape(601,601)
    valid[address==j] = True
# Additional sites must represent a distinct local maximum away from
# roads, buildings, mapped paths, rail and any original candidate. The
# aerial confirmation is performed in the RGB pass below.
def extra_sites():
    from scipy.ndimage import gaussian_filter, maximum_filter, minimum_filter
    from scipy.spatial import cKDTree
    pieces=[]
    for line in range(0,7200,600):
        base=max(0,line-8)
        grid=vegetation[base:line+608].astype('f')*.2
        smooth=gaussian_filter(grid,.75)
        v,u=np.where((smooth==maximum_filter(smooth,7))&(smooth>=7)&(minimum_filter(grid,3)>=3.5))
        X,Z=-4825+1.5*u,6075-1.5*(v+base)
        use=(v+base>=line)&(v+base<line+600)&(np.hypot(X-575,Z-675)<5230)&(np.hypot(X,Z)>145)
        pieces.append(np.column_stack((X[use],Z[use],smooth[v[use],u[use]])))
    peaks=np.vstack(pieces)
    peaks[:,:2]=np.rint(peaks[:,:2]*5)/5
    peaks=peaks[cKDTree(np.column_stack((x,z))).query(peaks[:,:2])[0]>11]
    graph=json.loads((dist/'street_graph.json').read_text())
    land=json.loads((dist/'landscape.json').read_text())
    def clear(lines,r):
        nonlocal peaks
        points=[]
        for line in lines:
            for a,b in zip(line,line[1:]):
                n=int(np.ceil(np.hypot(b[0]-a[0],b[1]-a[1])/2))+1
                points.append(np.linspace(a,b,n))
        peaks=peaks[cKDTree(np.vstack(points)).query(peaks[:,:2])[0]>=r]
    clear([e['xz'] for e in graph['edges'].values()],11)
    clear(land['paths']+land['rail'],7)
    # Clearance is conservative, including building courtyards. On the lake,
    # check the actual water polygon to avoid excluding entire wooded coves.
    index=cKDTree(peaks[:,:2])
    keep=np.ones(len(peaks),bool)
    buildings=json.loads((dist/'houses.json').read_text())
    if len(buildings)==7883 and Path('structures-2025.json').exists():
        buildings.extend(r['row'] for r in json.loads(Path('structures-2025.json').read_text()))
    for row in buildings:
        vert=np.array(row[2:]).reshape(-1,2)*.01
        lower,upper=vert.min(0)-4,vert.max(0)+4
        nearby=index.query_ball_point((lower+upper)/2,np.linalg.norm(upper-lower)/2)
        for i in nearby:
            X,Z=peaks[i,:2]
            if lower[0]<=X<=upper[0] and lower[1]<=Z<=upper[1]:keep[i]=False
    for polygon in land['water']:
        vert=np.array(polygon[0])
        lower,upper=vert.min(0),vert.max(0)
        nearby=index.query_ball_point((lower+upper)/2,np.linalg.norm(upper-lower)/2)
        candidates=np.array([i for i in nearby if keep[i]],int)
        if not candidates.size:continue
        X,Z=peaks[candidates,:2].T
        wet=np.zeros(len(candidates),bool)
        for ring in polygon:
            for (a,b),(c,d) in zip(ring,ring[1:]):
                if d==b:continue
                wet ^= ((b>Z)!=(d>Z))&(X<a+(Z-b)*(c-a)/(d-b))
        keep[candidates[wet]]=False
    # Two modeled paved strips overlap these peaks. The high returns may be
    # overhanging branches. Avoid placing colliders on the pavement.
    for x0,z0 in [(516.4,2713.6),(3765.6,576.)]:
        keep[index.query_ball_point((x0,z0),1)]=False
    # The tallest local maximum wins a close pair.
    for i in np.argsort(-peaks[:,2],kind='stable'):
        if keep[i]:
            keep[index.query_ball_point(peaks[i,:2],8.5)]=False
            keep[i]=True
    return peaks[keep].T

extra_x,extra_z,extra_top = extra_sites()
original=n
x,z,top=np.r_[x,extra_x],np.r_[z,extra_z],np.r_[top,np.rint(extra_top*6).clip(42,174)/6]
n=len(x)
column,row=(x+4825)/1.5,(6075-z)/1.5
address=(column//600 + 12*(row//600)).astype(int)
valid=np.r_[valid,np.ones(n-original,bool)]

# Use source RGB texture in discs of 3 m and 5.25 m. Keep adjacent strips
# in memory for tiles that share a border without allocating a 620 MB mosaic.
def disc(r):
    y,x = np.mgrid[-r:r+1,-r:r+1]
    k = x*x+y*y <= r*r
    return x[k], y[k]
u,v = disc(7)
inner = u*u+v*v<=16
light,tint,texture,shade,contrast,fine,greens = np.zeros((7,n),float)
pad = 8
for y in range(12):
    buf = np.zeros((1200+2*pad,14400,3),np.uint8)
    for j in range(12):
        a = j*1200
        im = np.asarray(Image.open(dist/'air'/('%d.webp'%(j+12*y))))
        # Finish the previous row's reads once this northern edge is available.
        if y: prev[-pad:,a:a+1200] = im[:pad]
        buf[pad:1200+pad,a:a+1200] = im
    if y:
        buf[:pad] = prev[-2*pad:-pad]
    else:
        buf[:pad] = buf[pad]
    for scan in ([y-1,y] if y==11 else [y-1] if y>0 else []):
        if scan==y: buf[-pad:] = buf[-pad-1]
        rgb = buf if scan==y else prev
        ids = np.flatnonzero(address//12==scan)
        for start in range(0,len(ids),4096):
            m = ids[start:start+4096]
            X = np.floor(column[m]*2).astype(int)
            Y = np.floor(row[m]*2).astype(int) - scan*1200 + pad
            px = rgb[Y[:,None]+v,(X[:,None]+u).clip(0,14399)]
            r,g,b = np.moveaxis(px.astype('f'),2,0)
            # Restrict the tone sample to green foliage in the middle.
            foliage = (g>r+1)&(g>b+3)&(g>=58)&(g<187)&inner
            weight = np.maximum(1,foliage.sum(1))
            greens[m] = weight
            light[m] = np.where(weight>=9,(g*foliage).sum(1)/weight,114)
            tint[m] = np.where(weight>=9,((r-b)*foliage).sum(1)/weight,8)
            texture[m] = g[:,inner].std(1)
            # A bright crop beside a road can have high variance but no
            # high-frequency leaf contrast or neighboring deep shadows.
            shade[m] = np.sum(g<72,axis=1)
            contrast[m] = np.percentile(g,85,axis=1)-np.percentile(g,15,axis=1)
            nbor = rgb[Y[:,None]+v[inner]+1,(X[:,None]+u[inner]+1).clip(0,14399),1]
            fine[m] = np.abs(nbor-g[:,inner]).mean(1)
    prev=buf

# Retain new peaks only with local green, textured and shaded evidence
# in 2025. This cannot establish the position of the tree trunk.
active=(np.arange(n)<original)|((greens>=28)&(texture>7.5)&(shade>=2)&(fine>6.8)&(light<148))
x,z,top,column,row,address,valid,light,tint,texture,shade,contrast,fine=[a[active] for a in (x,z,top,column,row,address,valid,light,tint,texture,shade,contrast,fine)]
n=len(x)
def sample(i,dx,dy):
    X = np.rint(column[i,None]+dx).astype(int)
    Y = np.rint(row[i,None]+dy).astype(int)
    return vegetation[Y,X]*.2
dx,dy = disc(3)
local = np.empty(n)
for j in range(0,n,8192):
    i = slice(j,j+8192)
    local[i] = sample(i,dx,dy).max(1)
# Keep every validated candidate. Remove a false stem only in an open,
# low-texture area and with no evidence for a tree in the laser grid.
open_field = ((texture<=6.4)&(shade<4)&(fine<=6.5)) | ((texture<=10)&(contrast<=21)&(fine<=7)&(shade==0))
open_field |= (local==0)&(shade<2)&(texture<13)&(fine<10)
reject = (top==0)&(local<2.8)&valid&open_field
# Smaller estimated height where an unresolved candidate has no tall return.
# This is an illustration of possible new growth or scrub.
height = np.where(top>0, top.clip(4.3,29),
                  np.round(2*(3.3+.24*texture+.045*np.minimum(shade,24)+.18*local)).clip(8,23)/2)
radius = np.zeros((n,4))
# A three-ray fan on each axis. Fit connected upper foliage, discount a
# single gap, then blend at the edges to bound compression and reach.
axial = [(1,0),(-1,0),(0,-1),(0,1)]
for j in range(0,n,4096):
    i = slice(j,j+4096)
    h = height[i]
    for d,(a,b) in enumerate(axial):
        diststep = np.arange(1,9)
        branch = []
        for shift in (-1,0,1):
            off = shift * (.49+diststep*.192)
            values = sample(i,diststep*a-off*b,diststep*b+off*a)
            branch.append(values>=np.maximum(2.6,.33*h[:,None]))
        reach = np.sum(branch,axis=0)>=2
        reach[:,1:-1] |= reach[:,:-2] & reach[:,2:]
        trace = 1.5 * (np.cumprod(reach,axis=1).sum(1)+.5)
        regular = np.minimum(8.8,.33*h+1.22)
        resolved = top[i]>0
        radius[i,d] = np.where(resolved,.78*trace+.22*regular,.365*h+.23)
        radius[i,d] = np.clip(radius[i,d],np.maximum(1.125,h*.117),.456*h+1.15)
# Distribute overlapping woodland cover between neighboring trees so a
# continuous high surface does not expand every crown to the maximum span.
from scipy.spatial import cKDTree
support=np.flatnonzero(top>0)
pts=np.column_stack((x[support],z[support]))
near=cKDTree(pts)
for j in range(0,len(pts),4096):
    i=slice(j,j+4096)
    lengths,idx=near.query(pts[i],k=9)
    delta=pts[idx[:,1:]]-pts[i,None,:]
    for d,(a,b) in enumerate(axial):
        tc=(a*delta[:,:,0]-b*delta[:,:,1])/np.maximum(.1,lengths[:,1:])
        cap=np.where(tc>.42,lengths[:,1:]*(.66+.39*(1-tc))+.83,20).min(1)
        radius[support[i],d]=np.minimum(radius[support[i],d],cap)

# Limit eccentricity and leaning so the crown stays connected to its stem.
def clamp_pair(p,q):
    c = (p+q)/2
    v = np.clip((p-q)/2,-.39*c,.39*c).clip(-2.5,2.5)
    return c+v,c-v
radius[:,0],radius[:,1]=clamp_pair(radius[:,0],radius[:,1])
radius[:,2],radius[:,3]=clamp_pair(radius[:,2],radius[:,3])
radius=np.rint(radius/.375).clip(3,31).astype('<u4')
word = np.zeros(n,'<u4')
for d in range(4):
    word |= radius[:,d]<<(5*d)
word |= (np.rint((light-84)/4).clip(0,15).astype('<u4')<<20)
word |= (np.rint((tint+6)/4).clip(0,7).astype('<u4')<<24)
word |= (np.where(top==0,np.rint(height*2),0).astype('<u4')<<27)
word[reject]=0
output=dist/'canopy-fit.bin'
extra=len(word)-original
# Magic, counts, original + supplemental fit words, supplemental x/z pairs
# in 20 cm units, supplemental heights in sixths of a metre.
header=np.asarray([0x54494643,original,extra],dtype='<u4')
extra_positions=np.rint(np.column_stack((x[original:],z[original:]))*5).astype('<i2')
extra_heights=np.rint(top[original:]*6).astype('u1')
blob=header.tobytes()+word.tobytes()+extra_positions.tobytes()+extra_heights.tobytes()
if '--check' in sys.argv: assert output.read_bytes()==blob
else: output.write_bytes(blob)
mile=np.hypot(x,z)<=1609.344
print('seeds',original,'added',extra,'added mile',mile[original:].sum(),'active',sum(word>0),'supported',sum(top>0),'unresolved',sum((top==0)&(word>0)))
print('omitted',reject.sum(),'inner mile',sum(reject&mile),'available elevation pages',len(set(address[valid])))
print('open texture among original laser-supported candidates',sum(open_field[:original]&(top[:original]>0)),'/',sum(top[:original]>0))
print('fitted radius percentiles',np.round(np.percentile(radius[top>0]*.375,[5,25,50,75,95]),2))
# A related diagnostic, not an independent survey. Compare inferred diagonal
# coverage to laser samples along four directions unused by the cardinal fit.
rx, rz = (radius[:,0]+radius[:,1])*.1875, (radius[:,2]+radius[:,3])*.1875
cx, cz = (radius[:,0].astype(float)-radius[:,1])*.1875, (radius[:,2].astype(float)-radius[:,3])*.1875
old = np.minimum(height,12+(height-12)*.45)*(.77+.155*np.sin(height*16))/2
I=np.flatnonzero(top[:original]>0)
truthN = 0
scores=np.zeros((2,3),int)
for j in range(0,len(I),4096):
    i=I[j:j+4096]
    for a,b in ((-1,-1),(1,-1),(1,1),(-1,1)):
        d=np.arange(1,6)*1.5
        X,Z=d*a,d*b
        obs=sample(i,X/1.5,-Z/1.5)>=np.maximum(2.6,.33*height[i,None])
        truthN+=obs.size
        new=((X-cx[i,None])/rx[i,None])**2+((Z-cz[i,None])/rz[i,None])**2<=1
        for k,f in enumerate((X*X+Z*Z<=old[i,None]**2,new)):
            scores[k]+=[(f&obs).sum(),(f&~obs).sum(),(~f&obs).sum()]
print('diagonal sample count',truthN,'baseline and fitted TP FP FN',scores.tolist())
print('diagonal overlap',scores[:,0]/scores.sum(1))
