"""Export a self-contained textured static building from its saved Blender scene."""
from hashlib import sha256
from mathutils import Vector,Matrix
import bpy, json, struct
from kit import cell

def export(scene,stem,dest):
    ident=str(scene['stream_outline'])
    anchor=Vector(scene['anchor'])
    root=scene.objects['Outline '+ident]
    meshes=[o for o in scene.objects if o.type=='MESH' and not o.hide_render]
    # Bake the world matrix exactly once. Keep small local positions for WebGL.
    # The join and transform changes exist only during export.
    bpy.ops.object.select_all(action='DESELECT')
    before=0
    for o in meshes:
        if o.modifiers[:]:raise ValueError('Apply modifiers before handing off '+o.name)
        matrix=Matrix.Translation(-anchor) @ o.matrix_world
        if o.data.users>1:o.data=o.data.copy()
        o.data.transform(matrix)
        if matrix.to_3x3().determinant()<0:o.data.flip_normals()
        before+=len(o.data.loop_triangles)
    for o in meshes:
        o.parent=None
        o.matrix_world=Matrix.Identity(4)
        o.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.context.view_layer.update()
    if len(meshes)>1:bpy.ops.object.join()
    file=dest/(stem+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(file.resolve()),export_format='GLB',
        use_selection=True,export_yup=True,export_apply=False,
        export_texcoords=True,export_normals=True,export_materials='EXPORT',
        export_animations=False,export_draco_mesh_compression_enable=False,
        export_image_format='AUTO',export_extras=False)
    blob=file.read_bytes()
    data=json.loads(blob[20:20+struct.unpack('<I',blob[12:16])[0]])
    assert not any('uri' in item for item in data.get('images',[])+data['buffers'])
    tris=sum(data['accessors'][p['indices']]['count']//3 for m in data['meshes'] for p in m['primitives'])
    if tris!=before:raise ValueError((stem,before,tris))
    name=stem+'-'+sha256(blob).hexdigest()[:12]+'.glb'
    file.replace(dest/name)
    i,j=cell(anchor.x,anchor.y)
    print('Textured scene',stem,'faces',tris,'Y-up GLB',name)
    return dict(id=ident,file=name,source=stem,tile=f'{i}_{j}',anchor=list(anchor),
                triangles=tris,bytes=len(blob))
