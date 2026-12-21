import { requireThat } from './contract.js'
// GEO1. Expand paint once per vertex. Keep the fourth component byte-exact.
// Instance matrices are column-major with right-handed +Y rotation.
export function decode(data, asset) {
  const u = new Uint32Array(data),
    i32 = new Int32Array(data),
    bytes = new Uint8Array(data),
    f = new Float32Array(data)
  const [, n, g, total] = u
  const count = Object.values(asset.instances || {}).reduce((a, v) => a + v, 0)
  requireThat(
    u[0] === 0x314f4547 &&
      n === asset.triangles &&
      count === total &&
      4 + 8 * g + 10 * n + 7 * total === u.length &&
      g <= n,
    'Invalid GEO1 length',
  )
  let off = 4,
    first = 0
  const groups = []
  for (let j = 0; j < g; j++, off += 8) {
    const length = u[off] * 3
    const box = Array.from(f.subarray(off + 2, off + 8))
    requireThat(box.every(Number.isFinite) && length > 0, 'Invalid group')
    groups.push({ first, length, cutout: u[off + 1] === 1, box })
    first += length
  }
  requireThat(first === 3 * n, 'Invalid group lengths')
  const positions = new Float32Array(n * 9),
    paint = new Uint8Array(n * 12)
  for (let j = 0; j < n; j++, off += 10) {
    const p = 4 * off + 36,
      tag = bytes[p + 3]
    for (let a = 0; a < 9; a++) positions[j * 9 + a] = i32[off + a] * 0.001
    for (let k = 0; k < 3; k++) {
      const q = 12 * j + 4 * k
      paint[q] = bytes[p]
      paint[q + 1] = bytes[p + 1]
      paint[q + 2] = bytes[p + 2]
      paint[q + 3] = tag < 64 ? tag : (tag >= 128 ? 12 : 16) + ((tag >> (2 * k)) & 3)
    }
  }
  // Faces arrive in descending area order. A contiguous prefix selects
  // subpixel detail without a new allocation or a new upload on camera motion.
  for (const group of groups) {
    group.cuts = [0.0005, 0.003, 0.012, 0.046, 0.19, 0.7, 2.6, 7.5].map((area) => {
      let lo = 0,
        hi = group.length / 3
      while (hi > lo) {
        const mid = (lo + hi) >> 1,
          j = 3 * group.first + 9 * mid
        const a = positions[j + 3] - positions[j],
          b = positions[j + 4] - positions[j + 1],
          c = positions[j + 5] - positions[j + 2]
        const d = positions[j + 6] - positions[j],
          e = positions[j + 7] - positions[j + 1],
          f = positions[j + 8] - positions[j + 2]
        if ((b * f - c * e) ** 2 + (c * d - a * f) ** 2 + (a * e - b * d) ** 2 >= 4 * area ** 2) lo = mid + 1
        else hi = mid
      }
      return lo * 3
    })
  }
  const models = []
  for (const [model, num] of Object.entries(asset.instances || {})) {
    const matrices = new Float32Array(16 * num)
    for (let j = 0; j < num; j++, off += 7) {
      const a = f[off + 6],
        c = Math.cos(a),
        s = Math.sin(a),
        k = j * 16
      matrices[k] = f[off + 3] * c
      matrices[k + 2] = -f[off + 3] * s
      matrices[k + 5] = f[off + 4]
      matrices[k + 8] = f[off + 5] * s
      matrices[k + 10] = f[off + 5] * c
      matrices[k + 12] = f[off]
      matrices[k + 13] = f[off + 1]
      matrices[k + 14] = f[off + 2]
      matrices[k + 15] = 1
    }
    requireThat(matrices.every(Number.isFinite), 'Invalid transform')
    models.push({ model, matrices })
  }
  return { positions, paint, groups, models }
}
