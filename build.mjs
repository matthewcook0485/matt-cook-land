// The static hosting entry point. Export from saved Blender scenes first.
// Publish only a complete build. The central pilot stays under atlas/dist.
import { cpSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
await import('./atlas/build.mjs')
if (!process.argv.includes('--pilot')) {
  const out = fileURLToPath(new URL('./dist', import.meta.url))
  rmSync(out, { force: true, recursive: true })
  cpSync('dist', out, { recursive: true })
}
