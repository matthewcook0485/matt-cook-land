"""Static handoff v1. Read-only validation. Load only the supplied .blend as data."""
import bpy, sys, json, math, re, hashlib, datetime
from pathlib import Path
from mathutils import Matrix

def require(valid,message):
    if not valid:
        raise ValueError(message)

def numbers(seq,n):
    return isinstance(seq,list) and len(seq)==n and all(type(x) in (float,int) and math.isfinite(x) for x in seq)

def matches(o,anchor):
    m=Matrix.Translation(anchor)
    return all(abs(o.matrix_world[i][j]-m[i][j])<.001 for i in range(4) for j in range(4))

def validate(path):
    require(bpy.app.version==(5,3,1) and bpy.app.version_cycle=='release','Need Blender 5.3.1 stable')
    require(not bpy.context.preferences.filepaths.use_scripts_auto_execute,'Require --disable-autoexec')
    require(path.suffix=='.blend','Expected a packed .blend')
    meta=json.loads(path.with_suffix('.json').read_text())
    asset=meta['asset_id']
    require(meta['contract']=='atlas.static/1','Unsupported contract')
    require(re.fullmatch(r'canton:(building:(0|[1-9][0-9]*)|prop:[a-z0-9][a-z0-9-]{0,44})',asset),'Bad asset ID')
    require(type(meta['revision']) is int and meta['revision']>=1,'Revision starts at 1')
    anchor=meta['anchor']
    require(numbers(anchor,3) and -5120<=anchor[0]<=6400 and -5120<=anchor[1]<=6400 and abs(anchor[2])<500,'Invalid city anchor')
    require(meta['anchor_note'].strip() and numbers(meta['front'],2) and abs(math.hypot(*meta['front'])-1)<.001,'Invalid front or anchor note')
    require(meta['tier'] in ['measured','observed','inferred','fictional'],'Specify evidence tier')
    require(meta['lod']=='derived','One near mesh, remaining LODs derived')
    require(isinstance(meta['evidence'],list) and meta['evidence'],'Provide provenance')
    for item in meta['evidence']:
        datetime.date.fromisoformat(item['date'])
        require(item['rights'].strip() and item['source'].strip(),'Missing terms or source')
    require(isinstance(meta['collision'],list),'Supply XY rings')
    for ring in meta['collision']:
        require(len(ring)>=3 and all(numbers(p,2) and math.dist(p,anchor[:2])<500 for p in ring),'Bad collision vertices')
        # Convex CCW with no repeated endpoint or crossing edges.
        for i,(a,b) in enumerate(zip(ring,ring[1:]+ring[:1])):
            for j,c in enumerate(ring):
                if j not in (i,(i+1)%len(ring)):
                    require((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>1e-7,'Supply separate convex CCW rings')
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    require(bpy.app.version_file[:2]==(5,3),'Save as Blender 5.3')
    data=bpy.data
    s=bpy.context.scene
    require(len(data.scenes)==1 and len(s.objects)==1 and len(data.objects)==1,'One scene and mesh per static asset')
    require(not (data.libraries or data.texts or data.actions or data.images or data.sounds or data.movieclips or data.fonts),'Unexpected references, scripts or media')
    require(all(s.get(k)==meta[k] for k in ('contract','asset_id','revision')),'Sidecar mismatch')
    require(s.unit_settings.system=='METRIC' and s.unit_settings.scale_length==1,'Use metres at unit scale')
    o=s.objects[0]
    require(o.get('asset_id')==asset and o.type=='MESH' and not o.hide_render,'Missing primary mesh')
    require(not o.constraints and not o.modifiers and not o.parent and not o.data.shape_keys,'Apply static modifiers and transforms')
    require(not any(k in o for k in ('mcl_tag','mcl_lod','prototype','model','tile')),'Reserved property')
    if asset.startswith('canton:building:'):
        require(o.name=='Outline '+asset.split(':')[-1],'Building name mismatch')
    else:
        require(not o.name.startswith(('Outline ','Tree ','Parked ','Car','Shell','Cockpit','Room ')),'Reserved mesh name')
    require(matches(o,anchor),'Object transform must translate to anchor only')
    mesh=o.data
    require(len(mesh.vertices) and max(p.co.length for p in mesh.vertices)<500 and all(math.isfinite(p.co.length) for p in mesh.vertices),'Out of bounds vertex')
    require(min(p.co.length for p in mesh.vertices)<150,'Anchor far from geometry')
    require(len(mesh.materials)>0,'No surface materials')
    for mat in mesh.materials:
        require(mat and re.fullmatch(r'(flat|asphalt|concrete|grass|water|brick|roof|siding|glass|wood|metal|light):[0-9a-f]{6}',mat.name),'Invalid material')
        srgb=mat.name.split(':')[1]
        for i,c in enumerate(mat.diffuse_color[:3]):
            q=c*12.92 if c<=.0031308 else 1.055*c**(1/2.4)-.055
            require(round(q*255)==int(srgb[2*i:2*i+2],16),'Viewport swatch differs from '+mat.name)
        require(mat.diffuse_color[3]==1,'Opaque viewport swatch required')
    require(all(d.animation_data is None for d in (s,o,mesh,*mesh.materials)),'Animation data or drivers')
    mesh.calc_loop_triangles()
    require(len(mesh.loop_triangles) and all(t.area>1e-10 and t.material_index<len(mesh.materials) for t in mesh.loop_triangles),'Degenerate or unassigned triangle')
    print(json.dumps(dict(valid=True,asset_id=asset,revision=meta['revision'],triangles=len(mesh.loop_triangles),materials=len(mesh.materials),
                        bounds=[[round(f(p.co[i] for p in mesh.vertices)+anchor[i],5) for i in range(3)] for f in (min,max)],
                        source_sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                        sidecar_sha256=hashlib.sha256(path.with_suffix('.json').read_bytes()).hexdigest())))
if __name__=='__main__':
    validate(Path(sys.argv[sys.argv.index('--')+1]).resolve())
