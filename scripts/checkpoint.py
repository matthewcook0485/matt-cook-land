import zipfile,subprocess
from pathlib import Path
files=subprocess.check_output(['git','ls-files','-z','--','.']).decode().strip('\0').split('\0')
files+=['data/raw/'+n for n in ['canton-osm.json','drive-footprints.geojson','microsoft.geojson','canton-osm-full.json']]
files+=[str(p) for p in Path('dist').rglob('*') if p.is_file() and '.openai' not in p.parts]
with zipfile.ZipFile('Matt-Cook-Land-Release.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(set(files)):
        if not f.startswith('release/'):z.write(f)
with zipfile.ZipFile('Matt-Cook-Land-Release.zip') as z:assert z.testzip() is None

