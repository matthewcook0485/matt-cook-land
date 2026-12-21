"""Static scene compiler. Reads only saved Blender meshes, their material slots,
point attributes and transforms. Emits gzip streams for a browser worker."""
from collections import defaultdict
from pathlib import Path
from hashlib import sha256
import bpy,numpy as np,struct,json,math,gzip,sys
from kit import TYPES,cell,TILE

def channel(v):
    return max(0,min(255,round(255*(v*12.92 if v<=.0031308 else 1.055*(v**(1/2.4))-.055))))
def get(seq,field,n,dtype=np.float32):
    a=np.empty(len(seq)*n,dtype)
    seq.foreach_get(field,a)
    return a.reshape(-1,n) if n!=1 else a

def compile_obj(o):
    mesh=o.data
    verts=get(mesh.vertices,'co',3)
    mat=np.asarray(o.matrix_world,dtype=np.float32)
    verts=verts @ mat[:3,:3].T+mat[:3,3]
    if not np.isfinite(verts).all():raise ValueError(o.name)
    if 'prototype' in o:
        attrs=[get(mesh.attributes[key].data,'value',1) for key in ['sx','sy','sz','turn']]
        return verts,np.column_stack((verts,*attrs)).astype('<f4').tobytes()
    mesh.calc_loop_triangles()
    tr=mesh.loop_triangles
    colors=[]
    for slot in o.material_slots:
        m=slot.material
        kind=m.name.partition(':')[0]
        colors.append([*(channel(v) for v in m.diffuse_color[:3]),TYPES.index(kind) if kind in TYPES else 0])
    if not colors:colors=[[190,185,180,0]]
    rgb=np.asarray(colors,np.uint8)[get(tr,'material_index',1,np.int32)]
    xyz=verts[get(tr,'vertices',3,np.int32)]
    # Each leaf quad is two triangles. Encode local loop indices in otherwise unused bits.
    if len(tr) and (rgb[:,3]==12).any():
        ids=get(tr,'polygon_index',1,np.int32)
        uv=get(tr,'loops',3,np.int32)-get(mesh.polygons,'loop_start',1,np.int32)[ids,None]
        mask=rgb[:,3]==12
        rgb[mask,3]=128+(uv[mask,0]+4*uv[mask,1]+16*uv[mask,2])
    if len(tr)==0:raise ValueError(o.name+' has no faces')
    area=np.cross(xyz[:,1]-xyz[:,0],xyz[:,2]-xyz[:,0])
    keep=(area*area).sum(axis=1)>4e-16
    xyz=xyz[keep];rgb=rgb[keep]
    out=np.empty(len(xyz),dtype=[('co','<f4',(3,3)),('m','u1',(4,))])
    out['co']=xyz
    out['m']=rgb
    return verts,out.tobytes()

def run(folder,dest):
    dest.mkdir(parents=True,exist_ok=True)
    pieces=defaultdict(list)
    inst=defaultdict(lambda:defaultdict(list))
    sources=defaultdict(set)
    outlines={}
    revised={}
    proof=[]
    details=[]
    for f in sorted(folder.glob('*.blend')):
        bpy.ops.wm.open_mainfile(filepath=str(f),load_ui=False,use_scripts=False)
        bpy.context.view_layer.update()
        # Raw property deliveries contain proxies, QA controls and multiple
        # visual levels. Never render the intake file as an accepted city layer.
        if any('mcl_tag' in o or 'mcl_lod' in o for o in bpy.context.scene.objects):
            raise ValueError('Unintegrated property package in city scenes: '+f.stem)
        if 'stream_outline' in bpy.context.scene:
            from details import export
            item=export(bpy.context.scene,f.stem,dest)
            if item['id'] in outlines:raise ValueError('Duplicate '+item['id'])
            outlines[item['id']]=item['tile']
            details.append(item)
            continue
        for o in sorted(bpy.context.scene.objects,key=lambda o:o.name):
            if o.type!='MESH' or o.hide_render:continue
            vs,b=compile_obj(o)
            x,y,z=(vs.min(0)+vs.max(0))*.5
            i,j=o.get('tile',cell(x,y))
            key=f'{i}_{j}'
            if 'prototype' in o:
                inst[key][o['prototype']].append(b)
                sources[key].add(f.stem)
                continue
            if o.name.startswith(('Tree ','Parked ')) and f.stem=='nursery': key='model_'+o.name.replace(' ','_')
            if o.name.startswith('Room '): key='room_'+o.name.split()[1]
            if o.name.startswith('Car'):key='car'
            if o.name.startswith('Cockpit'):key='cockpit'
            if o.name.startswith('Shell'):key='shell'
            if o.name.startswith('Outline '):
                idx=o.name.split()[1].split('.')[0]
                if idx in outlines:raise ValueError('Duplicated outline '+idx)
                outlines[idx]=key
                if f.stem=='frontages':
                    revised[idx]=dict(tile=key,offset=sum(map(len,pieces[key])),
                                      triangles=len(b)//40,digest=sha256(b).hexdigest())
            if 'station_m' in o:
                proof.append(dict(name=o.name,center=[float(x),float(y),float(z)],bounds=[vs.min(0).tolist(),vs.max(0).tolist()],tile=key,source=f.stem,offset=sum(map(len,pieces[key])),triangles=len(b)//40,digest=sha256(b).hexdigest()))
            pieces[key].append(b);sources[key].add(f.stem)
    index={}
    for key in sorted(sources):
        blocks=pieces[key]
        n=sum(map(len,blocks))//40
        table={k:sum(map(len,vs))//28 for k,vs in sorted(inst[key].items())}
        body=b''.join(blocks+[b''.join(inst[key][k]) for k in table])
        data=gzip.compress(body,compresslevel=5,mtime=0)
        filename=key+'-'+sha256(data).hexdigest()[:12]+'.mcl'
        (dest/filename).write_bytes(data)
        index[key]=dict(file=filename,triangles=n,instances=table,bytes=len(data),scenes=sorted(sources[key]))
    (dest/'index.json').write_text(json.dumps(dict(tile=TILE,chunks=index,outlines=outlines,edits=proof,details=details,**({'revised':revised} if revised else {})),separators=(',',':')))
    print('Blender export:',len(index),'chunks,',len(outlines),'outlines,',sum(v['triangles'] for v in index.values()),'triangles,',sum(v['bytes'] for v in index.values()),'bytes')
