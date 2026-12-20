"""Original fictional envelope. Structural layers follow the habitat section."""
from kit import Mesh
from math import sin,cos,tau,pi
import json
from pathlib import Path
data=json.loads((Path(__file__).resolve().parents[1]/'cities/canton/habitat.json').read_text())

def build():
    h=data['hull']
    u,_,v=h['center'];R=h['radius']
    ribs=Mesh('Shell • structural glass ribs')
    def pt(i,j):
        q=i*tau/36;a=j*pi/36
        return (u+R*cos(a)*cos(q),v+R*cos(a)*sin(q),R*sin(a))
    for i in range(36):
        for j in range(-17,18):
            a,b=pt(i,j),pt(i,j+1)
            ribs.beam(a,b,4 if i%6==0 else 1.75,'metal:#adcbd2',4)
            if j%3==0:ribs.beam(a,pt(i+1,j),2.3,'metal:#b5d5df',4)
    ribs.finish()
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
