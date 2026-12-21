"""Ornamental plantings at Jones Park and the public shore. No source photos."""
import sys,json
from pathlib import Path
from collections import Counter
from math import sin,cos,tau,pi,hypot,ceil,dist,atan2
from random import Random
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'author'))
from kit import Mesh,instance,plant
from landmarks import Frame
from land import ROOT,ground,data,drape,_area
from life import rectangle
from mathutils import Vector
rng=Random(64637)
u=rng.uniform
pick=rng.choice
stats=Counter()
obstacles=[]
iron='metal:222c2b'
brass='metal:ad804a'
steel='metal:667371'
oak='wood:895735'
pitch='wood:503929'
sandstone='concrete:ac9a7a'
gray='wood:766147'
bark='wood:5a402b'
green=['374421','647533','809346','495f27','6c8141','9ba052']
pine=['1a3c24','486337','284d26','2b4920','6b8533','60712d']
petals=[('d997ad','dd74a0','ffb9c9'),('eee4b7','fff3cd','ded9a0'),('d98220','f2ba1b','ffe15f')]
def finish(m,asset):
    o=m.finish()
    o['tier']='fictional'
    o['asset_id']='canton:prop:'+asset
    o['revision']=1
    stats['staticTriangles']+=len(o.data.loop_triangles)

def collide(f,w,d):
    obstacles.append(rectangle(f.x,f.y,-f.a,w/2,d/2))

def vec(a,r,h=0):
    return Vector((r*cos(a),r*sin(a),h))

def clump(m,p,r,a,shade):
    # Arched ovate foliage. A folded midrib leaves one side in shade.
    p=Vector(p)
    for k in range(10):
        a+=2.39
        t=u(.69,1.09)*r
        end=p+vec(a,t*(1-.05*k),t*(.11+k*.092))
        mid=(p+end)/2+vec(a,.102*t,.335*t)
        rib=vec(a+pi/2,t*u(.184,.313),-.086*t)
        left=mid+rib
        right=mid+Vector((-rib.x,-rib.y,rib.z))
        for q,c in ((left,pick(shade[1:])),(right,pick(shade[:4]))):
            m.face([p,q,mid],c)
            m.face([mid,q,end],pick(shade[1:] if q==left else shade[:4]))

def daisies(m,p,a,h,palette):
    p=Vector(p)
    top=p+vec(a,.145,h)
    wing=vec(a+pi/2,.011)
    m.face([p-wing,p+wing,top+wing*.5,top-wing*.5],'587332')
    for side in [-1,1]:
        t=p.lerp(top,.37+.11*side)
        m.face([t-wing*2,t+wing*2,t+vec(a+side*1.22,.145,h*.2)],pick(pine))
    for i in range(9):
        theta=i*tau/9+a
        side=vec(theta+pi/2,.018)
        tip=top+vec(theta,u(.069,.094),u(-.052,-.017))
        m.face([top,tip-side,tip+side],pick(palette))
    center=top+Vector((0,0,.028))
    for i in range(6):
        m.face([top+vec(i*pi/3,.029,-.007),top+vec((i+1)*pi/3,.029,-.007),center],pick(('643018','9b561c','bf6822')))

def hydrangea(m,a,shade):
    clump(m,(0,0,0),.472,a,pine)
    clump(m,(0,0,.182),.37,a+.76,green)
    for i in range(4):
        p=vec(a+i*2.4,.23 if i else 0,.626-i*.056)
        r=u(.117,.164)
        for j in range(32):
            h=-.42+j*.045
            normal=vec(j*2.4,(1-h*h)**.5,h)
            axis=normal.orthogonal().normalized()
            tang=normal.cross(axis)
            q=p+normal*r
            m.face([q+axis*.054,q+tang*.046,q-axis*.049,q-tang*.051],pick(shade))

def prototypes():
    for i,name in enumerate(['Blush','Lemon','Aster','Sedge','Cornel','Rock']):
        m=Mesh('Botanic | '+name)
        if i<2:
            hydrangea(m,1.83*i,('8c5483','be89b0','dab3ce','ae789e') if not i else ('ddd6a0','eeedd3','fff9dc','acc27a'))
        if i==2:
            clump(m,(0,0,0),.345,.45,pine)
            for j in range(8):
                daisies(m,vec(j*2.399,u(.061,.215)),j*2.399,u(.34,.684),petals[0] if j%3 else petals[2])
        if i==3:
            for j in range(19):
                a=j*2.39
                h=u(.25,.66)
                p=vec(a,.042)
                mid=vec(a,u(.105,.167),.72*h)
                tip=vec(a,u(.232,.371),h)
                w=vec(a+pi/2,.018)
                m.face([p-w,p+w,mid+w,mid-w],pick(pine))
                m.face([mid-w,mid+w,tip],pick(green))
            for j in range(3):
                a=2.399*j
                daisies(m,vec(a,.145),a,u(.613,.923),petals[2])
        if i==4:
            for k in range(8):
                a=k*2.399
                q=vec(a,.354,u(.331,.937))
                m.beam((0,0,0),q,.011,pitch,3)
                clump(m,q,.296,a,pine if k%2 else green)
        if i==5:
            for j in range(6):
                a=j*2.399
                p=vec(a,(j**.5)*.215)
                rock(m,p.x,p.y,0,u(.175,.326))
        o=m.finish()
        o['model']='Street Garden '+name
        stats['prototypeTriangles']+=len(o.data.loop_triangles)

def plant_at(name,x,y,scale,offset=0):
    stats[name]+=1
    instance('Street Garden '+name,x,y,ground(x,y)+offset,scale*u(.83,1.22),scale*u(.83,1.22),scale*u(.85,1.17),u(0,tau))

def rock(m,x,y,z,r):
    a=u(0,tau)
    n=6
    base=Vector((x,y,z))
    ring=[base+vec(a+k*tau/n,r*u(.81,1.09),r*u(-.36,.192)) for k in range(n)]
    top=base+vec(a,.17*r,r*u(.39,.81))
    color=pick([('75695a','978576','b4a690','bfb4a1'),('696560','888077','aaa295','bcb19b'),('5d5349','79675b','887565','ab9886')])
    for j in range(n):
        p,q=ring[j-1],ring[j]
        m.face([p,q,top],pick(color[1:]))
        m.face([p,q,Vector((q.x,q.y,z-r*.63)),Vector((p.x,p.y,z-r*.63))],pick(color[:2]))

def litter(m,x,y,base,n,spread):
    for _ in range(n):
        a=u(0,tau)
        r=u(.035,.10)
        p=Vector((x+u(-spread,spread),y+u(-spread,spread),0))
        p.z=ground(p.x,p.y)+base+u(.001,.007)
        d=vec(a,r,.007)
        w=vec(a+pi/2,r*.434,.008)
        m.face([p,p+d*.45+w,p+d,p+d*.53-w*.93],pick(('ce9a44','94663c','b88542','d7ad4c','81522f','594521')))
        stats['fallenLeaves']+=1

def jones():
    m=Mesh('Jones | Hostas, coneflowers, cast bench scrolls')
    # Existing brick beds and urns remain. Use staggered clusters to close gaps.
    for x in [-3.9,7.22]:
        for y,length in [(-31,5.1),(-16.5,3.1),(-7.28,4.15)]:
            n=round(length/.455)
            for j in range(n):
                a=x+u(-.122,.122)
                b=y+(j+.5)*length/n-length*.5
                plant_at(('Blush','Aster','Lemon','Aster')[j%4],a,b,u(.86,1.34),.055)
                if j%2==0:
                    plant_at('Aster',a+(.25 if x<0 else -.25),b,.78,.055)
                litter(m,x+(.724 if x<0 else -.724),b,.015,4,.192)
        # Timber-framed urns beneath the return of the approach.
        for y in [-12.44,-22.05]:
            if x<0 and y==-22.05:continue
            plant_at('Cornel',x+(-.409 if x<0 else .431),y,1.13)
    for x,y,size in json.loads((ROOT/'life-gardens.json').read_text())['Jones Park']['trees']:
        for k in range(4):
            a=k*pi/2+.28
            plant_at(pick(('Aster','Lemon','Blush')),x+.613*cos(a),y+.613*sin(a),u(.55,.93),.055)
        for j in range(9):
            a=j*tau/9
            litter(m,x+1.076*cos(a),y+1.076*sin(a),.009,5,.367)
    # A thin fringe of tilted grass blades at the pavement returns.
    for x,s in ((-3.025,-1),(6.342,1),(-11.348,1),(14.811,-1)):
        for _ in range(210):
            y=u(-34.87,-4.64)
            px=x+s*u(.067,.441)
            p=Vector((px,y,ground(px,y)+.008))
            for j in range(4):
                a=u(0,tau)
                d=vec(a,.017)
                m.face([p-d,p+d,p+vec(a+pi/2,.056,u(.041,.143))],pick(green))
    # Existing seats have two shoulder brackets. Add cast curved arms, feet and fixings.
    benches=[(-3.31,-26.4,1),(6.66,-26.4,-1),(-3.41,-19.8,1),(6.8,-19.8,-1),
             (-3.36,-10.96,1),(6.61,-10.96,-1),(-6.57,-4.27,0),(9.10,-4.28,0),
             (-4.15,16.3,1),(8.25,16.28,-1),(-6.58,24.2,0),(6.13,24.2,0)]
    for x,y,j in benches:
        f=Frame(m,x,y,j*pi/2,ground(x,y)+.064)
        for s in (-1,1):
            u0=s*.661
            for t in (-1,1):
                f.box(u0,t*.274,.008,.119,.145,.046,iron)
                f.post(u0+.034*s,t*.267,.022,.044,.015,brass)
            curve=[(u0,.218,.655),(u0,.012,.681),(u0,-.204,.668),(u0,-.276,.62),
                   (u0,-.291,.552),(u0,-.23,.517),(u0,-.203,.549)]
            for a,b in zip(curve,curve[1:]):f.beam(a,b,.023,iron,5)
            for i in range(4):
                f.beam((u0,.194+.018*i,.569+i*.093),(u0,.154+.018*i,.569+i*.093),.014,brass,6)
    # Roof eave corbels, turned post bases and an open spindle frieze.
    z=ground(1.7,4.2)+.614
    for k in range(8):
        a=k*pi/4
        f=Frame(m,1.7+4.873*cos(a),4.2+4.873*sin(a),a+pi/2,z)
        for t in (-1,1):
            f.beam((t*1.87,-.145,2.306),(t*1.187,-.145,2.792),.047,'wood:cbb59b',4)
            for h,r in [(.555,.166),(.627,.142),(2.164,.153),(2.23,.165)]:
                f.post(t*2.018,0,h,h+.046,r,'wood:f4e5c7')
        f.box(0,-.201,3.044,3.97,.068,.039,'wood:d8c29d')
        for j in range(23):
            f.box((j-11)*.163,-.19,3.138,.039,.048,.156,'wood:f1dfbb')
    finish(m,'jones-gardens')

def bench(f):
    # Five hardwood seat boards and three weathered, tilted back boards.
    for i in range(5):
        y=(i-2)*.103
        f.box(0,y,.511,1.866,.094,.055,pick((oak,'wood:96623e','wood:7c492a')))
        f.box(0,y-.045,.533,1.852,.006,.009,'wood:b58b58')
    for j in range(3):
        y=.214+j*.036
        z=.648+j*.148
        f.box(0,y,z,1.879,.065,.128,pick((oak,'wood:89502b','wood:915329')))
        f.box(0,y+.033,z+.056,1.858,.007,.014,'wood:b78045')
    for s in (-1,1):
        x=s*.737
        for y in [-.242,.247]:
            f.box(x,y,.063,.141,.156,.046,iron)
            f.post(x+.039*s,y,.088,.109,.017,brass)
            f.beam((x,y,.057),(x,y*.67,.462),.052,iron)
        f.beam((x,.14,.455),(x,.34,.983),.048,iron)
        f.box(x,0,.443,.099,.596,.081,iron)
        for j in range(3):
            y=.214+j*.036
            z=.648+j*.148
            f.beam((x,y-.043,z),(x,y+.097,z),.021,brass)
        curve=[(x,.264,.736),(x,.04,.749),(x,-.153,.741),(x,-.244,.701),
               (x,-.292,.635),(x,-.251,.571),(x,-.189,.59),(x,-.184,.636)]
        for p,q in zip(curve,curve[1:]):f.beam(p,q,.027,iron)
        for i in range(8):
            a=i*pi/8
            b=(i+1)*pi/8
            f.beam((x,.213*cos(a),.26+.118*sin(a)),(x,.213*cos(b),.26+.118*sin(b)),.026,iron)
    f.box(0,.327,.944,.211,.011,.068,brass)
    collide(f,1.89,.712)
    stats['benches']+=1

def outlook():
    m=Mesh('Lake Canton | Timber overlook')
    f=Frame(m,4653.1,1950,-.58689)
    for j in range(-18,9):
        # The north bank is graded. Every stone and crushed-lime panel follows the facets.
        f.strip(j+.5,-.227,1,3.708,.039,'concrete:b29c7d')
        for i in range(2):
            side=(-1,1)[i]
            for k in range(6):
                x=j+k/6
                y=-.227+1.85*side
                depth=u(.064,.366)
                f.paint([(x,y),(x+.167,y),(x+.09,y+side*depth)],.038,pick(('9c886b','b59a76','ad956e')))
                a,b=f.xy(x,y+side*depth)
                rock(m,a,b,ground(a,b),u(.03,.086))
                if k%2==0:litter(m,a,b,.046,3,.184)
        for k in range(22):
            a,b=f.xy(j+u(0,1),u(-1.97,1.52))
            rock(m,a,b,ground(a,b)+.041,u(.014,.048))
        a,b=f.xy(j+.68,u(-1.96,1.38))
        litter(m,a,b,.047,5,.307)
    for j in [-4.13,-11.93,4.28]:
        g=f.local(j,-2.212)
        # Flatten only the small seat plinth above the sampled grade.
        g.datum=max(ground(x,y) for x,y in rectangle(g.x,g.y,-g.a,1.123,.553))+.042
        g.box(0,0,-.185,2.26,1.134,.46,'concrete:a9987d')
        bench(g)
    for start,n in [(-16.1,5),(-2.76,4)]:
        last=None
        for j in range(n):
            x=start+2.1*j
            g=f.local(x,1.854)
            g.box(0,0,.38,.193,.189,1.109,gray)
            g.box(0,0,.926,.202,.199,.041,'wood:a28c65')
            for v in (-.106,.106):
                g.beam((-.019,v,.733),(.024,v,.935),.009,pitch,3)
                g.beam((0,0,.573),(0,v,.573),.024,iron,6)
            if last:
                p=last.p(0,0,.58)
                q=g.p(0,0,.58)
                m.beam(p,q,.107,gray,4)
                collide(f.local(x-1.05,1.854),2.282,.205)
                stats['railSpans']+=1
            last=g
    for i,(x,y,s) in enumerate([(-7.61,-2.357,.964),(-15.29,-1.821,1.047),(7.55,-2.344,.891)]):
        g=f.local(x,y)
        instance('Tree '+str(4+i),g.x,g.y,g.datum,s,s,s*1.052,u(0,tau))
        collide(g,.773,.773)
        stats['ornamentalTrees']+=1
        for k in range(10):
            a=k*tau/10
            p=g.xy(.613*cos(a),.613*sin(a))
            litter(m,*p,.019,7,.213)
            if k%3==0:plant_at('Sedge',*p,.874)
    # Slatted litter bin near the outer bay.
    g=f.local(-9.596,-1.623)
    g.post(0,0,-.057,.838,.287,'24352b')
    for j in range(17):
        a=j*tau/17
        g.box(.294*cos(a),.294*sin(a),.476,.036,.069,.813,'metal:304938',a)
    for h in (.13,.843):g.post(0,0,h,h+.063,.321,iron)
    g.post(0,0,.906,.912,.237,'172522')
    collide(g,.644,.644)
    finish(m,'shore-lookout')

def dockwear(m,p,q,w,walkway=False):
    # Match the exact deck samples in the approved v22 landmark.
    # Lay planks between load-bearing beams, preserving the existing edge.
    angle=atan2(q[1]-p[1],q[0]-p[0])
    f=Frame(m,*p,angle,0)
    length=dist(p,q)
    spans=ceil(length/2.5)
    for i in range(spans):
        a,b=i*length/spans,(i+1)*length/spans
        height=.27 if walkway else .48
        za=ground(*f.xy(a,0))+height
        zb=ground(*f.xy(b,0))+height
        n=ceil((b-a)/.183)
        def knot(t,y,offset=0):
            return a+(b-a)*t,y,za+(zb-za)*t+offset
        for j in range(n):
            lo=(j+.015)/n
            hi=(j+.985)/n
            w1=w*.492
            f.panel([knot(lo,-w1,.016),knot(hi,-w1,.016),knot(hi,w1,.016),knot(lo,w1,.016)],
                    pick(('wood:ad916e','wood:9d8466','wood:bba587','wood:987d5e','wood:ae9574')))
            for side in (-1,1):
                f.panel([knot(lo,w1*side,.016),knot(hi,w1*side,.016),knot(hi,w1*side,-.042),knot(lo,w1*side,-.042)],'wood:735c41')
                t=(j+.47)/n
                y=side*(w1-.093)
                f.panel([knot(t+.006*cos(k*pi/2),y+.014*sin(k*pi/2),.021) for k in range(4)],iron)
            stats['planks']+=1
        for side in (-1,1):
            y=side*w*.5
            if walkway:
                f.beam((a,y,za+.968),(b,y,zb+.968),.049,'wood:997253',6)
                f.post(b,y,zb+.911,zb+1.047,.063,brass)
                continue
            if i%2:continue
            # Sleeve each existing pipe pile with cedar above the water line.
            g=f.local(b,y,0,zb)
            h=.65+.079*sin(i*1.661)
            g.box(0,0,h/2-.218,.218,.231,h+.445,'wood:927759')
            for j in (-1,1):
                g.box(.113*j,0,h*.5,.011,.181,h-.054,'wood:876740')
                g.beam((.07*j,0,.254),(.137*j,0,.254),.018,steel,7)
            g.box(0,0,h+.012,.241,.244,.048,'wood:bda57e')
            g.box(0,0,h-.081,.229,.247,.049,steel)
            g.box(0,0,-.331,.232,.245,.08,'wood:504937')
            for k in range(3):
                g.post(0,0,.129+.027*k,.154+.027*k,.165,'wood:ba9a66')
            # Recessed cleat with two ears.
            g.box(-.322,0,.041,.181,.089,.041,steel)
            g.beam((-.399,0,.041),(-.431,0,.126),.024,iron)
            g.beam((-.246,0,.041),(-.215,0,.126),.024,iron)
            g.beam((-.498,0,.115),(-.149,0,.115),.027,steel)
            stats['pileCaps']+=1
    stats['dockRuns']+=1

def pontoons(m):
    f=Frame(m,4569.2,1227.8,-.201)
    dockwear(m,f.xy(-28.8,0),f.xy(28.8,0),1.82)
    for x in (-28.2,-16.91,-5.64,5.64,16.91,28.2):
        dockwear(m,f.xy(x,-.79),f.xy(x,-9.34),1.13)
    for p,x in [((4546,1248),-24),((4589.8,1233.2),19.35)]:
        dockwear(m,p,f.xy(x,.83),1.64,True)
    for j,x in enumerate([-26,-18.94,-14.83,-7.75,-3.58,3.63,7.7,14.82,19,26.17]):
        g=f.local(x,-5.04,-pi/2)
        # Woven fenders, rails, contrasting canvas valances and stern engine fins.
        for s in (-1,1):
            for b in (-1.86,1.234):
                g.beam((b,1.079*s,1.181),(b,1.183*s,.821),.013,pitch)
                g.post(b,1.183*s,.282,.819,.109,'f2e7cd')
                for z in (.316,.731):
                    g.post(b,1.183*s,z,z+.039,.113,'234561')
            g.box(-.11,1.065*s,.635,5.372,.022,.03,'metal:cfb37c')
            if j not in (2,4,7,9):
                g.box(-.74,1.15*s,2.285,3.168,.032,.071,'ebe4cf')
                g.box(-.74,1.153*s,2.234,3.17,.031,.039,'253849')
        g.box(-3.202,0,.917,.547,.739,.124,iron)
        for k in range(4):
            g.box(-3.462,0,.703+.046*k,.037,.438,.021,steel)
        g.box(-3.452,0,.528,.047,.675,.062,'b74332')
        for s in (-1,1):g.box(-3.105,.967*s,.443,.093,.203,.084,'b3462a')
        stats['boatDetails']+=1

def docks():
    m=Mesh('Canton | Split cedar pile caps, deck fixings and tied fenders')
    for a,b,w,rails in [((4121,2006),(4126,2015),1.66,True),((4126,2014.6),(4122,2031.4),1.95,False),
                     ((4126,1990),(4135,1995),1.38,True),((4135,1995),(4141,1999),2.31,False),
                     ((4175.5,1981.2),(4185,1990),1.35,True)]:
        dockwear(m,a,b,w,rails)
    pontoons(m)
    finish(m,'dock-finish')
    m=Mesh('Lakeland | Fishing deck and rail caps')
    f=Frame(m,-1494,2306,.31)
    for i in range(154):
        y=-(i+.5)*28/154
        f.box(0,y,.132,2.547,.175,.026,pick(('wood:ad8055','wood:966942','wood:966f4a','wood:875d3e')))
        stats['planks']+=1
        for s in (-1,1):
            x=s*1.137
            f.panel([(x+cos(k*pi/2)*.017,y+sin(k*pi/2)*.017,.151) for k in range(4)],iron)
    for j in range(8):
        for s in (-1,1):
            x=s*1.27
            y=-j*4
            f.box(x,y,1.074,.23,.232,.078,'wood:b18c61')
            f.post(x,y,.794,.861,.117,steel)
            for z in [.248,.966]:
                f.beam((x-.125,y,z),(x+.125,y,z),.026,iron)
            if j:
                for k in range(10):
                    f.box(x,y+.213+.394*k,.553,.043,.048,.838,'wood:775137')
    finish(m,'lakeland-finish')

def shores():
    m=Mesh('Shore | low riprap, broken sand edge and native plantings')
    walks=[(4653.1,1950),(4111.8,1997.4),(4566.8,1247.4),(4556,1292.7),(-1497,2312),(3994.6,1952.8),(4395,1241)]
    piers=[(4121,2006),(4126,2015),(4126,1990),(4135,1995),(4175.5,1981.2),(4185,1990),
           (4546,1248),(4589.8,1233.2),(-1494,2306)]
    for rings in data['water']:
        ring=rings[0]
        if len(ring)<80:continue
        sign=1 if _area(ring)>0 else -1
        for k,b in enumerate(ring):
            a=ring[k-1]
            L=dist(a,b)
            if L<.17:continue
            d=min(dist(q,p) for q in (a,b) for p in walks)
            if d>142:continue
            t=((b[0]-a[0])/L,(b[1]-a[1])/L)
            def at(length,depth):
                return a[0]+t[0]*length+t[1]*depth*sign,a[1]+t[1]*length-t[0]*depth*sign
            n=ceil(L/(.812 if d<48 else 2.74))
            for j in range(n):
                s=L*(j+.5)/n
                x,y=at(s,0)
                if min(hypot(x-g,y-h) for g,h in piers)<3.31:continue
                near=min(hypot(x-g,y-h) for g,h in walks)
                if near>95 and rng.random()>.13:continue
                if near>45 and rng.random()>.49:continue
                lo=L*j/n
                hi=L*(j+1)/n
                # Ragged margins above the mapped edge, wet-dark band seaward.
                drape(m,[at(lo,-.014),at(hi,-.014),at(hi,.377),at(s,u(.478,.723)),at(lo,.42)],.029,
                      pick(('7e6447','927551','866d4c','786849')))
                drape(m,[at(lo,-.021),at(hi,-.021),at(hi,.106),at(lo,.114)],.035,'4f4534')
                if near<47:
                    plant_at('Rock',x,y,u(.62,1.068))
                    if rng.random()<.51:
                        xx,yy=at(s,u(.2,.43))
                        plant_at(pick(('Sedge','Cornel','Sedge')),xx,yy,u(.76,1.395))
                    xx,yy=at(s,u(.035,.721))
                    rock(m,xx,yy,ground(xx,yy),u(.124,.421))
                    if rng.random()<.22:litter(m,xx,yy,.047,6,.423)
                else:
                    rock(m,x,y,ground(x,y),u(.142,.431))
                    if rng.random()<.124:plant_at('Sedge',x,y,u(.54,1.133))
                # Flat floating lily clusters just inside the sampled bank.
                if near<51 and rng.random()<.082:
                    for z in range(rng.randint(4,11)):
                        xx,yy=at(s+u(-.497,.497),u(-1.57,-.512))
                        r=u(.057,.154)
                        a0=u(0,tau)
                        m.face([(xx+r*cos(a0+t*tau/9),yy+r*sin(a0+t*tau/9),ground(xx+r*cos(a0+t*tau/9),yy+r*sin(a0+t*tau/9))+.035)
                                for t in range(9)]+[(xx,yy,ground(xx,yy)+.035)],pick(('647943','546d43','738548','829050')))
                        stats['lilies']+=1
                stats['shoreSegments']+=1
    finish(m,'shore-gardens')

def run(folder):
    assert bpy.app.version==(5,3,1) and bpy.app.version_cycle=='release'
    assert not bpy.context.preferences.filepaths.use_scripts_auto_execute
    folder.mkdir(parents=True,exist_ok=True)
    for name in ('gardens.blend','gardens.json','lake-obstacles.json'):
        if (folder/name).exists():raise FileExistsError('Stage in an empty folder')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.unit_settings.system='METRIC'
    sc['layer']='Original public horticulture, lookout and dock fittings'
    sc['revision']=1
    sc['frame']='Canton local metres, east north up, NAVD88 minus 200 m'
    prototypes()
    jones()
    outlook()
    docks()
    shores()
    plant()
    bpy.context.view_layer.update()
    ids=set()
    for o in sc.objects:
        if 'asset_id' in o:
            assert o['asset_id'] not in ids
            ids.add(o['asset_id'])
        if 'prototype' not in o:
            assert o.data.loop_triangles and o.data.materials
    stats['newCollisionRings']=len(obstacles)
    report=dict(source='atlas/author/blender-gardens.py',tier='fictional',
                basis='Scenic park and lake furniture, planting and material studies. Deck and shoreline registration from existing project data. No new claims about public access or existing amenities.',
                inventory=dict(sorted(stats.items())))
    (folder/'gardens.json').write_text(json.dumps(report,indent=2)+'\n')
    (folder/'lake-obstacles.json').write_text(json.dumps(obstacles,indent=2)+'\n')
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'gardens.blend'),compress=True,relative_remap=False)
    print(report)
if __name__=='__main__':run(Path(sys.argv[sys.argv.index('--')+1]).resolve())
