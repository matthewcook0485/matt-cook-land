import { Scene } from '@babylonjs/core/scene.js'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import '@babylonjs/core/Meshes/thinInstanceMesh.js'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial.js'
import { Texture } from '@babylonjs/core/Materials/Textures/texture.js'
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture.js'
import { Vector2, Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector.js'
import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js'
import { vertex, fragment, skyVertex, skyFragment, domeFragment } from './surfaces.js'
import { motion } from './motion.js'
import { surfaceData } from '../../src/surface.js'
import { Horizon } from './horizon.js'
import { ContactField } from './contact.js'
import { LightCache } from './shade.js'
import { Cast } from './rig.js'
import { Stream } from './stream.js'

const chaseMargin = (p) => (p.driving ? 13 : p.follow ? 8 : 5)
const sun = new Vector3(-0.76, 0.59, 0.32).normalize()
const groundDistance = (x, z, b) =>
  Math.hypot(Math.max(0, b[0] - x, x - b[3]), Math.max(0, b[2] - z, z - b[5]))
const high = { far: 570, mid: 234, near: 104, limit: 106e6 }
const modest = { far: 360, mid: 160, near: 77, limit: 65e6 }
const small = { far: 252, mid: 104, near: 61, limit: 44e6 }
const maps = [
  'roadMap',
  'walkMap',
  'grassMap',
  'barkMap',
  'wallMap',
  'slateMap',
  'grassN',
  'wallN',
  'barkN',
  'clouds',
]
const makeMaterial = (scene, name, fast = false, sky = false, cutout = false) => {
  const m = new ShaderMaterial(
    name,
    scene,
    {
      vertexSource: sky ? skyVertex : vertex,
      fragmentSource: sky ? skyFragment : fast ? motion : fragment,
    },
    {
      attributes: sky ? ['position'] : ['position', 'paint'],
      uniforms: [
        'world',
        'viewProjection',
        'sun',
        'eye',
        'player',
        'dusk',
        'clock',
        'haze',
        'offset',
        'pitchSize',
        'fieldCenter',
        'footing',
      ],
      samplers: sky
        ? ['grain', 'clouds', 'shoreMap']
        : fast
          ? ['grain', 'leaves', 'depthField', ...(cutout ? ['barkMap'] : [])]
          : ['grain', 'leaves', 'depthField', 'contactMap', 'shoreMap', ...maps],
      defines: [...(fast ? ['FAST'] : []), ...(cutout ? ['CUTOUT'] : [])],
    },
  )
  m.backFaceCulling = false
  m.setVector3('sun', sun)
  return m
}
let surface
export class View {
  constructor(engine, pack, report) {
    this.engine = engine
    this.pack = pack
    this.report = report
    this.software = /SwiftShader|llvmpipe|software/i.test(engine.getGlInfo().renderer)
    this.touch = matchMedia('(pointer:coarse)').matches
    const scene = (this.scene = new Scene(engine))
    scene.useRightHandedSystem = true
    scene.skipPointerMovePicking = true
    scene.autoClear = true
    scene.fogMode = Scene.FOGMODE_LINEAR
    scene.fogStart = 65
    scene.fogEnd = 346
    scene.fogColor = new Color3(0.78, 0.84, 0.88)
    this.stream = new Stream(pack, this, report)
    this.refresh = () => (this.dirty = true)
    this.cast = new Cast(scene, pack, report, this.refresh)
    this.cam = new FreeCamera('Observer', Vector3.Zero(), scene)
    this.cam.minZ = 0.11
    this.cam.maxZ = 14800
    this.cam.inputs.clear()
    this.fill = new HemisphericLight('Sky', new Vector3(0, 1, 0), scene)
    this.key = new DirectionalLight('Afternoon', sun.negate(), scene)
    this.fill.groundColor = new Color3(0.56, 0.38, 0.28)
    this.fill.diffuse = new Color3(0.77, 0.85, 1)
    this.key.diffuse = new Color3(1, 0.835, 0.66)
    const leaf = new Texture(
      pack.leaf.file,
      scene,
      false,
      false,
      Texture.TRILINEAR_SAMPLINGMODE,
      this.refresh,
      () => report('Leaf material missing', true),
    )
    this.shade = new LightCache(scene, pack, this.refresh, report)
    const tex = RawTexture.CreateRGBATexture(
      (surface ??= surfaceData(512)),
      512,
      512,
      scene,
      true,
      false,
      Texture.TRILINEAR_SAMPLINGMODE,
    )
    tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE
    tex.anisotropicFilteringLevel = this.software ? 1 : 4
    this.full = makeMaterial(scene, 'Weathered finishes')
    this.quick = makeMaterial(scene, 'Distant surfaces', true)
    this.foliage = makeMaterial(scene, 'Vegetation', true, false, true)
    this.air = makeMaterial(scene, 'Sky', false, true)
    for (const m of [this.full, this.quick, this.foliage]) {
      m.setTexture('leaves', leaf)
      m.setTexture('depthField', this.shade.tex)
      m.setFloat('pitchSize', 1 / 2048)
    }
    for (const m of [this.full, this.quick, this.air, this.foliage]) m.setTexture('grain', tex)
    const sky = CreateBox('Daylight', { size: 2 }, scene)
    sky.alwaysSelectAsActiveMesh = true
    sky.isPickable = false
    sky.material = this.air
    this.air.disableDepthWrite = true
    this.habitat = new ShaderMaterial(
      'Optional habitat',
      scene,
      { vertexSource: vertex, fragmentSource: domeFragment },
      {
        attributes: ['position', 'paint'],
        uniforms: ['world', 'viewProjection', 'sun', 'eye', 'dusk', 'clock'],
        samplers: ['grain', 'clouds', 'shoreMap'],
      },
    )
    this.habitat.setTexture('grain', tex)
    this.habitat.setVector3('sun', sun)
    this.habitat.backFaceCulling = false
    scene.setRenderingOrder(0, (a, b) =>
      a._mesh === sky
        ? 1
        : b._mesh === sky
          ? -1
          : (a._mesh.metadata?.range ?? 0) - (b._mesh.metadata?.range ?? 0),
    )
    this.contact = new ContactField(scene)
    this.horizon = new Horizon(pack.tile)
    const shore = (this.shore = RawTexture.CreateRGBATexture(
      this.horizon.data,
      1024,
      1,
      scene,
      false,
      false,
      Texture.BILINEAR_SAMPLINGMODE,
    ))
    this.habitat.setTexture('shoreMap', shore)
    shore.wrapU = Texture.WRAP_ADDRESSMODE
    shore.wrapV = Texture.CLAMP_ADDRESSMODE
    for (const m of [this.full, this.air]) m.setTexture('shoreMap', shore)
    this.full.setTexture('contactMap', this.contact.texture)
    for (const key of maps) {
      const t = new Texture(
        pack.surfaces[key].file,
        scene,
        false,
        false,
        Texture.TRILINEAR_SAMPLINGMODE,
        this.refresh,
        () => report('Missing material ' + key, true),
      )
      t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE
      t.anisotropicFilteringLevel = this.software ? 1 : 4
      this.full.setTexture(key, t)
      if (key === 'barkMap') this.foliage.setTexture(key, t)
      if (key === 'clouds') for (const m of [this.air, this.habitat]) m.setTexture(key, t)
    }
    this.uploads = 0
    this.draws = this.triangles = this.load = 0
    this.clock = 0
    this.opened = false
    this.dirty = true
    this.models = new Map()
  }
  mesh(name, xyz, rgba) {
    const m = new Mesh(name, this.scene)
    m.isPickable = false
    m.isUnIndexed = true
    m.setVerticesData('position', xyz, false, 3)
    m.setVerticesBuffer(
      new VertexBuffer(this.engine, rgba, 'paint', {
        type: VertexBuffer.UNSIGNED_BYTE,
        normalized: true,
        size: 4,
        stride: 4,
      }),
    )
    m.material = this.full
    return m
  }
  upload({ key, tile, part, data }) {
    const { positions, paint, groups, models } = data
    const bytes =
      positions.byteLength + paint.byteLength + models.reduce((s, m) => s + m.matrices.byteLength, 0)
    const slot = { key, tile, part, bytes, groups, models }
    this.uploads++
    if (tile === 'model') {
      // Two shared material-preserving prototypes per family. Keep the
      // foliage silhouette even on the reduced trunk and branch model.
      const sources = []
      for (const coarse of [false, true]) {
        let xyz = positions,
          rgba = paint
        if (coarse) {
          const xs = [],
            cs = []
          for (const g of groups) {
            const count = g.cutout ? g.length : g.cuts[part.startsWith('Street ') ? 1 : 3]
            for (let j = g.first; j < g.first + count; j++) {
              xs.push(positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2])
              cs.push(paint[j * 4], paint[j * 4 + 1], paint[j * 4 + 2], paint[j * 4 + 3])
            }
          }
          if (xs.length) {
            xyz = new Float32Array(xs)
            rgba = new Uint8Array(cs)
          }
        }
        const m = this.mesh(part, xyz, rgba)
        m.setEnabled(false)
        sources.push(m)
        if (coarse) slot.bytes += xyz.byteLength + rgba.byteLength
      }
      this.models.set(part, { sources, cutout: groups.some((g) => g.cutout) })
    } else
      for (const g of groups) {
        const end = g.first + g.length
        const m = (g.mesh = this.mesh(
          key,
          positions.subarray(3 * g.first, 3 * end),
          paint.subarray(4 * g.first, 4 * end),
        ))
        if (tile !== 'base') m.freezeWorldMatrix()
      }
    this.dirty = true
    return slot
  }
  release(s) {
    for (const g of s.groups) g.mesh?.dispose()
    for (const t of s.models) for (const m of t.draws || []) m?.dispose()
    this.dirty = true
  }
  resize(profile, fast, chase) {
    const w = Math.max(1, innerWidth),
      h = Math.max(1, innerHeight)
    const eco = profile === 'eco'
    let pixels =
      this.software && fast
        ? profile === 'high'
          ? 875000
          : 145000
        : eco
          ? 440000
          : this.touch
            ? 1000000
            : 2100000
    if (fast && !this.software) pixels *= 0.58
    const cap = this.software ? 1.04 : Math.min(devicePixelRatio, eco ? 1 : this.touch ? 1.3 : 1.65)
    const s = (this.scale = Math.min(cap, Math.sqrt(pixels / (w * h))))
    this.engine.setSize(Math.max(1, Math.floor(w * s)), Math.max(1, Math.floor(h * s)))
    this.cam.fov = ((w < h ? (chase ? 62 : 76) : chase ? 48 : 60) * Math.PI) / 180
  }
  present(p, world, dt, settings) {
    const { profile, dusk, shell } = settings
    const now = performance.now()
    const reach = profile === 'high' ? high : profile === 'eco' || this.software ? small : modest
    const ready = this.stream.update(p, reach, shell)
    const { x, y, yaw, driving, pitch, look, cockpit } = p
    const h = world.floor(x, y)
    this.shade.update(x, y, h)
    if (!ready) return false
    const a = yaw + look,
      si = Math.sin(a),
      co = Math.cos(a)
    const chase = driving ? !cockpit : p.follow
    let back = chase ? (driving ? 7.46 : 3.55) : 0
    for (let r = 0.45; r < back; r += 0.36)
      if (!world.clear(x - r * si, y - r * co, 0.14)) {
        back = r - 0.4
        break
      }
    const cam = this.cam
    cam.position.set(
      x - si * back,
      h + (driving ? 1.37 : 1.64) + back * (driving ? 0.194 : 0.128),
      -y + co * back,
    )
    if (driving && cockpit)
      cam.position.set(
        x - 0.35 * Math.cos(yaw) - 0.23 * Math.sin(yaw),
        h + 1.175,
        -y - 0.35 * Math.sin(yaw) + 0.23 * Math.cos(yaw),
      )
    cam.rotation.set(pitch - (chase ? (driving ? 0.132 : 0.284) : driving ? 0.07 : 0), -a, 0)
    this.cast.update(p, h, !driving && back > 0.7)
    const pose = [x, y, pitch, yaw, look, chase, driving, profile, dusk, shell, innerWidth, innerHeight].join(
      ',',
    )
    if (this.pose !== pose) {
      this.moved = now
      this.dirty = true
    }
    this.pose = pose
    const moving = now - this.moved < 420
    if (moving) this.load = Math.max(0, Math.min(20, this.load + (dt > 0.041 ? 2 : -0.7)))
    const fast =
      (!this.opened || moving) &&
      (this.software || profile === 'eco' || (profile === 'auto' && this.load > 11))
    if (fast !== this.fast) {
      this.fast = fast
      this.dirty = true
    }
    if (this.software && !this.dirty && !this.warming) return this.opened
    // When the view is stationary, let the queue drain instead of drawing
    // another expensive partial frame per arriving prototype. A slow network
    // still gets progress frames and movement is never held for this debounce.
    if (
      this.software &&
      !moving &&
      (this.stream.jobs.size || this.stream.pending.length) &&
      now - this.last < 3500 &&
      !this.warming
    )
      return this.opened
    this.last = now
    this.dirty = false
    this.resize(profile, fast, chase)
    this.contact.update(world, x, y)
    if (this.horizon.update(world, cam.position, reach.far)) this.shore.update(this.horizon.data)
    const lite = fast && profile !== 'high' && (this.software || this.touch || profile === 'eco')
    this.scene.fogEnd = reach.far
    this.key.intensity = dusk ? 0.91 : 2.15
    this.fill.intensity = dusk ? 0.48 : 0.88
    this.clock += Math.min(0.2, dt)
    for (const m of [this.air, this.quick, this.full, this.foliage]) {
      m.setVector3('eye', cam.position)
      m.setFloat('clock', this.clock)
      m.setFloat('dusk', +dusk)
      m.setFloat('haze', lite ? 202 : reach.far * 1.12)
      m.setFloat('footing', h)
      m.setVector4('player', new Vector4(x, -y, driving ? 2 : chase ? 1 : 0, yaw))
      m.setVector2('fieldCenter', new Vector2(this.contact.x, this.contact.y))
      m.setVector2('offset', new Vector2(...this.shade.offset))
    }
    for (const slot of this.stream.live.values()) this.show(slot, p, h, reach, lite)
    this.habitat.setVector3('eye', cam.position)
    this.habitat.setFloat('dusk', +dusk)
    this.habitat.setFloat('clock', this.clock)
    this.engine._drawCalls.fetchNewFrame()
    this.scene.render()
    // Wait for the initial shader and compressed materials to be usable.
    this.warming =
      (this.software && this.cast.pending()) ||
      ![this.quick, this.full, this.air, this.foliage].every((m) =>
        m.getActiveTextures().every((t) => t.isReady()),
      )
    if (
      !this.warming &&
      this.scene.getActiveIndices() &&
      (!chase || driving || back <= 0.7 || this.cast.available())
    )
      this.opened = true
    if (!this.opened) this.dirty = true
    this.draws = this.engine._drawCalls.current
    this.triangles = Math.floor(this.scene.getActiveIndices() / 3)
    this.rendered = (this.rendered || 0) + 1
    return !!this.opened
  }
  show(slot, p, h, reach, lite) {
    const { tile, part, groups, models } = slot
    if (tile === 'model') return
    const { x, y, yaw, driving, cockpit } = p
    const live = this.stream.live
    const material = lite ? this.quick : this.full
    if (tile === 'base') {
      for (const { mesh: m } of groups) {
        const visible = part === 'shell' || (driving && (part === 'cockpit') === cockpit)
        m.isVisible = visible
        if (part === 'shell') m.material = this.habitat
        if (visible && part !== 'shell') {
          m.position.set(x, h - 0.035, -y)
          m.rotation.y = -yaw
          m.material = material
        }
      }
      return
    }
    for (const g of groups) {
      const m = g.mesh,
        dist = groundDistance(x, -y, g.box)
      if ((part === 'canopy' && live.has(tile + '/mid')) || dist > reach[part]) {
        m.isVisible = false
        continue
      }
      m.metadata ??= {}
      m.metadata.range = dist + (g.cutout ? 525 : 0)
      const dd = dist
      if (lite && dist > 140) {
        m.isVisible = false
        continue
      }
      const idx = lite
        ? dd < 5
          ? 2
          : dd < 15
            ? 3
            : dd < 27
              ? 4
              : dd < 58
                ? 5
                : 6
        : dd < 13
          ? -1
          : dd < 22
            ? 0
            : dd < 37
              ? 1
              : dd < 60
                ? 2
                : dd < 95
                  ? 3
                  : dd < 144
                    ? 4
                    : dd < 232
                      ? 5
                      : 6
      const len = idx < 0 || part === 'far' || part === 'canopy' ? g.length : g.cuts[idx]
      m.isVisible = len > 0
      if (len) {
        m.subMeshes[0].verticesCount = len
        // Terrain batches often cross the far fade distance. Water and
        // the far bank must use the same angular profile as the sky.
        const mat = g.cutout ? this.foliage : dist > 98 && part !== 'far' ? this.quick : material
        if (m.material !== mat) m.material = mat
      }
    }
    for (const record of models) {
      const { model, matrices } = record
      const src = this.models.get(model)
      if (!src) continue
      record.draws ??= []
      record.buffers ??= [new Float32Array(matrices.length), new Float32Array(matrices.length)]
      const a = p.yaw + p.look,
        s = Math.sin(a),
        c = Math.cos(a)
      const max = part === 'near' ? (lite ? 38 : 86) : lite ? 105 : reach.mid + 20
      const detail = lite ? 13 : this.software && reach !== high ? 65 : 100
      const counts = [0, 0]
      const pad = model.startsWith('Tree ') ? 14 : chaseMargin(p)
      for (let j = 0; j < matrices.length; j += 16) {
        const dx = matrices[j + 12] - x,
          dz = matrices[j + 14] + y,
          d2 = dx * dx + dz * dz
        if (d2 > max * max) continue
        const front = dx * s - dz * c
        if (
          front < -pad ||
          Math.abs(dx * c + dz * s) > pad + front * Math.max(0.72, (innerWidth / innerHeight) * 0.64)
        )
          continue
        const k = d2 > detail * detail ? 1 : 0
        record.buffers[k].set(matrices.subarray(j, j + 16), 16 * counts[k]++)
      }
      for (const k of [0, 1]) {
        let m = record.draws[k]
        if (!counts[k]) {
          if (m) m.isVisible = false
          continue
        }
        if (!m) {
          m = record.draws[k] = src.sources[k].clone(slot.key + ' ' + model, null, true)
          m.setEnabled(true)
          m.isPickable = false
          m.thinInstanceSetBuffer('matrix', record.buffers[k], 16, false)
          m.alwaysSelectAsActiveMesh = true
          m.freezeWorldMatrix()
        }
        m.isVisible = true
        m.material = src.cutout ? this.foliage : material
        m.thinInstanceCount = counts[k]
        m.thinInstanceBufferUpdated('matrix')
      }
    }
  }
  dispose() {
    this.stream.dispose()
    this.cast.dispose()
    this.shade.dispose()
    this.scene.dispose()
  }
}
