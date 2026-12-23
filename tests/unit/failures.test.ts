import assert from 'node:assert/strict'
import {test} from 'node:test'
import {describeFailure} from '../../src/world.ts'

test('tile failures explain how to fix a rejected Google key', () => {
  const message = describeFailure('google', new Error('GoogleCloudAuth: Failed to load data with error code 403'), 'https://tile.googleapis.com/x')
  assert.match(message, /rejected the API key \(HTTP 403\)/)
  assert.match(message, /Map Tiles API/)
})

test('quota, ion and open-source failures each get a specific message', () => {
  assert.match(describeFailure('google', new Error('error code 429'), ''), /quota/)
  assert.match(describeFailure('ion', new Error('error code 401'), ''), /Cesium ion rejected/)
  assert.match(describeFailure('open', new Error('x'), 'https://basemap.nationalmap.gov/arcgis/t'), /terrain keeps working/)
  assert.match(describeFailure('open', new Error('boom'), 'https://example.test/t'), /Tile request failed: boom/)
})
