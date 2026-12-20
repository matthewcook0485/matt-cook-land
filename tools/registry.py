"""Generate one offline Canton ledger seed from the v19 geographic register.

Each CSV is a tab in the same workbook. This tool never connects to Drive.
Run in a clean output directory. See docs/registry.md for identity and scope.
"""
import argparse
import csv
import json
import re
import sys
from collections import Counter, defaultdict
from hashlib import sha256
from math import floor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from author.buildings_report import boundaries, center, load, streets

DATE = '2026-12-20'
CITY = 'canton'
VERSION = 'v19'
PILOT = '3227'
COLUMNS = (
    'city_id district tile property_id building_id frontage_id outline_id footprint_version '
    'owner scope status accepted_revision evidence_tier blocker next_action batch area block_id '
    'footprint_sha256 placement evidence_date confidence ground_status structure_status '
    'roof_status height_status frontage_status entrance_status label property_status '
    'interior_status evidence_gaps source'
).split()
AREAS = {-1: 'buffer', 0: 'detached', 1: 'main'}
# Authoring cells from Canton World Design build/districts.csv. Only fallback
# assignments use these sites. Archive-provided owners are authoritative.
SITES = [(120,15),(-1180,-320),(-3000,240),(-3540,1370),(-1750,3170),(-780,1630),
         (90,3480),(1030,1250),(2330,510),(4530,1710),(1090,-925),(530,-2270),(-260,-870)]
SHARED_REVIEW = ('420','1979','2237','2678','3262','3537','4032','4251','4513','4907','6555')
# These are separate frontage studies. Never infer a parcel or household count.
LEGACY_STUDIES = {'5123': ['Walnut west','Walnut middle','Walnut east'],
                  '5205': ['Vine west','Vine east']}
PUBLIC = {PILOT, '1614','1642','1002','1843','2948','791'}
ACTIVE = {'1946': 'Redcrest', '1614':'Canton High School'}
KEYS = ('property_id','building_id','frontage_id')


def need(ok, message):
    if not ok:
        raise ValueError(message)


def geography():
    land = load('land.json')
    report = load('buildings-coverage.json')
    for name, expected in report['inputs'].items():
        need(sha256((ROOT/'cities'/'canton'/name).read_bytes()).hexdigest() == expected,
             f'Stale buildings-coverage.json for {name}')
    group = {str(f['id']): (b['road'], f) for b in report['blocks'] for f in b['features']}
    masks = {b['road']: set(b['boundaryParts']) for b in report['blocks']}
    point_area = boundaries(land['city'])
    near = streets(land['roads'])
    for b in load('buildings.json') + load('additions.json'):
        key = str(b['id'])
        p = b['p']
        x, y = center(p)
        part = point_area(x, y)
        if key in group:
            road, feature = group[key]
            need(feature['part'] == part, f'Area mismatch {key}')
        else:
            need(key.startswith('IL'), f'Unexpected uncovered ID {key}')
            u, v = p[b['front']], p[(b['front'] + 1) % len(p)]
            _, road = near((u[0]+v[0])/2, (u[1]+v[1])/2)
            feature = dict(confidence='unrated', facade='inferred',
                           gaps=['facade','entrance','materials','roof'])
        if 'origin' in b:
            district, tile = b['origin'][1:3]
        else:
            i = min(range(len(SITES)), key=lambda j: (x-SITES[j][0])**2+(y-SITES[j][1])**2)
            district = 'B00' if part == -1 else f'D{i+1:02d}'
            tile = f't{floor(x/256)+20:02d}_{floor(y/256)+20:02d}'
        encoded = json.dumps({'p':p, 'parts':b.get('parts',[])}, sort_keys=True, separators=(',',':'))
        yield key, dict(city_id=CITY, outline_id=key, district=district, tile=tile, area=AREAS[part],
                        block_id=road, footprint_version=VERSION, footprint_sha256=sha256(encoded.encode()).hexdigest(),
                        evidence_tier=feature['facade'], confidence=feature['confidence'],
                        evidence_date=feature.get('captureDate') or 'unknown',
                        evidence_gaps='|'.join(feature['gaps']),
                        source='additions.json' if key.startswith('IL') else 'buildings.json')
    yield None, masks


def build(aliases=None):
    aliases = aliases or {}
    need(isinstance(aliases,dict) and not set(aliases)-set(KEYS), 'Unknown ID override field')
    known = defaultdict(set)
    def uid(field, default):
        mapping = aliases.get(field,{})
        need(isinstance(mapping,dict), 'ID overrides must be objects')
        known[field].add(default)
        out = mapping.get(default, default)
        need(isinstance(out,str) and re.fullmatch('[A-Za-z0-9][A-Za-z0-9_-]{0,79}',out),
             f'Unsafe {field} for {default}')
        return out

    geo = dict(geography())
    masks = geo.pop(None)
    plan = load('replacements.json')
    accepted = {str(r['outline']):r for r in plan['active']}
    need(set(accepted) == set(ACTIVE), 'Review delivered exceptions before reseeding')
    square = {str(r['outline']):r for r in load('square-evidence.json')['rows']}
    reservations = defaultdict(list)
    for r in plan['reserved']:
        if r.get('frontage') and r['outline'] is not None:
            key = str(r['outline'])
            need(key in geo, f'Missing reserved outline {key}')
            reservations[key].append(r)
    rows, issues, batches = [], [], []
    grouped = defaultdict(list)
    # Slots are evidence records, not a prediction of how many tenants exist.
    for key, site in geo.items():
        common = dict(**site, property_id=uid('property_id','P-'+key), building_id=uid('building_id','B-'+key),
                      owner='Sebastian', scope='public exterior' if key in PUBLIC else 'private exterior',
                      placement='geographic', property_status='unverified', ground_status='unverified',
                      structure_status='unverified', roof_status='unverified', height_status='unverified',
                      frontage_status='unverified', entrance_status='unverified', interior_status='closed',
                      status='queued', accepted_revision='', batch='', label='', blocker='',
                      next_action='Check the site boundary and collect exterior evidence.')
        slots = [{}]
        if key in square:
            slots = square[key]['bays']
            common.update(batch='Square study', scope='public exterior', source='square-evidence.json',
                          next_action='Resolve the bay limits and confirm the exterior from a public viewpoint.')
        elif key in LEGACY_STUDIES:
            slots = [{'label':s} for s in LEGACY_STUDIES[key]]
            common.update(status='blocked', blocker='Shared source outline needs separate roof and frontage checks.',
                          source='adjudication.md', next_action='Resolve each study before assigning physical shells.')
        elif key in reservations:
            slots = reservations[key]
            batch = slots[0]['frontage'][:5]
            common.update(batch=batch, source='replacements.json')
            if batch == 'NE-01':
                common.update(status='reserved', next_action='Finish the current exterior and defer grounds backfill.')
            elif batch=='NE-02':
                common.update(next_action='Confirm the footprint, street edge and grounds before reservation.')
        elif key == PILOT:
            common.update(label='Parlin-Ingersoll Public Library · 205 W Chestnut St', batch='Pilot',
                          status='reserved', interior_status='review only',
                          next_action='Verify the whole exterior, grounds, opening, sidewalk seam and crossing route.')
        elif key == '6212':
            common.update(next_action='Reconcile the NE-01-03 outbuilding before production. Keep one mesh for this outline.')
        elif key == '1642':
            common.update(label='Historic Parlin Library · 210 E Chestnut St')
        elif key in ACTIVE:
            common.update(label=ACTIVE[key], batch='Delivered', status='released',
                          accepted_revision=VERSION+'-'+accepted[key]['source'],
                          structure_status='accepted exterior exception', source=accepted[key]['evidence'],
                          evidence_date=' | '.join(map(str,accepted[key]['dates'])),
                          next_action='Keep the delivered exterior. Track later geometry and grounds separately.')
        elif key == '2948':
            common.update(label='Graham Hospital', batch='Landmarks', status='reserved',
                          next_action='Confirm exterior handoff and public street seam.')
        if key in ('295','7547','7714'):
            common.update(status='blocked',blocker='Buffer footprint mismatch',
                          next_action='Compare the source ring with aerial and height data.')
        for index, slot in enumerate(slots, 1):
            front = slot.get('frontage',f'F-{key}-{index:02d}')
            row = dict(common, frontage_id=uid('frontage_id',front))
            if slot.get('label'):
                row['label'] = slot['label']
            if key in square:
                row.update(confidence=slot['batchConfidence'], evidence_date=slot['date'],
                           evidence_tier='frontage study' if 'web' in slot['rights'] else 'location only')
            if slot.get('suggested') is not None:
                row.update(status='blocked',blocker='Competing outline assignment',
                           next_action='Compare both candidates before any mesh work.')
            need(set(row)==set(COLUMNS),f'Invalid columns for {key}')
            grouped[key].append(row)
            rows.append(row)
    for slot in plan['reserved']:
        if slot.get('frontage'):
            uid('frontage_id',slot['frontage'])
    for field in KEYS:
        need(not set(aliases.get(field,{}))-known[field],f'Unknown {field} override')
        mapped = [uid(field,k) for k in known[field]]
        need(len(set(mapped))==len(mapped),f'Duplicate {field} after overrides')
    need(len(set(r['frontage_id'] for r in rows)) == len(rows), 'Frontage identity collision')

    def issue(code, kind, error, action, key='', *, front='', state='blocked', area='main',
              confidence='unrated', date=DATE, source='adjudication.json', owner='Work', related=''):
        key = str(key)
        site = grouped.get(key,[{}])[0]
        issues.append(dict(issue_id=code, city_id=CITY, area=site.get('area',area), block_id=site.get('block_id',''),
                           outline_id=key, property_id=site.get('property_id',''), building_id=site.get('building_id',''),
                           frontage_id=front, related_id=related, category=kind, status=state, owner=owner,
                           evidence_date=date, confidence=confidence, error=error, next_action=action, source=source))
    decisions = load('adjudication.json')
    for entry in decisions['v16Suppressions']+decisions['retired']:
        k = str(entry['id'])
        need(k not in geo,'Retired outline returned to active inventory')
        issue('HOLD-'+k, entry['decision'], entry['observation2025'],
              'Keep the dedicated scene.' if entry['basis']=='dedicated-model' else 'Leave open pending newer evidence.',
              k,state='superseded',area='buffer' if entry['scope']=='buffer' else 'main',
              confidence=entry['confidence'],date='2025')
    for entry in decisions['ildnrCandidates']:
        alt = 'IL'+entry['sourceId'].split('-')[-1]
        state = entry['status']
        need((alt in geo)==(state=='added'),'Alternate extract mismatch '+alt)
        issue('ALT-'+alt, 'alternate '+state, entry['observation'],
              {'held':'Obtain independent evidence before creating a building.',
               'existing':'Keep the existing airport object.', 'added':'Retain the geographic placement.'}[state],
              alt if state=='added' else '', state='blocked' if state=='held' else 'superseded',
              related=entry['sourceId'],confidence=entry['auditConfidence'],date='2022 / 2025')
    for k in SHARED_REVIEW:
        issue('SHELL-'+k,'shared outline','Separate fronts or real boundaries remain uncertain.',
              'Check street evidence and align the frontages without duplicating geometry.',k,owner='Sebastian')
    for k in LEGACY_STUDIES:
        issue('STUDY-'+k,'shared studies',grouped[k][0]['blocker'],grouped[k][0]['next_action'],k,
              source='adjudication.md')
    for k in ('295','7547','7714'):
        issue('BUFFER-'+k,'shape',grouped[k][0]['blocker'],grouped[k][0]['next_action'],k,source='Canton audit')
    for k in ('7999','7940'):
        issue('PERIMETER-'+k,'roof extent','An outer edge is uncertain.',
              'Check a newer image or survey before changing the footprint.',k,date='2022 / 2025',source='spot-checks.md')
    # No private parcel codes, addresses, source images or assignment claims.
    for n in range(1,4):
        issue('UNMATCHED-%02d'%n,'unmatched lead','Downtown site lead has no verified matching footprint.',
              'Review the restricted source record before creating any assignment.',source='Canton audit')
    for k, study in square.items():
        for i, lead in enumerate(study['unassigned'],1):
            issue('LEAD-'+k+'-%02d'%i,'unassigned frontage',lead['address']+' · '+lead['assessment'],
                  'Do not add a separate entrance until the bay is established.',k,confidence=lead['batchConfidence'],
                  date=lead['date'],source='square-evidence.json',owner='Sebastian')
    for k, text in [('1946','Align measured exterior details against current public views.'),
                    ('1614','Recheck the northeast roof and inferred height with later evidence.')]:
        issue('UPGRADE-'+k,'geometry upgrade',text,'Track as a later revision. Keep the delivered exterior.',
              k,state='queued',source=accepted[k]['evidence'])
    issue('ROOM-3227','interior review','Current access and rights for a quiet reading room remain unconfirmed.',
          'Keep closed. Review current evidence separately from exterior acceptance.',PILOT,source='pilot scope')
    issue('XWALK-3227','incorrect source index',
          'The handoff cites row 4333. Both v16 and v19 place Microsoft 023111111-31823 at 3227. Row 4333 is unrelated in D06.',
          'Retain the 3227 reservation and disregard the obsolete row reference. Preserve both buildings.',
          PILOT,front=grouped[PILOT][0]['frontage_id'],related='4333',state='superseded',
          confidence='high',source='v16 and v19 index check')
    issue('XWALK-6212','outbuilding overlap',
          'NE-01-03 includes outbuilding massing matching Microsoft 023111111-61350, already mapped at 6212.',
          'Check the handoff against 6212 before integrating. Retain one mesh and treat lot geometry as reference only.',
          '6212',front=grouped['6212'][0]['frontage_id'],related=uid('frontage_id','NE-01-03'),
          state='queued',confidence='high',source='Batch 01 index check')
    for room, k in [('cup','2678'),('majestic','1979'),('depot','1002'),('parlin','1642'),
                    ('harvester','4109'),('wesley','2201')]:
        issue('ROOM-'+k,'legacy room review','The v19 room was withdrawn. The current stop is outside.',
              'Review permitted public scope, current layout evidence, rights and gameplay before acceptance.',
              k,related=room,source='stops.json')
    issue('HALL-860','adjoining outlines','Two source IDs correspond to adjoining modeled roof sections.',
          'Reconcile the two outline records before changing the physical building count.',860,
          related='3252',source='buildings.md')

    def task(batch, lane, item, key='', front='', status='queued', action='', target=''):
        key = str(key)
        rec = grouped.get(key,[{}])[0]
        batches.append(dict(batch=batch,lane=lane,item_id=item,property_id=rec.get('property_id',''),
                            building_id=rec.get('building_id',''),frontage_id=front or rec.get('frontage_id',''),
                            outline_id=key,status=status,owner='Sebastian',target=target,
                            next_action=action or rec.get('next_action','')))
    for r in plan['reserved']:
        key = str(r['outline']) if r['outline'] is not None else ''
        slot = r.get('frontage')
        if not slot:
            if key:
                task('Landmarks','backlog','Hospital',key,status='reserved')
            else:
                issue('YMCA','missing assignment','Canton Family YMCA has no confirmed outline.',
                      'Verify the campus and reserve a distinct ID before modeling.',source='replacements.json')
                task('Landmarks','backlog','YMCA',status='blocked',action='Resolve YMCA ticket.')
            continue
        batch = slot[:5]
        lane = {'NE-01':'production','NE-02':'research'}.get(batch,'backlog')
        if 'suggested' in r:
            issue('MATCH-'+slot,'assignment',r['review'],'Resolve before reserving a building.',key,
                  front=uid('frontage_id',slot),related=str(r['suggested']),source='replacements.json')
        task(batch,lane,slot,key,uid('frontage_id',slot),grouped[key][0]['status'] if key else 'blocked',
             '' if key else 'Resolve the suppressed candidate before any production.',
             'exterior only' if batch=='NE-01' else 'exterior and grounds')
    task('Pilot','pilot','Library',PILOT,status='reserved',target='exterior and grounds')
    for key in ACTIVE:
        task('Delivered','exception',ACTIVE[key],key,status='released',target='exterior only')

    need(len({i['issue_id'] for i in issues})==len(issues),'Duplicate issue IDs')
    need(len(grouped)==decisions['summary']['currentActive']==7915,'Inventory changed. Version it before reseeding.')
    return rows, issues, batches, coverage(rows, issues, masks)


def coverage(rows, issues, masks):
    def keys(area, block):
        yield 'all'
        yield area
        if area != 'buffer':
            yield 'city'
        if block:
            yield block
    counts = defaultdict(list)
    alerts = defaultdict(Counter)
    roads = Counter()
    for block, mask in masks.items():
        roads[block] = 1
        roads['all'] += 1
        roads['city'] += bool(mask & {0,1})
        roads['main'] += 1 in mask
        roads['detached'] += 0 in mask
        roads['buffer'] += mask == {-1}
    for entry in rows:
        for key in keys(entry['area'],entry['block_id']):
            counts[key].append(entry)
    for issue in issues:
        for key in keys(issue['area'],issue['block_id']):
            alerts[key][issue['status']] += 1
    result = []
    for key in ['all','city','main','detached','buffer',*sorted(masks)]:
        fronts = counts[key]
        buildings = {r['building_id']:r for r in fronts}.values()
        props = {r['property_id']:r for r in fronts}.values()
        eligible = [r for r in props if r['scope']=='eligible public interior']
        count = lambda group,field,v='verified': sum(row[field]==v for row in group)
        result.append(dict(
            group_id=key,kind='block' if key in masks else 'total',reference_date=DATE,
            road_segments=roads[key],mapped_roads=roads[key],
            provisional_properties=len(props),accepted_properties=count(props,'property_status','accepted'),
            grounds_targets=len(props),accepted_grounds=count(props,'ground_status','accepted'),
            structures=len(buildings),geographic_placements=count(buildings,'placement','geographic'),
            accepted_exterior_exceptions=count(buildings,'structure_status','accepted exterior exception'),
            verified_roofs=count(buildings,'roof_status'),verified_heights=count(buildings,'height_status'),
            frontage_slots=len(fronts),verified_fronts=count(fronts,'frontage_status'),
            verified_entrance_assessments=count(fronts,'entrance_status'),
            eligible_interiors=len(eligible),accepted_interiors=count(eligible,'interior_status','accepted'),
            source_gap_outlines=sum(bool(r['evidence_gaps']) for r in buildings),
            blocked_frontages=count(fronts,'status','blocked'),blocked_issues=alerts[key]['blocked'],
            queued_issues=alerts[key]['queued'],superseded_issues=alerts[key]['superseded']))
    return result


def export(path, aliases=None):
    tables = build(aliases)
    path.mkdir(exist_ok=True,parents=True)
    for name, records in zip(('registry','registry-issues','registry-batches','registry-coverage'), tables):
        with (path/(name+'.csv')).open('w', encoding='utf8', newline='') as f:
            writer = csv.DictWriter(f,fieldnames=COLUMNS if name=='registry' else list(records[0]),lineterminator='\n')
            writer.writeheader()
            writer.writerows(records)
    return dict(rows=len(tables[0]),issues=len(tables[1]),tasks=len(tables[2]),
                scope=dict(Counter(r['scope'] for r in tables[0])),
                states=dict(Counter(r['status'] for r in tables[0])),coverage=tables[3][:5])


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--ids',type=Path,help='Optional approved ID override map')
    args = parser.parse_args()
    print(json.dumps(export(args.out,json.loads(args.ids.read_text(encoding='utf8')) if args.ids else None),indent=2))
