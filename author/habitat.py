"""Original fictional envelope. Structural layers follow the habitat section."""
from kit import Mesh, Vector
from math import sin,cos,tau,pi
import json
from pathlib import Path
data=json.loads((Path(__file__).resolve().parents[1]/'cities/canton/habitat.json').read_text())

def build():
    h=data['hull']
    u,_,v=h['center'];R=h['radius']
    ribs=Mesh('Shell • structural glass ribs')
    # Kilometre-scale spars subtend a pixel at eye level. A two-sided
    # strip along the spherical tangent reads as a continuous beam without
    # the occluded caps and side walls of thousands of individual tubes.
    def spar(a,b,r,c,*_):
        p,q=Vector(a),Vector(b)
        normal=(p+q)*.5-Vector((u,v,0))
        t=(q-p).cross(normal).normalized()*(r*1.24)
        ribs.face([tuple(p+t),tuple(q+t),tuple(q-t),tuple(p-t)],c)
    def pt(i,j):
        q=i*tau/36;a=j*pi/36
        return (u+R*cos(a)*cos(q),v+R*cos(a)*sin(q),R*sin(a))
    for i in range(36):
        for j in range(-17,18):
            a,b=pt(i,j),pt(i,j+1)
            spar(a,b,5.6 if i%6==0 else 2.7,'metal:#adcbd2',4)
            if j%3==0:spar(a,pt(i+1,j),2.3,'metal:#b5d5df',4)
    # Six double trusses and suspended amber inspection beacons. Use
    # the existing envelope and keep its transparent deck behind the town.
    for i in range(0,36,6):
        for j in range(1,17):
            for s in (-1,1):
                spar(pt(i+.061*s,j),pt(i+.061*s,j+1),3.2,'metal:6f8592',4)
            spar(pt(i+.061*(-1)**j,j),pt(i-.061*(-1)**j,j+1),1.35,'metal:8099a7',4)
            if j%3==0:
                spar(pt(i-.062,j),pt(i+.062,j),4.8,'light:ffca83',5)
    ribs.finish()
    panels=Mesh('Shell • laminated panes')
    for i in range(36):
        for j in range(-18,18):
            corners=[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)]
            if j==-18:corners.pop(0)
            if j==17:corners.pop()
            panels.face(corners,'glass:#d1ffff' if (i+j)%3 else 'glass:#c3efff')
    panels.finish()
    legs=Mesh('Shell • foundation')
    for i in range(72):
        def head(a):
            t=a*tau/72
            return u+h['cradle_radius']*sin(t), v+h['cradle_radius']*cos(t), h['cradle_y']
        legs.beam(head(i),head(i+1),54,'metal:#657987')
        if i%6==0:legs.beam(head(i),(u,v,h['cradle_y']-920),18,'metal:#8e9a9c')
    for support in data['supports']:
        x,z,y=support['head']
        a,c,b=support['foot']
        legs.beam((x,y,z),(a,b,c),109,'metal:#7b8790',12)
        legs.cyl(a,b,c,292,150,'metal:#435668',24)
        legs.cyl(x,y,z,148,143,'metal:#638595',24)
    legs.finish()
    m=Mesh('Shell • deck collar')
    for i in range(144):
        a=i*tau/144;b=(i+1)*tau/144
        def edge(t,h,r):return (u+r*cos(t),v+r*sin(t),h)
        r=h['deck_radius']
        m.face([edge(a,-75,r),edge(b,-75,r),edge(b,25,r),edge(a,25,r)],'metal:#788789')
        m.beam(edge(a,25,r),edge(b,25,r),2.0,'light:#c9f6ff')
        m.beam(edge(a,-20,r),edge(b,-20,r),7.0,'metal:#394354')
    for q in data['locks']:
        x,z,y=q['vestibule']
        w,t,d=q['chamber_m'];a=-q['bearing']*pi/180
        for s in [-1,1]:
            m.box(x+s*w/2*cos(a),y+s*w/2*sin(a),0,3,d,2*t,'metal:#bbc6c3',a)
        m.box(x,y,t,w+5,d,3,'metal:#727b83',a)
        m.box(x,y,t-2,w,d+1,.8,'light:#ffce62',a)
    m.finish()
