"""Port Aurora. Small original level to exercise isolation and the full authoring path."""
import sys, pathlib, math, random
import bpy
root=pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'author'))
from kit import Mesh
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system='METRIC'
rng=random.Random(570)
def finish(m):
    o=m.finish()
    o['tile']=[0,0]
m=Mesh('Quay & crossings')
m.box(-60,0,-.24,200,300,.48,'grass:849f5b')
m.box(230,0,-.46,380,400,.4,'water:3d8391')
m.box(36.5,0,.04,7,205,.08,'concrete:bba992')
for side in (-1,1):
    m.box(side*5.4,0,.04,2.65,190,.08,'concrete:bda990')
    m.box(-28.5,side*5.4,.041,133,2.65,.082,'concrete:cbb89b')
m.box(0,0,.054,8,190,.09,'asphalt:4a4b4e')
m.box(-28.5,0,.05,133,8,.09,'asphalt:535257')
for y in range(-93,95,7):
    if abs(y)>6:
        m.box(0,y,.103,.13,2,.005,'flat:e3bd79')
        if y<36: m.box(y,0,.102,2,.13,.005,'flat:e3bd79')
for side in [-1,1]:
    for n in range(-4,5):
        m.box(n*.83,side*5.7,.106,.4,1.9,.006,'flat:ebe5d9')
for y in range(-90,90,6):
    m.cyl(39.55,y,-.15,.26,1.38,'wood:583422')
    m.cyl(39.55,y,.45,.3,.14,'metal:d3c8b0')
for x in range(-50,27,4):
    m.box(x,62,.025,3.99,3.5,.06,'concrete:cbb89b')
finish(m)
for i,(w,s,e,n,c,label) in enumerate([
    (-40,-34,-13,-15,'brick:ac5140','AURORA   ICE   CO.'),
    (-28,12,-14,27,'siding:376a71','CHANDLERY'),
    (15,16,25,26,'siding:f5e3bf','TIDE   TABLE'),
    (16,-40,30,-19,'brick:a45531','FERRY   HALL'),
    (-69,15,-50,40,'wood:92724d','THE   LOFT')]):
    m=Mesh(label)
    x,y=(w+e)/2,(n+s)/2
    dx,dy=e-w,n-s
    h=[9,6.5,4.8,8.2,5.2][i]
    m.box(x,y,h/2,dx,dy,h,c)
    for j in [-1,1]:
        edge=x+(dx*.5+.42)*j
        m.face([(edge,s-.5,h),(edge,n+.5,h),(x,n+.5,h+3),(x,s-.5,h+3)],'roof:365560')
        for k in range(s,n,2):
            m.beam((edge,k,h+.02),(x,k,h+3.02),.047,'metal:7d9892',4)
        end=y+j*dy/2
        m.face([(w,end,h),(e,end,h),(x,end,h+3)],c)
        m.box(x,end,h-.1,dx+.5,.38,.28,'wood:f4dbb2')
        m.box(x,end,h/2-.5,dx+.1,.15,.2,'wood:e7c6a8')
        m.box(edge-j*.42,y,h-.1,.31,dy+.5,.3,'wood:f4dbb2')
        for k in range(s+2,n-1,3):
            m.box(edge-j*.42,k,2.4,.25,1.8,2.52,'wood:f9e4c5')
            m.box(edge-j*.34,k,2.4,.18,1.6,2.32,'glass:1e414a')
            m.box(edge-j*.26,k,2.5,.09,1.62,.095,'wood:f9e4c5')
        for k in range(w+2,e-1,3):
            m.box(k,end,2.1,1.8,.21,2.15,'wood:f9e4c5')
            m.box(k,end+j*.11,2.1,1.6,.07,1.9,'glass:284650')
            m.box(k,end+j*.14,2.1,.08,.06,1.9,'wood:f9e4c5')
    a=1 if s<0 else -1
    front=n if a>0 else s
    m.box(x,front,1.6,3.45,.54,3.2,'wood:213b40')
    m.box(x,front+a*.3,1.6,3,.2,3,'wood:b95632')
    m.box(x,front+a*.41,1.6,.08,.03,3,'wood:522e1d')
    m.box(x,front+a*.42,3.27,5,1.42,.22,'metal:356468')
    m.box(x,front,h+.72,dx*.6,.36,1.02,'flat:153c44')
    m.text(label,x,front+a*.2,h+.7,dx*.54,.63,'light:f8dda3',math.pi if a>0 else 0)
    finish(m)
m=Mesh('South channel light')
for k in range(9):m.cyl(20,21,8+k*1.42,2.4-k*.13,1.43,['brick:f3e5ca','brick:bf3d2d'][k%2],16)
m.cyl(20,21,20.7,2.1,.35,'metal:123444',16)
m.cyl(20,21,21.65,1.31,1.7,'light:fde590',16)
m.cyl(20,21,22.5,1.68,.32,'metal:26475a',16)
for j in range(10):
    a=j*math.pi/5
    m.cyl(20+1.34*math.cos(a),21+1.34*math.sin(a),21.6,.085,1.85,'metal:142c36')
finish(m)
m=Mesh('Sailing fleet')
for j in range(9):
    x,y=53+j%3*16,j*11-40
    m.box(x,y,-.05,1.8,5.6,.85,'wood:68442e')
    m.box(x,y,.35,2,5.8,.27,'wood:eee4c6')
    h=rng.uniform(5,9)
    m.cyl(x,y,h/2,.065,h,'wood:73492d')
    m.face([(x,y,h-.1),(x+1.2,y+3,1),(x,y,1)],'flat:ffeacb')
    m.face([(x,y-.1,h-.7),(x-.5,y-2.7,1),(x,y-.1,1)],'flat:c97039')
finish(m)
out=root/'atlas/packs/harbor/scenes/port.blend'
out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
