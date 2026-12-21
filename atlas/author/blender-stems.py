"""Move the specified estimated stems in copied placement scenes, never in the original library."""
from pathlib import Path
from collections import defaultdict
from hashlib import sha256
import sys,json
import bpy

ATLAS=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ATLAS.parent/'author'))
from kit import cell
from land import ROOT,ground

def stage(out):
    assert bpy.app.version==(5,3,1) and bpy.app.version_cycle=='release'
    assert not bpy.context.preferences.filepaths.use_scripts_auto_execute
    out.mkdir(parents=True,exist_ok=True)
    groups=defaultdict(dict)
    for x,y,a,b in json.loads((ATLAS/'packs/canton/stem-edits.json').read_text()):
        i,j=cell(x,y)
        assert cell(a,b)==(i,j),'Cross-cell edit requires explicit assignment'
        source='life_{:+d}_{:+d}.blend'.format((i+3)//7,(j+3)//7)
        assert (x,y) not in groups[source]
        groups[source][x,y]=(a,b)
    for name,updates in groups.items():
        path=ROOT/'scenes'/name
        target=out/name
        if target.exists():raise FileExistsError('Use an empty staging folder')
        bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
        assert not bpy.data.libraries and not bpy.data.texts
        scene=bpy.context.scene
        scene['atlas_source']=str(path.relative_to(ATLAS.parent))
        scene['atlas_source_sha256']=sha256(path.read_bytes()).hexdigest()
        scene['atlas_adjustments']='atlas/packs/canton/stem-edits.json'
        scene.unit_settings.system='METRIC'
        matches=set()
        for o in scene.objects:
            if not o.get('prototype','').startswith('Tree '):continue
            assert o.matrix_world.is_identity
            for v in o.data.vertices:
                key=(round(v.co.x,1),round(v.co.y,1))
                if key not in updates:continue
                assert key not in matches
                matches.add(key)
                u,w=updates[key]
                v.co=(u,w,ground(u,w))
            o.data.update()
        assert matches==updates.keys(),updates.keys()-matches
        bpy.context.view_layer.update()
        bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,relative_remap=False)
        bpy.ops.wm.open_mainfile(filepath=str(target),load_ui=False,use_scripts=False)
        points=[(round(v.co.x,1),round(v.co.y,1)) for o in bpy.context.scene.objects
                if o.get('prototype','').startswith('Tree ') for v in o.data.vertices]
        assert all(old not in points and points.count(new)==1 for old,new in updates.items())
        print('Verified',name,len(points),'stems,',len(updates),'moved')

if __name__=='__main__':stage(Path(sys.argv[sys.argv.index('--')+1]).resolve())
