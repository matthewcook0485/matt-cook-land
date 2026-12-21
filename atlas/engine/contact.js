import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture.js'
import { Constants } from '@babylonjs/core/Engines/constants.js'

// Project the independent ground-contact proxies onto a small moving field.
// Two radial scales soften the base of porch piers, parked cars and tree roots.
// No vertices, walls, collisions or navigable area are created here.
export class ContactField {
  constructor(scene) {
    this.canvas = document.createElement('canvas')
    this.canvas.width = this.canvas.height = 512
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })
    this.texture = new RawTexture(
      new Uint8Array(512 * 512),
      512,
      512,
      Constants.TEXTUREFORMAT_RED,
      scene,
      false,
      false,
      2,
    )
    this.texels = new Uint8Array(512 * 512)
    this.x = this.y = Infinity
  }
  update(world, x, y) {
    if (Math.abs(x - this.x) < 12 && Math.abs(y - this.y) < 12 && this.world === world) return
    this.world = world
    this.x = Math.round(x)
    this.y = Math.round(y)
    const g = this.ctx
    g.setTransform(4, 0, 0, 4, 256 - 4 * this.x, 256 - 4 * this.y)
    g.clearRect(this.x - 64, this.y - 64, 128, 128)
    g.lineJoin = 'round'
    const rings = new Set(),
      trees = new Set()
    for (let u = this.x - 72; u <= this.x + 80; u += 16)
      for (let v = this.y - 72; v <= this.y + 80; v += 16) {
        for (const item of world.walls.at(u, v)) rings.add(item.item)
        for (const id of world.trunks.at(u, v)) trees.add(id)
      }
    g.beginPath()
    for (const ring of rings) {
      g.moveTo(...ring[0])
      for (let i = 1; i < ring.length; i++) g.lineTo(...ring[i])
      g.closePath()
    }
    for (const i of trees) {
      const a = world.stems[i] / 10,
        b = world.stems[i + 1] / 10,
        r = world.stems[i + 2] / 100
      g.moveTo(a + r, b)
      g.arc(a, b, r, 0, 2 * Math.PI)
    }
    for (const [size, a] of [
      [5, 0.12],
      [3, 0.17],
      [1.8, 0.25],
      [0.86, 0.34],
      [0.53, 0.55],
    ]) {
      g.lineWidth = size
      g.strokeStyle = 'rgba(0,0,0,' + a + ')'
      g.stroke()
    }
    g.fillStyle = 'rgba(0,0,0,.8)'
    g.fill()
    const data = g.getImageData(0, 0, 512, 512).data
    for (let i = 0; i < this.texels.length; i++) this.texels[i] = data[4 * i + 3]
    this.texture.update(this.texels)
  }
}
