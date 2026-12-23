// Named-street lookup over the OSM road graph (local metres, x east, z south).

export interface Street {
  name: string
  kind: string
  width: number
  mph: number
  oneway: boolean
  pts: number[]
}

export interface StreetData {
  origin: [number, number]
  controls: [number, number, string][]
  streets: Street[]
}

export interface StreetHit {
  street: Street
  distance: number
  x: number
  z: number
}

export interface Place {
  name: string
  x: number
  z: number
  length: number
}

const CELL = 64

function cellKey(i: number, j: number): number {
  return (i + 4096) * 8192 + (j + 4096)
}

function closestOnSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax
  const dz = bz - az
  const len2 = dx * dx + dz * dz
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2)) : 0
  const x = ax + dx * t
  const z = az + dz * t
  return {x, z, d: Math.hypot(px - x, pz - z)}
}

export function polylineLength(pts: number[]): number {
  let total = 0
  for (let i = 2; i < pts.length; i += 2) total += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])
  return total
}

export function pointAlong(pts: number[], distance: number): {x: number; z: number} {
  let left = distance
  for (let i = 2; i < pts.length; i += 2) {
    const seg = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])
    if (left <= seg && seg > 0) {
      const t = left / seg
      return {x: pts[i - 2] + (pts[i] - pts[i - 2]) * t, z: pts[i - 1] + (pts[i + 1] - pts[i - 1]) * t}
    }
    left -= seg
  }
  return {x: pts[pts.length - 2], z: pts[pts.length - 1]}
}

export class StreetIndex {
  readonly places: Place[]
  readonly data: StreetData
  private readonly grid = new Map<number, [Street, number][]>()

  constructor(data: StreetData) {
    this.data = data
    const best = new Map<string, Place>()
    for (const street of data.streets) {
      if (!street.name) continue
      const {pts} = street
      for (let i = 0; i + 3 < pts.length; i += 2) {
        const i0 = Math.floor(Math.min(pts[i], pts[i + 2]) / CELL)
        const i1 = Math.floor(Math.max(pts[i], pts[i + 2]) / CELL)
        const j0 = Math.floor(Math.min(pts[i + 1], pts[i + 3]) / CELL)
        const j1 = Math.floor(Math.max(pts[i + 1], pts[i + 3]) / CELL)
        for (let a = i0; a <= i1; a++) {
          for (let b = j0; b <= j1; b++) {
            const key = cellKey(a, b)
            const bucket = this.grid.get(key)
            if (bucket) bucket.push([street, i]); else this.grid.set(key, [[street, i]])
          }
        }
      }
      const length = polylineLength(pts)
      const mid = pointAlong(pts, length / 2)
      const known = best.get(street.name)
      if (!known || length > known.length) best.set(street.name, {name: street.name, x: mid.x, z: mid.z, length})
    }
    this.places = [...best.values()].sort((a, b) => a.name.localeCompare(b.name))
  }

  nearest(x: number, z: number, maxDistance = 30): StreetHit | null {
    const reach = Math.ceil(maxDistance / CELL)
    const ci = Math.floor(x / CELL)
    const cj = Math.floor(z / CELL)
    let best: StreetHit | null = null
    for (let a = ci - reach; a <= ci + reach; a++) {
      for (let b = cj - reach; b <= cj + reach; b++) {
        for (const [street, i] of this.grid.get(cellKey(a, b)) ?? []) {
          const p = street.pts
          const hit = closestOnSegment(x, z, p[i], p[i + 1], p[i + 2], p[i + 3])
          // Wider roads win ties so a side street does not mask the avenue the player is standing on.
          const score = hit.d - street.width * 0.15
          if (hit.d <= maxDistance && (!best || score < best.distance - best.street.width * 0.15)) {
            best = {street, distance: hit.d, x: hit.x, z: hit.z}
          }
        }
      }
    }
    return best
  }

  search(query: string, limit = 8): Place[] {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const starts: Place[] = []
    const contains: Place[] = []
    for (const place of this.places) {
      const name = place.name.toLowerCase()
      if (name.startsWith(q)) starts.push(place)
      else if (name.includes(q)) contains.push(place)
    }
    return [...starts, ...contains].slice(0, limit)
  }
}

export async function loadStreets(url: string): Promise<StreetIndex> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`streets: ${response.status}`)
  return new StreetIndex((await response.json()) as StreetData)
}
