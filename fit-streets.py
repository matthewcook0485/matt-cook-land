"""Estimate independent widths, lateral sidewalk offsets and paving tone
for the street renderer. Uses RGB measurements only. No new road names,
driving privileges or routing connections are inferred from imagery."""
from pathlib import Path
import json,math
import numpy as np
from PIL import Image
from scipy import ndimage as nd
G=json.loads(Path('dist/street_graph.json').read_text())
edges=[e for e in G['edges'].values() if e['class'] in ['local','secondary'] and e['length_m']>=32 and e['playable'] and e['name']]
offs=np.arange(-14,14.1,.5)
def sample():
    rows=[]
    for j,e in enumerate(edges):
        x,z=np.array(e['xz']).T
        d=np.r_[0,np.hypot(np.diff(x),np.diff(z)).cumsum()]
        a=np.linspace(11,d[-1]-11,max(9,int((d[-1]-22)/1.8)))
        dx,dz=[np.interp(a+4,d,p)-np.interp(a-4,d,p) for p in (x,z)]
        n=np.maximum(.1,np.hypot(dx,dz))
        X=np.interp(a,d,x)[:,None]-np.outer(dz/n,offs)
        Z=np.interp(a,d,z)[:,None]+np.outer(dx/n,offs)
        rows.append((j,X,Z))
    X=np.concatenate([p for j,p,q in rows])
    Z=np.concatenate([q for j,p,q in rows])
    idx=np.concatenate([np.full(len(p),j) for j,p,q in rows])
    i=np.clip(((X+4825)/.75).astype(np.int32),0,14399)
    k=np.clip(((6075-Z)/.75).astype(np.int32),0,14399)
    tile=(i//1200+12*(k//1200)).ravel()
    out=np.zeros((*X.shape,3),np.uint8)
    s=np.argsort(tile,kind='stable')
    starts=np.r_[0,np.bincount(tile,minlength=144).cumsum()]
    for t in range(144):
        ix=s[starts[t]:starts[t+1]]
        if not len(ix):continue
        img=np.array(Image.open('dist/air/%s.webp'%t).convert('RGB'))
        out.reshape(-1,3)[ix]=img[k.ravel()[ix]%1200,i.ravel()[ix]%1200]
    return idx,out
def get():
    idx,out=sample()
    return np.split(out,np.cumsum(np.bincount(idx))[:-1])
def classify(rgb):
    r,g,b=rgb.astype(float).transpose(2,0,1)
    # Local colors of the Illinois NAIP mosaic. Retain some probability
    # for darker asphalt. Reject green and brown verges, and deep shade.
    y=(r+2*g+b)/4
    ng=2*g-r-b
    clip=lambda x:np.clip(x,0,1)
    road=clip((15-ng)/12)*clip((y-92)/57)*clip((38-np.abs(r-b))/15)
    return road,y

def fit(p,maj,city):
    # Inner plateau and two independent dropoffs. A 0.5 m search interval
    # interpolates across noisy boundaries. Fitted width is only an estimate.
    p=nd.gaussian_filter1d(p,.91)
    mid=28
    low,high=((3.95,8.95) if maj else (2.65,6.25))
    ref=(6 if city else 4.4) if maj else (4.57 if city else 3.55)
    a,b=np.mgrid[6:28,29:51]
    a,b=a.ravel(),b.ravel()
    w=(b-a)*.25
    center=(b+a-56)*.25
    ok=(w>=low)&(w<=high)&(abs(center)<=3.0)
    w,center,a,b=[v[ok] for v in (w,center,a,b)]
    cs=np.r_[0,np.cumsum(p)]
    inner=(cs[b]-cs[a+1])/(b-a-1)
    left=(cs[a]-cs[a-4])/4
    right=(cs[b+5]-cs[b+1])/4
    l=(cs[a+5]-cs[a+1])/4-left
    r=(cs[b]-cs[b-4])/4-right
    score=.8*(l+r)+.5*np.minimum(l,r)+.5*inner-.043*(w-ref)**2-.042*center**2
    k=np.argmax(score)
    if min(l[k],r[k])<.145 or inner[k]<.465 or l[k]+r[k]<.5:return
    return w[k],center[k],min(l[k],r[k])

def verge(p,y,w,shift,side):
    # Look for a narrow band of pale concrete separated from the curb
    # by a strip of lower intensity and/or vegetation on this side only.
    dist=(offs-shift)*side-w
    ok=np.where((dist>1.75)&(dist<6.0)&(abs(offs)<12))[0]
    if not len(ok):return 0
    line=nd.gaussian_filter1d(.42*p+.58*np.clip((y-133)/65,0,1),.9)
    bump=line[ok]-.5*(line[ok-4]+line[ok+4])
    j=np.argmax(bump); k=ok[j]
    if bump[j]>.126 and line[k]>.34 and line[k]-line[k-4*side]>.103:
        return int(round(dist[k]*10))
    # A continuous green margin is evidence against a flush sidewalk.
    margin=(dist>=.95)&(dist<5.5)
    if p[margin].mean()<.24 and y[margin].max()<159:return -1
    return 0

def solve():
    result={}; checks=[]; fitKm=0
    for e,s in zip(edges,get()):
        if any(abs(x)<182 and -185<z<295 for x,z in e['xz']):continue
        major=e['class']=='secondary';city=e['city_m']>0
        road,y=classify(s)
        # Fit two interleaved sets of stations. Split agreement is an
        # acceptance gate, not independent accuracy validation.
        train=(np.arange(len(s))//3)%2==0
        p=np.mean(road[train],axis=0)
        v=fit(p,major,city)
        if not v:continue
        w,shift,conf=v
        test=fit(np.mean(road[~train],axis=0),major,city)
        if test and (abs(w-test[0])>1.25 or abs(shift-test[1])>1.5):continue
        if not test and conf<.26:continue
        if e['name']=='N Main St' and 700<np.mean(np.array(e['xz'])[:,1])<4070 and w<5.15:continue
        w=max(3.15,w)
        shift=np.clip(shift,-1.75,1.75) if abs(shift)>.42 and test and .65>abs(shift-test[1]) and not major else 0
        if test:
            t,c,_=test
            base=6.3 if major else 5.2
            checks.append([max(abs(t-base),abs(c)),max(abs(t-w),abs(c-shift)),abs(t-base),abs(t-w)])
        walks=[verge(p,np.median(y[train],axis=0),w,shift,j) if city else -1 for j in [-1,1]]
        tone=np.median(y[train,:][:,abs(offs-shift)<w*.65])
        fitKm+=e['length_m']/1000
        result[e['id']]=[int(round(w*100)),int(round(shift*100)),*walks,int(np.clip(round((tone-188)/4),-8,6))]
    print(len(result),'edges',round(fitKm,2),'km',len(checks),'comparable blocks, error in m [edges old,new,half-width old,new]',np.mean(checks,axis=0))
    a=np.array(list(result.values()))
    print('widths',np.unique(a[:,0],return_counts=True),'shifts',np.unique(a[:,1],return_counts=True),'detached',np.sum(a[:,2:4]>0),'no sidewalk',np.sum(a[:,2:4]<0))
    Path('dist/street-sections.js').write_text('// NAIP fit by Census edge. Half width and interior shift in cm, right and left walk offsets in dm, tone. See reference/street-sections.md.\nexport const sections='+json.dumps(result,separators=(',',':'))+'\n')
if __name__=='__main__':solve()
