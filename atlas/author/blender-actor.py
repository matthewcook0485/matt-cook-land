"""Export a working character copy to a staging GLB without touching the approved asset."""
from pathlib import Path
from hashlib import sha256
import json,sys
import bpy

def check(valid,message):
    if not valid:raise ValueError(message)

def read_glb(path):
    raw=path.read_bytes()
    check(raw[:4]==b'glTF' and int.from_bytes(raw[8:12],'little')==len(raw),'Bad GLB header')
    doc=json.loads(raw[20:20+int.from_bytes(raw[12:16],'little')])
    check(not any('uri' in b for b in doc['buffers']+doc['images']),'External resources')
    check(len(doc['skins'])==1,'One shared skin required')
    joints=sorted(doc['nodes'][i]['name'] for i in doc['skins'][0]['joints'])
    animation={}
    for a in doc['animations']:
        check(a['name'] not in animation,'Duplicate track')
        ranges=[doc['accessors'][s['input']] for s in a['samplers']]
        animation[a['name']]=[min(s['min'][0] for s in ranges),max(s['max'][0] for s in ranges)]
    materials={}
    for m in doc['meshes']:
        for p in m['primitives']:
            check({'POSITION','JOINTS_0','WEIGHTS_0'}<=p['attributes'].keys(),'Unskinned mesh')
            mat=doc['materials'][p['material']]['name']
            materials[mat]=materials.get(mat,0)+doc['accessors'][p['indices']]['count']//3
    return dict(joints=joints,animation=animation,materials=materials,images=len(doc['images']))

def export(source,target):
    check(bpy.app.version==(5,3,1) and bpy.app.version_cycle=='release','Need Blender 5.3.1 release')
    check(not bpy.context.preferences.filepaths.use_scripts_auto_execute,'Disable auto-execution')
    check(source.suffix=='.blend' and target.suffix=='.glb' and not target.exists(),'Use a new staging GLB')
    bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False,use_scripts=False)
    check(not bpy.data.libraries and not bpy.data.texts and all(i.packed_file for i in bpy.data.images),'Use a packed rig')
    scene=bpy.context.scene
    check(scene.render.fps==30 and scene.render.fps_base==1,'Keep 30 fps for the authored action boundaries')
    bpy.ops.object.select_all(action='DESELECT')
    for obj in scene.objects:
        if not obj.hide_render and obj.type in ('ARMATURE','MESH'):obj.select_set(True)
    bpy.context.view_layer.objects.active=scene.objects['Matt']
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
        export_animations=True,export_animation_mode='NLA_TRACKS',export_yup=True,
        export_frame_range=False,export_force_sampling=True,export_optimize_animation_size=False,
        export_skins=True,export_normals=True,export_draco_mesh_compression_enable=False,export_materials='EXPORT')
    check(target.is_file(),'No GLB produced')
    actual=read_glb(target)
    original=read_glb(Path(__file__).resolve().parents[2]/'src/matt.glb')
    check(actual['animation']==original['animation'] and actual['joints']==original['joints'],'Track or rig change requires review')
    if source==(Path(__file__).resolve().parent/'character/matt.blend'):
        check(actual==original,'Approved character material or image inventory changed')
    print(json.dumps(dict(sha256=sha256(target.read_bytes()).hexdigest(),**actual)))

if __name__=='__main__':
    source,target=sys.argv[sys.argv.index('--')+1:]
    export(Path(source).resolve(),Path(target).resolve())
