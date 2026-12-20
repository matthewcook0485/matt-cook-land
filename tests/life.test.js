import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {nearSounds, Sound} from '../src/sound.js'
import {World, contains} from '../src/world.js'

const file = name => readFileSync(new URL('../cities/canton/' + name, import.meta.url))
const city = name => JSON.parse(file(name))
const zones = city('life-sound.json')

test('canopy records preserve original and supplemental height provenance', () => {
  const words = file('life-crowns.bin')
  const laser = file('life-heights.bin')
  const seeds = file('life-stems.bin')
  const n = words.readUInt32LE(4), m = words.readUInt32LE(8)
  assert.equal(words.toString('ascii',0,4), 'CFIT')
  assert.equal(words.length, 12+n*4+m*9)
  assert.equal(n*4, seeds.length)
  assert.equal(n*2, laser.length)
  let retained = 0, measured = 0
  for (let i=0; i<n+m; i++) {
    const word = words.readUInt32LE(12+i*4)
    if (!word) continue
    retained++
    const top = i<n ? laser[2*i] : words[words.length-m+i-n]
    if (top) measured++
    else assert.ok(word >>> 27, 'missing inferred crown height')
  }
  assert.equal(retained, 132322)
  assert.equal(measured, 108498)
})

test('parked vehicles leave the road centreline open even before geometry loads', () => {
  const {obstacles, parked, garden} = city('life-obstacles.json')
  assert.equal(parked+garden, obstacles.length)
  assert.equal(garden, Object.values(city('life-gardens.json')).reduce((n,g)=>n+g.trees.length,0))
  assert.ok(parked > 0)
  const {roads} = city('land.json')
  // Isolate this layer so any obstruction identifies a misplaced parked car.
  const world = new World({roads, obstacles:obstacles.slice(0,parked),
    buildings:[], water:[], hull:city('habitat.json').hull})
  const lots = new World({roads:[], obstacles:[], water:[],
    buildings:city('buildings.json'), hull:world.pkg.hull})
  for (const poly of world.pkg.obstacles) {
    const x = poly.reduce((s,p)=>s+p[0]/4,0)
    const y = poly.reduce((s,p)=>s+p[1]/4,0)
    assert.equal(world.clear(x,y), false)
    for (const p of lots.walls.get(x,y)) {
      for (const [a,b] of poly) assert.equal(contains(p,a,b), false, 'bumper inside a building')
      for (const [a,b] of p) assert.equal(contains(poly,a,b), false, 'building projects into a parked vehicle')
    }
    const nearest = world.road(x,y)
    if (!nearest) continue
    assert.ok(nearest.d >= 5.89, 'car too close to ' + nearest.road.name)
    assert.equal(world.driveClear(...nearest.p, nearest.yaw), true)
  }
  assert.equal(world.driveClear(-23,68,0), true)
})

test('ambient stereo rotates with the player, lake and square sound different', () => {
  const north = nearSounds([[5,0,20,'park']], 0, 0, 0)
  const south = nearSounds([[5,0,20,'park']], 0, 0, Math.PI)
  assert.ok(north.pans.park > 0)
  assert.equal(north.pans.park, -south.pans.park)
  assert.equal(north.levels.park, south.levels.park)
  const park = nearSounds(zones,1,-4,0)
  const lake = nearSounds(zones,4655,2100,0)
  assert.equal(park.levels.park, 1)
  assert.equal(park.levels.water, 0)
  assert.equal(lake.levels.water, 1)
  assert.equal(lake.levels.road, 0)
})

test('missing Web Audio support leaves game logic usable', () => {
  if (globalThis.AudioContext || globalThis.webkitAudioContext) return
  const sound = new Sound(zones)
  sound.start()
  sound.play('door')
  sound.mute(true)
  sound.update(1/60, {x:0,y:0,yaw:0,speed:4.2,driving:true})
  sound.close()
  assert.equal(sound.ctx, null)
})
