// End-to-end checks in headless Chrome against the production build. Remote tile services are
// replaced by tests/e2e/mock.mjs through request interception, so no network or API key is needed.
import {createReadStream, existsSync, mkdirSync, statSync} from 'node:fs'
import {createServer} from 'node:http'
import {extname, join, normalize} from 'node:path'
import {fileURLToPath} from 'node:url'
import puppeteer, {KnownDevices} from 'puppeteer-core'
import {BUILDING, VALID_KEY, groundHeight, mockResponse} from './mock.mjs'

const ROOT = fileURLToPath(new URL('../../dist/', import.meta.url))
const SHOTS = fileURLToPath(new URL('../../qa/', import.meta.url))
const CHROME = process.env.CHROME_PATH ?? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync)
if (!CHROME) throw new Error('Set CHROME_PATH to a Chrome or Chromium binary')
if (!existsSync(ROOT)) throw new Error('Run `npm run build` first')
mkdirSync(SHOTS, {recursive: true})

const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml'}

function serve() {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')
    let file = join(ROOT, path)
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!file.startsWith(ROOT) || !existsSync(file)) {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, {'content-type': MIME[extname(file)] ?? 'application/octet-stream'})
    createReadStream(file).pipe(res)
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({server, origin: `http://127.0.0.1:${server.address().port}`})))
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const results = []
const external = new Set()

function check(name, ok, detail = '') {
  results.push({name, ok})
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
}

async function until(page, label, predicate, timeout = 90000, ...args) {
  const started = Date.now()
  for (;;) {
    const value = await page.evaluate(predicate, ...args)
    if (value) return value
    if (Date.now() - started > timeout) throw new Error(`timed out waiting for ${label}`)
    await sleep(250)
  }
}

async function openPage(browser, origin, {device} = {}) {
  // A fresh browser context per page keeps storage from leaking between scenarios.
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(String(error)))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  if (device) await page.emulate(device)
  else await page.setViewport({width: 960, height: 600, deviceScaleFactor: 1})
  await page.setRequestInterception(true)
  page.on('request', request => {
    const url = request.url()
    if (url.startsWith(origin) || url.startsWith('data:') || url.startsWith('blob:')) return request.continue()
    external.add(new URL(url).host)
    const mock = mockResponse(url, request.method())
    if (mock) return request.respond(mock)
    return request.abort('blockedbyclient')
  })
  page.errors = errors
  page.on('close', () => void context.close())
  return page
}

const snapshot = page => page.evaluate(() => window.canton.snapshot())

async function scenarioGoogle(browser, origin) {
  console.log('\n# Google Photorealistic 3D Tiles (mocked) · desktop')
  const page = await openPage(browser, origin)
  await page.goto(origin, {waitUntil: 'load'})
  await page.waitForSelector('#welcome:not([hidden])')
  check('welcome dialog offers the key flow on first run', await page.$eval('#key-row', node => !node.hidden))

  await page.click('input[value=google]')
  await page.type('#key', VALID_KEY)
  await page.click('#remember')
  await page.click('#go')
  await until(page, 'ground under the spawn point', () => {
    const s = window.canton.snapshot()
    return s.kind === 'google' && s.waiting === false && s.calibrated
  })
  let s = await snapshot(page)
  check('tiles streamed through the Google auth plugin', s.visible > 0 && s.errors === 0, `${s.visible} visible, ${s.errors} errors`)
  check('world height is calibrated so ground sits at y = 0', Math.abs(s.groundY) < 0.25, `groundY ${s.groundY.toFixed(3)}`)
  check('API key never appears in the URL', !page.url().includes(VALID_KEY))
  check('remembered key stored locally only on request', await page.evaluate(() => localStorage.getItem('canton.credential.google')) === VALID_KEY)

  await page.screenshot({path: `${SHOTS}google-fly-spawn.png`})

  await page.evaluate(() => window.canton.player.teleport(120, 20, 'walk'))
  await until(page, 'walking spawn', () => !window.canton.snapshot().waiting)
  await sleep(600)
  s = await snapshot(page)
  const expected = groundHeight(120, 20)
  check('walker stands on the streamed ground', Math.abs(s.groundY - expected) < 0.2 && s.grounded, `ground ${s.groundY.toFixed(2)} vs ${expected.toFixed(2)}`)
  check('camera sits at eye height above ground', Math.abs(s.position[1] - s.groundY - 1.7) < 0.15, `eye ${(s.position[1] - s.groundY).toFixed(2)}`)

  await page.evaluate(() => {
    const p = window.canton.player
    p.teleport(0, 20, 'walk')
    p.yaw = 0
    p.pitch = 0
  })
  await until(page, 'spawn by building', () => !window.canton.snapshot().waiting)
  await page.keyboard.down('KeyW')
  await until(page, 'walker reaches the wall', () => window.canton.snapshot().position[2] < -10, 60000)
  await sleep(2500)
  await page.keyboard.up('KeyW')
  s = await snapshot(page)
  const face = BUILDING.maxZ
  check('walker is stopped by the building wall', s.position[2] > face && s.position[2] < face + 1.2, `z ${s.position[2].toFixed(2)} (wall at ${face})`)
  await page.screenshot({path: `${SHOTS}google-walk-wall.png`})

  const before = (await snapshot(page)).position[1]
  await page.keyboard.down('Space')
  let peak = before
  for (let i = 0; i < 12; i++) {
    peak = Math.max(peak, (await snapshot(page)).position[1])
    await sleep(120)
  }
  await page.keyboard.up('Space')
  check('jump lifts the camera', peak - before > 0.4, `+${(peak - before).toFixed(2)} m`)

  await page.keyboard.press('KeyF')
  await until(page, 'fly mode', () => window.canton.snapshot().mode === 'fly')
  await page.evaluate(() => window.canton.player.teleport(0, 0, 'fly', 90))
  await until(page, 'fly spawn', () => !window.canton.snapshot().waiting)
  s = await snapshot(page)
  check('fly spawn holds the requested altitude above ground', Math.abs(s.position[1] - s.groundY - 90) < 1.5, `${(s.position[1] - s.groundY).toFixed(1)} m`)
  await page.screenshot({path: `${SHOTS}google-fly-90m.png`})

  await page.keyboard.press('KeyV')
  await sleep(300)
  const embed = await page.$eval('#sv-frame', node => node.src)
  check('Street View opens the Embed API at the player position', embed.includes('/maps/embed/v1/streetview?') && embed.includes(`key=${VALID_KEY}`) && embed.includes('location=40.5'), embed.replace(VALID_KEY, '[KEY]'))
  await page.keyboard.press('Escape')

  await page.evaluate(() => document.getElementById('m-forget').click())
  const kept = await page.evaluate(() => localStorage.getItem('canton.credential.google') ?? sessionStorage.getItem('canton.credential.google'))
  check('Forget saved keys clears stored credentials', kept === null)

  check('no uncaught page errors', page.errors.length === 0, page.errors.slice(0, 2).join(' | '))
  await page.close()
}

async function scenarioBadKey(browser, origin) {
  console.log('\n# Rejected API key')
  const page = await openPage(browser, origin)
  await page.goto(origin, {waitUntil: 'load'})
  await page.waitForSelector('#welcome:not([hidden])')
  await page.click('input[value=google]')
  await page.type('#key', 'WRONG_KEY')
  await page.click('#go')
  await until(page, 'rejection toast', () => /rejected/i.test(document.getElementById('toast').textContent ?? ''), 30000)
  check('rejected key explains how to fix it', await page.$eval('#toast', node => /Map Tiles API/.test(node.textContent)))
  await until(page, 'welcome dialog back', () => !document.getElementById('welcome').hidden, 15000)
  check('dialog reopens so the key can be corrected', true)
  await page.close()
}

async function scenarioOpen(browser, origin) {
  console.log('\n# Open aerial source (mocked USGS + Terrarium) · desktop')
  const page = await openPage(browser, origin)
  await page.goto(`${origin}/?source=open`, {waitUntil: 'load'})
  await until(page, 'open terrain ground', () => {
    const s = window.canton.snapshot()
    return s.kind === 'open' && s.waiting === false && s.calibrated
  })
  let s = await snapshot(page)
  check('terrain tiles stream without a key', s.visible > 0, `${s.visible} visible`)
  check('open world is calibrated to y = 0', Math.abs(s.groundY) < 0.5, `groundY ${s.groundY.toFixed(2)}`)
  await page.evaluate(() => window.canton.player.teleport(100, 0, 'walk'))
  await until(page, 'walk spawn', () => !window.canton.snapshot().waiting)
  await sleep(500)
  s = await snapshot(page)
  check('terrain height matches the elevation tiles', Math.abs(s.groundY - 2) < 0.6, `groundY ${s.groundY.toFixed(2)} expected about 2`)
  await page.screenshot({path: `${SHOTS}open-walk.png`})
  check('no uncaught page errors', page.errors.length === 0, page.errors.slice(0, 2).join(' | '))
  await page.close()
}

async function scenarioTouch(browser, origin) {
  console.log('\n# Touch device (iPhone 13 emulation)')
  const page = await openPage(browser, origin, {device: KnownDevices['iPhone 13']})
  await page.goto(`${origin}/?source=open`, {waitUntil: 'load'})
  check('touch layout is active', await page.evaluate(() => document.body.classList.contains('touch')))
  await until(page, 'calibrated ground', () => {
    const s = window.canton.snapshot()
    return s.waiting === false && s.calibrated
  })
  await page.evaluate(() => {
    window.canton.player.teleport(0, 0, 'walk')
    window.canton.player.yaw = 0
  })
  await until(page, 'walk spawn', () => !window.canton.snapshot().waiting)
  const start = (await snapshot(page)).position
  const stick = await page.touchscreen.touchStart(80, 620)
  await stick.move(80, 560)
  await sleep(4000)
  const moved = (await snapshot(page)).position
  await stick.end()
  check('left thumb stick walks forward', moved[2] < start[2] - 1, `z ${start[2].toFixed(1)} -> ${moved[2].toFixed(1)}`)
  const yaw0 = (await snapshot(page)).yaw
  const look = await page.touchscreen.touchStart(250, 300)
  await look.move(330, 300)
  await sleep(500)
  await look.end()
  const yaw1 = (await snapshot(page)).yaw
  check('right thumb drag turns the view', yaw1 < yaw0 - 0.2, `yaw ${yaw0.toFixed(2)} -> ${yaw1.toFixed(2)}`)
  await page.screenshot({path: `${SHOTS}touch-open.png`})
  check('mobile defaults to the low quality level', await page.evaluate(() => document.getElementById('quality').value) === 'auto')
  await page.close()
}

const {server, origin} = await serve()
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=960,640'],
})
try {
  await scenarioGoogle(browser, origin)
  await scenarioBadKey(browser, origin)
  await scenarioOpen(browser, origin)
  await scenarioTouch(browser, origin)
} catch (error) {
  check(`scenario completed: ${error.message}`, false)
} finally {
  await browser.close()
  server.close()
}

console.log(`\nExternal hosts contacted (all intercepted): ${[...external].join(', ') || 'none'}`)
const failed = results.filter(r => !r.ok)
console.log(`${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)
