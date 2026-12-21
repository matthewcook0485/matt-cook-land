"""Low planting around existing stems and at the Canton and Lakeland shores.

The beds, flowering perennials, rocks and reed drifts are invented. They
attach to the same ground triangulation used for the shore, and add no
colliders, road, structure, parcel geometry or extra runtime asset type.
"""
from math import cos, hypot, sin, tau
from random import Random

from land import _area, data, drape, ground

REEDS = ('#52643e','#748348','#9a9c55','#b5aa63','#788643')
ROCK = ('#807569','#8c8175','#69645a','#9f9182','#746d5f')


def blades(m, x, y, z, height, count, rng):
    """Low blades share a crown. Single triangles keep the far LOD cheap."""
    u = rng.uniform
    a = u(0,tau)
    for i in range(count):
        a += 2.398 + u(-.48,.48)
        dx,dy = cos(a),sin(a)
        spread = height*u(.15,.66)
        width = height*u(.039,.079)
        h = height*u(.77,1.29) - .41*spread
        m.face([(x-dy*width,y+dx*width,z-.03),
                (x+dy*width,y-dx*width,z-.03),
                (x+dx*spread,y+dy*spread,z+h)], rng.choice(REEDS))


def understory(m, x, y, z, radius, index):
    """Perennials planted in the existing small circles of mulch."""
    rng = Random(7841+index)
    flower = ('#f3b337','#f0d49f','#ef862a')[index%3]
    for j in range(9):
        a = j*tau/9 + rng.uniform(-.14,.14)
        r = radius*rng.uniform(.71,.85)
        px,py = x+r*cos(a),y+r*sin(a)
        blades(m,px,py,z,.245,6,rng)
        if j%2:
            continue
        h = z+rng.uniform(.27,.43)
        qx,qy = px+.038*cos(a),py+.038*sin(a)
        m.face([(px-.011,py,z),(px+.011,py,z),(qx,qy,h)], '#455932')
        for i in range(6):
            theta = a+tau*i/6
            c,s = cos(theta),sin(theta)
            m.face([(qx,qy,h), (qx+c*.051-s*.023,qy+s*.051+c*.023,h-.009),
                    (qx+c*.062+s*.011,qy+s*.062-c*.011,h-.018)], flower)
        m.face([(qx+.026*cos(t),qy+.026*sin(t),h+.002) for t in (0,2.1,4.2)], '#653e2a')


def cobble(m, x, y, rng):
    r = rng.uniform(.17,.52)
    z = ground(x,y)
    ring = [(x+cos(i*tau/5)*r*rng.uniform(.69,1.11),
             y+sin(i*tau/5)*r*rng.uniform(.55,.85),z-.47*r) for i in range(5)]
    cap = [(x+.67*(a-x),y+.63*(b-y),z+r*rng.uniform(.22,.54)) for a,b,_ in ring]
    for j in range(5):
        m.face([ring[j-1],ring[j],cap[j],cap[j-1]],rng.choice(ROCK[:3]))
    m.face(cap,rng.choice(ROCK))


def reeds(m, x, y, height, rng):
    """Backlit rushes with hand-shaped seed spikes. Nest stalks in tufts."""
    z = ground(x,y)
    blades(m,x,y,z,height,10,rng)
    if rng.random() > .53:
        return
    tip = z+height*1.37
    t = rng.uniform(.02,.13)
    m.face([(x-.009,y,z-.066),(x+.009,y,z-.066),
            (x+t+.006,y,tip),(x+t-.006,y,tip)], '#677341')
    m.face([(x+t-.026,y,tip-.18),(x+t+.028,y,tip-.187),
            (x+t+.019,y,tip+.046),(x+t-.013,y,tip+.044)], '#73472a')


def shores():
    """Dress exposed banks, leaving gaps beside the piers and boat ramps."""
    from kit import Tiles
    rng = Random(30796)
    beds = Tiles('Shore planting')
    # Steer drifts to the public lakes, not to residential swimming pools.
    entrances = ((-1494,2306,4), (4113,1997,11), (4566,1246,8), (4556,1293,8))
    walks = ((-1494,2306),(4112,1997),(4567,1247),(4655,1952),(3995,1953))
    stones = grass = 0
    for rings in data['water']:
        ring = rings[0]
        if len(ring)<80 or not any(
            hypot(x+1497,y-2312)<420 or hypot(x-4566,y-1247)<420 for x,y in ring):
            continue
        # The right bank is land when the water polygon winds CCW.
        sign = 1 if _area(ring)>0 else -1
        for i,(x,y) in enumerate(ring):
            a,b = ring[i-1]
            length = hypot(x-a,y-b)
            if length<1.5:
                continue
            dx,dy = (x-a)/length,(y-b)/length
            def at(s,d):
                return a+dx*s+dy*d*sign, b+dy*s-dx*d*sign
            distance = min(hypot(x-u,y-v) for u,v in walks)
            dense = distance<95
            if dense or (distance<245 and rng.random()<.45):
                # Each strip tapers to the source shoreline. Keep it short of
                # both corners to avoid a hard overlap around sharp inlets.
                lo,hi = .35,length-.35
                if not any(hypot(x-u,y-v)<r+3 for u,v,r in entrances):
                    depth = rng.uniform(.27,.72)
                    drape(beds,[at(lo,0),at(hi,0),at(hi,.18),at((hi+lo)/2,depth),at(lo,.11)],
                          .017, 'grass:#9a864f')
            step = rng.uniform(2.1,4.6) if dense else (15 if distance<370 else 80)
            s = rng.uniform(.1,step)
            while s<length:
                u,v = at(s,.16)
                if not any(hypot(u-p,v-q)<r for p,q,r in entrances):
                    if rng.random()<.51:
                        cobble(beds.at(u,v),u,v,rng)
                        stones += 1
                    h = rng.uniform(.39,.99)
                    for _ in range(rng.randint(2,6) if dense else 2):
                        px,py = at(s+rng.uniform(-.83,.83),rng.uniform(-.45,.37))
                        if hypot(px-575,py-675)>5249:
                            continue
                        reeds(beds.at(px,py),px,py,h*rng.uniform(.54,1.11),rng)
                        grass += 1
                s += step*rng.uniform(.72,1.34)
    beds.finish()
    print('Shore planting',grass,'rush tufts and',stones,'rocks')
