import json, subprocess as sp, zipfile, hashlib, sys, os
from pathlib import Path
from urllib.parse import urlencode
import rasterio
raw=Path('data/raw')
raw.mkdir(parents=True,exist_ok=True)
full='--full' in sys.argv
bbox=(-90.10,40.50,-89.955,40.615) if full else (-90.043,40.550,-90.026,40.563)
def download(url,path):
    if path.exists(): return
    tmp=path.with_suffix('.partial')
    sp.run(['curl','-fsSL','-A','MattCookLandGIS (https://github.com/matthewcook0485/matt-cook-land)','--retry','2',url,'-o',tmp],check=True)
    tmp.replace(path)
osm=raw/('canton-osm-full.json' if full else 'canton-osm.json')
w,s,e,n=bbox
q=f'[out:json][timeout:120];(way({s},{w},{n},{e});node({s},{w},{n},{e}););out body;>;out skel qt;'
for host in ['overpass.private.coffee','overpass-api.de','overpass.kumi.systems']:
    try:
        download('https://'+host+'/api/interpreter?'+urlencode(dict(data=q)),osm)
        data=json.loads(osm.read_bytes())
        assert not data.get('remark') and any(i.get('tags',{}).get('name')=='Jones Park' for i in data['elements'])
        break
    except Exception as err:
        print(host,err)
        if osm.exists():osm.rename(osm.with_suffix('.invalid'))
else: raise RuntimeError('Missing OSM')
dem=raw/'n41w091.tif'
download('https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w091/USGS_13_n41w091.tif',dem)
if full:
    download('https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n41w090/USGS_13_n41w090.tif',raw/'n41w090.tif')
with rasterio.open(dem) as ds:
    y=next(ds.sample([(-90.034846,40.556415)]))[0]
    assert 100<y<300
    print('3DEP gazebo elevation',y)
source=raw/'overture.geojson'
archive=raw/'Illinois.geojson.zip'
if not source.exists() and not archive.exists() and not (raw/'microsoft.geojson').exists():
    tmp=raw/'overture.partial'
    try:
        sp.run(['.venv/bin/overturemaps','download','--bbox=-90.10,40.50,-89.955,40.615','-t','building','-f','geojson','-o',tmp],check=True,timeout=300)
        assert json.loads(tmp.read_bytes())['features']
        tmp.replace(source)
    except Exception as err: print('Overture unavailable',err)
if not source.exists():
    print('Microsoft US Building Footprints fallback')
    if not (raw/'microsoft.geojson').exists():download('https://minedbuildings.z5.web.core.windows.net/legacy/usbuildings-v2/Illinois.geojson.zip',archive)
    source=raw/'microsoft.geojson'
    if not source.exists():
        features=[]
        with zipfile.ZipFile(archive).open('Illinois.geojson') as stream:
            for line in stream:
                if b'40.5' not in line and b'40.6' not in line: continue
                if b'-90.0' not in line and b'-89.9' not in line: continue
                f=json.loads(line.strip().rstrip(b','))
                x,z=f['geometry']['coordinates'][0][0]
                if -90.1<=x<=-89.955 and 40.5<=z<=40.615:features.append(f)
        assert features
        source.write_text(json.dumps(dict(type='FeatureCollection',features=features)))
paths=[osm,dem,source]+([raw/'n41w090.tif'] if full else [])
if (raw/'drive-footprints.geojson').exists():paths.append(raw/'drive-footprints.geojson')
for p in paths:
    with p.open('rb') as f:print(hashlib.file_digest(f,'sha256').hexdigest(),p)
print(data['osm3s']['timestamp_osm_base'],len(data['elements']),'OSM records')
