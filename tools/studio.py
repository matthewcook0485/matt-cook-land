import bpy as b,math,os
b.ops.wm.read_factory_settings(use_empty=True)
mats={}
def part(name,x,y,z,w,d,h,color,n=0,top=1):
 if n:b.ops.mesh.primitive_cone_add(vertices=n,radius1=.5,radius2=.5*top,depth=1)
 else:b.ops.mesh.primitive_cube_add(size=1)
 ob=b.context.object;ob.name=name;ob.location=(x,y,z);ob.scale=(w,d,h)
 if color not in mats:
  mat=b.data.materials.new(color);mat.diffuse_color=tuple((int(color[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,);mats[color]=mat
 ob.data.materials.append(mats[color]);return ob
def export(name):
 b.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/'+name+'.blend'),compress=True)
 b.ops.export_scene.gltf(filepath=os.path.abspath('public/'+name+'.glb'),export_format='GLB')
 b.ops.object.select_all(action='SELECT');b.ops.object.delete()
white='ffefd8';red='944533';dark='273a38'
part('Brick plinth',0,0,.15,8,8,.6,red,8)
part('Deck',0,0,.48,8.3,8.3,.15,white,8)
for i in range(8):
 a=i*math.pi/4;x=3.7*math.cos(a);y=3.7*math.sin(a)
 for z,w,h in [(2,.2,3),(.8,.38,.6),(3.25,.38,.22)]:part('Column',x,y,z,w,w,h,white,8)
 if i%4!=1:
  for j in range(13):
   t=(j+.5)/13;part('Spindle',x*(1-t)+3.7*t*math.cos(a+math.pi/4),y*(1-t)+3.7*t*math.sin(a+math.pi/4),1,.07,.07,.9,white)
  part('Rail',3.42*math.cos(a+math.pi/8),3.42*math.sin(a+math.pi/8),1.48,.14,2.86,.12,white).rotation_euler.z=a+math.pi/8
part('Cornice',0,0,3.5,9,9,.25,white,8)
part('Canopy',0,0,4.45,9.35,9.35,1.7,red,8,.18)
part('Lantern',0,0,5.6,1.4,1.4,.9,white,8)
part('Cap',0,0,6.35,2,2,.65,red,8,0)
export('pavilion')
for x in [-.68,.68]:part('Jamb',x,0,0,.12,.18,1.7,white)
for z in [-.82,0,.82]:part('Sash',0,0,z,1.55,.18,.12,white)
part('Glass',0,0,0,1.35,.1,1.6,'395464')
part('Sill',0,0,-.94,1.7,.35,.14,'cec2a4')
export('sash')
part('Pole',0,0,2,.14,.14,4,dark,10)
part('Foot',0,0,.32,.4,.4,.64,dark,10,.65)
part('Lamp',0,0,4.25,.45,.45,.64,'fff5c7',6,1.4)
part('Cap',0,0,4.75,.85,.85,.4,dark,6,0)
export('streetlight')
