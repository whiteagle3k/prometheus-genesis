import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype,
      names = new WeakMap()
    const { getUniformLocation, uniform1f } = gl
    window.sky = {}
    gl.getUniformLocation = function (p, k) {
      const loc = getUniformLocation.call(this, p, k)
      if (loc) names.set(loc, k)
      return loc
    }
    gl.uniform1f = function (loc, x) {
      const key = names.get(loc)
      if (this.canvas.id === 'world' && ['time', 'day', 'rain'].includes(key)) window.sky[key] = x
      return uniform1f.call(this, loc, x)
    }
  })
  await page.goto(new URL('../Annual.html', import.meta.url).href)
  const click = (a) =>
    page
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .click()
  await click('pause')
  await click('home')
  const sky = () => page.evaluate(() => ({ ...window.sky }))
  for (const speed of [120000, 1200000]) {
    await click('speed:' + speed)
    await page.waitForFunction(() => window.sky.day === 1 && window.sky.rain === 0)
    const start = await sky()
    assert.ok(Number.isFinite(start.time))
    const h = Number(await page.locator('#seek').inputValue())
    await page.waitForFunction((h) => +document.querySelector('#seek').value >= h + 26, h)
    assert.deepEqual(await sky(), start)
    console.log(speed, 'stable shader time, daylight and rain across a full day')
  }
  const last = await sky()
  await click('speed:5')
  await page.waitForFunction((t) => window.sky.time > t, last.time)
  await click('pause')
  assert.deepEqual(errors, [])
  await page.close()
} finally {
  await browser.close()
}
