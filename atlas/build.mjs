// The content packer is intentionally offline. No external tiles, fonts,
// telemetry endpoints or source photographs are runtime dependencies.
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { bakeHorizon } from './engine/horizon.js'
import { gzipSync, gunzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { chdir } from 'node:process'
import { fileURLToPath } from 'node:url'
import { cantonNav, fixtureNav } from './game/nav-build.mjs'
import { level, navigation } from './engine/contract.js'
chdir(fileURLToPath(new URL('.', import.meta.url)))
const args = new Set(process.argv.slice(2))
const blender = process.env.BLENDER || 'blender'
const run = (...flags) =>
  execFileSync(
    blender,
    [
      '-b',
      '--factory-startup',
      '--disable-autoexec',
      '-t',
      '2',
      '--python-exit-code',
      '1',
      '-P',
      'author/export.py',
      '--',
      ...flags,
    ],
    { stdio: 'inherit' },
  )
if (!args.has('--web')) {
  run('--city', 'harbor', '--dest', '.cache/harbor', '--flat')
  run(...(args.has('--pilot') ? ['--pilot'] : []))
}
const read = readFileSync
const digest = (b) => createHash('sha256').update(b).digest('hex')
const dist = 'dist/'
rmSync(dist, { recursive: true, force: true })
mkdirSync(dist + 'assets', { recursive: true })
const files = {}
const write = (file, b) => {
  const sha256 = digest(b)
  if (!files[file]) writeFileSync(dist + file, b)
  if (files[file] && files[file] !== sha256) throw Error('Conflicting assets')
  files[file] = sha256
  return { file, sha256, bytes: Buffer.byteLength(b) }
}
const add = (b, suffix) => write('assets/' + digest(b).slice(0, 24) + suffix, b)
const pack = (o) => add(gzipSync(JSON.stringify(o), { level: 7 }), '.pack')
const land = JSON.parse(read('../cities/canton/land.json'))
const index = []
const actor = add(read('../src/matt.glb'), '.glb')
const leaf = add(read('packs/canton/crown.webp'), '.webp')
const surfaces = {}
const catalog = JSON.parse(read('packs/shared/surfaces.json'))
for (const [name, meta] of Object.entries(catalog)) {
  const source = read('packs/shared/' + meta.file)
  if (digest(source) !== meta.runtimeSHA256) throw Error('Unreviewed material ' + name)
  surfaces[name] = add(source, '.webp')
}
const source =
  args.has('--pilot') && process.env.PILOT_CACHE ? process.env.PILOT_CACHE + '/' : '.cache/geometry/'
const vehicles = {}
for (const [id, sourceDir, content, frame, provenance] of [
  [
    'canton',
    source,
    cantonNav(),
    { origin: land.origin, crs: land.projection, z: land.terrain.source },
    [
      ...land.credits,
      'USDA NAIP 2025, USGS 3DEP',
      'Microsoft Global ML Building Footprints, ODbL 1.0',
      'See credits.html for model evidence, inferred and fictional work.',
    ],
  ],
  [
    'harbor',
    '.cache/harbor/',
    fixtureNav(),
    { origin: [0, 0], crs: 'Local cartesian', z: 'quay datum' },
    ['Original fictional harbor vignette.'],
  ],
]) {
  const g = JSON.parse(read(sourceDir + 'geometry.json'))
  if (g.pilot && !args.has('--pilot')) throw Error('Pilot geometry cannot be released')
  const { nav, heights } = content
  nav.horizon = bakeHorizon(g, (a) => gunzipSync(read(sourceDir + a.file)), nav.grid)
  const importFile = (a) => {
    const b = read(sourceDir + a.file)
    if (b.length !== a.bytes || digest(b) !== a.sha256) throw Error('Stale file ' + a.file)
    a.file = add(b, a.file.slice(a.file.lastIndexOf('.'))).file
  }
  for (const a of [...Object.values(g.models), ...Object.values(g.special), ...g.details]) importFile(a)
  for (const t of Object.values(g.tiles)) for (const k of Object.keys(t)) if (t[k]?.file) importFile(t[k])
  for (const k of ['car', 'cockpit']) g.special[k] ??= vehicles[k] ?? null
  if (id === 'canton') Object.assign(vehicles, g.special)
  const { sourceHashes, outlines, ...geometry } = g
  if (!args.has('--pilot'))
    for (const [path, sha] of Object.entries(sourceHashes)) {
      if (digest(read('../' + path)) !== sha) throw Error('Scene changed, run clean build ' + path)
    }
  const data = level(
    {
      schema: 'atlas/1',
      id,
      title: nav.title,
      start: nav.start,
      extent: nav.extent,
      frame: { metres: 1, axes: 'east,north,up', ...frame },
      provenance,
      nav: pack(nav),
      ground: add(heights, '.ground'),
      avatar: actor,
      leaf,
      surfaces,
      entities: pack({
        outlines,
        sourceHashes,
        streets: nav.roads.map((r) => r.id),
        landmarks: nav.spawns,
        zones: nav.sound,
      }),
      ...geometry,
    },
    id,
  )
  navigation(nav, new Int16Array(heights.buffer, heights.byteOffset, heights.byteLength / 2), data)
  index.push({ id, title: nav.title, ...pack(data) })
  console.log(id, Object.keys(data.tiles).length, 'cells', Object.keys(outlines).length, 'outlines')
}
write('levels.json', JSON.stringify(index))
for (const f of ['index.html', 'game.css']) write(f, read('game/' + f))
const credits = read('../src/credits.html', 'utf8')
  .replace('href="style.css"', 'href="game.css"')
  .replace(' · <a href="THREE.txt">Three.js license</a>', '')
  .replace('<main style="', '<main style="background:#f7f6ef;color:#142735;overflow:auto;height:100dvh;')
  .replace(
    '      stories are game elements.',
    '      stories are game elements. Port Aurora is entirely fictional.',
  )
const creditsList = [
  ...new Set(
    Object.values(catalog).map(
      (m) =>
        '<li><a href="' +
        m.page +
        '">' +
        m.id.replaceAll('_', ' ') +
        '</a> by ' +
        m.author.join(', ') +
        '</li>',
    ),
  ),
].join('')
write(
  'credits.html',
  credits
    .replace(
      '<a href="./">Back to Canton</a>',
      '<h3>Materials and sky</h3><p>Shared <a href="https://polyhaven.com/license">CC0 assets from Poly Haven</a>. These materials add texture and light. They do not document Canton.</p><ul>' +
        creditsList +
        '</ul><a href="./">Back to Canton</a>',
    )
    .replace('Microsoft</a>.', 'Microsoft</a> · <a href="cdla.txt">CDLA Permissive 2.0</a>.'),
)
write('cdla.txt', read('docs/fidelity-cdla.txt'))
write('BABYLON.txt', read(createRequire(import.meta.url).resolve('@babylonjs/core/license.md')))
for (const name of ['game', 'worker']) {
  const bundle = await build({
    absWorkingDir: process.cwd(),
    entryPoints: [name === 'game' ? 'main.js' : 'engine/worker.js'],
    target: 'es2022',
    format: 'esm',
    bundle: true,
    minify: true,
    write: false,
  })
  write(name + '.js', bundle.outputFiles[0].contents)
}
const sha = existsSync('../.git')
  ? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  : 'archive'
const release = {
  schema: 'atlas.release/1',
  source: process.env.RELEASE_SOURCE || sha,
  blender: '5.3.1',
  pilot: args.has('--pilot'),
  files,
}
release.content = digest(JSON.stringify(files))
writeFileSync(dist + 'release.json', JSON.stringify(release))
console.log(release.content, Object.keys(files).length, 'files')
