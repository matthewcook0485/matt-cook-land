import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('Every delivery resolves once and only reviewed primary buildings are replaced', () => {
  const read = path => readFileSync(new URL(path, import.meta.url),'utf8')
  const review = JSON.parse(read('../../cities/canton/frontage-review.json'))
  const rows = read('../docs/new-world.csv').trim().split('\n').slice(1)
  const pending = new Map(review.map(r => [r.id, r]))
  const accepted = new Set()
  for (const line of rows) {
    const [key, id, decision] = line.split(',')
    const record = pending.get(key)
    assert.equal(record.outline, Number(id))
    pending.delete(key)
    if (decision === 'rejected') continue
    assert.equal(decision, 'integrated')
    assert.equal(record.decision, 'replace')
    assert.equal(record.primary, key)
    assert(!accepted.has(id))
    accepted.add(id)
    assert.match(line, /(?:,[0-9a-f]{64}){3}$/)
  }
  assert.equal(pending.size, 0)
  assert.equal(accepted.size, 80)
  assert(accepted.has('26') && !accepted.has('2275'))
})
