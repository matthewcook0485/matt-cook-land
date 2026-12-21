// Canvas call checks avoid pinning tests to a browser/font-specific raster.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fixtureNav } from '../game/nav-build.mjs'
import { Navigation, Traveler } from '../game/navigation.js'
import { instruments } from '../game/instruments.js'

test('Local chart and compass follow the camera without redrawing static geometry every frame', t => {
  const calls = []
  const paint = new Proxy({}, {
    get: (_,name) => (...args) => { calls.push([name, ...args]) },
  })
  const canvas = () => ({ getContext: () => paint, width: 360, clientWidth: 385, clientHeight: 42 })
  const nodes = {
    bearing: canvas(), radar: canvas(), hud: { hidden: false },
    north: { style: {}, firstElementChild: { style: {} } }, pointer: { style: {} },
  }
  const old = { document: globalThis.document, window: globalThis.window, devicePixelRatio: globalThis.devicePixelRatio }
  t.after(() => Object.assign(globalThis, old))
  globalThis.window = new EventTarget()
  globalThis.document = { getElementById: id => nodes[id], createElement: canvas }
  globalThis.devicePixelRatio = 1
  const dials = instruments(new AbortController().signal)
  const { nav, heights } = fixtureNav()
  const local = new Navigation(nav, new Int16Array(heights.buffer, heights.byteOffset, heights.length/2))
  const rider = new Traveler(local)
  dials.show(local,rider)
  assert(calls.some(([fn,text,x]) => fn === 'fillText' && text === 'N' && x === nodes.bearing.clientWidth/2))
  assert(calls.some(([fn]) => fn === 'drawImage'))
  const first = calls.find(([fn]) => fn === 'drawImage')[1]
  calls.length = 0
  dials.show(local,rider)
  assert.equal(calls.length,0)
  rider.yaw = Math.PI/2
  rider.x += .5
  dials.show(local,rider)
  assert(calls.some(([fn,text,x]) => fn === 'fillText' && text === 'E' && x === nodes.bearing.clientWidth/2))
  assert.equal(calls.find(([fn]) => fn === 'drawImage')[1], first)
  assert.equal(nodes.north.style.transform, 'rotate(' + (-Math.PI/2) + 'rad)')
  calls.length = 0
  nodes.hud.hidden = true
  rider.look += .4
  dials.show(local,rider)
  assert.equal(calls.length,0)
  nodes.hud.hidden = false
  dials.reset()
  dials.show(local,rider)
  assert.equal(nodes.pointer.style.transform, 'rotate(-0.4rad)')
  assert.notEqual(calls.find(([fn]) => fn === 'drawImage')[1], first)
})
