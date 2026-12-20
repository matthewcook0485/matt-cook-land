import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inside} from '../src/world.js'

const load=f=>JSON.parse(readFileSync(new URL('../cities/canton/'+f,import.meta.url)))
const {v16Suppressions:excluded,summary,retired,downtown,photos,ildnrCandidates}=load('adjudication.json')
const buildings=load('buildings.json')
const {city}=load('land.json')

test('suppressed, retired and active IDs account for the entire input inventory once',()=>{
  const records=[...excluded,...retired]
  const all=[...records,...buildings]
  assert.equal(all.length,8008)
  assert.deepEqual(all.map(r=>r.id).sort((a,b)=>a-b),Array.from({length:8008},(_,i)=>i))
  const microsoft=[...records.map(r=>r.sourceId),...buildings.flatMap(b=>b.origin?[b.origin[0]]:[])]
  assert.equal(microsoft.length,7783)
  assert.equal(new Set(microsoft).size,microsoft.length)
  assert.equal(excluded.length,98)
  assert.equal(summary.v16Raw-excluded.length,7907)
  assert.equal(summary.v16Active+summary.addedLocust.length-retired.length,buildings.length)
  assert.equal(summary.primaryActive,buildings.length)
  assert.equal(summary.currentActive,buildings.length+load('additions.json').length)
  assert.deepEqual(retired.map(r=>r.id),load('buildings-retired.json').map(r=>r.id))
  assert.equal(excluded.filter(r=>r.auditSuppressed).length,88)
  for (const r of records) {
    const [x,y]=r.centroidM
    const inCity=city.some(ring=>inside(ring,x,y))
    assert.equal(r.scope,inCity?'city':'buffer')
    assert.equal(r.auditSuppressed,inCity && r.id!==4023)
    const [a,b,c,d]=r.bboxM,[u,v,w,h]=r.windowPx
    assert.ok(a<=x && x<=c && b<=y && y<=d)
    assert.ok((a+4825)/.75>=u && (c+4825)/.75<=u+w)
    assert.ok((6075-d)/.75>=v && (6075-b)/.75<=v+h)
    assert.ok(r.observation2025 && r.confidence)
  }
})

test('documented custom models, downtown exclusions and independent candidate queue stay distinct',()=>{
  assert.deepEqual(excluded.filter(r=>r.object).map(r=>r.id),[4906,7673,7203])
  assert.equal(excluded.filter(r=>r.basis==='open-ground').length,95)
  assert.equal(excluded.filter(r=>r.returns2022).length,68)
  assert.equal(downtown.v16RawIds.length,33)
  assert.deepEqual(excluded.filter(r=>downtown.v16RawIds.includes(r.id)).map(r=>r.id),[4906,1682,1108])
  assert.equal(new Set(ildnrCandidates.map(r=>r.sourceId)).size,21)
  assert.ok(ildnrCandidates.every(r=>r.sourceId.startsWith('ILDNR-MS-')&&r.auditConfidence==='low'&&r.source==='alternate-extract.md'))
  for (const [status,n] of Object.entries({existing:5,added:6,held:10})) {
    assert.equal(ildnrCandidates.filter(r=>r.status===status).length,n)
    assert.equal(summary.alternateExtract[status],n)
  }
  const added=ildnrCandidates.filter(r=>r.status==='added')
  assert.deepEqual(new Set(added.map(r=>r.outline)),new Set(load('additions.json').map(b=>b.id)))
  assert.ok(added.every(r=>r.scene==='additions.blend' && r.buildingNodes>0))
  const repeat=Object.values(photos.repeatedPhotoViews).reduce((sum,n)=>sum+n-1,0)
  assert.equal(photos.v16WithPhoto-repeat,photos.v16DistinctIdsWithPhoto)
  const photoIds=buildings.filter(b=>b.status==='photo').map(b=>b.id)
  assert.equal(photoIds.length,photos.v16DistinctIdsWithPhoto+photos.additionalIdsWithPhotoCues.length)
  assert.ok(photos.additionalIdsWithPhotoCues.every(id=>photoIds.includes(id)))
})
