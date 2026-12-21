import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
const folder = process.env.SHOTS || '.cache/check'
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const touch = !!process.env.TOUCH
const page = await browser.newPage({
  viewport: touch ? { width: 390, height: 844 } : { width: 1180, height: 720 },
  hasTouch: touch,
  isMobile: touch,
})
page.setDefaultTimeout(120000)
const errors = []
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.text().includes('GL_INVALID')) {
    errors.push(msg.text())
    console.error(msg.text().slice(0, 300))
  } else console.log(msg.text().slice(0, 130))
})
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e)
})
const base = process.env.LIVE || 'https://atlas.test'
if (!process.env.LIVE) {
  const dir = resolve('dist')
  await page.route(base + '/**', async (route) => {
    const p = new URL(route.request().url()).pathname
    const path = join(dir, p === '/' ? 'index.html' : p)
    if (!path.startsWith(dir + '/') || !existsSync(path)) return route.fulfill({ status: 404 })
    await route.fulfill({ path })
  })
}
const state = () => page.evaluate(() => window.atlas?.snapshot?.())
const ready = async (id) => {
  await page.waitForFunction(
    (id) => window.atlas?.snapshot?.().id === id && window.atlas?.snapshot?.().ready,
    id,
    { timeout: 120000 },
  )
  await page.waitForTimeout(1300)
}
const shot = async (name) => {
  const s = await state()
  console.log(name, s)
  await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 92 })
  assert(s.ready && s.scenes === 1 && s.active.includes(s.tile))
}
try {
  await page.goto(base + '/?qa')
  await ready('canton')
  await page.waitForFunction(() => atlas.snapshot().actor === 'Idle')
  await shot('follow')
  await page.click('#audio')
  await page.waitForSelector('#audio[aria-pressed="true"]')
  await page.keyboard.press('e')
  await page.waitForFunction(() => document.querySelector('#toast').textContent.includes('Jones'))
  await page.click('#cam')
  await page.waitForTimeout(650)
  await shot('start')
  await page.click('#cam')
  await page.click('#help')
  await page.selectOption('#time', 'dusk')
  await page.click('#controls .close')
  await page.waitForTimeout(650)
  await shot('dusk')
  await page.click('#open')
  await page.waitForTimeout(270)
  await page.screenshot({ path: folder + '/map.jpg' })
  await page.selectOption('#city', 'harbor')
  await ready('harbor')
  await shot('harbor')
  assert.equal(await page.locator('#audio').getAttribute('aria-pressed'), 'false')
  assert.equal(await page.locator('#time').inputValue(), 'day')
  await page.click('#open')
  await page.selectOption('#city', 'canton')
  await ready('canton')
  await shot('return')
  await page.click('#drive')
  await page.waitForTimeout(900)
  await shot('car')
  assert.equal(await page.locator('#scene').getAttribute('data-camera'), 'car')
  await page.click('#cam')
  await page.waitForTimeout(900)
  await shot('cockpit')
  if (!process.env.SHORT) {
    await page.click('#drive')
    await page.click('#cam')
    for (const [name, x, y, a] of [
      ['square', 16.5, -18, 1.82],
      ['pine', -341, -201, 2.45],
      ['redcrest', -672, -72.1, 0],
      ['lake', 4698.073, 2103.016, -1.9],
    ]) {
      await page.evaluate((p) => atlas.goto(p), [x, y, a])
      await ready('canton')
      await shot(name)
    }
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.error('Failed at', await state(), await page.locator('body').innerText())
  await page.screenshot({ path: folder + '/error.jpg' })
  throw e
} finally {
  await browser.close()
}
