import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {World,contains} from '../src/world.js'

const file = f => readFileSync(new URL('../cities/canton/'+f,import.meta.url))
const read = f => JSON.parse(file(f))
const buildings=read('buildings.json')
const byId=new Map(buildings.map(b=>[b.id,b]))
const report=read('buildings-coverage.json')
const {roads}=read('land.json')
const {hull}=read('habitat.json')
const rooms=read('rooms.json')
// Isolate building clearances from water, parked cars and the glass boundary.
const world=new World({roads,water:[],buildings,obstacles:[],hull:{...hull,deck_radius:9000}})

test('every retained source outline occurs once and carries stable provenance',()=>{
  assert.equal(byId.size,buildings.length)
  assert.equal(buildings.length,7783-98+222+3)
  assert.equal(buildings.filter(b=>b.origin).length,7685)
  assert.equal(buildings.filter(b=>b.alias).length,3)
  for(const b of buildings){
    assert.ok(b.h>0 && b.front>=0 && b.front<b.p.length)
    assert.ok(['photo','location','inferred'].includes(b.status))
    if(b.status!=='inferred') assert.match(b.source,/^https?:\/\//)
    for(const ring of b.parts||[b.p]){
      assert.ok(ring.length>=3)
      for(const point of ring)assert.ok(point.length===2 && point.every(Number.isFinite))
    }
  }
  assert.equal(byId.get(2678).origin[0],'023111111-26667')
  assert.equal(byId.get(1979).parts.length,2)
  assert.equal(byId.get(4109).parts.length,5)
})

test('block report covers both municipal components and all outline IDs without duplicates',()=>{
  for(const [f,sum] of Object.entries(report.inputs))
    assert.equal(createHash('sha256').update(file(f)).digest('hex'),sum,'Refresh with python author/buildings_report.py')
  const {summary,blocks}=report
  assert.deepEqual(new Set(blocks.map(g=>g.road)),new Set(roads.map(r=>r.id)))
  assert.ok(blocks.some(g=>g.boundaryParts.includes(0)&&g.name==='Lake Breeze Dr'))
  assert.deepEqual(summary.partCentroids,{'0':0,'1':6796,'-1':1114})
  const features=blocks.flatMap(g=>g.features)
  assert.equal(features.length,buildings.length)
  assert.deepEqual(new Set(features.map(f=>f.id)),new Set(byId.keys()))
  for(const [field,n] of Object.entries(summary.gaps))
    assert.equal(features.filter(item=>item.gaps.includes(field)).length,n)
  for(const item of features){
    const b=byId.get(item.id)
    assert.equal(item.reference,b.source)
    if(b.source)assert.equal(item.rights,'reference-only')
    if(b.status==='inferred')assert.ok(item.gaps.includes('facade'))
  }
  assert.equal(features.reduce((sum,f)=>sum+(f.doors||0),0),9)
})

test('every building approach for the playable interiors is clear before mesh streaming',()=>{
  for(const room of rooms)for(const d of room.doors){
    const [x,y]=d.outside
    assert.ok(world.clear(x,y,.29),room.id)
  }
  for(const b of buildings.filter(b=>b.clearance)){
    assert.ok(b.parts?.length && b.clearance>3.5)
    for(const part of b.parts){
      const [x,y]=part.reduce(([u,v],[x,y])=>[u+x/part.length,v+y/part.length],[0,0])
      if(contains(part,x,y))assert.equal(world.clear(x,y),false)
    }
  }
})

test('street centerlines clear the building solids, including covered passages',()=>{
  let samples=0
  for (const {a:[x,y],b:[u,v],yaw,road} of world.all){
    const steps=Math.max(1,Math.ceil(Math.hypot(x-u,y-v)/3))
    for(let k=0;k<=steps;k++){
      const X=x+(u-x)*k/steps,Y=y+(v-y)*k/steps
      samples++
      if(!world.driveClear(X,Y,yaw))assert.fail(road.id+' at '+X+', '+Y)
    }
  }
  assert.ok(samples>77000)
})
