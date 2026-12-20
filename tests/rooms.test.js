import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { World, Player } from '../src/world.js'

const here = new URL('../cities/canton/', import.meta.url)
const read = name => JSON.parse(readFileSync(new URL(name + '.json', here)))
const rooms = read('rooms')
const audit = read('interior-audit')
const stops = read('stops')
const land = read('land')
const square = read('square')
const buildings = [...read('buildings'), ...read('additions')]
const world = new World({
  ...read('city'), rooms, stops, buildings,
  obstacles: [square, read('landmarks'), read('life-obstacles')].flatMap(o => o.obstacles || []),
  roads: land.roads, water: land.water, hull: read('habitat').hull, decks: square.decks,
  grid: land.terrain,
}, new Int16Array(readFileSync(new URL('land.bin', here)).buffer))

test('All six historical visits are closed and each decision is documented', () => {
  assert.equal(audit.defaultDecision, 'closed')
  assert.deepEqual(rooms, [])
  assert.equal(audit.rooms.length, 6)
  assert.equal(new Set(audit.rooms.map(r => r.id)).size, 6)
  assert.equal(audit.rooms.reduce((n,r) => n+r.legacyEntrances, 0), 9)
  for (const r of audit.rooms) {
    assert.equal(r.decision, 'closed')
    assert.equal(r.eligible, false)
    assert.equal(r.release, false)
    assert.ok(r.confidence && r.blocker && r.nextAction && r.ownership && r.access && r.rights)
    assert.ok(r.citations.length && r.citations.every(c => c.url.startsWith('https://') && c.supports))
  }
  assert.equal(audit.rooms.find(r => r.id === 'parlin').outlineId, 1642)
  assert.equal(audit.separatePilot.outlineId, 3227)
  assert.equal(audit.separatePilot.inLegacyDenominator, false)
})

test('The car and cockpit remain separate from the excluded room assets', () => {
  const files = readdirSync(new URL('scenes/', here))
  assert.deepEqual(files.filter(f => /^rooms_.*\.blend$/.test(f)).sort(), [
    'rooms_car.blend', 'rooms_cockpit.blend',
  ])
  assert.equal(existsSync(new URL('../../proof/rooms_cup.blend', here)), false)
})

test('The six retired visits and present-day library have exterior stops without indoor data', () => {
  assert.equal(new Set(stops.map(s => s.id)).size, stops.length)
  const player = new Player(world)
  for (const record of [...audit.rooms, { id: 'library', outlineId: audit.separatePilot.outlineId }]) {
    const stop = stops.find(s => s.id === record.id)
    assert.ok(stop, record.id)
    assert.equal(stop.outlineId, record.outlineId)
    assert.ok(buildings.some(b => b.id === stop.outlineId))
    if (stop.id !== 'library') assert.deepEqual(stop.door, stop.pose)
    assert.equal(stop.pose.length, 3)
    assert.ok(stop.pose.every(Number.isFinite))
    for (const key of ['inside','exit','spots','collision','doors','room']) assert.ok(!(key in stop))
    const [x, y, angle] = stop.pose
    for (let i = 0; i <= 30; i++) {
      assert.ok(world.clear(x-i*.1*Math.sin(angle), y-i*.1*Math.cos(angle), .28), stop.id)
    }
    assert.ok(player.go(stop.pose))
    assert.deepEqual([player.x, player.y], [x, y])
    assert.ok(!player.room)
    assert.ok(!player.action()?.room, stop.id)
    assert.equal(player.action()?.stop?.id, stop.id)
    assert.equal(player.go(stop.pose, { id: stop.id }), false)
    assert.ok(!player.room)
  }
})

const cityFile = new URL('../../dist/city.mcl', here)
test('A built Canton package contains no held interior geometry or navigation', {
  skip: !existsSync(cityFile),
}, () => {
  const city = JSON.parse(gunzipSync(readFileSync(cityFile)))
  if (city.id !== 'canton') return
  assert.deepEqual(city.rooms ?? [], [])
  assert.ok(!Object.keys(city.chunks).some(name => name.startsWith('room_')))
  assert.ok(!readdirSync(new URL('./chunks/', cityFile)).some(file => file.startsWith('room_')))
})
