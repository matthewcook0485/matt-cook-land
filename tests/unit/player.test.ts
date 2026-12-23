import assert from 'node:assert/strict'
import {test} from 'node:test'
import {EYE, idleControls, MIN_AGL, Player, type Terrain} from '../../src/player.ts'

// A flat floor at y = 0 with an optional wall across z = wallZ (blocks movement towards -z).
function world({wallZ = null as number | null, floor = 0} = {}): Terrain {
  return {
    groundAt: (_x, _z, fromY, maxDrop) => (floor <= fromY && floor >= fromY - maxDrop ? {y: floor, normal: {x: 0, y: 1, z: 0}} : null),
    wallAhead: (from, direction, far) => {
      if (wallZ === null || direction.z >= -1e-6) return null
      const distance = (from.z - wallZ) / -direction.z
      return distance >= 0 && distance <= far ? {distance, normal: {x: 0, y: 0, z: 1}} : null
    },
  }
}

function step(player: Player, terrain: Terrain, seconds: number, patch: Partial<ReturnType<typeof idleControls>> = {}): void {
  const controls = {...idleControls(), ...patch}
  for (let t = 0; t < seconds; t += 1 / 60) player.update(1 / 60, controls, terrain)
}

test('spawn waits for ground, then stands at eye height', () => {
  const player = new Player()
  step(player, {groundAt: () => null, wallAhead: () => null}, 0.2)
  assert.equal(player.waiting, true)
  player.teleport(5, 5, 'walk')
  step(player, world(), 0.1)
  assert.equal(player.waiting, false)
  assert.ok(Math.abs(player.position.y - EYE) < 1e-9)
  assert.equal(player.grounded, true)
})

test('walking forward moves towards -z at walking speed', () => {
  const player = new Player()
  player.teleport(0, 0, 'walk')
  step(player, world(), 2, {moveZ: 1})
  assert.ok(player.position.z < -6 && player.position.z > -9, `z ${player.position.z}`)
  assert.ok(Math.abs(player.position.x) < 1e-6)
})

test('a wall stops the walker short of its surface', () => {
  const player = new Player()
  player.teleport(0, 0, 'walk')
  step(player, world({wallZ: -5}), 4, {moveZ: 1})
  assert.ok(player.position.z > -5 + 0.3 && player.position.z < -4.5, `z ${player.position.z}`)
})

test('a diagonal push into a wall slides along it', () => {
  const player = new Player()
  player.teleport(0, 0, 'walk')
  player.yaw = -Math.PI / 4
  step(player, world({wallZ: -3}), 3, {moveZ: 1})
  assert.ok(player.position.x > 3, `x ${player.position.x}`)
  assert.ok(player.position.z > -3)
})

test('jumping leaves the ground and lands again', () => {
  const player = new Player()
  player.teleport(0, 0, 'walk')
  const terrain = world()
  step(player, terrain, 0.2)
  let peak = 0
  const controls = {...idleControls(), jump: true}
  player.update(1 / 60, controls, terrain)
  for (let i = 0; i < 120; i++) {
    player.update(1 / 60, idleControls(), terrain)
    peak = Math.max(peak, player.position.y - EYE)
  }
  assert.ok(peak > 0.5, `peak ${peak}`)
  assert.equal(player.grounded, true)
  assert.ok(Math.abs(player.position.y - EYE) < 0.05)
})

test('flying keeps the requested altitude and refuses to sink into the ground', () => {
  const player = new Player()
  player.teleport(0, 0, 'fly', 90)
  const terrain = world()
  step(player, terrain, 0.1)
  assert.ok(Math.abs(player.position.y - 90) < 1e-9)
  step(player, terrain, 6, {down: true})
  assert.ok(player.position.y >= MIN_AGL - 1e-6, `y ${player.position.y}`)
})

test('resnap lifts a buried player back above the new ground', () => {
  const player = new Player()
  player.teleport(0, 0, 'fly', 120)
  step(player, world(), 0.1)
  player.shiftY(1500)
  assert.ok(player.position.y < -1000)
  player.resnap(world())
  assert.ok(Math.abs(player.position.y - 120) < 1e-9)
  const walker = new Player()
  walker.teleport(0, 0, 'walk')
  step(walker, world(), 0.1)
  walker.shiftY(-40)
  walker.resnap(world())
  assert.ok(Math.abs(walker.position.y - EYE) < 1e-9)
})
