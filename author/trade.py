"""Street-facing art for Canton. Blender metres, outward offset from the chosen edge.

This is a companion to the editable shells, not a second set of buildings.
A place name in the normalized source is retained separately from fictional
shop signs. There are no entrances through the wall and no interior meshes.
"""
import json
from math import cos, sin, tau
from random import Random
from collections import Counter

from architecture import classify
from buildings import (RECORDS, EXTERNAL, SPECIAL, CIVIC, BANDS, Wall, ROOT,
                       area, mid, IVORY, BRASS, STONE, IRON)
from kit import Mesh
from land import ground

CREAM = '#f3dfb2'
GLOW = 'light:#ffdf98'
INK = 'metal:#212d32'
EDGE = 'metal:#afa899'
CITRUS = '#f5ad38'
GLAZE = ('glass:#3e5862','glass:#405466','glass:#374e56','glass:#4e6465')
# Storefront enamel, second accent, storefront trim, lettering.
STYLES = (
    ('#1c5149','#e3b867','#668979',IVORY),
    ('#922d33','#f2bb6b','#622c28',IVORY),
    ('#20365a','#c8d5ce','#42474b','#f3d591'),
    ('#f0dcac','#ce7850','#964432','#472f2c'),
    ('#422f36','#e3a85d','#77434b','#ffefce'),
    ('#2f6475','#8ed4cb','#1a4145',IVORY),
    ('#c15330','#f6ce77','#433c3c','#fff5d9'),
    ('#342e27','#c5955c','#776b53','#f8db98'),
    ('#e6c573','#943a2c','#5a3028','#522323'),
    ('#4f623b','#d7a95c','#243f33','#f9f2d9'),
)
NAMES = ('JUNIPER','SPARROW','FIELDSTONE','FULTON','RED OAK','LARK','HICKORY',
         'OLD MILL','WHISTLE','HOLLIS','GROVE','FINCH','FARROW','LINDEN','THISTLE',
         'MAYFAIR','LOOM','DARBY','TURNER','BELL','ORBIT','PEARL','MEADOW','FERN',
         'PRAIRIE','COMPASS','MAPLE','CASCADE','ROOK','KESTREL','SATURN','FOUNDRY',
         'WILLOW','MORROW','BIG CREEK','DOVE','HARBOR','MASON','LIBERTY','MILNER',
         'COOPER','ROWAN','HONEYBEE','MERCURY','NORTHSTAR','HARVEST','SUNRISE')
SHOPS = ('BAKERY','RECORDS','DELI','COFFEE','BOOKS','FLORAL','MUSIC','SUPPLY',
         'KITCHEN','BIKES','BAZAAR','PRINT','SALON','OPTICAL','HARDWARE','SHOES',
         'GROCERY','TAILORS','GIFTS','CAFE','FRAMING','BAIT','TACKLE','MOTORS')
WORKS = ('MACHINE','CARTAGE','TOOL','STEEL','ELECTRIC','FEED','TRANSIT','LUMBER',
         'FREIGHT','WELDING','SUPPLY','MILLWORK','REPAIR','FOUNDRY','MOTORS')
# This edge of Fourth Avenue has a brick works. The invented identity refers
# to the habitat setting, not a business claimed to operate here.
FEATURED = {966:'ORBIT TOOL', 1868:'MIDWAY MACHINE', 5596:'TERRA FREIGHT'}
POSES = {'driveIn':[22,1073,1.38], 'orderLane':[72,1067,-1.06],
         'toolWorks':[562,-798,-1.26]}


def label(b, use, chosen):
    if b['id'] in FEATURED:
        return FEATURED[b['id']]
    rng = Random(b['id']*1999+17)
    if use=='industrial' and rng.random()<.41:
        return None  # Adjacent depots read as a numbered yard rather than a strip mall.
    trades = WORKS if use=='industrial' else SHOPS
    for _ in range(100):
        first = rng.choice(NAMES)
        trade = rng.choice(trades)
        name = first+' '+trade
        if first!=trade and name not in chosen and name not in FEATURED.values():
            return name
    raise ValueError('Exhausted scenic names')


def wall(m, b):
    ring = b['p']
    i = b['front']
    a,c = ring[i],ring[(i+1)%len(ring)]
    return Wall(m,a,c,ground(*mid(a,c)))


def disc(q,u,y,r,c,d=.21,n=16):
    q.face([(u+cos(tau*k/n)*r,y+sin(tau*k/n)*r,d) for k in range(n)],c)


def pack(q,u,y,d=.01):
    """Dark housing and a small angled diffuser, just over a service entrance."""
    q.block(u,y,.39,.19,.24,INK,d)
    q.face([(u-.16,y,d+.25),(u+.16,y,d+.25),
            (u+.16,y+.09,d+.25),(u-.16,y+.09,d+.25)],GLOW)


def portal(q, u, w, trim, glass, y=.095, projection=.09, pair=False):
    # Dark inner reveal, glazing, weather rails, lever and a kick plate.
    q.panel(u,y-.12,w+.23,2.32,INK,projection)
    q.panel(u,y-.04,w+.1,2.17,trim,projection+.019)
    leaves = 2 if pair else 1
    for j in range(leaves):
        a = u + ((j+.5)/leaves-.5)*w
        width = w/leaves
        handle = a + (.5-j)*(width-.24)
        q.panel(a,y+.37,width-.105,1.65,glass,projection+.036)
        q.panel(a,y+.88,width-.093,.062,trim,projection+.058)
        q.panel(a,y,width-.06,.162,EDGE,projection+.036)
        q.block(handle,y+.77,.04,.48,.058,BRASS,projection+.05)
    q.block(u,y-.25,w+.31,.25,.31,STONE)


def hardware(q, u, y, w, h, trim, glass, n, out=.052):
    q.panel(u,y-.091,w+.18,h+.182,trim,out)
    step=w/n
    for j in range(n):
        x=u+(j+.5-n/2)*step
        q.panel(x,y,step-.075,h,glass[j%len(glass)],out+.022)
    q.panel(u,y+h*.74,w,.064,trim,out+.04)
    q.panel(u,y-.14,w+.26,.083,STONE,out+.051)


def valance(q, u, w, high, low, depth, paint, border, striped=False):
    l,r = u-w/2,u+w/2
    spans = max(3,round(w/.43)//2*2+1) if striped else 1
    for k in range(spans):
        a=l+k*w/spans
        b=l+(k+1)*w/spans
        c=border if k%2 else paint
        q.face([(a,low,depth),(b,low,depth),(b,high,.067),(a,high,.067)],c)
        q.panel((a+b)*.5,low-.19,b-a,.19,c,depth)
    for end in (l,r):
        q.face([(end,high,.067),(end,low,.067),(end,low,depth)],paint)
    q.panel(u,low-.202,w,.039,border,depth+.014)


def storefront(q, b, name, rng):
    i,h,w = b['id'],b['h'],q.w
    u=w/2
    paint,border,trim,letters = rng.choice(STYLES)
    arch=rng.randrange(4)
    # A low shell gets a raised signboard with a concealed return. Keep the
    # opening beneath the eave, even at the 2.48 m accessory sites.
    tall=h>=3.8
    board=min(4.08,max(3.22,h-.59)) if tall else 2.925
    rise=.93 if tall else .72
    if arch==3 and tall:
        board=3.43
    q.panel(u,-.81,w,1.36,'brick:#814731' if arch==0 else STONE,.024)
    q.block(u,h-.118,w,.164,.171,trim)
    q.panel(u,h-.238,w,.083,border,.12)
    width=min(w-.85,32)
    span=min(width,.58*len(name)+1.4)
    profile=span if arch<2 else min(width,span*1.26)
    pair=w>=10
    entry=1.89 if pair else 1.11
    portal(q,u,entry,trim,GLAZE[0],pair=pair)
    for s in (-1,1):
        x=u+s*width*.5
        display=(width-entry)/2-.49
        if display>.52:
            center=x-s*(display/2+.17)
            n=max(1,round(display/(1.3 if arch<2 else 1.98)))
            hardware(q,center,.65,display,1.51,trim,rng.sample(GLAZE,2),n)
            if arch in (1,2) and display>2:
                # Accent at door height reads across the glazing as applied film.
                q.panel(center,1.03,display,.091,paint,.11)
                q.panel(center,1.14,display,.031,border,.114)
            if arch==2 and display>3:
                q.panel(center,1.17,1.08,.442,INK,.116)
                q.sign('OPEN',center,1.39,.79,.244,GLOW,.13)
        margin=.5*(w-width)
        if margin>2.62:
            hardware(q,x+s*margin*.5,.87,margin-.99,1.22,trim,[GLAZE[0]],max(1,int(margin/1.64)))
        q.block(x,-.21,.23,2.73,.13,trim)
    if board+rise/2>h:
        q.block(u,h-.25,profile,board+rise/2-h+.25,.19,trim,-.19)
    q.block(u,board-rise/2,profile,rise,.25,paint)
    q.sign(name,u,board,min(span-.34,.466*len(name)),rise*.59,letters,.282)
    for k in (-1,1):
        q.panel(u,board+k*rise*.425-.021,profile-.05,.039,border,.269)
    if arch in (0,1):
        high=min(3.06,board-rise/2-.01)
        valance(q,u,min(width+.12,17),high,2.51,1.03,paint,
                IVORY if arch==0 else border,arch==0)
    else:
        depth=1.27 if arch==2 else .72
        cap=min(2.58,board-rise/2-.18)
        q.block(u,cap,min(w-.37,17),.15,depth,trim)
        q.panel(u,cap+.041,min(w-.37,17),.069,border,depth+.015)
        for s in (-1,1):
            q.block(u+s*entry*.58,cap-.04,.25,.047,.22,GLOW,.47)
    # Retain a readable vertical rhythm on 2-4 floor downtown buildings.
    rows=max(0,int((h-4.4)//2.6))
    n=max(1,int(w/3.7))
    for j in range(rows):
        for k in range(n):
            x=(k+.5)*w/n
            y=4.63+(h-4.4)*j/rows
            hardware(q,x,y,1.42,1.88,trim,[rng.choice(GLAZE)],2)
            q.panel(x,y+1.99,1.84,.12,STONE,.125)
    if h>6 and not rows:
        n=max(1,int(w/3.9))
        for k in range(n):
            hardware(q,(k+.5)*w/n,h-1.41,w/n-.54,.72,trim,[rng.choice(GLAZE)],2)
    return ('striped canvas','canvas','flat canopy','shop cornice')[arch]


def loading(q, x, width, h, paint, trim, slats):
    grade=ground(*q.pos(x,0)[:2])-q.z
    clear=min(3.37,h-grade-(1.01 if h>4.1 else .39))
    bottom=grade+.04
    if clear<1.68:
        return
    q.panel(x,bottom-.25,width+.23,clear+.37,INK,.046)
    q.panel(x,bottom,width,clear,trim,.067)
    q.panel(x,bottom+clear*.49,width*.86,.29,INK,.087)
    n=max(2,int(width/.94))
    for k in range(n):
        q.panel(x+(k+.5-n/2)*.86*width/n,bottom+clear*.49+.038,
                .86*width/n-.086,.215,GLAZE[2],.105)
    q.panel(x,bottom,width,.138,INK,.091)
    if slats:
        for j in range(1,6):
            q.panel(x,bottom+clear*j/6,width,.021,'#767979',.081)
    for s in [-1,1]:
        q.panel(x+s*(width/2+.082),bottom,.093,min(1.23,clear),paint,.081)


def workshop(q,b,name,rng):
    i,h,w=b['id'],b['h'],q.w
    u=w*.5
    paint,accent,_,text=rng.choice(STYLES[:4]+STYLES[6:])
    if i==966:
        paint,accent,text='#1d404c','#e9752b',IVORY
    if i==1868:
        paint,accent,text='#70282c','#e7ac53',IVORY
    trim=rng.choice(['metal:#a5a698','metal:#c6c7bb','metal:#818a87','metal:#adb3b6'])
    hero=i in FEATURED
    # Shadow under the coping. Brick pilasters separate office and loading.
    q.panel(u,-.91,w,1.36,'concrete:#756e62',.022)
    q.block(u,h-.16,w,.193,.203,INK)
    q.panel(u,h-.39,w,.142,paint,.043)
    q.panel(u,h-.23,w,.071,accent,.046)
    entry=min(8,max(3.2,w*.345))
    q.panel(u,-.14,entry,2.72,paint,.042)
    portal(q,u,1.053,trim,GLAZE[0])
    left=rng.choice((-1,1))
    index=0
    for s in (-1,1):
        room=(w-entry)/2
        if entry>4.14:
            avail=(entry-1.78)/2
            hardware(q,u+s*(entry/2-avail/2-.089),1.03,avail-.24,1.01,trim,[GLAZE[2]],2)
        bays=max(1,int(room/4.86))
        for j in (reversed(range(bays)) if s<0 else range(bays)):
            x = u+s*(entry/2+room*(j+.5)/bays)
            width=room/bays
            if width<1.7: continue
            if width>3.05 and (s==left or j%2==0):
                loading(q,x,min(4.37,width-.57),h,accent,trim,hero or j==0)
                index+=1
                if h>4.1:
                    q.panel(x,h-.944,1.05,.481,paint,.087)
                    if hero or j==0:
                        q.sign(str(index).zfill(2),x,h-.708,.63,.324,text,.111)
            else:
                hardware(q,x,1.03,min(3.87,width-.68),1.13,INK,[GLAZE[0],GLAZE[3]],max(1,int(width/1.52)))
            if width>3.1:
                pier=x+s*(width/2-.138)
                q.panel(pier,-.53,.17,h+.34,INK,.137)
                q.panel(pier,-.08,.13,1.43,accent,.152)
                if hero or j==0:
                    pack(q,pier,max(2.18,h-.68),.148)
        if hero:
            x=u+s*(entry*.5+.09)
            q.block(x,-.32,.22,h+.32,.21,paint)
            q.block(x,-.25,.26,.79,.23,STONE)
            for k in range(3):
                q.panel(x,.54+k*.177,.22,.083,accent,.226)
    rise=min(.97,max(.7,h-2.98))
    bottom=min(3.13,max(2.56,h-rise-.26))
    span=min(w-.43,max(entry,5.86))
    q.block(u,2.36,span,.186,.92,paint)
    q.panel(u,2.398,span,.068,accent,.935)
    if bottom+rise>h:
        q.block(u,h-.24,span,bottom+rise-h+.24,.21,INK,-.21)
    q.block(u,bottom,span,rise,.276,paint)
    title=name or 'BAY  '+str(1+i%89).zfill(2)
    q.sign(title,u,bottom+rise*.5,min(span-(1.46 if hero else .5),len(title)*.484),rise*.57,text,.308)
    if hero:
        for s in (-1,1):
            x=u+s*(span/2-.48)
            q.m.beam(q.pos(x,2.53,.87),q.pos(x,bottom,.07),.044,INK,5)
            q.block(x,2.311,.33,.045,.49,GLOW,.18)
            # Thin enamel backer and flush gooseneck lamps at the badge.
            q.panel(x,bottom+.066,.17,rise-.132,accent,.303)
        if i==966:
            for offset in (-1.42,1.42):
                x=u+offset
                q.panel(x,1.22,1.214,.477,paint,.144)
                q.sign('OPEN' if offset<0 else 'PARTS',x,1.468,.973,.243,text,.174)
        # Yellow rub guards beside roller shutters, separate from office glass.
        for s in (-1,1):
            x=u+s*(entry/2+.547)
            y=ground(*q.pos(x,0)[:2])-q.z
            q.block(x,y-.18,.204,1.31,.218,CITRUS)
            for j in range(2):
                q.panel(x,y+.756+j*.162,.198,.079,INK,.234)
    return 'works and loading' if name else 'numbered depot'


def existing(q,b):
    """Small fittings that follow the particular width of an authored facade."""
    i=b['id']
    u=q.w/2
    if i in CIVIC:
        width=min(q.w*.8,18)
        for s in [-1,1]:
            x=u+s*.46*width
            q.block(x,-.27,.57,.79,.57,STONE,2.45)
            q.block(x,2.83,.53,.23,.53,BRASS,2.47)
            q.block(x,2.98,.69,.088,.65,IVORY,2.42)
            q.block(u+s*width*.32,3.018,.41,.058,1.41,GLOW,1.37)
            q.panel(u+s*.61,.62,.072,.89,BRASS,.886)
        q.panel(u,3.188,width-.17,.055,BRASS,3.126)
        q.block(u,.044,.49*width,.104,1.067,STONE,.767)
        return 'civic portico'
    width=min(28,q.w*.91)
    panes=min(13,max(3,round(width/1.6)))
    x=u+width*((panes//2+.5)/panes-.5)
    canopy=1.85 if i==4976 else 1.15
    paint=BANDS.get(i,INK)
    q.panel(u,2.49,width+.34,.055,BRASS if i%2 else IVORY,canopy+.019)
    q.panel(x,.18,width/panes-.13,.198,EDGE,.097)
    q.panel(x,.99,width/panes-.13,.066,EDGE,.103)
    q.block(x,-.05,width/panes+.142,.217,.41,STONE)
    for k in range(panes):
        center=u+width*((k+.5)/panes-.5)
        if k%3==0:
            q.block(center,2.395,.32,.067,.26,GLOW,.61)
        if abs(x-center)<.94 or i in (2433,6309,6417,4900):
            continue
        q.panel(center,.37,width/panes-.092,.097,EDGE,.089)
        if i%3 and k%4==1:
            q.panel(center,1.011,width/panes-.121,.128,paint,.087)
    return 'fascia and glazing'


def elm(m):
    """Fill only the three formerly blank fascia boards along East Elm."""
    from square import RINGS
    p=RINGS[2678]
    base=Wall(m,p[3],p[0],0)
    labels=[]
    for left,right,name,k in [(0,12.4,'SUNDIAL RECORDS',2),
                              (21.2,31.5,'SPOON RIVER BOOKS',0),
                              (42,base.w,'GOLDEN OAT BAKERY',1)]:
        a=base.pos(left,0)[:2]
        b=base.pos(right,0)[:2]
        q=Wall(m,a,b,ground(*mid(a,b)))
        c=q.w/2
        paint,border,trim,letters=STYLES[k]
        q.block(c,3.14,q.w-.86,.817,.127,paint,.391)
        q.sign(name,c,3.55,min(len(name)*.395,q.w-1.47),.437,letters,.544)
        for s in (-1,1):
            q.panel(c,3.521+s*.337,q.w-1,.033,border,.535)
            x=c+s*q.w*.29
            q.m.beam(q.pos(x,4.23),q.pos(x,4.39,1),.033,INK,5)
            q.block(x,4.28,.38,.131,.30,INK,.84)
            q.block(x,4.231,.29,.058,.223,GLOW,.883)
        valance(q,c,q.w-.67,3.127,2.69,1.243,paint,IVORY,k==1)
        if k==2:
            for j in range(3):
                x=4.73+2.015*j
                q.panel(x,.932,1.06,1.06,[CREAM,'#bf512f','#609385'][j],.071)
                disc(q,x,1.462,.444,INK,.116,18)
                disc(q,x,1.462,.143,GLOW,.134)
        if k==0:
            for x in [1.071,2.564,3.956,6.626,8.026,9.364]:
                q.panel(x,.604,1.102,.401,CREAM,.061)
                for j in range(9):
                    h=.211+.183*abs(sin(j*1.42))
                    q.panel(x-.461+.115*j,.62,.111,h,['#7c4d3e','#497565','#d99c36','#952c31'][j%4],.088)
                    q.panel(x-.461+.115*j,.727,.091,.031,CREAM,.115)
        if k==1:
            for x in [1.269,3.279,5.27]:
                q.panel(x,1.12,1.48,.057,CREAM,.075)
                for j in range(3):
                    q.face([(x-.46+.46*j+.22*cos(tau*n/10),1.268+.114*sin(tau*n/10),.094) for n in range(10)],'#e5a55c')
        labels.append(name)
    return labels


def fulton(m,i):
    """Complete the gallery and the arcade without modifying any mural panels."""
    from square import RINGS
    ring=RINGS[i]
    labels=[]
    for edge,a in enumerate(ring):
        q=Wall(m,a,ring[(edge+1)%len(ring)],0)
        if i==4032:
            # Reuse each saved shop division. Lettering sits proud of the
            # original green canopy on the four bays with blank fascia.
            if edge not in (3,5):
                continue
            titles=['LOOM TEXTILES','MORNING STAR','INK & PAPER'] if edge==3 else ['CLOVER SHOES']
            span=q.w/(3 if edge==3 else 4)
            for j,title in enumerate(titles):
                x=span*(j+.5)
                y=ground(*q.pos(x,0)[:2])
                q.sign(title,x,y+3.672,min(.451*len(title),span-1.12),.512,IVORY,1.356)
                q.panel(x,y+3.179,span-.49,.069,BRASS,1.339)
                for s in [-1,1]:
                    q.block(x+s*span*.32,y+2.986,.532,.081,.314,GLOW,.69)
            labels+=titles
            continue
        if edge==5:
            continue
        # The murals wrap from east to west at grade. On the other sides
        # the roof is level at 6.189 m, but door sills follow the slope.
        q.block(q.w/2,6.064,q.w,.214,.243,'metal:#234d43')
        q.panel(q.w/2,5.946,q.w,.079,STONE,.116)
        q.panel(q.w/2,-1.325,q.w,1.525,'brick:#915138',.027)
        bays=max(1,round(q.w/8.7))
        for j in range(bays):
            x=(j+.5)*q.w/bays
            y=ground(*q.pos(x,0)[:2])
            span=q.w/bays
            if edge==3 and j in (1,5):
                loading(q,x,3.98,6.189,'#da8d35',EDGE,True)
                pack(q,x,y+3.879)
            elif edge in (2,4) and j==2:
                portal(q,x,2.21,INK,GLAZE[1],y+.15,pair=True)
                q.block(x,y+2.61,span-.76,.293,1.35,'#274a46')
                q.panel(x,y+2.655,span-.82,.064,BRASS,1.369)
                q.sign('FULTON SQUARE',x,y+3.558,span-.98,.595,INK,.095)
            elif edge==3:
                portal(q,x,1.17,INK,GLAZE[0],y+.091)
                pack(q,x,y+2.67)
                hardware(q,x+2.71,y+1.687,2.178,1.153,INK,GLAZE,2)
            elif edge!=1:
                hardware(q,x,y+.834,span-1.25,1.844,INK,GLAZE,4)
                valance(q,x,span-.93,y+3.29,y+2.927,.879,'#1c5048','#eacaa1')
            if span>4.1:
                q.block(x-span/2+.21,-1.287,.317,7.238,.217,'brick:#bf854d')
                q.panel(x-span/2+.21,5.635,.421,.168,STONE,.245)
    return labels


def east_side(m):
    """Site-specific street ornament on the existing eight-bay Randolph row."""
    from square import RINGS
    from life import fan
    p=RINGS[3537]
    row=Wall(m,p[1],p[2],0)
    def bay(start,end):
        a,b=row.pos(start,0)[:2],row.pos(end,0)[:2]
        return Wall(m,a,b,ground(*mid(a,b)))

    def light(q,x,y):
        # A curved bracket with a copper bell and a glazed underside.
        arm=[(0,0),(.21,.18),(.64,.18),(.783,.04),(.783,-.14)]
        for (d,h),(f,k) in zip(arm,arm[1:]):
            m.beam(q.pos(x,y+h,d),q.pos(x,y+k,f),.032,INK,5)
        rings=[]
        for r,h in [(.228,-.277),(.114,-.141)]:
            rings.append([q.pos(x+r*cos(tau*j/10),y+h,.783+r*sin(tau*j/10)) for j in range(10)])
        m.solid(*rings,BRASS)
        m.cyl(*q.pos(x,y-.288,.783),.151,.042,GLOW,10)

    def foliage(q,x,y,d,r,seed):
        rng=Random(2881+seed)
        for k in range(19):
            a=k*2.39
            u=x+cos(a)*rng.uniform(.078,r)
            h=y+rng.uniform(-.028,.23)
            v=d+sin(a)*rng.uniform(.087,.199)
            fan(m,q.pos(u,h,v),.52,.53,q.ang+a,.28,rng.choice(['396346','72933f','50793b']))
            if k%3==0:
                disc(q,u,h+.087,.093,(IVORY,'#dc5463','#f4bd39')[seed%3],v+.168,6)

    def box(q,x,y,k):
        q.block(x,y-.37,1.47,.27,.44,'wood:#38453b',.027)
        q.block(x,y-.169,1.52,.085,.477,BRASS,.016)
        for s in (-1,1):
            m.beam(q.pos(x+.52*s,y-.569),q.pos(x+.52*s,y-.34,.394),.04,INK,4)
        foliage(q,x,y-.048,.306,.655,k)

    def basket(q,x):
        # Keep foliage and chain above the walkway and clear of each awning.
        q.block(x,3.26,.071,.085,1.024,INK)
        m.beam(q.pos(x,3.769),q.pos(x,3.309,.708),.033,INK,4)
        for s in (-1,1):
            m.beam(q.pos(x,3.303,.763),q.pos(x+s*.316,2.706,.763),.022,BRASS,4)
        m.cyl(*q.pos(x,2.661,.763),.342,.164,'wood:#623d29',9)
        m.cyl(*q.pos(x,2.753,.763),.386,.072,BRASS,9)
        foliage(q,x,2.785,.763,.327,1)

    def poster(q,x,bg,ink):
        # Printed graphic in the reveal between vertical mullions.
        q.panel(x,.748,.796,1.221,CREAM,.077)
        q.panel(x,.797,.694,1.124,bg,.093)
        disc(q,x,1.573,.206,ink,.108)
        q.face([(x-.34,1.035,.132),(x-.166,1.488,.132),
                (x+.06,1.197,.132),(x+.342,1.403,.132),(x+.342,1.035,.132)],CREAM)
        q.panel(x,.911,.554,.038,ink,.124)

    q=bay(0,8.05)
    for j,x in enumerate([1.63,4.017,6.404]):
        box(q,x,6.764,j)
    basket(q,.314)
    poster(q,1.26,'#185c59','#e89e42')
    q=bay(8.05,21.82)
    for x in [1.29,5.71,8.42,12.47]:
        light(q,x,4.945)
    for j,x in enumerate([1.697,4.785,8.8,11.823]):
        box(q,x,6.42,j+1)
    # Twin art-deco enamel banners flanking the shared upper windows.
    for x in [.346,13.421]:
        q.block(x,8.939,.693,.078,.361,INK)
        q.panel(x,6.539,.601,2.39,'#274e52',.299)
        q.face([(x-.3,6.546,.299),(x,6.164,.299),(x+.3,6.546,.299)],'#274e52')
        for k in (-1,1):
            q.panel(x+k*.241,6.599,.028,2.277,BRASS,.322)
        disc(q,x,8.338,.183,GLOW,.328)
        q.face([(x-.176,7.892,.329),(x,6.743,.329),(x+.176,7.892,.329)],BRASS)
    q=bay(28.27,34.63)
    for j,x in enumerate([1.283,3.176,5.069]):
        box(q,x,5.708,j)
    for x in [1.049,5.458]:
        light(q,x,4.898)
    poster(q,1.34,'#984134','#f2ba57')
    q=bay(34.63,41.7)
    for x in [1.12,5.91]:
        light(q,x,4.695)
    basket(q,.238)
    poster(q,1.214,'#442f56','#eed189')
    q=bay(41.7,row.w)
    for j in (0,3,4,7):
        box(q,.36+(q.w-.72)*(j+.5)/8,5.15,j)


def build():
    from sunspur import drive_in
    chosen=set()
    report={'names':{}, 'decisions':[], 'obstacles':[], 'poses':POSES}
    for i,b in sorted(RECORDS.items()):
        if i in SPECIAL or (i in EXTERNAL and i not in (2678,3537,4032,5413)) or 'facade' in b or 'clearance' in b:
            continue
        if not ('name' in b or abs(area(b['p']))>375 or 'deck' in b or 'parts' in b):
            continue
        m=Mesh(f'Trade {i}')
        q=wall(m,b)
        if q.w<4.2:
            continue
        use=classify(b)
        rng=Random(6101*i+119)
        name=None
        if i==5157:
            name='SUNSPUR'
            drive_in(q,b,report)
            finish='burger drive-in'
        elif i==2678:
            report['elmFascias']=elm(m)
            finish='additional Elm shops'
        elif i==3537:
            east_side(m)
            finish='East Side Square ornaments'
        elif i in (4032,5413):
            labels=fulton(m,i)
            if labels:
                report['fultonFascias']=labels
            finish='arcade signs' if i==4032 else 'mural gallery returns'
        elif 'name' in b:
            finish=existing(q,b)
        else:
            name=label(b,use,chosen)
            finish=(workshop if use=='industrial' else storefront)(q,b,name,rng)
        obj=m.finish()
        obj['trade_outline']=i
        obj['treatment']=finish
        if name:
            chosen.add(name)
            report['names'][str(i)]=name
            obj['fictional_sign']=name
        report['decisions'].append(dict(outline=i,use=use,treatment=finish))
    report['counts']=dict(sorted(Counter(r['treatment'] for r in report['decisions']).items()))
    print('Trade',report['counts'],len(chosen),'fictional signs')
    (ROOT/'trade.json').write_text(json.dumps(report,indent=2)+'\n')
