import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { descriptor, fetchAsset, level } from '../engine/contract.js'
import { plan, Stream } from '../engine/stream.js'
import { Horizon } from '../engine/horizon.js'

const sample = Buffer.from('local')
const asset = {
  file: 'assets/example.pack',
  bytes: sample.length,
  sha256: createHash('sha256').update(sample).digest('hex'),
}
const reach = { far: 250, mid: 105, near: 63, limit: 65536 }
const pack = {
  tile: 240,
  models: { ash: asset },
  special: { car: asset, cockpit: asset, shell: asset },
  tiles: {},
}
for (let i = -4; i < 5; i++) {
  pack.tiles[i + '_0'] = {
    bounds: [i * 240 - 120, -120, i * 240 + 120, 120],
    far: asset,
    mid: { ...asset, instances: { ash: 3 } },
    near: asset,
    canopy: asset,
  }
}
const west = { x: 0, y: 0, yaw: -Math.PI / 2, speed: 24 }

test('Prefetch approaching neighborhoods and avoid duplicate canopy', () => {
  const work = plan(pack, west, reach, false)
  assert.equal(work[0].key, '0_0/far')
  const set = new Set(work.map((t) => t.key))
  assert.equal(work.length, set.size)
  assert(set.has('-1_0/near'))
  assert(!set.has('1_0/near'))
  assert(!set.has('-1_0/canopy'))
  assert(set.has('1_0/canopy'))
  assert(set.has('model/ash'))
  assert(!set.has('base/shell'))
  assert(plan(pack, west, reach, true).some((t) => t.key === 'base/shell'))
})

test('Direction change cancels work and stale responses stay discarded', () => {
  const stream = Object.create(Stream.prototype)
  const messages = []
  Object.assign(stream, {
    pack,
    worker: { postMessage: (m) => messages.push(m), terminate() {} },
    event() {},
    jobs: new Map(),
    live: new Map(),
    fail: new Map(),
    pending: [],
    seq: 0,
    bytes: 0,
  })
  assert.equal(stream.update(west, reach, false), false)
  const old = [...stream.jobs.keys()].filter((seq) => stream.jobs.get(seq).tile !== 'model')
  assert.equal(stream.jobs.size, 5)
  assert(old.length >= 3)
  stream.update({ ...west, x: 940 }, reach, false)
  for (const seq of old) {
    assert(messages.some((m) => m.seq === seq && !m.asset))
    stream.receive({ seq, data: {} })
  }
  assert.equal(stream.pending.length, 0)
  stream.dispose()
  assert.equal(stream.jobs.size, 0)
})

test('Reject path escapes and tampered assets before upload', async (t) => {
  for (const file of [
    '../private',
    '/etc/passwd',
    'data:image/png',
    'https://origin/path',
    'a/%2e%2e/b',
    '*',
  ])
    assert.throws(() => descriptor({ ...asset, file }))
  assert.throws(() => level({ schema: 'unknown' }, 'canton'))
  t.mock.method(globalThis, 'fetch', async () => new Response(sample))
  assert.deepEqual(Buffer.from(await fetchAsset(asset)), sample)
  await assert.rejects(fetchAsset({ ...asset, bytes: 4 }), /Length mismatch/)
  await assert.rejects(fetchAsset({ ...asset, sha256: 'a'.repeat(64) }), /Digest mismatch/)
})

test('Skyline cache keys include the level and view distance', () => {
  const view = new Horizon()
  const world = {
    data: { grid: { width: 5, step: 20, scale: 0.01, west: -40, north: 40 } },
    heights: new Int16Array(25),
  }
  const point = { x: 0, y: 2, z: 0 }
  assert(view.update(world, point, 250))
  assert(!view.update(world, point, 250))
  assert(view.update({ ...world }, point, 250))
  assert(view.update(world, point, 415))
  assert.throws(() => view.prepare({ data: { ...world.data, horizon: 'bad' } }))
})

test('A failed request backs off, reports after three attempts and clears on success', () => {
  const reports = []
  const stream = Object.create(Stream.prototype)
  const job = { tile: '0_0', part: 'far', key: '0_0/far' }
  Object.assign(stream, {
    tile: '0_0',
    jobs: new Map(),
    fail: new Map(),
    pending: [],
    order: [],
    report: (...args) => reports.push(args),
  })
  for (let seq = 1; seq <= 3; seq++) {
    stream.jobs.set(seq, job)
    stream.receive({ seq, error: 'Length mismatch' })
    assert(stream.fail.get(job.key).until > performance.now())
  }
  assert.equal(reports.length, 1)
  assert.equal(reports[0][1], true)
  stream.jobs.set(4, job)
  stream.receive({ seq: 4, data: {} })
  assert(!stream.fail.has(job.key))
  assert.equal(stream.pending.length, 1)
})
