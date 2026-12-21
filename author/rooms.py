"""Blender sources for the exterior fastback and its driver-view counterpart.

The existing module name keeps the parked-vehicle library and scene paths stable.
No building interiors are generated here.
"""
from math import cos, sin, pi, tau

from kit import Mesh

TRIM = 'wood:#533629'
INK = '#171a23'
BOTH = (-1, 1)


def car(m=None, color='#ad4733', parked=False, pickup=False):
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
    if pickup:
        # Short cab with a nearly upright rear window and a separate load bed.
        canopy = [roofring(-.721, 1.16, .83, .778), roofring(-.71, 1.12, .824, .917),
                  roofring(-.677, .592, .747, 1.602), roofring(-.623, .528, .691, 1.67)]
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
            wheel(.705, .92, .334, rubber, 14 if parked else 28)
            wheel(.918, .924, .227, chrome, 8 if parked else 24)
            if parked:
                # Stamped five-spoke rim and an arch liner. Flat inset faces
                # avoid dozens of tiny nearly coincident cylinder walls.
                def hub(a, radius, thickness=.926):
                    return (s*thickness, y+cos(a)*radius, .334+sin(a)*radius)
                f([hub(j*tau/10,.19) for j in range(10)],trim)
                for j in range(5):
                    a=j*tau/5
                    f([hub(a-.69,.061,.929),hub(a-.13,.207,.929),
                       hub(a+.11,.207,.929),hub(a+.59,.061,.929)],chrome)
                f([hub(j*tau/6,.068,.931) for j in range(6)],chrome)
                for j in range(7):
                    a,beta = j*pi/7, (j+1)*pi/7
                    f([hub(a,.33,.921),hub(a,.378,.921),
                       hub(beta,.378,.921),hub(beta,.33,.921)],trim)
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
        # Recessed lamp bridge, sculpted rear valance, vents and deck lid
        # carry the player's car through the chase view at real driving scale.
        b(0,-2.19,.671,.681,.033,.045,trim)
        b(0,-2.212,.667,.257,.018,.026,chrome)
        b(0,-2.196,.24,.95,.056,.081,rubber)
        for n in range(-2,3):
            b(n*.176,-2.214,.229,.028,.031,.084,trim)
        for side in BOTH:
            b(side*.8,-2.027,.616,.081,.172,.106,trim,-.39*side)
            b(side*.811,-2.039,.62,.071,.162,.056,'light:#c9472d',-.39*side)
            for y in (-1.87,-1.796,-1.722):
                b(side*.522,y,.889,.363,.026,.025,trim)
            # Rear-window gasket follows the actual glass slope.
            m.beam((side*.696,-1.609,.868),(side*.606,-.672,1.36),.015,rubber,5)
            m.beam((side*.714,-1.597,.864),(side*.622,-.664,1.357),.01,chrome,5)
            m.beam((side*.909,-.918,.379),(side*.905,.955,.379),.018,chrome,5)
            m.beam((side*.903,-.679,.737),(side*.872,-.731,.318),.007,rubber,4)
            m.beam((side*.892,.817,.728),(side*.871,.725,.314),.007,rubber,4)
        b(0,-.638,1.359,1.17,.079,.018,trim)
        b(0,-.689,1.357,.336,.024,.02,'light:#e8412b')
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
    # Saddle-stitched leather and a brushed chrome fascia. Dash detail is
    # deliberately below the view line and remains separate from the HUD.
    for j in range(26):
        x = -.714+j*.055
        b(x,.438,.881,.031,.006,.0025,'#ca9765')
    for x in (-.45,-.25):
        for i in range(-4,5):
            a = i*.527
            px,pz = x+.048*sin(a), .937+.048*cos(a)
            b(px,.407,pz,.005,.004,.005,'light:#ca9559')
        b(x,.410,.901,.04,.004,.011,trim)
        b(x,.406,.901,.027,.002,.003,'light:#d8b078')
    for t in (.63,2.3,3.95,5.48):
        for j in range(7):
            a = t+j*.049
            beam(rim(a,.165),rim(a+.028,.165),.0017,'#bd8350',4)
    for j in range(4):
        b(.025+j*.024,.363,.813,.012,.008,.004,'light:#f0cd85')
    # Two dark wiper arms on the lower edge of the windshield.
    for x in (-.718,.012):
        beam((x,.935,.948),(x+.071,.913,.974),.012,INK,5)
        beam((x+.071,.913,.974),(x+.634,.923,.972),.009,INK,5)
    m.finish()


def build():
    car()
    cockpit()
