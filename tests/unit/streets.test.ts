import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {pointAlong, polylineLength, StreetIndex, type StreetData} from '../../src/streets.ts'

const data = JSON.parse(readFileSync(new URL('../../public/data/streets.json', import.meta.url), 'utf8')) as StreetData
const index = new StreetIndex(data)

test('polyline helpers measure and interpolate', () => {
  const pts = [0, 0, 30, 0, 30, 40]
  assert.equal(polylineLength(pts), 70)
  assert.deepEqual(pointAlong(pts, 15), {x: 15, z: 0})
  assert.deepEqual(pointAlong(pts, 50), {x: 30, z: 20})
  assert.deepEqual(pointAlong(pts, 999), {x: 30, z: 40})
})

test('the bundled data covers the town', () => {
  assert.ok(data.streets.length > 1000)
  assert.ok(index.places.length > 200)
})

test('nearest finds the street under a point and nothing in open country', () => {
  const street = data.streets.find(s => s.name && s.pts.length >= 4)!
  const hit = index.nearest(street.pts[0] + 1, street.pts[1] + 1, 40)
  assert.ok(hit && hit.distance < 40)
  assert.equal(index.nearest(1e6, 1e6, 30), null)
})

test('search ranks prefix matches before substring matches', () => {
  const place = index.places[Math.floor(index.places.length / 2)]
  const found = index.search(place.name.slice(0, 4))
  assert.ok(found.length > 0 && found.length <= 8)
  const q = place.name.slice(0, 4).toLowerCase()
  const firstSubstring = found.findIndex(p => !p.name.toLowerCase().startsWith(q))
  if (firstSubstring >= 0) assert.ok(found.slice(firstSubstring).every(p => !p.name.toLowerCase().startsWith(q)))
  assert.deepEqual(index.search('   '), [])
})
