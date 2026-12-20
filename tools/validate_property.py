"""Receiver-side property review. No imports from a delivery or writes to city data."""
import argparse
import csv
import datetime
import hashlib
import json
import math
import os
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys
import tempfile

FIELDS = ('city_id district tile property_id building_id outline_id footprint_version '
          'owner scope accepted_revision').split()
SCOPES = {'private exterior','public exterior','eligible public interior'}
STATES = {'reserved','modeling','asset QA','integration QA'}
CRS = dict(projection='AEQD', lat_0=40.556415, lon_0=-90.034846,
           datum='WGS84', vertical='NAVD88 minus 200 m', units='m')
AXES = dict(blender=['east','north','up'], game=['east','north','up'],
            glb=['east','up','south'])
BLENDER = Path(__file__).resolve().with_name('inspect_property.py')
ROLES = {'exterior','grounds','approved interior','trigger','collision'}


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def unique(items):
    d = {}
    for k,v in items:
        require(k not in d, 'duplicate JSON key')
        d[k] = v
    return d


def parse(raw):
    def invalid(_):
        raise ValueError('non-finite number')
    return json.loads(raw, object_pairs_hook=unique, parse_constant=invalid)


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def token(s):
    require(isinstance(s,str) and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,61}',s), 'bad identifier')
    return s


def words(s):
    require(isinstance(s,str) and s.strip() and '\x00' not in s, 'missing text')
    return s


def number(x):
    require(type(x) in (int,float) and math.isfinite(x), 'expected finite number')
    return x


def vector(p):
    require(isinstance(p,list) and len(p)==3, 'expected XYZ triple')
    return [number(v) for v in p]


def bounds(b):
    require(isinstance(b,list) and len(b)==2, 'bounds need min and max')
    require(all(a<c for a,c in zip(*map(vector,b))), 'empty bounds')
    return b


def rows(a, allow_empty=False):
    require(isinstance(a,list) and (allow_empty or a), 'missing list')
    return a


def indexed(a, allow_empty=False):
    return unique((token(r['id']),r) for r in rows(a,allow_empty))


def identity(path, outline):
    with path.open(encoding='utf-8-sig',newline='') as f:
        reader=csv.DictReader(f)
        require(reader.fieldnames and len(set(reader.fieldnames))==len(reader.fieldnames)
                and set(FIELDS+['frontage_id','status'])<=set(reader.fieldnames), 'registry headers')
        entries=[r for r in reader if r['status']!='superseded']
    owned=[r for r in entries if r['outline_id']==outline]
    require(owned,'outline missing from registry')
    first=owned[0]
    for k in [*FIELDS,'footprint_sha256'] if 'footprint_sha256' in first else FIELDS:
        require(all(r[k]==first[k] for r in owned),'conflicting registry '+k)
        if k!='accepted_revision':
            words(first[k])
    require(first['city_id']=='canton' and first['scope'] in SCOPES, 'city or scope')
    frontages=sorted(token(r['frontage_id']) for r in owned)
    for f in frontages:
        require(sum(r['frontage_id']==f for r in entries)==1,'duplicate frontage')
    for r in entries:
        if r['building_id']==first['building_id']:
            require(r['outline_id']==outline,'building assigned to two outlines')
        if r['property_id']==first['property_id']:
            require(r['owner']==first['owner'],'conflicting property owner')
    data={k:first[k] for k in FIELDS if k!='accepted_revision'}
    if 'footprint_sha256' in first:
        require(re.fullmatch('[a-f0-9]{64}',first['footprint_sha256']),'registry requires a frozen footprint')
        data['footprint_sha256']=first['footprint_sha256']
    data.update(frontage_ids=frontages,supersedes=first['accepted_revision'] or None)
    return data, all(r['status'] in STATES for r in owned)


def check_site(ident,site):
    require(str(site['outline_id'])==ident['outline_id'],'wrong receiver site')
    for k in ('city_id','property_id','building_id','footprint_version','district','tile','scope',
              'footprint_sha256','owner'):
        require(k not in site or site[k]==ident.get(k),'receiver control differs from registry '+k)
    if 'frontage_id' in site:
        require(site['frontage_id'] in ident['frontage_ids'],'wrong site frontage')
    for k,value in [('axes',AXES['game']),('gltf_axes',AXES['glb']),('units','m')]:
        require(site.get(k,value)==value,'unsupported site '+k)


def starter(registry,site,outline):
    ident,_=identity(registry,outline)
    check_site(ident,site)
    def controls(name):
        return [dict(id=r['id'],element=None,game=r['game']) for r in site[name]]
    return dict(contract='mcl-property-1',**ident,asset_id=None,revision=None,
        crs=CRS,orientation=AXES,origin=site['origin'],scale=1,anchors=site['anchors'],
        bounds=None,measured_size_m=None,source_estimate_m=None,
        counts=dict(triangles=None,materials=None,textures=None),
        files=[dict(path='source.blend',bytes=None,sha256=None),
               dict(path='exchange.glb',bytes=None,sha256=None),
               dict(path='approach.png',bytes=None,sha256=None),
               dict(path='return.png',bytes=None,sha256=None)],
        sources=[dict(id=None,title=None,date=None,license=None,embedded=False,release_eligible=False)],
        elements=[dict(id=None,tag='exterior',lod='near',evidence=None,source_ids=[],
                       license=None,release_eligible=False)],
        lods=[dict(id='near',triangles=None),dict(id='far',triangles=None)],
        seams=controls('seams'),ground=controls('ground'),
        collision=[dict(id=None,bounds=None)],doorways=[],dependencies=[],
        route=[dict(id=None,game=None,yaw=None)],
        comparisons=[dict(id=None,source_id=None,render=name,eye=None,target=None,
                          lens_mm=None,measured_span_m=None) for name in ('approach.png','return.png')],
        weakest_angle=None)


def geodetic(p):
    # Vincenty inverse on WGS84. Local AEQD coordinates are distance times bearing.
    f=1/298.257223563
    lat,lon=number(p['lat']),number(p['lon'])
    require(abs(lat-CRS['lat_0'])<1 and abs(lon-CRS['lon_0'])<1,'anchor outside Canton region')
    u,v=(math.atan((1-f)*math.tan(math.radians(a))) for a in (CRS['lat_0'],lat))
    s,c,t,d=math.sin(u),math.cos(u),math.sin(v),math.cos(v)
    L=x=math.radians(lon-CRS['lon_0'])
    for _ in range(12):
        east=d*math.sin(x)
        north=c*t-s*d*math.cos(x)
        a=math.hypot(east,north)
        if a<1e-15:
            return [0.,0.]
        b=s*t+c*d*math.cos(x)
        sigma=math.atan2(a,b)
        h=c*east/a
        k=1-h*h
        m=b-2*s*t/k
        C=f*k*(4+f*(4-3*k))/16
        x=L+(1-C)*f*h*(sigma+C*a*(m+C*b*(2*m*m-1)))
    q=k*((1-f)**-2-1)
    A=1+q/16384*(4096+q*(-768+q*(320-175*q)))
    B=q/1024*(256+q*(-128+q*(74-47*q)))
    delta=B*a*(m+B/4*(b*(2*m*m-1)-B/6*m*(4*a*a-3)*(4*m*m-3)))
    length=6378137*(1-f)*A*(sigma-delta)
    return [east*length/a,north*length/a]


def close(a,b,tol,what):
    require(math.dist(vector(a),vector(b))<=tol,what)


def glb(path,m,tol):
    raw=path.read_bytes()
    magic,version,length=struct.unpack_from('<4sII',raw)
    require((magic,version,length)==(b'glTF',2,len(raw)),'GLB header')
    n,kind=struct.unpack_from('<I4s',raw,12)
    require(kind==b'JSON' and n%4==0,'GLB JSON chunk')
    doc=parse(raw[20:20+n].decode('utf8'))
    size,kind=struct.unpack_from('<I4s',raw,20+n)
    require(kind==b'BIN\0' and size%4==0 and size+n+28==len(raw),'GLB BIN chunk')
    require(doc['asset']['version']=='2.0' and len(doc['buffers'])==1 and
            0<=size-doc['buffers'][0]['byteLength']<=3,'one glTF 2.0 buffer required')
    def safe(obj):
        if isinstance(obj,dict):
            require(not {'uri','extensions','extensionsUsed','extensionsRequired'} & obj.keys(),
                    'external GLB resource or unsupported extension')
            for child in obj.values(): safe(child)
        if isinstance(obj,list):
            for child in obj: safe(child)
    safe(doc)
    require(not any(doc.get(k) for k in ('animations','skins','cameras')) and len(doc['scenes'])==1,
            'static single GLB scene required')
    for img in doc.get('images',[]):
        require('bufferView' in img and img['mimeType'] in ('image/png','image/jpeg'),'GLB texture')
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            require(p.get('mode',4)==4 and 'targets' not in p,'only triangle primitives')
    # Named root empties independently expose raw interchange coordinates.
    nodes=unique((token(node['name']),(i,node)) for i,node in enumerate(doc['nodes']))
    expected={e['id'] for e in m['elements']}|{a['id'] for a in m['anchors']}
    require(set(nodes)==expected,'GLB objects differ from manifest')
    for anchor in m['anchors']:
        i,node=nodes[anchor['id']]
        require(i in doc['scenes'][0]['nodes'] and not {'children','matrix','mesh','rotation','scale'} & node.keys(),
                'GLB anchor must be a root translation')
        x,y,z=[a-b for a,b in zip(anchor['game'],m['origin'])]
        close(node.get('translation',[0,0,0]),[x,z,-y],tol,'GLB anchor orientation')


def files(src,stage,m):
    declared=set()
    for item in rows(m['files']):
        name=token(item['path'])
        require(name not in declared and (name in ('source.blend','exchange.glb') or
                name.endswith(('.png','.jpg','.jpeg'))),'unexpected or duplicate delivery path')
        declared.add(name)
        p=src/name
        require(not p.is_symlink() and p.is_file() and p.stat().st_nlink==1,'plain package files only')
        require(type(item['bytes'])==int and p.stat().st_size==item['bytes']>0,'file size')
        copy=stage/name
        shutil.copyfile(p,copy)
        require(digest(copy)==item['sha256'],'file digest')
        if name.endswith(('.png','.jpg','.jpeg')):
            with copy.open('rb') as f:
                require(f.read(8).startswith(b'\x89PNG\r\n\x1a\n' if name.endswith('.png') else b'\xff\xd8\xff'),
                        'preview signature')
    require({'source.blend','exchange.glb'}<=declared,'missing BLEND or GLB')
    require(declared|{'manifest.json'}=={p.name for p in src.iterdir()},'undeclared file or script')
    return declared-{'source.blend','exchange.glb'}


def preflight(m,site,registry,src,stage):
    ident,ready=identity(registry,token(m['outline_id']))
    check_site(ident,site)
    require(ready and all(m[k]==v for k,v in ident.items()),'reservation, owner or supersession mismatch')
    require(m['contract']=='mcl-property-1' and str(site['outline_id'])==m['outline_id'],'contract or site')
    token(m['asset_id'])
    require(token(m['revision'])!=m['supersedes'],'revision already accepted')
    require(m['crs']==CRS and m['orientation']==AXES and number(m['scale'])==1,'CRS, axes or scale')
    tol=number(site['tolerance_m'])
    geo=number(site['geo_tolerance_m'])
    limit=site['bounds_tolerance_m']
    require(0<tol and 0<geo,'invalid receiver tolerances')
    close(m['origin'],site['origin'],tol,'wrong origin')
    anchors=indexed(m['anchors'])
    require(len(anchors)==2 and anchors==indexed(site['anchors']),'two receiver anchors required')
    a,b=m['anchors']
    require(math.dist(vector(a['game'])[:2],vector(b['game'])[:2])>2*tol,'anchor baseline too short')
    for a in anchors.values():
        require(math.dist(geodetic(a),vector(a['game'])[:2])<=geo,'anchor lat/lon mismatch')
    bounds(m['bounds'])
    if limit is not None and site['bounds'] is not None:
        require(number(limit)>=0,'invalid bounds tolerance')
        for a,b in zip(m['bounds'],bounds(site['bounds'])):
            close(a,b,limit,'unexpected site envelope')
    close(m['measured_size_m'],[b-a for a,b in zip(*m['bounds'])],tol,'measured size')
    if m['source_estimate_m'] is not None:
        require(all(x>0 for x in vector(m['source_estimate_m'])),'source estimate')
    require(m['dependencies']==[],'standalone packed delivery required')
    counts=m['counts']
    for k in ('triangles','materials','textures'):
        require(type(counts[k])==int and counts[k]>=0,'invalid count')
        if site.get('budgets') is not None:
            require(counts[k]<=site['budgets'][k],'receiver budget exceeded')
    sources=indexed(m['sources'])
    for sid,s in sources.items():
        words(s['title'])
        words(s['license'])
        datetime.date.fromisoformat(s['date'])
        require(type(s['release_eligible'])==bool and type(s['embedded'])==bool,'source flags')
        require(not s['embedded'] or s['release_eligible'] and s['license'].casefold() not in
                ('unknown','reference-only','pending','private'),'restricted embedded material')
    elements=indexed(m['elements'])
    require(not anchors.keys() & elements.keys(),'anchor mesh name overlap')
    interior=m['scope']=='eligible public interior'
    if interior:
        require(site['approved_public_interior'] is True,'interior lacks city approval')
    lods=indexed(m['lods'])
    require(set(lods)=={'near','far'},'near and far LOD required')
    for l in lods.values():
        require(type(l['triangles'])==int and l['triangles']>0,'LOD count')
    require(lods['near']['triangles']>lods['far']['triangles'],'far LOD must reduce triangles')
    for e in elements.values():
        require(e['tag'] in ROLES and (interior or e['tag'] not in ('approved interior','trigger')),
                'forbidden interior or trigger')
        require(e['lod'] in ({None} if e['tag'] in ('collision','trigger') else lods.keys()),'element LOD')
        require(e['evidence'] in ('observed','measured','inferred','unknown'),'evidence status')
        require(e['release_eligible'] is True and words(e['license']).casefold() not in
                ('unknown','reference-only','pending','private'),'element rights')
        require(e.get('access','public')=='public','nonpublic access')
        require(set(rows(e['source_ids']))<=sources.keys(),'missing evidence')
        if e['tag']=='approved interior':
            require(e['evidence'] in ('observed','measured') and e.get('access')=='public'
                    and all(sources[s]['release_eligible'] for s in e['source_ids']),'restricted interior')
    for lod in lods:
        tags={v['tag'] for v in elements.values() if v['lod']==lod}
        require(({'approved interior'} if interior else {'exterior','grounds'})<=tags,'LOD missing scope')
    for key in ('ground','seams'):
        contract=indexed(site[key])
        measured=indexed(m[key])
        require(contract.keys()==measured.keys(),'missing receiver controls')
        for name,control in contract.items():
            row=measured[name]
            close(row['game'],control['game'],tol,'misaligned '+key)
            e=elements[row['element']]
            require(e['lod']=='near' and e['tag'] in ({'grounds'} if key=='seams' else
                    {'grounds','exterior','approved interior'}),'wrong control mesh')
    proxies=indexed(m['collision'])
    require(set(proxies)=={k for k,v in elements.items() if v['tag']=='collision'},'unmatched proxy')
    radius=number(site['clearance_m'])
    require(radius>0,'clearance radius')
    def blocked(point,pad):
        p=vector(point)
        return any(all(a-pad<=x<=b+pad for a,x,b in zip(box['bounds'][0],p,box['bounds'][1])) for box in proxies.values())
    for box in proxies.values():
        bounds(box['bounds'])
    for p in rows(site['collision']['blocked']):
        require(blocked(p,0),'missing solid')
    for p in rows(site['collision']['clear']):
        require(not blocked(p,radius),'obstructed approach')
    doors=indexed(m['doorways'],True)
    require(interior or not doors,'playable entrance outside approved interior')
    require(not interior or doors,'approved interior needs recoverable doorway')
    require(set(doors)==set(site['approved_doorways']),'unapproved doorway')
    require({d['trigger'] for d in doors.values()}=={k for k,v in elements.items() if v['tag']=='trigger'},
            'unmatched doorway trigger')
    for d in doors.values():
        for key in ('outside','inside','exit','camera'):
            require(not blocked(d[key],radius),'door or recovery clearance')
    for point in indexed(m['route']).values():
        vector(point['game'])
        number(point['yaw'])
    views=indexed(m['comparisons'])
    require(len(views)>=2 and m['weakest_angle'] in views,'comparison set or weakest angle')
    for view in views.values():
        require(view['source_id'] in sources and number(view['lens_mm'])>0 and
                number(view['measured_span_m'])>0 and vector(view['eye'])!=vector(view['target']),
                'same-camera comparison metadata')
    previews=files(src,stage,m)
    require(len(previews)==len(views) and {v['render'] for v in views.values()}==previews,'preview list')
    glb(stage/'exchange.glb',m,tol)
    return tol


def review(package,registry,site,blender='blender'):
    require(package.is_dir() and not package.is_symlink(),'package must be a plain directory')
    src=package.resolve()
    f=src/'manifest.json'
    require(not f.is_symlink() and f.is_file() and f.stat().st_nlink==1,'regular manifest required')
    raw=f.read_bytes()
    key=hashlib.sha256(raw).hexdigest()
    m=parse(raw)
    with tempfile.TemporaryDirectory(prefix='property-review-') as directory:
        tmp=Path(directory)
        tol=preflight(m,site,registry,src,tmp)
        (tmp/'manifest.json').write_bytes(raw)
        env={'HOME':directory,'TMPDIR':directory,'PATH':os.defpath,'LANG':'C.UTF-8'}
        exe=shutil.which(blender)
        require(exe,'Blender 4.3.2 executable missing')
        cmd=[str(Path(exe).resolve()),'-b','-t','2','-Y','--offline-mode','--factory-startup',
             '--python-exit-code','1','-P',str(BLENDER),'--',str(tol)]
        proc=subprocess.run(cmd,env=env,cwd=tmp,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=180)
        result=tmp/'inspection.json'
        if proc.returncode or not result.is_file():
            reason='Blender failed to inspect delivery'
            if result.is_file():
                reason=parse(result.read_bytes()).get('failure',reason)
            raise ValueError(reason)
        inspected=parse(result.read_bytes())
    blocked=[]
    if site['bounds'] is None or site['bounds_tolerance_m'] is None:
        blocked.append('Receiver envelope and comparison tolerance pending')
    if site.get('reviewed_manifest_sha256')!=key:
        blocked.append('Receiver content, scope, rights and geometry review pending for this digest')
    if set(site.get('approved_sources',[]))!=set(indexed(m['sources'])):
        blocked.append('Receiver source review pending')
    if set(site.get('reviewed_comparisons',[]))!=set(indexed(m['comparisons'])):
        blocked.append('Independent camera comparison pending')
    return dict(status='blocked' if blocked else 'ready-for-integration-qa',blockers=blocked,
                manifest_sha256=key,registry_sha256=digest(registry),asset_id=m['asset_id'],
                revision=m['revision'],inspection=inspected)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('package',nargs='?',type=Path)
    parser.add_argument('--registry',required=True,type=Path)
    parser.add_argument('--site',required=True,type=Path)
    parser.add_argument('--starter',metavar='OUTLINE_ID')
    parser.add_argument('--blender',default='blender')
    parser.add_argument('--report',type=Path)
    args=parser.parse_args()
    if bool(args.starter)==bool(args.package):
        parser.error('Supply either a package or --starter OUTLINE_ID')
    try:
        site=parse(args.site.read_bytes())
        if args.starter:
            print(json.dumps(starter(args.registry,site,args.starter),indent=2))
            return 0
        report=review(args.package,args.registry,site,args.blender)
        report['site_sha256']=digest(args.site)
    except (OSError,subprocess.SubprocessError,ValueError,TypeError,KeyError,AttributeError,
            IndexError,ArithmeticError,struct.error,RecursionError,csv.Error) as ex:
        reason=str(ex) if isinstance(ex,(KeyError,ValueError)) else type(ex).__name__
        report=dict(status='blocked',blockers=[reason])
    result=json.dumps(report,sort_keys=True,indent=2)
    print(result)
    if args.report:
        if args.report.resolve().is_relative_to(args.package.resolve()):
            parser.error('Store reports outside the delivery')
        with args.report.open('x',encoding='utf8') as out:
            out.write(result+'\n')
    return 0 if report['status']=='ready-for-integration-qa' else 1


if __name__=='__main__':
    sys.exit(main())
