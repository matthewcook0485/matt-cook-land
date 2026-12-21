"""Check vehicle revisions against the original frame and production export."""
import sys
import tempfile
from pathlib import Path
from hashlib import sha256
import json
import bpy
import numpy as np

ATLAS=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ATLAS/'author'))
from export import inputs, Compiler, write_mesh, read

assert bpy.app.version==(5,3,1) and not bpy.context.preferences.filepaths.use_scripts_auto_execute
def vehicle(folder,classic=False,stage=None):
    src=inputs('canton',classic)
    c=Compiler(folder,pilot=True)
    names=('rooms_car','rooms_cockpit')
    for name in names:
        path=(stage/(name+'.blend')) if stage and not classic else src[name]
        assert path.parent.name==('scenes' if classic else 'overrides') or stage
        c.sources[str(path.relative_to(ATLAS.parent) if not stage else path.name)]=sha256(path.read_bytes()).hexdigest()
        bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
        assert not bpy.data.libraries and not bpy.data.texts
        scene=bpy.context.scene
        bpy.context.view_layer.update()
        palette={}
        parts=[]
        for obj in sorted(scene.objects,key=lambda o:o.name):
            assert obj['source']=='Matt Cook Land • Blender'
            assert obj.type=='MESH' and not obj.hide_render and not obj.modifiers
            assert np.array_equal(np.array(obj.matrix_world),np.eye(4))
            parts.append(read(obj.data.vertices,'co',3,np.float32))
            write_mesh(c,name,obj,False,palette)
        verts=np.vstack(parts)
        if name=='rooms_car':
            assert 'Car' in scene.objects
            envelope=np.stack((verts.min(axis=0),verts.max(axis=0)))
            if not classic:
                assert np.allclose(scene['axles'],[-1.34,1.36])
                assert len({o['asset_id'] for o in scene.objects})==len(scene.objects)
                assert all(mat.name!='metal:ad4733' for mat in palette)
                assert {'metal:ff1725','glass:0a1c26','metal:243b43'} <= {mat.name for mat in palette}
                # The brake arcs point south. Headlights point north.
                for objname,material,sign in [('Trunk','metal:ff1725',-1),('Nose','light:dddfe5',1)]:
                    o=next(o for o in scene.objects if o.name.startswith(objname))
                    inds=[i for p in o.data.polygons if o.data.materials[p.material_index].name==material for i in p.vertices]
                    assert inds and min(sign*o.data.vertices[i].co.y for i in inds)>1.95
        else:
            assert ('metal:ad4733' if classic else 'metal:243b43') in {mat.name for mat in palette}
    c.write()
    index=json.loads((folder/'geometry.json').read_text())
    assert set(index['special'])=={'car','cockpit'} and not index['tiles'] and not index['models']
    return envelope, verts, index

def check(index=None,stage=None):
    with tempfile.TemporaryDirectory() as tmp:
        old,dash,original=vehicle(Path(tmp)/'old',True)
        new,updated,replacement=vehicle(Path(tmp)/'new',False,stage)
        assert np.allclose(new,old,atol=.00025),(new,old)
        assert np.array_equal(dash,updated)
        assert original['special']['cockpit']['triangles']==replacement['special']['cockpit']['triangles']
        if index:
            selected=original if 'cities/canton/scenes/rooms_car.blend' in index['sourceHashes'] else replacement
            assert selected['sourceHashes'].items()<=index['sourceHashes'].items()
            assert selected['special'].items()<=index['special'].items()
        print('Verified vehicle origin, envelope, lamps, cockpit and both exports',replacement['special'])
if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    if args and args[0]=='--stage':check(stage=Path(args[1]))
    elif args:check(index=json.loads((Path(args[0])/'geometry.json').read_text()))
    else:check()
