"""Regenerate driveway evidence with Python 3, Pillow, NumPy and Node 24."""
from pathlib import Path
from subprocess import check_output
import json, math
import numpy as np
from PIL import Image,ImageDraw

def px(x,z):
    return (x+4825)/.75,(6075-z)/.75
def pxy(p):
    return [px(*pt) for pt in p]
def load_world():
    sources=json.loads(check_output(['node','drive-sources.mjs']))
    houses=json.loads(Path('dist/houses.json').read_text())
    land=json.loads(Path('dist/landscape.json').read_text())
    graph=json.loads(Path('dist/street_graph.json').read_text())
    keepout=Image.new('L',(14400,14400))
    pen=ImageDraw.Draw(keepout)
    for i,h in enumerate(houses):
        if i not in sources['removed']:
            pen.polygon([px(x/100,z/100) for x,z in zip(h[2::2],h[3::2])],fill=1)
    for tag,p in land['covers']:
        if tag in ('parking','park','pitch','track','cemetery','aerodrome','playground','retail','apron'):
            pen.polygon(pxy(p[0]),fill=1)
    for p in land['water']:
        pen.polygon(pxy(p[0]),fill=1)
    for e in graph['edges'].values():
        pen.line(pxy(e['xz']),fill=1,width=8 if e['class'] in ('local','secondary') else 4)
    for p in land['rail']:
        pen.line(pxy(p),fill=1,width=6)
    blocked=np.asarray(keepout)
    aerial=np.empty((14400,14400,3),np.uint8)
    tiles=set()
    for f in sources['fronts']:
        c,r=px(f['x'],f['z'])
        for i in range(max(0,int((c-95)//1200)),min(12,int((c+95)//1200)+1)):
            for j in range(max(0,int((r-95)//1200)),min(12,int((r+95)//1200)+1)):
                tiles.add(j*12+i)
    for k in sorted(tiles):
        i,j=(k%12)*1200,(k//12)*1200
        aerial[j:j+1200,i:i+1200]=np.asarray(Image.open(f'dist/air/{k}.webp'))[:,:,:3]
    return sources['fronts'],blocked,aerial

def hardscape(rgb):
    # Neutral light pixels, plus a lower weight for darker asphalt.
    # Tree shade and blue-black shadows are not positive evidence.
    R,G,B=rgb.astype('f').transpose(2,0,1)
    return np.clip((19-(2*G-R-B))/15,0,1)*np.clip((G-90)/66,0,1)*np.clip((B-95)/60,0,1)*np.clip((G+R+B-355)/135,.35,1)
def inspect(fronts,blocked,aerial):
    attached={}
    sides=[]
    suppress={}
    footways={}
    lawnwalk={}
    for f in fronts:
        L,D,x,z,nx,nz,w,align,tilt=[f[k] for k in 'L D x z nx nz w align tilt'.split()]
        id=f['id']
        extent=int(math.ceil((L/2+10)*2))
        u=np.arange(-extent,extent+1)*.5
        t=np.arange(max(w+.72,5.95),min(41,D+16),.5)
        if len(t)<10:continue
        col,row=px(x+nz*u+nx*t[:,None],z-nx*u+nz*t[:,None])
        col=col.astype(int).clip(0,14399)
        row=row.astype(int).clip(0,14399)
        rgb=aerial[row,col]
        pavement=hardscape(rgb)
        ob=blocked[row,col]
        wall=D+u*tilt/align
        near=t[:,None]<=wall-1.4
        clear=(1-ob)*near
        den=near.sum(axis=0).clip(1)
        support=(pavement*clear).sum(axis=0)/den
        # Require continuity in both the curb and façade halves.
        upper=near&(t[:,None]>(wall+t[0])*.5)
        lower=near&~upper
        sc=.54*support+.46*np.minimum((pavement*upper*(1-ob)).sum(0)/upper.sum(0).clip(1),(pavement*lower*(1-ob)).sum(0)/lower.sum(0).clip(1))
        # Narrow gaps can be expansion joints or a parked vehicle.
        sc=np.convolve(sc,[.2,.6,.2],'same')
        edge=np.diff(np.r_[False,sc>.41,False].astype(int))
        potential=[]
        # A thin front path may occupy just one ortho pixel. Look for a
        # stable bright crest between two darker lawns in the same yard.
        if not f['survey'] and L>=4.6 and D-t[0]>6.3:
            R,G,B=rgb.astype('f').transpose(2,0,1)
            green=2*G-R-B
            roi=(t[:,None]>t[0]+1.25)&(t[:,None]<wall-1.85)&(ob==0)
            light=((R+G+B)/3)
            A=np.roll(light,4,axis=1)
            C=np.roll(light,-4,axis=1)
            crest=(light>178)&(light>A+14)&(light>C+14)&(green<16)
            ratio=(crest*roi).sum(0)/roi.sum(0).clip(1)
            center=np.abs(u)<L*.5*align-1.55
            score=ratio*center*(roi.sum(0)>7)
            k=np.argmax(score)
            if score[k]>.59 and (support[k-4]+support[k+4])*.5<.35:
                footways[id]=(score[k],round((L*.5+u[k]/align)*10),11)
            # Mark only clear open turf between the curb and a currently
            # guessed entrance. Keep ambiguous shade, walks and driveways.
            seed=(id*16807+1123)%8191
            shift=[.31,.5,.5,.66,.5,.38,.69][seed%7] if L>=7.7 else .5
            q=(shift-.5)*L*align
            check=roi&(abs(u-q)<.87)
            if check.sum()>23 and ((green>=17)&(G>127)&(light<179))[check].mean()>.78 and crest[check].mean()<.08:
                lawnwalk[id]=round(shift*L*10)
        for a,b in zip(np.flatnonzero(edge>0),np.flatnonzero(edge<0)):
            if a<4 or b>len(u)-4:continue
            if 2<=b-a<=4 and abs((u[a]+u[b-1])/2)<L*.5*align:
                mid=(u[a]+u[b-1])/2
                at=L*.5+mid/align
                if f['survey'] or min(at,L-at)<1.56:continue
                if sc[a:b].mean()<.508 or support[a:b].mean()<.55:continue
                if sc[a-4:a].mean()>.34 or sc[b:b+4].mean()>.34:continue
                rank=sc[a:b].mean()-.21*abs(mid/L)
                if rank>footways.get(id,[0])[0]:
                    footways[id]=(rank,round(at*10),int(10+(b-a-2)*2))
                continue
            if b-a<4 or b-a>16:continue
            flank=max(sc[max(0,a-5):a].mean(),sc[b:b+5].mean())
            peak=sc[a:b].mean()
            if peak<.54 or peak-flank<.215:continue
            mid=(u[a]+u[b-1])/2
            # Distances along the building front are in wall coordinates.
            at=L*.5+mid/align
            offset=min(at,L-at)
            dist=D+mid*tilt/align
            width=(b-a)*.5+.18
            if dist-t[0]<4.35:continue
            sl=slice(a+1,b-1)
            depth=t<=dist-1.45
            unit=pavement[:,sl].mean(axis=1)
            if (unit[depth]>.47).mean()<.60 or (ob[depth,sl].mean(1)>.35).any():continue
            if (unit[depth][:5].mean()<.35 or unit[depth][-5:].mean()<.35):continue
            lum=int(np.median(rgb[depth,sl,1]))
            tone=int(np.clip(round((lum-135)/12),0,9))
            if offset>0:
                if f['survey'] or L<9.15 or offset>L*.39 or width<2.9 or peak<.635:continue
                door=min(5.4,width-.15)
                at=max(door/2+.46,min(L-door/2-.46,at))
                if abs(at-L/2-mid/align)>.85:continue
                if max(at,L-at)-door/2-.6<4.7:continue
                threshold=round(at*10)
                potential.append((peak,[threshold,round(door*10),tone,round(width*10)]))
            elif offset< -1.12 and offset> -7.85:
                # A strip beside a building must continue up to its front,
                # or farther along a side. Stop at the first obstacle.
                if -offset<width*.36 or peak<.555:continue
                stop=dist-1.25
                for j in np.flatnonzero(t>dist-1.5):
                    if ob[j,sl].any() or unit[j:j+5].mean()<.39:break
                    stop=t[j]
                if stop<dist-1.4:continue
                if width<2.4 and stop<dist+1.0:continue
                length=round(stop*10)
                score=peak+.02*min(7,stop-dist)-.005*abs(offset)
                sides.append((score,id,mid,length,round(max(2.45,min(width,6.5))*10),tone,x+nz*mid,z-nx*mid,nx,nz,w))
        if potential:
            attached[id]=max(potential)[1]
        elif not f['survey'] and f['area']>122 and L>13.7 and (id*16807+1123)%8191%5<3:
            # Only invalidate an inferred garage if the old apron crosses
            # clear exposed grass, not shadow, near the modeled garage.
            seed=(id*16807+1123)%8191
            width=5.08 if L>16 and seed%3 else 3.27
            shift=((width+1.05)-L)*.5*(1 if seed&1 else -1)
            cut=(abs(u-shift*align)<width*.37)&(den>=10)
            if cut.any() and sc[cut].mean()<.17:
                vals=rgb[:,cut].astype('f')
                lawn=(vals[:,:,1]>123)&((2*vals[:,:,1]-vals[:,:,0]-vals[:,:,2])>=17)
                if lawn[near[:,cut]].mean()>.57:suppress[id]=[0,0]
    selected={}
    used=[]
    for score,id,mid,length,width,tone,x,z,nx,nz,half in sorted(sides,reverse=True):
        if id in selected or id in attached:continue
        if any((x-u)**2+(z-v)**2<((width+w)/20+.65)**2 for u,v,w in used):continue
        selected[id]=[round(10*x+length*nx),round(10*z+length*nz),
                      round(10*(x+half*nx)),round(10*(z+half*nz)),width,tone]
        used.append((x,z,width))
    return attached,suppress,selected,{id:list(data[1:]) for id,data in footways.items()},{i:q for i,q in lawnwalk.items() if i not in footways and i not in attached}

if __name__=='__main__':
    fronts,blocked,aerial=load_world()
    attached,suppress,sides,feet,lawns=inspect(fronts,blocked,aerial)
    print('Eligible, attached, grass, side',len(fronts),len(attached),len(suppress),len(sides))
    print("Footway estimates",len(feet),"uninterrupted lawns",len(lawns))
    print('Street names with fits',len(set(f['name'] for f in fronts if f['id'] in attached or f['id'] in sides)))
    text='// Generated by build-driveways.py. Positions, lengths and widths are in decimetres.\n'
    for name,values in [('placements',attached|suppress),('strips',sides),('footways',feet),('openLawns',lawns)]:
        text+=f'export const {name}='+json.dumps(values,default=int,sort_keys=True,separators=(',',':'))+'\n'
    Path('dist/drive-fits.js').write_text(text)
