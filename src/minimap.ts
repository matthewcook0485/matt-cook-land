import {CITY_EXTENT} from './geo.ts'
import type {Street, StreetIndex} from './streets.ts'

export const ZOOMS = [260, 900, 3200, 7000] as const

interface Bounds {
  street: Street
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

const STYLE: Record<string, {color: string; width: number}> = {
  secondary: {color: '#f4c55c', width: 3.2},
  secondary_link: {color: '#f4c55c', width: 2.4},
  tertiary: {color: '#ffffff', width: 2.8},
  residential: {color: '#dfe5ea', width: 2},
  unclassified: {color: '#dfe5ea', width: 2},
  service: {color: '#8b97a1', width: 1},
  footway: {color: '#7ea36a', width: 0.8},
  cycleway: {color: '#7ea36a', width: 0.8},
  track: {color: '#9a8a6a', width: 0.8},
}

export class Minimap {
  zoom = 0
  private readonly ctx: CanvasRenderingContext2D
  private readonly bounds: Bounds[]
  private readonly canvas: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement, index: StreetIndex) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2D canvas unavailable')
    this.ctx = ctx
    this.bounds = index.data.streets.map(street => {
      let minX = Infinity
      let maxX = -Infinity
      let minZ = Infinity
      let maxZ = -Infinity
      for (let i = 0; i < street.pts.length; i += 2) {
        minX = Math.min(minX, street.pts[i])
        maxX = Math.max(maxX, street.pts[i])
        minZ = Math.min(minZ, street.pts[i + 1])
        maxZ = Math.max(maxZ, street.pts[i + 1])
      }
      return {street, minX, maxX, minZ, maxZ}
    })
  }

  cycleZoom(): number {
    this.zoom = (this.zoom + 1) % ZOOMS.length
    return ZOOMS[this.zoom]
  }

  draw(px: number, pz: number, yaw: number): void {
    const {ctx, canvas} = this
    const size = canvas.width
    const half = size / 2
    const radius = ZOOMS[this.zoom]
    const scale = half / radius
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, size, size)
    ctx.save()
    ctx.beginPath()
    ctx.arc(half, half, half - 2, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = '#1b2a31'
    ctx.fillRect(0, 0, size, size)

    const cos = Math.cos(yaw)
    const sin = Math.sin(yaw)
    ctx.setTransform(cos * scale, sin * scale, -sin * scale, cos * scale, half, half)
    ctx.translate(-px, -pz)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    ctx.strokeStyle = '#4f7f78'
    ctx.lineWidth = 2 / scale
    ctx.strokeRect(CITY_EXTENT.minX, CITY_EXTENT.minZ, CITY_EXTENT.maxX - CITY_EXTENT.minX, CITY_EXTENT.maxZ - CITY_EXTENT.minZ)

    const reach = radius * 1.45
    const minorCutoff = radius > 3000
    for (const b of this.bounds) {
      if (b.maxX < px - reach || b.minX > px + reach || b.maxZ < pz - reach || b.minZ > pz + reach) continue
      const style = STYLE[b.street.kind] ?? STYLE.service
      if (minorCutoff && style.width < 2) continue
      ctx.strokeStyle = style.color
      ctx.lineWidth = Math.max(style.width * 1.6, 1.2 / scale)
      ctx.beginPath()
      const p = b.street.pts
      ctx.moveTo(p[0], p[1])
      for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
      ctx.stroke()
    }
    ctx.restore()

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = '#ff5a3c'
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = size * 0.02
    ctx.beginPath()
    ctx.moveTo(half, half - size * 0.07)
    ctx.lineTo(half + size * 0.05, half + size * 0.05)
    ctx.lineTo(half, half + size * 0.025)
    ctx.lineTo(half - size * 0.05, half + size * 0.05)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = '#ffffff55'
    ctx.lineWidth = size * 0.012
    ctx.beginPath()
    ctx.arc(half, half, half - 2, 0, Math.PI * 2)
    ctx.stroke()

    // North marker rotates with the map.
    const nx = half - Math.sin(yaw) * (half - size * 0.1) * -1
    const nz = half - Math.cos(yaw) * (half - size * 0.1)
    ctx.fillStyle = '#ffffff'
    ctx.font = `bold ${Math.round(size * 0.11)}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('N', nx, nz)
  }
}
