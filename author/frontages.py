"""Exterior-only registration for the five Canton neighborhood deliveries.

Rebuild purely from the approved, normalized mesh recipe:
  blender -b -Y --factory-startup --python-exit-code 1 -P author/frontages.py
Private intake, only when re-adjudicating an edition:
  ... -P author/frontages.py -- --source INTAKE --selection DECISIONS --out REVIEW_DIR

The import reads data, never actions, expressions, modifiers, text or libraries.
Recreate the meshes in a fresh file. No source library links or terrain slabs.
"""
from pathlib import Path
import sys, json, re, argparse, hashlib, collections, math
import bpy
sys.path.insert(0, str(Path(__file__).resolve().parent))
from buildings import RECORDS, Wall, mid, adjacent, pitched, mechanical, BANDS
from land import ground
from kit import Mesh

CITY = Path(__file__).resolve().parents[1]/'cities/canton'
TRIM, DARK = 'wood:#eee9db','metal:#354044'
STONE, BASE = 'concrete:#c8b8a2','brick:#934d3b'
GLASS = 'glass:#374e60'
PAINT = dict(white='e9e6db',graywhite='d3d0ca',bluegray='748893',cream='eadcbc',
             warmgray='b6b1a6',tan='c3ac8c',paleyellow='edd997',lightgray='cacccb',beige='c9bba6')
RINGS = []
SIDES = 'WESN'

def xyz(ob):
    if ob.type!='MESH' or ob.modifiers or ob.constraints or ob.parent or ob.animation_data:
        raise ValueError(ob.name)
    return [tuple(round(c,4) for c in ob.matrix_world @ v.co) for v in ob.data.vertices]

def bounds(ob):
    return [(min(d),max(d)) for d in zip(*xyz(ob))]

def span(pair):
    return pair[1]-pair[0]

def center(pair):
    return sum(pair)*.5

def extract(key, idx, shared):
    """Only named exterior wall loops, openings and roof/entry profiles survive.

    Anchor each wall vertex pair to a canonical footprint vertex. Retain the
    supplied quad winding even when correcting plan drift. For split shells,
    exclude the cut walls altogether and retie openings to the continuous wall.
    """
    c=bpy.data.collections[key]
    obs={o.name[len(key)+1:]:o for o in c.objects if o.name.startswith(key+'_')}
    obj=obs['walls']
    box=bounds(obj)
    rgb=obj.data.materials[0].name.lower()
    paint='brick:#9f5b44' if rgb.startswith('brick') else 'siding:#'+PAINT[rgb.removeprefix('siding_')]
    d=dict(id=key,outline=idx,clad=paint,sourceEave=box[2][1])
    p=RECORDS[idx]['p']
    if not shared:
        pts=xyz(obj)
        if len(pts)!=2*len(p): raise ValueError((key,'wall loops',len(pts),len(p)))
        dx,dy=[center((min(a),max(a)))-center(b) for a,b in zip(zip(*p),box)]
        ids=[]
        for x,y,z in pts:
            u=x+dx,y+dy
            j=min(range(len(p)),key=lambda i:math.dist(p[i],u))
            if math.dist(u,p[j])>.4: raise ValueError((key,u,p[j]))
            ids.append(j+(len(p) if z>center(box[2]) else 0))
        d['wallFaces']=[[ids[v] for v in f.vertices] for f in obj.data.polygons if len(f.vertices)==4]
        if len(d['wallFaces'])!=len(p):raise ValueError(key+' side count')
    if 'base' in obs:d['base']=bounds(obs['base'])[2][1]
    if 'roof' in obs:
        roof=xyz(obs['roof'])
        hi=max(v[2] for v in roof)
        top=[v for v in roof if v[2]==hi]
        d['rise']=round(hi-box[2][1],3)
        d['axis']=int(len(top)>1 and abs(top[0][0]-top[1][0])<abs(top[0][1]-top[1][1]))
        rim=bounds(obs['roof'])
        d['overhang']=round(max(.16,min(.48,(span(rim[0])-span(box[0]))*.5)),3)
        d['hip']=len(top)==1 or min(min(abs(v[d['axis']]-a) for a in rim[d['axis']]) for v in top)>.2
    else:
        d['coping']=round(span(bounds(obs['parapet'])[2]),3)
    lights=[]
    for name,ob in sorted(obs.items()):
        if not re.fullmatch(r'(?:(?:win(?:F|B|Side)?\d*|attic|att[12]|high|glazing|pairE(?:up)?|side[NWE]\d?|pic|sash|wingW\d)_glass(?:\.\d+)?|(?:side)?door_(?:door|slab)|store\d+)',name):continue
        r=bounds(ob)
        normal=min((0,1),key=lambda k:span(r[k]))
        j=1-normal
        s=2*normal+int(center(r[normal])>center(box[normal]))
        t=(center(r[j])-box[j][0])/span(box[j])
        if s in (0,3):t=1-t
        lights.append([name,SIDES[s],round(t,5),round(span(r[j]),3),*r[2]])
        if name.startswith('door_'):d['front']=SIDES[s]
    d['openings']=lights
    for name in ('porch_deck','porch_slab','porch_pediment','awning','canopy'):
        if name not in obs:continue
        r=bounds(obs[name])
        d[name]=[round(span(pair),3) for pair in r]
    if any('shL' in k for k in obs):
        style=next(o.data.materials[0].name.lower() for k,o in obs.items() if 'shL' in k)
        d['shutter']='wood:#284637' if 'green' in style else 'wood:#353a3c'
    if 'porch_gable' in obs or 'porch_ped' in obs:d['pediment']=True
    if 'chimney' in obs:
        d['stack']=[round((center(a)-b[0])/span(b),4) for a,b in zip(bounds(obs['chimney'])[:2],box)]
    return d

def intake(root, selection):
    groups=collections.defaultdict(list)
    for row in json.loads(selection.read_text()):
        if row['decision'] in ('replace','combine'):
            key=row['id']
            if not re.fullmatch(r'NE-0[1-5]-(?:0[1-9]|10)',key):raise ValueError(key)
            groups[key[3:5]].append((key,row['outline']))
    data={'sources':{},'records':[]}
    for group,rows in sorted(groups.items()):
        f,=(root/('B'+group)).glob('*.blend')
        data['sources'][group]=hashlib.sha256(f.read_bytes()).hexdigest()
        bpy.ops.wm.open_mainfile(filepath=str(f.resolve()),load_ui=False,use_scripts=False)
        if bpy.data.libraries or bpy.context.scene.unit_settings.scale_length!=1:raise ValueError(group)
        for key,idx in sorted(rows):
            data['records'].append(extract(key,idx,idx in (4251,6992)))
    return data

def collision(q,key,i,u,w,d,offset=0):
    points=[q.pos(u+a,0,b)[:2] for a,b in [(-w/2,offset+d),(w/2,offset+d),(w/2,offset),(-w/2,offset)]]
    RINGS.append(dict(outline=i,id=key,p=[[round(x,3),round(y,3)] for x,y in points]))

def opening(q,u,y,w,h,trim,n=1,out=.027,shutters=None,store=False):
    """The delivered boxed glass was flush with its uncut backing frame.
    Recess it behind four physical reveals with projecting sill and drip cap."""
    a=.062 if store else .085
    q.panel(u,y-.035,w+.07,h+.07,DARK,out)
    q.panel(u,y,w,h,GLASS,out+.015)
    for s in (-1,1):
        x=u+s*(w+a)/2
        q.block(x,y-.06,a,h+.12,.093,trim,out-.005)
        if shutters and u>w/2+.36 and q.w-u>w/2+.36:
            x+=s*.19
            q.block(x,y,.276,h,.046,shutters,.018)
            for v in (.08,h*.53,h-.08):
                q.panel(x,y+v-.026,.28,.055,shutters,.078)
    q.block(u,y+h,w+.19,.085,.106,trim,out)
    q.block(u,y+h+.084,w+.258,.033,.137,trim,out)
    q.panel(u,y+h-.051,w,.052,'#28333c',out+.046)
    q.block(u,y-.09,w+.245,.09,.148,trim,out)
    q.panel(u,y-.112,w+.18,.025,'#786e5f',out+.04)
    if not store:
        # Shallow timber sash sits inside the outer casing.
        for s in (-1,1):q.panel(u+s*(w/2-.029),y,.041,h,trim,out+.032)
        q.panel(u,y+.017,w,.037,trim,out+.033)
    for k in range(1,n):
        q.block(u+(k/n-.5)*w,y,.055,h,.044,trim,out+.022)
    q.block(u,y+h*(.755 if store else .52),w,.046,.034,trim,out+.029)

def door(q,u,y,w,c,trim,glazed=True,store=False,out=.037,oval=False):
    q.panel(u,y,w+.13,2.245,DARK,out)
    q.panel(u,y,w,2.135,c,out+.03)
    for s in (-1,1):
        q.block(u+s*(w+.086)/2,y,.088,2.24,.108,trim,out-.008)
    q.block(u,y+2.13,w+.27,.115,.14,trim,out)
    if oval:
        for dw,dy,tint,depth in ((.253,.508,trim,.048),(.207,.46,GLASS,.063)):
            q.face([(u+dw*math.cos(j*math.pi/10), y+1.447+dy*math.sin(j*math.pi/10),out+depth)
                    for j in range(20)],tint)
    elif glazed:
        bottom=.23 if store else 1.12
        q.panel(u,y+bottom-.042,w*.76,2.045-bottom,trim,out+.05)
        q.panel(u,y+bottom,w*.665,1.98-bottom,GLASS,out+.064)
    if not store:
        for s in (-1,1):
            q.block(u+s*.21*w,y+.14,.33*w,.78,.017,c,out+.032)
    q.block(u+.398*w,y+.865,.04,.52 if store else .147,.087,'metal:#ad8751',out+.06)

def trimroof(m,p,z,rise,axis,col,wall,trim,e=.3,hip=False,peak=.5):
    """Ridge registration with a continuous underside, shaped verge and drip."""
    a,b,c,d=[p[(axis+k)%4] for k in range(4)]
    spanL,spanD=math.dist(a,b),math.dist(a,d)
    l,r=mid(a,d,peak),mid(b,c,peak)
    hip=min(.42,spanD*.39/spanL) if hip else 0
    P,Q=(*mid(l,r,hip),z+rise),(*mid(r,l,hip),z+rise)
    U,V=e/spanL,e/spanD
    def pad(a,b,d):
        return tuple(v+(v-w)*U+(v-t)*V for v,w,t in zip(a,b,d))+(z,)
    A,B,C,D=pad(a,b,d),pad(b,a,c),pad(c,d,b),pad(d,c,a)
    L,R=(P,Q) if hip else (mid(P,Q,-U),mid(Q,P,-U))
    def bottom(t):return (*t[:2],t[2]-.118)
    for aa,bb,p1,p2 in [(A,B,L,R),(C,D,R,L)]:
        m.face([aa,bb,p2,p1],col)
        m.face([bottom(v) for v in (aa,p1,p2,bb)],'#a6a093')
    for aa,bb,v,i,j,y in [(B,C,R,b,c,Q),(D,A,L,d,a,P)]:
        if hip:
            m.face([aa,bb,v],col)
            m.face([bottom(t) for t in (aa,v,bb)],'#a39c8d')
        else:
            m.face([(*i,z),(*j,z),y],wall)
            for left,right in [(aa,v),(v,bb)]:m.face([bottom(left),bottom(right),right,left],trim)
    for (aa,bb),(i,j) in zip(adjacent([A,B,C,D]),adjacent([a,b,c,d])):
        if not hip and (aa==B or aa==D):
            # Return the sloped soffit into both gable walls.
            v,y=(R,Q) if aa==B else (L,P)
            for start,end in ((aa,i),(bb,j)):
                m.face([bottom(start),bottom(v),bottom(y),(*end,z-.118)],'#dad5c9')
            continue
        # Close the gap between the horizontal fascia foot and wall plate.
        # The sloping deck alone may rise above the wall before reaching it.
        m.face([bottom(aa),(*i,z-.118),(*j,z-.118),bottom(bb)],'#dedad0')
        m.face([bottom(aa),bottom(bb),bb,aa],trim)
        q=Wall(m,aa[:2],bb[:2],z)
        q.block(q.w/2,-.068,q.w,.069,.061,'metal:#cbc6b9')
    m.beam(L,R,.069,col,6)

def porch(q,key,i,f,u,y,trim,roof):
    kind=f.get('porch','none')
    if kind=='none':return
    w=min(q.w-.16,f.get('porchWidth',2.4))
    depth=f.get('porchDepth',1.65)
    center=max(w/2+.08,min(q.w-w/2-.08,q.w*.728 if i==3884 else u))
    collision(q,key,i,center,w,depth)
    q.block(center,-.65,w,y+.61,depth,BASE if f.get('lowerWall') else STONE)
    q.block(center,y-.095,w+.042,.095,depth+.038,STONE)
    n=max(0,round(y/.17)-1)
    if n:
        sd=.265
        collision(q,key,i,u,1.34,n*sd,depth)
        for k in range(n):
            top=y*(n-k)/(n+1)
            q.block(u,-.6,1.34,top+.6,sd,STONE,depth+k*sd)
            q.block(u,top-.043,1.385,.044,.054,'concrete:#d5ccbe',depth+(k+1)*sd-.014)
    if kind=='stoop':return
    h=y+2.385
    d=depth+.19
    q.block(center,h-.1,w+.22,.135,d,trim)
    q.block(center,h+.035,w+.28,.09,d+.035,roof)
    q.block(center,h-.128,w+.14,.032,d-.027,'wood:#a69580')
    q.block(center,h+.012,w+.29,.057,d+.044,trim)
    if f.get('pediment'):
        width=min(w+.17,f.get('pedWidth',2.88))
        peak=f.get('pedRise',.69)
        q.end(u,h+.126,width,peak,d+.06,trim,roof,trim,d+.046)
        q.face([(u-width*.395,h+.202,d+.061),(u+width*.395,h+.202,d+.061),
                (u,h+peak-.022,d+.061)],'#d4d1c9')
    if kind=='enclosed':
        q.block(center,y,w,h-y,depth,trim)
        panes=round(w/1.25)
        for j in range(panes):
            x=center+(j+.5-panes/2)*w/panes
            if abs(x-u)>.97:opening(q,x,y+.74,w/panes-.311,1.36,trim,out=depth+.021)
        door(q,u,y,1.01,'wood:'+f['door'],trim,out=depth+.027)
        return
    count=f.get('columns',2)
    for j in range(count):
        x=center+(w-.34)*(j/(count-1)-.5)
        if abs(x-u)<.55:continue
        side=.19 if i in (23,26) else .138
        q.block(x,y,side,h-y,side,trim,depth-.24)
        for t in (y,h-.225):q.block(x,t,side+.086,.133,side+.082,trim,depth-.281)
    if f.get('rails'):
        for a,b in ((center-w/2,u-.71),(u+.71,center+w/2)):
            if b-a<.25:continue
            tip=b if b<=u else a
            q.block(tip,y,.107,.941,.121,trim,depth-.172)
            q.block(tip,y+.94,.135,.049,.148,trim,depth-.184)
            q.block((a+b)/2,y+.812,b-a,.081,.083,trim,depth-.142)
            q.block((a+b)/2,y+.102,b-a,.077,.064,trim,depth-.136)
            n=max(1,int((b-a)/.167))
            for j in range(n):
                x=a+(j+.5)*(b-a)/n
                q.block(x,y+.175,.041,.64,.038,trim,depth-.123)

def finish_walls(m,b,records,z,mat,trim):
    p=b['p']
    h=b['h']
    floor=min(ground(*a) for a in p)-.83
    n=len(p)
    vertices=[(*a,t) for t in (floor,z+h) for a in p]
    faces=records[0].get('wallFaces')
    if faces is None:faces=[[k,(k+1)%n,n+(k+1)%n,n+k] for k in range(n)]
    for face in faces:
        m.face([vertices[i] for i in face],mat)
    for a,b0 in adjacent(p):
        q=Wall(m,a,b0,z)
        q.panel(q.w/2,h-.17,q.w,.135,'#726d61',.008)
        q.block(q.w/2,h-.124,q.w,.106,.063,trim)
        if mat.startswith('siding'):
            for u in (.052,q.w-.052):
                q.block(u,.018,.102,h-.14,.035,trim)
    return floor

def edge(r,b):
    key=r['id']
    if b['id']==6992:return 14 if key=='NE-02-07' else 10
    return {2242:0,5879:3,5966:2,3076:5,4251:0,5748:1,3953:1}.get(b['id'],b['front'])

def home_roof(m,b,r,z,mat,trim,roof,f):
    p=b['p']; e=z+b['h']
    i=b['id']
    fit=b.get('fit',[0,0,0,0,100])
    rise=f.get('rise',fit[1]*.025 if fit[1] else r.get('rise',1.65))
    width=r.get('overhang',.31)
    if i in (3574,5421):
        # Both handoffs contain a second roof. Fit the returns to the L plan.
        # At #3574 the smaller supplied gable is on empty ground. Recut the
        # wing over the actual garage and retain the observed broad hips.
        if i==3574:
            a,b0,c,d,h,k=p
            cut=(k[0],c[1])
            trimroof(m,[cut,c,d,h],e,rise,0,roof,mat,trim,.47,True)
            trimroof(m,[k,a,(a[0],a[1]+3.8),(k[0],a[1]+3.8)],e-.02,1.34,1,roof,mat,trim,.42,True)
        else:
            a,b0,c,d,h,k=p
            cut=mid(c,d,(a[1]-c[1])/(d[1]-c[1]))
            trimroof(m,[k,cut,d,h],e,rise,0,roof,mat,trim,width)
            trimroof(m,[b0,c,(cut[0]+.04,cut[1]+4.1),(a[0]+.1,a[1]+4.1)],e-.025,1.74,1,roof,mat,trim,width)
        return
    axis=fit[2]-1 if fit[3]>=3 else 0
    if fit[3]<3 and 'axis' in r:
        axis=max(range(len(p)),key=lambda j:abs(p[j][r['axis']]-p[(j+1)%len(p)][r['axis']]))
    if f.get('peak'):
        axis=(b['front']+int(f['peak']=='front'))%len(p)
    if i==26:
        axis=(b['front']+1)%4
        rise=r['rise']
    if len(p)==4:
        hip=fit[3]==4 or (fit[3]<3 and not f and r.get('hip'))
        trimroof(m,p,e,rise,axis,roof,'siding:#eee6da' if i==826 else mat,trim,width,hip,
                 .5 if f or fit[3]<3 else min(.68,max(.32,fit[4]/200)))
    else:
        pitched(m,p,e,rise,axis,.5,roof,mat)
    if f.get('chimney') or i in (2869,826) or ('stack' in r and len(p)==4 and not f):
        u,v=r.get('stack',(.29,.45))
        x,y=[min(t)+(max(t)-min(t))*w for t,w in zip(zip(*p),(u,v))]
        if i==826:x,y=p[1][0]+.27,p[1][1]-.62
        if i==351:x=min(a[0] for a in p)+.17
        m.box(x,y,e+rise*.5,.57,.68,rise+.89,BASE)
        m.box(x,y,e+rise+.43,.66,.77,.112,STONE)
        m.box(x,y,e+rise+.558,.39,.41,.152,'brick:#934638')
    if i==3884:
        q=Wall(m,p[b['front']],p[(b['front']+1)%len(p)],e)
        q.end(q.w*.265,-.23,q.w*.47,1.92,3.5,mat,roof,trim,.36)
    if f.get('dormers'):
        q=Wall(m,p[b['front']],p[(b['front']+1)%len(p)],e)
        if i==6319:
            q.end(q.w*.406,-.21,q.w*.82,3.42,3.45,mat,roof,trim,.35)
        else:
            # Wide shed dormer rather than a single stock sash.
            row=f['upperAt']
            center=q.w*(row[-1]+row[0])/2
            width=q.w*(row[-1]-row[0])+1.77
            q.block(center,.04,width,1.74,3.14,mat,-3.8)
            q.block(center,1.78,width+.38,.134,3.45,roof,-3.87)
            q.block(center,1.68,width+.4,.117,.143,trim,-.531)
            for t,w in zip(row,f['upperWidths']):
                opening(q,t*q.w,.51,w,1.022,trim,out=-.64)
            # Flashing and the shadow at the roof cheek intersections.
            q.block(center,.24,width+.07,.065,.118,DARK,-.7)

def photo_home(m,b,r,z,trim,roof,f):
    i=b['id']
    p=b['p']; key=r['id']
    if i==26:
        f.update(lowerWall='#9a4936',lowerHeight=r['base'],pediment=True,
                 pedWidth=r['porch_pediment'][1],pedRise=r['porch_pediment'][2],
                 porchWidth=r['porch_slab'][1],floor=r['porch_slab'][2])
    if i==23:f.update(pedWidth=r['porch_pediment'][0],pedRise=r['porch_pediment'][2])
    if i==351:f['porchWidth']=.92*math.dist(p[3],p[0])
    if i==3884:f.update(porchWidth=6.75)
    if i==826:f.update(porchWidth=1.67,porchDepth=1.04,frontWidths=[2.12,1.69,2.28,.94],frontAt=[.162,.469,.708,.919])
    gap=f.get('floor',.33)
    for j,(a,t) in enumerate(adjacent(p)):
        q=Wall(m,a,t,z)
        base=f.get('lowerHeight',gap)
        q.panel(q.w/2,-.72,q.w,.72+base,'brick:'+f['lowerWall'] if f.get('lowerWall') else STONE,.015)
        q.block(q.w/2,base-.042,q.w,.048,.052,STONE)
        if j==f.get('garageEdge'):
            garage(q,q.w/2,2.86,trim)
        elif j==b['front']:
            for level in (0,1):
                row='upper' if level else 'front'
                if level and (f.get('dormers') and i!=6319):continue
                symbols=f.get(row,[])
                positions=f.get(row+'At',[(k+.5)/len(symbols) for k in range(len(symbols))])
                for k,(t0,symbol) in enumerate(zip(positions,symbols)):
                    u=t0*q.w
                    w=f.get(row+'Widths',[None]*len(symbols))[k] or {'d':1.04,'p':2.18,'ww':1.84,'www':2.6,'g':2.62}.get(symbol,1.04)
                    if symbol=='d':
                        porch(q,key,i,f,u,gap,trim,roof)
                        if f.get('porch')!='enclosed':
                            door(q,u,gap,w,'wood:'+f.get('door','#514139'),trim,oval=i==6427)
                        if i==6319:arch(q,u,gap+2.12,w*.63)
                    elif symbol=='g':
                        if 'garageEdge' not in f:garage(q,u,w,trim)
                    elif symbol!='-':
                        w=min(w,.79*q.w*min(t0-positions[k-1] if k else 2*t0,
                                      positions[k+1]-t0 if k+1<len(symbols) else 2-2*t0))
                        out=.39 if level and i in (6319,3884) else .041
                        sill=gap+.754+level*2.84
                        if level and i in (6319,3884):sill=b['h']+.12
                        height=1.09 if level else 1.39
                        if i==3884 and level:height=.89;sill=b['h']+.025;w=.72
                        if i==3574 and symbol=='p':height=1.84;sill=.61
                        if i==826 and symbol=='p':height=1.98;sill=.52
                        opening(q,u,sill,w,height,trim,{'ww':2,'www':3,'p':3}.get(symbol,1),
                                out,f.get('shutters') if i!=3884 or level else None)
            if i==26:
                _,_,t,w,y,head=next(a for a in r['openings'] if a[0]=='attic_glass')
                opening(q,t*q.w,y,w,head-y,trim)
        elif i==2869 and j==3:
            for name,side,t,w,y,head in r['openings']:
                if side!='E':continue
                u=t*q.w
                if name.startswith('pairE'):
                    opening(q,u,y,1.9*w,head-y,trim,2)
                elif name.startswith('side'):
                    door(q,u,.085,w,'wood:'+f['door'],trim)
                    d,w,_=r['awning']
                    q.face([(u-w/2,2.39,d),(u+w/2,2.39,d),(u+w/2,2.78,.01),(u-w/2,2.78,.01)],roof)
                    for k in range(10):
                        x=u-w/2+(k+.5)*w/10
                        q.face([(x-w/20,2.39,d),(x-w/20,2.32,d),(x,2.263,d),
                                (x+w/20,2.32,d),(x+w/20,2.39,d)],roof)
        elif q.w>4.5:
            n=max(1,min(5,round(q.w/5.3)))
            for k in range(n):
                lighter(q,(k+.5)*q.w/n,1.1,1.04,1.28,trim)
                if b['h']>5.65:lighter(q,(k+.5)*q.w/n,4.1,1.04,1.18,trim)

def garage(q,u,w,trim):
    q.panel(u,-.11,w+.18,2.49,DARK,.071)
    q.panel(u,.01,w,2.265,trim,.094)
    for k in range(1,5):
        q.panel(u,k*.45,w,.021,'#79766c',.105)
    for j in (-1,1):q.block(u+j*(w/2+.044),.0,.104,2.42,.19,trim)
    q.block(u,2.29,w+.26,.127,.192,trim)
    for j in range(4):q.panel(u+(j-1.5)*w*.22,1.94,w*.17,.215,GLASS,.119)

def arch(q,u,y,r):
    for k in range(11):
        a,b=math.pi*k/11,math.pi*(k+.97)/11
        q.face([(u+R*math.cos(t),y+R*math.sin(t),.174)
                for R,t in ((r,a),(r+.17,a),(r+.17,b),(r,b))],STONE)
    for s in (-1,1):q.block(u+s*(r+.084),y-2.122,.167,2.122,.176,STONE)

def refit(q,r,y,trim,store=False,upper=False):
    """Project apertures onto the selected wall, in station coordinates.
    Shorten or omit detached or colliding boxes, prioritizing the entrance."""
    features=[v for v in r['openings'] if v[1]==r['front'] and v[4]<2.8]
    _,_,t,w,_,_=next(v for v in features if v[0].startswith('door_'))
    u=max(.91,min(q.w-.91,t*q.w))
    door(q,u,y,min(w,1.16),DARK if store else 'wood:#6b4936',trim,store=store)
    occupied=[(u-w*.5-.26,u+w*.5+.26)]
    centers=[item[2] for item in features if not item[0].startswith('door_')]
    for name,side,t,w,a,b in features:
        if name.startswith('door_'):continue
        # Cap a transferred opening by its local bay. This also handles
        # windows originally hanging in the void of an L-shaped envelope.
        spacing=min((abs(x-t) for x in centers if x!=t),default=1)*q.w
        w=min(w,spacing-.315)
        x=q.w*t
        left,right=max(.21,x-w/2),min(q.w-.21,x+w/2)
        for low,high in occupied:
            if left>=high or right<=low:continue
            if low-left>right-high:right=low
            else:left=high
        w=right-left
        if w<.45:continue
        height=min(b-a,2.22-a) if not store else min(b-a,2.35-a)
        x=(left+right)*.5
        opening(q,x,a,w,height,trim,max(1,round(w/1.21)),.048,
                r.get('shutter') if not store and q.w>8 and w<1.42 else None,store)
        occupied.append((left-.295,right+.295))
    if upper and q.w>=3:
        count=max(2,round(q.w/3.3))
        for k in range(count):
            opening(q,(k+.5)*q.w/count,4.07,1.14,1.31,trim)
    return u

def lighter(q,u,sill,w,h,trim):
    """Secondary elevations still read as recesses, with fewer surfaces."""
    q.panel(u,sill-.072,w+.15,h+.155,trim,.049)
    q.panel(u,sill,w,h,GLASS,.069)
    q.panel(u,sill+h*.54,w,.042,trim,.083)
    q.block(u,sill-.093,w+.212,.088,.13,trim)

def inferred_home(m,b,rows,z,trim,roof):
    p=b['p']
    fronts={edge(r,b):r for r in rows}
    for j,(a,t) in enumerate(adjacent(p)):
        q=Wall(m,a,t,z)
        r=fronts.get(j,rows[0])
        slab=r.get('porch_deck') or r.get('porch_slab')
        gap=min(.43,slab[2]) if slab else .06
        base=r.get('base',gap)
        q.panel(q.w*.5,-.61,q.w,base+.61,BASE if 'base' in r else STONE,.015)
        if j in fronts:
            u=refit(q,r,gap,trim,upper=b['h']>=5.67)
            if slab:
                w,d=slab[:2] if r['front'] in 'NS' else slab[:2][::-1]
                # The old porch hood at #4146 would pierce the low roof.
                # Keep a flush landing there and at 43 N Ave B.
                small=b['h']<2.85 or b['id']==2242
                w=min(q.w*.92,w)
                f={'porch':'stoop' if small else 'covered',
                   'porchWidth':min(1.87,w) if small else w,
                   'porchDepth':.71 if small else min(1.92,d),
                   'columns':max(2,1+round(w/3.79)),
                   'pediment':bool(r.get('pediment'))}
                porch(q,r['id'],b['id'],f,u,gap,trim,roof)
            elif 'canopy' in r:
                q.block(u,2.43,2.37,.105,.965,DARK)
        elif q.w>4.5:
            side='S' if q.c>.71 else 'N' if q.c<-.71 else 'E' if q.s>0 else 'W'
            row=[o for o in r['openings'] if o[1]==side and o[4]<2.81]
            if not row:
                count=min(6,max(1,round(q.w/5.85)))
                row=[(None,side,(k+.5)/count,1.014,1.056,2.21) for k in range(count)]
            placed=[]
            for _,_,t,w,y,head in row:
                u=t*q.w
                if min(u,q.w-u)<.762 or any(abs(x-u)<1.54 for x in placed):continue
                placed.append(u)
                lighter(q,u,y,min(w,1.14),min(1.255,head-y),trim)
                if b['h']>=5.67:lighter(q,u,y+3.09,1.02,1.24,trim)

def terrace(m,p,base,top,mat,roof,cap=.21):
    # Reduced parapet thickness leaves the upper roof visible from above.
    for a,t in adjacent(p):
        q=Wall(m,a,t,base)
        if top>base:
            q.panel(q.w/2,0,q.w,top-base,mat,0)
        q.block(q.w/2,top-base,q.w,cap,.136,mat,-.132)
        q.block(q.w/2,top-base+cap,q.w+.046,.06,.209,'metal:#8b8c87',-.176)
    m.face([(*v,top) for v in p],roof)

def stepped(m,b,z,mat,roof):
    """Silhouette breaks fitted to USGS 3DEP 2022 and 2025 aerial, in metres.
    The retail strips are one exterior per outline. No parcel cuts are used."""
    p=b['p']
    e=z+b['h']
    terrace(m,p,e,e,mat,roof)
    if b['id']==4251:
        # Return lower in the south. Keep observed west/north upper envelope.
        upper=[p[1],p[2],p[3],(116.37,40.53),(143,40.53),(143,65.63)]
        top=[p[1],p[2],p[3],(116.37,40.53),(133.5,40.53),(133.5,65.63)]
        terrace(m,upper,e,z+8.3,mat,'roof:#bbb8ae')
        terrace(m,top,z+8.3,z+10,mat,'roof:#d1cabe')
    elif b['id']==5748:
        upper=[mid(p[0],p[1],(34-p[0][1])/(p[1][1]-p[0][1])),p[1],p[2],
               mid(p[2],p[3],(34-p[2][1])/(p[3][1]-p[2][1]))]
        terrace(m,upper,e,z+8.4,mat,'roof:#c3bdb5')
    elif b['id']==6992:
        # Tall street-end roofs only. Low connecting portions remain uncertain.
        for ring,shade,h in (([p[10],p[11],mid(p[11],p[12],.948),p[9]],'roof:#afa69a',6.96),
                             ([p[14],p[15],p[0],mid(p[0],p[1],1.085)],'roof:#68656a',6.78)):
            terrace(m,ring,e,z+h,mat,shade,.15)

def upper_row(q,start,end,sill,trim):
    n=max(1,round((end-start)/3.53))
    for k in range(n):
        u=start+(k+.5)*(end-start)/n
        lighter(q,u,sill,1.25,1.68,trim)
        q.block(u,sill+1.75,1.57,.142,.146,STONE)

def retail(m,b,rows,z,mat,roof):
    i=b['id']; p=b['p']; h=b['h']
    e=z+h
    if i in (4251,5748):
        stepped(m,b,z,mat,roof)
    elif i==4708:
        trimroof(m,p,e,1.78,0,roof,mat,TRIM,.46,True,.33)
    elif i in (5300,5114):
        pitched(m,p,e,1.92 if i==5300 else 1.575,5 if i==5300 else 1,.49,roof,mat)
    else:
        terrace(m,p,e,e,mat,roof,min(.33,rows[0].get('coping',.23)))
    if i==4905:
        terrace(m,[(183,119.3),(199.3,119.3),(199.3,148.9),(183,148.9)],
                e,z+6.2,mat,'roof:#b8aca0')
    if i!=5748:mechanical(m,b,e)
    fronts=[edge(rows[0],b)]
    if i in (3995,668,5300):fronts.append({3995:1,668:3,5300:2}[i])
    for j,(a,t) in enumerate(adjacent(p)):
        q=Wall(m,a,t,z)
        q.panel(q.w/2,-.79,q.w,.97,STONE,.014)
        if j not in fronts:
            if i==3995 and j==2:
                q.sign('RENT-A-CENTER',q.w*.27,3.14,6.4,.435,'#634539',.08)
                continue
            if i==3995 and j==3:
                q.panel(q.w/2,0,q.w,h-.2,BANDS[i],.035)
            if q.w>5 and (i!=5748 or j in [0,2]):
                n=min(11,round(q.w/5.92))
                for k in range(n):lighter(q,(k+.5)*q.w/n,1.08,1.765,1.31,DARK)
            continue
        if i==4251:
            # Facing north, station zero is at the east end of the row.
            spans=[(q.w-19.84,q.w,10.0),(q.w-29.34,q.w-19.84,8.3),(0,q.w-29.34,5.6)]
        else:spans=[(0,q.w,8.4 if i==5748 else h)]
        for k,(left,right,head) in enumerate(spans):
            r=rows[k]
            bay=Wall(m,q.pos(left,0)[:2],q.pos(right,0)[:2],z)
            tint=BANDS.get(i,['#355354','#514438','#495662'][k])
            band='metal:'+tint
            if b.get('name') and j==b['front'] and i!=4708:
                # Retain the parking-side sign and uninterrupted glazed rhythm.
                count=min(13,max(3,round(q.w/2.25)))
                u=q.w/2
                door(q,u,.088,1.17,DARK,DARK,store=True)
                for t0 in range(count):
                    x=(t0+.5)*q.w/count
                    if abs(x-u)<1.24:continue
                    opening(q,x,.391,q.w/count-.294,1.946,DARK,store=True)
            else:u=refit(bay,r,.072,DARK,store=True)
            sign=min(bay.w-.246,17.3)
            midline=bay.w/2
            top=min(3.77,head-.27)
            if i==4708:top=3.245
            # Preserve the active v20 labels. Stock blank signs are omitted.
            if b.get('name') and j==b['front']:
                name=b['name'].split(' · ')[0].upper()
                bay.block(midline,2.683,sign,top-2.683,.168,band)
                bay.sign(name,midline,(2.69+top)/2,min(sign*.91,.62*len(name)),
                         min(.585,top-2.79),'#f8f0dc',.204)
            else:
                bay.block(midline,top-.31,bay.w-.048,.284,.161,band)
            length=min(3.43,2*(min(u,bay.w-u)-.04))
            depth=min(1.69,max(r.get('canopy',[1.2,1.2])[:2])*.61)
            bay.block(u,2.408,length,.11,depth,band)
            bay.block(u,2.518,length+.063,.063,depth+.045,'metal:#8d9091')
            if head>7.4:upper_row(bay,.51,bay.w-.51,4.53,TRIM)
            for x in (.121,bay.w-.121):
                bay.block(x,-.44,.223,head+.41,.146,STONE)
                bay.block(x,head-.361,.285,.14,.201,STONE)

def one(rows):
    r=rows[0]
    i=r['outline']
    b=RECORDS[i]
    p=b['p']; f=dict(b.get('facade',{}))
    j=edge(r,b)
    z=ground(*mid(p[j],p[(j+1)%len(p)]))
    m=Mesh(f'Outline {i}')
    mat=f['material']+':'+f['wall'] if f else r['clad']
    trim='wood:'+f['trim'] if f else TRIM
    roof='roof:'+f['roof'] if f else 'roof:#57565a'
    shop=i in (3995,3076,668,4708,5300,4251,4905,5748,5114)
    if shop:
        mat={3995:'concrete:#cdbda1',668:'concrete:#ded9cb',4708:'brick:#9b5a46',5300:'concrete:#e7dfcd',
             4251:'brick:#97614e',5748:'brick:#96604c'}.get(i,'concrete:#c9c3b7')
        roof={3995:'roof:#414343',668:'roof:#b2afa9',4708:'roof:#974833',
              5300:'roof:#994432'}.get(i,'roof:#b4afa6')
    elif not f and 'tone' in b:
        roof='roof:#'+'%02x%02x%02x'%tuple(round(21+146*(v/255)**1.61) for v in b['tone'])
    # Heights are 2022 3DEP envelope samples, not source slab dimensions.
    heights={4251:5.6,5748:3.6,4708:5.05}
    if i in heights:b=dict(b,h=heights[i])
    finish_walls(m,b,rows,z,mat,trim)
    if shop:retail(m,b,rows,z,mat,roof)
    else:
        if i==6992:
            stepped(m,b,z,mat,roof)
            for j in (10,14):
                q=Wall(m,p[j],p[j+1],z)
                upper_row(q,.47,q.w-.47,4.33,trim)
        elif i in (2937,1773):terrace(m,p,z+b['h'],z+b['h'],mat,roof)
        else:home_roof(m,b,r,z,mat,trim,roof,f)
        if f:photo_home(m,b,r,z,trim,roof,f)
        else:inferred_home(m,b,rows,z,trim,roof)
    ob=m.finish()
    ob['outline']=i
    ob['frontages']=', '.join(t['id'] for t in rows)
    ob['facade_reference']=b['status']
    ob['MS_footprint']=b['origin'][0]
    ob['district']=b['origin'][1]
    ob['exterior_only']=True
    if 'name' in b:ob['place']=b['name']

def build(data=None):
    RINGS.clear()
    rows=collections.defaultdict(list)
    for r in (data or json.loads((CITY/'frontages.json').read_text()))['records']:
        rows[r['outline']].append(r)
    for records in rows.values():one(records)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--out',type=Path)
    ap.add_argument('--source',type=Path)
    ap.add_argument('--selection',type=Path)
    args=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    dst=(args.out or CITY).resolve()
    dst.mkdir(exist_ok=True,parents=True)
    if args.source:
        if not args.out or not args.selection:ap.error('Review folder and explicit selection required')
        data=intake(args.source,args.selection)
    else:
        data=json.loads((CITY/'frontages.json').read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    scene=bpy.context.scene
    scene.name='Canton · street elevations'
    scene.unit_settings.system='METRIC'
    build(data)
    bpy.context.view_layer.update()
    if args.source:(dst/'frontages.json').write_text(json.dumps(data,indent=2)+'\n')
    (dst/'frontage-collision.json').write_text(json.dumps(RINGS,indent=2)+'\n')
    path=dst/'frontages.blend' if args.out else dst/'scenes/frontages.blend'
    bpy.data.libraries.write(str(path),{scene},fake_user=True,compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    assert not bpy.data.texts and not bpy.data.libraries and not bpy.data.images
    assert len(bpy.context.scene.objects)==len({r['outline'] for r in data['records']})
    print(len(bpy.context.scene.objects),'outlines',len(RINGS),'additional obstacles')

if __name__=='__main__':main()
