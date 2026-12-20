import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { World, Player, inside } from '../src/world.js'

const file = name => readFileSync(new URL('../cities/canton/'+name, import.meta.url))
const json = name => JSON.parse(file(name+'.json'))
const { roads, water, terrain:grid, city } = json('land')
const { hull } = json('habitat')
const { start, spawns:core } = json('city')
const marks = json('landmarks')
const square = json('square')
const heights = file('land.bin')
const base = { roads, grid, hull, start, decks:square.decks }
const ground = new Int16Array(heights.buffer, heights.byteOffset, heights.byteLength/2)

test('landmark stops have distinct names and safe arrival with no mesh loaded', () => {
  const spawns = [...core, ...marks.spawns]
  assert.equal(new Set(spawns.map(p=>p.name)).size, spawns.length)
  const world = new World({
    ...base, buildings:json('buildings'), water,
    obstacles:[...square.obstacles, ...json('life-obstacles').obstacles, ...marks.obstacles]
  }, ground)
  const player = new Player(world)
  for (const {name, pose} of spawns) {
    assert.equal(pose.length, 3)
    assert.ok(pose.every(Number.isFinite), name)
    assert.ok(world.clear(pose[0], pose[1]), name)
    assert.ok(player.go(pose), name)
    assert.deepEqual([player.x, player.y], pose.slice(0,2), name)
    assert.ok(player.drive(), name+' could not enter a car on the closest road')
    assert.ok(world.driveClear(player.x, player.y, player.yaw), name)
  }
  const detached = spawns.find(s=>s.name==='Lake Breeze Drive')
  assert.ok(detached)
  assert.deepEqual(city.map(r=>inside(r,...detached.pose)), [true,false])
})

test('landmark collisions leave every connected street centerline open', () => {
  // Check the added obstacles in isolation, including the remote hangars,
  // bleachers and campground. Sample both endpoints and at most 0.5 m apart.
  const world = new World({...base, buildings:[], water:[], obstacles:marks.obstacles}, ground)
  for (const {a,b,yaw,road} of world.all) {
    const dx=b[0]-a[0], dy=b[1]-a[1]
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)*2))
    for(let j=0; j<=n; j++) {
      const x=a[0]+j*dx/n, y=a[1]+j*dy/n
      if (!world.driveClear(x,y,yaw)) assert.fail(road.id+' blocked at '+x+', '+y)
    }
  }
})

test('airport and camper footprints keep their centers inside permanent obstacles', () => {
  const world = new World({...base, buildings:[], water:[], obstacles:marks.obstacles}, ground)
  assert.equal(marks.hangars.length, 5)
  assert.equal(marks.campers.length, 25)
  for (const [x,y] of [...marks.hangars,...marks.campers,...marks.aircraft]) {
    assert.equal(world.clear(x,y), false)
  }
  assert.equal(marks.diamonds.length, 11)
  const {covers} = json('land')
  for (const [, , , , , , pitch] of marks.diamonds) {
    if (pitch !== null) assert.equal(covers[pitch][0], 'pitch')
  }
})
