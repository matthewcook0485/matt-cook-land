import test from 'node:test'
import assert from 'node:assert/strict'
import { View } from '../src/render.js'

function harness() {
  const view = Object.create(View.prototype)
  const log = []
  const chunks = Object.fromEntries(['0_0', '-1_0', '-1_1', '-2_0', 'shell'].map((key) => [key, { key }]))
  Object.assign(view, {
    pkg: { tile: 240, edits: [], chunks },
    loaded: new Map(),
    models: new Map(),
    worker: { postMessage: (r) => log.push(r) },
    pending: new Set(),
    details: new Map(),
    failed: new Map(),
    software: true,
    gpu: { create: () => ({}), release: () => log.push('release') },
    report: () => {},
  })
  return { view, log }
}
test('cold street requests coalesce and eviction releases each attached asset once', () => {
  const { view, log } = harness()
  const p = { x: -324.13, y: 88.298 }
  view.deferKey = '-1_0'
  view.stream(p)
  assert.equal(log.filter((x) => x.key === '-1_0').length, 0)
  view.deferKey = null
  view.reloadKey = '-1_0'
  view.stream(p)
  view.stream(p)
  const calls = log.filter((x) => x.key === '-1_0')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].reload, true)
  view.receive({ key: '-1_0', models: {} })
  view.loaded.get('-1_0').art.set('fixture', { asset: { dispose: () => log.push('disposed') } })
  view.stream(p)
  assert.equal(view.current, '-1_0')
  assert.ok(view.pending.has('-1_1'))
  assert.deepEqual(view.attached('-1_0'), ['fixture'])
  view.evict('-1_0')
  view.evict('-1_0')
  assert.deepEqual(log.slice(-2), ['disposed', 'release'])
  assert.deepEqual(view.attached('-1_0'), [])
  assert.equal(view.request('-1_0'), true)
})
test('failed responses release pending entries and allow bounded retries', () => {
  const { view } = harness()
  view.request('0_0')
  view.receive({ key: '0_0', error: 'offline' })
  assert.equal(view.pending.size, 0)
  assert.equal(view.request('0_0'), false)
  view.failed.set('0_0', -1)
  assert.equal(view.request('0_0'), true)
})
