// Verify navigation on the existing public routes with the new park furniture.
// No rendering or browser warm-up is needed for these collision tests.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { cantonNav } from '../game/nav-build.mjs'
import { Navigation, Traveler } from '../game/navigation.js'

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url)))
const pack = name => read('../packs/canton/' + name + '.json')
const source = name => read('../../cities/canton/' + name + '.json')
const { nav, heights } = cantonNav()
const world = new Navigation(nav, new Int16Array(heights.buffer, heights.byteOffset, heights.length / 2))

test('park solids match the standing points and the city floor', () => {
  const { fixtures } = pack('greenway'), rings = pack('park-obstacles')
  assert.equal(fixtures.length, 19)
  assert.equal(rings.length, fixtures.length)
  assert.equal(new Set(fixtures.map(f => f.id)).size, fixtures.length)
  const colliders = new Set(nav.obstacles.map(p => JSON.stringify(p)))
  for (const { id, position: [x,y,z], rotation: a, collision } of fixtures) {
    assert.ok(colliders.has(JSON.stringify(rings[collision])), id)
    assert.ok(Math.abs(world.elevation(x,y) - z) < .001, id)
    assert.ok(!world.clear(x,y), id)
    for (const d of [.86, 1, 1.2]) {
      assert.ok(world.clear(x + d * Math.sin(a), y - d * Math.cos(a)), id)
    }
    const traveler = new Traveler(world)
    assert.ok(traveler.goto([x + Math.sin(a), y - Math.cos(a), -a]))
    for (let n=0; n<12; n++) traveler.step(.1, { move: 1 })
    const distance = (traveler.x-x)*Math.sin(a) - (traveler.y-y)*Math.cos(a)
    assert.ok(distance > .24 && distance < .91, id + ' failed to stop at fixture')
  }
})

test('all park approaches, Wallace loop and Jones entries retain a walking line', t => {
  const routes = {
    ...source('parks').routes, Wallace: source('landmarks').wallace,
    west: [[-11.5,-13.5],[-11.5,-73],[-65,-73]],
    memorial: [[-.6,-36],[-.6,-6]],
    stairs: [[1.7,-13],[1.7,2.4]], ramp: [[1.7,6],[1.7,29]]
  }
  let samples=0
  for (const [name,route] of Object.entries(routes)) {
    for (let i=1; i<route.length; i++) {
      const [x,y] = route[i-1], [u,v] = route[i]
      const n = Math.ceil(10*Math.hypot(x-u,y-v))
      for (let k=0; k<=n; k++) {
        const p = x+(u-x)*k/n, q = y+(v-y)*k/n
        assert.ok(world.clear(p,q), name+' blocked at '+p+', '+q)
        samples++
      }
    }
  }
  t.diagnostic(Object.keys(routes).length + ' routes, ' + samples + ' samples')
})

test('the north shore viewpoint has a continuous walk between wood rails and lake furniture', () => {
  const rings = pack('lake-obstacles')
  assert.equal(rings.length, pack('gardens').inventory.newCollisionRings)
  const colliders = new Set(nav.obstacles.map(p => JSON.stringify(p)))
  for (const p of rings) {
    assert.ok(colliders.has(JSON.stringify(p)))
    const x = p.reduce((s,v) => s+v[0], 0)/p.length
    const y = p.reduce((s,v) => s+v[1], 0)/p.length
    assert.ok(!world.clear(x,y), 'unregistered furnishing at '+x+','+y)
  }
  const { pose: [east,north] } = nav.spawns.find(s=>s.name==='Lake Canton shoreline')
  const a = -.58689
  for (let i=-164; i<=75; i++) {
    for (const lateral of [-.56, 0, .56]) {
      const x = east + i/10*Math.cos(a) - lateral*Math.sin(a)
      const y = north + i/10*Math.sin(a) + lateral*Math.cos(a)
      assert.ok(world.clear(x,y), 'shore path at '+x+','+y)
    }
  }
})
