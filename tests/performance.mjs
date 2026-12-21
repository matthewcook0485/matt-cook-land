// Usage: MCL_DIST=dist MCL_PERF_OUT=/tmp/canton-perf node tests/performance.mjs [--mobile] [--districts]
// Use separate sequential processes per profile and revision. Each run creates
// a new Chromium process and context. No changes to the application's clock,
// renderer selection, camera transforms, simulation steps, or shipped files.
// "Cold" is navigation to the first animation callback after game readiness.
// The files are local, so this includes no real network transfer or CDN delay.
// drawFrameMs measures elapsed time between animation callbacks observing WebGL
// work. It includes browser stalls, but cannot certify physical display timing.
// Movement uses fixed-duration input at matched starts. Compare metres too,
// because the game caps simulation deltas when a real frame takes too long.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { districts } from './districts.mjs'
import { World } from '../src/world.js'

const dir = resolve(process.env.MCL_DIST || 'dist')
const mobile = process.argv.includes('--mobile')
const citywide = process.argv.includes('--districts')
const profile = mobile ? 'phone' : 'desktop'
const out = resolve(process.env.MCL_PERF_OUT || '.cache/performance', profile)
const viewport = mobile ? { width: 390, height: 844 } : { width: 1140, height: 690 }
const release = JSON.parse(readFileSync(resolve(dir, 'release.json')))
const pkg = JSON.parse(gunzipSync(readFileSync(resolve(dir, 'city.mcl'))))
const hash = (b) => createHash('sha256').update(b).digest('hex')
const origin = 'https://mcl.test/'
const mime = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
}
assert.equal(release.proof, false)
assert.equal(hash(JSON.stringify(release.files)), release.content, 'Invalid release manifest')
assert.equal(release.world, release.files['city.mcl'])
assert.equal(pkg.version, release.version)
assert.deepEqual(pkg.start, [-0.65, -13.5, 0.14])
const main = pkg.spawns.find((p) => p.name === 'North Main Street').pose
assert.deepEqual(main, [-23, 5, 0])
assert.deepEqual(pkg.spawns.find((p) => p.name === 'East Side Square').pose, [16.5, -18, 1.82])
mkdirSync(out, { recursive: true })

// Record real animation callbacks separately from WebGL submissions. In
// particular v19 intentionally withholds redraws on software when idle.
// Counts include offscreen passes and instances, not just visible triangles.
function observe() {
  let draws = 0,
    triangles = 0,
    instances = 0,
    buffers = 0,
    bytes = 0,
    width = 0,
    height = 0
  const frames = [],
    inputs = []
  const log = (window.perfLog = { frames, inputs })
  const proto = WebGL2RenderingContext.prototype
  for (const name of [
    'drawArrays',
    'drawElements',
    'drawArraysInstanced',
    'drawElementsInstanced',
    'bufferData',
  ]) {
    const native = proto[name],
      indexed = name.startsWith('drawElements'),
      instanced = name.endsWith('Instanced')
    proto[name] = function (...args) {
      if (this.canvas.id === 'scene') {
        if (name === 'bufferData') {
          buffers++
          bytes += args[1]?.byteLength || 0
        } else {
          draws++
          const multiple = instanced ? args.at(-1) : 1
          if (args[0] === 4) triangles += (args[indexed ? 1 : 2] / 3) * multiple
          if (instanced) instances += multiple
          width = this.canvas.width
          height = this.canvas.height
        }
      }
      return Reflect.apply(native, this, args)
    }
  }
  const sample = (stamp) => {
    const t = performance.now(),
      c = document.getElementById('scene')
    if (c && c.dataset.state === 'ready' && document.getElementById('loading')?.hidden && !log.ready)
      log.ready = t
    if (c)
      frames.push({
        t,
        stamp,
        draws,
        triangles,
        instances,
        buffers,
        bytes,
        width,
        height,
        mode: c.dataset.detail,
        state: c.dataset.state,
        tile: c.dataset.tile,
      })
    draws = triangles = instances = buffers = bytes = 0
    requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'pointercancel'])
    addEventListener(
      type,
      (e) => {
        if ((e.code === 'KeyW' && !e.repeat) || e.target.closest?.('#stick'))
          inputs.push({ t: performance.now(), type, trusted: e.isTrusted })
      },
      true,
    )
}

const rounded = (n) => Math.round(n * 100) / 100
function distribution(values) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const p = (q) => rounded(sorted[Math.ceil(q * sorted.length) - 1])
  return {
    n: values.length,
    mean: rounded(values.reduce((s, t) => s + t, 0) / values.length),
    p50: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
    max: p(1),
  }
}
function cadence(frames, field) {
  if (frames.length < 2) return null
  const times = frames.slice(1).map((r, i) => r[field] - frames[i][field])
  return {
    ...distribution(times),
    fps: rounded((1000 * times.length) / (frames.at(-1)[field] - frames[0][field])),
    over50ms: times.filter((t) => t > 50).length,
    over100ms: times.filter((t) => t > 100).length,
  }
}
function segment(log, range) {
  const [down, up] = log.inputs.slice(range, range + 2)
  assert.ok(down?.trusted && up?.trusted && up.t > down.t, 'Expected real game input')
  // The observer runs before the game callback and sees the prior submission.
  const frames = log.frames.filter((r, i, a) => i > 0 && a[i - 1].t >= down.t && a[i - 1].t < up.t)
  const draws = frames.filter((r) => r.draws > 0)
  const bySize = {}
  for (const f of draws) {
    const key = f.width + 'x' + f.height
    bySize[key] = (bySize[key] || 0) + 1
  }
  return {
    startMs: rounded(down.t),
    endMs: rounded(up.t),
    durationMs: rounded(up.t - down.t),
    firstDrawMs: draws.length ? rounded(draws[0].t - down.t) : null,
    renderSizes: bySize,
    rafTimestampMs: cadence(frames, 'stamp'),
    rafElapsedMs: cadence(frames, 't'),
    drawFrameMs: cadence(draws, 't'),
    framesWithoutDraw: frames.length - draws.length,
    calls: distribution(draws.map((f) => f.draws)),
    triangles: distribution(draws.map((f) => f.triangles)),
    instances: distribution(draws.map((f) => f.instances)),
    uploads: draws.reduce((sum, r) => sum + r.bytes, 0),
    tiles: [...new Set(draws.map((r) => r.tile))],
  }
}

const args = ['--enable-unsafe-swiftshader'] // Permit fallback, inspect the actual device below.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args })
const errors = [],
  served = new Set()
const report = {
  version: release.version,
  content: release.content,
  city: release.world,
  profile,
  viewport,
  browser: browser.version(),
  args,
  transport: 'playwright local file responses; new process, empty browser cache',
  input: mobile ? 'touch joystick, mobile viewport emulation only' : 'W key',
  date: new Date().toISOString(),
}
try {
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 })
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.context().route('**/*', async (r) => {
    const u = new URL(r.request().url())
    if (u.origin + '/' !== origin) return r.abort()
    const path = u.pathname === '/' ? 'index.html' : u.pathname.slice(1)
    const f = resolve(dir, path)
    if (!f.startsWith(dir + sep) || !release.files[path]) {
      errors.push('Unexpected resource ' + path)
      return r.fulfill({ status: 404 })
    }
    const body = readFileSync(f)
    if (hash(body) !== release.files[path]) errors.push('Asset mismatch ' + path)
    served.add(path)
    await r.fulfill({ body, contentType: mime[extname(path)] || 'application/octet-stream' }).catch(() => {})
  })
  await page.addInitScript(observe)
  const cdp = await page.context().newCDPSession(page)
  const activate = (locator) => (mobile ? locator.tap() : locator.click())
  const full = () => page.locator('#scene[data-state="ready"][data-detail="full"]').waitFor()
  const screenshot = (name) => page.screenshot({ path: resolve(out, name + '.png'), scale: 'css' })
  const write = () =>
    writeFileSync(resolve(out, 'report.json'), JSON.stringify({ ...report, errors }, null, 2) + '\n')
  async function advance(label, duration, start, driving = false) {
    const range = await page.evaluate(() => window.perfLog.inputs.length)
    if (mobile) {
      const r = await page.locator('#stick').boundingBox()
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 - 39 }],
      })
    } else await page.keyboard.down('w')
    await Promise.all([
      page.waitForTimeout(duration),
      page.evaluate(async () => {
        // Slow virtual GPUs can spend an entire short input on shader compilation.
        for (let i = 0; i < 8; i++) await new Promise((next) => requestAnimationFrame(next))
      }),
    ])
    if (mobile) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await page.keyboard.up('w')
    await full()
    await page.evaluate(async () => {
      // The sampler sees work from the previous animation callback.
      await new Promise((next) => requestAnimationFrame(next))
    })
    const log = await page.evaluate(() => window.perfLog)
    const stats = segment(log, range)
    await activate(page.locator('#help'))
    await activate(page.locator('#save'))
    const end = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), 'mcl:' + pkg.id)
    const metres = rounded(Math.hypot(start[0] - end[0], start[1] - end[1]))
    report[label] = { ...stats, start, end, metres }
    console.log(label, JSON.stringify(report[label]))
    write()
    assert.ok(metres > 0.05, 'No movement detected')
    assert.ok(Math.abs(start[2] - end[2]) < 1e-8, 'Player heading changed')
    const forward = (end[0] - start[0]) * Math.sin(start[2]) + (end[1] - start[1]) * Math.cos(start[2])
    assert.ok(forward > 0, 'Player did not move forward')
    if (driving) assert.deepEqual(stats.tiles, ['0_0', '0_1'], 'Missed the northbound tile crossing')
    assert.ok(stats.drawFrameMs, 'Fewer than two WebGL submission frames')
  }
  await page.goto(origin)
  await page.waitForFunction(() => window.perfLog.ready)
  report.cold = await page.evaluate(() => {
    const c = document.getElementById('scene'),
      gl = c.getContext('webgl2')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null
    return {
      toReadyRafMs: window.perfLog.ready,
      renderer,
      backend: !renderer
        ? 'unknown'
        : /swiftshader|llvmpipe|software/i.test(renderer)
          ? 'software'
          : 'GPU reported',
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      dpr: devicePixelRatio,
      coarse: matchMedia('(pointer: coarse)').matches,
      context: gl.getContextAttributes(),
    }
  })
  console.log('cold', JSON.stringify(report.cold))
  write()
  // Capture always at a fresh unmodified spawn. Exclude screenshot and menu
  // timing from input samples. Wait for late foliage/vehicle models to settle.
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(1800)
  await full()
  await screenshot('jones')
  await advance('firstWalk', 3500, pkg.start)
  async function visit(name) {
    await activate(page.locator('#open'))
    await activate(page.getByRole('button', { name, exact: true }))
    await page.locator('#toast').waitFor({ state: 'hidden' })
    await full()
  }
  await visit('North Main Street')
  await screenshot('north-main')
  await advance('warmWalk', 6500, main)
  await visit('East Side Square')
  await screenshot('square')
  if (citywide) {
    // These matched starts are saved-view restores through the controls dialog.
    // No in-page game state, delta times, camera parameters or cache flags are changed.
    const world = new World(pkg, new Int16Array(readFileSync(resolve(dir, 'land.bin')).buffer))
    const restore = async (pose) => {
      assert.ok(world.clear(...pose.slice(0, 2)))
      await page.evaluate(([k, p]) => localStorage.setItem(k, JSON.stringify(p)), ['mcl:' + pkg.id, pose])
      await activate(page.locator('#help'))
      await activate(page.locator('#restore'))
      const tile = pose.slice(0, 2).map((v) => Math.floor(v / pkg.tile + 0.5)).join('_')
      await page.locator('#scene[data-tile="' + tile + '"][data-state="ready"]').waitFor()
      await page.waitForTimeout(650)
      await full()
      await page.waitForLoadState('networkidle')
    }
    // First repeat the original Jones Park approach using resident assets.
    await restore(pkg.start)
    await advance('repeatJones', 3500, pkg.start)
    for (const name of ['chestnut', '06-pine', '07-first', '08-elm', '09-third', '10-spruce',
      'retail', 'industry', 'wallace', 'lakeland', 'marina']) {
      const [, pose] = districts.find(([key]) => name === key)
      await restore(pose)
      await advance(name, name === 'chestnut' ? 3500 : 2000, pose)
      assert.ok(world.clear(...report[name].end.slice(0, 2)), 'Obstruction at ' + name)
    }
    // Real input across a 240 m tile boundary in the exterior chase camera.
    // The car snaps to the nearest road, so save the actual start first.
    await restore([-23, 115, 0])
    await activate(page.locator('#drive'))
    await page.locator('#scene[data-state="ready"][data-camera="car"]').waitFor()
    await full()
    await activate(page.locator('#help'))
    await activate(page.locator('#save'))
    const start = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), 'mcl:' + pkg.id)
    await advance('drive', 4500, start, true)
    assert.ok(world.driveClear(...report.drive.end))
    await screenshot('crossing')
  }
  const log = await page.evaluate(() => window.perfLog)
  writeFileSync(resolve(out, 'frames.json'), JSON.stringify(log))
  report.requests = served.size
  report.firstFullDraw = log.frames.find((f) => f.draws && f.state === 'ready')
  write()
  assert.ok(served.has('index.html') && served.has('game.js') && served.has('city.mcl'))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
