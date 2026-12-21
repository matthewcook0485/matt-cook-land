"""Read the actual Canton parent meshes and collect wall-local exterior attachment surfaces."""
import bpy
import numpy as np
from land import ROOT
from streets_homes import get, wall, measured


def wall_record(f, points, glass, triangles, domestic):
    rec = measured(f,points,glass)
    axes = np.array([[f.c,0,f.s],[f.s,0,-f.c],[0,1,0]])
    origin = np.array([*f.origin,0.])
    q = (points-origin)@axes
    lo,hi=q.min(axis=1),q.max(axis=1)
    x,h,d=lo.T
    w,t,b=(hi-lo).T
    if not domestic:
        ok = glass & (d>.021)&(d<.156)&(b<.004)&(w>1)&(w<2.72)&(t>.642)&(t<2.406)
        rec["windows"]=np.column_stack((x,h,w,t,d,b))[ok].round(4).tolist()
        return rec
    # A solid porch enclosure or an existing rail precludes a new balustrade.
    rec["guarded"] = bool((((d>.794)&(d<2.23)&(t>.456)&(t<.842)&(w<.063)&(x>0)&(x<f.w)&(b<.085)) |
                        ((d>.816)&(d<2.23)&glass&(w>1)&(b<.09))).any())
    mask = (t>1.1)&(w>.251)&(w<.323)&(d>.028)&(d<.13)&(b<.003)
    rec["shutters"] = (x[mask]+w[mask]*.5).round(4).tolist()
    # Include protruding front wings and front gables from saved overhanging
    # roofs. Leave flat parapets and unregistered sloping faces alone.
    gables=[]
    if rec["crest"] is not None:
        r=(triangles-origin)@axes
        bot=r.min(axis=1)
        span=r.max(axis=1)-bot
        start,y,out=bot.T
        wide,tall,depth=span.T
        good = ((wide>3.6)&(tall>1.13)&(depth<.005)&(out>-.014)&(out<.51)&
                (abs(y-rec["crest"])<.062)&(start>-.17)&(start+wide<f.w+.17))
        for t in r[good]:
            a,c,e=sorted(t,key=lambda p:p[0])
            if abs(a[1]-e[1])>.032 or c[1]<a[1]+1.1 or min(c[0]-a[0],e[0]-c[0])<1.53:
                continue
            gables.append([round(float(v),4) for v in (a[0],c[0],e[0],a[1],c[1],c[2])])
    rec["gable"]=max(gables,key=lambda g:g[5],default=None)
    return rec


def scan(read):
    revised = {r["outline"]:r["edge"] for r in read("frontage-review")
               if r["primary"]==r["id"] and r["decision"] in ("replace","combine")}
    ledger = {b["id"]:b for b in read("buildings")}
    results={}
    for path in [ROOT/"scenes/frontages.blend",*sorted((ROOT/"scenes").glob("buildings_*.blend"))]:
        edit = ROOT.parents[1]/"atlas/packs/canton/overrides"/path.name
        bpy.ops.wm.open_mainfile(filepath=str(edit if edit.exists() else path),use_scripts=False,load_ui=False)
        bpy.context.view_layer.update()
        for o in sorted(bpy.context.scene.objects,key=lambda o:o.name):
            if not o.name.startswith("Outline ") or o.type!="MESH" or o.hide_render:
                continue
            i=o.get("outline")
            if o.get("art_use")=="integrated": continue
            b=ledger.get(i)
            if not b or "clearance" in b:
                continue
            use = o.get("art_use","residential" if i in revised else None)
            if i in (3995,3076,668,4708,5300,4251,4905,5748,5114):
                use="shop"
            if use=="canopy" or not use:
                continue
            domestic = use in ("residential","lake","shed")
            j=revised.get(i,b["front"])
            p=b["p"]
            mat=np.array(o.matrix_world)
            mesh=o.data
            xyz=get(mesh.vertices,"co",3,np.float32).astype(float)@mat[:3,:3].T+mat[:3,3]
            kinds=np.array([m.name.startswith("glass:") for m in mesh.materials])
            size=get(mesh.polygons,"loop_total")
            start=get(mesh.polygons,"loop_start")
            loops=get(mesh.loops,"vertex_index")
            glass=kinds[get(mesh.polygons,"material_index")[size==4]]
            def points(n):
                return xyz[loops[start[size==n,None]+np.arange(n)]]
            tris,quads=points(3),points(4)
            if i in results:
                raise ValueError(i)
            faces={}
            for k in range(len(p)):
                f=wall(p,k)
                if f.w<1.61:
                    continue
                rec=wall_record(f,quads,glass,tris,domestic)
                if k==j or rec["windows"] or rec.get("gable"):
                    faces[str(k)]=rec
            results[i]={"use":use,"front":j,"revised":i in revised,"domestic":domestic,"top":float(xyz[:,2].max()),"walls":faces}
        print("Recorded",len(results),"sets of attachment surfaces",flush=True)
    return results
