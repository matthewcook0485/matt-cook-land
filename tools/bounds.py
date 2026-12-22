from pathlib import Path
import shapely as sh,json
for name in ('canton','cuba','pilot'):
 root=Path('public')/name
 m=json.load(open(root/'index.json'))
 city=sh.geometry.shape(m['boundary']);land=city.buffer(120)
 if name=='pilot':land=land.intersection(sh.box(-430,-400,570,480))
 else:assert land.covers(city)
 (root/'extent.json').write_text(json.dumps(sh.geometry.mapping(land.simplify(.25)),separators=(',',':')))
