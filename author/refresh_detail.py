"""Append a saved detailed scene to a generated assembly, replacing its outline."""
from pathlib import Path
import bpy,sys

def append(scene,path,replace=None):
    name=path.stem
    if replace:
        # The separate district source and all source models stay intact.
        prior=bpy.data.collections.get(name)
        if prior:
            bpy.data.batch_remove(ids=[*prior.objects,prior])
        old=scene.objects.get('Outline '+replace)
        if old:bpy.data.objects.remove(old,do_unlink=True)
    with bpy.data.libraries.load(str(path.resolve()),link=False) as (src,dst):
        dst.objects=list(src.objects)
    group=bpy.data.collections.new(name)
    for o in dst.objects:group.objects.link(o)
    scene.collection.children.link(group)
    print('Detailed collection',name,len(group.objects))

if __name__=='__main__':
    src,ident,dest=sys.argv[sys.argv.index('--')+1:]
    append(bpy.context.scene,Path(src),ident)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(dest).resolve()),compress=True)
