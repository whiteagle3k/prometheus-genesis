import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1240, height: 1040 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const q = (id) => page.locator('#' + id)
  await page.goto(new URL('../docs/wildlands/index.html', import.meta.url).href)
  assert.match(await q('counts').innerText(), /304/)
  assert.match(await q('summary').innerText(), /763/)
  assert.equal(await q('controls').locator('tbody tr').count(), 5)
  assert.match(await q('return').innerText(), /1,464/)
  assert.match(await q('food').innerText(), /33.6%/)
  if (process.env.CAPTURE)
    await page.screenshot({ path: process.env.CAPTURE + '/wildlands-report.jpg' })
  await q('month').press('Home')
  assert.match(await q('legend').innerText(), /294 deer/)
  assert.equal(await q('map').locator('circle').count(), 611)
  await q('pair').click()
  assert.equal(await q('month').inputValue(), '27')
  assert.match(await q('ranges').innerText(), /1 adult pair/)
  await q('wolf').click()
  assert.equal(await q('month').inputValue(), '31')
  await q('month').press('End')
  assert.match(await q('ranges').innerText(), /No wolves/)
  await q('year').press('Home')
  assert.match(await q('counts').innerText(), /369/)
  await q('group').selectOption('empty')
  await q('year').press('End')
  assert.match(await q('counts').innerText(), /578/)
  assert.equal(await q('when').innerText(), '25')
  await q('group').selectOption('extra')
  assert.equal(await q('when').innerText(), '5')
  assert.match(await q('counts').innerText(), /317/)
  await q('long').press('Home')
  assert.match(await q('readout').innerText(), /75 people/)
  await q('long').press('End')
  assert.match(await q('readout').innerText(), /Year 25/)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 820 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.ok(
      await page
        .locator('article')
        .evaluateAll((nodes) => nodes.every((n) => n.scrollWidth <= n.clientWidth)),
    )
  }
  assert.deepEqual(errors, [])
  console.log('Verified three cohorts, map, trajectory and narrow viewports')
} finally {
  await browser.close()
}
