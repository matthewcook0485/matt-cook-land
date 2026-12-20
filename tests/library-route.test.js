import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Player, World, projection } from '../src/world.js'
import { replay, walk } from '../src/route.js'
import route from '../cities/canton/library-route.json' with { type: 'json' }

// Deliberately no scene, visual chunks, loader or request cache. The complete
// collision set includes the accepted replacement properties and their grounds.
const file = (name) => readFileSync(new URL('../cities/canton/' + name, import.meta.url))
const read = (name) => JSON.parse(file(name + '.json'))
const { roads, water, terrain: grid } = read('land')
const { hull } = read('habitat')
const { decks } = read('square')
const layers = ['square', 'life-obstacles', 'landmarks', 'yards', 'access'].map(read)
const obstacles = [...layers, ...read('replacements').active].flatMap((layer) => layer.obstacles || [])
const buildings = read('buildings').concat(read('additions'))
const city = read('city')
const pkg = { roads, water, grid, hull, buildings, obstacles, decks, start: city.start, stops: read('stops'), rooms: [] }
const bytes = file('land.bin')
const heights = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2)
const world = new World(pkg, heights)
const tile = (p) => [p.x, p.y].map((n) => Math.floor(n / 240 + 0.5)).join('_')
const libraryRoad = roads.find((r) => r.id === route.road)
const seam = read('library-seam')

function checkSidewalk(p) {
  const { road, d, p: center } = world.road(p.x, p.y)
  assert.equal(road.id, route.road)
  assert.ok(p.y > center[1], 'use the north sidewalk')
  // The street runs west to east. Left walk offset in decimetres from the curb.
  const offset = road.w + road.walk[1] / 10
  assert.ok(Math.abs(d - offset) + 0.28 <= 0.73, 'entire pedestrian collision disc within sidewalk')
  assert.ok(world.clear(p.x, p.y))
}

test('the public sidewalk faces the present library at 205 W Chestnut', () => {
  assert.equal(route.outline, 3227)
  assert.equal(route.address, '205 W Chestnut St')
  assert.equal(String(route.outline), seam.outline_id)
  assert.equal(route.frontage, seam.frontage_id)
  assert.equal(route.road, seam.street_id)
  assert.ok(seam.address.startsWith(route.address))
  assert.deepEqual(seam.street_tiles, route.tiles.slice(-2))
  for (const [x, y] of seam.collision.clear) {
    assert.ok(route.sidewalk.some(([a, b]) => Math.hypot(a - x, b - y) <= seam.tolerance_m))
  }
  assert.equal(libraryRoad.name, 'W Chestnut St')
  const b = buildings.find((b) => b.id === route.outline)
  const a = b.p[b.front], z = b.p[(b.front + 1) % b.p.length]
  const [x, y, yaw] = route.end
  assert.equal(yaw, 0)
  assert.ok(Math.abs((a[0] + z[0]) / 2 - x) < 0.01)
  assert.ok(Math.abs((a[1] + z[1]) / 2 - y - 14.04) < 0.02)
  assert.ok(!world.clear(x, y + 15), 'building remains solid')
  checkSidewalk({ x, y })
})

test('walk, drive west, U-turn and reach the sidewalk without any rendered tiles', () => {
  const p = new Player(world)
  assert.deepEqual(route.start, city.spawns.find((s) => s.name === 'Jones Park').pose)
  const segments = world.all.filter((s) => ['N Main St', 'W Chestnut St'].includes(s.road.name))
  const ticks = { approach: 0, drive: 0, finish: 0 }
  const keys = [tile(p)], crossings = []
  let x = p.x, y = p.y, west = x, walked = 0, driven = 0
  for (const phase of replay(p, route)) {
    ticks[phase]++
    const ds = Math.hypot(p.x - x, p.y - y)
    x = p.x
    y = p.y
    assert.ok(ds < 0.31, 'continuous motion including getting in and out')
    if (tile(p) !== keys.at(-1)) {
      assert.equal(phase, 'drive')
      keys.push(tile(p))
      crossings.push([ticks.drive, p.yaw])
    }
    assert.equal(p.driving, phase === 'drive')
    assert.ok(Number.isFinite(world.floor(x, y)))
    if (p.driving) {
      driven += ds
      west = Math.min(west, x)
      assert.ok(world.driveClear(x, y, p.yaw))
      // Use either street through the junction, even if an alley is closer.
      for (const distance of [-1.3, 0, 1.3]) {
        const u = x + Math.sin(p.yaw) * distance, v = y + Math.cos(p.yaw) * distance
        assert.ok(segments.some(({ a, b, road }) => projection(u, v, a, b).d + 0.96 < road.w),
          'vehicle left pavement at drive tick ' + ticks.drive)
      }
    } else {
      walked += ds
      assert.ok(world.clear(x, y))
    }
  }
  assert.deepEqual(ticks, { approach: 932, drive: 2197, finish: 272 })
  assert.deepEqual(keys, route.tiles)
  assert.deepEqual(keys, ['0_0', '-1_0', '-2_0', '-1_0'])
  assert.deepEqual(crossings.map(([i]) => i), [755, 1556, 2002])
  assert.ok(Math.cos(crossings[1][1] - crossings[2][1]) < -0.995)
  assert.ok(west < -394 && west > -395)
  assert.ok(Math.abs(walked - 46) < 0.1 && Math.abs(driven - 522.13) < 0.1)
  assert.equal(p.speed, 0)
  assert.equal(p.yaw, route.end[2])
  const info = p.action()
  assert.equal(info.stop.id, 'library')
  assert.equal(info.stop.outlineId, route.outline)
  assert.equal(info.stop.address, route.address)
  assert.equal(info.pose, undefined, 'information only, no transition')
  checkSidewalk(p)
})

test('walk east across both curb cuts and the tile boundary on the north sidewalk', () => {
  const p = new Player(world)
  const [first, ...rest] = route.sidewalk
  assert.ok(p.go([...first, Math.PI / 2]))
  assert.equal(tile(p), '-2_0')
  for (const _ of walk(p, rest)) checkSidewalk(p)
  assert.equal(tile(p), '-1_0')
  assert.ok(Math.hypot(p.x - route.end[0], p.y - route.end[1]) < 0.001)
})

test('a blocked crossing fails the replay instead of jumping past the obstruction', () => {
  const wall = [[-121, 72], [-120, 72], [-120, 86], [-121, 86]]
  const blocked = new World({ ...pkg, obstacles: [...obstacles, wall] }, heights)
  const p = new Player(blocked)
  assert.throws(() => Array.from(replay(p, route)), /Drive blocked/)
  assert.equal(tile(p), '0_0')
})
