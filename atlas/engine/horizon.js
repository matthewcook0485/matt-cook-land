// Offline shoreline field. One 10 m cell for each quarter of a Canton height
// quad. The high bit denotes actual rendered water. The low bits retain
// crown height in metres and a two-bit horizontal spread from the instance.
export function bakeHorizon(g, readGeo, grid) {
  const n = 2 * (grid.width - 1)
  if (!Number.isInteger(n) || n < 2 || n > 4096 || !(grid.step > 0)) throw Error('Invalid horizon grid')
  const spacing = grid.step / 2
  const cells = new Uint8Array(n * n)
  const east = (x) => (x - grid.west) / spacing
  const south = (z) => (grid.north + z) / spacing
  function water(data, i) {
    const ax = east(data.getInt32(i, true) * 0.001),
      ay = south(data.getInt32(i + 8, true) * 0.001)
    const bx = east(data.getInt32(i + 12, true) * 0.001),
      by = south(data.getInt32(i + 20, true) * 0.001)
    const cx = east(data.getInt32(i + 24, true) * 0.001),
      cy = south(data.getInt32(i + 32, true) * 0.001)
    const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (!cross) return
    // Scan the original clipped water triangles, not a board-sized rectangle
    // around lakes. Islands and open channels remain distinct.
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
      x1 = Math.min(n - 1, Math.floor(Math.max(ax, bx, cx) - 0.5))
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
      y1 = Math.min(n - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((x + 0.5 - ax) * (cy - ay) - (y + 0.5 - ay) * (cx - ax)) / cross
        const v = ((y + 0.5 - ay) * (bx - ax) - (x + 0.5 - ax) * (by - ay)) / cross
        if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) cells[y * n + x] |= 128
      }
  }
  for (const tile of Object.values(g.tiles)) {
    for (const asset of [tile.far, tile.mid]) {
      if (!asset || (asset !== tile.far && !Object.keys(asset.instances).some((n) => n.startsWith('Tree '))))
        continue
      const raw = readGeo(asset)
      const data = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
      const start = 16 + data.getUint32(8, true) * 32,
        end = start + asset.triangles * 40
      if (asset === tile.far) {
        for (let i = start; i < end; i += 40) if (data.getUint8(i + 39) === 4) water(data, i)
      }
      let offset = end
      for (const [name, count] of Object.entries(asset.instances)) {
        if (!name.startsWith('Tree ')) {
          offset += 28 * count
          continue
        }
        for (let k = 0; k < count; k++, offset += 28) {
          const x = Math.floor(east(data.getFloat32(offset, true)))
          const y = Math.floor(south(data.getFloat32(offset + 8, true)))
          if (x < 0 || x >= n || y < 0 || y >= n) continue
          const h = Math.max(1, Math.min(31, Math.round(12 * data.getFloat32(offset + 16, true))))
          const radius = 5 * Math.max(data.getFloat32(offset + 12, true), data.getFloat32(offset + 20, true))
          const value = 4 * h + Math.min(3, Math.max(0, Math.round((radius - 2) * 0.5)))
          const id = y * n + x
          cells[id] = (cells[id] & 128) | Math.max(cells[id] & 127, value)
        }
      }
    }
  }
  return Buffer.from(cells).toString('base64')
}

const bins = 1024
const perRad = bins / (2 * Math.PI)
const encode = (x) => Math.round(Math.min(255, Math.max(0, x * 1024 + 48)))
const dx = new Float32Array(bins),
  dz = new Float32Array(bins)
for (let i = 0; i < bins; i++) {
  dx[i] = Math.sin((i + 0.5) / perRad)
  dz[i] = -Math.cos((i + 0.5) / perRad)
}

// The texture is north at U=0, east at .25. R and G are the slopes to the
// highest crown and bare terrain. B carries atmospheric depth. A distinguishes
// a water foreground from a dry horizon and marks where the far shore begins.
export class Horizon {
  constructor(tile = 240) {
    this.tile = tile
    this.data = new Uint8Array(bins * 4)
    this.top = new Float32Array(bins)
    this.ground = new Float32Array(bins)
    this.depth = new Float32Array(bins)
    this.edge = new Float32Array(bins)
  }
  prepare(world) {
    const n = 2 * (world.data.grid.width - 1),
      encoded = world.data.horizon
    if (!Number.isSafeInteger(n) || n < 2 || n > 4096) throw Error('Invalid horizon width')
    if (encoded != null && (typeof encoded !== 'string' || encoded.length !== 4 * Math.ceil((n * n) / 3)))
      throw Error('Invalid horizon field')
    const field = (this.field =
      encoded && Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : new Uint8Array(n * n))
    if (field.length !== n * n) throw Error('Mismatched horizon cells')
    if (encoded && !Uint8Array.fromBase64) {
      const bytes = atob(encoded)
      if (bytes.length !== field.length) throw Error('Mismatched horizon cells')
      for (let i = 0; i < field.length; i++) field[i] = bytes.charCodeAt(i)
    }
    this.world = world
    this.n = n
  }
  update(world, cam, far) {
    const { x, y, z } = cam
    if (
      this.world === world &&
      this.far === far &&
      (x - this.x) ** 2 + (z - this.z) ** 2 < 16 &&
      Math.abs(y - this.y) < 0.35
    )
      return false
    if (this.world !== world) this.prepare(world)
    this.x = x
    this.y = y
    this.z = z
    this.far = far
    const { field, n, ground, top, depth, edge } = this
    const { scale, step, width, west, north } = world.data.grid
    const inv = 2 / step,
      cx = (x - west) * inv,
      cz = (north + z) * inv
    const heights = world.heights
    const range = Math.min(this.tile * 9, 2160)
    const start = Math.max(115, Math.min(260, far * 0.51))
    const waterStart = Math.min(n * step * 0.063, 100, start * 0.76)
    // Terrain varies more slowly than the crowns. Sample every other angle.
    // Ray spacing increases with range to bound costs when driving.
    for (let q = 0; q < bins; q += 2) {
      const sx = dx[q] * inv,
        sz = dz[q] * inv
      let slope = -0.022,
        distance = range,
        lake = 0,
        dry = 0
      for (let d = Math.min(waterStart, 72); d < range; d += Math.min(42, 8 + d * 0.019)) {
        const col = cx + d * sx,
          row = cz + d * sz
        if (col < 0 || row < 0 || col >= n || row >= n) break
        const water = field[(row | 0) * n + (col | 0)] & 128
        const ht = heights[Math.round(row * 0.5) * width + Math.round(col * 0.5)] * scale
        if (water) {
          if (!dry && d >= waterStart) lake = (ht - y) / d
          continue
        }
        if (d < start * 0.7) continue
        dry++
        const candidate = (ht - y) / d
        if (candidate > slope) {
          slope = candidate
          distance = d
        }
      }
      // The small harbor has an open-water edge beyond its local elevation data.
      if (!dry) {
        slope = -0.002
        if (lake) lake = -0.001
      }
      ground[q] = slope
      depth[q] = distance
      edge[q] = lake ? Math.max(36, Math.min(202, 128 + lake * 1536)) : 0
    }
    for (let q = 1; q < bins; q += 2) {
      const next = (q + 1) & 1023
      ground[q] = (ground[q - 1] + ground[next]) * 0.5
      depth[q] = (depth[q - 1] + depth[next]) * 0.5
      edge[q] = (edge[q - 1] + edge[next]) * 0.5
    }
    top.set(ground)
    // Project each crown over its full angular width. A variable-radius arc
    // prevents needle-like spokes when the camera passes a grid boundary.
    const trees = Math.min(range, 1500),
      fade = 1 / Math.max(48, start * 0.32)
    const minSq = start * start,
      maxSq = trees * trees
    const x0 = Math.max(0, Math.floor(cx - trees * inv)),
      x1 = Math.min(n - 1, Math.ceil(cx + trees * inv))
    const z0 = Math.max(0, Math.floor(cz - trees * inv)),
      z1 = Math.min(n - 1, Math.ceil(cz + trees * inv))
    for (let j = z0; j <= z1; j++) {
      const dz = (j + 0.5 - cz) / inv,
        r = j * n,
        h = ((j + 1) >> 1) * width
      for (let i = x0; i <= x1; i++) {
        const crown = field[r + i] & 127
        if (!crown) continue
        const dx = (i + 0.5 - cx) / inv,
          sq = dx * dx + dz * dz
        if (sq < minSq || sq > maxSq) continue
        const d = Math.sqrt(sq)
        const ht = crown >> 2
        const peak = (heights[h + ((i + 1) >> 1)] * scale + ht - y) / d
        const center = Math.atan2(dx, -dz) * perRad - 0.5
        const radius = ((5.2 + 1.8 * (crown & 3)) * perRad) / d + 0.67
        const blend = Math.min(1, (d - start) * fade)
        for (let k = Math.ceil(center - radius); k <= center + radius; k++) {
          const q = k & 1023,
            t = (k - center) / radius
          const limb = peak - ((0.31 * ht) / d) * (1 - Math.sqrt(Math.max(0, 1 - t * t)))
          const slope = ground[q] + (limb - ground[q]) * blend
          if (slope > top[q]) {
            top[q] = slope
            depth[q] = d
          }
        }
      }
    }
    for (let q = 0; q < bins; q++) {
      const i = q * 4
      const smooth = 0.18 * (top[(q - 1) & 1023] + top[(q + 1) & 1023]) + 0.64 * top[q]
      this.data[i] = encode(Math.max(smooth, ground[q]))
      this.data[i + 1] = encode(ground[q])
      // A gap only one bin wide between two lobes of the same wood
      // shouldn't turn an entire vertical slice of leaves to distant haze.
      const a = (q - 1) & 1023,
        b = (q + 1) & 1023
      const front = Math.min(depth[q], Math.max(depth[a], depth[b]))
      const metres =
        (depth[(q - 2) & 1023] + depth[(q + 2) & 1023] + 2 * (depth[a] + depth[b]) + 4 * front) * 0.1
      this.data[i + 2] = Math.round(255 * Math.min(1, metres / range))
      this.data[i + 3] = Math.round(edge[q])
    }
    return true
  }
}
