import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { World, heading } from '../src/world.js'

const source = (key) => JSON.parse(readFileSync('cities/canton/' + key + '.json'))
const trade = source('trade')
const buildings = source('buildings')
const { roads, water } = source('land')
const { hull } = source('habitat')
const release = existsSync('dist/release.json') && JSON.parse(readFileSync('dist/release.json'))
const built = release?.city === 'canton' && !release.proof
const pkg = built && JSON.parse(gunzipSync(readFileSync('dist/city.mcl')))
const world = new World(pkg || { buildings, roads, water, hull, obstacles: trade.obstacles })

test('trade treatments use one existing outline and keep the fictional ledger separate', () => {
  const decisions = new Map(trade.decisions.map((r) => [r.outline, r]))
  assert.equal(decisions.size, trade.decisions.length)
  const revised = new Set(source('frontages').records.map((r) => r.outline))
  const sourceIDs = new Map(buildings.map((b) => [b.id, b]))
  assert.deepEqual(Object.entries(trade.counts).sort(),
    Object.entries(Object.groupBy(trade.decisions, (r) => r.treatment))
      .map(([k, values]) => [k, values.length]).sort())
  assert.equal(new Set(Object.values(trade.names)).size, Object.keys(trade.names).length)
  assert.equal(trade.names[5157], 'SUNSPUR')
  assert.equal(trade.names[966], 'ORBIT TOOL')
  assert.equal(trade.elmFascias.length, 3)
  assert.equal(trade.fultonFascias.length, 4)
  assert.equal(trade.names[2678], undefined)
  for (const [id, row] of decisions) {
    const b = sourceIDs.get(id)
    assert.ok(b && !revised.has(id) && !b.clearance && !b.facade, id)
    if (!b.name) assert.ok(trade.names[id] || row.treatment === 'numbered depot')
    if (b.name && id !== 5157) assert.equal(trade.names[id], undefined)
    if (built) {
      const entry = pkg.buildings.find((o) => o.id === id)
      assert.ok(entry && pkg.outlines[id])
      assert.equal(entry.fictional, trade.names[id] ? true : undefined)
      assert.equal(entry.name, trade.names[id] || b.name)
    }
  }
})

test('Sunspur obstacles persist before tile loading, with the walk and northbound order lane clear', () => {
  for (const [x,y] of Object.values(trade.poses)) assert.ok(world.clear(x,y))
  for (const p of trade.obstacles) {
    if (built) assert.ok(pkg.obstacles.some((o) => JSON.stringify(o) === JSON.stringify(p)))
    const [x,y] = p.reduce(([u,v],[a,b]) => [u+a/p.length,v+b/p.length],[0,0])
    assert.equal(world.clear(x,y,.1), false)
    const road = world.road(x,y,true)
    assert.ok(road.d > road.road.w + .4)
  }
  // Witness a car-sized corridor from North Main to East Sycamore at 20 cm spacing.
  const route = [[-17.5,1068],[18,1068],[22,1066],[25,1061],[27,1057],[31,1055],
    [54,1055],[59,1056],[61.46,1060],[61.46,1088],[62.8,1096],[62.8,1107]]
  for (const [i,b] of route.entries()) {
    if (!i) continue
    const a = route[i-1], yaw = heading(a,b)
    const n = Math.ceil(5*Math.hypot(b[0]-a[0],b[1]-a[1]))
    for (let k=0;k<=n;k++) {
      const [x,y]=a.map((v,j) => v+(b[j]-v)*k/n)
      assert.ok(world.driveClear(x,y,yaw), 'Order lane blocked at ' + [x,y])
    }
  }
  for (let x=26;x<=42.5;x+=.1) assert.ok(world.clear(x,1077))
  assert.equal(world.clear(44,1077), false)
})

test('shop and depot elevations have dry approaches, including the landward side at Cypress', () => {
  const full = new Set(['striped canvas', 'canvas', 'flat canopy', 'shop cornice',
    'works and loading', 'numbered depot', 'burger drive-in'])
  let checked = 0
  for (const row of trade.decisions) {
    if (!full.has(row.treatment)) continue
    const b = world.pkg.buildings.find((o) => o.id === row.outline)
    // At #4716 the east face is on the mapped pond. Use the west loading door.
    const j = row.outline === 4716 ? 7 : b.front
    const [x,y] = b.p[j], [u,v] = b.p[(j+1)%b.p.length]
    const w = Math.hypot(u-x,v-y)
    for (const d of [.68,1,1.5,2,3]) {
      assert.ok(world.clear((x+u)/2+(v-y)*d/w,(y+v)/2-(u-x)*d/w), row.outline + ' at ' + d + 'm')
    }
    checked++
  }
  assert.equal(checked,342)
})
