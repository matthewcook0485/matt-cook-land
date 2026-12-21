"""Reopen a full city inspection assembly with Blender and verify its content."""
import json
from collections import Counter
from pathlib import Path
import bpy

source = Path(__file__).resolve().parents[1]/'cities/canton'
objects = list(bpy.context.scene.objects)
records = [r for name in ('buildings','additions') for r in json.loads((source/(name+'.json')).read_text())]
expected = Counter(str(r['id']) for r in records)
actual = Counter(o.name.split()[1].split('.')[0] for o in objects if o.name.startswith('Outline '))
assert expected == actual, (actual-expected, expected-actual)
placements = Counter()
for obj in objects:
    if 'prototype' in obj:
        assert obj.modifiers.get('Show placements') and obj.modifiers['Show placements'].node_group
        placements[obj['prototype'].split()[0]] += len(obj.data.vertices)
assert placements == {'Tree':132341,'Parked':249}, placements
assert any(i.packed_file and i.filepath.startswith('//') for i in bpy.data.images)
assert not bpy.data.libraries[:]
assert sum('station_m' in o for o in objects) == 1
assert any(o.name == 'Streets 20 9' for o in objects)
assert all(o.display_type == 'WIRE' for o in objects if o.name.startswith('Shell') and 'panes' in o.name)
assert len(bpy.data.collections['redcrest'].objects)==368
assert len(bpy.data.collections['school'].objects)==32
assert len(bpy.data.collections['schoolyard'].objects)>0
assert bpy.data.collections['school'].objects['Outline 1614']['zone']=='West classrooms'
assert bpy.context.scene.objects['Entry_Door'].location.y < -38
assert len([i for i in bpy.data.images if i.packed_file])>=7
assert bpy.context.scene.objects['CrossGable_roofL_0'].matrix_world.to_quaternion().y<0
print('Verified packed city',len(objects),'objects',len(actual),'outline IDs',dict(placements))
