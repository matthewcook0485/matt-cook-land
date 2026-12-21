"""Hand-set district accents, workshop and shop details, pavement scars and curb drift."""
from collections import Counter
from math import cos, sin, pi, tau, hypot, dist
from random import Random

from kit import Mesh, Tiles
from land import data, ground, drape, _shift, _stations, _trim, _line, _PARK_IDS, _TRIM, ALLEY
from square import Front, RINGS, IRON, ZINC, BRASS, IVORY, LIGHT, PINE

ENAMEL = "metal:#1c3542"
TERRA = "metal:#b44931"
GLOW = "light:#ff913b"
BRONZE = "metal:#85522e"


def finish(mesh, theme, ident=None):
    obj = mesh.finish()
    if not obj:
        return
    obj["art"] = theme
    obj["evidence"] = "scenic"
    if ident is not None:
        obj["parent_outline"] = ident


def row(m, ident, a, b):
    p = RINGS[ident]
    return Front(m, p[1], p[2]).inset(a, b, 0)


def star(f, x, y, d, r, ink, rays=4):
    f.face([(x + r * cos(pi / 2 + k * pi / rays) * (1 if k%2 == 0 else .33),
             y + r * sin(pi / 2 + k * pi / rays) * (1 if k%2 == 0 else .33), d)
            for k in range(2*rays)] , ink)


def theater():
    # The saved marquee projects over the last 4.9 m. Fix the blade at the
    # opposite end of the poster wall between the corner pier and first sash.
    m = Mesh("Majestic | brass-edged porcelain blade")
    f = row(m, 1979, 24.7, 40.65)
    x = .561
    ruby = "metal:#9d2732"
    warm = "light:#ffdc96"
    for h in (4.452, 8.835):
        f.b(x,h,.136,.355,.516,.31,BRONZE)
        f.b(x,h,1.143,.155,.18,2.284,IRON)
        f.rod((x,h-.99,.096),(x,h-.05,.85),.058,BRONZE)
        for k in (-1,1):
            f.post(x,h,1.33+k*.574,.06,.377,BRASS)
    f.b(x,6.647,1.33,.409,4.163,1.551,BRASS)
    f.b(x,6.647,1.33,.464,4.012,1.422,ruby)
    for h in (4.866,8.431):
        f.b(x,h,1.33,.511,.097,1.712,BRASS)
    # Both faces read forward, even walking back from Chestnut.
    for s in (1,-1):
        g = Front(m, f.p(x,0,1.33+s*.718)[:2],f.p(x,0,1.33-s*.718)[:2],f.base)
        z = g.w / 2
        g.plate(z-.547,z+.547,5.014,8.278,.246,ENAMEL)
        for k in (-1,1):
            g.plate(z+k*.518-.017,z+k*.518+.017,5.042,8.249,.262,warm)
            for j in range(13):
                g.disc(z+k*.633,5.128+.254*j,.277,.046,LIGHT,8)
        for j,symbol in enumerate("FILM"):
            g.letter(symbol,z,7.687-.674*j,.274,.19 if j==1 else .561,.488,warm)
        for h in (5.239,8.061):
            star(g,z,h,.268,.164,GLOW)
    for j in range(9):
        f.disc(x,5.199+j*.363,2.122,.075,warm,9)
    finish(m, "Theatre blade | invented ornament", 1979)

    # A row of recessed bulbs and ticket-wicket detailing on the eight
    # existing head panels; keep the illuminated curved marquee unobscured.
    m = Mesh("Majestic | house lights and lobby trim")
    f = row(m, 1979, 24.7, 40.65)
    for j in range(8):
        u = .785 + 1.395*j
        f.b(u,3.873,.365,1.194,.582,.069,BRONZE)
        f.plate(u-.554,u+.554,3.635,4.116,.414,"#392329")
        for s in (-1,1):
            f.b(u+s*.299,3.879,.437,.275,.064,.054,BRASS)
        star(f,u,3.881,.439,.218,warm)
    for left,right in ((.32,3.31),(5.43,8.719)):
        u = (left+right)/2
        f.b(u,.566,.314,right-left,.697,.181,"metal:#53232c")
        for h in (.296,.748,.923):
            f.b(u,h,.433,right-left,.043,.067,BRASS)
        n = 12
        for j in range(n):
            f.b(left+(j+.5)*(right-left)/n,.522,.421,.055,.422,.051,BRONZE)
    u = 7.074
    f.b(u,1.948,.354,2.065,1.732,.242,BRASS)
    f.b(u,1.948,.489,1.961,1.633,.112,ENAMEL)
    f.letter("BOX OFFICE",u,2.494,.567,1.642,.237,warm)
    f.plate(u-.815,u+.815,1.291,2.226,.559,"glass:#2b3845")
    f.disc(u,1.847,.581,.194,BRONZE)
    f.disc(u,1.847,.597,.138,IRON)
    for j in range(-2,3):
        f.plate(u-.096,u+.096,1.84+.04*j,1.855+.04*j,.609,BRASS)
    f.b(u,1.22,.531,2.082,.105,.389,BRASS)
    finish(m, "Ticket wicket | exterior display", 1979)


def plaza():
    m = Mesh("Opera House Plaza | music walk and festoons")
    for side in (-1,1):
        # The festoons are slung between the existing arched ribs, at the
        # middle of their 2.008–2.186 m radial profile.
        for j in range(4):
            x = 41 + 3.54*j
            def point(t):
                q = x+3.54*t
                return q,10.5+1.432*side,ground(q,10.5)+4.66-1.626*t*(1-t)
            for k in range(7):
                m.beam(point(k/7),point((k+1)/7),.016,IRON,4)
            for k in range(1,7):
                u,v,h = point(k/7)
                m.cyl(u,v,h-.043,.04,.102,BRONZE,6)
                m.cyl(u,v,h-.131,.073,.097,LIGHT if (k+j)%4 else GLOW,7)
    f = Front(m,(38,10.5),(38,9.5))
    for s in (-1,1):
        # Original bass and treble marks on panels attached to the arch piers.
        u = 2.39*s
        f.b(u,1.694,.549,.797,1.729,.121,BRASS)
        f.b(u,1.694,.616,.739,1.663,.047,PINE)
        for i in range(5):
            f.plate(u-.326,u+.326,1.43+.122*i,1.447+.122*i,.653,BRASS)
        for t in (-1,1):
            x = u+t*.148
            h = 1.553+t*s*.101
            f.disc(x,h,.669,.111,IVORY)
            f.plate(x+.074,x+.106,h,h+.594,.67,IVORY)
        f.face([(u-.072,2.117-s*.101,.672),(u+.254,2.117+s*.101,.672),
                (u+.254,2.228+s*.101,.672),(u-.072,2.228-s*.101,.672)],IVORY)
        f.letter("PLAZA",u,1.087,.669,.562,.163,IVORY)
    # Enamel sun rays on the exposed metal band at the north end of the square.
    g = row(m,3537,0,8.05)
    g.b(4.025,4.91,.315,3.601,2.047,.124,"metal:#1b4d50")
    g.disc(4.025,5.103,.4,.383,GLOW,28)
    for k in range(13):
        a = k*pi/12
        g.rod((4.025+.475*cos(a),5.103+.475*sin(a),.403),
              (4.025+(.73 if k%2 else .842)*cos(a),5.103+(.707 if k%2 else .816)*sin(a),.403),.024,BRASS,5)
    g.letter("C A N T O N",4.025,4.407,.412,3.097,.401,IVORY)
    finish(m, "Original decorative metalwork | east side and plaza")


def industry(m, f, outline):
    """Distinct mechanical silhouettes for three fictional works, all measured from the roof."""
    h = outline["h"]
    i = outline["id"]
    accent = {966:TERRA,1868:BRASS,5596:"metal:#397976"}[i]
    # All three are flat-roofed. Place equipment in the first six metres,
    # clear of the sampled housings farther back on the Terra deck.
    if i == 966:
        # A split sawtooth monitor looking over the service desk.
        for j in range(3):
            left = f.w*.5 + 3.17*(j-1) - 1.527
            right = left+3.054
            peak = h+1.571
            y = h+.321
            f.b((left+right)/2,h+.125,-3.156,3.096,.394,4.932,IRON)
            for a,b in ((left,right),(left-.073,right+.073)):
                if b == right:
                    for d in (-.701,-5.601):
                        f.face([(a,y-.035,d),(b,y-.035,d),(b,peak,d)],"metal:#617176")
                else:
                    f.face([(a,y,-.624),(b,peak+.113,-.624),(b,peak+.113,-5.663),
                            (a,y,-5.663)],"roof:#42545e")
                    f.rod((a,y-.027,-.626),(b,peak+.102,-.626),.058,accent,4)
            f.b(right, (peak+y)/2, -3.151, .106,peak-y,4.891,IRON)
            for k in range(4):
                f.b(right+.055,(peak+y)/2,-1.341-k*1.197,.054,peak-y-.142,1.104,"glass:#537783")
        # Paired enamel industrial graphics frame the original roll-up bays.
        for s in (-1,1):
            u = f.w*.5+s*4.09
            f.b(u,3.022,.253,.736,1.129,.191,BRONZE)
            f.plate(u-.336,u+.336,2.496,3.55,.365,ENAMEL)
            f.disc(u,3.116,.38,.217,BRASS,12)
            f.disc(u,3.116,.394,.147,ENAMEL,12)
            f.letter("OT",u,2.697,.379,.462,.201,IVORY)
    else:
        # Separate blower clusters. Swept galvanized elbows return to the roof.
        for k in range(2 if i == 1868 else 3):
            u = 4.23 + k*3.352
            y = h+(3.26 if i == 1868 else 2.14)-.274*(k%2)
            f.b(u,h+.26,-3.57,1.742,.568,1.668,IRON)
            f.post(u,(h+y)/2,-3.57,.543,y-h,ZINC,12)
            for t in (.54,1.077,y-h-.078):
                f.post(u,h+t,-3.57,.57,.088,accent,12)
            f.post(u,y+.122,-3.57,.663,.149,IRON,12)
            # A plenum runs from the blower foot to a second roof penetration.
            f.b(u,h+.619,-2.427,.467,.424,1.593,ZINC)
            f.rod((u,h+.618,-1.791),(u,h-.091,-1.791),.218,IRON,8)
            f.b(u,h+.717,-2.135,.545,.172,.331,accent)


def shop_card(f, x, label, accent, body):
    """Small window graphics drawn directly as original enameled shapes."""
    f.b(x,1.442,.101,.848,1.139,.12,BRONZE)
    f.plate(x-.394,x+.394,.9,1.979,.179,IVORY)
    f.plate(x-.345,x+.345,.952,1.927,.191,body)
    if label in {"MUSIC","RECORDS","OPTICAL"}:
        f.disc(x,1.58,.21,.265,IRON)
        f.disc(x,1.58,.225,.214,accent)
        f.disc(x,1.58,.236,.151,IRON)
        f.disc(x,1.58,.248,.087,IVORY)
    elif label in {"DELI","CAFE","BAKERY","KITCHEN","COFFEE","GROCERY"}:
        f.disc(x+.149,1.521,.205,.115,IVORY)
        f.disc(x+.149,1.521,.211,.071,body)
        f.face([(x-.196,1.713,.22),(x+.17,1.713,.22),(x+.128,1.378,.22),(x-.145,1.378,.22)],IVORY)
        f.plate(x-.235,x+.218,1.346,1.375,.22,accent)
        for q in (-.113,0,.113):
            f.plate(x+q-.015,x+q+.015,1.753,1.849,.22,accent)
    elif label in {"BOOKS","PRINT","FRAMING","TAILORS","SHOES","SALON","SUPPLY","HARDWARE"}:
        for k in range(5):
            q = x+(k-2)*.109
            f.plate(q-.044,q+.042,1.369,1.837-.061*(k%3),.218,IVORY if k%2 else accent)
            f.plate(q-.048,q+.047,1.442,1.472,.239,body)
    else:
        for k in range(7):
            a = k*tau/7
            f.disc(x+.164*cos(a),1.587+.164*sin(a),.211,.087,IVORY,7)
        f.disc(x,1.587,.228,.13,accent,9)
    f.letter(label,x,1.137,.22,min(.624,len(label)*.113),.113,IVORY)


def trade(outlines, ledger, counts):
    for item in ledger["decisions"]:
        i = item["outline"]
        b = outlines[i]
        p, j = b["p"], b["front"]
        m = Mesh(f"Workshop or shop | {i:04d}")
        f = Front(m,p[j],p[(j+1)%len(p)])
        w,h = f.w,b["h"]
        rng = Random(7693*i)
        if item["treatment"] in ("works and loading","numbered depot"):
            if i in (966,1868,5596):
                industry(m,f,b)
                counts["featuredWorks"] += 1
            # Sconce bodies over outer pier faces, not the entrance.
            if w>11 and h>3.63:
                for side in (-1,1):
                    u = .504 if side<0 else w-.504
                    y = h-.597
                    f.b(u,y,.129,.24,.298,.287,IRON)
                    f.rod((u,y,.19),(u,y+.219,.615),.041,BRONZE)
                    f.rod((u,y+.219,.615),(u,y+.104,.828),.041,BRONZE)
                    f.post(u,y+.073,.828,.229,.123,ENAMEL,8)
                    f.post(u,y-.013,.828,.173,.07,LIGHT,8)
                    counts["floodLights"] += 1
        elif item["treatment"] in ("flat canopy","striped canvas","shop cornice","canvas"):
            label = ledger["names"][str(i)].split()[-1]
            accent,panel = rng.choice([(BRASS,PINE),("#e28464",ENAMEL),("#ffcc5b","#8a3236"),
                                       ("#dd9653","#342b33"),("#ffc55a","#335365")])
            width = min(w-.85,32)
            entry = 1.89 if w>=10 else 1.11
            display = (width-entry)*.5-.49
            # Match saved display mullion stations. Skip the central OPEN decal.
            n = max(1,round(display/(1.3 if item["treatment"] in ("canvas","striped canvas") else 1.98)))
            if display/n > 1 and (n>=3 or item["treatment"]!="flat canopy"):
                x = w/2 + rng.choice((-1,1))*(width/2-.17-display/n*.5)
                shop_card(f,x,label,accent,panel)
                counts["windowArt"] += 1
            if h>4.74 and w>10 and rng.random()<.54:
                # High perpendicular enamel blade. Its chains and top bar
                # clear both the hanging valances and first-floor glazing.
                u = rng.choice((.411,w-.411))
                f.b(u,4.336,.934,.101,.111,1.943,IRON)
                f.b(u,4.142,.13,.159,.717,.302,BRONZE)
                f.rod((u,3.913,.21),(u,4.316,.826),.035,IRON,5)
                for v in (.857,1.661):
                    f.post(u,4.182,v,.032,.235,BRASS,6)
                f.b(u,3.747,1.251,.132,.694,1.223,panel)
                for s in (1,-1):
                    g = Front(m,f.p(u,0,1.251+s*.604)[:2],f.p(u,0,1.251-s*.604)[:2],f.base)
                    for z in (3.461,3.996):
                        g.plate(.038,1.17,z,z+.029,.079,accent)
                    g.letter(label,.604,3.742,.092,min(len(label)*.206,1.064),.196,IVORY)
                counts["bladeSigns"] += 1
        finish(m,"Fictional exterior fixtures",i)


def pavement(counts):
    """Terrain-fitted utility patches, service covers and windblown understory.
    Keep within paved half-width and away from signal paint and junctions.
    """
    t = Tiles("Service cuts")
    for road in data["roads"]:
        key, w = road["id"],road["w"]
        if key in _PARK_IDS or key in ALLEY or key=="15574469-0-0" or w<2.67 or not road["name"]:
            continue
        points = _trim(road["p"],*_TRIM.get(key,(0,0)))
        if len(points)<2:
            continue
        rng = Random("Canton asphalt "+key)
        urban = road["class"]=="secondary"
        for x,y,c,s in _stations(points,rng.uniform(15,59),rng.uniform(69,125),14):
            if hypot(x,y)>5150:
                continue
            side = rng.choice((-1,1))
            lane = side*rng.uniform(.39,.52)*min(5.5,w)
            def at(a,b):
                return x+a*c-b*s,y+a*s+b*c
            if rng.random()<.56:
                # Asphalt saw-cut. A faded cap sits 4 mm above its tarred seam.
                a,b = rng.uniform(.59,1.95),rng.uniform(.337,.616)
                c0 = rng.choice(("#414346","#46494a","#434547"))
                for r,g,paint in ((.042,.029,"asphalt:#343638"),(0,.033,"asphalt:"+c0)):
                    drape(t,[at(a*i+r*i,lane+b*j+r*j) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))],g,paint)
                counts["utilityPatches"] += 1
            else:
                for r,z,iron in ((.401,.03,"asphalt:#3c3f41"),(.338,.034,IRON),(.278,.038,"metal:#545454")):
                    drape(t,[at(cos(k*pi/6)*r,lane+sin(k*pi/6)*r) for k in range(12)],z,iron)
                for k in range(-2,3):
                    a = .218-abs(k)*.041
                    _line(t,at(-a,lane+.096*k),at(a,lane+.096*k),.029,.042,"metal:#383a3a")
                counts["inlaidCovers"] += 1
            if not urban and rng.random() < .41:
                q = -side*w*.61
                prev = at(-2,q)
                for k in range(1,8):
                    d = rng.uniform(-.168,.203)
                    tip = at(k*.595-2,q+d)
                    _line(t,prev,tip,rng.uniform(.02,.053),.031,"asphalt:#353639")
                    prev = tip
                counts["sealedSplits"] += 1
        # Small clustered leaf litter, concentrated along the leeside curb.
        if road["class"] not in ("local","secondary") or not any(k>=0 for k in road["walk"]):
            continue
        for x,y,c,s in _stations(points,rng.uniform(14,44),rng.uniform(37,79),11):
            side = rng.choice((-1,1))
            if road["walk"][(side+1)//2]<0:
                continue
            for k in range(rng.randrange(7,17)):
                a,b = rng.uniform(-1.97,1.97),side*(w-.54-rng.random()**2*.422)
                u,v = x+a*c-b*s,y+a*s+b*c
                turn = rng.random()*tau
                dx,dy = cos(turn),sin(turn)
                r = rng.uniform(.041,.096)
                color = rng.choice(("#906739","#ae7946","#89613f","#bc8a3f","#857340","#93714a"))
                z = ground(u,v)+.036
                t.at(u,v).face([(u+r*dx,v+r*dy,z+.017),(u-.53*r*dy,v+.53*r*dx,z),
                                (u-r*dx,v-r*dy,z+.002),(u+.49*r*dy,v-.49*r*dx,z+.009)],color)
                counts["fallenLeaves"] += 1
    t.finish()


def elm(outlines, counts):
    """Mark the transition from store frontage to neighborhood on West Elm."""
    from life import fan
    m = Mesh("West Elm | prairie panels and casements")
    # North facade of 4907. The existing full-width windows leave a deep
    # blank spandrel either side of the centered Mason Motors fascia.
    b = outlines[4907]
    p = b["p"]
    f = Front(m,p[11],p[0])
    for s in (-1,1):
        u = f.w*.5+s*18.784
        f.b(u,3.703,.103,18.31,1.812,.186,ENAMEL)
        f.plate(u-9,u+9,3.033,4.339,.22,"#2d5059")
        for z in (3.093,4.259):
            f.b(u,z,.229,17.772,.06,.044,BRASS)
        f.letter("SERVICE" if s == -1 else "TIRES",u,3.682,.258,4.071 if s==-1 else 2.847,.723,IVORY)
        for sign in (-1,1):
            x = u+sign*4.793
            for dx in (-2.876,2.876):
                f.plate(x+dx-.728,x+dx+.728,3.601,3.751,.261,TERRA)
            f.disc(x,3.688,.241,.469,IRON)
            f.disc(x,3.688,.255,.338,ZINC)
            f.disc(x,3.688,.269,.193,ENAMEL)
            for k in range(5):
                a = tau*k/5
                f.disc(x+.261*cos(a),3.688+.261*sin(a),.283,.047,IRON,6)
        for j in range(6):
            x = u-8.075+j*3.23
            f.b(x,4.772,.246,2.916,.084,.516,BRONZE)
            f.b(x,4.711,.416,2.332,.052,.143,LIGHT)
    finish(m,"Motor shop blade and hubcap frieze",4907)

    # The two fishing stores face side streets. Use the existing sidewall
    # window rhythm; attach relief scales, louvres, cable eyes and fabric.
    for i,k,primary,piping in ((2637,6,"#305346","#d4ab63"),(4521,2,"#343d54","#bb6748")):
        m = Mesh(f"West Elm | tackle shop return {i}")
        p = outlines[i]["p"]
        j,h = outlines[i]["front"],outlines[i]["h"]
        base = Front(m,p[j],p[(j+1)%len(p)]).base
        q = Front(m,p[k],p[k+1],base)
        n = int(q.w/4.83)
        for j in range(n):
            x = (j+.5)*q.w/n
            q.b(x,2.994,.146,2.624,.186,.31,primary)
            for s in (-1,1):
                q.b(x+s*1.066,1.909,.136,.133,2.205,.187,piping)
                q.b(x+s*1.066,.845,.149,.236,.224,.244,"concrete:#b8ab93")
            if i==2637 or j%2==0:
                # Bracket-supported canvas with a striped, shallow valance.
                for t in range(5):
                    a = x-1.278+.5112*t
                    fabric = primary if t%2==0 else "#ebe2c9"
                    q.face([(a,2.978,.116),(a+.5112,2.978,.116),
                            (a+.5112,2.639,1.04),(a,2.639,1.04)],fabric)
                    q.plate(a,a+.5112,2.49,2.639,1.04,fabric)
                for s in (-1,1):
                    q.rod((x+1.048*s,2.252,.125),(x+1.048*s,2.612,1.026),.041,BRONZE)
            if i==4521:
                for z in (4.209,7.425):
                    q.b(x,z+1.831,.117,2.48,.183,.267,"concrete:#d6c39c")
                    q.b(x,z-.127,.099,2.386,.107,.221,BRONZE)
                    q.b(x,z+1.844,.214,.221,.31,.176,"concrete:#f0e1c4")
            # Bluegill silhouette and three curved gill strokes at the pier.
            if j and j%2==1:
                u = x-.5*q.w/n
                q.b(u,1.921,.152,1.226,1.857,.194,primary)
                q.plate(u-.541,u+.541,1.076,2.776,.268,ENAMEL)
                q.face([(u+.314*cos(t*tau/16)-.077,2.214+.171*sin(t*tau/16),.277)
                        for t in range(16)],piping)
                q.face([(u+.136,2.214,.284),(u+.393,2.421,.284),(u+.393,2.025,.284)],piping)
                q.disc(u-.269,2.263,.301,.041,IRON,8)
                for t in range(3):
                    q.plate(u-.357,u+.357,1.414+t*.106,1.447+t*.106,.309,IVORY if t==1 else piping)
        finish(m,"Fishing store secondary elevation",i)

    # Fixtures in the broad paved setbacks. Keep the continuous pedestrian
    # route and the unnamed access at x=-97 clear. Model each obstacle too.
    footprint = []
    for j,(x,y) in enumerate([(-51.5,-61.7),(-68,-61.7),(-86,-61.7),(-109,-62.2),
                              (-124,-62.2),(-144,-62.2),(-137,-84.76),(-151,-84.78)]):
        rng = Random(2033+j)
        m = Mesh(f"West Elm | serviceberry and switchgrass {j+1}")
        z = ground(x,y)
        # The stone foot extends below local grade on all four corners.
        for h,w,d,t,mat in ((.157,2.332,1.004,.54,"concrete:#998a7d"),(.33,2.392,1.08,.169,IRON),
                            (.43,2.489,1.149,.104,"concrete:#d3c3a4"),(.484,2.197,.861,.051,"#594135")):
            m.box(x,y,z+h,w,d,t,mat)
        for s in (-1,1):
            for k in range(18):
                m.box(x-1.073+.126*k,y+.515*s,z+.251,.093,.094,.233,"wood:#8f5c3d")
        for k in range(25):
            t = k*2.37
            u = x+rng.uniform(-1,1)
            v = y+rng.uniform(-.277,.277)
            fan(m,(u,v,z+.628),.539,.638,t,rng.uniform(-.49,.49),rng.choice(["798f40","516935","a9af51"]))
            for n in range(5):
                r = rng.uniform(.131,.258)
                p = u+cos(t+n)*r,v+sin(t+n)*r,z+rng.uniform(.749,1.231)
                m.face([(u-.033,v-.013,z+.492),(u+.033,v+.013,z+.492),p],rng.choice(("#b4a34a","#998943","#8a9a43")))
        # Sparse, sinuous branching leaves eye-level sightlines open.
        if j not in (1,4,7):
            scale = rng.uniform(.85,1.236)
            for k in range(3):
                a = k*tau/3+j
                root = x,y,z+.491
                split = x+.293*cos(a),y+.293*sin(a),z+1.676
                tip = x+.726*cos(a),y+.726*sin(a),z+3.132*scale
                m.beam(root, split,.071,"wood:#645144",7)
                m.beam(split, tip,.052,"wood:#59463a",6)
                for l in range(6):
                    t = a+l*2.38
                    end = tip[0]+.699*cos(t),tip[1]+.628*sin(t),tip[2]+.214*l
                    m.beam(tip,end,.03,"wood:#635343",5)
                    for n in range(3):
                        fan(m,end,1.675,1.477,a+n*1.047,rng.uniform(-.52,.64),rng.choice(["748d54","8c9f47","c7b15c"]))
            counts["ornamentalTrees"] += 1
        finish(m,"Setback planter | no property designation")
        footprint.append([[round(x+1.246*a,3),round(y+.576*b,3)] for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))])
        counts["planters"] += 1
    return footprint


def town(read):
    counts = Counter()
    theater()
    plaza()
    outlines = {b["id"]:b for b in read("buildings")}
    trade(outlines,read("trade"),counts)
    obstacles = elm(outlines,counts)
    pavement(counts)
    return {"obstacles":obstacles,"design":dict(counts), "evidence":"Fictional, exterior only", "hero":[1979,3537,966,1868,5596]}
