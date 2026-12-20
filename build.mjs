import { mkdirSync, readFileSync, writeFileSync, existsSync, copyFileSync, rmSync } from 'node:fs'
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
if (!/^[\w-]+\.glb$/i.test(game.avatar) || !/^[\w-]+\.(?:jpe?g|png|webp)$/i.test(game.map.image) ||
    game.map.image === 'life.webp') throw Error('Use separate local map and avatar files')
if (proof) game.start = game.checkStart
const rooms = read('rooms').filter((r) => index.chunks['room_' + r.id])
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const version = existsSync('.git')
  ? git('rev-parse', 'HEAD') + (git('status', '--porcelain') ? ' + local edits' : '')
  : 'local'
const world = {
  check: { drive: read('drive-check', null), walk: read('square-walk', null) },
  ...game,
  proof,
  version,
  ...index,
  spawns: [
    ...game.spawns,
    ...(landmarks.spawns || []),
    ...rooms.map((r) => ({ name: r.name, pose: r.doors[0].outside, description: r.address })),
  ],
  hull: shell.hull,
  grid: land.terrain,
  roads: land.roads.map(({ id, p, name, w, a, b }) => ({ id, p, name, w, a, b })),
  water: land.water,
  city: land.city,
  buildings: houses.map(({ id, p, parts, h, status, name, front }) => ({
    id,
    p,
    parts,
    h,
    status,
    name,
    front,
  })),
  obstacles: [square, life, landmarks, read('yards', {}), read('access', {}),
    ...(read('replacements', {}).active || [])].flatMap(
    (s) => s.obstacles || [],
  ),
  decks: square.decks || [],
  rooms,
  sound: read('life-sound', []),
}
if (!proof) {
  if (
    !index.chunks.car ||
    !index.chunks.shell ||
    rooms.length !== read('rooms').length ||
    Object.keys(index.outlines).length !== houses.length ||
    houses.some((h) => !(h.id in index.outlines))
  )
    throw Error('Incomplete Blender export')
  const replacements = read('replacements', {active: []})
  const detailIDs = new Set((index.details || []).map(d => d.id))
  const activeIDs = new Set(replacements.active.map(a => String(a.outline)))
  const assetPresent = (a) => {
    const id = String(a.outline), tile = index.outlines[id]
    if (!index.chunks[tile]) return false
    if (a.format === 'mcl')
      return !detailIDs.has(id) && index.chunks[tile].scenes.includes(a.source)
    return index.details?.some(d => d.id === id && d.tile === tile && d.source === a.source)
  }
  if (activeIDs.size !== replacements.active.length ||
      detailIDs.size !== replacements.active.filter(a => a.format !== 'mcl').length ||
      replacements.active.some(a => !assetPresent(a)) ||
      replacements.reserved?.some(a => activeIDs.has(String(a.outline)))) {
    throw Error('Review active and reserved replacements before release')
  }
  for (const [k, e] of Object.entries(index.chunks))
    for (let name of Object.keys(e.instances))
      if (!index.chunks['model_' + name.replaceAll(' ', '_')])
        throw Error('Missing instance source ' + name + ' in ' + k)
}
const hash = (b) => createHash('sha256').update(b).digest('hex')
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
    .replaceAll('2025 NAIP', () => (game.map.label || 'Aerial map').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')),
)
copyFileSync('node_modules/three/LICENSE', dest + 'THREE.txt')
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
