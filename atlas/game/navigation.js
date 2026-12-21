// Pure simulation. Coordinates are metres east and north; angles are clockwise
// radians from north. Neither rendering nor tile arrival changes this database.
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const sq = x => x * x
const valid = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite)
const point = p => valid(p, 2) && Math.max(Math.abs(p[0]), Math.abs(p[1])) < 1e5
const line = p => Array.isArray(p) && p.length >= 2 && p.every(point)
const ring = p => line(p) && p.length >= 3
const unique = arr => arr.every(s => typeof s.id === 'string' ? s.id.length : Number.isInteger(s.id)) &&
  new Set(arr.map(e => String(e.id))).size === arr.length
const list = (array, test) => Array.isArray(array) && array.every(test)

function validate(n, elevations) {
  const g = n?.grid
  if (n?.version !== 1 || !/^[a-z0-9_-]+$/.test(n.id) || !n.title || !valid(n.start, 3) ||
      !valid(n.extent, 3) || n.extent[2] <= 0 || n.extent[2] > 50000 ||
      !g || !Number.isInteger(g.width) || g.width < 2 || !Number.isFinite(g.west + g.north + g.step + g.scale) ||
      !(g.scale > 0 && g.step > 0) || !(elevations instanceof Int16Array) || elevations.length !== g.width ** 2 ||
      !list(n.spawns, s => valid(s.pose, 3) && s.name && typeof s.name === 'string') ||
      !list(n.roads, r => line(r.p) && r.w > 0 && r.w < 100 && typeof r.name === 'string') ||
      !list(n.buildings, b => ring(b.p) && (b.parts === undefined || b.parts.length && list(b.parts, ring))) ||
      !list(n.obstacles, ring) || ![n.city, n.water, n.park].every(layer => list(layer, rings => rings.length && list(rings, ring))) ||
      !list(n.canopies ?? [], row => valid(row, 2) && Number.isInteger(row[0]) &&
        row[0] >= 0 && row[0] < n.obstacles.length && row[1] > 0 && row[1] <= 50) ||
      !list(n.decks, d => Number.isFinite(d.x + d.y + d.z + d.r) && d.r > 0 &&
        list([d.ramp, ...d.steps], s => (valid(s, 5) || valid(s, 6)) && s[1] > s[0] && s[3] > s[2])) ||
      !list(n.sound, s => Number.isFinite(s.x + s.y + s.r) && s.r > 0 && ['park','water','rail','road'].includes(s.type)) ||
      ![n.spawns, n.roads, n.buildings, n.sound].every(unique)) throw Error('Invalid navigation or terrain data')
}

// Uniform broad phase. Records near a cell boundary are stored in both cells.
// The reference cap prevents a damaged polygon from allocating an unbounded grid.
class Index {
  constructor(size) {
    this.size = size
    this.cells = new Map()
    this.entries = 0
  }
  at(x, y) {
    return this.cells.get(Math.floor(x / this.size) * 65536 + Math.floor(y / this.size)) ?? []
  }
  put(left, bottom, right, top, value) {
    const i = Math.floor(left / this.size), j = Math.floor(bottom / this.size)
    const endX = Math.floor(right / this.size), endY = Math.floor(top / this.size)
    this.entries += (endX - i + 1) * (endY - j + 1)
    if (this.entries > 2e6) throw Error('Spatial index budget exceeded')
    for (let a = i; a <= endX; a++) {
      for (let b = j; b <= endY; b++) {
        const key = 65536 * a + b
        if (!this.cells.has(key)) this.cells.set(key, [])
        this.cells.get(key).push(value)
      }
    }
  }
  polygon(points, margin, item) {
    let l = Infinity, s = Infinity, r = -Infinity, n = -Infinity
    for (const [x, y] of points) {
      l = Math.min(l, x); s = Math.min(s, y)
      r = Math.max(r, x); n = Math.max(n, y)
    }
    this.put(l - margin, s - margin, r + margin, n + margin, { l, s, r, n, item })
  }
}

// Even/odd interior test plus closest edge to a disk. Radius zero is used for
// water polygons, where interior islands must stay walkable.
function contact(points, x, y, radius) {
  let inside = false, prev = points[points.length - 1]
  for (const next of points) {
    const dx = next[0] - prev[0], dy = next[1] - prev[1]
    const u = x - prev[0], v = y - prev[1]
    if ((next[1] > y) !== (prev[1] > y) && u < dx * v / dy) inside = !inside
    if (radius > 0) {
      const f = clamp((u * dx + v * dy) / (dx * dx + dy * dy || 1), 0, 1)
      if (sq(u - f * dx) + sq(v - f * dy) < radius * radius) return true
    }
    prev = next
  }
  return inside
}

function decodeStems(data) {
  if (!data) return new Int32Array()
  if (typeof data !== 'string' || data.length > 5000000) throw Error('Invalid stem data')
  const raw = atob(data)
  if (raw.length % 5 !== 0) throw Error('Invalid stem length')
  const out = new Int32Array(raw.length / 5 * 3)
  for (let i = 0, j = 0; i < raw.length; i += 5, j += 3) {
    const bits = raw.charCodeAt(i + 4)
    out[j] = ((raw.charCodeAt(i) << 16 | raw.charCodeAt(i + 1) << 24) >> 15) + (bits & 1)
    out[j + 1] = ((raw.charCodeAt(i + 2) << 16 | raw.charCodeAt(i + 3) << 24) >> 15) + ((bits >> 1) & 1)
    out[j + 2] = bits >> 2
  }
  return out
}

export class Navigation {
  constructor(nav, elevations) {
    validate(nav, elevations)
    this.data = nav
    this.heights = elevations
    this.walls = new Index(24)
    this.shore = new Index(96)
    this.lanes = new Index(64)
    this.trunks = new Index(24)
    this.segments = []
    this.stems = decodeStems(nav.stems)
    this.canopies = (nav.canopies ?? []).map(([index, radius]) => {
      const ring = nav.obstacles[index]
      let x = 0, y = 0
      for (const p of ring) {
        x += p[0]
        y += p[1]
      }
      return [x / ring.length, y / ring.length, radius]
    })
    for (const b of nav.buildings) {
      for (const p of b.parts ?? [b.p]) this.walls.polygon(p, 4, p)
    }
    for (const p of nav.obstacles) this.walls.polygon(p, 4, p)
    for (const water of nav.water) this.shore.polygon(water[0], 0, water)
    for (let i = 0; i < this.stems.length; i += 3) {
      const x = this.stems[i] / 10, y = this.stems[i + 1] / 10
      this.trunks.put(x - 5, y - 5, x + 5, y + 5, i)
    }
    for (const road of nav.roads) {
      for (let i = 1; i < road.p.length; i++) {
        const [x, y] = road.p[i - 1], [u, v] = road.p[i]
        const dx = u - x, dy = v - y, size = dx * dx + dy * dy
        if (!size) continue
        const seg = { x, y, dx, dy, road, yaw: Math.atan2(dx, dy), size }
        this.segments.push(seg)
        this.lanes.put(Math.min(x,u) - 50, Math.min(y,v) - 50, Math.max(x,u) + 50, Math.max(y,v) + 50, seg)
      }
    }
  }

  road(x, y, global = false, namedOnly = false) {
    let best = Infinity, station, match
    for (const lane of global ? this.segments : this.lanes.at(x, y)) {
      if (namedOnly && !lane.road.name) continue
      const { dx, dy, size } = lane, u = x - lane.x, v = y - lane.y
      const projection = (dx * u + dy * v) / size
      const t = clamp(projection, 0, 1), d2 = sq(u - t * dx) + sq(v - t * dy)
      if (d2 < best) {
        best = d2
        station = projection
        match = lane
      }
    }
    if (!match) return null
    const t = clamp(station, 0, 1)
    return { road: match.road, yaw: match.yaw, d: Math.sqrt(best), station,
      p: [match.x + t * match.dx, match.y + t * match.dy] }
  }

  elevation(x, y) {
    const { width, north, west, step, scale } = this.data.grid
    const east = clamp((x - west) / step, 0, width - 1)
    const south = clamp((north - y) / step, 0, width - 1)
    const i = Math.min(width - 2, Math.floor(east)), j = Math.min(width - 2, Math.floor(south))
    const row = j * width + i, h = this.heights, u = east - i, v = south - j
    // Match the diagonal in the authored terrain mesh. Bilinear interpolation
    // visibly lifts shoes off the steeper triangles.
    return scale * (u + v <= 1
      ? h[row] + (h[row + 1] - h[row]) * u + (h[row + width] - h[row]) * v
      : h[row + width + 1] * (u + v - 1) + h[row + 1] * (1 - v) + h[row + width] * (1 - u))
  }

  floor(x, y) {
    for (const deck of this.data.decks) {
      const u = Math.abs(x - deck.x), v = Math.abs(y - deck.y)
      if (u <= deck.r && v <= deck.r && u + v <= deck.r * Math.SQRT2) return deck.z
      for (const [lo, hi, s, n, z, end = z] of [deck.ramp, ...deck.steps]) {
        if (lo <= x && x <= hi && s <= y && y <= n) return z + (end - z) * (y - s) / (n - s)
      }
    }
    return this.elevation(x, y) + .095
  }

  wet(x, y) {
    for (const { l, r, s, n, item } of this.shore.at(x, y)) {
      if (x < l || y < s || x > r || y > n) continue
      if (contact(item[0], x, y, 0) && !item.some((hole, i) => i && contact(hole, x, y, 0))) return true
    }
    return false
  }

  clear(x, y, radius = .28) {
    const [cx, cy, limit] = this.data.extent
    if (!Number.isFinite(x + y + radius) || radius < 0 || radius > 4 ||
        sq(x - cx) + sq(y - cy) > sq(limit - radius)) return false
    for (const { l, r, s, n, item } of this.walls.at(x, y)) {
      if (x < l - radius || y < s - radius || x > r + radius || y > n + radius) continue
      if (contact(item, x, y, radius)) return false
    }
    for (const i of this.trunks.at(x, y)) {
      if (sq(x - this.stems[i] / 10) + sq(y - this.stems[i + 1] / 10) < sq(radius + this.stems[i + 2] / 100)) return false
    }
    if (!this.wet(x, y)) return true
    const crossing = this.road(x, y)
    return !!crossing && crossing.station >= 0 && crossing.station <= 1 && crossing.d + radius <= crossing.road.w
  }

  driveClear(x, y, yaw) {
    // Five overlapping disks cover the car from bumper to bumper. At each
    // midpoint their union still has a half-width above 0.95 m.
    const dx = .65 * Math.sin(yaw), dy = .65 * Math.cos(yaw)
    for (let i = -2; i <= 2; i++) if (!this.clear(x + dx * i, y + dy * i, 1.01)) return false
    return true
  }

  safe(x, y) {
    if (this.clear(x, y)) return [x, y]
    // A map tap may land under a roof. Restrict relocation to the same block.
    for (let d = .5; d <= 20; d += .5) {
      const steps = Math.ceil(8 * d)
      for (let i = 0; i < steps; i++) {
        const a = 2 * Math.PI * i / steps, u = x + d * Math.sin(a), v = y + d * Math.cos(a)
        if (this.clear(u, v)) return [u, v]
      }
    }
    return null
  }

  nearby(x, y, range = 10) {
    let result
    for (const stop of this.data.spawns) {
      const d = Math.hypot(x - stop.pose[0], y - stop.pose[1])
      if (d < range) {
        result = stop
        range = d
      }
    }
    return result
  }
}

export class Traveler {
  constructor(world) {
    this.world = world
    this.follow = true
    this.cockpit = false
    if (!this.goto(world.data.start)) throw Error('Start point is obstructed')
  }

  goto(pose) {
    if (!valid(pose, 3)) return false
    const p = this.world.safe(pose[0], pose[1])
    if (!p) return false
    this.x = p[0]
    this.y = p[1]
    this.yaw = pose[2]
    this.pitch = .075
    this.look = 0
    this.speed = 0
    this.stride = 0
    this.driving = false
    return true
  }

  drive() {
    if (this.driving) return this.goto([this.x, this.y, this.yaw])
    const lane = this.world.road(this.x, this.y, true)
    if (!lane) return false
    const yaw = lane.yaw + (Math.cos(lane.yaw - this.yaw) < 0 ? Math.PI : 0)
    for (const d of [0, 2, -2, 4, -4, 7, -7, 10, -10]) {
      const x = lane.p[0] + d * Math.sin(yaw), y = lane.p[1] + d * Math.cos(yaw)
      if (!this.world.driveClear(x, y, yaw)) continue
      Object.assign(this, { x, y, yaw, driving: true, speed: 0, pitch: 0, stride: 0, look: 0 })
      return true
    }
    return false
  }

  step(seconds, { move = 0, side = 0, turn = 0, fast = false } = {}) {
    // Bound sweeps to 20 cm at maximum speed, including on a stalled frame.
    const duration = clamp(seconds, 0, .2)
    const steps = Math.max(1, Math.ceil(duration * (this.driving ? 120 : 60)))
    const dt = duration / steps, drive = this.driving
    const norm = drive ? 1 : Math.max(1, Math.hypot(move, side))
    const walking = (fast ? 5.5 : 2.35) / norm
    const target = drive ? (fast ? 0 : move * (move < 0 ? 8 : 24)) : move * walking
    const stride = drive ? 0 : walking * side
    const startX = this.x, startY = this.y
    for (let i = 0; i < steps; i++) {
      const slow = fast ? 24 : !move ? 4.4 : move * this.speed < 0 ? 12 : 6.4
      const gain = dt * (drive ? slow : 22)
      this.speed += clamp(target - this.speed, -gain, gain)
      const turnRate = drive
        ? clamp(side + turn, -1, 1) * 1.52 * clamp(this.speed / 4, -1, 1)
        : 1.9 * turn
      const yaw = this.yaw + dt * turnRate
      if (turnRate && (!drive || this.world.driveClear(this.x, this.y, yaw))) this.yaw = yaw
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw)
      const x = this.x + dt * (s * this.speed + c * stride), y = this.y + dt * (c * this.speed - s * stride)
      if (x === this.x && y === this.y) continue
      if (drive) {
        if (this.world.driveClear(x, y, this.yaw)) {
          this.x = x
          this.y = y
        } else this.speed = 0
      } else if (this.world.clear(x, y)) {
        this.x = x
        this.y = y
      } else if (this.world.clear(x, this.y)) this.x = x
      else if (this.world.clear(this.x, y)) this.y = y
    }
    this.stride = duration ? Math.hypot(this.x - startX, this.y - startY) / duration : 0
  }
}
