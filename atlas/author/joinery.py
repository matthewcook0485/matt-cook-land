"""Additive, measured exterior millwork for the Canton release.

Use a new staging directory. The shipped meshes are the editable source.
This design pass reads only curated project scenes and exterior ledgers.
"""
from collections import Counter, defaultdict
from math import hypot
from random import Random
from pathlib import Path
import argparse
import json
import sys

import bpy

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from streets import read, check_scene, new_scene
from streets_homes import wall, station, ACCENTS
from joinery_models import prototypes, BONE, SHADE, BRONZE
from joinery_scan import scan
from kit import Tiles, plant
from square import IRON, BRASS
from land import ground


def cluster_posts(face,lo,z,width,depth):
    # Merge the faces of the same tapered column along the porch slab.
    spans=[]
    for x,h,w,t,d,b in face["posts"]:
        if lo-.1<x<lo+width+.1 and abs(h-z)<.06 and depth-.488<d<depth+.025:
            spans.append((x,x+w,d,d+b))
    result=[]
    for a,b,c,d in sorted(spans):
        if result and result[-1][1]+.147>a:
            x,u,r,w=result.pop()
            a,b,c,d=min(x,a),max(u,b),min(r,c),max(w,d)
        result.append((a,b,c,d))
    return [((a+b)*.5,(c+d)*.5) for a,b,c,d in result if .079<b-a<.286]


def porch(f,face,rng,hero,counts):
    if not (face["covers"] and face["decks"] and face["posts"] and face["doors"]):
        return
    a,ceiling,w,_,offset,roof=min(face["covers"],key=lambda r:r[1])
    lo,z,width,_,_,depth=max(face["decks"],key=lambda r:r[1])
    if not 2.14<ceiling-z<2.52 or width<1.92:
        return
    doors=[x+win*.5 for x,_,win,*_ in face["doors"] if lo+.297<x+win*.5<lo+width-.297]
    posts=cluster_posts(face,lo,z,width,depth)
    if len(doors)!=1 or len(posts)<2:
        return
    u=doors[0]
    variant=0 if hero else rng.randrange(2)
    half=min(1.574,u-a,a+w-u)
    clear=all(x+win<u-half or x>u+half or y>=ceiling+1.04 or y+h<ceiling+.193
              for x,y,win,h,*_ in face["windows"])
    if (len(face["covers"])==1 and clear and half>1.18 and
            (hero or Random(int((z+u)*40139)).random()<.269)):
        station(f,"Pediment",u,ceiling,roof,counts,sx=half*1.95,sy=roof)

    for center,d in posts:
        if abs(center-u)>.644 and a+.073<center<a+w-.073 and d<roof-.052:
            station(f,"Pier "+str(variant),center,z,d,counts,sz=ceiling-z)
    # Rain bead and shadow reveal under each eave.
    f.b(a+w*.5,ceiling+.047,roof,w+.037,.087,.11,BONE)
    f.plate(a,a+w,ceiling+.097,ceiling+.126,roof+.043,SHADE)
    rail=0 if hero else rng.choice((0,0,1))
    for l,r in ((lo+.17,u-.771),(u+.771,lo+width-.17)):
        if r-l<.398:
            continue
        edge=min(z-ground(*f.p(x,0,depth)[:2]) for x in (l,r,(l+r)*.5))
        if edge>.29:
            ht=min(.814,edge-.165)
            n=max(1,round((r-l)/1.21))
            for j in range(n):
                station(f,"Underpin",l+(j+.5)*(r-l)/n,z-.134-ht,depth+.003,counts,
                        sx=(r-l)/n,sz=ht)
        if face["guarded"] or r-l<.739:
            continue
        n=max(1,round((r-l)/1.31))
        for j in range(n):
            station(f,"Rail "+str(rail),l+(j+.5)*(r-l)/n,z,depth-.14,counts,sx=(r-l)/n)
        newel=r if r<u else l
        if min(abs(newel-x) for x,_ in posts)>.19:
            paint=IRON if rail else BONE
            f.b(newel,z+.473,depth-.14,.112,.934,.117,paint)
            f.b(newel,z+.96,depth-.14,.171,.062,.169,BRONZE if rail else BONE)
    counts["porchCount"]+=1


def windows(f,face,rng,hero,style,main,domestic,inferred,counts):
    windows=face["windows"]
    attach=face["doors"]+windows
    balcony=True
    lamp=True
    for rect in windows:
        x,y,w,h,d,_=rect
        u=x+w*.5
        level=ground(*f.p(u,0,.217)[:2])
        if y<level+.34 or w>2.7 or d>.121:
            continue
        side=min(x,f.w-x-w)
        if side<.141:
            continue
        top=face["crest"]
        if top is None or y+h>top-.165:
            continue
        if not domestic:
            # Separate large band lights and high, slender clerestories.
            # Avoid the named facade, where hand-crafted trade art already lives.
            if not main and w<2.151 and y+h<top-.357:
                station(f,"Keystone" if h>1.36 else "Return",u,y,0,counts,sx=w,sz=h)
            continue
        if not main:
            if w<1.812:
                station(f,"Return",u,y,0,counts,sx=w,sz=h)
            continue
        clearance=min([side]+[abs(u-a-v*.5)-w*.5-v*.5 for a,b,v,t,*_ in attach
                               if abs(b-y)<1.064 and abs(a-x)>.05])
        shutters=any(abs(c-u)<w*.5+.459 for c in face["shutters"])
        if .738<w<1.971 and clearance>.394*w+.063 and not shutters:
            shade=style
        else:
            shade=0
        station(f,f"Reveal {shade}",u,y,0,counts,sx=min(w,2.512),sz=h)
        if (lamp and (hero or rng.random()<.208) and y-level<2.11 and w>.94 and h>1.082
                and .032<d<.089):
            # A shallow display applique with no modeled room behind it.
            off=0 if w<1.45 else w*.229 if w<2 else 0
            station(f,"Lamp",u+off,y+.057,d+.003,counts)
            lamp=False
        clear_y = all(a+w0<x-.154 or a>x+w+.154 or ceiling+1.115<y
                      for a,ceiling,w0,*_ in face["covers"])
        if (balcony and inferred and y-level>3.48 and clear_y and 1<w<1.98 and
                clearance>.493 and rng.random()<.235):
            station(f,"Juliet",u,y-.145,0,counts,sx=w+.46)
            balcony=False


def gables(b,r,counts):
    gables=[]
    p=b["p"]
    for k,face in r["walls"].items():
        if not face.get("gable"):continue
        l,u,v,z,y,d=face["gable"]
        if abs(u-(l+v)*.5)>.079 or (y-z)/(v-l)>.686:
            continue
        q=wall(p,int(k))
        # The original front gable may include a cross wing projecting 41 cm.
        # Set the barge clear of the rake without breaking its back connection.
        station(q,"Gable",u,z,d+.265,counts,sx=v-l,sz=y-z)
        if d<.035:
            gables.append((q,u,y))
    if (b["status"]!="inferred" or r["revised"] or len(p)!=4 or len(gables)!=2 or
            r["use"]=="shed" or b["id"]%7 not in (1,4)):
        return
    (a,u,h),(b,v,l)=gables
    if abs(l-h)>.025 or r["top"]>h+.15 or a.c*b.c+a.s*b.s>-.988:
        return
    # A masonry chimney at the measured ridge. The body starts a metre
    # below that line. Skip an existing stack, a cross gable or a roof dormer.
    x,y=a.p(u)[:2]
    s,t=b.p(v)[:2]
    if hypot(s-x,t-y)<7.1:
        return
    from kit import instance
    instance("Street Fireplace",x*.723+s*.277,y*.723+t*.277,h,1,1,1,a.angle)
    counts["Fireplace"]+=1


def rails(f,face,steps,counts):
    if len(face["doors"])!=1 or not face["decks"] or len(steps)<2:
        return
    lo,z,w,_,_,d=max(face["decks"],key=lambda r:r[1])
    start,_,width,*_=face["doors"][0]
    u=start+.5*width
    # Only use the snapshotted outer stair footprint. A step rail stays
    # within that existing collision polygon, with a clear 1.11 m entry gap.
    for p in steps:
        coords=[((x-f.origin[0])*f.c+(y-f.origin[1])*f.s,
                 (x-f.origin[0])*f.s-(y-f.origin[1])*f.c) for x,y in p]
        xs,ds=zip(*coords)
        if not 1.28<max(xs)-min(xs)<1.47 or abs(min(ds)-d)>.052 or max(ds)-d<.461:
            continue
        if abs((max(xs)+min(xs))*.5-u)>.119:continue
        end=max(ds)-.084
        grade=ground(*f.p(u,0,end)[:2])
        if z-grade<.313 or z-grade>.967:continue
        for s in (-1,1):
            x=u+s*.591
            for j in range(4):
                r=j/3
                depth=d+(end-d)*r
                high=z+.862-r*(z-grade)
                f.b(x,high-.523,depth,.043,1.072,.049,IRON)
            f.rod((x,z+.862,d),(x,grade+.862,end),.039,IRON,6)
            f.rod((x,z+.421,d),(x,grade+.421,end),.021,IRON,4)
            f.post(x,grade+.895,end,.052,.081,BRASS,6)
        counts["stepRails"]+=1
        break


def apply(records):
    from joinery_square import square,mercantile
    new_scene("Canton | cornices, window reveals and porch millwork")
    bpy.context.scene["recipe"]="atlas/author/joinery.py"
    ledger={b["id"]:b for b in read("buildings")}
    steps=defaultdict(list)
    s=read("stoops")
    for i,p in zip(s["outlines"],s["obstacles"]):steps[i].append(p)
    for rec in read("frontage-collision"):
        steps[rec["outline"]].append(rec["p"])
    counts=Counter()
    prototypes()
    t=Tiles("Verandas")
    registered=0
    for i,r in sorted(records.items()):
        b=ledger[i]
        rng=Random(3819+i*1531)
        style=rng.choice((0,0,1,1,2,3))
        if r["use"]=="lake":style=rng.choice((1,1,2,3))
        if i in (23,2869,3308):style=2
        # West Chestnut, from the canopy walk to the first broad verandas.
        hero=i in ACCENTS or i in (1541,4373,3544,3444,1618,1575,4950,4002,3787,6087)
        if i in (3444,1618,1575):style=1
        if i in (3544,4002):style=2
        start=sum(counts.values())
        if r["domestic"]:
            gables(b,r,counts)
        for k,face in r["walls"].items():
            f=wall(b["p"],int(k))
            main=int(k)==r["front"]
            if main and r["domestic"]:
                f.m=t.at(*f.origin)
                porch(f,face,rng,hero,counts)
                if hero or rng.random()<.426:
                    rails(f,face,steps[i],counts)
            windows(f,face,rng,hero,style,main,r["domestic"],b["status"]=="inferred",counts)
        if sum(counts.values())>start:
            registered+=1
    t.finish()
    square(counts)
    mercantile(ledger,read("trade"),counts)
    plant()
    return {"applications":dict(counts),"measured":len(records),"registeredParents":registered,
            "evidence":"Fictional exterior ornament","geometry":check_scene()}


def main():
    p=argparse.ArgumentParser()
    p.add_argument("--output",type=Path,required=True)
    out=p.parse_args(sys.argv[sys.argv.index("--")+1:]).output.resolve()
    out.mkdir(parents=True,exist_ok=True)
    if bpy.app.version!=(5,3,1) or bpy.context.preferences.filepaths.use_scripts_auto_execute:
        raise RuntimeError("Use Blender 5.3.1 with -Y")
    if (out/"joinery.blend").exists() or (out/"joinery.json").exists():
        raise FileExistsError("Use a new directory to preserve manual edits")
    report=apply(scan(read))
    print(report,flush=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/"joinery.blend"),compress=True)
    (out/"joinery.json").write_text(json.dumps(report,sort_keys=True,indent=2)+"\n")


if __name__=="__main__":
    main()
