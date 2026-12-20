"""Build one inspection file with local meshes and packed foliage.

Use the original district scenes as production sources. Reconstructing mesh
datablocks from the saved arrays avoids thousands of duplicate palette slots
when joining independently authored districts into a single Blender scene.
"""
from pathlib import Path
import bpy, sys, numpy as np
from mathutils import Euler
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'author'))
from life_view import attach
from bake import get
args=sys.argv[sys.argv.index('--')+1:]
city=args[0]
which=args[1] if len(args)>1 else 'all'
folder=root/'cities'/city/'scenes'
out=Path(args[2]).resolve() if len(args)>2 else root/'.cache'/(city+'-'+which+'.blend')
out.parent.mkdir(exist_ok=True)

def values(o):
    data=o.data
    props={k:v.to_list() if hasattr(v,'to_list') else v for k,v in o.items() if isinstance(v,(str,float,int)) or hasattr(v,'to_list')}
    attrs={s.name:get(s.data,'value',1) for s in data.attributes if s.domain=='POINT' and s.data_type=='FLOAT' and s.name in {'sx','sy','sz','turn'}}
    materials=[(s.name,tuple(s.diffuse_color)) for s in data.materials]
    return o.name,props,np.array(o.matrix_world).tolist(),materials,attrs,get(data.vertices,'co',3),get(data.loops,'vertex_index',1,np.int32),get(data.polygons,'loop_start',1,np.int32),get(data.polygons,'material_index',1,np.int32)

def rebuild(group,record):
    name,props,matrix,materials,attrs,v,idx,loops,slots=record
    mesh=bpy.data.meshes.new(name)
    mesh.vertices.add(len(v))
    mesh.vertices.foreach_set('co',v.ravel())
    for label,rgba in materials:
        mat=bpy.data.materials.get(label)
        if mat is None:
            mat=bpy.data.materials.new(label)
            mat.diffuse_color=rgba
        mesh.materials.append(mat)
    for key,attr in attrs.items():
        mesh.attributes.new(key,'FLOAT','POINT').data.foreach_set('value',attr)
    if len(loops):
        mesh.loops.add(len(idx));mesh.loops.foreach_set('vertex_index',idx)
        mesh.polygons.add(len(loops));mesh.polygons.foreach_set('loop_start',loops)
        mesh.polygons.foreach_set('material_index',slots)
    mesh.update(calc_edges=True)
    obj=bpy.data.objects.new(name,mesh)
    group.objects.link(obj)
    obj.matrix_world=matrix
    if name.startswith('Shell') and 'panes' in name:obj.display_type='WIRE'
    for k,val in props.items():obj[k]=val

data={}
detailed=[]
for path in sorted(folder.glob('*.blend')):
    key=path.stem
    if key.startswith('rooms_') or key=='nursery':continue
    if which!='all' and key.startswith(('life_','land_','buildings_')):
        if not key.endswith('_'+('+0_+0' if which=='center' else which)):continue
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    bpy.context.view_layer.update()
    if 'stream_outline' in bpy.context.scene:
        detailed.append(path)
        continue
    data[key]=[values(o) for o in bpy.context.scene.objects if o.type=='MESH' and not o.hide_render]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name=city.title()+' | '+which
scene.unit_settings.system='METRIC'
groups=[]
for key,objects in data.items():
    group=bpy.data.collections.new(key)
    for rec in objects:rebuild(group,rec)
    groups.append(group)
    print('Assembled',key,flush=True)
for group in groups:scene.collection.children.link(group)
bpy.context.view_layer.update()
count=attach(folder)
from refresh_detail import append
for path in detailed:append(scene,path)
scene.world=bpy.data.worlds.new('Atmosphere')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.clip_end=30000
            view.region_3d.view_distance=210 if which=='all' else 120
            view.region_3d.view_rotation=Euler((.96,0.,-.36)).to_quaternion()
            view.overlay.show_floor=False
            view.overlay.show_axis_x=False
            view.overlay.show_axis_y=False
            view.shading.color_type='MATERIAL'
            view.shading.show_cavity=True
bpy.ops.file.pack_all()
for image in bpy.data.images:
    if image.packed_file: image.filepath='//'+image.name
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
print('Assembled',out,len(scene.objects),'editable objects and',count,'instances')
