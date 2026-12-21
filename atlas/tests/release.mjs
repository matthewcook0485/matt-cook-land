// Validate the entire static payload, including files not reached on a QA route.
import assert from 'node:assert/strict'
import { readFileSync, lstatSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { cell, descriptor, level, navigation } from '../engine/contract.js'
import { Navigation } from '../game/navigation.js'
import { Horizon } from '../engine/horizon.js'
const dir = resolve(process.argv[2] || fileURLToPath(new URL('../dist/', import.meta.url)))
const read = (name) => readFileSync(resolve(dir, name))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const release = JSON.parse(read('release.json'))
assert.equal(release.schema, 'atlas.release/1')
assert.equal(release.pilot, false)
assert.equal(release.blender, '5.3.1')
assert.equal(release.content, hash(JSON.stringify(release.files)))
const entry = [
  'index.html',
  'game.css',
  'game.js',
  'worker.js',
  'levels.json',
  'credits.html',
  'cdla.txt',
  'BABYLON.txt',
]
const expected = new Set(entry)
const disk = readdirSync(dir, { recursive: true }).filter((path) => path !== 'assets')
assert(lstatSync(resolve(dir, 'assets')).isDirectory())
assert.deepEqual(new Set(disk), new Set(['release.json', ...Object.keys(release.files)]))
let bytes = 0
for (const file of disk) {
  assert(lstatSync(resolve(dir, file)).isFile())
  if (file === 'release.json') continue
  if (!expected.has(file)) assert.match(file, /^assets\/[0-9a-f]{24}\.(geo|sun|glb|webp|ground|pack)$/)
  const b = read(file)
  bytes += b.length
  assert.equal(hash(b), release.files[file], file)
}
function verify(record) {
  const { file, bytes, sha256 } = descriptor(record)
  assert.equal(release.files[file], sha256)
  assert.equal(lstatSync(resolve(dir, file)).size, bytes)
  assert.equal(file.substring(7, 31), sha256.substring(0, 24))
  expected.add(file)
}
const parse = (asset) => JSON.parse(gunzipSync(read(asset.file), { maxOutputLength: 36e6 }))
const cities = JSON.parse(read('levels.json'))
assert.equal(cities[0].id, 'canton')
assert(cities.some((c) => c.id === 'harbor'))
assert.equal(new Set(cities.map((c) => c.id)).size, cities.length)
for (const city of cities) {
  verify(city)
  const pack = level(parse(city), city.id)
  const ground = new Int16Array(Uint8Array.from(read(pack.ground.file)).buffer)
  const nav = navigation(parse(pack.nav), ground, pack)
  const world = new Navigation(nav, ground)
  const entities = parse(pack.entities)
  assert.deepEqual(
    entities.streets,
    nav.roads.map((r) => r.id),
  )
  if (city.id === 'canton') assert.equal(Object.keys(entities.outlines).length, 7915)
  const field = new Horizon(pack.tile)
  field.prepare(world)
  for (const src of [
    pack.nav,
    pack.avatar,
    pack.leaf,
    pack.entities,
    pack.ground,
    ...pack.details,
    ...Object.values(pack.models),
    ...Object.values(pack.special),
    ...Object.values(pack.surfaces),
  ])
    verify(src)
  for (const tile of Object.values(pack.tiles))
    for (const item of Object.values(tile)) if (item?.file) verify(item)
  for (const { pose, name } of nav.spawns) {
    const [x, y] = pose
    assert(pack.tiles[cell(pack, x, y)], 'No cell at ' + name)
    assert(world.clear(x, y), 'Obstructed ' + name)
    assert(Number.isFinite(world.floor(x, y)))
  }
  console.log(city.title, nav.spawns.length, 'stops', Object.keys(pack.tiles).length, 'tiles', city.sha256)
}
assert.deepEqual(expected, new Set(Object.keys(release.files)))
console.log(release.content, expected.size, 'verified files', bytes, 'bytes')
