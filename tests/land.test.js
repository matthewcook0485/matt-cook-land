import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {World, inside} from '../src/world.js'

const source = name => readFileSync(new URL('../cities/canton/'+name, import.meta.url))
const land = JSON.parse(source('land.json'))
const {roads, city, water, terrain:grid} = land
const {hull} = JSON.parse(source('habitat.json'))
const bytes = source('land.bin')
const heights = new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2)
const world = new World({roads,water,grid,hull,buildings:[],obstacles:[]},heights)

function area(ring) {
  return Math.abs(ring.slice(1).reduce((acc,[x,y],i) =>
    acc + x*ring[i][1] - y*ring[i][0],0))*.5
}

test('TIGER boundary retains both components, the seven exclusions and a driveable detached road',()=>{
  assert.deepEqual(city.map(c=>c.length),[1,8])
  const areas = city.map(c=>area(c[0])-c.slice(1).reduce((s,r)=>s+area(r),0))
  assert.ok(Math.abs(areas[0]-5665.84)<.1)
  assert.ok(Math.abs(areas[0]+areas[1]-23060519)<1)
  for (const ring of city.flat()) {
    assert.deepEqual(ring[0],ring.at(-1))
    for (const [x,y] of ring) assert.ok(Math.hypot(x-hull.center[0],y-hull.center[2])<hull.deck_radius)
  }
  const p = [4698.073,2103.016]
  assert.deepEqual(city.map(c=>inside(c,...p)),[true,false])
  assert.equal(inside(city[1],-2540,350),false)
  assert.equal(inside(city[1],0,0),true)
  const s = world.road(...p)
  assert.equal(s.road.name,'Lake Breeze Dr')
  assert.ok(s.d < .01)
  assert.equal(world.wet(...p),false)
  assert.ok(world.driveClear(...p,s.yaw))
})

test('all routing edges agree on endpoints and connect to one component',()=>{
  const nodes = new Map(), adjacency = new Map()
  function add(id,point,next) {
    if (nodes.has(id)) assert.deepEqual(nodes.get(id),point)
    else {nodes.set(id,point);adjacency.set(id,[])}
    adjacency.get(id).push(next)
  }
  let meters=0
  for (const {a,b,p,w} of roads) {
    assert.ok(w>0 && p.length>=2)
    add(a,p[0],b)
    add(b,p.at(-1),a)
    p.slice(1).forEach(([x,y],i)=>{meters+=Math.hypot(x-p[i][0],y-p[i][1])})
  }
  const visited = new Set([world.road(0,0).road.a])
  for (const id of visited) for (const n of adjacency.get(id)) visited.add(n)
  assert.equal(visited.size,nodes.size)
  assert.equal(nodes.size,1187)
  assert.equal(new Set(roads.map(e=>e.id)).size,1598)
  assert.equal(roads.filter(e=>e.fitted).length,915)
  assert.ok(Math.abs(meters-231080.626)<.1)
})

test('USGS navigation heights match the Blender facet diagonal on both sides',()=>{
  assert.equal(grid.width,577)
  assert.equal(grid.step,20)
  assert.equal(heights.length,grid.width**2)
  assert.equal(world.elevation(0,0),1.36)
  // Two interior points within the same grid square at Cup of Canton.
  for (const x of [62,78]) {
    const i=259,j=324,k=j*577+i
    const a=(x-60)/20, b=.4
    const interpolated=a+b<=1 ?
      heights[k]*(1-a-b)+heights[k+1]*a+heights[k+577]*b :
      heights[k+578]*(a+b-1)+heights[k+577]*(1-a)+heights[k+1]*(1-b)
    assert.ok(Math.abs(world.elevation(x,-88)-.01*interpolated)<1e-6)
  }
})

test('water, rail and pavement evidence are available without loading a mesh',()=>{
  assert.equal(world.wet(4360,1750),true)
  assert.equal(world.clear(4360,1750),false)
  assert.equal(world.wet(4339.4,1306.9),false)
  assert.equal(world.road(4339.4,1306.9).road.name,'N Boat Dock Rd')
  assert.equal(water.length,555)
  assert.equal(water.reduce((s,p)=>s+p.length-1,0),14)
  assert.equal(land.rail.length,8)
  assert.equal(land.crossings.length,17)
  assert.equal(land.lots.length,43)
  for (const {index} of land.lots) assert.equal(land.covers[index][0],'parking')
})

test('the machine shop keeps its loading strip clear of the adjusted service lane',()=>{
  const road=roads.find(e=>e.id==='15574435-0-0')
  const shop=JSON.parse(source('buildings.json')).find(b=>b.id===1868)
  const {alleyHalfWidth}=JSON.parse(source('frontage-ground.json'))
  const w=alleyHalfWidth[road.id]
  assert.ok(!road.fitted && w>2.4 && w<road.w)
  const lane=new World({roads:[{...road,w}],buildings:[],obstacles:[],water:[],hull})
  const a=shop.p[shop.front],b=shop.p[(shop.front+1)%shop.p.length]
  for(let i=0;i<=100;i++){
    const [x,y]=a.map((v,j)=>v+(b[j]-v)*i/100)
    const hit=lane.road(x,y)
    assert.ok(hit.d>hit.road.w+1.05)
    assert.ok(hit.d<road.w)
  }
})
