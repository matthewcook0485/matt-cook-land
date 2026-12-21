"""Author trees and the parked fleet. Everything visible is saved in Blender.

The city layer is a sampling of canopy positions. Height, north/east spread,
azimuth of lean, and broad colour classes follow observations where possible.
The branches, species, and ornamental planting are artistic interpretations.
"""
import json
import struct
from math import atan2, cos, floor, hypot, pi, sin, tau
from pathlib import Path
from random import Random

from land import data, ground
from life_planting import blades, shores, understory

ROOT = Path(__file__).resolve().parents[1] / 'cities' / 'canton'
VEHICLES = ('#953b34', '#98afb9', '#3b506a', '#e8dfca', '#306362', '#bc7640')
BARK = ('wood:#5a4439', 'wood:#6b5445', 'wood:#7b6552', 'wood:#52443b')
# In each palette the first two tones mark the shadowed crown. Tip colour
# varies by species, from blue-green walnut to a maple beginning to turn.
LEAVES = (
    ('475e41', '60804d', '7f9f52', 'abba65'),
    ('66683a', '889247', 'afae52', 'dba350'),
    ('395f51', '538061', '779b65', 'a4ba79'),
    ('485f3d', '6e8947', '98a651', 'c5bd62')
)

# Six retained centre estimates conflict with later outlines or the full
# paved width. Keep the original CFIT inputs intact and plant just beyond.
PLANTING = {
    (-475.8,1847.): (-480.7,1847.0),        # outline 7955
    (-1192.2,-1104.4): (-1194.7,-1114.4), # outline 7940
    (4749.,1735.8): (4743.6,1740.6),      # Youth Acres Road
    (122.8,-1949.6): (125.6,-1945.4),     # East Cedar
    (494.6,658.2): (495.2,662.7),         # East Olive
    (2948.2,-318.8): (2950.,-316.2),      # East Walnut
}


def samples():
    """Read CFIT candidates, rejecting records marked absent in the aerial fit."""
    crowns = (ROOT / 'life-crowns.bin').read_bytes()
    roots = (ROOT / 'life-stems.bin').read_bytes()
    survey = (ROOT / 'life-heights.bin').read_bytes()
    magic, n, m = struct.unpack_from('<4sII', crowns)
    offset = 12 + 4 * (n + m)
    if (magic != b'CFIT' or len(roots) != 4*n or len(survey) != 2*n or
            len(crowns) != offset + 5*m):
        raise ValueError("Canton canopy layers are from different revisions")
    for i, (word,) in enumerate(struct.iter_unpack('<I', crowns[12:offset])):
        if not word:
            continue
        if i < n:
            x, y = struct.unpack_from('<hh', roots, i*4)
            laser = survey[2*i]
        else:
            x, y = struct.unpack_from('<hh', crowns, offset + 4*(i-n))
            laser = crowns[offset + 4*m + (i-n)]
        h = min(29, max(4.3, laser/6)) if laser else (word >> 27)*.5
        e, w, north, south = [(word >> (k*5) & 31)*.375 for k in range(4)]
        rx, ry = .5*(e+w), .5*(north+south)
        dx, dy = .5*(e-w), .5*(north-south)
        light, warmth = word >> 20 & 15, word >> 24 & 7
        xy = (x/5, y/5)
        yield (*PLANTING.get(xy,xy), h, rx, ry, dx, dy, light, warmth, bool(laser))


def grove():
    from kit import instance
    # Four low-cost prototypes in 12 m nominal height and 5 m crown radii.
    # Preserve fitted principal extents; a quarter-turn trades the two axes.
    rng = Random(52818)
    for x, y, h, rx, ry, dx, dy, light, warmth, scanned in samples():
        leaning = hypot(dx, dy) > .16 * max(rx, ry)
        if leaning:
            idx = 2 if warmth < 4 and light > 6 else 3
            angle = atan2(dy, dx)
        else:
            idx = 0 if warmth < 4 or light < 8 else 1
            angle = rng.uniform(0, tau)
        quarter = round(angle/(pi/2))
        angle = quarter*pi/2 + max(-.24, min(.24, angle-quarter*pi/2))
        if quarter % 2:
            rx, ry = ry, rx
        instance('Tree ' + str(idx), x, y, ground(x, y), rx/5, ry/5, h/12, angle)


def branch(mesh, chain, count, rng):
    """Build a tapered limb along irregular rings normal to each joint."""
    from mathutils import Vector
    pts = [Vector(p[:3]) for p in chain]
    jitter = [rng.uniform(.88, 1.12) for _ in range(count)]
    palette = [rng.choice(BARK) for _ in range(count)]
    previous = None
    for j, p in enumerate(pts):
        tangent = (pts[min(j+1, len(pts)-1)] - pts[max(0, j-1)]).normalized()
        if not j:
            first = tangent.orthogonal().normalized()
        second = tangent.cross(first).normalized()
        first = second.cross(tangent)
        ring = [tuple(p + (cos(k*tau/count)*first + sin(k*tau/count)*second) *
                      chain[j][3] * jitter[k]) for k in range(count)]
        if previous:
            for k in range(count):
                face = [previous[k-1], previous[k], ring[k]]
                if chain[j][3]:
                    face.append(ring[k-1])
                mesh.face(face, palette[k])
        previous = ring


def fan(mesh, p, w, h, spin, tilt, tone, roll=0, rotate_after_scaling=False):
    """Orient one cutout around the branch tip. Only foliage uses quad UVs."""
    x, y, z = p
    ca, sa, ct, st = cos(spin), sin(spin), cos(tilt), sin(tilt)
    loop = []
    for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        if rotate_after_scaling:
            a = .5*(w*u*cos(roll) - h*v*sin(roll))
            b = .5*(w*u*sin(roll) + h*v*cos(roll))
        else:
            a = .5*w*(u*cos(roll) - v*sin(roll))
            b = .5*h*(u*sin(roll) + v*cos(roll))
        loop.append((x+a*ca-b*st*sa, y+a*sa+b*st*ca, z+b*ct))
    mesh.face(loop, 'leaves:#' + tone)


def tree_fan(mesh, p, w, h, spin, tilt, tone, roll=0):
    # Avoid sheared leaf cards in broad crowns. Low hedge and flower assets
    # keep their original silhouettes and UV convention.
    fan(mesh, p, w, h, spin, tilt, tone, roll, rotate_after_scaling=True)


def street_tree(mesh, idx, rng):
    """Open scaffold beneath irregular layered masses, 12 m nominal height.

    The six folded laterals spiral up the leader instead of sharing one fork.
    Small basal details fall out of the projected area LOD first. Keep the
    total area of cutouts below the old 560 square metres per instance.
    """
    palette = LEAVES[idx]
    u = rng.uniform
    lean = (0.08,.32,1.35,1.61)[idx]
    crown = (0.,-.36,.83,.35)[idx]
    flare = (.43,.47,.414,.39)[idx]
    trunk = [(0,0,-.29,flare), (.018,0,.44,flare*.57),
             (.14*lean,.097,2.42+crown*.68,.202),
             (.52*lean,-.08,4.67+crown*.51,.146),
             (.84*lean,.18,7.05,.094), (lean,.23,9.66,.037)]
    branch(mesh, trunk, 6, rng)
    for j in range(5):
        a = tau*j/5 + u(-.31,.31)
        # A fluted buttress can disappear at distance without opening the stem.
        c,s = cos(a),sin(a)
        mesh.face([(c*.11-s*.12,s*.11+c*.12,.11),(c*.279,s*.279,.59),
                   (c*.61,s*.61,-.12),(c*.11+s*.12,s*.11-c*.12,.07)], BARK[j%4])
    # Groundcover is attached to the flared root, so even a sloping site
    # cannot leave a tuft suspended above the visible base.
    shoots = Random(idx+101)
    for a in (.73,3.42):
        blades(mesh, .29*cos(a), .29*sin(a), -.04, .31, 7, shoots)
    for j in range(6):
        a = j*2.4 + idx*.89 + u(-.24,.24)
        r = u(2.51,3.28) - .37*max(0,j-3)
        if idx == 2:
            r -= .21
        z = 5.14 + .69*j + u(-.33,.33) + crown*(1-j*.12)
        origin = trunk[2+j//3]
        elbow = (.67*lean + .56*r*cos(a+.24), .58*r*sin(a+.24),
                 origin[2]+.62*(z-origin[2]), .081)
        tip = (lean + r*cos(a), r*sin(a), z)
        # Close the last section to a point inside its leaf volume. At a
        # distance this costs one triangle per side instead of two.
        branch(mesh, [(*origin[:3],.109), elbow, (*tip,0.)], 3, rng)
        # Lower shade, more light on the outward-facing and upper shoots.
        tone = (0,1,0,1,2,2)[j]
        tree_fan(mesh, tip, u(5.12,5.83), u(4.62,5.33), a+pi/2, u(-.27,.31),
            palette[tone],u(-.32,.34))
        outer = (tip[0]-.65*sin(a),tip[1]+.65*cos(a),z+u(.43,.99))
        tree_fan(mesh, outer, u(4.15,5.1), u(4.21,5.14), a, u(.31,.82),
            palette[tone+1],u(-.26,.28))
        bud = (elbow[0]+1.6*cos(a-.64),elbow[1]+1.6*sin(a-.64),z+u(-.26,.22))
        # Narrow offshoots and their irregular lower silhouette.
        mesh.face([elbow[:3], (elbow[0],elbow[1],elbow[2]+.07), bud], BARK[j%4])
        tree_fan(mesh, bud, 3.31, 3.07, a+1.16, u(-.43,.36), palette[tone],u(-.5,.5))
    # Two offset inner layers close the view between the six main boughs
    # when the renderer fades sprays nearly parallel to the line of sight.
    for j in range(2):
        tree_fan(mesh, (.75*lean,.26-j*.5,6.53+j*.62), 4.92, 5.09,
            .48*idx+j*1.571, -.23+j*.42, palette[1], j*.22)
    for j in range(4):
        pos = (lean+.78*cos(2.4*j), .86*sin(2.4*j), 9.98-j*.28)
        tree_fan(mesh, pos, 5.26, 4.96, idx+.94*j, (-.32,.25,.69,-.13)[j],
            palette[2+j%2], .17*j)


def park_tree(mesh, idx, rng):
    """Close-view specimens with fluted root collars and forked scaffold limbs."""
    palette = LEAVES[idx%4]
    u = rng.uniform
    vase = idx == 6
    # Park oaks carry wide low scaffolds, the maple a ragged lower edge,
    # and the elm a raised, more vase-shaped crown.
    reach = (1.07,.95,.91)[idx-4]
    # The trunk shifts away from the pedestrian walk with its first fork.
    stem = [(0,0,-.25,.49), (0,0,.13,.4), (.014,.002,.61,.3),
            (.12,.032,1.81,.263), (.15,-.03,2.46,.238),
            (.28,.07,3.8,.184), (.56,-.24,5.5,.148), (.64,-.43,7.9,.081),
            (.86,-.72,10.3,.028)]
    branch(mesh, stem, 11, rng)
    for j in range(7):
        a = j*tau/7 + u(-.28,.28)
        branch(mesh, [(.13*cos(a), .13*sin(a), u(.2,.78), .14),
                      (.48*cos(a), .48*sin(a), .088, .104),
                      (.86*cos(a), .86*sin(a), -.096, .035)], 5, rng)
    for j in range(11):
        a = j*2.4 + idx*1.85 + u(-.22,.22)
        r = u(2.8,3.9) if j < 7 else u(1.7,2.64)
        r *= reach
        base = stem[4+j//3]
        x, y, z = base[:3]
        h = u(4.79,5.64)+.47*j + (.19 if idx==5 else 0.)
        if vase:
            h += .94 - .085*j
        # Split just below the canopy. Outward bends preserve the clear trunk.
        middle = (.32 + .38*r*cos(a+.25), .4*r*sin(a+.25), z+(h-z)*.57, .101)
        knee = (.35 + .72*r*cos(a), .72*r*sin(a), h-.69, .083)
        tip = (.34 + r*cos(a+.15), r*sin(a+.15), h, .047)
        branch(mesh, [(x,y,z,.144), middle, knee, tip], 6, rng)
        for k in (-1, 0, 1):
            origin = knee if k else tip
            b = a + k*u(.87,1.71)
            center = (origin[0]+.82*cos(b),origin[1]+.82*sin(b),origin[2]+u(.49,1.19))
            branch(mesh, [(*origin[:3],.044), (*center,.013)], 4, rng)
            shade = min(3, max(0,int((center[2]-4)/2.12)))
            for t in range(2):
                pos = (center[0]+u(-.27,.27),center[1]+u(-.27,.27),center[2]+u(-.16,.27))
                tilt = (-.24, .64)[t] + u(-.29,.26)
                tree_fan(mesh, pos, u(3.23,3.86), u(3.08,3.91), b+t*1.38, tilt,
                    palette[min(3,shade+t)], u(-.39,.39))
            if not k:
                # One hanging twig, rooted in the lowest outside fork.
                tail = (tip[0]+.49*cos(a), tip[1]+.49*sin(a), h-u(.04,.51))
                branch(mesh,[(*tip[:3],.025),(*tail,.009)],3,rng)
                tree_fan(mesh,tail,2.1,1.8,a+.94,.09,palette[shade],u(-.65,.8))
    for k in range(4):
        tree_fan(mesh, stem[-1][:3], 4.94, 4.54, k*1.5, u(-.52,.54), palette[2+k%2], .1*k)
    for k in range(2):
        tree_fan(mesh, stem[-2][:3], 4.65, 4.72, k*1.57+idx, -.38+.69*k, palette[1])


def gardens():
    from kit import instance, Tiles
    beds = Tiles('Garden beds')
    rng = Random(329)
    for place, group in json.loads((ROOT/'life-gardens.json').read_text()).items():
        plaza = place == 'Opera House Plaza'
        for i, (x,y,size) in enumerate(group['trees']):
            z = ground(x,y)
            bed = beds.at(x,y)
            if plaza:
                bed.cyl(x,y,z+.29,.705,.58,'concrete:#a9856d',12)
                bed.cyl(x,y,z+.56,.745,.122,'concrete:#d1b699',12)
            z += .6 if plaza else .027
            radius = .622 if plaza else .77
            bed.cyl(x,y,z,radius,.083,'#544132',14)
            understory(bed,x,y,z+.035,radius,i)
            for j in range(13):
                a = j*tau/13
                p = (x+.78*radius*cos(a),y+.78*radius*sin(a),z+.156)
                fan(bed, p, .48, .54, a+pi/2, -.61, '95ac4b' if j%3 else '638543')
            yaw = (pi if x < 0 else 0) + rng.uniform(-1.18,1.18)
            instance(f'Tree {4+i%3}', x, y, z, size, size*rng.uniform(.92,1.07),
                     size*rng.uniform(.96,1.09), yaw)
    beds.finish()


def build():
    from kit import Mesh
    for idx in range(7):
        m = Mesh(f'Tree {idx}')
        (street_tree if idx < 4 else park_tree)(m, idx, Random(4876+idx))
        m.finish()
    gardens()
    shores()
    grove()
    fleet()


def inside(x, y, rings):
    odd = False
    for p in rings:
        u, v = p[-1]
        for a, b in p:
            if (v > y) != (b > y) and x < u + (y-v)*(a-u)/(b-v):
                odd = not odd
            u, v = a, b
    return odd


def rectangle(x, y, yaw, half_width, half_length):
    s, c = sin(yaw), cos(yaw)
    return [(round(x+v*s+u*c, 3),round(y+v*c-u*s, 3)) for u,v in
            [(-half_width, -half_length), (half_width, -half_length),
             (half_width, half_length), (-half_width, half_length)]]


def candidate_stalls():
    # Deliberately leave a few empty stalls either side of marked crossings.
    for x,y,count,yaw,pitch,_ in data['square']['rows']:
        for j in range(count):
            north = y+j*pitch
            if 5.05 < north < 10.9 or (x > 30 and north > 40):
                continue
            yield x,north,yaw,.034
    for n,y,yaw in [(4,-44.84,0),(7,-57.72,pi)]:
        for j in range(n):
            yield -4.5 + j * 2.93,y,yaw,.034
    for lot in data['lots']:
        _, rings = data['covers'][lot['index']]
        for x,y,dx,dy,count,u,v,_ in lot['rows']:
            length = hypot(u,v)
            if length < 4.78 or abs(dx*v-dy*u)/length < 2.39:
                continue
            yaw = atan2(u,v)
            for j in range(count):
                east,north = x+(j+.5)*dx+.5*u,y+(j+.5)*dy+.5*v
                if all(inside(a,b,rings) for a,b in rectangle(east,north,yaw,1.1,2.4)):
                    yield east,north,yaw,.021


def nearby_buildings():
    bins = {}
    for row in json.loads((ROOT/'buildings.json').read_text()):
        for ring in row.get('parts') or [row['p']]:
            xs, ys = zip(*ring)
            for i in range(floor((min(xs)-3)/32), floor((max(xs)+3)/32)+1):
                for j in range(floor((min(ys)-3)/32), floor((max(ys)+3)/32)+1):
                    bins.setdefault((i,j),[]).append(ring)
    return bins


def crosses(p, q):
    def side(a,b,c):
        return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
    if inside(*p[0],[q]) or inside(*q[0],[p]):
        return True
    for i, b in enumerate(p):
        a = p[i-1]
        for k,d in enumerate(q):
            c = q[k-1]
            if side(a,b,c)*side(a,b,d) < 0 and side(c,d,a)*side(c,d,b) < 0:
                return True
    return False


def stalls():
    # Keep both end bumpers clear of every road centre. Reject overlapping
    # stall detections at bends via circles around each half of a car.
    rng = Random(117392)
    road_segments = []
    for road in data['roads']:
        for (x,y),(x1,y1) in zip(road['p'],road['p'][1:]):
            dx,dy = x1-x,y1-y
            l2 = dx*dx+dy*dy
            if l2 > .001:
                road_segments.append((x,y,dx,dy,l2,min(x,x1)-7,max(x,x1)+7,min(y,y1)-7,max(y,y1)+7))
    prior = []
    footprints = nearby_buildings()
    for x,y,yaw,h in candidate_stalls():
        if rng.random() > (.39 if h==.034 else .28):
            continue
        yaw += rng.uniform(-.026,.026)
        if h != .034 and rng.random() < .46:
            yaw += pi
        blocked = False
        for a,b,dx,dy,l2,left,right,bot,top in road_segments:
            if not (left <= x <= right and bot <= y <= top):
                continue
            t = min(1,max(0,((x-a)*dx+(y-b)*dy)/l2))
            if hypot(x-a-dx*t,y-b-dy*t) < 5.9:
                blocked = True
                break
        if blocked:
            continue
        centers = [(x+d*sin(yaw), y+d*cos(yaw)) for d in (-1.33,0,1.33)]
        if any((a-u)**2+(b-v)**2 < 2.53**2 for a,b in centers for u,v in prior):
            continue
        corners = rectangle(x,y,yaw,.946,2.236)
        z = ground(x,y)
        if any(abs(ground(a,b)-z) > .091 for a,b in corners):
            continue
        prior.extend(centers)
        kind = rng.randrange(len(VEHICLES))
        # Some old stall fits overlap later outlines. Keep the map record
        # intact and leave conflicting spaces empty without reseeding others.
        if any(crosses(corners,p) for p in footprints.get((floor(x/32),floor(y/32)),[])):
            continue
        yield kind,x,y,z+h,yaw,corners


def parking():
    """Reassign paint within districts, keeping the same count of each body.

    Work on accepted positions only. The loss favours distinct shapes in the
    next stall and distinct colours across the whole immediately visible row.
    """
    rows = list(stalls())
    kinds = [r[0] for r in rows]
    near = [[] for _ in rows]
    districts = {}
    for i,(_,x,y,*_) in enumerate(rows):
        district = (floor((x+840)/1680),floor((y+840)/1680))
        districts.setdefault(district,[]).append(i)
        for j,(_,u,v,*_) in enumerate(rows[:i]):
            gap = hypot(x-u,y-v)
            if gap < 11:
                near[i].append((j,gap))
                near[j].append((i,gap))

    def cost(i,kind,skip):
        return sum((24 if gap < 4.5 else 6 if gap < 8 else 2)
                   if kinds[j]==kind else int(gap < 4.5 and kinds[j]%3 == kind%3)
                   for j,gap in near[i] if j!=skip)

    for group in districts.values():
        for _ in range(3):
            for i in group:
                a = kinds[i]
                if not cost(i,a,-1):
                    continue
                best,gain = i,0
                for j in group:
                    b = kinds[j]
                    if a == b:
                        continue
                    delta = cost(i,a,j)+cost(j,b,i)-cost(i,b,j)-cost(j,a,i)
                    if delta > gain:
                        best,gain = j,delta
                kinds[i],kinds[best] = kinds[best],a
    for kind,row in zip(kinds,rows):
        yield (kind,*row[1:])


def parked_body(m,j,color):
    from rooms import car
    car(m,color,parked=True,pickup=j==4)
    trim = 'metal:#30373c'
    paint = 'metal:'+color
    alloy = 'metal:#c1c7be'
    if j == 4:
        # Field pickup with ribbed bed liner, cab lamp and a bright tailgate.
        m.box(0,-1.39,.915,1.57,1.3,.078,'#303337')
        m.box(0,-2.064,.916,1.582,.122,.306,paint)
        m.box(0,-2.133,1.067,1.594,.041,.034,trim)
        m.box(0,-2.147,.943,.331,.038,.065,trim)
        m.box(0,-.706,1.588,.344,.039,.052,'light:#e1432c')
        for s in (-1,1):
            m.box(s*.822,-1.381,.918,.126,1.442,.31,paint)
            m.box(s*.829,-1.382,1.076,.143,1.452,.029,trim)
            m.box(s*.905,.081,.328,.061,1.91,.157,trim)
            m.box(s*.692,-2.142,.874,.125,.061,.283,'light:#c63728')
        for k in range(-3,4):
            m.box(k*.169,-1.374,.958,.042,1.179,.021,trim)
    elif j%3:
        # Move the four canopy rings on the parked copy. An estate has a
        # vertical tailgate and a long cargo window. The crossover stands
        # taller and has a shorter upper deck and dark side protection.
        estate, suv = j==2,j==5
        rise = .235 if estate else .415 if suv else .135
        stretch = 1.118 if estate else .947 if suv else .591
        rear = .301 if estate else .213 if suv else .036
        def cabin(x,y,z):
            if z>1.28:
                return x, y-stretch if y<0 else y, z+rise
            if y<-1.15 and z in (.777,.868):
                return x,y-rear,z
            return x,y,z
        m.verts[:] = [cabin(*v) for v in m.verts]
        for s in (-1,1):
            m.beam((s*.796,-.286,.85),(s*.691,-.369,1.355+rise),.049,trim,4)
            if estate or suv:
                m.beam((s*.798,-1.158,.86),(s*.687,-1.15,1.354+rise),.044,paint,4)
                m.box(s*.52,-.579,1.407+rise,.05,1.62,.056,trim)
                m.box(s*.904,.018,.347 if suv else .408,.048,1.93,.141 if suv else .047,trim)
            m.box(s*.904,-.605,.71,.037,.163,.031,'metal:#c8cdd0')
        if estate or suv:
            m.box(0,-.64-stretch,1.36+rise,1.38,.166,.067,paint)
            m.box(0,-.735-stretch,1.354+rise,.476,.029,.032,'light:#d53528')
    else:
        for s in (-1,1):
            m.beam((s*.796,-.427,.852),(s*.689,-.279,1.354),.032,trim,4)
            if j == 0:
                m.box(s*.55,-1.902,.894,.066,.052,.146,trim)
        if j == 0:
            m.box(0,-1.913,.975,1.561,.135,.052,paint)
            m.box(0,-1.988,.967,.431,.036,.033,'light:#d73228')
        else:
            m.box(0,-2.139,.712,1.37,.114,.057,alloy)
    # Unlettered number plates, bumper and sill detail, all inside the
    # existing parked clearance rectangle. Driving geometry stays separate.
    m.box(0,-2.177,.466,.516,.049,.189,trim)
    m.box(0,-2.205,.466,.443,.016,.139,'#e3dfce')
    m.box(0,-2.173,.316,1.522,.076,.077,trim)
    m.box(0,2.176,.486,.634,.059,.249,trim)
    for i in range(3):
        m.box(0,2.212,.415+i*.073,.593,.013,.021,alloy)
    for s in (-1,1):
        m.box(s*.856,.652,.881,.17,.132,.079,trim)
        m.box(s*.888,.649,.912,.112,.153,.078,paint)
        m.box(s*.889,.568,.904,.087,.013,.057,alloy)
        m.box(s*.896,.276,.706,.039,.163,.032,alloy)
        m.box(s*.401,-2.201,.59,.068,.018,.096,'#fcdfc6')
        m.box(s*.687,-2.203,.59,.037,.014,.126,'light:#ee802a')
        m.box(s*.741,2.179,.58,.049,.034,.078,'light:#eaa543')
        m.beam((s*.917,-.977,.265),(s*.917,.997,.265),.017,trim,4)
        m.beam((s*.814,-.534 if j==4 else -1.37,.856),
               (s*.812,.852,.856),.012,alloy,4)



def fleet():
    from kit import Mesh, instance
    for j, color in enumerate(VEHICLES):
        m = Mesh(f'Parked {j}')
        parked_body(m,j,color)
        m.finish()
    cars = []
    for j,x,y,z,yaw,corners in parking():
        # Rigid, yaw-only instances sit at the lowest wheel contact.
        # This favours a little tire compression uphill over a floating axle.
        level = min(ground(a,b) for a,b in rectangle(x,y,yaw,.829,1.35))
        instance(f'Parked {j}',x,y,z+level-ground(x,y)-.004,1,1,1,-yaw)
        cars.append(corners)
    garden = json.loads((ROOT/'life-gardens.json').read_text())
    trees = []
    for place, group in garden.items():
        for x,y,k in group['trees']:
            r = .6 if place == 'Opera House Plaza' else .243*k
            trees.append(rectangle(x,y,0,r,r))
    path = ROOT/'life-obstacles.json'
    payload = json.dumps(
        dict(parked=len(cars), garden=len(trees), obstacles=cars+trees),
        separators=(',',':'))+'\n'
    if not path.exists() or path.read_text()!=payload:
        path.write_text(payload)
