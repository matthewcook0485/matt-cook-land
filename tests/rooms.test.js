import assert from 'node:assert/strict'
import {readFileSync, statSync} from 'node:fs'
import {test} from 'node:test'
import {World, Player} from '../src/world.js'

const folder = new URL('../cities/canton/', import.meta.url)
const read = name => JSON.parse(readFileSync(new URL(name+'.json', folder)))
const rooms = read('rooms')
const land = read('land')
const square = read('square')
const obstacles = [square,read('landmarks'),read('life-obstacles')].flatMap(o=>o.obstacles)
const world = new World({
  rooms, buildings:read('buildings'), obstacles, roads:land.roads, water:land.water,
  hull:read('habitat').hull, decks:square.decks, grid:land.terrain, start:read('city').start
}, new Int16Array(readFileSync(new URL('land.bin', folder)).buffer))

test('Canton has distinct source files for the car and six interiors', () => {
  assert.equal(new Set(rooms.map(r=>r.id)).size, 6)
  assert.equal(rooms.reduce((n,r)=>n+r.doors.length, 0), 9)
  assert.equal(rooms.reduce((n,r)=>n+r.spots.length, 0), 26)
  for (const name of ['car', 'cockpit', ...rooms.map(r=>r.id)]) {
    assert.ok(statSync(new URL('scenes/rooms_'+name+'.blend',folder)).size>0)
  }
})

// Use the same collision query, action priority and selection radius as gameplay.
// This establishes reachability between all room landings and active objects.
// Check the exterior landing against the persistent city collision layer too.
for (const room of rooms) test(room.name+' doors and activities are connected', () => {
  const player = new Player(world)
  for (const d of room.doors) {
    const [x,y,angle] = d.outside
    for (let s=0;s<=3;s+=.1) {
      assert.ok(world.clear(x-s*Math.sin(angle), y-s*Math.cos(angle), .28), 'Blocked landing '+d.outside)
    }
    assert.ok(player.go(d.outside))
    const action = player.action()
    assert.equal(action?.room, room)
    assert.equal(action.pose, d.inside)
    assert.ok(player.go(action.pose, room))
    assert.deepEqual([player.x,player.y],d.inside.slice(0,2))
  }
  const [sx,sy] = room.doors[0].inside
  const visited = new Set()
  const queue = []
  function add(i,j) {
    const k = (i+500)*2048+j+500
    if (visited.has(k)) return
    visited.add(k)
    const x=sx+.1*i, y=sy+.1*j
    if (Math.abs(x)>room.width/2 || y<0 || y>room.depth) return
    if (world.clear(x,y,.28,room)) queue.push([i,j])
  }
  const reached = new Set()
  add(0,0)
  for(let k=0;k<queue.length;k++){
    const [i,j]=queue[k]
    player.x=sx+.1*i
    player.y=sy+.1*j
    const action=player.action()
    if (action) reached.add(action.pose || action)
    add(i-1,j)
    add(i+1,j)
    add(i,j-1)
    add(i,j+1)
  }
  for (const d of room.doors) {
    assert.ok(reached.has(d.outside), 'Unreachable exit at '+d.exit)
    const i=Math.round((d.inside[0]-sx)*10)
    const j=Math.round((d.inside[1]-sy)*10)
    assert.ok(queue.some(([a,b])=>a===i&&b===j), 'Disconnected landing '+d.inside)
  }
  for (const spot of room.spots) assert.ok(reached.has(spot),spot.label)
})
