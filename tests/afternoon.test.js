import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync as read } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { World } from '../src/world.js'
import { Horizon } from '../src/horizon.js'
import { surfaceData } from '../src/surface.js'

const pkg = JSON.parse(gunzipSync(read('dist/city.mcl')))
const world = new World(pkg, new Int16Array(read('dist/land.bin').buffer))
const parks = JSON.parse(read('cities/canton/parks.json'))

test('19 public space treatments keep park routes clear of fixtures', () => {
  assert.equal(Object.keys(parks.parks).length, 19)
  assert.equal(parks.parks['Jones Park'].baskets, 12)
  const fixtures = Object.values(parks.parks).reduce((n, p) => n + (p.bench || 0) + (p.lamp || 0), 0)
  assert.equal(fixtures, parks.obstacles.length)
  const shipped = new Set(pkg.obstacles.map(p => JSON.stringify(p)))
  for (const p of parks.obstacles) assert.ok(shipped.has(JSON.stringify(p)))
  const routes = {
    ...parks.routes,
    'Wallace track': JSON.parse(read('cities/canton/landmarks.json')).wallace,
    'Jones west lawn to Elm': [[-11.5, -13.5], [-11.5, -73], [-65, -73]],
    'Jones west of memorial': [[-0.6, -36], [-0.6, -6]],
  }
  assert.equal(Object.keys(routes).length, 20)
  for (const [name, route] of Object.entries(routes)) {
    for (let i = 1; i < route.length; ++i) {
      const [x, y] = route[i-1], [u, v] = route[i]
      const count = Math.ceil(10 * Math.hypot(u-x, v-y))
      for (let j = 0; j <= count; ++j) {
        const a = x+(u-x)*j/count, b = y+(v-y)*j/count
        assert.ok(world.clear(a, b), name+' blocked at '+a+', '+b)
      }
    }
  }
})

test('repeatable material input preserves separate grain, weathering and sparse crack channels', () => {
  const pixels = surfaceData()
  assert.equal(pixels.length, 512*512*4)
  assert.deepEqual(pixels, surfaceData())
  const count = [0,0,0,0]
  for (let i=0; i<pixels.length; i++) if (pixels[i] > 90) count[i%4]++
  assert.ok(count[2] > 50 && count[2] < count[3] / 10)
  for (const i of [0,1,3]) assert.ok(count[i] > 120000 && count[i] < 260000)
})

test('distant canopy and roof samples cache across short steps, and move with the player', () => {
  assert.equal(pkg.tile, 240)
  const grid = Buffer.from(pkg.skyline, 'base64')
  assert.equal(grid.length, ((pkg.grid.width-1)*2)**2)
  assert.ok(grid.some(v => v > 127) && grid.some(v => v && v <= 127))
  const sky = new Horizon()
  assert.equal(sky.update({pkg:{}}, { x: 0, y: 3, z: 0 }), false)
  assert.ok(sky.update(world, { x: 0, y: 3, z: 0 }))
  const atPark = sky.bytes.slice()
  assert.equal(atPark.length, 4*sky.width)
  assert.equal(sky.update(world, { x: 1, y: 3, z: 1 }), false)
  assert.ok(sky.update(world, { x: 4653, y: -7, z: -1950 }))
  assert.notDeepEqual(sky.bytes, atPark)
})
