# Run at the site root. Only the published EPT keys listed in the manifest are requested.
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
from pathlib import Path
import json
base='https://usgs-lidar-public.s3.amazonaws.com/IL_MidNorth_2_D22/'
Path('ept').mkdir(exist_ok=True)
Path('tiles').mkdir(exist_ok=True)
def get(k):
 p=Path('ept/'+k+'.laz')
 if p.exists():return
 b=urlopen(base+'ept-data/'+k+'.laz',timeout=60).read()
 if b[:4]!=b'LASF':raise ValueError(k)
 p.write_bytes(b)
with ThreadPoolExecutor(max_workers=6) as pool:
 list(pool.map(get,json.load(open('surface-rebuild/ept-used.json'))))
