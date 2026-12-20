"""A small independent edit to the Blender scene. Run after saving the storefront.
The drink illustration is original. The 2022 photo supports a large drink at right.
"""
from math import sin,cos,tau
from kit import Mesh
from land import ground
from square import Front,RINGS
import bpy

NAME='52 Elm • tilted tea'
def edit():
    assert bpy.data.objects.get('Outline 2678')
    if bpy.data.objects.get(NAME): raise RuntimeError('Duplicate shop sign')
    m=Mesh(NAME)
    f=Front(m,RINGS[2678][-1],RINGS[2678][0],ground(60.141413,-80.492235))
    def p(x,h,d):
        return f.p(40.82+x,3.8+h,.58+d)
    blue='#6ad6e7'; milk='#fff0d1'; cocoa='#452f46'
    m.beam(p(.07,.15,0),p(.30,.66,0),.047,'#f47558',10)
    m.beam(p(.30,.66,0),p(.455,.69,0),.047,'#f47558',10)
    def cup(w,d,z,c):
        m.face([p(-w*.7,z,d),p(w*.7,z,d),p(w,.27,d),p(-w,.27,d)],c)
    cup(.386,.012,-.57,blue)
    cup(.313,.022,-.51,milk)
    m.beam(p(-.389,.27,.028),p(.389,.27,.028),.053,blue)
    for x,h in [(-.13,-.385),(.03,-.39),(.143,-.24),(-.068,-.192)]:
        m.face([p(x+.062*cos(i*tau/12),h+.062*sin(i*tau/12),.038) for i in range(12)],cocoa)
    obj=m.finish()
    obj['evidence']='Opening-season drink motif. Placement and drawing inferred.'
    obj['station_m']=40.82
