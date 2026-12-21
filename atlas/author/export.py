"""Read editable city scenes in Blender 5.3.1 and compile the static Atlas package."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import struct
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
ATLAS = HERE.parent
ROOT = ATLAS.parent
sys.path.insert(0, str(HERE))
from geometry import Compiler, CORNERS, PALETTE, babylon, geometry, key_at, store


def options():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--city", default="canton")
    p.add_argument("--dest", type=Path, default=ATLAS / ".cache/geometry")
    p.add_argument("--pilot", action="store_true", help="Compile only the central 25 tiles")
    p.add_argument("--flat", action="store_true", help="Single-tier geometry for a small fixture")
    p.add_argument("--no-shadows", action="store_true", help="Diagnostic geometry-only output")
    p.add_argument("--editable", action="store_true", help="Write migrated copies under atlas/.cache/editable/")
    p.add_argument("--classic-car", action="store_true", help="Use both original v22 vehicle scenes")
    args = p.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    if not re.fullmatch("[a-z][a-z0-9_-]*", args.city):
        p.error("Invalid city ID")
    args.dest = args.dest.resolve()
    return args


def read(seq, prop, width=1, dtype=np.int32):
    values = np.empty(len(seq) * width, dtype=dtype)
    seq.foreach_get(prop, values)
    return values.reshape(-1, width) if width > 1 else values


def color(slot):
    material = slot.material
    key = material.name.partition(":")[0].lower()
    if key not in PALETTE:
        raise ValueError("Use an Atlas material prefix: " + material.name)
    def srgb(v):
        return min(255, max(0, round(255*(v*12.92 if v <= .0031308 else 1.055*v**(1/2.4)-.055))))
    return (*map(srgb, material.diffuse_color[:3]), PALETTE.index(key))


def write_mesh(compiler, source, obj, flat, palette):
    mesh = obj.data
    transform = np.array(obj.matrix_world, dtype=np.float64)
    vertices = read(mesh.vertices, "co", 3, np.float32) @ transform[:3,:3].T + transform[:3,3]
    if not len(vertices) or not np.isfinite(vertices).all() or np.max(np.abs(vertices)) > 1e6:
        raise ValueError("Invalid vertices in " + obj.name)
    coords = babylon(vertices)
    if "prototype" in obj:
        if not np.allclose(transform[:3,:3], np.eye(3)):
            raise ValueError("Apply rotation and scale to placement attributes in " + obj.name)
        attrs = [read(mesh.attributes[k].data, "value", dtype=np.float32)
                 for k in ("sx", "sz", "sy", "turn")]
        compiler.place(obj["prototype"], np.column_stack([coords, *attrs]).astype("<f4"))
        return
    tri = mesh.loop_triangles
    if not len(tri):
        raise ValueError("Empty mesh " + obj.name)
    table = []
    for slot in obj.material_slots:
        if slot.material not in palette:
            palette[slot.material] = color(slot)
        table.append(palette[slot.material])
    if not table:
        raise ValueError("Missing material " + obj.name)
    paint = np.asarray(table, dtype=np.uint8)[read(tri, "material_index")]
    polygons = read(tri, "polygon_index")
    leaves = paint[:, 3] == 12
    if leaves.any():
        # Each leaf quad preserves its Blender loop order, including the diagonal.
        loops = read(tri, "loops", 3)[leaves]
        uv = loops - read(mesh.polygons, "loop_start")[polygons[leaves], None]
        if not np.all((0 <= uv) & (uv < 4)):
            raise ValueError("Foliage must be made of quads in " + obj.name)
        paint[leaves, 3] = 128 + uv @ CORNERS
    model = obj.get("model") or (obj.name if source == "nursery" else None)
    special = {"habitat":"shell", "rooms_car":"car", "rooms_cockpit":"cockpit"}.get(source)
    xyz = coords[read(tri, "vertices", 3)]
    faces, tier = geometry(xyz, paint, polygons, flat=flat or special or model,
                           terrain=obj.name.startswith(("Terrain ", "Water ")),
                           panes=not (model or special))
    compiler.degenerate += len(paint) - len(faces)
    if not len(faces):
        raise ValueError("No visible triangles in " + obj.name)
    if obj.name.startswith("Outline "):
        ident = obj.name.split()[1].partition(".")[0]
        x, y, _ = (vertices.max(axis=0) + vertices.min(axis=0)) * .5
        compiler.outline(ident, key_at(x, y))
    if model:
        if not re.fullmatch("[A-Za-z][A-Za-z0-9 _.-]*", model):
            raise ValueError("Invalid prototype name " + model)
        compiler.models[model].append(faces)
    elif special:
        compiler.special[special].append(faces)
    else:
        compiler.append(faces, tier)


def write_detail(compiler, scene):
    # Textured landmarks retain authored UVs and packed PBR images. Translate
    # in memory only. The writer never modifies an input file on disk.
    ident = str(scene["stream_outline"])
    anchor = Vector(scene["anchor"])
    key = key_at(*anchor[:2])
    compiler.outline(ident, key)
    objects = [o for o in scene.objects if o.type == "MESH" and not o.hide_render]
    expected = sum(len(o.data.loop_triangles) for o in objects)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        if obj.modifiers or obj.parent:
            raise ValueError("Apply modifiers and transforms on textured landmarks first")
        matrix = Matrix.Translation(-anchor) @ obj.matrix_world
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        obj.data.transform(matrix)
        if matrix.to_3x3().determinant() < 0:
            obj.data.flip_normals()
        obj.matrix_world = Matrix.Identity(4)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = scene.objects["Outline " + ident]
    bpy.context.view_layer.update()
    if len(objects) > 1:
        bpy.ops.object.join()
    with tempfile.TemporaryDirectory() as tmp:
        target = Path(tmp) / "landmark.glb"
        bpy.ops.export_scene.gltf(filepath=str(target), export_format="GLB", use_selection=True,
                                  export_yup=True, export_materials="EXPORT", export_texcoords=True,
                                  export_normals=True, export_animations=False, export_extras=False,
                                  export_draco_mesh_compression_enable=False, export_image_format="AUTO")
        payload = target.read_bytes()
    length = struct.unpack_from("<I", payload, 12)[0]
    doc = json.loads(payload[20:20+length])
    count = sum(doc["accessors"][p["indices"]]["count"] // 3 for m in doc["meshes"] for p in m["primitives"])
    if count != expected or any("uri" in ref for ref in doc.get("images", []) + doc["buffers"]):
        raise ValueError("Incomplete textured landmark " + ident)
    compiler.details.append({**store(compiler.dest, payload, ".glb"), "id":ident, "tile":key,
                             "anchor":list(anchor), "triangles":count})


def inputs(city, classic_car=False):
    paths = {}
    # Only curated static scenes. No import of third-party handoff packages.
    pack = ATLAS / "packs" / city
    sources = [pack / "scenes"]
    if city == "canton":
        sources.insert(0, ROOT / "cities/canton/scenes")
    for folder in sources:
        for path in sorted(folder.glob("*.blend")):
            if path.stem in paths:
                raise ValueError("Use overrides/ to replace " + path.name)
            paths[path.stem] = path
    for path in sorted((pack / "overrides").glob("*.blend")):
        if classic_car and city == "canton" and path.stem in {"rooms_car", "rooms_cockpit"}:
            continue
        if path.stem not in paths:
            raise ValueError("No source for override " + path.name)
        paths[path.stem] = path
    if not paths:
        raise ValueError("No saved scenes for " + city)
    return paths


def edit_copy(city, source):
    target = ATLAS / ".cache/editable" / city / source.name
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        raise FileExistsError(f"Refusing to overwrite an editable copy: {target}")
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene["atlas_source"] = str(source.relative_to(ROOT))
    scene["atlas_source_sha256"] = sha256(source.read_bytes()).hexdigest()
    bpy.ops.wm.save_as_mainfile(filepath=str(target), copy=True, compress=True)


def run(args):
    if bpy.app.version != (5, 3, 1):
        raise RuntimeError("Use the pinned official Blender 5.3.1 build")
    if bpy.context.preferences.filepaths.use_scripts_auto_execute:
        raise RuntimeError("Disable auto-execution with -Y")
    compiler = Compiler(args.dest, pilot=args.pilot)
    for name, source in sorted(inputs(args.city, args.classic_car).items()):
        if name.startswith("rooms_") and name not in {"rooms_car","rooms_cockpit"}:
            raise ValueError("Interiors are excluded from this exporter")
        if args.pilot and re.match(r"^(land|life|buildings)_[+-]\d+_[+-]\d+$", name):
            if not name.endswith("_+0_+0"):
                continue
        bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
        scene = bpy.context.scene
        bpy.context.view_layer.update()
        if bpy.data.libraries or bpy.data.texts or any(
            "mcl_tag" in o or "mcl_lod" in o or o.name.startswith("Room ") for o in scene.objects):
            raise ValueError("Only self-contained, admitted exterior scenes: " + name)
        compiler.sources[str(source.relative_to(ROOT))] = sha256(source.read_bytes()).hexdigest()
        if args.editable:
            edit_copy(args.city, source)
        if "stream_outline" in scene:
            write_detail(compiler, scene)
            continue
        palette = {}
        graph = bpy.context.evaluated_depsgraph_get()
        for obj in sorted(scene.objects, key=lambda o: o.name):
            if obj.type == "MESH" and not obj.hide_render:
                write_mesh(compiler, name, obj.evaluated_get(graph) if obj.modifiers else obj,
                           args.flat, palette)
    if args.city == "canton" and not args.pilot:
        buildings = ROOT / "cities/canton"
        expected = {str(item["id"]) for name in ("buildings","additions")
                    for item in json.loads((buildings / (name+".json")).read_text())}
        if expected != compiler.outlines.keys():
            raise ValueError("Unresolved Canton outlines: " + str(expected ^ compiler.outlines.keys()))
    compiler.write()
    if not args.no_shadows:
        from geometry_sun import bake_shadows
        bake_shadows(args.dest, ATLAS / "packs/canton/crown.webp")


if __name__ == "__main__":
    run(options())
