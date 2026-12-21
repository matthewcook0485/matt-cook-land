"""Inspect the saved layer and run a standalone compile, with no network or activation."""
from collections import Counter
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
import bpy

ATLAS=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ATLAS/"author"))
from streets import check_scene, read
sys.path.insert(0,str(ATLAS/"tests"))
from street_assets import distance
from access import Index
from life import inside
from export import Compiler, write_mesh


def test(scene,dest):
    assert bpy.app.version==(5,3,1)
    assert not bpy.context.preferences.filepaths.use_scripts_auto_execute
    report=scene.parent.parent/"joinery.json" if scene.parent.name=="scenes" else scene.with_suffix(".json")
    stats=json.loads(report.read_text())
    bpy.ops.wm.open_mainfile(filepath=str(scene),use_scripts=False,load_ui=False)
    bpy.context.view_layer.update()
    assert not bpy.data.libraries and not bpy.data.texts
    assert check_scene()==stats["geometry"]
    compiler=Compiler(dest)
    walls,porch=Index(),Index()
    for b in read("buildings"):
        walls.add(b["p"],b["p"])
    for p in read("stoops")["obstacles"]+[r["p"] for r in read("frontage-collision")]:
        porch.add(p,p)
    seen,counts,palette=set(),Counter(),{}
    for o in sorted(bpy.context.scene.objects,key=lambda o:o.name):
        write_mesh(compiler,"joinery",o,False,palette)
        model=o.get("prototype")
        if not model:continue
        assert model.startswith("Street ")
        for v in o.data.vertices:
            key=(model,*(o.matrix_world@v.co))
            assert key not in seen,key
            seen.add(key)
            _,x,y,z=key
            box=[(x-.82,y-.82),(x+.82,y+.82)]
            if model=="Street Fireplace":
                assert any(inside(x,y,[p]) for p in walls.query(box)),key
            elif model[7:].split()[0] in ("Rail","Pier","Underpin","Pediment"):
                # The deck cornice is allowed to project past the post base.
                assert any(inside(x,y,[p]) or distance(x,y,p)<.281 for p in porch.query(box)),key
            else:
                clearance={"Street Lamp":.095,"Street Gable":.782}.get(model,.003)
                assert any(distance(x,y,p)<clearance for p in walls.query(box)),key
        counts[model[7:]]+=len(o.data.vertices)
    assert len(seen)==stats["geometry"]["instances"]
    assert stats["registeredParents"]>7000
    assert stats["applications"]["porchCount"]>3500
    assert stats["applications"]["northMainBays"]==7
    assert stats["applications"]["eastSideBays"]==5
    assert dict(counts)=={k:v for k,v in stats["applications"].items() if k[0].isupper()}
    assert not compiler.outlines and not compiler.special
    compiler.write()
    stream=json.loads((Path(dest)/"geometry.json").read_text())
    for tile in stream["tiles"].values():
        for layer in ("far","mid"):
            assert not tile.get(layer,{}).get("instances")
    size=sum(p.stat().st_size for p in Path(dest).glob("*.geo"))
    print("Checked",len(seen),"anchors and",len(counts),"models")
    print("Standalone .geo bytes",size)
    assert size<8*1024*1024


if __name__=="__main__":
    scene=ATLAS/"packs/canton/scenes/joinery.blend"
    if "--" in sys.argv:scene=Path(sys.argv[sys.argv.index("--")+1]).resolve()
    with TemporaryDirectory(prefix="joinery-") as dest:
        test(scene,dest)
