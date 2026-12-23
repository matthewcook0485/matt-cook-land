// Converts the OSM-derived road graph compiled in commit ba4adac into compact named polylines.
// Restore the input with:
//   git checkout ba4adac -- release scripts/artifact.py && python3 scripts/artifact.py
// then run: node tools/extract-streets.mjs dist/city/road-graph.json public/data/streets.json
import {readFileSync, writeFileSync} from 'node:fs'

const [input, output] = process.argv.slice(2)
if (!input || !output) throw new Error('usage: extract-streets.mjs <road-graph.json> <streets.json>')

const graph = JSON.parse(readFileSync(input, 'utf8'))
const q = v => Math.round(v * 10) / 10
const key = p => `${q(p[0])},${q(p[1])}`

const groups = new Map()
for (const s of graph.segments) {
  const id = `${s.way}|${s.name}`
  if (!groups.has(id)) groups.set(id, {meta: s, segments: []})
  groups.get(id).segments.push([s.a, s.b])
}

function chain(segments) {
  const ends = new Map()
  const add = (k, i) => (ends.get(k) ?? ends.set(k, []).get(k)).push(i)
  segments.forEach(([a, b], i) => { add(key(a), i); add(key(b), i) })
  const used = new Array(segments.length).fill(false)
  const lines = []
  const take = (k, line, front) => {
    for (;;) {
      const next = (ends.get(k) ?? []).find(i => !used[i])
      if (next === undefined) return
      used[next] = true
      const [a, b] = segments[next]
      const far = key(a) === k ? b : a
      if (front) line.unshift(far); else line.push(far)
      k = key(far)
    }
  }
  segments.forEach(([a, b], i) => {
    if (used[i]) return
    used[i] = true
    const line = [a, b]
    take(key(b), line, false)
    take(key(a), line, true)
    lines.push(line)
  })
  return lines
}

const streets = []
for (const {meta, segments} of groups.values()) {
  for (const line of chain(segments)) {
    streets.push({
      name: meta.name,
      kind: meta.kind,
      width: meta.width,
      mph: meta.mph,
      oneway: meta.oneway,
      pts: line.flatMap(p => [q(p[0]), q(p[1])]),
    })
  }
}
streets.sort((a, b) => b.width - a.width)

const data = {
  origin: [40.556415, -90.034846],
  frame: 'x east metres, z south metres from origin',
  source: 'OpenStreetMap contributors (ODbL 1.0), compiled in commit ba4adac',
  controls: graph.controls,
  streets,
}
writeFileSync(output, JSON.stringify(data))
const named = new Set(streets.filter(s => s.name).map(s => s.name))
console.log(`${streets.length} polylines from ${graph.segments.length} segments, ${named.size} named streets`)
