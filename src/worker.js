// Independent decompression and buffer expansion. No scene or collision mutations here.
onmessage = async ({ data: { key, file, triangles: n, instances, reload, edit } }) => {
  try {
    const res = await fetch('chunks/' + file, { cache: reload ? 'reload' : 'default' })
    if (!res.ok) throw Error(res.status + ' ' + file)
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    const f = new Float32Array(buf),
      b = new Uint8Array(buf)
    // Count complete copies of the selected Blender object before sorting the draw buffers.
    let copies = 0
    if (edit) {
      const length = edit.triangles * 40
      if (!length || edit.offset < 0 || edit.offset + length > n * 40) throw Error('Invalid edit range')
      const sample = b.subarray(edit.offset, edit.offset + length)
      for (let i = 0; i <= n * 40 - length; i += 40) {
        if (b[i] !== sample[0]) continue
        let j = 1
        while (j < length && b[i + j] === sample[j]) j++
        if (j === length) copies++
      }
    }
    const positions = new Float32Array(n * 9),
      paint = new Uint8Array(n * 12)
    for (let i = 0; i < n; i++) {
      const flags = b[i * 40 + 39]
      // Recover a local rectangle for vertical exterior window faces.
      // Data on disk remains the original Blender triangle with its paint.
      // Each half of a quad has the same min/max heights and stations.
      let pane = 0
      if (flags === 8 && !key.startsWith('model_') && !['shell','car','cockpit'].includes(key)) {
        const k = i*10
        const at = (j) => Math.max(f[j], f[j+3], f[j+6]) - Math.min(f[j], f[j+3], f[j+6])
        const u = at(k) >= at(k+1) ? k : k+1
        const w=at(u), h=at(k+2)
        if(w>.28 && h>.38 && w<9 && h<6.7) {
          const x=Math.min(f[u],f[u+3],f[u+6]), z=Math.min(f[k+2],f[k+5],f[k+8])
          let corners=0
          for(let j=0;j<3;j++){
            const a=(f[u+j*3]-x)/w, b=(f[k+2+j*3]-z)/h
            if(Math.abs(a-.5)<.49 || Math.abs(b-.5)<.49) break
            const corner = (a>.5?1:0) + (b>.5?2:0)
            corners |= corner << (2*j)
            if(j===2) pane=64+corners
          }
        }
      }
      for (let v = 0; v < 3; v++) {
        const j = i * 10 + v * 3,
          k = i * 9 + v * 3,
          p = i * 12 + v * 4,
          q = i * 40 + 36
        positions[k] = f[j]
        positions[k + 1] = f[j + 2]
        positions[k + 2] = -f[j + 1]
        paint[p] = b[q]
        paint[p + 1] = b[q + 1]
        paint[p + 2] = b[q + 2]
        paint[p + 3] = pane ? 16 + ((pane >> (2*v)) & 3) : flags < 128 ? flags : 12 + ((flags >> (2 * v)) & 3)
      }
    }
    let off = n * 10
    const models = {}
    for (const [name, count] of Object.entries(instances)) {
      models['model_' + name.replaceAll(' ', '_')] = new Float32Array(buf, off * 4, count * 7)
      off += count * 7
    }
    if (off !== f.length) throw Error('Bad block length')
    let ranges, lods, bounds
    let xyz = positions,
      rgb = paint
    if (n && (/^[-0-9]+_/.test(key) || key === 'shell' || key.startsWith('model_'))) {
      // Group by centroid and scale. Long road or roof faces should not
      // keep the small trim behind the player in the camera frustum.
      const buckets = new Map(),
        sizes = new Float32Array(n)
      const model = key.startsWith('model_')
      for (let i = 0; i < n; i++) {
        const a = 9 * i,
          x = positions[a],
          y = positions[a + 1],
          z = positions[a + 2]
        const u = positions[a + 3] - x,
          v = positions[a + 4] - y,
          w = positions[a + 5] - z
        const r = positions[a + 6] - x,
          s = positions[a + 7] - y,
          t = positions[a + 8] - z
        const size = (sizes[i] = Math.hypot(v * t - w * s, w * r - u * t, u * s - v * r) * 0.5)
        const cell =
          key === 'shell'
            ? 2100
            : size > 1.2 || Math.max(Math.abs(u), Math.abs(w), Math.abs(r), Math.abs(t)) > 8
              ? 46
              : 14
        const id = model
          ? 0
          : (b[i * 40 + 39] >= 128 ? 1e12 : 0) +
            cell * 1e8 +
            Math.floor((x + (u + r) / 3) / cell) * 8192 +
            Math.floor((z + (w + t) / 3) / cell)
        if (!buckets.has(id)) buckets.set(id, [])
        buckets.get(id).push(i)
      }
      xyz = new Float32Array(n * 9)
      rgb = new Uint8Array(n * 12)
      ranges = [0]
      lods = []
      bounds = []
      let at = 0
      for (const ids of buckets.values()) {
        const min = [Infinity, Infinity, Infinity],
          max = [-Infinity, -Infinity, -Infinity]
        if (key !== 'shell') ids.sort((a, b) => sizes[b] - sizes[a])
        lods.push(
          [0.002, 0.01, 0.04, 0.15, 0.45, 1.5].map((area) => ids.findLastIndex((i) => sizes[i] >= area) + 1),
        )
        for (const i of ids) {
          for (let j = 0; j < 9; j++) {
            const axis = j % 3,
              c = (xyz[at * 9 + j] = positions[i * 9 + j])
            min[axis] = Math.min(min[axis], c)
            max[axis] = Math.max(max[axis], c)
          }
          for (let j = 0; j < 12; j++) rgb[at * 12 + j] = paint[i * 12 + j]
          at++
        }
        bounds.push([...min, ...max, b[ids[0] * 40 + 39] >= 128])
        ranges.push(at)
      }
    }
    postMessage({ key, positions: xyz, paint: rgb, models, ranges, lods, bounds, copies }, [
      xyz.buffer,
      rgb.buffer,
      buf,
    ])
  } catch (e) {
    postMessage({ key, error: String(e) })
  }
}
