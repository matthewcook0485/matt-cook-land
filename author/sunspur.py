"""An original roadside diner on the existing #5157 shell.

The ground, signs, furnishings and menu are invented. Coordinates follow the
game's metre grid. A car enters from Main and travels north for left-hand
pickup, turning back to Main or leaving via East Sycamore.
"""
from math import cos, sin, tau, pi
from buildings import Wall, fronts, IVORY, STONE, BRASS
from kit import instance, Mesh
from land import ground, drape, _line
from life import rectangle, fan
from trade import (GLOW, INK, GLAZE, EDGE, portal, pack, disc, hardware)

PETROL = '#164948'
MARINE = 'metal:#163739'
TOMATO = '#bc3b24'
GOLD = '#ffbd40'
LIT = 'light:#ffe9ae'
TILE = 'concrete:#e7d9be'
WOOD = 'wood:#8b492f'


def sun(q,x,y,r,d):
    """A sun above a furrowed horizon, cut from three colours of enamel."""
    disc(q,x,y,r,IVORY,d,32)
    disc(q,x,y,r*.91,TOMATO,d+.023,32)
    pts=[(x+r*.74*cos(pi*k/16),y+r*.74*sin(pi*k/16),d+.046) for k in range(17)]
    q.face(pts,GOLD)
    for j in range(3):
        q.panel(x,y-r*(.22+.18*j),r*(1.48-.22*j),.109*r,IVORY,d+.046)


def signboard(q,x,h,w,d):
    # Stepped cream edging with an amber return.
    q.block(x,h-.72,w,1.44,.39,MARINE,d)
    for s in (-1,1):
        q.panel(x,h+s*.619-.028,w-.12,.056,GOLD,d+.411)
    q.sign('SUNSPUR',x,h,w*.85,.91,LIT,d+.447)


def street_front(q):
    u=q.w*.5
    # The architrave bridges the doors. The two tones at the glass, rails
    # and deep shadow reveals read separately at an oblique angle.
    q.panel(u,-1,q.w,1.61,'brick:#6a392c',.024)
    q.block(u,4.66,q.w+.17,.219,.34,MARINE,-.12)
    q.block(u,4.79,q.w+.31,.077,.49,EDGE,-.21)
    for k in range(2):
        x=4.34+6.03*k
        hardware(q,x,.727,5.44,1.929,INK,GLAZE,4,.063)
        q.block(x,.54,5.75,.123,.22,TILE)
        q.panel(x,1.12,5.39,.097,GOLD,.138)
        for s in (-1,1):
            q.block(x+s*2.96,-.48,.24,3.43,.21,STONE)
    portal(q,u,2.154,EDGE,GLAZE[2],.148,.169,True)
    for s in (-1,1):
        q.block(u+s*1.36,-.31,.402,5.113,.279,WOOD)
        q.block(u+s*1.36,-.31,.447,.82,.31,STONE)
        q.block(u+s*1.36,1.49,.138,.688,.19,MARINE,.279)
        q.block(u+s*1.36,1.57,.151,.533,.162,GLOW,.319)
    q.panel(u,2.315,2.29,.47,INK,.168)
    q.sign('WELCOME',u,2.542,1.4,.216,IVORY,.205)
    # Timber fins and short windows on the kitchen wing.
    for j in range(2):
        x=u+4.58+5.07*j
        hardware(q,x,.91,4.55,1.646,MARINE,GLAZE,3,.064)
        q.block(x,.71,4.8,.143,.254,TILE)
        q.panel(x,1.12,4.38,.097,GOLD,.147)
    x=q.w-1.66
    q.panel(x,.185,2.53,4.45,WOOD,.052)
    for k in range(13):
        q.block(x+(k-6)*.188,.2,.087,4.41,.179,'wood:#a65a37')
    # Horizontal canopy with a cantilevered veranda over the terrace.
    for x,w,depth in [(6.94,13.76,2.66),(u+7.026,10.68,1.04)]:
        q.block(x,2.784,w,.306,depth,MARINE)
        q.block(x,3.026,w+.12,.093,depth+.074,TOMATO)
        q.panel(x,2.919,w-.017,.083,GOLD,depth+.023)
        for k in range(5):
            q.block(x+w*((k+.5)/5-.5),2.727,.52,.072,.332,GLOW,depth*.59)
    q.block(u,2.73,4.47,.348,2.164,TOMATO)
    q.panel(u,2.793,4.42,.073,GOLD,2.185)
    for x in (.49,6.74,11.43):
        q.m.beam(q.pos(x,2.813,2.57),q.pos(x,3.74,.078),.041,MARINE,6)
    q.block(u,3.07,9.55,2.45,.47,PETROL)
    q.block(u,5.52,9.69,.092,.61,EDGE,-.06)
    signboard(q,u,4.605,9.36,.46)
    q.sign('BURGERS   /   FRIES   /   SHAKES',u,3.537,6.18,.372,IVORY,.512)
    # A narrow slatted fin on the north parapet, with our enamel crest.
    q.block(4.374,3.12,6.38,3.13,.391,WOOD)
    for k in range(28):
        q.block(1.33+k*.226,3.16,.106,3.01,.111,'wood:#b7774e',.388)
    q.block(4.37,6.218,6.55,.111,.659,MARINE,-.04)
    sun(q,4.37,4.757,1.347,.534)
    q.block(q.w-7.26,3.3,7.42,1.031,.183,MARINE)
    q.sign('DRIVE THRU',q.w-7.676,3.811,5.17,.531,IVORY,.218)
    x=q.w-4.65
    q.face([(x-.32,3.498,.227),(x+.31,3.815,.227),(x-.32,4.135,.227)],GOLD)


def returns(walls):
    rear,north,_,south=walls
    for j,q in enumerate([rear,north,south]):
        u=q.w/2
        q.panel(u,-1,q.w,1.59,'brick:#69362d',.023)
        q.block(u,4.66,q.w,.216,.211,MARINE)
        q.block(u,4.79,q.w+.048,.077,.276,EDGE)
        if j==0:
            # The server hatch is centered on the lane's left shoulder.
            x=21.12
            q.block(x,.683,3.66,2.14,.286,MARINE)
            hardware(q,x,.946,3.09,1.46,EDGE,GLAZE,3,.304)
            q.block(x,.713,3.45,.148,.526,EDGE)
            q.block(x,2.8,4.72,.263,1.13,TOMATO)
            q.panel(x,2.903,4.69,.082,GOLD,1.15)
            q.panel(x,3.16,3.87,.77,INK,.109)
            q.sign('PICK UP',x,3.551,2.91,.476,IVORY,.139)
            for side in (-1,1):
                pack(q,x+side*2.486,2.784)
            for x in [2,13.78,27.27]:
                q.block(x,-.72,.11,5.31,.133,EDGE)
                q.panel(x,1.034,.173,.089,INK,.146)
            q.block(7.42,2.763,10.168,.216,1.19,MARINE)
            q.panel(7.42,2.809,10.161,.073,GOLD,1.214)
            q.block(7.42,3.078,5.194,1.111,.214,MARINE)
            q.sign('ORDER HERE',7.42,3.618,4.36,.542,IVORY,.255)
            q.block(16.31,.456,3.466,4.139,.183,WOOD)
            for k in range(13):
                q.block(14.834+k*.247,.486,.126,4.084,.097,'wood:#b7774e',.181)
            sun(q,16.31,2.818,1.288,.314)
            for x in [5.35,10.29]:
                hardware(q,x,1.59,2.96,.84,MARINE,GLAZE,2)
            continue
        if j==1:
            hardware(q,u,.59,12.74,1.91,MARINE,GLAZE,8)
            q.block(u,2.749,14.141,.32,1.296,PETROL)
            q.panel(u,2.813,14.11,.076,GOLD,1.311)
            signboard(q,u,3.877,8.12,0)
            for s in (-1,1):
                q.block(u+s*6.64,-.66,.354,5.201,.214,STONE)
        else:
            grade=ground(*q.pos(3,0)[:2])-q.z
            portal(q,3,1.228,EDGE,GLAZE[1],grade+.09)
            pack(q,3,grade+2.489)
            q.block(3,grade+2.83,2.23,.216,1.041,PETROL)
            for x in [5.14,7.522]:
                q.block(x,1.19,1.35,1.19,.14,INK)
                for k in range(9):
                    q.panel(x,1.24+.129*k,1.29,.061,EDGE,.162)
            q.block(11.76,.51,5.14,3.349,.179,MARINE)
            sun(q,11.76,2.49,.976,.211)
            q.sign('ORDER AHEAD',11.76,1.107,3.92,.406,IVORY,.23)
    # Ventilated rooftop cabinet with two fan shrouds and a flue base.
    m=rear.m
    for u in [7.88,18.14]:
        x,y,z=rear.pos(u,4.8,-4.12)
        m.box(x,y,z+.48,2.54,3.78,.97,'metal:#aea595',rear.ang)
        m.box(x,y,z+.99,2.62,3.86,.099,EDGE,rear.ang)
        for side in [-1,1]:
            m.cyl(x+side*.91,y,z+1.08,.688,.102,INK,12)
            m.cyl(x+side*.91,y,z+1.153,.139,.068,EDGE,8)


def asphalt(m):
    # Peel the footprint out of the apron. Slab, edge ribbons and paint
    # each follow the exact same triangular terrain facets as the street.
    concrete='concrete:#bdb39d'
    pavement='asphalt:#676363'
    def rect(x,y,X,Y,offset,c):
        drape(m,[(x,y),(X,y),(X,Y),(x,Y)],offset,c)
    rect(6,1049,69.1,1061.82,.045,pavement)
    rect(6,1061.82,43.41,1092.47,.045,pavement)
    rect(58.1,1061.82,69.1,1092.47,.045,pavement)
    rect(6,1092.47,69.1,1097.23,.045,pavement)
    # East Sycamore sidewalk and the western apron at North Main.
    drape(m,[(59.21,1097.23),(66.54,1097.23),(67.63,1102.98),(58.74,1101.91)],.047,concrete)
    drape(m,[(-11.24,1063.54),(6,1064.23),(6,1071.81),(-11.47,1072.8)],.047,concrete)
    rect(38.56,1060.72,43.423,1092.58,.085,concrete)
    rect(43.423,1060.72,58.823,1062.12,.085,concrete)
    rect(43.423,1092.01,58.49,1093.42,.085,concrete)
    for k in range(15):
        y=1061.72+k*2.14
        _line(m,(38.56,y),(43.423,y),.028,.099,'#736d64')
    # Two banks of parking flank a continuous through aisle.
    for lane,stop in [(32.03,37.67),(17.74,12.1)]:
        pairs=[(1062,4),(1080,4)] if lane>stop else [(1058,2),(1073,6)]
        for y,n in pairs:
            for k in range(n+1):
                v=y+3*k
                _line(m,(lane,v),(stop,v),.114,.067,IVORY)
            _line(m,(stop,y),(stop,y+3*n),.114,.067,IVORY)
            for k in range(n):
                x,y0=stop+(.45 if stop<lane else -.45),y+1.5+3*k
                m.box(x,y0,ground(x,y0)+.113,.174,1.638,.165,STONE)
    for j in range(5):
        x=32.2+1.26*j
        rect(x,1075.81,x+.68,1078.13,.064,IVORY)
    for start,end in [(1062.15,1074.06),(1079.82,1092.09)]:
        _line(m,(38.54,start),(38.54,end),.212,.102,GOLD)
    _line(m,(63.59,1061.31),(63.59,1092.37),.109,.067,IVORY)
    _line(m,(59.31,1062.19),(59.31,1091.34),.19,.067,GOLD)
    for x,y,dx,dy in [(61.46,1061.1,0,1),(61.46,1073.4,0,1),(61.46,1090,0,1),
                      (43.55,1055.41,1,0),(24.82,1062.12,0,-1)]:
        def at(u,v):
            return x+dy*u+dx*v,y-dx*u+dy*v
        drape(m,[at(-.731,.31),at(.731,.31),at(0,1.54)],.066,IVORY)
        _line(m,at(0,-1.27),at(0,.31),.371,.066,IVORY)


def menu(m, obstacles):
    x,y=59.47,1067.91
    z=ground(x,y)
    q=Wall(m,(x,y),(x+.55,y+.84),z)
    q.block(0,-.09,.754,.65,.36,MARINE,-.324)
    q.block(0,.479,2.216,1.739,.191,INK,-.145)
    q.panel(0,.563,2.077,1.583,IVORY,.067)
    q.panel(0,1.954,2.077,.204,TOMATO,.089)
    q.sign('SUNSPUR',0,2.056,1.106,.131,IVORY,.101)
    for j,(title,price) in enumerate([('SINGLE','4.50'),('DOUBLE','6.25'),('STACK','7.50')]):
        c=(j-1)*.673
        q.sign(title,c,1.746,.493,.096,MARINE,.093)
        q.sign(price,c,1.056,.343,.113,TOMATO,.093)
        for offset,w,col in [(0,.45,GOLD),(.061,.49,'#592823'),(.127,.451,'#619141'),(.188,.464,GOLD)]:
            q.panel(c,1.278+offset,w,.059,col,.089)
        for k in range(j):
            q.panel(c,1.567+k*.067,.442,.044,'#662727',.094)
    q.panel(0,.592,2.07,.274,PETROL,.094)
    q.sign('ORDER HERE',0,.735,1.389,.157,IVORY,.126)
    q.block(0,2.189,2.296,.13,.532,TOMATO,-.19)
    obstacles.append([[58.78,1066.89],[59.14,1066.75],[60.23,1068.91],[59.9,1069.12]])
    # Speaker column ahead of the board and a guard rail at the hatch.
    for y in [1070.16,1080.51,1086.13]:
        z=ground(x,y)
        m.cyl(x,y,z+.499,.114,1.171,GOLD)
        m.cyl(x,y,z+.917,.116,.088,IVORY)
        if y<1072:
            m.box(x,y,z+1.201,.33,.49,.651,MARINE)
            for k in range(5):
                m.box(x+.17,y,z+1.113+k*.043,.027,.341,.024,EDGE)
        obstacles.append(rectangle(x,y,0,.156,.191))


def pylon(m, obstacles):
    x,y=8.143,1080.64
    z=ground(x,y)
    q=Wall(m,(x,y),(x,y-1),z)
    q.block(0,-.123,1.584,.684,1.034,STONE,-.517)
    for s in (-1,1):
        q.block(s*.395,.526,.238,6.99,.239,MARINE,-.12)
        q.block(s*.395,1.41,.25,.41,.251,GOLD,-.127)
    for s in (-1,1):
        q=Wall(m,(x,y),(x,y+s),z)
        signboard(q,0,5.19,5.02,-.019)
        q.block(0,3.72,4.736,.677,.24,TOMATO)
        q.sign('DRIVE THRU',0,4.05,3.473,.39,IVORY,.277)
        q.block(0,5.83,1.844,1.77,.233,PETROL)
        sun(q,0,6.768,1.157,.248)
    obstacles.append(rectangle(x,y,0,.52,.8))


def planters(m, obstacles):
    for x,y in [(40.51,1063.41),(40.51,1074.27),(40.51,1079.59),(40.51,1090.74)]:
        z=ground(x,y)
        m.box(x,y,z+.368,.833,2.22,.65,'concrete:#bca98f')
        m.box(x,y,z+.651,.918,2.29,.112,TILE)
        m.box(x,y,z+.703,.802,2.153,.038,'#513426')
        for j in range(19):
            a=2.34*j
            p=(x+.214*cos(a),y+.103*j-.89,z+.919+.145*sin(a))
            fan(m,p,.62,.63,a,.34,'65903e' if j%2 else '436732')
            if j%4==0:
                m.cyl(*p,.081,.073,GOLD if j%8 else TOMATO,5)
        obstacles.append(rectangle(x,y,0,.446,1.132))
    for x,y in [(40.97,1068.74),(40.97,1084.75)]:
        z=ground(x,y)+.085
        m.cyl(x,y,z+.346,.071,.863,INK)
        m.cyl(x,y,z+.824,.623,.083,WOOD,12)
        for s in (-1,1):
            m.box(x,y+s*.976,z+.463,1.189,.381,.088,WOOD)
            for k in (-1,1):
                m.box(x+.429*k,y+s*.976,z+.157,.074,.31,.576,MARINE)
        if y<1070:
            m.cyl(x,y,z+1.751,.036,1.932,MARINE)
            for j in range(12):
                a,b=tau*j/12,tau*(j+1)/12
                rim=[(x+1.09*cos(t),y+1.09*sin(t),z+2.185) for t in (a,b)]
                cloth=TOMATO if j%2 else IVORY
                m.face([*rim,(x,y,z+2.714)],cloth)
                m.face([*rim,*[(X,Y,Z-.118) for X,Y,Z in reversed(rim)]],cloth)
            m.cyl(x,y,z+2.756,.074,.116,BRASS)
        obstacles.append(rectangle(x,y,0,.612,1.135))
    # Shoebox luminaires cast an identifiable silhouette above the lot.
    for x,y in [(38.24,1061.76),(38.24,1092.17),(10.03,1051.24),(67,1095.97)]:
        z=ground(x,y)
        m.cyl(x,y,z+.36,.26,.89,STONE)
        m.cyl(x,y,z+3.429,.094,6.626,MARINE)
        m.box(x-.48,y,z+6.614,1.12,.145,.136,INK)
        m.box(x-1.06,y,z+6.6,.521,1.114,.182,MARINE)
        m.box(x-1.06,y,z+6.494,.419,1.012,.049,LIT)
        obstacles.append(rectangle(x,y,0,.26,.26))


def drive_in(q,b,report):
    street_front(q)
    returns(fronts(q.m,b['p'],q.z))
    m=Mesh('Sunspur 5157 | forecourt and drive-through')
    obstacles=report['obstacles']
    asphalt(m)
    menu(m,obstacles)
    pylon(m,obstacles)
    planters(m,obstacles)
    for j,x,y,yaw in [(0,34.65,1063.5,-pi/2),(3,34.65,1081.5,pi/2),(5,15,1080.5,-pi/2)]:
        # Keep all four wheel positions within the local grade tolerance.
        corners=rectangle(x,y,yaw,.951,2.24)
        z=ground(x,y)
        assert all(abs(ground(*p)-z)<.109 for p in corners)
        instance(f'Parked {j}',x,y,z+.045,1,1,1,-yaw)
        obstacles.append(corners)
    m.finish()
