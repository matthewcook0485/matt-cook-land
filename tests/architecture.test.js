import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { World } from '../src/world.js'

const read = name => JSON.parse(readFileSync('cities/canton/' + name + '.json'))
const models = [...read('buildings'), ...read('additions')]
const report = JSON.parse(readFileSync('docs/v22/architecture.json'))
const rows = readFileSync('docs/v22/outlines.csv', 'utf8').trimEnd().split('\n')
const header = rows.shift().split(',')
const ledger = new Map(rows.map(line => {
  const values = line.split(',')
  assert.equal(values.length, header.length)
  return [values[0], Object.fromEntries(header.map((key, i) => [key, values[i]]))]
}))
const stoops = read('stoops')
const pkg = existsSync('dist/city.mcl') && JSON.parse(gunzipSync(readFileSync('dist/city.mcl')))
const built = pkg && pkg.id === 'canton' && !pkg.proof
const key = p => JSON.stringify(p)

test('each outline has one measured scene record, an art decision and a stream tile', () => {
  assert.equal(models.length, 7915)
  assert.equal(report.total, models.length)
  assert.equal(ledger.size, rows.length)
  assert.equal(ledger.size, report.total)
  assert.deepEqual(report.exceptions, [])
  assert.deepEqual(report.openStructures, [29, 791, 3782, 4616])
  const counts = { layers: {}, designUses: {}, decisions: {} }
  const treatments = new Map(read('trade').decisions.map(r => [r.outline, r.treatment]))
  let triangles = 0, adjusted = 0, trade = 0
  for (const model of models) {
    const row = ledger.get(String(model.id))
    assert.ok(row?.reason && row.design && row.layer, model.id)
    assert.equal(+row.ledger_h_m, model.h)
    if (row.layer === 'buildings') {
      assert.ok(+row.design_eave_m > 2)
      adjusted += Math.abs(+row.design_eave_m - model.h) > .001
    }
    for (const [field, value] of Object.entries({
      layers: row.layer, designUses: row.design, decisions: row.decision,
    })) {
      counts[field][value] = (counts[field][value] || 0) + 1
    }
    triangles += +row.triangles
    assert.ok(+row.triangles >= 36)
    assert.ok(row.materials.split(' ').length >= 3)
    if (!report.openStructures.includes(model.id)) assert.match(row.materials, /glass/i)
    assert.equal(row.trade, treatments.get(model.id) ?? '')
    if (row.trade) trade++
    if (built) {
      const tile = pkg.chunks[pkg.outlines[model.id]]
      assert.ok(tile, model.id)
      if (row.layer === 'buildings' || row.layer === 'dedicated district designs') {
        assert.ok(tile.scenes.some(s => s.startsWith('buildings_')), model.id)
      } else if (row.layer === 'redcrest') {
        assert.ok(pkg.details.some(a => a.id === '1946' && a.triangles === +row.triangles))
      } else {
        assert.ok(tile.scenes.includes(row.layer), model.id)
      }
    }
  }
  assert.equal(adjusted, report.adjustedDistrictEaves)
  assert.equal(triangles, report.trianglesIncludingTrade)
  assert.equal(trade, report.tradeCompanions)
  for (const [name, value] of Object.entries(counts)) assert.deepEqual(value, report[name])
})

test('porches stay solid and leave every road centerline and map spawn clear', () => {
  const { roads } = read('land')
  const { obstacles, outlines } = stoops
  assert.equal(outlines.length, obstacles.length)
  assert.equal(report.stoopObstacles, obstacles.length)
  assert.equal(report.stoopOutlines, new Set(outlines).size)
  const world = new World({
    roads, obstacles, water: [], buildings: [], hull: { center: [0, 0, 0], deck_radius: 9500 },
  })
  const published = built && new Set(pkg.obstacles.map(key))
  assert.equal(new Set(obstacles.map(key)).size, obstacles.length)
  const counts = new Map()
  for (const [i, p] of obstacles.entries()) {
    const id = String(outlines[i])
    assert.equal(ledger.get(id).layer, 'buildings')
    assert.equal(p.length, 4)
    if (built) assert.ok(published.has(key(p)), id)
    const [x, y] = p.reduce(([x, y], [u, v]) => [x + u / 4, y + v / 4], [0, 0])
    assert.equal(world.clear(x, y), false, id)
    counts.set(id, (counts.get(id) || 0) + 1)
  }
  for (const [id, row] of ledger) assert.equal(+row.stoop_obstacles, counts.get(id) || 0)
  for (const { pose, name } of [...read('city').spawns, ...read('landmarks').spawns, ...read('stops')]) {
    assert.ok(world.clear(pose[0], pose[1]), name)
  }
  for (const { a, b, yaw, road } of world.all) {
    const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1])))
    for (let k = 0; k <= n; k++) {
      const x = a[0] + (b[0] - a[0]) * k / n
      const y = a[1] + (b[1] - a[1]) * k / n
      if (!world.driveClear(x, y, yaw)) assert.fail(road.id + ' at ' + [x, y])
    }
  }
})
