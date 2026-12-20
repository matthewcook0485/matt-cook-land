"""Recompute the survey candidate IDs stored in structures-2025.json.
Run python search-structures.py [output.csv] from the repository root.
Only the initial selection is automated. Subsequent aerial review is manual.
"""
import numpy as np,gzip,json
from PIL import Image,ImageDraw
from pathlib import Path
from scipy import ndimage as ndi
import sys,csv
base=Path('dist')
old=json.loads((base/'houses.json').read_text())[:7883]
streets=json.loads((base/'street_graph.json').read_text())
def build_mask():
 h=np.zeros((7201,7201),'uint8')
 for f in sorted((base/'elevation').glob('*.dat')):
  raw=gzip.decompress(f.read_bytes())
  i=int(f.stem);c=i%12*600;r=i//12*600;n=601**2
  h[r:r+601,c:c+601]=(np.frombuffer(raw,'uint8')[:n]*np.unpackbits(np.frombuffer(raw,'uint8')[n:])[:n]).reshape(601,601)
 print('class 6',np.count_nonzero(h),flush=True)
 mask=(h>=10)&(h<=128)
 g,n=ndi.label(mask,np.ones((3,3),int));sizes=np.bincount(g.ravel())
 print('components',n,'at least 10 cells',np.sum(sizes>=10)-1)
 # Mask old buildings and roads on a 0.75 m grid to reject overlaps.
 im=Image.new('L',(14400,14400));d=ImageDraw.Draw(im)
 def px(x,z):return round((x+4825)/.75),round((6075-z)/.75)
 for row in old:
  p=[px(x/100,z/100) for x,z in zip(row[2::2],row[3::2])]
  d.polygon(p,fill=1);d.line(p+p[:1],fill=1,width=7,joint='curve')
 for edge in streets['edges'].values():
  p=[px(*a) for a in edge['xz']]
  d.line(p,fill=1,width=19,joint='curve')
 blocked=np.array(im)[::2,::2]
 touching=np.zeros(len(sizes),bool);touching[g[:-1,:-1][blocked>0]]=True
 keep=(sizes>=8)&~touching
 take={}
 for i,b in enumerate(ndi.find_objects(g),1):
  if not keep[i]:continue
  r,c=np.nonzero(g[b]==i)
  y=h[b][r,c]/5;z=6075-1.5*(r+b[0].start);x=-4825+1.5*(c+b[1].start)
  if max((x-575)**2+(z-675)**2)>5220**2:continue
  take[i]=np.column_stack([x,z,y])
 print('after distance filter',len(take), 'by size',np.histogram([len(v) for v in take.values()],[8,12,16,20,25,30,40,60,100,1e4]),flush=True)

 return take

if __name__=='__main__':
 take=build_mask()
 reviewed=json.loads(Path('structures-2025.json').read_text())
 groups={r['group'] for r in reviewed}
 missing=groups-set(take)
 assert not missing, f'Missing reviewed groups {missing}'
 print('present in supplement',len(groups))
 if len(sys.argv)>1:
  with open(sys.argv[1],'x',newline='') as dest:
   out=csv.writer(dest)
   out.writerow(['group','cells','east_m','north_m','min_m','max_m','retained'])
   for group,points in sorted(take.items(),key=lambda pair:-len(pair[1])):
    x,z,h=points.T
    out.writerow([group,len(points),round(x.mean(),2),round(z.mean(),2),min(h),max(h),group in groups])
