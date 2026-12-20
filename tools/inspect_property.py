"""Run only via validate_property.py in a clean Blender 4.3.2 process."""
from pathlib import Path
import hashlib
import json
import math
import sys

import bpy


def check(condition,message):
    if not condition:
        raise ValueError(message)


def inspect(m,tol,source):
    scene=bpy.context.scene
    check(len(bpy.data.scenes)==1 and not bpy.data.libraries and not bpy.data.texts and
          not bpy.data.actions and not bpy.data.sounds and not bpy.data.movieclips,
          'non-static source, linked data or embedded code')
    for item in bpy.data.user_map():
        animation=getattr(item,'animation_data',None)
        check(not animation or not animation.drivers,'drivers forbidden')
        nodes=getattr(item,'nodes',[])
        check(not any(n.type=='SCRIPT' for n in nodes),'script node forbidden')
    if source:
        check(scene.unit_settings.system=='METRIC' and scene.unit_settings.scale_length==1,
              'source must use metres')
        check(not any(bpy.path.abspath(path)==path and path for path in bpy.utils.blend_paths()
                      if not path.startswith('//')),'absolute dependency')
    textures=0
    for img in bpy.data.images:
        if img.type in ('RENDER_RESULT','COMPOSITING'):
            continue
        check(img.packed_file and img.source=='FILE','texture must be packed')
        check(not img.filepath or img.filepath.startswith('//') and '..' not in img.filepath.split('/'),
              'texture must be relative')
        textures+=1
    elements={v['id']:v for v in m['elements']}
    anchors={v['id']:v for v in m['anchors']}
    wanted=set(elements)|set(anchors)
    check({o.name for o in scene.objects}==wanted=={o.name for o in bpy.data.objects},
          'missing, hidden or undeclared objects')
    check(set(bpy.data.meshes)=={o.data for o in scene.objects if o.type=='MESH'},
          'unreferenced mesh')
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    lods={'near':0,'far':0}
    results={}
    total=0
    materials=set()
    visible=[]
    def aligned(a,b):
        return math.dist(a,b)<=tol
    for obj in scene.objects:
        check(not obj.constraints and not obj.hide_render and not obj.hide_viewport and
              not obj.hide_get() and not obj.instance_collection and obj.instance_type=='NONE',
              'uninspectable object or instance')
        if obj.name in anchors:
            check(obj.type=='EMPTY' and obj.parent is None and obj.data is None,'anchor must be an empty')
            pos=[a+b for a,b in zip(obj.matrix_world.translation,m['origin'])]
            check(aligned(pos,anchors[obj.name]['game']),'misplaced labeled anchor')
            continue
        e=elements[obj.name]
        check(obj.type=='MESH' and obj.get('mcl_tag')==e['tag'] and
              obj.get('mcl_lod','')==(e['lod'] or ''),'incorrect mesh tag or LOD')
        check(not obj.data.shape_keys and all(mod.show_render==mod.show_viewport and
              mod.type in {'BEVEL','SOLIDIFY','MIRROR','ARRAY','SUBSURF','TRIANGULATE','WEIGHTED_NORMAL'}
              for mod in obj.modifiers),'unsupported modifier or differing render state')
        evaluated=obj.evaluated_get(graph)
        mesh=evaluated.to_mesh()
        mesh.calc_loop_triangles()
        check(len(mesh.loop_triangles)>0,'empty mesh')
        mat=evaluated.matrix_world
        points=[tuple(a+b for a,b in zip(mat@v.co,m['origin'])) for v in mesh.vertices]
        check(all(math.isfinite(x) for v in points for x in v),'non-finite mesh')
        used=set()
        triangles=[]
        for tri in mesh.loop_triangles:
            indices=tri.vertices[:]
            used.update(indices)
            a,b,c=[mat@mesh.vertices[i].co for i in indices]
            check((b-a).cross(c-a).length>1e-10,'degenerate triangle')
            # Quantize only for interchange stability, keep winding significant.
            p=[tuple(round(x*10000) for x in points[i]) for i in indices]
            triangles.append(min(tuple(p[i:]+p[:i]) for i in range(3)))
            if mesh.materials:
                material=mesh.materials[tri.material_index]
                check(material is not None,'empty material slot')
                materials.add(material.name)
        check(len(used)==len(points) and not any(edge.is_loose for edge in mesh.edges),'loose geometry')
        n=len(triangles)
        total+=n
        if e['lod']:
            lods[e['lod']]+=n
            visible.extend(points)
        for control in m['seams']+m['ground']:
            if control['element']==obj.name:
                check(any(aligned(v,control['game']) for v in points),'mesh misses ground or seam point')
        for d in m['doorways']:
            if d['trigger']==obj.name:
                check(all(min(col)-tol<=x<=max(col)+tol for x,col in zip(d['outside'],zip(*points))),
                      'door approach outside trigger')
        if e['tag']=='collision':
            lo,hi=next(r['bounds'] for r in m['collision'] if r['id']==obj.name)
            corners=set()
            facecounts={}
            for v in points:
                side=tuple(int(abs(v[i]-hi[i])<abs(v[i]-lo[i])) for i in range(3))
                check(aligned(v,[(lo,hi)[s][i] for i,s in enumerate(side)]),'collision proxy mismatch')
                corners.add(side)
            for tri in mesh.loop_triangles:
                vertices=[points[i] for i in tri.vertices]
                sides=[(i,s) for i in range(3) for s in [0,1]
                       if all(abs(v[i]-(lo,hi)[s][i])<=tol for v in vertices)]
                check(len(sides)==1,'non-box collision triangle')
                facecounts[sides[0]]=facecounts.get(sides[0],0)+1
            check(n==12 and len(corners)==8 and len(facecounts)==6 and set(facecounts.values())=={2},
                  'collision must be a closed box')
        results[obj.name]=hashlib.sha256(repr(sorted(triangles)).encode()).hexdigest()
        evaluated.to_mesh_clear()
    measured=[[op(c) for c in zip(*visible)] for op in (min,max)]
    check(all(aligned(a,b) for a,b in zip(m['bounds'],measured)),'visible geometry bounds differ')
    counts=dict(triangles=total,materials=len(materials),textures=textures)
    check(counts==m['counts'],'triangle, material or texture count mismatch')
    check(lods=={v['id']:v['triangles'] for v in m['lods']},'LOD counts differ')
    return results,dict(counts=counts,lods=lods,bounds=measured)


def run():
    check(bpy.app.version==(4,3,2),'requires Blender 4.3.2')
    check(not bpy.context.preferences.filepaths.use_scripts_auto_execute,'auto-execution must be disabled')
    tol=float(sys.argv[-1])
    manifest=json.loads(Path('manifest.json').read_text())
    bpy.ops.wm.open_mainfile(filepath=str(Path('source.blend').resolve()),use_scripts=False,load_ui=False)
    check(bpy.context.blend_data.version[:2]==(4,3),'source saved outside Blender 4.3')
    before,original=inspect(manifest,tol,True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(Path('exchange.glb').resolve()),import_pack_images=True)
    after,exchange=inspect(manifest,tol,False)
    check(before==after,'GLB triangles disagree with evaluated source')
    return dict(blender='4.3.2',source=original,exchange=exchange,matched_meshes=len(after))


if __name__=='__main__':
    try:
        result=run()
    except Exception as err:
        Path('inspection.json').write_text(json.dumps({'failure':str(err) if isinstance(err,ValueError)
                                                      else type(err).__name__}))
        raise
    Path('inspection.json').write_text(json.dumps(result))
