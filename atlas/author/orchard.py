"""Rebuild the seven mature canopy studies in a copy of the parked fleet library."""
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import sys
import json
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0,str(ROOT / "author"))
from kit import Mesh

# Width at the middle branches, rise of the lowest branch, variation in
# the natural lean of the original canopy fit, shade green and outer highlights.
TREES = [
    ("Bur oak",         3.76, 4.8, .12, (54,75,43), (141,150,68)),
    ("Sugar maple",     3.59, 4.4, .23, (71,83,39), (172,164,62)),
    ("Silver maple",    3.34, 5.0,1.27, (49,79,57), (129,153,81)),
    ("Sloping oak",     3.61, 4.6,1.42, (56,80,44), (148,162,72)),
    ("Park white oak",  5.18, 4.2, .32, (53,70,40), (143,148,57)),
    ("Park red maple",  4.62, 4.0, .14, (69,79,36), (170,158,62)),
    ("Park elm",        4.97, 5.0, .69, (47,74,43), (128,144,67)),
]


def species(idx):
    title, width, low, lean, shade, light = TREES[idx]
    featured = idx >= 4
    random = Random(864359+idx*27)
    u = random.uniform
    obj = Mesh(f"Tree {idx}")
    cards = 0
    sheet_area = 0.
    def direction(a):
        return Vector((cos(a),sin(a),0))
    def height(z):
        return Vector((0,0,z))
    def swatch(family,values):
        return family+":"+''.join('%02x'%max(1,min(255,int(i))) for i in values)
    def wood(gain):
        return swatch("wood",[val*gain for val in (103,84,62)])
    def limb(knots,radii,count,twist=.10):
        # Parallel transport the ring about the bent axis. A subtle persistent
        # flute and the narrow ochre ridges follow the wood grain into the fork.
        before = None
        phase = u(0,tau)
        lips = [u(.886,1.19) for i in range(count)]
        paint = [u(.75,1.17) for i in range(count)]
        for k,(p,r) in enumerate(zip(knots,radii)):
            forward = (knots[min(k+1,len(knots)-1)]-knots[max(k-1,0)]).normalized()
            if k==0:
                t = forward.orthogonal().normalized()
            v = forward.cross(t).normalized()
            t = v.cross(forward)
            def station(i):
                a = phase + tau*i/count + twist*k
                return p + (cos(a)*t+sin(a)*v)*r*lips[i]
            ring = [station(j) for j in range(count)]
            if before:
                for j in range(count):
                    side = [before[j-1],before[j],ring[j]]
                    if r:
                        side.append(ring[j-1])
                    obj.face(side,wood(paint[j]*u(.94,1.05)))
            before = ring

    def spray(center,span,angle,tilt,spin,exposure):
        # Bend each sheet over its own diagonal. The irregular margins overlap
        # at several depths, avoiding a tight row of identical crossed planes.
        nonlocal cards,sheet_area
        axis = direction(angle)
        vertical = direction(angle+pi/2)*sin(tilt) + height(cos(tilt))
        normal = axis.cross(vertical)
        axis,vertical = cos(spin)*axis+sin(spin)*vertical, cos(spin)*vertical-sin(spin)*axis
        w,h = span*u(.46,.55),span*u(.423,.552)
        fold = u(.065,.174)*span
        points = []
        for x,y in ((-1,-1),(1,-1),(1,1),(-1,1)):
            points.append(center+axis*(x*w*u(.85,1.135))+vertical*(y*h*u(.84,1.14))
                          +normal*(x*y*fold+u(-.05,.05)*span))
        strength = max(.04,min(1.08,.13+(center.z-4.1)*.104+exposure+u(-.125,.125)))
        green = [a+(b-a)*strength for a,b in zip(shade,light)]
        obj.face(points,swatch("leaves",green))
        cards += 1
        sheet_area += 4*w*h

    # The landing point and nominal trunk clearance are kept at the origin.
    # Above the walking corridor a twisted leader wanders away from the fork.
    twist = u(-.7,.7)
    base = Vector((0,0,0))
    scale = 1.10 if featured else .968
    stem = [base-height(.335),base+height(.095),Vector((-.019,.035,.42)),
            Vector((.025,.045,1.46)),Vector((.08*lean,-.083,2.67)),
            Vector((.21*lean,.09,3.78)),Vector((.56*lean+.12,.18,5.17)),
            Vector((.77*lean-.17,-.23,6.92)),Vector((lean+.21,.33,8.53)),
            Vector((lean-.14,.45,10.48))]
    radii = [.454,.39,.323,.289,.276,.212,.165,.128,.081,.016]
    limb(stem,[r*scale for r in radii],13 if featured else 7,.067)
    for k in range(9 if featured else 5):
        angle = k*2.394 + u(-.219,.187)
        off = direction(angle)
        elbow = direction(angle+u(-.42,.42))
        if featured:
            limb([off*.19+height(u(.45,1.1)),off*.348+height(.225),
                  elbow*.51+height(.079),elbow*u(.73,.92)-height(.083)],
                 [.115,.135,.076,0],4)
        else:
            obj.face([off*.263+height(.68),off*.27+.17*direction(angle+.98),
                      elbow*.69-height(.102),off*.27+.17*direction(angle-.98)],wood(.90))
    # Two years of growth connect the lower spreading scaffolds to upper
    # upright leaders. Their unequal heights keep the gaps above the walk.
    n = 14 if featured else 8
    for k in range(n):
        progress = k/(n-1)
        a = twist + idx*.733 + k*2.395 + u(-.29,.31)
        outside = direction(a)
        radius = width*(.93+.18*sin(pi*progress)-.448*progress**3)*u(.88,1.08)
        if idx==6:
            radius *= .79+.235*sin(pi*progress)
        level = low + (10.18-low)*progress + u(-.34,.27)
        root = stem[4+int(progress*3.66)]
        tip = (direction(0)*lean*(.53+.52*progress)+outside*radius+height(level))
        swing = direction(a+pi/2)*u(-.52,.64)
        elbow = root.lerp(tip,.335)+swing+height(u(.18,.65))
        joint = root.lerp(tip,.71)+swing*.42+height(u(-.27,.14))
        thick = scale*u(.143,.197)*(1-.39*progress)
        limb([root,elbow,joint,tip],[thick,thick*.779,thick*.492,thick*.16],6 if featured else 4)
        # Forking spurs follow the local branch, including the underside.
        bend = -1 if k%2 else 1
        buds = [tip]
        for j in range(3 if featured else 1):
            sign = bend*(-1 if j==1 else 1)
            pivot = [joint,elbow,tip][j]
            angle = a+sign*u(.72,1.6)
            end = pivot+direction(angle)*u(.59,1.39) + height(u(.24,1.16) if j!=2 else u(-.71,.25))
            if featured:
                ridge=pivot.lerp(end,.52)+outside*.21+height(.16)
                limb([pivot,ridge,end],[.064,.043,0],4)
                tuft = ridge+direction(angle-sign*1.51)*u(.49,.78)+height(u(-.3,.5))
                limb([ridge,tuft],[.026,0],3)
                spray(tuft, u(.89,1.66), angle+1.72,u(-.58,.61),u(-1.2,1.2),-.08)
            else:
                limb([pivot,end],[.065,0],3)
            buds.append(end)
        for order,bud in enumerate(buds):
            # Broad bent interior fans, outward-facing crown and sloping fringes.
            span = u(2.43,3.10) if featured else u(2.99,3.55)
            if order==3:
                span *= .697
            spray(bud,span,a+1.48+u(-.47,.55),u(-.52,.37),u(-1.42,1.21),-.079)
            offset = height(u(.27,.78))+direction(a+order*1.75)*u(.19,.68)
            spray(bud+offset,span*.96,a+order*.92,u(.42,1.25),u(-1.12,1.35),.038)
        if featured or k%2==0:
            spray(joint+height(.209),u(2.88,3.72),a+u(-.28,.47),-.97,u(-.48,.69),-.066)
        if featured:
            # A drooping tertiary spray breaks the edge below the main crown.
            apron = tip+outside*.59+height(u(-.6,.17))
            spray(apron,u(1.3,2.08),a+1.54,u(-.36,.26),u(-.78,.86),.015)

    for k in range(14 if featured else 9):
        a = k*2.399 + twist
        z = 5.51+(k%5)*1.29+u(-.33,.32)
        pos = direction(a)*u(.35,1.28) + direction(0)*lean*.79 + height(z)
        spray(pos,u(3.24,4.13),a+1.17,u(-1.18,1.13),u(-1.42,1.29),-.138)
    for k in range(7 if featured else 4):
        a=twist+k*2.396
        peak=direction(0)*lean+direction(a)*u(.56,1.45)+height(u(9.96,10.98))
        spray(peak,u(2.5,3.34),a+1.64,u(-.44,.86),u(-1.19,1.16),.044)

    model = obj.finish()
    model["design"] = title
    model["origin_note"] = "Existing placement and navigation anchor. Author-estimated crown."
    coords = [Vector(v) for v in model.bound_box]
    return dict(name=title,triangles=len(model.data.loop_triangles),leafFans=cards,
                fanArea=round(sheet_area,2),bounds=[[round(func(x[j] for x in coords),3)
                for j in range(3)] for func in (min,max)])


def build(dest):
    if bpy.app.version != (5,3,1) or bpy.context.preferences.filepaths.use_scripts_auto_execute:
        raise ValueError("Use Blender 5.3.1 with auto-execution disabled")
    dest.mkdir(parents=True,exist_ok=True)
    target = dest / "nursery.blend"
    if target.exists():
        raise FileExistsError(target)
    source = ROOT / "cities/canton/scenes/nursery.blend"
    bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False,use_scripts=False)
    scene = bpy.context.scene
    if bpy.data.libraries or bpy.data.texts or len(scene.objects)!=13:
        raise ValueError("Unexpected nursery input")
    for i in range(7):
        old = scene.objects[f"Tree {i}"]
        mesh = old.data
        bpy.data.objects.remove(old,do_unlink=True)
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)
    scene.unit_settings.system="METRIC"
    scene["source"]="Original mature canopy studies and v22 parked fleet"
    scene["leaf_texture"]="atlas/packs/canton/crown.webp"
    report = {f"Tree {i}":species(i) for i in range(7)}
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,relative_remap=False)
    bpy.ops.wm.open_mainfile(filepath=str(target),load_ui=False,use_scripts=False)
    for name, row in report.items():
        m = bpy.context.scene.objects[name]
        assert tuple(m.location)==(0,0,0)
        assert len(m.data.loop_triangles)==row["triangles"]
        assert m.bound_box[0][2]<0 and 11<m.bound_box[-2][2]<14.75
        print(name,row,flush=True)
    (dest/"nursery.json").write_text(json.dumps(report,indent=2)+"\n")


if __name__=="__main__":
    build(Path(sys.argv[sys.argv.index("--")+1]).resolve())
