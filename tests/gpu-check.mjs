// Hardware capability check. The gameplay benchmark reports its own device.
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--disable-software-rasterizer'],
})
try {
  const page = await browser.newPage()
  const probe = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null
    return {
      webgl2: !!gl,
      renderer,
      hardwareReported: !!renderer && !/swiftshader|llvmpipe|software/i.test(renderer),
    }
  })
  console.log(JSON.stringify({ chromium: browser.version(), ...probe }))
} finally {
  await browser.close()
}
