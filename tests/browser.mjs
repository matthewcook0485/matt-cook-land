// Local responses by default. --live exercises the actual public deployment.
import { createHash } from 'node:crypto'
import { chromium } from 'playwright-core'
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import assert from 'node:assert/strict'
const dir = resolve(process.env.MCL_DIST || 'dist'),
  shots = process.env.MCL_SHOTS || '.cache/screens'
const mobile = process.argv.includes('--mobile'),
  quick = process.argv.includes('--quick')
const live = process.argv.includes('--live')
const origin = live ? 'https://matt-cook-land.matthewcook0485.chatgpt.site/' : 'https://mcl.test/'
const release = JSON.parse(readFileSync(dir + '/release.json'))
mkdirSync(shots, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  ...(live && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1140, height: 690 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  const errors = []
  page.on('pageerror', (e) => {
    console.log('pageerror', e)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text(), m.location().url)
      errors.push(m.text())
    }
  })
  if (!live) {
    const mime = {
      '.js': 'text/javascript',
      '.html': 'text/html',
      '.css': 'text/css',
      '.json': 'application/json',
      '.jpg': 'image/jpeg',
      '.webp': 'image/webp',
      '.glb': 'model/gltf-binary',
    }
    await page.context().route('**/*', async (r) => {
      const u = new URL(r.request().url())
      if (u.hostname !== 'mcl.test') return r.abort()
      const f = resolve(dir, '.' + (u.pathname === '/' ? '/index.html' : u.pathname))
      if (!f.startsWith(dir + '/') || !existsSync(f)) return r.fulfill({ status: 404 })
      return r.fulfill({ path: f, contentType: mime[extname(f)] || 'application/octet-stream' }).catch(() => {})
    })
  }
  const [city, game] = await Promise.all([
    page.waitForResponse(origin + 'city.mcl', { timeout: 60000 }),
    page.waitForResponse(origin + 'game.js', { timeout: 60000 }),
    page.goto(origin, { timeout: 60000 }),
  ])
  assert.equal(city.status(), 200)
  assert.equal(createHash('sha256').update(await city.body()).digest('hex'), release.world, 'Wrong city archive')
  assert.equal(game.status(), 200)
  assert.equal(createHash('sha256').update(await game.body()).digest('hex'), release.files['game.js'], 'Wrong app build')
  console.log(origin, release.version)
  const capture = async (name) => {
    if (name !== 'failed' && name !== 'map')
      await page.locator('#scene[data-detail="full"][data-state="ready"]').waitFor({ timeout: 45000 })
    await page.screenshot({ path: shots + '/' + (mobile ? 'touch-' : '') + name + '.png', timeout: 30000 })
  }
  try {
    await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 })
  } catch (e) {
    console.log(await page.locator('body').innerText())
    await capture('failed')
    throw e
  }
  await capture('start')
  assert.equal(await page.locator('#scene').getAttribute('data-engine'), 'Babylon.js v9.40.0')
  console.log(await page.locator('body').innerText())
  if (process.argv.includes('--detail') || (!quick && !release.proof)) {
    await page.locator('#open').click()
    await page.getByRole('button', {name: 'Redcrest', exact:true}).click()
    await page.locator('#scene[data-art="1946"][data-tile="-3_0"]').waitFor({timeout:45000})
    await page.locator('#toast').waitFor({state:'hidden'})
    await capture('redcrest')
    console.log('Loaded one detailed building 1946 in -3_0')
    await page.locator('#open').click()
    await page.getByRole('button', { name: 'Canton High School', exact: true }).click()
    await page.locator('#scene[data-tile="0_6"]').waitFor({ timeout: 45000 })
    await page.locator('#toast').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('#location').innerText(), 'Canton High School')
    await capture('school')
    console.log('Visited Canton High School in 0_6')
  }
  if (mobile) {
    await page.locator('#audio').tap()
    assert.equal(await page.locator('#audio').getAttribute('aria-label'), 'Mute sound')
    await page.locator('#audio').tap()
    await page.locator('#open').tap()
    await capture('map')
    await page.locator('#map .close').tap()
  }
  await page.locator('#help').click()
  await page.locator('#bench').click()
  await page.locator('#report').waitFor({ timeout: 300000 })
  const text = await page.locator('#results').innerText()
  console.log(text)
  writeFileSync(shots + '/results' + (mobile ? '-touch' : '') + '.txt', text)
  assert.match(text, /Sign copies 1/)
  assert.match(text, /Walked to Cup of Canton · exterior/)
  if (!release.proof) {
    assert.match(text, /Square walk 274 m · 52 E Elm St/)
    for (const cache of ['Cold', 'Warm']) {
      assert.ok(text.includes(cache + ' 0_0 / 0_1 / 0_0 · 624 ticks'))
      assert.ok(text.includes(cache + ' 0_0 / -1_0 / -2_0 / -1_0 · 3401 ticks'))
    }
    assert.match(text, /205 W Chestnut St · public sidewalk/)
  }
  await page.locator('#report .close').click()
  const camera = async (v) =>
    page.locator('#scene[data-state="ready"][data-camera="' + v + '"]').waitFor({ timeout: 30000 })
  const visit = async (name, file) => {
    await page.locator('#open').click()
    await page.getByRole('button', { name, exact: true }).click()
    await page.locator('#toast').waitFor({ state: 'hidden', timeout: 15000 })
    await capture(file)
  }
  const placeInfo = async (name, id, address) => {
    const scene = page.locator('#scene[data-stop="' + id + '"][data-camera="walk"]')
    await scene.waitFor({ timeout: 30000 })
    await page.locator('#interact').waitFor({ state: 'visible' })
    if (mobile) {
      const a = await page.locator('#interact').boundingBox()
      for (const id of ['stick','run']) {
        const b = await page.locator('#' + id).boundingBox()
        assert.ok(a.y+a.height<=b.y || a.y>=b.y+b.height || a.x>=b.x+b.width || a.x+a.width<=b.x,
          'Place action overlaps ' + id)
      }
      await page.locator('#interact').tap()
    }
    else await page.keyboard.press('e')
    await page.locator('#toast').waitFor({ state: 'visible' })
    const text = await page.locator('#toast').innerText()
    assert.ok(text.includes(name) && text.includes(address), text)
    assert.ok(await scene.isVisible(), 'Place information should keep the same outdoor view')
    await capture(id + '-info')
  }
  if (!release.proof) {
    await visit('Parlin-Ingersoll Public Library', 'library')
    await page.locator('#scene[data-tile="-1_0"][data-building-tile="-1_1"]').waitFor({ timeout: 30000 })
    await placeInfo('Parlin-Ingersoll Public Library', 'library', '205 W Chestnut St')
  }
  if (!quick) {
    await visit('East Elm Street', 'elm')
    await visit('Cup of Canton', 'entry')
    await placeInfo('Cup of Canton', 'cup', '52 E Elm St')
    if (!release.proof) {
      await visit('Jones Park', 'park')
      await page.locator('#cam').click()
      await page.locator('#toast').waitFor({ state: 'hidden' })
      await camera('follow')
      await capture('avatar')
      await page.locator('#cam').click()
      await visit('East Side Square', 'square')
      await visit('North Main Street', 'main')
      await page.locator('#drive').click()
      await page.getByText('Walk', { exact: true }).waitFor({ state: 'visible' })
      await camera('car')
      await capture('drive')
      await page.locator('#cam').click()
      await page.locator('#toast').waitFor({ state: 'hidden' })
      await camera('cockpit')
      await capture('cockpit')
      await visit('Lake Breeze Drive', 'detached')
      await visit('Lake Canton • Marina', 'marina')
      await visit('Memorial Stadium', 'stadium')
      await page.locator('#open').click()
      await capture('map')
      await page.locator('#search').fill('#2678')
      assert.ok((await page.locator('#places').innerText()).includes('Cup of Canton'))
      await page.locator('#search').fill('#IL2068989')
      assert.ok((await page.locator('#places').innerText()).includes('IL2068989'))
      await page.locator('#map .close').click()
      await page.keyboard.press('c')
      await page.keyboard.press('m')
      await page.getByRole('button', { name: 'East Elm Street', exact: true }).click()
      await page.locator('#toast').waitFor({ state: 'hidden' })
      await capture('tea-angle')
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
