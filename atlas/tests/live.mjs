// Public deployment check, through an anonymous ordinary game session.
// Run with an explicit HTTPS origin only after deploying that exact dist.
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const base = new URL(process.argv[2])
assert.equal(base.protocol, 'https:')
const release = JSON.parse(readFileSync(new URL('../dist/release.json', import.meta.url)))
assert.equal(release.pilot, false)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const context = await browser.newContext({ viewport: { width: 1024, height: 640 } })
  const page = await context.newPage()
  page.setDefaultTimeout(120000)
  const errors = [],
    seen = new Set(),
    requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /GL_INVALID|INVALID_OPERATION/.test(msg.text())) errors.push(msg.text())
  })
  page.on('response', (res) => {
    const url = new URL(res.url())
    if (url.origin !== base.origin || !res.ok()) return
    const file = url.pathname.slice(1) || 'index.html'
    if (!release.files[file]) return
    seen.add(file)
    if (!file.includes('/'))
      requests.push(
        res
          .body()
          .then((b) => assert.equal(createHash('sha256').update(b).digest('hex'), release.files[file], file))
          .catch((e) => errors.push(e.message)),
      )
  })
  const index = await context.request.get(new URL('/release.json', base).href)
  assert.equal(index.status(), 200)
  assert.deepEqual(await index.json(), release)
  const response = await page.goto(base.href)
  assert.equal(response.status(), 200)
  assert.equal(new URL(page.url()).origin, base.origin)
  const ready = async (id) => {
    await page.waitForFunction(
      (id) =>
        document.querySelector('#city')?.value === id &&
        document.querySelector('#scene')?.dataset.state === 'ready',
      id,
    )
    await page.locator('#loading').waitFor({ state: 'hidden' })
  }
  await ready('canton')
  assert.equal(await page.evaluate(() => !!window.atlas?.snapshot), false)
  await page.keyboard.press('c')
  await page.keyboard.press('f')
  await page.waitForFunction(() => document.querySelector('#scene').dataset.camera === 'car')
  await page.keyboard.down('w')
  await page.waitForTimeout(1100)
  await page.keyboard.up('w')
  await page.keyboard.press('f')
  for (const id of ['harbor', 'canton']) {
    await page.click('#open')
    await page.selectOption('#city', id)
    await ready(id)
  }
  await Promise.all(requests)
  assert(seen.has('game.js') && seen.has('levels.json') && seen.has('index.html'))
  assert([...seen].some((n) => n.endsWith('.geo')))
  assert.deepEqual(errors, [])
  console.log(
    'Live Canton → Port Aurora → Canton',
    page.url(),
    release.source,
    release.content,
    seen.size,
    'known files requested',
  )
} finally {
  await browser.close()
}
