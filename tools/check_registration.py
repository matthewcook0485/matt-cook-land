"""Verify the neighborhood review using the original 2022 and 2025 source grids.

The numeric checks require only Python 3.10+. Figures require Pillow and matplotlib.
No Blender, parcel geometry, handoff files or live imagery services are needed.
"""
import argparse
import gzip
import hashlib
import json
import math
from pathlib import Path
from statistics import median

HERE = Path(__file__).resolve().parent
TILE = '97c5a5651e498a6eba873bcb1768d22397e276cc6607812e844231558f8f48ac'
NAIP = 'd4cad4fe07ef2163dd22e25bf65bb88f6fa571bde91152cffe2f773417942421'
# Historical inactive outlines, not new buildings. © Microsoft under ODbL 1.0.
EXCLUDED = {
    1220: [[-57.34,230.97],[-46.24,230.97],[-46.24,249.3],[-57.34,249.3]],
    2275: [[-103.92,190.44],[-98.92,190.44],[-98.92,196.33],[-111.46,196.33],[-111.46,181.12],[-103.92,181.12]]
}
VIEWS = {
    'chestnut': ('West Chestnut and Avenue B', -360, -165, -40, 181),
    'locust': ('West Locust and the Main corner', -307, -15, 146, 286),
    'main': ('North Main', -120, 65, 255, 493),
    'east': ('East Chestnut', 60, 248, -30, 175),
    '4th': ('North Fourth', 470, 635, 121, 373),
    'ash': ('East Ash', -10, 289, 389, 533),
}


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def require(ok, message):
    if not ok:
        raise ValueError(message)


def inside(p, x, z):
    """Even–odd inclusion, excluding samples on the ring."""
    result = False
    a, b = p[-1]
    for c, d in p:
        area = (x-a)*(d-b) - (z-b)*(c-a)
        if abs(area) < 1e-8 and min(a,c) <= x <= max(a,c) and min(b,d) <= z <= max(b,d):
            return False
        if (b > z) != (d > z) and x < (z-b)*(c-a)/(d-b)+a:
            result = not result
        a, b = c, d
    return result


def sample(buf, p, limits=None):
    """Processed 3DEP tile 77. The NW grid node is (-325, 675)."""
    xs, zs = zip(*p)
    west, south, east, north = limits or [-math.inf,-math.inf,math.inf,math.inf]
    n = 0
    values = []
    for row in range(max(0, math.floor((675-max(zs))/1.5)), min(601, math.ceil((675-min(zs))/1.5)+1)):
        z = 675 - row*1.5
        for col in range(max(0, math.floor((min(xs)+325)/1.5)), min(601, math.ceil((max(xs)+325)/1.5)+1)):
            x = col*1.5 - 325
            if not (west < x < east and south < z < north and inside(p,x,z)):
                continue
            idx = 601 * row + col
            n += 1
            if buf[idx] and buf[601**2+idx//8] & (128 >> (idx%8)):
                values.append(buf[idx])
    return dict(nodes=n, positive=len(values),
                median=median(values)/5 if values else None,
                max=max(values)/5 if values else None)


def plot(path, out, rings, rows):
    """Optional overlay of the 2025 source windows. No county boundaries."""
    from PIL import Image
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.ticker import MultipleLocator
    require(hashlib.sha256(path.read_bytes()).hexdigest()==NAIP, 'Wrong NAIP mosaic')
    Image.MAX_IMAGE_PIXELS = 14400 ** 2
    out.mkdir(exist_ok=True, parents=True)
    with Image.open(path) as image:
        require(image.size == (14400,14400), 'Wrong NAIP resolution')
        for key, (title, w, e, s, n) in VIEWS.items():
            x1, x2 = math.floor((w+4825)/.75), math.ceil((e+4825)/.75)
            y1, y2 = math.floor((6075-n)/.75), math.ceil((6075-s)/.75)
            extent = (x1*.75-4825,x2*.75-4825,6075-y2*.75,6075-y1*.75)
            width, height = (e-w)/18, (n-s)/18
            fig = plt.figure(figsize=(width+1.07,height+1.85), facecolor='#f7f6f1')
            ax = fig.add_axes([.62/(width+1.07),.73/(height+1.85),width/(width+1.07),height/(height+1.85)])
            ax.imshow(image.crop((x1,y1,x2,y2)), extent=extent, interpolation='bilinear')
            ax.set(xlim=(w,e), ylim=(s,n))
            ax.xaxis.set_major_locator(MultipleLocator(20))
            ax.yaxis.set_major_locator(MultipleLocator(20))
            ax.tick_params(colors='#354552', labelsize=8)
            seen = {}
            for r in rows:
                if r['view']!=key:
                    continue
                for rel in r['related']:
                    seen.setdefault(rel['outline'], '#ffd577')
                seen[r['outline']] = '#ff846e' if r['decision'] in ('block','retain') else '#84fdef'
            for i, color in seen.items():
                p = rings[i]
                ax.plot(*zip(*(p+[p[0]])),color='#112231',lw=2.8,alpha=.65)
                ax.plot(*zip(*(p+[p[0]])),color=color,lw=1.25)
                xx, zz = zip(*p)
                # Put each label inside the widest horizontal chord.
                spans = []
                for k in range(2,10):
                    z = min(zz)+(max(zz)-min(zz))*k/11
                    cuts = sorted(a+(z-b)*(c-a)/(d-b) for (a,b),(c,d) in zip(p,p[1:]+[p[0]]) if (b>z)!=(d>z))
                    spans.extend((b-a-.35*abs(k-5.5),(a+b)/2,z) for a,b in zip(cuts[::2],cuts[1::2]))
                _, x, z = max(spans)
                ax.text(x,z,str(i),va='center',ha='center',color=color,fontsize=8,weight='bold',
                        bbox=dict(boxstyle='round,pad=.22',facecolor='#152939',edgecolor='none',alpha=.93))
            def note(x,y,t,**kwargs):
                fig.text(x/(width+1.07),y/(height+1.85),t,**kwargs)
            note(.62,height+1.42,title,fontsize=18,weight='bold',color='#112231')
            note(.62,height+1.12,'2025 USDA NAIP    /    North up    /    Metres east and north of Jones Park',fontsize=10,color='#354552')
            for x,color,t in [(.62,'#16796a','Eligible outline'),(2.55,'#a4402e','Held or retained'),(4.75,'#8f6709','Related outline')]:
                note(x,height+.86,t,fontsize=9,color=color,weight='bold')
            note(.62,.21,'© Microsoft footprint data under ODbL 1.0    /    Labels show outline IDs. Street elevations remain estimates.',fontsize=8,color='#354552')
            fig.savefig(out/(key+'.jpg'),dpi=108,pil_kwargs={'quality':89,'subsampling':0})
            plt.close(fig)


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('buildings',type=Path)
    ap.add_argument('tile77',type=Path)
    ap.add_argument('--review',type=Path,help='Defaults to frontage-review.json beside buildings.json')
    ap.add_argument('--zones',type=Path,help='Defaults to frontage-zones.json beside buildings.json')
    ap.add_argument('--naip',type=Path)
    ap.add_argument('--output',type=Path,default=HERE/'views')
    a=ap.parse_args()
    tile=a.tile77.read_bytes()
    require(hashlib.sha256(tile).hexdigest()==TILE,'Wrong processed 2022 survey tile')
    buf=gzip.decompress(tile)
    require(len(buf)==406352,'Bad tile length')
    rings={b['id']:b['p'] for b in read(a.buildings)}
    require(not (EXCLUDED.keys() & rings.keys()),'Unexpected active historical candidate')
    rings.update(EXCLUDED)
    # The fixed survey tile belongs to batches 01–05 only. The later
    # art-directed profiles have their own coverage check in check_frontage_scene.
    rows=[r for r in read(a.review or a.buildings.with_name('frontage-review.json'))
          if int(r['id'][3:5])<=5]
    zones=read(a.zones or a.buildings.with_name('frontage-zones.json'))
    require(len(rows)==50 and {r['id'] for r in rows}=={f'NE-{i:02}-{j:02}' for i in range(1,6) for j in range(1,11)},'ID mismatch')
    require(len({r['outline'] for r in rows})==47,'Unexpected candidate count')
    for row in rows:
        _, w,e,s,n=VIEWS[row['view']]
        require(all(w<=x<=e and s<=z<=n for item in [row]+row['related'] for x,z in rings[item['outline']]),f"View misses part of {row['id']}")
    checks=0
    for row in rows+zones:
        for item in [row]+row.get('related',[]):
            ring=rings[item['outline']]
            measured=sample(buf,ring,item.get('bounds'))
            require(measured==item['laser'], f"Different samples for {item['outline']} {measured}")
            checks+=1
    print(f'Passed {checks} comparisons including repeated frontages, related outlines and {len(zones)} height zones.')
    if a.naip:
        plot(a.naip,a.output,rings,rows)


if __name__=='__main__':
    main()
