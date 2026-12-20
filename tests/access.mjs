import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 940 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('../docs/access/index.html', import.meta.url).href)
  const q = (id) => page.locator('#' + id)
  assert.match(await q('compare').innerText(), /74/)
  assert.match(await q('compare').innerText(), /165/)
  assert.match(await q('conditions').innerText(), /24.3%/)
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/access.jpg' })
  await q('year').selectOption('1')
  assert.match(await q('compare').innerText(), /18.6%/)
  await q('habitat').selectOption('winterPaths')
  assert.match(await q('conditions').innerText(), /25.0%/)
  await q('day').press('Home')
  assert.equal(await q('date').innerText(), '0')
  assert.match(await q('solo').innerText(), /34/)
  assert.match(await q('story').innerText(), /78 deaths/)
  await q('timeline').press('Home')
  assert.match(await q('solo').innerText(), /75/)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 760 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
  console.log('Report passed at desktop and mobile widths')
} finally {
  await browser.close()
}
