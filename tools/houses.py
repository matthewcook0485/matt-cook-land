"""Canton house fronts. Blender 4.3.2, metric -Y street direction.
Run blender -b --factory-startup --python tools/houses.py -- ../research
An editable object and a single indexed GLB per archetype. The game fits
each to its footprint and builds the continuous main roof, walls and lot.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from kit import *
wood='f4e6cf'; shadow='a49a88'; slate='45484c'; glass='405669'; red='8c4d3b'
def beam(x,y,z,w,d,h,c=wood):box((x,-y,z),(w,d,h),c)
def pitch(x,w,front,eave,rise,c=slate,back=-.26,hip=0):
    for s in [-1,1]:
        a=(x+w*s,-front,eave); b=(x+w*s,-back,eave)
        t=(x,-front+hip,eave+rise); u=(x,-back,eave+rise)
        face([a,b,u,t] if s>0 else [b,a,t,u],tint(c,1.12 if s>0 else .87))
        rod(a,t,.075,wood,4)
        rod(a,b,.067,shadow,4)
    face([(x-w,-front,eave),(x+w,-front,eave),t],c if hip else 'cdbda1')
    beam(x,front,eave-.05,w*2,.17,.16)
    if not hip and rise>.61:
        for i in range(4):beam(x,front+.025,eave+.27+i*.084,.59-i*.095,.06,.042,'716b60')
def window(x,y,z,w,h):
    beam(x,y,z,w,.09,h,glass)
    for s in [-1,1]:
        beam(x+s*w*.5,y+.06,z,.08,.1,h+.13)
        beam(x,y+.065,z+s*h*.5,w+.14,.13,.083)
    beam(x,y+.08,z+.13,w,.06,.052)
    beam(x,y+.08,z,.038,.07,h)
def deck(w,d,z,c):
    beam(0,d*.5,z*.5,w,d,z,c)
    beam(0,d*.5,z-.034,w+.18,d+.18,.13,'cfb999')
    for i in range(3):
        beam(0,d+.52-i*.215,(i+1)*z/6,1.65,1.23-i*.41,(i+1)*z/3,'c4b59e')
def rail(x,w,y,c=wood):
    for z in [.64,1.39]:beam(x,y,z,w,.12,.095,c)
    n=max(1,int(w/.19))
    for k in range(n):beam(x+(k+.5)*w/n-w/2,y,1,.045,.05,.68,c)
def columns(w,d,n,c,style):
    for i in range(n):
        x=(i/(n-1)-.5)*w
        beam(x,d,1,.41,.41,1.16,c)
        beam(x,d,1.55,.49,.49,.115)
        if style=='square':rod((x,-d,1.58),(x,-d,2.91),.14,wood,10)
        elif style=='bungalow':rod((x,-d,1.57),(x,-d,2.93),.235,wood,4,end=.115)
        else:beam(x,d,2.23,.148,.148,1.44)
        beam(x,d,2.84,.31,.31,.14)
def build(style,slot):
    w=7.2; d=1.94; c='9c7056'
    if style in ['ranch','split']: w=4.2; d=1.36
    if style=='cottage':w=2.8;d=1.47
    deck(w,d,.48,'938674')
    if style=='sunroom':
        beam(0,d/2,1,w,d,1.04,'8c5841')
        beam(0,d/2,2,w,d,1.24,'364854')
        for i in [-3,-2,-1,1,2,3]:window(i*1.02,d+.06,2.04,.96,1.31)
        beam(0,d+.06,1.56,1.05,.14,2.13,'5c4035')
        window(0,d+.144,1.92,.73,1.12)
        pitch(0,3.91,d+.36,2.82,.97,hip=1.38)
    elif style=='victorian':
        columns(w-.28,d-.15,4,'758280',style)
        for s in [-1,1]:
            rail(s*2.25,2.23,d-.15)
            for j in [1.15,3.46]:
                for k in [-1,1]:
                    rod((s*j,-d+.15,2.21),(s*j+k*.48,-d+.15,2.89),.051,wood,6)
        pitch(0,3.82,d+.31,2.96,.8,'51655e',hip=1.14)
        pitch(.04,1.29,d+.44,2.98,.91,'43584e')
        for i in range(8):
            a=tau*i/8;b=a+tau/8
            def v(t,z,r):return (2.45+r*cos(t),-.72+r*sin(t),z)
            face([v(a,3.61,1),v(b,3.61,1),v(b,5.84,1),v(a,5.84,1)],'b6ac8a')
            face([v(a,5.81,1.28),v(b,5.81,1.28),v(a,7.56,0)],'4a5854')
            rod(v(a,3.54,1.01),v(a,5.85,1.01),.048,wood,5)
            face([v(a,4,1.01),v(b,4,1.01),v(b,5.41,1.01),v(a,5.41,1.01)],glass)
        rod((2.45,-.72,7.47),(2.45,-.72,7.94),.045,'735234',6)
    elif style=='split':
        columns(w-.36,d-.11,2,'895446',style)
        beam(0,d*.5,2.97,w+.52,d+.31,.21,'674b40')
        for j in [-1,1]:
            rail(j*1.48,.97,d-.1,'604035')
            beam(j*1.06,.18,1.58,.67,.23,2.18,'4a3532')
            window(j*1.06,.36,1.91,.42,1.15)
        for i in range(6):beam(0,d+.18,2.79+i*.06,w+.42,.1,.036,'946e52')
    elif style=='ranch':
        columns(w-.3,d-.12,2,c,style)
        pitch(0,2.47,d+.38,2.87,.73,'69534b')
        for s in [-1,1]:
            rail(1.49*s,1.08,d-.13)
            beam(1.46*s,d-.1,1,1,.21,.68,red)
    else:
        n=2 if style=='cottage' else 4
        columns(w-.42,d-.18,n,red if style=='bungalow' else 'dbd1c2',style)
        if n==4:
            for s in [-1,1]:
                if style=='bungalow':
                    beam(2.28*s,d-.18,.908,2.24,.31,.85,'455963')
                    beam(2.28*s,d-.18,1.35,2.33,.38,.095)
                else:rail(2.28*s,2.18,d-.18)
        pitch(0,w/2+.31,d+.28,2.93,1.34 if style=='bungalow' else .92,'465352' if style=='cottage' else slate,hip=1.41 if style in ['square','dutch'] else 0)
        if style=='dutch':
            beam(0,.06,4.74,4.58,.69,1.82,'c3b899')
            for x in [-1.42,0,1.42]:window(x,.47,4.76,1.14,1.31)
            beam(0,.19,5.77,4.89,1.07,.22,slate)
        if style=='square':
            for j in range(-5,6):beam(j*.62,d+.13,2.74,.13,.36,.28,shadow)
    finish('home-'+style,slot*12)
def bay(t,y,w,z,h,c=wood):
    beam(t,y/2,z,w,y,h,c)
    window(t,y+.1,z,w-.27,h-.34)
    beam(t,y/2,z+h/2+.04,w+.24,y+.28,.16,slate)
def posts(xs,d,h):
    for x in xs:
        beam(x,d,h/2,.19,.19,h)
        beam(x,d,.51,.36,.39,1,red)
        beam(x,d,h-.17,.36,.35,.24)
def dormer(t,w,z):
    bay(t,.51,w,z,1.49,'b5baba')
    pitch(t,w/2+.15,.83,z+.84,.64,slate,-1.67)
def garage(t,span,depth,hip=0):
    beam(t,depth/2,1.44,span,depth,2.89,'a3957d')
    beam(t,depth+.06,1.17,span-.28,.12,2.34,'e4dcca')
    for z in [.38,.76,1.14,1.52,1.92,2.27]:
        beam(t,depth+.13,z,span-.3,.03,.033,'8c8579')
    for j in [-1,0,1]:beam(t+j*span*.27,depth+.135,2.11,span*.23,.03,.19,glass)
    pitch(t,span/2+.28,depth+.31,2.89,.88,hip=hip)
def more(style,slot):
    # Alternate wing orientation, storey breaks and entrances, not pigment swaps.
    if style=='cape':
        deck(2.72,1.19,.48,shadow)
        posts([-1.18,1.18],1.03,2.93)
        pitch(0,1.53,1.48,2.9,.86)
        for t in [-2.19,2.19]:dormer(t,1.4,4.09)
    elif style=='coach':
        deck(2.25,1.48,.48,shadow)
        garage(-2.68,3.25,2.41)
        beam(0,.79,2.9,2.38,1.77,.19,'baa381')
        posts([.96],1.46,2.94)
    elif style=='bilevel':
        deck(2.65,1.04,.48,shadow)
        garage(2.81,3.02,1.11,.9)
        bay(-2.27,1,2.23,2.94,1.79,'865640')
        pitch(-2.27,1.34,1.29,3.91,1.03)
        beam(-2.27,.44,1,2.22,.91,2.02,red)
        beam(0,.5,2.99,2.55,1.21,.18,slate)
    elif style=='craftsman':
        deck(6.66,2.24,.48,shadow)
        for x in [-3.02,3.02]:
            beam(x,2,.91,.71,.69,1.86,red)
            beam(x,2,1.83,.83,.82,.14)
            for s in [-.21,.21]:beam(x+s,2,2.37,.18,.2,1.19)
            rail(x*.64,1.46,2)
        pitch(0,3.7,2.74,2.98,1.55,'62554a')
        for j in [-3,-2,-1,0,1,2,3]:beam(j,2.48,2.92,.14,.77,.28,'825f42')
        dormer(-.61,2.72,4.95)
    elif style=='folk':
        deck(3.75,1.38,.48,shadow)
        posts([-1.74,1.74],1.27,2.93)
        pitch(0,2.1,1.74,2.96,.89,hip=.87)
        bay(2.65,.79,1.65,1.68,2.13)
        bay(2.65,.79,1.65,4.49,2.13)
        pitch(2.65,1.19,1.1,5.62,1.05)
    elif style=='gallery':
        deck(6.78,1.83,.48,shadow)
        posts([-3.24,-1.1,1.1,3.24],1.66,5.83)
        beam(0,.94,3.17,6.85,2.03,.27,wood)
        for t in [-2.2,2.2]:rail(t,2.08,1.63)
        for j in range(-17,18):beam(j*.183,1.71,3.81,.054,.062,.95)
        beam(0,1.71,4.31,6.59,.14,.13)
        pitch(0,3.66,2.06,5.83,1.13,hip=1.39)
    elif style=='bay':
        deck(2.29,1.47,.48,shadow)
        posts([-.98,.98],1.32,2.92)
        pitch(0,1.37,1.78,2.91,1.06)
        for t in [-2.54,2.54]:
            bay(t,1.02,2.36,1.52,1.76,'cdbaaa')
            beam(t,.47,.34,2.27,.94,.68,red)
    elif style=='prairie':
        deck(7.18,1.51,.48,shadow)
        posts([-3.26,-1.83,2.87],1.35,3.13)
        beam(0,.92,3.09,8.04,2.46,.31,'63493c')
        for x in [-2.54,2.08]:
            beam(x,1.33,.85,1.69,.26,.86,'92654b')
            beam(x,1.33,1.31,1.86,.37,.15)
        beam(2.7,.19,2.36,.68,.72,4.73,red)
        beam(2.7,.19,4.71,.86,.89,.22,shadow)
    elif style=='lattice':
        deck(4.84,1.94,.48,shadow)
        posts([-2.24,2.24],1.83,2.91)
        pitch(0,2.63,2.15,2.92,1.03,'507561')
        for s in [-1,1]:
            for j in range(6):
                x=s*(1+j*.2)
                for k in [-1,1]:rod((x,-1.85,.57),(x+k*.22,-1.85,1.33),.027,wood,4)
            beam(1.58*s,1.85,1.37,1.3,.17,.123)
    elif style=='patio':
        deck(4.38,2.8,.48,shadow)
        rail(-1.55,1.13,2.63,'916c48')
        posts([-2,2],2.61,2.78)
        for j in range(12):beam(-2.28+j*.41,1.58,2.93,.087,3.46,.22,'9d794d')
        beam(0,2.66,2.72,4.69,.21,.19,'765035')
        beam(0,.31,2.72,4.69,.21,.19,'765035')
    elif style=='eyebrow':
        deck(2.41,1.16,.48,shadow)
        posts([-.98,.98],1,2.74)
        for j in range(12):
            def v(j,d):
                a=j*pi/12
                return (1.44*cos(a),-d,2.77+.68*sin(a))
            face([v(j,1.48),v(j+1,1.48),v(j+1,0),v(j,0)],'524b48')
            rod(v(j,1.48),v(j+1,1.48),.069,wood,5)
        for t in [-1.9,1.9]:beam(t,.3,1,.18,.69,1.2,red)
    elif style=='cross':
        deck(2.81,1.66,.48,shadow)
        posts([-1.15,1.14],1.51,2.91)
        pitch(0,1.56,1.95,2.92,1.05)
        bay(-2.7,2.31,2.74,1.62,2.71,'b1bda3')
        beam(-2.7,1.1,.24,2.81,2.28,.48,shadow)
        pitch(-2.7,1.63,2.59,3.01,1.72,'67534a')
    elif style=='court':
        deck(3.21,1.54,.48,shadow)
        posts([-1.32,1.32],1.38,2.94)
        garage(3.28,3.47,3.55,1.27)
        beam(0,.88,2.97,3.54,1.99,.26,slate)
        bay(-2.67,.52,2.39,1.52,1.6)
    elif style=='portico':
        deck(3.1,1.48,.48,shadow)
        for x in [-1.37,-1.03,1.03,1.37]:
            rod((x,-1.34,.54),(x,-1.34,3.19),.106,wood,9)
            beam(x,1.34,.67,.25,.27,.36,wood)
        pitch(0,1.78,1.68,3.15,.98,'48413c')
        window(0,.12,4.85,1.03,1.29)
    elif style=='lancet':
        deck(2.33,1.49,.48,shadow)
        posts([-.97,.97],1.39,2.87)
        pitch(0,1.46,1.78,2.92,2.21,'5b4b40')
        for s in [-1,1]:
            rod((s*1.29,-1.81,2.99),(0,-1.81,4.68),.049,wood,5)
            for i in range(4):beam(s*(.27+.24*i),1.81,3.15+i*.025,.061,.11,.65-i*.16)
    elif style=='longdeck':
        deck(6.6,1.95,.48,shadow)
        for t in [-2.14,2.14]:
            for s in [-1,1]:rod((t+s*1.04,-1.89,.57),(t-s*1.04,-1.89,1.39),.064,'8a6243',4)
            beam(t,1.89,1.38,2.31,.14,.138,'a07e5e')
        posts([-3.21,-1.11,1.11,3.21],1.89,1.45)
        beam(0,.67,2.91,2.87,1.49,.17,'465d52')
    elif style=='stoop':
        deck(1.81,.95,.48,shadow)
        for s in [-1,1]:
            beam(.84*s,.89,.89,.066,.07,1.02,'354442')
            beam(.84*s,.49,1.41,.071,.98,.058,'354442')
        beam(0,.17,2.74,1.53,.37,.16)
    elif style=='hood':
        deck(2.12,1.28,.48,shadow)
        pitch(0,1.19,1.56,2.81,.79,'524842')
        for s in [-1,1]:
            rod((s,-.08,2),(s,-1.26,2.76),.08,'846046',4)
            beam(s,.65,2.72,.17,1.31,.15,'684735')
    elif style=='gablewing':
        deck(3.17,1.58,.48,shadow)
        posts([-1.41,1.39],1.4,2.94)
        bay(2.89,2.61,2.93,1.72,2.31,'8f8373')
        beam(2.89,1.28,.29,2.93,2.64,.62,red)
        pitch(2.89,1.76,2.86,2.93,1.69)
        beam(0,.86,2.93,3.46,1.95,.24,slate)
    elif style=='dogtrot':
        deck(7.41,1.31,.48,shadow)
        for s in [-1,1]:
            bay(s*2.51,1.43,2.62,1.67,2.38,'a1aaa1')
            pitch(s*2.51,1.49,1.78,2.94,1.18)
        beam(0,.72,2.95,2.49,1.59,.19,slate)
    elif style=='screen':
        deck(5.21,2.37,.48,shadow)
        posts([-2.51,-.65,.65,2.51],2.25,2.91)
        for s in [-1,1]:
            beam(1.57*s,2.24,.92,1.7,.18,.86,'70827d')
            window(1.57*s,2.29,2.09,1.71,1.43)
            beam(2.51*s,1.09,1.66,.15,2.2,2.41,glass)
        beam(0,1.34,2.94,5.88,2.91,.24,slate)
        pitch(0,.88,2.94,2.94,.69,back=1.11)
    elif style=='saltbox':
        deck(3.38,1.91,.48,shadow)
        posts([-1.56,1.56],1.83,2.78)
        face([(-1.98,-2.28,2.84),(1.98,-2.28,2.84),(1.98,.12,4.12),(-1.98,.12,4.12)],slate)
        beam(0,2.26,2.79,4,.18,.19)
        dormer(-2.29,1.42,4.27)
    elif style=='veranda':
        deck(7.92,2.16,.48,shadow)
        posts([-3.77,-2.21,-.88,.88,2.21,3.77],2,2.92)
        pitch(0,4.28,2.47,2.93,1.13,hip=1.91)
        for s in [-1,1]:
            rail(2.32*s,2.74,2)
            for i in range(9):beam((.99+.34*i)*s,2.06,2.79,.13,.29,.31-.12*(i%2))
        pitch(0,1.32,2.73,2.97,1.27)
    elif style=='carport':
        deck(2.52,1.11,.48,shadow)
        beam(-2.13,2.16,2.81,7.04,4.82,.28,'675041')
        posts([-5.34,-1.54],4.28,2.79)
        posts([-5.34,1.16],1,2.79)
        for j in range(4):beam(-5.14+j*.27,4.27,1.39,.077,.29,2.69,'856044')
    elif style=='eyrie':
        deck(2.54,1.54,.48,shadow)
        posts([-1.18,1.18],1.4,3.14)
        bay(0,1.61,2.69,4.39,2.39,'94a3a5')
        pitch(0,1.58,1.96,5.72,1.57)
        beam(0,1.51,3.08,2.98,.52,.24)
    elif style=='colonial':
        deck(4.26,1.69,.48,shadow)
        for x in [-1.91,-1.42,1.42,1.91]:
            rod((x,-1.49,.48),(x,-1.49,5.78),.16,wood,10,end=.126)
            for h in [.61,5.72]:beam(x,1.49,h,.41,.42,.21)
        pitch(0,2.41,2.04,5.86,1.29)
        beam(0,.88,5.78,4.77,2.08,.21)
        window(0,.09,4.58,1.14,1.42)
    elif style=='awning':
        deck(2.38,1.04,.48,shadow)
        for t,w in [(0,2.47),(2.47,2.15),(-2.47,2.15)]:
            for i in range(9):
                x=t+w*(i/9-.5); r=x+w/9
                c='45605c' if i%2==0 else wood
                face([(x,-1.18,2.57),(r,-1.18,2.57),(r,0,3.04),(x,0,3.04)],c)
                beam((x+r)/2,1.18,2.49,w/9,.06,.17,c)
    elif style=='tudor':
        deck(2.14,1.23,.48,shadow)
        for s in [-1,1]:
            beam(s, .65,1.48,.34,1.48,2.98,red)
            beam(.98*s,1.42,2.23,.46,.17,.14)
        pitch(0,1.41,1.58,2.91,2.42)
        for i in range(-2,3):
            h=2.18-abs(i)*.58
            beam(.34*i,1.61,2.96+h/2,.123,.09,h,'48372c')
        beam(-1.67,.43,2.91,.78,1,5.87,red)
        for h in [5.48,5.87]:beam(-1.67,.43,h,.91,1.12,.14)
    elif style=='shed':
        deck(5.86,1.68,.48,shadow)
        posts([-2.78,2.78],1.57,2.89)
        beam(0,1.59,2.82,6.43,.37,.25,'674637')
        face([(-3.28,-2,2.95),(3.28,-2,2.95),(3.28,.24,3.42),(-3.28,.24,3.42)],slate)
        bay(0,.72,4.51,4.89,1.76,'bcb19b')
        for i in [-1.2,1.2]:beam(i,.91,4.51,.085,.11,1.47)
    elif style=='duplex':
        deck(2.25,1.16,.48,shadow)
        garage(-2.82,3.21,2.28)
        garage(2.82,3.21,2.28)
        pitch(0,1.28,1.72,2.91,1.42)
    elif style=='oriel':
        deck(2.29,1.11,.48,shadow)
        pitch(0,1.36,1.47,2.89,.75)
        for s in [-1,1]:
            t=s*2.31
            for h in [1.51,4.19]:bay(t,.9,1.86,h,2.38,'8b9a94')
            pitch(t,1.17,1.16,5.56,1.26,hip=1.03)
    elif style=='butterfly':
        deck(5.74,2.05,.48,shadow)
        for s in [-1,1]:
            rod((s*2,-1.91,.46),(s*2.84,-1.91,3.36),.11,'76533f',4)
            rod((s*2,-1.91,.46),(s*1.04,-1.91,2.93),.11,'76533f',4)
            face([(0,-2.43,2.71),(s*3.44,-2.43,3.49),(s*3.44,.21,3.49),(0,.21,2.71)],'50453d')
            rod((0,-2.43,2.71),(s*3.44,-2.43,3.49),.133,wood,4)
    finish('home-'+style,slot*12)

names=['bungalow','ranch','square','sunroom','victorian','cottage','split','dutch','cape','coach','bilevel','craftsman','folk','gallery','bay','prairie','lattice','patio','eyebrow','cross','court','portico','lancet','longdeck','stoop', 'hood', 'gablewing', 'dogtrot', 'screen', 'saltbox', 'veranda', 'carport', 'eyrie', 'colonial', 'awning', 'tudor', 'shed', 'duplex', 'oriel', 'butterfly']
for i,s in enumerate(names):
    (build if i<8 else more)(s,i)
bpy.ops.object.select_all(action='SELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(EDIT/'Canton-houses.blend'),compress=True)
# Optional full building round trip. A shell and its independently editable
# gallery, gable or garage are grouped at the actual facade pivot for inspection.
source=EDIT/'studio.json'
if source.exists():
    import json
    from mathutils import Matrix
    data=json.loads(source.read_text())
    base=['e7e5d9','9c5645','585653','a5a096','4a4446','718156','634732','595554','cbb79a','92928c','364f60','835737','698797','c9b89c','718346','ffffff']
    def paint(m,k=0xffffff):
        return tuple(float(a*b) for a,b in zip(tint(base[m]),tint('%06x'%k)))
    for i,style in enumerate(names):
        spec=data[style]
        _,x,y,z,yaw,scale,fit=spec['prop']
        def xyz(v):return (v[0]-x,z-v[2],v[1]-y)
        for points,m,k,*rest in spec["faces"]:
            pts=[xyz(a) for a in points]
            if rest and rest[0]:pts.reverse()
            face(pts,paint(m,k))
        for px,py,pz,w,h,d,a,m,k in spec['boxes']:
            box(xyz([px,py,pz]),(w,d,h),paint(m,k),-a)
        mesh=bpy.data.meshes.new(style+' | mapped shell')
        mesh.from_pydata(verts,[],faces);mesh.update()
        attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for f,c in zip(mesh.polygons,colors):
            for j in f.loop_indices:attr.data[j].color_srgb=(*c,1)
        mesh.materials.append(material)
        shell=bpy.data.objects.new(style+' | walls, roofs and yard',mesh)
        bpy.context.scene.collection.objects.link(shell)
        root=bpy.data.objects.new('%02d | '%(i+1)+style,None)
        root['Public footprint']=spec['id']
        root['Street geometry']='Interpretive, street-facing display with procedural finishes approximated by base pigments'
        bpy.context.scene.collection.objects.link(root)
        root.location=(i%6*32,i//6*38,0)
        shell.parent=root
        shell.rotation_euler.z=-yaw
        ob=bpy.data.objects['home-'+style]
        ob.parent=root;ob.location=(0,0,0);ob.scale.x=fit
        for arr in (verts,faces,colors):arr.clear()
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.wm.save_as_mainfile(filepath=str(EDIT/'Canton-40-homes.blend'),compress=True)
