from mesh import *
from shapely.affinity import rotate,translate
import random
def decorate(m,cell,roads,controls,y,paved,buildings,areas,seed):
    rng=random.Random(seed)
    trees=[];lamps=[]
    def mark(shape,c=(224,218,195)):
        flat(m,shape.intersection(cell),y,c,lift=.052)
    def pole(x,z,ornate):
        if not cell.contains(Point(x,z)):return
        h=y(x,z)
        color=(45,52,49) if ornate else (112,114,112)
        height=4.6 if ornate else 8.5
        prism(m,Point(x,z).buffer(.09,quad_segs=2),h-.12,h+height,color)
        prism(m,Point(x,z).buffer(.23,quad_segs=2),h-.12,h+.5,color)
        prism(m,Point(x,z).buffer(.31,quad_segs=2),h+height+.43,h+height+.54,color)
        lamps.append([x,h+height+.21,z])
    for lot,kind in areas:
        if kind!='parking' or lot.area<180:continue
        x0,z0,x1,z1=lot.bounds
        for x in np.arange(max(x0,x0+3*math.floor((cell.bounds[0]-x0)/3)),min(x1,cell.bounds[2]+1),3):
            for z in np.arange(z0,min(z1,cell.bounds[3]+1),16):
                if z<cell.bounds[1]-6:continue
                mark(box(x,z,x+.09,z+5.2).intersection(lot))
    limits=cell.buffer(12)
    for line,t in roads:
        if not limits.intersects(line) or t['width']<7:continue
        a,b=line.coords[:2]
        d=line.length
        dx,dz=(b[0]-a[0])/d,(b[1]-a[1])/d
        def at(distance,side):return a[0]+dx*distance+dz*side,a[1]+dz*distance-dx*side
        for i,dist in enumerate(np.arange(9,d-5,31)):
            x,z=at(dist,(1 if i%2 else -1)*(t['width']/2+3.4))
            pt=Point(x,z)
            if not cell.contains(pt) or buildings.intersects(pt.buffer(.65)) or paved.intersects(pt.buffer(.62)):continue
            h=y(x,z)
            if t['width']>=11:pole(x,z,math.hypot(x,z)<105)
            elif (i+seed)%4==0:
                prism(m,box(x-.12,z-.12,x+.12,z+.12),h-.5,h+8,(104,79,58))
                prism(m,box(x-1.2,z-.1,x+1.2,z+.1),h+7,h+7.2,(88,78,61))
            elif (i+seed)%4==1:prism(m,pt.buffer(.16,quad_segs=2),h-.2,h+.77,(195,53,36))
            else:
                prism(m,box(x-.06,z-.06,x+.06,z+.06),h-.2,h+1,(95,84,74))
                prism(m,box(x-.28,z-.14,x+.28,z+.14),h+1,h+1.26,(55,64,71))
        if t['width']>=11 and d>10:
            if not t['oneway']:
                for side in [-.155,.155]:mark(LineString([at(4,side),at(d-4,side)]).buffer(.065,cap_style=2),(221,171,53))
            else:
                for pos in np.arange(3,d-3,8):mark(LineString([at(pos,0),at(pos+2.75,0)]).buffer(.07,cap_style=2))
            for side in [-1,1]:
                mark(LineString([at(4,side*5.55),at(d-4,side*5.55)]).buffer(.065,cap_style=2))
                for dist in np.arange(12,d-4,40):
                    x,z=at(dist,side*7.2)
                    if not buildings.contains(Point(x,z)) and not paved.contains(Point(x,z)):pole(x,z,math.hypot(x,z)<105)
        if d>42 and t['name'] in ['North Main Street','East Side Square']:
            for j in np.arange(-t['width']/2+.5,t['width']/2-.2,1.12):
                mark(LineString([at(6,j),at(8.7,j)]).buffer(.27,cap_style=2))
    for x in [-34,-16,34]:
        for z in range(-36,32,4):
            if x==-34 and 0<=z<=12:continue
            bay=LineString([(x-2.35,z-1.25),(x+2.35,z+1.25)]).buffer(.06,cap_style=2)
            mark(bay)
    for x,z,typ in controls:
        if not cell.contains(Point(x,z)):continue
        x+=5.4;z+=5.4
        h=y(x,z)
        prism(m,box(x-.07,z-.07,x+.07,z+.07),h,h+3.3,(87,87,77))
        prism(m,box(x-.33,z-.08,x+.33,z+.08),h+2.65,h+3.3,(180,40,31) if typ=='stop' else (42,43,42))
    x0,z0,x1,z1=cell.bounds
    for x,z in [(x,z) for x in [-7,9] for z in [-29,-17,-8,10,19,31]]+[(rng.uniform(x0,x1),rng.uniform(z0,z1)) for _ in range(72)]:
        pt=Point(x,z)
        if not cell.contains(pt) or pt.distance(Point(0,0))<8 or buildings.intersects(pt.buffer(3.5)) or paved.intersects(pt.buffer(2.9)):continue
        if any(math.hypot(xx-x,zz-z)<6 for xx,_,zz,_ in trees):continue
        if any(k=='parking' and p.contains(pt) for p,k in areas):continue
        trees.append([x,y(x,z),z,rng.uniform(.78,1.28)])
    return trees,lamps
