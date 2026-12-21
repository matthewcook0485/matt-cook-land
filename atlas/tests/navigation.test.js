import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Navigation, Traveler } from '../game/navigation.js'
import { cantonNav, fixtureNav } from '../game/nav-build.mjs'
import { soundField } from '../game/sound.js'

const json = name => JSON.parse(readFileSync(new URL('../../cities/canton/' + name + '.json', import.meta.url)))
const terrain = heights => new Int16Array(heights.buffer, heights.byteOffset, heights.byteLength / 2)
const make = ({ nav, heights }) => new Navigation(nav, terrain(heights))
const { nav, heights } = cantonNav()
const canton = make({ nav, heights })
const aurora = make(fixtureNav())

test('Canton navigation has coherent terrain, streets, static collision and named landmarks', () => {
  assert.equal(createHash('sha256').update(heights).digest('hex'), 'c4c870f30e17534d456f534b4ac7fcd3c8845949362d3469aefac49beca722d2')
  assert.equal(nav.buildings.length, 7915)
  assert.equal(nav.roads.length, json('land').roads.length)
  assert.equal(nav.roads.find(r => r.id === '15574469-0-0').w, 1.68)
  assert.equal(nav.city.length, 2)
  assert.ok(nav.spawns.some(s => s.id === 'lake-breeze-drive'))
  assert.ok(nav.spawns.every(s => canton.clear(s.pose[0], s.pose[1])))
  assert.equal(canton.stems.length / 3, 132322)
  assert.equal(canton.floor(1.7, 4.2), nav.decks[0].z)
  let tested = 0
  for (let j = 0; j < canton.stems.length; j += 3) {
    const x = canton.stems[j] / 10, y = canton.stems[j + 1] / 10
    if (j % 90) continue
    assert.equal(canton.clear(x, y), false)
    tested++
  }
  assert.ok(tested > 4000)
})

test('Elevation follows both terrain triangles including exact outer vertices', () => {
  const level = fixtureNav()
  level.nav.grid.width = 2
  level.heights = Buffer.from([0, 0, 100, 0, 200, 0, 232, 3])
  const world = make(level)
  assert.equal(world.elevation(-100, 100), 0)
  assert.equal(world.elevation(-95, 95), .75)
  assert.equal(world.elevation(-85, 85), 5.75)
  assert.equal(world.elevation(-80, 80), 10)
  assert.equal(world.elevation(-40, 40), 10)
})

test('Park centerlines, downtown walks and library sidewalk are clear at 10 cm intervals', () => {
  const routes = {
    ...json('parks').routes, wallace: json('landmarks').wallace, square: json('square-walk'),
    west: [[-11.5, -13.5], [-11.5, -73], [-65, -73]], memorial: [[-.6, -36], [-.6, -6]],
    sidewalk: json('library-route').sidewalk,
  }
  assert.equal(Object.keys(routes).length, 22)
  let count = 0
  for (const [label, points] of Object.entries(routes)) {
    for (let i = 1; i < points.length; i++) {
      const [a,b] = points[i - 1], dx = points[i][0] - a, dy = points[i][1] - b
      const length = Math.ceil(Math.hypot(dx, dy) * 10)
      for (let step = 0; step <= length; step++) {
        const fraction = step / (length || 1), x = a + dx * fraction, y = b + dy * fraction
        assert.ok(canton.clear(x, y), label + ' at ' + x + ', ' + y)
        count++
      }
    }
  }
  assert.ok(count > 10000)
})

test('Normal controls reach the west residential block across two boundaries without tunneling', () => {
  for (const step of [1 / 60, .05, .12, .2]) {
    const p = new Traveler(canton)
    assert.ok(p.goto([-11.5, -13.5, Math.PI]))
    const until = (condition, fast) => {
      for (let t = 0; !condition() && t < 25; t += step) {
        p.step(step, { move: 1, fast })
        assert.ok(p.driving ? canton.driveClear(p.x,p.y,p.yaw) : canton.clear(p.x,p.y))
      }
      assert.ok(condition(), 'stalled at ' + p.x + ', ' + p.y)
    }
    until(() => p.y < -72.7, true)
    p.step(.2)
    p.yaw += 1.57
    until(() => p.x < -63, true)
    assert.ok(p.drive())
    until(() => p.x < -425, false)
    assert.equal(p.speed, 24)
    for (let i = 0; i < 7; i++) p.step(.2, { fast: true })
    assert.equal(p.speed, 0)
    assert.ok(p.drive())
    assert.equal(p.driving, false)
  }
})

test('Barriers, shoreline and outer edge block travel. Map relocation does not corrupt the last valid pose', () => {
  const p = new Traveler(aurora)
  assert.ok(aurora.clear(-12, -25))
  assert.equal(aurora.clear(-12.8, -25), false)
  assert.equal(aurora.clear(-25, -25), false)
  assert.equal(aurora.clear(40.1, 0), false)
  assert.ok(aurora.clear(38, 0))
  assert.equal(aurora.clear(39.55, 0), false)
  assert.equal(aurora.clear(0, 98), false)
  assert.ok(p.goto([-25, -25, -.45]))
  assert.ok(aurora.clear(p.x, p.y))
  const here = [p.x, p.y, p.yaw]
  assert.equal(p.goto([Infinity, 0, 0]), false)
  assert.equal(p.goto([500, 0, 0]), false)
  assert.deepEqual([p.x, p.y, p.yaw], here)
  // A 2 cm wall at highway speed must be impassable even on long frames.
  const level = fixtureNav()
  level.nav.obstacles.push([[-8, 42], [8, 42], [8,42.02], [-8,42.02]])
  const driver = new Traveler(make(level))
  assert.ok(driver.drive())
  for (let i = 0; i < 65; i++) driver.step(.2, { move: 1 })
  assert.ok(driver.y > 39 && driver.y < 40)
  assert.ok(driver.world.driveClear(driver.x, driver.y, driver.yaw))
})

test('Malformed data and mismatched grids rejected before play', () => {
  for (const corrupt of [
    n => n.version++, n => n.spawns.push(n.spawns[0]), n => n.stems = 'AAAA',
    n => n.buildings[0].p[1][0] = Infinity, n => n.grid.width++, n => n.decks.push({}),
    n => n.roads[1].w = -1, n => n.sound[0].type = 'other', n => n.obstacles.push([[0,0]]),
    n => n.start = [3, NaN, 0],
  ]) {
    const level = fixtureNav()
    corrupt(level.nav)
    assert.throws(() => make(level))
  }
})

test('Sound depends on distance, facing and active city', () => {
  const field = (x, yaw) => soundField(aurora.data.sound, x, 0, yaw)
  assert.ok(field(34, 0).water.level > field(0, 0).water.level)
  assert.ok(field(0, 0).water.pan > .9)
  assert.ok(field(0, Math.PI).water.pan < -.9)
  assert.equal(field(-50, 0).water, undefined)
  assert.equal(soundField(canton.data.sound, 0, 0, 0).water, undefined)
  assert.ok(soundField(canton.data.sound, 4698, 2103, 0).water)
})
