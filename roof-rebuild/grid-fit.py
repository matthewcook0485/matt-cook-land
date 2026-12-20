"""Refine ordinary roofs using only the public 3DEP grids in this repository.

Run in the repository root. The held-out cells are for evaluating interpolation
only. They are never used to fit, choose or discard a roof shape.
"""
import argparse, base64, collections, gzip, json, re, subprocess
from pathlib import Path
import numpy as np

app=Path('dist')
source=app/'roof-planes.js'
data=source.read_text()
published=np.frombuffer(base64.b64decode(re.search("planes=atob\\('([^']+)'",data)[1]),'u1').reshape((-1,5))
planes=published.copy()
original=Path('roof-rebuild/original-fits.json')
if original.exists():
    for k,b in json.loads(original.read_text()).items(): planes[int(k)]=b
ground=np.fromfile(app/'relief.bin','<i2').reshape(1153,1153)*.01
pages={}
def dem(x,z):
    u=np.clip(512+x*.1,0,1151.99999);v=np.clip(640-z*.1,0,1151.99999)
    i,j=u.astype(int),v.astype(int);a=u-i;b=v-j
    return np.where(a+b<=1,ground[j,i]*(1-a-b)+ground[j,i+1]*a+ground[j+1,i]*b,
        ground[j+1,i+1]*(a+b-1)+ground[j+1,i]*(1-a)+ground[j,i+1]*(1-b))

def samples(p):
    # One 20 cm vertical sample per 1.5 m cell, restricted to building returns.
    a,b=np.ceil((p.min(0)+[4825,-6075])/1.5).astype(int)
    c,d=np.floor((p.max(0)+[4825,-6075])/1.5).astype(int)
    j,i=np.mgrid[-d:1-b,a:1+c]
    i=i.ravel();j=j.ravel();x=i*1.5-4825;z=6075-j*1.5
    inside=np.zeros(len(i),bool)
    for (u,v),(w,h) in zip(p,np.roll(p,-1,axis=0)):
        if h!=v:inside^=((v>z)!=(h>z))&(x<u+(z-v)*(w-u)/(h-v))
    iy=(j//600)*12+i//600
    y=np.zeros(len(x))
    for k in np.unique(iy[inside]):
        if k not in pages:
            path=app/'elevation'/f'{k}.dat'
            if not path.exists():continue
            raw=np.frombuffer(gzip.decompress(path.read_bytes()),'u1')
            n=601*601
            pages[k]=(raw[:n]*np.unpackbits(raw[n:])[:n]).reshape(601,601)
        m=inside&(iy==k)
        y[m]=pages[k][j[m]%600,i[m]%600]
    ok=y>=9
    # Fixed lattice independent of elevation. All usable cells, including
    # held-out cells, share the same ground terrain and original flight.
    hold=(i[ok]+2*j[ok])%4==0
    return np.stack([x[ok],z[ok]],axis=1),y[ok]*.2+dem(x[ok],z[ok]),hold

def raster(tri,points):
    out=np.full(len(points),np.nan)
    for a,b,c in np.array(tri):
        ax,ay,az=b-a;bx,by,bz=c-a
        den=ax*bz-bx*az
        if abs(den)<1e-9:continue
        x,z=points.T-a[[0,2],None]
        u=(x*bz-z*bx)/den;v=(z*ax-x*az)/den
        mask=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1.000001)
        out[mask]=a[1]+ay*u[mask]+by*v[mask]
    assert np.isfinite(out).all()
    return out

def models(p,x):
    # Y varies across the candidate ridge. In the plane parallel to it, a
    # hipped end slides the peak back. A cross gable rises from one eave and
    # terminates where its two valleys meet the host slope.
    lines=np.roll(p,-1,axis=0)-p
    lengths=np.linalg.norm(lines,axis=1)
    k=lengths.argmax()
    other=np.flatnonzero(np.abs(lines@(lines[k]/lengths[k]))<.13*lengths)
    directions=[k]
    if len(other):directions.append(other[lengths[other].argmax()])
    shapes=[];tags=[]
    for idx in directions:
        a,b=lines[idx]/lengths[idx];rot=np.array([[a,-b],[b,a]])
        bounds=p@rot
        w,d=span=np.ptp(bounds,axis=0)
        if min(span)<3.5 or d>w*2.15:continue
        s,t=((x@rot-bounds.min(0))/span).T
        if min(np.ptp(s),np.ptp(t))<.55:continue
        # Only regular quads are eligible for rectangular extensions.
        regular=False
        if len(p)==4:
            ideal=np.array([[0,0],[1,0],[1,1],[0,1]])
            regular=np.abs((np.roll(bounds,-idx,axis=0)-bounds.min(0))/span-ideal).max()<.04
            if not regular:continue
        for peak in [.5,.45,.55,.4,.6,.35,.65,.3,.7]:
            if min((t<peak-.06).sum(),(t>peak+.06).sum())<3:continue
            f=np.minimum(t/peak,(1-t)/(1-peak))
            if np.ptp(f)<.53:continue
            penalty=abs(peak-.5)*.125
            def add(y,style,extra,cost,edge=idx,fraction=peak):
                shapes.append(y)
                tags.append((edge,style,fraction,extra,cost+penalty,d))
            add(f,3,[],0)
            if regular and len(x)>=22 and w>=.82*d and abs(peak-.5)<.11:
                for cap in sorted(set([min(.41,.45*d/w),.2,.38])):
                    for left,right in [(cap,cap),(cap,0),(0,cap)]:
                        v=f.copy()
                        if left:
                            if (s/left<f-.09).sum()<3: continue
                            v=np.minimum(v,s/left)
                        if right:
                            if ((1-s)/right<f-.09).sum()<3:continue
                            v=np.minimum(v,(1-s)/right)
                        add(v,4,[round(100*left),round(100*right)],.026 if left and right else .035)
            if not regular or len(x)<30 or w<8.5 or abs(peak-.5)>.101:continue
            for flip in [False,True]:
                side=1-t if flip else t
                along=1-s if flip else s
                location=1-peak if flip else peak
                edge=(idx+2)%4 if flip else idx
                for half in [.2,.3,.4]:
                    if half*w<2.2 or half*w>9:continue
                    for u in sorted(set([.5,half+.02,.98-half])):
                        for height in [.65,.9]:
                            if not .38<height*d/(2*half*w)<2:continue
                            v=np.where(side<location,height*(1-abs(along-u)/half),0)
                            if (v>f+.12).sum()<5:continue
                            add(np.maximum(v,f),3,[round(100*u),round(100*half),round(100*height)],.045,edge,location)
    return np.array(shapes),tags

def estimate(record,p,x,z,baseline):
    if len(z)<11:return
    if len(z)<record['area']*.14:return
    if np.ptp(z)>10 or not 2.1<np.median(z)<13:return
    lo,hi=(3.5,12.5) if record['larger'] else (2.45,4.6) if record['garage'] else (3.18,8.55)
    base_error=np.minimum(abs(z-baseline),2).mean()
    if base_error<.185:return
    # Require adequate two-axis coverage even for a flat fit on a small
    # outline. Very large buildings may support a flat fit alone.
    if not record['larger']:
        y,tags=models(p,x)
        if not tags:return
    level=np.median(z)
    spread=np.quantile(z,.90)-np.quantile(z,.10)
    if spread<(.78 if record["larger"] else .52) and lo-.15<=level<=hi+.15:
        yvalue=np.clip(round(20*level)/20,lo,hi)
        if np.abs(z-yvalue).mean()+.15<base_error:
            return [int(round(20*yvalue)),0,0,2,100],[],abs(z-yvalue).mean(),base_error
        return
    if spread<.45:return
    if record['larger'] and (np.ptp(z)>8 or len(p)>8 or len(z)>1250):return
    if record['larger']:
        y,tags=models(p,x)
        if not tags:return
    # Robust line regression estimates each eave and rise. Downweight
    # outliers from e.g. towers, neighboring roofs, masts or a misfit wing.
    weight=np.ones_like(y)
    for _ in range(3):
        weight/=weight.sum(1)[:,None]
        my=(weight*y).sum(1);mz=(weight*z).sum(1);diff=y-my[:,None]
        t=(weight*diff*z).sum(1)/np.maximum(.0001,(weight*diff*diff).sum(1))
        h=mz-t*my
        residual=abs(z-h[:,None]-t[:,None]*y)
        weight=1/np.maximum(1,(residual/.48)**2)
    # The grid stores high returns. Pull the intercept down modestly on a
    # slope before applying the exact wall height limits used by the game.
    depth=np.array([tag[-1] for tag in tags])
    eave=np.clip(np.rint((h-np.minimum(.16,t*.44/depth))*20)/20,lo,hi)
    rise=np.clip(np.round(t*40)/40,.5,5.65)
    err=abs(z-eave[:,None]-rise[:,None]*y)
    ok=(h>=lo-.98)&(h<hi+.35)&(t>.58)&(t<=5.85)&(t<depth*.51)&(t>depth*(.033 if record['larger'] else .057))
    ok&=((err<.58).mean(1)>.61)
    scores=np.minimum(err,1.65).mean(1)
    penalty=np.array([tag[4] for tag in tags])
    scores[~ok]=np.inf
    j=(scores+penalty).argmin()
    gain=base_error-scores[j]-penalty[j]
    if gain<max(.093,base_error*.16) or scores[j]>.54:return
    if record['fit']>=2 and gain<max(.18,base_error*.3):return
    if np.median(err[j])>.425:return
    if record['larger'] and (gain<.23 or scores[j]>.47):return
    edge,style,fraction,extra,_,d=tags[j]
    # Keep a 5 cm representation of the 3.18 floor so runtime clipping
    # and the tested wall height agree.
    enc=int(round(eave[j]*20)) if eave[j]!=3.18 else 63
    return [enc,int(round(rise[j]*40)),int(edge+1),style,int(round(fraction*200))],extra,scores[j],base_error

def render(*args):
    raw=subprocess.check_output(['node','roof-rebuild/render.mjs',*args])
    return {r['id']:r for r in json.loads(raw)}

def build(stock,write):
    out=planes.copy();extra={};base={};wide=[]
    for i,r in stock.items():
        p=np.array(r['p'])
        x,y,hold=samples(p)
        if len(y)<13 or hold.sum()<3:continue
        z=y-r['base']
        actual=raster(r['tri'],x)-r['base']
        v=estimate(r,p,x[~hold],z[~hold],actual[~hold])
        if v is None:continue
        row,ext,_,_=v
        if row==list(planes[i]):continue
        out[i]=row
        if ext:extra[i]=ext
        if r['larger']:wide.append(i)
        base[i]=planes[i].tolist()
    def dump(obj):
        return json.dumps(obj,separators=(',',':'))
    profiles=Path('dist/roof-profiles.js')
    # A subsequent dedicated exterior or removal takes precedence in game.
    # Retain the inactive raw study record for future survey comparisons.
    current=profiles.read_text()
    profiles_old=json.loads(re.search('roofProfiles=(.*)',current)[1])
    wide_old=json.loads(re.search(r'wideFits=new Set\((.*)\)',current)[1])
    for key,row in json.loads(original.read_text()).items():
        i=int(key)
        if i in stock:continue
        out[i]=published[i];base[i]=row
        if key in profiles_old:extra[i]=profiles_old[key]
        if i in wide_old:wide.append(i)
    extra=dict(sorted(extra.items()));base=dict(sorted(base.items()));wide.sort()
    text='// Supplementary roof profiles from local class 6 3DEP cells. See reference/roof-fit.md.\n'
    text+='export const roofProfiles='+dump(extra)+'\nexport const wideFits=new Set('+dump(wide)+')\n'
    result=re.sub("planes=atob\\('[^']+'","planes=atob('"+base64.b64encode(out).decode()+"'",data)
    if not write and source.read_text()!=result:
        print('Different IDs',np.flatnonzero((published!=out).any(1))[:50],flush=True)
    assert source.read_text()==data,'Concurrent modification of the plane table'
    for path,content in [(source,result),(original,dump(base)+'\n'),(profiles,text)]:
        if write:path.write_text(content)
        else:
            assert path.read_text()==content, f'{path} is out of date'
    print('Rebuilt' if write else 'Reproduced',len(base),'records, including',len(wide),'large outlines',flush=True)

def check(stock):
    current=render()
    cells=[];errors=[];styles=collections.Counter();outside=0;large=0;samples_outside=0
    patch=(app/'roof-patches.bin').read_bytes()
    conflicts=[];aligned=0;excluded=[]
    for idstr in json.loads(original.read_text()):
        i=int(idstr)
        if i not in stock or i not in current:
            excluded.append(i);continue
        r=stock[i];s=current[i];p=np.array(r['p'])
        assert r['p']==s['p'] and r['base']==s['base'] and s['fit']>=2, i
        x,y,hold=samples(p)
        assert hold.sum()>=3, i
        row=np.array([abs(raster(q['tri'],x[hold])-y[hold]) for q in [r,s]]).T
        cells.extend(row);errors.append(row.mean(0))
        others=np.linalg.norm((p.max(0)+p.min(0))/2)>1609.344
        outside+=int(others);samples_outside+=int(others)*len(row)
        large+=int(r['larger'])
        styles[s['fit']]+=1
        # The earlier atlas build conservatively classified the ridge from
        # 2025 brightness. Opposite edges imply the same ridge orientation.
        cue=patch[6*i+5]
        if len(p)==4 and s['fit']>=3 and cue:
            if s['axis']%2==cue%2:aligned+=1
            else:conflicts.append(i)
    profiles=json.loads(re.search('roofProfiles=(.*)',Path('dist/roof-profiles.js').read_text())[1])
    hip=[x for i,x in profiles.items() if len(x)==2 and int(i) in current]
    cross=sum(1 for i,x in profiles.items() if len(x)==3 and int(i) in current)
    print('Reviewed',len(errors),'roofs, including',large,'large outlines and',outside,'beyond the central mile')
    if excluded:print('Replaced or inactive since this study',excluded)
    print('Shapes',dict(styles),'hips',len(hip),'one-sided',sum(0 in x for x in hip),'cross gables',cross)
    print('Held out',len(cells),'building cells, including',samples_outside,'beyond the central mile')
    print('Aerial axis agreements',aligned,'conflicting IDs',conflicts)
    print('Before and after in metres')
    for name,f in [('Mean',np.mean),('Median',np.median),('P90',lambda a,axis:np.quantile(a,.9,axis=axis))]:
        print(name,f(cells,axis=0))
    print('Equal weight per roof',np.mean(errors,axis=0))
    print('Individually improved',sum(a>b for a,b in errors))
    assert np.isfinite(cells).all() and np.mean(cells,axis=0)[1]<np.mean(cells,axis=0)[0]
    assert len(hip)==styles[4]

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--rebuild',action='store_true',help='Refit and update the game assets')
    mode.add_argument('--verify-build',action='store_true',help='Refit and compare regenerated bytes without modifying assets')
    args=parser.parse_args()
    stock=render('--baseline')
    if args.rebuild or args.verify_build:build(stock,args.rebuild)
    check(stock)
