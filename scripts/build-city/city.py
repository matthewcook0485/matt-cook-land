from dressing import *
import subprocess,struct,sys,argparse,multiprocessing,os,hashlib,shutil
cli=argparse.ArgumentParser()
cli.add_argument('--slice',choices=['full','downtown'],required=True)
full=cli.parse_args().slice=='full'
dest=Path(os.environ.get('CITY_DEST','public/city'))
if dest!=Path('public/city'):shutil.copytree('public/city/trim',dest/'trim',dirs_exist_ok=True)
for d in ['chunks','hlods','colliders']:(dest/d).mkdir(parents=True,exist_ok=True)
region=box(-4480,-4960,5600,3520) if full else box(-320,-320,320,320)
osm,roads,controls,areas=osm_data(full,region)
buildings,sources=merge(osm,region)
net=graph(roads,controls)
(dest/'road-graph.json').write_text(json.dumps(net,separators=(',',':')))
print(sources,len(net['segments']),flush=True)
def union(polys):return sh.union_all(polys,grid_size=.001)
buffered=[s.buffer(t['width']/2,quad_segs=3) for s,t in roads if t['width']>=4]
paved=sh.union_all(buffered)
print('Road union complete',flush=True)
y=terrain(region,paved)
roadIndex=sh.STRtree([s for s,t in roads])
areaIndex=sh.STRtree([s for s,t in areas])
walks=union([LineString([(0,0),(x,z)]).buffer(1.15) for x in [-11,14] for z in [-39,35]])
def local_layers(cell,near,polys):
    clip=cell.buffer(1,join_style=2)
    asphalt=union([s.buffer(t['width']/2,quad_segs=3) for s,t in near if t['width']>=4]).intersection(clip)
    side=union([s.buffer(t['width']/2+2.6,quad_segs=3) for s,t in near if t['width']>=7]+[s.buffer(1) for s,t in near if t['width']<4]).intersection(clip)
    parking=union([p for p,k in polys if k=='parking']+[box(-40,-40,-31,37),box(-20,-40,-12,37),box(31,-39,39,38)]).intersection(clip)
    curb=asphalt.buffer(.21,quad_segs=2)
    parkway=union([s.buffer(t['width']/2+1.23,quad_segs=2) for s,t in near if 7<=t['width']<11]).intersection(clip)
    layers=[(asphalt,'trim_roads_urban',(255,255,255)),(walks.intersection(clip),'solid',(167,92,62)),(parking,'solid',(105,103,98)),(curb,'solid',(209,202,186)),(parkway,'solid',(122,149,86)),(side,'solid',(186,180,167))]
    for group,mat,c in [('threshold','solid',(241,234,217)),('runway','solid',(69,69,71)),('rail','solid',(165,150,136)),('railbed','solid',(100,89,73)),('water','water',(44,100,111)),('diamond','solid',(182,136,89))]:
        pieces=[p.intersection(clip) for p,k in polys if k==group]
        if pieces:layers.append((union(pieces),mat,c))
    occupied=Polygon();surfaces=[]
    for p,k,c in layers:
        if p.is_empty:continue
        surfaces.append((sh.difference(p,occupied,grid_size=.001),k,c))
        occupied=union([occupied,p])
    surfaces.append((sh.difference(cell,occupied,grid_size=.001),'solid',(112,136,79)))
    return surfaces,occupied
meta=dict(origin=[lat,lon],size=160,sources=sources,buildings=len(buildings),segments=len(net['segments']),lanes=len(net['lanes']),inferred=sum(height(t,classify(p,t),p)[1] for p,t in buildings),chunks=[])
index=sh.STRtree([p for p,t in buildings])
cache=Path('data/cache')/('full' if full else 'downtown')
cache.mkdir(parents=True,exist_ok=True)
stamp=hashlib.sha256()
for path in sorted(Path('scripts/build-city').glob('*.*')):stamp.update(path.read_bytes())
for path in sorted(raw.glob('*')):
    if path.suffix in ['.geojson','.tif','.json']:stamp.update(str((path.name,path.stat().st_mtime_ns)).encode())
version=stamp.hexdigest()
packer=None
left,north,right,south=[int(x/160) for x in region.bounds]
def make(pair):
    global packer
    cx,cz=pair
    tag=f'{cx}_{cz}'
    entry=cache/(tag+'.json')
    if entry.exists() and all((dest/(prefix+tag+ext)).is_file() for prefix,ext in [('chunks/chunk_','.glb'),('hlods/hlod_','.glb'),('colliders/col_','.bin')]):
        old=json.loads(entry.read_bytes())
        if old['version']==version:return old['data']
    if packer is None:packer=subprocess.Popen(['node','scripts/build-city/pack.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    x,z=cx*160,cz*160
    cell=box(x,z,x+160,z+160)
    near=[roads[j] for j in sorted(roadIndex.query(cell.buffer(13)))]
    polys=[areas[j] for j in sorted(areaIndex.query(cell.buffer(12),predicate='intersects'))]
    surfaces,occupied=local_layers(cell,near,polys)
    blocks=sh.union_all([buildings[j][0] for j in sorted(index.query(cell.buffer(5)))])
    sh.prepare(blocks);sh.prepare(occupied)
    m=defaultdict(list);l=defaultdict(list)
    grid=np.array([[y(i,j) for i in range(x,x+161,5)] for j in range(z,z+161,5)],dtype='<f4')
    resolution=10 if near or not full else 20
    for i in range(x,x+160,resolution):
        for j in range(z,z+160,resolution):
            tile=box(i,j,i+resolution,j+resolution)
            for p,k,c in surfaces:
                if not p.intersects(tile):continue
                part=sh.intersection(p,tile,grid_size=.001)
                flat(m,part,y,c,k)
            flat(l,tile,y,(116,128,85))
    # Asphalt takes the first half of the urban trim.
    m['trim_roads_urban']=[(*v[:4],.01+(v[4]%1)*.46,*v[5:]) for v in m['trim_roads_urban']]
    hulls=[]
    for idx in sorted(index.query(cell,predicate='intersects')):
        p,t=buildings[idx]
        streets=[s for s,attr in near if attr['width']>=7]
        street=min(streets,key=p.distance,default=None)
        low,high=building(m,l,p,t,cell,y,street)
        hull=p.intersection(cell).convex_hull
        if hull.area>.001:hulls.append((low-1,high,list(hull.exterior.coords)[:-1]))
    if cx in [-1,0] and cz in [-1,0]:gazebo(m,cell,y)
    trees,lamps=decorate(m,cell,near,controls,y,occupied,blocks,polys,2000*cx+cz) if near or polys or hulls else ([],[])
    for path,groups in [('chunks/chunk_',m),('hlods/hlod_',l)]:
        packer.stdin.write(json.dumps([str(dest/(path+tag+'.glb')),groups],separators=(',',':'))+'\n')
    with (dest/f'colliders/col_{tag}.bin').open('wb') as f:
        f.write(struct.pack('<4siiII',b'MCL1',cx,cz,33,len(hulls)))
        f.write(grid.tobytes())
        for a,b,pts in hulls:
            f.write(struct.pack('<ffI',a,b,len(pts)))
            f.write(np.asarray(pts,dtype='<f4').tobytes())
    packer.stdin.flush()
    for _ in range(2):
        if not packer.stdout.readline():raise RuntimeError('GLB packing failed '+tag)
    record=dict(kind='field' if not near and not polys and not hulls else 'city',id=tag,trees=trees,lamps=lamps,bounds=[x,z,x+160,z+160],elevation=[float(grid.min()),float(grid.max())],hulls=len(hulls),groups=len(m))
    entry.write_text(json.dumps(dict(version=version,data=record)))
    return record
pairs=sorted([(cx,cz) for cx in range(left,right) for cz in range(north,south)],key=lambda t:t[0]**2+t[1]**2)
with multiprocessing.get_context('fork').Pool(5 if full else 2) as pool:
    for n,record in enumerate(pool.imap(make,pairs),1):
        meta['chunks'].append(record)
        if n%50==0 or n==len(pairs):print(n,len(pairs),flush=True)
for kind,prefix,ext in [('chunks','chunk','glb'),('hlods','hlod','glb'),('colliders','col','bin')]:
    meta[kind+'Bytes']=sum((dest/kind/(prefix+'_'+entry['id']+'.'+ext)).stat().st_size for entry in meta['chunks'])
from catalog import catalog
catalog(dest,meta)
print({k:v for k,v in meta.items() if k!='chunks'})
