"""Check every near-range placement, W Elm clearance and the actual shipping compiler."""
from collections import Counter
import json
from math import cos, sin, hypot
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy

ATLAS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ATLAS / "author"))
from streets import read, check_scene
from land import ground, data
from access import Index
from life import inside
from export import write_mesh, Compiler

CITY = ATLAS / "packs/canton"


def distance(x, y, p, ring=True):
    pairs = zip(p,p[1:]+p[:int(ring)])
    best = float("inf")
    for (a,b),(c,d) in pairs:
        u,v = c-a,d-b
        t = max(0,min(1,((x-a)*u + (y-b)*v)/(u*u+v*v or 1)))
        best = min(best,hypot(a+t*u-x,b+t*v-y))
    return best


def setup():
    walls, porch, occupied = Index(),Index(),Index()
    for b in read("buildings")+read("additions"):
        walls.add(b["p"],b["p"])
        occupied.add(b["p"],b["p"])
    for p in read("stoops")["obstacles"] + [r["p"] for r in read("frontage-collision")]:
        porch.add(p,p)
        occupied.add(p,p)
    for k in ("life-obstacles","landmarks","parks","trade","yards","square","access"):
        for p in read(k).get("obstacles",[]):
            occupied.add(p,p)
    for p in json.loads((CITY/"park-obstacles.json").read_text()):
        occupied.add(p,p)
    return walls,porch,occupied


def validate_planters(index):
    shapes = json.loads((CITY/"street-obstacles.json").read_text())
    assert len(shapes) == 8
    gap = float("inf")
    for j,p in enumerate(shapes):
        assert not index.occupied(p), j
        index.add(p,p)
        o = bpy.data.objects[f"West Elm | serviceberry and switchgrass {j+1}"]
        x,y = (sum(axis)/4 for axis in zip(*p))
        z = ground(x,y)
        # Below the rim, the stone foot and timber cladding must be enclosed.
        solid = {i for face in o.data.polygons
                 if not o.data.materials[face.material_index].name.startswith("leaves:")
                 for i in face.vertices}
        foot = [o.matrix_world@o.data.vertices[i].co for i in solid if o.data.vertices[i].co.z<z+.475]
        assert foot and min(v.z for v in foot)<z
        assert all(inside(v.x,v.y,[p]) for v in foot), j
        for road in data["roads"]:
            for a,b in p:
                gap = min(gap,distance(a,b,road["p"],False)-road["w"])
    assert gap > 3.12, gap
    print(f"Planter corners have ≥ {gap:.2f} m to modeled travel lane edge",flush=True)


def validate_point(model,point,turn,walls,porch):
    x,y,z = point
    box = [(x-.128,y-.128),(x+.128,y+.128)]
    if model in {"Street Meter"} or model.startswith(("Street Box","Street Hood")):
        gap = min((distance(x,y,p) for p in walls.query(box)),default=999)
        assert gap < .016, (model,point,gap)
        if model.startswith("Street Hood"):
            assert z-.254-ground(x+.538*sin(turn),y-.538*cos(turn))>2.1, (model,point)
        if model.startswith("Street Box"):
            assert z-.566-ground(x,y)>.185, (model,point)
        if model=="Street Meter":
            assert abs(z-ground(x+.11*sin(turn),y-.11*cos(turn)))<.002
    else:
        assert any(inside(x,y,[p]) for p in porch.query(box)), (model,point)
        if model=="Street Enamel chair":
            assert any(distance(x,y,p)>.575 and inside(x,y,[p]) for p in porch.query(box))
        else:
            assert z-ground(x,y)>1.9


def run(dest):
    assert bpy.app.version==(5,3,1)
    assert not bpy.context.preferences.filepaths.use_scripts_auto_execute
    walls,porch,occupied = setup()
    compiler = Compiler(dest)
    counts,seen = Counter(),set()
    for name in ("streets_town","streets_homes"):
        bpy.ops.wm.open_mainfile(filepath=str(CITY/"scenes"/(name+".blend")),use_scripts=False,load_ui=False)
        bpy.context.view_layer.update()
        assert not bpy.data.libraries and not bpy.data.texts
        report = json.loads((CITY/(name+".json")).read_text())
        assert check_scene()==report["geometry"]
        if name=="streets_town":
            validate_planters(occupied)
        palette = {}
        for o in sorted(bpy.context.scene.objects,key=lambda o:o.name):
            write_mesh(compiler,name,o,False,palette)
            model = o.get("prototype")
            if not model:
                continue
            for v in o.data.vertices:
                point = tuple(o.matrix_world@v.co)
                assert (model,point) not in seen
                seen.add((model,point))
                turn = o.data.attributes["turn"].data[v.index].value
                validate_point(model,point,turn,walls,porch)
                counts[model.removeprefix("Street ")] += 1
    assert dict(counts)=={k:v for k,v in report["design"].items() if k[0].isupper()}
    assert len(counts)==12 and len(seen)==report["geometry"]["instances"]
    assert not compiler.outlines and not compiler.special
    compiler.write()
    stream = json.loads((Path(dest)/"geometry.json").read_text())
    for tile in stream["tiles"].values():
        for layer in ("far","mid"):
            assert not tile.get(layer,{}).get("instances")
    size = sum(f.stat().st_size for f in Path(dest).glob("*.geo"))
    print("Validated",len(seen),"placements and",len(counts),"prototypes")
    print("Standalone .geo bytes",size,"(without metadata or lighting)")


if __name__=="__main__":
    with TemporaryDirectory(prefix="canton-streets-") as dest:
        run(dest)
