"""Blender 4.3.2. Cast down onto authored meshes and the designed porch approaches.

Run with -b -Y --factory-startup --python-exit-code 1 -P this.py --
and pass the city directory, optionally followed by a separate .blend to audit.
"""
import bpy
from mathutils.bvhtree import BVHTree
from pathlib import Path
import argparse
import json
from statistics import median
import sys
import math

sys.path.insert(0,str(Path(__file__).resolve().parent))
from check_registration import read, inside, require

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('city',type=Path)
    ap.add_argument('scene',type=Path,nargs='?')
    ap.add_argument('--review',type=Path)
    ap.add_argument('--zones',type=Path)
    ap.add_argument('--save',type=Path)
    a=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
    city=a.city.resolve()
    sys.path.insert(0,str(city.parents[1]/'author'))
    from land import ground
    buildings={b['id']:b for b in read(city/'buildings.json')}
    review=read(a.review or city/'frontage-review.json')
    zones=read(a.zones or city/'frontage-zones.json')
    scene=a.scene or city/'scenes/frontages.blend'
    bpy.ops.wm.open_mainfile(filepath=str(scene.resolve()),use_scripts=False,load_ui=False)
    expected={}
    for r in review:
        if r['decision'] in ('replace','combine'):
            expected.setdefault(r['outline'],[]).append(r['id'])
    require(len(bpy.context.scene.objects)==len(expected),'Mesh count')
    require(not bpy.data.texts and not bpy.data.libraries and not bpy.data.images,'Unexpected embedded data')
    designs={r['outline']:r['design'] for r in review if 'design' in r}
    approaches={r['outline']:r['p'] for r in read(city/'frontage-collision.json')}
    joins={r['outlines'][0]:r.get('join') or [r['corners'][0],r['corners'][3]]
           for r in read(city/'frontage-ground.json')['features']
           if r['id'].startswith('NE-') and r['id'].endswith(('.entry','.court'))}
    found={}
    thresholds={}
    summaries=[]
    for ob in bpy.context.scene.objects:
        i=ob['outline']
        require(i not in found and i in expected, f'Unexpected or duplicate mesh {i}')
        require(ob['exterior_only'] and sorted(t.strip() for t in ob['frontages'].split(','))==sorted(expected[i]), f'Frontage mismatch {i}')
        require(not ob.hide_render and not ob.hide_viewport and ob.type=='MESH',f'Hidden mesh {i}')
        p=buildings[i]['p']
        points=[ob.matrix_world@v.co for v in ob.data.vertices]
        tree=BVHTree.FromPolygons(points,[list(f.vertices) for f in ob.data.polygons])
        xs, zs = zip(*p)
        heights=[]
        if i in designs:
            # These are fictional elevations. Sample their complete footprint,
            # including west of the original 2022 height tile, without
            # treating those rays as survey comparisons.
            design=designs[i]
            require(ob['profile']==design['peak'] and abs(ob['eave_m']-design['eave'])<.001,
                    f'Design mismatch {i}')
            for col in range(math.floor(min(xs)),math.ceil(max(xs))):
                for row in range(math.floor(min(zs)),math.ceil(max(zs))):
                    x,z=col+.5,row+.5
                    if not inside(p,x,z):continue
                    hit,_,_,_=tree.ray_cast((x,z,200),(0,0,-1),400)
                    require(hit is not None and 1.7<hit.z-ground(x,z)<13,f'Roof gap or outlier {i} at {(x,z)}')
                    heights.append((x,z,hit.z-ground(x,z)))
            require(heights,f'No roof samples {i}')
            # Cast 12 cm back from the face of the lowest tread, avoiding
            # the next nosing. Narrow crossfalls make the three results differ.
            first,last=joins[i]
            edge,_,_,d=approaches[i]
            thresholds[i]=[]
            for u in (.07,.5,.93):
                x,y=[v*(1-u)+w*u for v,w in zip(first,last)]
                px,py=[v+.12*(t-s)/math.dist(edge,d) for s,t,v in zip(edge,d,(x,y))]
                path=ground(x,y)+.037
                hit,_,_,_=tree.ray_cast((px,py,path+.6),(0,0,-1),1)
                require(hit is not None and .06<hit.z-path<.25,f'First tread mismatch {i} at {(x,y)}')
                thresholds[i].append(round(hit.z-path,3))
            found[i]=heights
            continue
        for row in range(math.floor((675-max(zs))/1.5),math.ceil((675-min(zs))/1.5)+1):
            z=675-row*1.5
            for col in range(max(0,math.floor((min(xs)+325)/1.5)),min(601,math.ceil((max(xs)+325)/1.5)+1)):
                x=col*1.5-325
                if not inside(p,x,z):
                    continue
                hit,normal,idx,distance=tree.ray_cast((x,z,200),(0,0,-1),400)
                require(hit is not None and hit.z-ground(x,z)>1.7,f'Uncovered roof {i} at {(x,z)}')
                heights.append((x,z,hit.z-ground(x,z)))
        found[i]=heights
    for r in [v for v in review if v['id']==v['primary'] and v['outline'] in found]+zones:
        i=r['outline']
        w,s,e,n=r.get('bounds',[-math.inf,-math.inf,math.inf,math.inf])
        hh=[h for x,z,h in found[i] if w<x<e and s<z<n]
        if 'design' in r:
            summaries.append(dict(outline=i,bounds=None,roofSamples=len(hh),modelMedian=round(median(hh),2),
                                  gridMedian=None,difference=None,profile=r['design']['peak'],
                                  treadAboveApproach=thresholds[i]))
            continue
        stats=r['laser']
        require(len(hh)==stats['nodes'],f'Grid coverage mismatch {i}')
        med=round(median(hh),2)
        delta=round(med-stats['median'],2) if stats['median'] is not None else None
        summaries.append(dict(outline=i,bounds=r.get('bounds'),roofSamples=len(hh),modelMedian=med,gridMedian=stats['median'],difference=delta))
    if designs:
        # Trace the designed walk mesh too, just clear of the step face.
        path=city/'scenes/frontage_ground.blend'
        bpy.ops.wm.open_mainfile(filepath=str(path.resolve()),use_scripts=False,load_ui=False)
        trees=[]
        for ob in bpy.context.scene.objects:
            if not ob.name.startswith('Ground NE-') or not any(s in ob.name for s in ('.entry ','.court ')):
                continue
            require(not ob.hide_render and not ob.hide_viewport and ob.type=='MESH',ob.name)
            pts=[ob.matrix_world@v.co for v in ob.data.vertices]
            trees.append(BVHTree.FromPolygons(pts,[list(f.vertices) for f in ob.data.polygons]))
        for i in designs:
            first,last=joins[i]
            edge,_,_,d=approaches[i]
            for u in (.13,.5,.87):
                x,y=[v*(1-u)+w*u for v,w in zip(first,last)]
                px,py=[v-.045*(t-s)/math.dist(edge,d) for s,t,v in zip(edge,d,(x,y))]
                level=ground(px,py)+.037
                hits=[tree.ray_cast((px,py,level+.15),(0,0,-1),.3)[0] for tree in trees]
                require(any(h and abs(h.z-level)<.012 for h in hits),f'No approach at {i}: {px,py}')
        print(len(designs)*3,'tread and path pairs')
    if a.save:
        a.save.write_text(json.dumps(summaries,indent=2)+'\n')
    print(len(found),'registered meshes,',sum(len(s) for s in found.values()),'roof hits')
    for s in summaries:
        if s['bounds'] or abs(s['difference'] or 0)>1:
            print(s)
    for s in summaries:
        if s['bounds'] and s['gridMedian'] is not None:
            require(abs(s['difference'])<.85,f"Height zone mismatch {s}")

if __name__=='__main__':
    main()
