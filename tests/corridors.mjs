// MCL_DIST=dist MCL_SHOTS=.cache/v21 node tests/corridors.mjs [--mobile] [--live] [--views-only] [--districts]
// Use MCL_VIEWS=square,06-pine for a smaller look-development run.
// Set MCL_COMPARE to the earlier run's MCL_SHOTS directory for matched render checks.
// For actual WebGL cadence, run tests/performance.mjs separately, one process at a time.
// The saved-view feature supplies the same camera each time. No simulation or renderer edits.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { districts, portrait } from './districts.mjs'
import { World } from '../src/world.js'

const mobile = process.argv.includes('--mobile')
const live = process.argv.includes('--live')
const viewsOnly = process.argv.includes('--views-only')
const dir = resolve(process.env.MCL_DIST || 'dist')
const profile = mobile ? 'touch' : 'walk'
const out = resolve(process.env.MCL_SHOTS || '.cache/corridors', profile)
const reference = process.env.MCL_COMPARE && resolve(process.env.MCL_COMPARE, profile)
assert.notEqual(reference, out)
mkdirSync(out, { recursive: true })
const release = JSON.parse(readFileSync(resolve(dir, 'release.json')))
const pkg = JSON.parse(gunzipSync(readFileSync(resolve(dir, 'city.mcl'))))
const world = new World(pkg, new Int16Array(readFileSync(resolve(dir, 'land.bin')).buffer))
const key = 'mcl:' + pkg.id
const origin = live ? 'https://matt-cook-land.matthewcook0485.chatgpt.site/' : 'https://mcl.test/'
const hash = (body) => createHash('sha256').update(body).digest('hex')
assert.equal(hash(JSON.stringify(release.files)), release.content)
assert.equal(pkg.version, release.version)
assert.equal(release.proof, false)
assert.equal(pkg.rooms?.length || 0, 0)
const citywide = process.argv.includes('--districts')
const intake = citywide && reference
  ? JSON.parse(readFileSync(new URL('../cities/canton/frontage-review.json', import.meta.url)))
  : []
const catalogue = citywide ? districts : [
  ['01-chestnut', [-198, 79, -2.43], 2869, 23],
  ['01-west', [-254, 80, -2.28], 5421, 5879],
  ['01-avenue', [-298, -22, 1.1], 26],
  ['01-avenue-north', [-295, 30, -0.85], 3574],
  ['downtown', [51, -66, 2.58], 2678],
  ['library', [-314, 81, -0.38], 3227],
  ['02-locust', [-194, 210, -0.72], 6427, 7191, 351],
  ['02-shared', [-233, 214, -0.94], 6992],
  ['03-main', [-22, 389, 0.95], 1773, 3918],
  ['03-west', [-22, 397, -0.82], 4708],
  ['04-east-chestnut', [167, 81, -2.25], 4251],
  ['04-fourth', [522, 303, 1.2], 826, 5838],
  ['05-ash', [164, 468, 0.65], 4477, 5198],
  ['05-east', [200, 469, 2.22], 4552, 3953],
]
const suffix = citywide ? '.jpg' : '.png'
const subset = process.env.MCL_VIEWS?.split(',') || (citywide && mobile ? portrait : null)
const views = subset ? catalogue.filter(([name]) => subset.includes(name)) : catalogue
assert.equal(views.length, subset?.length || catalogue.length)
for (const [name, pose] of views) assert.ok(world.clear(...pose.slice(0, 2)), 'Obstructed ' + name)
const viewport = mobile ? { width: 390, height: 844 } : { width: 1140, height: 690 }
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  ...(live && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const report = {
  version: release.version,
  content: release.content,
  origin,
  browser: browser.version(),
  viewport,
  touchEmulation: mobile,
  views: [],
  movement: [],
  errors: [],
}
const flush = () => writeFileSync(resolve(out, 'corridors.json'), JSON.stringify(report, null, 2) + '\n')
try {
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 })
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text())
  })
  const mime = {
    '.js': 'text/javascript',
    '.html': 'text/html',
    '.css': 'text/css',
    '.json': 'application/json',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.glb': 'model/gltf-binary',
  }
  if (!live)
    await page.context().route('**/*', async (r) => {
      const u = new URL(r.request().url())
      if (u.origin + '/' !== origin) return r.abort()
      const path = u.pathname === '/' ? 'index.html' : u.pathname.slice(1)
      if (!Object.hasOwn(release.files, path)) return r.fulfill({ status: 404 })
      const body = readFileSync(resolve(dir, path))
      if (hash(body) !== release.files[path]) report.errors.push('Asset mismatch ' + path)
      await r
        .fulfill({ body, contentType: mime[extname(path)] || 'application/octet-stream' })
        .catch(() => {})
    })
  await page.addInitScript(() => {
    // Read the decoded worker counts, without modifying any requests or mesh buffers.
    window.tiles = {}
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args)
        this.addEventListener('message', ({ data }) => {
          if (data.error) throw Error(data.error)
          window.tiles[data.key] = data.positions.length / 9
          window.lastDecode = performance.now()
        })
      }
    }
    // Tap the final output without replacing the game's speaker connection.
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (...args) {
      const result = Reflect.apply(connect, this, args)
      if (args[0] === this.context.destination) {
        window.meter = this.context.createAnalyser()
        Reflect.apply(connect, this, [window.meter])
      }
      return result
    }
  })
  const [city, game] = await Promise.all([
    page.waitForResponse(origin + 'city.mcl'),
    page.waitForResponse(origin + 'game.js'),
    page.goto(origin),
  ])
  assert.equal(hash(await city.body()), release.world)
  assert.equal(hash(await game.body()), release.files['game.js'])
  await page.locator('#loading').waitFor({ state: 'hidden' })
  assert.equal(await page.locator('#scene').getAttribute('data-engine'), 'Babylon.js v9.40.0')
  report.renderer = await page.evaluate(() => {
    const gl = document.querySelector('#scene').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null
  })
  const activate = (id) => (mobile ? page.locator('#' + id).tap() : page.locator('#' + id).click())
  const full = (camera = 'walk') =>
    page.locator('#scene[data-state="ready"][data-detail="full"][data-camera="' + camera + '"]').waitFor()
  const save = async () => {
    await activate('help')
    await activate('save')
    return page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  }
  async function restore(pose) {
    await page.evaluate(([k, p]) => localStorage.setItem(k, JSON.stringify(p)), [key, pose])
    await activate('help')
    await activate('restore')
    const tile = pose
      .slice(0, 2)
      .map((n) => Math.floor(n / pkg.tile + 0.5))
      .join('_')
    await page.locator('#scene[data-tile="' + tile + '"][data-state="ready"]').waitFor()
  }
  for (const [name, pose, ...ids] of views) {
    const tile = pose.slice(0, 2).map((n) => Math.floor(n / pkg.tile + 0.5)).join('_')
    // Cross-check all ten replacement packets per corridor against the worker
    // response. Decoded coverage does not establish that a facade is in the frame.
    const packetTiles = intake
      .filter((r) => r.id.startsWith('NE-' + name.slice(0, 2) + '-'))
      .map(({ id, outline }) => {
        const packet = pkg.revised[outline]
        assert.ok(packet?.triangles > 0 && packet.tile === pkg.outlines[outline], 'Missing ' + id)
        return { id, outline, tile: packet.tile }
      })
    const targets = [...new Set([tile, ...ids.map((id) => pkg.outlines[id]), ...packetTiles.map((p) => p.tile)])]
    assert.ok(targets.every((key) => pkg.chunks[key]), 'Missing tile at ' + name)
    await restore(pose)
    await page.keyboard.press('h')
    await page.waitForFunction((keys) => keys.every((k) => window.tiles[k]), targets)
    await page.waitForTimeout(550)
    await full()
    // Let any final streamed changes and the software idle redraw resolve before capture.
    if (citywide) {
      await page.waitForFunction(() => performance.now() - (window.lastDecode || 0) > 600)
      await page.waitForLoadState('networkidle')
    }
    await page.waitForTimeout(550)
    // The DOM can already say "full" while the compositor still displays the
    // previous low-resolution movement frame, especially at the first restore.
    if (citywide) {
      await full()
      const settled = await page.locator('#scene').evaluate(async (canvas) => {
        for (let i = 0; i < 3; i++) await new Promise((next) => requestAnimationFrame(next))
        return canvas.dataset.detail === 'full' && canvas.width >= innerWidth && canvas.height >= innerHeight
      })
      assert.ok(settled, 'Unsettled display resolution at ' + name)
    }
    const file = resolve(out, name + suffix)
    await page.screenshot({ path: file, scale: 'css', ...(citywide ? { quality: 94 } : {}) })
    await page.keyboard.press('h')
    assert.deepEqual(await save(), pose, 'Unexpected camera at ' + name)
    const tiles = await page.evaluate((keys) => keys.map((k) => [k, window.tiles[k]]), targets)
    for (const [tile, n] of tiles) assert.equal(n, pkg.chunks[tile].triangles)
    const shot = { name, pose, ids, tiles, sha256: hash(readFileSync(file)) }
    if (packetTiles.length) shot.replacements = packetTiles
    report.views.push(shot)
    console.log(name, pose, tiles)
    flush()
  }
  if (!viewsOnly) {
    await activate('audio')
    await page.waitForFunction(() => window.meter?.context.state === 'running')
    const cdp = await page.context().newCDPSession(page)
    async function advance(camera, capture = false) {
      if (mobile) {
        const r = await page.locator('#stick').boundingBox()
        const point = { x: r.x + r.width / 2, y: r.y + r.height / 2 - 39 }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
      } else await page.keyboard.down('w')
      // Long SwiftShader frames can consume an entire short key press between
      // simulation ticks. Require both elapsed time and eight active frames,
      // then check the resulting distance, collision clearance and audio below.
      await Promise.all([
        page.waitForTimeout(850),
        page.evaluate(async () => {
          for (let i = 0; i < 8; i++) await new Promise((next) => requestAnimationFrame(next))
        }),
      ])
      if (capture) {
        // Deliberately keep input active and the HUD visible. Measure cadence in
        // performance.mjs instead, where screenshots never interrupt a sampled input.
        const filename = 'moving-' + camera + '.jpg'
        const state = await page.locator('#scene').evaluate((c) => ({
          detail: c.dataset.detail, camera: c.dataset.camera, width: c.width, height: c.height,
        }))
        assert.equal(state.camera, camera)
        const image = await page.screenshot({ path: resolve(out, filename), scale: 'css', quality: 94 })
        report[filename] = { ...state, sha256: hash(image) }
      }
      if (mobile) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      else await page.keyboard.up('w')
      await full(camera)
      return save()
    }
    const routes = citywide
      ? ['06-pine', '07-first', '08-elm', '09-third', '10-spruce']
      : ['01-chestnut', '02-locust', '03-main', '04-fourth', '05-ash']
    for (const name of routes.filter((n) => !subset || subset.includes(n))) {
      const [, pose] = views.find((v) => v[0] === name)
      await restore(pose)
      await full()
      const end = await advance('walk', name === '06-pine')
      await activate('drive')
      await full('car')
      const start = await save()
      await page.keyboard.press('b')
      const stop = await advance('car', name === '06-pine')
      const rms = await page.evaluate(() => {
        const a = new Float32Array(window.meter.fftSize)
        window.meter.getFloatTimeDomainData(a)
        return Math.sqrt(a.reduce((sum, x) => sum + x * x, 0) / a.length)
      })
      await activate('drive')
      await full()
      const delta = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
      const walked = delta(pose, end),
        driven = delta(start, stop)
      assert.ok(walked > 0.05 && driven > 0.05, 'Movement failed at ' + name)
      assert.ok(world.clear(...end.slice(0, 2)) && world.driveClear(...stop))
      assert.ok(rms > 0 && rms < 1, 'Silent or clipped Web Audio at ' + name)
      report.movement.push({ name, end, start, stop, walked, driven, rms })
      console.log(name, 'walk', walked, 'drive', driven, 'audio RMS', rms)
      flush()
    }
    await activate('audio')
    await page.waitForFunction(() => window.meter.context.state === 'suspended')
    // The application's fixed-tick replay deliberately evicts a visual block for the
    // first crossing and reuses it for the return. It is not a frame-rate benchmark.
    await activate('help')
    await activate('bench')
    await page.locator('#report').waitFor({ timeout: 300000 })
    report.replay = await page.locator('#results').innerText()
    console.log(report.replay)
    assert.match(report.replay, /Sign copies 1/)
    assert.match(report.replay, /Walked to Cup of Canton · exterior/)
    assert.match(report.replay, /Square walk 274 m · 52 E Elm St/)
    for (const state of ['Cold', 'Warm']) {
      assert.ok(report.replay.includes(state + ' 0_0 / 0_1 / 0_0 · 624 ticks'))
      assert.ok(report.replay.includes(state + ' 0_0 / -1_0 / -2_0 / -1_0 · 3401 ticks'))
    }
    assert.match(report.replay, /205 W Chestnut St · public sidewalk/)
  }
  assert.deepEqual(report.errors, [])
  if (reference) {
    const baseline = JSON.parse(readFileSync(resolve(reference, 'corridors.json')))
    assert.deepEqual(report.viewport, baseline.viewport)
    assert.equal(report.touchEmulation, baseline.touchEmulation)
    if (!subset) assert.equal(report.views.length, baseline.views.length)
    report.comparedWith = baseline.version
    const decoder = await browser.newPage()
    for (const shot of report.views) {
      const prior = baseline.views.find((s) => s.name === shot.name)
      assert.ok(prior, 'Missing reference capture ' + shot.name)
      assert.deepEqual(shot.pose, prior.pose)
      assert.deepEqual(shot.ids, prior.ids)
      const captures = [reference, out].map((path) => readFileSync(resolve(path, shot.name + suffix)))
      assert.equal(hash(captures[0]), prior.sha256)
      // Decode both captures on an isolated blank page. Pixel differences establish
      // changed output, not visual quality. Inspect both renders alongside the report.
      shot.delta = await decoder.evaluate(
        async (images) => {
          const [a, b] = await Promise.all(
            images.map(async (src) => {
              const image = new Image()
              image.src = src
              await image.decode()
              const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')
              ctx.drawImage(image, 0, 0)
              return ctx.getImageData(0, 0, image.width, image.height).data
            }),
          )
          if (a.length !== b.length) throw Error('Different frame sizes')
          let changed = 0,
            sum = 0
          for (let i = 0; i < a.length; i += 4) {
            const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
            if (d > 30) changed++
            sum += d
          }
          return { meanAbsRGB: sum / ((a.length / 4) * 3), fractionOver10: changed / (a.length / 4) }
        },
        captures.map((b) => 'data:image/' + (citywide ? 'jpeg' : 'png') + ';base64,' + b.toString('base64')),
      )
      assert.ok(shot.delta.fractionOver10 > 0, 'Unchanged view ' + shot.name)
    }
  }
} finally {
  flush()
  await browser.close()
}
