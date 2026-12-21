"""Reopen the dooryard scene, inspect supports and compile a stand-alone geometry stream."""
from collections import Counter
from math import atan2, cos, hypot, sin, tan, radians
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import sys
import bpy

ATLAS=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ATLAS/"author"),str(ATLAS/"tests")]
from dooryard import reserves,PACK
from streets import check_scene,read
from street_assets import distance
from life import inside
from land import ground
from access import Index
from export import Compiler,write_mesh


def west_sightline(model,x,y,z,theta,walls):
    # Approximate geometric test from the Chestnut utility lines chase view.
    # Check a 16:9 frustum and major intervening outlines. This cannot model
    # streamed LOD, scene occlusion by leaves or actual on-screen pixels.
    if hypot(x+432,y-78.5)>60:return False
    cx,cy=-432+7.46,78.5
    cz=ground(-432,78.5)+1.37+7.46*.194
    if not model.startswith("Border "):
        x+=sin(theta)*.151
        y-=cos(theta)*.151
        if sin(theta)*(cx-x)-cos(theta)*(cy-y)<=0:return False
    z+=1.015 if model.startswith("Carriage ") else .53
    if cx-x<=0 or abs(y-cy)/(cx-x)>tan(radians(24))*16/9:return False
    if abs(atan2(z-cz,cx-x)+.132)>radians(24):return False
    hull=list(walls.query([(x,y),(cx,cy)]))
    for j in range(1,96):
        a,b=cx+(x-cx)*j/96,cy+(y-cy)*j/96
        if any(inside(a,b,[p]) for p in hull):return False
    return True


def inspect(scene,dest):
    assert bpy.app.version==(5,3,1)
    assert not bpy.context.preferences.filepaths.use_scripts_auto_execute
    report=PACK/"dooryard.json" if scene.parent==PACK/"scenes" else scene.with_suffix(".json")
    stats=json.loads(report.read_text())
    buildings={b["id"]:b for b in read("buildings")}
    mask=reserves(buildings)
    walls=Index()
    for b in buildings.values():walls.add(b["p"],b["p"])
    bpy.ops.wm.open_mainfile(filepath=str(scene),use_scripts=False,load_ui=False)
    bpy.context.view_layer.update()
    assert not bpy.data.libraries and not bpy.data.texts
    assert check_scene()==stats["geometry"]
    shapes={}
    for o in bpy.context.scene.objects:
        if "model" not in o:continue
        bounds=tuple(max(abs(v.co[k]) for v in o.data.vertices) for k in range(3))
        shapes[o["model"]]=bounds
        if o["model"].startswith("Street Border "):
            rx,ry,h=bounds
            assert rx<1.2 and ry<.765 and h<1.25
    assert len(shapes)==13
    seen,counts,visible=set(),Counter(),Counter()
    compiler=Compiler(dest)
    palette={}
    for obj in sorted(bpy.context.scene.objects,key=lambda o:o.name):
        write_mesh(compiler,"dooryard",obj,False,palette)
        name=obj.get("prototype")
        if not name:continue
        label=name.removeprefix("Street ")
        assert name in shapes
        counts[label]+=len(obj.data.vertices)
        for v in obj.data.vertices:
            x,y,z=obj.matrix_world@v.co
            sx,sy,sz,theta=[obj.data.attributes[k].data[v.index].value
                            for k in ("sx","sy","sz","turn")]
            key=(label,x,y,z)
            assert min(sx,sy,sz)>0 and key not in seen,key
            seen.add(key)
            if label.startswith("Border "):
                assert abs(z-ground(x,y))<.002,key
                # Compare transformed measured bounds against the reservations,
                # without trusting the placement algorithm's nominal radii.
                a,b,h=shapes[name]
                rx=abs(a*sx*cos(theta))+abs(b*sy*sin(theta))
                ry=abs(a*sx*sin(theta))+abs(b*sy*cos(theta))
                assert mask.clear(x,y,rx,ry),key
                mask.add([(x-rx,y-ry),(x+rx,y+ry)])
            else:
                box=[(x-.01,y-.01),(x+.01,y+.01)]
                assert any(distance(x,y,p)<.003 for p in walls.query(box)),key
                if label.startswith("Carriage "):assert 2.15<sx<8.01,key
            if west_sightline(label,x,y,z,theta,walls):visible[label]+=1
    assert len(seen)==stats["geometry"]["instances"]
    assert dict(counts)=={k:v for k,v in stats["counts"].items() if k[0].isupper()}
    assert stats["counts"]["dressedScreens"]==read("yards")["streetscape"]["counts"]["screen"]
    assert sum(n for k,n in visible.items() if k.startswith("Border "))>0
    assert not compiler.outlines and not compiler.special
    print("Verified",len(seen),"anchors and",len(shapes),"prototypes",flush=True)
    print("Geometric candidates within 60 m of west-facing start",dict(visible),flush=True)
    compiler.write()
    index=json.loads((Path(dest)/"geometry.json").read_text())
    for tile in index["tiles"].values():
        for layer in ("far","mid"):assert not tile.get(layer,{}).get("instances")
    assert sum(sum(tile.get("near",{}).get("instances",{}).values())
               for tile in index["tiles"].values())==len(seen)
    print("Standalone compressed .geo bytes",sum(f.stat().st_size for f in Path(dest).glob("*.geo")))


if __name__=="__main__":
    scene=PACK/"scenes/dooryard.blend"
    if "--" in sys.argv:scene=Path(sys.argv[sys.argv.index("--")+1]).resolve()
    with TemporaryDirectory(prefix="canton-dooryard-") as dest:
        inspect(scene,dest)
