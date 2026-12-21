// All URLs are relative to the entry point. Never resolve arbitrary absolute
// URLs, script URLs or parent paths supplied by a level.
export function requireThat(ok, message) {
  if (!ok) throw new Error(message)
}
const tuple = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite)
export function descriptor(a) {
  requireThat(
    a &&
      typeof a.file === 'string' &&
      /^[\w.-]+(?:\/[\w.-]+)*$/.test(a.file) &&
      !a.file.includes('..') &&
      /^[a-f0-9]{64}$/.test(a.sha256) &&
      Number.isInteger(a.bytes) &&
      a.bytes > 0 &&
      a.bytes < 25e6,
    'Invalid local asset',
  )
  return a
}
export function level(m, id) {
  requireThat(
    m?.schema === 'atlas/1' &&
      m.id === id &&
      /^[a-z][a-z0-9-]*$/.test(id) &&
      m.frame?.metres === 1 &&
      m.frame.crs &&
      tuple(m.frame.origin, 2) &&
      tuple(m.start, 3) &&
      tuple(m.extent, 3) &&
      m.extent[2] > 0 &&
      m.provenance?.length &&
      Number.isFinite(m.tile) &&
      m.tile === 240 &&
      m.frame.axes === 'east,north,up' &&
      m.tiles &&
      m.tiles[cell(m, ...m.start)],
    'Invalid level or start',
  )
  for (const a of [m.nav, m.ground, m.avatar, m.leaf, m.entities, ...Object.values(m.surfaces), ...m.details])
    descriptor(a)
  const check = (a) => {
    descriptor(a)
    requireThat(
      Number.isSafeInteger(a.triangles) && a.triangles >= 0 && a.triangles < 2e6,
      'Invalid geometry size',
    )
    for (const [name, count] of Object.entries(a.instances || {}))
      requireThat(
        Object.hasOwn(m.models, name) && Number.isInteger(count) && count >= 0 && count < 100000,
        'Unknown model or instance count',
      )
  }
  for (const a of [...Object.values(m.models), ...Object.values(m.special)]) check(a)
  for (const [key, t] of Object.entries(m.tiles)) {
    requireThat(
      /^-?\d+_-?\d+$/.test(key) && tuple(t.bounds, 4) && (t.far || t.mid || t.near),
      'Bad cell ' + key,
    )
    const [east, north] = key.split('_').map((n) => Number(n) * m.tile)
    const bounds = [east - 120, north - 120, east + 120, north + 120]
    requireThat(
      t.bounds.every((v, j) => v === bounds[j]),
      'Invalid cell registration ' + key,
    )
    if (t.shadow) {
      descriptor(t.shadow)
      requireThat(
        [256, 512, 1024].includes(t.shadow.resolution) && tuple(m.sun, 3),
        'Invalid shadow descriptor',
      )
    }
    for (const part of ['far', 'mid', 'near', 'canopy']) if (t[part]) check(t[part])
  }
  for (const d of m.details) requireThat(tuple(d.anchor, 3) && m.tiles[d.tile], 'Invalid detail anchor')
  return m
}
export function navigation(nav, heights, m) {
  requireThat(
    nav.id === m.id &&
      nav.version === 1 &&
      nav.grid?.width ** 2 === heights.length &&
      nav.grid.step > 0 &&
      nav.grid.scale > 0 &&
      tuple(nav.start, 3) &&
      nav.spawns?.every((s) => tuple(s.pose, 3)),
    'Invalid navigation or elevation grid',
  )
  requireThat(
    nav.start.every((v, i) => v === m.start[i]),
    'Mismatched spawn',
  )
  for (const group of ['roads', 'buildings', 'spawns', 'sound']) {
    requireThat(Array.isArray(nav[group]), 'Missing ' + group)
    const ids = new Set()
    for (const item of nav[group]) {
      requireThat(
        (typeof item?.id === 'string' || Number.isSafeInteger(item?.id)) && !ids.has(String(item.id)),
        'Duplicate or unregistered ' + group,
      )
      ids.add(String(item.id))
    }
  }
  return nav
}
export function cell(m, x, y) {
  return Math.floor(x / m.tile + 0.5) + '_' + Math.floor(y / m.tile + 0.5)
}
export async function fetchAsset(asset, signal) {
  const response = await fetch(descriptor(asset).file, { signal })
  if (!response.ok) throw Error('Missing ' + asset.file + ' (' + response.status + ')')
  const data = await response.arrayBuffer()
  requireThat(data.byteLength === asset.bytes, 'Length mismatch for ' + asset.file)
  if (globalThis.crypto?.subtle) {
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
    requireThat(
      bytes.every((b, i) => b === parseInt(asset.sha256.slice(i * 2, i * 2 + 2), 16)),
      'Digest mismatch for ' + asset.file,
    )
  }
  return data
}
export async function expand(data, limit) {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const chunks = []
  let n = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    n += value.length
    if (n > limit) {
      await reader.cancel()
      throw Error('Expanded data too large')
    }
    chunks.push(value)
  }
  return new Blob(chunks).arrayBuffer()
}
