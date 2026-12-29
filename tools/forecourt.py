"""Editable static parking and pavement furniture for local retail lots.
blender -b --factory-startup --python tools/forecourt.py -- ../research
No decals, source images, license plates or other identifying details.
"""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
from kit import *

black, rubber, alloy, glass = '1e2125','232228','c7c9c6','2c414f'

def parked(name, paint, high, bed=False):
    # Body built up in horizontal rings with clipped corners. Nose is -Y.
    a = 1 if high else .927
    length = 2.49 if bed else 2.32
    h = .97 if high else .813
    def loop(z,w,f,b,m=.18):
        return [(x,y,z) for x,y in [(-w+m,f),(w-m,f),(w,f+m),(w,b-m),
          (w-m,b),(-w+m,b),(-w,b-m),(-w,f+m)]]
    def wrap(r,s,c):
        for i in range(8):
            face([r[i-1],r[i],s[i],s[i-1]],c if isinstance(c,str) else c[i])
    r=loop(.158,a*.945,-length+.11,length-.087)
    face(r[::-1],black)
    for z,w,f,b,c in [(.32,a,-length,length,black),
                      (.41,a,-length,length,paint),(.52,a,-length+.063,length-.06,tint(paint,.84)),
                      (h-.147,a,-length+.08,length-.098,paint),
                      (h,a-.077,-length+.214,length-.141,tint(paint,1.09))]:
        t=loop(z,w,f,b)
        wrap(r,t,[c]*8);r=t
    face(r,paint)
    front=-1.255 if high else -1.34
    back=.86 if bed else 2.103 if high else 1.59
    crown=1.77 if high else 1.435
    def cab(k):
        return loop(h+(crown-h)*k,a-.078-.134*k,front+(.51 if high else .745)*k,
                    back-(.182 if high else .575)*k,.089)
    for i,j,tone in [(0,.07,black),(.07,.53,glass),(.53,.88,'536d7d'),(.88,.947,black)]:
        wrap(cab(i),cab(j),[paint,tone,paint,tone,paint,tone,paint,tone])
    wrap(cab(.947),cab(1),paint)
    face(cab(1),paint)
    if bed:
        box((0,1.566,h), (1.61,1.22,.041),black)
        for s in [-1,1]:box((.881*s,1.623,h+.034),(.092,1.34,.064),alloy)
    for s in [-1,1]:
        for y in ([-.075,1.082] if high and not bed else [-.015]):
            face([(s*(a-.074),y-.064,h),(s*(a-.074),y+.069,h),
                  (s*(a-.203),y+.092,crown-.028),(s*(a-.203),y-.066,crown-.028)][::s],black)
        for y in [-.191,.72]:
            box((s*a,y,h-.174),(.035,.185,.036),alloy)
        box((s*(a+.039),front+.327,h+.132),(.192,.201,.135),black)
        box((s*(a+.049),front+.325,h+.172),(.198,.214,.082),paint)
        for k in [-1,1]:
            y=k*(length-.765)
            # One visible face and contrasting concentric hub rings per wheel.
            r=.371 if high else .333
            for rad,offset,col in [(r+.048,-.005,black),(r,.016,rubber),(.215,.022,alloy),(.147,.027,'535354'),(.065,.03,alloy)]:
                face([(s*(a+offset),y+rad*cos(i*tau/12),r+rad*sin(i*tau/12)) for i in range(12)][::s],col)
            rod((s*(a-.18),y,r),(s*(a+.016),y,r),r,rubber,12,caps=False)
        box((s*.649,-length+.069,h-.247),(.434,.12,.168),'ebe5db')
        box((s*.788,-length-.004,h-.253),(.111,.046,.106),'fdb452')
        box((s*.678,length-.099,h-.211),(.373,.116,.246),'a21516')
        box((s*.626,length-.03,h-.245),(.204,.032,.041),'ffdfa5')
    box((0,-length+.058,h-.317),(.841,.106,.347),black)
    for k in range(3):box((0,-length-.01,h-.434+.103*k),(.783,.025,.019),alloy)
    box((0,length-.086,.473),(.351,.124,.137),'969491')
    finish('lot-'+name,len(objects)*5)

parked('sedan','8f2523',False)
parked('wagon','446281',True)
parked('truck','e2e0d8',True,True)
parked('silver','989fa4',False)

# Nested grocery carts with wire baskets, plastic child seats and red grips.
for j in range(3):
    x=j*.259
    for s in [-1,1]:
        v=s*.261
        box((x,v,.213),(.891,.037,.055),alloy)
        rod((x-.4,v,.198),(x-.549,v,1.011),.022,alloy,5)
        for i in range(4):
            box((x,v,.554+i*.109),(.856,.024,.026),alloy)
        for i in range(6):
            box((x-.405+.163*i,v,.709),(.021,.024,.342),alloy)
        for k in [-.365,.372]:
            rod((x+k,v-.041,.101),(x+k,v+.041,.101),.092,black,7)
    box((x+.417,0,.716),(.032,.523,.338),'8d938e')
    box((x-.303,0,.621),(.215,.481,.046),'b42625')
    rod((x-.551,-.29,1.011),(x-.551,.29,1.011),.032,'c42322')
finish('lot-carts',21)

# Steel litter bin with curved lid and brushed foot ring.
lathe((0,0,0),[(h,r) for r,h in [(.302,.01),(.302,.102),(.318,.109),(.318,.828),(.349,.846),(.349,.922),(.273,.99),(.08,1.004)]],'464747',12)
for i in range(16):
    a=i*tau/16
    box((.319*cos(a),.319*sin(a),.474),(.032,.052,.713),'292828',a)
for y in [-.319,.319]: box((0,y,.739),(.281,.024,.148),'141514')
finish('lot-bin',24)

# Round blue dining tables at Hannam's.
blue='1960a0'
rod((0,0,.744),(0,0,.826),.686,blue,16)
for s in (-1,1):
    for k in (-1,1):
        p=(.691*s,.691*k,.409)
        rod((.23*s,.23*k,.765),(.45*s,.45*k,.036),.045,black)
        rod((.45*s,.45*k,.036),p,.047,black)
        rod(p,(p[0],p[1],.491),.289,blue,12)
finish('lot-table',27)
# Tapered cast planters with patinated lip and overlapping lobed foliage.
def planter(name,petals):
    lathe((0,0,0),[(0,.233),(.057,.243),(.478,.322),(.498,.359),(.564,.353),(.581,.278),(.54,.257,'412d1e')],'795b46',12)
    for i in range(47):
        a=i*2.4
        t=.23+.743*(i/47)
        r=.396*t
        base=Vector((0,0,.593))
        c=Vector((r*cos(a),r*sin(a),1.025-.363*t*t+rng.uniform(-.062,.032)))
        side=Vector((-.096*sin(a),.096*cos(a),0))
        mid=base*.28+c*.72+Vector((0,0,.084))
        tip=c+Vector((.053*cos(a),.053*sin(a),-.044))
        leaf=rng.choice(['466229','637632','758f33','45672d','71892b'])
        face([base,mid-side,tip,mid+Vector((0,0,.061))],leaf)
        face([base,mid+Vector((0,0,.061)),tip,mid+side],tint(leaf,.87))
        if i%3==2:
            p=mid+Vector((0,0,.094))
            for j in range(5):
                k=a+j*tau/5
                v=Vector((.07*cos(k),.07*sin(k),.037))
                w=Vector((-.038*sin(k),.038*cos(k),0))
                face([p,p+v-w,p+v*1.26,p+v+w],petals if i%2 else 'f7dfae')
    finish(name,31)
planter('lot-planter','e56b57')
# Projecting enamel script, tea and saucer. Reference: Chamber Courier, June 2022 p3.
def stroke(coords,r=.042,color='ffd826',depth=-.066):
    vv=[Vector((x,depth,z)) for x,z in coords]
    for i,(p,q) in enumerate(zip(vv,vv[1:])):
        v=(q-p).normalized()
        n=Vector((-v.z,0,v.x))*r
        a=p-v*r*.46; b=q+v*r*.46
        face([a-n,b-n,b+n,a+n],color)
def oval(x,z,w,h,col,d):
    face([(x+w*cos(i*tau/18),d,z+h*sin(i*tau/18)) for i in range(18)],col)
letters={
'C':[(.5,.48),(.55,.667),(.502,.818),(.37,.844),(.2,.755),(.067,.509),(.032,.251),(.092,.108),(.204,.046),(.43,.087),(.586,.26)],
'u':[(.006,.459),(.026,.127),(.111,.074),(.277,.228),(.327,.469),(.303,.087),(.447,.116),(.529,.248)],
'p':[(0,.432),(.037,-.224),(.076,.312),(.257,.486),(.383,.395),(.367,.198),(.255,.079),(.091,.137),(.32,.077),(.46,.216)],
'o':[(.32,.402),(.168,.452),(.062,.337),(.034,.167),(.12,.058),(.246,.09),(.345,.299),(.317,.423),(.191,.38),(.378,.284),(.466,.33)],
'f':[(.296,.65),(.344,.791),(.244,.802),(.145,.609),(.142,-.155),(.203,-.174),(.238,-.088),(.149,.302),(.046,.381),(.332,.426)],
'a':[(.315,.385),(.2,.445),(.044,.301),(.036,.107),(.121,.065),(.275,.193),(.324,.456),(.318,.094),(.418,.079),(.537,.274)],
'n':[(.034,.447),(.054,.077),(.108,.305),(.262,.461),(.35,.39),(.358,.123),(.457,.071),(.552,.203)],
't':[(.259,.748),(.148,.207),(.187,.077),(.3,.082),(.435,.213)]}
x=-2.526
for glyph in 'Cup of Canton':
    if glyph==' ':
        x+=.179;continue
    path=[(x+k+.065*v,v-.26)for k,v in letters[glyph]]
    stroke(path,.052)
    if glyph=='t':stroke([(x,.113),(x+.43,.153)],.043)
    x+=max(k for k,v in letters[glyph])-.046
x=-2.963
face([(x-.258,-.07,.269),(x-.159,-.07,-.389),(x+.175,-.07,-.389),(x+.263,-.07,.269)],'ffdd77')
oval(x,.292,.255,.117,'fff7e7',-.082)
stroke([(x-.144,.613),(x+.038,.18)],.027,'fff4e4',-.113)
for k in range(6):oval(x-.069+.145*(k%2),-.248+.157*(k//2),.039,.039,'493526',-.093)
x=2.987
oval(x,-.291,.441,.09,'fff5e6',-.088)
oval(x,-.096,.312,.204,'fffbea',-.094)
oval(x,.009,.299,.079,'5d3825',-.106)
stroke([(x,.075),(x+.104,.27),(x+.041,.391),(x-.057,.472),(x,.611)],.031,'ffe178')
finish("lot-cup",36)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(EDIT/'Canton-curbside.blend'),compress=True)
