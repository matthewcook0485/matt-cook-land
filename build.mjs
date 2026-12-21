import { skyline } from './author/horizon.mjs'
import { approvedRooms } from './src/eligibility.js'
import {
  readdirSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  copyFileSync,
  rmSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
const proof = process.argv.includes('--proof')
const id = process.env.CITY || 'canton'
if (!/^[a-z0-9][a-z0-9_-]*$/i.test(id)) throw Error('Invalid city folder')
const folder = 'cities/' + id
const read = (file, fallback) =>
  fallback !== undefined && !existsSync(folder + '/' + file + '.json')
    ? fallback
    : JSON.parse(readFileSync(folder + '/' + file + '.json'))
const dest = 'dist/'
mkdirSync(dest + 'chunks', { recursive: true })
if (!process.argv.includes('--web')) {
  rmSync(dest + 'chunks', { recursive: true })
  execFileSync(
    process.env.BLENDER || 'blender',
    [
      '-b',
      '-t',
      '3',
      '--factory-startup',
      '--disable-autoexec',
      '--python-exit-code',
      '1',
      '-P',
      'author/main.py',
      '--',
      proof ? 'proof-export' : 'export',
      folder,
    ],
    { stdio: 'inherit' },
  )
}
const json = (f) => JSON.parse(readFileSync(f))
const index = json(dest + 'chunks/index.json'),
  land = read('land'),
  shell = read('habitat'),
  houses = read('buildings').concat(read('additions', []))
const game = read('city'),
  landmarks = read('landmarks', {}),
  square = read('square', {}),
  life = read('life-obstacles', {})
if (game.id !== id || game.format !== 1) throw Error('City folder and package must agree')
game.avatar ??= 'matt.glb'
if (
  !/^[\w-]+\.glb$/i.test(game.avatar) ||
  !/^[\w-]+\.(?:jpe?g|png|webp)$/i.test(game.map.image) ||
  game.map.image === 'life.webp'
)
  throw Error('Use separate local map and avatar files')
if (proof) game.start = game.checkStart
const sources = proof ? 'proof' : folder + '/scenes'
const rooms = approvedRooms(
  read('rooms', []),
  read('interior-audit', null),
  index.chunks,
  existsSync(sources) ? readdirSync(sources) : [],
  readdirSync(dest + 'chunks'),
)
const alleyWidths = read('frontage-ground', {}).alleyHalfWidth || {}
const approaches = read('frontage-collision', [])
const review = read('frontage-review', [])
const revisedFronts = new Map(
  review.filter(r => r.primary === r.id && ['replace', 'combine'].includes(r.decision))
    .map(r => [r.outline, r.edge]),
)
const trade = read('trade', {})
const parks = read('parks', {})
const noLabel = new Set(review.filter(r => r.suppressLabel).map(r => r.outline))
const artHeights = new Map(review.filter(r => r.design && r.primary === r.id && revisedFronts.has(r.outline))
  .map(r => [r.outline, r.design.eave]))
const stops = read('stops', [])
if (
  new Set(stops.map((s) => s.id)).size !== stops.length ||
  stops.some(
    (s) =>
      !s.name ||
      s.pose?.length !== 3 ||
      !s.pose.every(Number.isFinite) ||
      s.inside ||
      s.room ||
      s.collision ||
      s.doors,
  )
)
  throw Error('Invalid exterior stop')
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const version = existsSync('.git')
  ? git('rev-parse', 'HEAD') + (git('status', '--porcelain') ? ' + local edits' : '')
  : 'local'
const world = {
  check: {
    drive: read('drive-check', null),
    walk: read('square-walk', null),
    library: read('library-route', null),
  },
  ...game,
  proof,
  version,
  ...index,
  spawns: [
    ...game.spawns,
    ...(landmarks.spawns || []),
    ...stops.map((s) => ({ name: s.name, pose: s.pose, description: s.address })),
    ...rooms.map((r) => ({ name: r.name, pose: r.doors[0].outside, description: r.address })),
  ],
  hull: shell.hull,
  grid: land.terrain,
  roads: land.roads.map(({ id, p, name, w, a, b }) => ({ id, p, name, w: alleyWidths[id] ?? w, a, b })),
  water: land.water,
  city: land.city,
  buildings: houses.map(({ id, p, parts, h, status, name, front }) => ({
    id,
    p,
    parts,
    h: artHeights.get(id) ?? h,
    status,
    name: trade.names?.[id] ?? (noLabel.has(id) ? undefined : name),
    fictional: trade.names?.[id] ? true : undefined,
    front: revisedFronts.get(id) ?? front,
  })),
  obstacles: [
    square,
    life,
    landmarks,
    trade,
    parks,
    read('stoops', {}),
    read('yards', {}),
    read('access', {}),
    { obstacles: approaches.map(({ p }) => p) },
    ...(read('replacements', {}).active || []),
  ].flatMap((s) => s.obstacles || []),
  decks: square.decks || [],
  rooms,
  stops,
  sound: read('life-sound', []),
}
if (!proof) {
  if (
    !index.chunks.car ||
    !index.chunks.shell ||
    Object.keys(index.outlines).length !== houses.length ||
    houses.some((h) => !(h.id in index.outlines))
  )
    throw Error('Incomplete Blender export')
  const replacements = read('replacements', { active: [] })
  const pilot = read('library-seam', null)
  if (
    pilot &&
    (pilot.city_id !== id ||
      index.outlines[pilot.outline_id] !== pilot.runtime_tile ||
      !pilot.street_tiles.every((t) => index.chunks[t]) ||
      !houses.some((h) => String(h.id) === pilot.outline_id && h.origin?.[0] === pilot.source_outline) ||
      (replacements.active.some((a) => String(a.outline) === pilot.outline_id) &&
        !pilot.reviewed_manifest_sha256))
  )
    throw Error('Property assignment, street tiles or acceptance mismatch')
  // A complete whole-property reservation can outlast several exterior passes.
  // Validate both identities and emitted triangle ranges against the recipe.
  const revision = read('frontages', { records: [] }).records
  const assigned = new Map(replacements.reserved?.filter(r => r.frontage).map(r => [r.frontage, r.outline]))
  const fronts = new Map(revision.map(r => [r.id, r.outline]))
  const emitted = index.revised || {}
  if (
    fronts.size !== revision.length ||
    revisedFronts.size !== Object.keys(emitted).length ||
    review.some(row => {
      const included = ['replace', 'combine'].includes(row.decision)
      return included !== fronts.has(row.id) || (included && (
        fronts.get(row.id) !== row.outline || fronts.get(row.primary) !== row.outline ||
        !Number.isInteger(row.edge) || row.edge < 0 || row.edge >= houses.find(b => b.id === row.outline)?.p.length
      ))
    }) ||
    new Set(fronts.values()).size !== Object.keys(emitted).length ||
    revision.some(({ id, outline }) => {
      const mesh = emitted[outline]
      const tile = index.outlines[outline]
      return !outline || assigned.get(id) !== outline || mesh?.tile !== tile ||
        !(mesh.triangles > 0) || !index.chunks[tile].scenes.includes('frontages') ||
        mesh.offset % 40 !== 0 || mesh.offset/40 + mesh.triangles > index.chunks[tile].triangles
    }) ||
    approaches.some(({id, outline, p}) => !fronts.has(id) || fronts.get(id) !== outline ||
      p.length < 3 || !p.every(xy => xy.length === 2 && xy.every(Number.isFinite))) ||
    Object.entries(alleyWidths).some(([id, w]) =>
      !land.roads.some(r => r.id === id && w > 0 && w <= r.w))
  ) throw Error('Exterior revision does not match the frozen reservations, collision or street network')
  const detailIDs = new Set((index.details || []).map((d) => d.id))
  const activeIDs = new Set(replacements.active.map((a) => String(a.outline)))
  const assetPresent = (a) => {
    const id = String(a.outline),
      tile = index.outlines[id]
    if (!index.chunks[tile]) return false
    if (a.format === 'mcl') return !detailIDs.has(id) && index.chunks[tile].scenes.includes(a.source)
    return index.details?.some((d) => d.id === id && d.tile === tile && d.source === a.source)
  }
  if (
    activeIDs.size !== replacements.active.length ||
    detailIDs.size !== replacements.active.filter((a) => a.format !== 'mcl').length ||
    replacements.active.some((a) => !assetPresent(a)) ||
    replacements.reserved?.some((a) => activeIDs.has(String(a.outline)))
  ) {
    throw Error('Review active and reserved replacements before release')
  }
  for (const [k, e] of Object.entries(index.chunks))
    for (let name of Object.keys(e.instances))
      if (!index.chunks['model_' + name.replaceAll(' ', '_')])
        throw Error('Missing instance source ' + name + ' in ' + k)
}
const hash = (b) => createHash('sha256').update(b).digest('hex')
if (!proof) world.skyline = skyline(world, dest + 'chunks/')
const payload = gzipSync(JSON.stringify(world), { mtime: 0 })
writeFileSync(dest + 'city.mcl', payload)
for (const file of [game.map.image, 'land.bin', 'life.webp']) copyFileSync(folder + '/' + file, dest + file)
for (const file of ['index.html', 'style.css', game.avatar, 'worker.js', 'credits.html']) {
  const source = existsSync(folder + '/' + file) ? folder + '/' + file : 'src/' + file
  copyFileSync(source, dest + file)
}
const title = game.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
writeFileSync(
  dest + 'index.html',
  readFileSync(dest + 'index.html', 'utf8')
    .replaceAll('Canton, Illinois', () => title)
    .replaceAll('region.jpg', () => game.map.image)
    .replaceAll('2025 NAIP', () =>
      (game.map.label || 'Aerial map')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('"', '&quot;'),
    ),
)
copyFileSync('node_modules/three/LICENSE', dest + 'THREE.txt')
copyFileSync('node_modules/@babylonjs/core/license.md', dest + 'BABYLON.txt')
await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  outfile: dest + 'game.js',
})
const files = [
  'city.mcl',
  'game.js',
  'index.html',
  'worker.js',
  'style.css',
  'land.bin',
  game.avatar,
  'life.webp',
  game.map.image,
  'credits.html',
  'THREE.txt',
  'BABYLON.txt',
  'chunks/index.json',
  ...Object.values(index.chunks).map((e) => 'chunks/' + e.file),
  ...(index.details || []).map((e) => 'chunks/' + e.file),
]
const integrity = Object.fromEntries(files.map((f) => [f, hash(readFileSync(dest + f))]))
writeFileSync(
  dest + 'release.json',
  JSON.stringify({
    version,
    city: game.id,
    proof,
    world: hash(payload),
    content: hash(JSON.stringify(integrity)),
    files: integrity,
  }),
)
console.log('Assembled', game.title, version, Object.keys(integrity).length, 'assets')
