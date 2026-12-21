"""Audit edited trade objects and, optionally, their matching exported packets."""
import gzip
import json
from collections import Counter, defaultdict
from pathlib import Path
import sys
import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'author'))
from bake import compile_obj
from buildings import EXTERNAL, SPECIAL, RECORDS, area
from kit import cell
from land import ground

city = ROOT/'cities/canton'
report = json.loads((city/'trade.json').read_text())
expected = {i for i,b in RECORDS.items()
            if i not in EXTERNAL and i not in SPECIAL
            and 'facade' not in b and 'clearance' not in b
            and ('name' in b or abs(area(b['p']))>375 or 'deck' in b or 'parts' in b)}
expected.update((2678,3537,4032,5413))
decisions = {r['outline']:r['treatment'] for r in report['decisions']}
assert expected==decisions.keys(), expected.symmetric_difference(decisions)
bpy.ops.wm.open_mainfile(filepath=str(city/'scenes/trade.blend'), load_ui=False, use_scripts=False)
bpy.context.view_layer.update()
counts = Counter()
records = defaultdict(list)
seen = set()
for o in bpy.context.scene.objects:
    assert o.type=='MESH' and not o.name.startswith('Outline ') and not o.hide_render
    v,raw = compile_obj(o)
    assert np.isfinite(v).all() and raw
    if 'prototype' in o:
        assert o['prototype'].startswith('Parked ')
        for x,y,z in v:
            assert abs(z-ground(x,y)-.045)<.001
        counts['cars'] += len(v)
        continue
    if 'trade_outline' in o:
        i=o['trade_outline']
        assert i not in seen and i in expected and o['treatment']==decisions[i]
        assert o.get('fictional_sign')==report['names'].get(str(i))
        seen.add(i)
    else:
        assert o.name.startswith('Sunspur 5157')
    x,y,z = (v.min(0)+v.max(0))*.5
    key = '%d_%d'%cell(x,y)
    records[key].append((o.name,raw))
    counts['triangles'] += len(raw)//40
assert seen==expected and counts['cars']==3
print(len(seen),'decorated outlines,',len(records),'tiles,',dict(counts))
if '--' in sys.argv:
    folder=Path(sys.argv[sys.argv.index('--')+1])
    chunks=json.loads((folder/'index.json').read_text())['chunks']
    for key,members in records.items():
        assert 'trade' in chunks[key]['scenes']
        body=gzip.decompress((folder/chunks[key]['file']).read_bytes())
        for name,packet in members:
            assert body.count(packet)==1,(name,key)
    print('Every trade mesh appears once in its compiled tile.')
