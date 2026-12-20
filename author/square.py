"""Jones Park and the civic center. Distances in local metres, east / north / up.

Front elevations are drawn in station, height, outward coordinates. The
survey constrains frontage lengths. Cornices, mullions, signs and individual
tenant divisions are visual estimates, not cadastral boundaries. Refer to
cities/canton/square.md for the source register.
"""
import json
from math import atan2, ceil, cos, hypot, pi, sin
from pathlib import Path
from land import ground

from kit import Mesh

HERE = Path(__file__).resolve().parents[1] / 'cities/canton'
RINGS = {int(i): p for i, p in json.loads((HERE/'square-outlines.json').read_text()).items()}
IDS = set(RINGS)
IRON, ZINC, BRASS = 'metal:#252831', 'metal:#b9b7b1', 'metal:#d3a456'
IVORY, STONE, CREAM = '#fcf3d8', 'concrete:#d6c3a4', '#eadbc2'
RED, BROWN, DARK, PINE = 'brick:#ae5946', '#583e39', '#201e25', '#1e5046'
LIGHT = 'light:#ffdf95'
GLASS = ('glass:#405564','glass:#516977','glass:#344651','glass:#487282')
OBS = []
DECKS = []


def footprint(m, p, base, cap, color, bottom=True, roof='roof:#766f68', skip=()):
    """Roof rings preserve nonrectangular wings. Fronts may be left open."""
    ring = [(x, y, cap) for x, y in p]
    m.face(ring, roof)
    for i, (a,b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        if i not in skip:
            m.face([(*a[:2],base), (*b[:2],base), b, a], color)
    if bottom:
        m.face([(*v[:2],base) for v in reversed(ring)], '#524f49')


class SharedOutline(Mesh):
    """Keep one roof and collision ID while modeling each shop independently."""
    def __init__(self,index):
        super().__init__(f'Outline {index}')
        self.index=index
        self.parts={}

    def part(self,kind,label,front=None):
        name=f'{kind} {self.index} | {label}'
        if name in self.parts:
            raise ValueError(f'Duplicate component {name}')
        m=Mesh(name)
        m.outline=self
        m.label=label
        m.front=front
        self.parts[name]=m
        return m

    def finish(self):
        mass=super().finish()
        for mesh in self.parts.values():
            obj=mesh.finish()
            obj['outline_id']=self.index
            obj['component']=mesh.label
            obj['evidence']='Estimated shop boundaries and entrance placement. See square.md.'
            if mesh.front:
                obj['frontage']=mesh.front.name
            # Local pivots keep rotation and scaling practical. Exact integer
            # translations preserve the world-space float coordinates on export.
            from mathutils import Matrix
            points=list(obj.bound_box)
            pivot=[]
            for axis in (0,1):
                lo,hi=min(p[axis] for p in points),max(p[axis] for p in points)
                mid=round((lo+hi)*.5)
                pivot.append(mid if (lo>=mid*.5>=0 or hi<=mid*.5<=0) else 0)
            obj.location=(pivot[0],pivot[1],0)
            obj.data.transform(Matrix.Translation(-obj.location))
        return mass


class Front:
    """A street wall, read left to right from the sidewalk."""
    def __init__(self,m,a,b,base=None):
        self.m=m
        self.origin=a
        x,y=b[0]-a[0],b[1]-a[1]
        self.w=hypot(x,y)
        self.angle=atan2(y,x)
        self.c,self.s=x/self.w,y/self.w
        self.base=ground(a[0]+x/2,a[1]+y/2) if base is None else base

    def p(self,u,h=0,v=0):
        return (self.origin[0]+u*self.c+v*self.s,
                self.origin[1]+u*self.s-v*self.c,self.base+h)

    def inset(self,l,r,v=0,level=None):
        return Front(self.m,self.p(l,0,v)[:2],self.p(r,0,v)[:2],self.base if level is None else level)

    def separate(self,label,kind='Front'):
        outline=self.m if isinstance(self.m,SharedOutline) else self.m.outline
        self.m=outline.part(kind,label)
        return self

    def b(self,u,h,v,w,t,d,col):
        self.m.box(*self.p(u,h,v),w,d,t,col,self.angle)

    def plate(self,a,b,y,z,v,col):
        self.face([(a,y,v),(b,y,v),(b,z,v),(a,z,v)],col)

    def face(self,points,col):
        self.m.face([self.p(*p) for p in points],col)

    def letter(self,txt,u,h,v,w,t,col):
        self.m.text(txt,*self.p(u,h,v),w,t,col,self.angle)

    def rod(self,a,b,r,col,n=6):
        self.m.beam(self.p(*a),self.p(*b),r,col,n)

    def post(self,u,h,v,r,t,col,n=8):
        self.m.cyl(*self.p(u,h,v),r,t,col,n)

    def disc(self,u,h,v,r,col,n=18):
        self.face([(u+r*cos(2*pi*i/n),h+r*sin(2*pi*i/n),v) for i in range(n)],col)

    def arch(self,u,h,v,r,w,col,depth=.09,n=14):
        for k in range(n):
            a,b = pi*k/n,pi*(k+1)/n
            def point(t,d,f):
                return u+d*cos(t),h+d*sin(t),f
            self.face([point(a,r,v),point(a,r+w,v),point(b,r+w,v),point(b,r,v)],col)
            for d in [r,r+w]:
                self.face([point(a,d,v),point(b,d,v),point(b,d,v-depth),point(a,d,v-depth)],col)

    def shade(self,l,r,top,hem,reach,col,drop=.26,txt='',txtcol=IVORY):
        """A sewn canvas awning, including scallop trim and triangular returns."""
        self.face([(l,hem,reach),(r,hem,reach),(r,top,.29),(l,top,.29)],col)
        self.b((l+r)/2,hem-drop/2,reach,r-l,drop,.075,col)
        self.b((l+r)/2,hem-drop,reach+.02,r-l,.033,.07,txtcol if txt else '#737477')
        for u in (l,r):
            self.face([(u,hem,reach),(u,top,.29),(u,hem,.29)],col)
        count = max(2,round((r-l)/.66))
        for i in range(1,count):
            u=l+(r-l)*i/count
            self.rod((u,hem,reach),(u,top,.29),.013,IRON,4)
        if txt:
            self.letter(txt,(l+r)/2,hem-drop*.5,reach+.059,min((r-l)*.9,len(txt)*drop*.55),drop*.63,txtcol)

    def sash(self,u,y,w,h,trim=CREAM,kind='',v=.16,idx=0):
        l,r,t=u-w/2,u+w/2,y+h
        self.b(u,y+h/2,v-.055,w+.19,h+.14,.09,DARK)
        self.plate(l,r,y,t,v,GLASS[idx%4])
        # Partial blinds and the shadow of the upper rail.
        if idx%3:
            self.plate(l,r,t-h*(.1+.13*(idx%3)),t,v+.012,['#b4a690','#7a7d80'][idx%2])
        for x in (l,r):
            self.b(x,y+h/2,v+.027,.077,h,.07,trim)
        for z in [y,y+h*.52,t]:
            self.b(u,z,v+.036,w,.074,.08,trim)
        self.b(u,y-.088,v+.018,w+.31,.155,.34,trim)
        if kind=='point':
            for x in (l-.16,r+.16):
                self.rod((u,t+.49,v+.13),(x,t+.116,v+.13),.092,trim,4)
            self.b(u,t+.09,v+.067,w+.32,.124,.195,trim)
        elif kind=='arch':
            self.face([(l,t,v)]+[(u+w*.5*cos(i*pi/14),t+w*.5*sin(i*pi/14),v) for i in reversed(range(14))],GLASS[idx%4])
            self.arch(u,t,v+.13,w/2,.155,trim,.19)
            self.b(u,t+w/2+.09,v+.115,.18,.268,.134,STONE)
        elif kind=='roundel':
            self.disc(u,t+.39,v+.06,.38,trim)
            self.disc(u,t+.39,v+.082,.266,'#ac7a4f')
            self.disc(u,t+.39,v+.104,.13,STONE)
        else:
            self.b(u,t+.147,v+.012,w+.34,.194,.276,trim)

    def door(self,u,number,metal=ZINC,pair=False,*,secondary=False):
        if not hasattr(self.m,'outline'):
            self._joinery(u,number,metal,pair)
            return
        front=self.m
        self.m=front.outline.part('Door',front.label+(' side' if secondary else ''),front)
        try:
            self._joinery(u,number,metal,pair)
        finally:
            self.m=front

    def _joinery(self,u,number,metal,pair):
        for offset in ([-.533,.533] if pair else [0]):
            x=u+offset
            self.b(x,1.57,.104,1.20,3.01,.204,DARK)
            self.plate(x-.51,x+.51,.29,2.35,.235,GLASS[2])
            self.plate(x-.51,x+.51,2.4,3,.235,GLASS[0])
            for s in [-1,1]:
                self.b(x+s*.53,1.583,.257,.087,2.961,.121,metal)
            for y,h in [(.215,.2),(1.056,.072),(2.36,.093),(3.013,.097)]:
                self.b(x,y,.264,1.126,h,.103,metal)
            q=x+(.38 if offset<=0 else -.38)
            self.rod((q,.925,.41),(q,1.507,.41),.023,ZINC,8)
            for z in (1.013,1.445):
                self.rod((q,z,.306),(q,z,.41),.023,ZINC,8)
            if number and offset<=0:
                self.letter(str(number),x,2.691,.276,.456,.235,IVORY)
        self.b(u,.118,.396,2.28 if pair else 1.26,.134,.43,STONE)

    def display(self,l,r,paint,metal,kind=''):
        if r-l<.32:
            return
        width=r-l
        x=(l+r)/2
        self.b(x,.061,.173,width,.69,.274,paint)
        self.b(x,.388,.205,width,.097,.389,metal)
        self.plate(l,r,.417,3.08,.025,GLASS[2])
        # Physical details inside shallow display reveals, behind joinery.
        for i in range(max(1,int(width/1.2))):
            q=l+.62+i*1.2
            if q>r-.22:
                break
            self.rod((q,3.045,.13),(q,2.413,.13),.015,DARK,4)
            self.post(q,2.395,.126,.099,.11,BRASS)
            self.post(q,2.304,.126,.069,.08,LIGHT)
        if kind=='tea' and width>4:
            self.b(x,1.026,.068,width*.77,.726,.075,CREAM)
            self.b(x,1.39,.101,width*.8,.08,.14,DARK)
            for i in range(4):
                xx=x-1.515+i*1.01
                self.b(xx,1.911,.062,.952,.569,.053,'#924b96')
                for z in [1.781,1.859,1.938]:
                    self.plate(xx-.39,xx+.345,z,z+.033,.103,'#e3c6d4')
            for i in range(10):
                d=x-width*.38+i*width*.076
                self.face([(d,.689,.124),(d+width*.038,1.329,.124),(d+width*.076,.689,.124)],'#9e9089')
            for i in range(4):
                q=x+(i-1.5)*width*.204
                self.b(q,1.06,.211,.461,.264,.085,DARK)
                self.b(q,.68,.184,.471,.093,.176,DARK)
                for s in [-1,1]:
                    self.b(q+s*.208,.766,.201,.032,.717,.057,IRON)
        elif kind=='bar':
            for j in range(3):
                z=1.29+j*.399
                self.b(x,z,.126,width-.19,.049,.155,BROWN)
                for i in range(int((width-.297)/.25)):
                    xx=l+.18+i*.25
                    self.post(xx,z+.13,.115,.064,.235,[PINE,BRASS,BROWN][(i+j)%3],6)
                    self.post(xx,z+.27,.115,.026,.08,ZINC,5)
        else:
            self.plate(l+.06,r-.06,2.414,2.951,.073,GLASS[int(l)%4])
            self.b(x,2.406,.261,width,.064,.055,metal)
        n=ceil(width/2.18)
        for i in range(n+1):
            self.b(l+i*width/n,1.724,.301,.084,2.66,.128,metal)
        self.b(x,3.008,.277,width,.087,.166,metal)

    def glazing(self,door,num,paint,metal=IRON,kind='',pair=False):
        cut=1.174 if pair else .632
        self.display(.321,door-cut,paint,metal,kind)
        self.display(door+cut,self.w-.321,paint,metal,kind)
        self.door(door,num,metal,pair)

    def wall(self,H,paint,trim):
        self.b(self.w/2,(H-.85)/2,-.119,self.w,H+.85,.238,paint)
        self.b(self.w/2,H,-.015,self.w,.177,.741,trim)
        self.b(self.w/2,H-.476,.109,self.w,.112,.194,trim)
        for x in [.143,self.w-.143]:
            self.b(x,(H-.54)/2,.104,.286,H+.22,.252,paint)
            self.b(x,.046,.133,.287,.851,.345,trim)


def cup():
    """Five individually editable facades share a single mapped roof outline."""
    p=RINGS[2678]
    m=SharedOutline(2678)
    wall=Front(m,p[3],p[0])
    # Five contiguous roof strips from the actual northern and southern edges.
    rear=Front(m,p[2],p[1])
    lineup=[
        (12.4,10.62,'brick:#aa5d43',STONE,4,3.12,'',''),
        (21.2,9.92,'brick:#93513f','#d7b997',3,18.15,68,'bar'),
        (31.5,9.78,'brick:#b66952',CREAM,4,26.44,'',''),
        (42,9.83,'brick:#d6ccbd','#ede3d0',3,34.44,52,'tea'),
        (wall.w,9.71,'brick:#eddfbf','#c4b899',4,48.90,'','')]
    l=0
    for k,(r,H,paint,trim,count,door,num,shop) in enumerate(lineup):
        a,b=wall.p(l)[:2],wall.p(r)[:2]
        labels=('E Elm east end','68 E Elm','E Elm center','52 E Elm','E Elm west end')
        f=Front(m,a,b).separate(labels[k])
        L=f.w
        ring=[a,b,rear.p(r/wall.w*rear.w)[:2],rear.p(l/wall.w*rear.w)[:2]]
        footprint(m,ring,min(ground(*q) for q in ring)-.44,f.base+H-.633,paint,skip=(0,))
        f.wall(H,paint,trim)
        metal=ZINC if shop=='tea' else IRON
        f.glazing(door-l,num,trim,metal,shop)
        for i in range(count):
            x=.44+(L-.88)*(i+.5)/count
            f.sash(x,5.27 if shop=='tea' else 4.9,1.24 if count==3 else 1.01,
                   2.47,trim,'arch' if k in (1,2) else '',idx=i+k)
        if shop=='tea':
            f.b(L/2,3.84,.158,L-.53,1.56,.344,'#181c22')
            f.b(L/2,4.69,.216,L-.523,.129,.434,ZINC)
            f.letter('Cup of Canton',4.54,3.85,.384,7.3,.823,'#52c9dc')
            f.letter('Cup of Canton',4.54,3.885,.429,7.22,.774,IVORY)
            # The slanted drink at the west end is deliberately absent here.
            # Its own Blender edit, independent of this facade, is the proof.
            f.shade(.303,L-.303,3.14,2.723,1.756,'#252635')
            d=door-l-1.30
            f.post(d,1.20,.728,.028,2.398,IRON)
            f.b(d+.233,1.475,.731,.41,1.63,.035,'#c74229')
            for y in (1.016,1.471,1.926):
                f.b(d+.222,y,.761,.188,.249,.027,'#ffbb48')
                f.b(d+.222,y+.128,.766,.23,.047,.028,IVORY)
        elif shop=='bar':
            f.b(L/2,3.645,.152,L-.579,1.217,.307,'#251f22')
            f.letter('OFFICIAL',L/2,3.982,.337,2.663,.266,BRASS)
            f.letter('TIME OUT',L/2,3.476,.337,4.013,.498,IVORY)
            f.shade(.30,L-.30,3.109,2.78,1.236,DARK)
        else:
            col=[IRON,'',BROWN,'',PINE][k]
            f.b(L/2,3.552,.154,L-.511,1.022,.331,col)
            for i in range(count+1):
                f.b(.368+(L-.736)*i/count,3.56,.346,.109,.887,.087,trim)
        f.m=m
        # Chimneys, a duct cabinet and a flush parapet lip along the alley.
        f.b(L*.67,H-.34,-10.4,1.8,.705,1.303,'metal:#969388')
        f.post(L*.67,H+.062,-10.4,.411,.12,IRON,12)
        f.b(L*.34,H-.187,-21.07,.593,1.154,.628,paint)
        f.b(L*.34,H+.415,-21.07,.717,.13,.745,trim)
        l=r
    m.finish()



def shell(index,side,roof,color):
    p=RINGS[index]
    m=SharedOutline(index) if index==3537 else Mesh('Outline '+str(index))
    f=Front(m,p[side],p[(side+1)%len(p)])
    footprint(m,p,min(ground(*q) for q in p)-.54,f.base+roof,color,skip=(side,))
    return f


def bay(row,l,r,H,paint,trim,label=None,kind='Front'):
    a,b=row.p(l)[:2],row.p(r)[:2]
    f=Front(row.m,a,b)
    if label:
        f.separate(label,kind)
    f.wall(H,paint,trim)
    return f


def nameplate(f,label,color,text=IVORY,h=3.67,w=None,t=.58):
    x=f.w/2
    f.b(x,h,.148,f.w-.457,1.116,.287,color)
    for y in (h-.525,h+.526):
        f.b(x,y,.294,f.w-.333,.072,.097,text)
    if label:
        f.letter(label,x,h,.349,w or min(f.w-.994,len(label)*t*.85),t,text)


def dentils(f,H,color,n):
    f.b(f.w/2,H-.213,.224,f.w,.183,.422,color)
    for i in range(n):
        x=.20+(f.w-.4)*i/(n-1)
        f.b(x,H-.418,.231,.136,.296,.259,color)
        f.b(x,H-.283,.303,.17,.211,.229,color)


def backlot(f,H):
    """Parapets, vents, wall packs and service doors on the returns."""
    L=f.w
    if L<2:
        return
    f.b(L/2,H,-.102,L,.227,.402,'metal:#696355')
    for i in range(max(1,int(L/16))):
        x=L*(i+.5)/max(1,int(L/16))
        base=ground(*f.p(x)[:2])-f.base
        f.b(x,base+1.146,.056,1.25,2.337,.124,'metal:#776b62')
        f.b(x,base+2.53,.114,.64,.173,.303,IRON)
        f.b(x,base+2.479,.242,.45,.104,.119,LIGHT)
        f.b(x+.39,base+1.14,.18,.131,.06,.11,BRASS)
        f.post(x-.937,H/2,.117,.066,H-2*base,IRON)
        if L>8:
            f.b(x+1.64,H-2,.085,1.14,.907,.134,IRON)
            for k in range(6):
                f.b(x+1.64,H-2.362+k*.143,.181,1.1,.052,.076,ZINC)


def finial(f,x,h,v,col):
    f.b(x,h+.11,v,.334,.244,.342,col)
    f.post(x,h+.331,v,.147,.215,col)
    f.post(x,h+.491,v,.161,.09,BRASS)
    f.post(x,h+.628,v,.073,.199,col)
    f.post(x,h+.721,v,.037,.244,BRASS)


def randolph(row):
    f=bay(row,41.7,row.w,11.91,'brick:#daba8d',BROWN,'1 and 3 E Side Sq','Band')
    w=f.w
    x=w/2
    for i in range(8):
        q=.36+(w-.72)*(i+.5)/8
        f.sash(q,5.15,1.04,3.345,BROWN,'roundel' if i in [3,4] else 'point',idx=i)
        f.b(q,6.847,.241,1.073,.061,.128,CREAM)
        f.b(q,4.721,.102,1.347,.124,.219,STONE)
    for k in range(2):
        part=f.inset(k*x,(k+1)*x).separate(f'{3-2*k} E Side Sq')
        part.glazing(x*.5,3-2*k,BROWN,ZINC,pair=True)
        part.shade(.103,x-.103,4.071,3.19,1.383,'#8e2e45',.478,'MTZ FITNESS')
        for j in range(5):
            q=.368+(x-2.12)*(j+.5)/5+1.591*k
            part.b(q,11.31,.188,1.119,.805,.241,BROWN)
            part.b(q,11.31,.317,.865,.49,.062,CREAM)
            part.b(q,11.31,.357,.691,.322,.039,'#342628')
        for j in (1.58,x-1.51):
            for a in (-.45,.45):
                part.rod((j+a,.473,.16),(j+a,1.39,.155),.055,ZINC)
                part.disc(j+a,1.293,.23,.202,IRON)
                part.disc(j+a,1.293,.242,.087,ZINC)
            part.b(j,1.286,.163,1.24,.037,.051,ZINC)
    f.b(x,11.917,.178,w,.243,.788,BROWN)
    f.b(x,12.068,.172,w,.087,.883,'#a27e5f')
    f.b(x,10.822,.169,w,.172,.64,BROWN)
    for k in range(13):
        q=.133+(w-.266)*k/12
        if abs(q-x)<1.8:
            continue
        f.b(q,11.525,.303,.207,.841,.372,BROWN)
        f.b(q,11.764,.384,.291,.199,.361,BRASS)
    f.disc(x,11.417,.383,1.609,'#dfd2b5',32)
    f.arch(x,11.417,.649,1.539,.283,BROWN,.994,24)
    f.arch(x,11.417,.671,1.462,.074,BRASS,.179,24)
    f.b(x,11.526,.524,3.18,1.094,.161,STONE)
    f.letter('RANDOLPH',x,11.653,.645,2.78,.411,BROWN)
    f.letter('1883',x,11.192,.645,.895,.249,BROWN)
    for k in (-1,1):
        f.b(x+k*1.741,11.709,.222,.266,1.406,.662,BROWN)
        finial(f,x+k*1.741,12.397,.196,BROWN)
    finial(f,x,13.167,.196,BROWN)


def east_side():
    row=shell(3537,1,10.12,'brick:#ac684d')
    # Cardosi, 35 East Side Square
    f=bay(row,0,8.05,11.765,'brick:#ae7355','#88715e','35 E Side Sq')
    f.glazing(3.401,35,STONE,ZINC,pair=True)
    f.b(4.025,4.778,.117,7.551,3.451,.239,'metal:#999c99')
    for i in range(7):
        f.b(.341+1.225*i,4.822,.259,.039,3.193,.06,'metal:#6a6662')
    f.b(4.025,3.183,.54,8.069,.232,1.216,ZINC)
    for x in (.498,7.546):
        f.rod((x,3.272,1.063),(x,4.577,.118),.036,IRON)
    for i in range(3):
        f.sash(1.63+2.387*i,6.766,1.167,2.702,STONE,idx=i)
    dentils(f,11.77,'#927257',7)
    for x in (2.256,5.784):
        f.rod((4.023,12.48,.163),(x,11.842,.163),.122,BROWN,4)
    f.disc(4.023,12.117,.193,.17,BRASS)
    # 29 & 25 share the ribbed cladding and the long fascia.
    f=bay(row,8.05,21.82,10.776,'siding:#c6ccca',ZINC,'25 and 29 E Side Sq','Band')
    for k in range(56):
        f.b(.2+k*.243,7.29,.027,.031,6.846,.057,ZINC)
    for i,q in enumerate([1.697,4.785,8.8,11.823]):
        f.sash(q,6.42,1.744,1.566,IVORY,idx=i)
        f.b(q,7.212,.197,.075,1.636,.134,ZINC)
    for i,door in enumerate((2.36,5.71)):
        part=f.inset(6.88*i,6.88*(i+1)).separate(f'{29-4*i} E Side Sq')
        part.glazing(door,29-i*4,STONE,ZINC if i==0 else IVORY)
        if i:
            part.arch(door,2.49,.332,.411,.095,IVORY)
        else:
            for u in [4.12,5.65]:
                part.b(u,1.445,.109,1.073,.641,.094,IRON)
                part.b(u,1.46,.176,.943,.531,.043,GLASS[3])
                part.b(u,.878,.103,.141,.61,.123,ZINC)
    f.shade(.07,13.70,4.1,3.104,1.47,DARK)
    f.b(6.885,4.162,.152,13.647,.695,.411,IVORY)
    signwall=f.inset(0,f.w)
    signwall.m=row.m.parts['Front 3537 | 29 E Side Sq']
    signwall.b(3.448,4.139,.429,5.225,.607,.167,'#832b38')
    signwall.letter('CKCOMPUTERS',3.448,4.139,.538,4.778,.415,IVORY)
    # 21, Saint Peter's Church, and former studio lettering
    f=bay(row,21.82,28.27,11.11,RED,IVORY,'21 E Side Sq')
    f.glazing(3.241,21,IVORY,IVORY)
    for q in (1.647,4.836):
        for k in (-1,1):
            f.sash(q+k*.565,5.341,.872,2.526,IVORY,idx=k)
    for x in (.819,1.619,2.303,4.308,5.089,5.829):
        f.b(x,1.73,.291,.054,2.617,.077,IVORY)
    f.shade(.157,6.293,4.079,3.207,1.167,IRON,.468,"SAINT PETER'S CHURCH")
    f.letter('N STYLE STUDIO',3.25,8.979,.069,4.727,.459,CREAM)
    # 17, arched windows and a round tree emblem
    f=bay(row,28.27,34.63,10.586,'brick:#e6e1cb','#5c5453','17 E Side Sq')
    f.glazing(5.063,17,CREAM,BROWN)
    for i in range(3):
        f.sash(1.283+i*1.893,5.708,.897,2.23,STONE,'arch',idx=i)
    f.b(3.189,3.843,.201,6.25,1.451,.381,'#453c35')
    f.disc(1.043,3.846,.429,.653,CREAM)
    f.b(1.042,3.723,.491,.024,.621,.044,PINE)
    for k in range(7):
        a=k*2*pi/7
        f.disc(1.043+.266*cos(a),3.985+.249*sin(a),.471,.148,PINE,9)
    f.letter('The Breathing Tree',3.878,3.863,.436,3.852,.399,CREAM)
    # 15, historical display
    f=bay(row,34.63,41.7,11.692,'brick:#af4d36',IVORY,'15 E Side Sq')
    dentils(f,11.675,IVORY,12)
    for i in range(3):
        f.sash(1.45+2.092*i,5.381,1.138,2.593,IVORY,'point',idx=i)
    f.glazing(3.37,15,BROWN,ZINC,pair=True)
    f.door(6.322,'',secondary=True)
    nameplate(f,'KOBOLDS & KABINETS','#68352e','#f3ca88',t=.411)
    randolph(row)
    p=RINGS[3537]
    for i in [0,2,4,7]:
        backlot(Front(row.m,p[i],p[i+1],row.base),10.12)
    row.m.finish()
    # Across the opening, north shoulder and rehab office.
    row=shell(1613,1,10.466,'brick:#a55c48')
    f=bay(row,0,7.38,11.965,RED,STONE)
    for i in range(3):
        f.sash(1.359+i*2.299,5.13,1.208,2.777,STONE,'point',idx=i)
    f.door(6.272,'',BROWN)
    for i in range(3):
        f.b(1.086+i*1.88,1.932,.153,1.76,3.527,.277,'#cbac7c')
    f=bay(row,7.38,row.w,11.325,'brick:#955342',IVORY)
    f.glazing(4.789,61,IVORY,ZINC,pair=True)
    for i in range(5):
        f.sash(1.282+i*2.533,4.988,1.09,2.77,IVORY,idx=i)
    f.shade(.083,f.w-.083,4.12,3.113,1.71,'#225caa',.478,'ADVANCED REHAB')
    f.b(f.w/2,9.087,.187,6.024,1.175,.281,CREAM)
    f.letter('ADVANCED REHAB',f.w/2,9.243,.369,5.213,.497,'#225caa')
    f.letter('SPORTS MEDICINE',f.w/2,8.852,.369,3.875,.222,'#225caa')
    p=RINGS[1613]
    backlot(Front(row.m,p[2],p[3],row.base),10.466)
    row.m.finish()


def elm_west():
    row=shell(3179,2,10.596,RED)
    f=bay(row,0,14.013,11.298,'brick:#ceb997',PINE)
    for i in range(4):
        u=1.902+3.383*i
        for s in [-1,1]:
            f.sash(u+.551*s,5.316,.886,2.696,BROWN,idx=i)
        f.b(u,9.083,.115,2.337,1.086,.212,STONE)
        f.b(u,9.083,.252,2.102,.885,.103,'#96283a')
    f.glazing(2.39,10,STONE,PINE)
    f.door(13.014,'',PINE)
    f.shade(.284,13.729,4.128,3.141,1.677,PINE,.591,'ODDS & ENDS RESALE')
    f=bay(row,14.013,row.w,11.596,'brick:#b05842',BROWN)
    f.glazing(6.194,'',STONE,BROWN,pair=True)
    for group in range(2):
        for j in [-1,0,1]:
            f.sash(f.w*(group+.5)/2+j*1.58,5.275,1.077,2.81,'#deab80','arch',idx=j+group)
    dentils(f,11.591,BROWN,20)
    nameplate(f,'',BROWN,STONE)
    p=RINGS[3179]
    g=Front(row.m,p[3],p[0],row.base)
    for i in range(8):
        for y in [1.061,5.32]:
            g.sash(1.521+i*3.013,y,1.286,2.657,STONE,'arch',idx=i)
    row.m.finish()
    row=shell(6557,0,7.681,'brick:#ab845f')
    f=bay(row,0,11.411,8.536,'concrete:#cabc9d',BROWN)
    f.glazing(4.494,24,STONE,ZINC,pair=True)
    nameplate(f,'Thrivent','#89343d')
    for i in range(3):
        f.b(1.935+i*3.763,6.14,.102,2.858,2.568,.178,'concrete:#c5af8b')
        f.b(1.935+i*3.763,7.404,.175,2.957,.113,.238,IVORY)
    f=bay(row,11.411,row.w,8.489,'concrete:#ddcead',BROWN)
    f.glazing(8.346,'',STONE,IRON,pair=True)
    f.shade(.282,f.w-.282,3.964,3.066,1.441,PINE)
    row.m.finish()

def blockpath(x,y,w,d,angle=0):
    c,s=cos(angle),sin(angle)
    OBS.append([[round(x+c*a*w/2-s*b*d/2,4),round(y+s*a*w/2+c*b*d/2,4)]
                for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]])


def paving(m,x,y,X,Y,h=.092,colors=('concrete:#c1b7a7','concrete:#b8ae9c','concrete:#bfb6a4')):
    """Small slabs drape over terrain without flattening the entire park."""
    nx,ny=ceil((X-x)/2.14),ceil((Y-y)/2.18)
    for i in range(nx):
        a=x+i*(X-x)/nx
        b=a+(X-x)/nx
        for j in range(ny):
            c=y+j*(Y-y)/ny
            d=c+(Y-y)/ny
            pts=[(u,v,ground(u,v)+h) for u,v in [(a,c),(b,c),(b,d),(a,d)]]
            m.face(pts,colors[(i*11+j*5+i*j)%len(colors)])
            for k in range(4):
                p,q=pts[k],pts[(k+1)%4]
                if k==0 and j==0 or k==1 and i==nx-1 or k==2 and j==ny-1 or k==3 and i==0:
                    m.face([(*p[:2],p[2]-.15),(*q[:2],q[2]-.15),q,p],'#897c6b')


def gazebo():
    m=Mesh('Jones Park | gazebo and history gallery')
    x,y=1.7,4.2
    z=ground(x,y)+.614
    red='wood:#923127'
    tile='roof:#654339'
    def octagon(r,h):
        return [(x+r*cos((k+.5)*pi/4)/cos(pi/8),y+r*sin((k+.5)*pi/4)/cos(pi/8),z+h)
                for k in range(8)]
    def ring(r,t,R,u,col):
        m.solid(octagon(r,t),octagon(R,u),col)
    ring(4.979,-.831,4.979,-.18,'brick:#904b34')
    ring(5.04,-.18,5.04,0,'concrete:#e0cdb4')
    ring(.827,0,.827,1.857,RED)
    ring(.909,1.857,.909,2.055,CREAM)
    ring(.913,2.055,1.024,2.812,BROWN)
    ring(1.059,2.812,1.059,3.29,RED)
    blockpath(x,y,1.675,1.675)
    eaves=octagon(4.873,0)
    for i,(a,b) in enumerate(zip(eaves,eaves[1:]+eaves[:1])):
        f=Front(m,a[:2],b[:2],z)
        w=f.w
        # Corner post with chamfered collars.
        f.b(0,1.56,0,.227,3.14,.245,IVORY)
        for h,r,t,col in [(.138,.359,.253,STONE),(.342,.312,.134,IVORY),(2.326,.302,.124,IVORY),(2.497,.353,.146,CREAM)]:
            f.b(0,h,0,r,t,r,col)
        blockpath(a[0],a[1],.307,.307)
        # Shallow span between posts. The header carries a red inset on each face.
        N=14
        def soffit(i):
            return (i*w/N,2.446+.487*(1-(2*i/N-1)**2))
        for j in range(N):
            (u,h),(U,H)=soffit(j),soffit(j+1)
            for v in (-.127,.127):
                f.face([(u,h,v),(U,H,v),(U,3.251,v),(u,3.251,v)],IVORY)
            f.face([(u,h,-.127),(U,H,-.127),(U,H,.127),(u,h,.127)],CREAM)
        f.b(w/2,3.098,.076,w-.251,.131,.18,red)
        f.b(w/2,3.107,-.081,w-.251,.087,.174,red)
        for l,r in ([(0,w)] if i not in (1,5) else [(0,w/2-1.335),(w/2+1.335,w)]):
            q=(l+r)/2
            for h in [.178,.911,1.035]:
                f.b(q,h,0,r-l,.055,.061,IRON)
            for k in range(ceil((r-l)/.179)):
                f.b(l+(k+.5)*(r-l)/ceil((r-l)/.179),.55,0,.029,.739,.031,IRON)
            blockpath(*f.p(q)[:2],r-l,.128,f.angle)
        f.rod((0,3.21,0),(w/2,3.21,-4.89),.087,red,4)
        f.b(w/2,3.127,-1.2,.696,.068,.188,LIGHT)
    # Original tiny skyline panels on center gallery, no reproduced photographs.
    for i in range(8):
        a,b=octagon(.837,0)[i],octagon(.837,0)[(i+1)%8]
        f=Front(m,a[:2],b[:2],z)
        q=f.w/2
        f.b(q,1.106,.021,.571,1.218,.052,BROWN)
        f.plate(.109,f.w-.109,.772,1.573,.067,'#c4b6a1')
        for k in range(4):
            u=.165+.119*k
            t=.929+(.091*((k+i)%4))
            f.plate(u-.054,u+.054,.869,t,.077,'#835646')
            f.plate(u-.02,u+.012,.889,.924,.085,IVORY)
        for j in range(5):
            f.b(q,.585+j*.033,.064,.416,.011,.023,CREAM)
        f.b(q,2.438,.179,.794,.669,.094,DARK)
        if i%2:
            f.letter('HISTORY OF',q,2.54,.24,.709,.11,BRASS)
            f.letter('JONES PARK',q,2.345,.24,.728,.112,BRASS)
        else:
            for j in range(6):
                f.b(q,2.293+j*.056,.241,.602,.017,.016,BRASS)
    # Double pitch, paneled eaves, vented lantern and pin.
    ring(5.64,3.198,5.64,3.427,red)
    ring(5.665,3.422,5.665,3.5,IVORY)
    ring(5.678,3.492,3.775,4.065,tile)
    ring(3.775,4.063,.922,5.657,tile)
    ring(1.013,5.616,1.013,5.779,IVORY)
    ring(.856,5.766,.856,6.665,CREAM)
    ring(1.024,6.622,1.024,6.731,red)
    ring(1.09,6.727,.087,7.328,tile)
    for i in range(8):
        pts=[octagon(r,h)[i] for r,h in [(5.687,3.509),(3.785,4.087),(.914,5.689)]]
        m.beam(pts[0],pts[1],.052,red,5)
        m.beam(pts[1],pts[2],.054,red,5)
        m.beam(octagon(1.091,6.737)[i],(x,y,z+7.398),.033,red,5)
        ap=octagon(.862,0)
        f=Front(m,ap[i][:2],ap[(i+1)%8][:2],z)
        f.plate(.07,f.w-.07,5.876,6.542,.018,DARK)
        for k in range(6):
            f.b(f.w/2,5.924+k*.104,.036,f.w-.13,.047,.082,IVORY)
    m.cyl(x,y,z+7.436,.083,.331,BRASS)
    # Public entry, south stairs and accessible north ramp.
    ramp=[.38,3.02,9.24,18.2,z,ground(x,18.2)+.104]
    steps=[]
    for i in range(3):
        a,b=-1.89+i*.35,-1.54+i*.35
        H=z-(3-i)*.132
        m.box(x,(a+b)/2,H-.232,2.64,.356,.464,STONE)
        steps.append([.38,3.02,a,b,H])
    m.face([(.38,9.24,z),(3.02,9.24,z),(3.02,18.2,ramp[-1]),(.38,18.2,ramp[-1])],STONE)
    for u in [.38,3.02]:
        m.face([(u,9.24,z),(u,18.2,ramp[-1]),(u,18.2,ramp[-1]-.31),(u,9.24,z-.836)],RED)
        for a,b,h,k,count in [(-1.89,-.84,steps[0][-1],z,3),(9.24,18.2,z,ramp[-1],9)]:
            for l in [.27,.827,1.036]:
                m.beam((u,a,h+l),(u,b,k+l),.028,IRON)
            for j in range(count+1):
                t=j/count
                m.cyl(u,a+(b-a)*t,h+(k-h)*t+.499,.04,1.073,IRON)
            blockpath(u,(a+b)/2,.104,b-a)
    DECKS.append(dict(x=x,y=y,r=5.04,h=.614,z=z,ramp=ramp,steps=steps))
    m.finish()


def clock_and_memorial():
    m=Mesh('Jones Park | Millennium clock and war memorial')
    x,y=1.66,-18.30
    z=ground(x,y)+.105
    blockpath(x,y,3.24,8.226)
    m.box(x,y,z+.028,3.24,8.252,.134,'#65452e')
    for j in range(2):
        m.box(x+1.568*(-1)**j,y,z+.12,.142,8.31,.196,STONE)
        m.box(x,y+4.082*(-1)**j,z+.12,3.257,.131,.196,STONE)
    for h,r,t,c in [(.237,.407,.272,IRON),(.389,.354,.081,BRASS),(.781,.307,.811,IRON),
                    (1.183,.340,.081,BRASS),(1.271,.278,.151,IRON),(2.056,.137,1.617,IRON),
                    (2.692,.185,.107,BRASS),(2.814,.253,.184,IRON),(2.936,.337,.128,IRON),
                    (3.949,.209,.083,BRASS),(4.039,.102,.113,IRON),(4.129,.059,.167,BRASS)]:
        m.cyl(x,y,z+h,r,t,c,12)
    m.box(x,y,z+3.385,.856,.966,1.038,IRON)
    for i in range(4):
        a=i*pi/2
        f=Front(m,(x,y),(x+cos(a),y+sin(a)),z)
        v=.499 if i%2==0 else .448
        for r,V,col in [(.412,v,BRASS),(.391,v+.012,DARK),(.353,v+.024,IVORY)]:
            f.disc(0,3.328,V,r,col,32)
        for j in range(12):
            t=j*pi/6
            f.rod((.262*cos(t),3.328+.262*sin(t),v+.041),(.321*cos(t),3.328+.321*sin(t),v+.041),.013,IRON,4)
        for t,l in [(1.945,.19),(.345,.257)]:
            f.rod((0,3.328,v+.058),(l*cos(t),3.328+l*sin(t),v+.058),.016,DARK)
        f.letter('2000' if i%2 else 'CITY OF CANTON',0,3.818,v+.024,.291 if i%2 else .665,.086,BRASS)
        f.b(0,.805,.299,.214,.56,.02,BRASS)
        f.b(0,.805,.317,.162,.491,.02,IRON)
    # Flag on the north side of the clock garden.
    Y=-15.37
    m.cyl(x,Y,z+6.248,.065,12.50,ZINC,12)
    m.cyl(x,Y,z+12.536,.092,.109,BRASS)
    def flag(i,j):
        return x+.063+i*.121,Y+.153*sin(i*.58),z+12.442-.098*j-.165*i/20
    for i in range(20):
        for j in range(13):
            col='#273b69' if i<8 and j<7 else (IVORY if j%2 else '#b22e42')
            m.face([flag(i,j),flag(i,j+1),flag(i+1,j+1),flag(i+1,j)],col)
    for j in range(9):
        for i in range(6-j%2):
            a=.642+1.326*i+.663*(j%2)
            b=.419+j*.744
            p,q,r=flag(a-.137,b),flag(a+.137,b),flag(a,b+.122)
            m.face([(u,v-.022,h) for u,v,h in [p,q,r]],IVORY)
    x,y=1.62,-30.65
    f=Front(m,(x,y),(x+1,y))
    stone='concrete:#b1a69a'
    blockpath(x,y,2.489,1.352)
    for h,w,t,d in [(.191,2.75,.219,1.573),(.354,2.39,.113,1.237),(.496,2.227,.212,1.05),
                    (1.564,1.877,2.107,.792),(2.596,2.084,.168,.906)]:
        f.b(0,h,0,w,t,d,stone)
    f.b(0,1.562,.409,1.546,1.718,.082,'metal:#504537')
    f.letter('IN HONOR OF',0,2.198,.469,1.202,.132,BRASS)
    f.letter('1914 - 1919',0,.899,.469,.799,.099,BRASS)
    for s in [-1,1]:
        for j in range(55):
            f.plate(.345*s-.262,.345*s+.237+.023*(j%3),1.042+j*.0181,1.051+j*.0181,.468,'#ac9264')
        f.face([(0,2.624,.135),(.823*s,3.26,.135),(.638*s,2.883,.135),(.133*s,2.706,.135)],'#4d4131')
        for i in range(5):
            f.rod((.075*s,2.71,.204),((.554+.065*i)*s,2.823+i*.107,.203),.032,'metal:#68513e')
    f.post(0,2.804,.04,.147,.417,'metal:#554739')
    f.post(0,3.088,.042,.081,.222,'metal:#554739')
    f.b(0,1.546,-.447,1.386,1.735,.085,'metal:#554939')
    for k in [-1,1]:
        f.post(k*.287,1.317,-.559,.16,.887,'metal:#76614c')
        f.post(k*.287,1.907,-.559,.115,.259,'metal:#76614c')
        f.rod((k*.287,1.602,-.566),(0,1.726,-.662),.071,'metal:#76614c')
    x,y=8.4,-37.45
    f=Front(m,(x,y),(x+1,y))
    f.b(0,1.181,0,2.197,.924,.108,PINE)
    for i in [-1,1]:
        f.post(i*1.161,1.038,0,.049,2.077,IRON)
        f.post(i*1.161,2.089,0,.093,.121,BRASS)
        f.b(0,1.182+i*.486,0,2.344,.057,.095,IRON)
    f.letter('JONES PARK',0,1.252,.071,1.932,.308,IVORY)
    f.letter('CANTON   ILLINOIS',0,.899,.071,1.413,.126,IVORY)
    blockpath(x,y,2.392,.221)
    m.finish()

def planter(m,x,y,s=1):
    base=ground(x,y)
    pot='concrete:#bba289'
    m.cyl(x,y,base+.308*s,.347*s,.651*s,pot)
    m.cyl(x,y,base+.554*s,.434*s,.235*s,pot)
    m.cyl(x,y,base+.67*s,.385*s,.043*s,'#584331')
    for i in range(14):
        a=i*2.39
        c,b=cos(a),sin(a)
        q=(x+c*.356*s,y+b*.356*s,base+(.879+.126*sin(i))*s)
        p=(x+c*.448*s,y+b*.448*s,base+.689*s)
        u=(x+b*.132*s,y-c*.132*s,base+.753*s)
        v=(x-b*.132*s,y+c*.132*s,base+.753*s)
        m.face([u,p,q],['#35634c','#7b9947'][i%2])
        m.face([p,v,q],'#527841')
        m.cyl(*q,.083*s,.062*s,[IVORY,'#c93655','#ef8c46'][i%3],5)
    blockpath(x,y,.755*s,.755*s)


def furniture():
    m=Mesh('Jones Park | paths and seats')
    for i,rect in enumerate([
            (-13.65,-42,-11.39,38),(14.85,-42,17.20,38),(-11.39,-42,14.85,-39.8),
            (-3.01,-39.8,6.33,-10.45),(-2.9,-10.45,6.22,-3.55),
            (-11.39,-3.55,14.85,-1.24),(-11.39,-1.24,14.85,2.03),
            (-4.03,2.03,7.37,20.5),(-11.39,20.5,14.85,23.37),
            (-1.16,23.37,4.55,31.13)]):
        paving(m,*rect)
    # North performance apron. A half-circle, separate from the gazebo.
    x,y=1.7,30.64
    z=ground(x,y)+.208
    for i in range(24):
        def pt(q,r,h):
            return (x+cos(pi*q/24)*r,y+sin(pi*q/24)*r,z+h)
        m.face([(x,y,z),pt(i,6.16,0),pt(i+1,6.16,0)],STONE)
        a,b=pt(i,6.24,0),pt(i+1,6.24,0)
        X,Y=(a[0]+b[0])/2,(a[1]+b[1])/2
        angle=atan2(b[1]-a[1],b[0]-a[0])
        m.box(X,Y,z+.033,.839,.206,.713,RED,angle)
        m.box(X,Y,z+.395,.843,.242,.093,STONE,angle)
        blockpath(X,Y,.834,.213,angle)
    m.box(x,y,z-.131,12.32,.087,.251,STONE)
    # Slatted green park benches and galvanized supports.
    benches=[(-3.31,-26.4,1),(6.66,-26.4,-1),(-3.41,-19.8,1),(6.8,-19.8,-1),
             (-3.36,-10.96,1),(6.61,-10.96,-1),(-6.57,-4.27,0),(9.10,-4.28,0),
             (-4.15,16.3,1),(8.25,16.28,-1),(-6.58,24.2,0),(6.13,24.2,0)]
    for x,y,j in benches:
        a=j*pi/2
        f=Front(m,(x,y),(x+cos(a),y+sin(a)),ground(x,y)+.064)
        for u in (-.661,.661):
            for s in [-1,1]:
                f.rod((u,-.065,.279*s),(u,.443,.167*s),.038,ZINC,4)
            f.rod((u,.39,.212),(u,.39,-.231),.039,ZINC,4)
            f.rod((u,.393,-.237),(u,.882,-.311),.039,ZINC,4)
            f.rod((u,.621,-.282),(u,.621,.215),.032,IRON)
            f.rod((u,.43,.215),(u,.621,.215),.032,IRON)
        for i in range(4):
            f.b(0,.454,-.149+i*.111,1.84,.055,.092,'wood:#265847')
            f.b(0,.569+i*.093,-.211-i*.018,1.84,.079,.045,'wood:#215344')
        f.b(0,.755,-.197,.269,.065,.056,BRASS)
        blockpath(x,y,1.817,.552,a)
    for x,y in [(-3.5,-23.43),(7.02,-21.31),(-9.58,-4.41),(6.84,21.92)]:
        h=ground(x,y)
        m.cyl(x,y,h+.473,.306,.877,IRON,12)
        m.cyl(x,y,h+.901,.344,.079,ZINC,12)
        m.cyl(x,y,h+.942,.237,.017,DARK,12)
        blockpath(x,y,.597,.597)
    for x,y in [(-8.5,.25),(11.38,-.22),(-8.78,22.74)]:
        z=ground(x,y)+.093
        m.box(x,y,z+.764,1.043,1.043,.065,PINE)
        m.cyl(x,y,z+.361,.085,.749,IRON)
        for k in range(3):
            a=pi*k/2
            f=Front(m,(x,y),(x+cos(a),y+sin(a)),z)
            f.b(0,.444,.81,.936,.086,.318,PINE)
            f.post(0,.217,.809,.069,.443,IRON)
            f.b(0,.125,.393,.09,.08,.833,IRON)
        blockpath(x,y,1.831,1.824)
    for x,y in [(-6.43,-.37),(10.89,1.55),(4.42,11.68),(4.42,14.63),(-1.10,12.31)]:
        planter(m,x,y)
    for i in range(2):
        for j in range(11):
            x,y=.49+i*2.354,-21.65+j*.643
            z=ground(x,y)
            m.cyl(x,y,z+.312,.301,.239,('#425936','#64803d')[j%2],7)
            for k in range(5):
                a=k*2.357
                m.cyl(x+.206*cos(a),y+.206*sin(a),z+.457,.075,.053,('#d55665',IVORY)[i],5)
    # Cast lamps with fabric banners on alternating standards.
    for k,x in enumerate([-12.77,16.35]):
        for j,y in enumerate([-35.5,-14.66,-.34,18.97,33.1]):
            z=ground(x,y)
            for h,r,t,c in [(.159,.222,.268,STONE),(.546,.133,.677,IRON),(2.289,.067,3.412,IRON),
                            (3.806,.153,.114,IRON),(3.966,.121,.202,IRON),(4.224,.198,.411,LIGHT),
                            (4.454,.238,.087,IRON),(4.565,.132,.122,IRON),(4.698,.06,.168,BRASS)]:
                m.cyl(x,y,z+h,r,t,c)
            s=(-1)**k
            f=Front(m,(x,y),(x,y+s),z)
            f.b(.471,3.596,0,1.024,.053,.059,IRON)
            f.b(.526,2.962,0,.735,1.223,.047,['#3c4861','#8e2e43'][j%2])
            f.disc(.526,3.173,.037,.219,BRASS)
            f.letter('CANTON',.526,2.707,.039,.591,.104,IVORY)
            blockpath(x,y,.339,.339)
    m.finish()


def plaza():
    m=Mesh('Opera House Plaza | arch, trellis and amphitheater')
    f=Front(m,(38,10.5),(38,9.5))
    clay='brick:#a9543d'
    cap='#d69568'
    paving(m,38,-3.1,90,29,.112,('concrete:#bfae94','concrete:#c3b399'))
    paving(m,37.5,8.682,76.3,12.318,.146,('brick:#af704c','brick:#99503a'))
    for s in [-1,1]:
        for q,h,v in [(2.39,3.267,0),(8.59,3.482,-.438)]:
            u=s*q
            f.b(u,h/2-.11,v,1.087,h+.28,1.048,clay)
            for t in [.31,.59,h-.181,h]:
                f.b(u,t,v,1.269,.144,1.173,cap)
            if q>3:
                f.b(u,h+.181,v,.973,.224,.981,clay)
                f.post(u,h+.422,v,.13,.43,BRASS)
            blockpath(38-v,10.5-u,1.1,1.089)
        f.b(s*5.485,.265,-.38,5.119,.561,.58,clay)
        f.b(s*5.485,.571,-.38,5.153,.107,.674,cap)
        blockpath(38.38,10.5-s*5.485,.611,5.163)
        for j in range(23):
            u=s*(3.083+j*.215)
            f.b(u,1.251,-.38,.033,1.332,.04,IRON)
            if j%2:
                f.arch(u,1.729,-.353,.128,.022,IRON,.045,6)
        for h in [.736,1.624,1.912]:
            f.b(s*5.485,h,-.38,5.02,.045,.059,IRON)
        f.b(s*2.592,4.546,0,.589,2.939,1.052,clay)
    f.arch(0,3.279,.558,1.82,.961,clay,1.112,22)
    f.arch(0,3.279,.679,1.819,.293,cap,1.358,22)
    f.arch(0,3.279,.639,2.597,.178,cap,1.278,22)
    for i in range(19):
        a=i*pi/18
        f.rod((2.143*cos(a),3.279+2.143*sin(a),.568),
              (2.584*cos(a),3.279+2.584*sin(a),.568),.022,'#6d3329',4)
    for i in range(20):
        a,b=pi*i/20,pi*(i+1)/20
        for v in [-.471,.471]:
            f.face([(2.778*cos(a),3.279+2.778*sin(a),v),(2.778*cos(a),6.108,v),
                    (2.778*cos(b),6.108,v),(2.778*cos(b),3.279+2.778*sin(b),v)],clay)
    f.b(0,5.766,0,.421,.744,1.465,cap)
    f.b(0,6.457,0,5.722,.812,1.129,clay)
    f.b(0,6.057,0,5.959,.132,1.348,cap)
    f.b(0,6.918,0,6.12,.211,1.382,cap)
    f.letter('OPERA HOUSE PLAZA',0,6.452,.611,4.983,.435,IVORY)
    # Five curved ribs across the pedestrian passage.
    for i in range(5):
        x=41+3.54*i
        g=Front(m,(x,10.5),(x,9.5))
        for s in [-1,1]:
            g.b(2.1*s,1.616,0,.176,3.126,.176,IRON)
            g.b(2.1*s,.343,0,.337,.501,.329,STONE)
            blockpath(x,10.5-2.1*s,.315,.315)
            g.post(1.772*s,2.882,0,.104,.224,LIGHT)
        g.arch(0,3.127,.094,2.008,.178,IRON,.185)
        g.arch(0,3.127,-.094,2.008,.178,IRON,-.185)
    for u,h in [(-2.1,3.117),(0,5.21),(2.1,3.117)]:
        m.beam((41,10.5-u,ground(41,10.5)+h),(55.16,10.5-u,ground(55.16,10.5)+h),.064,IRON,5)
    f=Front(m,(78.2,10.5),(78.2,9.5))
    f.b(0,.316,-5.906,20.461,1.017,12.395,clay)
    f.b(0,.846,-5.943,20.717,.176,12.451,'wood:#cfa878')
    f.b(0,3.284,-10.71,20.414,4.957,2.751,RED)
    for s in [-1,1]:
        f.b(s*8.649,2.99,-4.66,3.197,4.211,9.881,RED)
        f.b(s*8.649,5.128,-4.66,3.483,.172,10.161,STONE)
        f.door(s*8.649,'',BROWN)
        f.b(s*6.436,3.28,-.13,.741,5.117,.743,clay)
        f.b(s*6.436,5.577,-.13,.899,.342,.898,STONE)
        f.face([(0,8.614,1.349),(s*7.82,5.619,1.349),
                (s*7.82,5.619,-12.329),(0,8.614,-12.329)],'roof:#554738')
        for v in (1.368,-9.427):
            f.rod((0,8.58,v),(s*7.82,5.6,v),.169,CREAM,4)
        for j in range(5):
            f.b(s*5.18,.397-j*.082,.409+j*.31,2.171,.994-j*.162,.335,STONE)
        blockpath(77.15,10.5-s*5.18,1.728,2.21)
    f.face([(-7.825,5.619,-9.653),(7.825,5.619,-9.653),(0,8.614,-9.653)],RED)
    for i in range(-3,4):
        f.b(i*1.694,4.412,-9.043,.42,.513,.219,IRON)
        f.b(i*1.694,4.389,-8.898,.279,.289,.082,LIGHT)
    blockpath(84.11,10.5,12.395,20.461)
    m.finish()

def city_hall():
    p=RINGS[1843]
    m=Mesh('Outline 1843')
    z=max(ground(*q) for q in p)
    brick='brick:#a14d34'
    footprint(m,p,z-.68,z+10.48,brick)
    for i,(a,b) in enumerate(zip(p,p[1:]+p[:1])):
        f=Front(m,a,b,z)
        w=f.w
        first=4.59 if i==1 else 3.1
        n=4+i%2
        dx=(w-3.1-first)/n
        r=(dx-.59)/2
        f.b(w/2,10.514,.173,w+.76,.163,.786,BROWN)
        f.b(w/2,9.868,.228,w+.714,1.069,.584,brick)
        f.b(w/2,9.311,.249,w+.781,.123,.674,'#843b2b')
        for pos,t in [(first/2,first), (w-1.55,3.1)]:
            f.b(pos,4.427,.178,t,9.718,.53,brick)
        for j in range(n):
            q=first+dx*(j+.5)
            f.b(q,4.441,.072,dx,9.487,.154,brick)
            f.b(q-dx/2,4.535,.321,.574,9.452,.391,brick)
            f.sash(q,.455,2*r,7.012,'#753528','arch',.288,idx=i+j)
            # The office band is opaque behind the metal window grid.
            f.b(q,3.695,.361,2*r,.966,.098,'metal:#44403d')
            for k in [-1,1]:
                f.b(q+k*r*.37,3.904,.421,.067,7.002,.071,IRON)
            f.b(q,6.074,.413,r*2,.083,.092,IRON)
            if i==0 and j==1:
                entry=f.inset(q-1.28,q+1.28,.449)
                entry.door(1.28,2,ZINC,True)
                f.b(q,3.267,1.221,3.707,.342,1.963,IRON)
                f.b(q,3.412,1.225,3.798,.093,2.026,BRASS)
                f.letter('CITY HALL',q,3.229,2.234,2.412,.217,IVORY)
                f.post(q,3.829,1.608,.229,.431,LIGHT,12)
        if i==1:
            f.plate(.657,3.53,3.294,4.891,.478,PINE)
            f.letter('CANTON',2.093,4.234,.497,2.342,.539,IVORY)
            f.letter('ILLINOIS',2.093,3.638,.497,1.368,.286,BRASS)
            f.post(4.401,6.418,2.371,.076,13.398,ZINC)
            blockpath(*f.p(4.401,0,2.371)[:2],.22,.22)
        if i in (0,1):
            for j in range(12):
                u=1.552+j*(w-3.104)/11
                if i==0 and abs(u-first-1.5*dx)<2.326 or i==1 and u<4.9:
                    continue
                f.post(u,.451,1.039,.636,.763,'#506734',8)
                f.post(u,.853,1.039,.483,.221,'#667d46',8)
                blockpath(*f.p(u,0,1.039)[:2],1.085,1.09)
    for x in [-40,-45]:
        m.box(x,-45,z+10.84,2.36,3.122,.82,'metal:#918b80')
        m.cyl(x,-45,z+11.328,.752,.174,IRON,12)
    # Triangular communications mast behind the seal.
    for i in range(3):
        a,b=i*2*pi/3,(i+1)*2*pi/3
        def tip(t,h):
            return (-47+.39*cos(t),-38+.39*sin(t),z+10.42+h)
        m.beam(tip(a,0),tip(a,9.2),.037,ZINC)
        for j in range(8):
            m.beam(tip(a,1.1*j),tip(b,1.1*(j+1)),.023,ZINC,4)
            m.beam(tip(b,1.1*j),tip(a,1.1*(j+1)),.023,ZINC,4)
    m.finish()


def majestic(f):
    # The two poster cases and segmented marquee are separate pieces of joinery.
    x=f.w-2.85
    w=f.w
    f.b(w/2,2.061,.126,w-.429,4.216,.22,'concrete:#363435')
    closer=f.inset(0,w,.25)
    closer.door(x,62,ZINC,True)
    for i in range(5):
        q=1.981+(w-3.962)*i/4
        f.sash(q,5.673,1.194,2.638,STONE,idx=i)
        f.arch(q,8.551,.281,.723,.163,'#914537',.21,12)
    for i,(q,title) in enumerate([(4.387,'FIRST LIGHT'),(9.76,'CINEMA 2')]):
        f.b(q,1.83,.319,1.72,2.302,.213,BRASS)
        f.b(q,1.833,.451,1.616,2.207,.101,['#293641','#772e39'][i])
        f.disc(q,1.971,.537,.592,['#f6a051','#d9b477'][i])
        for k in range(5):
            a=2*pi*k/5
            f.disc(q+.35*cos(a),1.971+.35*sin(a),.561,.134,DARK,12)
        f.letter(title,q,1.028,.551,1.384,.238,IVORY)
    for i in range(8):
        f.b(.785+1.395*i,3.876,.293,1.273,.672,.11,IRON)
    f.b(x,3.743,1.026,4.883,1.591,1.865,DARK)
    for s in [-1,1]:
        f.rod((x+s*1.777,4.441,2.066),(x+s*1.777,5.733,.159),.044,IRON)
        for j in range(2):
            u=x+1.82*s
            v=1.37+1.18*j
            f.post(u,.658,v,.051,1.076,ZINC)
            f.post(u,.18,v,.188,.103,ZINC)
            f.post(u,1.217,v,.076,.089,BRASS)
            if j:
                f.rod((u,1.173,v),(u,.982,v-.59),.036,'#af2b32')
                f.rod((u,.982,v-.59),(u,1.173,v-1.18),.036,'#af2b32')
            blockpath(*f.p(u,0,v)[:2],.314,.312)
    # Rounded aluminum face. Each letter follows its own tangent.
    def arcpoint(k,z,offset=0):
        a=pi*k/28
        return x+(2.439+offset)*sin(a),z,1.957+(1.267+offset)*cos(a)
    for j in range(-14,14):
        for z,h,col in [(2.999,3.104,BRASS),(3.104,3.268,DARK),(3.268,4.291,'#1b1f28'),
                        (4.291,4.379,ZINC),(4.379,4.463,DARK),(4.463,4.566,BRASS)]:
            f.face([arcpoint(j,z),arcpoint(j+1,z),arcpoint(j+1,h),arcpoint(j,h)],col)
        f.face([(x,3,1.915),arcpoint(j,3),arcpoint(j+1,3)],'#3b3731')
        f.face([(x,4.566,1.915),arcpoint(j,4.566),arcpoint(j+1,4.566)],'#252524')
        u,h,v=arcpoint(j+.5,3.177,.035)
        f.post(u,h,v,.055,.092,LIGHT)
    for i,c in enumerate('MAJESTIC'):
        j=(i-3.5)*2.132
        a,b=[f.p(*arcpoint(j+s*.915,3.78,.063)) for s in (-1,1)]
        local=Front(f.m,a[:2],b[:2],f.base)
        local.letter(c,local.w/2,3.775,.027,local.w*(.33 if c=='I' else .93),.72,IVORY)
    for i in range(3):
        for j in range(4):
            u=x+(i-1)*.876
            v=1.165+j*.903
            a,b=f.p(u,0,v)[:2]
            h=ground(a,b)+.13
            f.m.face([(a+(.31 if n%2==0 else .147)*cos(pi/2+n*pi/5),
                       b+(.31 if n%2==0 else .147)*sin(pi/2+n*pi/5),h) for n in range(10)],BRASS)
    dentils(f,11.537,BROWN,17)


def west():
    p=RINGS[1979]
    m=SharedOutline(1979)
    row=Front(m,p[1],p[2])
    # Lane under the western wing. The roof keeps the mapped outline intact.
    z=row.base
    footprint(m,p,z+4.6,z+10.133,'brick:#955740',skip=(1,))
    def cut(a,b,x):
        return x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
    main=[cut(p[0],p[1],-90.3),p[1],p[2],cut(p[2],p[3],-90.3)]
    wing=[p[6],cut(p[6],p[7],-103),cut(p[4],p[5],-103),p[5]]
    for k,ring in enumerate([main,wing]):
        footprint(m,ring,-2.33,z+4.6,'brick:#9e5c42',False,skip=(1,) if k==0 else ())
    for y in (6,22,38,54,65):
        m.box(-94.29,y,z+4.517,.422,2.764,.178,LIGHT)
    shops=[
        (8.5,46,"Fuller's Jewelry",PINE,BRASS,4.153,10.86),
        (15.5,48,'SPOON RIVER','#324969',IVORY,1.248,10.731),
        (24.7,54,"Georgia Rae's",DARK,IVORY,4.661,11.182),
        (40.65,62,'MAJESTIC',DARK,BRASS,13.101,11.537),
        (48.85,70,"Di's Boutique",'#833047',CREAM,5.269,10.96),
        (59.8,74,'ORENDORFF EMPORIUM',PINE,IVORY,5.445,11.318),
        (row.w,82,'CAMINO REAL','#9c5034',IVORY,6.283,11.108)]
    l=0
    for i,(r,num,label,col,txt,door,H) in enumerate(shops):
        paint=['brick:#9c5845','brick:#ad624e','brick:#a16150',RED,'brick:#c59d74',
               'brick:#bb7952','brick:#b56645'][i]
        f=bay(row,l,r,H,paint,BROWN if num==62 else STONE,f'{num} N Main')
        w=f.w
        l=r
        if num==62:
            majestic(f)
            continue
        f.glazing(door,num,col,col if num in [46,48,74] else IRON)
        for k in range(3 if w<10 else 4):
            u=.513+(w-1.026)*(k+.5)/(3 if w<10 else 4)
            f.sash(u,5.169,1.25,2.936,STONE,'arch' if i%2 else '',idx=i+k)
        nameplate(f,label,col,txt,t=(.457 if num==74 else .591))
        if num==48:
            f.letter('PARTNERSHIP  &  CHAMBER',w/2,4.538,.077,5.522,.267,IVORY)
        if num==46:
            for q in (1.97,6.637):
                f.b(q,1.153,.138,2.519,.106,.239,BRASS)
                for k in (-1,0,1):
                    f.post(q+k*.739,1.411,.103,.156,.487,IVORY)
                    f.disc(q+k*.739,1.462,.274,.083,BRASS)
        if num==54:
            f.disc(w/2,4.416,.176,.508,DARK)
            f.letter('G R',w/2,4.475,.224,.747,.287,IVORY)
        if num==74:
            for side,label in enumerate(['EATS ON THE STREET','BLESSINGS PRIMITIVES']):
                f.letter(label,w*(.247+side*.502),2.667,.373,w*.356,.26,IVORY)
        if num in (70,74,82):
            f.shade(.281,w-.281,3.146,2.73,1.62,col)
        if num in (46,48,74):
            for q in [door-1.63,door+1.63]:
                if .525<q<w-.525:
                    planter(m,*f.p(q,0,.944)[:2],.934)
        dentils(f,H,STONE,9)
        f.m=m
        f.b(w/2,z+10.452-f.base,-6.292,1.73,.748,1.671,'metal:#9f9487')
    m.finish()

def fulton_square():
    salmon='brick:#e19885'
    p=RINGS[4032]
    m=Mesh('Outline 4032')
    f=Front(m,p[0],p[1])
    cap=6.159
    footprint(m,p,-2.66,cap,salmon)
    f.b(f.w/2,cap-f.base,.043,f.w,.182,.341,PINE)
    f.b(12.357,2.917,.108,12.58,5.112,.236,PINE)
    g=f.inset(6.05,18.61,.237)
    g.glazing(4.569,109,STONE,ZINC,pair=True)
    g.b(g.w/2,4.221,.079,g.w-.47,2.052,.153,'metal:#afa99e')
    for i in range(27):
        g.b(.363+.454*i,4.203,.177,.044,1.984,.067,'metal:#736e66')
    g.b(g.w/2,3.246,.824,g.w+.181,.228,1.795,PINE)
    g.b(g.w/2,4.364,.242,6.778,1.576,.172,'#2b506e')
    g.letter('Goodwill',g.w/2,4.357,.383,5.892,1.057,IVORY)
    for q in (3.31,20.09,21.94):
        planter(m,*f.p(q,0,.876)[:2])
    side=Front(m,p[1],p[2])
    side.b(6.93,4.039,.144,5.375,1.041,.216,'#29476f')
    side.letter('Goodwill',6.93,4.039,.281,4.57,.69,IVORY)
    # An overhead link across the passage, keeping a walking lane below.
    paving(m,12.18,75.55,17.79,118.6,.137)
    m.box(14.89,85.74,3.478,5.827,4.208,.477,PINE)
    for j in range(10):
        m.box(14.91,84.001+j*.385,3.224,5.811,.11,.137,CREAM)
    for x in [12.589,17.239]:
        for y in [83.825,87.652]:
            m.box(x,y,1.286,.16,.16,4.271,IRON)
            blockpath(x,y,.165,.165)
    for index,labels in [(3,['','','']),(5,['','H&R BLOCK','BARD OPTICAL','TACO BELL'])]:
        row=Front(m,p[index],p[index+1])
        for k,label in enumerate(labels):
            l,r=row.w*k/len(labels),row.w*(k+1)/len(labels)
            a,b=row.p(l)[:2],row.p(r)[:2]
            g=Front(m,a,b)
            g.glazing(2.853,'',STONE,ZINC)
            g.b(g.w/2,3.661,.681,g.w,1.231,1.29,PINE)
            if label:
                g.letter(label,g.w/2,3.715,1.354,min(6.774,len(label)*.52),.627,IVORY)
    west=Front(m,p[7],p[0])
    for j,q in enumerate([11.34,26.47,41.1,58.09,68.28,85.3,97.5]):
        a,b=west.p(q-1)[:2],west.p(q+1)[:2]
        g=Front(m,a,b)
        g.b(1,1.171,.112,1.695,2.492,.251,[BROWN,DARK,'#ac8b54'][j%3])
        g.b(1,2.742,.457,2.222,.151,.943,IRON)
    a,b=west.p(46.727)[:2],west.p(52.873)[:2]
    g=Front(m,a,b)
    g.b(3.07,2.43,.131,6.026,4.869,.241,RED)
    g.plate(1.56,4.584,.023,2.736,.264,DARK)
    g.disc(3.07,2.724,.269,1.513,DARK,22)
    g.arch(3.07,2.724,.364,1.51,.223,STONE)
    g.b(3.07,4.785,.264,6.1,.735,.409,PINE)
    g.letter('FULTON SQUARE',3.07,4.752,.496,5.151,.49,IVORY)
    m.finish()

    m=Mesh('Outline 5413')
    p=RINGS[5413]
    footprint(m,p,-1.278,6.189,'brick:#e6b377')
    f=Front(m,p[5],p[0],0)
    f.b(f.w/2,6.182,.036,f.w,.202,.259,PINE)
    for q in [.391,21.36,39.21,48.27,61.27,75.86]:
        f.b(q,3.11,.087,.292,5.986,.252,'#c0864e')
        f.b(q,5.899,.146,.437,.166,.316,PINE)
    f.b(9.81,3.477,.105,7.161,3.559,.169,'#396281')
    f.letter('CANTON',9.81,3.709,.204,5.172,.918,CREAM)
    f.letter('ILLINOIS',9.81,2.754,.204,3.287,.358,BRASS)
    # Four original, miniature relief streetscapes in the historic mural frames.
    for i,title in enumerate(['SOUTH ON MAIN','EAST ON CHESTNUT','NORTHEAST ON ELM','WEST ON CHESTNUT']):
        x=29.72+13.3*i
        f.b(x,3.492,.092,5.027,3.817,.189,BROWN)
        f.plate(x-2.4384,x+2.4384,1.667,5.3246,.211,['#719faa','#d5a77a','#96b6cb','#cf9878'][i])
        f.plate(x-2.418,x+2.418,1.68,2.68,.224,'#766252')
        for j in range(8):
            q=x-2.068+j*.59
            h=2.79+((j*3+i*5)%7)*.184
            f.plate(q-.289,q+.289,2.218,h,.236,[RED,CREAM,'#a16b57'][(i+j)%3])
            f.b(q,h,.263,.602,.091,.07,BROWN)
            for s in [-1,1]:
                f.plate(q+s*.139-.06,q+s*.139+.062,h-.412,h-.166,.253,DARK)
        f.letter(title,x,1.937,.259,3.483,.249,IVORY)
        for j in range(4):
            q=x+(j-1.5)*1.2192
            f.rod((q,5.648,.063),(q,5.96,.711),.046,IRON)
            f.rod((q,5.96,.711),(q,5.684,1.004),.046,IRON)
            f.post(q,5.595,1.004,.171,.138,PINE)
            f.post(q,5.502,1.004,.122,.064,LIGHT)
    m.finish()


def hotel():
    m=Mesh('Outline 4109')
    p=[(-71.96,139.31),(-40.56,139.31),(-40.56,162.24),(-50.3,162.24),
       (-50.3,169),(-65,169),(-65,162.24),(-73.46,162.24),(-73.46,148.7),(-71.96,148.7)]
    X=-55.22
    z=ground(X,169)
    H=14.92
    wheat='brick:#e1b776'
    footprint(m,p,z-.873,z+H,wheat)
    for i,(a,b) in enumerate(zip(p,p[1:]+p[:1])):
        f=Front(m,a,b,z)
        w=f.w
        f.b(w/2,H,.009,w+.121,.174,.337,CREAM)
        f.b(w/2,H+.603,.016,w+.147,.139,.264,IVORY)
        for j in range(ceil(w/.41)):
            u=(j+.5)*w/ceil(w/.41)
            f.b(u,H+.293,0,.074,.557,.09,CREAM)
        for j in range(15):
            q=.351 if j%2 else .235
            f.b(q/2,j+.547,.056,q,.941,.168,CREAM)
        if w<3.101:
            continue
        n=max(1,round(w/3.7))
        for j in range(n):
            q=w*(j+.5)/n
            for k in range(4):
                if i==4 and (k==0 or k==1 and q<10.55):
                    continue
                h=1.628+k*3.374
                f.sash(q,h,1.866 if n>=3 else 1.29,1.753,IVORY,idx=i+j+k)
                f.b(q,h-.468,.097,1.037,.411,.171,'metal:#9f927b')
                f.b(q,h+1.923,.146,.261,.269,.185,CREAM)
            f.post(min(q+w/(2*n),w-.275),7.31,.18,.041,14.847,'metal:#6b614c',6)
    # The northern porte-cochère is open over the driveway and entry.
    f=Front(m,(X,169),(X-1,169),z)
    f.b(0,2.002,.153,6.321,4.018,.271,GLASS[2])
    v=f.inset(-1.25,1.25,.313)
    v.door(1.25,150,BRASS,True)
    for q in (-2.554,-1.813,1.813,2.554):
        f.b(q,2.091,.365,.083,3.99,.131,CREAM)
    f.b(0,4.198,5.583,10.023,.647,11.369,CREAM)
    f.b(0,4.541,5.583,10.19,.131,11.429,STONE)
    for q in (-4.31,4.31):
        for d in (1.29,10.36):
            f.b(q,1.658,d,.849,4.657,.849,wheat)
            for h in (.179,.491,3.538,3.767):
                f.b(q,h,d,1.072,.212,1.054,CREAM)
        for j in range(3):
            f.b(q*.453,3.814,2.136+3.126*j,.56,.132,.618,LIGHT)
        planter(m,*f.p(q*.74,0,1.653)[:2])
    for a,b in [((-50.2,180.24),(-60.24,180.24)),((-50.2,169),(-50.2,180.24)),
                ((-60.24,180.24),(-60.24,169))]:
        g=Front(m,a,b,z)
        w=g.w
        g.b(w/2,4.388,0,w,.927,.321,CREAM)
        g.letter('CANTON HARVESTER INN',w/2,4.417,.202,7.724,.513,BROWN)
        g.b(w/2,5.813,0,w,.161,.283,CREAM)
        for j in range(30):
            g.b(w*j/29,5.303,0,.105,.93,.125,IVORY)
    m.box(-56.44,151.719,z+H+.31,5.53,3.962,.688,GLASS[1])
    for j in range(7):
        m.box(-58.91+.834*j,151.719,z+H+.673,.046,3.979,.068,IRON)
    m.finish()


def build():
    OBS.clear()
    DECKS.clear()
    cup()
    elm_west()
    east_side()
    plaza()
    gazebo()
    clock_and_memorial()
    furniture()
    city_hall()
    west()
    fulton_square()
    hotel()
    (HERE/'square.json').write_text(json.dumps(dict(obstacles=OBS,decks=DECKS),separators=(',',':'))+'\n')
