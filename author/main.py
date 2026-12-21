"""Write editable district files, or bake the saved files independently."""
from pathlib import Path
import bpy, sys, math, json, time
ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'author'))
import kit

args=sys.argv[sys.argv.index('--')+1:]
mode=args[0]
city=Path(args[1]) if len(args)>1 else ROOT/'cities/canton'
folder=city/'scenes'
proof=mode.startswith('proof')
if proof: folder=ROOT/'proof'
folder.mkdir(exist_ok=True)
bpy.context.preferences.filepaths.save_version=0

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
    for screen in bpy.data.screens:
        for a in screen.areas:
            if a.type=='VIEW_3D':
                s=a.spaces.active
                s.clip_end=30000
                s.shading.color_type='MATERIAL'
                s.shading.show_cavity=True

def write(layer):
    from collections import defaultdict
    groups=defaultdict(list)
    bpy.context.view_layer.update()
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH':continue
        c=o.matrix_world @ (sum((kit.Vector(w) for w in o.bound_box),kit.Vector((0,0,0)))/8)
        i,j=o.get('tile',kit.cell(c.x,c.y))
        group=layer
        if layer=="rooms": group="rooms_"+(o.name.split()[1] if o.name.startswith("Room ") else "cockpit" if o.name.startswith("Cockpit") else "car")
        if layer in ('land','buildings','life'):
            group+=f'_{(i+3)//7:+d}_{(j+3)//7:+d}'
            if o.name.startswith(('Tree ','Parked ')) and 'prototype' not in o: group='nursery'
        groups[group].append(o)
    for key,objects in sorted(groups.items()):
        scene=bpy.data.scenes.new(key)
        scene.unit_settings.system='METRIC'
        sub={}
        for o in objects:
            if 'prototype' in o:
                label='Instance points'
            elif o.name.startswith('Outline '):
                label='Footprints'
            else:label='Model'
            if label not in sub:
                sub[label]=bpy.data.collections.new(label)
                scene.collection.children.link(sub[label])
            sub[label].objects.link(o)
        bpy.data.libraries.write(str(folder/(key+'.blend')),{scene},fake_user=True,compress=True)
        bpy.data.scenes.remove(scene)
    print(layer,'wrote',len(groups),'files,',sum(map(len,groups.values())),'objects',flush=True)
    return set(groups)

if mode in ('author','proof'):
    import importlib
    layers=['square','rooms','habitat','land','buildings','landmarks','life','access','additions','redcrest','school','schoolyard','library_street','frontages','yards','frontage_ground','trade','parks']
    if proof: layers=['square','land']
    elif len(args)>2: layers=args[2:]
    for layer in layers:
        clear()
        mod=importlib.import_module(layer)
        if proof and layer=='land': mod.proof()
        elif proof: mod.cup()
        else: mod.build()
        if layer=='frontages':
            (city/'frontage-collision.json').write_text(json.dumps(mod.RINGS,indent=2)+'\n')
        if layer in ('life','trade','parks'): kit.plant()
        if layer=='square':
            import sign
            # The base frontage is saved and reopened before the independent edit.
            import tempfile
            with tempfile.TemporaryDirectory() as tmp:
                f=tmp+'/base.blend'
                bpy.ops.wm.save_as_mainfile(filepath=f,compress=True)
                bpy.ops.wm.open_mainfile(filepath=f,load_ui=False)
                sign.edit()
        if 'stream_outline' in bpy.context.scene:
            bpy.ops.wm.save_as_mainfile(filepath=str((folder/(layer+'.blend')).resolve()),compress=True)
            continue
        keys=write(layer)
        for f in folder.glob(layer+'_*.blend'):
            if f.stem not in keys:f.unlink()
elif mode in ('export','proof-export'):
    import bake
    bake.run(folder,ROOT/'dist/chunks')
else: raise ValueError(mode)
