import * as T from 'three'
import { GPU } from './gpu.js'
import { loadArt } from './character.js'
const vec = (x, y, z) => new T.Vector3(x, z, -y)
const node = (x, y, z) => new T.Vector3(x, y, z)
export class View {
  constructor(canvas, world, report) {
    this.world = world
    this.pkg = world.pkg
    this.report = report
    const probe = document.createElement('canvas').getContext('webgl2')
    const debug = probe?.getExtension('WEBGL_debug_renderer_info')
    const cpu =
      debug && /SwiftShader|llvmpipe|software/i.test(probe.getParameter(debug.UNMASKED_RENDERER_WEBGL))
    probe?.getExtension('WEBGL_lose_context')?.loseContext()
    const context = canvas.getContext('webgl2', { antialias: !cpu, powerPreference: 'high-performance' })
    if (!context) throw Error('WebGL 2 is unavailable. Enable hardware acceleration and reload.')
    const ext = context.getExtension('WEBGL_debug_renderer_info')
    this.device = ext ? context.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'WebGL 2'
    this.software = /SwiftShader|llvmpipe|software/i.test(this.device)
    this.cam = new T.PerspectiveCamera(61, 1, 0.085, 14000)
    const cam = this.cam
    const compact = matchMedia('(pointer: coarse)').matches
    this.light = new T.OrthographicCamera(-61, 61, 61, -61, 0.5, 325)
    const size = this.software || compact ? 1024 : 2048
    this.gpu = new GPU(context, size, report, () => {
      this.dirty = true
    })
    this.uniforms = {
      time: 0,
      inside: 0,
      sun: node(-0.84, 0.48, 0.305).normalize(),
      shadowVP: new T.Matrix4(),
      foot: node(0, 0, 0),
      driveForward: new T.Vector2(),
      quality: 1 / size,
    }
    canvas.addEventListener('webglcontextlost', () => report('Graphics context lost. Reload to resume.'))
    this.loaded = new Map()
    this.pending = new Set()
    this.failed = new Map()
    this.models = new Map()
    this.details = new Map()
    for (const item of this.pkg.details || []) {
      if (!this.details.has(item.tile)) this.details.set(item.tile, [])
      this.details.get(item.tile).push(item)
    }
    this.worker = new Worker('worker.js')
    this.worker.onmessage = (e) => this.receive(e.data)
    this.worker.onerror = (e) => report('Streaming error ' + e.message)
    this.stamp = ''
    this.scheduleKey = ''
    this.lastFocus = null
    this.dirty = true
    this.maxScale = this.software ? 1.45 : compact ? 1.05 : 1.35
    this.mobile = compact
    this.fullScale = this.maxScale
    this.interactive = false
    this.resize = () => {
      this.resized = true
      this.dirty = true
      const scale = Math.min(this.software ? this.fullScale : devicePixelRatio, this.maxScale, Math.sqrt(2100000 / (innerWidth * innerHeight)))
      this.gpu.engine.setSize(Math.floor(innerWidth * scale), Math.floor(innerHeight * scale))
      cam.aspect = innerWidth / innerHeight
      cam.fov = cam.aspect < 1 ? 76 : 60
      cam.updateProjectionMatrix()
    }
    this.resize()
    window.addEventListener('resize', this.resize)
  }
  visibleEditCopies(key) {
    const block = this.loaded.get(key)
    return block?.visible ? block.userData.editCopies : 0
  }
  attached(key) {
    return [...(this.loaded.get(key)?.art.keys() || [])]
  }
  async avatar() {
    if (this.rig || this.avatarLoading) return
    this.avatarLoading = true
    try {
      const asset = await loadArt(this.gpu, this.pkg.avatar)
      this.rig = { asset, matrix: new T.Matrix4() }
      this.stamp = ''
    } catch (e) {
      this.report('Avatar unavailable · ' + e.message)
    } finally {
      this.avatarLoading = false
    }
  }
  async loadDetail(g, item) {
    if (g.loading.has(item.id) || g.art.has(item.id) || performance.now() < (this.failed.get(item.file) || 0))
      return
    g.loading.add(item.id)
    try {
      const asset = await loadArt(this.gpu, 'chunks/' + item.file)
      if (this.loaded.get(item.tile) !== g) return asset.dispose()
      const [east, north, z] = item.anchor
      g.art.set(item.id, { asset, matrix: new T.Matrix4().makeTranslation(east, z, -north) })
      this.dirty = true
      this.failed.delete(item.file)
      this.stamp = ''
    } catch (e) {
      this.failed.set(item.file, performance.now() + 9000)
      this.report(item.source + ' · ' + e.message)
    } finally {
      g.loading.delete(item.id)
    }
  }
  evict(key) {
    const g = this.loaded.get(key)
    if (!g) return
    this.loaded.delete(key)
    for (const item of g.art.values()) item.asset.dispose()
    this.gpu.release(g.mesh)
    this.dirty = true
  }
  request(key) {
    if (key === this.deferKey) return
    const desc = this.pkg.chunks[key]
    if (
      !desc ||
      this.loaded.has(key) ||
      this.pending.has(key) ||
      this.models.has(key) ||
      performance.now() < (this.failed.get(key) || 0)
    )
      return false
    this.pending.add(key)
    const edit = this.pkg.edits.find((v) => v.tile === key)
    this.worker.postMessage({ key, ...desc, edit, reload: this.reloadKey === key })
    if (key === this.reloadKey) this.reloadKey = null
    return true
  }
  receive(data) {
    const { key, models, error, copies } = data
    this.pending.delete(key)
    if (error) {
      this.failed.set(key, performance.now() + 6000)
      this.report('Block ' + key + ' · ' + error)
      return
    }
    this.failed.delete(key)
    const mesh = this.gpu.create(data)
    this.dirty = true
    if (key.startsWith('model_')) {
      this.models.set(key, mesh)
      return
    }
    const dynamic = ['shell', 'cockpit', 'car'].includes(key)
    const g = {
      mesh,
      spots: models,
      dynamic,
      userData: { editCopies: copies },
      art: new Map(),
      loading: new Set(),
    }
    this.loaded.set(key, g)
    for (const id in models) this.request(id)
    if (dynamic) {
      g.matrix = new T.Matrix4()
      this[key] = g
    }
  }
  tile(x, y) {
    const t = this.pkg.tile
    return Math.floor(x / t + 0.5) + '_' + Math.floor(y / t + 0.5)
  }
  stream(p) {
    const { x, y, room } = p,
      t = this.pkg.tile
    this.current = room ? 'room_' + room.id : this.tile(x, y)
    this.request(this.current)
    if (p.driving) this.request(p.cockpit ? 'cockpit' : 'car')
    if (!room) {
      this.request('shell')
      const i = Math.round(x / t),
        j = Math.round(y / t)
      // Reuse distance ordering until the player moves two metres. Failed
      // requests can retry, even while the camera remains stationary.
      const scheduleKey = [i, j, Math.round(x / 2), Math.round(y / 2)].join(',')
      if (scheduleKey !== this.scheduleKey) {
        this.scheduleKey = scheduleKey
        const list = []
        for (let a = i - 2; a <= i + 2; a++)
          for (let b = j - 2; b <= j + 2; b++) {
            let dist = Math.hypot(
              Math.max(0, Math.abs(a * t - x) - t / 2),
              Math.max(0, Math.abs(b * t - y) - t / 2),
            )
            if (dist < (this.software ? 195 : 362)) list.push({ key: a + '_' + b, dist })
          }
        this.order = list.sort((a, b) => a.dist - b.dist)
      }
      for (const d of this.order) {
        if (this.pending.size >= 4) break
        this.request(d.key)
      }
    }
    for (const [key, g] of this.loaded) {
      if (key === 'car' || key === 'cockpit' || key === 'shell') continue
      if (key.startsWith('room_')) {
        g.visible = key === this.current
        continue
      }
      g.visible = !room
      if (room) continue
      const [a, b] = key.split('_').map(Number)
      const d = Math.hypot(x - a * t, y - b * t)
      g.visible = d < (this.software ? 342 : 535)
      for (const id in g.spots) if (!this.models.has(id)) this.request(id)
      if (g.visible && this.details.has(key))
        for (const item of this.details.get(key)) this.loadDetail(g, item)
      if (d > (this.mobile ? 615 : 730)) {
        this.evict(key)
      }
    }
  }
  draw(p, dt) {
    this.stream(p)
    if (!this.gpu.ready() || (!this.lastFocus && !this.loaded.has(this.current))) return false
    const stamp = [
      p.x,
      p.y,
      p.yaw,
      p.pitch,
      p.look,
      p.follow,
      p.driving,
      p.cockpit,
      p.room?.id,
      this.loaded.size,
      this.models.size,
      !!this.rig,
    ].join('|')
    // Lower the render target while moving on CPU-backed WebGL. Stop idle
    // redraws on that path after restoring the still frame at display scale.
    const pose = [p.x, p.y, p.yaw, p.look, p.pitch].join('|')
    if (this.pose && pose !== this.pose) this.motionAt = performance.now()
    this.pose = pose
    const moving = performance.now() - (this.motionAt || -1e4) < 380
    if (!this.software && moving) {
      this.loadScore = Math.max(0, Math.min(12, (this.loadScore || 0) + (dt > 0.042 ? 2 : -0.4)))
      if (this.loadScore > 8) this.adaptive = true
      if (this.loadScore < 1) this.adaptive = false
    }
    const interactive = moving && (this.software || this.adaptive === true)
    if (interactive !== this.interactive) {
      this.interactive = interactive
      this.maxScale = interactive
        ? this.software
          ? Math.min(0.67, Math.sqrt(145000 / (innerWidth * innerHeight)))
          : Math.min(0.92, Math.sqrt(700000 / (innerWidth * innerHeight)))
        : this.fullScale
      this.resize()
    }
    const stale = this.stamp === stamp
    if (!stale) this.lastMove = performance.now()
    // On CPU-backed WebGL, coalesce stationary refinements while worker
    // responses arrive. Never delay player input or a different camera pose.
    if (
      this.software &&
      !interactive &&
      this.pending.size &&
      this.drawnPose === pose &&
      this.renderKey === this.current &&
      performance.now() - this.drawnAt < 750 &&
      !this.resized &&
      !this.rig &&
      !p.driving
    )
      return this.loaded.has(this.current)
    this.resized = false
    this.drawnAt = performance.now()
    this.drawnPose = pose
    this.renderKey = this.current
    if (stale && !this.dirty && this.software && performance.now() - this.lastMove > 300)
      return this.loaded.has(this.current)
    this.stamp = stamp
    const { x, y, yaw, room, driving } = p,
      follow = driving ? !p.cockpit : p.follow && !room
    const z = room ? 0 : this.world.floor(x, y),
      a = yaw + p.look
    const eye = vec(x, y, z + (driving ? 1.37 : 1.64)),
      u = this.uniforms
    let back = follow ? (driving ? 7.55 : 4.15) : 0
    if (back)
      for (let d = 0.45; d < back; d += 0.35)
        if (!this.world.clear(x - d * Math.sin(a), y - d * Math.cos(a), 0.14)) {
          back = d - 0.4
          break
        }
    const pitch = follow ? p.pitch - (driving ? 0.23 : 0.175) : p.pitch
    const cam = this.cam
    if (driving && p.cockpit) {
      eye.set(
        x - 0.35 * Math.cos(yaw) - 0.23 * Math.sin(yaw),
        z + 1.175,
        -(y + 0.35 * Math.sin(yaw) - 0.23 * Math.cos(yaw)),
      )
    }
    if (this.cockpit) {
      this.cockpit.visible = driving && p.cockpit
      this.cockpit.matrix.makeRotationY(-yaw).setPosition(x, z - 0.035, -y)
    }
    cam.position.copy(eye).add(vec(-Math.sin(a) * back, -Math.cos(a) * back, back * (driving ? 0.29 : 0.187)))
    cam.rotation.set(pitch - (driving && p.cockpit ? 0.07 : 0), -a, 0, 'YXZ')
    cam.updateMatrixWorld(true)
    u.time += dt
    u.inside = room ? 1 : 0
    u.foot.set(x, driving ? 2 : follow ? 1 : 0, -y)
    u.driveForward.set(Math.sin(yaw), -Math.cos(yaw))
    if (this.shell) this.shell.visible = !room
    if (this.car) {
      this.car.visible = driving && !p.cockpit
      if (driving) {
        this.car.matrix.makeRotationY(-yaw).setPosition(x, z - 0.035, -y)
      }
    }
    if (p.follow && !driving && !room) this.avatar()
    if (this.rig) {
      this.rig.visible = follow && !driving && back > 0.7
      if (this.rig.visible) {
        this.rig.matrix.makeRotationY(Math.PI - yaw).setPosition(x, z, -y)
        this.pace = Math.abs(p.speed)
        this.dt = dt
      }
    }
    if (
      !room &&
      (!this.interactive || !this.lastFocus || this.lastFocus.distanceTo(eye) > 31) &&
      (!this.lastFocus ||
        this.lastFocus.distanceTo(eye) > 9 ||
        (this.dirty && performance.now() - (this.lastShadow || 0) > 380))
    ) {
      this.light.position.copy(eye).addScaledVector(u.sun, 155)
      this.light.lookAt(eye)
      this.light.updateMatrixWorld()
      u.shadowVP.multiplyMatrices(this.light.projectionMatrix, this.light.matrixWorldInverse)
      this.gpu.pass(this, this.light, true)
      this.lastFocus = eye.clone()
      this.dirty = false
      this.lastShadow = performance.now()
    }
    if (room) this.dirty = false
    u.quality = interactive ? -Math.abs(u.quality) : Math.abs(u.quality)
    this.gpu.pass(this, cam, false)
    return this.loaded.has(this.current)
  }
}
