import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {Player, World} from '../src/world.js'
import path from '../cities/canton/drive-check.json' with {type:'json'}

const file = name => readFileSync(new URL('../cities/canton/'+name, import.meta.url))
const read = name => JSON.parse(file(name+'.json'))
const {roads,water,terrain:grid} = read('land')
const {hull} = read('habitat')
const {decks} = read('square')
const obstacles = ['square','life-obstacles','landmarks','yards','access'].flatMap(name=>read(name).obstacles||[])
const bytes = file('land.bin')
const heights = new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
// No render chunks, mesh loader, or scene state are available during this test.
const world = new World({roads,water,grid,hull,buildings:read('buildings').concat(read('additions')),
  obstacles,decks,start:path.pose},heights)

test('North Main replay crosses into a second tile, makes a U-turn and crosses back',()=>{
  const player = new Player(world)
  assert.ok(player.go(path.pose))
  assert.ok(player.drive())
  const yaw=player.yaw
  const tile = () => [player.x,player.y].map(n=>Math.floor(n/240+.5)).join('_')
  const tiles = [tile()]
  let peak=player.y, ticks=0, travel=0, lastSpeed=0
  for (const [seconds,input] of path.phases) {
    for (let i=0;i<Math.round(seconds*60);i++) {
      const x=player.x,y=player.y
      player.tick(1/60,input)
      ticks++
      if (tile()!==tiles.at(-1)) tiles.push(tile())
      peak=Math.max(peak,player.y)
      travel+=Math.hypot(player.x-x,player.y-y)
      if (!input.brake) assert.ok(player.speed>0,'unexpected stop at step '+ticks)
      else assert.ok(player.speed<=lastSpeed)
      lastSpeed=player.speed
      assert.ok(player.driving && world.driveClear(player.x,player.y,player.yaw))
      // Every collision disc remains inside the modeled asphalt width.
      for (const d of [-1.3,0,1.3]) {
        const s=world.road(player.x+Math.sin(player.yaw)*d,player.y+Math.cos(player.yaw)*d)
        assert.equal(s.road.name,'N Main St')
        assert.ok(s.d+.96 < s.road.w)
      }
    }
  }
  assert.equal(ticks,624)
  assert.deepEqual(tiles,['0_0','0_1','0_0'])
  assert.ok(peak>134 && travel>99)
  assert.ok(Math.cos(player.yaw-yaw)<-.999)
  assert.ok(Math.abs(player.y-path.pose[1])<2)
  assert.equal(player.speed,0)
})

test('road centreline samples at most three metres apart clear the vehicle envelope',()=>{
  let samples=0
  for (const {a,b,road,yaw} of world.all) {
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3)
    for (let i=0;i<=n;i++) {
      const x=a[0]+(b[0]-a[0])*i/n, y=a[1]+(b[1]-a[1])*i/n
      assert.ok(world.driveClear(x,y,yaw),road.id+' at '+x+', '+y)
      samples++
    }
  }
  assert.ok(samples>88000)
})
