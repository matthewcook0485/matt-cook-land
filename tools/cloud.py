from pathlib import Path
import json,laspy,numpy as np,pyproj,subprocess,concurrent.futures
d=Path('../inputs')
url='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/IL_MidNorth_2_D22/'
def fetch(path):
 f=d/path.split('/')[-1]
 if not f.exists():subprocess.run(['curl','--retry','2','-fsSL',url+path,'-o',str(f)],check=True)
 return f
e=json.load(open(fetch('ept.json')))
print(e['span'],flush=True)
t=pyproj.Transformer.from_crs(4326,3857,always_xy=True)
a,b=t.transform(-90.087,40.53);c,h=t.transform(-89.968,40.602)
keys=[]
def parse(key):
 for k,count in json.load(open(fetch('ept-hierarchy/'+key+'.json'))).items():
  n,i,j,z=map(int,k.split('-'));s=156114/2**n
  x=-10041660+s*i;y=4904360+s*j;v=-76761+s*z
  if n>9 or x>c or x+s<a or y>h or y+s<b or v>300 or v+s<100:continue
  if count==-1:parse(k)
  elif count:keys.append(k)
parse('0-0-0-0')
