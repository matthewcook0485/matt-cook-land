import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { vertexShader, fragmentShader, cutout, skyShader, contact } from './material.js'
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
    const gl = (this.gl = new T.WebGLRenderer({ canvas, context }))
    const scene = (this.scene = new T.Scene())
    const cam = (this.cam = new T.PerspectiveCamera(61, 1, 0.085, 14000))
    const compact = matchMedia('(pointer: coarse)').matches
    const light = (this.light = new T.OrthographicCamera(-61, 61, 61, -61, 0.5, 325))
    const size = this.software ? 1024 : compact ? 1024 : 2048
    const shadow = (this.shadow = new T.WebGLRenderTarget(size, size, {
      depthTexture: new T.DepthTexture(size, size),
    }))
    const leaf = new T.TextureLoader().load('life.webp', () => (this.dirty = true))
    const sun = node(-0.52, 0.71, -0.535).normalize()
    const uniforms = (this.uniforms = {
      leaf: { value: leaf },
      depths: { value: shadow.depthTexture },
      shadowVP: { value: new T.Matrix4() },
      time: { value: 0 },
      inside: { value: 0 },
      sun: { value: sun },
      shell: { value: 0 },
      foot: { value: node(0, 0, 0) },
      driveForward: { value: new T.Vector2() },
      quality: { value: 1 / size },
    })
    const shader = (u, fs = fragmentShader) =>
      new T.ShaderMaterial({ vertexShader, fragmentShader: fs, uniforms: u, side: T.DoubleSide })
    this.material = shader(uniforms)
    this.simple = shader(
      uniforms,
      `
    varying vec3 pos,tint;
    varying float kind;
    varying vec2 coords;
    uniform sampler2D leaf;
    uniform vec3 sun;
    uniform float inside;
    ${contact}
    void main(){
      vec3 c=tint;
      vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
      if(kind>11.5){
        vec4 tex=texture2D(leaf,coords);
        if(tex.a<.38)discard;
        c*=tex.rgb*1.24;
      }
      if(abs(kind-11.)<.5)c=tint*1.2;
      else if(inside>.5)c*=vec3(1.,.93,.86);
      else c*=vec3(.59,.61,.66)+n.y*.14+max(0.,dot(n,sun))*vec3(.53,.45,.33);
      if(n.y>.5 && kind>.5 && kind<3.5)c*=grounding(pos);
      gl_FragColor=vec4(mix(c,vec3(.8,.854,.87),smoothstep(27.,155.,distance(pos,cameraPosition))),1.);
    }`,
    )
    this.shellMat = shader({ ...uniforms, shell: { value: 1 } })
    this.shellMat.transparent = true
    this.shellMat.depthWrite = false
    this.shadowMat = shader({ time: uniforms.time, leaf: uniforms.leaf }, cutout)
    this.sky = new T.Mesh(
      new T.SphereGeometry(10500, 32, 20),
      new T.ShaderMaterial({
        uniforms: { sun: uniforms.sun, time: uniforms.time },
        vertexShader:
          'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: skyShader,
        side: T.BackSide,
        depthWrite: false,
      }),
    )
    this.sky.renderOrder = 100
    scene.add(this.sky)
    const key = new T.DirectionalLight(0xfff1d4, 2.45)
    key.position.copy(sun)
    scene.add(key, new T.HemisphereLight(0xddeeff, 0xb09082, 1.63))
    this.loaded = new Map()
    this.pending = new Set()
    this.failed = new Map()
    this.models = new Map()
    this.details = new Map()
    for (const item of this.pkg.details || []) {
      if (!this.details.has(item.tile)) this.details.set(item.tile, [])
      this.details.get(item.tile).push(item)
    }
    this.blocks = new T.Scene()
    scene.add(this.blocks)
    this.worker = new Worker('worker.js')
    this.worker.onmessage = (e) => this.receive(e.data)
    this.worker.onerror = (e) => report('Streaming error ' + e.message)
    this.stamp = ''
    this.lastFocus = null
    this.dirty = true
    this.maxScale = this.software ? 1.0 : compact ? 1.05 : 1.35
    this.mobile = compact
    this.fullScale = this.maxScale
    this.interactive = false
    this.resize = () => {
      this.dirty = true
      gl.setPixelRatio(
        Math.min(devicePixelRatio, this.maxScale, Math.sqrt(2100000 / (innerWidth * innerHeight))),
      )
      gl.setSize(innerWidth, innerHeight, false)
      cam.aspect = innerWidth / innerHeight
      cam.fov = cam.aspect < 1 ? 76 : 60
      cam.updateProjectionMatrix()
    }
    this.resize()
    window.addEventListener('resize', this.resize)
    gl.debug.onShaderError = (g, p, v, f) =>
      report(g.getShaderInfoLog(v) || g.getShaderInfoLog(f) || 'Shader failed')
  }
  async avatar() {
    if (this.rig || this.avatarLoading) return
    this.avatarLoading = true
    try {
      const gltf = await new GLTFLoader().loadAsync(this.pkg.avatar)
      this.rig = gltf.scene
      this.scene.add(this.rig)
      this.mixer = new T.AnimationMixer(this.rig)
      this.clips = ['Idle', 'Walk', 'Run'].map((name) =>
        this.mixer.clipAction(T.AnimationClip.findByName(gltf.animations, name)).play(),
      )
    } catch (e) {
      this.report('Avatar unavailable • ' + e.message)
    }
    this.avatarLoading = false
  }
  async loadDetail(g, item) {
    const state = g.userData
    state.attached ||= new Set()
    state.loading ||= new Set()
    if (state.loading.has(item.id) || state.attached.has(item.id) ||
        performance.now() < (this.failed.get(item.file) || 0)) return
    state.loading.add(item.id)
    try {
      const { scene } = await new GLTFLoader().loadAsync('chunks/' + item.file)
      const [east, north, z] = item.anchor
      scene.updateMatrixWorld(true)
      const parts = []
      scene.traverse((o) => {
        if (!o.isMesh) return
        const mesh = new T.Mesh(o.geometry.clone(), o.material)
        // glTF is already Y up. The per-scene anchor is the only extra translation.
        mesh.geometry.applyMatrix4(o.matrixWorld).translate(east, z, -north)
        mesh.geometry.setAttribute('paint', new T.Uint8BufferAttribute(
          new Uint8Array(mesh.geometry.attributes.position.count * 4), 4))
        mesh.geometry.computeBoundingSphere()
        // Retain the PBR base texture in the indirect daylight contribution.
        // Sky bounce on south-facing walls and a cool reflected sky in glass.
        mesh.material.emissive.copy(mesh.material.color)
        mesh.material.emissiveMap = mesh.material.map
        mesh.material.emissiveIntensity = .15
        if (mesh.material.name.startsWith('Glass_Plain')) {
          mesh.material.emissive.setRGB(.10, .18, .23)
          mesh.material.emissiveIntensity = .55
        }
        mesh.userData.detail = item.id
        parts.push(mesh)
      })
      if (!parts.length) throw Error('Missing mesh')
      if (this.loaded.get(item.tile) !== g) {
        for (const mesh of parts) this.releasePart(mesh)
        return
      }
      g.add(...parts)
      state.attached.add(item.id)
      this.failed.delete(item.file)
      this.dirty = true
      this.stamp = ''
    } catch (e) {
      this.failed.set(item.file, performance.now() + 9000)
      this.report(item.source + ' · ' + e.message)
    } finally {
      state.loading.delete(item.id)
    }
  }
  releasePart(o) {
    if (o.isInstancedMesh) return o.dispose()
    o.geometry.dispose()
    if (o.userData.detail) {
      for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose()
      o.material.dispose()
    }
  }
  evict(key) {
    const g = this.loaded.get(key)
    if (!g) return
    this.blocks.remove(g)
    this.loaded.delete(key)
    for (const o of g.children) this.releasePart(o)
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
  receive({ key, positions, paint, models, error, ranges, lods, copies }) {
    this.pending.delete(key)
    if (error) {
      this.failed.set(key, performance.now() + 6000)
      this.report('Block ' + key + ' • ' + error)
      return
    }
    this.failed.delete(key)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(positions, 3))
    geo.setAttribute('paint', new T.BufferAttribute(paint, 4))
    geo.computeBoundingSphere()
    if (key.startsWith('model_')) {
      this.models.set(key, geo)
      for (const g of this.loaded.values()) if (g.spots?.[key]) this.place(g, key)
      return
    }
    const g = new T.Group()
    g.name = key
    g.userData.editCopies = copies
    g.spots = models
    if (positions.length) {
      if (ranges) {
        for (let i = 0; i < ranges.length - 1; i++) {
          const part = new T.BufferGeometry(),
            a = ranges[i],
            b = ranges[i + 1]
          part.setAttribute('position', new T.BufferAttribute(positions.subarray(a * 9, b * 9), 3))
          part.setAttribute('paint', new T.BufferAttribute(paint.subarray(a * 12, b * 12), 4))
          part.userData.lods = lods[i]
          part.computeBoundingSphere()
          g.add(new T.Mesh(part, this.material))
        }
      } else g.add(new T.Mesh(geo, key === 'shell' ? this.shellMat : this.material))
    }
    this.loaded.set(key, g)
    for (const id in models)
      if (this.models.has(id)) this.place(g, id)
      else this.request(id)
    if (key === 'car' || key === 'cockpit') {
      this[key] = g
      this.scene.add(g)
    } else if (key === 'shell') {
      this.shell = g
      this.scene.add(g)
    } else this.blocks.add(g)
    this.dirty = true
  }
  place(g, id) {
    const a = g.spots[id]
    const mesh = new T.InstancedMesh(this.models.get(id), this.material, a.length / 7)
    const m = new T.Matrix4()
    for (let i = 0; i < a.length; i += 7) {
      m.makeRotationY(a[i + 6])
        .scale(node(a[i + 3], a[i + 5], a[i + 4]))
        .setPosition(a[i], a[i + 2], -a[i + 1])
      mesh.setMatrixAt(i / 7, m)
    }
    mesh.computeBoundingSphere()
    g.add(mesh)
    delete g.spots[id]
    this.dirty = true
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
      const list = []
      for (let a = i - 2; a <= i + 2; a++)
        for (let b = j - 2; b <= j + 2; b++) {
          let dist = Math.hypot(
            Math.max(0, Math.abs(a * t - x) - t / 2),
            Math.max(0, Math.abs(b * t - y) - t / 2),
          )
          if (dist < (this.software ? 195 : 362)) list.push({ key: a + '_' + b, dist })
        }
      for (const d of list.sort((a, b) => a.dist - b.dist)) if (this.pending.size < 4) this.request(d.key)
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
      if (g.visible && this.details.has(key))
        for (const item of this.details.get(key)) this.loadDetail(g, item)
      if (d > 730) {
        this.evict(key)
      }
    }
  }
  draw(p, dt) {
    this.stream(p)
    if (!this.lastFocus && !this.loaded.has(this.current)) return false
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
    const interactive = this.software && performance.now() - (this.motionAt || -1e4) < 380
    if (interactive !== this.interactive) {
      this.interactive = interactive
      this.maxScale = interactive
        ? Math.min(0.67, Math.sqrt(145000 / (innerWidth * innerHeight)))
        : this.fullScale
      this.resize()
    }
    const stale = this.stamp === stamp
    if (!stale) this.lastMove = performance.now()
    if (
      this.software &&
      this.pending.size &&
      this.lastFocus &&
      performance.now() - this.lastMove < 1000 &&
      this.loaded.has(this.current) &&
      this.renderKey === this.current &&
      !this.interactive &&
      !this.firstRefine
    ) {
      this.firstRefine = true
      return true
    }
    this.firstRefine = false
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
      this.cockpit.position.set(x, z - 0.035, -y)
      this.cockpit.rotation.y = -yaw
    }
    cam.position.copy(eye).add(vec(-Math.sin(a) * back, -Math.cos(a) * back, back * (driving ? 0.29 : 0.187)))
    cam.rotation.set(pitch - (driving && p.cockpit ? 0.07 : 0), -a, 0, 'YXZ')
    this.sky.position.copy(cam.position)
    u.time.value += dt
    u.inside.value = room ? 1 : 0
    u.foot.value.set(x, driving ? 2 : follow ? 1 : 0, -y)
    u.driveForward.value.set(Math.sin(yaw), -Math.cos(yaw))
    if (this.shell) this.shell.visible = !room
    if (this.car) {
      this.car.visible = driving && !p.cockpit
      if (driving) {
        this.car.position.set(x, z - 0.035, -y)
        this.car.rotation.y = -yaw
      }
    }
    if (p.follow && !driving && !room) this.avatar()
    if (this.rig) {
      this.rig.visible = follow && !driving && back > 0.7
      if (this.rig.visible) {
        this.rig.position.set(x, z, -y)
        this.rig.rotation.y = Math.PI - yaw
        const pace = Math.abs(p.speed),
          step = pace < 0.15 ? 0 : pace < 3 ? 1 : 2
        this.clips.forEach((c, i) =>
          c.setEffectiveWeight(
            T.MathUtils.lerp(c.getEffectiveWeight(), i === step ? 1 : 0, Math.min(1, dt * 12)),
          ),
        )
        this.mixer.update(dt)
      }
    }
    if (
      !room &&
      (!this.interactive || !this.lastFocus) &&
      (!this.lastFocus ||
        this.lastFocus.distanceTo(eye) > 9 ||
        (this.dirty && performance.now() - (this.lastShadow || 0) > 380))
    ) {
      this.light.position.copy(eye).addScaledVector(u.sun.value, 155)
      this.light.lookAt(eye)
      this.light.updateMatrixWorld()
      u.shadowVP.value.multiplyMatrices(this.light.projectionMatrix, this.light.matrixWorldInverse)
      this.blocks.overrideMaterial = this.shadowMat
      this.gl.setRenderTarget(this.shadow)
      this.gl.render(this.blocks, this.light)
      this.gl.setRenderTarget(null)
      this.blocks.overrideMaterial = null
      this.lastFocus = eye.clone()
      this.dirty = false
      this.lastShadow = performance.now()
    }
    if (this.software && !room) {
      const center = vec(x, y, z)
      for (const g of this.blocks.children)
        if (g.visible)
          for (const m of g.children) {
            const sphere = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere
            if (!sphere) {
              m.geometry.computeBoundingSphere()
              continue
            }
            const dist = sphere.center.distanceTo(center) - sphere.radius
            m.visible = dist < (interactive ? 112 : 230)
            const geo = m.geometry,
              levels = geo.userData.lods
            if (levels) {
              const level = interactive ? (dist > 62 ? 2 : dist > 28 ? 1 : dist > 4 ? 0 : -1) : -1
              geo.setDrawRange(0, level < 0 ? Infinity : 3 * levels[level])
            }
          }
    }
    if (room) this.dirty = false
    u.quality.value = interactive ? -Math.abs(u.quality.value) : Math.abs(u.quality.value)
    if (this.software) {
      const shader = interactive ? this.simple : this.material
      this.blocks.traverseVisible((obj) => {
        if (obj.isMesh && !obj.userData.detail) obj.material = shader
      })
    }
    this.gl.render(this.scene, cam)
    return this.loaded.has(this.current)
  }
}
