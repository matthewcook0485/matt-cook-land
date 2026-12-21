import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {World, contains} from '../src/world.js'

const read = name=>JSON.parse(readFileSync(new URL('../cities/canton/'+name+'.json',import.meta.url)))
const {pools,fences,plants,obstacles,counts,streetscape}=read('yards')
const input=read('yards-input')
const {hull}=read('habitat')
const {roads,water}=read('land')
const buildings=read('buildings')
const gardens=new World({roads,water:[],buildings:[],obstacles,hull})
const other=new World({roads,water,buildings,hull,
  obstacles:[...read('access-coverage').items.map(o=>o.p),...read('life-obstacles').obstacles]})
const houses=new Map(buildings.map(b=>[b.id,b]))

test('yard collision persists and accepted pool shapes trace back to reviewed aerial samples',()=>{
  assert.equal(obstacles.length,pools.length+fences.length+streetscape.counts.screen)
  assert.equal(input.pools.length,160)
  assert.equal(counts.pools,pools.length)
  assert.equal(Object.values(counts.shapes).reduce((a,b)=>a+b),pools.length)
  assert.equal(new Set(fences).size,counts.fencedSites)
  for(const [i,p] of pools.entries()){
    const [x,y]=p
    assert.ok(input.pools.some(v=>v.every((a,j)=>a===p[j])))
    assert.ok(contains(obstacles[i],x,y))
    assert.equal(gardens.clear(x,y),false)
  }
  for(const id of fences)assert.match(houses.get(id).note,/picket|fence/i)
  for (const poly of obstacles) for(const [x,y] of poly){
    assert.ok(other.clear(x,y,.055))
    const road=other.road(x,y)
    if(road)assert.ok(road.d>road.road.w)
  }
})

test('plant sites match either an exterior observation or a measured green patch, clear of driveways',()=>{
  const aerial=new Set(input.green.map(v=>v.join(',')))
  const linked=new Set()
  assert.equal(plants.length,counts.plants)
  assert.equal(new Set(plants.map(p=>p[0])).size,counts.plantedSites)
  for (const [id,x,y,,green,dark] of plants){
    const b=houses.get(id)
    assert.ok(b && other.clear(x,y,.49))
    assert.ok(gardens.clear(x,y,.48))
    if(green){
      assert.ok(green>=5 && green<=9 && dark<=green)
      assert.ok(aerial.has([id,x,y,green,dark].join(',')))
    }else{
      linked.add(id)
      if(![23,5421,3574,7191].includes(id))assert.match(b.note,/hedg|shrub|flower bed|evergreen|foundation plant/i)
    }
  }
  assert.equal(linked.size,counts.linkedPlantSites)
  for(const id of [23,5421,3574,7191])assert.ok(linked.has(id))
})

test('every outline has one ground decision and use-specific geometry remains in budget',()=>{
  const records=buildings.concat(read('additions'))
  const ledger=new Map(streetscape.outlines.map(([id,use,tags])=>[id,{use,tags}]))
  assert.equal(ledger.size,records.length)
  assert.equal(ledger.size,streetscape.outlines.length)
  const totals={}
  let modeled=0
  for(const b of records){
    const {use,tags}=ledger.get(b.id)
    assert.ok(['residential','shop','civic','industrial','lake','shed','canopy'].includes(use))
    assert.ok(tags.length)
    if(!tags.every(t=>['constrained','dedicated','canopy'].includes(t)))modeled++
    for (const tag of tags) totals[tag]=(totals[tag]||0)+1
    if (tags.includes('constrained'))assert.equal(tags.length,1)
    if (tags.includes('screen'))assert.ok(['residential','lake'].includes(use))
    if (tags.includes('stalls'))assert.ok(tags.includes('court'))
    if (tags.includes('caution'))assert.ok(tags.includes('dock'))
    if (tags.includes('cut'))assert.ok(tags.some(t=>['drive','side','court','dock'].includes(t)))
  }
  assert.deepEqual(totals,streetscape.counts)
  assert.ok(modeled>7600 && totals.walk>4400 && totals.side+totals.drive>2300)
  assert.ok(totals.screen>600 && totals.stalls>25 && totals.lawn>5300)
  assert.ok(Object.values(streetscape.triangles).reduce((s,v)=>s+v,0)<470000)
  assert.ok(ledger.get(2869).tags.includes('walk'))
  assert.ok(ledger.get(1868).tags.includes('dispatch'))
  for(const item of read('frontages').records)assert.ok(ledger.get(item.outline).tags.includes('dedicated'))
})

test('short screens have collision before streaming and leave stoops and public approaches clear',()=>{
  const steps=read('stoops').obstacles.concat(read('frontage-collision').map(r=>r.p))
  const stairs=new World({roads,water:[],buildings:[],hull,obstacles:steps})
  const screenRings=obstacles.slice(pools.length+fences.length)
  assert.equal(screenRings.length,streetscape.counts.screen)
  for(const p of screenRings) {
    assert.equal(p.length,4)
    for(let n=0;n<=8;n++){
      const t=n/8
      const [x,y]=p[0].map((v,j)=>(v+p[3][j])*(1-t)/2+(p[1][j]+p[2][j])*t/2)
      assert.equal(gardens.clear(x,y,.1),false)
      assert.ok(stairs.clear(x,y,.08))
      assert.ok(other.clear(x,y,.08))
    }
  }
  for(const [,x,y] of plants)assert.ok(stairs.clear(x,y,.34))
})
