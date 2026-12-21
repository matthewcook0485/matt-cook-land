import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader.js'
import '@babylonjs/core/Animations/animatable.js'
import '@babylonjs/loaders/glTF/2.0/glTFLoader.js'
import '@babylonjs/loaders/glTF/2.0/Extensions/KHR_materials_specular.js'
import '@babylonjs/loaders/glTF/2.0/Extensions/KHR_texture_transform.js'
import { fetchAsset } from './contract.js'

export class Cast {
  constructor(scene, pack, notify, refresh) {
    Object.assign(this, { scene, pack, notify, refresh })
    this.active = new Map()
    this.details = new Map(pack.details.map((d) => [d.tile, d]))
  }
  async request(asset) {
    const task = { abort: new AbortController() }
    this.active.set(asset, task)
    try {
      const data = new Uint8Array(await fetchAsset(asset, task.abort.signal))
      const container = await LoadAssetContainerAsync(data, this.scene, {
        pluginExtension: '.glb',
        name: asset.file,
      })
      if (task.abort.signal.aborted) {
        container.dispose()
        return
      }
      task.container = container
      task.root = container.meshes[0]
      task.root.rotationQuaternion = null
      if (asset.anchor) {
        const [x, y, z] = asset.anchor
        task.root.position.set(x, z, -y)
      }
      container.addAllToScene()
      for (const a of container.animationGroups) a.stop()
      this.refresh()
    } catch (e) {
      if (!task.abort.signal.aborted) {
        task.failed = true
        this.notify('Model unavailable. ' + e.message)
        this.refresh()
      }
    }
  }
  update(p, h, visible) {
    const actor = this.pack.avatar
    for (const item of this.pack.details) {
      const d = Math.hypot(p.x - item.anchor[0], p.y - item.anchor[1])
      if (d < 275 && !this.active.has(item)) this.request(item)
      if (d > 360) this.release(item)
    }
    if (visible && !this.active.has(actor)) this.request(actor)
    const avatar = this.active.get(actor)
    if (!avatar?.container) return
    const { root, container } = avatar
    root.setEnabled(visible)
    if (!visible) return
    root.position.set(p.x, h, -p.y)
    root.rotation.y = Math.PI - p.yaw
    const clip = p.stride < 0.1 ? 'Idle' : p.stride > 3.1 ? 'Run' : 'Walk'
    if (avatar.clip !== clip) {
      avatar.clip = clip
      for (const a of container.animationGroups) {
        if (a.name === clip) a.start(true)
        else a.stop()
      }
    }
  }
  available() {
    const request = this.active.get(this.pack.avatar)
    return request?.failed || request?.clip
  }
  pending() {
    for (const a of this.active.values()) {
      if (a.container?.meshes.some((m) => m.isEnabled() && m.material && !m.isReady(true))) return true
    }
    return false
  }
  release(item) {
    const task = this.active.get(item)
    if (!task) return
    task.abort.abort()
    task.container?.dispose()
    this.active.delete(item)
  }
  dispose() {
    for (const a of this.active.keys()) this.release(a)
  }
}
