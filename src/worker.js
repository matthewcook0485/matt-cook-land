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
        paint[p + 3] = flags < 128 ? flags : 12 + ((flags >> (2 * v)) & 3)
      }
    }
    let off = n * 10
    const models = {}
    for (const [name, count] of Object.entries(instances)) {
      models['model_' + name.replaceAll(' ', '_')] = new Float32Array(buf, off * 4, count * 7)
      off += count * 7
    }
    if (off !== f.length) throw Error('Bad block length')
    let ranges, lods
    let xyz = positions,
      rgb = paint
    if (n > 3500 && /^[-0-9]+_/.test(key)) {
      // Keep each Blender triangle intact. Partition once off-thread so the
      // renderer can cull rear and off-screen blocks in dense districts.
      const buckets = new Map()
      for (let i = 0; i < n; i++) {
        const id = Math.floor(positions[i * 9] / 42) * 8192 + Math.floor(positions[i * 9 + 2] / 42)
        if (!buckets.has(id)) buckets.set(id, [])
        buckets.get(id).push(i)
      }
      xyz = new Float32Array(n * 9)
      rgb = new Uint8Array(n * 12)
      ranges = [0]
      lods = []
      let at = 0
      // Projected area culling uses complete triangles from the same authored mesh.
      const sizes = new Float32Array(n)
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
        sizes[i] = Math.hypot(v * t - w * s, w * r - u * t, u * s - v * r) * 0.5
      }
      for (const ids of buckets.values()) {
        ids.sort((a, b) => sizes[b] - sizes[a])
        lods.push([0.008, 0.035, 0.14].map((area) => ids.findLastIndex((i) => sizes[i] >= area) + 1))
        for (const i of ids) {
          for (let j = 0; j < 9; j++) xyz[at * 9 + j] = positions[i * 9 + j]
          for (let j = 0; j < 12; j++) rgb[at * 12 + j] = paint[i * 12 + j]
          at++
        }
        ranges.push(at)
      }
    }
    postMessage({ key, positions: xyz, paint: rgb, models, ranges, lods, copies }, [xyz.buffer, rgb.buffer, buf])
  } catch (e) {
    postMessage({ key, error: String(e) })
  }
}
