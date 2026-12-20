import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {World, inside, projection} from '../src/world.js'

const read = name=>JSON.parse(readFileSync(new URL('../cities/canton/'+name+'.json',import.meta.url)))
const {items}=read('access-coverage')
const {fits}=read('access')
const {roads,water,covers,lots,aprons}=read('land')
const buildings=read('buildings')
const homes=new Map(buildings.map(b=>[b.id,b]))
const obstacles=['landmarks','life-obstacles'].flatMap(n=>read(n).obstacles||[])
const {hull}=read('habitat')
const world=new World({roads,water,buildings,obstacles,hull})
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

test('frontage paving follows positive fits on the correct building edge and road',()=>{
  const emitted=new Set()
  assert.equal(fits.filter(f=>f.kind==='apron').length,176)
  assert.equal(fits.filter(f=>f.kind==='walk').length,105)
  for (const {id,kind,p,road} of items.filter(r=>'id' in r)) {
    const spec=fits.find(f=>f.kind===kind&&f.id===id)
    assert.ok(spec)
    assert.equal(homes.get(id).front,spec.edge)
    assert.ok(Math.abs(distance(p[0],p[3])-spec.w)<.002)
    const e=roads.find(r=>r.id===road)
    assert.ok(e.name)
    for(const q of p) {
      const d=Math.min(...e.p.slice(1).map((b,i)=>projection(...q,e.p[i],b).d))
      assert.ok(d>=e.w-.02,'street clearance at '+id)
    }
    emitted.add(kind+' '+id)
  }
  assert.equal(emitted.size,225)
})

test('side joints and parking hardware stay within their mapped evidence',()=>{
  let sides=0,stops=0
  for(const r of items){
    if(r.kind==='stop'){
      stops++
      const lot=lots.find(l=>l.index===r.lot)
      const row=lot.rows[r.row]
      assert.equal(row[7],1,'requires painted row evidence')
      assert.ok(r.stall>=0 && r.stall<row[4])
      for(const q of r.p)assert.ok(inside(covers[r.lot][1],...q))
    } else if(r.kind==='side') {
      sides++
      const [x,y,u,v,w]=aprons[r.source]
      for(const q of r.p) assert.ok(projection(...q,[x/10,y/10],[u/10,v/10]).d<w/20)
    }
  }
  assert.equal(stops,267)
  assert.equal(sides,361)
})

test('access bounds clear mapped structures, parked vehicles and the connected roads',()=>{
  for(const r of items) {
    const points=[...r.p,r.p.reduce(([u,v],[x,y])=>[u+x/4,v+y/4],[0,0])]
    for(const [x,y] of points) {
      assert.ok(world.clear(x,y,.0001),'blocked '+[r.kind,x,y])
      assert.ok(!world.wet(x,y))
      const s=world.road(x,y)
      if(s) assert.ok(s.d>s.road.w-.01,'over road '+[r.kind,s.road.id,x,y])
    }
  }
})
