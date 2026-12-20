export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const distance = (x, y, p) => Math.hypot(x - p[0], y - p[1])
export const heading = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1])
export function contains(p, x, y) {
  let odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [u, v] = p[i],
      [a, b] = p[j]
    if (v > y != b > y && x < ((a - u) * (y - v)) / (b - v) + u) odd = !odd
  }
  return odd
}
export function inside(r, x, y) {
  return contains(r[0], x, y) && !r.slice(1).some((p) => contains(p, x, y))
}
export function projection(x, y, a, b) {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    d = u * u + v * v
  const t = d ? clamp(((x - a[0]) * u + (y - a[1]) * v) / d, 0, 1) : 0
  const p = [a[0] + t * u, a[1] + t * v]
  return { p, d: distance(x, y, p) }
}
export function touches(p, x, y, r) {
  if (contains(p, x, y)) return true
  for (let i = 0; i < p.length; i++) if (projection(x, y, p[i], p[(i + 1) % p.length]).d < r) return true
  return false
}
class Grid {
  constructor() {
    this.cells = new Map()
  }
  key(x, y) {
    return Math.floor(x / 48) * 65536 + Math.floor(y / 48)
  }
  add(p, v, pad = 3) {
    let l = 1e7,
      b = 1e7,
      r = -1e7,
      t = -1e7
    for (const [x, y] of p) {
      l = Math.min(l, x)
      r = Math.max(r, x)
      b = Math.min(b, y)
      t = Math.max(t, y)
    }
    for (let i = Math.floor((l - pad) / 48); i <= Math.floor((r + pad) / 48); i++)
      for (let j = Math.floor((b - pad) / 48); j <= Math.floor((t + pad) / 48); j++) {
        const k = i * 65536 + j
        if (!this.cells.has(k)) this.cells.set(k, [])
        this.cells.get(k).push(v)
      }
  }
  get(x, y) {
    return this.cells.get(this.key(x, y)) || []
  }
}
export class World {
  constructor(pkg, heights) {
    this.pkg = pkg
    this.heights = heights
    this.walls = new Grid()
    this.roads = new Grid()
    this.ponds = new Grid()
    for (const b of pkg.buildings) for (const p of b.parts || [b.p]) this.walls.add(p, p)
    for (const p of pkg.obstacles) this.walls.add(p, p)
    for (const w of pkg.water) this.ponds.add(w[0], w)
    this.all = []
    for (const road of pkg.roads)
      for (let i = 1; i < road.p.length; i++) {
        const a = road.p[i - 1],
          b = road.p[i],
          s = { a, b, road, yaw: heading(a, b) }
        this.roads.add([a, b], s, 40)
        this.all.push(s)
      }
  }
  nearStop(x, y) {
    let nearest = null,
      range = 5
    for (const stop of this.pkg.stops || []) {
      const d = distance(x, y, stop.pose)
      if (d < range) {
        range = d
        nearest = stop
      }
    }
    return nearest
  }
  elevation(x, y) {
    const g = this.pkg.grid,
      n = g.width,
      h = this.heights,
      u = clamp((x - g.west) / g.step, 0, n - 1.000001),
      v = clamp((g.north - y) / g.step, 0, n - 1.000001)
    const i = Math.floor(u),
      j = Math.floor(v),
      k = j * n + i,
      a = u - i,
      b = v - j
    return (
      g.scale *
      (a + b <= 1
        ? h[k] * (1 - a - b) + h[k + 1] * a + h[k + n] * b
        : h[k + n + 1] * (a + b - 1) + h[k + n] * (1 - a) + h[k + 1] * (1 - b))
    )
  }
  floor(x, y) {
    for (const d of this.pkg.decks) {
      const a = Math.abs(x - d.x),
        b = Math.abs(y - d.y)
      if (Math.max(a, b, (a + b) * Math.SQRT1_2) <= d.r) return d.z
      for (const [l, r, s, n, z, t = z] of [d.ramp, ...d.steps])
        if (x >= l && x <= r && y >= s && y <= n) return z + ((t - z) * (y - s)) / (n - s)
    }
    return this.elevation(x, y) + 0.095
  }
  road(x, y, global = false) {
    let best = null
    for (const s of global ? this.all : this.roads.get(x, y)) {
      const q = projection(x, y, s.a, s.b)
      if (!best || q.d < best.d) best = { ...q, ...s }
    }
    return best
  }
  wet(x, y) {
    return this.ponds.get(x, y).some((w) => inside(w, x, y))
  }
  clear(x, y, r = 0.28, room = null) {
    if (room)
      return !room.collision.some(([l, b, e, t]) => x >= l - r && x <= e + r && y >= b - r && y <= t + r)
    const h = this.pkg.hull
    if (Math.hypot(x - h.center[0], y - h.center[2]) > h.deck_radius - r - 2) return false
    if (this.walls.get(x, y).some((p) => touches(p, x, y, r))) return false
    if (this.wet(x, y)) {
      const s = this.road(x, y)
      if (!s || s.d > s.road.w) return false
    }
    return true
  }
  driveClear(x, y, yaw) {
    return [-1.3, 0, 1.3].every((k) => this.clear(x + Math.sin(yaw) * k, y + Math.cos(yaw) * k, 0.96))
  }
  safe(x, y, room = null) {
    for (let k = 0; k < 42; k++)
      for (let i = 0; i < Math.max(1, 6 * k); i++) {
        const a = (i * Math.PI) / (3 * k || 1),
          u = x + Math.sin(a) * k * 0.5,
          v = y + Math.cos(a) * k * 0.5
        if (this.clear(u, v, 0.28, room)) return [u, v]
      }
    return null
  }
}
export class Player {
  constructor(world) {
    this.world = world
    this.follow = false
    this.go(world.pkg.start)
  }
  go([x, y, yaw], room = null) {
    if (room && !this.world.pkg.rooms?.includes(room)) return false
    const p = this.world.safe(x, y, room)
    if (!p) return false
    this.x = p[0]
    this.y = p[1]
    this.room = room
    this.yaw = yaw
    this.pitch = room?.id ? 0 : 0.075
    this.speed = 0
    this.driving = false
    this.look = 0
    return true
  }
  drive() {
    if (this.room) return false
    if (this.driving) {
      const pose = [this.x, this.y, this.yaw]
      return this.go(pose)
    }
    const s = this.world.road(this.x, this.y, true)
    if (!s) return false
    const a = s.yaw + (Math.cos(this.yaw - s.yaw) < 0 ? Math.PI : 0)
    for (const v of [0, 3, -3, 6, -6, 9, -9, 12, -12]) {
      const x = s.p[0] + v * Math.sin(a),
        y = s.p[1] + v * Math.cos(a)
      if (!this.world.driveClear(x, y, a)) continue
      Object.assign(this, { x, y, yaw: a, driving: true, speed: 0, look: 0, pitch: 0 })
      return true
    }
    return false
  }
  tick(dt, { move = 0, side = 0, turn = 0, run = false, brake = false } = {}) {
    const drive = this.driving
    const target = drive ? (brake ? 0 : move * (move < 0 ? 8 : 24)) : move * (run ? 5.5 : 2.35)
    this.speed += clamp(
      target - this.speed,
      -dt * (drive ? (brake ? 23 : move ? 10 : 4) : 22),
      dt * (drive ? 6.4 : 22),
    )
    const spin = drive ? Math.sign(this.speed) * clamp(Math.abs(this.speed) / 4, 0, 1) * 1.52 : 1.9
    const next = this.yaw + (drive ? clamp(side + turn, -1, 1) : turn) * dt * spin
    if (!drive || this.world.driveClear(this.x, this.y, next)) this.yaw = next
    const stride = drive ? 0 : side * (run ? 4 : 2.35)
    const dx = dt * (Math.sin(this.yaw) * this.speed + Math.cos(this.yaw) * stride)
    const dy = dt * (Math.cos(this.yaw) * this.speed - Math.sin(this.yaw) * stride)
    if (!dx && !dy) return
    if (drive) {
      if (this.world.driveClear(this.x + dx, this.y + dy, this.yaw)) {
        this.x += dx
        this.y += dy
      } else this.speed = 0
    } else {
      if (this.world.clear(this.x + dx, this.y, 0.28, this.room)) this.x += dx
      if (this.world.clear(this.x, this.y + dy, 0.28, this.room)) this.y += dy
    }
  }
  action() {
    const { x, y, room } = this
    if (this.driving) return
    if (room) {
      for (const d of room.doors)
        if (distance(x, y, d.exit) < 2.1) return { label: 'Step outside', pose: d.outside, room: null }
      return room.spots
        .filter((s) => Math.hypot(s.x - x, s.y - y) < (s.r || 2.2))
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
    }
    for (const r of this.world.pkg.rooms || [])
      for (const d of r.doors)
        if (distance(x, y, d.outside) < 3.6) return { label: 'Enter ' + r.name, room: r, pose: d.inside }
    const stop = this.world.nearStop(x, y)
    if (stop) return { label: 'About ' + stop.name, stop }
  }
}
