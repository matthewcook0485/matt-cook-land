import json,zipfile,osmium
from pathlib import Path
d=Path('../inputs')
def near(x,y):return (-90.09<x<-89.957 and 40.52<y<40.61) or (-90.21<x<-90.18 and 40.48<y<40.51)
with zipfile.ZipFile(d/'il.zip') as z,open(d/'building','w') as out:
 for l in z.open(z.namelist()[0]):
  if b'-90.' in l or b'-89.9' in l:
   f=json.loads(l.strip().strip(b','))
   if near(*f['geometry']['coordinates'][0][0]): print(json.dumps(f),file=out)
with open(d/'osm','w') as out:
 for w in osmium.FileProcessor(str(d/'state.osm.pbf')).with_locations('sparse_mem_map').with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)):
  if len(w.nodes)<2 or not near(w.nodes[0].lon,w.nodes[0].lat):continue
  print(json.dumps([w.id,dict(w.tags),[(n.lon,n.lat) for n in w.nodes]]),file=out)
