"""Regenerate the exterior detail passes in a NEW directory, preserving saved edits.

blender -b -Y --factory-startup --python-exit-code 1 -P atlas/author/streets.py -- --output /tmp/street-study
"""
from collections import Counter
from pathlib import Path
import argparse
import json
import sys

import bpy

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[1] / "author")]
from land import ROOT


def read(name):
    return json.loads((ROOT / (name + ".json")).read_text())


def new_scene(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = name
    scene.unit_settings.system = "METRIC"
    scene["frame"] = "Canton local m, east north up, 3DEP minus 200 m"
    scene["authorship"] = "Fictional exterior accents. No address or parcel data."
    scene["recipe"] = "atlas/author/streets.py"
    scene["reference"] = "45363540f25ca6e1d8ea65db3f2b2f4953e9b3d4"


def check_scene():
    counts, instances, models = Counter(), Counter(), {}
    for o in bpy.context.scene.objects:
        if o.type != "MESH" or o.hide_render:
            raise ValueError(o.name)
        m = o.data
        if "prototype" in o:
            assert not m.polygons
            instances[o["prototype"]] += len(m.vertices)
            for key in ["sx", "sy", "sz", "turn"]:
                assert len(m.attributes[key].data) == len(m.vertices)
            continue
        assert m.polygons and len(m.materials) > 0
        tris = len(m.loop_triangles)
        if "model" in o:
            assert o["model"] not in models
            models[o["model"]] = tris
        else:
            counts["staticTriangles"] += tris
        counts["meshObjects"] += 1
    assert instances.keys() == models.keys(), (instances.keys(), models.keys())
    counts["prototypes"] = len(models)
    counts["prototypeTriangles"] = sum(models.values())
    counts["instances"] = sum(instances.values())
    counts["fullInstanceTriangles"] = sum(n * models[key] for key, n in instances.items())
    return dict(counts)


def run():
    if bpy.app.version != (5, 3, 1) or bpy.context.preferences.filepaths.use_scripts_auto_execute:
        raise RuntimeError("Run with Blender 5.3.1 and --disable-autoexec")
    p = argparse.ArgumentParser()
    p.add_argument("--output", type=Path, required=True)
    p.add_argument("--layer", choices=["town", "homes"])
    p.add_argument("--verify", action="store_true", help="Reopen and check generated scene(s)")
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if out == (ROOT / "scenes").resolve():
        raise ValueError("Choose a separate work directory")
    for layer in ["town", "homes"]:
        if args.layer and layer != args.layer:
            continue
        dest = out / ("streets_" + layer + ".blend")
        if args.verify:
            bpy.ops.wm.open_mainfile(filepath=str(dest), use_scripts=False, load_ui=False)
            print("Checked", dest, check_scene(), flush=True)
            continue
        outputs = [dest, dest.with_suffix(".json")]
        if layer == "town":
            outputs.append(out / "street-obstacles.json")
        for path in outputs:
            if path.exists():
                raise FileExistsError(f"{path} exists. Use a new directory and review saved edits before replacing.")
        if layer == "town":
            from streets_square import town
            new_scene("Canton | Main, Elm and Fourth")
            report = town(read)
        else:
            from streets_homes import homes
            report = homes(read, new_scene)
        if layer == "town":
            (out / "street-obstacles.json").write_text(json.dumps(report.pop("obstacles")) + "\n")
        totals = check_scene()
        report["geometry"] = totals
        bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
        (out / (dest.stem + ".json")).write_text(json.dumps(report, indent=2, sort_keys=True) + "\n")
        print("Saved", dest, totals, flush=True)


if __name__ == "__main__":
    run()
