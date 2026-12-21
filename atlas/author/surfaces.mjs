// Optional audit of the packaged CC0 maps. Supply verified source JPEGs
// under their matching keys, e.g. roadMap.jpg. The normal build never
// contacts an asset service or needs ffmpeg.
import { readFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
if (!process.argv[2] || !process.argv[3])
  throw Error('Usage: node atlas/author/surfaces.mjs <jpeg inputs> <new output directory>')
const [src, out] = process.argv.slice(2).map((p) => resolve(p))
const hash = (p) => createHash('sha256').update(readFileSync(p)).digest('hex')
const maps = JSON.parse(readFileSync(new URL('../packs/shared/surfaces.json', import.meta.url)))
mkdirSync(out)
for (const [key, m] of Object.entries(maps)) {
  const file = join(src, key + '.jpg')
  if (hash(file) !== m.sourceSHA256) throw Error('Unverified input ' + key)
  const sky = key === 'clouds',
    normal = key.endsWith('N')
  const dest = join(out, m.file)
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-threads',
    '1',
    '-i',
    file,
    ...(sky ? ['-vf', 'scale=2048:1024'] : []),
    '-c:v',
    'libwebp',
    '-q:v',
    sky ? '92' : normal ? '86' : '83',
    dest,
  ])
  if (hash(dest) !== m.runtimeSHA256) throw Error('WebP differs for ' + key + '. Check encoder version.')
}
