"""Append reviewed roofs to a v13 Canton snapshot. See dist/reference/structures-2025.md.
Usage: python recover-structures.py [dist] then node survey.mjs.
Dependencies: numpy, scipy and Pillow with WebP support. No network access.
"""
from pathlib import Path
from functools import lru_cache
from PIL import Image
from scipy.ndimage import distance_transform_edt
from collections import Counter
import numpy as np
import json, struct, re, base64, sys

base = Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
records = json.loads(Path('structures-2025.json').read_text())
rows = json.loads((base/'houses.json').read_text())
fits = (base/'roof-planes.js').read_text()
token = re.search("planes=atob\\('([^']+)'", fits)[1]
planes = bytearray(base64.b64decode(token))
bins = bytearray((base/'roof-patches.bin').read_bytes())
tones = bytearray((base/'roof-tones.bin').read_bytes())
start = 7883
N=2048
assert len(rows)*6==len(bins) and len(rows)*5==len(planes) and len(rows)*4==len(tones)
if len(rows)>=start+len(records):
    assert rows[start:start+len(records)]==[rec['row'] for rec in records], 'Unrelated rows occupy retained indices'
    assert planes[5*start:5*(start+len(records))]==bytes(v for rec in records for v in rec['fit'])
    print('Already integrated. Existing pixels and later records retained.')
    sys.exit()
assert len(rows)==start and len(records)==122, 'Expected v13 base and 122 reviewed additions'
old=np.array(Image.open(base/'roof-patches.webp').convert('RGB'))
assert old.shape==(N,N,3)
tiles=[]

def bounds(row,source):
    step=75 if source==1 else 150
    xs=[482500+x for x in row[2::2]];ys=[607500-z for z in row[3::2]]
    a=min(xs)//step;b=min(ys)//step
    return a,b,-(-max(xs)//step)-a,-(-max(ys)//step)-b

for idx,row in enumerate(rows):
    i,j,s,c=struct.unpack_from('<hhBB',bins,6*idx)
    if not s:continue
    a,b,w,h=bounds(row,s)
    tile=old[b+j-1:b+j+h+1,a+i-1:a+i+w+1]
    assert tile.shape==(h+2,w+2,3)
    tiles.append((idx,a,b,s,c,tile))

@lru_cache(maxsize=44)
def aerial(k):
    return np.array(Image.open(base/'air'/f'{k}.webp').convert('RGB'))

def crop(row,force=False):
    a,b,w,h=bounds(row,1)
    y,x=np.mgrid[b:b+h,a:a+w]
    rgb=np.empty((h,w,3),float)
    k=x//1200+12*(y//1200)
    for ident in np.unique(k):
        ok=k==ident
        rgb[ok]=aerial(ident)[y[ok]%1200,x[ok]%1200]
    c=np.array(row[2:]).reshape(4,2)*.01
    pos=np.dstack([.75*(x+.5)-4825,6075-.75*(y+.5)])
    inside=np.ones((h,w),bool)
    for u,v in zip(c,np.roll(c,-1,axis=0)):
        dx,dz=(v-u)/np.linalg.norm(v-u)
        inside &= (pos[:,:,1]-u[1])*dx-(pos[:,:,0]-u[0])*dz>.6
    r,g,bl=rgb.transpose(2,0,1)
    ok=inside & (g<r+12) & (g<bl+16) & (rgb.mean(2)>46)
    if ok.sum()<4:ok=inside & (rgb.mean(2)>35)
    if ok.sum()<3:ok=inside
    assert ok.sum()>=2
    mid=np.median(rgb[ok],0)
    ok &= np.abs(rgb-mid).mean(2)<82
    assert ok.any()
    dist,near=distance_transform_edt(~ok,return_indices=True)
    data=mid+(rgb[tuple(near)]-mid)*(.73/(1+dist[:,:,None]*.37))
    data=np.clip(np.rint(10+185*(data/255)**2),9,213).astype('u1')
    # Only partially covered or explicitly downsampled observations use code 2.
    s=2 if force or ok.sum()<.72*inside.sum() else 1
    if s==2:
        a2,b2,w2,h2=bounds(row,2)
        y0=b-2*b2;x0=a-2*a2
        data=np.pad(data,((y0,h2*2-h-y0),(x0,w2*2-w-x0),(0,0)),mode='edge')
        data=np.rint(data.reshape(h2,2,w2,2,3).mean((1,3))).astype('u1')
        a,b=a2,b2
    return mid.astype('u1').tobytes(),a,b,s,np.pad(data,((1,1),(1,1),(0,0)),mode='edge')

for idx,rec in enumerate(records,start):
    row=rec['row'];rows.append(row)
    planes.extend(rec['fit'])
    tone,a,b,s,tile=crop(row)
    tones.extend(tone+bytes([rec['fit'][2]]))
    bins.extend(bytes(6))
    tiles.append((idx,a,b,s,0,tile))

# Preserve all existing UVs. Decompose free texels into disjoint runs,
# then preferentially fit each patch to the narrowest suitable free slot.
atlas=old.copy()
coverage=np.zeros((N,N),bool)
added=[]
for t in tiles:
    idx,a,b,s,c,tile=t
    if idx>=start:
        added.append(t)
        continue
    i,j,_,_=struct.unpack_from('<hhBB',bins,6*idx)
    x,y=i+a-1,j+b-1
    h,w=tile.shape[:2]
    assert not coverage[y:y+h,x:x+w].any()
    coverage[y:y+h,x:x+w]=True
free=[]
runs={}
edges=np.diff(np.pad((~coverage).astype('i1'),((0,0),(1,1))),axis=1)
for y,line in enumerate(edges):
    for x,r in zip(np.flatnonzero(line==1),np.flatnonzero(line==-1)):
        oldrun=runs.get((x,r))
        if oldrun and y==oldrun[1]+oldrun[3]:
            oldrun[3]+=1
        else:
            rect=[x,y,r-x,1]
            free.append(rect)
            runs[x,r]=rect

def put(t):
    idx,a,b,s,c,tile=t
    h,w=tile.shape[:2]
    best=min(((W-w,H-h,j) for j,(x,y,W,H) in enumerate(free) if W>=w and H>=h),default=None)
    if best is None:return False
    x,y,W,H=free.pop(best[2])
    if W>w:free.append([x+w,y,W-w,H])
    if H>h:free.append([x,y+h,w,H-h])
    assert not coverage[y:y+h,x:x+w].any()
    coverage[y:y+h,x:x+w]=True
    atlas[y:y+h,x:x+w]=tile
    struct.pack_into('<hhBB',bins,6*idx,x+1-a,y+1-b,s,c)
    return True

for t in sorted(added,key=lambda t:t[-1].shape[1],reverse=True):
    if t[-1].shape[1] <= 14 and put(t):continue
    idx=t[0]
    tone,a,b,s,tile=crop(rows[idx],True)
    assert put((idx,a,b,s,0,tile)), (idx,tile.shape)
print('Used pixels',int(coverage.sum()),'added roof sources',Counter(bins[start*6+4::6]),flush=True)
# Keep existing texels exactly, including their guard cells. Store losslessly
# to avoid a second lossy compression round on the original 7,883 records.
Image.fromarray(atlas).save(base/'roof-patches.webp',lossless=True,quality=62,method=3)
assert np.array_equal(np.asarray(Image.open(base/'roof-patches.webp')),atlas)
(base/'houses.json').write_text(json.dumps(rows,separators=(',',':')))
(base/'roof-patches.bin').write_bytes(bins)
(base/'roof-tones.bin').write_bytes(tones)
(base/'roof-planes.js').write_text(fits.replace(token,base64.b64encode(planes).decode()))
print('Total rows',len(rows),'new roof IDs',start,'through',len(rows)-1)
