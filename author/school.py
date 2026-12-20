"""Canton High School, projected geometry at original outline 1614.
The 2025 aerial and 2022 3DEP grid take precedence over the supplied
whole-building placement. Reuse the contributed opening modules in local frames.
"""
from math import dist, sin, cos, atan2, pi
from hashlib import sha256
import bpy, json
from land import ROOT, ground
from kit import Mesh

BRICK='brick:bd8861'
BUFF='brick:d2aa80'
GLAZE='glass:375366'
MULLION='metal:364049'
SILL='concrete:dcd3bd'
CAP='metal:696b72'
DARK='metal:433659'
ROOF='roof:84858e'

def openings():
    path=ROOT/'inputs/school.glb'
    assert sha256(path.read_bytes()).hexdigest()=='5242b7d1a92791550accfaf1f646326f01d8abe7e8b891706ab2034241fa6f87'
    bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
    bpy.context.view_layer.update()
    objects=list(bpy.context.scene.objects)
    assert len(objects)==66 and sum(len(o.data.loop_triangles) for o in objects)==792
    parts={}
    for o in objects:
        assert o.type=='MESH' and not o.modifiers
        if o.name in {'Entry_Glass','Entry_Canopy','Entry_Column','WinS','Gym_Clerestory_S','Annex_Win','Main_RoofUnit'}:
            vertices=[o.matrix_world@v.co for v in o.data.vertices]
            spans=[(min(row),max(row)) for row in zip(*vertices)]
            local=[tuple((t-lo)/(hi-lo)-.5 for t,(lo,hi) in zip(v,spans)) for v in vertices]
            parts[o.name]=[[local[i] for i in p.vertices] for p in o.data.polygons]
        bpy.data.objects.remove(o,do_unlink=True)
    assert len(parts)==7
    return parts

def mid(a,b,t):
    return tuple(x+(y-x)*t for x,y in zip(a,b))

def signed(r):
    return .5*sum(x*v-y*u for (x,y),(u,v) in zip(r,r[1:]+r[:1]))

def zones(p,addition):
    # Cuts come from internal roof seams in NAIP 65. Heights are above grade.
    # The auditorium has a curved lip, while the southeast hall is a pitched plane.
    fan_w=mid(p[9],p[10],(1441.48-1366)/110.04)
    fan_n=[(x,1366+4.1*(1-((x-.5)/18.5)**2)) for x in range(-15,19,3)]
    fan_e=(18.8,1366)
    fan_s=mid(p[10],p[11],.48)
    nw,ne=(23.36,1392.3),mid(p[27],p[28],.30)
    sw,se=(30.9,1363.2),(53.8,1356.3)
    hall_e=mid(p[15],p[16],.776)
    hall_n=(47.5,1349.1)
    hall_r=(81.3,1339.9)
    utility=mid(p[21],p[22],.55)
    # Shared cuts are reversed exactly on adjoining pieces, including the infill.
    roofs=[
      ('West classrooms',p[4:10]+[fan_w]+fan_n+[fan_e,(17.9,1380.5)],7.4,BRICK,ROOF),
      ('Fan', [fan_w,p[10],fan_s,fan_e]+fan_n[::-1],11.0,BUFF,'roof:797d88'),
      ('South lobby',[fan_s]+p[11:15]+[hall_n,se,sw,fan_e],7.8,BRICK,ROOF),
      ('North classrooms',p[:5]+[(17.9,1380.5),nw,ne,addition[-1]]+p[28:],3.8,BRICK,ROOF),
      ('Central hall',[fan_e,sw,se,p[27],ne,nw,(17.9,1380.5)],9.4,BUFF,'roof:777883'),
      ('Southeast hall',[p[14],p[15],hall_e,hall_r,hall_n],8.4,BRICK,'roof:ad9b91'),
      ('East link',[hall_e,p[16],p[17],hall_r],4.2,BUFF,'roof:b4a59d'),
      ('East classrooms',[hall_n,hall_r]+p[17:20]+[utility]+p[22:28]+[se],4.4,BRICK,ROOF),
      ('Service wing',p[19:22]+[utility],5.2,'metal:aca99d','roof:b7b3a5'),
      ('Northeast roof',addition[:],4.4,'metal:b2b0a8','roof:989798')]
    # Break up the infill's last edge at the seam between the two older zones.
    roofs[-1][1].append(ne)
    assert all(signed(row[1])>0 for row in roofs)
    assert abs(sum(signed(row[1]) for row in roofs)-signed(p)-signed(addition))<.001
    return roofs

def build():
    modules=openings()
    b=next(b for b in json.loads((ROOT/'buildings.json').read_text()) if b['id']==1614)
    p,addition=[[tuple(x) for x in r] for r in b['parts']]
    study=zones(p,addition)
    # Register which perimeter segments are shared so no interior wall is doubled.
    def edges(r):return zip(r,r[1:]+r[:1])
    def top(zone,xy):
        label,ring,h,*_=zone
        x,y=xy
        if label=='Fan':return 12.92
        if label=='Southeast hall':return 11.77-((y-1317.33)+(x-37.43)*.278)*.071
        return {'West classrooms':9.83,'South lobby':10.02,'East link':5.86,
                'North classrooms':6.54,'Central hall':11.90,'East classrooms':6.75,
                'Service wing':7.58,'Northeast roof':6.84}[label]
    walls={(a,b):z for z in study for a,b in edges(z[1])}
    for idx,zone in enumerate(study):
        name,ring,h,brick,roof=zone
        m=Mesh('Outline 1614' if idx==0 else 'CHS '+name)
        m.face([(x,y,top(zone,(x,y))) for x,y in ring],roof)
        for a,d in edges(ring):
            za,zb=top(zone,a),top(zone,d)
            neighbor=walls.get((d,a))
            la,lb=(top(neighbor,a),top(neighbor,d)) if neighbor else (-.3,-.3)
            if za<=la and zb<=lb: continue
            m.face([(*a,la),(*d,lb),(*d,zb),(*a,za)],brick)
            w=dist(a,d)
            if w<.25:continue
            # Folded edge flashing follows each varying roof height.
            vx,vy=(d[1]-a[1])/w*.086,(a[0]-d[0])/w*.086
            corners=[(a[0]-vx,a[1]-vy,za),(a[0]+vx,a[1]+vy,za),
                     (d[0]+vx,d[1]+vy,zb),(d[0]-vx,d[1]-vy,zb)]
            m.solid([(x,y,z-.16) for x,y,z in corners],[(x,y,z+.054) for x,y,z in corners],CAP)
        ob=m.finish()
        ob['outline_id']=1614
        ob['zone']=name
        ob['tile']=(0,6)
        ob['height_basis']='inferred' if name=='Northeast roof' else '2022 grid, selected zone median'
        ob['height_m']=h
    # Local x runs along the exterior, positive y points inside the footprint.
    def facade(start,end,style='classroom',floors=1,entrance=None,label=False):
        a,d=start,end
        w=dist(a,d)
        theta=atan2(d[1]-a[1],d[0]-a[0])
        ux,uy=cos(theta),sin(theta)
        def xy(t,v):return a[0]+ux*t-uy*v,a[1]+uy*t+ux*v
        m=Mesh('CHS '+('South entrance' if label else style+' facade'))
        def box(u,v,z,sx,sy,sz,mat):
            m.box(*xy(u,v),z,sx,sy,sz,mat,theta)
        def module(key,u,v,z,sx,sy,sz,mat):
            for face in modules[key]:
                m.face([(*xy(u+i*sx,v+j*sy),z+k*sz) for i,j,k in face],mat)
        def glass(t,z,w,h,source):
            box(t,-.055,z,w+.19,.11,h+.18,MULLION)
            module(source,t,-.122,z,w,.084,h,GLAZE)
            box(t,-.115,z-h*.5-.1,w+.34,.245,.14,SILL)
            box(t,-.177,z+.23*h,w,.044,.045,'metal:acb3ac')
            for f in range(1,max(2,round(w/1.4))):
                box(t+(f/max(2,round(w/1.4))-.5)*w,-.177,z,.046,.04,h,MULLION)
        count=max(1,round(w/3.95))
        pitch=(w-.96)/count
        g=ground(*xy(w*.5,0))
        for j in range(count):
            t=.48+(j+.5)*pitch
            if entrance is not None and abs(t-entrance)<8.2:continue
            z=ground(*xy(t,0))
            if style=='hall':
                cap=top(study[5],xy(t,0))
                glass(t,cap-1.32,pitch*.76,1.19,'Gym_Clerestory_S')
                box(t-pitch*.46,-.119,(cap+z-.15)/2,.3,.29,cap-z-.23,BUFF)
            elif style=='fan':
                box(t-pitch*.46,-.19,z+5.5,.29,.43,10.91,SILL)
                glass(t,9.28,1.06,4.05,'Annex_Win')
            elif style=='service':
                box(t,-.07,z+1.82,pitch*.825,.14,3.59,'metal:797974')
                for j in range(1,7):box(t,-.154,z+j*.51,pitch*.82,.055,.04,'metal:b8b7a9')
            else:
                for level in range(floors):
                    cz=(g if floors==1 else 2.08)+1.925+level*3.55
                    glass(t,cz,pitch*.769,1.77 if floors>1 else 1.61,'WinS' if floors>1 else 'Annex_Win')
                if j%3==0:box(t-pitch*.47,-.052,g+1.82,.29,.17,3.5,BUFF)
            box(t,-.046,z+.19,pitch,.119,.48,'concrete:afa99e')
        if entrance is not None:
            t=entrance
            z=ground(*xy(t,-.25))
            module('Entry_Glass',t,-.132,z+1.6,13,.21,3.19,GLAZE)
            module('Entry_Canopy',t,-1.41,z+3.41,15.4,3.02,.28,SILL)
            box(t,-2.91,z+3.45,15.45,.1,.42,DARK)
            for s in (-1,1):
                base=ground(*xy(t+s*7.015,-2.22))
                module('Entry_Column',t+s*7.015,-2.22,(base+z+3.35)/2,.39,.39,z+3.55-base,SILL)
            for i in range(-6,7):
                box(t+i*1.041,-.268,z+1.62,.086,.12,3.22,MULLION)
                if i in (-4,-2,2,4):box(t+i*1.041+.16,-.32,z+1.1,.062,.1,.77,SILL)
            box(t,-.27,z+2.35,13,.105,.14,MULLION)
            if label:
                box(t,-.15,z+4.62,15.08,.36,1.62,DARK)
                box(t,-.34,z+3.9,15.08,.06,.075,'metal:f3bb50')
                m.text('CANTON HIGH SCHOOL',*xy(t,-.35),z+4.7,13.6,.84,'flat:fff0cd',theta)
                for i in (-1,0,1):box(t+i*4.45,-1.46,z+3.236,1.38,.62,.065,'light:fff7d9')
        ob=m.finish()
        ob['tile']=(0,6)
        ob['outline_id']=1614
        ob['evidence']='Sebastian modules adapted. Openings, finishes and signs inferred.'
    # Front entrances and windows are estimates. No street photograph was supplied.
    f=study[1][1]
    facade(p[9],f[0],floors=2,entrance=dist(p[9],f[0])*.81)
    facade(f[0],p[10],'fan')
    facade(p[10],f[2],'fan')
    facade(f[2],p[11],floors=2)
    facade(p[11],p[12],floors=2)
    facade(p[13],p[14],floors=2,entrance=dist(p[13],p[14])/2,label=True)
    facade(p[14],p[15],'hall')
    facade(p[15],study[5][1][2],'hall')
    facade(study[5][1][2],p[16])
    for i in (5,6,8,0,3,16,18,21,28,30):
        facade(p[i],p[(i+1)%len(p)],floors=2 if i in (5,6,8) else 1)
    facade(p[20],p[21],'service')
    facade(addition[5],addition[6])
    vents=Mesh('CHS rooftop equipment')
    for zone,x,y,angle in [(0,-25,1414,-1.23),(2,30,1353,-.27),(3,40,1406,-.27),
                             (8,113,1363,-.27),(9,78,1386,-.27),(9,76,1380,-.27),
                             (7,96,1371,-.27),(7,93,1360,-.27)]:
        z=top(study[zone],(x,y))
        vents.box(x,y,z+.16,3.2,2.3,.32,CAP,angle)
        for face in modules['Main_RoofUnit']:
            vents.face([(x+2.83*i*cos(angle)-1.88*j*sin(angle),y+2.83*i*sin(angle)+1.88*j*cos(angle),z+.62+k*.76)
                        for i,j,k in face],'metal:c6c1b3')
        vents.cyl(x,y,z+1.02,.58,.09,MULLION,12)
    vents.finish()['tile']=(0,6)
