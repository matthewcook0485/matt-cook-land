"""Optional re-sampling step. Run against a trusted v16 checkout.

    python author/yards_import.py /path/to/v16 /tmp/yards-input.json

Pillow 13.0.0. No image pixels are redistributed. Houses come from the
current city package so updated front attribution can be sampled again.
"""
import json
import math
import re
import sys
from functools import lru_cache
from pathlib import Path
from PIL import Image

source = Path(sys.argv[1])/'dist'
city = Path(__file__).resolve().parents[1]/'cities/canton'
houses = json.loads((city/'buildings.json').read_text())


@lru_cache(maxsize=40)
def tile(n):
    with Image.open(source/'air'/f'{n}.webp') as image:
        if image.size != (1200,1200):
            raise ValueError('Unexpected image dimensions')
        return image.convert('RGB')


def measure(x,y):
    # 2025 NAIP, fitted grid origin at the northwest mosaic corner.
    col = math.floor((x+4825)/.75)
    row = math.floor((6075-y)/.75)
    green = shaded = 0
    for i in range(col-1,col+2):
        for j in range(row-1,row+2):
            if not (0 <= i < 14400 and 0 <= j < 14400):
                continue
            r,g,b = tile(i//1200 + 12*(j//1200)).getpixel((i%1200,j%1200))
            if 35 < g < 193 and g > r+6 and g > b+12 and 2*g-r-b >= 30:
                green += 1
                if g < 107:
                    shaded += 1
    return green,shaded


def positions(b):
    p = b['p']
    x,y = p[b['front']]
    a,c = p[(b['front']+1)%len(p)]
    w = math.hypot(a-x,c-y)
    if w < 4 or w > 37 or (abs(x)<156 and abs(y)<145):
        return
    area = sum(p[i-1][0]*v-u*p[i-1][1] for i,(u,v) in enumerate(p))*.5
    if not 65 < area < 375 or 'parts' in b or 'deck' in b:
        return
    f = b.get('facade',{})
    if not f and ('name' in b or b['h'] > 7.8):
        return
    dx,dy = (a-x)/w,(c-y)/w
    row = f.get('front',[])
    centers = f.get('frontAt', [])
    spans = f.get('frontWidths', [])
    gaps = []
    for i,symbol in enumerate(row):
        if symbol not in ('d','g'):
            continue
        u = w*(centers[i] if i<len(centers) else (i+.5)/len(row))
        width = (spans[i] if i<len(spans) else None) or 3.26
        gaps.append((u,max(width*.5+.47,2.05) if symbol=='g' else 1.52))
    if not gaps:
        # Unconfirmed front openings. Keep the approach clear by sampling
        # only along the shoulders, clear of a potential central walk.
        gaps.append((w*.5,w*.29))
    step = max(1.36,w/11)
    for i in range(int((w-.96)/step)+1):
        u = .48 + i*step
        if any(abs(q-u)<r for q,r in gaps):
            continue
        for d in (2.79, 4.54, 6.37):
            if d < f.get('porchDepth',0)+.78:
                continue
            X,Y = round(x+u*dx+d*dy,2), round(y+u*dy-d*dx,2)
            green,dark = measure(X,Y)
            if green >= 5:
                yield [b['id'],X,Y,green,dark]
                break


# Reuse only the checked identification and shape guidance from v16.
review = (source/'pools.js').read_text()
def keys(label):
    raw = re.search(r'const '+label+r'=new Set\((\[.*?\])\)', review, re.S)
    return set(re.findall(r"'([^']+)'",raw[1]))


skip, oval = keys('obscured'),keys('ellipses')
raw = json.loads((source/'pool-sites.js').read_text().split('poolSites=')[1])
pools = []
for x,y,r,s,a in raw:
    key = f'{x}/{y}'
    if key not in skip:
        pools.append([x/10,y/10,r/10,(s or r)/10,a/100,
                      'circle' if not s else 'oval' if key in oval else 'rectangle'])
anchors = [p for b in sorted(houses,key=lambda b:b['p'][0][1]) for p in positions(b)]
print(f'{len(raw)} pool detections, {len(pools)} after review. {len(anchors)} green samples.')
Path(sys.argv[2]).write_text(json.dumps(dict(pools=pools,green=anchors),separators=(',',':'))+'\n')
