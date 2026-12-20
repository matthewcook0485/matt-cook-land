"""Bring the contributed exchange mesh into the city's editable 4.3.2 sources."""
from pathlib import Path
from hashlib import sha256
import bpy
from mathutils import Vector
from land import ROOT,ground

# WGS84 azimuthal equidistant projection of the contributor's two anchors.
SW=(-689.5198411554842,-42.16537883702392)
CENTER=(-673.3417157598038,-31.506503451452776)
PAINT={'Brick_Flemish':'954e3d','Concrete':'b1afa8','Limestone':'e7d8be',
       'Stucco_Buff':'ebdaa7','LeadedGlass_Diamond':'4c676d','Shingle_RedAsphalt':'903e36'}

def build():
    source=ROOT/'inputs/redcrest.glb'
    assert sha256(source.read_bytes()).hexdigest()=='48d9e1f78c485d459d771a3da4080d41093daaf93fe29d2bc53edb8c0b842a84'
    bpy.ops.import_scene.gltf(filepath=str(source.resolve()))
    sc=bpy.context.scene
    assert len(sc.objects)==368 and not bpy.data.texts[:] and not bpy.data.libraries[:]
    anchor=Vector((*SW,ground(*CENTER)))
    sc['stream_outline']='1946'
    sc['anchor']=anchor
    sc['source']='Redcrest | HABS IL-1209 | il0896 | Sebastian'
    sc['south']='Entry_Door faces W Elm Street'
    for o in sc.objects:
        assert o.type=='MESH' and not o.parent and not o.modifiers[:]
        # Tested in the imported Blender frame. On the supplied left roof
        # panels the high edge faced out. Reverse just their local Y pitches
        # and their right partners, leaving the main E-W ridge untouched.
        if o.name.startswith(('CrossGable_roof','Tower_Roof','Dormer_Roof')):
            rot=o.matrix_world.to_quaternion()
            assert abs(rot.y)>.25 and abs(rot.x)+abs(rot.z)<.001
            rot.y=-rot.y
            o.rotation_mode='QUATERNION'
            o.rotation_quaternion=rot
        if o.name.startswith('Brace_'):
            o.rotation_mode='XYZ'
            o.rotation_euler=(0,.58 if o.name.endswith('a') else -.58,0)
        # Move the window inserts and glazing bars beyond the solid backing.
        # The original panes stopped five millimetres inside the frame.
        suffix=next((k for k in ('_glass','_mull_h','_mull_v') if o.name.endswith(k)),None)
        if suffix and sc.objects.get(o.name[:-len(suffix)]+'_frame'):
            o.location += o.matrix_world.to_quaternion() @ Vector((0,-.025,0))
        o.location+=anchor
        o['outline_id']=1946
    for img in bpy.data.images:
        if img.packed_file:img.filepath='//'+img.name+'.png'
    for mat in bpy.data.materials:
        code=PAINT.get(mat.name.split('.')[0])
        if code:
            mat.diffuse_color=tuple((int(code[i:i+2],16)/255.)**2.2 for i in (0,2,4))+(1,)
    sc.objects['Floor1_Brick'].name='Outline 1946'
    bpy.context.view_layer.update()
    assert sc.objects['Entry_Door'].location.y < sc.objects['StairTower'].location.y - 10
    print('Redcrest anchor',list(anchor),'entry',list(sc.objects['Entry_Door'].location))
