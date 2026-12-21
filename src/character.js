// GLTFLoader decodes the assets. The city's Babylon ThinEngine owns the
// effects, geometry, VAOs and draw calls in the existing WebGL2 context.
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import '@babylonjs/core/Engines/Extensions/engine.alpha.js'
import { AnimationClip, AnimationMixer, Matrix3, Matrix4, Vector2, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const vertexSource = `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;
attribute vec3 color;
uniform mat4 vp;
uniform mat4 model;
#ifdef JOINT_COUNT
attribute vec4 joints;
attribute vec4 weights;
uniform mat4 bones[JOINT_COUNT];
#endif
varying vec2 coord;
varying vec3 tint;
varying vec3 worldPos;
varying vec3 worldNormal;
void main() {
  mat4 m = model;
  #ifdef JOINT_COUNT
    mat4 skin = bones[int(joints.x)] * weights.x + bones[int(joints.y)] * weights.y
              + bones[int(joints.z)] * weights.z + bones[int(joints.w)] * weights.w;
    m = model * skin;
  #endif
  vec4 p = m * vec4(position, 1.);
  worldPos = p.xyz;
  worldNormal = mat3(m) * normal;
  coord = uv;
  tint = color;
  gl_Position = vp * p;
}`

// Shared southwest afternoon light. Work in linear RGB with sRGB
// albedo sampling. Only these glTF meshes receive this material treatment.
const fragmentSource = `
precision highp float;
varying vec2 coord;
varying vec3 tint;
varying vec3 worldPos;
varying vec3 worldNormal;
uniform sampler2D albedo;
uniform vec3 eye;
uniform vec3 surface;
uniform vec4 bounce;
uniform float opacity;
void main() {
  vec4 sampleColor = texture2D(albedo, coord);
  vec3 base = tint * sampleColor.rgb;
  vec3 n = normalize(worldNormal) * (gl_FrontFacing ? 1. : -1.);
  vec3 sun = normalize(vec3(-.84,.48,.305));
  vec3 v = normalize(eye - worldPos);
  vec3 h = normalize(v + sun);
  float nl = max(0., dot(n, sun));
  float nv = max(0., dot(n, v));
  float nh = max(0., dot(n, h));
  vec3 hemi = 1.39 * mix(vec3(.43,.25,.17), vec3(.64,.852,1.17), n.y * .5 + .5);
  vec3 key = vec3(1.,.781,.515) * (3.8 * nl);
  float metal = surface.x;
  float alpha = max(.004, surface.y * surface.y);
  float a2 = alpha * alpha;
  float d = nh * nh * (a2 - 1.) + 1.;
  float vis = .5 / max(1e-5, nl * sqrt(mix(nv * nv, 1., a2)) + nv * sqrt(mix(nl * nl, 1., a2)));
  vec3 f0 = mix(vec3(.04 * surface.z), base, metal);
  vec3 fresnel = mix(f0, vec3(1.), pow(clamp(1. - dot(v, h), 0., 1.), 5.));
  vec3 radiance = ((hemi + key) * base * (1. - metal)
                 + key * fresnel * (vis * a2 / (d * d))) * .31830989
                 + bounce.rgb + bounce.a * base;
  vec3 rgb = mix(12.92 * radiance, 1.055 * pow(radiance, vec3(1. / 2.4)) - .055,
                 step(vec3(.0031308), radiance));
  vec3 rim = vec3(.26,.183,.092)*pow(1.-clamp(nv,0.,1.),3.)*smoothstep(.0, .75, dot(n,sun));
  vec3 displayColor = (rgb + rim - .38)*1.057 + .38;
  gl_FragColor = vec4(mix(displayColor,vec3(.798,.862,.908),smoothstep(22.,335.,distance(eye,worldPos))), sampleColor.a * opacity);
}`

// glTF nodes are already in right-handed Y-up space. Static transforms and
// KHR_texture_transform are baked once into a single indexed buffer, grouped
// by material. The rig shares one skeleton and uses glTF's identity bind.
function pack(scene) {
  scene.updateMatrixWorld(true)
  const groups = new Map()
  let count = 0,
    length = 0,
    skeleton = null
  scene.traverse((o) => {
    if (!o.isMesh) return
    if (o.isSkinnedMesh) {
      if (skeleton && skeleton !== o.skeleton) throw Error('Expected one shared character skeleton')
      skeleton = o.skeleton
    }
    if (!groups.has(o.material)) groups.set(o.material, [])
    groups.get(o.material).push(o)
    count += o.geometry.attributes.position.count
    length += o.geometry.index?.count ?? o.geometry.attributes.position.count
  })
  if (!count) throw Error('GLB contains no geometry')
  const sizes = { position: 3, normal: 3, uv: 2, color: 3 }
  if (skeleton) Object.assign(sizes, { joints: 4, weights: 4 })
  const data = {}
  for (const [name, size] of Object.entries(sizes)) data[name] = new Float32Array(count * size)
  const indices = count >= 65535 ? new Uint32Array(length) : new Uint16Array(length)
  const v = new Vector3(),
    uv = new Vector2(),
    normal = new Matrix3()
  const ranges = []
  let offset = 0,
    cursor = 0
  for (const [material, parts] of groups) {
    const start = cursor
    const map = material.map
    map?.updateMatrix()
    for (const o of parts) {
      const transform = o.isSkinnedMesh ? o.bindMatrix : o.matrixWorld
      normal.getNormalMatrix(transform)
      const { attributes: a, index } = o.geometry
      const tex = a[map?.channel > 0 ? 'uv' + map.channel : 'uv']
      for (let i = 0; i < a.position.count; i++) {
        const p = offset + i
        v.fromBufferAttribute(a.position, i)
          .applyMatrix4(transform)
          .toArray(data.position, p * 3)
        v.fromBufferAttribute(a.normal, i)
          .applyNormalMatrix(normal)
          .toArray(data.normal, p * 3)
        uv.set(0, 0)
        if (tex) uv.fromBufferAttribute(tex, i)
        if (map) uv.applyMatrix3(map.matrix)
        uv.toArray(data.uv, p * 2)
        const c = material.color
        data.color[p * 3] = c.r * (a.color?.getX(i) ?? 1)
        data.color[p * 3 + 1] = c.g * (a.color?.getY(i) ?? 1)
        data.color[p * 3 + 2] = c.b * (a.color?.getZ(i) ?? 1)
        if (skeleton) {
          for (let k = 0; k < 4; k++) {
            data.joints[p * 4 + k] = a.skinIndex.getComponent(i, k)
            data.weights[p * 4 + k] = a.skinWeight.getComponent(i, k)
          }
        }
      }
      const n = index?.count ?? a.position.count
      for (let i = 0; i < n; i++) indices[cursor++] = offset + (index ? index.getX(i) : i)
      offset += a.position.count
    }
    const glass = material.name.startsWith('Glass_Plain')
    // Same cool reflection as the original clear panes. Other static
    // materials receive 15% of textured albedo as indirect light.
    const light = glass ? [0.1 * 0.55, 0.18 * 0.55, 0.23 * 0.55, 0] : [0, 0, 0, skeleton ? 0 : 0.15]
    ranges.push({ start, count: cursor - start, material, light })
  }
  // Draw Matt's translucent glasses after opaque skin and clothing.
  ranges.sort((a, b) => Number(a.material.transparent) - Number(b.material.transparent))
  return { skeleton, data, sizes, indices, ranges }
}

function upload(gl, ranges, textures) {
  const byImage = new Map()
  const active = gl.getParameter(gl.ACTIVE_TEXTURE)
  const flip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL)
  gl.activeTexture(gl.TEXTURE2)
  const previous = gl.getParameter(gl.TEXTURE_BINDING_2D)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  try {
    for (const r of ranges) {
      const image = r.material.map?.image
      if (!byImage.has(image)) {
        const texture = gl.createTexture()
        if (!texture) throw Error('Unable to allocate an albedo texture')
        textures.push(texture)
        gl.bindTexture(gl.TEXTURE_2D, texture)
        // Both shipped assets use repeat wrapping and trilinear minification.
        if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
        else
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
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.generateMipmap(gl.TEXTURE_2D)
        byImage.set(image, texture)
      }
      r.texture = byImage.get(image)
    }
  } finally {
    gl.bindTexture(gl.TEXTURE_2D, previous)
    gl.activeTexture(active)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip)
  }
}

export async function loadArt({ engine, gl }, url) {
  const { scene, animations } = await new GLTFLoader().loadAsync(url)
  const textures = [],
    buffers = {}
  const vp = new Matrix4()
  let effect,
    vao,
    shadowEffect,
    shadowVao,
    index,
    mixer,
    clips,
    disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    mixer?.stopAllAction()
    mixer?.uncacheRoot(scene)
    if (vao) engine.releaseVertexArrayObject(vao)
    if (shadowVao) engine.releaseVertexArrayObject(shadowVao)
    if (index) engine._releaseBuffer(index)
    for (const buffer of Object.values(buffers)) buffer.dispose()
    for (const texture of textures) gl.deleteTexture(texture)
    effect?.dispose()
    shadowEffect?.dispose()
  }

  try {
    const { skeleton, data, sizes, indices, ranges } = pack(scene)
    if (skeleton) {
      mixer = new AnimationMixer(scene)
      clips = ['Idle', 'Walk', 'Run'].map((name, i) =>
        mixer
          .clipAction(AnimationClip.findByName(animations, name))
          .play()
          .setEffectiveWeight(i === 0 ? 1 : 0),
      )
    }
    const uniforms = ['model', 'vp', 'eye', 'surface', 'bounce', 'opacity']
    if (skeleton) uniforms.push('bones[0]')
    effect = engine.createEffect(
      { vertexSource, fragmentSource },
      Object.keys(data),
      uniforms,
      ['albedo'],
      skeleton ? '#define JOINT_COUNT ' + skeleton.bones.length + '\n' : '',
    )
    // Redcrest's opaque silhouette uses the same positions, indices and
    // anchor as the visible building. The sunlight target has only depth.
    const indexCount = indices.length
    if (!skeleton) {
      shadowEffect = engine.createEffect(
        {
          vertexSource: `
            attribute vec3 position;
            uniform mat4 vp;
            uniform mat4 model;
            void main() { gl_Position = vp * (model * vec4(position, 1.)); }`,
          fragmentSource: 'void main() { gl_FragColor = vec4(1.); }',
        },
        ['position'],
        ['vp', 'model'],
        [],
        '',
      )
    }
    await Promise.all([effect.whenCompiledAsync(), shadowEffect?.whenCompiledAsync()])
    for (const [name, values] of Object.entries(data)) {
      const size = sizes[name]
      buffers[name] = new VertexBuffer(engine, values, name, { stride: size, size })
    }
    index = engine.createIndexBuffer(indices)
    vao = engine.recordVertexArrayObject(buffers, index, effect)
    if (shadowEffect) shadowVao = engine.recordVertexArrayObject(buffers, index, shadowEffect)
    upload(gl, ranges, textures)
    function drawShadow(cam, modelMatrix) {
      if (disposed || !shadowEffect) return
      engine.setState(false)
      engine.setAlphaMode(0)
      engine.enableEffect(shadowEffect)
      engine.bindVertexArrayObject(shadowVao, index)
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      gl.uniformMatrix4fv(shadowEffect.getUniform('vp'), false, vp.elements)
      gl.uniformMatrix4fv(shadowEffect.getUniform('model'), false, modelMatrix.elements)
      engine.drawElementsType(0, 0, indexCount)
    }
    function draw(cam, modelMatrix, pace, dt) {
      if (disposed) return
      engine.setState(false)
      engine.enableEffect(effect)
      engine.bindVertexArrayObject(vao, index)
      if (skeleton) {
        const speed = Math.abs(pace)
        const step = speed < 0.15 ? 0 : speed < 3 ? 1 : 2
        clips.forEach((clip, i) => {
          const w = clip.getEffectiveWeight()
          clip.setEffectiveWeight(w + ((i === step ? 1 : 0) - w) * Math.min(1, dt * 12))
        })
        mixer.update(dt)
        scene.updateMatrixWorld(true)
        skeleton.update()
        gl.uniformMatrix4fv(effect.getUniform('bones[0]'), false, skeleton.boneMatrices)
      }
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      gl.uniformMatrix4fv(effect.getUniform('vp'), false, vp.elements)
      gl.uniformMatrix4fv(effect.getUniform('model'), false, modelMatrix.elements)
      gl.uniform3f(effect.getUniform('eye'), cam.position.x, cam.position.y, cam.position.z)
      // The shared city pass enters and leaves opaque with slot 0 active.
      // Slot 2 is reserved for glTF, so avoid synchronous state queries here.
      gl.activeTexture(gl.TEXTURE2)
      try {
        gl.uniform1i(effect.getUniform('albedo'), 2)
        engine.setAlphaMode(0)
        for (const { material: m, start, count, texture, light } of ranges) {
          if (m.transparent) engine.setAlphaMode(2)
          gl.bindTexture(gl.TEXTURE_2D, texture)
          gl.uniform3f(effect.getUniform('surface'), m.metalness, m.roughness, m.specularIntensity ?? 1)
          gl.uniform4fv(effect.getUniform('bounce'), light)
          gl.uniform1f(effect.getUniform('opacity'), m.opacity)
          engine.drawElementsType(0, start, count)
        }
      } finally {
        gl.bindTexture(gl.TEXTURE_2D, null)
        gl.activeTexture(gl.TEXTURE0)
        engine.setAlphaMode(0)
        engine.applyStates()
      }
    }
    return { draw, drawShadow, dispose }
  } catch (e) {
    dispose()
    throw e
  } finally {
    // Close every embedded bitmap exactly once, including unused normal maps.
    const images = new Set(),
      maps = new Set(),
      materials = new Set()
    scene.traverse((o) => {
      if (!o.isMesh) return
      o.geometry.dispose()
      materials.add(o.material)
    })
    for (const material of materials) {
      for (const v of Object.values(material)) if (v?.isTexture) maps.add(v)
      material.dispose()
    }
    for (const texture of maps) {
      images.add(texture.image)
      texture.dispose()
    }
    for (const image of images) image?.close?.()
    if (!mixer) scene.clear()
  }
}
