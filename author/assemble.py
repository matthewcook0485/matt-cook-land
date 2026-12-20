"""Open the whole habitat, or one district, for art direction and inspection.

blender -b --factory-startup --python-exit-code 1 -P author/assemble.py -- canton center
The assembly is a disposable working copy. Edit source scenes for production.
"""
from pathlib import Path
import bpy, sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'author'))
from life_view import attach
args=sys.argv[sys.argv.index('--')+1:]
city=args[0]
which=args[1] if len(args)>1 else 'all'
folder=root/'cities'/city/'scenes'
out=root/'.cache'/(city+'-'+which+'.blend')
out.parent.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name=city.title()+' | '+which
scene.unit_settings.system='METRIC'
for path in sorted(folder.glob('*.blend')):
    key=path.stem
    if key.startswith('rooms_') or key=='nursery':continue
    if which!='all' and key.startswith(('life_','land_','buildings_')):
        if not key.endswith('_'+('+0_+0' if which=='center' else which)):continue
    group=bpy.data.collections.new(key)
    scene.collection.children.link(group)
    with bpy.data.libraries.load(str(path),link=False) as (src,dst):
        dst.collections=src.collections
    for collection in dst.collections:
        group.children.link(collection)
    print('Assembled',key,flush=True)
bpy.context.view_layer.update()
count=attach(folder)
bpy.context.scene.world=bpy.data.worlds.new('Atmosphere')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.clip_end=30000
            view.region_3d.view_distance=7500 if which=='all' else 120
            view.shading.color_type='MATERIAL'
            view.shading.show_cavity=True
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
print('Assembled',out,len(scene.objects),'editable objects and',count,'instances')
