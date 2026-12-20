"""Canton's public grounds, airfield and lakeshore. See landmarks.md for provenance.

The local construction frame places level installations (seats, roofs) relative
to one datum, and clips markings and playing surfaces to the terrain triangles.
"""
import json
from math import sin, cos, atan2, hypot, pi, tau, ceil

from kit import Mesh, Tiles
from land import ground, drape, surface, data, ROOT

sites = json.loads((ROOT / 'landmarks.json').read_text())
CHALK, INK, GOLD = 'f5f1db', '222936', 'f1bd37'
NAVY, VIOLET = '18486a', '522775'
ALLOY, PIPE, CEDAR = 'metal:c4c9c8', 'metal:526369', 'wood:95623b'
PAVING, SLAB, TURF = 'asphalt:63656a', 'concrete:c9c4af', 'grass:64904c'
GLAZE, LAMP = 'glass:365968', 'light:fff5ce'
SIDES = (-1, 1)


class Frame:
    def __init__(self, mesh, x, y, a=0, datum=None):
        self.m, self.x, self.y, self.a = mesh, x, y, a
        self.c, self.s = cos(a), sin(a)
        self.datum = ground(x, y) if datum is None else datum

    def xy(self, u, v):
        return self.x + u*self.c - v*self.s, self.y + u*self.s + v*self.c

    def p(self, u, v, z):
        return (*self.xy(u, v), self.datum + z)

    def local(self, u, v, a=0, datum=None):
        return Frame(self.m, *self.xy(u, v), self.a+a, datum)

    def box(self, u, v, z, w, d, h, color, turn=0):
        self.m.box(*self.p(u, v, z), w, d, h, color, self.a+turn)

    def post(self, u, v, base, top, radius=.07, color=PIPE):
        self.m.cyl(*self.p(u, v, (base+top)/2), radius, top-base, color)

    def beam(self, p, q, radius=.05, color=ALLOY, n=5):
        self.m.beam(self.p(*p), self.p(*q), radius, color, n)

    def panel(self, points, color):
        self.m.face([self.p(*p) for p in points], color)

    def sign(self, label, u, v, z, width, h, color=CHALK):
        from mathutils import Vector
        first = len(self.m.faces)
        self.m.text(label, *self.p(u, v, z), width, h, color, self.a)
        # Discard slivers of font outlines that collapse at scene precision.
        for i in range(len(self.m.faces)-1, first-1, -1):
            face = self.m.faces[i]
            if len(face) == 3:
                a, b, c = [Vector(self.m.verts[k]) for k in face]
                if (b-a).cross(c-a).length < 2e-9:
                    self.m.faces.pop(i)
                    self.m.colors.pop(i)

    def paint(self, points, height, color):
        drape(self.m, [self.xy(*p) for p in points], height, color)

    def strip(self, u, v, w, d, h, color=CHALK):
        self.paint([(u-w/2, v-d/2), (u+w/2, v-d/2),
                    (u+w/2, v+d/2), (u-w/2, v+d/2)], h, color)


def path(mesh, points, width, h=.055, color=SLAB):
    for i, ((x, y), (a, b)) in enumerate(zip(points, points[1:])):
        f = Frame(mesh, (x+a)/2, (y+b)/2, atan2(b-y, a-x))
        f.strip(0, 0, hypot(a-x, b-y)+.12, width, h+(i%2)*.002, color)


def plaque(f, name, color=NAVY, width=4):
    for side in SIDES:
        f.box(side*.39*width, 0, .74, .13, .14, 1.95, CEDAR)
    f.box(0, 0, 1.38, width, .18, 1.02, color)
    f.box(0, 0, 1.87, width+.09, .24, .095, GOLD)
    for a in (0, pi):
        f.local(0, 0, a, f.datum).sign(name, 0, -.132, 1.39, width*.89, .46)


def bank(f, height, rows=2, columns=4):
    f.post(0, 0, -.18, height, .16)
    f.post(0, 0, -.23, .95, .27, SLAB)
    width = columns*.64
    for i in range(rows):
        z = height-.29-i*.62
        f.box(0, 0, z, width, .26, .14, PIPE)
        for j in range(columns):
            x = (j-(columns-1)/2)*.64
            f.box(x, -.18, z, .56, .34, .52, INK)
            f.box(x, -.37, z, .46, .045, .39, LAMP)
    for s in SIDES:
        f.beam((0, 0, height-rows*.62-1.4), (s*width*.48, 0, z), .06, PIPE)


def seats(f, count, width, pitch=.73, rise=.32):
    depth = pitch*count
    divisions = max(1, round(width/10))
    block = width/divisions
    for i in range(count):
        y, z = (i+.5)*pitch, .35+i*rise
        f.box(0, y, z, width, pitch+.005, .12, ALLOY)
        f.box(0, y+pitch*.5, z+rise/2, width, .05, rise, PIPE)
        for j in range(divisions):
            x = (j-(divisions-1)/2)*block
            f.box(x, y+.15, z+.24, block-.74, .29, .086, 'metal:dbdfdd')
            f.box(x, y+.15, z+.14, block-.87, .08, .2, PIPE)
    top = z+1.24
    for i in range(divisions*2+1):
        x = width*(i/(divisions*2)-.5)
        f.post(x, depth, -.55, top)
        f.beam((x, .05, .2), (x, depth, z), .1, PIPE)
        f.beam((x, depth/2, -.3), (x, depth, z), .08, PIPE)
    for dz in [0, .5]:
        f.box(0, depth, top-dz, width, .074, .074, ALLOY)
    for s in SIDES:
        x = s*width/2
        f.post(x, .05, -.45, 1.35)
        f.beam((x, .05, 1.35), (x, depth, top))


def oval(f, half, radius, width, color):
    def bend(side, k, r):
        a = pi*k/28-pi/2
        return side*(half+r*cos(a)), r*sin(a)
    for i in range(7):
        r = radius-i*width/6
        for s in SIDES:
            if i == 0:
                f.strip(0, s*(r-width/2), 2*half, width, .051, color)
            f.strip(0, s*r, 2*half, .092, .065)
            for k in range(28):
                for depth, material, height in ((width, color, .051), (.09, CHALK, .065)):
                    if i and depth == width:
                        continue
                    f.paint([bend(s, k, r), bend(s, k+1, r), bend(s, k+1, r-depth),
                             bend(s, k, r-depth)], height, material)


def stadium():
    m = Mesh('Ron Fahnestock Field')
    field = Frame(m, 307.3, 1253.8, -.0208)
    track = Frame(m, 311.8, 1255.65, -.0208)
    oval(track, 50.3, 40.16, 8.06, 'asphalt:584f5c')
    track.strip(5.7, 36.13, 169.6, 8.06, .073, 'asphalt:584f5c')
    for i in range(7):
        track.strip(5.7, 32.1+i*8.06/6, 169.6, .105, .084)
    for s in SIDES:
        track.strip(s*50.3, 36.13, .13, 8.06, .091)
    # Paint the 120-yard grid beneath the west-end display.
    for i in range(24):
        field.strip((i-11.5)*4.572, 0, 4.572, 48.77, .05,
                    'grass:628747' if i%2 else 'grass:6f9156')
    for i in range(-10, 11):
        field.strip(i*4.572, 0, .16, 48.77, .08)
    for i in range(-49, 50):
        if i % 5:
            for y in (-8.13, 8.13):
                field.strip(i*.9144, y, .12, .68, .08)
    for s in SIDES:
        field.strip(0, s*24.38, 109.72, .24, .081)
        field.strip(s*54.86, 0, .24, 48.77, .081)
        goal = field.local(s*55.96, 0)
        goal.post(0, 0, -.2, 2.56, .11, CHALK)
        goal.post(0, 0, 0, 1.92, .23, VIOLET)
        goal.beam((0, 0, 2.55), (-s, 0, 3.05), .11, CHALK)
        goal.beam((-s, -3.556, 3.05), (-s, 3.556, 3.05), .085, CHALK)
        for t in SIDES:
            goal.post(-s, 3.556*t, 3.05, 9.1, .063, CHALK)
            field.local(s*45.72, t*24.4).box(0, 0, .27, .17, .17, .45, 'fd692e')
            bench = field.local(t*12, s*27)
            bench.box(0, 0, .53, 7.8, .34, .13, ALLOY)
            for x in (-3.4, 0, 3.4):
                bench.box(x, 0, .27, .28, .55, .54, PIPE)
    # The video panel dimensions come from Nevco. Score and graphics are illustrative.
    b = Frame(m, 246.56, 1266.68, pi/2-.059)
    for s in SIDES:
        b.box(s*3.59, 0, 3.74, .29, .32, 7.9, PIPE)
    b.box(0, 0, 5.37, 8.82, .41, 5.35, VIOLET)
    b.box(0, -.23, 5.25, 18.88*.3048, .12, 10.94*.3048, INK)
    b.sign('CANTON LITTLE GIANTS', 0, -.245, 7.42, 8, .62)
    b.sign('HOME      12:00      GUEST', 0, -.352, 6.22, 5.3, .58, GOLD)
    b.sign('0              0', 0, -.352, 4.7, 4.23, 1.24)
    b.sign('RON FAHNESTOCK FIELD', 0, -.24, 3.1, 7, .46, GOLD)
    for s in SIDES:
        b.box(0, 0, 5.37+s*2.68, 9.02, .49, .17, GOLD)
    for x, y, a in [(268.1, 1306.82, 0), (343.69, 1306.4, 0),
                    (274.59, 1205.75, pi), (338.7, 1204.35, pi)]:
        bank(Frame(m, x, y, a-.0208), 24.4, 3, 7)
    m.finish()
    for home in [True, False]:
        m = Mesh('Outline 791' if home else 'Memorial Stadium visitors')
        if home:
            seats(Frame(m, 307.44, 1297.56, -.016), 18, 45.76, .755, .322)
            booth = Frame(m, 308.42, 1312.39, -.016)
            w, d, h, count = 23.88, 4.42, 10.7, 13
        else:
            seats(Frame(m, 304.75, 1210.56, pi-.016), 10, 36.84, .718, .316)
            booth = Frame(m, 306.83, 1200.72, pi-.016)
            w, d, h, count = 5.21, 3.48, 6.1, 3
        booth.box(0, 0, h-1.56, w, d, 3.12, 'siding:ded6b7')
        booth.box(0, 0, h, w+.45, d+.46, .29, VIOLET)
        for i in range(count):
            x = w*((i+.5)/count-.5)
            booth.box(x, -d/2, h-1.2, w/count-.18, .1, 1.42, GLAZE)
            if i%2 == 0:
                booth.box(x, 0, (h-3.16)*.5, .28, .28, h-2.76, PIPE)
        if home:
            booth.box(0, -d/2, h-2.59, w, .16, .98, VIOLET)
            booth.sign('CANTON    LITTLE GIANTS', 0, -d/2-.1, h-2.56, 18.8, .69, GOLD)
        m.finish()


def runway(f, length, width, end_numbers, h):
    f.strip(0, 0, width, length, h, PAVING)
    for side, number in zip(SIDES, end_numbers):
        f.strip(side*(width*.5-.46), 0, .28, length-.6, h+.01)
        base = f.local(0, side*length*.5, pi if side > 0 else 0)
        for i in range(6):
            base.strip((i-2.5)*2.62, 16, 1.24, 15, h+.01)
        for i, digit in enumerate(number):
            x = 6.8*(i-(len(number)-1)*.5)
            # Seven-stroke runway stencil in the approach direction.
            strokes = {'1':'bc', '3':'abcdg', '6':'acdefg',
                       '8':'abcdefg', '9':'abcdfg', '2':'abdeg', '7':'abc'}
            for stroke in strokes[digit]:
                u, v = {'a':(0, 2), 'b':(1, 1), 'c':(1, -1), 'd':(0, -2),
                        'e':(-1, -1), 'f':(-1, 1), 'g':(0, 0)}[stroke]
                base.strip(x+u*2.12, 38.5+v*2.85, 1 if u else 5.24,
                           5.05 if u else 1.0, h+.012)
        if width > 20:
            for j in SIDES:
                base.strip(j*5.82, 155, 3.1, 30.5, h+.012)
    i = 0
    while i*36 < length-135:
        f.strip(0, 68-length/2+i*36, .43, 17.5, h+.011)
        i += 1


def airfield():
    tiles = Tiles('Ingersoll runway pavement')
    surface(tiles, data['covers'][9][1], .051, 'concrete:a4a598')
    taxi = [(-3560, 1214), (-3433, 1216.5), (-3317.85, 1219)]
    for points in (taxi, [taxi[1], (-3439, 1585)]):
        path(tiles, points, 11.5, .059, 'asphalt:85827d')
        path(tiles, points, .29, .065, GOLD)
    runway(Frame(tiles, -3468.84, 1585.15, -pi/2+.00673), 1004, 18.5, ('9', '27'), .077)
    runway(Frame(tiles, -3317.066, 1256.7175, -.0211), 1188.26, 23, ('36', '18'), .102)
    tiles.finish()
    m = Mesh('Ingersoll hangar rows')
    for i, (x, y, a, w, d, h) in enumerate(sites['hangars']):
        f = Frame(m, x, y, a)
        f.box(0, 0, (h-1.5)/2, w, d, h+1.5, 'siding:b8c9cb')
        for side in SIDES:
            e = side*d/2
            f.box(0, e, h-.29, w+.3, .4, .49, NAVY)
            g = f.local(0, 0, pi if side>0 else 0)
            g.panel([(-w/2, -d/2-.24, h), (w/2, -d/2-.24, h), (w/2, 0, h+1.5),
                     (-w/2, 0, h+1.5)], 'roof:9ca8ad')
            g.panel([(w/2, -d/2, h), (w/2, d/2, h), (w/2, 0, h+1.5)], 'siding:ced8d9')
            n = round(w/11.6)
            for j in range(n):
                u = w*((j+.5)/n-.5)
                g.box(u, -d/2, 1.96, w/n-.41, .09, h-.59, INK)
                g.box(u, -d/2-.05, 1.81, w/n-.66, .095, h-.65, 'siding:e2e2d8')
                for t in [-1, 0, 1]:
                    g.box(u+2.12*t, -d/2-.1, 2.4, 1.72, .072, .68, GLAZE)
        if i == 4:
            f.box(0, -d/2-.24, h-.89, 18, .24, 1.36, NAVY)
            f.sign('INGERSOLL  AIRPORT', 0, -d/2-.38, h-.88, 16.8, .97)
        if i in (1, 3):
            m.finish()
            m = Mesh('Ingersoll hangars' if i == 1 else 'Ingersoll terminal')
    plaque(Frame(m, -3680, 1228, -pi/2), 'INGERSOLL AIRPORT', NAVY, 5.7)
    m.finish()
    m = Mesh('Ingersoll light aircraft and windsock')
    # Static aircraft are imagined details. Build elliptical sections with a high wing.
    for i, (x, y, a) in enumerate(sites['aircraft']):
        f = Frame(m, x, y, a)
        accent = ('aa3834', '276297')[i]
        former = None
        for j, (v, h, r, t) in enumerate([(4,1.57,.11,.15), (1.2,1.43,.46,.39),
                                          (.65,1.41,.61,.63), (-.61,1.4,.62,.69),
                                          (-1.5,1.15,.53,.43), (-2.72,1.13,.43,.39),
                                          (-3,1.13,.07,.07)]):
            ring = [(r*cos(k*tau/12), v, h+t*sin(k*tau/12)) for k in range(12)]
            if former:
                for k in range(12):
                    color = GLAZE if j in (3,4) and 1 <= k <= 6 else (
                        accent if j == 6 or k in (0,7) else CHALK)
                    f.panel([former[k], ring[k], ring[k-1], former[k-1]], color)
            former = ring
        f.box(0, -.1, 2.04, 10.62, 1.48, .142, CHALK)
        f.box(0, 3.31, 1.58, 3.1, .8, .11, CHALK)
        f.panel([(0, 4, 1.56), (0, 2.24, 1.56), (0, 3.52, 2.86), (0, 4.15, 2.91)], accent)
        for s in SIDES:
            f.box(5.23*s, -.1, 2.04, .33, 1.5, .15, accent)
            f.beam((.49*s, 0, .86), (3.44*s, 0, 2), .05)
            f.beam((.36*s, .3, .82), (1.08*s, .46, .23), .075)
            f.beam((1.02*s, .46, .23), (1.19*s, .46, .23), .227, INK, 10)
        f.beam((0, -2.16, .91), (0, -2.16, .2), .054)
        f.beam((-.074, -2.16, .2), (.074, -2.16, .2), .18, INK, 10)
        f.beam((-.41, -3.07, .27), (.41, -3.07, 1.99), .059, INK)
        f.beam((0, -2.89, 1.13), (0, -3.19, 1.13), .147, ALLOY)
    f = Frame(m, -3491, 1342, -.17)
    f.post(0, 0, -.2, 6.13)
    for j in range(6):
        def hoop(i, k):
            r = .48-.053*i
            return i*.46, r*cos(k*pi/4), 5.75-.09*i+r*sin(k*pi/4)
        for k in range(8):
            f.panel([hoop(j,k), hoop(j,k+1), hoop(j+1,k+1), hoop(j+1,k)],
                    CHALK if j%2 else 'f86d29')
    m.finish()


def fence(f, points, height, cap, gap=4, rails=(.28, .6, 1)):
    p = None
    for a, b in zip(points, points[1:]):
        count = ceil(hypot(b[0]-a[0], b[1]-a[1])/gap)
        for j in range(1 if p else 0, count+1):
            u = a[0]+(b[0]-a[0])*j/count
            v = a[1]+(b[1]-a[1])*j/count
            h = ground(*f.xy(u, v))-f.datum
            f.box(u, v, h+height/2, .094, .094, height, PIPE)
            if p:
                for fraction in rails:
                    f.beam((p[0], p[1], p[2]+height*fraction),
                           (u, v, h+height*fraction), .055 if fraction==1 else .023,
                           cap if fraction==1 else PIPE, 4)
            p = u, v, h


def sports():
    for i, (x, y, a, d, r1, r2, pitch) in enumerate(sites['diamonds']):
        m = Mesh(['Athletic Park baseball','Athletic Park west','Athletic Park south',
                  'Athletic Park east','Athletic Park youth','Big Creek baseball',
                  'Wallace youth','Linden north','Linden south','Linden baseball',
                  'Ingersoll baseball'][i])
        f = Frame(m, x, y, a)
        if pitch:
            surface(m, data['covers'][pitch][1], .05, TURF)
        clay = 'asphalt:c68e63' if d < 24 else 'asphalt:b97754'
        radius = d*1.54
        f.paint([(-2, -2), (radius, -2)] +
                [(radius*cos(j*pi/36), radius*sin(j*pi/36)) for j in range(19)]
                + [(-2, radius)], .071, clay)
        if d > 24:
            f.strip(d/2, d/2, d*.86, d*.86, .078, TURF)
            f.paint([(d*.47+3*cos(j*tau/14), d*.47+3*sin(j*tau/14))
                     for j in range(14)], .084, clay)
        else:
            # In chalk on clay, visible looking down the line from home plate.
            center = d*.474
            for j in range(32):
                def circle(t,r):
                    angle = t*tau/32
                    return center+r*cos(angle), center+r*sin(angle)
                f.paint([circle(j,2.44), circle(j+1,2.44),
                         circle(j+1,2.34), circle(j,2.34)], .091, CHALK)
        plate = f.local(0, 0, -pi/4)
        for side in SIDES:
            for x0 in (.35, 1.29):
                plate.strip(x0*side, 0, .084, 1.81, .091)
            for y0 in (-.905, .905):
                plate.strip(.82*side, y0, 1.01, .084, .091)
        f.strip(r1/2, 0, r1, .144, .09)
        f.strip(0, r2/2, .144, r2, .09)
        for u, v in [(0,0), (0,d), (d,0), (d,d)]:
            f.local(u, v).box(0, 0, .124, .43, .43, .095, CHALK)
        f.local(.47*d, .47*d, -pi/4).box(0, 0, .1, .67, .15, .054, CHALK)
        h = 6.5 if d > 24 else 4.7
        e = 16.6 if i == 0 else 5.5
        fence(f, [(-e, d*.67), (-e, -e*.2), (-e*.2, -e), (d*.67, -e)], h, ALLOY, 3,
              (.09, .2, .36, .52, .68, .84, 1))
        if i < 4:
            for u, v in [(r1,0), (0,r2)]:
                f.local(u, v).post(0, 0, -.12, 7, .093, GOLD)
            if i == 2:
                screen = Frame(m, 388, 1060.5, pi-.064)
                screen.box(0, 0, 1.14, 16.2, .13, 2.18, VIOLET)
                screen.sign('CANTON PARK DISTRICT', 0, -.14, 1.24, 14.6, 1.37)
                fence(Frame(m, 0, 0), [(328,1090), (337,1082), (349,1072),
                      (363,1066), (380,1061), (396,1060), (411,1063), (426,1070),
                      (441,1082)], 2.22, GOLD, 4.5, (.15, 1))
            else:
                points = [(r1*cos(j*pi/40),r2*sin(j*pi/40)) for j in range(21)]
                fence(f, points, 2.1, GOLD, 5, (.18, 1))
        for side in SIDES:
            if i == 1 and side == 1:
                continue
            bench = (f.local(d*.74, -e-1.5, pi) if side == -1
                     else f.local(-e-1.5, d*.74, pi/2))
            bench.box(0, 0, .51, 6, .46, .12, ALLOY)
            for t in SIDES:
                bench.box(t*2.4, 0, .24, .17, .36, .52, PIPE)
                if i < 4:
                    bench.post(t*3.7, .42, -.2, 2.45)
                    bench.post(t*3.7, -1.22, -.2, 2.45)
            if i < 4:
                bench.box(0, .42, 1.12, 7.42, .12, 2.26, 'siding:335546')
                bench.box(0, -.32, 2.46, 8, 2.66, .17, 'roof:2c504a')
        if i in (0, 1, 2, 3, 5, 6):
            seats(f.local(-e-1.5, -e-1.5, pi*.75), 3, 5.4)
        light_sites = [
            [(143,1110), (180,1169), (234,1164), (274,1086), (223,1043), (173,1040)],
            [(265,1158), (335,1125), (286,1097)],
            [(360,1123), (420,1110), (340,1075), (435,1071)],
            [(497,1119), (453,1164), (426,1096)]]
        if i < 4:
            for u, v in light_sites[i]:
                a, b = f.xy(d, d)
                bank(Frame(m, u, v, atan2(b-v, a-u)+pi/2), 19.7 if i==0 else 15, 2, 3)
        m.finish()
    m = Mesh('Big Creek tennis and pickleball')
    f = Frame(m, -607.17, 1821, .014)
    f.strip(0, 0, 66, 35.76, .055, 'asphalt:528066')
    fence(f, [(-24,-17.88), (33,-17.88), (33,17.88), (-33,17.88), (-33,3)],
          3.1, PIPE)
    fence(f, [(-33,1), (-33,-17.88), (-26,-17.88)], 3.1, PIPE)
    for u in (-22.5,-7.5,7.5,22.5):
        t = f.local(u, 0)
        t.strip(0, 0, 10.97, 23.78, .066, 'asphalt:3c7fa7')
        for side in SIDES:
            t.strip(side*5.485, 0, .086, 23.78, .083)
            t.strip(side*4.115, 0, .086, 23.78, .083)
            t.strip(0, side*11.89, 10.97, .086, .083)
            t.strip(0, side*6.4, 8.23, .086, .083)
            t.post(side*6.37, 0, -.13, 1.09, .08, INK)
            for j in range(8):
                t.beam((side*6.37, 0, 1.076-j*.133), (0, 0, .914-j*.113),
                       .029 if j==0 else .012, CHALK if j==0 else INK, 4)
        t.strip(0, 0, .086, 12.8, .083)
        if u == 7.5:
            for v in (-8.5,8.5):
                for side in SIDES:
                    t.strip(3.048*side, v, .08, 13.412, .095, 'b8dfb3')
                    for k in [6.706,2.134]:
                        t.strip(0, v+side*k, 6.096, .08, .095, 'b8dfb3')
                    t.strip(0, v+4.42*side, .08, 4.572, .095, 'b8dfb3')
    for s in SIDES:
        for t in SIDES:
            bank(f.local(s*15, t*9.1, pi if t<0 else 0), 8.29, 1, 3)
    m.finish()
    m = Mesh('Ingersoll school running track')
    oval(Frame(m, 2076.5, 791.5, pi/2-.013), 42.25, 41.97, 6.4, 'asphalt:b86b51')
    for y in [735, 836]:
        f = Frame(m, 2073, y)
        for s in SIDES:
            f.post(s*3.56, 0, -.2, 8, .085, GOLD)
        f.box(0, 0, 3.05, 7.13, .14, .14, GOLD)
    m.finish()


def picnic(f):
    # Three planks with separate benches and crossed trestles.
    for y in (-.25, 0, .25):
        f.box(0, y, .795, 1.97, .226, .075, CEDAR)
    for s in SIDES:
        f.box(0, s*.68, .51, 1.97, .32, .07, 'wood:b48247')
        x = s*.64
        f.box(x, 0, .435, .092, 1.69, .088, PIPE)
        for t in SIDES:
            f.beam((x, t*.526, -.05), (x, -t*.232, .76), .066, PIPE)


def shelter(f, roof, w=6, d=8):
    # Raised pads on the hillside, with gable ribs and a braced steel frame.
    f.box(0, 0, -.44, w+.56, d+.56, 1.16, SLAB)
    for s in SIDES:
        end = f.local(0, 0, pi if s<0 else 0, f.datum)
        r, L = w*.5+.27, d*.5+.32
        end.panel([(-r,-L,2.76),(0,-L,3.8),(0,L,3.8),(-r,L,2.76)],roof)
        end.box(-r, 0, 2.7, .14, 2*L, .155, roof)
        for i in range(5):
            y = d*(i/4-.5)
            end.post(-w/2, y, 0, 2.76)
            end.beam((-w/2,y,2.05),(-w/2+.8,y,2.91),.058)
            end.beam((-r,y,2.76),(0,y,3.8),.092,roof)
            if s == 1:
                end.box(0,y,2.65,w,.092,.135,PIPE)
    f.box(0, 0, 3.79, .17, d+.81, .13, roof)
    for j in [-1,0,1]:
        picnic(f.local(0, j*d*.31, 0, f.datum+.16))


def play(f, color):
    f.strip(0, 0, 10.6, 8.1, .065, 'c7ae7a')
    # Swings, raised climbing tower, ladder and a two-rail slide.
    for y in (-2,2):
        for s in SIDES:
            f.beam((-3+s*1.14, y, -.3), (-3, y, 2.77), .088, color)
            f.post(1+.67*s, y*.34, -.18, 2.58, .09, PIPE)
    f.box(-3, 0, 2.74, .12, 4.32, .16, color)
    for y in (-.83, .83):
        for s in SIDES:
            f.beam((-3, y+.25*s, 2.73), (-3, y+.25*s, .47), .023)
        f.box(-3, y, .48, .31, .59, .064, INK)
    f.box(1, 0, 1.34, 1.5, 1.55, .15, GOLD)
    f.box(1, 0, 2.55, 1.81, 1.78, .14, color)
    for i in range(1,5):
        f.box(.32, 0, i*.27, .067, 1.22, .075, ALLOY)
    f.panel([(1.72,-.4,1.415),(4.35,-.4,.23),(4.35,.4,.23),(1.72,.4,1.415)], color)
    for s in SIDES:
        f.beam((1.72, .4*s, 1.46), (4.34,.4*s,.27), .081, GOLD)


def parks():
    m = Tiles('Wallace walking loop')
    path(m, sites['wallace'], 2.55, .057, PAVING)
    m.finish()
    for i, (name,x,y,a) in enumerate([
            ('Wallace',-897,-503,.03), ('South Park',207,-825,-.54),
            ('Anderson',830,-411,-.22), ('Dean',-260,707,1.18),
            ('Lincoln',53,2434,.12), ('Eastview',1883,724,-.21),
            ('Westview',-1520,990,1.32), ('Big Creek',-738,1707,.14),
            ('Lakeland',-1228,2253,.03), ('Lakeview',4370.9,1250.1,.194)]):
        m = Mesh(name+' playground')
        play(Frame(m, x, y, a), ['b64331',NAVY,'377759'][i%3])
        m.finish()
    for name,x,y,a,sign in [('Wallace', -858,-452,0,(-840,-473,pi/2)),
                            ('South',127,-813,-.04,(121,-843,-pi/2)),
                            ('Big Creek',-822,1829,1.5,(-756,1810,pi)),
                            ('Lakeland',-1243,2270,.03,(-1120,2418,1.21))]:
        m = Mesh(name+' Park shelter')
        plaque(Frame(m,*sign), name.upper()+' PARK','265148',4.9)
        shelter(Frame(m,x,y,a),'roof:74503a')
        m.finish()
    m = Mesh('Lakeland fishing pier')
    f = Frame(m, -1494, 2306, .31)
    f.box(0,-14,.01,2.57,28,.22,CEDAR)
    for j in range(8):
        for s in SIDES:
            f.post(s*1.27,-j*4,-2.42,1.03,.105,CEDAR)
            if j:
                f.box(s*1.27,-j*4+2,.99,.11,4,.1,CEDAR)
    plaque(f.local(0,-12,pi,f.datum), 'LAKELAND PARK','265148',3.92)
    m.finish()
    m = Mesh('Big Creek Pool')
    plaque(Frame(m,-321,1329,pi),'BIG CREEK POOL')
    f = Frame(m, -300, 1234, .772)
    f.strip(0,-3,23,30,.063,SLAB)
    f.strip(0,-3,13,23,.077,'water:228ea9')
    for s in SIDES:
        f.strip(s*6.58,-3,.15,23.4,.09,CHALK)
        f.strip(0,-3+s*11.58,13.3,.15,.09,CHALK)
        for j in range(2):
            ladder = f.local(s*6.5,3+j*.59)
            ladder.post(.6*s,0,-.04,.81,.041,ALLOY)
            ladder.post(-.37*s,0,-.04,.65,.041,ALLOY)
            ladder.beam((.6*s,0,.81),(-.37*s,0,.65),.041)
    for k in range(-2,2):
        for i in range(11):
            s = f.local((k+.5)*2.2,-13+2*i)
            s.box(0,0,.136,.086,1.96,.088,'286bb8' if i%2 else CHALK)
    for i in range(-2,3):
        f.strip(2.2*i,-3,.115,21,.092)
    for i in range(3):
        umbrella = Frame(m,-320-4*i,1235+7*i)
        umbrella.post(0,0,-.24,2.92,.043)
        umbrella.box(0,0,.46,1.88,1.18,.14,ALLOY)
        for j in range(10):
            umbrella.panel([(1.58*cos(t*pi/5),1.58*sin(t*pi/5),2.38) for t in (j,j+1)]
                           + [(0,0,2.92)], CHALK if j%2 else ('ce5843' if i==1 else NAVY))
    f = Frame(m,-316,1241)
    def flume(i, side):
        return ((5.72+.58*side)*cos(i*.21), -(5.72+.58*side)*sin(i*.21), 4.56-i*.191)
    for i in range(20):
        f.panel([flume(i,1),flume(i,-1),flume(i+1,-1),flume(i+1,1)],'53becc')
        for s in SIDES:
            f.beam(flume(i,s),flume(i+1,s),.115,'2a7dae')
        if i%5 == 0:
            u,v,h = flume(i,0)
            f.post(u,v,-.5,h,.135)
    m.finish()


def dock(m, p, q, w, walkway=False):
    x,y = p
    u,v = q
    f = Frame(m, x, y, atan2(v-y,u-x), 0)
    length = hypot(u-x,v-y)
    steps = ceil(length/2.5)
    last = None
    for j in range(steps+1):
        a = length*j/steps
        z = ground(*f.xy(a,0)) + (.27 if walkway else .48)
        if last:
            b,h = last
            f.panel([(b,-w/2,h),(a,-w/2,z),(a,w/2,z),(b,w/2,h)], 'concrete:dfdcc9')
            for side in SIDES:
                y = side*w/2
                f.beam((b,y,h-.077),(a,y,z-.077),.113,PIPE)
                if walkway:
                    f.post(a,y,z,z+.92,.041,ALLOY)
                    for rail in (.51,.92):
                        f.beam((b,y,h+rail),(a,y,z+rail),.041,ALLOY)
                elif j%2:
                    f.post(a,y,z-.71,z+.12,.125,PIPE)
        last = a,z


def boat(f, accent, open_top):
    f.box(0,0,.428,6.07,2.13,.22,'metal:dfd9ce')
    for s in SIDES:
        f.beam((-2.9,.81*s,.137),(2.64,.81*s,.137),.305,ALLOY,10)
        f.beam((2.64,.81*s,.137),(3.1,.81*s,.37),.182,ALLOY,10)
        f.box(-.11,1.02*s,.84,5.42,.07,.58,accent)
        f.box(-.11,1.03*s,1.16,5.42,.053,.083,ALLOY)
        f.box(.94,.68*s,.74,2.23,.52,.41,CHALK)
        for x in (-2.75, -1.15, .19, 1.42, 2.54):
            f.box(x,s*1.06,.84,.066,.048,.69,ALLOY)
        if not open_top:
            for x in (-2.06,.59):
                f.beam((x,s,1.14),(.79*x,s,2.31),.037)
    if not open_top:
        f.box(-.74,0,2.34,3.16,2.31,.083,accent)
    f.box(-1.88,0,.74,.66,1.78,.47,CHALK)
    f.box(-3.17,0,.57,.54,.71,.8,INK)
    f.box(-3.23,0,.2,.23,.39,.74,PIPE)


def lake():
    m = Mesh('The Docks nature trail')
    plaque(Frame(m,3987.6,1948.8,1.49),'THE DOCKS', '395236',2.37)
    plaque(Frame(m,4011.1,1878.8,-1.17),'LAKE CANTON', '395236',3.38)
    picnic(Frame(m,3984.7,1943.6,.62))
    for s in SIDES:
        f = Frame(m,3981,1951+s*2.32,.032)
        for t in SIDES:
            f.post(t*2.94,0,-.48,1.25,.141,CEDAR)
        for h in (.48,1):
            f.box(0,0,h,5.94,.14,.17,CEDAR)
    m.finish()
    m = Mesh('Sebree north boat and kayak launches')
    f = Frame(m,4112.4,2004.8,.966)
    f.strip(0,0,25.5,8.45,.095,SLAB)
    for i in range(39):
        f.strip(-5.82+i*.46,0,.067,8.34,.11,'827963')
    dock(m,(4121,2006),(4126,2015),1.66,True)
    dock(m,(4126,2014.6),(4122,2031.4),1.95)
    dock(m,(4126,1990),(4135,1995),1.38,True)
    dock(m,(4135,1995),(4141,1999),2.31)
    path(m,[(4108,1988),(4132,1988),(4152,1984),(4171,1977),(4175.5,1981.2)],2.07)
    plaque(Frame(m,4105.1,2012.35,.174),'NORTH BOAT RAMP','395236',3.08)
    plaque(Frame(m,4169.2,1975.6,1.12),'KAYAK LAUNCH','395236',2.28)
    dock(m,(4175.5,1981.2),(4185,1990),1.35,True)
    f = Frame(m,4185,1990,.742)
    for s in SIDES:
        f.box(2.2,.94*s,.285,5.7,.87,.47,CHALK)
        for i in range(6):
            f.box(i*.8,.94*s,.55,.675,.69,.1,'e1d9c5')
    for j in range(8):
        f.beam((.4+j*.55,-.58,.24),(.4+j*.55,.58,.24),.119,INK)
    m.finish()
    m = Mesh('Lake Canton picnic shelter')
    path(m,[(4534,1312),(4538,1300),(4553,1292),(4566,1286),(4566,1282.5)],6.10)
    path(m,[(4570.1,1272.6),(4572,1263),(4585,1242),(4591,1235)],1.57)
    path(m,[(4572,1263),(4553,1258),(4544,1248)],1.37)
    shelter(Frame(m,4567.8,1277.74,.367),'roof:227ba8',6.54,9.82)
    plaque(Frame(m,4559,1285,1.04),'PICNIC SHELTER','265148',2.73)
    plaque(Frame(m,4575.6,1260,-.18),'BOAT SLIPS','265148',2.06)
    picnic(Frame(m,4544,1258.1,.34))
    picnic(Frame(m,4592,1250.3,.734))
    m.finish()
    m = Mesh('Lake Canton pontoon slips')
    f = Frame(m,4569.2,1227.8,-.201)
    dock(m,f.xy(-28.8,0),f.xy(28.8,0),1.82)
    for u in (-28.2,-16.91,-5.64,5.64,16.91,28.2):
        dock(m,f.xy(u,-.79),f.xy(u,-9.34),1.13)
    for p,u in [((4546,1248),-24),((4589.8,1233.2),19.35)]:
        dock(m,p,f.xy(u,.83),1.64,True)
    for j,u in enumerate([-26,-18.94,-14.83,-7.75,-3.58,3.63,7.7,14.82,19,26.17]):
        boat(f.local(u,-5.04,-pi/2), [NAVY,'aa372d','ded3b8','375a73','55605d'][j%5],
             j in (2,4,7,9))
    m.finish()
    m = Mesh('Lake Canton summer campground')
    shelter(Frame(m,4386.5,1257.72,.22),'roof:a05a46',4.33,7.51)
    plaque(Frame(m,4395.2,1241.26,-.05),'BATH HOUSE','395236',2.34)
    plaque(Frame(m,4359.25,1285.5,.31),'CAMPGROUND','395236',3.4)
    for i,(x,y,a,length) in enumerate(sites['campers']):
        f = Frame(m,x,y,a)
        color = ['92754d','415a68','8d483e','53604b'][i%4]
        f.box(0,0,1.58,length,2.44,2.31,'siding:eeeadd')
        f.box(0,0,2.77,length+.03,2.51,.16,'metal:dbdcd6')
        f.box(-1.13,0,3.02,1.11,.78,.39,ALLOY)
        for s in SIDES:
            f.box(0,1.23*s,1.09,length,.04,.26,color)
            for t in (-.71,.01,.62):
                f.box(t*length/2,1.244*s,1.98,1.32,.06,.81,GLAZE)
            for t in SIDES:
                f.beam((t*.44,s*.94,.38),(t*.44,s*1.25,.38),.38,INK,9)
            f.beam((length/2,.88*s,.44),(length/2+1.35,0,.41),.076,PIPE)
        if i%3==1:
            for s in SIDES:
                f.beam((s*(length/2-.24),-1.22,.77),
                       (s*(length/2-.24),-3.1,2.26),.038,PIPE)
            f.box(0,-2.19,2.34,length-.4,2.11,.10,color)
    for x,y,a,color in [(4271,1242,.38,'c76531'), (4270,1252,-.21,'28596c'),
                        (4285,1244,1.14,'6a8752')]:
        f = Frame(m,x,y,a)
        for s in SIDES:
            t = f.local(0,0,pi if s<0 else 0)
            t.panel([(-1.43,-1.17,0),(1.43,-1.17,0),(1.24,0,1.57),(-1.24,0,1.57)],color)
            t.panel([(1.43,-1.17,0),(1.43,1.17,0),(1.24,0,1.57)],INK if s<0 else color)
            t.beam((1.43,-1.17,0),(1.24,0,1.57),.038,INK)
    m.finish()


def build():
    stadium()
    sports()
    airfield()
    parks()
    lake()
