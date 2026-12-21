"""Original four-door player sedan, compatible with the v22 vehicle origin."""
from pathlib import Path
import sys
from math import sin, cos, sqrt, pi, tau
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'author'))
from kit import Mesh,material

paint='metal:243b43'
pearl='metal:3b5660'
edge='metal:536d75'
deep='metal:132930'
under='metal:0b171d'
ink='0b1014'
rubber='191c21'
grey='metal:3c454a'
chrome='metal:b4bec1'
steel='metal:76858c'
glass='glass:0a1c26'
red='metal:ff1725'
sides=(-1,1)
axles=(-1.34,1.36)
def seq(a,b,n):return [a+(b-a)*i/n for i in range(n+1)]
def pairs(a):return zip(a,a[1:])
def panel(m,rows,colors):
    for a,b in pairs(rows):
        for j,c in enumerate(colors):
            m.face((a[j],a[j+1],b[j+1],b[j]),c)
def trace(m,p,r,c,n=5):
    for a,b in pairs(p):m.beam(a,b,r,c,n)
def finish(m,key):
    # Give the artist continuous editable seams and circular edge loops. Keep
    # separate parts for the alloys, lamps and glass so they can be isolated.
    mapping={}
    ids=[]
    for point in m.verts:
        v=tuple(round(float(x),6) for x in point)
        ids.append(mapping.setdefault(v,len(mapping)))
    faces=[]
    seen=set()
    colors=[]
    for face,col in zip(m.faces,m.colors):
        ring=tuple(dict.fromkeys(ids[i] for i in face))
        part=frozenset(ring)
        if len(ring)>=3 and part not in seen:
            faces.append(ring)
            colors.append(col)
            seen.add(part)
    m.verts,m.faces,m.colors=list(mapping),faces,colors
    o=m.finish()
    o['asset_id']='atlas:vehicle:sedan-'+key
    o['revision']=1
    o['tier']='fictional'
    return o
def blend(y,knots):
    for (a,h),(b,k) in pairs(knots):
        if y<=b:
            u=max(0,(y-a)/(b-a))
            return h+(k-h)*u*u*(3-2*u)
    return knots[-1][1]
def haunch(y):
    return blend(y,[(-2.18,.894),(-1.57,.915),(-.2,.87),(.89,.851),(1.37,.859),(2.18,.745)])
def width(y):
    return blend(y,[(-2.18,.842),(-1.47,.925),(.05,.896),(1.36,.918),(2.18,.826)])
def corner(y,u):return y-(1 if y>0 else -1)*.138*u**4*max(0,(abs(y)-1.87)/.31)**1.3
def lower(y):
    d=min(abs(y-a) for a in axles)
    return .334+sqrt(max(0,.374**2-d*d)) if d<=.37400001 else .183
def section(y,s):
    r,z=width(y),haunch(y)
    floor=lower(y)
    result=[]
    for u,h in [(0,.02),(.54,.012),(.71,.004),(.765,.009),(.826,.015),(.887,.011),(.934,0),(.976,-.032),(1,-.092)]:
        result.append((s*r*u,corner(y,u),z+h))
    for u,k in [(.996,.19),(.99,.48),(.967,.83),(.961,.9),(.943,1),(.77,1)]:
        result.append((s*r*u,corner(y,u),(z-.092)*(1-k)+floor*k))
    return result
def shell():
    m=Mesh('Car')
    stations=seq(-2.18,-1.718,7)
    for i,a in enumerate(axles):
        stations.extend(a-.374*cos(t) for t in seq(0,pi,22))
        stations.extend(seq(a+.378,axles[1]-.378 if not i else 2.18,14 if not i else 8))
    for s in sides:
        rows=[section(y,s) for y in stations]
        panel(m,rows,[paint,paint,pearl,edge,pearl,paint,deep,pearl,paint,paint,deep,pearl,deep,ink])
        for y in (-2.18,2.18):
            row=section(y,s)
            # Wrap the apron and bumper around the corners at the same stations.
            panel(m,[[(x,v,z),(x,v,.755 if y<0 else .641)] for x,v,z in row[:9]],[paint])
            levels=[(.755 if y<0 else .641,0),(.605,0),(.528,.002),(.457,.022),(.424,.026),(.305,.02),(.25,.011),(.183,0)]
            cols=[]
            for u in seq(0,1,20):
                cols.append([(s*width(y)*u*(1-.05*max(0,(.71-z)/.527)),corner(y,u)+d*y/abs(y),z) for z,d in levels])
            panel(m,cols,[paint,deep,paint,pearl,paint,deep,under])
        for a in axles:
            arch=[]
            for t in seq(-.335,pi+.335,27):
                arch.append([(s*x,a+r*cos(t),.334+r*sin(t)) for x,r in
                            [(.679,.359),(.921,.359),(.934,.365),(.94,.38),(.922,.396),(.895,.408)]])
            panel(m,arch,[ink,ink,under,pearl,paint])
        # Four independent handle recesses, door shuts and rocker reveals.
        for start,stop in [(-.926,-.119),(-.119,.938)]:
            trace(m,[(s*width(start)*u,start+v,z) for u,v,z in
                     [(.943,.025,.197),(.979,.014,.34),(.994,0,.59),(1,0,.762),(.976,.03,haunch(start)-.03)]],.005,ink)
            x=width(start+.146)
            m.box(s*x,start+.155,.734,.026,.187,.046,under)
            m.box(s*(x+.015),start+.161,.74,.021,.152,.024,steel)
        trace(m,[(s*.889,.933,z) for z in (.226,.74)],.005,ink)
        m.box(s*.875,0,.191,.05,1.914,.058,under)
        m.box(s*.903,0,.207,.01,1.83,.016,steel)
    m.box(0,0,.184,1.42,4.117,.06,ink)
    finish(m,'body')

def wheels():
    for s in sides:
        for i,a in enumerate(axles):
            m=Mesh(('Port' if s<0 else 'Starboard')+(' front alloy' if i else ' rear alloy'))
            def p(t,r,x):return (s*x,a+r*cos(t),.334+sin(t)*r)
            def ring(coords,colors,n=32):
                panel(m,[[p(t,r,x) for r,x in coords] for t in seq(0,tau,n)],colors)
            ring([(.225,.704),(.305,.704),(.332,.729),(.332,.87),(.321,.897),(.298,.913),(.257,.918),(.239,.915),(.234,.919)],
                 [rubber,ink,rubber,ink,rubber,'23262a',rubber,ink])
            ring([(.234,.919),(.229,.925),(.213,.925),(.21,.906),(.211,.881)], [steel,chrome,grey,ink])
            ring([(.179,.899),(.168,.902),(.105,.902),(.097,.897),(0,.897)],[grey,steel,grey,ink],24)
            m.box(s*.901,a-.124,.348,.014,.061,.194,'metal:96392a')
            for j in range(10):
                t=tau*j/10
                for u in (-1,1):
                    m.face([p(t+.016*u,.063,.927),p(t+.077*u,.076,.93),
                            p(t+.139*u,.224,.922),p(t+.058*u,.22,.924)],chrome if u<0 else steel)
                m.face([p(t-.057,.068,.925),p(t+.057,.068,.925),p(t-.012,.19,.917)],grey)
            m.beam(p(0,0,.919),p(0,0,.934),.073,grey,12)
            for j in range(5):
                t=j*tau/5
                m.beam(p(t,.048,.929),p(t,.048,.94),.008,chrome,6)
            finish(m,'rim-'+str(i)+'-'+('left' if s<0 else 'right'))

def canopy():
    m=Mesh('Cabin | sloped rear glass and four doors')
    # Transverse hoops. Each follows both tumblehome and the crown of the roof.
    profile=[(-1.746,.798,.871),(-1.596,.803,.953),(-1.51,.802,.999),(-1.18,.748,1.178),
             (-.835,.682,1.323),(-.745,.673,1.349),(-.619,.665,1.373),(-.41,.659,1.385),
             (-.161,.655,1.383),(.08,.651,1.362),(.19,.652,1.334),(.243,.656,1.311),
             (.454,.684,1.206),(.809,.747,1.006),(.941,.775,.927),(1.024,.786,.85)]
    a=[0,.23,.44,.612,.74,.849,.897,.925,.952,.98,1]
    for s in sides:
        rows=[]
        for y,r,h in profile:
            pts=[(s*r*t,y+(1 if y<0 else -1)*.124*t*t*min(1,abs(y)/.7),h-.034*t*t-.051*t**10) for t in a]
            rows.append(pts)
        for j,(v,w) in enumerate(pairs(rows)):
            col=[glass]*6+[ink,paint,pearl,paint] if j in (2,3,11,12,13) else [paint]*7+[deep,pearl,paint]
            panel(m,[v,w],col)
        for j,(v,w) in enumerate(pairs(rows)):
            l,r=v[-1],w[-1]
            def side(p):
                x,y,z=p
                base=.871-.019*y
                return [p,(x+s*.008,y,z-.023),(s*.801,y,base+.026),(s*.807,y,base-.013),(s*.816,y,base-.048)]
            col=glass if 4<=j<=12 and j!=7 else ink if j==7 else paint
            panel(m,[side(l),side(r)],[pearl,col,chrome,paint])
        # V-shaped glass seals and thin rear screen demister traces.
        trace(m,[v[7] for v in rows],.009,under)
        for j in [2,4,11,14]:
            trace(m,rows[j][:8],.009,ink)
        for j in (2,3):
            for u in (.2,.4,.6,.8):
                pts=[Vector(v).lerp(Vector(w),u)+Vector((0,-.003,.003)) for v,w in zip(rows[j][:7],rows[j+1][:7])]
                trace(m,pts,.0012,'615342',3)
        # Tapered pedestal, oval shell, reflective insert and turn repeater.
        m.beam((s*.788,.71,.886),(s*.926,.682,.956),.043,ink)
        def oval(y,r,h):
            return [(s*(.953+r*cos(t)),y,.969+h*sin(t)) for t in seq(0,tau,18)]
        mirror=[oval(.603,.08,.043),oval(.61,.096,.056),oval(.666,.096,.057),oval(.719,.068,.046),oval(.74,.028,.019)]
        for j,(v,w) in enumerate(pairs(mirror)):panel(m,[[a,b] for a,b in zip(v,w)],[[ink,deep,paint,pearl][j]])
        m.face(mirror[0][:-1],'glass:566573')
        m.face(mirror[-1][:-1],paint)
        m.box(s*1.043,.645,.965,.009,.049,.008,'ffca6a')
    m.box(0,-1.54,.989,.317,.03,.026,under)
    m.box(0,-1.556,.991,.274,.011,.013,red)
    # Low-profile antenna set into the sloping rear crown.
    m.solid([(-.027,-.87,1.282),(-.028,-.696,1.342),(-.015,-.84,1.384)],
            [(.027,-.87,1.282),(.028,-.696,1.342),(.015,-.84,1.384)],deep)
    finish(m,'glass')
def rear():
    m=Mesh('Trunk | seals and wrapped tail lamps')
    def p(x,z,w=.0):
        # Lamp and trunk depths established relative to the bumper moulding.
        return (x,corner(-2.18,x/.842)-w,z)
    for s in sides:
        def path(seq,r,c,d):
            points=[p(s*x,z,d) for x,z in seq]
            trace(m,points,r,c)
        def strip(seq,c,d):
            m.face([p(s*x,z,d) for x,z in seq],c)
        # Pocket behind the number plate, deep scallop, paint lip and shut lines.
        strip([(0,.719),(.556,.748),(.557,.719),(.214,.628),(0,.631)],deep,.009)
        path([(0,.511),(.303,.51),(.491,.52),(.545,.539),(.574,.587),
              (.607,.748),(.641,.877)],.008,ink,.014)
        path([(0,.526),(.362,.525),(.483,.537),(.543,.555)],.007,pearl,.013)
        path([(0,.875),(.393,.866),(.609,.861),(.682,.889)],.01,under,.011)
        # A rising, broken pair of red crescents over dark red smoked lenses.
        shell=[(.314,.744),(.348,.777),(.506,.797),(.693,.825),(.817,.855),
               (.831,.811),(.83,.697),(.802,.657),(.692,.66),(.372,.694)]
        strip(shell,ink,.016)
        strip([(.335,.74),(.377,.766),(.648,.795),(.812,.829),(.816,.7),
               (.791,.671),(.702,.678),(.376,.705)],'metal:731721',.022)
        upper=[(.349,.745),(.514,.76),(.699,.786),(.794,.808),(.798,.716),
               (.778,.696),(.72,.693),(.43,.714),(.383,.723)]
        path(upper,.016,red,.031)
        path(upper[1:7],.005,'ff6463',.044)
        path([(.406,.742),(.704,.753),(.76,.762)],.009,'b8b0a0',.033)
        for i in range(10):
            x=.434+.032*i
            path([(x,.73+.042*(x-.43)),(x+.007,.752+.059*(x-.43))],.0025,chrome,.039)
        path([(.62,.675),(.637,.845)],.006,ink,.046)
        # Return panels wrap over the outside corners into the haunches.
        path([(.825,.803),(.845,.799),(.862,.791),(.876,.766)],.012,red,.019)
        # Lower diffuser and tubular finishers.
        path([(0,.326),(.49,.331),(.68,.348),(.765,.366)],.009,edge,.034)
        path([(.53,.338),(.595,.344),(.742,.36)],.016,ink,.041)
        path([(.548,.34),(.729,.356)],.009,'metal:d51222',.056)
        strip([(0,.162),(0,.289),(.594,.294),(.753,.318),(.78,.209),(.658,.174)],ink,.036)
        for x in (.133,.244,.357,.468):
            m.box(s*x,-2.183,.211,.019,.091,.112,grey)
        def tail(w,depth):
            return [(s*(.619+.084*cos(t)*w),-2.18-depth,.228+.045*sin(t)*w) for t in seq(0,tau,24)]
        a,b,c=tail(1.15,.022),tail(1,.051),tail(.846,.051)
        panel(m,[[v,w,z] for v,w,z in zip(a,b,c)],[grey,chrome])
        m.face(c[:-1],ink)
    m.box(0,-2.193,.626,.413,.03,.18,under)
    m.box(0,-2.21,.622,.361,.013,.157,grey)
    m.box(0,-2.218,.622,.335,.009,.137,'282b2c')
    for s in sides:
        for k in sides:m.beam((s*.135,-2.216,.622+k*.054),(s*.135,-2.229,.622+k*.054),.007,steel,8)
    # Integrated deck spoiler with fine metallic edge.
    rows=[]
    for t in seq(-1,1,28):
        x=t*.749
        y=corner(-2.18,x/.842)
        h=.947-.031*t*t
        rows.append([(x,y+.142,.899),(x,y+.024,h-.011),(x,y-.019,h),(x,y-.02,h-.019),(x,y+.009,.888)])
    panel(m,rows,[paint,pearl,edge,under])
    for r in (rows[0],rows[-1]):m.face(r,paint)
    finish(m,'rear')

def front():
    m=Mesh('Nose | slatted grille, intakes and projector lamps')
    for s in sides:
        def p(x,z,d=.012):return (s*x,corner(2.18,x/.826)+d,z)
        def path(seq,r,c,d=.014):trace(m,[p(x,z,d) for x,z in seq],r,c)
        def strip(seq,c,d=.013):m.face([p(x,z,d) for x,z in seq],c)
        grille=[(0,.619),(.334,.614),(.44,.357),(.291,.303),(0,.303)]
        strip(grille,ink,.029)
        path(grille,.013,steel,.031)
        for i in range(7):
            z=.337+i*.037
            x=.378-.008*i
            path([(0,z),(x*.68,z-.005),(x,z-.012)],.006,grey,.036)
        for i in range(7):
            x=.019+.047*i
            path([(x,.324),(x,.603)],.004,grey,.035)
        strip([(.382,.611),(.399,.687),(.804,.735),(.787,.567),(.541,.554)],ink,.021)
        for x in (.489,.665):
            m.beam(p(x,.632,.009),p(x,.632,.042),.051,chrome,16)
            m.beam(p(x,.633,.035),p(x,.633,.047),.039,'light:dddfe5',14)
        path([(.368,.665),(.512,.677),(.688,.691),(.792,.706),(.781,.611)],.014,'light:e9ecf2',.047)
        strip([(.482,.489),(.747,.501),(.769,.301),(.59,.291)],ink,.037)
        for i in range(4):
            path([(.536+.02*i,.469-.043*i),(.725,.477-.043*i)],.007,grey,.045)
        path([(0,.205),(.455,.205),(.738,.226),(.792,.263)],.023,under,.023)
        path([(.688,.297),(.766,.315)],.012,'light:ffe5c3',.052)
        trace(m,[(s*.712*width(y),corner(y,.712),haunch(y)+.008) for y in seq(1.02,2.18,14)],.005,under)
    finish(m,'front')

def author(target):
    assert bpy.app.version==(5,3,1) and not bpy.context.preferences.filepaths.use_scripts_auto_execute
    if any((target/name).exists() for name in ('rooms_car.blend','rooms_cockpit.blend')):
        raise FileExistsError('Use an empty staging folder')
    target.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.name='rooms_car'
    sc.unit_settings.system='METRIC'
    sc['asset_id']='atlas:vehicle:sedan'
    sc['revision']=1
    sc['frame']='metres, X right Y forward Z up, rig origin between axles'
    sc['axles']=axles
    shell()
    canopy()
    wheels()
    front()
    rear()
    bpy.context.view_layer.update()
    # Match the source shell envelope. The collision model does not change.
    low=(-1.049,-2.231,.0021)
    high=(1.049,2.2185,1.385)
    refs=[v for o in sc.objects for v in o.data.vertices]
    for axis in range(3):
        left=min(v.co[axis] for v in refs)
        right=max(v.co[axis] for v in refs)
        print(axis,left,right)
        assert low[axis]-.04<=left and right<=high[axis]+.04
        for v in refs:
            if axis==1 and v.co.y>2:
                # Fair the nose into the original front overhang without
                # flattening the grille relief or moving either axle.
                v.co.y=2+(v.co.y-2)*(high[axis]-2)/(right-2)
            else:v.co[axis]=min(high[axis],max(low[axis],v.co[axis]))
    for mat in bpy.data.materials:
        mat.metallic=.72 if mat.name.startswith('metal:') else .0
        mat.roughness=.18 if mat.metallic or mat.name.startswith('glass:') else .65
    for o in sc.objects:
        assert o.type=='MESH' and o['source']=='Matt Cook Land • Blender'
        assert not o.data.validate(verbose=True)
    print(len(sc.objects),'panels',sum(len(o.data.loop_triangles) for o in sc.objects),'triangles')
    bpy.ops.wm.save_as_mainfile(filepath=str(target/'rooms_car.blend'),compress=True,relative_remap=False)
    source=Path(__file__).resolve().parents[2]/'cities/canton/scenes/rooms_cockpit.blend'
    bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False,use_scripts=False)
    sc=bpy.context.scene
    assert not bpy.data.libraries and not bpy.data.texts
    sc.unit_settings.system='METRIC'
    sc['asset_id']='atlas:vehicle:sedan-cockpit'
    sc['revision']=1
    # Retain the existing driver view. Tint the painted hood and mirrors only.
    old=bpy.data.materials['metal:ad4733']
    new=material(paint)
    new.metallic=.72
    new.roughness=.18
    old.user_remap(new)
    bpy.ops.wm.save_as_mainfile(filepath=str(target/'rooms_cockpit.blend'),compress=True,relative_remap=False)
if __name__=='__main__':author(Path(sys.argv[sys.argv.index('--')+1]).resolve())
