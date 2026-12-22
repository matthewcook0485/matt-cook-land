"""Run with Blender. Property-local axes are east, north, up in meters."""
import bpy as b,math,json,pathlib,hashlib
from math import pi,cos,sin
from pathlib import Path
root=Path('public/canton')
folder=root/'properties';folder.mkdir(exist_ok=True)
records={}
def material(color):
 if color not in colors:
  m=b.data.materials.new(color)
  m.diffuse_color=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
  colors[color]=m
 return colors[color]
def obj(name,verts,faces,col):
 mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 o=b.data.objects.new(name,mesh);b.context.collection.objects.link(o)
 mesh.materials.append(material(col));return o
def start(key):
 global colors,ring,id,x,z,height
 id=key;colors={}
 b.ops.wm.read_factory_settings(use_empty=True)
 m=json.load(open(root/'index.json'))
 rows=[r for k in m['tiles'] for r in json.load(open(root/(k+'.json'))) if r[0]=='b' and r[1]==key]
 assert len(rows)==1
 _,_,ring,height,_,label,_=rows[0]
 xs,zs=zip(*ring[:-1]);x=(max(xs)+min(xs))/2;z=(max(zs)+min(zs))/2
 records[id]=dict(label=label,anchor=[x,z],outline=ring,file='properties/'+id+'.glb')
 b.context.scene['property_id']=key
def shell(col,h):
 v=[(a-x,z-c,t)for t in (-2,h) for a,c in ring[:-1]]
 n=len(v)//2
 f=[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]+[tuple(range(n,n*2))]
 obj('Footprint shell',v,f,col)
def box(name,x,y,z,w,d,h,col,a=0):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(0,0,a))
 o=b.context.object;o.name=name;o.scale=(w,d,h);o.data.materials.append(material(col))
def export():
 b.ops.object.select_all(action='SELECT')
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 b.ops.wm.save_as_mainfile(filepath=str(Path('art',id+'.blend').absolute()),compress=True)
 b.ops.export_scene.gltf(filepath=str((root/records[id]['file']).absolute()),export_format='GLB',export_extras=True)
def arch(X,Y,H,R,col,side=False):
 for i in range(12):
  a=pi*(i+.5)/12
  b.ops.mesh.primitive_cube_add(size=1)
  o=b.context.object;o.name='Voussoir'
  if not side:
   o.location=(X,Y+R*cos(a),H+R*sin(a));o.rotation_euler.x=a;o.scale=(.16,.17,R*.272)
  else:
   o.location=(X+R*cos(a),Y,H+R*sin(a));o.rotation_euler.y=-a;o.scale=(.17,.16,R*.272)
  o.data.materials.append(material(col))
brick='964b31';black='181b22';glass='36434c';stone='d8c5a5';gold='d2a563'
start('737430690')
shell('af523a',8.9)
X=26.84
for y in [-3.65,-1.22,1.22,3.65]:
 box('Upper reveal',X,y,6.52,.21,1.67,2.5,'672e27')
 box('Window',X+.12,y,6.52,.09,1.4,2.22,glass)
 for i in [-.51,.51]:box('Curtain',X+.17,y+i,6.5,.04,.31,2.08,'d9ad98')
 box('Sill',X+.17,y,5.26,.38,1.85,.12,stone)
 arch(X+.12,y,7.69,.78,'8d372a')
box('Parapet',X,0,8.9,.5,11.25,.26,'652f2c')
box('Black tile',X+.02,0,2.1,.26,10.93,4.2,black)
for y in [-3.8,3.8]:
 box('Display',X+.2,y,1.8,.12,2.75,2.65,glass)
 box('Display base',X+.26,y,.49,.14,2.85,.36,'52515a')
for y in [-.82,.82]:
 box('Entry',X+.18,y,1.58,.16,1.55,2.94,'391e1b')
 box('Door glass',X+.3,y,1.67,.14,1.38,2.21,'25303a')
 box('Handle',X+.41,y*.31,1.24,.09,.06,.5,gold)
for y in [-2.12,2.12]:
 box('Portal pier',X+.6,y,1.74,1.36,.34,3.5,black)
for i in range(18):
 a=(i-8.5)*pi/18
 box('Curved marquee',X+1.11+1.38*cos(a),2.52*sin(a),4.04,.28,.48,1.45,black,math.atan2(1.38*sin(a),2.52*cos(a)))
for y in [-1.7,1.7]:box('Marquee end',X+.72,y,4.04,1.45,1.62,1.45,black)
for y in [-2,-1,1,2]:box('Stanchion',X+1.8,y,.7,.075,.075,1.2,stone)
for y in [-3,0,3]:box('Back door',-26.9,y,1.2,.18,1.43,2.45,'483c37')
for y in [-5.5,5.5]:box('Masonry coping',0,y,8.84,54,.35,.22,'613629')
records[id]['sign']=[29.51,4.04,0,3.65,1.22,'M A J E S T I C','T H E A T R E']
export()
start('1084554284')
shell('87442c',8.3)
for i in range(4):
 y=-4.45+2.97*i
 box('Two-storey opening',12.61,y,3.3,.2,2.26,6.6,'452a25')
 box('Curtain wall',12.74,y,3.35,.12,2.02,6.1,glass)
 box('Spandrel',12.81,y,3.24,.11,2.2,1.04,'392b27')
 box('Mullion',12.88,y,3.42,.09,.07,6.21,black)
 arch(12.75,y,6.53,1.21,'69351f')
 for d in [-1.34,1.34]:box('Brick fin',12.76,y+d,3.35,.55,.36,6.7,brick)
for side in [-1,1]:
 for i in range(4):
  a=-4.9+3.1*i
  box('Side reveal',a,11.15*side,3.21,2.42,.33,6.4,'492b22')
  box('Glass',a,11.35*side,3.21,2.03,.1,6.03,glass)
  box('Spandrel',a,11.44*side,3.15,2.08,.11,.95,'34251e')
  arch(a,11.21*side,6.43,1.22,'6a321d',True)
box('Entrance canopy',13.49,0,3.5,2.2,4.3,.68,'67402c')
box('Flagpole',14.3,7.5,5,.09,.09,10,stone)
box('Golden finial',14.3,7.5,10,.19,.19,.22,gold)
for y in [-3,0,3]:box('Rear windows',-12.63,y,5,.19,1.68,2.05,glass)
records[id]['sign']=[14.64,3.5,0,4,.58,'CANTON CITY HALL','']
export()
start('1278681714')
shell('794130',4.28)
v=[(-7.6,-21.3,4.25),(7.6,-21.3,4.25),(7.6,21.3,4.25),(-7.6,21.3,4.25),(0,-14,6.68),(0,14,6.68)]
obj('Hipped roof',v,[(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5),(3,2,1,0)],'853c31')
for side in [-1,1]:
 for i in range(-6,7):
  y=i*2.77
  x=side*(7.87 if abs(i)<2 else 6.16)+y*.034
  door=i in (0,5)
  box('Wood surround',x,y,1.67 if door else 2.22,.22,1.47,3.24 if door else 2.44,'24382d')
  box('Glazing',x+side*.15,y,2.36,.09,1.19,1.97,glass)
  box('Rail',x+side*.21,y,2.35,.08,1.22,.09,'16231c')
 for z1 in [.31,1.06,4.14]:box('Belt course',side*6.18,0,z1,.33,39,.17,stone,-.034)
 for x in [-3.3,0,3.3]:box('End sash',x,side*19.64,2.1,1.5,.4,2.6,glass)
 box('Fascia',side*7.6,0,4.21,.22,42.6,.22,'362920')
box('Chimney',1,10,6,1,.92,2.7,brick)
box('Platform',8.6,0,.22,3.35,42,.36,'b98865')
records[id]['sign']=[8.15,3.8,0,3.4,.56,'C A N T O N','']
export()
(root/'properties.json').write_text(json.dumps(records,indent=2))
