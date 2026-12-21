"""Exterior shop details. Align against authored divisions of the heritage blocks."""
from math import ceil, dist
from random import Random
from kit import Mesh
from streets_square import finish, star, ENAMEL
from joinery_models import PALE, WALNUT, ALMOND, BRONZE, LIME
from square import RINGS, Front, IVORY, IRON, BRASS, LIGHT, PINE, STONE

CLARET="#7f3536"
COPPER="metal:#bd794b"
SAFFRON="light:#f2ab56"
PLUM="#4b2a36"


def frieze(f,h,k,wide=True):
    # Projecting fascia above the existing coping. Stand off deep enough
    # to show the soffit even from the opposite sidewalk.
    w=f.w-.062
    u=f.w*.5
    light,dark=((PALE,LIME),(ALMOND,WALNUT),(PALE,ENAMEL),(STONE,BRONZE))[k%4]
    for y,t,d,color in ((.146,.092,.573,light),(.062,.07,.49,dark),(-.109,.105,.46,light),
                        (-.204,.079,.371,dark),(-.78,.077,.366,light),(-.854,.039,.307,dark)):
        f.b(u,h+y,d*.5-.018,w,t,d,color)
    n=max(3,round(w/(1.39 if wide else 2.93)))
    for j in range(n+1):
        x=.246+j*(f.w-.492)/n
        f.b(x,h-.47,.226,.202,.516,.281,light)
        f.b(x,h-.313,.339,.252,.148,.231,light)
        f.b(x,h-.704,.233,.244,.1,.289,dark)
        if wide:
            f.disc(x,h-.307,.466,.052,BRASS,8)
            f.plate(x-.059,x+.059,h-.625,h-.427,.375,dark)
    if not wide:
        return
    for j in range(n):
        x=.246+(j+.5)*(f.w-.492)/n
        f.b(x,h-.319,.222,.882,.128,.184,dark)
        for offset in (-.339,-.17,0,.17,.339):
            f.b(x+offset,h-.332,.296,.086,.17,.143,light)
    if k%3==2:
        return
    # Copper rosette between paired scrolled imposts.
    f.b(u,h-1.225,.125,1.844,.721,.291,dark)
    f.b(u,h-1.22,.273,1.691,.616,.078,light)
    f.disc(u,h-1.23,.321,.279,dark)
    f.disc(u,h-1.23,.334,.205,COPPER)
    star(f,u,h-1.23,.346,.188,IVORY,8)
    for s in (-1,1):
        f.disc(u+s*.613,h-1.23,.318,.151,dark,12)
        f.disc(u+s*.613,h-1.23,.331,.078,BRASS,10)


def sash(f,u,sill,w,h,arched):
    y=sill+h
    f.b(u,sill-.148,.217,w+.417,.123,.334,PALE)
    for s in (-1,1):
        x=u+s*(w*.5+.131)
        f.b(x,sill+h*.5,.133,.137,h+.147,.226,PALE)
        f.plate(x-.032,x+.032,sill+.046,y-.196,.255,LIME)
        f.b(x,y-.075,.163,.229,.157,.333,IVORY)
        f.b(x-s*.096,sill-.301,.161,.133,.207,.216,LIME)
    if arched:
        f.arch(u,y,.318,w*.5+.135,.107,PALE,.267)
        y+=w*.5+.165
    else:
        f.b(u,y+.142,.164,w+.51,.226,.288,PALE)
        f.b(u,y+.291,.167,w+.645,.069,.379,LIME)
        y+=.164
    f.face([(u-.093,y-.128,.384),(u+.093,y-.128,.384),
            (u+.159,y+.201,.384),(u-.159,y+.201,.384)],IVORY)
    f.b(u,y+.034,.221,.181,.332,.323,PALE)
    f.disc(u,y+.061,.395,.06,BRONZE,8)


def canvas(f,col):
    l=.269
    w=f.w-2*l
    n=round(w/.337)
    for j in range(n):
        x=l+w*j/n
        r=x+w/n
        paint=col if j%2 else "#e3cc9c"
        f.face([(x,2.693,1.307),(r,2.693,1.307),(r,3.09,.241),(x,3.09,.241)],paint)
        f.plate(x,r,2.469,2.693,1.307,paint)
        f.disc((x+r)*.5,2.47,1.31,(r-x)*.5,paint,12)
    for u in (l,l+w):
        f.face([(u,2.692,1.307),(u,3.09,.241),(u,2.692,.241)],col)
        f.rod((u,2.57,.146),(u,2.675,1.265),.028,BRONZE)
    f.b(f.w*.5,2.681,1.257,w,.052,.08,IRON)


def showcase(f,x,w,style,rng,high=False):
    # Shallow window tableau. The original backing is opaque. Goods occupy
    # the space between the backing and the front of the mullions.
    z=.931 if high else .678
    color=(CLARET,PINE,ENAMEL,PLUM,WALNUT)[style%5]
    d=.104 if high else .061
    f.plate(x-w*.5,x+w*.5,z-.214,z+1.138,d,color)
    f.plate(x-w*.433,x+w*.433,z-.157,z+.998,d+.012,"#97552f")
    f.plate(x-w*.397,x+w*.397,z+.12,z+.96,d+.022,"#ce8245")
    f.b(x,z+.043,d+.074,w,.072,.16,BRONZE)
    f.b(x,z+1.114,d+.061,w,.089,.134,WALNUT)
    f.b(x,z+1.061,d+.077,w*.846,.031,.065,LIGHT)
    if style%3==0:
        # Petite framed painted sunburst.
        f.b(x,z+.61,d+.039,.496,.607,.058,BRASS)
        f.plate(x-.218,x+.218,z+.345,z+.87,d+.081,color)
        f.disc(x,z+.613,d+.097,.166,COPPER,12)
        star(f,x,z+.613,d+.106,.138,LIGHT,8)
        return
    for j in range(3):
        u=x+w*.284*(j-1)
        t=rng.uniform(.245,.628)
        hue=rng.choice((PLUM,SAFFRON,IVORY,COPPER,color))
        if style%3==1:
            f.b(u,z+.082+t*.5,d+.107,w*.244,t,.13,hue)
            f.b(u,z+.093+t,d+.106,w*.27,.051,.153,WALNUT)
            f.b(u,z+.094+t*.5,d+.174,.039,t,.015,BRASS)
        else:
            f.post(u,z+.078+t*.5,d+.103,.076,t,hue,8)
            f.post(u,z+.138+t,d+.103,.043,.122,hue,8)
            f.post(u,z+.213+t,d+.103,.053,.043,BRASS,8)
            f.plate(u-.053,u+.053,z+.173,z+.252,d+.184,IVORY)


def pair(f,door,k,pair=False):
    cut=1.174 if pair else .632
    for l,r in ((.321,door-cut),(door+cut,f.w-.321)):
        if r-l<1.21:
            continue
        step=(r-l)/ceil((r-l)/2.18)
        x=l+step*.5 if l>door else r-step*.5
        if (k==10 and x>5.53) or (k==9 and x<2.2):
            continue
        showcase(f,x,step*.795,k+int(x>door),Random(k*137))
        for sign in (-1,1):
            u=x+step*.384*sign
            f.b(u,1.424,.176,.032,1.318,.083,BRASS)
            f.b(u,2.049,.18,.121,.083,.083,LIGHT)


def row(m,i,l,r):
    # The reference shell takes its ground at the midpoint of each shop.
    wall=Front(m,*RINGS[i][1:3])
    return Front(m,wall.p(l)[:2],wall.p(r)[:2])


def square(counts):
    edge=dist(*RINGS[1979][1:3])
    a=0
    for i,(r,door,h) in enumerate(zip((8.5,15.5,24.7,40.65,48.85,59.8,edge),
            (4.153,1.248,4.661,13.101,5.269,5.445,6.283),
            (10.86,10.731,11.182,11.537,10.96,11.318,11.108))):
        m=Mesh(f"North Main | carved course {i+1}")
        f=row(m,1979,a,r)
        frieze(f,h,i)
        if i!=3:
            n=3 if f.w<10 else 4
            for j in range(n):
                sash(f,.513+(f.w-1.026)*(j+.5)/n,5.169,1.25,2.936,i%2)
            if i!=0:pair(f,door,i)
            if i in (0,2):canvas(f,(PINE if i==0 else PLUM))
        finish(m,"North Main castings and goods",1979)
        counts["northMainBays"]+=1
        a=r
    for i,(l,r,h) in enumerate(((0,8.05,11.765),(8.05,21.82,10.776),
            (21.82,28.27,11.11),(28.27,34.63,10.586),(34.63,41.7,11.692))):
        m=Mesh(f"East Side | castings and shop window {i+1}")
        f=row(m,3537,l,r)
        frieze(f,h,i+7)
        if i==0:
            pair(f,3.401,7,True)
            for j in range(3):sash(f,1.63+2.387*j,6.766,1.167,2.702,False)
        if i==1:
            pair(f.inset(6.88,13.76),5.71,8)
            for u in (1.697,4.785,8.8,11.823):sash(f,u,6.42,1.744,1.566,False)
        if i==3:
            pair(f,5.063,9)
            canvas(f,PINE)
            for j in range(3):sash(f,1.283+j*1.893,5.708,.897,2.23,True)
        if i==4:
            pair(f,3.37,10,True)
            canvas(f,CLARET)
        finish(m,"East Side castings and goods",3537)
        counts["eastSideBays"]+=1


def mercantile(ledger,trade,counts):
    for decision in trade["decisions"]:
        i=decision["outline"]
        b=ledger[i]
        p,j=b["p"],b["front"]
        m=Mesh(f"Cast iron | district shop {i}")
        f=Front(m,p[j],p[(j+1)%len(p)])
        w,h=f.w,b["h"]
        t=decision["treatment"]
        rng=Random(3166+i)
        if t in ("flat canopy","striped canvas","shop cornice","canvas"):
            sheet=min(w-.85,32)
            span=(sheet-(1.89 if w>=10 else 1.11))*.5-.49
            n=round(span/(1.3 if t in ("canvas","striped canvas") else 1.98))
            if n>=2 and span/n>1.045 and (n>2 or t!="flat canopy"):
                for s in (-1,1):
                    x=w*.5+s*(sheet*.5-.17-span+span*.5/n)
                    showcase(f,x,span*.662/n,i+int(s>0),rng,True)
                    counts["shopCases"]+=1
            if h>5.44:
                frieze(f,h,i,False)
                counts["shopCastings"]+=1
        elif t in ("numbered depot","works and loading") and w>13 and h>5:
            # Raised louvred vent hood below the fascia. Keep clear of
            # existing corner lamps and shift off central naming boards.
            u=.18*w
            f.b(u,h-.715,.142,1.762,.868,.298,IRON)
            for k in range(5):
                y=h-1.039+.158*k
                f.face([(u-.815,y,.429),(u+.815,y,.429),
                        (u+.815,y+.106,.28),(u-.815,y+.106,.28)],LIME)
            f.b(u,h-.264,.173,1.895,.082,.574,BRONZE)
            counts["worksVents"]+=1
        finish(m,"Sundries and castings",i)
