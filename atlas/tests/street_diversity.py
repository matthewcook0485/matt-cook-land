"""Compare nearby home facade layouts without using outline IDs or color as a distinguishing trait.

Run via Blender 5.3.1, -b --factory-startup --disable-autoexec --python-exit-code 1.
"""
from collections import Counter
from math import hypot
from pathlib import Path
import json
import sys

ATLAS = Path(__file__).resolve().parents[1]


def compare(records, outlines):
    from math import dist

    def face(i):
        p, k = outlines[i]["p"],records[i]["front"]
        a,b = p[k],p[(k+1)%len(p)]
        length = dist(a,b)
        return (a[0]+b[0])/2,(a[1]+b[1])/2,(b[0]-a[0])/length,(b[1]-a[1])/length,length

    def signature(i, length):
        record = records[i]
        front = record["face"]
        apertures = []
        panes = front["windows"]+front["doors"]
        bottom = min(r[1] for r in panes)
        for kind in ("windows","doors"):
            for x,y,w,h,_,_ in front[kind]:
                row = y-bottom>1.92
                # More than 1.55 m of contiguous glass reads as a grouped light.
                tag = "D" if kind=="doors" else "G" if w>1.55 else "W"
                apertures.append((row,round((x+w*.5)*20/length),tag,round(w*4),round(h*4)))
        openings = tuple(sorted(apertures))
        span = max((r[2] for r in front["covers"]),default=0)
        porch = "full" if span>.71*length else "partial" if span>0 else "none"
        rhythm = tuple((row,tag) for row,_,tag,_,_ in openings),porch
        side = record.get("side",{})
        fit = openings,porch,len(side.get("windows",[]))
        return rhythm,fit

    homes, cells, pairs = {},{},[]
    counts = Counter()
    for i,row in sorted(records.items()):
        if row["use"]=="shed":
            counts["sheds"] += 1
            continue
        if not (row["face"]["windows"] or row["face"]["doors"]):
            counts["unreadable"] += 1
            continue
        x,y,c,s,length = face(i)
        ix,iy = int(x//42),int(y//42)
        homes[i] = signature(i,length)
        for u in range(ix-1,ix+2):
            for v in range(iy-1,iy+2):
                for j,a,b,r,t in cells.get((u,v),[]):
                    dx,dy = x-a,y-b
                    if c*r+s*t<.96 or not 3<hypot(dx,dy)<=42:
                        continue
                    if max(abs(dx*s-dy*c),abs(dx*t-dy*r))<=6.5:
                        pairs.append((i,j))
        cells.setdefault((ix,iy),[]).append((i,x,y,c,s))
    results = {**counts,"homes":len(homes),"pairs":len(pairs)}
    for k,label in enumerate(("rhythm","fit")):
        freq = Counter(item[k] for item in homes.values())
        results[label] = {"classes":len(freq),"largestClass":max(freq.values()),
                          "matchingPairs":sum(homes[i][k]==homes[j][k] for i,j in pairs)}
    return results


if __name__=="__main__":
    import bpy
    assert bpy.app.version==(5,3,1) and not bpy.context.preferences.filepaths.use_scripts_auto_execute
    sys.path.insert(0, str(ATLAS / "author"))
    from streets import read
    from streets_homes import survey
    result = compare(survey(read),{r["id"]:r for r in read("buildings")})
    print(json.dumps(result,sort_keys=True,indent=2))
    assert result==json.loads((ATLAS/"docs/streets-diversity.json").read_text()), "Review facade layout changes"
