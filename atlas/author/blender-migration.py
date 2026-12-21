"""Run in 4.3.2 and then in 5.3.1 against the same empty staging directory."""
import bpy, json, struct, sys
import numpy as np
from pathlib import Path
from hashlib import sha256

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(HERE))
from export import Compiler,write_detail

out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
old=bpy.app.version==(4,3,2)
assert old or (bpy.app.version==(5,3,1) and bpy.app.version_cycle=='release')
assert not bpy.context.preferences.filepaths.use_scripts_auto_execute
dest=out/('baseline' if old else 'migration')
dest.mkdir(parents=True,exist_ok=False)
report={'blender':bpy.app.version_string,'build':bpy.app.build_hash.decode()}

def open_scene(path):
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    bpy.context.view_layer.update()
    assert not bpy.data.libraries and not bpy.data.texts
    assert all(i.packed_file for i in bpy.data.images)
    return bpy.context.scene

def snap(scene):
    points=[]
    slots={}
    mods=[]
    anchors={}
    tris=0
    for o in sorted(scene.objects,key=lambda o:o.name):
        if o.hide_render:continue
        anchors[o.name]=[round(x,5) for x in o.matrix_world.translation]
        if o.type!='MESH': continue
        points.extend(tuple(o.matrix_world @ v.co) for v in o.data.vertices)
        mats=[m.name for m in o.data.materials]
        tris+=len(o.data.loop_triangles)
        slots[o.name]=[mats,[f.material_index for f in o.data.polygons]]
        mods.extend((o.name,m.type) for m in o.modifiers)
    def digest(item):return sha256(json.dumps(item,sort_keys=True).encode()).hexdigest()
    return dict(bounds=np.round([np.min(points,axis=0),np.max(points,axis=0)],5).tolist(),
                origins=digest(anchors),objects=len(anchors),vertices=len(points),triangles=tris,
                assignments=digest(slots),mesh_count=len(slots),modifiers=digest(mods),modifier_count=len(mods),
                actions={a.name:[round(x,5) for x in a.frame_range] for a in bpy.data.actions},
                packed_images=len(bpy.data.images))

def glb(path):
    data=path.read_bytes()
    assert data[:4]==b'glTF'
    size=struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:20+size])
    assert all('uri' not in o for o in doc.get('images',[])+doc['buffers'])
    tris={}
    positions=[]
    for m in doc['meshes']:
        for p in m['primitives']:
            mat=doc['materials'][p['material']]['name']
            tris[mat]=tris.get(mat,0)+doc['accessors'][p['indices']]['count']//3
            positions.append(doc['accessors'][p['attributes']['POSITION']])
    generator=doc['asset'].pop('generator')
    normalized=json.dumps(doc,sort_keys=True,separators=(',',':')).encode()+data[20+size:]
    return dict(sha256=sha256(data).hexdigest(),generator=generator,content_sha256=sha256(normalized).hexdigest(),triangles=sum(tris.values()),triangles_by_material=tris,
                bounds=np.round([np.min([p['min'] for p in positions],0),np.max([p['max'] for p in positions],0)],5).tolist(),
                embedded_images=len(doc.get('images',[])),skins=len(doc.get('skins',[])),
                animation=sorted(a['name'] for a in doc.get('animations',[])))

landmark=ROOT/'cities/canton/scenes/redcrest.blend'
avatar=ROOT/'src/matt.glb'
report['source']={p.name:sha256(p.read_bytes()).hexdigest() for p in (landmark,avatar)}
assert report['source']=={'redcrest.blend':'e1846ef58c1815a0a5d9a3b7aa87ba599fc160e162084b50b9268c914e70bf5c',
                          'matt.glb':'20efb438be1026029613fee88b188c096b7a89321ae32601ae1384c4611a9b11'}
scene=open_scene(landmark)
if not old:
    copy=dest/landmark.name
    bpy.ops.wm.save_as_mainfile(filepath=str(copy),compress=True,copy=True)
    scene=open_scene(copy)
report['landmark']=dict(**snap(scene),anchor=list(scene['anchor']),entry=list(scene.objects['Entry_Door'].matrix_world.translation))
if old:
    sys.path.insert(0,str(ROOT/'author'))
    from details import export
    record=export(scene,'redcrest',dest)
else:
    compiler=Compiler(dest)
    write_detail(compiler,scene)
    record=compiler.details[0]
report['runtime']=glb(dest/record['file'])
assert report['runtime']['triangles']==report['landmark']['triangles']==4465
assert len(report['runtime']['triangles_by_material'])==12
assert report['runtime']['embedded_images']==6
rig=out/'baseline'/'matt.blend'
if old:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Original GLB uses 1/30-second samples. Preserve integer key boundaries.
    bpy.context.scene.render.fps=30
    bpy.ops.import_scene.gltf(filepath=str(avatar),import_pack_images=True)
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    scene['approved_source_sha256']=report['source']['matt.glb']
    scene['asset_id']='shared:character:matt'
    scene['revision']=1
    for shape in {b.custom_shape for b in scene.objects['Matt'].pose.bones if b.custom_shape}:
        shape.hide_render=True
    bpy.ops.wm.save_as_mainfile(filepath=str(rig),compress=True,relative_remap=False)
    scene=open_scene(rig)
else:
    scene=open_scene(rig)
    copy=dest/rig.name
    bpy.ops.wm.save_as_mainfile(filepath=str(copy),compress=True,relative_remap=False)
    scene=open_scene(copy)
report['character']=snap(scene)
report['character']['fps']=scene.render.fps
assert scene.render.fps==30
armature=scene.objects['Matt']
report['character']['tracks']=sorted(t.name for t in armature.animation_data.nla_tracks)
report['character']['joints']=len(armature.data.bones)
report['approved_runtime']=glb(avatar)
assert report['approved_runtime']['animation']==report['character']['tracks']==['Idle','Run','Walk']
assert report['approved_runtime']['triangles']==report['character']['triangles']
# Compare joint transforms on each action at five normalized times.
poses={}
for action in bpy.data.actions:
    name=action.name
    armature.animation_data.action=action
    samples=[]
    for frame in np.linspace(*action.frame_range,5):
        scene.frame_set(int(frame),subframe=float(frame%1))
        samples.append({b.name:np.array(b.matrix).tolist() for b in armature.pose.bones})
    assert len(set(map(str,samples)))>1
    poses[name]=samples
(dest/'poses.json').write_text(json.dumps(poses,sort_keys=True))
(dest/'report.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
if not old:
    before=json.loads((out/'baseline'/'report.json').read_text())
    original=json.loads((out/'baseline'/'poses.json').read_text())
    delta=max(float(np.abs(np.array(sample[bone])-original[name][i][bone]).max())
              for name,samples in poses.items() for i,sample in enumerate(samples) for bone in sample)
    print('Maximum sampled joint-matrix delta',delta)
    for name in ('landmark','character','approved_runtime','runtime'):
        for k,v in report[name].items():
            if k in ('sha256','generator'):continue
            ref=before[name][k]
            if v!=ref:print('Difference',name,k,v,ref)
            if k=='bounds':assert np.max(np.abs(np.array(v)-ref))<.0001
            else:assert v==ref,(name,k)
    assert delta<.0001
    (out/'comparison.json').write_text(json.dumps(dict(baseline=before,migrated=report,max_joint_matrix_delta=delta),indent=2,sort_keys=True)+'\n')
    print('Blender comparison passed.')
