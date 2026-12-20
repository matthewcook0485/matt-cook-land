"""Inspect district placement points as live instances in Blender 4.3.2.

From the repository root:
    blender cities/canton/scenes/life_+0_+0.blend --python author/life_view.py
No source is saved. Use Material Preview to see the cutouts. The compiler
reads the underlying placement attributes independently of viewport modifiers.
"""
from pathlib import Path

import bpy


def foliage(objects, image_path):
    uv = [(0,0), (1,0), (1,1), (0,1)]
    image = bpy.data.images.load(str(image_path.resolve()), check_existing=True)
    artists = set()
    for obj in objects:
        mesh = obj.data
        slots = [i for i, m in enumerate(mesh.materials) if m.name.startswith('leaves:')]
        if not slots:
            continue
        layer = mesh.uv_layers.get('Leaf corners') or mesh.uv_layers.new(name='Leaf corners')
        for poly in mesh.polygons:
            if poly.material_index in slots:
                for idx, pair in zip(poly.loop_indices,uv):
                    layer.data[idx].uv = pair
        artists.update(mesh.materials[i] for i in slots)
    for mat in artists:
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        bsdf = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
        pixels = nodes.new('ShaderNodeTexImage')
        pixels.location = (-730, 275)
        pixels.image = image
        color = nodes.new('ShaderNodeMixRGB')
        color.location = (-355, 265)
        color.blend_type = 'MULTIPLY'
        color.inputs[0].default_value = 1
        color.inputs[1].default_value = mat.diffuse_color
        mask = nodes.new('ShaderNodeMath')
        mask.operation = 'GREATER_THAN'
        mask.location = (-355, 45)
        mask.inputs[1].default_value = .38
        links.new(pixels.outputs['Color'], color.inputs[2])
        links.new(color.outputs[0], bsdf.inputs['Base Color'])
        links.new(pixels.outputs['Alpha'], mask.inputs[0])
        links.new(mask.outputs[0], bsdf.inputs['Alpha'])


def template(model):
    graph = bpy.data.node_groups.new('Place ' + model.name, 'GeometryNodeTree')
    for kind in ('INPUT','OUTPUT'):
        graph.interface.new_socket(name='Geometry', in_out=kind, socket_type='NodeSocketGeometry')

    def add(type_id, x, y):
        node = graph.nodes.new(type_id)
        node.location = (x,y)
        return node

    origin = add('NodeGroupInput',-340,420)
    source = add('GeometryNodeObjectInfo',-340,245)
    source.inputs['Object'].default_value = model
    place = add('GeometryNodeInstanceOnPoints',-85,425)
    result = add('NodeGroupOutput',205,425)
    scale = add('ShaderNodeCombineXYZ',-345,-260)
    turn = add('ShaderNodeCombineXYZ',-345,-83)
    link = graph.links.new
    link(origin.outputs['Geometry'],place.inputs['Points'])
    link(source.outputs['Geometry'],place.inputs['Instance'])
    for i, key in enumerate(('turn','sx','sy','sz')):
        attr = add('GeometryNodeInputNamedAttribute',-595,-70-i*160)
        attr.data_type = 'FLOAT'
        attr.inputs['Name'].default_value = key
        link(attr.outputs['Attribute'],scale.inputs[i-1] if i else turn.inputs['Z'])
    link(scale.outputs[0],place.inputs['Scale'])
    link(turn.outputs[0],place.inputs['Rotation'])
    link(place.outputs['Instances'],result.inputs['Geometry'])
    return graph


def attach(folder, objects=None):
    """Attach once to point meshes. folder contains the district source files."""
    objects = list(objects if objects is not None else bpy.context.scene.objects)
    points = [o for o in objects if 'prototype' in o and not o.modifiers.get('Show placements')]
    names = sorted({o['prototype'] for o in points})
    if not names:
        return 0
    with bpy.data.libraries.load(str((folder/'nursery.blend').resolve()), link=False) as (src, dst):
        if not set(names) <= set(src.objects):
            raise ValueError('Nursery missing ' + str(set(names)-set(src.objects)))
        dst.objects = names.copy()
    # The source meshes stay outside the view layer. Only their instances show.
    models = dict(zip(names,dst.objects))
    foliage([*models.values(),*(o for o in objects if o.name.startswith('Garden beds'))],
            folder.parent/'life.webp')
    graphs = {k:template(m) for k,m in models.items()}
    for obj in points:
        mod = obj.modifiers.new('Show placements','NODES')
        mod.node_group = graphs[obj['prototype']]
    bpy.context.view_layer.update()
    return sum(len(o.data.vertices) for o in points)


if __name__ == '__main__':
    print('Authored placements',attach(Path(bpy.data.filepath).parent))
