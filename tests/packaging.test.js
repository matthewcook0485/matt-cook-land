import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { World, Player } from '../src/world.js'
const read = (path) => readFileSync('dist/' + path)
const sha = (data) => createHash('sha256').update(data).digest('hex')
const built = existsSync('dist/release.json') && !JSON.parse(read('release.json')).proof

test(
  'release describes each emitted artifact, including every source outline and placement',
  { skip: !built },
  () => {
    const r = JSON.parse(read('release.json'))
    for (const [file, digest] of Object.entries(r.files)) assert.equal(sha(read(file)), digest, file)
    const city = JSON.parse(gunzipSync(read('city.mcl')))
    assert.equal(city.version, r.version)
    const templates = Object.keys(city.chunks).filter((k) => k.startsWith('model_'))
    const scenes = new Set()
    let total = 0,
      instances = 0
    for (const [key, tile] of Object.entries(city.chunks)) {
      const bytes = read('chunks/' + tile.file)
      assert.equal(tile.file, key + '-' + sha(bytes).slice(0, 12) + '.mcl')
      const raw = gunzipSync(bytes)
      const count = Object.values(tile.instances).reduce((a, b) => a + b, 0)
      assert.equal(raw.length, 40 * tile.triangles + 28 * count, key)
      for (const name in tile.instances) assert.ok(templates.includes('model_' + name.replaceAll(' ', '_')))
      for (const file of tile.scenes) scenes.add(file)
      instances += count
      total += tile.triangles
    }
    for (const asset of city.details || []) {
      const bytes = read('chunks/' + asset.file)
      assert.equal(asset.file,asset.source+'-'+sha(bytes).slice(0,12)+'.glb')
      assert.equal(city.outlines[asset.id],asset.tile)
      assert.ok(city.chunks[asset.tile])
      const info = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString())
      const triangles = info.meshes.flatMap(m => m.primitives)
        .reduce((s,p) => s+info.accessors[p.indices].count/3,0)
      assert.equal(triangles,asset.triangles)
      assert.ok([...info.buffers,...info.images].every(a => !a.uri))
      if(asset.id==='1946') {
        assert.equal(triangles,4465)
        assert.equal(info.images.length,6)
        assert.equal(info.meshes.length,1)
      }
      scenes.add(asset.source)
    }
    assert.ok(total > 0 && instances > 0)
    assert.equal(city.buildings.length, Object.keys(city.outlines).length)
    for (const b of city.buildings) assert.ok(city.chunks[city.outlines[b.id]], b.id)
    if (city.id === 'canton') {
      assert.deepEqual(
        [...scenes].sort(),
        readdirSync('cities/canton/scenes')
          .filter((f) => f.endsWith('.blend'))
          .map((f) => f.slice(0, -6))
          .sort(),
      )
      assert.equal(instances, 132590)
      const { active, reserved } = JSON.parse(readFileSync('cities/canton/replacements.json'))
      assert.equal(city.details.length, active.filter(a => a.format !== 'mcl').length)
      for (const a of active) {
        const tile = city.chunks[city.outlines[a.outline]]
        assert.ok(tile)
        if (a.format === 'mcl') assert.ok(tile.scenes.includes(a.source))
        else assert.ok(city.details.some(d => d.id === String(a.outline) && d.source === a.source))
      }
      assert.equal(city.details.filter(a => a.id === '1946').length, 1)
      for (const r of reserved) if (r.outline) {
        assert.ok(city.outlines[r.outline])
        assert.ok(!city.details.some(a => a.id === String(r.outline)))
      }
      assert.equal(city.edits.length, 1)
      assert.equal(city.edits[0].tile, city.outlines[2678])
      assert.equal(city.edits[0].triangles, 136)
      const sign = city.edits[0]
      const block = gunzipSync(read('chunks/' + city.chunks[sign.tile].file))
      assert.equal(sha(block.subarray(sign.offset, sign.offset + 40 * sign.triangles)), sign.digest)
      assert.equal(city.buildings.filter(b => typeof b.id === 'number').length, 7909)
      const extra = JSON.parse(readFileSync('cities/canton/additions.json'))
      assert.deepEqual(city.buildings.filter(b => typeof b.id === 'string').map(b => b.id), extra.map(b => b.id))
      assert.equal(extra.length, 6)
    }
  },
)
test('Every map location is clear in the shipped package without a mesh loader', { skip: !built }, () => {
  const pkg = JSON.parse(gunzipSync(read('city.mcl')))
  const world = new World(pkg, new Int16Array(read('land.bin').buffer))
  const p = new Player(world)
  for (const s of pkg.spawns) {
    assert.ok(p.go(s.pose), s.name)
    assert.deepEqual([p.x, p.y], s.pose.slice(0, 2))
    assert.ok(pkg.chunks[[p.x, p.y].map((v) => Math.floor(v / pkg.tile + 0.5)).join('_')], s.name)
  }
})

test('school entry is reachable between the persistent canopy piers', { skip: !built }, () => {
  const pkg = JSON.parse(gunzipSync(read('city.mcl')))
  if (pkg.id !== 'canton') return
  const world = new World(pkg, new Int16Array(read('land.bin').buffer))
  const school = JSON.parse(readFileSync('cities/canton/replacements.json')).active.find(a => a.outline === 1614)
  assert.equal(school.obstacles.length, 4)
  for (const ring of school.obstacles) {
    const [x,y] = ring.reduce(([a,b],[x,y]) => [a + x / 4, b + y / 4], [0,0])
    assert.equal(world.clear(x,y,.3), false)
  }
  const [x,y] = pkg.spawns.find(a => a.name === 'Canton High School').pose
  for(let n=0;n<=50;n++) assert.ok(world.clear(x+(32.59-x)*n/50, y+(1338.47-y)*n/50, .3))
  assert.equal(world.clear(33.2,1341,.3), false)
  assert.equal(pkg.outlines[1614], '0_6')
})
