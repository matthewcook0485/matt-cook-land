// Web Audio synthesis. The mix has one stereo bus per landscape type. Nearby
// zones contribute energy and signed bearing, so crossing between adjacent
// zones does not double the volume or leave a stationary source behind.
export function soundField(zones, x, y, yaw) {
  const field = {}
  const east = Math.cos(yaw), north = -Math.sin(yaw)
  for (const { type, x: sx, y: sy, r } of zones) {
    const dx = sx - x, dy = sy - y, d = Math.hypot(dx, dy)
    if (d >= r) continue
    const weight = Math.pow(1 - (d / r) ** 2, 2)
    const group = field[type] ??= { level: 0, pan: 0, total: 0 }
    group.level = Math.max(group.level, weight)
    group.pan += weight * (east * dx + north * dy) / Math.max(8, d)
    group.total += weight
  }
  for (const item of Object.values(field)) item.pan /= item.total
  return field
}

export class Landscape {
  constructor() {
    this.enabled = false
    this.buses = {}
    this.last = 0
    this.nextBird = 0
    this.nextRail = 0
    this.distance = 0
  }
  init() {
    const ctx = this.ctx = new AudioContext()
    const master = this.master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    const noise = this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    for (const [type, cutoff] of Object.entries({ park: 1200, road: 190, water: 620, rail: 330, motor: 180 })) {
      const filter = ctx.createBiquadFilter(), volume = ctx.createGain(), pan = ctx.createStereoPanner()
      filter.type = 'lowpass'
      filter.frequency.value = cutoff
      volume.gain.value = 0
      filter.connect(volume).connect(pan).connect(master)
      const source = ctx.createBufferSource()
      source.buffer = noise
      source.loop = true
      source.connect(filter)
      source.start(0, Math.random() * 2)
      this.buses[type] = { filter, volume, pan }
    }
    const motor = this.motor = ctx.createOscillator()
    motor.type = 'triangle'
    motor.frequency.value = 35
    motor.connect(this.buses.motor.filter)
    motor.start()
  }
  async toggle() {
    if (!this.ctx) this.init()
    const ctx = this.ctx
    this.enabled = !this.enabled
    if (this.enabled) await ctx.resume()
    if (ctx.state !== 'closed') this.master.gain.setTargetAtTime(this.enabled ? .62 : 0, ctx.currentTime, .04)
    return this.enabled
  }
  pulse(frequency, end, span, level, output = this.master, delay = 0) {
    if (!this.enabled) return
    const ctx = this.ctx, start = ctx.currentTime + delay
    const wave = frequency ? ctx.createOscillator() : ctx.createBufferSource()
    const amp = ctx.createGain()
    if (frequency) {
      wave.frequency.setValueAtTime(frequency, start)
      wave.frequency.exponentialRampToValueAtTime(end, start + span)
    } else {
      wave.buffer = this.noise
      wave.playbackRate.value = end
    }
    amp.gain.setValueAtTime(.001, start)
    amp.gain.exponentialRampToValueAtTime(level, start + .012)
    amp.gain.exponentialRampToValueAtTime(.0001, start + span)
    wave.connect(amp).connect(output)
    wave.start(start)
    wave.stop(start + span)
  }
  cue(type) {
    if (type === 'horn') {
      this.pulse(394, 385, .49, .18)
      this.pulse(486, 481, .49, .14)
    } else if (type === 'gear') this.pulse(142, 41, .32, .24)
    else {
      this.pulse(674, 677, .32, .092)
      this.pulse(1001, 1002, .44, .062, this.master, .11)
    }
  }
  tick(p, zones, dt) {
    if (!this.enabled) return
    const t = this.ctx.currentTime
    if (t - this.last > .065) {
      this.last = t
      const field = soundField(zones, p.x, p.y, p.yaw + p.look)
      const levels = { park: .13, water: .27 + Math.sin(t * 2.1) * .064, road: .37, rail: .16, motor: .14 }
      field.motor = { level: p.driving ? .44 + Math.abs(p.speed) / 29 : 0, pan: 0 }
      this.motor.frequency.setTargetAtTime(35 + Math.abs(p.speed) * 3.1, t, .08)
      for (const [type, bus] of Object.entries(this.buses)) {
        bus.volume.gain.setTargetAtTime((field[type]?.level ?? 0) * levels[type], t, .13)
        bus.pan.pan.setTargetAtTime((field[type]?.pan ?? 0) * .85, t, .13)
      }
      if (field.park && t >= this.nextBird) {
        this.nextBird = t + 3 + Math.random() * 6
        this.pulse(1520, 2720, .23, .35, this.buses.park.volume)
        this.pulse(2300, 1720, .19, .28, this.buses.park.volume, .23)
      }
      if (field.rail && t >= this.nextRail) {
        this.nextRail = t + 18
        for (const pitch of [238, 299, 356]) this.pulse(pitch, pitch * .97, 2.1, .34, this.buses.rail.volume)
      }
    }
    if (!p.driving) {
      this.distance += p.stride * dt
      if (this.distance > .8 + p.stride * .088) {
        this.distance = 0
        this.pulse(0, .29, .13, .086)
        this.pulse(108, 43, .17, .076)
      }
    }
  }
  dispose() {
    this.enabled = false
    this.ctx?.close().catch(() => {})
  }
}
