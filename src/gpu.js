// Babylon owns all GPU geometry, programs, draw calls and instancing. Keep one
// VAO per effect and tile. City buffers never need to change with the camera.
import { Horizon } from './horizon.js'
import { surfaceData } from './surface.js'
import { ContactField } from './occlusion.js'
import { ThinEngine } from '@babylonjs/core/Engines/thinEngine.js'
import '@babylonjs/core/Engines/Extensions/engine.alpha.js'
import { VertexBuffer, Buffer } from '@babylonjs/core/Buffers/buffer.js'
import { Box3, Vector3, Matrix4, Sphere, Frustum } from 'three'
import { vertexShader, fragmentShader, skyShader, cutout, simpleShader, glassShader } from './material.js'
const identity = new Matrix4()
const instanceNames = ['ix', 'iy', 'iz', 'iw']
const shared = [
  'vp',
  'modelMatrix',
  'time',
  'sun',
  'foot',
  'cameraPosition',
  'driveForward',
  'inside',
  'quality',
  'shadowVP',
  'shell',
  'leaf',
  'depths',
  'contactField',
  'surfaceTile',
  'distant',
  'fieldOrigin',
  'unproject',
]
const header = `
attribute vec3 position;
uniform mat4 vp,modelMatrix;
uniform vec3 cameraPosition;
#ifdef USE_INSTANCING
attribute vec4 ix,iy,iz,iw;
#define instanceMatrix mat4(ix,iy,iz,iw)
#endif
`
const skyVertex = `
attribute vec3 position;
uniform mat4 unproject;
varying vec3 ray;
void main(){
  ray=(unproject*vec4(position.xy,0.,1.)).xyz;
  gl_Position=vec4(position.xy,1.,1.);
}`
const partsOf = ({ positions, ranges, lods, bounds }) =>
  ranges
    ? bounds.map((a, i) => ({
        box: new Box3(new Vector3(...a), new Vector3(...a.slice(3))),
        leaf: a[6],
        start: ranges[i] * 3,
        count: (ranges[i + 1] - ranges[i]) * 3,
        lods: lods[i],
      }))
    : [{ start: 0, count: positions.length / 3 }]
const projected = (p, level) => (level < 0 || !p.lods ? p.count : p.lods[level] * 3)
const v = new Vector3(),
  m = new Matrix4(),
  scale = new Vector3(),
  sphere = new Sphere()
const vp = new Matrix4(),
  frustum = new Frustum()
export class GPU {
  constructor(gl, size, report, dirty) {
    this.gl = gl
    this.size = size
    const engine = (this.engine = new ThinEngine(gl, false, {
      doNotHandleContextLost: true,
      audioEngine: false,
    }))
    engine.setState(false)
    engine.depthCullingState.depthFunc = gl.LEQUAL
    engine.depthCullingState.depthTest = true
    const effect = (vertexSource, fragmentSource, instanced = false, sky = false) =>
      engine.createEffect(
        { vertexSource, fragmentSource: 'uniform vec3 cameraPosition;\n' + fragmentSource },
        sky ? ['position'] : ['position', 'paint', ...(instanced ? instanceNames : [])],
        shared,
        [],
        instanced ? '#define USE_INSTANCING\n#define CUTOUTS\n' : '',
        null,
        null,
        (_, err) => report('Material · ' + err),
      )
    this.fx = [fragmentShader, simpleShader, cutout].flatMap((fs) =>
      [false, true].map((flag) => effect(header + vertexShader, fs, flag)),
    )
    this.fx.push(effect(skyVertex, skyShader, false, true))
    this.fx.push(effect(header + vertexShader, glassShader))
    for (const fs of [fragmentShader, simpleShader, cutout])
      this.fx.push(effect(header + vertexShader, '#define CUTOUTS\n' + fs))
    this.sky = this.create({ positions: new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]) })
    // A sampled depth-only target avoids a full color attachment for sunlight.
    this.depth = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.depth)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size)
    this.sampler(gl.NEAREST)
    this.shadow = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0)
    gl.drawBuffers([gl.NONE])
    gl.readBuffer(gl.NONE)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Sunlight buffer unavailable')
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    this.field = new ContactField()
    this.contactMap = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.contactMap)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8, this.field.size, this.field.size)
    this.sampler(gl.LINEAR)
    this.horizon = new Horizon()
    this.distant = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.distant)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, this.horizon.width, 1)
    this.sampler(gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    this.surface = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.surface)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, surfaceData())
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    this.leaf = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.leaf)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([255, 255, 255, 255]),
    )
    this.sampler(gl.LINEAR)
    const image = new Image()
    image.onload = () => {
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.leaf)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      dirty()
    }
    image.onerror = () => report('Leaf texture unavailable')
    image.src = 'life.webp'
  }
  sampler(filter) {
    const g = this.gl
    for (const p of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, p, g.CLAMP_TO_EDGE)
    for (const p of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, p, filter)
  }
  ready() {
    return this.fx.every((e) => e.isReady())
  }
  create(data) {
    const attrs = { position: new VertexBuffer(this.engine, data.positions, 'position', false, false, 3) }
    if (data.paint)
      attrs.paint = new VertexBuffer(
        this.engine,
        data.paint,
        'paint',
        false,
        false,
        4,
        false,
        0,
        4,
        5121,
        true,
      )
    return { attrs, parts: partsOf(data), vaos: new Map() }
  }
  release(mesh) {
    for (const vao of mesh.vaos.values()) this.engine.releaseVertexArrayObject(vao)
    for (const buf of Object.values(mesh.attrs)) buf.dispose()
    mesh.transforms?.dispose()
  }
  draw(mesh, e, start, count, instances) {
    if (!count) return
    const engine = this.engine
    if (!mesh.vaos.has(e)) mesh.vaos.set(e, engine.recordVertexArrayObject(mesh.attrs, null, e))
    engine.bindVertexArrayObject(mesh.vaos.get(e), null)
    engine.drawArraysType(0, start, count, instances)
  }
  apply(e, cam, u, model = identity, shell = 0) {
    const gl = this.gl,
      at = (n) => e.getUniform(n)
    this.engine.enableEffect(e)
    gl.uniformMatrix4fv(at('vp'), false, vp.elements)
    gl.uniformMatrix4fv(at('modelMatrix'), false, model.elements)
    gl.uniformMatrix4fv(at('shadowVP'), false, u.shadowVP.elements)
    gl.uniform3fv(at('cameraPosition'), cam.position.toArray())
    gl.uniform3fv(at('sun'), u.sun.toArray())
    gl.uniform3fv(at('foot'), u.foot.toArray())
    gl.uniform2fv(at('driveForward'), u.driveForward.toArray())
    gl.uniform1f(at('time'), u.time)
    gl.uniform1f(at('quality'), u.quality)
    gl.uniform1f(at('inside'), u.inside)
    gl.uniform1f(at('shell'), shell)
    gl.uniform1i(at('leaf'), 0)
    gl.uniform1i(at('depths'), 1)
    gl.uniform1i(at('surfaceTile'), 4)
    gl.uniform1i(at('distant'), 5)
    gl.uniform1i(at('contactField'), 3)
    gl.uniform3fv(at('fieldOrigin'), this.field.origin)
  }
  // The same Blender prototypes cover every district. Compact only the
  // visible placements, then draw each prototype at most once per LOD.
  instances(model, rows, e, cam, fast, shadow, far) {
    const part = model.parts[0],
      box = part.box
    const extent = box.getSize(v)
    const radius = extent.length() * 0.5
    const center = box.getCenter(new Vector3())
    const groups = [[], [], []]
    for (const a of rows)
      for (let i = 0; i < a.length; i += 7) {
        scale.set(a[i + 3], a[i + 5], a[i + 4])
        m.makeRotationY(a[i + 6])
          .scale(scale)
          .setPosition(a[i], a[i + 2], -a[i + 1])
        sphere.center.copy(center).applyMatrix4(m)
        sphere.radius = radius * Math.max(scale.x, scale.y, scale.z) + 0.1
        const d = sphere.center.distanceTo(cam.position) - sphere.radius
        if (!frustum.intersectsSphere(sphere) || d > far) continue
        const level = shadow ? 1 : fast ? (d > 37 ? 2 : d > 10 ? 1 : 0) : d > 150 ? 2 : d > 84 ? 1 : 0
        groups[level].push(...m.elements)
      }
    for (let k = 0; k < groups.length; k++) {
      const a = groups[k]
      if (!a.length) continue
      const count = projected(part, k === 0 ? -1 : k === 1 ? (fast ? 1 : 0) : fast ? 3 : 2)
      if (!count) continue
      if (!model.transforms || model.capacity < a.length) {
        for (const vao of model.vaos.values()) this.engine.releaseVertexArrayObject(vao)
        model.vaos.clear()
        model.transforms?.dispose()
        model.capacity = Math.max(512, 2 * a.length)
        model.transforms = new Buffer(this.engine, new Float32Array(model.capacity), true, 16, false, true)
        for (let j = 0; j < 4; j++)
          model.attrs[instanceNames[j]] = model.transforms.createVertexBuffer(
            instanceNames[j],
            4 * j,
            4,
            16,
            true,
          )
      }
      model.transforms.updateDirectly(new Float32Array(a), 0)
      this.draw(model, e, 0, count, a.length / 16)
    }
  }
  pass(view, cam, shadow) {
    const { gl, engine } = this
    const { interactive: fast, software, uniforms: u } = view
    const far = shadow ? Infinity : software ? (fast ? 132 : 235) : 395
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    frustum.setFromProjectionMatrix(vp)
    // Keep centimetre-scale decals stable far from Jones Park. Test world
    // boxes before dropping translation from the vertex projection.
    vp.multiplyMatrices(cam.projectionMatrix, m.copy(cam.matrixWorldInverse).setPosition(0,0,0))
    const idx = shadow ? 4 : fast ? 2 : 0
    const effect = this.fx[idx]
    engine.setAlphaMode(0)
    engine.applyStates()
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow ? this.shadow : null)
    gl.viewport(0, 0, shadow ? this.size : gl.drawingBufferWidth, shadow ? this.size : gl.drawingBufferHeight)
    gl.clearColor(0.815, 0.859, 0.874, 1)
    gl.clear(gl.DEPTH_BUFFER_BIT | (shadow ? 0 : gl.COLOR_BUFFER_BIT))
    if (!shadow && !fast && !u.inside) {
      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_2D, this.contactMap)
      const field = this.field
      if (field.rebuild(view.world, view.loaded, u.foot.x, -u.foot.z)) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, field.size, field.size, gl.RG, gl.UNSIGNED_BYTE, field.bytes)
      }
    }
    if (!shadow && !u.inside) {
      gl.activeTexture(gl.TEXTURE5)
      gl.bindTexture(gl.TEXTURE_2D, this.distant)
      if (this.horizon.update(view.world,cam.position))
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,this.horizon.width,1,gl.RGBA,gl.UNSIGNED_BYTE,this.horizon.bytes)
    }
    gl.activeTexture(gl.TEXTURE4)
    gl.bindTexture(gl.TEXTURE_2D, this.surface)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, shadow ? null : this.depth)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.leaf)
    this.apply(effect, cam, u)
    const visible = [],
      plants = [],
      spots = new Map()
    for (const g of view.loaded.values()) {
      if (!g.visible || g.dynamic) continue
      for (const part of g.mesh.parts) {
        const b = part.box
        if (b && !frustum.intersectsBox(b)) continue
        const d = b ? b.distanceToPoint(cam.position) : 0
        if (d > far) continue
        // Full display-scale detail near the eye. Drop subpixel trim with
        // distance and on software while moving. Solid collision never changes.
        const level = shadow
          ? 1
          : fast
            ? d < 4
              ? 0
              : d < 9
                ? 1
                : d < 18
                  ? 2
                  : d < 33
                    ? 3
                    : d < 67
                      ? 4
                      : 5
            : d < 31
              ? -1
              : d < 65
                ? 0
                : d < 108
                  ? 1
                  : d < 175
                    ? 2
                    : 3
        const count = projected(part, level)
        if (count) (part.leaf ? plants : visible).push({ mesh: g.mesh, start: part.start, count, d })
      }
      for (const [key, a] of Object.entries(g.spots)) {
        if (!view.models.has(key)) continue
        if (!spots.has(key)) spots.set(key, [])
        spots.get(key).push(a)
      }
    }
    visible.sort((a, b) => a.d - b.d)
    for (const item of visible) this.draw(item.mesh, effect, item.start, item.count)
    if (plants.length) {
      const alpha = this.fx[8 + idx / 2]
      this.apply(alpha, cam, u)
      for (const item of plants) this.draw(item.mesh, alpha, item.start, item.count)
    }
    const ie = this.fx[idx + 1]
    this.apply(ie, cam, u)
    for (const [id, rows] of spots) this.instances(view.models.get(id), rows, ie, cam, fast, shadow, far)
    if (shadow) {
      for (const g of view.loaded.values())
        if (g.visible && g.art) for (const item of g.art.values()) item.asset.drawShadow(cam, item.matrix)
      return
    }
    for (const g of [view.cockpit, view.car])
      if (g?.visible) {
        this.apply(effect, cam, u, g.matrix)
        this.draw(g.mesh, effect, 0, g.mesh.parts[0].count)
      }
    for (const g of view.loaded.values())
      if (g.visible && g.art) for (const item of g.art.values()) item.asset.draw(cam, item.matrix, null, 0)
    if (view.rig?.visible) view.rig.asset.draw(cam, view.rig.matrix, view.pace, view.dt)
    if (u.inside) return
    // Fill only untouched pixels with sky. The habitat is an independent
    // transparent layer and keeps the exact Blender rib geometry.
    const sky = this.fx[6]
    this.apply(sky, cam, u)
    const ray = m.copy(cam.matrixWorld).setPosition(0, 0, 0).multiply(cam.projectionMatrixInverse)
    gl.uniformMatrix4fv(sky.getUniform('unproject'), false, ray.elements)
    this.draw(this.sky, sky, 0, 3)
    if (view.shell) {
      engine.setAlphaMode(2)
      this.apply(this.fx[7], cam, u, identity, 1)
      for (const part of view.shell.mesh.parts)
        if (frustum.intersectsBox(part.box)) this.draw(view.shell.mesh, this.fx[7], part.start, part.count)
      engine.setAlphaMode(0)
    }
  }
}
