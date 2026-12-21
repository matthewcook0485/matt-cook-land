// A conservative silhouette proxy for terrain beyond the streaming window.
// Read actual tree transforms and building heights. Each 10 m cell stores
// the tallest crown or roof in half-metres. No second copy of the meshes.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

export function skyline(world, directory) {
  const { west, north, width, step } = world.grid
  const n = (width - 1) * 2
  if (!(n > 0 && n <= 4096 && step > 0)) return
  const tops = Buffer.alloc(n*n)
  const dx = step / 2
  function set(x,y,h,tree) {
    const i = Math.floor((x-west)/dx), j = Math.floor((north-y)/dx)
    if (i < 0 || i >= n || j < 0 || j >= n) return
    const at = j*n+i, v = Math.min(127,Math.round(h*2))
    if (v > (tops[at] & 127)) tops[at] = v | (tree ? 128 : 0)
  }
  for (const row of world.buildings) {
    for (const ring of row.parts || [row.p]) {
      let x=0, y=0
      for (const [u,v] of ring) {
        x+=u
        y+=v
        set(u,v,row.h,false)
      }
      set(x/ring.length,y/ring.length,row.h,false)
    }
  }
  for (const tile of Object.values(world.chunks)) {
    if (!Object.keys(tile.instances).some(k => k.startsWith('Tree '))) continue
    const bytes = gunzipSync(readFileSync(directory + tile.file))
    let at = tile.triangles*40
    for (const [name,count] of Object.entries(tile.instances)) {
      for (let i=0;i<count;i++,at+=28)
        if (name.startsWith('Tree ')) set(bytes.readFloatLE(at),bytes.readFloatLE(at+4),12*bytes.readFloatLE(at+20),true)
    }
  }
  return tops.toString('base64')
}
