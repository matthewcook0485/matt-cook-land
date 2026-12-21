"""Canton greenways. These local paths, gardens and fixtures are original scenery.
Locations reference the existing play sets, sports fields, walking loop and piers.
No parcel boundaries or claims of public access are encoded.
"""
from math import pi, tau, sin, cos, hypot, atan2
from random import Random
from collections import Counter
import json
from access import Index, segments
from kit import Mesh
from land import ROOT, data, ground, drape
from landmarks import Frame, sites, path
from life import fan, rectangle, crosses

IRON='metal:203738'
BRONZE='metal:bb8d4b'
LIMESTONE='concrete:ccbb9c'
CEDAR='wood:955a38'
RED='brick:914734'
GLOW='light:ffe3a8'
RIVER='metal:244652'
FLOWERS=('e0a928','f9dd67','a04469','d76748','f6e3c3','ad7bbb')

def line(f,a,b,width,rise,color):
    u,v=a
    x,y=b
    k=width*.5/hypot(x-u,y-v)
    h=(v-y)*k
    j=(x-u)*k
    f.paint([(u-h,v-j),(x-h,y-j),(x+h,y+j),(u+h,v+j)],rise,color)


def prairie(f,count,rng,colors=FLOWERS):
    """Bent leaves, arching stems and coneflowers with warm seed heads."""
    u=rng.uniform
    color=rng.choice(colors)
    for _ in range(count):
        x,y=u(-.24,.24),u(-.21,.21)
        g=f.local(x,y, u(0,tau),f.datum)
        h=u(.19,.45)
        fan(f.m,g.p(0,0,h*.45),u(.29,.44),h,g.a,u(-.6,.6),rng.choice(('557542','839547','437049')))
        for j in range(3):
            a=j*2.4+g.a
            z=h*u(.7,1.1)
            r=u(.14,.3)
            g.panel([(-.019,0,0),(.019,0,0),(r*cos(a),r*sin(a),z)],rng.choice(('68873e','9aaa54','376046')))
        if rng.random()<.72:
            g.panel([(-.009,0,0),(.009,0,0),(.068,0,h+.079),(.054,0,h+.079)],'567234')
            g.panel([(.061+.065*cos(k*tau/6),.064*sin(k*tau/6),h+.054-.02*sin(k*pi/3)) for k in range(6)],color)
            g.panel([(.061+.032*cos(k*tau/5),.031*sin(k*tau/5),h+.063-.01*sin(k*tau/5)) for k in range(5)],'9b512c')


def bed(f,length,rng,full=False):
    n=max(3,round(length/.31))
    f.strip(0,0,length,.85,.049,'wood:583e29')
    for s in (-1,1):
        for k in range(n):
            x=(k+.5)*length/n-length/2
            f.local(x,s*.437).box(0,0,.065,length/n-.008,.104,.148,rng.choice(('a36749','925c45','965338')))
    for k in range(n):
        x=(k+.5)*length/n-length/2
        for s in (-1,1):
            g=f.local(x,.16*s)
            g.datum+=.046
            prairie(g,4 if full else 2,rng)


def lamp(f,coast=False):
    h=2.68 if coast else 3.55
    metal=RIVER if coast else IRON
    f.post(0,0,-.18,.22,.18,LIMESTONE)
    f.post(0,0,.2,.6,.098,metal)
    f.post(0,0,.51,h,.049,metal)
    f.post(0,0,.57,.63,.108,BRONZE)
    f.post(0,0,h-.065,h+.029,.238,metal)
    f.post(0,0,h,h+.351,.165,GLOW)
    for j in range(4):
        f.post(.171*cos(pi*j/2),.171*sin(pi*j/2),h,h+.352,.015,metal)
    f.post(0,0,h+.35,h+.399,.24,metal)
    f.post(0,0,h+.393,h+.456,.163,metal)
    f.post(0,0,h+.451,h+.55,.056,BRONZE)


def bench(f,coast=False):
    metal=RIVER if coast else IRON
    wood='wood:b57345' if coast else 'wood:915633'
    for s in (-1,1):
        u=s*.73
        for p in [-.184,.184]:
            f.box(u,p,.174,.067,.067,.582,metal)
        f.box(u,.0,.457,.081,.546,.067,metal)
        f.beam((u,.187,.425),(u,.313,.963),.043,metal)
        f.beam((u,-.184,.4),(u,-.201,.687),.025,metal)
        f.beam((u,-.201,.687),(u,.227,.687),.027,metal)
    for i in range(5):
        f.box(0,-.209+i*.102,.509,1.91,.088,.053,wood if i%2 else CEDAR)
        if i<3:
            f.box(0,.216+i*.029,.653+i*.123,1.91,.054,.109,wood)
    f.box(.0,.239,.907,.269,.034,.072,BRONZE)


def jones(rng):
    f=Frame(Mesh('Jones Park | civic gardens, red brick ribbon and hanging baskets'),0,0)
    # A brick soldier course with a contrasting limestone margin along the
    # garden walk. Leave the stairs, accessible ramp and central walk clear.
    for x,direction in [(-2.9,1),(6.22,-1)]:
        for a,b in [(-37.9,-23.8),(-12.45,-3.59)]:
            f.strip(x+.059*direction,(a+b)/2,.3,b-a,.105,'concrete:715546')
            f.strip(x+.258*direction,(a+b)/2,.102,b-a,.106,LIMESTONE)
            n=round((b-a)/.131)
            for i in range(n):
                y=a+(b-a)*(i+.5)/n
                f.strip(x+.055*direction,y,.281,.12,.112,rng.choice(('ac6246','95543b','b56a4a','954439')))
        for y,length in [(-31,5.1),(-16.5,3.1),(-7.28,4.15)]:
            bed(f.local(x-direction*1.0,y,pi/2),length,rng,True)
    # Six planted lunettes just outside the gazebo rails.
    z=ground(1.7,4.2)+.614
    for i in range(8):
        a=i*pi/4
        if i in [2,6]: continue
        g=f.local(1.7+5.29*cos(a),4.2+5.29*sin(a),a+pi/2,z)
        # Cast chains support small planted coco baskets at the fascia.
        for j in [-1,1]:
            for k in (-1,1):
                g.beam((1.31*j,0,3.193),(1.31*j+.213*k,0,2.349),.011,IRON,4)
            g.post(1.31*j,0,2.176,2.33,.203,'wood:74452d')
            g.post(1.31*j,0,2.31,2.357,.239,IRON)
            b=g.local(1.31*j,0,0,z+2.302)
            prairie(b,8,rng,('cb4e54','ee9691','f5d59c'))
            for k in range(6):
                t=k*tau/6
                fan(g.m,b.p(.18*cos(t),.18*sin(t),-.062),.302,.35,t+pi/2,.04,'62814b')
        g.box(0,0,3.17,4.29,.087,.051,BRONZE)
    # A brass compass set into the paving, aligned with the long central walk.
    g=f.local(1.7,-7.23)
    for k in range(32):
        a=k*tau/32
        b=(k+1)*tau/32
        g.paint([(r*cos(t),r*sin(t)) for r,t in [(1.21,a),(1.27,a),(1.27,b),(1.21,b)]],.112,BRONZE)
    for k in range(8):
        a=k*pi/4
        for s in (-1,1):
            r=1.17 if k%2==0 else .71
            g.paint([(0,0),(r*cos(a),r*sin(a)),(.232*cos(a+s*pi/8),.232*sin(a+s*pi/8))],.115,BRONZE if s==1 else '495d5c')
    f.m.finish()


# Individual routes join existing public amenities. Positions are design
# coordinates in this game's world and are deliberately separate from GIS.
ROUTES = {
    'Wallace entrance':[(-949,-347.5),(-949,-355.7),(-955,-364)],
    'South playground':[(197,-839),(196,-830),(203,-828)],
    'Anderson':[(814,-394),(822,-396),(825,-409)],
    'Dean':[(-279,708),(-269,704),(-264,705)],
    'Lincoln':[(40,2424),(48,2426),(50,2430)],
    'Eastview':[(1870,709),(1876,720),(1879,722)],
    'Westview':[(-1534,986),(-1528,993),(-1525,993)],
    'Big Creek': [(-754,1707),(-746,1707),(-743,1703)],
    'Lakeland play':[(-1240,2266),(-1235,2257),(-1232,2255)],
    'Lakeview':[(4385,1254),(4377,1254),(4375,1251)],
    'Lakeland pier':[(-1499,2325),(-1498,2313),(-1494,2306)],
    'Marina':[(4554,1258),(4559,1250),(4567,1247),(4579,1246),(4585,1242)],
    'Sebree':[(4105,2009),(4113,2005),(4121,2006)],
    'The Docks':[(3988,1951),(3995,1956),(4002,1957)],
    'Big Creek courts':[(-638,1809),(-628,1809),(-624,1811)],
    'East diamonds':[(2101,765),(2110,758),(2118,759)],
    'Athletic Park':[(398,1126),(402,1119),(400,1111)],
}

def build():
    rng=Random(17221)
    blocks=Index()
    def add(p):blocks.add(p,p)
    for name in ['buildings','additions']:
        for row in json.loads((ROOT/(name+'.json')).read_text()):
            for p in row.get('parts') or [row['p']]: add(p)
    for name in ['life-obstacles','landmarks','access','square']:
        for ring in json.loads((ROOT/(name+'.json')).read_text()).get('obstacles',[]):add(ring)
    for road in data['roads']+data['otherRoads']:
        for p in segments(road['p'],2*road['w']+.92):add(p)
    for rings in data['water']:add(rings[0])
    landings=[rectangle(*s['pose'],1.46,1.46) for s in sites['spawns']]
    for x,y,*_ in sites['diamonds']:add(rectangle(x,y,0,6,6))
    result=dict(obstacles=[],parks={},routes=ROUTES)
    # Fixtures at the end of the approach must clear the existing track too.
    loop_way = Index()
    for p in segments(sites['wallace'],2.55): loop_way.add(p,p)
    jones(rng)
    result['parks']['Jones Park']=dict(beds=6,baskets=12)
    for name,route in {**ROUTES,'Wallace loop':sites['wallace']}.items():
        coast=name in ('Marina','Lakeland pier','Lakeview','The Docks','Sebree')
        m=Mesh('Promenade | '+name)
        stats=Counter()
        loop=name=='Wallace loop'
        for i,(a,b) in enumerate(zip(route,route[1:])):
            length=hypot(b[0]-a[0],b[1]-a[1])
            g=Frame(m,*a,atan2(b[1]-a[1],b[0]-a[0]))
            width=2.55 if loop else 1.95 if coast else 1.76
            if not loop and not blocks.occupied(rectangle(*g.xy(length/2,0),-g.a,length/2-.1,.66)):
                path(m,[a,b],width,.081+.003*(i%2),'concrete:baad98' if coast else 'concrete:b8af9b')
                stats['walks']+=1
            for side in (-1,1):
                if loop:
                    line(g,(0,side*1.215),(length,side*1.215),.093,.068,'concrete:bfad8d')
                if loop and i%3: continue
                for k,kind in enumerate(('bench','bed','lamp') if side==1 else ('bed','lamp')):
                    u=length*(.29+.31*k)
                    # Pull the final bed upslope to keep the brick edging off the track.
                    if name=='Wallace entrance' and i==1 and kind=='bed' and side==1:u-=.33
                    v=side*(width/2+(.91 if kind=='bed' else .66))
                    f=g.local(u,v,0 if side==1 else pi)
                    w,d={'bench':(1.97,.7),'lamp':(.38,.38),'bed':(2.03,1.0)}[kind]
                    p=rectangle(f.x,f.y,-f.a,w/2,d/2)
                    if name=='Wallace entrance' and loop_way.occupied(p):continue
                    if blocks.occupied(p) or any(crosses(p,q) for q in landings) or abs(ground(*p[0])-ground(*p[2]))>.23:continue
                    add(p)
                    stats[kind]+=1
                    if kind=='bed':bed(f,w,rng,coast)
                    else:
                        result['obstacles'].append(p)
                        if kind=='lamp':lamp(f,coast)
                        else:
                            f.strip(0,0,2.34,1.34,.069,'concrete:a99e8a')
                            bench(f,coast)
        result['parks'][name]=dict(stats)
        m.finish()
    (ROOT/'parks.json').write_text(json.dumps(result,indent=2)+'\n')
    print('Parks',result['parks'])
