"""Front garden and return wall studies. The street lies towards local -Y."""
from random import Random
from math import sin,cos,pi,tau
from life import fan
from streets_homes import model, emit
from square import BRASS, IRON, LIGHT

LEAVES=[
    ("334425","4c642b","72833b","879844"),
    ("30492e","395736","557245","879553"),
    ("263b30","385440","486946","718946"),
    ("383f20","526531","8c8d38","adad51"),
    ("37392a","674739","894e3a","ab7753")]
BLOOM=[
    ("#f9edd7","#fcdf97","#fff9d8","#dfc379"),
    ("#b35765","#df8087","#fec5b0","#f19e99"),
    (),
    ("#ffbe37","#fec75d","#ec8a29","#ffdd67"),
    ()]
FAMILIES=("Snowball","Rose","Yew","Daisy","Smoke")
CREAM="wood:#f3e1ba"
OAK="wood:#b38354"
UMBER="wood:#513e32"
TAN="concrete:#c2b392"
MOSS="wood:#273835"


def panicle(m,x,y,z,r,flowers,rng):
    # Several faceted florets share a darker lower hemisphere. The bloom
    # has a profile from above as well as along both directions of the walk.
    def p(j,z0,s=1):
        a=tau*j/6
        return x+s*r*cos(a),y+s*r*sin(a),z+r*z0
    for j in range(6):
        m.face([p(j,0),p(j+1,0),p(j+.5,.72,.57)],rng.choice(flowers))
        m.face([p(j,.0),p(j+1,.0),(x,y,z-r*.66)],flowers[0])
    m.face([p(j+.5,.721,.57) for j in range(6)],flowers[2])
    for _ in range(3):
        a=rng.random()*tau
        m.face([p(a,.34,.47),p(a+.69,.1,1.16),p(a+1.19,.4,1.09),
                p(a+1,.61,.75)],rng.choice(flowers))


def hosta(m,x,y,r,rng):
    for j in range(12):
        a=j*2.399
        u,v=cos(a)*r,sin(a)*r
        h=rng.uniform(.31,.61)
        tip=.36 if j<7 else .77
        stem=(x,y,-.049)
        ridge=(x+u*.57,y+v*.57,h*r)
        end=(x+u,y+v,tip*r)
        for s in (-1,1):
            q=(x+u*.6+v*s*.204,y+v*.6-u*s*.204,(h+.113)*r)
            m.face([stem,q,end,ridge],rng.choice(("#657530","#95a047","#485a2b")))
            m.face([q,end,(q[0]-.032*u,q[1]-.032*v,q[2]-.055*r)],"#e3cc7b")


def garden(k):
    rng=Random(18471+379*k)
    f=model("Border "+FAMILIES[k])
    m=f.m
    palette=LEAVES[k]
    # Dense low center in the clipped yew. Lighter arching lateral sprays
    # under the high summer flower heads on the other families.
    for i,(x,y,h,r) in enumerate(((-.39,.077,.84,.56),(.353,.091,.97,.605))):
        if k==3:h*=.73
        if k==4:h*=1.11
        if k==2:h=.89
        h*=rng.uniform(.92,1.08)
        def q(j,offset,width,height):
            a=tau*(j+offset)/9
            return x+r*width*cos(a),y+r*width*.86*sin(a),h*height
        for j in range(9):
            m.face([q(j,0,.43,-.063),q(j+1,0,.43,-.063),
                    q(j+1,.21,.786,.446),q(j,.21,.786,.446)],"#"+palette[0])
            m.face([q(j,.21,.786,.446),q(j+1,.21,.786,.446),
                    q(j+1,.37,.503,.76),q(j,.37,.503,.76)],"#"+palette[1])
        m.face([q(j,.37,.503,.76) for j in range(9)],"#"+palette[1])
        for j in range(24):
            a=2.39996*j+i*.3
            lift=rng.uniform(.22,.82)
            rho=r*rng.uniform(.38,.71)*(1.23-lift*.48)
            fan(m,(x+rho*cos(a),y+rho*sin(a),h*lift),rng.uniform(.53,.81),
                rng.uniform(.39,.62),a+pi/2,rng.uniform(-.63,.22),
                palette[min(3,int(lift*3+.72))],rng.uniform(-.44,.43))
        for j in range(5):
            a=1.257*j
            fan(m,(x+.211*cos(a),y+.211*sin(a),h*.887),
                .578,.562,a,rng.uniform(.76,1.423),palette[3 if j%2 else 2])
        for j in range(6 if k!=3 else 9):
            if not BLOOM[k]:break
            a=j*2.4+.352
            top=j%3==0
            u=x+(.194 if top else .415)*cos(a)
            v=y+(.174 if top else .393)*sin(a)
            z=h*(1.016 if top else rng.uniform(.681,.884))
            rad=rng.uniform(.075,.128) if k!=3 else .067
            m.face([(u-.012,v,z),(u+.012,v,z),(x,y,.048)],"#687832")
            panicle(m,u,v,z,rad,BLOOM[k],rng)
    hosta(m,-.583,-.347,.368,rng)
    hosta(m,.033,-.354,.319,rng)
    hosta(m,.632,-.311,.334,rng)
    emit(f)


def shutters(k):
    # Framing is separate from the existing white return sill and reveal.
    f=model("Cheek "+str(k))
    shade=(MOSS,"wood:#6a3630","wood:#27323c","wood:#ebe3cd")[k]
    for s in (-1,1):
        x=s*.734
        f.b(x,.495,.075,.244,1.129,.094,shade)
        f.plate(x-.089,x+.089,-.026,1.01,.133,"#272e29")
        if k in (0,2):
            for j in range(10):
                z=-.018+j*.105
                f.face([(x-.092,z,.154),(x+.092,z,.154),
                        (x+.092,z+.092,.134),(x-.092,z+.092,.134)],shade)
        else:
            for j in range(2):
                f.b(x,j*.521+.235,.133,.151,.434,.033,shade)
        for z in (.073,.925):
            f.plate(x-.102,x+.057,z-.022,z+.026,.163,IRON)
            f.plate(x-.032,x-.006,z-.013,z+.016,.168,BRASS)
    f.b(0,1.057,.152,1.253,.112,.233,CREAM)
    f.b(0,1.131,.155,1.338,.041,.32,TAN)
    f.plate(-.613,.613,1.01,1.041,.273,UMBER)
    emit(f)


def weatherhood():
    f=model("Shed return")
    for s in (-1,1):
        x=s*.542
        f.b(x,.519,.141,.055,1.082,.073,CREAM)
        f.b(x,1.003,.199,.114,.155,.359,CREAM)
        f.rod((x,.791,.116),(x,1.016,.363),.028,OAK,4)
    f.face([(-.761,1.05,.499),(.761,1.05,.499),(.761,1.245,.018),(-.761,1.245,.018)],
           "roof:#4e4842")
    f.b(0,1.03,.473,1.551,.062,.076,CREAM)
    for j in range(-2,3):
        f.rod((j*.277,1.055,.498),(j*.277,1.248,.018),.016,IRON,4)
    emit(f)


def garage(k):
    # The existing horizontal clerestory remains open. The panels fit its
    # exact garage width and use local metres for height.
    f=model("Carriage "+str(k))
    paint=(CREAM,"wood:#b6c4bb","wood:#c8aa88")[k]
    inset=("wood:#c8bdab","wood:#86958a","wood:#9b7957")[k]
    f.b(0,2.349,.105,1.115,.172,.27,paint)
    f.b(0,2.457,.138,1.147,.079,.387,TAN)
    f.plate(-.542,.542,2.243,2.29,.257,UMBER)
    for s in (-1,1):
        x=s*.522
        f.b(x,1.069,.112,.048,2.404,.163,paint)
        f.b(x,.199,.133,.061,.41,.191,TAN)
        f.b(x,2.16,.14,.072,.14,.203,paint)
        f.b(x,1.864,.197,.04,.318,.22,IRON)
        f.b(x,1.871,.222,.025,.199,.182,LIGHT)
        f.b(x,2.034,.239,.06,.066,.284,IRON)
    for row in range(3):
        for j in range(4):
            x=(j-1.5)*.242
            z=.269+.49*row
            f.b(x,z,.09,.209,.369,.061,inset)
            f.b(x,z,.127,.175,.29,.049,paint)
            f.plate(x-.09,x+.09,z+.116,z+.147,.159,inset)
    for x in (-.448,.448,-.06,.06):
        for z in (.344,1.281):
            if abs(x)>.1:
                f.b(x,z,.163,.093,.046,.046,IRON)
                f.plate(x-.012,x+.012,z-.034,z+.034,.195,BRONZE)
            elif z>1:
                f.b(x,z,.183,.009,.211,.071,IRON)
    for j in range(4):
        x=(j-1.5)*.204
        f.plate(x-.082,x+.082,1.823,1.899,.097,"light:#ffcc7e" if (k+j)%3 else "#a5753f")
        f.b(x,1.804,.126,.011,.286,.048,paint)
    f.b(0,1.608,.11,.872,.05,.062,paint)
    f.b(0,1.968,.11,.872,.05,.062,paint)
    emit(f)


BRONZE="metal:#b18351"


def models():
    for k in range(5):garden(k)
    for k in range(4):shutters(k)
    for k in range(3):garage(k)
    weatherhood()
