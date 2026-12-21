import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('Canton seed keeps the two city components, buffer, shared fronts and held assignments distinct', () => {
  const dir = mkdtempSync(join(tmpdir(), 'canton-seed-'))
  const run = (args) => execFileSync('python3', args, {encoding:'utf8'})
  try {
    const summary = JSON.parse(run(['tools/registry.py', '--out', dir]))
    assert.equal(summary.rows, 7938)
    const [all, city, main, detached, buffer] = summary.coverage
    assert.deepEqual(summary.coverage.map(x => x.group_id), ['all','city','main','detached','buffer'])
    assert.deepEqual([all.structures, city.structures, main.structures, detached.structures, buffer.structures],
      [7915, 6801, 6801, 0, 1114])
    assert.deepEqual([all.road_segments, city.road_segments, detached.road_segments, buffer.road_segments],
      [1598, 1365, 4, 233])
    assert.equal(all.accepted_exterior_exceptions, 2)
    for (const row of summary.coverage) {
      assert.equal(row.geographic_placements, row.structures)
      for (const field of ['accepted_properties','accepted_grounds','verified_roofs','verified_heights',
        'verified_fronts','verified_entrance_assessments','eligible_interiors','accepted_interiors'])
        assert.equal(row[field], 0)
    }
    const csv = join(dir, 'registry.csv')
    const pilot = JSON.parse(run(['tools/validate_property.py','--registry',csv,'--site',
      'cities/canton/library-seam.json','--starter','3227']))
    assert.deepEqual(pilot,JSON.parse(readFileSync('cities/canton/library-starter.json')))
    assert.equal(pilot.property_id, 'P-3227')
    assert.equal(pilot.scope, 'public exterior')
    assert.deepEqual(pilot.frontage_ids, ['F-3227-01'])
    const records = readFileSync(csv,'utf8')
    assert.doesNotMatch(records,/drive\.google|https?:|@|[0-9]{2}-[0-9]{2}-[0-9]{2}-[0-9]{3}-[0-9]{3}/)
    run(['-c', CHECK,dir])
  } finally {
    rmSync(dir, {recursive:true, force:true})
  }
})

const CHECK = String.raw`
from collections import Counter,defaultdict
import csv,sys,json,pathlib
from tools import registry
from tools.registry import build
def table(name):
    with open(pathlib.Path(sys.argv[1])/('registry'+name+'.csv'),newline='',encoding='utf8') as f:
        return list(csv.DictReader(f))
items=table('')
blocks=table('-coverage')[5:]
issues=table('-issues')
jobs=table('-batches')
source=pathlib.Path('cities/canton')
outlines={str(r['id']) for f in ('buildings','additions') for r in json.loads((source/(f+'.json')).read_text())}
groups=defaultdict(list)
for r in items:
    groups[r['outline_id']].append(r)
    assert r['scope'] in ('public exterior','private exterior')
    assert r['owner']=='Sebastian'
    assert (r['status']=='blocked')==bool(r['blocker'])
    assert bool(r['accepted_revision'])==(r['outline_id'] in ('1614','1946'))
    if r['scope']=='private exterior':
        assert r['interior_status']=='closed'
assert set(groups)==outlines
assert len(set(r['frontage_id'] for r in items))==len(items)
assert len({r['building_id'] for r in items})==len({r['property_id'] for r in items})==7915
assert {k:len(v) for k,v in groups.items() if len(v)>1}=={
    '3537':8,'2678':5,'1979':7,'4251':3,'6992':2,'5123':3,'5205':2}
for group in groups.values():
    for field in ('owner','building_id','property_id','scope','footprint_version','footprint_sha256','accepted_revision'):
        assert len({r[field] for r in group})==1
assert groups['2678'][3]['label']=='52 E Elm'
assert groups['1642'][0]['batch']!='Pilot'
assert groups['3227'][0]['batch']=='Pilot'
assert groups['3227'][0]['status']=='reserved' and groups['4333'][0]['district']=='D06'
cross={i['outline_id']:i for i in issues if i['issue_id'].startswith('XWALK-')}
assert cross['3227']['related_id']=='4333' and cross['3227']['status']=='superseded'
assert cross['6212']['related_id']=='NE-01-03' and cross['6212']['status']=='queued'
assert groups['6212'][0]['frontage_id']!='NE-01-03'
assert len(blocks)==1598 and sum(int(b['structures']) for b in blocks)==7915
assert sum(int(b['frontage_slots']) for b in blocks)==7938
assert len(set(x['issue_id'] for x in issues))==len(issues)
assert sum(i['category']=='keep-suppressed' for i in issues)==98
assert sum(i['category']=='alternate held' for i in issues)==10
assert sum(i['category']=='retire' and i['outline_id']=='4023' for i in issues)==1
assert Counter(x['lane'] for x in jobs)=={'production':10,'research':10,'backlog':82,'exception':2,'pilot':1}
assert {x['item_id'] for x in jobs if not x['outline_id']}=={'NE-02-01','NE-03-01','YMCA'}
assert all(x['status']=='blocked' for x in jobs if not x['outline_id'])
assert all(x['owner'] in ('Work','Sebastian') for x in issues)
# Alias cases use one immutable geography fixture. The CLI above exercises the actual input checks.
geo=tuple(registry.geography())
registry.geography=lambda: iter(geo)
sub=build({'frontage_id':{'NE-02-01':'hold-01'},'property_id':{'P-3227':'legacy-3227'}})
assert any(r['property_id']=='legacy-3227' for r in sub[0])
assert any(r['property_id']=='legacy-3227' for r in sub[2])
assert any(r['frontage_id']=='hold-01' for r in sub[1])
for bad in ({'property_id':{'P-3227':'P-3228'}},{'frontage_id':{'bad':'id'}},{'property_id':{'P-1':'=unsafe'}}):
    try: build(bad)
    except ValueError: pass
    else: raise AssertionError(bad)
`
