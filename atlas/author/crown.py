"""Draw an original broadleaf cutout from seed. Requires Python 3.12 and Pillow 13."""
from math import cos, sin, pi
from cmath import phase
from pathlib import Path
from random import Random
import sys

from PIL import Image, ImageDraw

SIDE = 1536
AA = 2
N = SIDE * AA


def grow(output):
    rng = Random(20857)
    u = rng.uniform
    image = Image.new("RGBA", (N,N), (156,166,137,0))
    pen = ImageDraw.Draw(image)
    def at(p):
        return (round(p.real*N), round(p.imag*N))
    def vec(a,r):
        return complex(cos(a),sin(a))*r
    def hue(v,warm):
        return tuple(max(17,min(255,int(c))) for c in (v+warm,v,v-1.24*warm)) + (255,)
    def line(pts,color,width):
        pen.line([at(p) for p in pts],color,width=max(1,round(N*width)))
    def face(pts,color):
        pen.polygon([at(p) for p in pts],color)
    def shoot(a,b,r):
        perp = (b-a)*1j/abs(b-a)
        face([a-r*perp,a+r*perp,b+.56*r*perp,b-.56*r*perp],(129,89,63,255))
        line([a+.66*r*perp,b+.31*r*perp],(169,132,97,255),r*.43)
    # A variable five-lobed outline with two scalloped margins. Each blade
    # turns independently about its petiole. Edges fold about a golden rib.
    profile = [(.065,.22),(.12,.47),(.177,.43),(.20,.543),(.27,.465),(.344,.515),
               (.334,.36),(.405,.324),(.485,.388),(.559,.36),(.65,.45),
               (.64,.367),(.726,.355),(.691,.275),(.59,.129),(.69,.132),
               (.714,.199),(.784,.108),(.871,.116),(1,0)]
    def blade(root,angle,size,tone,warm):
        axis = vec(angle,size)
        y = axis * 1j * u(.57,1.08)
        flex = y * u(-.23,.23)
        shadow = u(-32,31)
        color = tone + u(-37,28)
        warm += u(-12,19)
        lines = []
        for side in [-1,1]:
            fold = color + shadow*side
            edge = [root+axis*x+y*side*t*u(.94,1.07)+flex*x*x for x,t in profile]
            mid = [root+axis*x+flex*x*x for x,_ in profile]
            face([root]+edge+mid[::-1],hue(fold,warm))
            for j in (3,5,10,12,16):
                base = mid[max(0,j-6)]
                face([base,edge[j-2],edge[j-1],edge[j]],hue(fold+u(-17,19),warm+5))
                lines.append((base,edge[j]))
            if fold>176:
                line(edge[7:14],hue(fold+27,warm+9),.00044)
        vein = hue(color+32,warm+14)
        line([root,root+.53*axis+.27*flex,root+axis+flex],vein,.0006)
        for base,tip in lines:
            line([base,tip],vein,.00029)
    # Real gaps between neighboring branch tips are important for cutout
    # filtering. Build outward and then through the crown toward the observer.
    hub = complex(.504,.385)
    arms = [(.10,.50),(.16,.71),(.25,.81),(.44,.89),(.57,.86),
            (.715,.836),(.805,.714),(.908,.585),(.84,.365),(.685,.217),
            (.531,.152),(.385,.102),(.236,.235),(.147,.351)]
    for layer in range(3):
        targets = list(arms)
        rng.shuffle(targets)
        if layer==2:
            targets=targets[:7]
        for x,y in targets:
            target = complex(x,y)
            tip = hub+(target-hub)*(1-.235*layer)+vec(u(-pi,pi),u(.008,.049))
            start = hub+vec(u(-pi,pi),u(.004,.013))
            node = start+(tip-start)*complex(.5,u(-.26,.26))
            shoot(start,node,.0032)
            shoot(node,tip,.00151)
            for k in range((7,5,4)[layer]):
                foot = node + (tip-node)*u(-.34,1.03)
                angle = phase(tip-node) + (-1 if k%2 else 1)*u(.34,1.61)
                ray = vec(angle,u(.046,.104))
                if abs(foot+ray-.5-.5j)>.43:
                    ray *= .54
                shoot(foot,foot+ray,.0015)
                light = 139+layer*14+u(-22,39)+31*foot.imag
                for j in range(7):
                    base = foot + ray*(j+1)/8
                    a = angle + (-1 if j%2 else 1)*u(.19,1.8)
                    stem = vec(a,u(.006,.019))
                    line([base,base+stem],(150,120,95,255),.00094)
                    growth = u(.027,.061)
                    point = base+stem+vec(a,growth)
                    if not (.02<point.real<.98 and .023<point.imag<.977):
                        continue
                    blade(base+stem,a,growth,light+j*3,u(-8,13)+11*foot.imag)
    for k in range(11):
        a = .59*k + u(-.24,.24)
        ray=vec(a,u(.079,.152))
        shoot(hub,hub+ray,.0018)
        for n in range(11):
            blade(hub+ray*(n+1)/11,a+(-1 if n%2 else 1)*u(.17,1.46),
                  u(.028,.057),u(145,214),u(-2,13))
    # Alpha, including deliberate sky holes, is preserved through the bake.
    image = image.resize((SIDE,SIDE),Image.Resampling.LANCZOS)
    a=image.getchannel("A")
    coverage = sum(a.histogram()[103:]) / SIDE**2
    print("Cutout coverage",round(coverage,4))
    output.parent.mkdir(parents=True,exist_ok=True)
    if output.exists():
        raise FileExistsError(output)
    image.save(output,format="WEBP",quality=93,method=6,exact=True)


if __name__=="__main__":
    grow(Path(sys.argv[1]))
