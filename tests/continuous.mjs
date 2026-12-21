// A single keyboard-and-mouse trip from Jones Park via South Side Square to West Elm.
// Start with an empty browser cache. Use Restore exactly once, then only player controls.
// Run separately from timed passes. Capturing JPEGs incurs additional frame stalls.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { chromium } from 'playwright-core'

const dir = resolve(process.env.MCL_DIST || 'dist')
const out = resolve(process.env.MCL_SHOTS || '.cache/continuous')
mkdirSync(out, { recursive: true })
const release = JSON.parse(readFileSync(resolve(dir, 'release.json')))
const hash = (body) => createHash('sha256').update(body).digest('hex')
assert.equal(hash(JSON.stringify(release.files)), release.content)
assert.equal(release.proof, false)
const mime = {
  '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css',
  '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary',
}
const viewport = { width: 1140, height: 690 }
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const report = {
  version: release.version, browser: browser.version(), viewport, deviceScaleFactor: 1,
  pose: [-11.5, -13.5, Math.PI], captures: [], errors: [],
}
const url = 'https://mcl.test/'
const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
try {
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') report.errors.push(m.text()) })
  await page.context().route('**/*', async (request) => {
    const u = new URL(request.request().url())
    const path = u.pathname.slice(1) || 'index.html'
    if (u.origin + '/' !== url || !Object.hasOwn(release.files, path)) return request.abort()
    const body = readFileSync(resolve(dir, path))
    if (hash(body) !== release.files[path]) report.errors.push('Changed ' + path)
    await request.fulfill({ body, contentType: mime[extname(path)] || 'application/octet-stream' }).catch(() => {})
  })
  await page.addInitScript(() => {
    // Observe actual player coordinates submitted for contact shading. No change to values or draws.
    const gl = WebGL2RenderingContext.prototype
    const locations = new WeakSet(), lookup = gl.getUniformLocation, send = gl.uniform3fv
    gl.getUniformLocation = function (...args) {
      const loc = Reflect.apply(lookup, this, args)
      if (loc && args[1] === 'foot') locations.add(loc)
      return loc
    }
    gl.uniform3fv = function (...args) {
      if (locations.has(args[0])) window.pose = [args[1][0], -args[1][2]]
      return Reflect.apply(send, this, args)
    }
    window.crossings = []
    window.decodes = []
    window.Worker = class extends Worker {
      postMessage(...args) {
        // Tile fetches run inside the worker. Record when the renderer first asks for this tile.
        if (args[0].key === '-2_0') window.firstRequest ??= Math.round(performance.now())
        return super.postMessage(...args)
      }
      constructor(...args) {
        super(...args)
        this.addEventListener('message', ({ data }) => {
          if (data.error) throw Error(data.error)
          if (/^(-1|-2|0)_0$/.test(data.key)) window.decodes.push({ tile: data.key, ...window.sample() })
        })
      }
    }
    window.sample = () => {
      const scene = document.querySelector('#scene')
      const [x, y] = window.pose || []
      return {
        ms: Math.round(performance.now()), x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100,
        current: scene.dataset.tile, detail: scene.dataset.detail, camera: scene.dataset.camera,
        location: document.querySelector('#location').textContent, buffer: [scene.width, scene.height],
        state: scene.dataset.state,
      }
    }
    function observe() {
      if (window.pose) {
        const sample = window.sample()
        if (window.crossings.at(-1)?.current !== sample.current) window.crossings.push(sample)
      }
      requestAnimationFrame(observe)
    }
    requestAnimationFrame(observe)
  })
  page.setDefaultTimeout(60000)
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden' })
  report.renderer = await page.evaluate((pose) => {
    localStorage.setItem('mcl:canton', JSON.stringify(pose))
    const gl = document.querySelector('#scene').getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  }, report.pose)
  await page.click('#help')
  await page.click('#restore')
  await page.waitForFunction(([x, y]) => window.pose?.[0] === x &&
    window.pose[1] === y && window.sample().detail === 'full', report.pose)
  const snapshot = () => page.evaluate(() => window.sample())
  const pass = (axis, threshold) => page.waitForFunction(([a, t]) => window.pose[a] < t, [axis, threshold])
  async function capture(name) {
    const start = await snapshot()
    await page.screenshot({ path: resolve(out, name + '.jpg'), type: 'jpeg', quality: 91 })
    const end = await snapshot()
    report.captures.push({ name, start, end })
    console.log(name, start.x, start.y, start.detail, start.current, start.camera, start.location)
    for (const sample of [start, end]) assert.equal(sample.detail, 'moving')
  }
  report.start = await snapshot()
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await pass(1, -18)
  await capture('park')
  await pass(1, -72.7)
  await page.keyboard.up('w')
  await page.mouse.move(700, 350)
  await page.mouse.down()
  await page.mouse.move(386, 350, { steps: 4 })
  await page.mouse.up()
  await page.keyboard.down('w')
  await pass(0, -31)
  await capture('square')
  await pass(0, -63)
  await page.keyboard.up('Shift')
  await page.keyboard.press('f')
  await pass(0, -126)
  await capture('elm')
  await pass(0, -368)
  await capture('neighborhood')
  await pass(0, -425)
  await page.keyboard.up('w')
  report.finish = await snapshot()
  Object.assign(report, await page.evaluate(() => ({
    crossings: window.crossings, decodes: window.decodes,
    firstRequest: window.firstRequest,
  })))
  assert.equal(report.finish.camera, 'car')
  assert.equal(report.finish.current, '-2_0')
  assert.ok(report.crossings.some((s) => s.current === '-1_0'))
  const arrival = report.crossings.find((s) => s.current === '-2_0')
  const decode = report.decodes.find((s) => s.tile === '-2_0')
  assert.ok(report.firstRequest > report.start.ms && report.firstRequest < arrival.ms)
  assert.ok(decode && decode.ms >= report.firstRequest && decode.ms < arrival.ms)
  assert.equal(decode.detail, 'moving')
  assert.equal(arrival.state, 'ready')
  assert.deepEqual(report.errors, [])
} catch (error) {
  console.error(await page.evaluate(() => window.sample()).catch(() => null))
  throw error
} finally {
  writeFileSync(resolve(out, 'trip.json'), JSON.stringify(report, null, 2) + '\n')
  await browser.close()
}
