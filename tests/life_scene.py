"""Inspect the saved nursery, every placement, contacts and the two car views.

Run from the repository root with Blender 4.3.2. This does not regenerate art.
"""
from collections import Counter, defaultdict
from math import floor, hypot
from pathlib import Path
import sys

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'author'))
from bake import compile_obj
from land import data, ground
from life import inside, nearby_buildings, parking, rectangle, samples

folder = ROOT/'cities/canton/scenes'
numbers = {}
cutouts = {}
bottom = {}


def open_scene(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    return bpy.context.scene.objects


for name in ('nursery', 'rooms_car', 'rooms_cockpit'):
    for obj in open_scene(folder/(name+'.blend')):
        assert not obj.hide_render and not obj.data.validate(), obj.name
        pos, binary = compile_obj(obj)
        tris = np.frombuffer(binary, dtype=[('co','<f4',(3,3)),('m','u1',(4,))])
        numbers[obj.name] = len(tris)
        assert np.isfinite(pos).all()
        if obj.name.startswith('Tree '):
            i = int(obj.name.split()[1])
            assert -.4 < pos[:,2].min() < -.1 and 11 < pos[:,2].max() < 14
            assert len(tris) <= (220 if i<4 else 1250)
            # The true card surface is an upper bound on overdraw. It does
            # not claim a specific GPU frame time or projected screen area.
            leaves = tris[tris['m'][:,3]>=128]
            xyz = leaves['co']
            cross = np.cross(xyz[:,1]-xyz[:,0], xyz[:,2]-xyz[:,0])
            area = float(.5*np.linalg.norm(cross,axis=1).sum())
            assert 400 < area < (535 if i<4 else 1100), (obj.name,area)
            cutouts[obj.name] = round(area,1)
            slots = obj.data.materials
            assert all(len(p.vertices)==4 for p in obj.data.polygons
                       if slots[p.material_index].name.startswith('leaves:'))
        elif obj.name.startswith('Parked '):
            # Nothing outside the collision footprint. All four tires have
            # ground vertices, even with an altered wheel tessellation.
            assert np.abs(pos[:,0]).max() <= .946 and np.abs(pos[:,1]).max() <= 2.236
            assert 1.35 < pos[:,2].max() < 1.89 and len(tris) <= 1350
            wheels = pos[pos[:,2] < .01]
            assert len({(x>0,y>0) for x,y,z in wheels}) == 4
            bottom[obj.name] = float(wheels[:,2].min())
        else:
            assert obj.name in ('Car','Cockpit') and len(tris) <= 4800
assert set(numbers) == ({f'Tree {i}' for i in range(7)} |
                        {f'Parked {i}' for i in range(6)} | {'Car','Cockpit'})

# Match all saved placement points with the normalized inventory. The six
# art-directed relocations are applied in samples(), before this comparison.
stems = Counter((x,y) for x,y,*_ in samples())
parked = {(float(np.float32(x)),float(np.float32(y))): (f'Parked {kind}', z-ground(x,y), yaw)
          for kind,x,y,z,yaw,_ in parking()}
assert len(parked)==246 and sum(stems.values())==132322
roads = defaultdict(list)
for road in data['roads']:
    w = road['w']
    for (x,y),(u,v) in zip(road['p'],road['p'][1:]):
        for i in range(floor((min(x,u)-w)/32),floor((max(x,u)+w)/32)+1):
            for j in range(floor((min(y,v)-w)/32),floor((max(y,v)+w)/32)+1):
                roads[i,j].append((x,y,u-x,v-y,(u-x)**2+(v-y)**2 or 1,w))
buildings = nearby_buildings()
for x,y in stems:
    key = floor(x/32),floor(y/32)
    assert not any(inside(x,y,[p]) for p in buildings.get(key,())), (x,y)
    for a,b,dx,dy,length2,w in roads.get(key,()):
        t = min(1,max(0,((x-a)*dx+(y-b)*dy)/length2))
        assert hypot(x-a-t*dx,y-b-t*dy) >= w, (x,y)

placement = Counter()
landscape = Counter()
for path in sorted(folder.glob('life_*.blend')):
    for obj in open_scene(path):
        if 'prototype' not in obj:
            prefix = obj.name.split()[0]
            assert prefix in ('Shore','Garden') and not obj.data.validate(), obj.name
            _, raw = compile_obj(obj)
            landscape[prefix] += len(raw)//40
            continue
        key = obj['prototype']
        assert key in numbers
        _, raw = compile_obj(obj)
        values = np.frombuffer(raw,'<f4').reshape(-1,7)
        assert np.isfinite(values).all() and np.all(values[:,3:6]>0)
        placement[key.split()[0]] += len(values)
        for x,y,z,sx,sy,sz,angle in values.tolist():
            if key.startswith('Parked '):
                kind,offset,yaw = parked.pop((x,y))
                assert kind==key and abs(angle+yaw)<.0001
                for a,b in rectangle(x,y,yaw,.829,1.35):
                    gap = z+bottom[key]-ground(a,b)-offset
                    assert -.15 < gap < .001, (key,x,y,gap)
            elif int(key.split()[1])<4:
                stems[round(x,1),round(y,1)] -= 1
                assert abs(z-ground(x,y)) < .001, (x,y,z)
assert not parked and not any(stems.values())
assert placement == {'Tree':132341,'Parked':246}
assert 0 < landscape['Shore'] < 60000 and 0 < landscape['Garden'] < 6500
print('Verified saved placements',dict(placement),'landscape triangles',dict(landscape))
print('Nursery and player triangles',numbers,'cutout area m²',cutouts)
