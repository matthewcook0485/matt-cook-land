export type SourceKind = 'google' | 'ion' | 'open'
export type QualityName = 'low' | 'medium' | 'high' | 'ultra'
export type QualityChoice = 'auto' | QualityName

export interface Capabilities {
  mobile: boolean
  memoryGB: number
  devicePixelRatio: number
  cores: number
}

export interface QualityLevel {
  name: QualityName
  pixelRatioCap: number
  // Screen-space error in pixels the tile selection aims for; lower loads finer tiles.
  errorTarget: number
  cacheMaxMB: number
  cacheMinMB: number
  downloadJobs: number
  parseJobs: number
}

export const LEVELS: Record<QualityName, QualityLevel> = {
  low: {name: 'low', pixelRatioCap: 1, errorTarget: 40, cacheMaxMB: 160, cacheMinMB: 110, downloadJobs: 8, parseJobs: 2},
  medium: {name: 'medium', pixelRatioCap: 1.25, errorTarget: 24, cacheMaxMB: 260, cacheMinMB: 190, downloadJobs: 12, parseJobs: 3},
  high: {name: 'high', pixelRatioCap: 1.75, errorTarget: 16, cacheMaxMB: 430, cacheMinMB: 320, downloadJobs: 20, parseJobs: 4},
  ultra: {name: 'ultra', pixelRatioCap: 2.5, errorTarget: 8, cacheMaxMB: 800, cacheMinMB: 600, downloadJobs: 25, parseJobs: 6},
}

export function detectCapabilities(): Capabilities {
  const nav = globalThis.navigator as (Navigator & {deviceMemory?: number}) | undefined
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(nav?.userAgent ?? '')
  return {
    mobile: coarse || mobileUA,
    memoryGB: nav?.deviceMemory ?? (coarse || mobileUA ? 3 : 8),
    devicePixelRatio: globalThis.devicePixelRatio ?? 1,
    cores: nav?.hardwareConcurrency ?? 4,
  }
}

export function autoLevel(caps: Capabilities): QualityName {
  if (caps.mobile) return caps.memoryGB >= 6 && caps.cores >= 8 ? 'medium' : 'low'
  if (caps.memoryGB >= 8 && caps.cores >= 8) return 'high'
  return 'medium'
}

export function resolveLevel(choice: QualityChoice, caps: Capabilities): QualityLevel {
  return LEVELS[choice === 'auto' ? autoLevel(caps) : choice]
}

export interface GovernorState {
  scale: number
  errorBoost: number
}

// Keeps frame time near the target by lowering render resolution first and tile detail second,
// and restores both only after sustained headroom so quality does not oscillate.
export class QualityGovernor {
  scale = 1
  errorBoost = 0
  avgMs = 0

  private accumulated = 0
  private frames = 0
  private headroom = 0

  private readonly targetMs: number
  private readonly minScale: number
  private readonly maxBoost: number
  private readonly windowMs: number

  constructor(targetMs = 1000 / 55, minScale = 0.5, maxBoost = 32, windowMs = 500) {
    this.targetMs = targetMs
    this.minScale = minScale
    this.maxBoost = maxBoost
    this.windowMs = windowMs
  }

  reset(): void {
    this.accumulated = 0
    this.frames = 0
    this.headroom = 0
  }

  // Returns true when scale or errorBoost changed.
  sample(dtMs: number): boolean {
    this.accumulated += Math.min(dtMs, 100)
    this.frames++
    if (this.accumulated < this.windowMs) return false
    this.avgMs = this.accumulated / this.frames
    this.accumulated = 0
    this.frames = 0
    const before = `${this.scale}|${this.errorBoost}`

    if (this.avgMs > this.targetMs * 1.12) {
      this.headroom = 0
      if (this.scale > this.minScale + 1e-6) this.scale = Math.max(this.minScale, this.scale - 0.08)
      else this.errorBoost = Math.min(this.maxBoost, this.errorBoost + 4)
    } else {
      const raised = Math.min(1, this.scale + 0.05)
      // GPU cost grows roughly with pixel count, so predict before spending the headroom.
      const predicted = this.avgMs * (raised / this.scale) ** 2
      if (this.errorBoost > 0 || (this.scale < 1 && predicted < this.targetMs * 0.92)) this.headroom++
      else this.headroom = 0
      if (this.headroom >= 4) {
        this.headroom = 0
        if (this.errorBoost > 0) this.errorBoost = Math.max(0, this.errorBoost - 4)
        else this.scale = raised
      }
    }
    return before !== `${this.scale}|${this.errorBoost}`
  }
}
