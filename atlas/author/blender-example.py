"""Rebuild the Jones Park finial artist example in a separate staging folder."""
from pathlib import Path
import bpy, sys, json
from math import sin, cos, tau
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'author'))
from kit import Mesh
from land import ground

if bpy.app.version != (5,3,1) or bpy.app.version_cycle != 'release':
    raise RuntimeError("Use Blender 5.3.1 release")
out = Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
target = out/'jones-finial.blend'
if target.exists() or target.with_suffix('.json').exists():
    raise FileExistsError("Use an empty staging directory")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system='METRIC'
scene['contract']='atlas.static/1'
scene['asset_id']='canton:prop:jones-finial'
scene['revision']=1
# The existing eight-sided gazebo has a .331 m brass pin at 7.436 m above its deck.
anchor=[1.7, 4.2, round(ground(1.7,4.2)+.614+7.436+.331/2,6)]
m=Mesh('Jones | Copper weathervane')
brass='metal:cf9555'
copper='metal:9e502d'
verdigris='metal:477667'
m.cyl(0,0,.32,.027,.72,brass,10)
for z,r,h,kind in ((.019,.099,.065,copper),(.067,.074,.056,brass),(.29,.055,.036,copper),(.40,.046,.058,brass),(.633,.042,.087,copper)):
    m.cyl(0,0,z,r,h,kind,12)
def ring(r,h):
    return [(r*cos(i*tau/12),r*sin(i*tau/12),h) for i in range(12)]
for i,(a,b) in enumerate(zip((.022,.094,.114,.096),(.094,.114,.096,.022))):
    m.solid(ring(a,.084+.05*i),ring(b,.134+.05*i),copper if i%2==0 else brass)
for i,name in enumerate('ESWN'):
    angle=-i*tau/4
    m.beam((0,0,.319),(.382*cos(angle),.382*sin(angle),.319),.012,verdigris)
    m.text(name,.365*cos(angle),.365*sin(angle),.398,.109,.146,brass,angle)
m.beam((-.62,0,.564),(.63,0,.564),.017,brass)
m.face([(.457,0,.447),(.740,0,.564),(.457,0,.681),(.515,0,.564)],copper)
for s in (-1,1):
    for i in range(3):
        x=-.363-.082*i
        m.face([(x,0,.564),(x-.078,0,.564),(x-.19,0,.564+.116*s),(x-.108,0,.564+.116*s)],verdigris if i%2 else brass)
m.solid(ring(.05,.664),ring(.002,.826),brass)
o=m.finish()
o.location=anchor
o['asset_id']=scene['asset_id']
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,relative_remap=False)
sidecar=dict(contract=scene['contract'],asset_id=scene['asset_id'],revision=1,anchor=anchor,
             anchor_note='Center of the tip of the gazebo pin',front=[0,-1],
             collision=[],lod='derived',tier='fictional',
             evidence=[dict(source='https://github.com/matthewcook0485/matt-cook-land/blob/45363540f25ca6e1d8ea65db3f2b2f4953e9b3d4/author/square.py#L592',
                            date='2026-12-21',rights='Project art. Pin position from gazebo() only. Weathervane designed here.')])
target.with_suffix('.json').write_text(json.dumps(sidecar,indent=2)+'\n')
