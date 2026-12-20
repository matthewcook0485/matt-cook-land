"""A metre-based construction kit. No browser-side counterpart.
+x east, +y north, +z up. All cuboids and cylinders are centred."""
import bpy
import numpy as np
from collections import defaultdict
from math import cos,sin,pi,tau,floor,atan2
from mathutils import Vector

TILE=240
TYPES='flat asphalt concrete grass water brick roof siding glass wood metal light leaves'.split()
def cell(x,y):
    return (floor(x/TILE+.5), floor(y/TILE+.5))

def linear(v):
    return v / 12.92 if v <= .04045 else ((v+.055)/1.055)**2.4

def material(c):
    if isinstance(c,(tuple,list)):
        c=''.join('%02x'%int(i) for i in c[:3])
    if isinstance(c,int):
        c='%06x'%c
    kind,_,rgb=c.lower().rpartition(':')
    rgb=rgb.lstrip('#')
    kind=kind or 'flat'
    if len(rgb)==3: rgb=''.join(i+i for i in rgb)
    if len(rgb)!=6 or kind not in TYPES: raise ValueError(c)
    name=kind+':'+rgb
    mat=bpy.data.materials.get(name)
    if not mat:
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=tuple(linear(int(rgb[i:i+2],16)/255) for i in (0,2,4))+(1.,)
    return mat

class Mesh:
    def __init__(self,name):
        self.name=name
        self.verts=[]; self.faces=[]; self.colors=[]
    def face(self,points,c):
        points=list(points)
        if len(points)<3: return
        k=len(self.verts)
        self.verts.extend(points)
        self.faces.append(tuple(range(k,k+len(points))))
        self.colors.append(c)
    def solid(self,a,b,c):
        k=len(self.verts)
        n=len(a)
        self.verts.extend(a);self.verts.extend(b)
        self.faces.append(tuple(reversed(range(k,k+n))))
        self.faces.append(tuple(range(k+n,k+2*n)))
        for i in range(n):
            j=(i+1)%n
            self.faces.append((k+i,k+j,k+n+j,k+n+i))
        self.colors.extend([c]*(n+2))
    def box(self,x,y,z,w,d,h,c,angle=0):
        dx,dy=cos(angle),sin(angle)
        wx,wy=w*.5*dx,w*.5*dy
        tx,ty=-d*.5*dy,d*.5*dx
        p=[(x-wx-tx,y-wy-ty),(x+wx-tx,y+wy-ty),(x+wx+tx,y+wy+ty),(x-wx+tx,y-wy+ty)]
        self.solid([(a,b,z-h*.5) for a,b in p],[(a,b,z+h*.5) for a,b in p],c)
    def cyl(self,x,y,z,r,h,c,n=8):
        p=[(x+r*cos(i*tau/n),y+r*sin(i*tau/n)) for i in range(n)]
        self.solid([(a,b,z-h*.5) for a,b in p],[(a,b,z+h*.5) for a,b in p],c)
    def beam(self,a,b,r,c,n=6):
        a=Vector(a); b=Vector(b)
        axis=(b-a).normalized()
        if axis.length<.01: return
        u=axis.orthogonal().normalized()*r; v=axis.cross(u)
        p=[u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
        self.solid([tuple(a+w) for w in p],[tuple(b+w) for w in p],c)
    def text(self,label,x,y,z,width,height,c,angle=0):
        # Blender's packed Bfont. Bake outlines after layout so glyphs can
        # be edited as geometry, without any font installed on the client.
        for face in letters(str(label)):
            dx,dy=cos(angle)*width,sin(angle)*width
            self.face([(x+dx*u,y+dy*u,z+v*height) for u,v in face],c)
    def finish(self):
        if not self.faces: return
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts,[],self.faces)
        slots={}
        for c in self.colors:
            if c not in slots:
                slots[c]=len(slots)
                mesh.materials.append(material(c))
        mesh.polygons.foreach_set('material_index',np.fromiter((slots[c] for c in self.colors),np.int32))
        mesh.update()
        obj=bpy.data.objects.new(self.name,mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj['source']='Matt Cook Land • Blender'
        self.verts.clear(); self.faces.clear(); self.colors.clear()
        return obj

_glyphs={}
def letters(string):
    if not string.strip():return []
    if string in _glyphs: return _glyphs[string]
    curve=bpy.data.curves.new('Type','FONT')
    curve.body=string; curve.resolution_u=3
    obj=bpy.data.objects.new('Typeset',curve)
    bpy.context.scene.collection.objects.link(obj)
    dg=bpy.context.evaluated_depsgraph_get()
    src=obj.evaluated_get(dg)
    mesh=src.to_mesh()
    v=[(p.co.x,p.co.y) for p in mesh.vertices]
    if not v: raise ValueError('Empty text '+string)
    X,Y=zip(*v);w=max(X)-min(X);h=max(Y)-min(Y)
    v=[((x-min(X))/w-.5,(y-min(Y))/h-.5) for x,y in v]
    faces=[[v[i] for i in f.vertices] for f in mesh.polygons]
    src.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.curves.remove(curve)
    _glyphs[string]=faces
    return faces

class Tiles:
    def __init__(self,name):
        self.name=name
        self.meshes={}
    def at(self,x,y):
        i,j=cell(x,y)
        if (i,j) not in self.meshes:
            self.meshes[i,j]=Mesh(f'{self.name} {i} {j}')
        return self.meshes[i,j]
    def finish(self):
        for k,m in self.meshes.items():
            obj=m.finish()
            if obj: obj['tile']=k
        self.meshes.clear()

points=defaultdict(list)
def instance(name,x,y,z,sx,sy,sz,angle):
    i,j=cell(x,y)
    points[(name,i,j)].append((x,y,z,sx,sy,sz,angle))

def plant():
    for (name,i,j),values in sorted(points.items()):
        data=np.asarray(values,np.float32)
        mesh=bpy.data.meshes.new(name+' placements')
        mesh.vertices.add(len(data))
        mesh.vertices.foreach_set('co',data[:,:3].flatten())
        for k,key in enumerate(['sx','sy','sz','turn']):
            attr=mesh.attributes.new(key,'FLOAT','POINT')
            attr.data.foreach_set('value',data[:,k+3].copy())
        mesh.update()
        obj=bpy.data.objects.new(f'{name} points {i} {j}',mesh)
        obj['tile']=(i,j);obj['prototype']=name
        bpy.context.scene.collection.objects.link(obj)
    points.clear()
