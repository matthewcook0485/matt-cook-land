// All sounds are synthesized locally. City packages supply metre-based zones.
// Heading is clockwise from north. No Web Audio objects until a user gesture.
const clamp = x => Math.min(1, Math.max(0, x))
const range = (a, b) => a + Math.random() * (b - a)
const automate = (param, value, now, tau) => param?.setTargetAtTime(value, now, tau)

export function nearSounds(zones, x, y, yaw) {
  const levels = {park: 0, water: 0, road: 0, rail: 0}
  const pans = {park: 0, water: 0, road: 0, rail: 0}
  const rightX = Math.cos(yaw), rightY = -Math.sin(yaw)
  for (const [east, north, radius, kind] of zones) {
    const dx = east - x, dy = north - y
    const d = Math.hypot(dx, dy)
    if (d >= radius) continue
    const w = 1 - d / radius
    const gain = w * w * (3 - 2 * w)
    if (gain <= levels[kind]) continue
    levels[kind] = gain
    pans[kind] = (dx * rightX + dy * rightY) / Math.max(14, d)
  }
  return {levels, pans}
}

export class Sound {
  constructor(zones = []) {
    this.zones = zones
    this.muted = false
    this.nextBed = this.nextStep = this.stride = 0
    this.nextAccent = 2
    this.side = 1
    this.previousSpeed = this.load = 0
    this.visibility = () => {
      const ctx = this.ctx
      if (!ctx || ctx.state === 'closed') return
      if (this.muted || document.hidden) ctx.suspend().catch(() => {})
      else ctx.resume().catch(() => {})
    }
  }

  start() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Context || this.muted) return
    if (!this.ctx) {
      try {
        this.init(new Context())
        document.addEventListener('visibilitychange', this.visibility)
      } catch (error) {
        this.close()
        console.warn('Audio unavailable', error)
        return
      }
    }
    if (this.ctx.state !== 'running') this.visibility()
  }

  mute(value) {
    this.muted = !!value
    if (!this.muted) this.start()
    else this.visibility()
  }

  close() {
    globalThis.document?.removeEventListener('visibilitychange', this.visibility)
    const ctx = this.ctx
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {})
    this.ctx = null
    this.nextBed = this.nextStep = 0
    this.nextAccent = 2
  }

  init(ctx) {
    this.ctx = ctx
    this.master = ctx.createGain()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -15
    limiter.ratio.value = 6
    limiter.attack.value = .005
    limiter.release.value = .16
    this.master.gain.value = .83
    this.master.connect(limiter).connect(ctx.destination)
    this.foley = ctx.createGain()
    this.foley.connect(this.master)
    // Early reflections are short, asymmetric and dark. No feedback loop.
    this.reflections = ctx.createGain()
    this.reflections.gain.value = 0
    this.foley.connect(this.reflections)
    for (const [delay, pan, amp] of [[.023, -.55, .29], [.049, .6, .22], [.088, .25, .12]]) {
      const tap = ctx.createDelay(.12), tone = ctx.createBiquadFilter()
      const send = ctx.createGain()
      tap.delayTime.value = delay
      tone.frequency.value = 2390
      send.gain.value = amp
      this.reflections.connect(tap).connect(tone).connect(send)
      this.pan(send, this.master, pan)
    }
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
    const pcm = this.noise.getChannelData(0)
    for (let i = 0; i < pcm.length; i++) pcm[i] = range(-1, 1)
    this.beds = ['air', 'street', 'rustle', 'shore', 'motor', 'tires', 'whine', 'room']
      .map(name => this.bed(name))
  }

  pan(node, out, value) {
    if (!this.ctx.createStereoPanner) {
      node.connect(out)
      return
    }
    const pan = this.ctx.createStereoPanner()
    pan.pan.value = value
    node.connect(pan).connect(out)
    return pan.pan
  }

  source(type, hz) {
    const ctx = this.ctx
    if (type === 'noise') {
      const node = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
      node.buffer = this.noise
      node.loop = true
      filter.type = 'bandpass'
      filter.frequency.value = hz
      filter.Q.value = .86
      node.connect(filter)
      return {node, output: filter, pitch: filter.frequency}
    }
    const node = ctx.createOscillator()
    if (type === 'motor') {
      const gains = new Float32Array([0, .56, 1, .45, .27, .17, .09, .13, .07, .03, .04])
      node.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(gains.length), gains))
    } else node.type = type
    node.frequency.value = hz
    return {node, output: node, pitch: node.frequency}
  }

  bed(name) {
    const type = name === 'motor' ? name : ['room', 'whine'].includes(name) ? 'sine' : 'noise'
    const {node, output, pitch} = this.source(type, 80)
    const volume = this.ctx.createGain()
    volume.gain.value = 0
    output.connect(volume)
    const stereo = this.pan(volume, this.master, 0)
    if (type === 'noise') node.start(0, range(0, 4.99))
    else node.start()
    return (gain, hz, pan = 0, time = .17) => {
      const t = this.ctx.currentTime
      automate(volume.gain, gain, t, time)
      automate(pitch, hz, t, time * .7)
      automate(stereo, pan, t, time)
    }
  }

  hit(type, from, to, gain, length, delay = 0, pan = 0, attack = .005) {
    const ctx = this.ctx
    if (!ctx || this.muted || ctx.state === 'closed') return
    const t = ctx.currentTime + delay
    const {node, output, pitch} = this.source(type, from)
    const env = ctx.createGain()
    output.connect(env)
    this.pan(env, this.foley, pan)
    pitch.setValueAtTime(from, t)
    pitch.exponentialRampToValueAtTime(to, t + length)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(gain, t + attack)
    env.gain.exponentialRampToValueAtTime(.00001, t + length)
    if (type === 'noise') node.start(t, range(0, 4.99))
    else node.start(t)
    node.stop(t + length + .02)
  }

  play(type) {
    if (!this.ctx || this.muted) return
    const tone = this.hit.bind(this, 'sine')
    const air = this.hit.bind(this, 'noise')
    const ring = (hz, gain, t) => {
      for (const [ratio, amp, seconds] of [[1, 1, 2], [2.027, .33, .89], [2.74, .23, .61], [4.08, .16, .48]]) {
        tone(hz*ratio, hz*ratio*.996, gain*amp, seconds, t)
      }
    }
    switch (type) {
      case 'door':
      case 'car':
        air(2410, 780, .12, .12, 0, -.4)
        air(510, 119, .41, .35, .105, -.2)
        tone(108, 48, .15, .24, .13)
        if (type === 'door') ring(1176, .024, .19)
        break
      case 'horn':
        for (const f of [349, 440]) this.hit('triangle', f*.98, f, .078, .45, 0, .05, .105)
        break
      case 'cup':
        air(3020, 1500, .043, .62, 0, -.17, .18)
        for (let i = 0; i < 6; ++i) {
          const freq = range(403, 1610)
          tone(freq, freq*1.88, .026, .073, .066*i, -.15)
        }
        ring(1475, .029, .44)
        ring(1742, .019, .57)
        break
      case 'pages':
        for (const t of [0, .28]) {
          air(1420, 6120, .059, .36, t, -.36, .121)
          air(4930, 1610, .042, .19, t+.13, .27, .039)
        }
        break
      case 'organ':
        for (const f of [196, 246.94, 293.66, 391.99]) {
          tone(f*.998, f, .045, 2.9, .05, 0, .24)
          tone(2*f, 2*f, .016, 2.36, .07, .14, .22)
        }
        break
      case 'train':
        for (const t of [0, .79]) {
          for (const f of [311, 370, 466]) this.hit('triangle', f*.973, f, .042, 1.26, t, .31, .17)
          air(462, 203, .049, .96, t, .24, .18)
        }
        break
      case 'projector':
        air(393, 406, .13, 1.48, 0, .2, .19)
        for (let k = 0; k < 22; k++) air(2140, 821, .041, .043, k/22, .22)
        break
      case 'bell':
        ring(494, .094, 0)
        ring(392, .079, .52)
        break
      case 'find':
        ring(740, .045, 0)
        ring(1110, .032, .14)
        break
    }
  }

  step(grass, room, speed) {
    const pan = .23 * (this.side *= -1)
    const scale = range(.86, 1.11) * (.83 + .17*clamp(speed/3))
    this.hit('sine', room ? 164 : 115, 47, .089 * scale, .19, 0, pan)
    this.hit('noise', grass ? 1450 : 871, 226, (grass ? .12 : .24)*scale, .2, 0, pan)
    this.hit('noise', grass ? 4520 : 1980, 1190, (grass ? .097 : .062)*scale, .22, .053, pan, .025)
  }

  accent(levels, pans, room, driving) {
    if (room || driving) return
    if (levels.rail > .31 && Math.random() < .4) {
      for (const t of [0, .23, .67, .9]) {
        this.hit('noise', 617, 156, levels.rail*.097, .43, t, pans.rail)
        this.hit('triangle', 173, 161, levels.rail*.007, .52, t, pans.rail)
      }
      return
    }
    // Alternating two-note calls and a quick trill from the same perch.
    const pan = levels.park > .4 ? pans.park : range(-.82, .82)
    const level = .005 + .017*levels.park + .009*levels.water
    const pitch = range(1570, 2960)
    for (const t of Math.random() < .6 ? [0, .39] : [0, .14, .28, .47]) {
      this.hit('sine', pitch, 1.56*pitch, level, .14, t, pan, .048)
      this.hit('sine', 1.3*pitch, .68*pitch, level*.72, .21, t+.092, pan, .023)
    }
  }

  update(dt, {x = 0, y = 0, yaw = 0, speed = 0, driving, room, surface, water} = {}) {
    if (this.muted || this.ctx?.state !== 'running') return
    const t = this.ctx.currentTime, v = Math.abs(speed), grass = surface === 'grass'
    if (!driving && v > .15) {
      this.stride += v * Math.min(.2, dt)
      if (this.stride >= .72 + .088*Math.max(0,v-2) && t > this.nextStep) {
        this.step(grass, room, v)
        this.stride = 0
        this.nextStep = t+.17
      }
    } else this.stride = 0
    if (t < this.nextBed) return
    this.nextBed = t+.049
    const {levels, pans} = nearSounds(this.zones, x, y, yaw)
    const exposure = room ? .078 : driving ? .48 : 1
    const surge = .53 + .29*Math.sin(t*.72) + .18*Math.sin(t*1.13)
    const breeze = .5 + .5*Math.sin(.36*t)
    const [air, street, rustle, shore, motor, tires, whine, interior] = this.beds
    air(exposure*(.073+.031*breeze), 325+117*breeze, -.28)
    street(exposure*(.035+.163*levels.road)*(.67+.33*surge), 171+49*surge, pans.road)
    rustle(exposure*(.012+.062*levels.park)*(.54+.46*breeze), 2960+440*surge, pans.park)
    shore(exposure*(water ? 1 : levels.water)*(.033+.109*surge), 831+1240*surge, pans.water)
    this.load = .71*this.load+.29*clamp((v-this.previousSpeed)*5)
    this.previousSpeed = v
    const gear = v < 7.3 ? 0 : v < 14.4 ? 1 : v < 22 ? 2 : 3
    const fundamental = 28 + 8*this.load + v*[9.4, 5.8, 4.07, 3.13][gear] + .25*surge
    const velocity = clamp(v/23)
    motor(driving ? .063+.05*this.load+.028*velocity : 0, fundamental, -.08, .09)
    whine(driving ? .009+.019*this.load : 0, 4.027*fundamental, .17, .08)
    tires(driving ? velocity*(grass ? .31 : .19) : 0, (grass ? 494 : 1073)+590*velocity, .08, .085)
    interior(room ? .011 : 0, room === 'cup' ? 119.7 : 60.1, .37)
    automate(this.reflections.gain, room ? (room === 'wesley' ? 1.4 : .81) : .043, t, .076)
    if (t >= this.nextAccent) {
      this.accent(levels, pans, room, driving)
      this.nextAccent = t + range(4.6, 10.4) - 2.3*levels.park
    }
  }
}
