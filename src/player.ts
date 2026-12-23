import {Vector3} from 'three'

export interface Vec3Like {
  x: number
  y: number
  z: number
}

export interface Surface {
  y: number
  normal: Vec3Like
}

export interface Wall {
  distance: number
  normal: Vec3Like
}

// What the player needs to know about the world; the tile renderer and test doubles both implement it.
export interface Terrain {
  groundAt(x: number, z: number, fromY: number, maxDrop: number): Surface | null
  wallAhead(from: Vector3, direction: Vector3, far: number): Wall | null
}

export interface Controls {
  moveX: number
  moveZ: number
  lookX: number
  lookY: number
  jump: boolean
  down: boolean
  sprint: boolean
  speedWheel: number
}

export type Mode = 'walk' | 'fly'

export const EYE = 1.7
export const RADIUS = 0.35
export const STEP = 0.6
export const SNAP = 0.9
export const GRAVITY = 22
export const JUMP_SPEED = 6.2
export const WALK_SPEED = 4.2
export const SPRINT_SPEED = 9
export const MIN_AGL = 2.2
export const MAX_PITCH = Math.PI / 2 - 0.02
const TERMINAL = 60
const SPAWN_PROBE_FROM = 4000
const SPAWN_PROBE_DROP = 8000

export function idleControls(): Controls {
  return {moveX: 0, moveZ: 0, lookX: 0, lookY: 0, jump: false, down: false, sprint: false, speedWheel: 0}
}

export interface Pose {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
}

export class Player {
  readonly position = new Vector3(0, 350, 0)
  yaw = 0
  pitch = -0.2
  mode: Mode = 'fly'
  grounded = false
  groundKnown = false
  groundY = 0
  agl = 0
  waiting = true
  stalled = false
  flySpeed = 30
  speed = 0

  private readonly velocity = new Vector3()
  private readonly probe = new Vector3()
  private readonly direction = new Vector3()
  private spawn: {mode: Mode; agl: number} | null = {mode: 'fly', agl: 120}

  forward(target = new Vector3()): Vector3 {
    const cp = Math.cos(this.pitch)
    return target.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp)
  }

  teleport(x: number, z: number, mode: Mode, agl = 120): void {
    this.position.x = x
    this.position.z = z
    this.velocity.set(0, 0, 0)
    this.grounded = false
    this.waiting = true
    this.spawn = {mode, agl}
    this.mode = mode
  }

  setPose(pose: Pose): void {
    this.position.set(pose.x, pose.y, pose.z)
    this.yaw = pose.yaw
    this.pitch = pose.pitch
    this.velocity.set(0, 0, 0)
    this.spawn = null
    this.waiting = false
    this.grounded = false
  }

  setMode(mode: Mode): void {
    if (mode === this.mode) return
    this.mode = mode
    this.velocity.set(0, 0, 0)
    this.grounded = false
    if (mode === 'walk') this.pitch = Math.max(-0.6, Math.min(0.6, this.pitch))
  }

  shiftY(dy: number): void {
    this.position.y -= dy
    this.groundY -= dy
  }

  // After the world is re-levelled, coarse tiles can leave the player buried under finer ones;
  // put them back at the same height above whatever ground is there now.
  resnap(terrain: Terrain): void {
    if (this.spawn) return
    const hit = terrain.groundAt(this.position.x, this.position.z, SPAWN_PROBE_FROM, SPAWN_PROBE_DROP)
    if (!hit) return
    this.groundY = hit.y
    this.position.y = hit.y + (this.mode === 'walk' ? EYE : Math.max(this.agl, MIN_AGL))
    this.velocity.y = 0
  }

  update(dt: number, controls: Controls, terrain: Terrain): void {
    dt = Math.min(dt, 0.1)
    this.yaw = wrap(this.yaw - controls.lookX)
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch - controls.lookY))
    if (this.spawn) {
      this.updateSpawn(terrain)
      return
    }
    if (this.mode === 'walk') this.updateWalk(dt, controls, terrain)
    else this.updateFly(dt, controls, terrain)
  }

  private updateSpawn(terrain: Terrain): void {
    const spawn = this.spawn!
    const hit = terrain.groundAt(this.position.x, this.position.z, SPAWN_PROBE_FROM, SPAWN_PROBE_DROP)
    if (!hit) {
      this.waiting = true
      return
    }
    this.groundY = hit.y
    this.groundKnown = true
    this.agl = spawn.agl
    this.position.y = hit.y + (spawn.mode === 'walk' ? EYE : spawn.agl)
    this.mode = spawn.mode
    this.grounded = spawn.mode === 'walk'
    this.waiting = false
    this.spawn = null
  }

  private updateWalk(dt: number, controls: Controls, terrain: Terrain): void {
    const {position, velocity} = this
    const topSpeed = controls.sprint ? SPRINT_SPEED : WALK_SPEED
    const sinY = Math.sin(this.yaw)
    const cosY = Math.cos(this.yaw)
    const wishX = (-sinY * controls.moveZ + cosY * controls.moveX) * topSpeed
    const wishZ = (-cosY * controls.moveZ - sinY * controls.moveX) * topSpeed
    const rate = 1 - Math.exp(-(this.grounded ? 14 : 2.5) * dt)
    velocity.x += (wishX - velocity.x) * rate
    velocity.z += (wishZ - velocity.z) * rate
    this.speed = Math.hypot(velocity.x, velocity.z)

    const feet = position.y - EYE
    let dx = velocity.x * dt
    let dz = velocity.z * dt
    if (dx * dx + dz * dz > 1e-8) [dx, dz] = this.slide(terrain, dx, dz, feet)
    const nx = position.x + dx
    const nz = position.z + dz
    this.stalled = false

    if (this.grounded) {
      const hit = terrain.groundAt(nx, nz, feet + STEP, STEP + SNAP)
      if (hit) {
        position.x = nx
        position.z = nz
        this.groundY = hit.y
        const rise = 1 - Math.exp(-20 * dt)
        position.y += (hit.y + EYE - position.y) * rise
        if (controls.jump) {
          velocity.y = JUMP_SPEED
          this.grounded = false
        }
      } else if (terrain.groundAt(nx, nz, feet + STEP, 400)) {
        position.x = nx
        position.z = nz
        this.grounded = false
        velocity.y = 0
      } else {
        this.stalled = true
        velocity.x = velocity.z = 0
      }
    } else {
      velocity.y = Math.max(-TERMINAL, velocity.y - GRAVITY * dt)
      const hit = terrain.groundAt(nx, nz, feet + 0.5, Math.max(400, 0.5 + Math.abs(velocity.y) * dt))
      if (!hit) {
        this.stalled = true
        velocity.y = 0
        velocity.x = velocity.z = 0
      } else {
        position.x = nx
        position.z = nz
        const newFeet = feet + velocity.y * dt
        this.groundY = hit.y
        if (velocity.y <= 0 && newFeet <= hit.y) {
          position.y = hit.y + EYE
          velocity.y = 0
          this.grounded = true
        } else {
          position.y = newFeet + EYE
        }
      }
    }
    this.agl = Math.max(0, position.y - EYE - this.groundY)
  }

  // Moves the capsule up to walls, then slides the remainder along them (two passes handle corners).
  private slide(terrain: Terrain, dx: number, dz: number, feet: number): [number, number] {
    const {position, probe, direction} = this
    let x = 0
    let z = 0
    let remX = dx
    let remZ = dz
    for (let pass = 0; pass < 2; pass++) {
      const len = Math.hypot(remX, remZ)
      if (len < 1e-5) break
      direction.set(remX / len, 0, remZ / len)
      let nearest: {distance: number; nx: number; nz: number} | null = null
      for (const h of [0.45, 1.25]) {
        probe.set(position.x + x, feet + h, position.z + z)
        const wall = terrain.wallAhead(probe, direction, len + RADIUS)
        if (wall && Math.abs(wall.normal.y) < 0.7 && (!nearest || wall.distance < nearest.distance)) {
          nearest = {distance: wall.distance, nx: wall.normal.x, nz: wall.normal.z}
        }
      }
      if (!nearest) {
        x += remX
        z += remZ
        break
      }
      const allowed = Math.max(0, nearest.distance - RADIUS)
      if (allowed >= len) {
        x += remX
        z += remZ
        break
      }
      const nlen = Math.hypot(nearest.nx, nearest.nz) || 1
      const nx = nearest.nx / nlen
      const nz = nearest.nz / nlen
      x += direction.x * allowed
      z += direction.z * allowed
      const restX = direction.x * (len - allowed)
      const restZ = direction.z * (len - allowed)
      const into = restX * nx + restZ * nz
      remX = restX - nx * into
      remZ = restZ - nz * into
    }
    return [x, z]
  }

  private updateFly(dt: number, controls: Controls, terrain: Terrain): void {
    const {position, velocity, direction} = this
    if (controls.speedWheel !== 0) {
      this.flySpeed = Math.max(4, Math.min(1500, this.flySpeed * Math.exp(controls.speedWheel * 0.12)))
    }
    const speed = this.flySpeed * (controls.sprint ? 4 : 1)
    this.forward(direction)
    const sinY = Math.sin(this.yaw)
    const cosY = Math.cos(this.yaw)
    const rise = (controls.jump ? 1 : 0) - (controls.down ? 1 : 0)
    const tx = (direction.x * controls.moveZ + cosY * controls.moveX) * speed
    const ty = (direction.y * controls.moveZ + rise) * speed
    const tz = (direction.z * controls.moveZ - sinY * controls.moveX) * speed
    const k = 1 - Math.exp(-5 * dt)
    velocity.x += (tx - velocity.x) * k
    velocity.y += (ty - velocity.y) * k
    velocity.z += (tz - velocity.z) * k
    this.speed = velocity.length()

    let mx = velocity.x * dt
    let my = velocity.y * dt
    let mz = velocity.z * dt
    const travel = Math.hypot(mx, my, mz)
    if (travel > 1e-4) {
      direction.set(mx / travel, my / travel, mz / travel)
      const wall = terrain.wallAhead(position, direction, travel + 1.5)
      if (wall && wall.distance < travel + 1.5) {
        const allowed = Math.max(0, wall.distance - 1.5)
        const rest = travel - allowed
        const into = (direction.x * wall.normal.x + direction.y * wall.normal.y + direction.z * wall.normal.z) * rest
        mx = direction.x * allowed + direction.x * rest - wall.normal.x * into
        my = direction.y * allowed + direction.y * rest - wall.normal.y * into
        mz = direction.z * allowed + direction.z * rest - wall.normal.z * into
        if (wall.distance < 1.5) {
          velocity.multiplyScalar(0.5)
        }
      }
    }
    position.x += mx
    position.y += my
    position.z += mz

    const floor = terrain.groundAt(position.x, position.z, position.y + 50, 6000)
    if (floor) {
      this.groundY = floor.y
      this.groundKnown = true
      this.stalled = false
      if (position.y < floor.y + MIN_AGL) {
        position.y = floor.y + MIN_AGL
        if (velocity.y < 0) velocity.y = 0
      }
    }
    this.agl = Math.max(0, position.y - this.groundY)
  }
}

function wrap(a: number): number {
  return a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2))
}

// Smooth scripted flight through poses for the overview and city tour.
export class Autopilot {
  active = false
  private legs: {from: Pose; to: Pose; duration: number}[] = []
  private index = 0
  private time = 0
  private loop = false

  start(player: Player, poses: Pose[], speed: number, loop: boolean): void {
    const here: Pose = {x: player.position.x, y: player.position.y, z: player.position.z, yaw: player.yaw, pitch: player.pitch}
    const chain = [here, ...poses]
    this.legs = []
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i - 1]
      const b = chain[i]
      const distance = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
      this.legs.push({from: a, to: b, duration: Math.max(2.5, distance / speed)})
    }
    if (loop && poses.length > 1) {
      const a = poses[poses.length - 1]
      const b = poses[0]
      this.legs.push({from: a, to: b, duration: Math.max(2.5, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / speed)})
    }
    this.index = 0
    this.time = 0
    this.loop = loop
    this.active = this.legs.length > 0
  }

  stop(): void {
    this.active = false
  }

  update(dt: number, player: Player): void {
    if (!this.active) return
    const leg = this.legs[this.index]
    this.time += Math.min(dt, 0.1)
    const t = Math.min(1, this.time / leg.duration)
    const e = t * t * (3 - 2 * t)
    const {from, to} = leg
    let dyaw = to.yaw - from.yaw
    dyaw -= Math.PI * 2 * Math.round(dyaw / (Math.PI * 2))
    player.setPose({
      x: from.x + (to.x - from.x) * e,
      y: from.y + (to.y - from.y) * e,
      z: from.z + (to.z - from.z) * e,
      yaw: from.yaw + dyaw * e,
      pitch: from.pitch + (to.pitch - from.pitch) * e,
    })
    player.mode = 'fly'
    if (t >= 1) {
      this.time = 0
      this.index++
      if (this.index >= this.legs.length) {
        if (this.loop) this.index = 0
        else this.active = false
      }
    }
  }
}
