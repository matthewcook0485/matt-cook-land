import assert from 'node:assert/strict'
import {test} from 'node:test'
import {CITY_CENTER, CITY_EXTENT, cardinal, headingDegrees, latLonToLocal, localToLatLon, ORIGIN} from '../../src/geo.ts'
import {streetViewEmbedUrl, streetViewUrl} from '../../src/links.ts'
import {sunDirection} from '../../src/sky.ts'
import {describePlace, overviewPose, tourPoses} from '../../src/tour.ts'

test('local frame round-trips and puts north at -z, east at +x', () => {
  const p = localToLatLon(123.4, -567.8)
  const back = latLonToLocal(p.lat, p.lon)
  assert.ok(Math.abs(back.x - 123.4) < 1e-6 && Math.abs(back.z + 567.8) < 1e-6)
  assert.ok(localToLatLon(0, -100).lat > ORIGIN.lat)
  assert.ok(localToLatLon(100, 0).lon > ORIGIN.lon)
})

test('the municipality spans roughly 9.8 km by 7.7 km', () => {
  const width = CITY_EXTENT.maxX - CITY_EXTENT.minX
  const depth = CITY_EXTENT.maxZ - CITY_EXTENT.minZ
  assert.ok(width > 9500 && width < 10100, `width ${width}`)
  assert.ok(depth > 7500 && depth < 7900, `depth ${depth}`)
  assert.ok(CITY_CENTER.x > CITY_EXTENT.minX && CITY_CENTER.x < CITY_EXTENT.maxX)
})

test('compass heading follows yaw', () => {
  assert.equal(headingDegrees(0), 0)
  assert.ok(Math.abs(headingDegrees(-Math.PI / 2) - 90) < 1e-9)
  assert.equal(cardinal(headingDegrees(-Math.PI / 2)), 'E')
  assert.equal(cardinal(headingDegrees(Math.PI)), 'S')
  assert.equal(cardinal(359), 'N')
})

test('noon sun is high and due south; morning sun is east', () => {
  const noon = sunDirection(12)
  assert.ok(noon.y > 0.8)
  assert.ok(noon.z > 0 && Math.abs(noon.x) < 1e-9)
  assert.ok(sunDirection(8).x > 0)
  assert.ok(sunDirection(16).x < 0)
  assert.ok(sunDirection(0).y < 0)
})

test('the tour descends to town, then circles the limits inside the city bounds', () => {
  const poses = tourPoses()
  assert.ok(poses.length >= 6)
  for (const pose of poses.slice(3)) {
    assert.ok(pose.x >= CITY_EXTENT.minX && pose.x <= CITY_EXTENT.maxX)
    assert.ok(pose.z >= CITY_EXTENT.minZ && pose.z <= CITY_EXTENT.maxZ)
  }
  const view = overviewPose()
  assert.ok(view.y > 1000 && view.pitch < 0)
})

test('place labels fall back to the city name', () => {
  const label = describePlace(null, 0, 0, 0)
  assert.equal(label.title, 'Canton, IL')
  assert.equal(label.heading, 'N')
  assert.match(label.coords, /40\.55642°N 90\.03485°W/)
})

test('Street View links carry the position and clamp the field of view', () => {
  const view = {lat: 40.556415, lon: -90.034846, heading: 123.6, fov: 400}
  const open = new URL(streetViewUrl(view))
  assert.equal(open.searchParams.get('viewpoint'), '40.556415,-90.034846')
  assert.equal(open.searchParams.get('heading'), '124')
  assert.equal(open.searchParams.get('fov'), '100')
  assert.equal(open.searchParams.has('key'), false)
  const embed = new URL(streetViewEmbedUrl('K&=1', view))
  assert.equal(embed.pathname, '/maps/embed/v1/streetview')
  assert.equal(embed.searchParams.get('key'), 'K&=1')
})
