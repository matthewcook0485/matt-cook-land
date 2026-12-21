"""Audit the saved city models, independently of the optional source generators.

blender -b -Y --factory-startup --python-exit-code 1 -P tests/architecture_scene.py
Pass -- --write to refresh the checked-in coverage report after a scene edit.
"""
import csv
from collections import Counter, defaultdict
from io import StringIO
import json
import sys
from pathlib import Path
import bpy
import numpy as np

BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE/'author'))
from architecture import classify
from buildings import EXTERNAL, RECORDS, REVISED, ROOT, SPECIAL, SQUARE
from bake import compile_obj
from kit import TYPES

DOC=BASE/'docs/v22'
OPEN={29,3782,4616,791}


def load(name):
    return json.loads((ROOT/(name+'.json')).read_text())


def measure(obj):
    verts,packet=compile_obj(obj)
    assert np.isfinite(verts).all() and len(packet)>0,obj.name
    labels=np.frombuffer(packet,dtype=np.uint8).reshape(-1,40)[:,39]
    return len(labels),{TYPES[k] for k in set(labels) if k<len(TYPES)},float(np.ptp(verts[:,2]))


def redcrest(scene,visible):
    # This separate textured GLB uses authored glTF material names, not MCL paint.
    assert scene['stream_outline']=='1946'
    assert 'Entry_Door' in scene.objects
    assert any('glass' in o.name.lower() for o in visible)
    triangles=sum(len(o.data.loop_triangles) for o in visible)
    paints={s.material.name.split('.')[0] for o in visible for s in o.material_slots}
    assert 'LeadedGlass_Diamond' in paints and 'Brick_Flemish' in paints
    z=[(o.matrix_world@v.co).z for o in visible for v in o.data.vertices]
    return triangles,paints,max(z)-min(z)


def disposition(b,layer,trade,review):
    i=b['id']
    if review:
        if review[0]['id'][3:5]>='06':
            return 'adapt','new exterior study'
        return 'retain','previous frontage adaptation'
    if trade:
        return 'detail',trade
    if layer=='additions':
        return 'detail','gable glazing and service entrance'
    if i in (29,3782):
        return 'detail','pump islands and canopy lighting'
    if i==4616:
        return 'detail','wash bay equipment and service door'
    if i in SPECIAL or layer!='buildings':
        return 'retain','dedicated landmark or civic model'
    if 'clearance' in b:
        return 'detail','recessed street clearance'
    use=classify(b)
    if use=='lake':
        return 'detail','lakeside palette and porch'
    if use=='shed':
        return 'detail','accessory bay and return windows'
    if use in ('industrial','shop','civic'):
        return 'detail','service elevation and coping'
    if 'facade' in b:
        return 'detail','retain reference rhythm and finish returns'
    return 'detail','scenic residential elevation'


def inspect():
    ledger={str(b['id']):b for b in [*RECORDS.values(),*load('additions')]}
    fronts=defaultdict(list)
    for r in load('frontage-review'):
        if r['decision'] in ('replace','combine'):
            fronts[str(r['outline'])].append(r)
    treatments={str(r['outline']):r['treatment'] for r in load('trade')['decisions']}
    stoops=load('stoops')
    steps=Counter(stoops['outlines'])
    models={}
    eaves={}
    trim={}
    parts=defaultdict(list)
    kinds,uses,decisions=Counter(),Counter(),Counter()
    discrepancies=[]
    clipped=0
    total=0
    for path in sorted((ROOT/'scenes').glob('*.blend')):
        layer=path.stem.split('_')[0]
        if layer not in ('buildings','square','frontages','additions','landmarks','school','redcrest','trade'):
            continue
        bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
        scene=bpy.context.scene
        visible=[o for o in scene.objects if o.type=='MESH' and not o.hide_render]
        bpy.context.view_layer.update()
        for o in visible:
            if o.name.startswith('Trade '):
                idx=str(o['trade_outline'])
                assert idx in ledger and idx not in trim
                trim[idx]=measure(o)
                continue
            if not o.name.startswith('Outline '):
                # Several downtown blocks and the school use separate facade meshes.
                if layer in ('square','school') and 'outline_id' in o:
                    parts[str(o['outline_id'])].append(measure(o))
                continue
            idx=o.name.split()[1].split('.')[0]
            assert idx in ledger and idx not in models,(path.name,o.name)
            i=ledger[idx]['id']
            triangles,materials,relief=redcrest(scene,visible) if layer=='redcrest' else measure(o)
            if layer=='buildings':
                assert i not in EXTERNAL and o['exterior_only']
                assert o['art_use']==classify(ledger[idx])
                if i not in SPECIAL:
                    eaves[idx]=round(o['art_eave_m'],3)
                    clipped+=abs(eaves[idx]-ledger[idx]['h'])>.001
            if layer=='frontages':
                assert i in REVISED and fronts[idx]
                if 'design' in fronts[idx][0]:
                    eaves[idx]=fronts[idx][0]['design']['eave']
            assert relief>1.9,(idx,path.name,relief)
            models[idx]=(layer,triangles,materials)
    assert models.keys()==ledger.keys(),ledger.keys()-models.keys()
    assert trim.keys()==treatments.keys()
    assert set(parts)<=models.keys()
    assert {int(i) for i,v in models.items() if v[0]=='buildings'}==RECORDS.keys()-EXTERNAL
    assert {int(i) for i,v in models.items() if v[0]=='square'}==SQUARE
    assert {int(i) for i,v in models.items() if v[0]=='frontages'}==REVISED
    assert {int(i) for i,v in models.items() if v[0]=='landmarks'}=={791}
    rows=StringIO()
    table=csv.writer(rows,lineterminator='\n')
    table.writerow(['outline','layer','design','decision','reason','frontages','trade',
                    'ledger_h_m','design_eave_m','triangles','materials','stoop_obstacles'])
    for idx,b in ledger.items():
        layer,n,materials=models[idx]
        for count,extra,_ in parts[idx]:
            materials=materials|extra
            n+=count
        if idx in trim:
            count,extra,_=trim[idx]
            materials=materials|extra
            n+=count
        if layer=='frontages' and fronts[idx][0]['id'][3:5]>='06':
            use='service workshop' if b['id'] in (3101,1881) else 'residential'
        elif layer=='frontages':
            use='retained frontage'
        elif layer=='redcrest':
            use='historic house'
        else:
            use=classify(b)
        decision,reason=disposition(b,layer,treatments.get(idx),fronts[idx])
        if layer=='buildings' and b['id'] in SPECIAL:
            layer='dedicated district designs'
        uses[use]+=1
        kinds[layer]+=1
        decisions[decision]+=1
        total+=n
        # Glazing is required on enclosed buildings. Open-air structures are
        # still checked for modeled detail and multiple material families.
        glass='glass' in materials or 'LeadedGlass_Diamond' in materials
        if n<36 or len(materials)<3 or not glass and b['id'] not in OPEN:
            discrepancies.append(idx)
        table.writerow([idx,layer,use,decision,reason,' '.join(r['id'] for r in fronts[idx]),
                        treatments.get(idx,''),b['h'],eaves.get(idx,''),n,
                        ' '.join(sorted(materials)),steps[b['id']]])
    assert not discrepancies,discrepancies
    report=dict(total=len(ledger),layers=dict(sorted(kinds.items())),designUses=dict(sorted(uses.items())),
                decisions=dict(sorted(decisions.items())),trianglesIncludingTrade=total,
                tradeCompanions=len(trim),adjustedDistrictEaves=clipped,stoopOutlines=len(steps),
                stoopObstacles=len(stoops['obstacles']),openStructures=sorted(OPEN),exceptions=discrepancies)
    return report,rows.getvalue()


report,rows=inspect()
print('Architecture report',json.dumps(report),flush=True)
for name,content in [('architecture.json',json.dumps(report,indent=2)+'\n'),('outlines.csv',rows)]:
    target=DOC/name
    if '--write' in sys.argv:
        target.write_text(content)
    else:
        assert target.read_text()==content,'Stale '+name
