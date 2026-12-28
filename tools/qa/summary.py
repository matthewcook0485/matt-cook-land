"""Summarize a route.mjs export without changing frame times."""
import json, math, statistics, sys
from pathlib import Path
source=Path(sys.argv[1])
data=json.loads(source.read_text())
out=data['report']
frames=data['log']
assert len(frames)==out['frames']
out['fps']=len(frames)/out['seconds']
out['distanceMetres']=sum(math.hypot(a['x']-b['x'],a['z']-b['z']) for a,b in zip(frames,frames[1:]))
def dist(v):
    if None in v:return None
    v=sorted(v)
    return [round(n,3) for n in (v[0],statistics.mean(v),v[math.ceil(.95*len(v))-1],v[-1])]
out['minMeanP95Max']={k:dist([f[k]for f in frames])for k in ['ms','sim','render','collision','gpu','draws','shadowDraws','visible','loaded','disposed','cache','meshes','vertices','triangles','heap']}
out['buildFrameSimulationMs']=dist([f['sim']for i,f in enumerate(frames) if i>0 and f['builds']!=frames[i-1]['builds']])
for k in ['geo','drawBreakdown']:
    out[k]={n:round(statistics.mean([f[k].get(n,0)for f in frames]),3) for n in sorted({n for f in frames for n in f[k]})}
out['hitches250']=sum(f['ms']>250 for f in frames)
out['lastFrame']=[frames[-1][n]for n in ['x','z','loaded','disposed','builds']]
source.with_suffix('.summary.json').write_text(json.dumps(out,indent=2))
print(source.name, out['complete'],round(out['fps'],2),out['minMeanP95Max']['ms'],out['minMeanP95Max']['triangles'],out['lastFrame'])

