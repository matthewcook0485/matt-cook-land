"""Canton retail fixtures. Run blender -b --factory-startup --python tools/shops.py -- ../research
Blender 4.3.2, Debian fonts-dejavu-core. Dimensions in m. X right, -Y facing viewer.
Original mesh studies for identification. No image textures or font files bundled.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from kit import *

def letters(label,w,h,y,z,col,depth=.12):
    curve=bpy.data.curves.new('shop lettering','FONT')
    curve.body=label
    curve.resolution_u=3
    curve.font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
    curve.extrude=.035
    ob=bpy.data.objects.new('drawing',curve)
    bpy.context.collection.objects.link(ob)
    mesh=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    mesh.calc_loop_triangles()
    ps=[v.co.copy() for v in mesh.vertices]
    ax,ay,az=zip(*ps)
    def unit(x,a):return (x-min(a))/(max(a)-min(a))-.5
    pts=[(w*unit(a,ax),y-depth*unit(c,az),z+h*unit(b,ay)) for a,b,c in ps]
    for t in mesh.loop_triangles:
        if t.normal.z<-.8:continue
        face([pts[i] for i in t.vertices],col if t.normal.z>.8 else tint(col,.58))
    bpy.data.objects.remove(ob,do_unlink=True)
def strip(p,q,r,s,c):
    # Sweep a strip of enamel from two consecutive cross-sections.
    a=[(x,-.126,z) for x,z in [p,q,s,r]]
    b=[(x,.05,z) for x,y,z in a]
    face(a,c);face(b[::-1],c)
    for i in (1,3):face([a[i],a[i-1],b[i-1],b[i]],tint(c,.79))

# Custom bent sheet channel lettering with a cream return and offset shadow.
from mathutils.geometry import tessellate_polygon
glyphs=[
(0,[(0,2.13),(.39,2.13),(.39,1.59),(.63,1.59),(.63,2.13),(1.02,2.13),(1.02,.56),(.99,.43),(.89,.34),(.62,.31),(.62,1.38),(.39,1.38),(.39,.31),(.2,.33),(.07,.41),(0,.54)]),
(1.11,[(0,1.69),(.397,1.69),(.397,.665),(.458,.58),(.58,.58),(.58,1.69),(.969,1.69),(.969,0),(.581,0),(.581,.32),(.3,.32),(.123,.36),(.025,.47),(0,.61)]),
(2.14,[(0,1.16),(.087,1.265),(.29,1.08),(.31,.96),(.245,.923),(.12,.998)]),
(2.27,[(0,2.13),(.403,2.13),(.403,.625),(.517,.67),(.91,2.13),(1.31,2.13),(.858,.623),(.76,.44),(.635,.355),(.48,.32),(0,.32),(0,.841),(.255,.841),(.255,1.09),(0,1.33)])]
e=[(.88,.32),(.39,.32),(.18,.39),(.041,.55),(0,.81),(0,1.24),(.074,1.48),(.207,1.64),(.455,1.72),(.698,1.68),(.867,1.55),(.935,1.37),(.935,.936),(.87,.866),(.501,.866),(.501,1.048),(.58,1.048),(.58,1.394),(.542,1.483),(.437,1.49),(.371,1.39),(.371,.739),(.431,.602),(.88,.54)]
for offset,path in glyphs+[(3.46,e),(4.49,e)]:
    # Tessellate each letter so the negative spaces survive export.
    for k,(dx,dz,d,c) in enumerate([(.065,-.091,.128,'76645a'),(.017,-.024,.02,'fffde9'),(0,0,-.05,'cd071b')]):
        points=[Vector(((x+offset-2.72)*1.32+dx,z-1.06+dz,0)) for x,z in path]
        area=sum(a.x*b.y-b.x*a.y for a,b in zip(points,points[1:]+points[:1]))
        if area<0:points.reverse()
        wire=[(x,d,y)for x,y,z in points]
        for tri in tessellate_polygon([points]):
            face([wire[i]for i in tri],c)
        if k:
            for i,p in enumerate(wire):
                x,y,z=wire[i-1];X,Y,Z=p
                face([(x,y,z),(x,y+.092,z),(X,Y+.092,Z),p],tint(c,.72))
finish('shop-hyvee',0)
letters("McDonald’s",6.65,1.04,0,0,"fffcee")
finish('shop-mcd',10)
for s in [-1,1]:
    for i in range(31):
        a=pi*i/30
        def arc(w,h):return (s*.44+w*cos(a),-1.09+h*sin(a)+(.47 if s*cos(a)<0 else 0)*cos(a)**4)
        p,q=arc(.55,2.21),arc(.335,1.94)
        if i:strip(u,v,p,q,'ffbf00')
        u,v=p,q
finish('shop-arches',16)
rod((0,.1,0),(0,-.036,0),1.25,'fff1db',36)
for s in [-1,1]:
    for i in range(25):
        a=i*pi/24
        p=(.885*cos(a),s*(.504+.615*sin(a)))
        q=(p[0],s*.504)
        if i:strip(u,v,p,q,'ff8916')
        u,v=p,q
letters('BURGER',1.94,.411,-.118,.233,'d82b0c',.09)
letters('KING',1.74,.44,-.118,-.238,'d82b0c',.09)
finish('shop-bk',20)
# Green folded standing seam vestibule hood, two pitches.
profile=[(0,0),(-.96,0),(-.96,.75),(-.21,2.08),(0,2.08)]
for x in [-3.25,3.25]:face([(x,y,z)for y,z in profile],'183831')
for i in range(1,4):
    y,z=profile[i];Y,Z=profile[i+1]
    face([(-3.25,y,z),(3.25,y,z),(3.25,Y,Z),(-3.25,Y,Z)],'21443d')
    for j in range(17):
        x=(j-8)*.404
        rod((x,y,z),(x,Y,Z),.019,'132727',5)
finish('shop-hood',26)
# Seasonal nursery, reusable flower shelves and canopy.
for i in range(3):
    y=.4*i
    z=.19+.43*i
    box((0,y,z),(3.6,.41,.05),'b7b7ad')
    for s in [-1,1]:box((1.68*s,y,z/2),(.04,.04,z),'29282a')
    for j in range(10):
        x=(j-4.5)*.35
        rod((x,y,z),(x,y,z+.22),.108,'36312f',5,.146,False)
        rod((x,y,z+.18),(x,y,z+.38),.194,rng.choice(['426328','637c21','374d17']),5,.115,False)
        c=rng.choice(['f9d727','fffef6','cd1b36','f87b31','cd5488'])
        for k in range(3):
            a=k*tau/3+j;u=x+.113*cos(a);v=y+.113*sin(a)
            h=z+.38+rng.random()*.083
            bud=[(u-.092,v-.066,h),(u+.092,v-.066,h),(u+.049,v+.083,h),(u-.065,v+.081,h)]
            face(bud,c)
            for a in range(4):face([bud[a],bud[a-1],(u,v,h-.107)],c)
finish('shop-flowers',32)
for i in range(4):
    a=pi*i/2
    def p(x,y,z):return rotate((x,y,z),a)
    rod(p(1.38,-1.38,-.2),p(1.38,-1.38,2.29),.031,'b4afa8',5)
    face([p(-1.5,-1.5,2.32),p(1.5,-1.5,2.32),(0,0,3.14)],'d8152a')
    face([p(-1.5,-1.5,2.09),p(1.5,-1.5,2.09),p(1.5,-1.5,2.32),p(-1.5,-1.5,2.32)],'c80920')
letters('Hy-Vee',.84,.174,-1.517,2.204,'fffbf7',.012)
finish('shop-tent',37)
# Dual grill ordering station. Narrow island at the passenger side of menu.
box((0,0,3.1),(3.12,2.42,.26),'ffbc09')
box((0,0,2.935),(2.87,2.14,.093),'303034')
for x in [-1.24,1.24]:box((x,.87,1.4),(.142,.14,3.28),'4a4a48')
box((0,.83,1.56),(2.51,.2,1.31),'252525')
for i in [-1,0,1]:
    x=.815*i
    box((x,.715,1.56),(.786,.03,1.22),'ffeed2')
    for j in range(3):
        z=1.84-.35*j
        for k,c in enumerate(['b64d23','743725','709035','e39c42']):
            box((x-.19,.689,z+k*.047),(.302,.035,.048),c)
        for k in range(3):box((x+.165,.69,z+.112-k*.044),(.288,.03,.019),'653924')
box((1.04,-.31,.67),(.33,.36,1.64),'1d1d1d')
for i in range(9):box((1.04,-.496,1.348-i*.018),(.23,.02,.009),'878889')
finish('shop-order',42)
# Mounded boxwood hedge with individual blossom clusters and timber mulch.
box((0,0,.04),(4.61,1.12,.138),'6b4935')
for s in [-1,1]:box((0,.58*s,.057),(4.74,.11,.22),'c0b4a1')
for i in range(5):
    x=.904*(i-2)
    prev=None
    for j in range(5):
        a=pi*j/4
        ring=[]
        for k in range(8):
            radius=(.44+rng.uniform(-.065,.073))*sin(a)
            ring.append((x+cos(k*tau/8)*radius,.15+sin(k*tau/8)*radius,.49-.421*cos(a)+rng.uniform(-.035,.035)))
        if prev:
            for k in range(8):
                face([prev[k-1],prev[k],ring[k],ring[k-1]],tint(rng.choice(['415623','597338','526727']),.5+j*.126))
        prev=ring
box((0,-.386,.173),(4.44,.245,.12),'45632d')
for i in range(28):
    x=(i-13.5)*.159
    z=rng.uniform(.286,.41)
    c=rng.choice(['ffde3a','c92b19','fff4be'])
    face([(x-.112,-.49,.19),(x+.111,-.49,.19),(x+.053,-.356,z),(x-.057,-.35,z)],'698032')
    face([(x-.07,-.449,z-.082),(x+.074,-.449,z-.082),(x+.062,-.353,z+.028),(x-.072,-.353,z+.024)],c)
    face([(x-.073,-.35,z+.022),(x+.057,-.354,z+.027),(x+.03,-.27,z-.057),(x-.087,-.27,z-.065)],c)
finish('shop-hedge',48)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(EDIT/'Canton-businesses.blend'),compress=True)
