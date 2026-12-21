"""Public park details. Rebuild to staging, then merge approved changes by asset ID."""
import json, sys
from math import cos, sin, pi, tau, atan2, dist
from pathlib import Path
from random import Random
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'author'))
from kit import Mesh
from land import ROOT, ground, data
from landmarks import Frame
from life import rectangle, samples
from access import Index, segments

BRASS='metal:c68843'
COPPER='metal:975231'
IRON='metal:293f38'
VERDE='metal:477871'
SLATE='metal:213945'
SEAL='metal:a24031'
WHEAT='f8e3bf'
LIMESTONE='concrete:d5c6a9'
OAK='wood:a46b37'
CEDAR='wood:714123'
AMBER='light:ffda8b'
CREAM='light:ffe8c3'
BLUE='metal:27628b'
GREEN='wood:3b5951'
RUBY='wood:9c3729'
CHALK='wood:eedbb9'

def read(name):
    return json.loads((ROOT/(name+'.json')).read_text())

def bounds(f,w,d):
    return rectangle(f.x,f.y,-f.a,w*.5,d*.5)

def orient(f,x,y,z):
    return f.local(x,y,0,z+f.datum)

def medallion(f,x,y,z,r,col,n=12):
    f.panel([(x+cos(i*tau/n)*r,y,z+sin(i*tau/n)*r) for i in range(n)],col)

def arch(f,x,y,z,w,h,r,color):
    points=[(x+w*cos(k*pi/12)/2,y,z+h*sin(k*pi/12)) for k in range(13)]
    for a,b in zip(points,points[1:]):
        f.beam(a,b,r,color,5)

def cast_map(f):
    # Tile inlay echoes the park footprint. Top of the map is north.
    f.box(0,0,.065,1.28,.53,.29,'brick:8a4932')
    f.box(0,0,.213,1.34,.58,.078,LIMESTONE)
    for side in (-1,1):
        x=side*.548
        f.post(x,0,.21,1.945,.053,IRON)
        f.post(x,0,.227,.434,.081,IRON)
        for z in (.438,.776,1.541,1.948):
            f.post(x,0,z,z+.042,.071,BRASS)
        f.post(x,0,1.989,2.056,.045,COPPER)
    f.box(0,0,1.161,1.019,.141,1.13,SLATE)
    f.box(0,0,1.153,.963,.159,1.06,BRASS)
    f.box(0,0,1.153,.942,.164,1.038,'145448')
    # A punched brass arch and radial sunburst.
    for r in (.06,.081):
        arch(f,0,0,1.718,1.088,.231+r,.023,IRON if r==.081 else BRASS)
    for i in range(-3,4):
        a=.281*i
        f.beam((.131*sin(a),0,1.727),(.517*sin(a),0,1.722+.273*cos(a)),.013,BRASS,4)
    medallion(f,0,-.079,1.739,.072,COPPER)
    medallion(f,0,-.083,1.739,.056,BRASS)
    for turn in (0,pi):
        g=f.local(0,0,turn,f.datum)
        g.sign('JONES PARK',0,-.086,1.576,.727,.095,WHEAT)
        g.sign('C A N T O N',0,-.086,.724,.396,.059,'e6b969')
        for z in (.8,1.496):
            g.box(0,-.091,z,.779,.009,.013,BRASS)
        # An original, diagrammatic map with 2 walkways, gazebo and south clock.
        g.box(0,-.093,1.144,.271,.014,.615,'91a96c')
        g.box(0,-.101,1.144,.058,.009,.61,LIMESTONE)
        g.box(0,-.104,1.186,.354,.008,.076,LIMESTONE)
        for s in (-1,1):
            for t in (.912,.998,1.079,1.285,1.385):
                medallion(g,s*.086,-.104,t,.027,'50764c',6)
        medallion(g,0,-.115,1.186,.062,SEAL,8)
        medallion(g,0,-.118,1.186,.037,WHEAT,8)
        medallion(g,0,-.111,1.007,.028,BRASS)
        g.sign('BAND',.292,-.093,1.218,.18,.048,WHEAT)
        g.sign('STAND',.292,-.093,1.151,.19,.048,WHEAT)
        g.sign('CLOCK',-.296,-.093,1.005,.19,.046,WHEAT)
        g.box(-.104,-.115,1.007,.164,.005,.011,BRASS)
        g.box(.13,-.118,1.182,.138,.004,.012,BRASS)
        g.sign('N',-.301,-.093,1.383,.049,.059,WHEAT)
        g.panel([(-.336,-.093,1.261),(-.301,-.093,1.354),(-.27,-.093,1.261),(-.301,-.093,1.285)],BRASS)

def library(f,theme,rng):
    # Small post-mounted door with exposed book spines behind the trim.
    paint,roof=theme
    f.post(0,0,-.115,.179,.181,LIMESTONE)
    f.box(0,0,.571,.134,.153,.892,CEDAR)
    f.box(0,0,.194,.179,.192,.091,IRON)
    for s in [-1,1]:
        f.beam((0,0,.517),(.294*s,0,.831),.043,CEDAR,4)
    f.box(0,0,.86,.819,.429,.073,paint)
    f.box(0,.172,1.147,.743,.066,.547,GREEN)
    for s in [-1,1]:
        f.box(s*.356,0,1.156,.062,.397,.615,paint)
        f.box(s*.367,-.201,1.154,.057,.054,.61,CHALK)
    f.box(0,0,1.123,.706,.403,.043,paint)
    f.box(0,0,1.432,.814,.427,.052,CHALK)
    for row,z in enumerate([.897,1.146]):
        x=-.302
        while x<.284:
            w=rng.choice([.045,.055,.078,.086])
            if x+w>.317:break
            h=rng.uniform(.143,.209 if not row else .246)
            c=rng.choice(('a93d37','aa7a38','855635','49836a','2d425f','bb7249','e0c998','54626c','7a414b'))
            f.box(x+w/2,-.029,z+h/2,w-.004,.219,h,c)
            for t in (.042,h-.028):
                f.box(x+w/2,-.144,z+t,w*.76,.009,.007,BRASS)
            x+=w
    for s in (-1,1):
        f.box(0,-.211,1.16+s*.257,.707,.034,.037,paint)
        f.box(s*.311,-.206,1.156,.029,.038,.539,paint)
        f.box(-.324,-.238,1.156+s*.184,.058,.015,.049,BRASS)
    f.box(0,-.21,1.12,.704,.041,.031,paint)
    f.beam((.292,-.251,1.102),(.292,-.251,1.169),.016,BRASS)
    f.box(.292,-.229,1.133,.024,.056,.023,IRON)
    for side in (-1,1):
        v=side*.179
        f.panel([(-.404,v,1.451),(.404,v,1.451),(0,v,1.701)],paint)
        x=side*.464
        f.panel([(x,-.288,1.419),(x,.259,1.419),(0,.259,1.723),(0,-.288,1.723)],roof)
        for k in range(6):
            y=-.288+.109*k
            f.beam((x,y,1.419),(0,y,1.724),.017,CHALK if k==0 else roof,4)
    f.beam((0,-.3,1.723),(0,.278,1.723),.022,COPPER)
    f.sign('BOOKS',0,-.187,1.53,.306,.073,WHEAT)
    medallion(f,0,-.194,1.617,.021,BRASS,7)

def float_station(f,theme,rng):
    # A striped boating float on a cedar rack, with an open coil of rope.
    paint,roof=theme
    for s in (-1,1):
        f.box(s*.311,.017,.753,.109,.143,1.786,CEDAR)
        f.box(s*.311,.017,1.51,.123,.156,.124,paint)
    for i in range(6):
        f.box(0,.018,.629+.159*i,.819,.084,.15,rng.choice([OAK,'wood:8f6948','wood:856044']))
    f.box(0,.019,1.401,.872,.174,.064,roof)
    for i in range(32):
        def pt(j,r):return (r*cos(j*tau/32),-.139,1.028+r*sin(j*tau/32))
        c=WHEAT if i%8 in (3,4) else 'e46632'
        f.beam(pt(i,.266),pt(i+1,.266),.067,c,7)
        f.beam(pt(i,.353+.021*sin(i*pi/4)),pt(i+1,.353+.021*sin((i+1)*pi/4)),.011,'e0c48b',4)
    for i in range(4):
        x=-.155+i*.104
        f.beam((x,-.053,.661),(x,-.182,.698),.014,IRON)
        for a in range(10):
            def loop(j):return (x+.064*cos(j*tau/10),-.126,.537+.156*sin(j*tau/10))
            f.beam(loop(a),loop(a+1),.011,'d9b575',4)

def fountain(f,theme,rng):
    # Two unequal bowls, curved taps, brass grates, raised ribs and a pet bowl.
    paint,edge=theme
    f.post(0,0,-.077,.128,.465,LIMESTONE)
    f.post(0,0,.098,.224,.253,edge)
    f.post(0,0,.173,1.167,.141,paint)
    for i in range(8):
        a=i*tau/8
        f.post(.138*cos(a),.138*sin(a),.211,.894,.014,IRON)
    f.post(0,0,.817,.869,.159,BRASS)
    f.post(0,0,1.152,1.201,.166,edge)
    for s,z in [(1,.94),(-1,.724)]:
        x=s*.309
        f.box(s*.18,0,z-.099,.402,.141,.096,paint)
        f.beam((0,0,z-.311),(x,0,z-.118),.057,paint)
        f.post(x,0,z-.12,z-.063,.14,paint)
        f.post(x,0,z-.066,z-.031,.183,edge)
        f.post(x,0,z-.032,z-.017,.163,'metal:909f9d')
        f.post(x,0,z-.019,z-.011,.118,'metal:344a46')
        for i in range(-2,3):
            f.box(x,i*.037,z-.01,.184,.013,.007,'metal:b0bcbf')
        arch(orient(f,x,0,z),0,.124,-.038,.134,.119,.019,'metal:c8d4cf')
        f.box(x,-.168,z-.08,.122,.041,.044,BRASS)
    f.post(0,-.248,.114,.196,.142,edge)
    f.post(0,-.248,.196,.201,.121,'metal:869d99')

def scorecard(f,theme,rng):
    # Fictional flip-card fixture. Detached from playable facilities.
    paint,edge=theme
    for s in (-1,1):
        f.box(s*.474,0,.793,.084,.091,1.756,IRON)
        f.box(s*.474,0,1.655,.112,.105,.072,BRASS)
    f.box(0,0,1.269,1.019,.114,.681,paint)
    f.box(0,0,1.611,1.106,.153,.063,edge)
    f.box(0,0,.922,1.063,.183,.061,edge)
    for s,name in [(1,'AWAY'),(-1,'HOME')]:
        x=.226*s
        f.sign(name,x,-.062,1.485,.31,.071,WHEAT)
        f.box(x,-.074,1.201,.376,.051,.366,'162927')
        for k in (-1,1):
            u=x+k*.089
            f.box(u,-.106,1.197,.164,.018,.309,'f0dfbe')
            f.sign('0',u,-.119,1.203,.119,.217,SEAL if s==1 else SLATE)
            f.box(u,-.122,1.202,.163,.011,.009,IRON)
            f.box(u,-.104,1.364,.041,.079,.051,IRON)

def canopy():
    # Hang a soft catenary inside each open arch, above the public walkway.
    m=Mesh('Jones | Gazebo festival lights')
    z=ground(1.7,4.2)+.614
    for i in range(8):
        a=pi*i/4
        f=Frame(m,1.7+4.79*cos(a),4.2+4.79*sin(a),a+pi/2,z)
        def pt(j):
            u=.393*(j-5)
            return (u,0,2.426-.143*(1-(u/1.965)**2))
        for j in range(10):
            f.beam(pt(j),pt(j+1),.009,IRON,4)
        for j in range(1,10):
            x,y,h=pt(j)
            f.post(x,y,h-.051,h+.008,.029,IRON)
            f.post(x,y,h-.066,h-.045,.038,BRASS)
            f.post(x,y,h-.119,h-.064,.042,AMBER if j%2 else CREAM)
        # Folded brass gussets catch a little light beside the arch.
        for side in (-1,1):
            x=side*1.769
            f.beam((x,0,2.496),(x,0,2.326),.016,BRASS)
            f.beam((x,0,2.33),(side*1.926,.026,2.209),.019,BRASS)
    obj=m.finish()
    obj['asset_id']='canton:prop:jones-lights'
    obj['revision']=1
    obj['tier']='fictional'

def chess():
    m=Mesh('Jones | Glazed outdoor checkers')
    for j,(x,y) in enumerate([(-8.5,.25),(11.38,-.22),(-8.78,22.74)]):
        z=ground(x,y)+.093+.764+.065/2
        f=Frame(m,x,y,(j-1)*.041,z)
        f.box(0,0,.009,.707,.707,.018,BRASS)
        for i in range(8):
            for k in range(8):
                u,v=(i-3.5)*.084,(k-3.5)*.084
                dark=(i+k)%2==0
                f.panel([(u+a*.042,v+b*.042,.02) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))],SLATE if dark else WHEAT)
                if not dark or j==1:continue
                if j==0 and k in (3,4): continue
                if j==2 and (i*5+k*7)%3: continue
                f.post(u,v,.021,.041,.032,SEAL if k<4 else 'e2be79')
    obj=m.finish()
    obj['asset_id']='canton:prop:jones-checkers'
    obj['revision']=1
    obj['tier']='fictional'

def surveyed_blocks():
    blocks=Index()
    def add(r):
        blocks.add(r,r)
    for file in ('buildings','additions'):
        for row in read(file):
            for p in row.get('parts') or [row['p']]:add(p)
    for file in ('life-obstacles','parks','landmarks','square','trade','stoops','yards','access'):
        for p in read(file).get('obstacles',[]):add(p)
    for row in read('city')['spawns']+read('landmarks')['spawns']:
        add(rectangle(*row['pose'],1.62,1.62))
    for p in data['water']:add(p[0])
    for r in data['roads']+data['otherRoads']:
        for p in segments(r['p'],r['w']*2+1.18):add(p)
    for r in read('parks')['routes'].values():
        for p in segments(r,2.12):add(p)
    for p in segments(read('landmarks')['wallace'],2.9):add(p)
    # Restrict the stem index to the park neighborhoods.
    sites=[p for p in read('parks')['routes'].values()]+[[[0,0]]]
    bins={(int(x//48)+i,int(y//48)+j) for route in sites for x,y in route for i in (-1,0,1) for j in (-1,0,1)}
    for x,y,h,*_ in samples():
        if (int(x//48),int(y//48)) in bins:
            r=min(.85,.145+.039*h)
            add(rectangle(x,y,0,r,r))
    # Catch non-solid flower beds, pitch details and scenery missed by navigation.
    trees=[]
    for name in ('parks','square','landmarks'):
        bpy.ops.wm.open_mainfile(filepath=str(ROOT/'scenes'/(name+'.blend')),load_ui=False,use_scripts=False)
        for obj in bpy.context.scene.objects:
            if obj.type!='MESH' or obj.hide_render:continue
            bbox=[obj.matrix_world@Vector(corner) for corner in obj.bound_box]
            if min(c.x for c in bbox)>100 and name=='square':continue
            tree=BVHTree.FromPolygons([obj.matrix_world@v.co for v in obj.data.vertices],
                                      [p.vertices[:] for p in obj.data.polygons])
            trees.append((min(c.x for c in bbox),max(c.x for c in bbox),
                          min(c.y for c in bbox),max(c.y for c in bbox),tree))
    def occupied(f,width,depth):
        p=bounds(f,width+.19,depth+.19)
        if blocks.occupied(p):return True
        if max(abs(ground(x,y)-f.datum) for x,y in p)>.076:return True
        for x0,x1,y0,y1,t in trees:
            if not x0-2<f.x<x1+2 or not y0-2<f.y<y1+2:continue
            for i in range(-6,7):
                for j in range(-4,5):
                    x,y=f.xy((width+.18)*i/12,(depth+.18)*j/8)
                    if t.ray_cast((x,y,ground(x,y)+.148),(0,0,1),2.11)[0] is not None:
                        return True
        return False
    return add,occupied

TREATMENTS={
    'Wallace entrance': (library,(GREEN,'roof:7b493c')),
    'South playground': (fountain,(VERDE,IRON)),
    'Anderson': (library,(RUBY,'roof:41494d')),
    'Dean': (fountain,(SEAL,BRASS)),
    'Lincoln': (library,('wood:28566c','roof:80362e')),
    'Eastview':(fountain,(BLUE,SLATE)),
    'Westview':(library,('wood:805637','roof:53503e')),
    'Big Creek':(fountain,(IRON,BRASS)),
    'Lakeland play':(library,('wood:496a62','roof:38425a')),
    'Lakeview':(library,('wood:864e49','roof:385c63')),
    'Lakeland pier':(float_station,(VERDE,SLATE)),
    'Marina':(float_station,(BLUE,SEAL)),
    'Sebree':(float_station,(SEAL,IRON)),
    'The Docks':(float_station,(VERDE,BRASS)),
    'Big Creek courts':(scorecard,(IRON,VERDE)),
    'East diamonds':(scorecard,(SLATE,SEAL)),
    'Athletic Park':(scorecard,('metal:473252',BRASS)),
}
SIZE={library:(.93,.579),fountain:(1.03,.93),float_station:(.88,.47),scorecard:(1.11,.198),cast_map:(1.35,.59)}

def eligible_positions(route):
    for a,b in zip(route,route[1:]):
        angle=atan2(b[1]-a[1],b[0]-a[0])
        g=Frame(None,*a,angle)
        for offset in (1.72,2.18,2.61,3.02):
            for fraction in (.455,.741,.178,.844,.351,.61):
                for side in (-1,1):
                    yield g.local(fraction*dist(a,b),side*offset,pi if side<0 else 0)

def build(out):
    assert bpy.app.version==(5,3,1) and bpy.app.version_cycle=='release'
    assert not bpy.context.preferences.filepaths.use_scripts_auto_execute
    out.mkdir(parents=True,exist_ok=True)
    for name in ('greenway.blend','park-obstacles.json','greenway.json'):
        if (out/name).exists():raise FileExistsError('Use an empty staging folder')
    add,occupied=surveyed_blocks()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    scene['layer']='Original public park furniture, scenic interpretation'
    scene['revision']=1
    rings=[]
    register=[]
    def install(area,model,theme,candidates):
        width,depth=SIZE[model]
        for f in candidates:
            if occupied(f,width,depth):continue
            # The South approach has a narrow planted pinch point. Leave a full standing pad.
            if area=='South playground' and occupied(f.local(0,-.969),.494,.529):continue
            slug=area.lower().replace(' ','-')
            name=model.__name__.replace('_','-')
            f.m=Mesh(area+' | '+name)
            if model==cast_map:
                model(f)
            else:
                model(f,theme,Random(slug))
            obj=f.m.finish()
            obj['asset_id']='canton:prop:'+slug+'-'+name
            obj['tier']='fictional'
            obj['revision']=1
            # The footing and collision proxy are separate from the mesh.
            w,d={library:(.809,.438),float_station:(.822,.323),scorecard:(1.046,.178)}.get(model,(width,depth))
            p=bounds(f,w,d)
            add(p)
            register.append(dict(id=obj['asset_id'],area=area,fixture=name,position=[round(v,5) for v in f.p(0,0,0)],
                                 rotation=round(f.a,6),collision=len(rings),triangles=len(obj.data.loop_triangles)))
            rings.append(p)
            return
        print('Skipped because of geometry',area)
    canopy()
    chess()
    install('Jones west',cast_map,None,[Frame(None,-4.437,-4.013,.233),Frame(None,-4.617,-4.103,.21),
                                        Frame(None,-3.613,-13.091,pi/2)])
    install('Jones east',library,('wood:1e5549','roof:693b32'),
            [Frame(None,7.142,-4.138,-.22),Frame(None,7.383,-4.191,-.15),Frame(None,7.076,-12.929,-pi/2)])
    for area,route in read('parks')['routes'].items():
        install(area,*TREATMENTS[area],eligible_positions(route))
    assert len(rings)>=17
    bpy.context.view_layer.update()
    stats=dict(source='atlas/author/blender-parks.py',tier='fictional',
               basis='Original scenic furniture on established v22 game paths. No new claim about real facilities.',
               meshes=len(scene.objects),triangles=sum(len(o.data.loop_triangles) for o in scene.objects),
               fixtures=register)
    (out/'park-obstacles.json').write_text(json.dumps(rings,indent=2)+'\n')
    (out/'greenway.json').write_text(json.dumps(stats,indent=2)+'\n')
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'greenway.blend'),compress=True,relative_remap=False)
    print('Parks',stats['meshes'],'meshes',stats['triangles'],'triangles',len(rings),'new obstacles')

if __name__=='__main__':build(Path(sys.argv[sys.argv.index('--')+1]).resolve())
