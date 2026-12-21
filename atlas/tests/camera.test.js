import test from 'node:test'
import assert from 'node:assert/strict'
import { followCamera } from '../engine/camera.js'

const open = { floor: () => 0, clear: () => true }
const start = { x: 0, y: 0, yaw: 0, look: 0, pitch: .075, follow: true }
const step = (state, p = start, world = open, dt = 1/60) => followCamera(state, p, world, 0, dt)

test('Walking orbit leaves both feet and head inside the narrower desktop frustum', () => {
  for (const pitch of [-.52, .075, .32]) for (const zoom of [.8, 1, 1.42]) {
    const { height, back, tilt } = step({}, { ...start, pitch, zoom })
    for (const y of [0, 1.9]) assert(Math.abs(Math.atan2(y - height, back) - tilt) < Math.PI * 24 / 180)
  }
})
test('Wall entry is safe on reversal, release is damped and independent of frame rate', () => {
  const wall = { ...open, clear: (x, y, r) => y + r < 1.5 }
  for (const fps of [30,60,120]) {
    const state = {}
    const initial = step(state, start, wall)
    const close = step(state, { ...start, yaw: Math.PI }, wall)
    assert(close.back < 1.3 && close.back > .8)
    for (let i=0;i<fps/2;i++) step(state, start, wall, 1/fps)
    assert(Math.abs(state.back - (initial.back + (close.back-initial.back)*Math.exp(-3))) < .001)
  }
})
test('Car transition eases distance, first person detaches, jumps reset the boom', () => {
  const state = {}
  const foot = step(state)
  const car = { ...start, driving: true, pitch: 0 }
  const chase = step(state, car)
  assert(chase.back > foot.back && chase.back < foot.back + .5)
  assert(step(state, { ...car, x: 30 }).back > 7)
  assert.equal(step(state, { ...car, cockpit: true }).back, 0)
  assert.deepEqual(step(state),foot)
})
