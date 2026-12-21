"""Canton dooryards. Rebuild to a separate staging directory with Blender 5.3.1."""
from collections import Counter
from math import ceil,cos,dist,floor,hypot,sin,tau
from pathlib import Path
from random import Random
import argparse
import json
import sys
import bpy

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from streets import read, check_scene, new_scene
from streets_homes import wall,station
from joinery_scan import scan
from kit import Tiles, plant
from architecture import garage, openings
from land import data,ground,drape,ROOT,ALLEY,_shift
from access import segments
from verges import Mask
from dooryard_art import models,FAMILIES,CREAM,OAK,TAN,UMBER
from square import IRON,BRASS

PACK=HERE.parent/'packs/canton'
# Conservative reservations around the hand-painted approach strips along
# Chestnut. These are larger than the fitted paving, never property limits.
DRIVES=[(-506,82,104),(-486.8,82,104),(-455.3,82,104),
        (-499.9,54,76),(-465.1,54,76),(-447.5,54,76)]
WINDOW_STUDY={2315:0,3787:1,4002:0,6087:2,5883:3,3444:2,1618:0,1541:2}
PLANT_STUDY={2315:(1,2,0,3),3787:(0,3,2,0),4002:(1,0,1,4),6087:(2,3,1,2),
             5883:(2,2,0,1),1618:(0,4,1,3),3444:(0,1,3,2),7884:(4,3)}


class Soil(Mask):
    def clear(self,x,y,rx,ry):
        a,b,c,d=x-rx,y-ry,x+rx,y+ry
        for i in range(floor(a/8),floor(c/8)+1):
            for j in range(floor(b/8),floor(d/8)+1):
                for l,u,r,v in self.cells.get((i,j),()):
                    if l<c and r>a and u<d and v>b:
                        return False
        return True


def strip(points,axis,k,sign):
    out=[]
    a=points[-1]
    for b in points:
        da,db=(a[axis]-k)*sign,(b[axis]-k)*sign
        if da*db<0:
            out.append(tuple(u+(v-u)*da/(da-db) for u,v in zip(a,b)))
        if db>=0:out.append(b)
        a=b
    return out


def scored(tiles,points,counts):
    # Work in existing face coordinates. This preserves the rise from a
    # landing to the public walk even across a terrain triangle boundary.
    xs,ys,zs=zip(*points)
    axis=int(max(xs)-min(xs)<max(ys)-min(ys))
    along=ys if axis else xs
    if max(along)-min(along)<1.28:return
    if min(z-ground(x,y) for x,y,z in points)<.022:return
    for j in range(ceil(min(along)/1.664),ceil(max(along)/1.664)):
        pos=j*1.664
        seam=strip(points,axis,pos-.014,1)
        if len(seam)<3:continue
        seam=strip(seam,axis,pos+.014,-1)
        if len(seam)<3:continue
        if max(p[1-axis] for p in seam)-min(p[1-axis] for p in seam)<.066:continue
        tiles.at(*seam[0][:2]).face([(x,y,z+.004) for x,y,z in seam],"concrete:#766e64")
        counts["pavingJoints"]+=1


def reserves(ledger,tiles=None,counts=None):
    mask=Soil()
    for name,prefixes in (("yards",("Yard approaches","Yard planting")),
          ("frontage_ground",("Ground ",)),("access",("Approaches",)),
          ("library_street",("Chestnut public",))):
        path=ROOT/"scenes"/(name+".blend")
        with bpy.data.libraries.load(str(path),link=False) as (src,dst):
            dst.objects=[n for n in src.objects if n.startswith(prefixes)]
        for obj in dst.objects:
            m=obj.data
            colors=[k.name.split(":")[0] for k in m.materials]
            verts=[v.co[:] for v in m.vertices]
            flora=obj.name.startswith("Yard planting")
            for face in m.polygons:
                material=colors[face.material_index]
                if material=="grass" or flora and material!="flat":continue
                points=[verts[k] for k in face.vertices]
                if flora and len(points)<4:continue
                mask.add([v[:2] for v in points],.11 if flora else .073)
                if tiles and name=="yards" and material=="concrete" and not flora:
                    scored(tiles,points,counts)
    for b in list(ledger.values())+read("additions"):
        mask.add(b["p"],.04)
    for name in ("stoops","life-obstacles","landmarks","trade","square","yards","parks","access"):
        for p in read(name).get("obstacles",[]):mask.add(p,.07)
    for name in ("park","street","lake","verge","shade"):
        for p in json.loads((PACK/(name+"-obstacles.json")).read_text()):mask.add(p,.15)
    for r in read("frontage-collision"):mask.add(r["p"],.165)
    for r in read("access-coverage")["items"]:mask.add(r["p"],.088)
    for _,x,y,*_ in read("yards")["plants"]:mask.add([(x,y)],.461)
    for x,y,u,v,w,_ in data["aprons"]:
        mask.add([(x/10,y/10),(u/10,v/10)],.05*w+.19)
    for x,y,z in DRIVES:mask.add([(x-1.98,y),(x+1.98,z)],.063)
    for name in ("water","park"):
        for rings in data[name]:mask.add(rings[0],.18)
    for road in data["roads"]+data["otherRoads"]:
        w=ALLEY.get(road.get("id"),road["w"])
        for p in segments(road["p"],w*2+.92):mask.add(p,.31)
        for s,k in zip((-1,1),road.get("walk",[])):
            if k<0:continue
            width=1.46 if k else 3.12 if any(hypot(*p)<235 for p in road["p"]) else 2.05
            pos=_shift(road["p"],s*(w+(k*.1 if k else width*.5)))
            for p in segments(pos,width):mask.add(p,.24)
    for r in data["paths"]+data["rail"]:
        for p in segments(r,3.68):mask.add(p,.36)
    for r in read("city")["spawns"]+read("landmarks")["spawns"]+read("stops"):
        mask.add([r["pose"][:2]],2.3)
    from struct import unpack_from
    roots=(ROOT/"life-stems.bin").read_bytes()
    crown=(ROOT/"life-crowns.bin").read_bytes()
    n,m=unpack_from("<II",crown,4)
    for i in range(n+m):
        if not unpack_from("<I",crown,12+4*i)[0]:continue
        x,y=unpack_from("<hh",roots if i<n else crown,4*i if i<n else 12+4*(m+i))
        mask.add([(x*.2,y*.2)],.508)
    for _,_,x,y in json.loads((PACK/"stem-edits.json").read_text()):
        mask.add([(x,y)],.55)
    print("Reserved drives and paths",len(mask.cells),flush=True)
    return mask


def border(f,u,d,k,stretch,rng,soil,tiles,counts,large):
    x,y=f.p(u,0,d)[:2]
    sx=stretch
    sy=stretch*rng.uniform(.86,1)
    rx=1.32*sx*abs(f.c)+.96*sy*abs(f.s)
    ry=1.32*sx*abs(f.s)+.96*sy*abs(f.c)
    if not soil.clear(x,y,rx,ry):return False
    z=ground(x,y)
    def pos(a,b):
        return f.p(u+a*sx,0,d+b*sy)[:2]
    ring=[pos(1.185*cos(tau*j/10),.769*sin(tau*j/10)) for j in range(10)]
    if max(abs(ground(*pt)-z) for pt in ring)>.093:return False
    soil.add([(x-rx,y-ry),(x+rx,y+ry)])
    station(f,"Border "+FAMILIES[k],u,z,d,counts,sx=sx,sy=sy,
            sz=rng.uniform(.85,1.06)*(1.089 if large else min(1,sx+.04)))
    drape(tiles,ring,.029,rng.choice(("#624732","#503c2a","#534533")))
    if large or rng.random()<.32:
        # Low tumbled stone edging. Top faces follow the soil, below
        # ankle height even on the sloping return to the sidewalk.
        for j in range(9):
            a=.144+.317*j
            col=rng.choice(("concrete:#bcab8d","concrete:#928473","concrete:#d2bd9e"))
            def edge(v,s):
                return pos((1.17+v)*cos(a+s),(.782+v)*sin(a+s))
            p=[edge(v,s) for v,s in ((-.063,-.141),(.063,-.141),(.063,.141),(-.063,.141))]
            top=rng.uniform(.047,.075)
            # The top face plus the outward return. No raised walk deck.
            m=tiles.at(x,y)
            m.face([(a,b,ground(a,b)+top) for a,b in p],col)
            m.face([(a,b,ground(a,b)+v) for v,row in ((top,p[1:3]),(.008,p[1:3][::-1])) for a,b in row],"#817360")
            counts["edgingStones"]+=1
    return True


def plantings(b,r,soil,tiles,counts):
    i=b["id"]
    p=b["p"]
    idx=r["front"]
    f=wall(p,idx)
    face=r["walls"].get(str(idx))
    if not face:return 0
    rng=Random(i*567+807)
    x,y=f.origin
    hero=-740<x<-145 and 33<y<135
    palette=PLANT_STUDY.get(i,tuple(rng.choice((0,1,2,2,3,4)) for _ in range(3)))
    quota=4 if hero else 2 if rng.random()>.348 else 1
    num=0
    gap=[(a+.5*w,1.815) for a,_,w,*_ in face["doors"]]
    ga=garage(b) if not r["revised"] else None
    if ga is not None:gap.append((ga*f.w,2.68))
    if not gap and r["use"]=="shed":gap=[(f.w*.5,2.63)]
    slots=[1.311,f.w-1.311,f.w*.28,f.w*.72,f.w*.5]
    if hero:slots.extend((1.94,f.w-1.94,.939,f.w-.939))
    if not hero:rng.shuffle(slots)
    for u in slots:
        if u<.826 or u>f.w-.826 or any(abs(u-c)<w for c,w in gap):continue
        for d in (1.13,2.671,3.815,4.23) if hero else (1.125,2.778,3.73):
            if border(f,u,d,palette[num%len(palette)],rng.uniform(.865,1.081) if hero
                      else rng.uniform(.706,1.038),rng,soil,tiles,counts,hero):
                num+=1
                break
        if num>=quota:return num
    if hero:
        # Small irregular lots have space for low, compact flower banks only.
        for u in slots:
            if u<.78 or u>f.w-.78 or any(abs(u-c)<w-.312 for c,w in gap):continue
            for d in (.845,2.153,3.317,4.26):
                if border(f,u,d,palette[num%len(palette)],.655,rng,soil,tiles,counts,hero):
                    num+=1
                    break
            if num>=quota:return num
    if len(p)!=4 or num>=quota or not hero and rng.random()<.47:return num
    for j in (-1,1):
        k=(idx+j)%4
        if k==b.get("facade",{}).get("garageEdge"):continue
        side=wall(p,k)
        for offset in (1.48,4.47,7.347):
            if offset+1.27>side.w:continue
            u=offset if j>0 else side.w-offset
            if border(side,u,1.073,palette[num%len(palette)],rng.uniform(.737,.997),
                      rng,soil,tiles,counts,hero):
                num+=1
                if num>=quota:return num
    return num


def terrace(b,r,tiles,counts):
    # Match saved wall lights on end elevations. Exclude revised and narrow
    # openings near doors, house corners and other casements.
    i=b["id"]
    p=b["p"]
    x,y=p[0]
    study=-768<x<-117 and 29<y<135
    rng=Random(i*1297)
    shade=WINDOW_STUDY.get(i,rng.choice((0,1,2,2,3)))
    family="Cheek "+str(shade)
    if not study and rng.random()<.232:family="Shed return"
    for key,face in r["walls"].items():
        j=int(key)
        f=wall(p,j)
        crest=face["crest"]
        if crest is None or not face["windows"]:continue
        if j==r["front"] or (j-r["front"])%len(p) not in (1,len(p)-1):continue
        if not study and rng.random()<.421:continue
        for a,sill,w,h,*_ in face["windows"]:
            u=a+w*.5
            if family=="Shed return" and min(sill+h-ground(*f.p(v,0,.5)[:2])
                     for v in (u-w*.769,u,u+w*.769))<2.175:continue
            if (sill+h*1.25>crest-.08 or min(a,f.w-a-w)<.601 or not .819<w<1.441
                or any(abs(c-u)<w*.5+.502 for c in face["shutters"])):continue
            if any(abs(u-x-w0*.5)<w*.5+w0*.5+.862 and abs(sill-y)<.966 and abs(x-a)>.023
                   for x,y,w0,*_ in face["windows"]+face["doors"]):continue
            station(f,family,u,sill,0,counts,sx=w,sz=h)
        if not study or r["revised"]:continue
        # West Chestnut belt courses, eave blocks, cap stones and sills.
        f.m=tiles.at(*f.origin)
        low=min(v[1] for v in face["windows"])
        high=max(v[1] for v in face["windows"])
        if high-low>2.65:
            for z,t,paint,d in ((low+1.877,.239,UMBER,.078),
                               (low+1.998,.074,CREAM,.124),(low+1.738,.067,TAN,.086)):
                f.b(f.w*.5,z,d*.5,f.w-.137,t,d,paint)
        f.b(f.w*.5,crest-.117,.087,f.w-.081,.171,.211,CREAM)
        if f.w>5:
            n=round(f.w/1.271)
            for k in range(n):
                x=(k+.5)*f.w/n
                f.b(x,crest-.33,.123,.164,.254,.25,OAK)
                f.b(x,crest-.253,.153,.22,.125,.37,CREAM)
        for x in (.117,f.w-.117):
            f.b(x,(low+crest-.966)*.5,.057,.194,crest-low+.866,.142,TAN)
            for k in range(5):
                f.b(x,low-.86+k*.451,.101,.31,.179,.129,CREAM)
        counts["chestnutEndWalls"]+=1


def carriage(b,r,counts):
    f=wall(b["p"],r["front"])
    face=r["walls"].get(str(r["front"]))
    if not face or face["crest"] is None or r["revised"]:return
    fraction=garage(b)
    if fraction is None:return
    row,positions=openings(b)
    k=row.index("g")
    u=f.w*fraction
    widths=b.get("facade",{}).get("frontWidths",[])
    width=widths[k] if len(widths)>k and widths[k] else 3.26
    width=min([width,2*u-.36,2*(f.w-u)-.36]+
              [abs(t*f.w-u)-.36 for t in positions if t!=fraction])
    if width<2.16:return
    h=max(2.65 if r["use"]=="shed" else 2.86,min(b["h"],8.16 if "facade" in b else 6.78))
    station(f,"Carriage "+str(b["id"]%3),u,face["crest"]-h,0,counts,sx=width)


def fences(tiles,counts):
    yard=read("yards")
    n=yard["streetscape"]["counts"]["screen"]
    for i,p in enumerate(yard["obstacles"][-n:]):
        if not(.186<dist(p[1],p[2])<.19 and .186<dist(p[0],p[3])<.19):continue
        x,y=p[0]
        f=wall(p,0)
        f.m=tiles.at(x,y)
        bays=ceil((f.w-.13)/2.35)
        w=(f.w-.13)/bays
        for j in range(bays+1):
            u=.065+w*j
            z=ground(*f.p(u,0,.094)[:2])
            f.post(u,z+.978,.094,.063,.099,OAK if i%2 else CREAM,6)
            f.post(u,z+1.045,.094,.042,.065,BRASS,6)
            for h in (.285,.765):
                f.b(u,z+h,.094,.122,.041,.164,IRON)
            if j==bays:continue
            a,b=.065+w*j,.065+w*(j+1)
            zz=ground(*f.p(b,0,.094)[:2])
            f.face([(v,t+q,.182) for v,t,q in
                    ((a,z,.204),(b,zz,.639),(b,zz,.722),(a,z,.284))],OAK if i%2 else CREAM)
            if i%3==0:
                f.face([(v,t+q,.183) for v,t,q in
                        ((a,z,.639),(b,zz,.204),(b,zz,.284),(a,z,.722))],CREAM)
        counts["dressedScreens"]+=1


def apply(records):
    ledger={b["id"]:b for b in read("buildings")}
    counts=Counter()
    paving=Tiles("Saw joints")
    mask=reserves(ledger,paving,counts)
    new_scene("Canton | foundation gardens and carriage doors")
    bpy.context.scene["recipe"]="atlas/author/dooryard.py"
    paving.finish()
    models()
    beds=Tiles("Cottage flowers")
    edges=Tiles("Chestnut and alley millwork")
    fences(edges,counts)
    touched=0
    review={}
    for i,r in sorted(records.items()):
        if not r["domestic"]:continue
        b=ledger[i]
        n=plantings(b,r,mask,beds,counts)
        if n:touched+=1
        if i in PLANT_STUDY:review[i]=n
        terrace(b,r,edges,counts)
        carriage(b,r,counts)
    beds.finish()
    edges.finish()
    plant()
    return {"evidence":"Illustrative exterior design","counts":dict(counts),
            "gardenParents":touched,"chestnutBeds":review,"geometry":check_scene()}


def main():
    p=argparse.ArgumentParser()
    p.add_argument("--output",type=Path,required=True)
    out=p.parse_args(sys.argv[sys.argv.index("--")+1:]).output.resolve()
    out.mkdir(parents=True,exist_ok=True)
    if bpy.app.version!=(5,3,1) or bpy.context.preferences.filepaths.use_scripts_auto_execute:
        raise RuntimeError("Blender 5.3.1 with --disable-autoexec is required")
    if (out/"dooryard.blend").exists() or (out/"dooryard.json").exists():
        raise FileExistsError("Use an empty staging directory")
    report=apply(scan(read))
    print(report,flush=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/"dooryard.blend"),compress=True)
    (out/"dooryard.json").write_text(json.dumps(report,sort_keys=True,indent=2)+"\n")


if __name__=="__main__":main()
