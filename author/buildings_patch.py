"""Stage a corrected district library without regenerating its neighbors.

Run inside Blender with the arguments after --. The common building ledger
must already include the intended changes. Do not overwrite the source files
during this step. Inspect the staged libraries before adopting the corrections.
"""
import argparse
import json
import sys
from collections import defaultdict
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from buildings import EXTERNAL, RECORDS, ROOT, one


def patch(args):
    ids = set(args.ids)
    retire = set(getattr(args,'retire',[]))
    if retire:
        ledger=json.loads((ROOT/'buildings-retired.json').read_text())
        if retire & (ids | RECORDS.keys()) or retire - {row['id'] for row in ledger}:
            raise ValueError('Retire only archived IDs absent from the active ledger')
    external=set(getattr(args,'external',[]))
    if external - EXTERNAL:
        raise ValueError('Only dedicated models can leave the ordinary district layer')
    retire |= external
    if args.road:
        blocks = json.loads((ROOT/'buildings-coverage.json').read_text())['blocks']
        block = next((g for g in blocks if g['road']==args.road),None)
        if not block:
            raise ValueError('Unknown segment '+args.road)
        ids.update(f['id'] for f in block['features'])
    if not (ids or retire):
        raise ValueError('No buildings selected')
    if ids-RECORDS.keys():
        raise ValueError(f'Unknown IDs {sorted(ids-RECORDS.keys())}')
    if ids & EXTERNAL:
        raise ValueError(f'Edit dedicated models separately for {sorted(ids & EXTERNAL)}')
    stage=args.stage.resolve()
    source=(ROOT/'scenes').resolve()
    if source==stage:
        raise ValueError('Use a separate staging folder')
    targets={f'Outline {n}':n for n in ids | retire}
    files=defaultdict(list)
    for file in sorted(source.glob('buildings_*.blend')):
        with bpy.data.libraries.load(str(file)) as (lib,_):
            for name in set(lib.objects) & targets.keys():
                files[file].append(targets[name])
    if sorted(i for values in files.values() for i in values)!=sorted(ids | retire):
        raise ValueError('Missing or duplicate outline. Check the source layer before editing.')
    stage.mkdir(exist_ok=True,parents=True)
    for file,matched in files.items():
        bpy.ops.wm.open_mainfile(filepath=str(file),use_scripts=False,load_ui=False)
        scene=bpy.context.scene
        prior={o.name for o in scene.objects}
        for idx in sorted(matched):
            old=scene.objects[f'Outline {idx}']
            parents=list(old.users_collection)
            bpy.data.objects.remove(old,do_unlink=True)
            if idx in retire:
                prior.remove(f'Outline {idx}')
                continue
            obj=one(idx)
            for group in parents:
                if obj.name not in group.objects:
                    group.objects.link(obj)
            if scene.collection not in parents:
                scene.collection.objects.unlink(obj)
        bpy.context.view_layer.update()
        if prior!={o.name for o in scene.objects}:
            raise ValueError(f'Unexpected change of objects in {file.name}')
        bpy.data.libraries.write(str(stage/file.name),{scene},fake_user=True,compress=True)
        print('Staged',file.name,sorted(matched),flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ids',nargs='+',type=int,default=[])
    parser.add_argument('--external',nargs='+',type=int,default=[],help='Stage migration to a dedicated scene')
    parser.add_argument('--retire',nargs='+',type=int,default=[],help='Stage removal of archived IDs')
    parser.add_argument('--road',help='Exact segment ID in buildings-coverage.json')
    parser.add_argument('--stage',type=Path,required=True)
    patch(parser.parse_args(sys.argv[sys.argv.index('--')+1:]))
