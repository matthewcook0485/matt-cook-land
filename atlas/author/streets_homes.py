"""Window, rainwater and porch details fitted to the authored mesh, never inferred at play time."""
from collections import Counter, defaultdict
from math import cos, sin, pi, tau, hypot, dist
from random import Random
import bpy
import numpy as np

from kit import Mesh, Tiles, instance, plant
from land import ground, ROOT
from square import Front, IRON, BRASS, IVORY, LIGHT, ZINC
from life import fan


def get(coll, attr, width=1, dtype=np.int32):
    buf = np.empty(len(coll)*width, dtype=dtype)
    coll.foreach_get(attr,buf)
    return buf if width==1 else buf.reshape(-1,width)


def extract(mesh):
    """Fetch actual four-sided polygons, preserving the built window planes."""
    mat = np.array([m.name.startswith("glass:") for m in mesh.materials])
    quad = get(mesh.polygons, "loop_total")==4
    glass = mat[get(mesh.polygons, "material_index")[quad]]
    start = get(mesh.polygons, "loop_start")[quad]
    idx = get(mesh.loops, "vertex_index")[start[:,None]+np.arange(4)]
    pts = get(mesh.vertices,"co",3,np.float32).astype(np.float64)[idx]
    return pts, glass


def wall(p,j):
    return Front(None,p[j],p[(j+1)%len(p)],0.)


def measured(f, pts, glass):
    # Mesh coordinates -> wall station, absolute height, outward offset.
    axes = np.array([[f.c,0,f.s],[f.s,0,-f.c],[0,1,0]])
    q = (pts-np.array([*f.origin,0]))@axes
    lo, hi = q.min(axis=1), q.max(axis=1)
    x,y,d = lo.T
    w,h,t = (hi-lo).T
    g = ground(*f.p(f.w*.5)[:2])
    # Restrict to intact, rectangular lights near the outside skin.
    glazing = glass & (d>.02) & (t<.003) & (d<.146) & (x>.121) & (x+w<f.w-.12)
    win = glazing & (w>.57) & (w<3.21) & (h>.93) & (h<1.927)
    entries = glazing & (w<.84) & (h>.523) & (h<.93) & (y<g+2.5)
    # The tops of actual wall quads set the datum for a fitted pipe, not
    # the survey peak. Reject clearance walls, short caps and split-levels.
    wall_mask = (abs(d)<.004) & (t<.004) & (w>f.w-.04) & (h>2.61) & (y<g)
    crest = (y+h)[wall_mask]
    # Large horizontal soffits and real slab treads are separately located.
    slab = (h<.004) & (x>-.38) & (x+w<f.w+.38) & (abs(d)<.126) & (w>1.56) & (t>.84)
    covers = slab & (y>g+1.92) & (y<g+4.31)
    platforms = slab & (y>g-.27) & (y<g+1.68)
    posts = (d>.53)&(h>1.512)&(w<.39)&(y<g+1.49)&(t<.44)
    def rows(mask):
        return np.column_stack((x[mask],y[mask],w[mask],h[mask],d[mask],t[mask])).round(4).tolist()
    return {"windows":rows(win),"doors":rows(entries),"covers":rows(covers),
            "decks":rows(platforms),"posts":rows(posts),"crest":round(float(crest.min()),4) if len(crest) else None}


def survey(read):
    ledger = {b["id"]:b for b in read("buildings")}
    revised = {r["outline"]:r["edge"] for r in read("frontage-review") if r["primary"]==r["id"] and
               r["decision"] in ("replace","combine")}
    results = {}
    # Opening these archival scenes is read-only, including the revised blocks.
    for path in [ROOT / "scenes/frontages.blend",*sorted((ROOT/"scenes").glob("buildings_*.blend"))]:
        override = ROOT.parents[1]/"atlas/packs/canton/overrides"/path.name
        bpy.ops.wm.open_mainfile(filepath=str(override if override.exists() else path),use_scripts=False,load_ui=False)
        bpy.context.view_layer.update()
        for o in sorted(bpy.context.scene.objects,key=lambda x:x.name):
            if not o.name.startswith("Outline ") or o.type!="MESH" or o.hide_render:
                continue
            i = o.get("outline")
            b = ledger.get(i)
            if not b or "clearance" in b or i in (3995,3076,668,4708,5300,4251,4905,5748,5114):
                continue
            use = o.get("art_use","residential" if i in revised else None)
            if use not in ("residential","lake","shed"):
                continue
            p = b["p"]
            j = revised.get(i,b["front"])
            front = wall(p,j)
            if front.w<1.62:
                continue
            # Include the longer, street-exposed return at a convex corner.
            sides = []
            for side in ((j+1)%len(p),(j-1)%len(p)):
                q = wall(p,side)
                if q.w>3.87 and abs(q.c*front.c+q.s*front.s)<.31:
                    sides.append(side)
            second = max(sides,key=lambda k:wall(p,k).w) if sides else None
            pts,glass = extract(o.data)
            transform = np.array(o.matrix_world)
            pts = pts@transform[:3,:3].T+transform[:3,3]
            record = dict(front=j,use=use,face=measured(front,pts,glass),second=second)
            if second is not None:
                record["side"] = measured(wall(p,second),pts,glass)
            if i in results:
                raise ValueError(f"Duplicate parent outline {i}")
            results[i] = record
        print("Measured",len(results),"exteriors",flush=True)
    return results


# Historical floral, light and textile palettes are illustrative scenery. Model
# axes: local +X towards viewer's right on the wall, -Y outward, +Z upwards.
TRIM = ("#e4d8bf","#d1c8b4","#cecaba","#ad9e84","#f0efe1")
CANVAS = ("#27564c","#8d3630","#335577")
PETALS = ("#fab63c","#cf4740","#eee3bf")
LEAF = ("507538","688640","8fa341")
CEDAR = "wood:#9b633b"
IVY = "wood:#334a39"


def model(label):
    return Front(Mesh("Street "+label),(0,0),(1,0),0)


def emit(f):
    obj = f.m.finish()
    obj["model"] = obj.name
    obj["anchor"] = "Origin at saved placement in local wall frame"


def flowers(f, x, y, d, k, n):
    for j in range(n):
        a = j*2.394
        u,v,t = x+.058*cos(a), y+.079*sin(a*.79),d+.065*sin(a)
        fan(f.m,f.p(u,v,t),.269,.323,a,.25*cos(a),LEAF[j%3])
        if j%3==0:
            f.disc(u,v+.064,t+.026,.059,PETALS[k],6)


def nursery():
    # Window boxes hang just below actual sills. The back clips into the
    # siding by one centimetre. Lip, folded end, peat and strap are separate.
    for k in range(3):
        f = model(f"Box {k}")
        wood = (IVY,CEDAR,"wood:#63483b")[k]
        f.b(0,-.288,.107,.978,.192,.218,wood)
        f.b(0,-.197,.11,1.019,.04,.233,BRASS if k==0 else TRIM[1])
        f.b(0,-.161,.13,.929,.066,.162,"#4e3e33")
        for s in (-1,1):
            f.b(.331*s,-.31,.224,.035,.203,.035,IRON)
            f.rod((.331*s,-.566,0),(.331*s,-.391,.207),.016,IRON,4)
        for a in (-.341,-.101,.127,.339):
            flowers(f,a,-.058,.164,k,7)
        emit(f)

        f = model(f"Hood {k}")
        # Seven narrow fluted segments with a folded, scalloped valance.
        cloth = CANVAS[k]
        for j in range(7):
            a = j/7-.5
            b = a+1/7
            tint = cloth if j%2==0 or k==0 else IVORY
            f.face([(a,.162,0),(b,.162,0),(b,-.107,.538),(a,-.107,.538)],tint)
            f.face([(a,-.107,.538),(b,-.107,.538),(b,-.212,.538),
                    ((a+b)*.5,-.254,.538),(a,-.212,.538)],tint)
        f.b(0,.136,.057,1.021,.063,.137,"metal:#adaca0")
        for s in (-1,1):
            f.face([(s*.5,.162,0),(s*.5,-.107,.538),(s*.5,-.107,0)],cloth)
            f.rod((s*.447,-.368,.079),(s*.447,-.108,.517),.019,IRON,4)
        emit(f)

        f = model(f"Basket {k}")
        # Pivot at underside of canopy. Looped wire, rim and coir pot.
        f.post(0,-.035,0,.037,.112,BRASS,6)
        for j in range(3):
            a = tau*j/3
            f.rod((0,-.071,0),(.213*cos(a),-.557,.213*sin(a)),.011,IRON,4)
        rings = [[f.p(r*cos(j*pi/5),h,r*sin(j*pi/5)) for j in range(10)]
                 for h,r in ((-.749,.121),(-.545,.238))]
        f.m.solid(*rings,"wood:#835535")
        f.post(0,-.561,0,.248,.052,BRONZE,10)
        for j in range(7):
            a = tau*j/7
            flowers(f,.189*cos(a),-.485-.083*(j%2),.189*sin(a),k,8)
        emit(f)

    f = model("Enamel chair")
    # An Adirondack chair, with both runners planted at local Z zero.
    for s in (-1,1):
        f.rod((s*.268,.026,.304),(s*.268,.442,-.332),.047,CEDAR,4)
        f.rod((s*.268,.026,-.292),(s*.268,.513,.126),.043,CEDAR,4)
        f.b(s*.303,.56,-.048,.117,.055,.716,IVY)
    for j in range(-2,3):
        y = .38-.029*j
        f.b(0,y,-.112*j,.559,.055,.097,"wood:#a35334")
        f.rod((.11*j,.313,-.226),(.122*j,1.086-.047*abs(j),-.369),.068,"wood:#a35334",4)
    emit(f)

    f = model("Pendant")
    f.post(0,-.056,0,.054,.132,IRON,6)
    f.post(0,-.167,0,.125,.163,LIGHT,8)
    f.post(0,-.103,0,.165,.064,BRASS,8)
    f.post(0,-.254,0,.142,.066,IRON,8)
    for s in (-1,1):
        f.b(s*.092,-.166,.087,.019,.142,.019,BRONZE)
    emit(f)

    f = model("Meter")
    f.b(0,.672,.092,.057,1.369,.06,"metal:#69665d")
    f.b(0,1.266,.092,.287,.436,.20,"metal:#8a928e")
    f.disc(0,1.288,.205,.104,IRON,10)
    f.disc(0,1.288,.222,.078,"#c3bdb1",10)
    f.plate(-.056,.056,1.284,1.313,.239,"#343839")
    f.b(0,1.489,.09,.315,.048,.221,ZINC)
    emit(f)


BRONZE = "metal:#835638"


# Measured-frontage walks. A family is a small, reversible collection of
# secondary accents. Presence in this table does not assert historic accuracy.
ACCENTS = {
    # (palette, window treatment, porch ornament, side finish)
    23:(1,"cafe","basket","limestone"), 2869:(2,"lace","lantern","cedar"),
    26:(0,"cafe","basket","cedar"), 3308:(0,"lace","garden","cedar"),
    1814:(2,"prairie","basket","limestone"), 5088:(0,"cafe","basket","limestone"),
    1573:(1,"prairie","garden","cedar"), 901:(1,"cafe","basket","cedar"),
    6703:(2,"lace","garden","limestone"), 2010:(0,"prairie","lantern","cedar"),
    5007:(1,"cafe","basket","cedar"), 4115:(1,"prairie","basket","limestone"),
    2160:(2,"lace","lantern","cedar")
}


def station(f, action, u, z, out, counts, sx=1., sy=1., sz=1., turn=0):
    instance("Street "+action,*f.p(u,z,out),sx,sy,sz,f.angle+turn)
    counts[action] += 1


def pane(f, rect, style, trim, rng):
    """Cut a distinct upper sash or fabric edge at the actual pane plane."""
    x,z,w,h,d,_ = rect
    out = d+.008
    a,b = x+.038,x+w-.038
    if style=="cafe":
        # Short pleated cotton panels, tucked behind existing sash.
        c = rng.choice(("#afa799","#c1b4a1","#928576","#bfb8a9"))
        top = z+rng.uniform(.267,.447)*h
        for s in (-1,1):
            left = a if s<0 else b-.353*w
            right = left+.353*w
            f.plate(left,right,z+.034,top,out,c)
            f.plate(left,right,top-.054,top-.019,out+.014,"#776f62")
    elif style=="prairie":
        for u in (x+.153*w,x+.847*w):
            f.plate(u-.017,u+.017,z+.021,z+h-.028,d+.032,trim)
        for y in (z+.138*h,z+.851*h):
            f.plate(a,b,y-.013,y+.013,d+.036,trim)
    elif style=="lace":
        f.plate(a,b,z+h-.195,z+h-.024,out,"#b3ad9c")
        for s in (0,1):
            u = a if not s else b
            v = u+(.227 if s==0 else -.227)*w
            f.face([(u,z+.064,out),(u,z+h-.196,out),(v,z+h-.196,out),
                    (u+(v-u)*.34,z+.064,out)],"#bab8ad")
    elif style=="shade":
        lower = z+h*(.65+.24*rng.random())
        f.plate(a,b,lower,z+h-.026,out,rng.choice(("#837667","#696962","#88857e")))
        f.plate(a,b,lower-.023,lower+.011,out+.011,"#524f45")


def pipe(f, u, crest, tint):
    # Bent galvanized elbow against the base and bright straps at the seams.
    y = ground(*f.p(u,0,.137)[:2])
    if crest-y < 2.24:
        return False
    bottom,top = y+.238,crest-.148
    f.b(u,(bottom+top)/2,.087,.086,top-bottom,.09,tint)
    f.b(u,top,.078,.128,.147,.17,tint)
    f.rod((u,bottom+.025,.083),(u,y+.114,.199),.062,tint,4)
    f.b(u,y+.118,.211,.096,.09,.084,"metal:#78746b")
    for a in (bottom+.41,top-.412):
        f.plate(u-.066,u+.066,a,a+.071,.149,"metal:#838074")
        f.face([(u-.066,a+.071,0),(u+.066,a+.071,0),(u+.066,a+.071,.149),(u-.066,a+.071,.149)],tint)
    return True


def interior_of_ring(f, ring, u, d, margin):
    # In wall coordinates the convex porch slab registrations are rectangles.
    # Use actual edge halfspaces; do not silently extrapolate to the lot.
    for a,b in zip(ring,ring[1:]+ring[:1]):
        x,y = f.p(u,0,d)[:2]
        dx,dy = b[0]-a[0],b[1]-a[1]
        if (y-a[1])*dx-(x-a[0])*dy < margin*hypot(dx,dy):
            return False
    return True


def porch(f, face, rings, choice, color, rng, counts):
    if not (face["covers"] and face["decks"] and face["posts"] and face["doors"] and rings):
        return
    a,y,w,_,offset,depth = min(face["covers"],key=lambda r:r[1])
    lo,z,width,_,_,deck = max(face["decks"],key=lambda r:r[1])
    if not 2.12<y-z<2.61:
        return
    doors = [d[0]+d[2]*.5 for d in face["doors"] if lo+.32<d[0]+d[2]*.5<lo+width-.32]
    if len(doors)!=1:
        return
    door = doors[0]
    if choice!="plain" and a+.39<door<a+w-.39:
        # Place the light above the door axis, inside the supporting posts.
        station(f,"Pendant",door,y,depth*.529,counts)
    if width<3.16 or deck<1.15 or choice not in ("basket","garden"):
        return
    def clear(u, margin):
        return (abs(u-door)>1.18 and
                not any(p[0]-margin < u < p[0]+p[2]+margin for p in face["posts"]))
    slots = [u for u in (lo+.893,lo+width-.893) if clear(u,.493) and a+.55<u<a+w-.55]
    if slots:
        if choice=="basket" and rng.random()<.69:
            slots = [max(slots,key=lambda u:abs(u-door))]
        for j,u in enumerate(slots):
            station(f,"Basket "+str(color),u,y,depth-.354,counts,sz=.917+.108*rng.random())
    if choice=="garden" and width>4.85 and deck>1.35:
        # Keep chair legs on solid decking, inside an existing collision polygon.
        d = deck*.468
        for u in sorted((lo+1.361,lo+width-1.361),key=lambda v:-abs(v-door)):
            if clear(u,.651) and any(interior_of_ring(f,p,u,d,.586) for p in rings):
                turn = (-1 if u>door else 1)*rng.uniform(.067,.27)
                station(f,"Enamel chair",u,z,d,counts,turn=turn)
                break


def one(b, r, rings, revised, t, counts, designs):
    p,i = b["p"],b["id"]
    face,j = r["face"],r["front"]
    f = wall(p,j)
    rng = Random(137*i+4033)
    tier = "lake" if r["use"]=="lake" else "shed" if r["use"]=="shed" else "near" if hypot(*p[j])<960 else "town"
    keep = b["status"]!="inferred" or i in revised
    color = rng.randrange(3)
    style = rng.choice(("shade","cafe","prairie","lace","open","open") if not keep else ("shade","cafe","lace","open"))
    treatment = rng.choice(("garden","basket","garden","lantern") if tier=="lake" else
                           ("garden","lantern","basket","plain") if tier=="near" else
                           ("lantern","plain","basket","plain","garden"))
    materials = rng.choice(("limestone","cedar","bare","bare"))
    color,style,treatment,materials = ACCENTS.get(i,(color,style,treatment,materials))
    trim = rng.choice(TRIM)
    profile = [tier,style,treatment,materials,color]
    before = sum(counts.values())
    f.m = t.at(*p[j])
    if tier!="shed":
        porch(f,face,rings,treatment,color,rng,counts)
        awnings = (not keep and rng.random()<(.34 if tier=="lake" else .175))
        boxes = (rng.random()<.273 or i in ACCENTS)
        for rect in face["windows"]:
            x,y,w,h,d,_ = rect
            u = x+w*.5
            grade = ground(*f.p(u,0,.36)[:2])
            if y<grade+.44:
                continue
            covered = any(x+w>a-.28 and x<a+span+.28 and y<ceil+.491
                          for a,ceil,span,*_ in face["covers"])
            if style!="open" and (tier!="lake" or rng.random()<.793):
                pane(f,rect,style,trim,rng)
                counts["sash "+style] += 1
            if covered or min(x,f.w-x-w)<.203:
                continue
            if (awnings and face["crest"] and face["crest"]-y-h>.34 and y+h>grade+2.57
                    and w>.79 and all(x+w+.61<door[0] or x-.61>door[0]+door[2] for door in face["doors"])):
                station(f,"Hood "+str(color),u,y+h,.013,counts,sx=w+.307)
            elif boxes and y<grade+2.02 and y>grade+.79 and w>.716:
                station(f,"Box "+str(color),u,y,0,counts,sx=min(w+.028,1.811))
                if i not in ACCENTS:
                    boxes = rng.random()<.39
    if r["second"] is not None:
        side,q = r["side"],wall(p,r["second"])
        q.m = f.m
        if i not in revised and side["crest"] is not None:
            u = q.w-.178 if r["second"]==(j-1)%len(p) else .178
            if all(x>u+.206 or x+w<u-.206 for x,_,w,*_ in side["windows"]+side["doors"]):
                if pipe(q,u,side["crest"],rng.choice(("metal:#c1bfb3","metal:#888884","metal:#d3c8b0",IRON))):
                    counts["downspouts"] += 1
            meter = q.w-.723 if u>q.w*.5 else .723
            if (rng.random()<.481 and all(x>meter+.416 or x+w<meter-.416
                                         for x,_,w,*_ in side["windows"]+side["doors"])):
                station(q,"Meter",meter,ground(*q.p(meter,0,.119)[:2]),.009,counts)
        for rect in side["windows"]:
            x,y,w,h,d,_ = rect
            if materials!="bare" and side["crest"] and side["crest"]>y+h+.286:
                cap = "concrete:#d4c4a6" if materials=="limestone" else "wood:#"+trim[1:]
                # Drip cap and underside, extended beyond the jambs.
                q.plate(x-.126,x+w+.126,y+h+.082,y+h+.185,.159,cap)
                q.face([(x-.126,y+h+.082,0),(x+w+.126,y+h+.082,0),
                        (x+w+.126,y+h+.082,.159),(x-.126,y+h+.082,.159)],"#766954")
                q.face([(x-.126,y+h+.185,0),(x+w+.126,y+h+.185,0),
                        (x+w+.126,y+h+.185,.159),(x-.126,y+h+.185,.159)],cap)
                counts["returnCaps"] += 1
            if rng.random()<.414:
                pane(q,rect,"shade",trim,rng)
                counts["returnBlinds"] += 1
    if sum(counts.values())>before:
        designs[i] = tuple(profile)


def homes(read, new_scene, measured_homes=None):
    ledger = {b["id"]:b for b in read("buildings")}
    records = measured_homes or survey(read)
    new_scene("Canton | porch, window and service details")
    counts,designs = Counter(),{}
    rings = defaultdict(list)
    steps = read("stoops")
    for i,p in zip(steps["outlines"],steps["obstacles"]):
        rings[i].append(p)
    for row in read("frontage-collision"):
        rings[row["outline"]].append(row["p"])
    revised = {row["outline"] for row in read("frontages")["records"]}
    nursery()
    t = Tiles("Fitted sidelights")
    for i,r in sorted(records.items()):
        one(ledger[i],r,rings[i],revised,t,counts,designs)
    t.finish()
    plant()
    return {"measured":len(records), "treated":len(designs),"design":dict(counts),
            "recipeCombinations":len(set(designs.values())), "evidence":"Scenic exterior fittings",
            "overrides":sorted(set(designs)&set(ACCENTS)), "frontageParents":len(set(designs)&revised)}
