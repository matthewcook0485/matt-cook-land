// A metre-locked contact field. Red is occlusion, green is local terrain grade.
// It is sampled once per shaded fragment, independently of the sun depth map.
// No geometry or imagery is synthesized or added to the collision world.
const span = 128, size = 512
export const occlusion = `
uniform sampler2D contactField;
uniform vec3 fieldOrigin;
float contactAO(vec3 point){
  vec2 delta=vec2(point.x,-point.z)-fieldOrigin.xy;
  vec2 sampleRG=texture2D(contactField,delta/${span}.+.5).rg;
  float h=point.y-fieldOrigin.z-(sampleRG.g*255.-128.)*.125;
  float footprint=1.-smoothstep(42.,63.,max(abs(delta.x),abs(delta.y)));
  return 1.-.49*footprint*sampleRG.r*(1.-smoothstep(.06,1.17,abs(h)));
}
`

export class ContactField {
  constructor() {
    this.origin = new Float32Array(3)
    this.bytes = new Uint8Array(size * size * 2)
    this.size = size
  }
  rebuild(world, groups, x, y) {
    const east = 16 * Math.round(x / 16)
    const north = 16 * Math.round(y / 16)
    // Refresh when nearby instanced vegetation arrives, even at a fixed pose.
    let stamp = east + '/' + north
    for (const [key, group] of groups) if (group.visible && !group.dynamic) stamp += ',' + key
    if (stamp === this.stamp) return false
    this.stamp = stamp
    const grade = Math.round(world.elevation(east, north))
    this.origin.set([east, north, grade])
    const data = this.bytes
    data.fill(0)
    const left = east - span / 2, bottom = north - span / 2, scale = size / span
    // Take the strongest overlapping lobe, so touching parts and duplicated
    // obstacle references cannot compound into solid black outlines.
    function edge(ax, ay, bx, by, radius, core, strength) {
      ax = (ax - left) * scale - .5
      ay = (ay - bottom) * scale - .5
      bx = (bx - left) * scale - .5
      by = (by - bottom) * scale - .5
      const pad = (radius + core) * scale
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx) - pad))
      const x1 = Math.min(size - 1, Math.floor(Math.max(ax, bx) + pad))
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by) - pad))
      const y1 = Math.min(size - 1, Math.floor(Math.max(ay, by) + pad))
      const u = bx - ax, v = by - ay, inv = 1 / (u * u + v * v || 1)
      for (let j = y0; j <= y1; j++) {
        for (let i = x0; i <= x1; i++) {
          const t = Math.min(1, Math.max(0, ((i - ax) * u + (j - ay) * v) * inv))
          const dx = i - ax - t*u, dy = j - ay - t*v
          const d = Math.sqrt(dx*dx + dy*dy) / scale
          const weight = 1 - Math.max(0, d - core) / radius
          const k = 2 * (j * size + i)
          if (weight > 0) data[k] = Math.max(data[k], Math.round(strength * weight * weight))
        }
      }
    }
    const local = new Set()
    // Grid cells are 48 m wide. Collect all rings crossing the patch.
    for (let i = -72; i <= 72; i += 24)
      for (let j = -72; j <= 72; j += 24)
        for (const ring of world.walls.get(east + i, north + j)) local.add(ring)
    for (const ring of local) {
      let a = ring.at(-1)
      for (const b of ring) {
        edge(a[0], a[1], b[0], b[1], 1.65, .02, 203)
        a = b
      }
    }
    for (const group of groups.values()) {
      if (!group.visible || group.dynamic) continue
      for (const [name, rows] of Object.entries(group.spots)) {
        for (let i = 0; i < rows.length; i += 7) {
          const a = rows[i], b = rows[i+1]
          if (Math.abs(a-east)>68 || Math.abs(b-north)>68) continue
          if (name.startsWith('model_Tree')) {
            edge(a, b, a, b, Math.min(3, .65 + rows[i+3]*1.5), .07, 201)
          } else if (name.startsWith('model_Parked')) {
            const dx = Math.sin(rows[i+6])*1.49, dy = Math.cos(rows[i+6])*1.49
            edge(a-dx, b+dy, a+dx, b-dy, .93, .56, 252)
          }
        }
      }
    }
    for (let k = 0; k < data.length; k += 2) {
      if (!data[k]) continue
      const i = k/2 % size, j = Math.floor(k/2 / size)
      const h = world.elevation(left + (i + .5)/scale, bottom + (j + .5)/scale)
      data[k+1] = Math.max(0, Math.min(255, 128 + Math.round((h-grade)*8)))
    }
    return true
  }
}
