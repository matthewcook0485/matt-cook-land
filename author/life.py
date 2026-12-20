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

ROOT = Path(__file__).resolve().parents[1] / 'cities' / 'canton'
VEHICLES = ('#862e28', '#b0b8bf', '#374759', '#f8f3e8', '#274246', '#c78946')
BARK = ('wood:#60483d', 'wood:#70594a', 'wood:#806756', 'wood:#524139')
LEAVES = (
    ('64904c', '7ea65a', '97bd61', 'add673'),
    ('769042', '8da343', 'abc456', 'c5d567'),
    ('588559', '649a61', '8bb86e', 'a1c873'),
    ('567749', '709c50', '8bb050', 'acce6b')
)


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
        yield (x/5, y/5, h, rx, ry, dx, dy, light, warmth, bool(laser))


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
                mesh.face([previous[k-1], previous[k], ring[k], ring[k-1]], palette[k])
        previous = ring


def fan(mesh, p, w, h, spin, tilt, tone, roll=0):
    """Orient one cutout around the branch tip. Only foliage uses quad UVs."""
    x, y, z = p
    ca, sa, ct, st = cos(spin), sin(spin), cos(tilt), sin(tilt)
    loop = []
    for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        a = .5*w*(u*cos(roll) - v*sin(roll))
        b = .5*h*(u*sin(roll) + v*cos(roll))
        loop.append((x+a*ca-b*st*sa, y+a*sa+b*st*ca, z+b*ct))
    mesh.face(loop, 'leaves:#' + tone)


def street_tree(mesh, idx, rng):
    """A forked street tree with separate silhouette, flank and crown layers."""
    palette = LEAVES[idx]
    u = rng.uniform
    lean = 1.48 if idx > 1 else .1
    fork = (lean*.2, u(-.2,.2), u(2.35,3.1), .184)
    top = (lean, u(-.37,.37), u(8.8,9.3))
    branch(mesh, [(0,0,-.26,.375), (0,0,.42,.239), fork, (*top,.047)], 5, rng)
    for j in range(5):
        a = j*2.40 + idx*.82
        r, height = u(2.0,2.93), 5.04 + .69*j + u(-.25,.25)
        tip = (lean + cos(a)*r, sin(a)*r, height)
        branch(mesh, [(*fork[:3],.116), (*tip,.026)], 3, rng)
        fan(mesh, tip, 6.95, 6.59, a+pi/2, u(-.65,.5), palette[j//2], u(-.55,.55))
        fan(mesh, (tip[0],tip[1],height+.56), 5.92, 5.23, a, u(.65,1.45), palette[(j+1)//2])
    for j in range(3):
        fan(mesh, top, 8.2, 7.15, idx+.97*j, (-.57,.24,1.1)[j], palette[2+j%2], .31*j)


def park_tree(mesh, idx, rng):
    """Close-view specimens with fluted root collars and forked scaffold limbs."""
    palette = LEAVES[idx%4]
    u = rng.uniform
    vase = idx == 6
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
        base = stem[4+j//3]
        x, y, z = base[:3]
        h = u(4.75,5.62)+.51*j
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
            shade = min(3, int((center[2]-4)/1.96))
            for t in range(3):
                pos = (center[0]+u(-.37,.37),center[1]+u(-.37,.37),center[2]+u(-.3,.3))
                tilt = (-.52, .34, 1.04)[t] + u(-.26,.3)
                fan(mesh, pos, u(3.3,4.7), u(3,4.15), b+t*1.3, tilt,
                    palette[min(3,shade+t%2)], u(-.59,.59))
    for k in range(5):
        fan(mesh, stem[-1][:3], 5.74, 4.37, k*1.5, u(-.87,.89), palette[2+k%2], .1*k)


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
    car(m,color,parked=True)
    trim = 'metal:#30373c'
    paint = 'metal:'+color
    if j%3:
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
    # Unlettered number plates, bumper and sill detail, all inside the
    # existing parked clearance rectangle. Driving geometry stays separate.
    m.box(0,-2.177,.466,.516,.049,.189,trim)
    m.box(0,-2.205,.466,.443,.016,.139,'#e3dfce')
    m.box(0,-2.173,.316,1.522,.076,.077,trim)
    for s in (-1,1):
        for y in (-1.34,1.36):
            m.beam((s*.925,y,.334),(s*.933,y,.334),.094,trim,7)
        m.box(s*.931,.637,.853,.029,.154,.077,paint)



def fleet():
    from kit import Mesh, instance
    for j, color in enumerate(VEHICLES):
        m = Mesh(f'Parked {j}')
        parked_body(m,j,color)
        m.finish()
    cars = []
    for j,x,y,z,yaw,corners in parking():
        instance(f'Parked {j}',x,y,z,1,1,1,-yaw)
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
