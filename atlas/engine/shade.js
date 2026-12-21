import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture.js'
import { Constants } from '@babylonjs/core/Engines/constants.js'
import { expand, fetchAsset, requireThat } from './contract.js'

// Four adjacent orthographic depth sheets. The neighbourhood changes only
// when the projected observer passes a tile centre, away from visible seams.
export class LightCache {
  constructor(scene, m, refresh, report) {
    this.m = m
    this.refresh = refresh
    this.report = report
    this.slots = new Map()
    this.grid = new Uint8Array(2048 * 2048 * 2)
    this.tex = new RawTexture(this.grid, 2048, 2048, Constants.TEXTUREFORMAT_RG, scene, false, false, 1)
    this.offset = [1e5, 1e5]
  }
  async load(i, j, asset, signal) {
    const key = i + '_' + j
    const bytes = new Uint8Array(await expand(await fetchAsset(asset, signal), 2097152))
    const n = asset.resolution
    requireThat(n * n * 2 === bytes.length && 1024 % n === 0, 'Invalid sunlight cache')
    if (!signal.aborted) {
      this.slots.set(key, { i, j, bytes, n })
      this.dirty = true
    }
  }
  update(x, y, h) {
    const i = Math.floor((x + (0.76 / 0.59) * h) / 240),
      j = Math.floor((y + (0.32 / 0.59) * h) / 240)
    if (i !== this.i || j !== this.j) {
      this.i = i
      this.j = j
      this.stop?.abort()
      this.stop = new AbortController()
      const needed = new Set()
      for (let u = i; u < i + 2; u++)
        for (let v = j; v < j + 2; v++) {
          const key = u + '_' + v
          needed.add(key)
          const a = this.m.tiles[key]?.shadow
          if (a && !this.slots.has(key))
            this.load(u, v, a, this.stop.signal).catch((e) => {
              if (e.name !== 'AbortError') this.report(e.message)
            })
        }
      for (const key of this.slots.keys()) if (!needed.has(key)) this.slots.delete(key)
      this.dirty = true
    }
    if (!this.dirty) return
    this.dirty = false
    this.offset = [240 * i - 120, 240 * j - 120]
    this.grid.fill(0)
    for (const s of this.slots.values()) {
      const k = s.n / 1024
      for (let r = 0; r < 1024; r++) {
        const dst = 2 * ((r + 1024 * (s.j - j)) * 2048 + 1024 * (s.i - i)),
          src = 2 * s.n * Math.floor(r * k)
        if (k === 1) this.grid.set(s.bytes.subarray(src, src + 2048), dst)
        else
          for (let a = 0; a < 1024; a++) {
            const u = src + 2 * Math.floor(a * k)
            this.grid[dst + 2 * a] = s.bytes[u]
            this.grid[dst + 2 * a + 1] = s.bytes[u + 1]
          }
      }
    }
    this.tex.update(this.grid)
    this.refresh()
  }
  dispose() {
    this.stop?.abort()
    this.slots.clear()
  }
}
