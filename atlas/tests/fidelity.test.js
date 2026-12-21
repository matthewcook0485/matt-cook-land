// Cross-check the audit tables with an independent, dependency-free reader.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const text = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const records = name => {
  const [head, ...lines] = text('../docs/fidelity-' + name + '.csv').trimEnd().split('\n')
  const columns = head.split(',')
  return lines.map(line => {
    const fields = line.split(',')
    assert.equal(fields.length, columns.length)
    return Object.fromEntries(columns.map((c,i) => [c,fields[i]]))
  })
}
const checks = records('checks')
const sum = (rows, key) => rows.reduce((n,r) => n + Number(r[key]), 0)

test('fixed 2022 laser observations cover the district and landmark panels', () => {
  const panel = records('survey')
  const registered = new Map(JSON.parse(text('../../cities/canton/buildings.json')).map(b => [String(b.id),b]))
  const digest = createHash('sha256').update(text('../docs/fidelity-survey.csv')).digest('hex')
  assert.equal(digest,'b34fc0e1fe88520ac90cdecd6b549e40f64747476a4aa716daf12a8427de0ce0')
  assert.deepEqual(panel.map(x=>x.outline), checks.map(x=>x.outline))
  assert.equal(new Set(panel.map(x=>x.outline)).size, panel.length)
  assert.equal(sum(checks,'sample'), 285)
  assert.equal(sum(checks,'civic'), 8)
  for (let i = 0; i < panel.length; ++i) {
    const row = checks[i], samples = panel[i].class6_decimetres_div2.split(' ').map(Number)
    assert.equal(samples.length, Number(row.nodes))
    assert.equal(samples.filter(n => n >= 9).length, Number(row.positive))
    assert.equal(Number(row.place), +(row.positive >= 4 && 2*row.positive >= samples.length && row.hits >= .8*row.positive))
    if (+row.mass) assert.ok(+row.place && row.median_abs_m !== '' && +row.median_abs_m <= 1.5)
    if (+row.front) {
      assert.ok(row.tier==='photo' && row.coded>=2 && row.aligned>=.75*row.coded)
      const f = registered.get(row.outline)?.facade
      assert.ok(f?.frontAt?.length>=row.coded, 'Inferred window station on ' + row.outline)
    }
  }
})

test('every road ID and outline is accounted for, with the lake and buffer separate', () => {
  const blocks = records('blocks')
  const map = JSON.parse(text('../../cities/canton/land.json'))
  assert.deepEqual(blocks.map(x=>x.link),map.roads.map(x=>x.id))
  assert.equal(blocks.filter(x => x.area==='lake').length,4)
  assert.equal(blocks.filter(x => x.area==='buffer').length,233)
  assert.equal(sum(blocks,'municipal'),6801)
  assert.equal(sum(blocks,'registered'),7915)
  assert.equal(sum(blocks,'in_tiles'),7915)
  assert.equal(sum(blocks,'mapped'),1598)
  assert.equal(sum(blocks,'tested'),checks.length)
  for (const k of ['place','mass','front']) assert.equal(sum(blocks,k),sum(checks,k))
  assert.ok(blocks.every(x => !+x.width_fit || +x.paving_hits===3))
})
