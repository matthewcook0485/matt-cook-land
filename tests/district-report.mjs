// Run after the district captures and measurements. Check that both profiles
// used the same bits, coverage and inputs, then write the complete data tables.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { districts, portrait } from './districts.mjs'

const partial = process.argv.includes('--partial-movement')
const root = resolve(process.env.MCL_REPORT || 'docs/v22')
const read = (file) => JSON.parse(readFileSync(resolve(root, file)))
const digest = (file) => createHash('sha256').update(readFileSync(resolve(root, file))).digest('hex')
const labels = {
  square: 'East Side Square',
  jones: 'Jones Park',
  chestnut: 'West Chestnut',
  main: 'North Main',
  '06-pine': 'West Pine',
  '07-first': 'South First',
  '08-elm': 'West Elm',
  '09-third': 'North Third',
  '10-spruce': 'West Spruce',
  'pine-street': 'Pine streetscape',
  'east-elm': 'East Elm',
  retail: 'Restaurant entrance',
  'drive-through': 'Order lane',
  industry: 'South Fourth',
  warehouse: 'Warehouse',
  civic: 'Canton High School',
  wallace: 'Wallace Park',
  lakeland: 'Lakeland Park',
  marina: 'Lake Canton marina',
  'lake-breeze': 'Lake Breeze Drive',
  shoreline: 'Lake Canton across the water',
  'lake-edge': 'Lake Canton shore',
}
const routes = {
  firstWalk: 'Jones Park, first approach',
  warmWalk: 'North Main',
  repeatJones: 'Jones Park, repeat',
  ...Object.fromEntries(['chestnut', '06-pine', '07-first', '08-elm', '09-third', '10-spruce',
    'retail', 'industry', 'wallace', 'lakeland', 'marina'].map((name) => [name, labels[name]])),
  drive: 'North Main, driving',
}
const lines = ['# Capture and timing tables', '', '[Method and selected images](browser.md)', '']
for (const build of ['before', 'after']) {
  const primary = read(build + '/walk/corridors.json')
  for (const [mode, device] of [['walk', 'desktop'], ['touch', 'phone']]) {
    const dir = build + '/' + mode + '/'
    const captures = read(dir + 'corridors.json')
    const motion = read(build + '/' + device + '.json')
    assert.deepEqual(motion.viewport, captures.viewport)
    assert.equal(motion.profile, device)
    assert.equal(motion.cold.renderer, captures.renderer)
    assert.equal(motion.cold.coarse, captures.touchEmulation)
    assert.equal(motion.cold.dpr, 1)
    assert.equal(captures.touchEmulation, mode === 'touch')
    for (const r of [captures, motion]) {
      assert.equal(r.version, primary.version)
      assert.equal(r.content, primary.content)
      assert.equal(r.browser, primary.browser)
      assert.deepEqual(r.errors, [])
    }
    const subset = mode === 'walk' ? districts.map(([name]) => name) : portrait
    assert.deepEqual(captures.views.map((v) => v.name), subset)
    for (const shot of captures.views) {
      const [, pose, ...ids] = districts.find(([key]) => key === shot.name)
      assert.deepEqual(shot.pose, pose)
      assert.deepEqual(shot.ids, ids)
      assert.equal(shot.sha256, digest(dir + shot.name + '.jpg'))
      if (build === 'after') {
        const base = read('before/' + mode + '/corridors.json').views.find((v) => v.name === shot.name)
        assert.deepEqual(base.pose, shot.pose)
        assert.notEqual(base.sha256, shot.sha256)
        if (!partial) assert.ok(shot.delta.fractionOver10 > 0)
      }
    }
    if (build === 'after') {
      if (!partial) assert.equal(captures.comparedWith, read('before/' + mode + '/corridors.json').version)
      const replacements = captures.views.flatMap((shot) => shot.replacements || [])
      assert.equal(replacements.length, 50)
      assert.equal(new Set(replacements.map((s) => s.outline)).size, 50)
      for (const batch of ['06', '07', '08', '09', '10']) {
        const shot = captures.views.find((v) => v.name.startsWith(batch + '-'))
        assert.deepEqual(shot.replacements.map((item) => item.id).sort(), Array.from({ length: 10 },
          (_, i) => 'NE-' + batch + '-' + String(i + 1).padStart(2, '0')))
        assert.ok(shot.replacements.every((item) => shot.tiles.some(([tile, n]) => tile === item.tile && n > 0)))
      }
      if (partial) {
        assert.ok(captures.movement.length > 0)
        lines.push((mode === 'walk' ? 'Keyboard' : 'Portrait touch emulation') + ' recorded ' + captures.movement.length +
          '/5 supplementary walk, drive and audio checks on the candidate. The capture stopped before the replay and pixel comparison finished.', '')
      } else assert.equal(captures.movement.length, 5)
      assert.ok(captures.movement.every((s) => s.rms > 0 && s.rms < 1 && s.driven > 0 && s.walked > 0))
      for (const file of ['moving-walk.jpg', 'moving-car.jpg'])
        assert.equal(captures[file].sha256, digest(dir + file))
      if (!partial) assert.ok(captures.replay.includes('205 W Chestnut St · public sidewalk'))
    }
  }
  lines.push('**' + build.toUpperCase() + '** used revision `' + primary.version +
    '` with distribution digest `' + primary.content + '`.', '')
}
for (const [device, label] of [['desktop', 'Keyboard'], ['phone', 'Portrait touch emulation']]) {
  const [before, after] = ['before', 'after'].map((d) => read(d + '/' + device + '.json'))
  assert.deepEqual(before.viewport, after.viewport)
  assert.equal(before.browser, after.browser)
  assert.equal(before.cold.renderer, after.cold.renderer)
  const budget = (report) => {
    const samples = Object.keys(routes).map((id) => report[id].drawFrameMs)
    const passed = (predicate) => samples.filter(predicate).length + '/' + samples.length
    return [
      passed((s) => s.fps >= 30),
      passed((s) => s.p95 <= 1000 / 30),
      Math.max(...samples.map((s) => s.max)),
    ].join(' | ')
  }
  lines.push('## ' + label, '',
    'Cold ready took ' + Math.round(before.cold.toReadyRafMs) + ' ms before and ' +
    Math.round(after.cold.toReadyRafMs) + ' ms after. Values below list the baseline first. ' +
    'The interval counts, rates and percentiles use real elapsed time between frames with WebGL submissions. ' +
    'Each input gets one vote regardless of duration. The slowest frame is the longest measured draw interval across those inputs.',
    '', '| Build | Inputs averaging ≥30 fps | Inputs at ≤33.3 ms p95 | Slowest frame (ms) |',
    '| --- | --- | --- | --- |',
    '| Before | ' + budget(before) + ' |',
    '| After | ' + budget(after) + ' |',
    '', '| Route | Intervals | FPS | Median ms | p95 ms | Travel in metres |',
    '| --- | --- | --- | --- | --- | --- |')
  for (const [id, text] of Object.entries(routes)) {
    const segments = [before[id], after[id]]
    assert.deepEqual(segments[0].start, segments[1].start)
    if (id === 'drive') for (const s of segments) assert.deepEqual(s.tiles, ['0_0', '0_1'])
    const pair = (f) => segments.map(f).join(' → ')
    const metrics = ['n', 'fps', 'p50', 'p95'].map((k) => pair((s) => s.drawFrameMs[k]))
    lines.push('| ' + [text, ...metrics, pair((s) => s.metres)].join(' | ') + ' |')
  }
  lines.push('', '[Baseline measurements](before/' + device + '.json) and [candidate measurements](after/' +
    device + '.json) include buffer sizes, submission counts, timing tails, camera starts and endpoints.', '')
}
lines.push('## Matched cameras', '', '| View | Desktop | Portrait |', '| --- | --- | --- |')
for (const [name, title] of Object.entries(labels)) {
  const pair = (mode) => ['before', 'after'].map((d) => '[' + d + '](' + d + '/' + mode + '/' + name + '.jpg)').join(' · ')
  lines.push('| ' + title + ' | ' + pair('walk') + ' | ' + (portrait.includes(name) ? pair('touch') : '—') + ' |')
}
lines.push('', 'The [keyboard log](after/walk/corridors.json) and [touch log](after/touch/corridors.json) ' +
  'record pose checks, image digests, tile triangles, audio samples, and completed outdoor movement checks.', '')
writeFileSync(resolve(root, 'measurements.md'), lines.join('\n'))
