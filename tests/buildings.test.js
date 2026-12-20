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
const {roads,water}=read('land.json')
const {hull}=read('habitat.json')
const rooms=read('rooms.json')
// Isolate building clearances from water, parked cars and the glass boundary.
const world=new World({roads,water:[],buildings,obstacles:[],hull:{...hull,deck_radius:9000}})

test('every retained source outline occurs once and carries stable provenance',()=>{
  assert.equal(byId.size,buildings.length)
  assert.equal(buildings.length,7783-98-1+222+3)
  assert.equal(buildings.filter(b=>b.origin).length,7684)
  assert.equal(buildings.filter(b=>b.alias).length,3)
  for(const b of buildings){
    assert.ok(b.h>0 && b.front>=0 && b.front<b.p.length)
    assert.ok(['photo','drawing','location','inferred'].includes(b.status))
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

test('Redcrest retains its mapped footprint and carries dedicated drawing evidence',()=>{
  const b=byId.get(1946)
  assert.equal(b.name,'Redcrest · 345 W Elm St')
  assert.equal(b.origin[0],'023111111-19467')
  assert.equal(b.origin[4],4.76)
  assert.equal(b.h,13.08)
  assert.equal(b.front,9)
  assert.equal(b.status,'drawing')
  assert.equal(b.p.length,14)
  assert.ok(!b.parts)
  assert.equal(world.clear(-672,-35),false)
  const study=report.blocks.flatMap(g=>g.features).find(f=>f.id===1946)
  assert.equal(study.study,'HABS IL-1209, item il0896')
  assert.equal(study.captureDate,'2000')
  assert.equal(study.facade,'drawing')
  assert.ok(!study.gaps.includes('facade'))
  assert.ok(study.gaps.includes('materials'))
})

test('Canton High School keeps its mapped outline and separate northeast extension',()=>{
  const b=byId.get(1614)
  assert.equal(b.status,'location')
  assert.equal(b.origin[0],'023111111-16036')
  assert.equal(b.origin[4],5.51)
  assert.equal(b.p.length,31)
  assert.equal(b.h,7.4)
  assert.deepEqual(b.parts[0],b.p)
  const added=b.parts[1]
  assert.deepEqual(added.slice(0,5),b.p.slice(23,28).reverse())
  const area=added.reduce((total,[x,y],i)=>{
    const [u,v]=added[(i+1)%added.length]
    return total+(x*v-y*u)/2
  },0)
  assert.ok(Math.abs(area-b.roofStudy.infill.areaM2)<.01)
  assert.equal(b.roofStudy.infill.coreBuildingNodes,0)
  for(const [x,y] of [[74,1388],[67,1375]]){
    assert.equal(contains(b.p,x,y),false)
    assert.ok(contains(added,x,y))
    assert.equal(world.clear(x,y),false)
  }
  assert.equal(world.clear(40,1372),false)
  assert.ok(world.clear(74,1416)&&world.clear(30,1320))
  const study=report.blocks.flatMap(g=>g.features).find(f=>f.id===1614)
  assert.equal(study.facade,'location')
  assert.equal(study.entrance,'unverified')
  assert.equal(study.roof,'partial-grid')
  assert.ok(['facade','entrance','roof'].every(k=>study.gaps.includes(k)))
  assert.equal(read('replacements.json').active.find(r=>r.outline===1614).source,'school')
})

test('drive the center and both edges of N Main and N 1st Ave near the school',()=>{
  const obstacles=['life-obstacles','landmarks','square'].flatMap(k=>read(k+'.json').obstacles)
  const local=new World({roads,water,buildings:[...buildings,...read('additions.json')],obstacles,hull})
  const ids=new Set(['15553952-0-0','15553977-0-0','15569934-0-0','15569935-0-0'])
  let count=0
  for(const {a:[x,y],b:[u,v],yaw,road} of local.all){
    if(!ids.has(road.id))continue
    const n=Math.ceil(Math.hypot(x-u,y-v)*2)
    for(let k=0;k<=n;k++){
      const X=x+(u-x)*k/n,Y=y+(v-y)*k/n
      if(Y<1240||Y>1460)continue
      for(const side of [-1,0,1]){
        const d=side*(road.w-1.25)
        assert.ok(local.driveClear(X+Math.cos(yaw)*d,Y-Math.sin(yaw)*d,yaw),road.id)
        count++
      }
    }
  }
  assert.ok(count>1800)
})

test('block report covers both municipal components and all outline IDs without duplicates',()=>{
  for(const [f,sum] of Object.entries(report.inputs))
    assert.equal(createHash('sha256').update(file(f)).digest('hex'),sum,'Refresh with python author/buildings_report.py')
  const {summary,blocks}=report
  assert.deepEqual(new Set(blocks.map(g=>g.road)),new Set(roads.map(r=>r.id)))
  assert.ok(blocks.some(g=>g.boundaryParts.includes(0)&&g.name==='Lake Breeze Dr'))
  assert.deepEqual(summary.partCentroids,{'0':0,'1':6795,'-1':1114})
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

test('aerial corrections keep source IDs, preserve the archive and change only physical coverage',()=>{
  const [retired]=read('buildings-retired.json')
  assert.equal(retired.id,4023)
  assert.equal(retired.origin[0],'023111111-40103')
  assert.equal(byId.has(retired.id),false)
  assert.ok(contains(retired.p,458.41,-1223.095))
  assert.ok(world.clear(458.41,-1223.095))
  const wing=byId.get(7894)
  assert.deepEqual(wing.p,wing.parts[0])
  assert.deepEqual(wing.p,[[-341.35,-585.6],[-310.65,-585.6],[-310.65,-563.6],[-341.35,-563.6]])
  assert.equal(wing.parts[1][0][1],wing.p[2][1])
  assert.equal(contains(wing.p,-333.5,-558),false)
  assert.ok(contains(wing.parts[1],-333.5,-558))
  assert.equal(world.clear(-333.5,-558),false)
  assert.ok(world.clear(-333.5,-553))
  assert.equal(wing.status,'inferred')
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

test('future frontage reservations preserve active source coverage and photo references',()=>{
  const {reserved}=read('replacements.json')
  const jobs=reserved.filter(r=>r.frontage)
  assert.equal(new Set(jobs.map(r=>r.frontage)).size,50)
  assert.equal(new Set(jobs.map(r=>r.suggested??r.outline)).size,47)
  assert.deepEqual(jobs.filter(r=>r.outline===null).map(r=>r.suggested),[2275,1220])
  for (const job of jobs) if(job.outline!==null)assert.ok(byId.has(job.outline))
  for (const i of [26,3574,2869,23,5421,6319,6427,7191,351])assert.equal(byId.get(i).status,'photo')
  assert.deepEqual(jobs.slice(0,10).map(r=>r.outline),[26,2242,4753,3574,5576,2869,23,4146,5879,5421])
})
