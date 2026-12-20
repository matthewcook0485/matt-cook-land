"""Interior set pieces in metres. Local +Y goes inward from the primary door.

Public reference links and evidence limits live in cities/canton/rooms/.
The fixtures, plans, text, and vehicle are game interpretations.
"""
from math import cos, sin, pi, tau
from random import Random
from pathlib import Path
import json

from kit import Mesh

PALE = '#f7e9d2'
DARK = '#262533'
OAK = 'wood:#915a38'
MAPLE = 'wood:#c68d54'
TRIM = 'wood:#533629'
GOLD = 'metal:#dca956'
BULB = 'light:#fff2b9'
GLASS = 'glass:#a1c8ce'
INK = '#171a23'
JADE = '#1e6057'
RED = '#9e3133'
BOTH = (-1, 1)


def door(x, y, facing, ex, ey, sx, sy, yaw):
    """Exterior approach, local threshold, local landing and view direction."""
    return dict(outside=[x, y, facing], exit=[ex, ey], inside=[sx, sy, yaw])


def contact_shade(mesh):
    """Bake soft indoor contact into a bounded palette using Blender's BVH.

    Only nearby geometry contributes. Distant surfaces and luminous signs
    keep their authored values. The browser sees ordinary editable materials.
    """
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    vs = [Vector(p) for p in mesh.verts]
    tree = BVHTree.FromPolygons(vs, mesh.faces)
    # A fixed low-discrepancy hemisphere avoids random differences on rebuild.
    samples = []
    for j in range(24):
        r = ((j+.5)/24)**.5
        a = j*pi*(3-5**.5)
        samples.append((r*cos(a), r*sin(a), (1-r*r)**.5))
    palette = {}
    for i, face in enumerate(mesh.faces):
        color = mesh.colors[i]
        if color.startswith(('light:', 'glass:')):
            continue
        p, q, r = (vs[j] for j in face[:3])
        normal = (q-p).cross(r-p)
        if normal.length < 1e-5:
            continue
        normal.normalize()
        u = normal.orthogonal().normalized()
        v = normal.cross(u)
        center = sum((vs[j] for j in face), Vector())/len(face)
        if center.z < -.02:
            continue
        near = 0.
        for a, b, c in samples:
            dist = tree.ray_cast(center+normal*.002, u*a+v*b+normal*c, .86)[3]
            if dist is not None:
                near += 1-dist/.86
        shadow = round(near*7/len(samples))
        if not shadow:
            continue
        key = color, shadow
        if key not in palette:
            prefix, rgb = color.split('#')
            mul = 1-shadow*.044
            palette[key] = prefix+'#'+''.join('%02x'%round(mul*int(rgb[j:j+2],16)) for j in (0,2,4))
        mesh.colors[i] = palette[key]


def plank_floor(room, light, dark, width=.231, length=1.86):
    """Staggered boards provide a fine enough grid for contact shading."""
    rng = Random(1226)
    for i in range(int(room.w/width)+1):
        x = i*width-room.w/2
        e = min(x+width, room.w/2)
        for j in range(int(room.d/length)+2):
            y = (j-(i%3)/3)*length
            t, y = min(room.d, y+length), max(0, y)
            if t <= y+.01 or e <= x+.01:
                continue
            room.face([(x,y,.005), (e,y,.005), (e,t,.005), (x,t,.005)], rng.choice((dark,light,light)))


class Room:
    """One self-contained interior and the matching two-dimensional navigation."""

    def __init__(self, code, name, address, w, d, h, doors):
        self.mesh = Mesh('Room ' + code)
        self.box, self.cyl = self.mesh.box, self.mesh.cyl
        self.face, self.text = self.mesh.face, self.mesh.text
        self.beam = self.mesh.beam
        self.w, self.d, self.h = w, d, h
        self.meta = dict(id=code, name=name, address=address, width=w, depth=d,
                         height=h, doors=doors, collision=[], spots=[])

    def finish(self):
        contact_shade(self.mesh)
        self.mesh.finish()
        return self.meta

    def block(self, x, y, w, d):
        self.meta['collision'].append([round(n, 3) for n in
                                     (x-w/2, y-d/2, x+w/2, y+d/2)])

    def spot(self, x, y, label, text, sound='pages'):
        self.meta['spots'].append(dict(x=x, y=y, label=label, text=text, sound=sound))

    def shell(self, floor, wall, ceiling, skirt=TRIM):
        b = self.box
        w, d, h = self.w, self.d, self.h
        b(0, d/2, -.07, w+.4, d+.4, .14, floor)
        b(0, d/2, h+.06, w+.4, d+.4, .12, ceiling)
        for s in BOTH:
            for x, y, dx, dy in [(s*(w/2+.07), d/2, .14, d),
                                 (0, d/2+s*(d/2+.07), w+.28, .14)]:
                b(x, y, h/2, dx, dy, h, wall)
                b(x, y, .09, dx+.1, dy+.1, .18, skirt)
                b(x, y, h-.12, dx+.21, dy+.21, .23, skirt)
                b(x, y, h-.27, dx+.12, dy+.12, .07, skirt)
                self.block(x, y, dx+.1, dy+.1)
        for entry in self.meta['doors']:
            x, y = entry['exit']
            a = pi if y == 0 else 0 if y == d else -pi/2
            def panel(u, v, z, width, height, color):
                b(x+u*cos(a)+v*sin(a), y+u*sin(a)-v*cos(a), z,
                  width, .047, height, color, a)
            panel(0, .05, 1.21, 1.91, 2.42, skirt)
            for s in BOTH:
                panel(s*.44, .09, 1.18, .86, 2.36, DARK)
                panel(s*.44, .12, 1.43, .7, 1.65, GLASS)
                panel(s*.44, .15, 1, .79, .072, GOLD)
                panel(s*.155, .17, 1, .045, .42, GOLD)
            panel(0, .085, 2.56, .72, .245, JADE)
            self.text('EXIT', x+.13*sin(a), y-.13*cos(a), 2.56, .47, .14,
                      'light:#ffe8ad', a)

    def pendant(self, x, y, z, r=.21, top=None, shade=GOLD):
        top = top or self.h
        self.cyl(x, y, (z+top)/2, .014, top-z, DARK, 6)
        self.cyl(x, y, z+.12, .06, .18, DARK)
        self.cyl(x, y, z, r, .16, shade, 12)
        self.cyl(x, y, z-.08, r*.9, .055, BULB, 12)
        self.cyl(x, y, z-.13, r*.45, .065, 'light:#ffd897')

    def cafe_table(self, x, y, high=False):
        b = self.box
        h = 1 if high else .77
        self.block(x, y, 1.05, 1.74)
        self.cyl(x, y, .03, .305, .058, DARK)
        self.cyl(x, y, h/2, .055, h, DARK)
        b(x, y, h-.04, 1.02, .8, .076, DARK)
        b(x, y, h, .99, .77, .037, 'wood:#d6a576')
        for s in BOTH:
            yy = y+s*.63
            z = h-.31
            for i in BOTH:
                for j in BOTH:
                    b(x+.185*i, yy+.185*j, z/2, .04, .04, z, INK)
                b(x, yy+.18*i, z*.41, .39, .03, .032, DARK)
            b(x, yy, z, .45, .444, .058, DARK)
            for i in range(-2, 3):
                b(x+i*.09, yy+s*.19, z+.23, .039, .039, .438, INK)
            b(x, yy+s*.19, z+.44, .461, .078, .08, DARK)
        b(x+.32, y+.18, h+.093, .143, .085, .15, DARK)
        b(x+.32, y+.18, h+.177, .106, .045, .051, PALE)

    def tea(self, x, y, z, color):
        for h, r, d, c in [(.101, .061, .2, color), (.027, .062, .052, '#422435'),
                           (.184, .063, .029, PALE), (.214, .067, .018, '#f9faf6')]:
            self.cyl(x, y, z+h, r, d, c, 12)
        self.beam((x, y, z+.21), (x-.043, y, z+.356), .012, '#733759')
        for j in range(5):
            self.cyl(x+.051*cos(j*pi/4), y-.051*sin(j*pi/4),
                     z+.061+.014*(j % 2), .014, .024, '#341926', 6)


def cup():
    """Opening-season shop based on the 2022 Chamber and SRPED studies."""
    m = Room('cup', 'Cup of Canton', '52 E Elm St', 10.1, 12.6, 3.68,
             [door(62.43, -78.17, 3.133, -2.25, 0, -2.25, 1.45, .27)])
    m.shell('wood:#a57454', '#f4ede2', '#fff7ea', 'wood:#61504c')
    b, c = m.box, m.cyl
    rng = Random(52)
    violet, ink = '#6a4478', '#47364f'
    # Warm plank floor and dropped ceiling.
    plank_floor(m, 'wood:#c9956e', 'wood:#bc8c65', width=.217)
    for i in range(1, 12):
        b(0, i*1.05, 3.661, 10.1, .025, .027, '#cac5bc')
    for i in range(-4, 5):
        b(i*1.05, 6.3, 3.661, .025, 12.6, .027, '#cac5bc')
    for x in (-3.15, 0, 3.15):
        for y in (2.1, 5.25, 8.4, 11.55):
            c(x, y, 3.632, .122, .032, BULB)
    # Window mullions and reflected awning bands on the front wall.
    for x, w in ((-4.18, 1.47), (1.85, 6.04)):
        b(x, .069, 1.71, w, .113, 2.29, GLASS)
        for z, h, color in ((2.66, .34, 'light:#f7f2d6'), (.776, .39, '#677f82'),
                            (1.063, .06, INK), (.54, .117, DARK), (2.87, .096, DARK)):
            b(x, .143, z, w, .05, h, color)
        n = max(1, round(w/1.55))
        for j in range(n+1):
            b(x-w/2+w*j/n, .156, 1.71, .073, .074, 2.28, INK)
    b(-2.25, .78, .019, 1.95, 1.22, .019, ink)
    for x in (-3.97, -.04, 3.4):
        for y in (2.61, 5.1):
            m.cafe_table(x, y, x < -3)
    m.tea(-3.97, 2.61, 1.019, '#c27575')
    m.tea(-.04, 5.1, .789, '#dfac67')
    # The left-side display has colorful tea, cans, and packets.
    m.block(-4.736, 8.08, .627, 3.55)
    b(-4.93, 8.08, 1.1, .11, 3.55, 2.2, ink)
    for tier in range(5):
        z = .215+tier*.434
        b(-4.743, 8.08, z, .575, 3.55, .058, DARK)
        for i in range(16):
            y = 6.5+i*.21
            col = ('#d15f65', '#ebad41', '#449f8a', '#635794', '#d7999a')[(tier+i//3) % 5]
            if tier % 2:
                c(-4.63, y, z+.146, .075, .23, col)
                c(-4.63, y, z+.266, .075, .012, PALE)
            else:
                b(-4.63, y, z+.16, .141, .182, .262, col)
                b(-4.553, y, z+.19, .017, .125, .094, PALE)
    # Creased porcelain face under the dark countertop.
    m.block(.9, 10.445, 8.29, 4.31)
    b(.9, 8.783, .52, 8.29, .96, 1.04, '#d9d2c8')
    b(.9, 8.73, 1.064, 8.29, 1.135, .078, DARK)
    b(.9, 8.293, .076, 8.29, .066, .126, ink)
    for i in range(27):
        x = -3.163+i*.3
        for j in range(3):
            z = .177+j*.268
            p = [(x, 8.3, z), (x+.295, 8.3, z), (x+.295, 8.3, z+.262), (x, 8.3, z+.262)]
            for k, col in enumerate(('#d9ccbf', '#e8ddcf', '#fffdf6', '#f4e9e0')):
                m.face([p[k], p[(k+1)%4], (x+.108, 8.217, z+.103)], col)
    # Open-front pastry display, register and steam wand.
    for z in (1.125, 1.374, 1.612):
        b(-1.92, 8.592, z, 1.88, .627, .035, '#d6dde3')
        if z < 1.5:
            for i in range(8):
                c(-2.67+i*.212, 8.474, z+.065, .082, .076,
                  '#f6cbc7' if z < 1.3 else '#bb6437', 10)
                c(-2.67+i*.212, 8.474, z+.107, .054, .025, '#fff1bf')
    for x in (-2.83, -1.02):
        b(x, 8.59, 1.367, .042, .618, .51, '#b6c5cd')
    b(-1.92, 8.89, 1.367, 1.88, .033, .51, ink)
    b(-.21, 8.65, 1.21, .087, .109, .23, DARK)
    b(-.21, 8.64, 1.402, .515, .062, .34, DARK)
    b(-.21, 8.6, 1.402, .46, .019, .273, 'light:#cfaccd')
    for i, color in enumerate(('#f5a333', '#ab8f67', '#cc7389')):
        m.tea(1.31+i*.212, 8.37, 1.103, color)
    b(3.692, 8.786, 1.39, 1.08, .398, .563, 'metal:#a8b3b4')
    b(3.692, 8.457, 1.571, 1.08, .315, .178, 'metal:#d7d4d1')
    for x in (3.414, 3.942):
        c(x, 8.439, 1.423, .079, .135, DARK)
        c(x, 8.439, 1.163, .062, .121, PALE)
        m.beam((x, 8.439, 1.415), (x+.154, 8.295, 1.391), .026, DARK)
    # Purple menu headers, rows of prices and individual warm pendants.
    b(.77, 11.121, 2.305, 8.454, .15, 2.75, '#ded4c8')
    b(.77, 10.925, .524, 8.454, .58, 1.048, TRIM)
    for i, title in enumerate(('BOBA', 'FRUIT TEA', 'SMOOTHIES', 'COFFEE')):
        x = -2.15+i*1.923
        b(x, 10.925, 2.588, 1.802, .153, 1.241, DARK)
        b(x, 10.831, 2.588, 1.728, .06, 1.161, 'light:#f6e7ef')
        b(x, 10.789, 2.959, 1.739, .035, .411, violet)
        m.text(title, x, 10.761, 2.959, 1.134, .195, 'light:#fff5fa')
        for row in range(5):
            z = 2.617-row*.124
            w = rng.uniform(.57, 1.054)
            b(x-.718+w/2, 10.782, z, w, .04, .041, violet)
            b(x+.615, 10.782, z, .217, .04, .049, violet)
    for i in range(6):
        m.pendant(-2.72+i*1.397, 7.224, 2.784, .184, shade='metal:#e08a45')
    m.spot(-3.97, 2.61, 'Read the café story',
           'After 26 years at China Inn Buffet, the family began renovating this shop on East Elm in December 2021.')
    m.spot(-4.52, 7.58, 'Browse the shelves',
           'The opening plan paired drinks with pastries and packaged snacks from across Asia.')
    m.spot(-1.91, 8.28, 'Look in the case',
           'The 2022 photographs show a pastry case. The tarts on this tray are part of the reconstruction.')
    m.spot(1.45, 8.21, 'Pick up mango tea',
           'The wide straw is for the tapioca pearls at the bottom of your mango green tea.', 'cup')
    m.spot(3.68, 8.19, 'Pull an espresso',
           'The owners traveled to Columbia Street Roastery in Champaign to choose their machine and beans.', 'cup')
    return m.finish()


def car(m=None, color='#ad4733', parked=False):
    """A fictional two-door fastback. The origin is the ground between axles."""
    own = m is None
    m = m or Mesh('Car')
    b, f = m.box, m.face
    paint = 'metal:' + color
    chrome = 'metal:#b5bec1'
    rubber = '#191b21'
    trim = 'metal:#383946'
    window = 'glass:#2c4758'
    # Each body station records distance fore, half-beam and shoulder height.
    sections = [(-2.18, .763, .75), (-1.96, .888, .848), (-1.34, .914, .875),
                (-.51, .901, .802), (.76, .891, .796), (1.36, .914, .859),
                (1.98, .879, .788), (2.181, .761, .686)]

    def station(y, r, z):
        return [(r, y, .614), (r*.99, y, z-.042), (r*.91, y, z),
                (0, y, z+.021), (-r*.91, y, z), (-r*.99, y, z-.042),
                (-r, y, .614), (-r*.9, y, .25), (r*.9, y, .25)]

    def loft(rings, materials, reverse=False):
        for lower, upper in zip(rings, rings[1:]):
            for i, material in enumerate(materials):
                j = (i+1) % len(materials)
                quad = [lower[i], upper[i], upper[j], lower[j]]
                f(quad[::-1] if reverse else quad, material)

    hull = [station(*s) for s in sections]
    loft(hull, [paint]*6+[paint, rubber, paint])
    f(hull[0], paint)
    f(hull[-1][::-1], paint)

    def roofring(y0, y1, r, z):
        return [(r*.88, y0, z), (r, y0+.19, z), (r, y1-.16, z),
                (r*.88, y1, z), (-r*.88, y1, z), (-r, y1-.16, z),
                (-r, y0+.19, z), (-r*.88, y0, z)]
    canopy = [roofring(-1.69, 1.06, .805, .777), roofring(-1.59, 1, .791, .868),
              roofring(-.662, .416, .686, 1.353), roofring(-.6, .375, .638, 1.385)]
    loft(canopy[:2], [paint]*8, True)
    loft(canopy[1:3], [paint, window, paint, window]*2, True)
    loft(canopy[2:], [paint]*8, True)
    f(canopy[-1], paint)
    for s in BOTH:
        # Front and rear lamp bezels.
        b(s*.549, -2.168, .585, .423, .045, .197, rubber)
        b(s*.554, -2.191, .59, .374, .017, .123, 'light:#e6322a')
        b(s*.531, 2.157, .568, .436, .047, .16, trim)
        b(s*.531, 2.181, .58, .36, .025, .087, 'light:#fee6bd')
        for y in (-1.34, 1.36):
            def wheel(x0, x1, r, col, n):
                m.beam((x0*s, y, .334), (x1*s, y, .334), r, col, n)
            wheel(.705, .92, .334, rubber, 10 if parked else 28)
            wheel(.918, .924, .227, chrome, 8 if parked else 24)
            if parked:
                continue
            wheel(.923, .927, .202, trim, 24)
            wheel(.926, .947, .084, chrome, 12)
            wheel(.946, .952, .051, rubber, 12)
            for j in range(8):
                a = j*tau/8
                def spoke(r, offset=0):
                    return (.931*s, y+cos(a+offset)*r, .334+sin(a+offset)*r)
                f([spoke(.064, -.26), spoke(.213, -.12),
                   spoke(.213, .11), spoke(.064, .26)], chrome)
            # Slightly proud mudguard lip and dark recess behind it.
            for j in range(15):
                def arch(i, r):
                    a = i*pi/15
                    return (.922*s, y+r*cos(a), .334+r*sin(a))
                f([arch(j, .329), arch(j+1, .329), arch(j+1, .365), arch(j, .365)], rubber)
                f([arch(j, .365), arch(j+1, .365), arch(j+1, .393), arch(j, .393)], paint)
        if parked:
            continue
        # Quarter glass divisions and brightwork.
        m.beam((s*.795, -.51, .849), (s*.689, -.375, 1.353), .042, rubber)
        m.beam((s*.805, -1.38, .857), (s*.797, .845, .857), .014, chrome)
        m.beam((s*.903, -.824, .259), (s*.903, .894, .259), .028, trim)
        b(s*.89, -.461, .712, .045, .224, .049, chrome)
        b(s*.86, .727, .937, .16, .082, .056, rubber)
        b(s*.964, .706, .986, .17, .14, .106, paint)
        b(s*.964, .635, .986, .145, .016, .074, chrome)
        b(s*.731, -2.18, .591, .041, .029, .129, 'light:#ff9b41')
        b(s*.405, -2.2, .588, .076, .01, .094, '#e1d7bb')
        for j in range(4):
            b(s*(.48+.064*j), -2.2, .59, .012, .01, .125, '#8e2020')
        for radius, col, end in [(.073, chrome, -2.184), (.054, rubber, -2.19)]:
            m.beam((s*.558, -1.991, .219), (s*.558, end, .219), radius, col, 12)
        b(s*.561, -1.912, .9, .081, .098, .145, trim)
    if not parked:
        b(0, -1.937, .971, 1.66, .144, .044, trim)
        b(0, -2.015, .969, .486, .014, .027, 'light:#ec4033')
        b(0, -2.161, .348, 1.568, .092, .117, trim)
        b(0, -2.186, .505, .535, .033, .21, rubber)
        b(0, -2.207, .505, .49, .024, .171, '#fbefd0')
        b(0, -2.224, .568, .493, .01, .035, '#244473')
        m.text('MATT 85', 0, -2.231, .493, .407, .088, '#1a324f')
        b(0, 2.164, .473, .635, .077, .249, rubber)
        for i in range(4):
            b(0, 2.21, .381+i*.049, .624, .017, .014, chrome)
        for j in range(1, 8):
            t = j/8
            b(0, -1.599+.928*t, .868+.485*t, 1.285-.149*t, .014, .008, '#67504a')
        for (y, _, z), (y2, _, z2) in zip(sections[4:], sections[5:]):
            for s in BOTH:
                f([(s*.043, y, z+.024), (s*.14, y, z+.021),
                   (s*.14, y2, z2+.021), (s*.043, y2, z2+.024)], trim)
    if own:
        m.finish()


def majestic():
    """Cinema 2, seen from the back of the central aisle."""
    m = Room('majestic', 'Majestic Theatre', '62 N Main St', 8.1, 20.7, 3.78,
             [door(-38.8, 34.69, -1.573, 0, 0, 0, 5.43, 0)])
    m.shell('#423044', '#482c3f', '#292734', INK)
    b, f = m.box, m.face
    # Raised folds in the side walls and amber sconces above cool aisle strips.
    for s in BOTH:
        for i in range(22):
            b(s*3.988, 4.5+i*.745, 1.876, .099, .477, 3.49, '#6a394e')
        for y in (5.4, 8.38, 11.36, 14.34, 17.32, 20.15):
            b(s*3.902, y, 2.021, .118, .286, .582, INK)
            b(s*3.815, y, 2.021, .076, .213, .431, 'light:#ffb661')
            b(s*3.783, y, 2.021, .026, .045, .445, GOLD)
            b(s*3.756, y-.528, 2.971, .421, .56, .576, INK)
        for x in (.702, 3.64):
            b(s*x, 12.47, .016, .074, 13.98, .026, 'light:#32c3bb')
    for i in range(15):
        b(0, 4+i*1.14, 3.747, 8.09, .035, .048, INK)
    for i in range(7):
        b((i-3)*1.16, 12.3, 3.747, .035, 16.68, .048, INK)
    for i in range(13):
        y = 6.7+i*.925
        for s in BOTH:
            m.block(s*2.16, y, 2.82, .636)
            b(s*2.16, y, .218, 2.72, .335, .419, '#351d2e')
            for j in range(5):
                x = s*(1.045+j*.556)
                b(x, y, .468, .504, .512, .153, '#ae2a41')
                b(x, y-.23, .739, .507, .143, .677, '#811e36')
                b(x, y-.217, 1.035, .446, .162, .153, '#a92a42')
                b(x+s*.269, y, .616, .069, .511, .112, INK)
            b(s*.765, y, .516, .067, .516, .339, INK)
    # Original static card showing a sunset at the bandstand.
    b(0, 20.492, 2.041, 6.68, .245, 2.937, '#100e1d')
    for j, col in enumerate(('5a4961', 'bd6969', 'fc9f66', 'ffce86', 'ee886b',
                             'cb6462', '98506a', '5c4066', '393054', '272442')):
        b(0, 20.348, .932+j*.248, 6, .062, .249, 'light:#'+col)
    def disk(x, z, radius, c, y):
        f([(x+radius*cos(t*tau/36), y, z+radius*sin(t*tau/36)) for t in range(36)], c)
    disk(-1.573, 2.079, .563, BULB, 20.295)
    for i in range(20):
        w = .15+(i*19 % 21)*.008
        h = .196+(i*17 % 11)*.051
        b(-2.845+i*.299, 20.272, .81+h/2, w, .025, h, '#32233e')
    for i in range(5):
        b(-2.106+i*.234, 20.236, 1.408, .041, .022, .839, INK)
    f([(-2.303, 20.212, 1.799), (-1.638, 20.212, 2.134), (-.972, 20.212, 1.799)], INK)
    b(-1.638, 20.211, 2.182, .038, .021, .173, INK)
    m.text('MATT COOK LAND', 1.079, 20.234, 2.641, 1.841, .115, BULB)
    m.text('First Light', 1.079, 20.225, 2.144, 2.885, .583, 'light:#fff8dc')
    m.text('C A N T O N    I L L I N O I S', 1.079, 20.216, 1.716, 1.748, .096, PALE)
    # Port wall with a gap into the lobby on the right.
    b(-.817, 4.033, 1.89, 6.465, .221, 3.78, '#4f2941')
    m.block(-.817, 4.033, 6.465, .221)
    for x in (-1.19, 0, 1.19):
        b(x, 4.164, 2.46, .715, .095, .527, '#917575')
        b(x, 4.223, 2.46, .625, .036, .466, INK)
    m.beam((0, 4.236, 2.46), (0, 4.317, 2.46), .114, BULB, 16)
    b(3.213, 4.033, 3.17, 1.653, .22, 1.22, '#4f2941')
    b(3.213, 4.165, 2.859, .828, .08, .315, JADE)
    m.text('LOBBY', 3.213, 4.216, 2.859, .594, .184, BULB, pi)
    m.text('GARDEN  1915', -2.968, 4.179, 1.619, 1.353, .165, GOLD, pi)
    b(-2.936, 1.992, .545, 2.145, 2.178, 1.085, RED)
    b(-2.936, 1.992, 1.13, 2.193, 2.215, .097, PALE)
    m.block(-2.936, 1.992, 2.193, 2.215)
    for i in range(6):
        x = -2.657+(i % 2)*.269
        y = 1.436+(i//2)*.43
        m.cyl(x, y, 1.338, .124, .313, '#d64439', 10)
        m.cyl(x, y, 1.394, .127, .078, PALE, 10)
        m.cyl(x, y, 1.512, .117, .082, BULB)
    m.text('MAJESTIC', -.087, 3.882, 2.781, 3.021, .458, BULB)
    for x in (-2.37, -.553, 1.31, 3.093):
        m.pendant(x, 2, 2.81)
    m.spot(0, 4.25, 'Inspect the projector',
           'Three ports overlook Cinema 2. The center one frames a view straight down the aisle.', 'projector')
    m.spot(-2.966, 4.21, 'Read the plaque',
           'The Garden Theatre opened on North Main in December 1915. Flowers and caged songbirds decorated the opening.')
    m.spot(0, 20.26, 'Inspect the title card',
           'The Garden added a second auditorium in 1984. This fictional sunset over Jones Park was drawn for the game.')
    m.spot(-1.87, 2, 'Pick up popcorn',
           'After the Garden closed in January 2015, Canton waited over three years for its return as the Majestic in April 2018.', 'bell')
    return m.finish()


def clock(m, x, y, z, h, minute):
    """Brass-faced wall clock pointing toward the entrance."""
    for inset, r, color in ((0, .44, TRIM), (.038, .399, GOLD), (.079, .363, PALE)):
        m.beam((x, y-inset, z), (x, y-.052-inset, z), r, color, 24)
    def hand(a, r, offset):
        return x+r*sin(a), y-offset, z+r*cos(a)
    for k in range(12):
        m.beam(hand(k*pi/6, .286, .14), hand(k*pi/6, .343, .14), .013, TRIM, 4)
    for t, r, offset in (((h+minute/60)/12, .196, .151), (minute/60, .285, .168)):
        m.beam(hand(t*tau, -.035, offset), hand(t*tau, r, offset), .022, INK, 6)


def depot():
    """Ticket wicket separating the two former waiting rooms."""
    m = Room('depot', 'Historic Depot', '50 N Fourth Ave', 31.3, 10.8, 4.115,
             [door(486.1, 6.725, pi/2, 0, 0, 0, 1.32, 0),
              door(502.5, 12.12, -pi/2, -5.395, 10.8, -5.395, 9.54, pi),
              door(502.5, 1.97, -pi/2, 4.755, 10.8, 4.755, 9.54, pi)])
    m.shell('#a6503f', '#f0d8b3', '#e7e2d7')
    b = m.box
    for i, col in enumerate((PALE, JADE, PALE)):
        for s in BOTH:
            b(0, 5.4+s*(4.99-.102*i), .01, 30.52-.202*i, .101, .019, col)
            b(s*(15.205-.102*i), 5.4, .01, .101, 10.076-.205*i, .019, col)
    for x in (-12, -8, -4, 0, 4, 8, 12):
        for y in (2.231, 7.32):
            m.pendant(x, y, 3.207, .337, shade=PALE)
    for s in BOTH:
        # Casements on the waiting room walls with oak sill and shaded upper panes.
        for y, direction in ((0, 1), (10.8, -1)):
            for i in range(3):
                x = s*(8.1+i*2.737)
                b(x, y+direction*.069, 2.124, 1.681, .12, 2.317, OAK)
                b(x, y+direction*.134, 2.124, 1.504, .072, 2.113, GLASS)
                b(x, y+direction*.177, 2.907, 1.504, .072, .555, PALE)
                b(x, y+direction*.173, 2.124, .064, .079, 2.139, OAK)
                b(x, y+direction*.195, 2.124, 1.596, .077, .08, OAK)
                b(x, y+direction*.188, .969, 1.781, .284, .11, OAK)
        for center, depth in ((.664, 1.328), (7.59, 6.42)):
            b(2.526*s, center, 2.058, .234, depth, 4.115, PALE)
            b(2.526*s, center, .659, .279, depth, 1.317, '#adc2b2')
            b(2.526*s, center, 1.365, .345, depth, .127, OAK)
            m.block(2.526*s, center, .345, depth)
        b(2.526*s, 2.821, 3.433, .243, 3.2, 1.361, OAK)
        for y in (1.34, 4.376):
            b(2.526*s, y, 1.374, .351, .183, 2.751, TRIM)
    # Oak wicket, served by a three-inch clearance beneath the grille.
    b(0, 5.097, 2.062, 4.835, .562, 4.115, '#d5b687')
    b(0, 4.781, .533, 4.823, .226, 1.065, OAK)
    b(0, 4.761, 1.831, 2.147, .273, 1.632, TRIM)
    b(0, 4.611, 1.804, 1.82, .048, 1.37, INK)
    b(0, 4.559, 1.026, 2.407, .566, .109, MAPLE)
    for i in range(-10, 11):
        b(i*.084, 4.506, 1.834, .026, .033, 1.355, GOLD)
    for i in range(5):
        b(0, 4.47, 1.317+.265*i, 1.82, .026, .021, GOLD)
    b(0, 4.748, 2.871, 2.072, .188, .453, JADE)
    m.text('TICKETS', 0, 4.643, 2.866, 1.436, .245, BULB)
    # Hexagonal field tile with perimeter inlays.
    tile_r = .128
    tile_dx = tile_r*3**.5
    for j in range(52):
        y = .505+j*tile_r*1.5
        for i in range(133):
            x = (i-66+(j % 2)*.5)*tile_dx
            m.face([(x+tile_r*.979*cos(k*pi/3+pi/6), y+tile_r*.979*sin(k*pi/3+pi/6), .005)
                    for k in range(6)], '#ab5744' if (i+3*j)%7 else '#a35040')
    # Oak panels and an illustrated schedule flank the grille.
    for sign in BOTH:
        x = sign*1.727
        b(x, 4.747, 1.939, .813, .171, 1.275, TRIM)
        b(x, 4.647, 1.939, .741, .055, 1.196, PALE)
        m.text('ARRIVALS' if sign < 0 else 'DEPARTURES', x, 4.589, 2.38, .595, .076, JADE)
        for j in range(8):
            z = 2.241-.101*j
            b(x-.085, 4.593, z, .323+.073*((j+1)%3), .017, .03, TRIM)
            b(x+.241, 4.593, z, .103, .017, .03, RED)
        for j in range(3):
            x = sign*(.388+j*.78)
            b(x, 4.638, .478, .687, .067, .717, TRIM)
            b(x, 4.584, .478, .611, .08, .633, OAK)
    m.block(0, 7.518, 4.887, 6.475)
    # Council chamber on the left with horseshoe desk and short microphones.
    for x, y, w, d in [(-10.02, 7.569, 6.14, .88), (-12.668, 5.725, .84, 2.983),
                       (-7.372, 5.725, .84, 2.983)]:
        m.block(x, y, w, d)
        b(x, y, .5, w-.044, d-.044, 1, OAK)
        b(x, y, 1.048, w, d, .096, MAPLE)
    for i in range(6):
        x = -12.495+i*.989
        b(x, 7.084, .551, .814, .063, .77, TRIM)
        b(x, 7.045, .551, .731, .051, .669, OAK)
        m.beam((x, 7.466, 1.097), (x, 7.532, 1.41), .021, INK)
        m.beam((x, 7.532, 1.41), (x, 7.663, 1.438), .038, DARK)
    for y in (1.617, 2.827):
        m.block(-10.02, y, 5.113, .664)
        for i in range(8):
            x = -12.214+i*.631
            b(x, y, .229, .317, .357, .457, INK)
            b(x, y, .466, .54, .492, .116, DARK)
            b(x, y-.221, .717, .54, .118, .558, DARK)
    m.text('CITY OF CANTON', -10.02, 10.74, 2.531, 5.42, .433, TRIM)
    # A miniature locomotive on a blue-skirted display table.
    m.block(9.711, 5.038, 4.175, 1.259)
    b(9.711, 5.038, .422, 4.175, 1.259, .844, '#284168')
    b(9.711, 5.038, .867, 4.201, 1.282, .052, OAK)
    for s in BOTH:
        b(9.711, 5.038+s*.227, .929, 4.16, .046, .075, GOLD)
    for i in range(14):
        b(7.813+i*.292, 5.038, .908, .116, .745, .023, TRIM)
    for i in range(6):
        x = 8.271+i*.495
        m.beam((x, 4.773, 1.133), (x, 5.305, 1.133), .174, DARK, 12)
        m.beam((x, 4.762, 1.133), (x, 4.768, 1.133), .127, RED, 12)
    b(9.573, 5.038, 1.348, 3.424, .624, .144, RED)
    b(8.344, 5.038, 1.723, .755, .582, .733, TRIM)
    b(8.344, 4.738, 1.844, .487, .031, .318, GLASS)
    b(8.344, 5.038, 2.132, .924, .793, .094, INK)
    m.beam((8.719, 5.038, 1.586), (11.091, 5.038, 1.586), .256, INK, 16)
    m.cyl(10.764, 5.038, 2.018, .127, .479, DARK)
    m.cyl(10.764, 5.038, 2.276, .193, .122, GOLD)
    clock(m, 6.418, 10.786, 2.534, 10, 33)
    m.spot(0, 4.409, 'Examine the wicket',
           'During World War I, Edith Quick sold tickets here. A three-inch opening let travelers slide coins across the oak counter.', 'bell')
    m.spot(-9.973, 7.112, 'Inspect the council desk',
           'The former north waiting room became the City Council chamber. The city added new oak furniture in 2025.')
    m.spot(9.681, 4.467, 'Sound the train whistle',
           'The depot opened in September 1914. Passenger trains stopped calling here in 1961.', 'train')
    m.spot(6.414, 10.713, 'Check the time',
           'The hands point to 10:33 in the morning, one of the arrival times Edith Quick remembered.')
    return m.finish()


def rosette(m, x, y, z, r, angle=0):
    """A geometric rosette of alternating warm and cool petals."""
    palette = ('light:#488091', 'light:#dc924b', 'light:#7f6193', 'light:#973b44')
    def point(radius, a, layer=.03):
        return (x+r*radius*cos(a)*cos(angle)+layer*sin(angle),
                y+r*radius*cos(a)*sin(angle)-layer*cos(angle),
                z+r*radius*sin(a))
    for j in range(16):
        a, a2 = j*tau/16, (j+1)*tau/16
        m.face([point(0, 0, 0), point(1.02, a, 0), point(1.02, a2, 0)], TRIM)
        for inner, outer, col in [(.22, .652, palette[j % 4]), (.674, .919, palette[(j+1) % 4])]:
            m.face([point(inner, a+.019), point(outer, a+.019), point(outer, a2-.019),
                    point(inner, a2-.019)], col)
        m.face([point(.925, a), point(1, a), point(1, a2), point(.925, a2)], GOLD)
        m.face([point(0, 0), point(.2, a), point(.2, a2)], BULB)


def rug(m, x, y, width, depth, color):
    for i, c in enumerate((TRIM, MAPLE, color, GOLD, color)):
        m.box(x, y, .011+i*.004, width-i*.123, depth-i*.123, .004, c)


def parlin():
    """Period interpretation, circa 1900. The historic building is on East Chestnut."""
    m = Room('parlin', 'Historic Parlin Library', '210 E Chestnut St', 21.1, 9.2, 4.9,
             [door(271.48, 60.15, pi, 0, 0, 0, 1.38, 0)])
    m.shell('wood:#a7764d', '#ead0a0', '#d8b883')
    b, c = m.box, m.cyl
    rng = Random(1894)
    plank_floor(m, 'wood:#af7b52', 'wood:#9c6740')
    rug(m, 0, 3.929, 3.336, 7.684, '#8e3331')
    for i in range(-3, 4):
        b(i*3, 4.6, 4.744, .252, 9.2, .315, TRIM)
    for side in BOTH:
        x = side*3.291
        for y in (.285, 4.555, 8.825):
            c(x, y, 1.34, .156, 2.68, OAK, 10)
            for z, r, h, color in ((.234, .268, .467, TRIM), (.524, .216, .137, MAPLE),
                                    (2.481, .221, .094, GOLD), (2.656, .295, .235, TRIM)):
                c(x, y, z, r, h, color)
            m.block(x, y, .537, .537)
        for y in (2.42, 6.69):
            for i in range(15):
                def edge(k):
                    return (x, y+2.135*cos(pi*k/15), 2.65+1.642*sin(pi*k/15))
                a, q = edge(i), edge(i+1)
                m.face([a, q, (x, q[1], 4.84), (x, a[1], 4.84)], '#c79560')
                m.beam(a, q, .139, TRIM, 6)
            b(x, y, 4.441, .317, 4.269, .19, OAK)
        # Six triptych transoms on the north-facing wall.
        for j in range(-1, 2):
            sx = side*6.91+j*1.93
            b(sx, .042, 2.385, 1.537, .137, 3.183, OAK)
            b(sx, .13, 1.906, 1.314, .085, 2.183, GLASS)
            b(sx, .175, 1.899, .074, .094, 2.21, TRIM)
            b(sx, .181, 1.899, 1.352, .074, .088, TRIM)
            rosette(m, sx, .149, 3.466, .483, pi)
        # Stacks and uneven book spines on the rear wall.
        volumes = ('#334958', '#803637', '#965a36', '#793a3a', '#3d5146', '#483347')
        for j in range(3):
            sx = side*(4.709+j*2.123)
            m.block(sx, 8.913, 2.086, .573)
            b(sx, 8.979, 1.444, 2.086, .414, 2.883, TRIM)
            for tier in range(6):
                z = .202+tier*.429
                b(sx, 8.882, z, 2.086, .603, .065, MAPLE)
                for i in range(15):
                    st = sx-.899+i*.128
                    h = rng.uniform(.235, .381)
                    b(st, 8.694, z+.034+h/2, .119, .177, h, rng.choice(volumes))
                    if (tier+i) % 4 == 0:
                        b(st, 8.598, z+.085, .113, .019, .027, GOLD)
        x = side*6.91
        rug(m, x, 4.385, 4.723, 3.593, JADE)
        b(x, 4.385, .806, 3.27, 1.15, .134, OAK)
        m.block(x, 4.385, 3.283, 2.321)
        for s in BOTH:
            for t in BOTH:
                c(x+1.425*s, 4.385+.397*t, .397, .093, .781, TRIM)
                b(x+.711*s, 4.385+.856*t, .279, .367, .393, .488, OAK)
                b(x+.711*s, 4.385+1.05*t, .749, .459, .135, .628, OAK)
            b(x+.713*s, 4.281, .886, .419, .31, .033, PALE)
        c(x, 4.385, 1.165, .037, .583, GOLD)
        c(x, 4.385, .902, .147, .053, GOLD)
        c(x, 4.385, 1.431, .218, .235, JADE, 12)
        c(x, 4.385, 1.316, .174, .041, BULB, 12)
        for y in (2.775, 6.415):
            m.pendant(x, y, 3.125, .282, shade=MAPLE)
    # Circular glass above the circulation desk and an illustrated ledger.
    rosette(m, 0, 9.103, 2.996, 1.497)
    m.text('PARLIN  LIBRARY', 0, 9.022, 1.124, 3.049, .264, TRIM)
    b(0, 6.182, .528, 3.677, 1.101, 1.04, OAK)
    b(0, 6.182, 1.07, 3.803, 1.142, .113, TRIM)
    m.block(0, 6.182, 3.803, 1.142)
    for i in range(5):
        x = (i-2)*.727
        b(x, 5.606, .537, .617, .047, .74, TRIM)
        b(x, 5.571, .537, .551, .037, .672, MAPLE)
    b(0, 5.986, 1.155, .666, .419, .069, RED)
    for s in BOTH:
        b(s*.154, 5.986, 1.196, .295, .393, .027, PALE)
        for i in range(7):
            b(s*.154, 5.852+i*.044, 1.214, .209, .009, .007, TRIM)
    for x in (-2.25, 2.25):
        m.pendant(x, 5.832, 3.111, .289, shade=GOLD)
    m.spot(0, 5.707, 'Open the ledger',
           'Josephine Resor directed the old library from 1894 through 1928. The 1896 report describes a collection of 2,800 books.')
    m.spot(0, 9.053, 'Study the glass',
           'Seven panels traveled to the newer library. The rosettes here are original designs inspired by those survivors.')
    m.spot(-6.91, 4.385, 'Read the lending rules',
           'The early library offered free borrowing to Canton residents older than eleven. Readers from elsewhere paid two dollars a year.')
    m.spot(6.91, 4.385, 'Inspect the lamp',
           'The Parlin family funded both gas and electric lights. Readers could stay until half past nine.', 'bell')
    return m.finish()


def wesley():
    """Sanctuary and musical instruments. The interior plan is conjectural."""
    m = Room('wesley', 'Wesley United Methodist', '120 N Avenue A', 24, 25.8, 14.65,
             [door(-176.59, 89.15, 0, 10, 0, 9.45, 1.9, -.65),
              door(-167.95, 97.99, -pi/2, 12, 3.4, 10.4, 3.4, -1.21)])
    m.shell('wood:#9a673e', '#f3dec0', '#996841')
    b = m.box
    plank_floor(m, 'wood:#996438', 'wood:#a37041', width=.265)
    rug(m, 0, 11.294, 3.071, 20.881, '#783338')
    for s in BOTH:
        # Vault, beams, and round-headed sashes.
        m.face([(0, 0, 14.55), (s*12, 0, 7.416), (s*12, 25.8, 7.416), (0, 25.8, 14.55)], OAK)
        for i in range(6):
            y = 1.605+i*4.527
            m.beam((0, y, 14.361), (s*12, y, 7.224), .243, TRIM, 6)
            m.beam((s*11.94, y, 5.731), (s*7.524, y, 9.723), .132, TRIM)
            b(s*11.808, y, 3.775, .404, .401, 7.55, OAK)
            m.pendant(s*5.12, y, 5.125, .486, top=11.37, shade=GOLD)
            if i == 0:
                continue
            x, yy = s*11.96, y-2.25
            b(x, yy, 3.225, .227, 2.616, 4.349, TRIM)
            for j in range(3):
                b(s*11.82, yy+(j-1)*.813, 2.949, .117, .738, 3.365,
                  ('light:#617c91', 'light:#deb76e', 'light:#755471')[j])
            for j in range(5):
                b(s*11.744, yy, 1.705+j*.622, .077, 2.56, .052, TRIM)
            rosette(m, s*11.763, yy, 5.548, 1.251, -s*pi/2)
        # Continuous pews separated by a cross aisle.
        for row in range(12):
            y = 4.619+row*1.152+(1.533 if row >= 5 else 0)
            x = s*5.345
            m.block(x, y, 7.261, .693)
            b(x, y, .412, 7.171, .562, .119, OAK)
            b(x, y+.045, .493, 7.105, .41, .085, '#7e3333')
            b(x, y-.244, .743, 7.137, .122, .716, OAK)
            b(x, y-.244, 1.084, 7.193, .156, .089, TRIM)
            for k in range(5):
                b(x+(k-2)*1.794, y, .358, .09, .663, .716, TRIM)
            if row == 4:
                b(s*1.949, y-.241, 1.144, .323, .237, .071, JADE)
                b(s*1.949, y-.241, 1.181, .271, .181, .015, PALE)
        # Two banks of organ pipes in dark oak cases.
        x = s*6.71
        b(x, 24.789, 3.541, 5.451, 1.871, 7.082, TRIM)
        for j in range(19):
            xx = x+(j-9)*.266
            h = 3.321+.419*abs(j-9)
            m.cyl(xx, 23.691, 1.593+h/2, .126, h, 'metal:#c6bba3', 10)
            m.cyl(xx, 23.691, 1.991, .131, .09, GOLD, 10)
            b(xx, 23.563, 2.274, .117, .011, .169, INK)
        b(x, 23.712, .832, 5.684, .589, 1.664, OAK)
    b(0, 23.241, .268, 23.972, 5.112, .534, 'wood:#814830')
    b(0, 22.911, .107, 24, 5.417, .212, 'wood:#9e6a48')
    m.block(0, 22.911, 24, 5.417)
    rosette(m, 0, 25.63, 7.24, 3.151)
    b(0, 24.178, 3.207, .279, .3, 5.426, GOLD)
    b(0, 24.178, 4.395, 2.705, .3, .274, GOLD)
    b(0, 21.563, 1.124, 1.143, .868, 1.182, OAK)
    b(0, 21.563, 1.803, 1.276, .916, .177, TRIM)
    b(0, 21.111, 1.207, .741, .051, .979, '#695087')
    # Play console and bell table.
    for x in (-9.51, 9.51):
        b(x, 20.043, .482, 2.729, .835, .96, OAK)
        b(x, 20.043, 1, 2.778, .921, .089, TRIM if x < 0 else JADE)
        m.block(x, 20.043, 2.778, .921)
    for i in range(36):
        x = -10.689+i*.067
        b(x, 19.869, 1.087, .064, .387, .079, PALE)
        if i % 7 not in (2, 6):
            b(x+.033, 19.957, 1.143, .037, .215, .062, INK)
    for j in range(8):
        x = 8.436+j*.302
        r = .12-j*.006
        m.cyl(x, 19.994, 1.104, r, .115, GOLD, 10)
        m.cyl(x, 19.994, 1.194, r*.74, .081, GOLD, 10)
        m.cyl(x, 19.994, 1.298, .025, .136, TRIM)
    m.spot(-1.949, 9.041, 'Open the hymnal',
           'Hymns, voices and handbells all feature in Wesley’s traditional services.')
    m.spot(-9.514, 19.585, 'Play the organ',
           'In 1929, an electrical connection linked the keyboard to eighteen Deagan tubular bells in the tower.', 'organ')
    m.spot(9.514, 19.585, 'Ring a handbell',
           'The bell choir plays handbells. The tower once sounded with a separate set of long tubes.', 'bell')
    m.spot(0, 20.205, 'Read the history',
           'The congregation dates to 1824. It built a new church at this corner in 1895.')
    return m.finish()


def harvester():
    """Ground-floor public area with a light well facing the upper galleries."""
    m = Room('harvester', 'Canton Harvester Inn', '150 N Main St', 12.8, 23.72, 14.52,
             [door(-55.22, 172.25, pi, 0, 0, .38, 1.49, -.413)])
    m.shell('wood:#ac7753', '#dbc59d', '#f3dbad', OAK)
    b, c = m.box, m.cyl
    ax, ay = 1.08, 18.48
    plank_floor(m, 'wood:#b48260', 'wood:#a97553')
    rug(m, .323, 7.427, 2.51, 14.211, JADE)
    rug(m, ax, ay, 5.636, 6.715, '#2a6156')
    b(0, 6.063, 3.658, 12.8, 12.129, .242, '#f3dbad')
    for side in BOTH:
        b(side*6.341, 11.86, .533, .131, 23.72, 1.064, OAK)
        b(side*6.291, 11.86, 1.072, .171, 23.72, .096, MAPLE)
        for y in (1.98, 5.68, 10.085):
            m.pendant(side*2.168, y, 2.756, .253, top=3.56, shade='#e2c287')
    # Front desk with brass bell, key cabinet, check-in ledger and cookie plate.
    b(-3.766, 4.652, .495, 3.461, 1.038, .99, OAK)
    b(-3.766, 4.652, 1.042, 3.61, 1.173, .108, TRIM)
    m.block(-3.766, 4.652, 3.61, 1.173)
    for i in range(4):
        x = -5.041+i*.853
        b(x, 4.086, .523, .752, .103, .769, MAPLE)
        b(x, 4.024, .523, .67, .054, .686, TRIM)
    b(-4.974, 4.401, 1.129, .505, .422, .057, PALE)
    for z, r, h, col in [(1.118, .124, .037, TRIM), (1.164, .095, .066, GOLD),
                         (1.212, .073, .039, GOLD), (1.248, .021, .039, GOLD)]:
        c(-2.452, 4.348, z, r, h, col, 12)
    c(-3.201, 4.487, 1.116, .204, .024, PALE, 12)
    for i in range(3):
        c(-3.201+.097*cos(i*tau/3), 4.487+.097*sin(i*tau/3), 1.142, .071, .026, MAPLE)
    b(-4.291, 6.528, 1.798, 4.212, .231, 3.567, JADE)
    m.block(-4.291, 6.528, 4.212, .231)
    m.text('HARVESTER', -4.291, 6.388, 2.584, 2.895, .396, GOLD)
    m.text('C A N T O N   I L', -4.291, 6.388, 2.146, 1.612, .14, PALE)
    for i in range(8):
        for j in range(4):
            x, z = -5.547+i*.359, .757+j*.307
            b(x, 6.364, z, .328, .151, .27, OAK)
            b(x, 6.276, z, .109, .028, .043, GOLD)
    # Reading nook and an original sepia factory elevation facing the runner.
    for x, y, finish in ((3.852, 4.21, '#537259'), (4.171, 6.837, '#815341'),
                         (-4.319, 8.508, '#527062'), (-4.319, 11.98, '#784532')):
        m.block(x, y, 1.729, .941)
        b(x, y, .214, 1.71, .932, .316, TRIM)
        b(x, y-.083, .396, 1.587, .744, .254, finish)
        b(x, y+.369, .711, 1.71, .241, .674, finish)
        for s in BOTH:
            b(x+s*.761, y, .623, .212, .871, .256, finish)
            b(x+s*.361, y+.171, .789, .546, .226, .494, '#dec299')
    b(-4.107, 10.269, .575, 1.396, .835, .078, OAK)
    c(-4.107, 10.269, .282, .141, .569, TRIM)
    b(-4.107, 10.269, .661, .542, .41, .087, '#533326')
    b(-4.107, 10.269, .71, .43, .333, .009, PALE)
    m.block(-4.107, 10.269, 1.396, .835)
    b(6.287, 9.612, 2.089, .157, 3.943, 1.837, TRIM)
    b(6.197, 9.612, 2.089, .047, 3.712, 1.663, '#dfc491')
    for i in range(3):
        y = 8.343+1.027*i
        b(6.149, y, 1.819, .066, 1.035, .738, '#976745')
        b(6.122, y+.283, 2.34, .077, .159, 1.011, '#774938')
        for j in range(4):
            b(6.09, y-.343+j*.217, 1.82, .021, .122, .418, '#4a3525')
    m.text('CANTON WORKS', 6.06, 9.612, 1.365, 2.341, .141, TRIM, -pi/2)
    # Three galleries around the daylight opening, with decorative guest doors.
    for level in (1, 2, 3):
        z = 3.577*level
        for s in BOTH:
            x = ax+s*3.176
            w = 6.4-s*x
            b(x+s*w/2, ay, z, w, 10.48, .282, OAK)
            y = ay+s*3.844
            depth = 5.235-3.844
            b(ax, y+s*depth/2, z, 6.352, depth, .282, OAK)
            for h, r in ((.264, .062), (1.177, .096)):
                b(x, ay, z+h, r, 7.73, r, MAPLE)
                b(ax, y, z+h, 6.352, r, r, MAPLE)
            for i in range(26):
                b(x, ay+(i-12.5)*.296, z+.698, .043, .043, 1.021, TRIM)
                b(ax+(i-12.5)*.245, y, z+.698, .043, .043, 1.021, TRIM)
            for j in range(3):
                sy = 15.077+j*3.28
                b(s*6.325, sy, z+1.316, .159, 1.243, 2.401, TRIM)
                b(s*6.21, sy, z+1.301, .107, 1.086, 2.277, MAPLE)
                b(s*6.108, sy-.371, z+1.19, .117, .078, .196, GOLD)
                b(s*6.137, sy+.891, z+1.98, .206, .214, .533, BULB)
        b(0, 12.743, z+1.788, 12.781, 1.116, 3.576, '#d6b483')
    b(ax, ay, 14.409, 6.788, 8.234, .148, 'light:#c6e3ef')
    for i in range(-3, 4):
        b(ax+i*1.089, ay, 14.286, .113, 8.228, .151, TRIM)
        b(ax, ay+i*1.303, 14.286, 6.789, .107, .156, TRIM)
    for sx in BOTH:
        for sy in BOTH:
            x, y = ax+sx*3.176, ay+sy*3.844
            b(x, y, 7.156, .236, .236, 14.311, OAK)
            b(x, y, .249, .414, .414, .498, TRIM)
            m.block(x, y, .414, .414)
    # A brass lift at the far end of the light well and decorative room panels.
    for x in (-3.132, 1.08, 4.782):
        b(x, 23.492, 1.422, 2.173, .23, 2.825, TRIM)
        if x == ax:
            for side in BOTH:
                b(x+side*.476, 23.343, 1.346, .924, .139, 2.635, 'metal:#b29766')
                b(x+side*.476, 23.254, 1.348, .818, .041, 2.533, 'metal:#ad8952')
            b(x, 23.391, 3.011, 1.227, .172, .348, TRIM)
            m.text('LIFT', x, 23.296, 3.011, .644, .187, GOLD)
        else:
            b(x, 23.338, 1.422, 1.991, .151, 2.618, MAPLE)
            b(x, 23.247, 1.708, 1.767, .064, 1.278, TRIM)
            b(x, 23.192, 1.708, 1.587, .064, 1.12, '#e4c78c')
            # Original silhouette of a bandstand and mature shade trees.
            for k in range(5):
                b(x-.309+k*.156, 23.131, 1.584, .029, .021, .465, TRIM)
            m.face([(x-.429,23.12,1.833),(x+.429,23.12,1.833),(x,23.12,2.055)], TRIM)
            for s in BOTH:
                b(x+.593*s, 23.122, 1.576, .032, .021, .538, '#936542')
                m.beam((x+.593*s, 23.117, 1.698), (x+.593*s, 23.079, 1.698), .168, '#87613c', 9)
    m.block(0, 23.42, 12.8, .75)
    for level in range(1,4):
        z = level*3.577
        for x in (-3.132, 1.08, 4.782):
            b(x, 23.534, z+1.316, 1.252, .176, 2.406, TRIM)
            b(x, 23.417, z+1.301, 1.089, .101, 2.273, MAPLE)
            b(x+.381, 23.336, z+1.182, .09, .072, .19, GOLD)
            b(x-.897, 23.355, z+1.923, .214, .184, .466, BULB)
    # Breakfast sideboard.
    m.block(5.818, 19.471, .953, 3.691)
    b(5.818, 19.471, .474, .953, 3.691, .947, OAK)
    b(5.818, 19.471, .984, .981, 3.713, .097, TRIM)
    for j in range(2):
        y = 19.775+j*.659
        c(5.893, y, 1.381, .225, .696, 'metal:#a3abb0', 16)
        c(5.893, y, 1.717, .24, .072, INK, 16)
        b(5.614, y, 1.363, .19, .07, .09, DARK)
    for j in range(7):
        c(5.619, 18.191+j*.183, 1.108, .067, .149, PALE)
    m.spot(-2.452, 4.179, 'Ring the desk bell',
           'The 32-room inn opened in 2011. Its exterior borrows details from the 1880s.', 'bell')
    m.spot(-3.421, 10.269, 'Open the album',
           'William Cook grew up in Canton. His local projects included this inn and the Randolph Building.')
    m.spot(6.091, 9.612, 'Study Canton Works',
           'International Harvester purchased Parlin & Orendorff in 1919. The Canton Works plant closed in 1983.')
    m.spot(ax, ay, 'Look up at the galleries',
           'The inn faces inward. From under the skylight you can see all four levels of the atrium.')
    m.spot(5.413, 19.471, 'Pour coffee',
           'The Spoon River Scenic Drive winds through Fulton County. The inn offers breakfast before the drive.', 'cup')
    return m.finish()


def cockpit():
    """Alternate driver view for the same fastback, with a clear windshield.

    Eye point (-.35, -.23, 1.21). The dial needles are decorative. The HUD
    carries the actual speed so the static mesh has no numerical readout.
    """
    m = Mesh('Cockpit')
    b, f, beam = m.box, m.face, m.beam
    paint, leather, trim = 'metal:#ad4733', '#262532', 'metal:#55545c'
    silver, gauge = 'metal:#b4b6b8', 'light:#f2d7aa'
    # Hood, dual inlaid graphite stripes and the lower windscreen surround.
    for s in BOTH:
        hood = [(.688, .859, .828), (1.36, .831, .859), (1.98, .799, .788), (2.181, .693, .686)]
        for (y,w,z), (y2,w2,z2) in zip(hood,hood[1:]):
            f([(0,y,z+.021), (s*w,y,z), (s*w2,y2,z2), (0,y2,z2+.021)], paint)
            f([(s*.043,y,z+.024), (s*.14,y,z+.021),
               (s*.14,y2,z2+.021), (s*.043,y2,z2+.024)], trim)
        # Outside mirrors, windshield seals and front pillars.
        beam((s*.771,.798,.856), (s*.937,.719,.95), .035, INK)
        b(s*.964,.713,.986,.192,.142,.111,paint)
        b(s*.964,.635,.986,.171,.018,.096,'glass:#748898')
        beam((s*.808,.989,.842), (s*.693,.098,1.43), .055, INK)
        beam((s*.77,.954,.832), (s*.663,.093,1.414), .038, '#514850')
        beam((s*.791,.912,.846), (s*.713,.091,1.41), .021, paint)
        b(s*.807, -.067, .609, .148, 1.937, .518, leather)
        b(s*.739, -.067, .795, .031, 1.937, .049, TRIM)
        b(s*.746, -.067, .852, .051, 1.937, .024, silver)
        b(s*.712, -.787, 1.103, .086, .095, .542, INK)
    b(0,-.423,1.446,1.436,1.028,.073,leather)
    b(0,.106,1.417,1.399,.081,.079,INK)
    b(.11,.397,1.389,.316,.047,.096,INK)
    b(.11,.366,1.389,.296,.017,.078,'glass:#71939d')
    beam((.11,.409,1.43),(.11,.16,1.451),.018,trim)
    # Dashboard and hood over the instrument binnacle.
    b(0, .709, .764, 1.584, .525, .374, leather)
    b(0, .476, .879, 1.567, .074, .052, TRIM)
    b(0, .454, .912, 1.531, .028, .009, silver)
    b(-.35, .576, .933, .452, .281, .186, INK)
    b(-.35, .529, 1.027, .441, .218, .019, trim)
    b(-.35, .436, 1.037, .412, .046, .009, leather)
    for x in (-.672,-.028,.101,.647):
        b(x, .466, .931, .104, .081, .071, INK)
        for j in range(4):
            b(x,.421,.911+j*.014,.091,.008,.004,trim)
    for i in range(13):
        b(-.624+i*.104,.879,.958,.076,.023,.013,INK)
    # Twin instrument cluster and radial ticks.
    for x in (-.45,-.25):
        for y,r,col in [(.429,.086,silver),(.423,.079,INK)]:
            beam((x,y,.937), (x,y-.008,.937), r, col, 24)
        def dial(a, radius):
            return x+radius*sin(a), .411, .937+radius*cos(a)
        for j in range(23):
            a = (j-11)*.211
            beam(dial(a,.054 if j%2==0 else .063), dial(a,.071), .0021,
                 gauge if j<20 else 'light:#dc5131', 4)
        beam(dial(0,0), dial(-1.25 if x<-.35 else -2.2,.058), .0027,'light:#ec5c3a')
        beam((x,.409,.937), (x,.394,.937), .012, silver, 10)
    # Three-spoke wheel with a pierced satin-metal rim and central horn pad.
    def rim(t, radius=.181):
        return -.35+radius*sin(t), .247+radius*cos(t)*.311, .786+radius*cos(t)*.951
    for j in range(36):
        beam(rim(tau*j/36), rim(tau*(j+1)/36), .0165, leather, 8)
    for a in (-1.449,1.449,pi):
        f([rim(a-.13), rim(a+.13), rim(a+.472,.048), rim(a-.472,.048)], trim)
        beam(rim(a-.125), rim(a-.439,.049), .004, silver)
        beam(rim(a+.125), rim(a+.439,.049), .004, silver)
    beam((-.35,.441,.718),(-.35,.19,.804),.062,INK,16)
    beam((-.35,.209,.799),(-.35,.182,.808),.038,trim,16)
    m.text('MC',-.35,.172,.808,.042,.018,gauge)
    # Passenger seat, dash badge and compact radio.
    b(.36,-.289,.438,.519,.615,.172,leather)
    b(.36,-.607,.786,.507,.176,.685,leather)
    b(.36,-.616,1.17,.357,.137,.187,INK)
    b(.062,.432,.816,.217,.082,.086,INK)
    b(.062,.379,.816,.119,.024,.035,'light:#a97b41')
    for x in (-.011,.135):
        beam((x,.388,.816),(x,.355,.816),.017,silver,10)
    m.text('LAND',.41,.425,.841,.129,.029,silver)
    m.finish()


def build():
    venues = [cup(), majestic(), depot(), parlin(), harvester(), wesley()]
    car()
    cockpit()
    source = Path(__file__).resolve().parents[1] / 'cities' / 'canton' / 'rooms.json'
    source.write_text(json.dumps(venues, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
