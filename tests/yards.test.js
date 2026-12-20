import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {World, contains} from '../src/world.js'

const read = name=>JSON.parse(readFileSync(new URL('../cities/canton/'+name+'.json',import.meta.url)))
const {pools,fences,plants,obstacles,counts}=read('yards')
const input=read('yards-input')
const {hull}=read('habitat')
const {roads,water}=read('land')
const buildings=read('buildings')
const gardens=new World({roads,water:[],buildings:[],obstacles,hull})
const other=new World({roads,water,buildings,hull,
  obstacles:[...read('access-coverage').items.map(o=>o.p),...read('life-obstacles').obstacles]})
const houses=new Map(buildings.map(b=>[b.id,b]))

test('yard collision persists and accepted pool shapes trace back to reviewed aerial samples',()=>{
  assert.equal(obstacles.length,pools.length+fences.length)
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
