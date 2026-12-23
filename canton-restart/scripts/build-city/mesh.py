from gis import *
import math
from collections import defaultdict
from shapely.geometry.polygon import orient
def triangles(p):
    for tri in sh.get_parts(sh.constrained_delaunay_triangles(p)):
        q=list(tri.exterior.coords)[:3]
        if tri.exterior.is_ccw:q.reverse()
        yield q
def flat(m,p,y,color,material='solid',lift=0):
    for tri in triangles(p):
        for x,z in tri:m[material].append((x,y(x,z)+lift,z,x/8,z/8,*color))
def wall(m,a,b,lo,hi,c,mat='solid',band=0):
    x,z=a;u,v=b
    d=math.dist(a,b)/4
    for i,j in [(0,0),(0,1),(1,1),(0,0),(1,1),(1,0)]:
        m[mat].append((u if i else x,hi if j else lo,v if i else z,i*d,(band+.98-.96*j)/8,*c))
def prism(m,p,lo,hi,c):
    for a,b in zip(p.exterior.coords,list(p.exterior.coords)[1:]):wall(m,a,b,lo,hi,c)
    flat(m,p,lambda x,z:hi,c)
def classify(p,t):
    if t.get('amenity') in ['school','college','hospital','townhall','library','place_of_worship'] or t.get('building') in ['church','public','school']:return 'civic'
    if t.get('building') in ['industrial','warehouse','hangar','farm']:return 'industrial'
    if p.centroid.distance(Point(0,0))<187 and p.area>70:return 'historic'
    if p.area>500 or t.get('building') in ['retail','commercial','supermarket']:return 'retail'
    return 'house'
def height(t,kind,p):
    for key,factor in [('height',1),('building:levels',3.5),('num_floors',3.5)]:
        if t.get(key):
            try:return float(str(t[key]).split()[0])*factor,False
            except ValueError:pass
    return dict(historic=10.4 if p.area>300 else 7.9,civic=11,house=3.4 if p.area<95 else 5.7,retail=6,industrial=8)[kind],True
def building(m,l,p,t,region,y):
    kind=classify(p,t)
    h,inferred=height(t,kind,p)
    base=y(*p.centroid.coords[0])
    top=base+h
    c=(161,107,83) if kind=='historic' else (198,187,159)
    mat={'house':'trim_residential','retail':'trim_commercial_ind','industrial':'trim_commercial_ind'}.get(kind,'trim_downtown_brick')
    roof=(77,76,72)
    p=orient(p,1)
    for a,b in zip(p.exterior.coords,list(p.exterior.coords)[1:]):
        edge=LineString([a,b]).intersection(region)
        if edge.length<.001:continue
        u,v=edge.coords[0],edge.coords[-1]
        wall(l,u,v,base-2,top,c)
        courses=max(1,round((h+2)/1.25))
        tint=int(p.centroid.x*17+p.centroid.y*7)%3
        for story in range(courses):
            wall(m,u,v,base-2+(h+2)*story/courses,base-2+(h+2)*(story+1)/courses,(238,232,221),mat,tint if kind!='industrial' else 4)
        if kind!='house':
            wall(m,u,v,top-.35,top+.32,(224,210,185),'trim_downtown_brick',3)
        d=math.dist(a,b)
        if d<2:continue
        dx,dz=(b[0]-a[0])/d,(b[1]-a[1])/d
        def pos(k,r):return (a[0]+dx*k+dz*r,a[1]+dz*k-dx*r)
        count=max(1,int(d/3.1))
        for i in range(count):
            mid=d*(i+.5)/count
            if not region.contains(Point(pos(mid,0))):continue
            for floor in range(max(1,int(h/3.45))):
                shop=kind=='historic' and floor==0
                span=d/count*(.435 if shop else .245)
                bottom=base+(.35 if shop else 1.05)+floor*3.45
                high=min(top-.55,bottom+(2.65 if shop else 1.65))
                if high<=bottom:continue
                for pad,offset,color,material in [(.11,.06,(212,197,169),'solid'),(0,.09,(60,83,90),'windows')]:
                    wall(m,pos(mid-span-pad,offset),pos(mid+span+pad,offset),bottom-pad,high+pad,color,material)
                if shop:
                    accent=[(39,85,70),(138,45,38),(49,59,77),(95,59,46)][int(p.centroid.x)%4]
                    wall(m,pos(mid-span,.48),pos(mid+span,.48),high,high+.42,accent)
                    wall(m,pos(mid-span,.11),pos(mid+span,.11),high+.44,high+.93,accent)
                    for k in [-.95,0,.95]:
                        wall(m,pos(mid+k*span-.042,.14),pos(mid+k*span+.042,.14),bottom,high,accent)
                    for k in [-1,1]:
                        wall(m,pos(mid+k*span-.13,.13),pos(mid+k*span+.13,.13),base-.2,high+.46,accent)
    clipped=p.intersection(region)
    flat(l,clipped,lambda x,z:top,roof)
    if kind=='house':
        rect=list(p.minimum_rotated_rectangle.exterior.coords)
        a,b,c=rect[:3]
        if math.dist(a,b)<math.dist(b,c):a,b,c=b,c,rect[3]
        width=math.dist(b,c)
        def ridge(x,z):return top+.47*min(width/2,LineString([a,b]).distance(Point(x,z)),LineString([(a[0]+c[0]-b[0],a[1]+c[1]-b[1]),c]).distance(Point(x,z)))
        # Split the footprint along the long central ridge before triangulation.
        from shapely.ops import split
        center=p.minimum_rotated_rectangle.centroid
        dx,dz=b[0]-a[0],b[1]-a[1]
        axis=LineString([(center.x-dx,center.y-dz),(center.x+dx,center.y+dz)])
        for piece in split(p,axis).geoms:
            flat(m,piece.intersection(region),ridge,roof)
            for u,v in zip(piece.exterior.coords,list(piece.exterior.coords)[1:]):
                if not region.covers(Point(u)) or not region.covers(Point(v)):continue
                for pt,hh in [(u,top),(u,ridge(*u)),(v,ridge(*v)),(u,top),(v,ridge(*v)),(v,top)]:m['solid'].append((pt[0],hh,pt[1],0,0,189,182,162))
    else:flat(m,clipped,lambda x,z:top,roof)
    return base,top
def gazebo(m,region,y):
    def post(x,z,r,lo,hi,col):
        if region.covers(Point(x,z)):prism(m,Point(x,z).buffer(r,quad_segs=2),lo,hi,col)
    cream=(238,218,174)
    for i in range(8):
        a=i*math.pi/4;b=a+math.pi/4
        x,z=4.2*math.cos(a),4.2*math.sin(a)
        post(x,z,.16,.5,4.3,cream)
        if region.contains(Point(math.cos(a+.3),math.sin(a+.3))):
            for xx,yy,zz in [(0,6.5,0),(5*math.cos(b),4.2,5*math.sin(b)),(5*math.cos(a),4.2,5*math.sin(a))]:m['solid'].append((xx,yy,zz,0,0,48,89,80))
    if region.bounds[:2]==(0,0):prism(m,Point(0,0).buffer(4.8,quad_segs=2),-.35,.55,(152,103,74))
    for x in [-10,13]:
        for z in [-32,-15,15,32]:
            h=y(x,z)
            post(x,z,.09,h,h+3.7,(36,46,43))
            post(x,z,.29,h+3.7,h+4.2,(253,226,166))
            if region.contains(Point(x,z)):prism(m,box(x-.3,z+2,x+.3,z+4),h+.27,h+.54,(114,68,40))
