"""Locate raised rooftop details from 2022 building cells and 2025 aerial photographs."""
from pathlib import Path
import json, subprocess, runpy, sys
import numpy as np
from scipy import ndimage as ndi
from PIL import Image
from functools import lru_cache
from math import atan2, cos, sin, pi

app=Path('dist')
sample=runpy.run_path('roof-rebuild/grid-fit.py')['samples']
@lru_cache(6)
def aerial(i):
    return np.asarray(Image.open(app/'air'/f'{i}.webp').convert('RGB'))

def color(x,z):
    u=np.floor((x+4825)/.75).astype(int);v=np.floor((6075-z)/.75).astype(int)
    k=u//1200+12*(v//1200);out=np.zeros((len(x),3))
    for i in np.unique(k):
        idx=k==i
        out[idx]=aerial(i)[v[idx]%1200,u[idx]%1200]
    return out

def interior(p,x,z):
    inside=np.zeros(x.shape,bool)
    d=np.full(x.shape,1e9)
    for (a,b),(c,e) in zip(p,np.roll(p,-1,axis=0)):
        dx,dz=c-a,e-b
        if dz:inside^=((b>z)!=(e>z))&(x<a+(z-b)*dx/dz)
        t=np.clip(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
        d=np.minimum(d,(x-a-t*dx)**2+(z-b-t*dz)**2)
    return np.where(inside,np.sqrt(d),-np.sqrt(d))

def match(p,center,axis,w,d):
    # The later photograph must show a compact change of tone or a distinct
    # cluster of high contrast at the same coordinates as the raised returns.
    x,z=center
    v,u=np.mgrid[-12:13,-12:13]
    X=(np.floor((x+4825)/.75)+u.ravel()+.5)*.75-4825
    Z=6075-(np.floor((6075-z)/.75)+v.ravel()+.5)*.75
    s,t=np.abs((np.stack([X,Z],axis=1)-center)@axis).T
    bounds=np.maximum(s-w/2,t-d/2)
    dist=interior(p,X,Z)
    fore=(bounds<.32)&(dist>.4);back=(bounds>1.5)&(bounds<3.5)&(dist>1.3)
    if fore.sum()<4 or back.sum()<14:return
    rgb=color(X,Z)
    r,g,b=rgb.T
    if ((g>r+6)&(g>b+5)&fore).sum()>fore.sum()*.18:return
    lum=rgb@np.array([.24,.64,.12])
    level=np.median(lum[back])
    noise=np.median(abs(lum[back]-level))
    cut=max(21,2.2*noise)
    diff=abs(lum[fore]-level)
    contrast=np.quantile(diff,.78)
    if contrast<cut or (diff>cut*.8).sum()<3:return
    if np.median(lum[fore])<36 or level<40:return
    return round(float(contrast)),round(float(noise)),round(float(np.quantile(lum[fore],.8)))

def parapet(p,pts,y,dist):
    # Compare the edge of a deck against its own inset on successive runs.
    # Keep runs only where the later photo also has a sustained edge.
    out=[]
    for edge,(a,b) in enumerate(zip(p,np.roll(p,-1,axis=0))):
        length=np.linalg.norm(b-a)
        if length<10:continue
        direction=(b-a)/length
        inward=np.array([-direction[1],direction[0]])
        s=(pts-a)@direction
        depth=(pts-a)@inward
        rim=(depth>0)&(depth<=2.54)
        deck=(depth>=3.8)&(depth<7.75)&(dist>2.6)
        sections=max(1,int(length/7))
        runs=[]
        for k in range(sections):
            l=.58+(length-1.16)*k/sections
            h=.58+(length-1.16)*(k+1)/sections
            seg=(s>l)&(s<h)
            samples=y[seg&rim]
            base=y[seg&deck]
            if len(samples)<3 or len(base)<5:continue
            level=np.median(base)
            if np.median(abs(base-level))>.24:continue
            high=samples-level
            supported=high[(high>.26)&(high<1.62)]
            if len(supported)<3 or len(supported)<.48*len(high):continue
            rise=np.median(supported)
            if rise<.35 or np.median(abs(supported-rise))>.25:continue
            # Evidence on both sides of the likely roof silhouette.
            stripe=a+np.linspace(l,h,10)[:,None]*direction
            offsets=np.array([-1.2,-.4,.4,1.2,2,3.8,5.4])[:,None,None]
            uv=(stripe+offsets*inward).reshape(-1,2)
            luma=(color(*uv.T)@np.array([.24,.64,.12])).reshape(-1,10)
            contrast=np.median(abs(luma[:5]-luma[5:].mean(0)),axis=1).max()
            if contrast<20:continue
            # Trim the ends of a raised edge to the supported span.
            positions=s[seg&rim][(high>.26)&(high<1.62)]
            left=max(l,positions.min()-.82);right=min(h,positions.max()+.82)
            if right-left<3.75:continue
            if runs and left-runs[-1][1]<1.15 and abs(runs[-1][2]-rise)<.24:
                runs[-1][1]=right
                runs[-1][2]=(runs[-1][2]+rise)*.5
                runs[-1][3]+=len(supported)
                runs[-1][4]=min(runs[-1][4],contrast)
            else:runs.append([left,right,rise,len(supported),contrast])
        for l,h,rise,n,contrast in runs:
            if h-l<5.5 or n<4:continue
            q=a+np.linspace(l,h,10)[:,None]*direction+.34*inward
            if interior(p,*q.T).min()<.2:continue
            out.append([edge,round(float(l),1),round(float(h),1),round(float(rise),2),n,round(float(contrast))])
    return out

# Repeated features visible on two pale roofs. The less saturated 2025
# image lobes are calibrated separately to each deck. Omit merged shadows
# and the outer margin. The laser supports a roof here, not a unit height.
def photo_curb(id,p,pts,y,axis):
    if id==2307: # tile 29, North Main
        tile,cut,boxes=29,237,[
            [616,621,331,336],[594,597,332,336],[593,597,346,352],
            [629,633,346,352],[642,645,346,351],[617,622,362,367],
            [594,598,363,367],[630,633,364,367],[629,633,377,382],
            [595,598,378,380],[617,623,392,397],[578,582,398,402],
            [643,646,408,414],[595,598,409,414],[630,633,409,413],
            [584,586,424,426],[643,646,439,444],[594,598,440,444],
            [618,621,440,444]]
    elif id==5670: # tile 65, west deck of Hy-Vee
        tile,cut,boxes=65,224,[[441,443,461,463],[453,458,462,465],[453,457,487,491]]
    else:return []
    out=[]
    for a,b,c,e in boxes:
        v,u=np.mgrid[c:e+1,a:b+1]
        vals=aerial(tile)[v,u].mean(2)
        mask=vals<cut
        if mask.sum()<7:continue
        col,row=np.mean(u[mask]),np.mean(v[mask])
        x=round(float((tile%12)*900-4825+(col+.5)*.75),1)
        z=round(float(6075-(tile//12)*900-(row+.5)*.75),1)
        w=round((b-a+1)*.54,1);d=round((e-c+1)*.54,1)
        corners=np.array([x,z])+np.array([[-w,-d],[w,-d],[w,d],[-w,d]])@axis.T*.5
        if interior(p,*corners.T).min()<.58:continue
        deck=y[np.linalg.norm(pts-[x,z],axis=1)<3.8]
        if len(deck)<7 or np.median(abs(deck-np.median(deck)))>.34:continue
        out.append([x,z,w,d,.18,round(float(vals[mask].mean())),0,int(mask.sum()),tile])
    return out

def inspect(r):
    p=np.array(r['p'])
    pts,y,_=sample(p)
    if len(y)<50:return []
    lines=np.roll(p,-1,axis=0)-p
    a,b=lines[np.argmax(np.linalg.norm(lines,axis=1))]
    theta=(atan2(b,a)+pi/4)%(pi/2)-pi/4
    theta=round(theta*1000)/1000
    axis=np.array([[cos(theta),-sin(theta)],[sin(theta),cos(theta)]])
    dist=interior(p,*pts.T)
    K=np.rint((pts-pts.min(0))/1.5).astype(int)
    g=np.full(K.max(0)+1,np.nan)
    g[tuple(K.T)]=y
    ok=np.isfinite(g)
    filled=g[tuple(ndi.distance_transform_edt(~ok,return_indices=True,return_distances=False))]
    local=ndi.median_filter(filled,size=9,mode='nearest')
    seed=(g-local>.42)&ok
    groups,n=ndi.label(seed,structure=np.ones((3,3)))
    labels=groups[tuple(K.T)]
    out=[]
    for i in range(n):
        here=labels==i+1
        count=int(here.sum())
        if count<1 or count>23 or dist[here].min()<3.0:continue
        uv=pts[here]@axis
        ctr=(uv.min(0)+uv.max(0))/2
        W,D=ext=np.ptp(uv,axis=0)+1.35
        if max(ext)>8.4 or count*2.25/(W*D)<.45 or max(ext)>4.4*min(ext):continue
        near=np.abs(pts@axis-ctr)
        sep=np.max(near-ext/2,axis=1)
        neighbors=(sep>.5)&(sep<4.7)&(dist>1.1)
        if neighbors.sum()<13:continue
        heights=y[neighbors]
        level=np.median(heights)
        if np.quantile(abs(heights-level),.72)>.48:continue
        height=np.median(y[here])-level
        if not .5<=height<=3.55 or np.ptp(y[here])>1.78:continue
        if (y[here]>level+.45).mean()<.89:continue
        C=np.round((ctr@axis.T)*10)/10
        w=round((W-.12)*10)/10;d=round((D-.12)*10)/10
        corners=C+np.array([[-w,-d],[w,-d],[w,d],[-w,d]])@axis.T*.5
        if interior(p,*corners.T).min()<.45:continue
        readings=match(p,C,axis,w,d)
        if not readings:continue
        contrast,noise,light=readings
        out.append([*map(float,C),w,d,round(float(height),1),int(light),count,contrast,noise])
    out.extend(photo_curb(r["id"],p,pts,y,axis))
    return [int(round(theta*1000)),out,parapet(p,pts,y,dist)]

def build(rows):
    records={}
    for r in sorted(rows,key=lambda r:tuple(np.rint(np.mean(r["p"],axis=0)/500))):
        result=inspect(r)
        if result and (result[1] or result[2]):
            records[r['id']]=result
    return dict(sorted(records.items()))
if __name__=='__main__':
    rows=json.loads(subprocess.check_output(['node','roof-rebuild/equipment-roofs.mjs']))
    records=build(rows)
    units=[q for r in records.values() for q in r[1]]
    rims=[q for r in records.values() for q in r[2]]
    print('Roof shells examined',len(rows),'with features',len(records))
    print('Lidar and aerial features',sum(q[6]>0 for q in units),'photo-only curb estimates',sum(q[6]==0 for q in units))
    print('Raised edge runs',len(rims),'length',round(sum(q[2]-q[1] for q in rims),1))
    text='// Local grid, metres. Per-outline direction in milliradians, raised projections, edge runs. See reference/roof-equipment.md.\n'
    text+='export const deckFeatures='+json.dumps(records,separators=(',',':'))+'\n'
    dest=app/'roof-units.js'
    if '--check' in sys.argv:assert dest.read_text()==text
    else:dest.write_text(text)
