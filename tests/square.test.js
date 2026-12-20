import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {World, Player, projection} from '../src/world.js'

const file = name => readFileSync(new URL('../cities/canton/' + name, import.meta.url))
const read = name => JSON.parse(file(name+'.json'))
const {roads,water,terrain:grid} = read('land')
const {hull} = read('habitat')
const {decks} = read('square')
const obstacles = ['square','life-obstacles','landmarks'].flatMap(name => read(name).obstacles || [])
const buildings = read('buildings')
const rooms = read('rooms')
const route = read('square-walk')
const bytes = file('land.bin')
const world = new World({roads,water,grid,hull,buildings,obstacles,decks,rooms,start:[...route[0],0]},
  new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2))

test('the square uses ten exact mapped rings and the Cup landing faces station 34.44 m', () => {
  const outlines = read('square-outlines')
  assert.equal(Object.keys(outlines).length,10)
  for (const [id,ring] of Object.entries(outlines)) {
    assert.deepEqual(buildings.find(b=>b.id===Number(id)).p,ring)
  }
  const [x,y,yaw] = rooms.find(r=>r.id==='cup').doors[0].outside
  const [west,,,east] = outlines['2678']
  const {d,p} = projection(x,y,east,west)
  const station = Math.hypot(p[0]-east[0],p[1]-east[1])
  assert.ok(Math.abs(station-34.44)<.01)
  assert.ok(Math.abs(d-2.302)<.01)
  assert.ok(Math.hypot(x+d*Math.sin(yaw)-p[0],y+d*Math.cos(yaw)-p[1])<.01)
})

test('the gazebo staircase, octagonal deck, pier and ramp agree with the walk surface', () => {
  const [d] = decks
  assert.ok(!world.clear(d.x,d.y))
  assert.ok(world.clear(.125,d.y))
  assert.equal(world.floor(.125,d.y),d.z)
  assert.ok(Math.abs(d.z-world.elevation(d.x,d.y)-.614)<1e-5)
  for (const [l,r,s,n,z] of d.steps) assert.equal(world.floor((l+r)/2,(s+n)/2),z)
  const [l,r,s,n,z,Z] = d.ramp
  assert.ok(Math.abs(world.floor((l+r)/2,(s+n)/2)-(z+Z)/2)<1e-5)
  assert.ok(Math.abs((z-Z)/(n-s))<.08)
})

test('walk Jones Park to the plaza, East Side Square and East Elm and enter the cafe with no map or meshes', () => {
  const p = new Player(world)
  let distance=0, z=world.floor(p.x,p.y)
  for (const [u,v] of route.slice(1)) {
    p.yaw = Math.atan2(u-p.x,v-p.y)
    const n=Math.ceil(Math.hypot(u-p.x,v-p.y)/2.35*60)+12
    for (let i=0; i<n && Math.hypot(u-p.x,v-p.y)>.025; i++) {
      const {x,y}=p
      p.tick(1/60,{move:1})
      const next = world.floor(p.x,p.y)
      assert.ok(Math.abs(next-z)<.15,'excessive height change at '+[p.x,p.y])
      assert.ok(world.clear(p.x,p.y))
      distance+=Math.hypot(p.x-x,p.y-y)
      z=next
    }
    assert.ok(Math.hypot(u-p.x,v-p.y)<.026,'blocked heading for '+[u,v]+' at '+[p.x,p.y])
  }
  assert.ok(distance>240)
  const action=p.action()
  assert.equal(action.room.id,'cup')
  assert.ok(p.go(action.pose,action.room))
  assert.equal(p.action().label,'Step outside')
  assert.ok(p.go(p.action().pose))
  assert.equal(p.room,null)
  assert.deepEqual([p.x,p.y],route.at(-1))
})

test('the hotel drive-through stays open between the columns', () => {
  for (let i=0;i<=80;i++) {
    assert.ok(world.driveClear(-55.22,181-i*.108,Math.PI))
  }
  assert.equal(world.clear(-55.22+4.31,170.29),false)
  assert.equal(world.clear(-55.22-4.31,179.36),false)
})

test('storefront evidence keeps the three shared outlines and uncertain addresses separate', () => {
  const data = read('square-evidence')
  const bays = data.rows.flatMap(g => g.bays)
  assert.deepEqual(data.rows.map(g=>g.outline).sort((a,b)=>a-b), [1979,2678,3537])
  assert.equal(bays.length, 20)
  assert.equal(bays.reduce((n,b)=>n+b.doorM.length,0),21)
  assert.deepEqual(bays.find(b=>b.label==='52 E Elm').doorM,[34.44])
  assert.equal(data.rows.flatMap(g=>g.unassigned).length,7)
  for (const b of bays) {
    assert.ok(b.date && b.rights.length && b.assessment)
    for (const id of b.refs || []) assert.ok(data.references[id])
  }
})
