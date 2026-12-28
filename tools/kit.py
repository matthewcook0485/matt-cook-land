"""Build the Canton street kit from scratch with Blender 4.3.2.
Run from the repository root:
  blender -b --factory-startup --python tools/kit.py -- ../research
First argument after -- is the private output directory for the editable .blend.
Scale is metres. Ground pivot. Front is Blender -Y = glTF +Z.
Photographic observations (no image files embedded):
https://www.cantonillinois.org/city-of-canton/jones-park/
https://www.cantonillinois.org/city-of-canton/opera-house-plaza/
https://www.cantonillinois.org/wp-content/uploads/Jones-Park-Downtown-2021.jpg
Dimensions and unseen details are estimates, not a survey or a restoration plan.
"""
from math import cos, sin, radians, atan2, pi, tau, ceil, sqrt
from pathlib import Path
import bpy, sys, random
# mathutils is registered by bpy when Blender runs as a Python module.
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/art'
OUT.mkdir(exist_ok=True, parents=True)
EDIT = Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else ROOT.parent/'research'
EDIT.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(3825)
material = bpy.data.materials.new('Paint and stone | vertex pigments')
material.use_nodes = True
nodes = material.node_tree.nodes
shader = nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = 0.78
pigments = nodes.new('ShaderNodeVertexColor')
pigments.layer_name = 'Color'
material.node_tree.links.new(pigments.outputs[0], shader.inputs['Base Color'])

def compact(out):
    """Pack linear vertex color as normalized RGBA8. Keep float positions and normals.
    Weld identical vertices only. No extension or decoder needed at runtime.
    """
    import struct,json,numpy as np
    data=out.read_bytes()
    length=int.from_bytes(data[12:16],'little')
    doc=json.loads(data[20:20+length])
    binary=data[28+length:]
    prim=doc['meshes'][0]['primitives'][0]
    attr=prim['attributes']
    assert len(doc['meshes'])==1 and len(doc['meshes'][0]['primitives'])==1
    def read(index):
        acc=doc['accessors'][index]
        view=doc['bufferViews'][acc['bufferView']]
        assert 'byteStride' not in view
        offset=view.get('byteOffset',0)+acc.get('byteOffset',0)
        dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[acc['componentType']]
        return np.frombuffer(binary,dtype=dtype,count=view['byteLength']//np.dtype(dtype).itemsize,offset=offset).reshape(acc['count'],-1)
    pos=read(attr['POSITION'])
    normals=read(attr['NORMAL'])
    rgb=read(attr['COLOR_0'])
    assert rgb.shape[1]==3
    rgba=np.column_stack((np.rint(rgb*255),np.full(len(rgb),255))).astype('u1')
    combined=np.column_stack((pos,normals,rgba))
    _,ids,remap=np.unique(combined,axis=0,return_index=True,return_inverse=True)
    indices=remap.reshape(-1)[read(prim['indices']).ravel()].astype('<u2')
    assert len(ids)<65536
    content=bytearray()
    def write(index,arr):
        acc=doc['accessors'][index]
        view=doc['bufferViews'][acc['bufferView']]
        view.update(byteOffset=len(content),byteLength=arr.nbytes)
        acc.update(count=len(arr))
        content.extend(arr.tobytes())
        content.extend(bytes(-len(content)%4))
    write(attr['POSITION'],pos[ids])
    write(attr['NORMAL'],normals[ids])
    write(attr['COLOR_0'],rgba[ids])
    doc['accessors'][attr['COLOR_0']].update(normalized=True,componentType=5121,type='VEC4')
    write(prim['indices'],indices)
    doc['accessors'][prim['indices']].update(componentType=5123)
    doc['buffers'][0]['byteLength']=len(content)
    header=json.dumps(doc,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    out.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(content),len(header),b'JSON')+
                   header+struct.pack('<I4s',len(content),b'BIN\0')+content)

objects = []
verts, faces, colors = [], [], []
def tint(c,v=1):
    if isinstance(c,str):
        c = tuple(i/255 for i in bytes.fromhex(c))
    return tuple(min(1,max(0,k*v)) for k in c)
def face(p,c):
    n = len(verts)
    verts.extend(p)
    faces.append(tuple(range(n,n+len(p))))
    colors.append(tint(c))
def finish(name,offset):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    colorset=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
    for poly,c in zip(mesh.polygons,colors):
        for i in poly.loop_indices:
            colorset.data[i].color_srgb = (*c,1)
    mesh.materials.append(material)
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active=ob
    out=OUT/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,
        export_yup=True,export_texcoords=False,export_cameras=False,
        export_lights=False,export_animations=False)
    compact(out)
    print(name,len(mesh.polygons),'faces',out.stat().st_size,'bytes')
    ob.location.x=offset
    objects.append(ob)
    for data in [verts,faces,colors]: data.clear()

Z = Vector((0,0,1))
def rotate(p,a):
    x,y,z=p
    return Vector((x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z))
def box(p,size,c,a=0):
    x,y,z=[d/2 for d in size]
    corners=[Vector(p)+rotate((u*x,v*y,w*z),a) for w in (-1,1)
             for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    for ix,light in [((3,2,1,0),.69),((4,5,6,7),1.05),((0,1,5,4),1),
                     ((1,2,6,5),.95),((2,3,7,6),1),((3,0,4,7),.95)]:
        face([corners[i] for i in ix],tint(c,light))
def rod(p,q,r,c,n=6,end=None,caps=True):
    """Tapered cylindrical or square-section rod between two points."""
    axis=(Vector(q)-Vector(p)).normalized()
    x=axis.cross(Z)
    if x.length<.001: x=Vector((1,0,0))
    x.normalize()
    y=axis.cross(x)
    unit=[x*cos(tau*(i+.5)/n)+y*sin(tau*(i+.5)/n) for i in range(n)]
    u=[Vector(p)+s*r for s in unit]
    v=[Vector(q)+s*(r if end is None else end) for s in unit]
    for i in range(n): face([u[i-1],u[i],v[i],v[i-1]],c)
    if caps:
        face(v,c)
        face(u[::-1],tint(c,.8))
def lathe(p,profile,c,n=8):
    """Height ordered (height, radius, optional tint of ring below)."""
    last=None
    for level in profile:
        z,r=level[:2]
        col=level[2] if len(level)>2 else c
        row=[Vector(p)+rotate((r,0,z),tau*(i+.5)/n) for i in range(n)]
        if last is None: face(row[::-1],tint(col,.65))
        else:
            for i in range(n): face([last[i-1],last[i],row[i],row[i-1]],col)
        last=row
    face(row,col)
def front(x,z,d=0,a=0): return rotate((x,-d,z),a)
def localbox(x,z,d,w,h,l,c,a=0): box(front(x,z,d,a),(w,l,h),c,a)

iron='243033'
edge='38464b'
gold='c39550'
stone='b5b0a4'
sand='d7c9af'
cream='f1dfbe'
slate='606f7b'
blue='8295ab'
bone='ede9dc'
shade='61554d'
wood='80614e'
glass='fff0cc'
shadow='383633'
def railing(p,q,h=.98):
    # ground endpoints, including slope
    p,q=Vector(p),Vector(q)
    for z,r in [(h,.034),(h-.15,.017),(.13,.021)]:
        rod(p+Z*z,q+Z*z,r,iron)
    count=ceil((q-p).length/.155)
    for k in range(count+1):
        pivot=p.lerp(q,k/count)
        large=(k%10==0 or k==count)
        rod(pivot+Z*(0 if large else .12),pivot+Z*h,.035 if large else .016,iron,4,caps=False)
        if large:
            lathe(pivot,[(0,.063),(.06,.063),(.09,.041)],edge,6)
            lathe(pivot,[(h,.047),(h+.05,.054),(h+.093,.019)],iron,6)
def pavilion():
    # Octagonal platform with three shallow stone courses.
    lathe((0,0,0),[(-.32,4.48),(.04,4.48,'75654f'),(.36,4.48,'97795e'),
                     (.37,4.54,'81715d'),(.435,4.54,'ccc3b2')],stone)
    lathe((0,0,0),[(.42,4.29),(.439,4.29)],'b9ac99')
    for i in range(3):
        d=4.17+.32*(2.5-i)
        localbox(0,.075*i+.06,d,2.42,.15*i+.17,.34,stone)
        localbox(0,.145*i+.133,d,2.49,.043,.37,'d2cbbd')
    for sign in [-1,1]:
        railing((sign*1.18,-5.07,.02),(sign*1.18,-4.13,.433),.9)
        railing((sign*1.01,4.14,.432),(sign*1.01,10,.005),.9)
    # ADA ramp face and cheeks
    for sign in (-1,1):
        x=sign*1.075
        quad=[(x,4.12,-.13),(x,10,-.13),(x,10,.015),(x,4.12,.435)]
        face(quad if sign>0 else quad[::-1],stone)
    face([(-1.075,4.12,.435),(1.075,4.12,.435),(1.075,10,.015),(-1.075,10,.015)],stone)
    for i in range(8):
        a=i*pi/4
        pt=rotate((4.21,0,0),a+pi/8)
        lathe(pt,[(.43,.224),(.57,.224,slate),(.61,.18,blue),(.67,.174,slate),
                  (3.02,.174,blue),(3.045,.195,slate),(3.1,.205,'9daabb'),
                  (3.14,.237,slate),(3.7,.237,blue)],blue,8)
        # Paired blue trim, scalloped fascia and deep segmented arches.
        localbox(0,3.623,3.886,3.26,.11,.18,slate,a)
        for j in range(16):
            u,v=[-1.62+(j+k)*3.24/16 for k in (0,1)]
            z=lambda x:3.445-.347*(x/1.62)**2
            for d in (3.79,3.98):
                quad=[front(u,z(u),d,a),front(v,z(v),d,a),
                      front(v,3.583,d,a),front(u,3.583,d,a)]
                face(quad if d>3.8 else quad[::-1],cream)
            face([front(u,z(u),3.79,a),front(v,z(v),3.79,a),
                  front(v,z(v),3.98,a),front(u,z(u),3.98,a)],'968671')
            if j%2==0:
                localbox(u+.1,3.677,4.217,.1,.065,.89,'839296',a)
        if i in (0,4):
            for sign in (-1,1):
                railing(front(sign*1.49,.435,3.89,a),front(sign*(1.16 if i==0 else 1.01),.435,4.15,a))
        else:
            railing(front(-1.49,.435,3.89,a),front(1.49,.435,3.89,a))
    # Display drum, historic information panels abstracted to inlaid borders.
    lathe((0,0,0),[(.433,.55),(.5,.55,'6b3632'),(.53,.487,'9f6452'),
          (2.71,.487,'90463e'),(2.74,.63,'71392d'),(2.8,.63,'9a5146'),
          (3.69,1.05,'d9c7a5')],sand)
    for i in range(8):
        a=i*pi/4
        def pane(x,z): return front(x,z,.585+.437*(z-2.8),a)
        for z,w,h,c in [(3.44,.51,.087,'863b30'),(3.16,.426,.28,'a2947c'),
                        (3.1,.361,.13,'665641'),(2.946,.335,.035,'847261'),
                        (2.881,.263,.02,'847261')]:
            face([pane(-w/2,z-h/2),pane(w/2,z-h/2),pane(w/2,z+h/2),pane(-w/2,z+h/2)],c)
    lathe((0,0,0),[(3.678,5.038,'8da6af'),(3.705,5.1,'465864'),(3.812,5.1,'74808a'),
                     (3.847,5.165,'2b3037'),(3.89,5.165,'3d454c')],'8199a4')
    # Bell roof. Each real shingle course has a reveal, split joints and a dark lower lip.
    def roof(t):
        return 5.17-4.7*t,3.884+2.02*t+.75*t**6
    for i in range(8):
        a=i*pi/4
        for j in range(25):
            r,h=roof(j/25)
            R,H=roof((j+1)/25)
            nn=max(2,round(r*2.28))
            def radial(t,r,z): return front(t*r*sin(pi/8),z,r*cos(pi/8),a)
            face([radial(-1,r,h),radial(1,r,h),radial(1,r,h+.018),radial(-1,r,h+.018)],'553934')
            for k in range(nn):
                lo=-1+2*k/nn
                hi=-1+2*(k+1)/nn
                q=[radial(lo,r,h+.018),radial(hi,r,h+.018),radial(hi,R,H),radial(lo,R,H)]
                face(q,tint('855649',rng.uniform(.80,1.10)))
            rod(radial(1,r,h+.01),radial(1,R,H+.01),.044,'724738',5,caps=False)
    lathe((0,0,0),[(6.61,.512),(6.71,.512,'ddd9c4'),(6.76,.45,'faf4e0'),
        (7.28,.45,'a3b1b4'),(7.32,.54,cream),(7.39,.562,slate),(7.69,.081,'44545e'),
        (7.76,.069,slate),(7.86,.01,gold)],cream)
    for i in range(8):
        a=pi/4*i
        localbox(0,7.015,.419,.168,.352,.034,bone,a)
        for k in range(5):
            localbox(0,6.89+.055*k,.441,.148,.024,.019,'bbb9ac',a)
    finish('gazebo',0)

def porch():
    # Cream Craftsman entry, with stone columns, staggered knee wall and wood trim.
    for i in range(3):
        d=2.085-.311*i
        localbox(0,.075*(i+1)-.012,d,1.356,.15*(i+1),.316,'968479')
        localbox(0,.15*(i+1)-.014,d,1.414,.028,.343,'c9bda7')
    localbox(0,.172,.65,3.17,.437,1.33,'968575')
    localbox(0,.353,.65,3.26,.091,1.34,'b4a691')
    for i in range(10):
        localbox(0,.42,.07+.134*i,3.28,.055,.131,tint('ac8972',rng.uniform(.89,1.05)))
    for sign in (-1,1):
        x=sign*1.35
        localbox(x,.712,1.048,.397,.55,.394,'8d6953')
        for j in range(6):
            localbox(x,.485+j*.087,1.048,.415,.077,.407,tint('86584a',rng.uniform(.90,1.15)))
        localbox(x,.994,1.048,.48,.08,.48,'ddd2c2')
        lathe(front(x,0,1.048),[(1.025,.239),(1.084,.239,bone),(1.092,.203,'b1a895'),
             (2.323,.125,bone),(2.36,.154,'b9b6a8'),(2.432,.195,bone)],bone,4)
        for d in (.1,1.234):
            localbox(x,1.113 if d>1 else .828,d,.08,.178 if d>1 else .71,.075,bone)
        for h in (.57,1.196):
            localbox(x,h,.569,.091,.084,1.138,bone)
        for k in range(6):
            localbox(x,.88,.173+.15*k,.039,.59,.045,'d8d5c8')
        x=.741*sign
        localbox(x,.435,2.12,.088,.856,.088,bone)
        localbox(x,.852,2.12,.11,.06,.114,bone)
        rod(front(x,.849,2.13),front(x,1.232,1.244),.055,'eee6d6',4)
        localbox(x,.841,1.244,.095,.765,.094,bone)
        localbox(sign*1.05,1.204,1.244,.715,.077,.077,bone)
        for k in range(2):
            localbox(sign*(.859+.13*k),.816,1.244,.038,.72,.038,'d8d3c5')
    localbox(0,2.467,.683,3.22,.151,1.403,'c9c6bc')
    localbox(0,2.457,1.389,3.25,.131,.12,bone)
    face([front(-1.619,2.52,1.37),front(1.619,2.52,1.37),front(0,3.041,1.37)],'b6a98f')
    for k in range(6):
        localbox(0,2.567+.075*k,1.383,2.83-.453*k,.064,.025,'e0dbca')
    for s in (-1,1):
        for j in range(7):
            x=1.803*(1-j/7)
            h=3.103-.327*x
            z2=h+.327*1.803/7
            pts=[front(s*x,h,1.582),front(s*x,h,-.05),
                 front(s*(x-1.803/7),z2,-.05),front(s*(x-1.803/7),z2,1.582)]
            face(pts if s>0 else pts[::-1],tint('4c4a4a',rng.uniform(.92,1.08)))
        rod(front(0,3.054,1.55),front(s*1.798,2.465,1.55),.081,bone,4)
        localbox(s*1.724,2.452,.778,.137,.105,1.579,bone)
        localbox(s*1.763,2.505,.778,.094,.041,1.619,'8e8d88')
    rod(front(0,3.083,1.562),front(0,3.083,-.053),.041,'4e4e52',6)
    localbox(0,2.205,.816,.033,.34,.033,iron)
    lathe(front(0,0,.816),[(2.061,.05),(2.217,.081,glass),(2.257,.113,iron),(2.315,.018,iron)],iron,6)
    finish('porch',9)

def lamp():
    lathe((0,0,0),[(-.245,.22),(.073,.22),(.1,.185,edge),(.17,.172),
           (.45,.117),(.526,.103,edge),(.57,.116),(.614,.084),
           (.654,.078,edge),(2.864,.054),(2.88,.077,edge),(2.966,.08),
           (3.051,.067),(3.12,.11,edge),(3.193,.044),(3.238,.023)],iron)
    for sign in (-1,1):
        p=(sign*.534,0,0)
        rod((0,0,2.97),(sign*.55,0,2.97),.047,iron)
        path=[(0,2.61),(.105,2.658),(.154,2.756),(.262,2.85),(.413,2.91),(.525,2.965)]
        for (x,h),(u,k) in zip(path,path[1:]):
            rod((sign*x,0,h),(sign*u,0,k),.022,iron,4)
        lathe(p,[(2.83,.037),(2.9,.057),(3.043,.049),(3.104,.101,edge),(3.15,.111),
                (3.194,.087),(3.275,.151),(3.327,.174,edge),(3.36,.162),
                (3.628,.188,glass),(3.714,.135,glass),(3.756,.082,'fbf7ea'),
                (3.792,.092,edge),(3.861,.034),(3.936,.009)],iron,8)
        for k in range(4):
            a=pi*k/2+pi/4
            rod(Vector(p)+front(0,3.33,.16,a),Vector(p)+front(0,3.642,.187,a),.011,iron,4)
    finish('lamp',13)
def bench():
    for s in (-1,1):
        x=s*.682
        for sign in (-1,1):
            localbox(x,.026,sign*.212,.119,.052,.128,'858d8b')
            rod(front(x,.031,sign*.212),front(x,.421,sign*.143),.044,'9fa5a4',5)
        rod(front(x,.405,.238),front(x,.405,-.181),.042,'849497',5)
        rod(front(x,.405,-.181),front(x,.876,-.308),.036,'849497',5)
        rod(front(x,.627,-.222),front(x,.627,.205),.027,'225a54')
        rod(front(x,.627,.205),front(x,.407,.15),.027,'225a54')
    for i in range(5): localbox(0,.45,.217-i*.086,1.847,.043,.08,'286253')
    for i in range(4): localbox(0,.568+i*.086,-.177-i*.024,1.847,.076,.047,'225648')
    finish('bench',16)

def ink(p,q,r,a):
    direction=(q-p).normalized()
    lateral=direction.cross(front(0,0,1,a))*r
    face([p+lateral,q+lateral,q-lateral,p-lateral],iron)
def clock():
    lathe((0,0,0),[(-.227,.297),(.132,.297),(.152,.28,gold),(.205,.272),
        (.266,.212),(.635,.201),(.663,.22,gold),(.687,.192),(1.47,.192),
        (1.531,.237),(1.555,.235,gold),(1.65,.165),(1.736,.122),(1.814,.087),
        (2.646,.087),(2.724,.153),(2.775,.158,gold),(2.914,.321)],iron,4)
    for j in range(4):
        localbox(0,1.086,.139,.143,.619,.01,gold,j*pi/2)
        localbox(0,1.086,.146,.119,.588,.01,iron,j*pi/2)
    localbox(0,3.533,0,1.151,1.446,.528,iron)
    for h,w in ((2.837,1.217),(3.193,1.183),(4.258,1.208)):
        localbox(0,h,0,w,.041,.565,edge)
    lathe((0,0,0),[(4.266,.42),(4.36,.213),(4.387,.151,gold),(4.462,.079),
                    (4.524,.116),(4.595,.078,gold),(4.689,.01)],iron)
    # Two clock faces with hour marks, hands, and a small geometric nameplate.
    strokes = {
       'C':[(1,1),(0,1),(0,0),(1,0)],
       'A':[(0,0),(.5,1),(1,0),(.8,.32),(.19,.32)],
       'N':[(0,0),(0,1),(1,0),(1,1)],
       'T':[(0,1),(1,1),(.5,1),(.5,0)],
       'O':[(0,0),(0,1),(1,1),(1,0),(0,0)]}
    for a in (0,pi):
        for d,r,c in ((.294,.515,gold),(.323,.484,edge),(.335,.438,bone)):
            rod(front(0,3.721,d-.045,a),front(0,3.721,d,a),r,c,40)
        for j in range(60):
            t=j*pi/30
            def pt(r): return front(r*sin(t),3.721+r*cos(t),.342,a)
            ink(pt(.328 if j%5==0 else .38),pt(.403),.021 if j%5==0 else .006,a)
        for t,r,w in [(-1.055,.264,.025),(.89,.369,.017)]:
            rod(front(0,3.721,.368,a),front(r*sin(t),3.721+r*cos(t),.368,a),w,iron,6,.01)
        rod(front(0,3.721,.334,a),front(0,3.721,.409,a),.045,gold,10)
        localbox(0,3.02,.277,1.01,.208,.045,bone,a)
        for i,ch in enumerate('CANTON'):
            points=[front((i-2.5)*.133+(u-.5)*.086,2.96+v*.12,.31,a) for u,v in strokes[ch]]
            for p,q in zip(points,points[1:]): ink(p,q,.009,a)
        for s in (-1,1):
            for t in (-1,1):
                rod(front(s*.468,3.721+t*.442,.268,a),front(s*.468,3.721+t*.442,.296,a),.043,gold,8)
    finish('clock',19)

def arc(centre,height,r,width,depth,c,segments=24,jointed=False):
    # Arch profile in XZ, centre is distance toward front.
    for i in range(segments):
        t0=pi*i/segments+(.0018 if jointed else 0)
        t1=pi*(i+1)/segments-(.0018 if jointed else 0)
        col=tint(c,rng.uniform(.93,1.05)) if jointed else c
        def P(angle,radius,d): return front(radius*cos(angle),height+radius*sin(angle),centre+d)
        u,v=([P(t0,r,d),P(t0,r+width,d),P(t1,r+width,d),P(t1,r,d)] for d in (-depth/2,depth/2))
        face(u[::-1],col)
        face(v,col)
        for k in ([0,1,2,3] if jointed else [0,2]):
            face([u[k-1],u[k],v[k],v[k-1]],tint(col,.81 if k==0 else .92))

def arch():
    red='bb745b'
    dark='673f33'
    # Radial voussoirs and inset joints
    arc(0,2.68,2.94,.54,.63,dark,33)
    arc(0,2.68,2.923,.582,.68,red,33,True)
    for sign in (-1,1):
        x=sign*3.213
        localbox(x,1.168,0,.753,2.638,.72,dark)
        for i in range(6):
            localbox(x,.205+i*.41,0,.799,.398,.755,tint(red,rng.uniform(.96,1.037)))
        for h,w,k,c in [(2.451,.843,.077,'ce8869'),(2.529,.762,.108,red),(2.641,.881,.128,'d08b71')]:
            localbox(x,h,0,w,k,w,c)
        localbox(x,1.827,.395,.124,1.123,.06,'cd8768')
        for y in (6.01,8.892):
            localbox(sign*y,.947,0,.62,2.107,.645,red)
            localbox(sign*y,2.031,0,.68,.109,.71,'dfbb99')
            for k in range(-2,3):
                localbox(sign*y+.105*k,1.237,.325,.021,1.255,.018,'834e40')
        localbox(sign*6.23,.175,0,5.325,.507,.405,'cfb99f')
        for h in (.49,1.597,1.874):
            localbox(sign*6.23,h,0,5.325,.043,.041,iron)
        for i in range(28):
            localbox(sign*(3.673+i*.178),1.15,0,.022,1.482,.022,iron)
    # Repeated open barrel vault.
    for j in range(6):
        d=-1.28-j*2.476
        for offset in (0,.387):
            arc(d,2.68,2.537+offset,.075,.069,'25252b')
            for sign in (-1,1):
                localbox(sign*(2.574+offset),1.35,d,.075,2.741,.073,'29272b')
        for k in range(19):
            a=k*pi/18
            rod(front(2.574*cos(a),2.68+2.574*sin(a),d),front(2.961*cos(a),2.68+2.961*sin(a),d),.043,iron,4,caps=False)
    for k in range(7):
        a=k*pi/6
        localbox(2.941*cos(a),2.68+2.941*sin(a),-7.05,.089,.08,13.75,'322f2b')
    localbox(0,-.065,-7.94,5.533,.313,16.17,'cec4ae')
    for x in (-2.703,0,2.703):
        localbox(x,.094,-7.94,.127,.011,16.16,'ad735e')
    for i in range(8):
        localbox(0,.094,-1.921-i*2,5.529,.009,.018,'a69a84')
    finish('arch',30)

def stage():
    # Apron with curved brick inlay across paving.
    localbox(0,-.037,9.169,17.81,.313,10.762,'dcd0b9')
    for j in range(1,4):
        for i in range(48):
            a,b=i*pi/48,(i+1)*pi/48
            def P(t,r):return front(r*cos(t),.127,4.61+r*sin(t))
            r=j*2.536
            face([P(a,r),P(b,r),P(b,r+.165),P(a,r+.165)],'b88970')
    localbox(0,.392,-.2,13.2,.919,9.41,'baa997')
    localbox(0,.866,-.2,13.32,.095,9.49,'d2bfac')
    for i in range(5):
        localbox(0,.068+.086*i,5.768-.307*i,13.366,.383+.167*i,.325,'c0afa0')
        localbox(0,.276+.162*i,5.768-.307*i,13.429,.05,.345,'e4d1bb')
    for sign in (-1,1):
        x=sign*6.268
        for h in (.969,1.979,2.992,3.999):
            localbox(x,h+.39,-.629,.283,1.018,7.953,'b39475')
        for d in (-4.353,4.277):
            localbox(x,2.825,d,.314,4.017,.342,'594233')
            localbox(x,1.056,d,.408,.318,.409,edge)
            localbox(x,4.696,d,.38,.263,.413,wood)
        for d in (-4.34,0,4.276):
            rod(front(x,3.562,d),front(sign*4.67,5.253,d),.191,'634634',4)
            rod(front(sign*6.614,4.674,d),front(0,6.753,d),.224,'664730',4)
        localbox(x,4.612,0,.331,.38,9.147,'5d4533')
    for i in range(13):
        localbox(0,1.051+i*.274,-4.424,9.116,.276,.287,tint('ad9175',rng.uniform(.93,1.04)))
    def profile(s):
        return [(0,6.84),(4.131*s,5.563),(7.076*s,4.676)]
    for s in (-1,1):
        line=profile(s)
        for ((x,h),(X,H)) in zip(line,line[1:]):
            pts=[front(x,h,5.01),front(X,H,5.01),front(X,H,-5.01),front(x,h,-5.01)]
            face(pts if s>0 else pts[::-1],'514a43')
            face([(p-Z*.135) for p in (pts[::-1] if s>0 else pts)],'d9c4a6')
            for d in (-5.01,5.01):
                rod(front(x,h-.058,d),front(X,H-.058,d),.109,'453c38',4)
        for k in range(16):
            x=7.071*k/15
            localbox(s*x,6.846-.306*x,0,.035,.05,10.021,'3b3939')
        localbox(7.053*s,4.616,0,.098,.188,10.039,'403c3a')
        for i in range(3):
            x=s*(1.277+i*1.609)
            z=6.45-.306*abs(x)
            lathe(front(x,0,3.733),[(z-.362,.11),(z-.296,.173,glass),(z-.246,.174,edge),(z-.201,.108),(z+.184,.029)],iron)
    finish('stage',51)

if __name__=="__main__":
    pavilion()
    arch()
    stage()
    porch()
    lamp()
    bench()
    clock()
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(EDIT/'Canton-street-kit.blend'),compress=True)
