import { cell } from './contract.js'

const tiers = ['far', 'mid', 'near']
const range = (x, y, b) => Math.hypot(Math.max(0, b[0] - x, x - b[2]), Math.max(0, b[1] - y, y - b[3]))
export function plan(m, p, reach, showShell) {
  const { x, y, yaw, speed } = p
  const lead = Math.min(120, Math.max(-50, speed * 4))
  const u = x + Math.sin(yaw) * lead,
    v = y + Math.cos(yaw) * lead
  const tasks = []
  function add(tile, part, asset, priority) {
    if (asset) tasks.push({ key: tile + '/' + part, tile, part, asset, priority })
  }
  const size = m.tile,
    r = Math.ceil((reach.far + Math.abs(lead)) / size + 0.5)
  const a = Math.round(x / size),
    b = Math.round(y / size)
  for (let i = a - r; i <= a + r; i++)
    for (let j = b - r; j <= b + r; j++) {
      const tile = i + '_' + j,
        t = m.tiles[tile]
      if (!t) continue
      const dist = range(x, y, t.bounds),
        look = range(u, v, t.bounds)
      const d = Math.min(dist, look + 18)
      for (const k of tiers) {
        if (d <= reach[k]) add(tile, k, t[k], d + { far: 0, mid: 14, near: 36 }[k])
      }
      if (d <= reach.far && d > reach.mid) add(tile, 'canopy', t.canopy, d + 65)
    }
  if (showShell) add('base', 'shell', m.special.shell, 75)
  for (const k of ['car', 'cockpit']) add('base', k, m.special[k], p.driving ? 1 : 110)
  const modelPriority = new Map()
  for (const { asset, priority } of tasks)
    for (const name of Object.keys(asset.instances || {}))
      modelPriority.set(name, Math.min(modelPriority.get(name) ?? Infinity, priority + 3))
  for (const [key, priority] of modelPriority) add('model', key, m.models[key], priority)
  return tasks.sort((a, b) => a.priority - b.priority)
}
export class Stream {
  constructor(pack, view, report) {
    this.pack = pack
    this.view = view
    this.report = report
    this.worker = new Worker('./worker.js', { type: 'module' })
    this.worker.onmessage = ({ data }) => this.receive(data)
    this.worker.onerror = (e) => report('Renderer worker unavailable. ' + e.message, true)
    this.jobs = new Map()
    this.live = new Map()
    this.fail = new Map()
    this.seq = 0
    this.pending = []
    this.bytes = 0
  }
  event(job, phase) {
    if (job.tile === 'model' || job.tile === 'base') return
    window.dispatchEvent(new CustomEvent('atlas:tile', { detail: { tile: job.tile, phase, tier: job.part } }))
  }
  complete(tile) {
    const item = this.pack.tiles[tile]
    return !!item && tiers.every((k) => !item[k] || this.live.has(tile + '/' + k))
  }
  receive({ seq, data, error }) {
    const job = this.jobs.get(seq)
    if (!job) return
    this.jobs.delete(seq)
    if (error) {
      const tries = (this.fail.get(job.key)?.tries ?? 0) + 1
      this.fail.set(job.key, { tries, until: performance.now() + Math.min(10000, tries * 850) })
      if (tries >= 3) this.report('Cannot load ' + job.key + '. ' + error, this.tile === job.tile)
    } else {
      this.fail.delete(job.key)
      this.pending.push({ ...job, data })
    }
    this.pump()
  }
  pump() {
    const busy = new Set([...this.jobs.values(), ...this.pending].map((t) => t.key))
    for (const job of this.order) {
      if (this.jobs.size >= 5 || this.pending.length >= 5) break
      if (this.live.has(job.key) || busy.has(job.key) || this.fail.get(job.key)?.until > performance.now())
        continue
      this.event(job, 'request')
      this.jobs.set(++this.seq, job)
      this.worker.postMessage({ seq: this.seq, asset: job.asset })
    }
  }
  update(p, reach, shell) {
    const tile = (this.tile = cell(this.pack, p.x, p.y))
    const stamp = [
      tile,
      Math.round(p.x / 4),
      Math.round(p.y / 4),
      Math.round(p.speed / 3),
      Math.round(p.yaw * 4),
      reach.far,
      shell,
      p.driving,
    ].join(':')
    if (stamp !== this.stamp) {
      this.stamp = stamp
      this.order = plan(this.pack, p, reach, shell)
      this.keep = new Set(this.order.map((j) => j.key))
      for (const key of this.fail.keys()) if (!this.keep.has(key)) this.fail.delete(key)
      for (const [seq, j] of this.jobs)
        if (!this.keep.has(j.key)) {
          this.jobs.delete(seq)
          this.worker.postMessage({ seq })
        }
      this.pending = this.pending.filter((j) => this.keep.has(j.key))
      for (const [key, slot] of this.live) {
        if (this.keep.has(key)) continue
        if (slot.tile === 'model') continue
        // Keep a short hysteresis band without drawing coarse canopies twice.
        const t = this.pack.tiles[slot.tile]
        if (
          t &&
          slot.part !== 'canopy' &&
          range(p.x, p.y, t.bounds) < reach[slot.part] + 22 &&
          this.bytes < reach.limit
        )
          continue
        this.live.delete(key)
        this.view.release(slot)
        this.bytes -= slot.bytes
      }
    }
    const start = performance.now()
    this.pending.sort((a, b) => a.priority - b.priority)
    while (this.pending.length) {
      const item = this.pending.shift()
      const slot = this.view.upload(item)
      this.live.set(item.key, slot)
      this.bytes += slot.bytes
      this.event(item, 'ready')
      if (performance.now() - start > 2.6 || slot.bytes > 900000) break
    }
    this.pump()
    return this.complete(tile)
  }
  dispose() {
    this.worker.terminate()
    this.pending.length = 0
    this.live.clear()
    this.jobs.clear()
  }
}
