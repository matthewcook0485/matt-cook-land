import assert from 'node:assert/strict'
import {test} from 'node:test'
import {autoLevel, QualityGovernor, resolveLevel} from '../../src/quality.ts'

const phone = {mobile: true, memoryGB: 4, devicePixelRatio: 3, cores: 6}
const desktop = {mobile: false, memoryGB: 16, devicePixelRatio: 1, cores: 12}

function run(governor: QualityGovernor, ms: number, seconds: number): void {
  for (let t = 0; t < seconds * 1000; t += ms) governor.sample(ms)
}

test('auto quality picks low for phones and high for strong desktops', () => {
  assert.equal(autoLevel(phone), 'low')
  assert.equal(autoLevel(desktop), 'high')
  assert.equal(resolveLevel('ultra', phone).name, 'ultra')
})

test('slow frames lower resolution first, then tile detail', () => {
  const g = new QualityGovernor()
  run(g, 40, 3)
  assert.ok(g.scale < 1)
  run(g, 40, 20)
  assert.equal(g.scale, 0.5)
  assert.ok(g.errorBoost > 0 && g.errorBoost <= 32)
})

test('quality returns only after sustained headroom, detail before resolution', () => {
  const g = new QualityGovernor()
  run(g, 40, 20)
  const degraded = {scale: g.scale, boost: g.errorBoost}
  run(g, 8, 0.5)
  assert.equal(g.errorBoost, degraded.boost, 'a single fast window must not restore anything')
  run(g, 8, 60)
  assert.equal(g.errorBoost, 0)
  assert.ok(g.scale > degraded.scale)
})

test('a steady 60 fps never degrades', () => {
  const g = new QualityGovernor()
  run(g, 16.7, 30)
  assert.equal(g.scale, 1)
  assert.equal(g.errorBoost, 0)
})
